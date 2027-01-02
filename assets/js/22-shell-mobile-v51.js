/* ============================================================================
   MODULO 22: APP SHELL DESKTOP (LINEAR) + MOBILE APP PWA (v51.0)
   - Sidebar esquerda recolhivel unificada + Topbar 48px + Slide-Over Drawers
   - Adaptador zero regressao para #sectionWorkspaceBackdrop
   - Card Agora no Plantao (Flighty/ForeFlight) + Auditoria Mestre-Detalhe / Triagem
   - Mobile Bottom Nav 5 destinos (Hoje | Transm. | Equipe | Secao 12.2 | Mais)
   - Motor de Swipe Horizontal fluido + Bottom Sheets + Conversao Tabela -> Card
   ============================================================================ */
(function (global) {
  'use strict';

  const SMM_SIDEBAR_KEY = 'smm_sidebar_collapsed_v51';
  const SMM_MOB_NAV_MAP = {
    hoje: {
      subs: [
        { key: 'agora', label: 'Agora' },
        { key: 'checklist', label: 'Checklist 24h' },
        { key: 'meteoro', label: 'Meteoromarinha' }
      ]
    },
    transm: {
      subs: [
        { key: 'port', label: 'PORT & Rádio' },
        { key: 'safety', label: 'SafetyNET/IR' },
        { key: 'bpmes', label: 'BPMEs' },
        { key: 'avisos', label: 'Avisos & CNPA' }
      ]
    },
    equipe: {
      subs: [
        { key: 'chat', label: 'Chat Equipe' },
        { key: 'mural', label: 'Mural' },
        { key: 'alertas', label: 'Alertas & RH' }
      ]
    },
    secao: { subs: [] },
    mais: { subs: [] }
  };

  let mobTab = 'hoje';
  let mobSub = 'agora';
  let mobSecScreen = ''; // '' = Hub em lista agrupada; ou subTab da Seção ('secao122', 'adestramento', 'graficos', 'comando', 'cnpa', 'auditoria', 'arquivos', 'atendimento', 'usuarios', 'tarefas', 'historico')
  let activeAuditInspectorId = null;
  let mobTriageIndex = 0;

  function isMobileViewportV51() {
    return typeof window !== 'undefined' && window.innerWidth <= 768;
  }

  function escHtml(s) {
    if (typeof global.escapeHtml === 'function') return global.escapeHtml(s);
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function icoSvg(name) {
    if (name === 'map') {
      return '<span class="smm-svg-ico smm-dsb-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"></polygon><line x1="8" y1="2" x2="8" y2="18"></line><line x1="16" y1="6" x2="16" y2="22"></line></svg></span>';
    }
    if (typeof global.smmIco === 'function') return global.smmIco(name, 'smm-dsb-ico');
    return '';
  }

  /* --------------------------------------------------------------------------
     1. DESKTOP APP SHELL: SIDEBAR RECOLHIVEL, BREADCRUMB, TEMA & MENU ⋯
     -------------------------------------------------------------------------- */
  function restaurarEstadoSidebarV51() {
    if (typeof document === 'undefined' || !document.body) return;
    try {
      const col = localStorage.getItem(SMM_SIDEBAR_KEY) === '1';
      document.body.classList.toggle('smm-sidebar-collapsed', col);
    } catch (_) {}
  }

  function alternarSidebarDesktopV51() {
    if (typeof document === 'undefined' || !document.body) return;
    const next = !document.body.classList.contains('smm-sidebar-collapsed');
    document.body.classList.toggle('smm-sidebar-collapsed', next);
    try { localStorage.setItem(SMM_SIDEBAR_KEY, next ? '1' : '0'); } catch (_) {}
  }

  function selecionarTemaCabecalhoV52(nextRaw) {
    const next = String(nextRaw || '').toLowerCase() === 'dark' ? 'dark' : 'light';
    try { localStorage.setItem('smm_theme_v52', next); } catch (_) {}
    if (typeof global.selecionarTemaDiretoConfig === 'function') {
      global.selecionarTemaDiretoConfig(next);
    } else {
      if (typeof global.state !== 'undefined' && global.state?.settings) {
        global.state.settings.theme = next;
        if (typeof global.salvarEstado === 'function') global.salvarEstado();
      }
      document.documentElement.setAttribute('data-theme', next);
      const m = document.querySelector('meta[name="theme-color"]');
      if (m) m.setAttribute('content', next === 'dark' ? '#18181B' : '#F8FAFC');
    }
    atualizarBotaoTemaTopbarV51();
  }

  function alternarTemaRapidoV51() {
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    selecionarTemaCabecalhoV52(cur === 'dark' ? 'light' : 'dark');
  }

  function atualizarBotaoTemaTopbarV51() {
    const wrap = document.getElementById('btnQuickThemeTopV51');
    if (!wrap) return;
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const btns = wrap.querySelectorAll('[data-theme-opt]');
    if (btns.length) {
      btns.forEach(b => b.classList.toggle('is-active', b.getAttribute('data-theme-opt') === cur));
    } else {
      wrap.innerHTML = cur === 'dark' ? icoSvg('sun') : icoSvg('moon');
    }
    wrap.title = cur === 'dark'
      ? 'Tema atual: Dark Grafite — clique para alternar para Claro Neutro'
      : 'Tema atual: Claro Neutro (Híbrido) — clique para alternar para Dark Grafite';
  }

  function navegarSidebarPlantaoV51(aba) {
    if (typeof global.minimizarAreaSecao === 'function' && document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
      global.minimizarAreaSecao(true);
    }
    if (typeof global.trocarAbaPrincipal === 'function') {
      global.trocarAbaPrincipal(aba);
    }
    sincronizarEstadoNavV51();
  }

  function navegarSidebarSecaoV51(subAba) {
    if (typeof global.sectionUnlocked !== 'undefined' && global.sectionUnlocked) {
      const ws = document.getElementById('sectionWorkspaceBackdrop');
      if (ws && !ws.classList.contains('open') && typeof global.abrirWorkspaceSecao === 'function') {
        global.abrirWorkspaceSecao();
      }
      if (typeof global.trocarSubAbaSecao === 'function') {
        global.trocarSubAbaSecao(subAba);
      }
    } else {
      global.__smmPendingSecSubTabV51 = subAba;
      if (typeof global.abrirLoginSecao === 'function') global.abrirLoginSecao();
    }
    sincronizarEstadoNavV51();
  }

  function alternarMenuMaisDesktopV51(ev) {
    if (ev) ev.stopPropagation();
    const pop = document.getElementById('smmDesktopMorePopover');
    if (!pop) return;
    pop.classList.toggle('open');
  }

  function fecharMenuMaisDesktopV51() {
    document.getElementById('smmDesktopMorePopover')?.classList.remove('open');
  }

  function aplicarVisibilidadePorPerfilSupabaseV559() {
    if (typeof document === 'undefined' || !document.body) return false;
    const sess = typeof global.smmAuthSession !== 'undefined' ? global.smmAuthSession : null;
    const isSup = Boolean(
      (sess && sess.access_token && sess.isSupervisor === true)
      || (typeof global.sectionUnlocked !== 'undefined' && global.sectionUnlocked === true && (!sess || sess.isSupervisor !== false))
    );
    document.body.classList.toggle('smm-sup-access', isSup);
    if (!isSup && mobTab === 'secao') {
      definirAbaMobileV51('hoje', 'agora');
    }
    return isSup;
  }

  function instalarObservadorModaisSidebarV586() {
    if (typeof document === 'undefined' || global.__smmSidebarObsInstalledV586) return;
    global.__smmSidebarObsInstalledV586 = true;
    const watchedIds = [
      'sectionWorkspaceBackdrop',
      'mmContingenciaBackdrop',
      'smmPopupAlertsModal',
      'smmAgendaModal',
      'secSettingsModalV47',
      'configBackdrop',
      'smmManualBackdropV64'
    ];
    let syncTimer = null;
    const scheduleSync = () => {
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        syncTimer = null;
        sincronizarEstadoNavV51();
      }, 25);
    };
    if (typeof MutationObserver === 'function') {
      const attrObs = new MutationObserver(scheduleSync);
      const attachIfFound = (el) => {
        if (!el || el.__smmSidebarWatchedV586) return;
        el.__smmSidebarWatchedV586 = true;
        attrObs.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
      };
      watchedIds.forEach(id => attachIfFound(document.getElementById(id)));
      const bodyObs = new MutationObserver(() => {
        watchedIds.forEach(id => attachIfFound(document.getElementById(id)));
      });
      if (document.body) bodyObs.observe(document.body, { childList: true });
    }
    document.addEventListener('keydown', (ev) => {
      if (ev && ev.key === 'Escape') scheduleSync();
    });
  }

  function sincronizarEstadoNavV51() {
    if (typeof document === 'undefined') return;
    aplicarVisibilidadePorPerfilSupabaseV559();
    instalarObservadorModaisSidebarV586();
    const wsOpen = Boolean(document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open'));
    const SUBVIEW_ID_MAP = {
      secSubArquivos: 'arquivos',
      secSubAvisos: 'avisos',
      secSubMeteoro: 'meteoro',
      secSubCnpa: 'cnpa',
      secSubAuditoria: 'auditoria',
      secSubGraficos: 'graficos',
      secSubComando: 'comando',
      secSubAtendimento: 'atendimento',
      secSubBpme: 'bpme',
      secSubHistorico: 'historico',
      secSubTarefas: 'tarefas',
      secSubSecao122: 'secao122',
      secSubAdestramento: 'adestramento',
      secSubUsuarios: 'usuarios'
    };
    const activeSubEl = document.querySelector('#sectionWorkspaceBackdrop .section-subview.active');
    const curSecSub = (activeSubEl && SUBVIEW_ID_MAP[activeSubEl.id]) || global.estadoSecao?.subTab || 'arquivos';
    let curMain = 'checklist';
    const views = ['checklist', 'transmissoes', 'bandeiras', 'passagem', 'ramais', 'limpeza', 'senhas', 'bpme', 'sinotica'];
    views.forEach(v => {
      const cap = v.charAt(0).toUpperCase() + v.slice(1);
      if (document.getElementById(`view${cap}`)?.classList.contains('active')) curMain = v;
    });

    const isOpen = (id) => Boolean(document.getElementById(id)?.classList.contains('open'));
    let activeModalAction = '';
    if (isOpen('mmContingenciaBackdrop')) activeModalAction = 'mm-contingencia';
    else if (isOpen('smmPopupAlertsModal')) activeModalAction = 'criar-aviso';
    else if (isOpen('smmAgendaModal')) activeModalAction = 'agenda';
    else if (isOpen('smmManualBackdropV64')) activeModalAction = 'manual';
    else if (isOpen('secSettingsModalV47') || isOpen('configBackdrop')) activeModalAction = 'config';

    document.querySelectorAll('#smmDesktopSidebar .smm-dsb-item').forEach(btn => {
      const act = btn.getAttribute('data-dsb-action');
      const m = btn.getAttribute('data-dsb-main');
      const s = btn.getAttribute('data-dsb-sec');
      const active = activeModalAction
        ? Boolean(act && act === activeModalAction)
        : (wsOpen ? Boolean(s && s === curSecSub) : Boolean(m && m === curMain));
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    const secMapLbl = {
      secao122: 'Seção CH-12.2 / Controle & Efetivo',
      adestramento: 'Seção CH-12.2 / Capacitação & SMM',
      cnpa: 'Seção CH-12.2 / Alertas CNPA (3 anos)',
      arquivos: 'SGQ & Análises / Arquivos & Planilhas',
      avisos: 'SGQ & Análises / Comp. Avisos',
      meteoro: 'SGQ & Análises / Comp. Meteoromarinha',
      auditoria: 'SGQ & Análises / Auditoria SGQ',
      graficos: 'SGQ & Análises / Gráficos SGQ',
      comando: 'SGQ & Análises / Painel Comando',
      atendimento: 'SGQ & Análises / Atendimento',
      bpme: 'Seção CH-12.2 / Gestão BPME',
      usuarios: 'Administração / Usuários',
      tarefas: 'Administração / Admin & Sistema',
      historico: 'Administração / Histórico'
    };
    const mainMapLbl = {
      checklist: 'Plantão 24h / Checklist & BPMEs',
      transmissoes: 'Plantão 24h / Controle de Transmissões',
      bandeiras: 'Plantão 24h / Sinais de Bandeira CIS',
      passagem: 'Plantão 24h / Passagem de Serviço',
      ramais: 'Plantão 24h / Ramais CHM',
      limpeza: 'Plantão 24h / Escala de Limpeza',
      senhas: 'Plantão 24h / Senhas do Plantão',
      bpme: 'Plantão 24h / Gestão BPME',
      sinotica: 'Plantão 24h / Carta Sinótica & Minuta'
    };

    const crumb = document.getElementById('smmDeskBreadcrumb');
    if (crumb) {
      const txt = wsOpen ? (secMapLbl[curSecSub] || 'Seção CH-12.2') : (mainMapLbl[curMain] || 'Plantão 24h');
      const parts = txt.split(' / ');
      crumb.innerHTML = `<span>${escHtml(parts[0])}</span><span>/</span><strong>${escHtml(parts[1] || '')}</strong>`;
    }

    // Espelha badges principais na sidebar desktop
    const copyBadge = (srcId, dstId) => {
      const s = document.getElementById(srcId);
      const d = document.getElementById(dstId);
      if (s && d) {
        d.textContent = s.textContent;
        d.style.display = s.style.display === 'none' ? 'none' : '';
      }
    };
    copyBadge('badgeTabChecklist', 'dsbBadgeChecklist');
    copyBadge('badgeTabSenhas', 'dsbBadgeSenhas');
    copyBadge('badgeTabBpme', 'dsbBadgeBpme');
    copyBadge('secBpmeCountBadge', 'dsbBadgeSecBpme');
    copyBadge('badgeTabTransmissoes', 'dsbBadgeTransm');
    copyBadge('secFilesCountBadge', 'dsbBadgeArquivos');
    copyBadge('secCnpaCountBadge', 'dsbBadgeCnpa');
    copyBadge('secCmdAlertBadge', 'dsbBadgeComando');
    copyBadge('sec122MainBadge', 'dsbBadgeSecao122');
    copyBadge('secAdestBadge', 'dsbBadgeAdest');
    copyBadge('secUsersCountBadge', 'dsbBadgeUsers');
    copyBadge('secAgendaBadgeV47', 'dsbBadgeAgenda');

    const dsbLock = document.getElementById('dsbLockBtnV51');
    const dsbDot = document.getElementById('dsbLockDot');
    const unl = Boolean((typeof global.sectionUnlocked !== 'undefined' && global.sectionUnlocked) || (typeof global.smmAuthSession !== 'undefined' && global.smmAuthSession?.isSupervisor));
    if (dsbDot) dsbDot.textContent = unl ? '🟢' : '🔒';
    if (dsbLock) {
      const lbl = dsbLock.querySelector('.smm-dsb-lbl');
      if (lbl) lbl.textContent = unl ? 'Bloquear Seção' : 'Entrar na Seção';
    }
  }

  function construirDesktopShellV51() {
    if (typeof document === 'undefined' || document.getElementById('smmDesktopSidebar')) return;

    // 1) Injeta botão toggle + breadcrumb + tema + botão "⋯" na Topbar
    const tbLeft = document.querySelector('header.topbar .tb-left');
    if (tbLeft && !document.getElementById('btnSmmSidebarToggle')) {
      const tog = document.createElement('button');
      tog.id = 'btnSmmSidebarToggle';
      tog.type = 'button';
      tog.className = 'smm-sb-toggle-btn';
      tog.title = 'Recolher ou expandir menu lateral';
      tog.innerHTML = icoSvg('sidebar');
      tog.onclick = alternarSidebarDesktopV51;
      tbLeft.insertBefore(tog, tbLeft.firstChild);

      const crumb = document.createElement('div');
      crumb.id = 'smmDeskBreadcrumb';
      crumb.className = 'smm-desk-crumb';
      crumb.innerHTML = '<span>Plantão 24h</span><span>/</span><strong>Checklist &amp; BPMEs</strong>';
      tbLeft.appendChild(crumb);
    }

    const tbRight = document.querySelector('header.topbar .tb-right');
    if (tbRight && !document.getElementById('btnQuickThemeTopV51')) {
      const ctxBtn = document.createElement('button');
      ctxBtn.id = 'btnMobContextSwitchV51';
      ctxBtn.type = 'button';
      ctxBtn.className = 'smm-mob-ctx-chip smm-desktop-hidden';
      ctxBtn.textContent = '⚓ Plantão ▾';
      ctxBtn.onclick = () => abrirSheetContextoMobileV51();
      tbRight.insertBefore(ctxBtn, tbRight.firstChild);

      const themeSwitch = document.createElement('div');
      themeSwitch.id = 'btnQuickThemeTopV51';
      themeSwitch.className = 'smm-theme-switch-v52 smm-desktop-tool';
      themeSwitch.setAttribute('role', 'group');
      themeSwitch.setAttribute('aria-label', 'Selecionar tema da tela');
      themeSwitch.innerHTML = `
        <button type="button" class="smm-theme-opt-v52" data-theme-opt="light" onclick="selecionarTemaCabecalhoV52('light')" title="Tema Claro Neutro (Padrão)">☀️ <span class="smm-theme-lbl">Claro</span></button>
        <button type="button" class="smm-theme-opt-v52" data-theme-opt="dark" onclick="selecionarTemaCabecalhoV52('dark')" title="Tema Dark Grafite">🌑 <span class="smm-theme-lbl">Grafite</span></button>`;
      tbRight.appendChild(themeSwitch);
      atualizarBotaoTemaTopbarV51();

      const bellBtn = document.createElement('button');
      bellBtn.id = 'btnMobAlertsBellV51';
      bellBtn.type = 'button';
      bellBtn.className = 'btn btn-xs btn-ghost smm-mob-bell-btn smm-desktop-hidden';
      bellBtn.innerHTML = '🔔';
      bellBtn.onclick = () => {
        definirAbaMobileV51('equipe', 'alertas');
      };
      tbRight.appendChild(bellBtn);

      const moreBtn = document.createElement('button');
      moreBtn.id = 'btnDeskMoreTopV51';
      moreBtn.type = 'button';
      moreBtn.className = 'btn btn-xs btn-ghost smm-desktop-tool';
      moreBtn.title = 'Ferramentas rápidas do Plantão & Conta';
      moreBtn.innerHTML = icoSvg('more');
      moreBtn.onclick = alternarMenuMaisDesktopV51;
      tbRight.appendChild(moreBtn);
    }

    // 2) Sidebar esquerda recolhível unificada
    const sb = document.createElement('aside');
    sb.id = 'smmDesktopSidebar';
    sb.className = 'smm-desktop-sidebar';
    sb.setAttribute('aria-label', 'Navegação principal SMM');
    sb.innerHTML = `
      <div class="smm-dsb-scroll">
        <div class="smm-dsb-group">Plantão 24h</div>
        <button type="button" class="smm-dsb-item active" data-dsb-main="checklist" onclick="navegarSidebarPlantaoV51('checklist')" title="Checklist 24h, Meteoromarinha, BPMEs e Avisos">${icoSvg('checklist')}<span class="smm-dsb-lbl">Checklist 24h</span><span id="dsbBadgeChecklist" class="badge badge-info smm-dsb-badge">0%</span></button>
        <button type="button" class="smm-dsb-item" data-dsb-main="transmissoes" onclick="navegarSidebarPlantaoV51('transmissoes')" title="Controle de Transmissões PORT / Rádio / SafetyNET / Planilhas do Sub">${icoSvg('radio')}<span class="smm-dsb-lbl">Transmissões</span><span id="dsbBadgeTransm" class="badge badge-warn smm-dsb-badge">0/0</span></button>
        <button type="button" class="smm-dsb-item" data-dsb-action="mm-contingencia" onclick="abrirModalContingenciaMeteoroSMM();setTimeout(sincronizarEstadoNavV51,30);" title="Central de Contingência do Meteoromarinha — gerar MIKE, SISGEODEF, PORT, Satélites, DATAMETE e Site">${icoSvg('wave')}<span class="smm-dsb-lbl">Contingência MM</span><span id="dsbBadgeMmContingencia" class="badge badge-success smm-dsb-badge" style="display:none;"></span></button>
        <button type="button" class="smm-dsb-item" data-dsb-main="sinotica" onclick="navegarSidebarPlantaoV51('sinotica')" title="Carta Sinótica 00Z/12Z — Crossfade, Minuta Híbrida e Exportação GEMPAK .VGF">${icoSvg('map')}<span class="smm-dsb-lbl">Carta Sinótica</span></button>
        <button type="button" class="smm-dsb-item" data-dsb-action="criar-aviso" onclick="abrirModalAlertasPopupSMM();setTimeout(sincronizarEstadoNavV51,30);" title="Criar avisos e recados com horário para aparecer na tela">${icoSvg('bell')}<span class="smm-dsb-lbl">Criar Aviso</span><span id="dsbBadgeAvisosPopup" class="badge badge-warn smm-dsb-badge" style="display:none;">0</span></button>
        <button type="button" class="smm-dsb-item" data-dsb-main="passagem" onclick="navegarSidebarPlantaoV51('passagem')" title="Passagem de Serviço A4 e Escala">${icoSvg('clipboard')}<span class="smm-dsb-lbl">Passagem Serviço</span></button>
        <button type="button" class="smm-dsb-item" data-dsb-main="bandeiras" onclick="navegarSidebarPlantaoV51('bandeiras')" title="Sinais de Bandeira CIS">${icoSvg('flag')}<span class="smm-dsb-lbl">Bandeiras CIS</span></button>
        <button type="button" class="smm-dsb-item" data-dsb-main="ramais" onclick="navegarSidebarPlantaoV51('ramais')" title="Lista de Ramais CHM">${icoSvg('phone')}<span class="smm-dsb-lbl">Ramais</span></button>
        <button type="button" class="smm-dsb-item" data-dsb-main="limpeza" onclick="navegarSidebarPlantaoV51('limpeza')" title="Escala Semanal de Limpeza">${icoSvg('sparkles')}<span class="smm-dsb-lbl">Limpeza</span></button>
        <button type="button" class="smm-dsb-item" data-dsb-main="senhas" onclick="navegarSidebarPlantaoV51('senhas')" title="Senhas Operacionais do Plantão SMM (PCs, Celular e Softwares)">${icoSvg('key')}<span class="smm-dsb-lbl">Senhas</span><span id="dsbBadgeSenhas" class="badge badge-info smm-dsb-badge">0</span></button>
        <button type="button" class="smm-dsb-item" data-dsb-main="bpme" onclick="navegarSidebarPlantaoV51('bpme')" title="Central de Gestão de BPME (Papeletas, Digitalizador Portal .XLSX e Estatísticas)">${icoSvg('ship')}<span class="smm-dsb-lbl">Gestão BPME</span><span id="dsbBadgeBpme" class="badge badge-info smm-dsb-badge">0</span></button>

        <div class="smm-dsb-group" data-sup-only="1"><span>Seção CH-12.2</span><span id="dsbLockDot">🔒</span></div>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-sec="secao122" onclick="navegarSidebarSecaoV51('secao122')" title="Efetivo, SITREP 09:30, Fichas, Cursos & Links">${icoSvg('building')}<span class="smm-dsb-lbl">Seção CH-12.2</span><span id="dsbBadgeSecao122" class="badge badge-danger smm-dsb-badge" style="display:none;">0</span></button>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-sec="adestramento" onclick="navegarSidebarSecaoV51('adestramento')" title="Capacitação para Serviço & Ordens de Serviço">${icoSvg('graduation')}<span class="smm-dsb-lbl">Capacitação &amp; SMM</span><span id="dsbBadgeAdest" class="badge badge-warn smm-dsb-badge" style="display:none;">0</span></button>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-sec="cnpa" onclick="navegarSidebarSecaoV51('cnpa')" title="Alertas CNPA — Baía de Guanabara (últimos 3 anos)">${icoSvg('siren')}<span class="smm-dsb-lbl">Alertas CNPA</span><span id="dsbBadgeCnpa" class="badge badge-purple smm-dsb-badge">0</span></button>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-action="agenda" onclick="if(typeof sectionUnlocked!=='undefined'&&sectionUnlocked){abrirModalAgendaV46();setTimeout(sincronizarEstadoNavV51,30);}else{navegarSidebarSecaoV51('secao122');}" title="Agenda Exclusiva CH-12.2">${icoSvg('calendar')}<span class="smm-dsb-lbl">Agenda CH-12.2</span><span id="dsbBadgeAgenda" class="badge badge-warn smm-dsb-badge" style="display:none;">0</span></button>

        <div class="smm-dsb-group" data-sup-only="1">SGQ &amp; Análises</div>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-sec="arquivos" onclick="navegarSidebarSecaoV51('arquivos')" title="Arquivos, Pastas & Planilhas Geradas">${icoSvg('folder')}<span class="smm-dsb-lbl">Arquivos</span><span id="dsbBadgeArquivos" class="badge badge-info smm-dsb-badge">0</span></button>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-sec="avisos" onclick="navegarSidebarSecaoV51('avisos')" title="Comparação de Avisos de Mau Tempo (Colab v44)">${icoSvg('alert')}<span class="smm-dsb-lbl">Comp. Avisos</span></button>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-sec="meteoro" onclick="navegarSidebarSecaoV51('meteoro')" title="Comparação de Meteoromarinha 24h/48h (Colab v44)">${icoSvg('wave')}<span class="smm-dsb-lbl">Comp. Meteoromarinha</span></button>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-sec="graficos" onclick="navegarSidebarSecaoV51('graficos')" title="Gráficos e Relatórios SGQ">${icoSvg('chart')}<span class="smm-dsb-lbl">Gráficos SGQ</span></button>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-sec="comando" onclick="navegarSidebarSecaoV51('comando')" title="Painel Executivo do Comando">${icoSvg('shield')}<span class="smm-dsb-lbl">Painel Comando</span><span id="dsbBadgeComando" class="badge badge-warn smm-dsb-badge" style="display:none;">0</span></button>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-sec="atendimento" onclick="navegarSidebarSecaoV51('atendimento')" title="Atendimento ao Cliente (PACs .ZIP)">${icoSvg('package')}<span class="smm-dsb-lbl">Atendimento</span></button>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-sec="bpme" onclick="navegarSidebarSecaoV51('bpme')" title="Central de Gestão de BPME (Papeletas, Digitalizador Portal .XLSX e Estatísticas)">${icoSvg('ship')}<span class="smm-dsb-lbl">Gestão BPME</span><span id="dsbBadgeSecBpme" class="badge badge-info smm-dsb-badge">0</span></button>

        <div class="smm-dsb-group" data-sup-only="1" data-admin-only="1">Administração</div>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-admin-only="1" data-dsb-sec="usuarios" onclick="navegarSidebarSecaoV51('usuarios')" title="Usuários e Perfis">${icoSvg('users')}<span class="smm-dsb-lbl">Usuários</span><span id="dsbBadgeUsers" class="badge badge-info smm-dsb-badge" style="display:none;">0</span></button>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-admin-only="1" data-dsb-sec="tarefas" onclick="navegarSidebarSecaoV51('tarefas')" title="Administração, Storage, Backup & Audit Log">${icoSvg('settings')}<span class="smm-dsb-lbl">Admin &amp; Sistema</span></button>
        <button type="button" class="smm-dsb-item" data-sup-only="1" data-dsb-sec="historico" onclick="navegarSidebarSecaoV51('historico')" title="Histórico Permanente de Rodadas">${icoSvg('database')}<span class="smm-dsb-lbl">Histórico</span></button>
      </div>
      <div class="smm-dsb-foot">
        <button type="button" class="smm-dsb-item" data-dsb-action="manual" onclick="abrirManualSistemaSMM();setTimeout(sincronizarEstadoNavV51,30);" title="Manual Interativo do Sistema — como fazer cada faina e onde localizar cada função">${icoSvg('book')}<span class="smm-dsb-lbl">Manual</span></button>
        <button type="button" class="smm-dsb-item" data-dsb-action="config" onclick="if(typeof sectionUnlocked!=='undefined'&&sectionUnlocked){abrirModalConfigSecaoV47();}else{abrirModalConfig();}setTimeout(sincronizarEstadoNavV51,30);" title="Configurações & Google Drive 5 TB">${icoSvg('settings')}<span class="smm-dsb-lbl">Configurações</span></button>
        <button id="dsbLockBtnV51" type="button" class="smm-dsb-item" data-sup-only="1" onclick="if(typeof sectionUnlocked!=='undefined'&&sectionUnlocked){fecharAreaSecao();}else{abrirLoginSecao();}" title="Entrar ou Sair da Área Exclusiva">${icoSvg('lock')}<span class="smm-dsb-lbl">Entrar na Seção</span></button>
        <button id="dsbLogoutBtnV58" type="button" class="smm-dsb-item smm-dsb-logout" onclick="sairContaSupabaseAuth()" title="Encerrar conta atual, trancar travas e trocar de usuário">${icoSvg('logout')}<span class="smm-dsb-lbl">Sair da Conta</span></button>
      </div>`;
    document.body.appendChild(sb);

    // 3) Popover "⋯" Desktop na Topbar
    const pop = document.createElement('div');
    pop.id = 'smmDesktopMorePopover';
    pop.className = 'smm-desk-more-popover';
    pop.innerHTML = `
      <button type="button" class="smm-desk-more-item" onclick="fecharMenuMaisDesktopV51();abrirModalIniciarTurno()"><span>⚓ Iniciar / Assumir Turno</span><small>07:30 / 19:00</small></button>
      <button type="button" class="smm-desk-more-item" onclick="fecharMenuMaisDesktopV51();abrirModalApoioMeteo()"><span>🛰️ Apoio Meteo (METAR/Boias/GOES)</span></button>
      <button type="button" class="smm-desk-more-item" onclick="fecharMenuMaisDesktopV51();abrirModalMural()"><span>📌 Mural de Recados</span></button>
      <button type="button" class="smm-desk-more-item" onclick="fecharMenuMaisDesktopV51();abrirModalBizu()"><span>📖 Bizu Rápido &amp; Regras</span></button>
      <button type="button" class="smm-desk-more-item" onclick="fecharMenuMaisDesktopV51();abrirResumoPassagemCentral(false)"><span>📢 Resumo da Passagem</span></button>
      <button type="button" class="smm-desk-more-item" onclick="fecharMenuMaisDesktopV51();ativarOuAlternarAudio()"><span>🔊 Alertas Sonoros (Ligar/Silenciar)</span></button>
      <button type="button" class="smm-desk-more-item" onclick="fecharMenuMaisDesktopV51();if(typeof carregarDadosSecaoNuvem==='function')carregarDadosSecaoNuvem(true)"><span>🔄 Sincronizar Nuvem</span></button>
      <button type="button" class="smm-desk-more-item" onclick="fecharMenuMaisDesktopV51();acionarInstalacaoPwaSMM()"><span>📲 Instalar Aplicativo PWA</span></button>
      <div class="smm-desk-more-sep"></div>
      <button id="deskMoreLogoutBtnV58" type="button" class="smm-desk-more-item is-danger" onclick="fecharMenuMaisDesktopV51();sairContaSupabaseAuth()"><span>🚪 Sair / Trocar Conta</span><small>Deslogar</small></button>`;
    document.body.appendChild(pop);

    document.addEventListener('click', ev => {
      if (!ev.target.closest('#smmDesktopMorePopover') && !ev.target.closest('#btnDeskMoreTopV51')) {
        fecharMenuMaisDesktopV51();
      }
      if (!ev.target.closest('.smm-inline-more-wrap')) {
        document.querySelectorAll('.smm-inline-more-menu.open').forEach(m => m.classList.remove('open'));
      }
    });

    // Marca botões secundários menos usados na topbar com classe discreta no Desktop
    ['btnMuralEquipe', 'btnAudioToggle'].forEach(id => {
      document.getElementById(id)?.classList.add('smm-move-to-more');
    });
    document.querySelectorAll('header.topbar .tb-right button').forEach(b => {
      const oc = b.getAttribute('onclick') || '';
      if (/abrirModalApoioMeteo|abrirResumoPassagemCentral|abrirModalBizu|abrirModalIniciarTurno/.test(oc)) {
        b.classList.add('smm-move-to-more');
      }
    });

    // 4) Marca os 4 inspetores principais + Chat como Slide-Over Drawers no Desktop
    ['bpmeBackdrop', 'milDossierBackdrop', 'secFichaBackdrop', 'smmLightboxModal', 'chatDrawerBackdrop'].forEach(id => {
      document.getElementById(id)?.classList.add('smm-slide-over');
    });
  }

  /* --------------------------------------------------------------------------
     2. CARD "AGORA NO PLANTÃO" (FLIGHTY + FOREFLIGHT) + AUDITORIA SLIDE-OVER
     -------------------------------------------------------------------------- */
  function calcularResumoAgoraPlantaoV51() {
    const st = typeof global.getSmmStateV45 === 'function' ? global.getSmmStateV45() : global.state;
    const now = new Date();
    const min = now.getHours() * 60 + now.getMinutes();
    const isDiurno = min >= (7 * 60 + 30) && min < (19 * 60);
    const turnoLabel = isDiurno ? '☀️ Turno Diurno (07:30–19:00)' : '🌙 Turno Noturno (19:00–07:30)';

    const tasks = typeof global.getSmmScheduledTasksV45 === 'function' ? global.getSmmScheduledTasksV45() : [];
    const stMap = st?.taskStates || {};
    const done = tasks.filter(t => stMap[t.id]?.status === 'done' || stMap[t.id]?.status === 'na').length;
    const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

    let nextTask = null;
    for (const t of tasks) {
      const status = stMap[t.id]?.status || 'pending';
      if (status !== 'done' && status !== 'na') {
        nextTask = t;
        break;
      }
    }

    const bpmes = (Array.isArray(st?.bpmes) ? st.bpmes : []).filter(b => typeof global.bpmeAtivaNoDiaSMM === 'function' ? global.bpmeAtivaNoDiaSMM(b) : (b && b.cat !== 'AGUARDANDO'));
    const bpmeDone = typeof global.bpmeEstaConcluida === 'function' ? bpmes.filter(global.bpmeEstaConcluida).length : 0;
    const bpmePend = Math.max(0, bpmes.length - bpmeDone);

    const uh = now.getUTCHours();
    const portWin = uh >= 11 && uh < 18
      ? 'PORT 12 (até 17:30Z)'
      : (uh >= 18 && uh <= 23 ? 'PORT 18 (até 23:30Z)' : 'PORT 00 (até 05:30Z)');

    return { turnoLabel, isDiurno, done, total: tasks.length, pct, nextTask, bpmesTotal: bpmes.length, bpmePend, portWin };
  }

  function atualizarHeroPlantaoV51() {
    const info = calcularResumoAgoraPlantaoV51();
    const nextTxt = info.nextTask
      ? `${info.nextTask.time} — ${info.nextTask.title}`
      : 'Todas as fainas do turno concluídas!';

    // Hero compacto Desktop no topo do Checklist
    const viewChk = document.getElementById('viewChecklist');
    if (viewChk) {
      let hero = document.getElementById('smmNowHeroDesktop');
      if (!hero) {
        hero = document.createElement('div');
        hero.id = 'smmNowHeroDesktop';
        hero.className = 'smm-now-hero';
        viewChk.insertBefore(hero, viewChk.firstChild);
      }
      hero.innerHTML = `
        <div class="smm-now-left">
          <span class="smm-now-pill ${info.pct === 100 ? 'is-ok' : ''}">${escHtml(info.turnoLabel)}</span>
          <span class="smm-now-pill">${info.done}/${info.total} fainas (${info.pct}%)</span>
          <span class="smm-now-pill ${info.bpmePend > 0 ? 'is-warn' : 'is-ok'}">${info.bpmePend} BPME(s) pend.</span>
          <span class="smm-now-pill">📡 ${escHtml(info.portWin)}</span>
          <div class="smm-now-next">
            <small>Próxima Faina / Ação Agora</small>
            <strong>${escHtml(nextTxt)}</strong>
          </div>
        </div>
        <div class="smm-now-actions">
          ${info.nextTask ? `<button type="button" class="btn btn-xs btn-primary" onclick="marcarTarefaAgendada('${escHtml(info.nextTask.id)}','done')">✓ Concluir ${escHtml(info.nextTask.time)}</button>` : ''}
          <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="abrirModalContingenciaMeteoroSMM()" title="Abrir Central de Contingência do Meteoromarinha">🛟 Contingência MM</button>
          <button type="button" class="btn btn-xs" onclick="trocarAbaPrincipal('transmissoes')">📡 Transm.</button>
          <button type="button" class="btn btn-xs btn-success" data-lock-allow="1" style="font-weight:800;" onclick="iniciarNovoDiaTrabalhoSMM()" title="Salvar tudo do dia anterior e zerar para iniciar novo dia de trabalho">☀️ Novo Dia</button>
          <button type="button" class="btn btn-xs" data-lock-allow="1" onclick="abrirModalIniciarTurno()">⚓ Turno</button>
        </div>`;
    }

    // Home "Agora no Plantão" no Mobile
    renderizarHomeAgoraMobileV51(info);
  }

  /* Slide-Over Inspector para Auditoria SGQ no Desktop & Triagem Guiada Mobile */
  function abrirSlideOverAuditoriaV51(id) {
    const it = (global.sectionData?.auditoriaIncorretos || []).find(x => x.id === id);
    if (!it) return;
    activeAuditInspectorId = id;
    let back = document.getElementById('smmAuditInspectorBackdropV51');
    if (!back) {
      back = document.createElement('div');
      back.id = 'smmAuditInspectorBackdropV51';
      back.className = 'modal-backdrop smm-slide-over';
      back.style.zIndex = '9950';
      back.onclick = ev => { if (ev.target === back) fecharModal('smmAuditInspectorBackdropV51'); };
      back.innerHTML = `<div class="std-modal">
        <div class="std-modal-head">
          <h3 id="smmAuditInspTitleV51">🔎 Inspector de Auditoria SGQ</h3>
          <button type="button" class="btn btn-xs" onclick="fecharModal('smmAuditInspectorBackdropV51')">✕</button>
        </div>
        <div id="smmAuditInspBodyV51" class="std-modal-body" style="overflow:auto;display:flex;flex-direction:column;gap:10px;"></div>
        <div id="smmAuditInspFootV51" class="std-modal-foot"></div>
      </div>`;
      document.body.appendChild(back);
    }

    const titleEl = document.getElementById('smmAuditInspTitleV51');
    const bodyEl = document.getElementById('smmAuditInspBodyV51');
    const footEl = document.getElementById('smmAuditInspFootV51');
    const isAv = it.modulo === 'AVISOS';
    if (titleEl) titleEl.textContent = isAv ? `⚠️ Auditoria Aviso ${it.numAviso || ''} — ${it.area || ''}` : `🌊 Auditoria Meteoromarinha — ${it.area || ''} (${it.parametro || ''})`;

    const draft = global.auditReviewerSession?.drafts?.[it.id] || null;
    const clsVal = draft ? draft.cls : (it.classificacaoRevisada || '');
    const jusVal = draft ? draft.jus : (it.justificativa || '');
    const eviVal = draft ? draft.evi : (it.evidencia || '');
    const clsOpts = ['', 'CORRETO', 'ACEITÁVEL', 'NÃO OBSERVADO', 'INCORRETO'];

    bodyEl.innerHTML = `
      <div class="gov-card" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:0.78rem;">
        <div><small style="color:var(--text-dim);">Período / Data</small><div class="mono"><strong>${escHtml(it.dataBR || it.mes || it.periodo || '—')}</strong></div></div>
        <div><small style="color:var(--text-dim);">Área / Prazo</small><div><strong>${escHtml(it.area || '—')}</strong> ${it.prazo ? `• ${escHtml(it.prazo)}` : ''}</div></div>
        <div><small style="color:var(--text-dim);">Previsto</small><div class="mono">${escHtml(it.previsto || '—')}</div></div>
        <div><small style="color:var(--text-dim);">Observado</small><div class="mono">${escHtml(it.observado || '—')}</div></div>
        <div style="grid-column:1/-1;"><small style="color:var(--text-dim);">Diagnóstico Automático</small><div>${escHtml(it.diagnostico || '—')}</div></div>
        <div style="grid-column:1/-1;"><small style="color:var(--text-dim);">Fonte</small><div>${escHtml(it.fonte || '—')}</div></div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="btn btn-sm btn-warn" onclick="sugerirLinhaAuditoriaComIA('${escHtml(it.id)}').then(()=>{if(document.getElementById('smmAuditInspectorBackdropV51')?.classList.contains('open'))abrirSlideOverAuditoriaV51('${escHtml(it.id)}');})">✨ Analisar com IA Gemini</button>
        <button type="button" class="btn btn-sm btn-danger" onclick="if(typeof cancelarSugestaoIaAuditoria==='function')cancelarSugestaoIaAuditoria();mostrarToast('⏹️ Análise IA interrompida.');">⏹️ Parar IA</button>
      </div>
      <div class="field">
        <label>Classificação Revisada</label>
        <select id="inspAudCls_${escHtml(it.id)}" class="inline-input">${clsOpts.map(o => `<option value="${o}" ${clsVal === o ? 'selected' : ''}>${o || '— Manter Incorreto —'}</option>`).join('')}</select>
      </div>
      <div class="field">
        <label>Justificativa Técnica (CHM)</label>
        <textarea id="inspAudJus_${escHtml(it.id)}" rows="4" placeholder="Descreva a justificativa técnica...">${escHtml(jusVal)}</textarea>
      </div>
      <div class="field">
        <label>Evidência / Fonte Comprobatória</label>
        <input id="inspAudEvi_${escHtml(it.id)}" list="auditEvidenciaList" type="text" value="${escHtml(eviVal)}" placeholder="ASCAT, Carta Sinótica, Boia SiMCosta..." />
      </div>`;

    footEl.innerHTML = `
      <button type="button" class="btn" onclick="fecharModal('smmAuditInspectorBackdropV51')">Fechar</button>
      <button type="button" class="btn btn-primary" onclick="salvarInspectorAuditoriaV51('${escHtml(it.id)}')">💾 Aplicar Revisão &amp; Recalcular</button>`;
    back.classList.add('open');
  }

  function salvarInspectorAuditoriaV51(id) {
    const cSrc = document.getElementById(`inspAudCls_${id}`);
    const jSrc = document.getElementById(`inspAudJus_${id}`);
    const eSrc = document.getElementById(`inspAudEvi_${id}`);
    const cDst = document.getElementById(`aud_cls_${id}`);
    const jDst = document.getElementById(`aud_jus_${id}`);
    const eDst = document.getElementById(`aud_evi_${id}`);
    if (cSrc && cDst) cDst.value = cSrc.value;
    if (jSrc && jDst) jDst.value = jSrc.value;
    if (eSrc && eDst) eDst.value = eSrc.value;
    if (typeof global.registrarRascunhoAuditoria === 'function') global.registrarRascunhoAuditoria(id);
    if (typeof global.aplicarRevisaoAuditoriaIncorreto === 'function') {
      global.aplicarRevisaoAuditoriaIncorreto(id);
    }
    fecharModal('smmAuditInspectorBackdropV51');
  }

  /* --------------------------------------------------------------------------
     3. MOBILE APP PWA: BOTTOM NAV 5 DESTINOS, SWIPE ENGINE, CARDS & HUB SEÇÃO
     -------------------------------------------------------------------------- */
  function garantirContainersMobileV51() {
    if (typeof document === 'undefined') return;
    const host = document.querySelector('.views-host');
    if (!host) return;

    if (!document.getElementById('smmMobSubtabsBar')) {
      const subBar = document.createElement('div');
      subBar.id = 'smmMobSubtabsBar';
      subBar.className = 'smm-mob-subtabs-bar';
      host.insertBefore(subBar, host.firstChild);
    }

    if (!document.getElementById('smmMobHomeView')) {
      const hv = document.createElement('section');
      hv.id = 'smmMobHomeView';
      hv.className = 'smm-mob-view';
      host.appendChild(hv);
    }

    if (!document.getElementById('smmMobEquipeView')) {
      const ev = document.createElement('section');
      ev.id = 'smmMobEquipeView';
      ev.className = 'smm-mob-view';
      host.appendChild(ev);
    }

    if (!document.getElementById('smmMobSecaoHubView')) {
      const sv = document.createElement('section');
      sv.id = 'smmMobSecaoHubView';
      sv.className = 'smm-mob-view';
      host.appendChild(sv);
    }

    if (!document.getElementById('smmMobMaisView')) {
      const mv = document.createElement('section');
      mv.id = 'smmMobMaisView';
      mv.className = 'smm-mob-view';
      host.appendChild(mv);
    }

    // Backbar mobile dentro da Área Exclusiva para voltar facilmente ao Hub
    const wsBody = document.querySelector('#sectionWorkspaceBackdrop .section-ws-body');
    if (wsBody && !document.getElementById('smmMobSecBackbar')) {
      const bb = document.createElement('div');
      bb.id = 'smmMobSecBackbar';
      bb.className = 'smm-mob-sec-backbar smm-desktop-hidden';
      bb.innerHTML = `
        <button type="button" class="btn btn-xs btn-info" onclick="voltarHubSecaoMobileV51()">← Seção 12.2</button>
        <strong id="smmMobSecCurTitle" style="font-size:0.78rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Seção CH-12.2</strong>
        <button type="button" class="btn btn-xs btn-ghost" onclick="carregarDadosSecaoNuvem(true)">🔄</button>`;
      wsBody.insertBefore(bb, wsBody.firstChild);
    }

    // Bottom Navigation com os 5 destinos aprovados: Hoje | Transm. | Equipe | Seção 12.2 | Mais
    const nav = document.getElementById('smmMobileBottomNav');
    if (nav) {
      nav.innerHTML = `
        <button type="button" class="smm-mnav-btn active" data-mtab="hoje" onclick="definirAbaMobileV51('hoje','agora')"><span class="m-ico">🏠</span><span class="m-lbl">Hoje</span><span id="mobBadgeHoje" class="smm-mnav-badge">0%</span></button>
        <button type="button" class="smm-mnav-btn" data-mtab="transm" onclick="definirAbaMobileV51('transm','port')"><span class="m-ico">📡</span><span class="m-lbl">Transm.</span><span id="mobBadgeTransm" class="smm-mnav-badge is-warn">0/0</span></button>
        <button type="button" class="smm-mnav-btn" data-mtab="equipe" onclick="definirAbaMobileV51('equipe','chat')"><span class="m-ico">💬</span><span class="m-lbl">Equipe</span><span id="mobBadgeEquipe" class="smm-mnav-badge is-danger" style="display:none;">0</span></button>
        <button type="button" class="smm-mnav-btn" data-sup-only="1" data-mtab="secao" onclick="definirAbaMobileV51('secao','')"><span class="m-ico">🏛️</span><span class="m-lbl">Seção 12.2</span><span id="mobBadgeSecao" class="smm-mnav-badge is-danger" style="display:none;">0</span></button>
        <button type="button" class="smm-mnav-btn" data-mtab="mais" onclick="abrirMenuMaisMobileSheetV51()"><span class="m-ico">⋯</span><span class="m-lbl">Mais</span></button>`;
    }

    // Aplica comportamento Bottom Sheet aos modais rápidos no mobile
    ['smmMobileToolsBackdrop', 'meteoSupportBackdrop', 'bizuBackdrop', 'muralBackdrop'].forEach(id => {
      const bd = document.getElementById(id);
      if (bd) {
        bd.classList.add('smm-mob-sheet-mode');
        const mdl = bd.querySelector('.std-modal');
        if (mdl && !mdl.querySelector('.smm-sheet-handle')) {
          const h = document.createElement('div');
          h.className = 'smm-sheet-handle';
          mdl.insertBefore(h, mdl.firstChild);
        }
      }
    });
  }

  function voltarHubSecaoMobileV51() {
    mobSecScreen = '';
    if (typeof global.minimizarAreaSecao === 'function' && document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
      global.minimizarAreaSecao(true);
    }
    definirAbaMobileV51('secao', '');
  }

  function definirAbaMobileV51(tab, sub = '') {
    mobTab = tab || 'hoje';
    const def = SMM_MOB_NAV_MAP[mobTab];
    if (def && def.subs.length) {
      mobSub = sub && def.subs.some(s => s.key === sub) ? sub : def.subs[0].key;
    } else {
      mobSub = sub || '';
    }

    document.body.setAttribute('data-mob-tab', mobTab);
    document.body.setAttribute('data-mob-sub', mobSub);

    document.querySelectorAll('#smmMobileBottomNav .smm-mnav-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-mtab') === mobTab);
    });

    const hv = document.getElementById('smmMobHomeView');
    const ev = document.getElementById('smmMobEquipeView');
    const sv = document.getElementById('smmMobSecaoHubView');
    const mv = document.getElementById('smmMobMaisView');
    const subBar = document.getElementById('smmMobSubtabsBar');

    [hv, ev, sv, mv].forEach(el => el?.classList.remove('active'));

    // Sub-abas sticky
    if (subBar) {
      if (def && def.subs.length) {
        subBar.style.display = '';
        subBar.className = `smm-mob-subtabs-bar cols-${def.subs.length}`;
        subBar.innerHTML = def.subs.map(s => `
          <button type="button" class="smm-mob-subtab ${mobSub === s.key ? 'active' : ''}" onclick="definirAbaMobileV51('${mobTab}','${s.key}')">${escHtml(s.label)}</button>
        `).join('');
      } else {
        subBar.style.display = 'none';
      }
    }

    const ws = document.getElementById('sectionWorkspaceBackdrop');
    if (mobTab !== 'secao' && ws?.classList.contains('open') && typeof global.minimizarAreaSecao === 'function') {
      global.minimizarAreaSecao(true);
    }

    if (mobTab === 'hoje') {
      if (typeof global.trocarAbaPrincipal === 'function') global.trocarAbaPrincipal('checklist', true);
      if (mobSub === 'agora') {
        hv?.classList.add('active');
        renderizarHomeAgoraMobileV51(calcularResumoAgoraPlantaoV51());
      }
    } else if (mobTab === 'transm') {
      if (mobSub === 'port' || mobSub === 'safety') {
        if (typeof global.trocarAbaPrincipal === 'function') global.trocarAbaPrincipal('transmissoes', true);
      } else {
        if (typeof global.trocarAbaPrincipal === 'function') global.trocarAbaPrincipal('checklist', true);
      }
    } else if (mobTab === 'equipe') {
      document.querySelectorAll('.views-host > .view-section').forEach(v => v.classList.remove('active'));
      ev?.classList.add('active');
      renderizarEquipeMobileV51();
    } else if (mobTab === 'secao') {
      document.querySelectorAll('.views-host > .view-section').forEach(v => v.classList.remove('active'));
      sv?.classList.add('active');
      renderizarHubSecaoMobileV51();
    } else if (mobTab === 'mais') {
      document.querySelectorAll('.views-host > .view-section').forEach(v => v.classList.remove('active'));
      mv?.classList.add('active');
      renderizarMaisMobileV51();
    }

    const ctxChip = document.getElementById('btnMobContextSwitchV51');
    if (ctxChip) {
      ctxChip.textContent = mobTab === 'secao' ? '🏛️ CH-12.2 ▾' : '⚓ Plantão ▾';
    }
    try {
      if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, 0);
      const vh = document.querySelector('.views-host');
      if (vh && vh.scrollTo) vh.scrollTo(0, 0);
    } catch (_) {}
    atualizarBadgesMobileV51();
  }

  function renderizarHomeAgoraMobileV51(info) {
    const hv = document.getElementById('smmMobHomeView');
    if (!hv) return;
    const st = typeof global.getSmmStateV45 === 'function' ? global.getSmmStateV45() : global.state;
    const muralTop = (Array.isArray(st?.mural) ? st.mural : []).find(m => m.pinned) || st?.mural?.[0] || null;
    const nextTxt = info.nextTask ? `${info.nextTask.time} — ${info.nextTask.title}` : 'Todas as fainas do turno concluídas!';

    hv.innerHTML = `
      <div class="smm-mob-card is-hero">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="smm-now-pill">${escHtml(info.turnoLabel)}</span>
          <strong class="mono" style="font-size:0.86rem;color:#38bdf8;">${info.done}/${info.total} (${info.pct}%)</strong>
        </div>
        <div class="smm-mob-prog-track"><div class="smm-mob-prog-fill" style="width:${info.pct}%;"></div></div>
        <div style="display:flex;flex-direction:column;gap:2px;">
          <small style="font-size:0.68rem;color:var(--text-secondary);text-transform:uppercase;font-weight:700;">Próxima Faina / Ação Agora</small>
          <strong style="font-size:0.96rem;">${escHtml(nextTxt)}</strong>
        </div>
        <div style="display:flex;gap:8px;">
          ${info.nextTask ? `<button type="button" class="btn btn-primary" style="flex:1;font-weight:800;" onclick="marcarTarefaAgendada('${escHtml(info.nextTask.id)}','done')">✓ Concluir ${escHtml(info.nextTask.time)}</button>` : ''}
          <button type="button" class="btn" onclick="definirAbaMobileV51('hoje','checklist')">Ver Todas</button>
        </div>
      </div>

      <div class="smm-mob-carousel" data-no-swipe="1">
        <button type="button" class="smm-mob-qchip" data-lock-allow="1" onclick="iniciarNovoDiaTrabalhoSMM()"><span>☀️</span><span>Novo Dia</span></button>
        <button type="button" class="smm-mob-qchip" onclick="abrirModalIniciarTurno()"><span>⚓</span><span>Turno</span></button>
        <button type="button" class="smm-mob-qchip" onclick="definirAbaMobileV51('transm','bpmes')"><span>🚢</span><span>BPMEs</span></button>
        <button type="button" class="smm-mob-qchip" onclick="definirAbaMobileV51('transm','port')"><span>📡</span><span>Transm.</span></button>
        <button type="button" class="smm-mob-qchip" data-sup-only="1" onclick="abrirSecaoMobileSubAbaV51('cnpa')"><span>🚨</span><span>CNPA</span></button>
        <button type="button" class="smm-mob-qchip" data-sup-only="1" onclick="abrirSecaoMobileSubAbaV51('secao122','sitrep')"><span>📋</span><span>SITREP</span></button>
        <button type="button" class="smm-mob-qchip" data-sup-only="1" onclick="abrirSecaoMobileSubAbaV51('graficos')"><span>📊</span><span>SGQ</span></button>
        <button type="button" class="smm-mob-qchip" data-sup-only="1" onclick="abrirSecaoMobileSubAbaV51('comando')"><span>🎖️</span><span>Comando</span></button>
        <button type="button" class="smm-mob-qchip" onclick="abrirModalApoioMeteo()"><span>🛰️</span><span>Meteo</span></button>
        <button type="button" class="smm-mob-qchip" onclick="trocarAbaPrincipal('ramais')"><span>📞</span><span>Ramais</span></button>
        <button type="button" class="smm-mob-qchip" onclick="trocarAbaPrincipal('senhas')"><span>🔑</span><span>Senhas</span></button>
        <button type="button" class="smm-mob-qchip" onclick="trocarAbaPrincipal('bpme')"><span>🚢</span><span>Gestão BPME</span></button>
      </div>

      <div class="smm-mob-summary-grid">
        <button type="button" class="smm-mob-stat-card" onclick="definirAbaMobileV51('transm','bpmes')">
          <small>🚢 BPMEs em Vigor</small>
          <strong style="color:${info.bpmePend > 0 ? 'var(--warn)' : 'var(--success)'};">${info.bpmesTotal} ativa(s) • ${info.bpmePend} pend.</strong>
        </button>
        <button type="button" class="smm-mob-stat-card" onclick="definirAbaMobileV51('transm','port')">
          <small>🌊 Janela Ativa</small>
          <strong style="color:#38bdf8;">${escHtml(info.portWin)}</strong>
        </button>
        <button type="button" class="smm-mob-stat-card" data-sup-only="1" onclick="abrirSecaoMobileSubAbaV51('secao122')">
          <small>🏛️ Seção CH-12.2</small>
          <strong>Efetivo, SITREP &amp; RH</strong>
        </button>
        <button type="button" class="smm-mob-stat-card" data-sup-only="1" onclick="abrirSecaoMobileSubAbaV51('adestramento')">
          <small>🎓 Capacitação &amp; SMM</small>
          <strong>Papeletas &amp; OS</strong>
        </button>
      </div>

      ${muralTop ? `<div class="smm-mob-card" onclick="definirAbaMobileV51('equipe','mural')" style="cursor:pointer;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:0.80rem;color:#38bdf8;">📌 Recado Fixado no Mural</strong>
          <small style="color:var(--text-secondary);">Ver mural ›</small>
        </div>
        <div style="font-size:0.82rem;color:var(--text-primary);">${escHtml(muralTop.text || muralTop.msg || '')}</div>
      </div>` : ''}`;
  }

  function renderizarEquipeMobileV51() {
    const ev = document.getElementById('smmMobEquipeView');
    if (!ev) return;
    if (mobSub === 'chat') {
      ev.innerHTML = `<div class="smm-mob-card">
        <strong style="font-size:0.94rem;">💬 Chat em Tempo Real da Equipe</strong>
        <div style="font-size:0.80rem;color:var(--text-secondary);">Comunicação direta entre plantonistas, Previsores e Seção CH-12.2.</div>
        <button type="button" class="btn btn-primary" onclick="abrirChatEquipe()">Abrir Sala de Chat ao Vivo</button>
      </div>`;
    } else if (mobSub === 'mural') {
      const st = typeof global.getSmmStateV45 === 'function' ? global.getSmmStateV45() : global.state;
      const items = Array.isArray(st?.mural) ? st.mural.slice(0, 12) : [];
      ev.innerHTML = `<div class="smm-mob-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:0.94rem;">📌 Mural de Recados</strong>
          <button type="button" class="btn btn-xs btn-primary" onclick="abrirModalMural()">+ Novo Recado</button>
        </div>
        ${items.length ? items.map(m => `<div style="padding:8px 10px;border-radius:8px;background:var(--surface-2);border:1px solid var(--border-subtle);font-size:0.82rem;">
          <div>${m.pinned ? '📌 ' : ''}${escHtml(m.text || m.msg || '')}</div>
          <small style="color:var(--text-dim);">${escHtml(m.author || '')} ${escHtml(m.at || '')}</small>
        </div>`).join('') : '<div style="font-size:0.80rem;color:var(--text-secondary);">Nenhum recado publicado ainda.</div>'}
      </div>`;
    } else {
      ev.innerHTML = `<div class="smm-mob-card">
        <strong style="font-size:0.94rem;">🔔 Alertas &amp; Aprovações do Supervisor</strong>
        <div style="font-size:0.80rem;color:var(--text-secondary);">Solicitações RH, cadastros enviados pelo link geral, prazos IS e aprovações de capacitação.</div>
        <button type="button" class="btn btn-primary" onclick="if(typeof sectionUnlocked!=='undefined'&&sectionUnlocked){abrirModalAprovacoesSupervisorV46();}else{abrirLoginSecao();}">Abrir Central de Aprovações</button>
        <button type="button" class="btn" onclick="abrirSecaoMobileSubAbaV51('comando')">🎖️ Ver Central de Alertas no Comando</button>
      </div>`;
    }
  }

  function renderizarHubSecaoMobileV51() {
    const sv = document.getElementById('smmMobSecaoHubView');
    if (!sv) return;
    const unlocked = Boolean(typeof global.sectionUnlocked !== 'undefined' && global.sectionUnlocked);
    sv.innerHTML = `
      <div class="smm-mob-card" style="flex-direction:row;align-items:center;justify-content:space-between;">
        <div>
          <strong style="font-size:0.94rem;">🏛️ Área Exclusiva — Seção CH-12.2</strong>
          <small style="display:block;color:var(--text-secondary);">${unlocked ? '🟢 Sessão autenticada nesta tela' : '🔒 Requer login da Seção ao abrir um módulo'}</small>
        </div>
        ${unlocked ? '<button type="button" class="btn btn-xs btn-danger" onclick="fecharAreaSecao();renderizarHubSecaoMobileV51()">Sair</button>' : '<button type="button" class="btn btn-xs btn-primary" onclick="abrirLoginSecao()">Entrar</button>'}
      </div>

      <div class="smm-mob-list-title">Gestão CH-12.2 &amp; Operação</div>
      <div class="smm-mob-list-group">
        <button type="button" class="smm-mob-list-row" onclick="abrirSecaoMobileSubAbaV51('secao122')"><div class="smm-mob-list-row-left"><span>🏛️</span><div><strong>Seção CH-12.2 (Completa)</strong><small>Efetivo, Dossiê, SITREP 09:30, Fichas, Planilhas &amp; Links QR</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="abrirSecaoMobileSubAbaV51('adestramento')"><div class="smm-mob-list-row-left"><span>🎓</span><div><strong>Capacitação &amp; SMM (Completa)</strong><small>Papeletas, Efetivo SMM, Ordens de Serviço &amp; Links</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="abrirSecaoMobileSubAbaV51('cnpa')"><div class="smm-mob-list-row-left"><span>🚨</span><div><strong>Alertas CNPA (Últimos 3 anos)</strong><small>Emitir alerta, planilha METAR/Boias &amp; acervo</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="if(typeof sectionUnlocked!=='undefined'&&sectionUnlocked){abrirModalAgendaV46();}else{window.__smmPendingSecSubTabV51='secao122';abrirLoginSecao();}"><div class="smm-mob-list-row-left"><span>📅</span><div><strong>Agenda CH-12.2</strong><small>Compromissos da Seção &amp; sincronização .ICS</small></div></div><span>›</span></button>
      </div>

      <div class="smm-mob-list-title">SGQ &amp; Análises</div>
      <div class="smm-mob-list-group">
        <button type="button" class="smm-mob-list-row" onclick="abrirSecaoMobileSubAbaV51('graficos')"><div class="smm-mob-list-row-left"><span>📊</span><div><strong>Gráficos SGQ</strong><small>Avisos (IAAMT), Meteoromarinha 24h/48h &amp; Fichas ID</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="abrirSecaoMobileSubAbaV51('comando')"><div class="smm-mob-list-row-left"><span>🎖️</span><div><strong>Painel do Comando</strong><small>Metas, Aprovações, Produtividade, Lições &amp; Apresentação</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="abrirTriagemAuditoriaMobileV51()"><div class="smm-mob-list-row-left"><span>🔎</span><div><strong>Triagem Auditoria SGQ</strong><small>Revisar incorretos passo-a-passo com IA Gemini</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="abrirSecaoMobileSubAbaV51('arquivos')"><div class="smm-mob-list-row-left"><span>📁</span><div><strong>Arquivos &amp; Planilhas Geradas</strong><small>Consulta por Ano/Mês (upload em lote recomendado no Desktop)</small></div></div><span>›</span></button>
      </div>

      <div class="smm-mob-list-title">Administração &amp; Desktop</div>
      <div class="smm-mob-list-group">
        <button type="button" class="smm-mob-list-row" onclick="abrirSecaoMobileSubAbaV51('usuarios')"><div class="smm-mob-list-row-left"><span>👥</span><div><strong>Usuários &amp; Permissões</strong><small>Operadores e Supervisores</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="if(typeof sectionUnlocked!=='undefined'&&sectionUnlocked){abrirModalConfigSecaoV47();}else{window.__smmPendingSecSubTabV51='secao122';abrirLoginSecao();}"><div class="smm-mob-list-row-left"><span>⚙️</span><div><strong>Configurações &amp; Drive 5 TB</strong><small>Ponte Google Drive, Chave Dados, Oficiais &amp; Ficha</small></div></div><span>›</span></button>
      </div>`;
  }

  function abrirSecaoMobileSubAbaV51(subAba, innerPanel = '') {
    mobSecScreen = subAba;
    if (typeof global.sectionUnlocked !== 'undefined' && global.sectionUnlocked) {
      if (typeof global.abrirWorkspaceSecao === 'function') global.abrirWorkspaceSecao();
      if (typeof global.trocarSubAbaSecao === 'function') global.trocarSubAbaSecao(subAba);
      if (subAba === 'secao122' && innerPanel && typeof global.trocarSubPainelSecao122 === 'function') {
        setTimeout(() => global.trocarSubPainelSecao122(innerPanel), 40);
      }
      const titEl = document.getElementById('smmMobSecCurTitle');
      const mapT = {
        secao122: 'Seção CH-12.2', adestramento: 'Capacitação & SMM', cnpa: 'Alertas CNPA (3 anos)',
        graficos: 'Gráficos SGQ', comando: 'Painel Comando', auditoria: 'Auditoria SGQ',
        arquivos: 'Arquivos & Planilhas', atendimento: 'Atendimento', usuarios: 'Usuários', tarefas: 'Admin & Sistema'
      };
      if (titEl) titEl.textContent = mapT[subAba] || 'Seção CH-12.2';
    } else {
      global.__smmPendingSecSubTabV51 = subAba;
      global.__smmPendingSecInnerV51 = innerPanel;
      if (typeof global.abrirLoginSecao === 'function') global.abrirLoginSecao();
    }
  }

  /* Triagem Guiada Passo-a-Passo Mobile para Auditoria SGQ */
  function abrirTriagemAuditoriaMobileV51() {
    abrirSecaoMobileSubAbaV51('auditoria');
    setTimeout(renderizarTriagemAuditoriaMobileV51, 80);
  }

  function renderizarTriagemAuditoriaMobileV51() {
    if (!isMobileViewportV51()) return;
    const host = document.getElementById('secSubAuditoria');
    if (!host) return;
    let box = document.getElementById('smmMobAuditTriageBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'smmMobAuditTriageBox';
      box.className = 'smm-mob-triage-card smm-desktop-hidden';
      host.insertBefore(box, host.firstChild);
    }
    const items = (global.sectionData?.auditoriaIncorretos || []).filter(x => !String(x.statusAtual || '').startsWith('REVISADO'));
    if (!items.length) {
      box.innerHTML = '<strong>✅ Triagem Auditoria SGQ concluída!</strong><small style="color:var(--text-secondary);">Nenhum item pendente de revisão.</small>';
      return;
    }
    if (mobTriageIndex >= items.length) mobTriageIndex = 0;
    if (mobTriageIndex < 0) mobTriageIndex = items.length - 1;
    const it = items[mobTriageIndex];
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="badge badge-danger">Pendente ${mobTriageIndex + 1} de ${items.length}</span>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-xs" onclick="moverTriagemMobileV51(-1)">‹ Ant.</button>
          <button type="button" class="btn btn-xs" onclick="moverTriagemMobileV51(1)">Próx. ›</button>
        </div>
      </div>
      <strong style="font-size:0.94rem;">${it.modulo === 'AVISOS' ? `⚠️ Aviso ${escHtml(it.numAviso || '')}` : `🌊 ${escHtml(it.parametro || '')}`} — ${escHtml(it.area || '')}</strong>
      <div style="font-size:0.78rem;color:var(--text-secondary);">
        <div><b>Previsto:</b> ${escHtml(it.previsto || '—')}</div>
        <div><b>Observado:</b> ${escHtml(it.observado || '—')}</div>
        <div><b>Diagnóstico:</b> ${escHtml(it.diagnostico || '—')}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="btn btn-sm btn-primary" style="flex:1;" onclick="abrirSlideOverAuditoriaV51('${escHtml(it.id)}')">🔎 Revisar / IA Gemini</button>
      </div>`;
  }

  function moverTriagemMobileV51(delta) {
    mobTriageIndex += delta;
    renderizarTriagemAuditoriaMobileV51();
  }

  function renderizarMaisMobileV51() {
    const mv = document.getElementById('smmMobMaisView');
    if (!mv) return;
    let sess = null;
    try { if (typeof smmAuthSession !== 'undefined' && smmAuthSession) sess = smmAuthSession; } catch (_) {}
    if (!sess && typeof global.smmAuthSession === 'object' && global.smmAuthSession) sess = global.smmAuthSession;
    const acctEmail = sess?.email || '';
    const acctName = sess?.fullName || acctEmail || 'Sessão ativa';
    const isSup = Boolean(sess?.isSupervisor || (typeof global.sectionUnlocked !== 'undefined' && global.sectionUnlocked));
    const masterOpen = typeof global.masterAuthEstaDesbloqueadaV57 === 'function' && global.masterAuthEstaDesbloqueadaV57();
    const perfilDesc = `${isSup ? '🛡️ Supervisor CH-12.2' : '⚓ Serviço SMM'}${masterOpen ? ' • 👑 Mestre Ativa' : ''}${acctEmail && acctName !== acctEmail ? ` • ${acctEmail}` : ''}`;

    mv.innerHTML = `
      <div class="smm-mob-card" style="flex-direction:row;align-items:center;justify-content:space-between;">
        <div>
          <strong style="font-size:0.94rem;">🧭 Ferramentas do Plantão &amp; Preferências</strong>
          <small style="display:block;color:var(--text-secondary);">Passagem, consultas meteorológicas, escalas e aparência do app</small>
        </div>
      </div>

      <div class="smm-mob-list-title">Conta &amp; Sessão</div>
      <div class="smm-mob-list-group">
        <div class="smm-mob-list-row" style="cursor:default;">
          <div class="smm-mob-list-row-left">
            <span>👤</span>
            <div>
              <strong>${escHtml(acctName)}</strong>
              <small>${escHtml(perfilDesc)}</small>
            </div>
          </div>
        </div>
        <button id="mobMaisLogoutBtnV58" type="button" class="smm-mob-list-row smm-mob-row-danger" onclick="sairContaSupabaseAuth()">
          <div class="smm-mob-list-row-left">
            <span>🚪</span>
            <div>
              <strong>Sair / Trocar Conta</strong>
              <small>Encerrar sessão, trancar Chave Mestra/Admin e entrar em outra conta</small>
            </div>
          </div>
          <span>›</span>
        </button>
      </div>

      <div class="smm-mob-list-title">Serviço &amp; Apoio ao Plantão</div>
      <div class="smm-mob-list-group">
        <button type="button" class="smm-mob-list-row" onclick="abrirModalContingenciaMeteoroSMM()"><div class="smm-mob-list-row-left"><span>🛟</span><div><strong>Contingência Meteoromarinha</strong><small>Gerar MIKE, SISGEODEF, PORT, Satélites, DATAMETE e Site</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="abrirModalAlertasPopupSMM()"><div class="smm-mob-list-row-left"><span>🔔</span><div><strong>Criar Aviso com Horário</strong><small>Programar recado na tela e prazos PORT</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="abrirModalIniciarTurno()"><div class="smm-mob-list-row-left"><span>⚓</span><div><strong>Iniciar / Assumir Turno</strong><small>Diurno (07:30) ou Noturno (19:00)</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="trocarAbaPrincipal('passagem')"><div class="smm-mob-list-row-left"><span>📋</span><div><strong>Passagem de Serviço</strong><small>Livro de passagem A4 &amp; escala</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="abrirModalApoioMeteo()"><div class="smm-mob-list-row-left"><span>🛰️</span><div><strong>Apoio Meteo (METAR / Boias / GOES)</strong><small>Consultas rápidas em tempo real</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="trocarAbaPrincipal('bandeiras')"><div class="smm-mob-list-row-left"><span>🚩</span><div><strong>Sinais de Bandeira CIS</strong><small>Quadro do dia</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="trocarAbaPrincipal('ramais')"><div class="smm-mob-list-row-left"><span>📞</span><div><strong>Ramais CHM</strong><small>Telefones úteis da OM</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="trocarAbaPrincipal('limpeza')"><div class="smm-mob-list-row-left"><span>🧹</span><div><strong>Escala de Limpeza</strong><small>Divisão semanal</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="trocarAbaPrincipal('senhas')"><div class="smm-mob-list-row-left"><span>🔑</span><div><strong>Senhas do Plantão</strong><small>PCs, celular de serviço e softwares</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="trocarAbaPrincipal('bpme')"><div class="smm-mob-list-row-left"><span>🚢</span><div><strong>Central de Gestão BPME</strong><small>Papeletas, Planilha Portal .XLSX e Estatísticas</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="trocarAbaPrincipal('sinotica')"><div class="smm-mob-list-row-left"><span>🗺️</span><div><strong>Carta Sinótica (Minuta &amp; VGF)</strong><small>Crossfade de cartas anteriores, Guia Didático e .VGF 7.5.1</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="abrirModalBizu()"><div class="smm-mob-list-row-left"><span>📖</span><div><strong>Bizu &amp; Regras Rápidas</strong><small>Procedimentos do SMM</small></div></div><span>›</span></button>
      </div>

      <div class="smm-mob-list-title">Aplicativo &amp; Aparência</div>
      <div class="smm-mob-list-group">
        <button type="button" class="smm-mob-list-row" onclick="if(typeof sincronizarChecklistAgoraSMM==='function'){sincronizarChecklistAgoraSMM();}else if(typeof forcarSincronizacaoNuvem==='function'){forcarSincronizacaoNuvem('pull');}"><div class="smm-mob-list-row-left"><span>🔄</span><div><strong>Sincronizar Agora (Celular ↔ Desktop)</strong><small>Enviar pendências e puxar checklist ao vivo</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="alternarTemaRapidoV51()"><div class="smm-mob-list-row-left"><span>🌗</span><div><strong>Tema da Tela</strong><small>Alternar Claro Neutro / Dark Grafite</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="ativarOuAlternarAudio()"><div class="smm-mob-list-row-left"><span>🔊</span><div><strong>Alertas Sonoros</strong><small>Ligar ou silenciar alarmes do plantão</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="if(typeof abrirBuscaRapidaSMM==='function'){abrirBuscaRapidaSMM();}else if(typeof openQuickSearch==='function'){openQuickSearch();}"><div class="smm-mob-list-row-left"><span>🔍</span><div><strong>Busca Universal</strong><small>Encontrar fainas, BPMEs, militares ou docs</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="if(typeof abrirAjudaIaSMM==='function')abrirAjudaIaSMM()"><div class="smm-mob-list-row-left"><span>🤖</span><div><strong>Ajuda IA do Sistema</strong><small>Como operar funções do SMM</small></div></div><span>›</span></button>
        <button type="button" class="smm-mob-list-row" onclick="acionarInstalacaoPwaSMM()"><div class="smm-mob-list-row-left"><span>📲</span><div><strong>Instalar App PWA</strong><small>Adicionar ícone na tela inicial</small></div></div><span>›</span></button>
      </div>`;
  }

  function abrirMenuMaisMobileSheetV51() {
    definirAbaMobileV51('mais', '');
  }

  function abrirSheetContextoMobileV51() {
    if (!aplicarVisibilidadePorPerfilSupabaseV559()) {
      definirAbaMobileV51('hoje', 'agora');
      return;
    }
    if (mobTab === 'secao') {
      definirAbaMobileV51('hoje', 'agora');
    } else {
      definirAbaMobileV51('secao', '');
    }
  }

  function atualizarBadgesMobileV51() {
    const syncB = (srcId, dstId) => {
      const s = document.getElementById(srcId);
      const d = document.getElementById(dstId);
      if (s && d) {
        d.textContent = s.textContent;
        d.style.display = s.style.display === 'none' || !s.textContent || s.textContent === '0' ? 'none' : '';
      }
    };
    const bChk = document.getElementById('badgeTabChecklist');
    const mHoje = document.getElementById('mobBadgeHoje');
    if (bChk && mHoje) mHoje.textContent = bChk.textContent;

    const bTx = document.getElementById('badgeTabTransmissoes');
    const mTx = document.getElementById('mobBadgeTransm');
    if (bTx && mTx) mTx.textContent = bTx.textContent;

    syncB('chatUnreadBadge', 'mobBadgeEquipe');
    syncB('sec122MainBadge', 'mobBadgeSecao');
  }

  /* --------------------------------------------------------------------------
     4. MOTOR DE SWIPE HORIZONTAL MOBILE (TRABA DE EIXO + RESPEITO A GRAFICOS)
     -------------------------------------------------------------------------- */
  function initSwipeNavMobileV51() {
    if (typeof document === 'undefined' || global.__smmSwipeBoundV51) return;
    global.__smmSwipeBoundV51 = true;

    let sx = 0, sy = 0, st = 0, blocked = false;

    document.addEventListener('touchstart', ev => {
      if (!isMobileViewportV51() || !ev.touches || ev.touches.length !== 1) { blocked = true; return; }
      const tgt = ev.target;
      if (!tgt || tgt.closest('[data-no-swipe], canvas, svg, input, select, textarea, .smm-mob-carousel, .sec-table-wrap, .bpme-table, .modal-backdrop.open')) {
        // Permite swipe apenas se estiver no workspace aberto (não em modais rápidos)
        const ws = tgt.closest('#sectionWorkspaceBackdrop.open');
        if (!ws || tgt.closest('[data-no-swipe], canvas, svg, input, select, textarea, .sec-table-wrap')) {
          blocked = true;
          return;
        }
      }
      // Ignora se algum ancestral tiver rolagem horizontal própria ativa
      let cur = tgt;
      while (cur && cur !== document.body) {
        if (cur.scrollWidth > cur.clientWidth + 16) {
          const ovx = window.getComputedStyle(cur).overflowX;
          if (ovx === 'auto' || ovx === 'scroll') { blocked = true; return; }
        }
        cur = cur.parentElement;
      }
      blocked = false;
      sx = ev.touches[0].clientX;
      sy = ev.touches[0].clientY;
      st = Date.now();
    }, { passive: true });

    document.addEventListener('touchend', ev => {
      if (blocked || !isMobileViewportV51() || !ev.changedTouches || !ev.changedTouches.length) return;
      const dx = ev.changedTouches[0].clientX - sx;
      const dy = ev.changedTouches[0].clientY - sy;
      const dt = Date.now() - st;
      if (dt > 550 || Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.45) return;

      const dir = dx < 0 ? 1 : -1; // esquerda = avançar sub-aba, direita = voltar sub-aba
      const def = SMM_MOB_NAV_MAP[mobTab];
      if (def && def.subs.length) {
        const idx = def.subs.findIndex(s => s.key === mobSub);
        const nextIdx = idx + dir;
        if (nextIdx >= 0 && nextIdx < def.subs.length) {
          if (navigator.vibrate) try { navigator.vibrate(10); } catch (_) {}
          definirAbaMobileV51(mobTab, def.subs[nextIdx].key);
          return;
        }
      }
      // Se estiver nas extremidades das sub-abas, navega entre Hoje -> Transm -> Equipe -> Seção
      const order = ['hoje', 'transm', 'equipe', 'secao'];
      const tIdx = order.indexOf(mobTab);
      if (tIdx >= 0) {
        const nTabIdx = tIdx + dir;
        if (nTabIdx >= 0 && nTabIdx < order.length) {
          if (navigator.vibrate) try { navigator.vibrate(10); } catch (_) {}
          definirAbaMobileV51(order[nTabIdx], '');
        }
      }
    }, { passive: true });
  }

  /* --------------------------------------------------------------------------
     5. INTERCEPTADORES & SINCRONIZAÇÃO DE CICLO DE VIDA (ZERO REGRESSÃO)
     -------------------------------------------------------------------------- */
  function instalarInterceptadoresShellV51() {
    if (global.__smmShellHooksV51) return;
    global.__smmShellHooksV51 = true;

    ['trocarAbaPrincipal', 'trocarSubAbaSecao', 'abrirWorkspaceSecao', 'minimizarAreaSecao', 'fecharAreaSecao', 'fecharModal', 'abrirModalContingenciaMeteoroSMM', 'fecharModalContingenciaMeteoroSMM', 'abrirModalAlertasPopupSMM', 'abrirModalAgendaV46', 'abrirModalConfigSecaoV47', 'abrirModalConfig'].forEach(fn => {
      const orig = global[fn];
      if (typeof orig !== 'function') return;
      global[fn] = function (...args) {
        const res = orig.apply(this, args);
        if (fn === 'trocarAbaPrincipal' && isMobileViewportV51() && ['passagem', 'bandeiras', 'ramais', 'limpeza', 'senhas', 'bpme', 'sinotica'].includes(args[0]) && !args[1]) {
          ['smmMobHomeView', 'smmMobEquipeView', 'smmMobSecaoHubView', 'smmMobMaisView'].forEach(id => {
            document.getElementById(id)?.classList.remove('active');
          });
          const sb = document.getElementById('smmMobSubtabsBar');
          if (sb) sb.style.display = 'none';
        }
        setTimeout(() => {
          sincronizarEstadoNavV51();
          atualizarBadgesMobileV51();
          if (fn === 'abrirWorkspaceSecao' && global.__smmPendingSecSubTabV51) {
            const pend = global.__smmPendingSecSubTabV51;
            const pendInner = global.__smmPendingSecInnerV51 || '';
            global.__smmPendingSecSubTabV51 = '';
            global.__smmPendingSecInnerV51 = '';
            if (typeof global.trocarSubAbaSecao === 'function') global.trocarSubAbaSecao(pend);
            if (pend === 'secao122' && pendInner && typeof global.trocarSubPainelSecao122 === 'function') {
              setTimeout(() => global.trocarSubPainelSecao122(pendInner), 50);
            }
          }
          const dsbLock = document.getElementById('dsbLockBtnV51');
          const dsbDot = document.getElementById('dsbLockDot');
          const unl = Boolean(typeof global.sectionUnlocked !== 'undefined' && global.sectionUnlocked);
          if (dsbDot) dsbDot.textContent = unl ? '🟢' : '🔒';
          if (dsbLock) {
            const lbl = dsbLock.querySelector('.smm-dsb-lbl');
            if (lbl) lbl.textContent = unl ? 'Bloquear Seção' : 'Entrar na Seção';
          }
        }, 25);
        return res;
      };
    });

    ['renderizarTudo', 'atualizarContadoresTopo', 'renderizarChecklistFainas'].forEach(fn => {
      const orig = global[fn];
      if (typeof orig !== 'function') return;
      global[fn] = function (...args) {
        const res = orig.apply(this, args);
        if (fn === 'trocarAbaPrincipal' && isMobileViewportV51() && ['passagem', 'bandeiras', 'ramais', 'limpeza', 'senhas', 'bpme', 'sinotica'].includes(args[0]) && !args[1]) {
          ['smmMobHomeView', 'smmMobEquipeView', 'smmMobSecaoHubView', 'smmMobMaisView'].forEach(id => {
            document.getElementById(id)?.classList.remove('active');
          });
          const sb = document.getElementById('smmMobSubtabsBar');
          if (sb) sb.style.display = 'none';
        }
        setTimeout(() => {
          atualizarHeroPlantaoV51();
          sincronizarEstadoNavV51();
          atualizarBadgesMobileV51();
        }, 20);
        return res;
      };
    });

    if (typeof global.renderizarAuditoriaIncorretos === 'function') {
      const origAud = global.renderizarAuditoriaIncorretos;
      global.renderizarAuditoriaIncorretos = function (...args) {
        const res = origAud.apply(this, args);
        setTimeout(() => {
          injetarBotaoInspectorAuditoriaV51();
          renderizarTriagemAuditoriaMobileV51();
        }, 20);
        return res;
      };
    }

    if (typeof global.abrirChatEquipe === 'function') {
      const origChat = global.abrirChatEquipe;
      global.abrirChatEquipe = function (...args) {
        document.getElementById('chatDrawerBackdrop')?.classList.add('smm-slide-over');
        return origChat.apply(this, args);
      };
    }
  }

  function injetarBotaoInspectorAuditoriaV51() {
    const tbody = document.getElementById('secAuditTableBody');
    if (!tbody) return;
    tbody.querySelectorAll('tr[id^="aud_row_"]').forEach(tr => {
      const id = tr.id.replace('aud_row_', '');
      const lastTd = tr.lastElementChild;
      if (!lastTd || lastTd.querySelector('.smm-insp-btn-v51')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-xs btn-info smm-insp-btn-v51';
      btn.title = 'Abrir Inspector lateral completo (Slide-Over)';
      btn.textContent = '🔎';
      btn.style.marginLeft = '3px';
      btn.onclick = () => abrirSlideOverAuditoriaV51(id);
      lastTd.appendChild(btn);
    });
  }

  function initShellMobileV51() {
    if (typeof document === 'undefined') return;
    // Em rotas públicas (?sitrep=1, ?cadastro=1, ?pesquisa=1, ?ficha=, ?adest=, ?modo=checklist), não injeta sidebar/bottom nav
    const qs = new URLSearchParams(window.location.search || '');
    if (qs.get('sitrep') === '1' || qs.get('cadastro') === '1' || qs.get('pesquisa') === '1' || qs.has('pesquisa') || qs.has('ficha') || qs.has('adest') || qs.get('modo') === 'checklist') {
      return;
    }

    restaurarEstadoSidebarV51();
    construirDesktopShellV51();
    garantirContainersMobileV51();
    const syncDot = document.getElementById('cloudSyncDot');
    if (syncDot && !syncDot.__smmClickBoundV51) {
      syncDot.__smmClickBoundV51 = true;
      syncDot.style.cursor = 'pointer';
      syncDot.title = 'Clique para sincronizar agora (Celular ↔ Desktop)';
      syncDot.onclick = () => {
        if (typeof global.sincronizarChecklistAgoraSMM === 'function') global.sincronizarChecklistAgoraSMM();
      };
    }
    initSwipeNavMobileV51();
    instalarInterceptadoresShellV51();
    atualizarHeroPlantaoV51();
    sincronizarEstadoNavV51();

    if (isMobileViewportV51()) {
      definirAbaMobileV51('hoje', 'agora');
    } else {
      atualizarBadgesMobileV51();
    }

    window.addEventListener('resize', () => {
      if (isMobileViewportV51()) {
        if (!document.body.getAttribute('data-mob-tab')) definirAbaMobileV51('hoje', 'agora');
      } else {
        document.getElementById('smmMobHomeView')?.classList.remove('active');
        document.getElementById('smmMobEquipeView')?.classList.remove('active');
        document.getElementById('smmMobSecaoHubView')?.classList.remove('active');
        document.getElementById('smmMobMaisView')?.classList.remove('active');
      }
    });
  }

  // Exposição global
  global.alternarSidebarDesktopV51 = alternarSidebarDesktopV51;
  global.alternarTemaRapidoV51 = alternarTemaRapidoV51;
  global.selecionarTemaCabecalhoV52 = selecionarTemaCabecalhoV52;
  global.atualizarBotaoTemaTopbarV51 = atualizarBotaoTemaTopbarV51;
  global.navegarSidebarPlantaoV51 = navegarSidebarPlantaoV51;
  global.navegarSidebarSecaoV51 = navegarSidebarSecaoV51;
  global.alternarMenuMaisDesktopV51 = alternarMenuMaisDesktopV51;
  global.fecharMenuMaisDesktopV51 = fecharMenuMaisDesktopV51;
  global.abrirSlideOverAuditoriaV51 = abrirSlideOverAuditoriaV51;
  global.salvarInspectorAuditoriaV51 = salvarInspectorAuditoriaV51;
  global.definirAbaMobileV51 = definirAbaMobileV51;
  global.voltarHubSecaoMobileV51 = voltarHubSecaoMobileV51;
  global.abrirSecaoMobileSubAbaV51 = abrirSecaoMobileSubAbaV51;
  global.abrirTriagemAuditoriaMobileV51 = abrirTriagemAuditoriaMobileV51;
  global.moverTriagemMobileV51 = moverTriagemMobileV51;
  global.abrirMenuMaisMobileSheetV51 = abrirMenuMaisMobileSheetV51;
  global.abrirSheetContextoMobileV51 = abrirSheetContextoMobileV51;
  global.atualizarHeroPlantaoV51 = atualizarHeroPlantaoV51;
  global.sincronizarEstadoNavV51 = sincronizarEstadoNavV51;
  global.renderizarMaisMobileV51 = renderizarMaisMobileV51;
  global.aplicarVisibilidadePorPerfilSupabaseV559 = aplicarVisibilidadePorPerfilSupabaseV559;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initShellMobileV51);
    } else {
      initShellMobileV51();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
