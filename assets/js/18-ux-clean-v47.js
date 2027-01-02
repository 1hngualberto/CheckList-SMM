/* ============================================================================
   MODULO 18: UX CLEAN, DRAG & DROP, RADIO .ODT, CONFIG SECAO & MONITOR 30MIN v47.0
   - Drag & Drop universal para anexar Avisos/Documentos (Area Comum e Exclusiva)
   - Seletor de data exclusivo para Controle de Transmissoes -> Radio (.ODT)
   - Popup automatico 30 min apos concluir todas as fainas do turno ativo
   - Central unica de Configuracoes da Area Exclusiva (#secSettingsModalV47)
   - Feedback tatil leve em dispositivos moveis (navigator.vibrate)
   ============================================================================ */
(function (global) {
  'use strict';

  const SMM_POST_CHK_STORAGE_KEY_V47 = 'smm_post_chk_docs_v47';
  const THIRTY_MIN_MS_V47 = 30 * 60 * 1000;
  let postChecklistTimerIdV47 = null;

  function toastV47(msg, type = 'info') {
    if (typeof global.mostrarToast === 'function') global.mostrarToast(msg, type);
  }

  function vibrarFeedbackSmmV47(ms = 12) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch (_) {}
  }

  /* --------------------------------------------------------------------------
     1. DRAG & DROP UNIVERSAL PARA 100% DOS ANEXOS DO SISTEMA (v65.0)
     -------------------------------------------------------------------------- */
  const _QUICK_DROP_SVC_MAP_V65 = {
    btnTopbarAttachDayV58: { cat: 'avisos', fromSec: false },
    btnCommonAttachDayV47: { cat: 'avisos', fromSec: false },
    btnTxAttachCompV47: { cat: 'auto', fromSec: false },
    btnSecAttachHereV47: { cat: 'auto', fromSec: true },
    btnSecAvisosExtraV47: { cat: 'avisos', fromSec: true },
    btnSecMeteoroExtraV47: { cat: 'meteoromarinha', fromSec: true }
  };

  function _eventoTemArquivosV65(ev) {
    const dt = ev && ev.dataTransfer;
    if (!dt) return false;
    if (dt.files && dt.files.length > 0) return true;
    const types = dt.types;
    if (!types) return false;
    for (let i = 0; i < types.length; i++) {
      if (String(types[i]) === 'Files') return true;
    }
    return false;
  }

  function _arquivoCompativelComAcceptV65(file, acceptStr) {
    const acc = String(acceptStr || '').trim();
    if (!acc) return true;
    const tokens = acc.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    if (!tokens.length) return true;
    const name = String(file?.name || '').toLowerCase();
    const mime = String(file?.type || '').toLowerCase();
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      if (tk === '*/*' || tk === '*') return true;
      if (tk.startsWith('.')) {
        if (name.endsWith(tk)) return true;
      } else if (tk.endsWith('/*')) {
        const pref = tk.slice(0, -1);
        if (mime && mime.startsWith(pref)) return true;
      } else if (mime && mime === tk) {
        return true;
      } else if (tk === 'text/plain' && name.endsWith('.txt')) {
        return true;
      } else if (tk === 'application/pdf' && name.endsWith('.pdf')) {
        return true;
      } else if (tk === 'application/vnd.oasis.opendocument.text' && name.endsWith('.odt')) {
        return true;
      }
    }
    return false;
  }

  function injetarArquivosNoInputFileV65(inputEl, fileList) {
    if (!inputEl || String(inputEl.tagName || '').toUpperCase() !== 'INPUT' || String(inputEl.type || '').toLowerCase() !== 'file') {
      return false;
    }
    if (inputEl.disabled) return false;
    const rawFiles = Array.from(fileList || []);
    if (!rawFiles.length) return false;

    const acceptStr = String(inputEl.getAttribute?.('accept') || inputEl.accept || '').trim();
    const validFiles = acceptStr ? rawFiles.filter(f => _arquivoCompativelComAcceptV65(f, acceptStr)) : rawFiles;
    if (!validFiles.length) {
      toastV47(`⚠️ Arquivo incompatível com este campo (aceita: ${acceptStr}).`, 'warn');
      return false;
    }
    const chosen = inputEl.multiple ? validFiles : [validFiles[0]];
    if (typeof DataTransfer !== 'function') return false;
    const dt = new DataTransfer();
    chosen.forEach(f => dt.items.add(f));
    try {
      inputEl.files = dt.files;
    } catch (_) {
      return false;
    }
    vibrarFeedbackSmmV47(15);
    inputEl.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function _resolverAlvoDropAnexoV65(target) {
    if (!target || target.nodeType !== 1 || typeof target.closest !== 'function') return null;
    if (target.closest('#sinDropZone, #mmContDropZone, #adestOsDropBanner, #bpmeV56DigitDropzone, [ondrop]')) {
      return null;
    }

    const svcEl = target.closest('[data-drop-cat], #btnTopbarAttachDayV58, #btnCommonAttachDayV47, #btnTxAttachCompV47, #btnSecAttachHereV47, #btnSecAvisosExtraV47, #btnSecMeteoroExtraV47');
    if (svcEl) {
      const quick = _QUICK_DROP_SVC_MAP_V65[svcEl.id];
      const cat = svcEl.getAttribute('data-drop-cat') || quick?.cat || 'auto';
      const fromSec = svcEl.hasAttribute('data-drop-sec')
        ? (svcEl.getAttribute('data-drop-sec') === '1')
        : Boolean(quick?.fromSec);
      return { mode: 'svc', el: svcEl, cat, fromSec };
    }

    if (String(target.tagName || '').toUpperCase() === 'INPUT' && String(target.type || '').toLowerCase() === 'file') {
      return { mode: 'input', el: target, inputEl: target };
    }

    const lbl = target.closest('label');
    if (lbl) {
      const forId = lbl.getAttribute('for');
      const byFor = forId ? document.getElementById(forId) : null;
      const inside = lbl.querySelector('input[type="file"]');
      const fileInp = (byFor && String(byFor.type || '').toLowerCase() === 'file') ? byFor : inside;
      if (fileInp) return { mode: 'input', el: lbl, inputEl: fileInp };
    }

    const btn = target.closest('button, [role="button"], a.btn, .smm-drop-target');
    if (btn) {
      const directId = btn.getAttribute('data-drop-file-input');
      let fileInp = directId ? document.getElementById(directId) : null;
      if (!fileInp) {
        const onClk = String(btn.getAttribute('onclick') || '');
        const m = onClk.match(/getElementById\(\s*['"]([^'"]+)['"]\s*\)/);
        if (m && m[1]) fileInp = document.getElementById(m[1]);
      }
      if (fileInp && String(fileInp.tagName || '').toUpperCase() === 'INPUT' && String(fileInp.type || '').toLowerCase() === 'file') {
        return { mode: 'input', el: btn, inputEl: fileInp };
      }
    }

    const box = target.closest('.field, .bpme-v56-dropzone, #subMouraQuickImportPanelV64, .smm-file-box, .svc-drop-card');
    if (box) {
      const filesInBox = box.querySelectorAll('input[type="file"]');
      if (filesInBox.length === 1) {
        return { mode: 'input', el: box, inputEl: filesInBox[0] };
      }
    }
    return null;
  }

  let _activeHoverDropElV65 = null;
  function _limparHoverDropV65() {
    if (_activeHoverDropElV65) {
      try { _activeHoverDropElV65.classList.remove('smm-drop-hover'); } catch (_) {}
      _activeHoverDropElV65 = null;
    }
  }

  function vincularDropzoneAnexoV47(el, category = 'auto', opts = {}) {
    if (!el) return false;
    if (category && !el.getAttribute('data-drop-cat')) el.setAttribute('data-drop-cat', category);
    if (opts && opts.fromSection !== undefined && !el.hasAttribute('data-drop-sec')) {
      el.setAttribute('data-drop-sec', opts.fromSection ? '1' : '0');
    }
    instalarDragDropAnexosV47();
    return true;
  }

  function instalarDragDropAnexosV47() {
    if (typeof document === 'undefined') return 0;
    if (global.__smmUniversalDropInstalledV65) return 1;
    global.__smmUniversalDropInstalledV65 = true;

    const onDragEnterOrOver = (ev) => {
      if (!_eventoTemArquivosV65(ev)) return;
      const res = _resolverAlvoDropAnexoV65(ev.target);
      if (!res) {
        if (_activeHoverDropElV65 && (!ev.target || !_activeHoverDropElV65.contains(ev.target))) {
          _limparHoverDropV65();
        }
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.dataTransfer) {
        try { ev.dataTransfer.dropEffect = 'copy'; } catch (_) {}
      }
      if (_activeHoverDropElV65 !== res.el) {
        _limparHoverDropV65();
        _activeHoverDropElV65 = res.el;
        _activeHoverDropElV65.classList.add('smm-drop-hover');
      }
    };

    const onDragLeave = (ev) => {
      if (!_activeHoverDropElV65) return;
      const rel = ev.relatedTarget;
      if (!rel || (typeof rel === 'object' && !_activeHoverDropElV65.contains(rel))) {
        _limparHoverDropV65();
      }
    };

    const onDrop = (ev) => {
      const hasFiles = _eventoTemArquivosV65(ev);
      _limparHoverDropV65();
      if (!hasFiles) return;
      const res = _resolverAlvoDropAnexoV65(ev.target);
      if (!res) return;
      const files = ev?.dataTransfer?.files;
      if (!files || !files.length) return;
      ev.preventDefault();
      ev.stopPropagation();

      if (res.mode === 'svc') {
        if (typeof global.enviarAnexosServico === 'function') {
          vibrarFeedbackSmmV47(15);
          global.enviarAnexosServico(res.cat || 'auto', { files }, Boolean(res.fromSec), {});
          toastV47(`📎 ${files.length} arquivo(s) recebido(s) por arraste!`);
        }
        return;
      }
      if (res.mode === 'input' && res.inputEl) {
        injetarArquivosNoInputFileV65(res.inputEl, files);
      }
    };

    document.addEventListener('dragenter', onDragEnterOrOver, false);
    document.addEventListener('dragover', onDragEnterOrOver, false);
    document.addEventListener('dragleave', onDragLeave, false);
    document.addEventListener('drop', onDrop, false);
    document.addEventListener('dragend', _limparHoverDropV65, false);
    return 1;
  }

  /* --------------------------------------------------------------------------
     2. CONTROLE DE TRANSMISSOES PARA A RADIO (COM ESCOLHA DE DATA)
     -------------------------------------------------------------------------- */
  function abrirModalDataOdtRadioV47() {
    const modal = document.getElementById('txRadioDateModalV47');
    const inp = document.getElementById('txRadioDateInputV47');
    const st = typeof global.getSmmStateV45 === 'function' ? global.getSmmStateV45() : global.state;
    const fallbackIso = (st?.txDate && /^\d{4}-\d{2}-\d{2}$/.test(st.txDate))
      ? st.txDate
      : new Date().toISOString().slice(0, 10);
    if (inp) inp.value = fallbackIso;
    if (modal) {
      modal.classList.add('open');
      return true;
    }
    if (typeof global.baixarDocTransmissoes === 'function') {
      global.baixarDocTransmissoes(true, fallbackIso);
    }
    return false;
  }

  function definirAtalhoDataOdtRadioV47(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + Number(offsetDays || 0));
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const inp = document.getElementById('txRadioDateInputV47');
    if (inp) inp.value = `${y}-${m}-${day}`;
  }

  function confirmarGerarOdtRadioV47() {
    const inp = document.getElementById('txRadioDateInputV47');
    const chosen = (inp?.value || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(chosen)) {
      toastV47('⚠️ Escolha uma data válida para gerar o documento da Rádio.', 'warn');
      return false;
    }
    if (typeof global.fecharModal === 'function') global.fecharModal('txRadioDateModalV47');
    else document.getElementById('txRadioDateModalV47')?.classList.remove('open');
    if (typeof global.baixarDocTransmissoes === 'function') {
      global.baixarDocTransmissoes(true, chosen);
    }
    return true;
  }

  /* --------------------------------------------------------------------------
     3. MONITOR DE 30 MINUTOS POS-CHECKLIST CONCLUIDO (POR TURNO ATIVO)
     -------------------------------------------------------------------------- */
  function lerRegistroPostChecklistV47() {
    try {
      const raw = localStorage.getItem(SMM_POST_CHK_STORAGE_KEY_V47);
      const parsed = raw ? JSON.parse(raw) : null;
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function salvarRegistroPostChecklistV47(obj) {
    try { localStorage.setItem(SMM_POST_CHK_STORAGE_KEY_V47, JSON.stringify(obj || {})); } catch (_) {}
  }

  function avaliarChecklistConcluidoTurnoV47(nowDate = null) {
    const now = nowDate instanceof Date ? nowDate : new Date();
    const st = typeof global.getSmmStateV45 === 'function' ? global.getSmmStateV45() : global.state;
    if (!st) return { completed: false, shift: 'DIURNO', shiftKey: '', reason: 'no_state' };

    const hr = now.getHours();
    const isDiurno = hr >= 7 && hr < 19;
    const shift = isDiurno ? 'DIURNO' : 'NOTURNO';
    const dayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const shiftKey = `${dayIso}_${shift}`;

    const tasks = typeof global.getSmmScheduledTasksV45 === 'function'
      ? global.getSmmScheduledTasksV45()
      : (Array.isArray(global.DEFAULT_SCHEDULED_TASKS) ? global.DEFAULT_SCHEDULED_TASKS : []);
    const activeTasks = tasks.filter(t => {
      if (typeof global.isTaskActiveToday === 'function' && !global.isTaskActiveToday(t, now)) return false;
      const hrTask = parseInt(String(t.time || '08:00').split(':')[0], 10);
      if (Number.isNaN(hrTask)) return true;
      return isDiurno ? (hrTask >= 7 && hrTask < 19) : (hrTask >= 19 || hrTask < 7);
    });

    const stMap = st.taskStates || {};
    const fixedPending = activeTasks.filter(t => {
      const s = stMap[t.id]?.status || 'pending';
      return s !== 'done' && s !== 'na';
    });

    const mmRounds = Array.isArray(st.mmRounds) ? st.mmRounds : [];
    const targetRegex = isDiurno ? /12z/i : /00z/i;
    const targetRounds = mmRounds.filter(r => targetRegex.test(String(r?.name || r?.id || '')));
    let mmPendingCount = 0;
    targetRounds.forEach(run => {
      const steps = typeof global.getSmmMeteoroStepsV45 === 'function'
        ? global.getSmmMeteoroStepsV45(run)
        : (Array.isArray(global.METEOROMARINHA_STEPS) ? global.METEOROMARINHA_STEPS : []);
      steps.forEach(s => {
        if (!s.optional && !(run.checks && run.checks[s.id]?.done)) mmPendingCount++;
      });
    });

    const completed = (activeTasks.length > 0 || targetRounds.length > 0) && fixedPending.length === 0 && mmPendingCount === 0;
    return {
      completed,
      shift,
      shiftKey,
      fixedTotal: activeTasks.length,
      fixedPending: fixedPending.length,
      mmRoundsCount: targetRounds.length,
      mmPending: mmPendingCount
    };
  }

  function abrirPopupDocsPosChecklistV47() {
    instalarDragDropAnexosV47();
    const modal = document.getElementById('smmPostChecklistDocsModalV47');
    if (modal) modal.classList.add('open');
  }

  function adiarPopupDocsPosChecklistV47(minutes = 15) {
    const rec = lerRegistroPostChecklistV47();
    rec.snoozeUntil = Date.now() + Math.max(1, Number(minutes || 15)) * 60 * 1000;
    salvarRegistroPostChecklistV47(rec);
    if (typeof global.fecharModal === 'function') global.fecharModal('smmPostChecklistDocsModalV47');
    else document.getElementById('smmPostChecklistDocsModalV47')?.classList.remove('open');
    toastV47(`⏰ Lembrete adiado por ${minutes} minutos.`);
  }

  function marcarDocsAnexadosHojeV47() {
    const evalRes = avaliarChecklistConcluidoTurnoV47();
    const rec = lerRegistroPostChecklistV47();
    rec.shiftKey = (rec.completedAt && rec.shiftKey) ? rec.shiftKey : (evalRes.shiftKey || rec.shiftKey);
    rec.dismissed = true;
    rec.shown = true;
    salvarRegistroPostChecklistV47(rec);
    if (typeof global.fecharModal === 'function') global.fecharModal('smmPostChecklistDocsModalV47');
    else document.getElementById('smmPostChecklistDocsModalV47')?.classList.remove('open');
    toastV47('✅ Obrigado! Lembrete encerrado para este turno.');
  }

  function verificarTimerDocsPosChecklistV47(nowMsOverride = null) {
    const nowMs = typeof nowMsOverride === 'number' ? nowMsOverride : Date.now();
    const evalRes = avaliarChecklistConcluidoTurnoV47(new Date(nowMs));
    let rec = lerRegistroPostChecklistV47();

    if (rec.shiftKey !== evalRes.shiftKey) {
      rec = { shiftKey: evalRes.shiftKey, completedAt: 0, snoozeUntil: 0, dismissed: false, shown: false };
    }

    if (!evalRes.completed) {
      if (rec.completedAt) {
        rec.completedAt = 0;
        rec.shown = false;
        salvarRegistroPostChecklistV47(rec);
      }
      return { action: 'pending', evalRes, rec };
    }

    if (!rec.completedAt) {
      rec.completedAt = nowMs;
      salvarRegistroPostChecklistV47(rec);
      return { action: 'started_timer', evalRes, rec };
    }

    if (rec.dismissed) return { action: 'dismissed', evalRes, rec };
    if (rec.snoozeUntil && nowMs < rec.snoozeUntil) return { action: 'snoozed', evalRes, rec };

    const elapsed = nowMs - rec.completedAt;
    if (elapsed >= THIRTY_MIN_MS_V47 && (!rec.shown || (rec.snoozeUntil && nowMs >= rec.snoozeUntil))) {
      rec.shown = true;
      rec.snoozeUntil = 0;
      salvarRegistroPostChecklistV47(rec);
      abrirPopupDocsPosChecklistV47();
      return { action: 'popup_opened', evalRes, rec };
    }
    return { action: 'waiting', elapsedMs: elapsed, evalRes, rec };
  }

  function iniciarMonitorPostChecklistDocsV47() {
    if (postChecklistTimerIdV47) return;
    postChecklistTimerIdV47 = setInterval(() => {
      try { verificarTimerDocsPosChecklistV47(); } catch (_) {}
    }, 30000);
  }

  /* --------------------------------------------------------------------------
     4. CENTRAL UNICA DE CONFIGURACOES DA AREA EXCLUSIVA
     -------------------------------------------------------------------------- */
  function atualizarCamposModalConfigSecaoV47() {
    const lblGuide = document.getElementById('secCfgGuideStatusLblV47');
    if (lblGuide && typeof global.obterEstadoModoGuiaSMM === 'function') {
      lblGuide.textContent = global.obterEstadoModoGuiaSMM() ? 'LIGADO' : 'DESLIGADO';
    }
    const lblAdmin = document.getElementById('secCfgAdminStatusLblV47');
    if (lblAdmin && typeof global.estaModoAdminAtivoV45 === 'function') {
      lblAdmin.textContent = global.estaModoAdminAtivoV45() ? 'DESBLOQUEADO' : 'BLOQUEADO';
    }
    const trashBadge = document.getElementById('secCfgTrashBadgeV47');
    const mainTrash = document.getElementById('secTrashCountBadge');
    if (trashBadge && mainTrash) trashBadge.textContent = mainTrash.textContent || '0';
    const accLbl = document.getElementById('secCfgAccountLblV58');
    if (accLbl) {
      let sess = null;
      try { if (typeof smmAuthSession !== 'undefined' && smmAuthSession) sess = smmAuthSession; } catch (_) {}
      if (!sess && typeof global.smmAuthSession === 'object' && global.smmAuthSession) sess = global.smmAuthSession;
      if (sess?.email) {
        accLbl.textContent = `Conectado: ${sess.email} (${sess.isSupervisor ? 'Supervisor CH-12.2' : 'Serviço SMM'})`;
      } else {
        accLbl.textContent = '';
      }
    }
    if (typeof global.obterConfigDriveBridgeSMM === 'function') {
      const dcfg = global.obterConfigDriveBridgeSMM();
      const caps = (typeof window !== 'undefined' && window.smmR2GatewayCapabilitiesV55) || (typeof globalThis !== 'undefined' && globalThis.smmR2GatewayCapabilitiesV55) || null;
      const proxyReady = Boolean(caps?.driveProxyConfigured || dcfg.useWorkerProxy);
      const uEl = document.getElementById('cfgDriveWebAppUrlV51');
      const tEl = document.getElementById('cfgDriveTokenV51');
      const sEl = document.getElementById('cfgDriveAutoSheetsV51');
      const oEl = document.getElementById('cfgDriveOffloadMbV51');
      const bEl = document.getElementById('cfgDriveStatusBadgeV51');
      if (uEl && !uEl.matches(':focus')) uEl.value = dcfg.webAppUrl || '';
      if (tEl && !tEl.matches(':focus')) {
        if (proxyReady) {
          tEl.value = '';
          tEl.disabled = true;
          tEl.placeholder = 'Secret SMM_BRIDGE_TOKEN ativo no Cloudflare Worker (nunca salvo no navegador)';
        } else {
          tEl.disabled = false;
          tEl.value = dcfg.token || '';
          tEl.placeholder = 'Modo legado: configure SMM_BRIDGE_TOKEN no Worker para blindar';
        }
      }
      if (sEl) sEl.checked = dcfg.autoArchiveSheets !== false;
      if (oEl && !oEl.matches(':focus')) oEl.value = String(dcfg.offloadLargeMb || 0);
      if (bEl) {
        if (proxyReady && dcfg.enabled) {
          bEl.textContent = '🟢 Proxy Seguro Ativo (5 TB)';
          bEl.className = 'badge badge-success';
        } else if (proxyReady) {
          bEl.textContent = '🛡️ Proxy Pronto (Salve URL)';
          bEl.className = 'badge badge-info';
        } else if (dcfg.enabled) {
          bEl.textContent = '⚠️ Modo Legado (migre SMM_BRIDGE_TOKEN p/ Worker)';
          bEl.className = 'badge badge-warn';
        } else {
          bEl.textContent = 'Desconectado';
          bEl.className = 'badge badge-muted';
        }
      }
    }
    if (typeof global.obterConfigApiCh11V52 === 'function') {
      const ccfg = global.obterConfigApiCh11V52();
      const buEl = document.getElementById('cfgCh11BaseUrlV52');
      const akEl = document.getElementById('cfgCh11ApiKeyV52');
      const ahEl = document.getElementById('cfgCh11AuthHeaderV52');
      const apEl = document.getElementById('cfgCh11AuthPrefixV52');
      const ptEl = document.getElementById('cfgCh11ParamTokenV52');
      const enEl = document.getElementById('cfgCh11EnabledV52');
      const ajEl = document.getElementById('cfgCh11Adjust10mV52');
      const stEl = document.getElementById('cfgCh11StatusBadgeV52');
      if (buEl && !buEl.matches(':focus')) buEl.value = ccfg.baseUrl || '';
      if (akEl && !akEl.matches(':focus')) akEl.value = ccfg.apiKey || '';
      if (ahEl && !ahEl.matches(':focus')) ahEl.value = ccfg.authHeader || 'Authorization';
      if (apEl && !apEl.matches(':focus')) apEl.value = ccfg.authPrefix != null ? ccfg.authPrefix : 'Bearer ';
      if (ptEl && !ptEl.matches(':focus')) ptEl.value = ccfg.paramToken || '';
      if (enEl) enEl.checked = Boolean(ccfg.enabled);
      if (ajEl) ajEl.checked = Boolean(ccfg.adjust10m);
      if (stEl) {
        stEl.textContent = ccfg.enabled ? '🟢 API CH-11 Ativa (Proxy Seguro)' : 'Pronto (Configure Secret CH11_API_KEY)';
        stEl.className = `badge ${ccfg.enabled ? 'badge-success' : 'badge-muted'}`;
      }
      if (akEl && !akEl.matches(':focus')) {
        akEl.value = '';
        akEl.placeholder = 'Secret CH11_API_KEY no Cloudflare Worker (nunca salva no navegador/nuvem)';
      }
    }
  }

  function abrirModalConfigSecaoV47() {
    const modal = document.getElementById('secSettingsModalV47');
    if (modal) modal.classList.add('open');
    atualizarCamposModalConfigSecaoV47();
    if (typeof global.atualizarPainelConfigPastaBpmeV56 === 'function') global.atualizarPainelConfigPastaBpmeV56();
    if (typeof global.obterCapabilitiesR2GatewayV55 === 'function') {
      global.obterCapabilitiesR2GatewayV55(true).then(() => {
        if (modal?.classList?.contains('open')) atualizarCamposModalConfigSecaoV47();
      }).catch(() => {});
    }
  }

  function copiarComandoSecretDriveV55() {
    const cmd = 'cf workers secrets update SMM_BRIDGE_TOKEN --worker smm-r2-gateway --type secret_text --text "COLE_SEU_TOKEN_AQUI"';
    if (typeof global.copiarTexto === 'function') {
      global.copiarTexto(cmd, '🔑 Comando cf CLI copiado! Troque COLE_SEU_TOKEN_AQUI pelo seu SMM_BRIDGE_TOKEN (ou cadastre no painel Cloudflare → Workers → Variables and Secrets).');
    } else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(cmd).catch(() => {});
    }
  }

  async function salvarConfigDriveBridgeUiV51(forceHealth = false) {
    if (typeof global.salvarConfigDriveBridgeSMM !== 'function') return;
    const caps = (typeof global.obterCapabilitiesR2GatewayV55 === 'function')
      ? await global.obterCapabilitiesR2GatewayV55(Boolean(forceHealth)).catch(() => null)
      : ((typeof window !== 'undefined' && window.smmR2GatewayCapabilitiesV55) || null);
    const proxyReady = Boolean(caps?.driveProxyConfigured);
    const webAppUrl = (document.getElementById('cfgDriveWebAppUrlV51')?.value || '').trim();
    const token = proxyReady ? '' : (document.getElementById('cfgDriveTokenV51')?.value || '').trim();
    const autoArchiveSheets = Boolean(document.getElementById('cfgDriveAutoSheetsV51')?.checked);
    const offloadLargeMb = Math.max(0, Number(document.getElementById('cfgDriveOffloadMbV51')?.value || 0));
    const urlReady = Boolean(webAppUrl || caps?.driveUrlConfigured);
    const saved = await global.salvarConfigDriveBridgeSMM({
      enabled: Boolean(urlReady && (proxyReady || token)),
      webAppUrl,
      token,
      autoArchiveSheets,
      offloadLargeMb
    });
    // Atualiza apenas os badges/campos se o modal ainda estiver aberto — NUNCA reabre o modal se o usuário já fechou!
    atualizarCamposModalConfigSecaoV47();
    const diagEl = document.getElementById('cfgDriveTestDiagV51');
    if (diagEl && saved.enabled) {
      diagEl.style.display = 'none';
    }
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(saved.enabled
        ? (proxyReady ? '☁️ Ponte Google Drive 5 TB salva com Proxy Seguro no Worker!' : '☁️ Ponte Google Drive 5 TB salva e ativada!')
        : '💾 Configurações da Ponte Drive salvas (preencha URL e configure SMM_BRIDGE_TOKEN no Worker).');
    }
  }

  async function testarDriveBridgeUiV51() {
    const bEl = document.getElementById('cfgDriveStatusBadgeV51');
    const diagEl = document.getElementById('cfgDriveTestDiagV51');
    if (bEl) { bEl.textContent = '⏳ Testando...'; bEl.className = 'badge badge-warn'; }
    if (diagEl) { diagEl.style.display = 'none'; diagEl.textContent = ''; }
    await salvarConfigDriveBridgeUiV51(true);
    if (typeof global.testarConexaoDriveBridgeSMM !== 'function') return;
    if (typeof global.mostrarToast === 'function') global.mostrarToast('⏳ Testando conexão com Google Drive 5 TB...');
    const res = await global.testarConexaoDriveBridgeSMM();
    if (res?.ok) {
      const viaProxy = res?.via === 'worker_proxy';
      if (bEl) {
        bEl.textContent = viaProxy ? '🟢 Proxy Seguro Ativo (5 TB)' : '⚠️ Conectado (Modo Legado)';
        bEl.className = `badge ${viaProxy ? 'badge-success' : 'badge-warn'}`;
      }
      atualizarCamposModalConfigSecaoV47();
      if (diagEl) {
        diagEl.style.display = 'block';
        diagEl.style.color = 'var(--success, #10b981)';
        diagEl.textContent = `✅ Conectado à pasta "${res.rootName || 'SMM_CH122_ACERVO'}" no Google Drive (${res.service || 'SMM Bridge'}) via ${viaProxy ? '/proxy/drive (Worker Secret)' : 'chamada direta legada'}.`;
      }
      if (typeof global.mostrarToast === 'function') global.mostrarToast(`✅ Google Drive 5 TB conectado! Pasta: ${res.rootName || 'SMM_CH122_ACERVO'}`);
    } else {
      const errMsg = String(res?.error || 'verifique URL e Token');
      let hint = 'Confira se a URL termina em /exec e se o Apps Script foi implantado como App da Web com acesso "Qualquer pessoa".';
      if (/INVALID_TOKEN/i.test(errMsg)) {
        hint = 'O Secret SMM_BRIDGE_TOKEN está diferente da propriedade salva nas Configurações do Projeto no Apps Script.';
      } else if (res?.via === 'direct_legacy' && /Failed to fetch|NetworkError|CORS/i.test(errMsg)) {
        hint = 'O Secret SMM_BRIDGE_TOKEN ainda não está ativo no Cloudflare Worker (driveProxyConfigured: false), então o navegador tentou chamar script.google.com diretamente e sofreu bloqueio de CORS. Cadastre SMM_BRIDGE_TOKEN no Worker (botão 🔑 Copiar Comando Secret Worker ou no painel Cloudflare → Workers & Pages → smm-r2-gateway → Settings → Variables and Secrets) para ativar /proxy/drive e eliminar o erro de CORS.';
      } else if (/HTTP 40[134]/i.test(errMsg)) {
        hint = 'A implantação não está pública ("Qualquer pessoa"), a URL /exec está incorreta ou falta permissão de Supervisor.';
      }
      if (bEl) { bEl.textContent = '⚠️ Falha no teste'; bEl.className = 'badge badge-danger'; }
      if (diagEl) {
        diagEl.style.display = 'block';
        diagEl.style.color = 'var(--danger, #f87171)';
        diagEl.textContent = `❌ Motivo: ${errMsg}. 💡 ${hint}`;
      }
      if (typeof global.mostrarToast === 'function') global.mostrarToast(`❌ Erro ao conectar Drive: ${errMsg}`);
    }
  }

  async function salvarConfigApiCh11UiV52() {
    if (typeof global.salvarConfigApiCh11V52 !== 'function') return null;
    const baseUrl = (document.getElementById('cfgCh11BaseUrlV52')?.value || '').trim();
    const apiKey = (document.getElementById('cfgCh11ApiKeyV52')?.value || '').trim();
    const authHeader = (document.getElementById('cfgCh11AuthHeaderV52')?.value || 'Authorization').trim();
    const authPrefix = document.getElementById('cfgCh11AuthPrefixV52')?.value ?? 'Bearer ';
    const paramToken = (document.getElementById('cfgCh11ParamTokenV52')?.value || '').trim();
    const enabled = Boolean(document.getElementById('cfgCh11EnabledV52')?.checked);
    const adjust10m = Boolean(document.getElementById('cfgCh11Adjust10mV52')?.checked);
    const saved = await global.salvarConfigApiCh11V52({
      enabled,
      baseUrl,
      apiKey,
      authHeader,
      authPrefix,
      paramToken,
      adjust10m
    });
    const akEl = document.getElementById('cfgCh11ApiKeyV52');
    if (akEl) akEl.value = '';
    atualizarCamposModalConfigSecaoV47();
    const diagEl = document.getElementById('cfgCh11TestDiagV52');
    if (diagEl && saved.enabled) diagEl.style.display = 'none';
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(saved.enabled
        ? '🛟 Config CH-11 salva! Autenticação usa o Secret CH11_API_KEY no Cloudflare Worker (zero exposição no cliente).'
        : '💾 Config CH-11 salva (informe URL Base + ative; chave fica no Worker Secret CH11_API_KEY).');
    }
    return saved;
  }

  async function testarApiCh11UiV52() {
    const stEl = document.getElementById('cfgCh11StatusBadgeV52');
    const diagEl = document.getElementById('cfgCh11TestDiagV52');
    if (stEl) { stEl.textContent = '⏳ Testando CH-11...'; stEl.className = 'badge badge-warn'; }
    if (diagEl) { diagEl.style.display = 'none'; diagEl.textContent = ''; }
    const saved = await salvarConfigApiCh11UiV52();
    if (typeof global.testarConexaoApiCh11V52 !== 'function') return;
    const res = await global.testarConexaoApiCh11V52(saved || undefined);
    if (res?.ok) {
      if (stEl) { stEl.textContent = '🟢 API CH-11 Conectada (Proxy)'; stEl.className = 'badge badge-success'; }
      if (diagEl) {
        diagEl.style.display = 'block';
        diagEl.style.color = 'var(--success, #10b981)';
        diagEl.textContent = `✅ Conexão validada via /proxy/ch11 (HTTP ${res.status || 200}) — ${res.count || 0} registro(s) recente(s) retornado(s).`;
      }
      if (typeof global.mostrarToast === 'function') global.mostrarToast(`✅ API CH-11 conectada (${res.count || 0} leituras)!`);
    } else {
      const errMsg = String(res?.error || 'verifique URL e Secret CH11_API_KEY no Worker');
      if (stEl) { stEl.textContent = '⚠️ Falha no teste'; stEl.className = 'badge badge-danger'; }
      if (diagEl) {
        diagEl.style.display = 'block';
        diagEl.style.color = 'var(--danger, #dc2626)';
        diagEl.textContent = `❌ ${errMsg}`;
      }
      if (typeof global.mostrarToast === 'function') global.mostrarToast(`❌ API CH-11: ${errMsg}`);
    }
  }

  function initUxCleanV47() {
    instalarDragDropAnexosV47();
    iniciarMonitorPostChecklistDocsV47();
  }

  global.vibrarFeedbackSmmV47 = vibrarFeedbackSmmV47;
  global.vincularDropzoneAnexoV47 = vincularDropzoneAnexoV47;
  global.instalarDragDropAnexosV47 = instalarDragDropAnexosV47;
  global.injetarArquivosNoInputFileV65 = injetarArquivosNoInputFileV65;
  global._resolverAlvoDropAnexoV65 = _resolverAlvoDropAnexoV65;
  global.abrirModalDataOdtRadioV47 = abrirModalDataOdtRadioV47;
  global.definirAtalhoDataOdtRadioV47 = definirAtalhoDataOdtRadioV47;
  global.confirmarGerarOdtRadioV47 = confirmarGerarOdtRadioV47;
  global.avaliarChecklistConcluidoTurnoV47 = avaliarChecklistConcluidoTurnoV47;
  global.verificarTimerDocsPosChecklistV47 = verificarTimerDocsPosChecklistV47;
  global.abrirPopupDocsPosChecklistV47 = abrirPopupDocsPosChecklistV47;
  global.adiarPopupDocsPosChecklistV47 = adiarPopupDocsPosChecklistV47;
  global.marcarDocsAnexadosHojeV47 = marcarDocsAnexadosHojeV47;
  global.abrirModalConfigSecaoV47 = abrirModalConfigSecaoV47;
  global.copiarComandoSecretDriveV55 = copiarComandoSecretDriveV55;
  global.salvarConfigDriveBridgeUiV51 = salvarConfigDriveBridgeUiV51;
  global.testarDriveBridgeUiV51 = testarDriveBridgeUiV51;
  global.salvarConfigApiCh11UiV52 = salvarConfigApiCh11UiV52;
  global.testarApiCh11UiV52 = testarApiCh11UiV52;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initUxCleanV47);
    } else {
      initUxCleanV47();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
