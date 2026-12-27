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
     1. DRAG & DROP UNIVERSAL PARA ANEXAR ARQUIVOS / AVISOS
     -------------------------------------------------------------------------- */
  function vincularDropzoneAnexoV47(el, category = 'auto', opts = {}) {
    if (!el || el.dataset?.v47DropBound === '1') return false;
    if (el.dataset) el.dataset.v47DropBound = '1';

    const stopAndHover = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      el.classList.add('smm-drop-hover');
    };
    const removeHover = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      el.classList.remove('smm-drop-hover');
    };

    el.addEventListener('dragenter', stopAndHover);
    el.addEventListener('dragover', stopAndHover);
    el.addEventListener('dragleave', removeHover);
    el.addEventListener('drop', (ev) => {
      removeHover(ev);
      const files = ev?.dataTransfer?.files;
      if (!files || !files.length) return;
      const resolvedCat = el.getAttribute?.('data-drop-cat') || category || 'auto';
      const fromSec = opts.fromSection !== undefined
        ? Boolean(opts.fromSection)
        : (el.getAttribute?.('data-drop-sec') === '1');
      if (typeof global.enviarAnexosServico === 'function') {
        vibrarFeedbackSmmV47(15);
        global.enviarAnexosServico(resolvedCat, { files }, fromSec, opts.extra || {});
        toastV47(`📎 ${files.length} arquivo(s) recebido(s) por arraste!`);
      }
    });
    return true;
  }

  function instalarDragDropAnexosV47() {
    if (typeof document === 'undefined') return 0;
    let count = 0;
    const bindings = [
      { id: 'btnCommonAttachDayV47', cat: 'avisos', fromSection: false },
      { id: 'btnTxAttachCompV47', cat: 'auto', fromSection: false },
      { id: 'btnSecAttachHereV47', cat: 'auto', fromSection: true },
      { id: 'btnSecAvisosExtraV47', cat: 'avisos', fromSection: true },
      { id: 'btnSecMeteoroExtraV47', cat: 'meteoromarinha', fromSection: true }
    ];
    bindings.forEach(b => {
      const el = document.getElementById(b.id);
      if (el && vincularDropzoneAnexoV47(el, b.cat, { fromSection: b.fromSection })) count++;
    });

    document.querySelectorAll('.svc-drop-card[data-drop-cat], .smm-postchk-drop-card[data-drop-cat]').forEach(card => {
      const cat = card.getAttribute('data-drop-cat') || 'auto';
      const fromSec = card.getAttribute('data-drop-sec') === '1';
      if (vincularDropzoneAnexoV47(card, cat, { fromSection: fromSec })) count++;
    });
    return count;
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
    if (typeof global.obterConfigDriveBridgeSMM === 'function') {
      const dcfg = global.obterConfigDriveBridgeSMM();
      const uEl = document.getElementById('cfgDriveWebAppUrlV51');
      const tEl = document.getElementById('cfgDriveTokenV51');
      const sEl = document.getElementById('cfgDriveAutoSheetsV51');
      const oEl = document.getElementById('cfgDriveOffloadMbV51');
      const bEl = document.getElementById('cfgDriveStatusBadgeV51');
      if (uEl && !uEl.matches(':focus')) uEl.value = dcfg.webAppUrl || '';
      if (tEl && !tEl.matches(':focus')) tEl.value = dcfg.token || '';
      if (sEl) sEl.checked = dcfg.autoArchiveSheets !== false;
      if (oEl && !oEl.matches(':focus')) oEl.value = String(dcfg.offloadLargeMb || 0);
      if (bEl) {
        bEl.textContent = dcfg.enabled ? '🟢 Ativo (5 TB)' : 'Desconectado';
        bEl.className = `badge ${dcfg.enabled ? 'badge-success' : 'badge-muted'}`;
      }
    }
  }

  function abrirModalConfigSecaoV47() {
    const modal = document.getElementById('secSettingsModalV47');
    if (modal) modal.classList.add('open');
    atualizarCamposModalConfigSecaoV47();
  }

  async function salvarConfigDriveBridgeUiV51() {
    if (typeof global.salvarConfigDriveBridgeSMM !== 'function') return;
    const webAppUrl = (document.getElementById('cfgDriveWebAppUrlV51')?.value || '').trim();
    const token = (document.getElementById('cfgDriveTokenV51')?.value || '').trim();
    const autoArchiveSheets = Boolean(document.getElementById('cfgDriveAutoSheetsV51')?.checked);
    const offloadLargeMb = Math.max(0, Number(document.getElementById('cfgDriveOffloadMbV51')?.value || 0));
    const saved = await global.salvarConfigDriveBridgeSMM({
      enabled: Boolean(webAppUrl && token),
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
      global.mostrarToast(saved.enabled ? '☁️ Ponte Google Drive 5 TB salva e ativada!' : '💾 Configurações da Ponte Drive salvas (preencha URL + Token para ativar).');
    }
  }

  async function testarDriveBridgeUiV51() {
    const bEl = document.getElementById('cfgDriveStatusBadgeV51');
    const diagEl = document.getElementById('cfgDriveTestDiagV51');
    if (bEl) { bEl.textContent = '⏳ Testando...'; bEl.className = 'badge badge-warn'; }
    if (diagEl) { diagEl.style.display = 'none'; diagEl.textContent = ''; }
    await salvarConfigDriveBridgeUiV51();
    if (typeof global.testarConexaoDriveBridgeSMM !== 'function') return;
    if (typeof global.mostrarToast === 'function') global.mostrarToast('⏳ Testando conexão com Google Drive 5 TB...');
    const res = await global.testarConexaoDriveBridgeSMM();
    if (res?.ok) {
      if (bEl) { bEl.textContent = '🟢 Conectado (5 TB)'; bEl.className = 'badge badge-success'; }
      if (diagEl) {
        diagEl.style.display = 'block';
        diagEl.style.color = 'var(--success, #10b981)';
        diagEl.textContent = `✅ Conectado à pasta "${res.rootName || 'SMM_CH122_ACERVO'}" no Google Drive (${res.service || 'SMM Bridge'}).`;
      }
      if (typeof global.mostrarToast === 'function') global.mostrarToast(`✅ Google Drive 5 TB conectado! Pasta: ${res.rootName || 'SMM_CH122_ACERVO'}`);
    } else {
      const errMsg = String(res?.error || 'verifique URL e Token');
      let hint = 'Confira se a URL termina em /exec e se o Apps Script foi implantado como App da Web com acesso "Qualquer pessoa".';
      if (/INVALID_TOKEN/i.test(errMsg)) hint = 'O Token digitado aqui está diferente da propriedade SMM_BRIDGE_TOKEN salva nas Configurações do Projeto no Apps Script.';
      else if (/Failed to fetch|NetworkError|CORS/i.test(errMsg)) hint = 'Falha CORS/rede ao chamar script.google.com — confira no Apps Script: Implantar → Gerenciar implantações → Executar como "Eu" e Quem pode acessar "Qualquer pessoa" (gere uma Nova implantação se editou propriedades).';
      else if (/HTTP 40[134]/i.test(errMsg)) hint = 'A implantação não está pública ("Qualquer pessoa") ou a URL /exec está incorreta.';
      if (bEl) { bEl.textContent = '⚠️ Falha no teste'; bEl.className = 'badge badge-danger'; }
      if (diagEl) {
        diagEl.style.display = 'block';
        diagEl.style.color = 'var(--danger, #f87171)';
        diagEl.textContent = `❌ Motivo: ${errMsg}. 💡 ${hint}`;
      }
      if (typeof global.mostrarToast === 'function') global.mostrarToast(`❌ Erro ao conectar Drive: ${errMsg}`);
    }
  }

  function initUxCleanV47() {
    instalarDragDropAnexosV47();
    iniciarMonitorPostChecklistDocsV47();
    if (typeof document !== 'undefined' && document.body && typeof MutationObserver === 'function') {
      let tm = null;
      const obs = new MutationObserver(() => {
        if (tm) return;
        tm = setTimeout(() => {
          tm = null;
          instalarDragDropAnexosV47();
        }, 250);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  global.vibrarFeedbackSmmV47 = vibrarFeedbackSmmV47;
  global.vincularDropzoneAnexoV47 = vincularDropzoneAnexoV47;
  global.instalarDragDropAnexosV47 = instalarDragDropAnexosV47;
  global.abrirModalDataOdtRadioV47 = abrirModalDataOdtRadioV47;
  global.definirAtalhoDataOdtRadioV47 = definirAtalhoDataOdtRadioV47;
  global.confirmarGerarOdtRadioV47 = confirmarGerarOdtRadioV47;
  global.avaliarChecklistConcluidoTurnoV47 = avaliarChecklistConcluidoTurnoV47;
  global.verificarTimerDocsPosChecklistV47 = verificarTimerDocsPosChecklistV47;
  global.abrirPopupDocsPosChecklistV47 = abrirPopupDocsPosChecklistV47;
  global.adiarPopupDocsPosChecklistV47 = adiarPopupDocsPosChecklistV47;
  global.marcarDocsAnexadosHojeV47 = marcarDocsAnexadosHojeV47;
  global.abrirModalConfigSecaoV47 = abrirModalConfigSecaoV47;
  global.salvarConfigDriveBridgeUiV51 = salvarConfigDriveBridgeUiV51;
  global.testarDriveBridgeUiV51 = testarDriveBridgeUiV51;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initUxCleanV47);
    } else {
      initUxCleanV47();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
