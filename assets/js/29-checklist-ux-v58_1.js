// ============================================================================
// MÓDULO 29: UX DO CHECKLIST OPERACIONAL v58.1
//   1. Reconhecimento automático de ":" e "Z" em campos de horário (00:00–23:59)
//   2. Trava do Checklist (🔒 Travar / 🔓 Destravar) sincronizada com o plantão
//   3. Desfazer até 10 fases (↩️ Voltar + Ctrl+Z) com agrupamento de digitação
// Sem avaliação dinâmica (compatível com CSP restrita).
// ============================================================================
(function (global) {
  'use strict';

  const MAX_UNDO_STEPS = 10;
  const UNDO_TYPING_GROUP_MS = 2500;
  const LOCK_PROMPT_DEBOUNCE_MS = 380;

  const UNDO_STATE_KEYS = [
    'taskStates',
    'customTasks',
    'mmRounds',
    'activeMMRoundId',
    'bpmes',
    'events',
    'avisosEmitidos',
    'txMeta',
    'txDate',
    'serviceNotes',
    'checklistCards',
    'checklistOptionalDone',
    'checklistOptionalCards'
  ];

  const TIME_INPUT_IDS_HHMM = new Set([
    'txMetaMet12Send',
    'txMetaMet18Send',
    'txMetaMet00Send',
    'delayRealHoraInput',
    'agEvTime',
    'chkCustTime',
    'smEdit07Ins',
    'smEdit07Trm',
    'smEdit19Ins',
    'smEdit19Trm'
  ]);

  let _undoStack = [];
  let _lastSnapJson = null;
  let _isApplyingUndo = false;
  let _suppressUndoCapture = false;
  let _lastActionLabel = '';
  let _lastActionTs = 0;
  let _lastLockPromptTs = 0;
  let _listenersInstalled = false;

  function _toast(msg, kind = 'info', ms = 3200) {
    if (typeof global.mostrarToast === 'function') {
      try { global.mostrarToast(msg, ms); return; } catch (_) {}
    }
    if (typeof global.toastV46 === 'function') {
      try { global.toastV46(msg, kind); return; } catch (_) {}
    }
  }

  function _getState() {
    if (typeof global.getSmmStateV45 === 'function') {
      try { const s = global.getSmmStateV45(); if (s) return s; } catch (_) {}
    }
    if (typeof global.state === 'object' && global.state) return global.state;
    try { if (typeof state === 'object' && state) return state; } catch (_) {}
    return null;
  }

  function _getOperatorName() {
    try {
      if (typeof global.obterAutorAtualSenhaSMM === 'function') {
        const n = String(global.obterAutorAtualSenhaSMM() || '').trim();
        if (n) return n;
      }
    } catch (_) {}
    try {
      if (typeof global.obterPerfilChat === 'function') {
        const p = global.obterPerfilChat();
        if (p && p.name) return String(p.name).trim();
      }
    } catch (_) {}
    try {
      const s = _getState();
      if (s?.currentUser?.name) return String(s.currentUser.name).trim();
    } catch (_) {}
    return 'Equipe SMM';
  }

  // ===========================================================================
  // 1. RECONHECIMENTO AUTOMÁTICO DE HORÁRIOS (HH:MM e HH:MMZ)
  // ===========================================================================
  function formatarValorHorarioAutoSMM(raw, opts = {}) {
    const str = String(raw ?? '');
    if (!str.trim()) return '';
    const autoZ = Boolean(opts && opts.autoZ);
    const isDeleting = Boolean(opts && opts.isDeleting);

    // Extrai somente dígitos válidos para um relógio 24h (00:00 a 23:59)
    const rawDigits = str.replace(/\D/g, '');
    let valid = '';
    for (let i = 0; i < rawDigits.length && valid.length < 4; i++) {
      const d = rawDigits[i];
      const n = Number(d);
      const pos = valid.length;
      if (pos === 0) {
        if (n <= 2) valid += d;
      } else if (pos === 1) {
        if (valid[0] === '2') {
          if (n <= 3) valid += d;
        } else {
          valid += d;
        }
      } else if (pos === 2) {
        if (n <= 5) valid += d;
      } else {
        valid += d;
      }
    }

    if (valid.length <= 1) return valid;
    if (valid.length === 2) {
      return isDeleting ? valid : `${valid}:`;
    }
    if (valid.length === 3) {
      return `${valid.slice(0, 2)}:${valid.slice(2)}`;
    }
    // 4 dígitos completos
    const base = `${valid.slice(0, 2)}:${valid.slice(2, 4)}`;
    if (autoZ) {
      // Se o usuário acabou de apagar o "Z" final, não re-anexa à força
      if (isDeleting && !/z$/i.test(str.trim())) return base;
      return `${base}Z`;
    }
    return base;
  }

  function formatarValorDataHoraAutoSMM(raw, opts = {}) {
    const str = String(raw ?? '');
    if (!str.trim()) return '';
    const isDeleting = Boolean(opts && opts.isDeleting);
    const rawDigits = str.replace(/\D/g, '');
    let valid = '';
    for (let i = 0; i < rawDigits.length && valid.length < 12; i++) {
      const d = rawDigits[i];
      const n = Number(d);
      const pos = valid.length;
      if (pos === 0) {
        if (n <= 3) valid += d;
      } else if (pos === 1) {
        if (valid[0] === '0' && n === 0) continue;
        if (valid[0] === '3' && n > 1) continue;
        valid += d;
      } else if (pos === 2) {
        if (n <= 1) valid += d;
      } else if (pos === 3) {
        if (valid[2] === '0' && n === 0) continue;
        if (valid[2] === '1' && n > 2) continue;
        valid += d;
      } else if (pos >= 4 && pos <= 7) {
        valid += d;
      } else if (pos === 8) {
        if (n <= 2) valid += d;
      } else if (pos === 9) {
        if (valid[8] === '2' && n > 3) continue;
        valid += d;
      } else if (pos === 10) {
        if (n <= 5) valid += d;
      } else {
        valid += d;
      }
    }

    const len = valid.length;
    if (len === 0) return '';
    if (len === 1) return valid;
    if (len === 2) return isDeleting ? valid : `${valid}/`;
    if (len === 3) return `${valid.slice(0, 2)}/${valid.slice(2)}`;
    if (len === 4) return `${valid.slice(0, 2)}/${valid.slice(2, 4)}${isDeleting ? '' : '/'}`;
    if (len <= 7) return `${valid.slice(0, 2)}/${valid.slice(2, 4)}/${valid.slice(4)}`;
    if (len === 8) return `${valid.slice(0, 2)}/${valid.slice(2, 4)}/${valid.slice(4, 8)}${isDeleting ? '' : ' '}`;
    if (len === 9) return `${valid.slice(0, 2)}/${valid.slice(2, 4)}/${valid.slice(4, 8)} ${valid.slice(8)}`;
    if (len === 10) return `${valid.slice(0, 2)}/${valid.slice(2, 4)}/${valid.slice(4, 8)} ${valid.slice(8, 10)}${isDeleting ? '' : ':'}`;
    return `${valid.slice(0, 2)}/${valid.slice(2, 4)}/${valid.slice(4, 8)} ${valid.slice(8, 10)}:${valid.slice(10, 12)}`;
  }

  function formatarListaHorariosAutoSMM(raw, opts = {}) {
    const str = String(raw ?? '');
    if (!str.trim()) return '';
    const isDeleting = Boolean(opts && opts.isDeleting);
    const idx = str.lastIndexOf(',');
    if (idx < 0) return formatarValorHorarioAutoSMM(str, { isDeleting });
    const prefix = str.slice(0, idx + 1);
    const rawTail = str.slice(idx + 1);
    const leadWsMatch = rawTail.match(/^\s*/);
    const leadWs = leadWsMatch ? leadWsMatch[0] : '';
    const tailTrim = rawTail.slice(leadWs.length);
    if (!tailTrim) return prefix + leadWs;
    return `${prefix}${leadWs}${formatarValorHorarioAutoSMM(tailTrim, { isDeleting })}`;
  }

  function _detectarTipoCampoHorario(el) {
    if (!el || String(el.tagName || '').toUpperCase() !== 'INPUT') return '';
    const t = String(el.type || 'text').toLowerCase();
    if (!['text', 'tel', 'search', ''].includes(t)) return '';
    if (el.readOnly || el.disabled) return '';

    const cls = el.classList;
    if (cls && (cls.contains('secom-input') || cls.contains('sf-in-id') || cls.contains('sf-in-egc'))) return '';
    const id = String(el.id || '');
    if (/Radio|Egc|Kb|Dhg|Email|Pass|Pwd|Url|Obs|Notes|Reason|Ref$/i.test(id)) return '';

    const ds = el.dataset ? el.dataset.smmTime : '';
    if (ds === 'hhmm' || ds === 'hhmmz' || ds === 'dmyhm' || ds === 'hhmm_list') return ds;
    if (cls && (cls.contains('sf-in-time') || cls.contains('cfg-time-input'))) return 'hhmm';
    if (TIME_INPUT_IDS_HHMM.has(id)) return 'hhmm';

    const onInp = String(el.getAttribute && (el.getAttribute('oninput') || el.getAttribute('onchange')) || '');
    if (/atualizarCampoBpme\([^)]*'(emailTimeZ|recimTimeZ)'/i.test(onInp)) return 'hhmmz';
    if (/atualizarCampoSafety\([^)]*'(snHora|snTrm|irHora|irTrm)'/i.test(onInp)) return 'hhmm';
    if (/atualizarLoteAvisoTxSubMoura\([^)]*'(snHora|snTrm|irHora|irTrm)'/i.test(onInp)) return 'hhmm';
    if (/atualizarTxMetaCampoV46\([^)]*'met(12|18|00)SendZ'/i.test(onInp)) return 'hhmm';
    if (/setPortField\([^)]*'portSendZ'|setPort18Field\([^)]*'sendZ'|setSafetyVal\([^)]*'(snHora|snTrm|irHora|irTrm)'/i.test(onInp)) return 'hhmm';

    const ph = String(el.getAttribute && el.getAttribute('placeholder') || '').trim();
    if (/DD\/MM\/(?:YYYY|AAAA)\s+HH:MM/i.test(ph)) return 'dmyhm';
    if (/HH:MM\s*Z/i.test(ph)) return 'hhmmz';
    if (/\bHH:MM\b/i.test(ph) || /^\d{2}:\d{2}$/.test(ph)) return 'hhmm';
    if (/(?:Time|Hora|Hi|Hf)$/.test(id)) return 'hhmm';
    return '';
  }

  function aplicarMascaraHorarioAutoSMM(el, ev = null, opts = {}) {
    if (!el || typeof el.value === 'undefined') return '';
    const raw = String(el.value || '');
    const prevLen = Number((el.dataset && el.dataset.smmTimePrevLen) || 0);
    const inputType = String(ev && ev.inputType || '');
    const isDeleting = Boolean(
      (opts && opts.isDeleting !== undefined)
        ? opts.isDeleting
        : (inputType.startsWith('delete') || (prevLen > 0 && raw.length < prevLen))
    );
    const kind = String((opts && opts.kind) || _detectarTipoCampoHorario(el) || ((opts && opts.autoZ) ? 'hhmmz' : 'hhmm'));
    const autoZ = Boolean(kind === 'hhmmz' || (opts && opts.autoZ) || (el.dataset && el.dataset.smmTime === 'hhmmz'));
    let fmt = raw;
    if (kind === 'dmyhm') fmt = formatarValorDataHoraAutoSMM(raw, { isDeleting });
    else if (kind === 'hhmm_list') fmt = formatarListaHorariosAutoSMM(raw, { isDeleting });
    else fmt = formatarValorHorarioAutoSMM(raw, { autoZ, isDeleting });

    if (fmt !== raw) {
      el.value = fmt;
      try {
        if (typeof el.setSelectionRange === 'function') {
          el.setSelectionRange(fmt.length, fmt.length);
        }
      } catch (_) {}
    }
    if (el.dataset) el.dataset.smmTimePrevLen = String(el.value.length);
    return el.value;
  }

  // ===========================================================================
  // 2. TRAVA DO CHECKLIST (SINCRONIZADA COM O PLANTÃO)
  // ===========================================================================
  function ehChecklistTravadoSMM() {
    const st = _getState();
    return Boolean(st && st.checklistLocked === true);
  }

  function _obterContenedoresChecklist() {
    if (typeof document === 'undefined') return [];
    return [
      document.getElementById('viewChecklist'),
      document.getElementById('viewTransmissoes'),
      document.getElementById('smmChecklistFullscreenHost')
    ].filter(Boolean);
  }

  function _estaEmAreaChecklistProtegida(el) {
    if (!el || typeof el.closest !== 'function') return false;
    return Boolean(el.closest('#viewChecklist, #viewTransmissoes, #smmChecklistFullscreenHost'));
  }

  function _ehControlePermitidoComTrava(target) {
    if (!target || typeof target.closest !== 'function') return true;
    if (target.closest('[data-lock-allow="1"], [data-lock-toggle="1"], [data-fs-theme-toggle="1"]')) return true;
    // Navegação / filtros somente leitura e organização visual do dock
    if (target.closest('#bpmeFilterGroup, #bpmeSearchInput, [data-filter], [data-bfilter], .mm-tabs-mini, .smm-shift-switch-bar, .smm-bpme-dock-head, .smm-bpme-dock-ctrls')) {
      return true;
    }
    // Verifica se o próprio alvo interativo não é mutável (ex.: clique em espaço vazio / texto)
    const ctrl = target.closest('button, a, input, select, textarea, [role="button"]');
    if (!ctrl) return true;
    if (ctrl.tagName === 'A') return true;
    return false;
  }

  function atualizarUiTravaChecklistSMM() {
    if (typeof document === 'undefined') return;
    const st = _getState();
    const locked = Boolean(st && st.checklistLocked === true);
    const meta = (st && st.checklistLockMeta && typeof st.checklistLockMeta === 'object') ? st.checklistLockMeta : {};

    _obterContenedoresChecklist().forEach(el => {
      el.classList.toggle('smm-checklist-locked', locked);
    });

    document.querySelectorAll('[data-lock-toggle="1"], #btnLockChecklistMain, #btnLockChecklistTx').forEach(btn => {
      btn.setAttribute('data-lock-allow', '1');
      btn.classList.toggle('is-locked', locked);
      btn.classList.toggle('btn-warn', locked);
      btn.classList.toggle('btn-ghost', !locked);
      btn.textContent = locked ? '🔒 Travado' : '🔒 Travar';
      btn.title = locked
        ? 'Checklist travado — clique para destravar e liberar alterações'
        : 'Travar checklist preenchido contra alterações acidentais';
      btn.setAttribute('aria-pressed', locked ? 'true' : 'false');
    });

    let infoTxt = '';
    if (locked) {
      const by = String(meta.lockedBy || 'Equipe SMM').trim();
      let hora = '';
      if (meta.lockedAt) {
        try {
          const dt = new Date(meta.lockedAt);
          if (!isNaN(dt.getTime())) {
            hora = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}P`;
          }
        } catch (_) {}
      }
      infoTxt = `🔒 Checklist travado${by ? ` por ${by}` : ''}${hora ? ` às ${hora}` : ''} — qualquer tentativa de alteração exibirá confirmação para destravar.`;
    }

    ['chkLockStatusBanner', 'txLockStatusBanner'].forEach(id => {
      const banner = document.getElementById(id);
      if (!banner) return;
      if (!locked) {
        banner.style.display = 'none';
        banner.innerHTML = '';
        return;
      }
      const esc = global.escapeHtml || (v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c)));
      banner.style.display = 'flex';
      banner.innerHTML = `<span>${esc(infoTxt)}</span><button type="button" class="btn btn-xs btn-warn" data-lock-allow="1" onclick="alternarTravaChecklistSMM()">🔓 Destravar</button>`;
    });
  }

  function definirTravaChecklistSMM(locked, opts = {}) {
    const st = _getState();
    if (!st) return false;
    const nextLocked = Boolean(locked);
    st.checklistLocked = nextLocked;
    if (nextLocked) {
      st.checklistLockMeta = {
        lockedAt: new Date().toISOString(),
        lockedBy: String(opts.by || _getOperatorName() || 'Equipe SMM')
      };
    } else {
      st.checklistLockMeta = { lockedAt: '', lockedBy: '' };
    }

    _suppressUndoCapture = true;
    try {
      if (typeof global.salvarEstado === 'function') global.salvarEstado();
    } finally {
      _suppressUndoCapture = false;
    }

    atualizarUiTravaChecklistSMM();
    if (typeof global.renderizarFullscreenChecklistV45 === 'function') {
      try { global.renderizarFullscreenChecklistV45(); } catch (_) {}
    }
    if (!opts.silent) {
      _toast(
        nextLocked
          ? '🔒 Checklist travado — alterações protegidas contra cliques/digitação acidental.'
          : '🔓 Checklist destravado — alterações liberadas.',
        nextLocked ? 'warn' : 'success'
      );
    }
    return nextLocked;
  }

  function solicitarDesbloqueioChecklistSMM(acaoLabel = '') {
    const now = Date.now();
    if (now - _lastLockPromptTs < LOCK_PROMPT_DEBOUNCE_MS) return;
    _lastLockPromptTs = now;

    const acao = String(acaoLabel || '').trim();
    const msg = acao
      ? `O checklist está travado no momento.\n\nDeseja destravar o checklist para ${acao}?`
      : 'O checklist está travado no momento.\n\nDeseja destravar para fazer alterações?';

    if (typeof global.abrirConfirmacao === 'function') {
      global.abrirConfirmacao(
        '🔒 Checklist Travado',
        msg,
        () => { definirTravaChecklistSMM(false); },
        '🔓 Destravar e Alterar',
        false
      );
    } else if (typeof global.confirm === 'function') {
      if (global.confirm(msg)) definirTravaChecklistSMM(false);
    }
  }

  function alternarTravaChecklistSMM() {
    if (ehChecklistTravadoSMM()) {
      solicitarDesbloqueioChecklistSMM('liberar alterações');
      return;
    }
    definirTravaChecklistSMM(true);
  }

  // ===========================================================================
  // 3. BOTÃO VOLTAR ATÉ 10 FASES (UNDO COM AGRUPAMENTO DE DIGITAÇÃO)
  // ===========================================================================
  function extrairSnapshotUndoJsonSMM(srcState = null) {
    const st = srcState || _getState();
    if (!st || typeof st !== 'object') return '';
    const snap = {};
    for (let i = 0; i < UNDO_STATE_KEYS.length; i++) {
      const k = UNDO_STATE_KEYS[i];
      if (st[k] !== undefined) snap[k] = st[k];
    }
    if (st.passagem && typeof st.passagem === 'object') {
      snap.passagemUndo = {
        systems: st.passagem.systems || {},
        atrasos: st.passagem.atrasos || '',
        obsDia: st.passagem.obsDia || ''
      };
    }
    try { return JSON.stringify(snap); } catch (_) { return ''; }
  }

  function atualizarBotoesUndoChecklistSMM() {
    if (typeof document === 'undefined') return;
    const count = _undoStack.length;
    const top = count ? _undoStack[count - 1] : null;
    const txt = `↩️ Voltar (${count}/${MAX_UNDO_STEPS})`;
    const title = count
      ? `Voltar 1 fase (até ${MAX_UNDO_STEPS} fases) — Desfazer: ${top.label || 'Alteração'} (Ctrl+Z)`
      : `Nenhuma alteração recente para desfazer (máx. ${MAX_UNDO_STEPS} fases)`;

    document.querySelectorAll('[data-undo-btn="1"], #btnUndoChecklistMain, #btnUndoChecklistTx').forEach(btn => {
      btn.textContent = txt;
      btn.title = title;
      btn.disabled = count === 0;
    });
  }

  function sincronizarBaselineUndoSMM() {
    const json = extrairSnapshotUndoJsonSMM();
    if (json) _lastSnapJson = json;
    atualizarBotoesUndoChecklistSMM();
  }

  function _obterChaveCampoFocadoParaUndo() {
    if (typeof document === 'undefined') return '';
    const el = document.activeElement;
    if (!el || !el.tagName) return '';
    const tag = String(el.tagName).toUpperCase();
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') return '';
    const t = String(el.type || 'text').toLowerCase();
    if (t === 'checkbox' || t === 'radio' || t === 'button' || t === 'submit') return '';
    return String(el.id || el.name || (el.getAttribute && el.getAttribute('oninput')) || el.placeholder || '').trim();
  }

  let _undoCaptureTimerV65 = null;
  let _undoPendingLabelV65 = '';

  function _executarCapturaUndoSMMV65(labelHint = '') {
    if (_isApplyingUndo || _suppressUndoCapture) return false;
    const curJson = extrairSnapshotUndoJsonSMM();
    if (!curJson) return false;
    if (_lastSnapJson === null) {
      _lastSnapJson = curJson;
      atualizarBotoesUndoChecklistSMM();
      return false;
    }
    if (curJson === _lastSnapJson) return false;

    const now = Date.now();
    const fieldKey = _obterChaveCampoFocadoParaUndo();
    const actionLabel = String(
      labelHint
      || _undoPendingLabelV65
      || ((now - _lastActionTs < 1500) ? _lastActionLabel : '')
      || (fieldKey ? 'Edição de campo' : 'Alteração no checklist')
    ).trim().slice(0, 64);
    _undoPendingLabelV65 = '';

    const top = _undoStack.length ? _undoStack[_undoStack.length - 1] : null;
    if (top && fieldKey && top.fieldKey === fieldKey && (now - top.ts) < UNDO_TYPING_GROUP_MS) {
      top.ts = now;
      _lastSnapJson = curJson;
      atualizarBotoesUndoChecklistSMM();
      return true;
    }

    _undoStack.push({
      snapJson: _lastSnapJson,
      label: actionLabel,
      ts: now,
      fieldKey
    });
    while (_undoStack.length > MAX_UNDO_STEPS) {
      _undoStack.shift();
    }
    _lastSnapJson = curJson;
    atualizarBotoesUndoChecklistSMM();
    return true;
  }

  function flushCapturaUndoPendenteSMMV65() {
    if (!_undoCaptureTimerV65) return false;
    clearTimeout(_undoCaptureTimerV65);
    _undoCaptureTimerV65 = null;
    return _executarCapturaUndoSMMV65(_undoPendingLabelV65);
  }

  function registrarFaseUndoAposMutacaoSMM(labelHint = '') {
    if (_isApplyingUndo || _suppressUndoCapture) return false;
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    const isTyping = Boolean(
      active && active.tagName && ['INPUT', 'TEXTAREA'].includes(String(active.tagName).toUpperCase())
      && !['checkbox', 'radio', 'button', 'submit'].includes(String(active.type || 'text').toLowerCase())
    );
    if (isTyping) {
      if (labelHint) _undoPendingLabelV65 = String(labelHint);
      if (_undoCaptureTimerV65) clearTimeout(_undoCaptureTimerV65);
      _undoCaptureTimerV65 = setTimeout(() => {
        _undoCaptureTimerV65 = null;
        _executarCapturaUndoSMMV65(_undoPendingLabelV65);
      }, 250);
      return true;
    }
    if (_undoCaptureTimerV65) {
      clearTimeout(_undoCaptureTimerV65);
      _undoCaptureTimerV65 = null;
    }
    return _executarCapturaUndoSMMV65(labelHint);
  }

  function desfazerFaseChecklistSMM() {
    flushCapturaUndoPendenteSMMV65();
    if (ehChecklistTravadoSMM()) {
      solicitarDesbloqueioChecklistSMM('voltar/desfazer uma alteração');
      return false;
    }
    if (!_undoStack.length) {
      _toast('↩️ Nenhuma alteração recente no checklist para voltar.', 'info');
      return false;
    }
    const st = _getState();
    if (!st) return false;

    const item = _undoStack.pop();
    let parsed = null;
    try { parsed = JSON.parse(item.snapJson); } catch (_) { parsed = null; }
    if (!parsed || typeof parsed !== 'object') {
      atualizarBotoesUndoChecklistSMM();
      return false;
    }

    _isApplyingUndo = true;
    try {
      for (let i = 0; i < UNDO_STATE_KEYS.length; i++) {
        const k = UNDO_STATE_KEYS[i];
        if (parsed[k] !== undefined) st[k] = parsed[k];
      }
      if (parsed.passagemUndo && st.passagem && typeof st.passagem === 'object') {
        st.passagem.systems = parsed.passagemUndo.systems || {};
        st.passagem.atrasos = parsed.passagemUndo.atrasos || '';
        st.passagem.obsDia = parsed.passagemUndo.obsDia || '';
      }
      _lastSnapJson = item.snapJson;
      if (typeof global.salvarEstado === 'function') global.salvarEstado();
      if (typeof global.registrarDiaAtualNoLivroSubMoura === 'function') {
        try { global.registrarDiaAtualNoLivroSubMoura(); } catch (_) {}
      }
      if (typeof global.renderizarTudo === 'function') global.renderizarTudo();
      if (typeof global.renderizarTransmissoes === 'function') {
        try { global.renderizarTransmissoes(); } catch (_) {}
      }
      if (typeof global.renderizarLotesAvisosTransmissoes === 'function') {
        try { global.renderizarLotesAvisosTransmissoes({ force: true }); } catch (_) {}
      }
      if (typeof global.renderizarFullscreenChecklistV45 === 'function') {
        try { global.renderizarFullscreenChecklistV45(); } catch (_) {}
      }
    } finally {
      _isApplyingUndo = false;
    }

    atualizarBotoesUndoChecklistSMM();
    atualizarUiTravaChecklistSMM();
    _toast(`↩️ Voltou 1 fase (restam ${_undoStack.length}/${MAX_UNDO_STEPS}): ${item.label || 'Alteração'}`, 'success');
    return true;
  }

  function limparHistoricoUndoChecklistSMM() {
    _undoStack = [];
    sincronizarBaselineUndoSMM();
  }

  // ===========================================================================
  // 4. LISTENERS GLOBAIS EM FASE DE CAPTURA
  // ===========================================================================
  function _handleTimeCapture(ev) {
    const el = ev && ev.target;
    const kind = _detectarTipoCampoHorario(el);
    if (!kind) return;
    aplicarMascaraHorarioAutoSMM(el, ev, { kind, autoZ: kind === 'hhmmz' });
  }

  function _handleTimeBlurCapture(ev) {
    const el = ev && ev.target;
    const kind = _detectarTipoCampoHorario(el);
    if (kind !== 'hhmm' && kind !== 'hhmmz') return;
    const val = String(el.value || '').trim();
    if (!val) return;
    const zSuf = kind === 'hhmmz' ? 'Z' : '';
    let completed = val;
    if (/^([01]\d|2[0-3]):$/.test(val)) {
      completed = `${val}00${zSuf}`;
    } else if (/^([01]\d|2[0-3])$/.test(val)) {
      completed = `${val}:00${zSuf}`;
    } else if (/^[0-9]$/.test(val)) {
      completed = `0${val}:00${zSuf}`;
    }
    if (completed !== val) {
      el.value = completed;
      if (el.dataset) el.dataset.smmTimePrevLen = String(completed.length);
      try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
    }
  }

  function _handleLockGuard(ev) {
    if (!ehChecklistTravadoSMM()) return;
    const target = ev && ev.target;
    if (!target || !_estaEmAreaChecklistProtegida(target)) return;
    if (_ehControlePermitidoComTrava(target)) return;

    if (ev.type === 'keydown') {
      const k = String(ev.key || '');
      if (
        k === 'Tab' || k === 'Escape' || k === 'Shift' || k === 'Control' ||
        k === 'Alt' || k === 'Meta' || k.startsWith('Arrow') ||
        k === 'Home' || k === 'End' || k === 'PageUp' || k === 'PageDown' ||
        /^F\d{1,2}$/.test(k)
      ) {
        return;
      }
    }

    ev.preventDefault();
    if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
    ev.stopPropagation();

    if ((ev.type === 'input' || ev.type === 'beforeinput') && target && typeof target.blur === 'function') {
      try { target.blur(); } catch (_) {}
    }

    let label = '';
    const btn = target.closest && target.closest('button');
    if (btn) {
      label = btn.getAttribute('data-undo-btn') === '1'
        ? 'voltar/desfazer alteração'
        : `executar "${String(btn.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40)}"`;
    } else if (target.closest && target.closest('input, select, textarea')) {
      label = 'editar este campo';
    }
    solicitarDesbloqueioChecklistSMM(label);
  }

  function _handleActionTrackCapture(ev) {
    const target = ev && ev.target;
    if (!target || !target.closest) return;
    if (!_estaEmAreaChecklistProtegida(target)) return;
    const btn = target.closest('button');
    if (!btn) return;
    if (btn.getAttribute('data-undo-btn') === '1' || btn.getAttribute('data-lock-toggle') === '1') return;
    const txt = String(btn.textContent || btn.title || '').replace(/\s+/g, ' ').trim();
    if (txt) {
      _lastActionLabel = txt.slice(0, 56);
      _lastActionTs = Date.now();
    }
  }

  function _handleGlobalUndoKeydown(ev) {
    if (!ev || !(ev.ctrlKey || ev.metaKey) || ev.altKey || ev.shiftKey) return;
    if (String(ev.key || '').toLowerCase() !== 'z') return;

    const fsHost = document.getElementById('smmChecklistFullscreenHost');
    const fsActive = Boolean(fsHost && fsHost.classList.contains('active'));
    const openModal = document.querySelector('.modal-backdrop.open');
    if (openModal && !fsActive) return;

    const active = document.activeElement;
    if (active && active.isContentEditable) return;
    if (active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(String(active.tagName || '').toUpperCase())) {
      if (!_estaEmAreaChecklistProtegida(active)) return;
    }

    const chkActive = Boolean(document.getElementById('viewChecklist')?.classList.contains('active'));
    const txActive = Boolean(document.getElementById('viewTransmissoes')?.classList.contains('active'));
    if (!fsActive && !chkActive && !txActive) return;

    if (!_undoStack.length && !ehChecklistTravadoSMM()) return;
    ev.preventDefault();
    desfazerFaseChecklistSMM();
  }

  function instalarListenersChecklistUxV58_1() {
    if (_listenersInstalled || typeof document === 'undefined') return;
    _listenersInstalled = true;

    // 1) Primeiro valida/intercepta trava antes de qualquer handler
    document.addEventListener('click', _handleLockGuard, true);
    document.addEventListener('keydown', _handleLockGuard, true);
    document.addEventListener('beforeinput', _handleLockGuard, true);
    document.addEventListener('input', _handleLockGuard, true);
    document.addEventListener('change', _handleLockGuard, true);
    document.addEventListener('drop', _handleLockGuard, true);

    // 2) Depois aplica máscara automática de horário em fase de captura (antes do oninput inline)
    document.addEventListener('input', _handleTimeCapture, true);
    document.addEventListener('blur', _handleTimeBlurCapture, true);

    // 3) Captura nome da ação para histórico de 10 fases + atalho Ctrl+Z
    document.addEventListener('click', _handleActionTrackCapture, true);
    document.addEventListener('keydown', _handleGlobalUndoKeydown, false);

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        sincronizarBaselineUndoSMM();
        atualizarUiTravaChecklistSMM();
      });
    } else {
      sincronizarBaselineUndoSMM();
      atualizarUiTravaChecklistSMM();
    }
  }

  instalarListenersChecklistUxV58_1();

  Object.assign(global, {
    formatarValorHorarioAutoSMM,
    formatarValorDataHoraAutoSMM,
    formatarListaHorariosAutoSMM,
    aplicarMascaraHorarioAutoSMM,
    ehChecklistTravadoSMM,
    definirTravaChecklistSMM,
    alternarTravaChecklistSMM,
    solicitarDesbloqueioChecklistSMM,
    atualizarUiTravaChecklistSMM,
    sincronizarBaselineUndoSMM,
    registrarFaseUndoAposMutacaoSMM,
    desfazerFaseChecklistSMM,
    limparHistoricoUndoChecklistSMM,
    atualizarBotoesUndoChecklistSMM,
    obterTamanhoPilhaUndoChecklistSMM: () => _undoStack.length
  });
})(typeof window !== 'undefined' ? window : globalThis);
