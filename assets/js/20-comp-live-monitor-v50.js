/* ============================================================================
   MÓDULO 20: MONITOR AO VIVO ESTILO GOOGLE COLAB, AUDITORIA IMEDIATA,
              KPIs EM TEMPO REAL & QUADRO SGQ DESTACÁVEL (v50.0)
   - Verificação dupla Seção CH-12.2 (Supervisor + vínculo no efetivo CH-12.2)
   - Janela flutuante arrastável estilo Google Colab (todas as comparações)
     + Barra minimizada em qualquer aba/Área Comum + Janela Externa (2 monitores)
     + Botão Parar com preservação de meses concluídos
   - KPIs ao vivo (Anexo 6) com alternância Mês Atual / Acumulado do Lote
   - Gráficos SGQ ao vivo (throttle) + Quadro Trimestral (Anexo 5) Flutuante & Nova Janela
   - Modal de Auditoria Imediata ao clicar em erro (Meteoromarinha / Avisos)
     com confirmação, alteração, IA Gemini, reversão e "Rodar Comparação Novamente"
   ============================================================================ */
(function (global) {
  'use strict';

  const GENERIC_NON_MEMBER_EMAILS = new Set([
    'supervisor@ch122.smm',
    'chefe@ch122.smm',
    'admin@ch122.smm',
    'operador@ch122.smm'
  ]);

  function esc(s) {
    if (typeof global.escapeHtml === 'function') return global.escapeHtml(s);
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normTxt(s) {
    if (typeof global.normTxtSemAcento === 'function') {
      return global.normTxtSemAcento(String(s || '')).toLowerCase().trim();
    }
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function toast(msg, type = 'info') {
    if (typeof global.mostrarToast === 'function') global.mostrarToast(msg, type);
  }

  function getAuthSession() {
    if (typeof smmAuthSession !== 'undefined') return smmAuthSession;
    return global.smmAuthSession || null;
  }

  function getAdestData() {
    if (typeof adestData !== 'undefined' && adestData) return adestData;
    return global.adestData || null;
  }

  function getSectionData() {
    if (typeof sectionData !== 'undefined' && sectionData) return sectionData;
    if (typeof global.getSectionDataV45 === 'function') return global.getSectionDataV45();
    return global.sectionData || null;
  }

  function setCancelFlag(val) {
    const flag = Boolean(val);
    global.smmCompCancelRequested = flag;
    if (flag && typeof global.solicitarParadaComparacaoAutoSMM === 'function') {
      try { global.solicitarParadaComparacaoAutoSMM(); } catch (_) {}
      return;
    }
    if (flag) {
      try { global.smmCompAbortController?.abort(new Error('SMM_COMP_CANCELLED')); } catch (_) {}
    }
    try {
      // eslint-disable-next-line no-undef
      if (typeof smmCompCancelRequested !== 'undefined') smmCompCancelRequested = flag;
    } catch (_) {}
  }

  function isCancelRequested() {
    try {
      // eslint-disable-next-line no-undef
      if (typeof smmCompCancelRequested !== 'undefined' && smmCompCancelRequested) return true;
    } catch (_) {}
    return Boolean(global.smmCompCancelRequested || global.smmCompAbortController?.signal?.aborted);
  }

  /* --------------------------------------------------------------------------
     1. VERIFICAÇÃO DUPLA: PERFIL SUPERVISOR + MEMBRO DA SEÇÃO CH-12.2
     -------------------------------------------------------------------------- */
  function ehPessoaSecao122(p) {
    if (!p || typeof p !== 'object') return false;
    if (p.isSectionMember === true) return true;
    const divNorm = String(p.divisao || p.secProfile?.divisao || p.sectionProfile?.divisao || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    return divNorm === 'CH122' && p.isSectionMember !== false;
  }

  function normCompact(s) {
    return normTxt(s).replace(/[º°.\-_\s]+/g, '');
  }

  function gerarSlugGuerra(p) {
    const base = normTxt(p?.nomeGuerra || p?.nomeCompleto || p?.fullName || '');
    return base.replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
  }

  function obterMembroSecao122LogadoSMM() {
    const sess = getAuthSession();
    if (!sess || !sess.access_token) {
      return { autorizado: false, nome: '', email: '', person: null, motivo: 'Nenhuma conta autenticada.' };
    }
    if (!sess.isSupervisor) {
      return {
        autorizado: false,
        nome: String(sess.fullName || '').trim(),
        email: String(sess.email || '').trim().toLowerCase(),
        person: null,
        motivo: 'Acompanhamento exclusivo para contas Supervisor da Seção CH-12.2.'
      };
    }

    const email = String(sess.email || '').trim().toLowerCase();
    const localPart = email.split('@')[0] || '';
    if (!email || GENERIC_NON_MEMBER_EMAILS.has(email) || localPart === 'admin' || localPart === 'operador') {
      return {
        autorizado: false,
        nome: String(sess.fullName || '').trim(),
        email,
        person: null,
        motivo: 'Conta genérica sem vínculo nominal com militar da Seção CH-12.2 no efetivo.'
      };
    }

    const ad = getAdestData();
    const people = Array.isArray(ad?.people) ? ad.people.filter(ehPessoaSecao122) : [];
    let presName = '';
    if (typeof global.obterIdentidadePresencaSMM === 'function') {
      try {
        const pn = String(global.obterIdentidadePresencaSMM()?.name || '').trim();
        if (pn && !/usu[aá]rio conectado|supervisor|operador/i.test(pn)) presName = pn;
      } catch (_) {}
    }
    const compactFull = normCompact(sess.fullName || presName || '');
    const compactLocal = normCompact(localPart);

    const matched = people.find(p => {
      const profiles = [p.secProfile, p.sectionProfile].filter(Boolean);
      const emails = [];
      if (p.email) emails.push(String(p.email).trim().toLowerCase());
      profiles.forEach(sp => {
        const zRaw = String(sp.emailZimbra || '').trim().toLowerCase();
        if (zRaw) emails.push(zRaw.includes('@') ? zRaw : `${zRaw}@marinha.mil.br`);
        const pMail = String(sp.emailPessoal || '').trim().toLowerCase();
        if (pMail) emails.push(pMail);
      });

      if (emails.includes(email)) return true;
      const guerraCompact = normCompact(p.nomeGuerra || '');
      if (localPart.length >= 3) {
        if (emails.some(em => (em.split('@')[0] || '') === localPart)) return true;
        const slug = gerarSlugGuerra(p);
        if (slug && (slug === localPart || normCompact(slug) === compactLocal)) return true;
        if (guerraCompact.length >= 4 && compactLocal.includes(guerraCompact)) return true;
      }

      if (compactFull) {
        const fullCompact = normCompact(p.nomeCompleto || p.fullName || '');
        if (fullCompact && fullCompact === compactFull) return true;
        if (guerraCompact.length >= 4 && compactFull.includes(guerraCompact)) return true;
      }
      return false;
    }) || null;

    if (!matched) {
      return {
        autorizado: false,
        nome: String(sess.fullName || '').trim(),
        email,
        person: null,
        motivo: 'Login não vinculado a nenhum militar cadastrado na Seção CH-12.2.'
      };
    }

    const nomeResolvido = [matched.rank, matched.nomeGuerra || matched.nomeCompleto || matched.fullName]
      .filter(Boolean)
      .join(' ')
      .trim() || String(sess.fullName || '').trim() || email;

    return { autorizado: true, nome: nomeResolvido, email, person: matched, motivo: '' };
  }

  function ehLoginMembroSecao122SMM() {
    return Boolean(obterMembroSecao122LogadoSMM().autorizado);
  }

  /* --------------------------------------------------------------------------
     2. ESTADO REATIVO + MONITOR FLUTUANTE ARRASTÁVEL ESTILO GOOGLE COLAB
     -------------------------------------------------------------------------- */
  global.smmLiveCompRun = global.smmLiveCompRun || { AVISOS: null, METEOROMARINHA: null };
  global.smmLiveBatchStats = global.smmLiveBatchStats || { AVISOS: null, METEOROMARINHA: null };
  const kpiLiveViewMode = { AVISOS: 'month', METEOROMARINHA: 'month' }; // 'month' | 'batch'
  let kpiLiveLastPaintMs = { AVISOS: 0, METEOROMARINHA: 0 };

  const monitorState = {
    active: false,
    status: 'idle', // 'idle' | 'running' | 'done' | 'cancelled' | 'error'
    tipo: 'AVISOS',
    titulo: 'Comparação SGQ',
    step: 'Aguardando início...',
    pct: 0,
    startedAt: 0,
    finishedAt: 0,
    folderIdx: 0,
    folderTotal: 0,
    folderLabel: '',
    itemIdx: 0,
    itemTotal: 0,
    counts: null,
    summary: '',
    minimized: false,
    open: false,
    logs: [],
    diag: { processed: [], skipped: [], pending: [], currentFolder: '' },
    pos: { left: null, top: null, width: 560, height: 420 }
  };

  let colabTickTimer = null;
  let colabExtWin = null;
  let sgqFloatOpen = false;
  let sgqFloatMode = 'AVISOS';
  let sgqFloatPos = { left: null, top: null };
  let sgqExtWin = null;
  let sgqExtMode = 'AVISOS';
  let sgqLiveThrottleTimer = null;
  let sgqLiveLastRunMs = 0;

  function fmtDuracao(ms) {
    const tot = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(tot / 3600);
    const m = Math.floor((tot % 3600) / 60);
    const s = tot % 60;
    const pad = n => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }

  function calcularEtaTexto() {
    if (monitorState.status !== 'running' || !monitorState.startedAt) {
      return monitorState.status === 'done' ? 'Concluído' : (monitorState.status === 'cancelled' ? 'Interrompido' : '—');
    }
    const elapsed = Date.now() - monitorState.startedAt;
    if (monitorState.itemTotal > 0 && monitorState.itemIdx >= 2 && monitorState.folderTotal <= 1) {
      const rem = (elapsed / monitorState.itemIdx) * Math.max(0, monitorState.itemTotal - monitorState.itemIdx);
      return `~${fmtDuracao(rem)} restante`;
    }
    if (monitorState.pct >= 4 && monitorState.pct < 100) {
      const rem = (elapsed * (100 - monitorState.pct)) / monitorState.pct;
      return `~${fmtDuracao(rem)} restante`;
    }
    return 'Calculando...';
  }

  function tornarArrastavel(panelEl, handleEl, posStore) {
    if (!panelEl || !handleEl || handleEl.dataset.v50DragBound === '1') return;
    handleEl.dataset.v50DragBound = '1';

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    handleEl.addEventListener('pointerdown', ev => {
      if (ev.target && ev.target.closest('button, input, select, a, label')) return;
      dragging = true;
      const rect = panelEl.getBoundingClientRect();
      origLeft = rect.left;
      origTop = rect.top;
      startX = ev.clientX;
      startY = ev.clientY;
      panelEl.style.right = 'auto';
      panelEl.style.bottom = 'auto';
      panelEl.style.left = `${origLeft}px`;
      panelEl.style.top = `${origTop}px`;
      try { handleEl.setPointerCapture(ev.pointerId); } catch (_) {}
      ev.preventDefault();
    });

    handleEl.addEventListener('pointermove', ev => {
      if (!dragging) return;
      const vw = global.innerWidth || 1280;
      const vh = global.innerHeight || 720;
      const rect = panelEl.getBoundingClientRect();
      const maxL = Math.max(8, vw - Math.min(rect.width || 300, vw - 16));
      const maxT = Math.max(8, vh - 48);
      const nextL = Math.max(8, Math.min(maxL, origLeft + (ev.clientX - startX)));
      const nextT = Math.max(8, Math.min(maxT, origTop + (ev.clientY - startY)));
      panelEl.style.left = `${nextL}px`;
      panelEl.style.top = `${nextT}px`;
      if (posStore) {
        posStore.left = nextL;
        posStore.top = nextT;
      }
    });

    const stopDrag = ev => {
      if (!dragging) return;
      dragging = false;
      try { handleEl.releasePointerCapture(ev.pointerId); } catch (_) {}
    };
    handleEl.addEventListener('pointerup', stopDrag);
    handleEl.addEventListener('pointercancel', stopDrag);
  }

  function garantirContainersMonitorDOM() {
    if (typeof document === 'undefined' || !document.body) return null;

    let modal = document.getElementById('smmColabCompModalV50');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'smmColabCompModalV50';
      modal.className = 'smm-colab-float-modal';
      modal.style.display = 'none';
      modal.setAttribute('role', 'region');
      modal.setAttribute('aria-label', 'OUTPUT LOGS — Monitor de Comparação');
      modal.innerHTML = `
        <div id="smmColabFloatHeadV50" class="smm-colab-float-head">
          <div class="smm-colab-head-left">
            <span id="smmColabStatusDotV50" class="smm-colab-dot"></span>
            <strong id="smmColabTitleV50">Comparação SGQ</strong>
            <span id="smmColabBadgeV50" class="badge badge-info">0%</span>
          </div>
          <div class="smm-colab-head-actions">
            <button id="btnColabStopV50" type="button" class="btn btn-xs btn-danger" onclick="solicitarParadaComparacaoV50()" title="Parar comparação preservando meses já concluídos">⏹ Parar</button>
            <button type="button" class="btn btn-xs" onclick="copiarLogMonitorComparacaoV50()" title="Copiar todo o console de execução">📋 Log</button>
            <button type="button" class="btn btn-xs btn-info" onclick="abrirMonitorComparacaoJanelaExternaV50()" title="Abrir monitor em janela separada do navegador (2 monitores)">↗ Janela</button>
            <button type="button" class="btn btn-xs" onclick="minimizarMonitorComparacaoV50()" title="Minimizar para barra compacta">―</button>
            <button id="btnColabCloseV50" type="button" class="btn btn-xs" onclick="fecharMonitorComparacaoV50()" title="Fechar janela">✕</button>
          </div>
        </div>
        <div class="smm-colab-float-body">
          <div class="smm-colab-prog-box">
            <div class="smm-colab-prog-top">
              <span id="smmColabStepV50" class="smm-colab-step-txt">Aguardando...</span>
              <span id="smmColabEtaV50" class="mono smm-colab-eta-txt">00:00</span>
            </div>
            <div class="smm-colab-track"><div id="smmColabFillV50" class="smm-colab-fill" style="width:0%"></div></div>
            <div id="smmColabSubMetaV50" class="smm-colab-submeta"></div>
          </div>
          <div id="smmColabDiagLiveV50" class="smm-colab-diag-box"></div>
          <div class="smm-colab-console-wrap">
            <div class="smm-colab-console-hdr">
              <span>▶ OUTPUT LOGS — Console de Execução</span>
              <span id="smmColabLogCountV50" class="mono">0 linhas</span>
            </div>
            <div id="smmColabConsoleV50" class="smm-colab-console"></div>
          </div>
        </div>`;
      document.body.appendChild(modal);
      tornarArrastavel(modal, document.getElementById('smmColabFloatHeadV50'), monitorState.pos);
    }

    let mini = document.getElementById('smmColabCompMiniBarV50');
    if (!mini) {
      mini = document.createElement('div');
      mini.id = 'smmColabCompMiniBarV50';
      mini.className = 'smm-colab-mini-bar';
      mini.style.display = 'none';
      mini.innerHTML = `
        <div id="smmColabMiniDragV50" class="smm-colab-mini-drag" onclick="abrirMonitorComparacaoFlutuanteV50()">
          <span id="smmColabMiniDotV50" class="smm-colab-dot"></span>
          <div class="smm-colab-mini-txt">
            <strong id="smmColabMiniTitleV50">Comparação</strong>
            <span id="smmColabMiniStepV50">0%</span>
          </div>
          <div class="smm-colab-mini-track"><div id="smmColabMiniFillV50" style="width:0%"></div></div>
        </div>
        <div class="smm-colab-mini-btns">
          <button id="btnColabMiniStopV50" type="button" class="btn btn-xs btn-danger" onclick="solicitarParadaComparacaoV50()" title="Parar">⏹</button>
          <button type="button" class="btn btn-xs btn-info" onclick="abrirMonitorComparacaoFlutuanteV50()" title="Expandir janela de acompanhamento">⤢</button>
        </div>`;
      document.body.appendChild(mini);
    }

    return { modal, mini };
  }

  function renderizarDiagnosticoHtml(diag) {
    const d = diag || { processed: [], skipped: [], pending: [], currentFolder: '' };
    const proc = Array.isArray(d.processed) ? d.processed : [];
    const skip = Array.isArray(d.skipped) ? d.skipped : [];
    const pend = Array.isArray(d.pending) ? d.pending : [];
    const cur = d.currentFolder ? `<div class="smm-colab-cur-folder">⏳ Em andamento: <b>${esc(d.currentFolder)}</b></div>` : '';
    return `${cur}
      <div class="smm-comp-diag-grid-v49">
        <div class="smm-comp-diag-col-v49"><strong style="color:#38bdf8;">▶ Processadas (${proc.length})</strong><div>${proc.length ? proc.map(s => `<div>• ${esc(s)}</div>`).join('') : '<span style="color:#64748b;">Nenhuma ainda</span>'}</div></div>
        <div class="smm-comp-diag-col-v49"><strong style="color:#34d399;">⚡ Puladas / Cache (${skip.length})</strong><div>${skip.length ? skip.map(s => `<div>• ${esc(s)}</div>`).join('') : '<span style="color:#64748b;">Nenhuma</span>'}</div></div>
        <div class="smm-comp-diag-col-v49"><strong style="color:#fbbf24;">⚠️ Pendências (${pend.length})</strong><div>${pend.length ? pend.map(s => `<div>• ${esc(s)}</div>`).join('') : '<span style="color:#64748b;">Nenhuma</span>'}</div></div>
      </div>`;
  }

  function renderizarMonitorDOM() {
    if (typeof document === 'undefined') return;
    const permitido = ehLoginMembroSecao122SMM();
    const { modal, mini } = garantirContainersMonitorDOM() || {};
    if (!modal || !mini) return;

    if (!permitido || !monitorState.active) {
      modal.style.display = 'none';
      mini.style.display = 'none';
      if (!permitido && colabExtWin && !colabExtWin.closed) {
        try { colabExtWin.close(); } catch (_) {}
      }
      return;
    }

    const isRunning = monitorState.status === 'running';
    const isDone = monitorState.status === 'done';
    const isCanc = monitorState.status === 'cancelled';
    const isErr = monitorState.status === 'error';
    const elapsed = monitorState.startedAt ? fmtDuracao((monitorState.finishedAt || Date.now()) - monitorState.startedAt) : '00:00';
    const etaTxt = calcularEtaTexto();
    const pct = Math.max(0, Math.min(100, Math.round(Number(monitorState.pct || 0))));

    modal.style.display = (monitorState.open && !monitorState.minimized) ? 'flex' : 'none';
    mini.style.display = (monitorState.minimized || (!monitorState.open && isRunning)) ? 'flex' : 'none';

    const dotClass = isRunning ? 'is-running' : (isDone ? 'is-done' : (isCanc ? 'is-warn' : (isErr ? 'is-err' : '')));
    const dotEl = document.getElementById('smmColabStatusDotV50');
    const mDotEl = document.getElementById('smmColabMiniDotV50');
    if (dotEl) dotEl.className = `smm-colab-dot ${dotClass}`;
    if (mDotEl) mDotEl.className = `smm-colab-dot ${dotClass}`;

    const titEl = document.getElementById('smmColabTitleV50');
    const bdgEl = document.getElementById('smmColabBadgeV50');
    const stepEl = document.getElementById('smmColabStepV50');
    const etaEl = document.getElementById('smmColabEtaV50');
    const fillEl = document.getElementById('smmColabFillV50');
    const subMetaEl = document.getElementById('smmColabSubMetaV50');
    const diagEl = document.getElementById('smmColabDiagLiveV50');
    const logEl = document.getElementById('smmColabConsoleV50');
    const logCntEl = document.getElementById('smmColabLogCountV50');
    const stopBtn = document.getElementById('btnColabStopV50');
    const mStopBtn = document.getElementById('btnColabMiniStopV50');

    if (titEl) titEl.textContent = monitorState.titulo || 'Comparação SGQ';
    if (bdgEl) {
      bdgEl.textContent = `${pct}%`;
      bdgEl.className = `badge ${isDone ? 'badge-success' : (isCanc || isErr ? 'badge-warn' : 'badge-info')}`;
    }
    if (stepEl) stepEl.textContent = monitorState.summary || monitorState.step || 'Processando...';
    if (etaEl) etaEl.textContent = `⏱️ ${elapsed} • ${etaTxt}`;
    if (fillEl) {
      fillEl.style.width = `${pct}%`;
      fillEl.className = `smm-colab-fill ${isDone ? 'is-done' : (isCanc || isErr ? 'is-warn' : '')}`;
    }

    if (subMetaEl) {
      const parts = [];
      if (monitorState.folderTotal > 0) parts.push(`📁 Pasta ${Math.min(monitorState.folderIdx || 1, monitorState.folderTotal)}/${monitorState.folderTotal}${monitorState.folderLabel ? ` (${monitorState.folderLabel})` : ''}`);
      if (monitorState.itemTotal > 0) parts.push(`📄 Item ${Math.min(monitorState.itemIdx, monitorState.itemTotal)}/${monitorState.itemTotal}`);
      if (monitorState.counts) {
        const c = monitorState.counts;
        parts.push(`✅ ${c.c || 0} • 🟦 ${c.a || 0} • ❌ ${c.i || 0} • ⚪ ${c.n || 0}`);
      }
      subMetaEl.textContent = parts.join('  |  ') || 'Execução ativa em tempo real';
    }

    if (diagEl) diagEl.innerHTML = renderizarDiagnosticoHtml(monitorState.diag);

    if (logCntEl) logCntEl.textContent = `${monitorState.logs.length} linha(s)`;
    const logSig = `${monitorState.logs.length}|${monitorState.startedAt}|${monitorState.logs[monitorState.logs.length - 1]?.msg || ''}`;
    if (logEl && logEl.dataset.lastLogSig !== logSig) {
      logEl.dataset.lastLogSig = logSig;
      const nearBottom = (logEl.scrollHeight - logEl.scrollTop - logEl.clientHeight) < 38;
      logEl.innerHTML = monitorState.logs.map(entry =>
        `<div class="smm-colab-log-line is-${esc(entry.level || 'info')}"><span class="smm-colab-log-ts">[${esc(entry.ts)}]</span> ${esc(entry.msg)}</div>`
      ).join('');
      if (nearBottom) logEl.scrollTop = logEl.scrollHeight;
    }

    if (stopBtn) {
      stopBtn.disabled = !isRunning || isCancelRequested();
      stopBtn.textContent = isCancelRequested() && isRunning ? '⏳ Parando...' : '⏹ Parar';
      stopBtn.style.display = isRunning ? '' : 'none';
    }
    if (mStopBtn) {
      mStopBtn.disabled = !isRunning || isCancelRequested();
      mStopBtn.style.display = isRunning ? '' : 'none';
    }

    // Mini barra
    const mTit = document.getElementById('smmColabMiniTitleV50');
    const mStp = document.getElementById('smmColabMiniStepV50');
    const mFil = document.getElementById('smmColabMiniFillV50');
    if (mTit) mTit.textContent = `${monitorState.titulo} (${pct}%)`;
    if (mStp) mStp.textContent = `${monitorState.step || monitorState.summary || ''} • ${elapsed}`;
    if (mFil) mFil.style.width = `${pct}%`;

    sincronizarMonitorJanelaExterna();
    atualizarBarraInlineCompV50(monitorState.tipo);
  }

  function sincronizarMonitorJanelaExterna() {
    if (!colabExtWin || colabExtWin.closed) return;
    try {
      const doc = colabExtWin.document;
      const pct = Math.max(0, Math.min(100, Math.round(Number(monitorState.pct || 0))));
      const elapsed = monitorState.startedAt ? fmtDuracao((monitorState.finishedAt || Date.now()) - monitorState.startedAt) : '00:00';
      const setTxt = (id, v) => { const el = doc.getElementById(id); if (el) el.textContent = v; };
      setTxt('extTitle', monitorState.titulo || 'Monitor Comparação');
      setTxt('extPct', `${pct}%`);
      setTxt('extStep', monitorState.summary || monitorState.step || '');
      setTxt('extEta', `⏱️ ${elapsed} • ${calcularEtaTexto()}`);
      const fill = doc.getElementById('extFill');
      if (fill) fill.style.width = `${pct}%`;
      const diag = doc.getElementById('extDiag');
      if (diag) diag.innerHTML = renderizarDiagnosticoHtml(monitorState.diag);
      const con = doc.getElementById('extConsole');
      const extSig = `${monitorState.logs.length}|${monitorState.startedAt}|${monitorState.logs[monitorState.logs.length - 1]?.msg || ''}`;
      if (con && con.dataset.lastLogSig !== extSig) {
        con.dataset.lastLogSig = extSig;
        const near = (con.scrollHeight - con.scrollTop - con.clientHeight) < 40;
        con.innerHTML = monitorState.logs.map(l =>
          `<div class="ln is-${esc(l.level || 'info')}"><span class="ts">[${esc(l.ts)}]</span> ${esc(l.msg)}</div>`
        ).join('');
        if (near) con.scrollTop = con.scrollHeight;
      }
      const stopB = doc.getElementById('extStopBtn');
      if (stopB) stopB.style.display = monitorState.status === 'running' ? '' : 'none';
    } catch (_) {}
  }

  function atualizarBarraInlineCompV50(tipo) {
    if (typeof document === 'undefined') return;
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : (tipo === 'AVISOS' ? 'AVISOS' : '');
    if (!key) return;
    const pref = key === 'METEOROMARINHA' ? 'meteoro' : 'avisos';
    const box = document.getElementById(`sec${pref}CompLoadingV48`);
    const permitted = ehLoginMembroSecao122SMM();
    if (!box) return;
    if (!permitted) {
      box.style.display = 'none';
      return;
    }
    const isThisType = monitorState.active && monitorState.tipo === key;
    if (!isThisType) return;

    const pct = Math.max(0, Math.min(100, Math.round(Number(monitorState.pct || 0))));
    const elapsed = monitorState.startedAt ? fmtDuracao((monitorState.finishedAt || Date.now()) - monitorState.startedAt) : '00:00';
    const eta = calcularEtaTexto();
    const statusTxt = monitorState.summary || monitorState.step || 'Processando...';
    box.style.display = 'flex';
    const txtEl = box.querySelector('.smm-comp-loading-txt');
    const metaEl = box.querySelector('.smm-comp-loading-meta');
    const fillEl = box.querySelector('.smm-comp-loading-fill');
    if (txtEl) txtEl.textContent = statusTxt;
    if (metaEl) metaEl.textContent = `${pct}% • ${elapsed}${monitorState.status === 'running' ? ` • ${eta}` : ''}`;
    if (fillEl) fillEl.style.width = `${pct}%`;

    const host = document.getElementById(key === 'METEOROMARINHA' ? 'secMeteoroCompWorkspaceV48' : 'secAvisosCompWorkspaceV48');
    const diagBox = host?.querySelector('.smm-comp-diag-panel-v49 .smm-comp-diag-grid-v49');
    if (diagBox && monitorState.diag) {
      const d = monitorState.diag;
      const proc = d.processed || [];
      const skip = d.skipped || [];
      const pend = d.pending || [];
      diagBox.innerHTML = `
        <div class="smm-comp-diag-col-v49"><strong style="color:#34d399;">⚡ Puladas (em cache)</strong><div>${skip.length ? skip.map(s => `<div>• ${esc(s)}</div>`).join('') : '<span style="color:#64748b;">Nenhuma</span>'}</div></div>
        <div class="smm-comp-diag-col-v49"><strong style="color:#38bdf8;">▶ Processadas (${proc.length})</strong><div>${d.currentFolder ? `<div style="color:#7dd3fc;">⏳ ${esc(d.currentFolder)}</div>` : ''}${proc.length ? proc.map(s => `<div>• ${esc(s)}</div>`).join('') : '<span style="color:#64748b;">Nenhuma</span>'}</div></div>
        <div class="smm-comp-diag-col-v49"><strong style="color:#fbbf24;">⚠️ Com Pendência</strong><div>${pend.length ? pend.map(s => `<div>• ${esc(s)}</div>`).join('') : '<span style="color:#64748b;">Nenhuma</span>'}</div></div>`;
    }
  }

  function iniciarMonitorComparacaoV50(opts = {}) {
    setCancelFlag(false);
    monitorState.active = true;
    monitorState.status = 'running';
    monitorState.tipo = opts.tipo || 'AVISOS';
    monitorState.titulo = opts.titulo || 'Comparação SGQ';
    monitorState.step = opts.step || 'Iniciando comparação...';
    monitorState.pct = Number(opts.pct || 2);
    monitorState.startedAt = Date.now();
    monitorState.finishedAt = 0;
    monitorState.folderIdx = Number(opts.folderIdx || (opts.totalFolders ? 1 : 0));
    monitorState.folderTotal = Number(opts.totalFolders || 0);
    monitorState.folderLabel = opts.folderLabel || '';
    monitorState.itemIdx = 0;
    monitorState.itemTotal = Number(opts.totalItems || 0);
    monitorState.counts = null;
    monitorState.summary = '';
    monitorState.logs = [];
    monitorState.diag = {
      processed: [],
      skipped: [],
      pending: [],
      currentFolder: opts.folderLabel || ''
    };
    const podeMostrar = !opts.silent && ehLoginMembroSecao122SMM();
    monitorState.open = podeMostrar;
    monitorState.minimized = false;

    registrarLogComparacaoV50(`▶ ${monitorState.titulo}${monitorState.folderTotal ? ` (${monitorState.folderTotal} pasta(s))` : ''}`, 'info');
    if (Array.isArray(opts.foldersList) && opts.foldersList.length) {
      registrarLogComparacaoV50(`📁 Pastas na fila: ${opts.foldersList.join(', ')}`, 'muted');
    }
    if (typeof global.iniciarHudProgressoSMM === 'function') {
      global.iniciarHudProgressoSMM('comp_monitor_v50', {
        title: monitorState.titulo || 'Comparação SGQ',
        step: monitorState.step || 'Iniciando comparação...',
        current: 2,
        total: 100,
        cancelFn: solicitarParadaComparacaoV50
      });
    }

    if (colabTickTimer) clearInterval(colabTickTimer);
    colabTickTimer = setInterval(() => {
      if (monitorState.status === 'running') renderizarMonitorDOM();
    }, 500);

    renderizarMonitorDOM();
  }

  function registrarLogComparacaoV50(msg, level = 'info') {
    if (!msg) return;
    const now = new Date();
    const ts = now.toLocaleTimeString('pt-BR', { hour12: false });
    monitorState.logs.push({ ts, msg: String(msg), level });
    if (monitorState.logs.length > 600) {
      monitorState.logs.splice(0, monitorState.logs.length - 600);
    }
    if (monitorState.active) renderizarMonitorDOM();
  }

  function atualizarProgressoComparacaoV50(patch = {}) {
    if (!monitorState.active) return;
    if (patch.pct !== undefined) monitorState.pct = Math.max(0, Math.min(100, Number(patch.pct)));
    if (patch.step !== undefined) monitorState.step = String(patch.step);
    if (patch.folderIdx !== undefined) monitorState.folderIdx = Number(patch.folderIdx);
    if (patch.folderTotal !== undefined) monitorState.folderTotal = Number(patch.folderTotal);
    if (patch.folderLabel !== undefined) monitorState.folderLabel = String(patch.folderLabel);
    if (patch.itemIdx !== undefined) monitorState.itemIdx = Number(patch.itemIdx);
    if (patch.itemTotal !== undefined) monitorState.itemTotal = Number(patch.itemTotal);
    if (patch.counts !== undefined) monitorState.counts = patch.counts;
    if (patch.diagPatch && typeof patch.diagPatch === 'object') {
      monitorState.diag = { ...monitorState.diag, ...patch.diagPatch };
    }
    if (typeof global.atualizarHudProgressoSMM === 'function') {
      const stepHud = monitorState.folderTotal > 0
        ? `[Pasta ${Math.min(monitorState.folderIdx || 1, monitorState.folderTotal)}/${monitorState.folderTotal}${monitorState.folderLabel ? ` ${monitorState.folderLabel}` : ''}] ${monitorState.step}`
        : monitorState.step;
      global.atualizarHudProgressoSMM('comp_monitor_v50', {
        title: monitorState.titulo || 'Comparação SGQ',
        step: stepHud,
        current: monitorState.pct || 0,
        total: 100,
        cancelFn: solicitarParadaComparacaoV50
      });
    }
    renderizarMonitorDOM();
  }

  function finalizarMonitorComparacaoV50(opts = {}) {
    if (!monitorState.active) return;
    monitorState.status = opts.status || 'done';
    monitorState.finishedAt = Date.now();
    if (opts.status !== 'cancelled' && opts.status !== 'error') {
      monitorState.pct = 100;
    }
    if (opts.summary) {
      monitorState.summary = opts.summary;
      monitorState.step = opts.summary;
    }
    if (opts.diag) {
      monitorState.diag = { ...monitorState.diag, ...opts.diag, currentFolder: '' };
    } else {
      monitorState.diag.currentFolder = '';
    }
    if (colabTickTimer) {
      clearInterval(colabTickTimer);
      colabTickTimer = null;
    }
    const dur = fmtDuracao(monitorState.finishedAt - (monitorState.startedAt || monitorState.finishedAt));
    const lvl = monitorState.status === 'done' ? 'ok' : (monitorState.status === 'cancelled' ? 'warn' : 'err');
    registrarLogComparacaoV50(`${monitorState.summary || 'Execução finalizada'} (duração total: ${dur})`, lvl);
    if (typeof global.finalizarHudProgressoSMM === 'function') {
      global.finalizarHudProgressoSMM('comp_monitor_v50');
    }
    renderizarMonitorDOM();
  }

  function solicitarParadaComparacaoV50() {
    if (monitorState.status !== 'running') return;
    setCancelFlag(true);
    registrarLogComparacaoV50('⏹ Parada solicitada — concluindo etapa segura e preservando meses já finalizados...', 'warn');
    renderizarMonitorDOM();
  }

  function abrirMonitorComparacaoFlutuanteV50() {
    if (!ehLoginMembroSecao122SMM()) {
      toast('🔒 Acompanhamento exclusivo para membros autenticados da Seção CH-12.2.');
      return;
    }
    if (!monitorState.active) {
      monitorState.active = true;
      monitorState.status = 'idle';
      monitorState.titulo = 'Monitor de Comparação';
      monitorState.step = 'Nenhuma comparação em execução no momento.';
      monitorState.pct = 0;
    }
    monitorState.open = true;
    monitorState.minimized = false;
    renderizarMonitorDOM();
  }

  function minimizarMonitorComparacaoV50() {
    monitorState.minimized = true;
    renderizarMonitorDOM();
  }

  function fecharMonitorComparacaoV50() {
    if (monitorState.status === 'running') {
      minimizarMonitorComparacaoV50();
      toast('⏳ A comparação continua rodando — minimizado para barra compacta.');
      return;
    }
    monitorState.open = false;
    monitorState.minimized = false;
    renderizarMonitorDOM();
  }

  function copiarLogMonitorComparacaoV50() {
    const txt = monitorState.logs.map(l => `[${l.ts}] ${l.msg}`).join('\n');
    if (typeof global.copiarTexto === 'function') {
      global.copiarTexto(txt, '📋 Console de comparação copiado!');
    } else if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(() => toast('📋 Console copiado!')).catch(() => {});
    }
  }

  function abrirMonitorComparacaoJanelaExternaV50() {
    if (!ehLoginMembroSecao122SMM()) return;
    try {
      const w = global.open('', 'smm_colab_monitor_v50', 'width=680,height=540,resizable=yes,scrollbars=yes');
      if (!w) {
        toast('⚠️ O navegador bloqueou a janela externa — mantendo janela flutuante arrastável.');
        abrirMonitorComparacaoFlutuanteV50();
        return;
      }
      colabExtWin = w;
      w.document.open();
      w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>OUTPUT LOGS — Seção CH-12.2</title>
        <style>
          body{margin:0;background:#09131c;color:#e2e8f0;font-family:Segoe UI,Arial,sans-serif;display:flex;flex-direction:column;height:100vh;}
          .hd{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#0f1f2e;border-bottom:1px solid #1e3a52;}
          .bd{padding:12px 14px;display:flex;flex-direction:column;gap:10px;flex:1;min-height:0;}
          .track{height:9px;background:#1e293b;border-radius:999px;overflow:hidden;margin-top:6px;}
          .fill{height:100%;background:linear-gradient(90deg,#0ea5e9,#10b981);transition:width .25s;}
          .diag{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:12px;background:#0f172a;border:1px solid #1e293b;border-radius:8px;padding:8px;}
          .con{flex:1;min-height:140px;overflow:auto;background:#050b11;border:1px solid #1e293b;border-radius:8px;padding:10px;font-family:Consolas,monospace;font-size:12px;line-height:1.45;}
          .ln.is-ok{color:#4ade80}.ln.is-warn{color:#fbbf24}.ln.is-err{color:#f87171}.ts{color:#64748b}
          button{background:#dc2626;color:#fff;border:0;border-radius:6px;padding:5px 10px;font-weight:700;cursor:pointer;}
        </style></head><body>
        <div class="hd"><strong id="extTitle">Monitor</strong><div style="display:flex;gap:8px;align-items:center;"><span id="extPct" style="font-weight:800;color:#38bdf8;">0%</span><button id="extStopBtn" onclick="window.opener && window.opener.solicitarParadaComparacaoV50 && window.opener.solicitarParadaComparacaoV50()">⏹ Parar</button></div></div>
        <div class="bd">
          <div><div style="display:flex;justify-content:space-between;font-size:13px;"><span id="extStep">—</span><span id="extEta" style="color:#94a3b8;">00:00</span></div><div class="track"><div id="extFill" class="fill" style="width:0%"></div></div></div>
          <div id="extDiag" class="diag"></div>
          <div id="extConsole" class="con"></div>
        </div></body></html>`);
      w.document.close();
      sincronizarMonitorJanelaExterna();
    } catch (_) {
      toast('⚠️ Não foi possível abrir janela externa — usando janela flutuante.');
    }
  }

  function obterEstadoDiagnosticoVivoV50() {
    return monitorState;
  }

  function atualizarVisibilidadeMonitorPorSessaoV50() {
    if (!ehLoginMembroSecao122SMM()) {
      monitorState.open = false;
      monitorState.minimized = false;
      sgqFloatOpen = false;
      try { if (colabExtWin && !colabExtWin.closed) colabExtWin.close(); } catch (_) {}
      try { if (sgqExtWin && !sgqExtWin.closed) sgqExtWin.close(); } catch (_) {}
      const floatEl = document.getElementById('smmSgqQuadroFloatV50');
      if (floatEl) floatEl.style.display = 'none';
    }
    renderizarMonitorDOM();
    atualizarBarraInlineCompV50('AVISOS');
    atualizarBarraInlineCompV50('METEOROMARINHA');
    if (typeof document !== 'undefined' && monitorState.status !== 'running' && typeof global.renderizarSeletorArquivosCompV48 === 'function') {
      if (document.getElementById('secSubAvisos')?.classList.contains('active')) {
        global.renderizarSeletorArquivosCompV48('AVISOS');
      }
      if (document.getElementById('secSubMeteoro')?.classList.contains('active')) {
        global.renderizarSeletorArquivosCompV48('METEOROMARINHA');
      }
    }
  }

  /* --------------------------------------------------------------------------
     3. KPIs AO VIVO (ANEXO 6): MÊS EM PROCESSAMENTO vs ACUMULADO DO LOTE
     -------------------------------------------------------------------------- */
  function calcularKpisAvisosLista(rows) {
    const c = rows.filter(r => r.veredito === 'CORRETO').length;
    const a = rows.filter(r => r.veredito === 'ACEITÁVEL').length;
    const inc = rows.filter(r => r.veredito === 'INCORRETO').length;
    const no = rows.filter(r => r.veredito === 'NÃO OBSERVADO').length;
    const aval = c + a + inc;
    return {
      total: rows.length,
      c, a, inc, no, aval,
      iaamt: aval ? Math.round(((c + a) / aval) * 100) : null,
      tae: aval ? Math.round((c / aval) * 100) : null
    };
  }

  function calcularKpisMeteoroLista(rows) {
    const hasSgq = rows.some(r => r.sgqC != null);
    const c = rows.filter(r => r.veredito === 'CORRETO').length;
    const a = rows.filter(r => r.veredito === 'ACEITÁVEL').length;
    const inc = rows.filter(r => r.veredito === 'INCORRETO').length;
    const aval = c + a + inc;
    let taxa = aval ? Math.round(((c + a) / aval) * 100) : null;
    let label = '🎯 Índice Acerto';
    if (hasSgq) {
      const sC = rows.reduce((acc, r) => acc + (r.sgqC || 0), 0);
      const sA = rows.reduce((acc, r) => acc + (r.sgqA || 0), 0);
      const sI = rows.reduce((acc, r) => acc + (r.sgqI || 0), 0);
      const sTot = sC + sA + sI;
      taxa = sTot ? Math.round(((sC + sA) / sTot) * 1000) / 10 : null;
      label = '🎯 SGQ (C+A Parâm.)';
    }
    return { total: rows.length, c, a, inc, taxa, label };
  }

  function iniciarLoteStatsKpiV50(tipo, totalFolders = 1) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    global.smmLiveBatchStats[key] = {
      active: true,
      totalFolders,
      completedRows: [],
      completedFolders: 0
    };
  }

  function registrarMesConcluidoLoteStatsV50(tipo, rows) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const b = global.smmLiveBatchStats[key];
    if (!b || !Array.isArray(rows)) return;
    b.completedRows.push(...rows);
    b.completedFolders += 1;
  }

  function finalizarLoteStatsKpiV50(tipo) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const b = global.smmLiveBatchStats[key];
    if (b) b.active = false;
  }

  function alternarModoKpiLiveCompV50(tipo, mode) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    kpiLiveViewMode[key] = mode === 'batch' ? 'batch' : 'month';
    const liveRun = global.smmLiveCompRun?.[key];
    if (liveRun) {
      atualizarKpisLiveCompV50(key, liveRun, { force: true });
    } else if (key === 'AVISOS' && typeof global.renderizarResultadoAvisos === 'function' && typeof currentAvisosRun !== 'undefined' && currentAvisosRun) {
      global.renderizarResultadoAvisos(currentAvisosRun);
    } else if (key === 'METEOROMARINHA' && typeof global.renderizarResultadoMeteoro === 'function' && typeof currentMeteoroRun !== 'undefined' && currentMeteoroRun) {
      global.renderizarResultadoMeteoro(currentMeteoroRun);
    }
  }

  function _garantirShellKpisLiveCompV50(kpiEl, key) {
    if (!kpiEl) return;
    if (kpiEl.dataset?.smmKpiLiveShell === key) return;
    if (key === 'AVISOS') {
      kpiEl.innerHTML = `
        <div class="sec-kpi-card">
          <div class="k-lbl">Período <span class="smm-comp-live-badge" data-kpi="liveTag" style="display:none;">● Ao vivo</span></div>
          <div class="k-val" style="font-size:0.92rem;color:var(--accent);">
            <span data-kpi="period">—</span>
            <div data-kpi="folderBadge" style="font-size:0.66rem;color:#94a3b8;font-weight:700;display:none;"></div>
          </div>
          <div class="smm-kpi-mode-switch" data-kpi="modeSwitch" style="display:none;">
            <button type="button" class="btn btn-xs" data-kpi="btnMonth">Mês atual</button>
            <button type="button" class="btn btn-xs" data-kpi="btnBatch">Acum. lote</button>
          </div>
        </div>
        <div class="sec-kpi-card"><div class="k-lbl">Total Aval.</div><div class="k-val" data-kpi="total">0</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">✅ Correto</div><div class="k-val" style="color:var(--success);" data-kpi="c">0</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">🟦 Aceitável</div><div class="k-val" style="color:var(--info,#38bdf8);" data-kpi="a">0</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">❌ Incorreto</div><div class="k-val" style="color:var(--danger);" data-kpi="inc">0</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">⚪ Não Obs.</div><div class="k-val" data-kpi="no">0</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">🎯 IAAMT</div><div class="k-val" style="color:var(--accent);" data-kpi="iaamt">—</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">TAE Estrito</div><div class="k-val" data-kpi="tae">—</div></div>`;
    } else {
      kpiEl.innerHTML = `
        <div class="sec-kpi-card">
          <div class="k-lbl">Período <span class="smm-comp-live-badge" data-kpi="liveTag" style="display:none;">● Ao vivo</span></div>
          <div class="k-val" style="font-size:0.92rem;color:var(--accent);">
            <span data-kpi="period">—</span>
            <div data-kpi="folderBadge" style="font-size:0.66rem;color:#94a3b8;font-weight:700;display:none;"></div>
          </div>
          <div class="smm-kpi-mode-switch" data-kpi="modeSwitch" style="display:none;">
            <button type="button" class="btn btn-xs" data-kpi="btnMonth">Mês atual</button>
            <button type="button" class="btn btn-xs" data-kpi="btnBatch">Acum. lote</button>
          </div>
        </div>
        <div class="sec-kpi-card"><div class="k-lbl">Total Linhas</div><div class="k-val" data-kpi="total">0</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">✅ Correto</div><div class="k-val" style="color:var(--success);" data-kpi="c">0</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">🟦 Aceitável</div><div class="k-val" style="color:var(--info,#38bdf8);" data-kpi="a">0</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">❌ Incorreto</div><div class="k-val" style="color:var(--danger);" data-kpi="inc">0</div></div>
        <div class="sec-kpi-card"><div class="k-lbl" data-kpi="taxaLabel">🎯 SGQ (C+A Parâm.)</div><div class="k-val" style="color:var(--accent);" data-kpi="taxa">—</div></div>`;
    }
    if (kpiEl.dataset) kpiEl.dataset.smmKpiLiveShell = key;
    const bM = kpiEl.querySelector('[data-kpi="btnMonth"]');
    const bB = kpiEl.querySelector('[data-kpi="btnBatch"]');
    if (bM && !bM.dataset?.smmKpiBound) {
      if (bM.dataset) bM.dataset.smmKpiBound = '1';
      bM.addEventListener('click', () => alternarModoKpiLiveCompV50(key, 'month'));
    }
    if (bB && !bB.dataset?.smmKpiBound) {
      if (bB.dataset) bB.dataset.smmKpiBound = '1';
      bB.addEventListener('click', () => alternarModoKpiLiveCompV50(key, 'batch'));
    }
  }

  function atualizarKpisLiveCompV50(tipo, runObj, opts = {}) {
    if (typeof document === 'undefined' || !runObj) return;
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const now = Date.now();
    if (!opts.force && (now - (kpiLiveLastPaintMs[key] || 0)) < 180) return;
    kpiLiveLastPaintMs[key] = now;

    const kpiEl = document.getElementById(key === 'METEOROMARINHA' ? 'secMeteoroKpis' : 'secAvisosKpis');
    if (!kpiEl || typeof kpiEl.querySelector !== 'function') return;

    _garantirShellKpisLiveCompV50(kpiEl, key);

    const batch = global.smmLiveBatchStats[key];
    const hasBatch = Boolean(batch && (batch.totalFolders > 1 || batch.completedFolders > 0));
    const viewMode = hasBatch ? kpiLiveViewMode[key] : 'month';
    const rowsMonth = Array.isArray(runObj.rows) ? runObj.rows : [];
    const rowsUse = viewMode === 'batch' && batch
      ? [...batch.completedRows, ...rowsMonth]
      : rowsMonth;

    const folderBadge = runObj.folderTotal > 1
      ? `Pasta ${runObj.folderIdx || 1}/${runObj.folderTotal}`
      : '';
    const periodLabel = viewMode === 'batch'
      ? `LOTE (${(batch?.completedFolders || 0) + (runObj.isLive ? 1 : 0)}/${batch?.totalFolders || 1})`
      : String(runObj.periodo || '—');

    const setSlot = (name, val) => {
      const el = kpiEl.querySelector(`[data-kpi="${name}"]`);
      if (el) el.textContent = String(val);
    };

    const liveTagEl = kpiEl.querySelector('[data-kpi="liveTag"]');
    if (liveTagEl) liveTagEl.style.display = runObj.isLive ? 'inline-flex' : 'none';

    setSlot('period', periodLabel);

    const fbEl = kpiEl.querySelector('[data-kpi="folderBadge"]');
    if (fbEl) {
      fbEl.textContent = folderBadge;
      fbEl.style.display = folderBadge ? 'block' : 'none';
    }

    const msEl = kpiEl.querySelector('[data-kpi="modeSwitch"]');
    if (msEl) msEl.style.display = hasBatch ? '' : 'none';

    const btnM = kpiEl.querySelector('[data-kpi="btnMonth"]');
    const btnB = kpiEl.querySelector('[data-kpi="btnBatch"]');
    if (btnM) btnM.classList.toggle('btn-primary', viewMode === 'month');
    if (btnB) btnB.classList.toggle('btn-primary', viewMode === 'batch');

    if (key === 'AVISOS') {
      const k = calcularKpisAvisosLista(rowsUse);
      setSlot('total', k.total);
      setSlot('c', k.c);
      setSlot('a', k.a);
      setSlot('inc', k.inc);
      setSlot('no', k.no);
      setSlot('iaamt', k.iaamt != null ? k.iaamt + '%' : '—');
      setSlot('tae', k.tae != null ? k.tae + '%' : '—');
    } else {
      const k = calcularKpisMeteoroLista(rowsUse);
      setSlot('total', k.total);
      setSlot('c', k.c);
      setSlot('a', k.a);
      setSlot('inc', k.inc);
      setSlot('taxaLabel', k.label);
      setSlot('taxa', k.taxa != null ? k.taxa + '%' : '—');
    }

    // Se a sub-aba local Gráficos estiver aberta, atualiza também
    if (typeof global.atualizarSubAbaGraficosSeAbertaV50 === 'function') {
      global.atualizarSubAbaGraficosSeAbertaV50(key, runObj);
    }
  }

  /* --------------------------------------------------------------------------
     4. GRÁFICOS SGQ AO VIVO + QUADRO TRIMESTRAL (ANEXO 5) FLUTUANTE & NOVA JANELA
     -------------------------------------------------------------------------- */
  function isSgqGraficosVisivelOuDestacado() {
    if (typeof document === 'undefined') return false;
    if (document.getElementById('secSubGraficos')?.classList.contains('active')) return true;
    if (sgqFloatOpen) return true;
    if (sgqExtWin && !sgqExtWin.closed) return true;
    return false;
  }

  function agendarAtualizacaoGraficosSgqAoVivoV50(tipo, forceImmediate = false) {
    if (!isSgqGraficosVisivelOuDestacado()) return;
    const executar = () => {
      sgqLiveLastRunMs = Date.now();
      sgqLiveThrottleTimer = null;
      const grafSub = document.getElementById('secSubGraficos');
      if (grafSub?.classList.contains('active')) {
        if (typeof global.rerenderSgqPreservandoScroll === 'function') {
          global.rerenderSgqPreservandoScroll();
        } else if (typeof global.renderizarGraficosSgq === 'function') {
          global.renderizarGraficosSgq();
        }
      } else {
        sincronizarQuadroTrimestralDestacadoV50();
      }
    };

    if (forceImmediate) {
      if (sgqLiveThrottleTimer) {
        clearTimeout(sgqLiveThrottleTimer);
        sgqLiveThrottleTimer = null;
      }
      executar();
      return;
    }

    const elapsed = Date.now() - sgqLiveLastRunMs;
    if (elapsed >= 1200) {
      executar();
      return;
    }
    if (!sgqLiveThrottleTimer) {
      sgqLiveThrottleTimer = setTimeout(executar, Math.max(150, 1200 - elapsed));
    }
  }

  function obterHtmlTabelaQuadroTrimestral(modo) {
    const m = modo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const tblId = m === 'METEOROMARINHA' ? 'tblExcelGrafSgq' : 'tblExcelIaamt';
    const inDom = document.getElementById(tblId);
    if (inDom && document.getElementById('secSubGraficos')?.classList.contains('active')) {
      return inDom.outerHTML;
    }
    if (typeof global.gerarHtmlQuadroTrimestralSgqV50 === 'function') {
      return global.gerarHtmlQuadroTrimestralSgqV50(m);
    }
    return inDom ? inDom.outerHTML : '<div style="padding:14px;color:#cbd5e1;">Abra a aba Gráficos SGQ para carregar os dados trimestrais.</div>';
  }

  function abrirQuadroTrimestralFlutuanteV50(modo) {
    const m = modo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    sgqFloatMode = m;
    sgqFloatOpen = true;
    if (typeof document === 'undefined' || !document.body) return;

    let panel = document.getElementById('smmSgqQuadroFloatV50');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'smmSgqQuadroFloatV50';
      panel.className = 'smm-sgq-quadro-float';
      panel.innerHTML = `
        <div id="smmSgqFloatHeadV50" class="smm-colab-float-head">
          <div class="smm-colab-head-left">
            <strong id="smmSgqFloatTitleV50">Quadro Trimestral SGQ</strong>
            <span id="smmSgqFloatLiveV50" class="smm-comp-live-badge" style="display:none;">● Ao vivo</span>
          </div>
          <div class="smm-colab-head-actions">
            <button type="button" class="btn btn-xs btn-success" onclick="copiarQuadroFloatSgqV50()">📋 Copiar p/ Word</button>
            <button type="button" class="btn btn-xs btn-primary" onclick="abrirQuadroTrimestralNovaJanelaV50(window.__smmSgqFloatModeV50 || 'AVISOS')">↗ Nova Janela</button>
            <button type="button" class="btn btn-xs" onclick="fecharQuadroTrimestralFlutuanteV50()">✕</button>
          </div>
        </div>
        <div id="smmSgqFloatBodyV50" class="smm-sgq-float-body"></div>`;
      document.body.appendChild(panel);
      tornarArrastavel(panel, document.getElementById('smmSgqFloatHeadV50'), sgqFloatPos);
    }
    global.__smmSgqFloatModeV50 = m;
    panel.style.display = 'flex';
    sincronizarQuadroTrimestralDestacadoV50();
  }

  function fecharQuadroTrimestralFlutuanteV50() {
    sgqFloatOpen = false;
    const panel = document.getElementById('smmSgqQuadroFloatV50');
    if (panel) panel.style.display = 'none';
  }

  function copiarQuadroFloatSgqV50() {
    const body = document.getElementById('smmSgqFloatBodyV50');
    const tbl = body?.querySelector('table');
    if (!tbl || typeof global.copiarTabelaOficial !== 'function') return;
    const fakeBtn = {
      closest: () => body,
      getAttribute: () => null
    };
    global.copiarTabelaOficial(fakeBtn);
  }

  function abrirQuadroTrimestralNovaJanelaV50(modo) {
    const m = modo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    sgqExtMode = m;
    try {
      const w = global.open('', 'smm_sgq_quadro_v50', 'width=1020,height=440,resizable=yes,scrollbars=yes');
      if (!w) {
        toast('⚠️ O navegador bloqueou a nova janela — abrindo em painel flutuante na tela.');
        abrirQuadroTrimestralFlutuanteV50(m);
        return;
      }
      sgqExtWin = w;
      w.document.open();
      w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Quadro Trimestral SGQ — ${m}</title>
        <style>
          body{margin:0;background:#071917;color:#eef6f4;font-family:Calibri,Arial,sans-serif;padding:12px;}
          .top{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid #1e4d47;gap:8px;flex-wrap:wrap;}
          .live{background:rgba(239,68,68,.18);color:#fca5a5;border:1px solid rgba(239,68,68,.45);border-radius:999px;padding:2px 9px;font-size:11px;font-weight:700;}
          table{width:100%;border-collapse:collapse;background:#fff;color:#000;}
          input.sgq-cell-input{width:100%;max-width:74px;border:1px solid transparent;background:transparent;text-align:center;font-weight:700;font-size:11.5px;color:#000;padding:2px;}
          input.sgq-cell-input:focus{border-color:#0284c7;background:#eff6ff;outline:none;}
          .sgq-reset-tri-btn{border:0;background:#e2e8f0;color:#0f172a;border-radius:4px;padding:1px 5px;font-size:10px;cursor:pointer;}
        </style></head><body>
        <div class="top">
          <div style="display:flex;align-items:center;gap:8px;">
            <strong id="sgqExtTitle" style="font-size:15px;">Quadro Oficial Trimestral (${m})</strong>
            <span id="sgqExtLive" class="live" style="display:none;">● Atualizando ao vivo</span>
          </div>
          <span style="font-size:12px;color:#a6cbc4;">Sincronizado automaticamente com os Gráficos SGQ e comparações</span>
        </div>
        <div id="sgqExtWrap"></div>
        <script>
          function editarCelulaSgqAvisos(c,t,f,v){ window.opener && window.opener.editarCelulaSgqAvisos && window.opener.editarCelulaSgqAvisos(c,t,f,v); }
          function editarCelulaSgqMeteoro(c,t,f,v){ window.opener && window.opener.editarCelulaSgqMeteoro && window.opener.editarCelulaSgqMeteoro(c,t,f,v); }
          function limparManualSgqTrimestre(m,c,t){ window.opener && window.opener.limparManualSgqTrimestre && window.opener.limparManualSgqTrimestre(m,c,t); }
        </script>
      </body></html>`);
      w.document.close();
      sincronizarQuadroTrimestralDestacadoV50();
    } catch (_) {
      abrirQuadroTrimestralFlutuanteV50(m);
    }
  }

  function sincronizarQuadroTrimestralDestacadoV50() {
    const isLive = Boolean(global.smmLiveCompRun?.AVISOS || global.smmLiveCompRun?.METEOROMARINHA || monitorState.status === 'running');

    if (sgqFloatOpen) {
      const body = document.getElementById('smmSgqFloatBodyV50');
      const tit = document.getElementById('smmSgqFloatTitleV50');
      const liveEl = document.getElementById('smmSgqFloatLiveV50');
      if (tit) tit.textContent = sgqFloatMode === 'METEOROMARINHA'
        ? '📊 Quadro Trimestral SGQ — Meteoromarinha (24H/48H)'
        : '📊 Quadro Oficial IAAMT — Avisos (FEID 12-01/2024)';
      if (liveEl) liveEl.style.display = isLive ? 'inline-flex' : 'none';
      if (body) {
        const html = obterHtmlTabelaQuadroTrimestral(sgqFloatMode);
        // Evita ID duplicado no DOM do documento principal
        body.innerHTML = html.replace(/id="(tblExcelIaamt|tblExcelGrafSgq)"/g, 'data-src-id="$1"');
      }
    }

    if (sgqExtWin && !sgqExtWin.closed) {
      try {
        const doc = sgqExtWin.document;
        const wrap = doc.getElementById('sgqExtWrap');
        const liveEl = doc.getElementById('sgqExtLive');
        if (liveEl) liveEl.style.display = isLive ? 'inline-flex' : 'none';
        if (wrap) wrap.innerHTML = obterHtmlTabelaQuadroTrimestral(sgqExtMode);
      } catch (_) {}
    }
  }

  /* --------------------------------------------------------------------------
     5. MODAL DE AUDITORIA IMEDIATA AO CLICAR NO ERRO (METEOROMARINHA & AVISOS)
     -------------------------------------------------------------------------- */
  const quickAuditCtx = {
    modulo: 'METEOROMARINHA',
    runId: '',
    rowIdx: -1,
    paramSigla: '',
    itemId: '',
    selectedCls: 'INCORRETO'
  };

  function normNumAviso(n) {
    if (typeof global.normNumAvisoCurto === 'function') return global.normNumAvisoCurto(n);
    const s = String(n || '').trim().toUpperCase();
    const m = s.match(/^0*(\d+)/);
    return m ? m[1] : s;
  }

  function localizarOuCriarItemAuditoriaImediata(modulo, run, rw, rowIdx, paramSigla, auditItemId) {
    const sec = getSectionData();
    if (!sec) return null;
    if (!Array.isArray(sec.auditoriaIncorretos)) sec.auditoriaIncorretos = [];
    if (typeof global.garantirListaAuditoriaIncorretos === 'function') {
      try { global.garantirListaAuditoriaIncorretos(); } catch (_) {}
    }

    if (auditItemId) {
      const byId = sec.auditoriaIncorretos.find(x => x && x.id === auditItemId);
      if (byId) return byId;
    }

    if (!rw) return null;

    if (modulo === 'AVISOS') {
      const per = typeof global.extrairPeriodoRealLinhaAvisoSMM === 'function'
        ? global.extrairPeriodoRealLinhaAvisoSMM(rw, run?.periodo)
        : String(run?.periodo || (rw.dtIniISO || '').slice(0, 7));
      const akey = `AV|${per}|${normNumAviso(rw.numAviso)}|${normTxt(rw.area).toUpperCase()}`;
      let found = sec.auditoriaIncorretos.find(x =>
        x && x.modulo === 'AVISOS' && (
          normTxt(x.auditKey) === normTxt(akey) ||
          (normNumAviso(x.numAviso) === normNumAviso(rw.numAviso) && normTxt(x.area) === normTxt(rw.area) && String(x.periodo || '') === String(per))
        )
      );
      if (!found) {
        const mmIdx = Math.max(0, (parseInt(per.slice(5, 7), 10) || 1) - 1);
        const meses = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
        const vig = rw.janela || `${(rw.dtIniISO || '').slice(0, 16).replace('T', ' ')}Z até ${(rw.dtFimISO || '').slice(0, 16).replace('T', ' ')}Z`;
        const prev = rw.previsto || `${rw.bftMin != null ? `Bft ${rw.bftMin}/${rw.bftMax}` : ''}${rw.ondaMin != null ? ` Hs ${rw.ondaMin}-${rw.ondaMax}m` : ''}`.trim();
        found = {
          id: `aud_av_q_${Date.now()}_${rowIdx}`,
          auditKey: akey,
          modulo: 'AVISOS',
          runId: run?.id || '',
          periodo: per,
          mes: meses[mmIdx] || per.slice(5, 7),
          numAviso: rw.numAviso || 'S/N',
          area: rw.area || '',
          tipo: rw.tipo || '',
          vigencia: vig,
          previsto: prev || '—',
          observado: rw.obsTexto || '—',
          desvio: rw.desvio || rw.nota || '—',
          fonte: rw.fonte || String(rw.obsTexto || '').split(':')[0] || 'Web',
          diagnostico: rw.diagnostico || (typeof global.diagnosticarCausaIncorretoAvisoWeb === 'function' ? global.diagnosticarCausaIncorretoAvisoWeb(rw) : 'Conferência técnica imediata'),
          statusAtual: rw.veredito === 'INCORRETO' ? 'INCORRETO' : `REVISADO (${rw.veredito})`,
          vereditoOriginal: rw.origVeredito || rw.veredito || 'INCORRETO',
          classificacaoRevisada: rw.veredito !== 'INCORRETO' ? rw.veredito : '',
          justificativa: '',
          evidencia: '',
          revisor: rw.revisadoPor || '',
          revisadoEm: ''
        };
        sec.auditoriaIncorretos.push(found);
      }
      return found;
    }

    // METEOROMARINHA
    const dtIso = String(rw.data || '').slice(0, 10);
    const per = dtIso.slice(0, 7);
    const prazoUp = String(rw.prazo || '24H').toUpperCase();
    const sg = String(paramSigla || 'GERAL').toUpperCase();
    const akey = `MM|${dtIso}|${prazoUp}|${normTxt(rw.area).toUpperCase()}|${sg}`;
    let found = sec.auditoriaIncorretos.find(x => {
      if (!x || x.modulo !== 'METEOROMARINHA') return false;
      if (normTxt(x.auditKey) === normTxt(akey)) return true;
      const xSg = typeof global.MAPA_PARAM_METEORO_SIGLA === 'object'
        ? (global.MAPA_PARAM_METEORO_SIGLA[normTxt(x.parametro).toUpperCase()] || x.parametro)
        : x.parametro;
      return String(x.data || '').slice(0, 10) === dtIso &&
        String(x.prazo || '').toUpperCase() === prazoUp &&
        normTxt(x.area) === normTxt(rw.area) &&
        normTxt(xSg) === normTxt(sg);
    });

    if (!found) {
      const pd = Array.isArray(rw.paramDetalhes)
        ? rw.paramDetalhes.find(p => String(p?.sigla || '').toUpperCase() === sg)
        : null;
      const nomes = { WW: 'Tempo Presente', VDD: 'Direção do Vento', VFF: 'Vento', ONDD: 'Direção da Onda', ONDH: 'Altura de Onda (Hs)', VIS: 'Visibilidade' };
      const clsAtual = pd?.classificacao || rw.veredito || 'INCORRETO';
      found = {
        id: `aud_mm_q_${Date.now()}_${rowIdx}_${sg}`,
        auditKey: akey,
        modulo: 'METEOROMARINHA',
        runId: run?.id || '',
        periodo: per,
        data: dtIso,
        dataBR: typeof global.formatDateBR === 'function' ? global.formatDateBR(dtIso) : dtIso.split('-').reverse().join('/'),
        prazo: prazoUp,
        area: rw.area || '',
        parametro: pd?.parametro || nomes[sg] || sg,
        previsto: pd?.previsto || pd?.prevRef || rw.previsao || '—',
        observado: pd?.observado || rw.obsTexto || '—',
        desvio: pd?.desvio || '—',
        fonte: pd?.fonte || 'Motor v44.0',
        diagnostico: typeof global.diagnosticarCausaIncorretoMeteoroWeb === 'function'
          ? global.diagnosticarCausaIncorretoMeteoroWeb(rw, pd)
          : 'Conferência técnica imediata',
        statusAtual: clsAtual === 'INCORRETO' ? 'INCORRETO' : `REVISADO (${clsAtual})`,
        vereditoOriginal: pd?.origClassificacao || clsAtual,
        classificacaoRevisada: clsAtual !== 'INCORRETO' ? clsAtual : '',
        justificativa: '',
        evidencia: '',
        revisor: '',
        revisadoEm: ''
      };
      sec.auditoriaIncorretos.push(found);
    }
    return found;
  }

  function garantirModalQuickAuditDOM() {
    if (typeof document === 'undefined' || !document.body) return null;
    let bd = document.getElementById('smmQuickAuditBackdropV50');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'smmQuickAuditBackdropV50';
    bd.className = 'smm-quick-audit-backdrop';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.addEventListener('click', ev => {
      if (ev.target === bd) fecharModalAuditoriaErroImediatoV50();
    });
    bd.innerHTML = `
      <div class="smm-quick-audit-modal">
        <div class="smm-quick-audit-head">
          <div>
            <div id="smmQaTitleV50" style="font-weight:800;font-size:0.96rem;color:var(--text);">🔎 Auditoria Imediata</div>
            <div id="smmQaSubV50" style="font-size:0.74rem;color:var(--text-muted);margin-top:2px;"></div>
          </div>
          <button type="button" class="btn btn-xs" onclick="fecharModalAuditoriaErroImediatoV50()">✕</button>
        </div>
        <div id="smmQaAuthBannerV50" class="smm-qa-auth-banner"></div>
        <div id="smmQaDetailsGridV50" class="smm-qa-details-grid"></div>
        <div class="smm-qa-section">
          <div style="font-size:0.74rem;font-weight:800;color:var(--text);margin-bottom:6px;">Selecione a Classificação / Confirmação:</div>
          <div id="smmQaClsBtnsV50" class="smm-qa-cls-btns">
            <button type="button" class="smm-qa-cls-btn" data-cls="INCORRETO" onclick="selecionarClsAuditoriaImediataV50('INCORRETO')">❌ Confirmar Incorreto</button>
            <button type="button" class="smm-qa-cls-btn" data-cls="CORRETO" onclick="selecionarClsAuditoriaImediataV50('CORRETO')">✅ Correto</button>
            <button type="button" class="smm-qa-cls-btn" data-cls="ACEITÁVEL" onclick="selecionarClsAuditoriaImediataV50('ACEITÁVEL')">🟦 Aceitável</button>
            <button type="button" class="smm-qa-cls-btn" data-cls="NÃO OBSERVADO" onclick="selecionarClsAuditoriaImediataV50('NÃO OBSERVADO')">⚪ Não Observado</button>
          </div>
        </div>
        <div class="smm-qa-form-grid">
          <div class="field">
            <label for="smmQaJusV50">Justificativa Técnica</label>
            <textarea id="smmQaJusV50" rows="2" placeholder="Descreva a conferência técnica (ex.: Passagem ASCAT confirmou vento dentro da faixa)..."></textarea>
          </div>
          <div class="field">
            <label for="smmQaEviV50">Evidência / Fonte Comprobatória</label>
            <input id="smmQaEviV50" type="text" list="auditEvidenciaList" placeholder="Ex.: Passagem ASCAT, Carta Sinótica 12Z, Boia PNBOIA..." />
          </div>
        </div>
        <div class="smm-quick-audit-foot">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="btnQaSuggestAiV50" type="button" class="btn btn-sm btn-warn" onclick="sugerirQuickAuditComIAV50()">✨ Sugerir c/ IA</button>
            <button id="btnQaRevertV50" type="button" class="btn btn-sm btn-danger" style="display:none;" onclick="reverterQuickAuditV50()">↩️ Reverter p/ Original</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="btnQaRerunV50" type="button" class="btn btn-sm btn-info" onclick="rodarComparacaoNovamentePosAuditoriaV50()" title="Reprocessar o mês preservando revisões manuais">🔄 Rodar Comparação Novamente</button>
            <button id="btnQaSaveV50" type="button" class="btn btn-sm btn-primary" onclick="salvarAuditoriaImediataV50()">💾 Confirmar / Salvar</button>
            <button type="button" class="btn btn-sm" onclick="fecharModalAuditoriaErroImediatoV50()">Fechar</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(bd);
    return bd;
  }

  function selecionarClsAuditoriaImediataV50(cls) {
    quickAuditCtx.selectedCls = String(cls || 'INCORRETO').toUpperCase();
    document.querySelectorAll('#smmQaClsBtnsV50 .smm-qa-cls-btn').forEach(btn => {
      btn.classList.toggle('is-active', btn.getAttribute('data-cls') === quickAuditCtx.selectedCls);
    });
  }

  function abrirModalAuditoriaErroImediatoV50(modulo, runId, rowIdx, paramSigla = null, auditItemId = null) {
    const sec = getSectionData();
    const mod = modulo === 'AVISOS' ? 'AVISOS' : 'METEOROMARINHA';
    let run = (sec?.runs || []).find(r => r && r.id === runId);
    if (!run) {
      run = mod === 'AVISOS'
        ? (typeof currentAvisosRun !== 'undefined' ? currentAvisosRun : global.currentAvisosRun)
        : (typeof currentMeteoroRun !== 'undefined' ? currentMeteoroRun : global.currentMeteoroRun);
    }
    let rw = (run && Array.isArray(run.rows) && rowIdx >= 0) ? run.rows[rowIdx] : null;
    const it = localizarOuCriarItemAuditoriaImediata(mod, run, rw, rowIdx, paramSigla, auditItemId);
    if (!it) {
      toast('⚠️ Não foi possível localizar os detalhes deste erro para auditoria.');
      return;
    }

    // Se veio direto de auditItemId sem rowIdx, tenta localizar run e rowIdx para permitir re-render e rerun
    if (!run && it.runId) run = (sec?.runs || []).find(r => r && r.id === it.runId);
    if (!run && it.periodo) run = (sec?.runs || []).find(r => r && r.tipo === mod && r.periodo === it.periodo);

    const revAuth = obterMembroSecao122LogadoSMM().autorizado
      ? obterMembroSecao122LogadoSMM()
      : (typeof global.obterRevisorAutenticadoCH122 === 'function' ? global.obterRevisorAutenticadoCH122() : { autorizado: false, motivo: 'Acesso restrito.' });

    // Destrava sessão de revisão automaticamente quando autorizado
    if (revAuth.autorizado && typeof auditReviewerSession !== 'undefined') {
      auditReviewerSession.ativo = true;
      auditReviewerSession.nome = revAuth.nome;
      auditReviewerSession.email = revAuth.email;
    }

    quickAuditCtx.modulo = mod;
    quickAuditCtx.runId = run?.id || it.runId || '';
    quickAuditCtx.rowIdx = rowIdx;
    quickAuditCtx.paramSigla = paramSigla || '';
    quickAuditCtx.itemId = it.id;

    const bd = garantirModalQuickAuditDOM();
    if (!bd) return;

    const tit = document.getElementById('smmQaTitleV50');
    const sub = document.getElementById('smmQaSubV50');
    const authBar = document.getElementById('smmQaAuthBannerV50');
    const grid = document.getElementById('smmQaDetailsGridV50');
    const jusEl = document.getElementById('smmQaJusV50');
    const eviEl = document.getElementById('smmQaEviV50');
    const revBtn = document.getElementById('btnQaRevertV50');
    const saveBtn = document.getElementById('btnQaSaveV50');
    const aiBtn = document.getElementById('btnQaSuggestAiV50');

    if (tit) {
      tit.textContent = mod === 'METEOROMARINHA'
        ? `🌊 Auditoria Imediata — ${it.parametro || paramSigla || 'Parâmetro'} (${it.area})`
        : `⚠️ Auditoria Imediata — Aviso ${it.numAviso || ''} (${it.area})`;
    }
    if (sub) {
      sub.textContent = mod === 'METEOROMARINHA'
        ? `Data: ${it.dataBR || it.data} • Prazo: ${it.prazo || '24H'} • Período: ${it.periodo || '—'}`
        : `Tipo: ${it.tipo || '—'} • Vigência: ${it.vigencia || '—'}`;
    }

    if (authBar) {
      if (revAuth.autorizado) {
        authBar.className = 'smm-qa-auth-banner is-ok';
        authBar.innerHTML = `🛡️ <b>Revisor CH-12.2 autenticado:</b> ${esc(revAuth.nome)} <span class="badge badge-info">${esc(revAuth.email)}</span>`;
      } else {
        authBar.className = 'smm-qa-auth-banner is-locked';
        authBar.innerHTML = `🔒 ${esc(revAuth.motivo || 'Auditoria restrita à Seção CH-12.2.')}`;
      }
    }

    const isRev = String(it.statusAtual || '').startsWith('REVISADO');
    if (grid) {
      grid.innerHTML = `
        <div class="smm-qa-detail-card"><span>Previsto</span><strong>${esc(it.previsto || '—')}</strong></div>
        <div class="smm-qa-detail-card"><span>Observado Real</span><strong>${esc(it.observado || '—')}</strong></div>
        <div class="smm-qa-detail-card"><span>Desvio</span><strong>${esc(it.desvio || '—')}</strong></div>
        <div class="smm-qa-detail-card"><span>Fonte</span><strong>${esc(it.fonte || '—')}</strong></div>
        <div class="smm-qa-detail-card is-wide"><span>Diagnóstico Automático</span><strong>${esc(it.diagnostico || '—')}</strong></div>
        <div class="smm-qa-detail-card is-wide"><span>Status Atual</span><strong>${esc(it.statusAtual || 'INCORRETO')}${it.revisor ? ` • Revisor: ${esc(it.revisor)}` : ''}</strong></div>`;
    }

    if (jusEl) {
      jusEl.value = it.justificativa || '';
      jusEl.disabled = !revAuth.autorizado;
    }
    if (eviEl) {
      eviEl.value = it.evidencia || '';
      eviEl.disabled = !revAuth.autorizado;
    }
    if (revBtn) revBtn.style.display = (isRev && revAuth.autorizado) ? '' : 'none';
    if (saveBtn) saveBtn.disabled = !revAuth.autorizado;
    if (aiBtn) aiBtn.disabled = !revAuth.autorizado;

    const clsInicial = (it.classificacaoRevisada || 'INCORRETO').toUpperCase();
    selecionarClsAuditoriaImediataV50(clsInicial);
    _posAbrirQuickAuditAplicarDraftV52(it.id);
    bd.classList.add('open');
  }

  function fecharModalAuditoriaErroImediatoV50() {
    document.getElementById('smmQuickAuditBackdropV50')?.classList.remove('open');
  }

  const smmQuickAuditIaDraftsV52 = new Map();
  let smmQuickAuditIaReqSeqV52 = 0;

  function _aplicarRascunhoIaQuickAuditDOMV52(obj) {
    if (!obj || typeof obj !== 'object') return;
    if (obj.classificacao_sugerida) selecionarClsAuditoriaImediataV50(obj.classificacao_sugerida);
    const jusEl = document.getElementById('smmQaJusV50');
    const eviEl = document.getElementById('smmQaEviV50');
    if (jusEl && obj.justificativa_tecnica) jusEl.value = String(obj.justificativa_tecnica).slice(0, 260);
    if (eviEl && obj.evidencia_recomendada) eviEl.value = String(obj.evidencia_recomendada).slice(0, 120);
  }

  function _posAbrirQuickAuditAplicarDraftV52(itId) {
    const draft = smmQuickAuditIaDraftsV52.get(itId);
    if (!draft) return;
    _aplicarRascunhoIaQuickAuditDOMV52(draft);
  }

  async function sugerirQuickAuditComIAV50() {
    const sec = getSectionData();
    const it = (sec?.auditoriaIncorretos || []).find(x => x && x.id === quickAuditCtx.itemId);
    if (!it) return;
    if (typeof global.gerarSugestaoItemAuditoriaIA !== 'function') {
      toast('⚠️ Módulo de IA Gemini não carregado.');
      return;
    }
    const ctxSnap = {
      modulo: quickAuditCtx.modulo || it.modulo || 'METEOROMARINHA',
      runId: quickAuditCtx.runId || it.runId || '',
      rowIdx: quickAuditCtx.rowIdx,
      paramSigla: quickAuditCtx.paramSigla || '',
      itemId: it.id,
      tituloCurto: it.parametro || it.numAviso || it.area || 'Item'
    };
    const reqToken = ++smmQuickAuditIaReqSeqV52;
    let cancelledByUser = false;
    const hudId = 'ia_quick_audit_' + ctxSnap.itemId;
    const btn = document.getElementById('btnQaSuggestAiV50');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Analisando em 2º plano...'; }
    if (typeof global.iniciarHudProgressoSMM === 'function') {
      global.iniciarHudProgressoSMM(hudId, {
        title: `✨ IA Gemini — ${ctxSnap.tituloCurto}`,
        step: 'Analisando previsão vs. observações (você pode navegar pelas abas)...',
        current: 0,
        total: 0,
        cancelFn: () => {
          cancelledByUser = true;
          if (typeof global.finalizarHudProgressoSMM === 'function') global.finalizarHudProgressoSMM(hudId);
          toast('⏹ Análise com IA cancelada.');
        }
      });
    }
    try {
      const res = await global.gerarSugestaoItemAuditoriaIA(it);
      if (cancelledByUser || reqToken !== smmQuickAuditIaReqSeqV52) return;
      if (!res?.ok) {
        if (res?.needsKey && typeof global.orientarConfiguracaoGeminiSMM === 'function') {
          global.orientarConfiguracaoGeminiSMM(res.error);
        } else {
          toast(`⚠️ IA Auditoria: ${res?.error || 'Falha ao consultar Gemini'}`);
        }
        return;
      }
      const obj = res.json || {};
      smmQuickAuditIaDraftsV52.set(ctxSnap.itemId, obj);
      const modalOpen = Boolean(document.getElementById('smmQuickAuditBackdropV50')?.classList.contains('open'));
      const sameItem = quickAuditCtx.itemId === ctxSnap.itemId;
      if (modalOpen && sameItem) {
        _aplicarRascunhoIaQuickAuditDOMV52(obj);
      }
      if (typeof global.exibirPopupParecerAuditoriaIAV53 === 'function') {
        global.exibirPopupParecerAuditoriaIAV53(ctxSnap, obj);
      } else if (modalOpen && sameItem) {
        toast(`✨ Sugestão IA preenchida (${obj.classificacao_sugerida || 'OK'}) — revise e clique em Confirmar / Salvar!`);
      } else if (typeof global.notificarConclusaoSegundoPlanoSMM === 'function') {
        global.notificarConclusaoSegundoPlanoSMM({
          title: `✨ IA concluiu — ${ctxSnap.tituloCurto}`,
          message: `Sugestão pronta: ${obj.classificacao_sugerida || 'OK'}. Clique para abrir a Auditoria já preenchida.`,
          actionLabel: 'Abrir Auditoria',
          onAction: () => {
            abrirModalAuditoriaErroImediatoV50(ctxSnap.modulo, ctxSnap.runId, ctxSnap.rowIdx, ctxSnap.paramSigla, ctxSnap.itemId);
            _posAbrirQuickAuditAplicarDraftV52(ctxSnap.itemId);
          }
        });
      }
    } finally {
      if (typeof global.finalizarHudProgressoSMM === 'function') global.finalizarHudProgressoSMM(hudId);
      const curBtn = document.getElementById('btnQaSuggestAiV50');
      if (curBtn) { curBtn.disabled = false; curBtn.textContent = '✨ Sugerir c/ IA'; }
    }
  }

  async function salvarAuditoriaImediataV50() {
    const sec = getSectionData();
    const it = (sec?.auditoriaIncorretos || []).find(x => x && x.id === quickAuditCtx.itemId);
    if (!it) return;

    const revAuth = obterMembroSecao122LogadoSMM().autorizado
      ? obterMembroSecao122LogadoSMM()
      : (typeof global.obterRevisorAutenticadoCH122 === 'function' ? global.obterRevisorAutenticadoCH122() : { autorizado: false, motivo: 'Acesso restrito.' });
    if (!revAuth.autorizado) {
      toast(`🔒 ${revAuth.motivo}`);
      return;
    }

    const cls = quickAuditCtx.selectedCls || 'INCORRETO';
    let jus = (document.getElementById('smmQaJusV50')?.value || '').trim();
    let evi = (document.getElementById('smmQaEviV50')?.value || '').trim();
    if (cls === 'INCORRETO' && !jus) jus = 'Erro confirmado pelo analista CH-12.2';
    if (cls === 'INCORRETO' && !evi) evi = 'Conferência técnica imediata';

    if (typeof global.aplicarRevisaoEmMemoria !== 'function') {
      toast('⚠️ Motor de auditoria indisponível.');
      return;
    }
    const res = global.aplicarRevisaoEmMemoria(it, cls, jus, evi, revAuth.nome, revAuth.email);
    if (!res.ok) {
      toast(`⚠️ ${res.erro}`);
      return;
    }

    if (cls === 'INCORRETO') {
      it.statusAtual = 'REVISADO (CONFIRMADO INCORRETO)';
      it.confirmadoIncorreto = true;
    } else {
      delete it.confirmadoIncorreto;
    }

    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem();
    if (typeof global.registrarAuditLogSMM === 'function') {
      global.registrarAuditLogSMM('AUDITORIA_SGQ', 'AUDITORIA_IMEDIATA', String(it.numAviso || it.data || it.id), `${cls} por ${revAuth.nome}: ${jus}`);
    }

    if (typeof global.propagarAlteracaoSistemaSMM === 'function') {
      global.propagarAlteracaoSistemaSMM('auditoria', { tipo: quickAuditCtx.modulo, skipAuditRebuild: true });
    } else if (typeof global.atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') {
      global.atualizarGraficosEFichasSgqPosComparacaoSMM();
    } else {
      if (typeof global.atualizarBadgeAuditoriaIncorretos === 'function') global.atualizarBadgeAuditoriaIncorretos();
      if (typeof global.renderizarGraficosSgq === 'function' && document.getElementById('secSubGraficos')?.classList.contains('active')) {
        global.renderizarGraficosSgq();
      }
      if (typeof global.renderizarSubAbaAuditoriaCompV50 === 'function') {
        global.renderizarSubAbaAuditoriaCompV50(quickAuditCtx.modulo);
      }
      sincronizarQuadroTrimestralDestacadoV50();
    }
    fecharModalAuditoriaErroImediatoV50();
    toast(`✅ Auditoria salva (${cls}) por ${revAuth.nome}${res.runAtualizada ? ' — SGQ recalculado!' : '!'}`);
  }

  async function reverterQuickAuditV50() {
    if (!quickAuditCtx.itemId || typeof global.reverterRevisaoAuditoriaIncorreto !== 'function') return;
    await global.reverterRevisaoAuditoriaIncorreto(quickAuditCtx.itemId);
    if (typeof global.renderizarSubAbaAuditoriaCompV50 === 'function') {
      global.renderizarSubAbaAuditoriaCompV50(quickAuditCtx.modulo);
    }
    sincronizarQuadroTrimestralDestacadoV50();
    fecharModalAuditoriaErroImediatoV50();
  }

  async function rodarComparacaoNovamentePosAuditoriaV50() {
    const sec = getSectionData();
    const it = (sec?.auditoriaIncorretos || []).find(x => x && x.id === quickAuditCtx.itemId);
    const mod = quickAuditCtx.modulo || it?.modulo || 'METEOROMARINHA';
    const per = String(it?.periodo || document.getElementById(mod === 'METEOROMARINHA' ? 'secMeteoroPeriod' : 'secAvisosPeriod')?.value || '').slice(0, 7);
    fecharModalAuditoriaErroImediatoV50();
    if (!/^\d{4}-\d{2}$/.test(per)) {
      toast('⚠️ Escolha um mês válido para rodar a comparação novamente.');
      return;
    }
    if (mod === 'METEOROMARINHA' && typeof global.executarComparacaoMeteoroWeb === 'function') {
      await global.executarComparacaoMeteoroWeb(false, { periodo: per, confirmedPartial: true, forceFull: true });
    } else if (mod === 'AVISOS' && typeof global.executarComparacaoAvisosWeb === 'function') {
      await global.executarComparacaoAvisosWeb(false, { periodo: per, confirmedPartial: true, forceFull: true });
    }
  }

  /* --------------------------------------------------------------------------
     EXPORTS GLOBAIS
     -------------------------------------------------------------------------- */
  global.ehLoginMembroSecao122SMM = ehLoginMembroSecao122SMM;
  global.obterMembroSecao122LogadoSMM = obterMembroSecao122LogadoSMM;
  global.atualizarVisibilidadeMonitorPorSessaoV50 = atualizarVisibilidadeMonitorPorSessaoV50;

  global.iniciarMonitorComparacaoV50 = iniciarMonitorComparacaoV50;
  global.registrarLogComparacaoV50 = registrarLogComparacaoV50;
  global.atualizarProgressoComparacaoV50 = atualizarProgressoComparacaoV50;
  global.finalizarMonitorComparacaoV50 = finalizarMonitorComparacaoV50;
  global.solicitarParadaComparacaoV50 = solicitarParadaComparacaoV50;
  global.abrirMonitorComparacaoFlutuanteV50 = abrirMonitorComparacaoFlutuanteV50;
  global.minimizarMonitorComparacaoV50 = minimizarMonitorComparacaoV50;
  global.fecharMonitorComparacaoV50 = fecharMonitorComparacaoV50;
  global.copiarLogMonitorComparacaoV50 = copiarLogMonitorComparacaoV50;
  global.abrirMonitorComparacaoJanelaExternaV50 = abrirMonitorComparacaoJanelaExternaV50;
  global.atualizarBarraInlineCompV50 = atualizarBarraInlineCompV50;
  global.obterEstadoDiagnosticoVivoV50 = obterEstadoDiagnosticoVivoV50;

  global.iniciarLoteStatsKpiV50 = iniciarLoteStatsKpiV50;
  global.registrarMesConcluidoLoteStatsV50 = registrarMesConcluidoLoteStatsV50;
  global.finalizarLoteStatsKpiV50 = finalizarLoteStatsKpiV50;
  global.alternarModoKpiLiveCompV50 = alternarModoKpiLiveCompV50;
  global.atualizarKpisLiveCompV50 = atualizarKpisLiveCompV50;

  global.agendarAtualizacaoGraficosSgqAoVivoV50 = agendarAtualizacaoGraficosSgqAoVivoV50;
  global.abrirQuadroTrimestralFlutuanteV50 = abrirQuadroTrimestralFlutuanteV50;
  global.fecharQuadroTrimestralFlutuanteV50 = fecharQuadroTrimestralFlutuanteV50;
  global.copiarQuadroFloatSgqV50 = copiarQuadroFloatSgqV50;
  global.abrirQuadroTrimestralNovaJanelaV50 = abrirQuadroTrimestralNovaJanelaV50;
  global.sincronizarQuadroTrimestralDestacadoV50 = sincronizarQuadroTrimestralDestacadoV50;

  global.abrirModalAuditoriaErroImediatoV50 = abrirModalAuditoriaErroImediatoV50;
  global.fecharModalAuditoriaErroImediatoV50 = fecharModalAuditoriaErroImediatoV50;
  global.selecionarClsAuditoriaImediataV50 = selecionarClsAuditoriaImediataV50;
  global.sugerirQuickAuditComIAV50 = sugerirQuickAuditComIAV50;
  global.smmQuickAuditIaDraftsV52 = smmQuickAuditIaDraftsV52;
  global.salvarAuditoriaImediataV50 = salvarAuditoriaImediataV50;
  global.reverterQuickAuditV50 = reverterQuickAuditV50;
  global.rodarComparacaoNovamentePosAuditoriaV50 = rodarComparacaoNovamentePosAuditoriaV50;
})(typeof window !== 'undefined' ? window : globalThis);
