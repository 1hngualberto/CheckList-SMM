// =============================================================================
// MÓDULO 37 (v41.0):
// 1. BARRA DE PROGRESSO HÍBRIDA ANTI-TRAVAMENTO & FLUIDEZ PC/CELULAR
//    - Yield da thread principal (smmYieldMainThread) nos lotes pesados
//    - Barra luminosa no topo (1-3s) + HUD compacto com %, etapas e cronômetro
//    - Proteção contra duplo-clique / reentrada e Debounce em filtros pesados
//    - Modo App Mobile (barra inferior + bottom-sheet de ferramentas)
// 2. CARD / DOSSIÊ COMPLETO DO MILITAR (Efetivo SMM & Seção CH-12.2)
//    - Todos os dados, documentos/anexos unificados, histórico SITREP e resumo
// 3. CATÁLOGO DE 100% DAS CAPACIDADES + BUSCA RÁPIDA UNIVERSAL (Ctrl+K)
// 4. ASSISTENTE DE AJUDA COM IA (gemini-helium) + ATALHOS FIXÁVEIS
// =============================================================================

const SMM_PINNED_SHORTCUTS_KEY = 'smm_user_pinned_shortcuts_v1';

// -----------------------------------------------------------------------------
// 1) UTILITÁRIOS DE NORMALIZAÇÃO, SEGURANÇA DE PERFIL & YIELD
// -----------------------------------------------------------------------------
function smmNormTxt(s) {
  if (typeof normTxtSemAcento === 'function') return normTxtSemAcento(String(s || '')).toLowerCase().trim();
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function smmEsc(s) {
  if (typeof escapeHtml === 'function') return escapeHtml(s);
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function smmYieldMainThread() {
  return new Promise(resolve => setTimeout(resolve, 0));
}

function ehSupervisorAutenticadoSMM() {
  const sess = typeof smmAuthSession !== 'undefined' ? smmAuthSession : null;
  const unlocked = typeof sectionUnlocked !== 'undefined' ? Boolean(sectionUnlocked) : false;
  return Boolean(sess?.access_token && sess?.isSupervisor && unlocked);
}

// -----------------------------------------------------------------------------
// 2) BARRA DE PROGRESSO HÍBRIDA (TOPO + HUD DETALHADO) & ANTI-DUPLO-CLIQUE
// -----------------------------------------------------------------------------
const smmTopBarTasks = new Set();
const smmTopBarTimers = new Map();
const smmHudTasks = new Map();
const smmActiveLockedCalls = new Set();
let smmHudTickTimer = null;
let smmHudMinimized = false;
let smmHudActiveTaskId = '';
let smmBgNoticeTimer = null;

function cancelarTarefaHudProgressoSMM(taskId) {
  const t = smmHudTasks.get(String(taskId || ''));
  if (!t || typeof t.cancelFn !== 'function') return;
  try {
    t.step = 'Cancelando operação...';
    renderizarHudProgressoSMM();
    t.cancelFn();
  } catch (_) {}
}

function alternarMinimizarHudProgressoSMM(forceVal) {
  smmHudMinimized = forceVal !== undefined ? Boolean(forceVal) : !smmHudMinimized;
  renderizarHudProgressoSMM();
}

function notificarConclusaoSegundoPlanoSMM(opts = {}) {
  if (typeof document === 'undefined' || !document.body) return;
  let host = document.getElementById('smmBgFinishBannerV52');
  if (!host) {
    host = document.createElement('div');
    host.id = 'smmBgFinishBannerV52';
    host.className = 'smm-bg-finish-banner';
    document.body.appendChild(host);
  }
  const hasAct = typeof opts.onAction === 'function';
  globalThis.__smmBgFinishActionV52 = hasAct ? opts.onAction : null;
  host.innerHTML = `
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
      <div style="min-width:0;">
        <strong style="font-size:0.80rem;color:var(--success);">${smmEsc(opts.title || '✅ Tarefa concluída')}</strong>
        <div style="font-size:0.74rem;color:var(--text);margin-top:2px;">${smmEsc(opts.message || '')}</div>
      </div>
      <button type="button" class="btn btn-xs btn-ghost" onclick="document.getElementById('smmBgFinishBannerV52')?.classList.remove('open')">✕</button>
    </div>
    ${hasAct ? `<div style="display:flex;justify-content:flex-end;margin-top:6px;"><button type="button" class="btn btn-xs btn-primary" onclick="const fn=globalThis.__smmBgFinishActionV52;document.getElementById('smmBgFinishBannerV52')?.classList.remove('open');if(typeof fn==='function')fn();">↗ ${smmEsc(opts.actionLabel || 'Abrir resultado')}</button></div>` : ''}`;
  host.classList.add('open');
  if (smmBgNoticeTimer) clearTimeout(smmBgNoticeTimer);
  smmBgNoticeTimer = setTimeout(() => {
    host?.classList.remove('open');
  }, 14000);
}

function iniciarBarraTopoSMM(taskId = 'default') {
  const key = String(taskId || 'default');
  smmTopBarTasks.add(key);
  if (smmTopBarTimers.has(key)) clearTimeout(smmTopBarTimers.get(key));
  // Auto-expiração defensiva para que a barra nunca fique presa em falhas silenciosas
  smmTopBarTimers.set(key, setTimeout(() => finalizarBarraTopoSMM(key), 45000));
  const bar = document.getElementById('smmGlobalTopProgressBar');
  if (bar) {
    bar.classList.add('active');
    bar.setAttribute('aria-hidden', 'false');
  }
}

function finalizarBarraTopoSMM(taskId = 'default') {
  const key = String(taskId || 'default');
  smmTopBarTasks.delete(key);
  if (smmTopBarTimers.has(key)) {
    clearTimeout(smmTopBarTimers.get(key));
    smmTopBarTimers.delete(key);
  }
  if (smmTopBarTasks.size === 0) {
    const bar = document.getElementById('smmGlobalTopProgressBar');
    if (bar) {
      bar.classList.remove('active');
      bar.setAttribute('aria-hidden', 'true');
    }
  }
}

function _garantirShellHudProgressoSMM(hud) {
  if (!hud || hud.dataset?.smmHudShell === '1') return;
  hud.innerHTML = `
    <div class="smm-hud-head" style="gap:6px;">
      <div class="smm-hud-title" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
        <span class="smm-hud-spinner" aria-hidden="true"></span>
        <span data-hud-title style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span>
      </div>
      <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
        <span class="smm-hud-pct" data-hud-pct>⏳</span>
        <button type="button" class="btn btn-xs btn-danger" data-hud-cancel style="padding:1px 7px;font-size:0.68rem;display:none;">⏹ Cancelar</button>
        <button type="button" class="btn btn-xs btn-ghost" data-hud-min style="padding:1px 6px;font-size:0.68rem;" title="Recolher barra">—</button>
      </div>
    </div>
    <div class="smm-hud-step" data-hud-step title=""></div>
    <div class="smm-hud-track">
      <div class="smm-hud-bar" data-hud-bar></div>
    </div>
    <div class="smm-hud-foot" data-hud-foot>
      <span data-hud-count></span>
      <span class="mono" data-hud-elapsed></span>
    </div>`;
  if (hud.dataset) hud.dataset.smmHudShell = '1';
  const cBtn = hud.querySelector('[data-hud-cancel]');
  if (cBtn && !cBtn.dataset?.smmHudBound) {
    if (cBtn.dataset) cBtn.dataset.smmHudBound = '1';
    cBtn.addEventListener('click', () => cancelarTarefaHudProgressoSMM(smmHudActiveTaskId));
  }
  const mBtn = hud.querySelector('[data-hud-min]');
  if (mBtn && !mBtn.dataset?.smmHudBound) {
    if (mBtn.dataset) mBtn.dataset.smmHudBound = '1';
    mBtn.addEventListener('click', () => alternarMinimizarHudProgressoSMM());
  }
}

function renderizarHudProgressoSMM() {
  const hud = document.getElementById('smmTaskProgressHud');
  if (!hud) return;
  const entries = Array.from(smmHudTasks.values());
  const hasDomQuery = typeof hud.querySelector === 'function';
  if (!entries.length) {
    smmHudActiveTaskId = '';
    hud.classList.remove('open');
    hud.setAttribute('aria-hidden', 'true');
    if (!hasDomQuery) hud.innerHTML = '';
    if (smmHudTickTimer) {
      clearInterval(smmHudTickTimer);
      smmHudTickTimer = null;
    }
    return;
  }

  const active = entries[entries.length - 1];
  smmHudActiveTaskId = String(active.id || '');
  const hasTot = Number(active.total) > 0;
  const cur = hasTot ? Math.min(Number(active.current || 0), Number(active.total)) : 0;
  const pct = hasTot ? Math.max(0, Math.min(100, Math.round((cur / Number(active.total)) * 100))) : null;
  const elapsedSec = ((Date.now() - active.startedAt) / 1000).toFixed(1);
  const countTxt = hasTot ? `${cur} de ${active.total}` : 'Processando em segundo plano...';
  const extraTxt = entries.length > 1 ? ` (+${entries.length - 1} em fila)` : '';
  const hasCancel = typeof active.cancelFn === 'function';

  // Fallback para mocks de teste sem querySelector (preserva comportamento DOM sem innerHTML no browser real)
  if (!hasDomQuery) {
    const cancelBtn = hasCancel
      ? `<button type="button" class="btn btn-xs btn-danger" style="padding:1px 7px;font-size:0.68rem;" onclick="cancelarTarefaHudProgressoSMM('${smmEsc(active.id)}')">⏹ Cancelar</button>`
      : '';
    const minBtn = `<button type="button" class="btn btn-xs btn-ghost" style="padding:1px 6px;font-size:0.68rem;" onclick="alternarMinimizarHudProgressoSMM()" title="${smmHudMinimized ? 'Expandir barra' : 'Recolher barra'}">${smmHudMinimized ? '▴' : '—'}</button>`;
    hud.classList.toggle('is-minimized', Boolean(smmHudMinimized));
    hud.innerHTML = smmHudMinimized
      ? `<div class="smm-hud-head" style="gap:6px;"><div class="smm-hud-title"><span class="smm-hud-spinner" aria-hidden="true"></span><span>${smmEsc(active.title || 'Processando...')}</span></div><div><span class="smm-hud-pct">${pct !== null ? `${pct}%` : `${elapsedSec}s`}</span>${cancelBtn}${minBtn}</div></div>`
      : `<div class="smm-hud-head"><div class="smm-hud-title"><span class="smm-hud-spinner" aria-hidden="true"></span><span>${smmEsc(active.title || 'Processando...')}</span></div><div><span class="smm-hud-pct">${pct !== null ? `${pct}%` : '⏳'}</span>${cancelBtn}${minBtn}</div></div><div class="smm-hud-step">${smmEsc(active.step || 'Executando operação...')}</div><div class="smm-hud-track"><div class="smm-hud-bar${pct === null ? ' indeterminate' : ''}" style="${pct !== null ? `width:${pct}%;` : ''}"></div></div><div class="smm-hud-foot"><span>${smmEsc(countTxt + extraTxt)}</span><span class="mono">${elapsedSec}s</span></div>`;
    hud.classList.add('open');
    hud.setAttribute('aria-hidden', 'false');
    return;
  }

  _garantirShellHudProgressoSMM(hud);

  hud.classList.toggle('is-minimized', Boolean(smmHudMinimized));

  const titleEl = hud.querySelector('[data-hud-title]');
  if (titleEl) titleEl.textContent = active.title || 'Processando...';

  const pctEl = hud.querySelector('[data-hud-pct]');
  if (pctEl) pctEl.textContent = pct !== null ? `${pct}%` : (smmHudMinimized ? `${elapsedSec}s` : '⏳');

  const cBtn = hud.querySelector('[data-hud-cancel]');
  if (cBtn) cBtn.style.display = hasCancel ? 'inline-flex' : 'none';

  const mBtn = hud.querySelector('[data-hud-min]');
  if (mBtn) {
    mBtn.textContent = smmHudMinimized ? '▴' : '—';
    mBtn.title = smmHudMinimized ? 'Expandir barra' : 'Recolher barra';
  }

  const stepEl = hud.querySelector('[data-hud-step]');
  if (stepEl) {
    stepEl.style.display = smmHudMinimized ? 'none' : '';
    const stepTxt = active.step || 'Executando operação...';
    stepEl.textContent = stepTxt;
    stepEl.title = stepTxt;
  }

  const barEl = hud.querySelector('[data-hud-bar]');
  if (barEl) {
    barEl.classList.toggle('indeterminate', pct === null);
    barEl.style.width = pct !== null ? `${pct}%` : '';
  }

  const footEl = hud.querySelector('[data-hud-foot]');
  if (footEl) footEl.style.display = smmHudMinimized ? 'none' : '';

  const countEl = hud.querySelector('[data-hud-count]');
  if (countEl) countEl.textContent = countTxt + extraTxt;

  const elapsedEl = hud.querySelector('[data-hud-elapsed]');
  if (elapsedEl) elapsedEl.textContent = `${elapsedSec}s • Você pode navegar entre as abas`;

  hud.classList.add('open');
  hud.setAttribute('aria-hidden', 'false');
}

function iniciarHudProgressoSMM(taskId = 'task', opts = {}) {
  const key = String(taskId || 'task');
  smmHudTasks.set(key, {
    id: key,
    title: opts.title || 'Processando operação...',
    step: opts.step || 'Iniciando...',
    current: Number(opts.current || 0),
    total: Number(opts.total || 0),
    cancelFn: typeof opts.cancelFn === 'function' ? opts.cancelFn : null,
    startedAt: Date.now()
  });
  iniciarBarraTopoSMM('hud_' + key);
  if (!smmHudTickTimer) {
    smmHudTickTimer = setInterval(renderizarHudProgressoSMM, 300);
  }
  renderizarHudProgressoSMM();
}

function atualizarHudProgressoSMM(taskId = 'task', opts = {}) {
  const key = String(taskId || 'task');
  const cur = smmHudTasks.get(key);
  if (!cur) {
    iniciarHudProgressoSMM(key, opts);
    return;
  }
  if (opts.title !== undefined) cur.title = opts.title;
  if (opts.step !== undefined) cur.step = opts.step;
  if (opts.current !== undefined) cur.current = Number(opts.current);
  if (opts.total !== undefined) cur.total = Number(opts.total);
  if (typeof opts.cancelFn === 'function') cur.cancelFn = opts.cancelFn;
  renderizarHudProgressoSMM();
}

function finalizarHudProgressoSMM(taskId = 'task') {
  const key = String(taskId || 'task');
  smmHudTasks.delete(key);
  finalizarBarraTopoSMM('hud_' + key);
  renderizarHudProgressoSMM();
}

function envolverFuncaoAssincronaComProgressoSMM(fnName, opts = {}) {
  const orig = window[fnName];
  if (typeof orig !== 'function' || orig.__smmProgWrapped) return false;
  const mode = opts.mode === 'hud' ? 'hud' : 'top';
  const lockSameCall = opts.lockSameCall !== false;
  const disableActiveBtn = opts.disableActiveBtn !== undefined
    ? Boolean(opts.disableActiveBtn)
    : (mode === 'hud' && lockSameCall);
  const lockTimeoutMs = Math.max(5000, Number(opts.lockTimeoutMs || 60000));

  const wrapped = async function (...args) {
    if (lockSameCall && smmActiveLockedCalls.has(fnName)) {
      if (typeof mostrarToast === 'function') mostrarToast('⏳ Aguarde, esta ação ainda está em andamento...');
      return;
    }
    if (lockSameCall) smmActiveLockedCalls.add(fnName);

    let busyBtn = null;
    if (disableActiveBtn) {
      try {
        const act = document.activeElement;
        const protectedEl = act && typeof act.closest === 'function'
          && act.closest('#smmTaskProgressHud, #smmCompLiveMonitorV50, .topbar, .smm-nav-sidebar, [data-smm-never-disable]');
        if (act && act.tagName === 'BUTTON' && !protectedEl && !act.disabled && !act.classList.contains('is-smm-busy')) {
          busyBtn = act;
          busyBtn.classList.add('is-smm-busy');
          busyBtn.disabled = true;
        }
      } catch (e) {}
    }

    const liberarRecursos = () => {
      if (busyBtn) {
        try {
          busyBtn.classList.remove('is-smm-busy');
          busyBtn.disabled = false;
        } catch (e) {}
      }
      if (lockSameCall) smmActiveLockedCalls.delete(fnName);
    };

    const lockGuardTimer = setTimeout(() => {
      liberarRecursos();
    }, lockTimeoutMs);
    if (typeof lockGuardTimer.unref === 'function') lockGuardTimer.unref();

    const taskKey = 'fn_' + fnName;
    if (mode === 'hud') {
      iniciarHudProgressoSMM(taskKey, {
        title: opts.title || 'Processando...',
        step: opts.step || 'Executando tarefa em segundo plano...',
        current: 0,
        total: 0
      });
    } else {
      iniciarBarraTopoSMM(taskKey);
    }

    try {
      return await orig.apply(this, args);
    } finally {
      clearTimeout(lockGuardTimer);
      if (mode === 'hud') finalizarHudProgressoSMM(taskKey);
      else finalizarBarraTopoSMM(taskKey);
      liberarRecursos();
    }
  };
  wrapped.__smmProgWrapped = true;
  window[fnName] = wrapped;
  return true;
}

function instalarWrappersProgressoSMM() {
  const specs = [
    ['entrarComSupabaseAuth', { mode: 'top', lockSameCall: true, disableActiveBtn: false }],
    ['carregarDadosSecaoNuvem', { mode: 'top', lockSameCall: false, disableActiveBtn: false }],
    ['sincronizarAdestramentoNuvem', { mode: 'top', lockSameCall: false, disableActiveBtn: false }],
    ['carregarListaUsuariosSistema', { mode: 'top', lockSameCall: false, disableActiveBtn: false }],
    ['criarNovoUsuarioSistema', { mode: 'top', lockSameCall: true, disableActiveBtn: false }],
    ['salvarNovaSenhaUsuarioSistema', { mode: 'top', lockSameCall: true, disableActiveBtn: false }],
    ['salvarChaveGeminiSecao', { mode: 'top', lockSameCall: true, disableActiveBtn: false }],
    ['testarConexaoGeminiSMM', { mode: 'top', lockSameCall: true, disableActiveBtn: false }],
    ['carregarDiagnosticoAuditStorage', { mode: 'top', lockSameCall: false, disableActiveBtn: false }],
    ['sugerirLinhaAuditoriaComIA', { mode: 'hud', title: '✨ IA Gemini — Auditoria de Incorreto', step: 'Analisando justificativa e evidência...', lockSameCall: false, disableActiveBtn: false }],
    ['sugerirLoteAuditoriaComIA', { mode: 'hud', title: '✨ IA Gemini — Auditoria em Lote', step: 'Analisando itens selecionados...', lockSameCall: true }],
    ['gerarResumoExecutivoComandoIA', { mode: 'hud', title: '✨ Resumo Executivo IA', step: 'Consolidando dados do Comando...', lockSameCall: true }],
    ['gerarResumoPassagemTurnoIA', { mode: 'hud', title: '✨ Resumo de Passagem IA', step: 'Montando síntese do turno...', lockSameCall: true }],
    ['importarOsAutomaticaRapida', { mode: 'hud', title: '📄 Leitor Automático de OS', step: 'Extraindo texto / OCR da OS...', lockSameCall: true }],
    ['importarOsNoModal', { mode: 'hud', title: '📄 Leitor Automático de OS', step: 'Processando documento anexo...', lockSameCall: true }],
    ['sincronizarPastasLocaisPC', { mode: 'hud', title: '🖥️ Pastas do PC', step: 'Varrendo pastas e subpastas...', lockSameCall: false, disableActiveBtn: false }],
    ['sincronizarTodasPastasPC', { mode: 'hud', title: '🖥️ Sincronizando Pastas do PC', step: 'Atualizando acervo local/nuvem...', lockSameCall: false, disableActiveBtn: false }],
    ['importarPastaFallbackSlot', { mode: 'hud', title: '📁 Importação de Pasta & Subpastas', step: 'Lendo estrutura de pastas...', lockSameCall: false, disableActiveBtn: false }],
    ['executarMigracaoStorageSMM', { mode: 'hud', title: '☁️ Migração Supabase Storage', step: 'Movendo anexos para buckets...', lockSameCall: true }],
    ['salvarAuditoriaImediataV50', { mode: 'hud', title: '💾 Salvando Auditoria', step: 'Recalculando SGQ e sincronizando...', lockSameCall: true }],
    ['rodarComparacaoNovamentePosAuditoriaV50', { mode: 'hud', title: '🔄 Reprocessando Comparação', step: 'Preservando revisões e recalculando...', lockSameCall: true }],
    ['gerarRelatorioSubMouraXlsx', { mode: 'hud', title: '📊 Planilha Sub Moura (.XLSX)', step: 'Montando planilhas e gráficos...', lockSameCall: true }],
    ['gerarPlanilhaSubMouraOds', { mode: 'hud', title: '📊 Planilha Sub Moura (.ODS)', step: 'Montando documento ODF...', lockSameCall: true }],
    ['baixarOdtControleTransmissoesV43', { mode: 'hud', title: '📄 Controle de Transmissões (.ODT)', step: 'Gerando documento oficial ODT...', lockSameCall: true }],
    ['baixarOdtSinaisBandeiraV43', { mode: 'hud', title: '🚩 Sinais de Bandeira (.ODT)', step: 'Rasterizando bandeiras e gerando ODT...', lockSameCall: true }],
    ['gerarPacoteZipAtendimento', { mode: 'hud', title: '📦 Pacote Atendimento (.ZIP)', step: 'Empacotando arquivos do atendimento...', lockSameCall: true }],
    ['baixarZipArquivosSelecionados', { mode: 'hud', title: '📦 Download em Lote (.ZIP)', step: 'Compactando arquivos selecionados...', lockSameCall: true }],
    ['reconciliarDatasAcervoPorNomeSMM', { mode: 'hud', title: '📅 Reconciliando Datas do Acervo', step: 'Analisando nomes oficiais e atualizando...', lockSameCall: true }],
    ['abrirVisualizadorArquivoSecaoV45', { mode: 'hud', title: '👁️ Carregando Visualizador', step: 'Buscando arquivo na nuvem / R2 / Drive...', lockSameCall: false, disableActiveBtn: false }],
    ['reindexarArquivosDaNuvemSecao', { mode: 'hud', title: '🚑 Recuperação da Nuvem', step: 'Reindexando acervo remoto...', lockSameCall: true }],
    ['testarApiCh11UiV52', { mode: 'hud', title: '🛟 Testando API CH-11', step: 'Consultando PNBOIA / REMObs...', lockSameCall: true }],
    ['testarDriveBridgeUiV51', { mode: 'hud', title: '☁️ Testando Google Drive 5 TB', step: 'Validando Web App Bridge...', lockSameCall: true }],
    ['executarExtracaoDetalheModalSMM', { mode: 'hud', title: '📋 Extraindo Detalhe de Serviço', step: 'Lendo escala de Previsores/Analistas...', lockSameCall: true }]
  ];
  specs.forEach(([name, cfg]) => envolverFuncaoAssincronaComProgressoSMM(name, cfg));
}

// Debounce suave (140ms) em filtros de listas grandes para zerar engasgos ao digitar (100% CSP-safe, sem eval/new Function)
const SMM_DEBOUNCED_INPUT_HANDLERS = {
  secFilesSearch: () => {
    if (typeof renderizarArquivosSecao === 'function') renderizarArquivosSecao();
  },
  secAuditSearch: () => {
    try { if (typeof secAuditShowAll !== 'undefined') secAuditShowAll = false; } catch (_) {}
    if (typeof window !== 'undefined' && 'secAuditShowAll' in window) window.secAuditShowAll = false;
    if (typeof renderizarAuditoriaIncorretos === 'function') renderizarAuditoriaIncorretos();
  },
  secAvisosSearch: () => {
    const run = (typeof currentAvisosRun !== 'undefined')
      ? currentAvisosRun
      : (typeof window !== 'undefined' ? window.currentAvisosRun : null);
    if (typeof renderizarResultadoAvisos === 'function') renderizarResultadoAvisos(run);
  },
  secMeteoroSearch: () => {
    try { if (typeof secMeteoroShowAll !== 'undefined') secMeteoroShowAll = false; } catch (_) {}
    if (typeof window !== 'undefined' && 'secMeteoroShowAll' in window) window.secMeteoroShowAll = false;
    const run = (typeof currentMeteoroRun !== 'undefined')
      ? currentMeteoroRun
      : (typeof window !== 'undefined' ? window.currentMeteoroRun : null);
    if (typeof renderizarResultadoMeteoro === 'function') renderizarResultadoMeteoro(run);
  },
  adestSmmSearch: () => {
    if (typeof renderizarPainelAdestSmm === 'function') renderizarPainelAdestSmm();
  },
  licSearchIn: () => {
    if (typeof renderizarLicoesAprendidas === 'function') renderizarLicoesAprendidas();
  },
  ramaisSearchInput: () => {
    if (typeof renderizarAbaRamais === 'function') renderizarAbaRamais();
  },
  senhasSearchInput: () => {
    if (typeof renderizarAbaSenhas === 'function') renderizarAbaSenhas();
  }
};

function aplicarDebounceEmInputPorIdSMM(id, delayMs = 140, customHandler = null) {
  const el = document.getElementById(id);
  if (!el || el.dataset?.smmDebounced === '1') return;
  const runner = (typeof customHandler === 'function') ? customHandler : SMM_DEBOUNCED_INPUT_HANDLERS[id];
  if (typeof runner !== 'function') return;
  if (el.dataset) el.dataset.smmDebounced = '1';
  if (typeof el.removeAttribute === 'function') el.removeAttribute('oninput');
  let timer = null;
  el.addEventListener('input', ev => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        runner.call(el, ev);
      } catch (err) {
        if (typeof console !== 'undefined' && typeof console.warn === 'function') {
          console.warn('[SMM Debounce] Erro ao executar filtro:', id, err);
        }
      }
    }, delayMs);
  });
}

let smmDebounceObserverStarted = false;
function instalarDebounceFiltrosPesadosSMM() {
  if (smmDebounceObserverStarted) return;
  smmDebounceObserverStarted = true;
  const ids = ['secFilesSearch', 'secAuditSearch', 'secAvisosSearch', 'secMeteoroSearch', 'adestSmmSearch', 'licSearchIn', 'ramaisSearchInput', 'senhasSearchInput'];
  ids.forEach(id => aplicarDebounceEmInputPorIdSMM(id, 140));
  ['renderizarLicoesAprendidas', 'renderizarPainelAdestSmm'].forEach(fnName => {
    const orig = window[fnName];
    if (typeof orig !== 'function' || orig.__smmDebHook) return;
    const wrapped = function (...args) {
      const r = orig.apply(this, args);
      aplicarDebounceEmInputPorIdSMM('licSearchIn', 140);
      aplicarDebounceEmInputPorIdSMM('adestSmmSearch', 140);
      return r;
    };
    wrapped.__smmDebHook = true;
    window[fnName] = wrapped;
  });
}

// Navegação Mobile Estilo Aplicativo
function sincronizarNavInferiorMobileSMM() {
  const nav = document.getElementById('smmMobileBottomNav');
  if (!nav) return;
  const secOpen = Boolean(document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open'));
  let activeTab = 'checklist';
  if (secOpen) {
    activeTab = 'secao';
  } else {
    const mapIds = {
      viewChecklist: 'checklist',
      viewTransmissoes: 'transmissoes',
      viewBandeiras: 'bandeiras',
      viewPassagem: 'passagem',
      viewRamais: 'ramais',
      viewLimpeza: 'limpeza',
      viewSenhas: 'senhas',
      viewBpme: 'bpme'
    };
    const activeSec = document.querySelector('.views-host .view-section.active');
    if (activeSec && mapIds[activeSec.id]) activeTab = mapIds[activeSec.id];
  }
  nav.querySelectorAll('.smm-mnav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mtab === activeTab);
  });
}

function instalarHooksNavMobileSMM() {
  ['trocarAbaPrincipal', 'abrirWorkspaceSecao', 'minimizarAreaSecao'].forEach(fnName => {
    const orig = window[fnName];
    if (typeof orig !== 'function' || orig.__smmMobNavWrapped) return;
    const wrapped = function (...args) {
      const r = orig.apply(this, args);
      setTimeout(sincronizarNavInferiorMobileSMM, 30);
      return r;
    };
    wrapped.__smmMobNavWrapped = true;
    window[fnName] = wrapped;
  });
}

function abrirMenuFerramentasMobileSMM() {
  const back = document.getElementById('smmMobileToolsBackdrop');
  if (back) back.classList.add('open');
}

// -----------------------------------------------------------------------------
// 3) CARD / DOSSIÊ COMPLETO DO MILITAR (EFETIVO SMM & SEÇÃO CH-12.2)
// -----------------------------------------------------------------------------
function smmFormatDataCard(iso) {
  if (!iso) return '—';
  if (typeof formatarDataBRCurta === 'function') return formatarDataBRCurta(iso) || '—';
  if (typeof formatDateBR === 'function') return formatDateBR(iso) || '—';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso);
}

function coletarDocumentosMilitarSMM(p) {
  if (!p) return [];
  const docs = [];
  const orders = (typeof adestData !== 'undefined' && Array.isArray(adestData?.orders)) ? adestData.orders : [];
  const sheets = (typeof adestData !== 'undefined' && Array.isArray(adestData?.sheets)) ? adestData.sheets : [];

  orders.filter(o => o.personId === p.id).forEach(o => {
    docs.push({
      id: o.id,
      kind: 'OS',
      icon: '📜',
      badgeCls: o.status === 'ASSINADA' ? 'badge-success' : 'badge-warn',
      badgeText: o.status === 'ASSINADA' ? 'OS Assinada' : 'Minuta OS',
      title: `OS ${o.osNumber || 's/n'}-${o.osYear || ''} • ${o.roleName || 'Serviço SMM'}`,
      meta: [o.nup ? `NUP ${o.nup}` : '', o.effectiveDate ? `A contar de ${smmFormatDataCard(o.effectiveDate)}` : ''].filter(Boolean).join(' • ') || 'Ordem de Serviço SMM',
      hasPdf: Boolean(o.pdfDocKey),
      pdfDocKey: o.pdfDocKey || '',
      pdfFileName: o.pdfFileName || `OS_${o.osNumber || 'SMM'}.pdf`,
      orderId: o.id
    });
  });

  sheets.filter(s => s.personId === p.id).forEach(s => {
    const pg = typeof progressoPapeleta === 'function' ? progressoPapeleta(s) : { done: 0, total: (s.items || []).length, pct: 0 };
    docs.push({
      id: s.id,
      kind: 'PAPELETA',
      icon: '📋',
      badgeCls: s.status === 'APROVADA' ? 'badge-success' : 'badge-info',
      badgeText: s.status === 'APROVADA' ? 'Capacitação Aprovada' : `${pg.pct}% (${pg.done}/${pg.total})`,
      title: `Ficha de Capacitação — ${s.roleName || 'SMM'}`,
      meta: `Criada em ${s.createdAt ? new Date(s.createdAt).toLocaleDateString('pt-BR') : '—'}${s.token ? ` • Link ?adestramento=${s.token}` : ''}`,
      sheetId: s.id
    });
  });

  const prof = p.isSectionMember
    ? (typeof garantirPerfilSecaoMilitar === 'function' ? garantirPerfilSecaoMilitar(p) : (p.secProfile || {}))
    : (p.secProfile || {});

  (prof.absences || []).forEach((a, idx) => {
    if (a.docKey || a.notes) {
      docs.push({
        id: `abs_${idx}`,
        kind: a.docKey ? 'ANEXO_FICHA' : 'REGISTRO_AFAST',
        icon: a.docKey ? '📎' : '📅',
        badgeCls: a.docKey ? 'badge-purple' : 'badge-muted',
        badgeText: a.type || 'Afastamento',
        title: a.docFileName || `${a.type || 'Afastamento'} (${smmFormatDataCard(a.startDate)} → ${smmFormatDataCard(a.endDate || a.startDate)})`,
        meta: a.notes || 'Registrado em Férias, Licenças & Afastamentos',
        docKey: a.docKey || '',
        fileName: a.docFileName || `${a.type || 'afastamento'}.pdf`,
        mime: a.docMime || 'application/pdf',
        encMode: a.docEncMode || 'plain'
      });
    }
  });

  (prof.attachments || []).forEach((d, idx) => {
    docs.push({
      id: d.id || `att_${idx}`,
      kind: 'ANEXO_FICHA',
      icon: '🗂️',
      badgeCls: d.encMode && d.encMode !== 'plain' ? 'badge-warn' : 'badge-info',
      badgeText: d.category || 'Documento',
      title: d.fileName || 'Documento anexado',
      meta: [d.notes || '', d.sizeKb ? `${d.sizeKb} KB` : '', d.uploadedAt ? new Date(d.uploadedAt).toLocaleDateString('pt-BR') : ''].filter(Boolean).join(' • ') || 'Anexo da Ficha',
      docKey: d.docKey || '',
      fileName: d.fileName || 'documento',
      mime: d.mime || 'application/octet-stream',
      encMode: d.encMode || 'plain'
    });
  });

  return docs;
}

function coletarHistoricoSitrepMilitarSMM(p) {
  if (!p || !p.isSectionMember) {
    return { total: 0, counts: { bordo: 0, svc: 0, folga: 0, afastado: 0 }, timeline: [] };
  }
  const daysObj = (typeof adestData !== 'undefined' && adestData?.sitrepDays && typeof adestData.sitrepDays === 'object')
    ? adestData.sitrepDays
    : {};
  const dates = Object.keys(daysObj).sort((a, b) => b.localeCompare(a));
  const todayIso = typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10);
  if (!dates.includes(todayIso)) dates.unshift(todayIso);

  const counts = { bordo: 0, svc: 0, folga: 0, afastado: 0 };
  const timeline = [];
  dates.forEach(dt => {
    const dayRec = daysObj[dt];
    const hasExplicit = Boolean(dayRec?.entries?.[p.id]?.status);
    let st = null;
    if (typeof obterSituacaoSitrepMilitarData === 'function') {
      st = obterSituacaoSitrepMilitarData(p, dt);
    } else if (hasExplicit) {
      const e = dayRec.entries[p.id];
      st = { status: e.status, label: e.detail ? `${e.status} ${e.detail}` : e.status, detail: e.detail || '', returnDate: e.returnDate || '', isAway: /lic|ferias|dst|dispensa|recesso|baix/i.test(e.status), cat: 'presente', confirmed: true, source: e.source || 'manual' };
    }
    if (!st) return;
    if (dt === todayIso || hasExplicit || st.isAway) {
      if (st.isAway) counts.afastado++;
      else if (st.cat === 'svc' || /svc/i.test(st.status || '')) counts.svc++;
      else if (st.cat === 'folga' || /folga|recesso/i.test(st.status || '')) counts.folga++;
      else counts.bordo++;

      timeline.push({
        isoDate: dt,
        dateBR: smmFormatDataCard(dt),
        label: st.label || st.status || 'a bordo',
        isAway: Boolean(st.isAway),
        cat: st.cat || 'presente',
        confirmed: Boolean(st.confirmed),
        returnDate: st.returnDate || '',
        source: st.source || 'padrao'
      });
    }
  });

  return { total: timeline.length, counts, timeline };
}

function gerarResumoNarrativoMilitarSMM(p) {
  if (!p) return '';
  const nome = `${p.rank || ''} ${p.nomeGuerra || p.nomeCompleto || ''}`.trim();
  const origem = p.isSectionMember ? 'integrante do efetivo orgânico da Seção CH-12.2' : `militar externo (${p.originSector || 'outro setor'})`;
  const roles = (p.qualifiedRoles || []).length ? p.qualifiedRoles.join(', ') : 'ainda sem função habilitada por OS';
  const orders = (typeof adestData !== 'undefined' && Array.isArray(adestData?.orders)) ? adestData.orders.filter(o => o.personId === p.id) : [];
  const sheets = (typeof adestData !== 'undefined' && Array.isArray(adestData?.sheets)) ? adestData.sheets.filter(s => s.personId === p.id) : [];
  const docs = coletarDocumentosMilitarSMM(p);

  const osTxt = orders.length
    ? orders.map(o => `OS ${o.osNumber || 's/n'}-${o.osYear || ''} (${o.roleName || 'SMM'}, ${o.status === 'ASSINADA' ? 'assinada' : 'minuta'})`).join('; ')
    : 'nenhuma OS lançada';

  let extra = '';
  if (p.isSectionMember) {
    const prof = typeof garantirPerfilSecaoMilitar === 'function' ? garantirPerfilSecaoMilitar(p) : (p.secProfile || {});
    const sitHoje = typeof obterSituacaoSitrepHojeMilitar === 'function' ? obterSituacaoSitrepHojeMilitar(p) : null;
    const isSt = typeof calcularStatusIsMilitar === 'function' ? calcularStatusIsMilitar(prof) : null;
    const prSt = typeof calcularStatusPromocaoMilitar === 'function' ? calcularStatusPromocaoMilitar(prof) : null;
    const abs = typeof obterAfastamentoAtivoOuProximo === 'function' ? obterAfastamentoAtivoOuProximo(prof.absences, prof.vacationPlans) : null;
    const sitrepHist = coletarHistoricoSitrepMilitarSMM(p);
    const embTxt = prof.embarkDate
      ? `Embarcado no CHM em ${smmFormatDataCard(prof.embarkDate)}${typeof calcularTempoEmbarque === 'function' ? ` (${calcularTempoEmbarque(prof.embarkDate)})` : ''}.`
      : '';
    const sitTxt = sitHoje ? `Situação atual no SITREP diário: "${sitHoje.label}" (${sitHoje.confirmed ? 'confirmado' : 'padrão aguardando confirmação'}).` : '';
    const absTxt = abs ? `${abs.isActive ? 'Afastamento em curso' : 'Afastamento programado'}: ${abs.label}.` : '';
    const isTxt = isSt ? `Inspeção de Saúde (IS): ${isSt.shortLabel}${isSt.subLabel ? ` (${isSt.subLabel})` : ''}.` : '';
    const prTxt = prSt && prSt.shortLabel && !/não informada/i.test(prSt.shortLabel) ? `Promoção: ${prSt.shortLabel}.` : '';
    const curTxt = `Possui ${(prof.courses || []).length} curso(s) cadastrado(s) e ${sitrepHist.total} dia(s) com registro de SITREP.`;
    extra = [embTxt, sitTxt, absTxt, isTxt, prTxt, curTxt].filter(Boolean).join(' ');
  } else {
    const shTxt = sheets.length ? `${sheets.length} ficha(s) de capacitação vinculada(s).` : 'Sem ficha de capacitação emitida até o momento.';
    extra = shTxt;
  }

  return `${nome} (${p.circle || 'Militar'}${p.nip ? `, NIP ${p.nip}` : ''}) é ${origem}, atualmente com status ${p.status || 'ADESTRAMENTO'} no Serviço Meteorológico Marinho e habilitação: ${roles}. Documentação registrada: ${osTxt} (${docs.length} registro(s)/anexo(s) no dossiê). ${extra}`.replace(/\s+/g, ' ').trim();
}

function abrirDocumentoDossieMilitarSMM(personId, docKind, paramA, paramB, paramC, paramD) {
  if (docKind === 'OS') {
    if (paramB === 'pdf' && paramA && typeof baixarPdfOsAssinada === 'function') {
      baixarPdfOsAssinada(paramA, paramC || 'OS_SMM.pdf');
    } else if (typeof abrirModalOsAdest === 'function') {
      fecharModal('milDossierBackdrop');
      abrirModalOsAdest(paramA);
    }
    return;
  }
  if (docKind === 'PAPELETA') {
    if (typeof abrirModalRevisarPapeleta === 'function') {
      fecharModal('milDossierBackdrop');
      abrirModalRevisarPapeleta(paramA);
    }
    return;
  }
  if (docKind === 'ANEXO_FICHA' && paramA && typeof abrirOuBaixarDocMilitar === 'function') {
    abrirOuBaixarDocMilitar(paramA, paramB || 'documento', paramC || 'application/pdf', paramD || 'plain', false);
  }
}

async function enriquecerResumoMilitarComIASMM(personId) {
  const p = (adestData?.people || []).find(x => x.id === personId);
  if (!p) return;
  const outEl = document.getElementById('milDossierSummaryText');
  if (typeof iaGeminiDisponivelSMM !== 'function' || !iaGeminiDisponivelSMM()) {
    if (typeof mostrarToast === 'function') mostrarToast('ℹ️ O texto resumo automático acima já foi gerado com os dados reais. Para IA, configure a chave Gemini em Admin & Sistema.');
    return;
  }
  if (!ehSupervisorAutenticadoSMM()) {
    if (typeof mostrarToast === 'function') mostrarToast('🔒 O enriquecimento por IA é restrito a Supervisores da Seção CH-12.2.');
    return;
  }
  const baseResumo = gerarResumoNarrativoMilitarSMM(p);
  const sitHist = coletarHistoricoSitrepMilitarSMM(p);
  const docs = coletarDocumentosMilitarSMM(p);
  iniciarBarraTopoSMM('ai_resumo_militar');
  if (outEl) outEl.textContent = '✨ Gerando síntese executiva com IA Gemini (gemini-helium)...\n\n' + baseResumo;
  try {
    const res = await executarInteracaoGeminiSMM({
      action: 'resumo_militar',
      supervisorOnly: true,
      systemInstruction: 'Você é o Supervisor da Seção CH-12.2 (SMM/CHM). Escreva um breve texto objetivo (1 parágrafo de 4 a 6 linhas em pt-BR) sintetizando prontidão operacional, habilitações, documentação, saúde/férias e padrão de presença (SITREP) do militar para rápida tomada de decisão do Chefe de Seção. Use somente os fatos fornecidos.',
      input: JSON.stringify({
        base: baseResumo,
        ultimosSitrep: sitHist.timeline.slice(0, 12),
        documentos: docs.map(d => ({ tipo: d.badgeText, titulo: d.title, meta: d.meta }))
      })
    });
    if (res?.ok && res.text && outEl) {
      outEl.textContent = res.text.trim();
      if (typeof mostrarToast === 'function') mostrarToast('✨ Texto resumo atualizado com IA Gemini!');
    } else if (outEl) {
      outEl.textContent = baseResumo;
      if (typeof mostrarToast === 'function') mostrarToast(`ℹ️ Mantido o resumo automático local (${res?.error || 'IA indisponível'}).`);
    }
  } finally {
    finalizarBarraTopoSMM('ai_resumo_militar');
  }
}

function abrirDossieMilitarSMM(personId) {
  const people = (typeof adestData !== 'undefined' && Array.isArray(adestData?.people)) ? adestData.people : [];
  const p = people.find(x => x.id === personId);
  if (!p) {
    if (typeof mostrarToast === 'function') mostrarToast('⚠️ Militar não encontrado no cadastro.');
    return;
  }
  if (typeof militarEstaBloqueadoOficial === 'function' && militarEstaBloqueadoOficial(p)) {
    if (typeof exigirDesbloqueioOficiais === 'function') exigirDesbloqueioOficiais(() => abrirDossieMilitarSMM(personId));
    return;
  }

  const titleEl = document.getElementById('milDossierTitle');
  const bodyEl = document.getElementById('milDossierBody');
  const footEl = document.getElementById('milDossierFoot');
  const editBtn = document.getElementById('btnMilDossierEdit');
  if (!bodyEl) return;

  const nomeHeader = `${p.rank || ''} ${p.nomeGuerra || p.nomeCompleto || ''}`.trim();
  if (titleEl) titleEl.textContent = `🪪 Card Completo — ${nomeHeader}`;

  if (editBtn) {
    editBtn.onclick = () => {
      fecharModal('milDossierBackdrop');
      if (p.isSectionMember && typeof abrirModalFichaSecaoCH122 === 'function') abrirModalFichaSecaoCH122(p.id, 'busca');
      else if (typeof abrirModalPessoaAdest === 'function') abrirModalPessoaAdest(p.id);
    };
  }

  const prof = p.isSectionMember
    ? (typeof garantirPerfilSecaoMilitar === 'function' ? garantirPerfilSecaoMilitar(p) : (p.secProfile || {}))
    : (p.secProfile || {});

  const stMeta = (typeof ADEST_STATUS_META !== 'undefined' && ADEST_STATUS_META[p.status])
    ? ADEST_STATUS_META[p.status]
    : { cls: 'badge-info', label: p.status || 'Em Cadastro' };

  const avatarHtml = typeof htmlAvatarMilitar === 'function'
    ? htmlAvatarMilitar(p.photoDataUrl, p.nomeGuerra, true)
    : `<div class="adest-avatar lg">${smmEsc((p.nomeGuerra || 'M').slice(0, 2))}</div>`;

  const resumoTxt = gerarResumoNarrativoMilitarSMM(p);
  const docs = coletarDocumentosMilitarSMM(p);
  const sitrepHist = coletarHistoricoSitrepMilitarSMM(p);
  const isSt = p.isSectionMember && typeof calcularStatusIsMilitar === 'function' ? calcularStatusIsMilitar(prof) : null;
  const prSt = p.isSectionMember && typeof calcularStatusPromocaoMilitar === 'function' ? calcularStatusPromocaoMilitar(prof) : null;
  const bday = p.isSectionMember && typeof calcularProximoAniversario === 'function' ? calcularProximoAniversario(prof.birthDate) : null;

  const docsHtml = docs.length ? docs.map(d => {
    let actionBtns = '';
    if (d.kind === 'OS') {
      actionBtns = `
        ${d.hasPdf ? `<button type="button" class="btn btn-xs btn-info" onclick="abrirDocumentoDossieMilitarSMM('${p.id}','OS','${smmEsc(d.pdfDocKey)}','pdf','${smmEsc(d.pdfFileName)}')">📄 PDF OS</button>` : ''}
        <button type="button" class="btn btn-xs btn-primary" onclick="abrirDocumentoDossieMilitarSMM('${p.id}','OS','${smmEsc(d.orderId)}','modal')">👁️ Abrir OS</button>`;
    } else if (d.kind === 'PAPELETA') {
      actionBtns = `<button type="button" class="btn btn-xs btn-primary" onclick="abrirDocumentoDossieMilitarSMM('${p.id}','PAPELETA','${smmEsc(d.sheetId)}')">👁️ Revisar Capacitação</button>`;
    } else if (d.kind === 'ANEXO_FICHA' && d.docKey) {
      actionBtns = `<button type="button" class="btn btn-xs btn-info" onclick="abrirDocumentoDossieMilitarSMM('${p.id}','ANEXO_FICHA','${smmEsc(d.docKey)}','${smmEsc(d.fileName)}','${smmEsc(d.mime)}','${smmEsc(d.encMode)}')">👁️ Abrir Anexo</button>`;
    }
    return `<div class="smm-dos-doc-row">
      <div style="min-width:0;flex:1;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span>${d.icon}</span>
          <strong style="font-size:0.79rem;">${smmEsc(d.title)}</strong>
          <span class="badge ${d.badgeCls}" style="font-size:0.64rem;">${smmEsc(d.badgeText)}</span>
        </div>
        <div style="font-size:0.70rem;color:var(--text-muted);margin-top:2px;">${smmEsc(d.meta)}</div>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;">${actionBtns}</div>
    </div>`;
  }).join('') : `<div style="font-size:0.78rem;color:var(--text-muted);padding:8px 0;">Nenhum documento, OS ou anexo cadastrado ainda para este militar.</div>`;

  const sitrepBlockHtml = p.isSectionMember ? `
    <div class="smm-dos-card">
      <div class="smm-dos-card-title">
        <span>📲 Controle do SITREP Diário (Seção CH-12.2)</span>
        <button type="button" class="btn btn-xs btn-success" onclick="fecharModal('milDossierBackdrop');if(typeof trocarSubAbaSecao==='function')trocarSubAbaSecao('secao122');if(typeof trocarSubPainelSecao122==='function')trocarSubPainelSecao122('sitrep');">Abrir Painel SITREP ↗</button>
      </div>
      <div class="smm-dos-sitrep-stats">
        <div class="smm-dos-stat-pill"><div class="v">${sitrepHist.counts.bordo}</div><div class="k">A bordo</div></div>
        <div class="smm-dos-stat-pill"><div class="v" style="color:#38bdf8;">${sitrepHist.counts.svc}</div><div class="k">Em Serviço</div></div>
        <div class="smm-dos-stat-pill"><div class="v" style="color:#34d399;">${sitrepHist.counts.folga}</div><div class="k">Folga / Recesso</div></div>
        <div class="smm-dos-stat-pill"><div class="v" style="color:#fbbf24;">${sitrepHist.counts.afastado}</div><div class="k">Férias / Lic.</div></div>
      </div>
      <div class="smm-dos-sitrep-timeline">
        ${sitrepHist.timeline.slice(0, 25).map(r => `
          <div class="smm-dos-sitrep-row">
            <span class="mono" style="font-weight:800;">${smmEsc(r.dateBR)}</span>
            <span class="badge ${r.isAway ? 'badge-warn' : 'badge-success'}">${smmEsc(r.label)}</span>
            <span style="font-size:0.68rem;color:var(--text-muted);">${r.confirmed ? '✅ Confirmado' : '⏳ Padrão'}${r.returnDate ? ` • Retorno ${smmEsc(smmFormatDataCard(r.returnDate))}` : ''}</span>
          </div>`).join('') || `<div style="font-size:0.76rem;color:var(--text-muted);">Sem histórico de SITREP registrado ainda.</div>`}
      </div>
    </div>` : `
    <div class="smm-dos-card">
      <div class="smm-dos-card-title"><span>🎓 Capacitação, Contatos &amp; Serviço SMM</span></div>
      <div class="smm-dos-kv-grid">
        <div class="smm-dos-kv-item"><small>Origem / Setor</small><strong>${smmEsc(p.originSector || 'Externo à CH-12.2')}</strong></div>
        <div class="smm-dos-kv-item"><small>Status no SMM</small><strong>${smmEsc(stMeta.label)}</strong></div>
        <div class="smm-dos-kv-item"><small>Funções Habilitadas</small><strong>${smmEsc((p.qualifiedRoles || []).join(', ') || 'Em capacitação')}</strong></div>
        <div class="smm-dos-kv-item"><small>Telefone / WhatsApp</small><strong>${smmEsc(p.phone || prof.phone || '—')}</strong></div>
        <div class="smm-dos-kv-item"><small>E-mail Zimbra</small><strong>${smmEsc(prof.emailZimbra || '—')}</strong></div>
        <div class="smm-dos-kv-item"><small>E-mail Pessoal</small><strong>${smmEsc(prof.emailPessoal || '—')}</strong></div>
      </div>
      <div style="font-size:0.74rem;color:var(--text-muted);margin-top:4px;">💡 Se este militar passar a integrar a Seção CH-12.2, use o botão <b>🏛️ + Seção 12.2</b> no Efetivo para liberar também a Ficha Administrativa e o controle diário de SITREP.</div>
    </div>`;

  const cursosHtml = p.isSectionMember ? `
    <div class="smm-dos-card">
      <div class="smm-dos-card-title">
        <span>🎓 Carreira, Saúde, Contatos &amp; Cursos</span>
        <span class="badge badge-info">${(prof.courses || []).length} curso(s)</span>
      </div>
      <div class="smm-dos-kv-grid">
        <div class="smm-dos-kv-item"><small>Inspeção de Saúde (IS)</small><strong>${smmEsc(isSt ? `${isSt.shortLabel}${isSt.subLabel ? ' • ' + isSt.subLabel : ''}` : '—')}</strong></div>
        <div class="smm-dos-kv-item"><small>Previsão de Promoção</small><strong>${smmEsc(prSt?.shortLabel || '—')}</strong></div>
        <div class="smm-dos-kv-item"><small>Telefone / WhatsApp</small><strong>${smmEsc(prof.phone || p.phone || '—')}</strong></div>
        <div class="smm-dos-kv-item"><small>E-mails (Zimbra / Pessoal)</small><strong>${smmEsc([prof.emailZimbra, prof.emailPessoal].filter(Boolean).join(' • ') || '—')}</strong></div>
        <div class="smm-dos-kv-item"><small>Aniversário / Time / Sangue</small><strong>${[bday ? `🎂 ${bday.ddmm}` : '', prof.favoriteTeam ? `⚽ ${prof.favoriteTeam}` : '', prof.bloodType ? `🩸 ${prof.bloodType}` : ''].filter(Boolean).join(' • ') || '—'}</strong></div>
        <div class="smm-dos-kv-item" style="grid-column:1/-1;"><small>Endereço (Controle de Busca) &amp; Emergência</small><strong>${smmEsc([prof.address || '', prof.emergencyName ? `Emerg.: ${prof.emergencyName} (${prof.emergencyPhone || 's/ tel'})` : ''].filter(Boolean).join(' • ') || '—')}</strong></div>
      </div>
      ${(prof.courses || []).length ? `<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">${prof.courses.map(c => `<span class="badge badge-muted">${smmEsc(c.name)}${c.year ? ` (${smmEsc(c.year)})` : ''}</span>`).join('')}</div>` : ''}
    </div>` : '';

  bodyEl.innerHTML = `
    <div class="smm-dos-hero">
      <div class="smm-dos-hero-id">
        ${avatarHtml}
        <div style="min-width:0;">
          <div style="font-size:1.05rem;font-weight:900;color:var(--text);">${smmEsc(nomeHeader)}</div>
          <div style="font-size:0.76rem;color:var(--text-muted);">${smmEsc(p.circle || '')}${p.nomeCompleto ? ` • ${smmEsc(p.nomeCompleto)}` : ''}${p.nip ? ` • NIP ${smmEsc(p.nip)}` : ''}</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:5px;">
            <span class="badge ${p.isSectionMember ? 'badge-success' : 'badge-muted'}">${p.isSectionMember ? '🏛️ Seção CH-12.2' : smmEsc(p.originSector || 'Externo')}</span>
            <span class="badge ${stMeta.cls}">${smmEsc(stMeta.label)}</span>
            ${(p.qualifiedRoles || []).map(r => `<span class="badge badge-info">${smmEsc(r)}</span>`).join('')}
          </div>
          <div style="font-size:0.72rem;color:var(--text-muted);margin-top:4px;">
            ${[prof.phone || p.phone ? `📞 ${prof.phone || p.phone}` : '', prof.emailZimbra ? `✉️ ${prof.emailZimbra}` : '', prof.instagram ? `📸 ${prof.instagram}` : ''].filter(Boolean).map(smmEsc).join(' • ') || 'Sem contatos cadastrados'}
          </div>
        </div>
      </div>
      <div class="smm-dos-hero-actions">
        ${p.isSectionMember ? `<button type="button" class="btn btn-xs btn-info" onclick="fecharModal('milDossierBackdrop');abrirModalFichaSecaoCH122('${typeof escJsAttrSMM === 'function' ? escJsAttrSMM(p.id) : smmEsc(p.id)}','busca')">🗂️ Ficha 12.2 Completa</button>` : ''}
        <button type="button" class="btn btn-xs btn-success" onclick="fecharModal('milDossierBackdrop');if(typeof abrirModalNovaPapeletaRapida==='function')abrirModalNovaPapeletaRapida('${typeof escJsAttrSMM === 'function' ? escJsAttrSMM(p.id) : smmEsc(p.id)}')">📋 Capacitação</button>
        <button type="button" class="btn btn-xs btn-warn" onclick="fecharModal('milDossierBackdrop');if(typeof abrirModalOsAdest==='function')abrirModalOsAdest(null,{personId:'${typeof escJsAttrSMM === 'function' ? escJsAttrSMM(p.id) : smmEsc(p.id)}'})">📜 Nova OS</button>
        <button type="button" class="btn btn-xs" onclick="fecharModal('milDossierBackdrop');if(typeof abrirModalPessoaAdest==='function')abrirModalPessoaAdest('${typeof escJsAttrSMM === 'function' ? escJsAttrSMM(p.id) : smmEsc(p.id)}')">✏️ Cadastro SMM</button>
      </div>
    </div>

    <div class="smm-dos-summary-box">
      <div class="smm-dos-summary-head">
        <strong style="font-size:0.79rem;color:#c084fc;">📝 Resumo Gerado do Card do Militar</strong>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button type="button" class="btn btn-xs btn-info" onclick="copiarTexto(document.getElementById('milDossierSummaryText')?.textContent||'','📋 Resumo do militar copiado!')">📋 Copiar Resumo</button>
          <button type="button" class="btn btn-xs btn-warn" onclick="enriquecerResumoMilitarComIASMM('${typeof escJsAttrSMM === 'function' ? escJsAttrSMM(p.id) : smmEsc(p.id)}')">✨ Melhorar Texto com IA</button>
        </div>
      </div>
      <div id="milDossierSummaryText" class="smm-dos-summary-text">${smmEsc(resumoTxt)}</div>
    </div>

    <div class="smm-dos-grid-2">
      <div class="smm-dos-card">
        <div class="smm-dos-card-title">
          <span>🗂️ Todos os Anexos &amp; Documentos Gerados</span>
          <span class="badge badge-info">${docs.length}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;max-height:290px;overflow-y:auto;">
          ${docsHtml}
        </div>
        ${p.isSectionMember ? `<div style="padding-top:4px;"><button type="button" class="btn btn-xs btn-ghost" onclick="fecharModal('milDossierBackdrop');abrirModalFichaSecaoCH122('${typeof escJsAttrSMM === 'function' ? escJsAttrSMM(p.id) : smmEsc(p.id)}','afastamentos')">➕ Anexar Novo Documento na Ficha</button></div>` : ''}
      </div>
      ${sitrepBlockHtml}
    </div>
    ${cursosHtml}`;

  if (footEl) {
    const pIdFootJs = typeof escJsAttrSMM === 'function' ? escJsAttrSMM(p.id) : smmEsc(p.id);
    footEl.innerHTML = `
      <span style="font-size:0.73rem;color:var(--text-muted);">Clique em qualquer documento acima para abrir/revisar diretamente.</span>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="btn btn-xs btn-info" onclick="fecharModal('milDossierBackdrop');${p.isSectionMember ? `if(typeof abrirModalFichaSecaoCH122==='function')abrirModalFichaSecaoCH122('${pIdFootJs}','busca')` : `if(typeof abrirModalPessoaAdest==='function')abrirModalPessoaAdest('${pIdFootJs}')`}">✏️ Editar Dados</button>
        <button type="button" class="btn btn-primary" onclick="fecharModal('milDossierBackdrop')">Fechar</button>
      </div>`;
  }
  document.getElementById('milDossierBackdrop')?.classList.add('open');
}

// -----------------------------------------------------------------------------
// 4) CATÁLOGO COMPLETO DE 100% DAS CAPACIDADES DO SISTEMA
// -----------------------------------------------------------------------------
function smmIrAbaComum(aba) {
  if (document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open') && typeof minimizarAreaSecao === 'function') {
    minimizarAreaSecao();
  }
  if (typeof trocarAbaPrincipal === 'function') trocarAbaPrincipal(aba);
}

function smmIrAbaSecao(subAba, subPainelFn = null, subPainelKey = null) {
  if (typeof sectionUnlocked !== 'undefined' && !sectionUnlocked) {
    if (typeof abrirLoginSecao === 'function') abrirLoginSecao();
    return false;
  }
  if (!document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open') && typeof abrirWorkspaceSecao === 'function') {
    abrirWorkspaceSecao();
  }
  if (subAba && typeof trocarSubAbaSecao === 'function') trocarSubAbaSecao(subAba);
  if (subPainelFn && subPainelKey && typeof window[subPainelFn] === 'function') {
    window[subPainelFn](subPainelKey);
  }
  return true;
}

var SMM_CAPABILITIES_CATALOG = [
  // --- ÁREA COMUM (OPERADORES + SUPERVISORES) ---
  {
    id: 'com_checklist',
    scope: 'common',
    cat: 'Operação Diária',
    icon: '✅',
    title: 'Checklist 24h & Fainas Horárias',
    breadcrumb: 'Área Comum ▸ ✅ Checklist',
    keywords: 'checklist faina hora turno rotina diaria meteoromarinha ldm pendente atraso',
    howItWorks: 'Controla todas as fainas horárias do serviço diurno e noturno (incluindo Meteoromarinha 00Z/12Z e LDM), dispara alertas no horário exato e registra justificativas em caso de atraso.',
    steps: ['Abra a aba ✅ Checklist no topo (ou na barra inferior do celular).', 'Marque as caixas das fainas concluídas no horário correspondente.', 'Se precisar criar uma tarefa pontual do dia, clique em ➕ Nova Faina.'],
    run: () => smmIrAbaComum('checklist')
  },
  {
    id: 'com_nova_faina',
    scope: 'common',
    cat: 'Operação Diária',
    icon: '➕',
    title: 'Criar Nova Faina Extra no Checklist',
    breadcrumb: 'Área Comum ▸ ✅ Checklist ▸ ➕ Nova Faina',
    keywords: 'nova faina tarefa extra horario compromisso lembrete checklist',
    howItWorks: 'Adiciona uma faina extraordinária ou lembrete com horário programado direto na rotina do serviço atual.',
    steps: ['Clique no botão ➕ Nova Faina no painel Checklist 24h.', 'Informe o horário (HH:MM) e a descrição da tarefa.', 'Salve para ativar o alerta sonoro e visual automático.'],
    run: () => { smmIrAbaComum('checklist'); if (typeof abrirModalNovaFaina === 'function') abrirModalNovaFaina(); }
  },
  {
    id: 'com_bpme',
    scope: 'common',
    cat: 'BPME & Previsões',
    icon: '🚢',
    title: 'BPMEs em Vigor & Nova BPME (Produtos Clicáveis / Programada)',
    breadcrumb: 'Área Comum ▸ ✅ Checklist ▸ ➕ Nova BPME',
    keywords: 'bpme navio especial sar fixa programada aguardando portal carta sinotica satelite data futura barras',
    howItWorks: 'Gerencia Previsões Especiais, SAR e Fixas em vigor ou programadas. Ao preencher Início com data futura (com barras automáticas), muda sozinho para Programada e oferece chips clicáveis de Carta Sinótica e Imagem de Satélite.',
    steps: ['No Checklist, clique em ➕ Nova BPME ou clique no pill 🌐 Portal da BPME.', 'Digite as datas (as barras / entram sozinhas) — se for data futura, vira Programada automaticamente.', 'Clique nos chips 🗺️ Carta Sinótica e 🛰️ Imagem de Satélite para preencher os produtos em 1 clique.'],
    run: () => { smmIrAbaComum('checklist'); if (typeof abrirModalBpme === 'function') abrirModalBpme(null); }
  },
  {
    id: 'com_rodada_mm',
    scope: 'common',
    cat: 'Operação Diária',
    icon: '🌊',
    title: 'Rodada Extra / Meteoromarinha 00Z & 12Z',
    breadcrumb: 'Área Comum ▸ ✅ Checklist ▸ Meteoromarinha',
    keywords: 'meteoromarinha 00z 12z rodada extra boletim envio',
    howItWorks: 'Controla as etapas obrigatórias de confecção, revisão e transmissão dos boletins Meteoromarinha 00Z e 12Z ou rodadas extras.',
    steps: ['Acesse o painel Checklist 24h ou clique em Rodada Extra.', 'Marque cada etapa concluída para atualizar a barra de progresso global.'],
    run: () => { smmIrAbaComum('checklist'); if (typeof abrirModalRodadaExtraMM === 'function') abrirModalRodadaExtraMM(); }
  },
  {
    id: 'com_cnpa',
    scope: 'common',
    cat: 'Alertas & Avisos',
    icon: '🚨',
    title: 'Emitir Alerta CNPA (Baía de Guanabara)',
    breadcrumb: 'Área Comum ▸ ✅ Checklist ▸ 🚨 + Alerta CNPA',
    keywords: 'alerta cnpa baia guanabara chuva vento ressaca nevoeiro emitir num',
    howItWorks: 'Gera a arte oficial do Alerta CNPA com numeração sequencial automática e checklist completo de difusão (Site CHM, WhatsApp DHN/CHM/OSP e Zimbra).',
    steps: ['Clique em 🚨 + Alerta CNPA no bloco Avisos & Eventos.', 'Marque os fenômenos ativos e preencha a data (barras / automáticas).', 'Baixe/copie a arte e marque cada canal de envio realizado.'],
    run: () => { smmIrAbaComum('checklist'); if (typeof abrirModalCnpa === 'function') abrirModalCnpa(); }
  },
  {
    id: 'com_acervo_cnpa',
    scope: 'common',
    cat: 'Alertas & Avisos',
    icon: '📊',
    title: 'Planilha & Acervo Histórico CNPA (METAR / Boias)',
    breadcrumb: 'Área Comum ▸ ✅ Checklist ▸ 📊 Planilha CNPA',
    keywords: 'planilha cnpa acervo historico metar sbrj simcosta verificacao',
    howItWorks: 'Exibe todos os Alertas CNPA emitidos em formato de planilha e compara automaticamente com observações de METAR SBRJ e boias SiMCosta.',
    steps: ['Clique em 📊 Planilha CNPA no painel de Avisos & Eventos.', 'Filtre por ano ou mês para consultar alertas emitidos e verificações.'],
    run: () => { smmIrAbaComum('checklist'); if (typeof abrirModalAcervoCnpa === 'function') abrirModalAcervoCnpa(null, 'planilha'); }
  },
  {
    id: 'com_transmissoes',
    scope: 'common',
    cat: 'Operação Diária',
    icon: '📡',
    title: 'Controle de Transmissões & SECOM / SafetyNET / Iridium',
    breadcrumb: 'Área Comum ▸ 📡 Transm.',
    keywords: 'transmissoes secom safetynet iridium rio radio port id horário',
    howItWorks: 'Registra horários Z, IDs e tamanhos (kB) das transmissões SafetyNET, Iridium, SECOM, Rio Rádio e entregas de BPMEs.',
    steps: ['Abra a aba 📡 Transm.', 'Lance o horário Z e ID de cada transmissão realizada no turno.', 'As BPMEs marcadas para o controle aparecem automaticamente na grade.'],
    run: () => smmIrAbaComum('transmissoes')
  },
  {
    id: 'com_bandeiras',
    scope: 'common',
    cat: 'Operação Diária',
    icon: '🚩',
    title: 'Quadro de Bandeiras do Dia',
    breadcrumb: 'Área Comum ▸ 🚩 Bandeiras',
    keywords: 'bandeiras iamento aviso vento tempestade porto rio',
    howItWorks: 'Controla o estado das bandeiras de aviso operacional exibidas para consulta rápida durante o serviço.',
    steps: ['Acesse a aba 🚩 Bandeiras no menu superior (ou em ⋯ Ferramentas no celular).', 'Atualize a sinalização conforme os avisos vigentes.'],
    run: () => smmIrAbaComum('bandeiras')
  },
  {
    id: 'com_passagem',
    scope: 'common',
    cat: 'Passagem de Serviço',
    icon: '📋',
    title: 'Passagem de Serviço A4 & Escala',
    breadcrumb: 'Área Comum ▸ 📋 Passagem',
    keywords: 'passagem servico a4 imprimir folha escala atrasos avarias portal bpme',
    howItWorks: 'Gera a Folha de Passagem de Serviço em layout oficial A4 pronta para impressão, consolidando sistemas, BPMEs, avisos, avarias, escala e observações.',
    steps: ['Abra a aba 📋 Passagem.', 'Confira os campos de sistemas, BPMEs (com coluna ADD AO PORTAL BPME) e novidades.', 'Clique em Imprimir / Salvar PDF para gerar a folha oficial.'],
    run: () => smmIrAbaComum('passagem')
  },
  {
    id: 'com_resumo_passagem',
    scope: 'common',
    cat: 'Passagem de Serviço',
    icon: '📢',
    title: 'Resumo Centralizado de Passagem (+ IA)',
    breadcrumb: 'Topo ▸ 📢 Resumo de Passagem',
    keywords: 'resumo passagem texto copiar turno whatsapp ia gemini briefing',
    howItWorks: 'Consolida o briefing da troca de turno em texto pronto para leitura/envio, com opção ✨ IA Gemini para estruturar os destaques.',
    steps: ['Clique no botão 📢 na barra superior.', 'Revise o texto consolidado ou use ✨ Resumo IA.', 'Copie com 1 clique para o WhatsApp ou leitura de passagem.'],
    run: () => { if (typeof abrirResumoPassagemCentral === 'function') abrirResumoPassagemCentral(false); }
  },
  {
    id: 'com_ramais',
    scope: 'common',
    cat: 'Contatos & Setor',
    icon: '📞',
    title: 'Lista de Ramais do SMM / CHM',
    breadcrumb: 'Área Comum ▸ 📞 Ramais',
    keywords: 'ramais telefone contato chm dhn radio osp setor numero',
    howItWorks: 'Lista sincronizada e editável de ramais telefônicos do CHM e setores parceiros com filtro por categoria e cópia em 1 clique.',
    steps: ['Abra a aba 📞 Ramais.', 'Digite o setor ou número na busca para filtrar instantaneamente.', 'Clique sobre o número para copiar automaticamente.'],
    run: () => smmIrAbaComum('ramais')
  },
  {
    id: 'com_limpeza',
    scope: 'common',
    cat: 'Contatos & Setor',
    icon: '🧹',
    title: 'Escala Semanal de Limpeza (CH-12 / CH-13 / CH-30)',
    breadcrumb: 'Área Comum ▸ 🧹 Limpeza',
    keywords: 'limpeza faxina geladeira copa escala semanal ch12 ch13 ch30',
    howItWorks: 'Mostra de quem é a vez na escala semanal de limpeza compartilhada do andar entre os setores CH-12, CH-13 e CH-30.',
    steps: ['Acesse a aba 🧹 Limpeza.', 'Consulte o setor responsável pela semana atual no topo da tabela.'],
    run: () => smmIrAbaComum('limpeza')
  },
  {
    id: 'com_senhas',
    scope: 'common',
    cat: 'Contatos & Setor',
    icon: '🔑',
    title: 'Senhas Operacionais do Plantão (PCs, Celular & Softwares)',
    breadcrumb: 'Área Comum ▸ 🔑 Senhas',
    keywords: 'senhas senha login pc computador operador supervisor recim celular software app troca historico credenciais',
    howItWorks: 'Quadro sincronizado de logins e senhas dos computadores, celular de serviço e softwares do plantão, com cópia em 1 clique e histórico das últimas 10 trocas com data.',
    steps: ['Abra a aba 🔑 Senhas no menu Plantão 24h.', 'Use a busca ou filtros por categoria (PCs, Celular, Softwares).', 'Clique em 🔄 Trocar para registrar nova senha com carimbo automático de data e autor.'],
    run: () => smmIrAbaComum('senhas')
  },
  {
    id: 'com_bpme_central',
    scope: 'common',
    cat: 'Operação & Plantão',
    icon: '🚢',
    title: 'Central de Gestão de BPME (Papeletas, Portal .XLSX & Estatísticas)',
    breadcrumb: 'Área Comum ▸ 🚢 BPME',
    keywords: 'bpme papeleta pasta rede digitalizador portal xlsx odt derrota coordenadas metarea estatisticas suboficial',
    howItWorks: 'Central unificada para sincronizar papeletas .ODT/.DOCX da pasta de rede, digitalizar solicitações SIGAD/E-mail/WhatsApp gerando a planilha .XLSX do Portal do Comandante e consultar estatísticas completas.',
    steps: ['Abra a aba 🚢 Gestão BPME no menu Plantão 24h (ou na Seção CH-12.2).', 'Vincule a pasta de rede das papeletas ou cole uma solicitação no Digitalizador.', 'Baixe a planilha .XLSX do Portal ou a papeleta .ODT em 1 clique.'],
    run: () => smmIrAbaComum('bpme')
  },
  {
    id: 'com_apoio_meteo',
    scope: 'common',
    cat: 'Meteorologia ao Vivo',
    icon: '🛰️',
    title: 'Apoio Meteorológico (METAR, TAF, Boias SiMCosta, Marés e Defesa Civil)',
    breadcrumb: 'Topo ▸ 🛰️ Apoio Meteo',
    keywords: 'metar speci taf sbrj sbgl boia simcosta mare defesa civil niteroi rio satelite goes perigo',
    howItWorks: 'Centraliza METAR/SPECI codificado com alerta de perigo meteorológico em tempo real, TAF, boias SiMCosta RJ, tábua de marés, Defesa Civil RJ/Niterói e imagens de satélite GOES.',
    steps: ['Clique no ícone 🛰️ na barra superior (ou em ⋯ Ferramentas no celular).', 'Navegue pelas abas de METAR/TAF, Boias, Marés, Defesa Civil e Satélite.', 'Se houver fenômeno crítico no METAR, o sistema exibe alerta automático.'],
    run: () => { if (typeof abrirModalApoioMeteo === 'function') abrirModalApoioMeteo(); }
  },
  {
    id: 'com_chat',
    scope: 'common',
    cat: 'Comunicação',
    icon: '💬',
    title: 'Chat da Equipe em Tempo Real',
    breadcrumb: 'Topo ▸ 💬 Chat',
    keywords: 'chat mensagem equipe conversa whatsapp anexo turno tempo real',
    howItWorks: 'Comunicação instantânea entre operadores e supervisores com salas por turno, envio de anexos e notificação sonora/visual.',
    steps: ['Clique em 💬 Chat no canto superior direito.', 'Escolha a sala ou envie sua mensagem diretamente pela barra inferior.'],
    run: () => { if (typeof abrirChatEquipe === 'function') abrirChatEquipe(); }
  },
  {
    id: 'com_mural',
    scope: 'common',
    cat: 'Comunicação',
    icon: '📌',
    title: 'Mural de Recados Fixados Entre Turnos',
    breadcrumb: 'Topo ▸ 📌 Mural',
    keywords: 'mural recados avisos fixados turno diretivas instrucoes',
    howItWorks: 'Mantém recados operacionais importantes fixados na transição de serviços para toda a guarnição visualizar ao assumir o turno.',
    steps: ['Clique em 📌 Mural na barra superior.', 'Leia os recados ativos ou publique uma nova orientação para o próximo serviço.'],
    run: () => { if (typeof abrirModalMural === 'function') abrirModalMural(); }
  },
  {
    id: 'com_bizu',
    scope: 'common',
    cat: 'Ajuda & Config',
    icon: '📖',
    title: 'Bizu Rápido Operacional (SIGAD, SECOM, INMARSAT, Iridium)',
    breadcrumb: 'Topo ▸ 📖 Bizu',
    keywords: 'bizu sigad secom inmarsat iridium cnpa procedimento rapido manual',
    howItWorks: 'Guia rápido de procedimentos operacionais e referências de transmissão sem expor dados confidenciais.',
    steps: ['Clique no ícone 📖 no topo.', 'Consulte os tópicos e ramais de referência rápida.'],
    run: () => { if (typeof abrirModalBizu === 'function') abrirModalBizu(); }
  },
  {
    id: 'com_novo_dia',
    scope: 'common',
    cat: 'Operação Diária',
    icon: '☀️',
    title: 'Iniciar Novo Dia de Trabalho (Salvar dia anterior e zerar)',
    breadcrumb: 'Topo ▸ ☀️ Novo Dia',
    keywords: 'novo dia trabalho zerar limpar resetar salvar historico dia anterior iniciar preenchimento',
    howItWorks: 'Salva o serviço anterior no Histórico Local e Permanente na nuvem e zera todas as marcações diárias (Checklist, Meteoromarinha, Contingência MM, Transmissões, BPMEs e Passagem do dia), mantendo BPMEs em vigor, Escalas, Avarias, Ordens Permanentes, Ramais, Senhas e Mural.',
    steps: ['Clique em ☀️ Novo Dia na barra superior ou no topo do Checklist.', 'Confirme o salvamento e o reinício do painel para o novo dia.'],
    run: () => { if (typeof iniciarNovoDiaTrabalhoSMM === 'function') iniciarNovoDiaTrabalhoSMM(); }
  },
  {
    id: 'com_turno',
    scope: 'common',
    cat: 'Operação Diária',
    icon: '⚓',
    title: 'Iniciar Serviço Diurno (07:30) ou Assumir Noturno (19:00)',
    breadcrumb: 'Topo ▸ ⚓ Turno',
    keywords: 'turno iniciar assumir servico diurno noturno 0730 1900 ordens permanentes',
    howItWorks: 'Prepara a data e o ciclo do turno (Diurno ou Noturno), exibe as Ordens Permanentes e atualiza os horários do Checklist 24h.',
    steps: ['Clique em ⚓ Turno na barra superior.', 'Selecione Serviço Diurno ou Noturno e confirme a data de serviço.'],
    run: () => { if (typeof abrirModalIniciarTurno === 'function') abrirModalIniciarTurno(); }
  },
  {
    id: 'com_config',
    scope: 'common',
    cat: 'Ajuda & Config',
    icon: '⚙️',
    title: 'Configurações (Cores, Histórico, Alertas Preditivos e Som)',
    breadcrumb: 'Topo ▸ ⚙️ Configurações',
    keywords: 'configuracoes paleta cores tema historico som alerta preditivo backup guia',
    howItWorks: 'Reúne personalização de paleta de cores/tema, som, histórico operacional, ajuste dos limiares dos alertas preditivos (expiração de avisos e divergência METAR) e modo TV.',
    steps: ['Clique na engrenagem ⚙️ na barra superior.', 'Ajuste as preferências desejadas e salve.'],
    run: () => { if (typeof abrirModalConfig === 'function') abrirModalConfig(); }
  },
  {
    id: 'com_modo_guia',
    scope: 'common',
    cat: 'Ajuda & Config',
    icon: '❓',
    title: 'Ligar/Desligar Modo Guia (Explicação de Todos os Campos)',
    breadcrumb: 'Topo ▸ ❓ Modo Guia',
    keywords: 'modo guia bolinha interrogacao explicacao campo tooltip ajuda',
    howItWorks: 'Exibe balões explicativos em 100% dos campos, filtros e botões ao passar o mouse (PC) ou tocar no campo (celular).',
    steps: ['Clique no botão ❓ no topo para alternar ON/OFF.', 'Passe o mouse ou toque em qualquer filtro ou campo para ler para que serve.'],
    run: () => { if (typeof alternarModoGuiaSMM === 'function' && typeof obterEstadoModoGuiaSMM === 'function') alternarModoGuiaSMM(!obterEstadoModoGuiaSMM()); }
  },
  {
    id: 'com_presenca_online',
    scope: 'common',
    cat: 'Comunicação',
    icon: '🟢',
    title: 'Quem Está Online Agora (Bola Verde Nominal)',
    breadcrumb: 'Topo ▸ 🟢 Usuário Online ▾',
    keywords: 'bola verde online quem esta conectado presencia usuarios merge',
    howItWorks: 'Exibe o nome real dos usuários cadastrados conectados no momento e abre uma lista organizada por Supervisores e Operadores indicando em qual tela cada um está atuando.',
    steps: ['Clique ou passe o mouse na bola verde 🟢 com o nome no topo.', 'Veja foto, perfil, quantidade de abas abertas e tela atual de cada usuário.'],
    run: () => { if (typeof mostrarDetalhesPresencaOnline === 'function') mostrarDetalhesPresencaOnline(); }
  },
  {
    id: 'com_pwa',
    scope: 'common',
    cat: 'Ajuda & Config',
    icon: '📲',
    title: 'Instalar Aplicativo no Celular ou Computador (PWA)',
    breadcrumb: 'Topo / Menu ⋯ ▸ 📲 Instalar App',
    keywords: 'instalar app pwa celular android iphone atalho tela inicial',
    howItWorks: 'Instala o Sistema de Gestão Operacional direto na tela inicial do celular ou PC com abertura rápida e tolerância a oscilações de rede.',
    steps: ['Clique em 📲 Instalar App (no topo do PC ou em ⋯ Ferramentas no celular).', 'Confirme a instalação quando o navegador solicitar (no iPhone: Compartilhar → Adicionar à Tela de Início).'],
    run: () => { if (typeof acionarInstalacaoPwaSMM === 'function') acionarInstalacaoPwaSMM(); }
  },

  // --- ÁREA EXCLUSIVA (EXCLUSIVA DE SUPERVISORES CH-12.2 AUTENTICADOS) ---
  {
    id: 'sec_arquivos',
    scope: 'supervisor',
    cat: 'Operação & SGQ (CH-12.2)',
    icon: '📂',
    title: 'Arquivos do Serviço & Pastas Automáticas (Ano/Mês)',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 📂 Arquivos',
    keywords: 'arquivos pastas ano mes avisos meteoromarinha ship carta sinotica detalhe origem subpasta',
    howItWorks: 'Centraliza todos os arquivos enviados (Avisos, Meteoromarinha, Mensagens SHIP, Detalhes e Cartas Sinóticas) separados automaticamente em pastas Ano → Mês e Trimestre SGQ, mostrando também a subpasta original do PC.',
    steps: ['Abra a Área Exclusiva e clique em 📂 Arquivos na barra lateral.', 'Use as abas de Ano, Subpastas de Mês ou Pastas Internas para filtrar rapidamente.', 'Use 🔎 Ler e Corrigir para reextrair números/datas ou ➕ Anexar Arquivos Aqui para novos envios.'],
    run: () => smmIrAbaSecao('arquivos')
  },
  {
    id: 'sec_ler_corrigir',
    scope: 'supervisor',
    cat: 'Operação & SGQ (CH-12.2)',
    icon: '🔎',
    title: 'Botão Contextual "🔎 Ler e Corrigir" (Avisos, Meteoromarinha e Cartas)',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 📂 Arquivos ▸ 🔎 Ler e Corrigir',
    keywords: 'ler corrigir ocr pdf escaneado gemini renomear numero aviso meteoromarinha carta sinotica',
    howItWorks: 'Lê o conteúdo interno dos arquivos da categoria ativa (incluindo Visão IA Gemini para PDFs/imagens escaneados sem texto selecionável), identifica número/ano/tipo/área e padroniza os nomes e pastas.',
    steps: ['Entre em 📂 Arquivos (ou nas abas Avisos / Meteoromarinha / Auditoria).', 'Selecione a categoria desejada (Avisos, Meteoromarinha ou Cartas Sinóticas).', 'Clique em 🔎 Ler e Corrigir e acompanhe a barra de progresso com o arquivo atual.'],
    run: () => smmIrAbaSecao('arquivos')
  },
  {
    id: 'sec_pastas_pc',
    scope: 'supervisor',
    cat: 'Operação & SGQ (CH-12.2)',
    icon: '🖥️',
    title: 'Importar e Vincular Pastas & Subpastas do PC / Rede',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 📂 Arquivos ▸ 🖥️ Pastas do PC',
    keywords: 'pastas pc rede importar subpastas recursivo automaticamente avisos ship meteoromarinha carta',
    howItWorks: 'Varre pastas e todas as subpastas aninhadas do computador/rede (até 12 níveis), usa o caminho das subpastas e conteúdo para identificar categoria, ano e mês, e envia apenas os 4 tipos oficiais (bloqueando arquivos sensíveis).',
    steps: ['Em 📂 Arquivos, clique em 🖥️ Pastas do PC (ou 📁 Importar Pasta do PC).', 'Escolha a pasta raiz — o sistema lê todas as subpastas automaticamente.', 'Acompanhe o progresso arquivo a arquivo no painel flutuante.'],
    run: () => { if (smmIrAbaSecao('arquivos') && typeof abrirConfigPastasPC === 'function') abrirConfigPastasPC(); }
  },
  {
    id: 'sec_comp_avisos',
    scope: 'supervisor',
    cat: 'Operação & SGQ (CH-12.2)',
    icon: '⚠️',
    title: 'Comparação Automática de Avisos de Mau Tempo (IAAMT)',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ ⚠️ Comparar Avisos',
    keywords: 'comparacao comparar aviso avisos mau tempo iaamt ship feid open-meteo rodar validacao delta bravo alfa',
    howItWorks: 'Cruza automaticamente os Avisos de Mau Tempo anexados com observações reais de navios (SHIP) e séries marítimas Open-Meteo segundo a regra FEID, gerando o índice IAAMT por área, gravando a rodada no Supabase e enviando divergências para a Auditoria SGQ.',
    steps: ['Certifique-se de ter Avisos e mensagens SHIP do período em 📂 Arquivos (ou importe pela rede).', 'Abra a sub-aba ⚠️ Comparar Avisos na Área Exclusiva CH-12.2.', 'Escolha o período (ou marque todos os arquivos) e clique em ▶️ Rodar Comparação — acompanhe a barra de andamento e confira o resumo por área abaixo.'],
    run: () => smmIrAbaSecao('avisos')
  },
  {
    id: 'sec_comp_meteoro',
    scope: 'supervisor',
    cat: 'Operação & SGQ (CH-12.2)',
    icon: '🌊',
    title: 'Comparação Automática de Meteoromarinha (24H / 48H)',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🌊 Meteoromarinha',
    keywords: 'comparacao comparar meteoromarinha boletim 00z 12z 24h 48h vento onda ship',
    howItWorks: 'Valida previsões de 24h e 48h dos boletins Meteoromarinha contra observações SHIP e modelos marinhos, calculando o acerto e alimentando Auditoria e Gráficos SGQ.',
    steps: ['Abra 🌊 Meteoromarinha na barra lateral da Área Exclusiva.', 'Selecione o período desejado.', 'Clique em ▶️ Rodar Comparação e revise os KPIs e tabela resultante.'],
    run: () => smmIrAbaSecao('meteoro')
  },
  {
    id: 'sec_cnpa',
    scope: 'supervisor',
    cat: 'Operação & SGQ (CH-12.2)',
    icon: '🚨',
    title: 'Alertas CNPA (Controle Permanente da Seção)',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🚨 Alertas CNPA',
    keywords: 'alertas cnpa baia guanabara secao controle permanente importar metar',
    howItWorks: 'Mantém o controle permanente dos Alertas CNPA dentro da Seção CH-12.2, com importação de históricos e verificação.',
    steps: ['Clique em 🚨 Alertas CNPA na barra lateral da Área Exclusiva.', 'Filtre por ano/mês ou importe registros antigos conforme necessário.'],
    run: () => smmIrAbaSecao('cnpa')
  },
  {
    id: 'sec_auditoria',
    scope: 'supervisor',
    cat: 'Operação & SGQ (CH-12.2)',
    icon: '🔎',
    title: 'Auditoria SGQ de Incorretos (+ Copiloto IA ✨)',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🔎 Auditoria SGQ',
    keywords: 'auditoria sgq incorreto revisor justificativa evidencia iaamt copiloto ia lote gemini previsor erro',
    howItWorks: 'Exibe todos os avisos/previsões classificados como INCORRETO para revisão técnica auditável por pessoal autorizado da CH-12.2, com sugestão automática do Copiloto IA (✨) e recálculo imediato de IAAMT e Gráficos SGQ.',
    steps: ['Abra 🔎 Auditoria SGQ na Área Exclusiva.', 'Inicie sua sessão de revisor (identificada automaticamente pelo seu login CH-12.2).', 'Use ✨ em cada linha (ou ✨ IA em Lote) para sugerir justificativa/evidência técnica e clique em 💾 para aplicar.'],
    run: () => smmIrAbaSecao('auditoria')
  },
  {
    id: 'sec_graficos',
    scope: 'supervisor',
    cat: 'Operação & SGQ (CH-12.2)',
    icon: '📊',
    title: 'Gráficos e Estatísticas SGQ (Erros, Trimestres e Previsores)',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 📊 Gráficos SGQ',
    keywords: 'graficos sgq estatistica meta trimestre 85 95 erros comuns previsor exportar png',
    howItWorks: 'Apresenta os gráficos oficiais SGQ por trimestre e mês, metas (85% Avisos / 95% Meteoromarinha) e análise de erros mais comuns por área/fenômeno/previsor.',
    steps: ['Abra 📊 Gráficos SGQ na barra lateral da Área Exclusiva.', 'Filtre pelo trimestre SGQ ou mês desejado.', 'Use o botão de download em cada gráfico para exportar PNG para apresentações.'],
    run: () => smmIrAbaSecao('graficos')
  },
  {
    id: 'sec_comando',
    scope: 'supervisor',
    cat: 'Operação & SGQ (CH-12.2)',
    icon: '🎖️',
    title: 'Painel Executivo do Comando (+ Resumo IA & Apresentação Trimestral)',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🎖️ Painel Comando',
    keywords: 'painel comando executivo resumo ia apresentacao trimestral chefe comandante metas',
    howItWorks: 'Consolida visão executiva para o Chefe/Comando com KPIs, aprovações, produtividade, lições aprendidas, Resumo Executivo por IA e espaço reservado da Apresentação Trimestral.',
    steps: ['Abra 🎖️ Painel Comando na Área Exclusiva.', 'Navegue pelas sub-abas (Visão Executiva, Apresentação Trimestral, etc.).', 'Clique em ✨ Resumo Executivo IA para gerar briefing pronto.'],
    run: () => smmIrAbaSecao('comando', 'trocarSubPainelComando', 'executivo')
  },
  {
    id: 'sec_comando_feid',
    scope: 'supervisor',
    cat: 'Operação & SGQ (CH-12.2)',
    icon: '📜',
    title: 'Central de FEIDs & Parâmetros (6 FEIDs — IAAMT, IAMET 24h/48h, ITRMET, ITREC, IGSC)',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🎖️ Painel Comando ▸ 📜 FEID & Parâmetros',
    keywords: 'feid parametros meta iaamt iamet 24h 48h itrmet itrec igsc editar imprimir odt reformular criterios',
    howItWorks: 'Permite editar, pré-visualizar em A4 (2 páginas), baixar em .ODT e publicar revisões das 6 FEIDs oficiais (IAAMT, IAMET 24H, IAMET 48H, ITRMET, ITREC e IGSC), propagando automaticamente os novos critérios para futuras comparações, gráficos e fichas.',
    steps: ['Abra 🎖️ Painel Comando na Área Exclusiva.', 'Clique na aba interna 📜 FEID & Parâmetros (6 FEIDs).', 'Selecione a FEID desejada para editar, imprimir A4, baixar .ODT ou publicar nova revisão.'],
    run: () => smmIrAbaSecao('comando', 'trocarSubPainelComando', 'feid')
  },
  {
    id: 'sec_efetivo_122',
    scope: 'supervisor',
    cat: 'Gestão CH-12.2',
    icon: '🏛️',
    title: 'Seção CH-12.2 — Efetivo, Card do Militar, Carreira, IS & Férias',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🏛️ Seção CH-12.2 ▸ Efetivo',
    keywords: 'secao ch122 efetivo ficha militar card dossie is inspecao saude ferias cnh cursos aniversario oficiais senha',
    howItWorks: 'Gerencia todo o pessoal da Seção CH-12.2 com ordenação hierárquica manual, alertas de Inspeção de Saúde (4m, 3m, 2m, 10 dias no último mês), carreira, férias/licenças documentadas, cursos e proteção por senha extra para Oficiais. Clicar no nome abre o Card completo com anexos, SITREP e resumo.',
    steps: ['Abra 🏛️ Seção CH-12.2 na Área Exclusiva.', 'Clique no nome/foto de qualquer militar para abrir o Card Completo (anexos, SITREP e texto resumo).', 'Use ✏️ Editar Ficha ou 🔗 Link Celular para atualizar dados cadastrais ou enviar a ficha para o militar preencher pelo celular.'],
    run: () => smmIrAbaSecao('secao122', 'trocarSubPainelSecao122', 'efetivo')
  },
  {
    id: 'sec_sitrep_0930',
    scope: 'supervisor',
    cat: 'Gestão CH-12.2',
    icon: '📲',
    title: 'SITREP Diário 09:30 & Confirmação pelo WhatsApp',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🏛️ Seção CH-12.2 ▸ SITREP 09:30',
    keywords: 'sitrep 0930 whatsapp presenca diario recesso a bordo licenca ferias texto grupo',
    howItWorks: 'Registra a presença/situação diária da seção via link mobile sem precisar rolar a tela, atualiza a planilha online em tempo real, inclui opções como Recesso e dispara o alerta consolidado às 09:30 para envio em 1 clique no WhatsApp.',
    steps: ['Em 🏛️ Seção CH-12.2, acesse a sub-aba SITREP 09:30.', 'Copie/envie o link diário para confirmação pelo celular ou ajuste diretamente na tabela.', 'Às 09:30 o sistema consolida e permite enviar o texto pronto pelo WhatsApp.'],
    run: () => smmIrAbaSecao('secao122', 'trocarSubPainelSecao122', 'sitrep')
  },
  {
    id: 'sec_inbox_fichas',
    scope: 'supervisor',
    cat: 'Gestão CH-12.2',
    icon: '📥',
    title: 'Fichas Recebidas pelo Celular & Aprovação CH-12.2',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🏛️ Seção CH-12.2 ▸ Fichas Recebidas',
    keywords: 'fichas recebidas inbox celular preencher link militar atualizar cadastro',
    howItWorks: 'Recebe automaticamente as fichas individuais preenchidas pelos militares no celular (com foto, endereço por CEP, carreira, férias e anexos) para revisão e consolidação no efetivo.',
    steps: ['Entre em 🏛️ Seção CH-12.2 → sub-aba Fichas Recebidas.', 'Confira os dados enviados e confirme a incorporação ao Card do militar.'],
    run: () => smmIrAbaSecao('secao122', 'trocarSubPainelSecao122', 'inbox')
  },
  {
    id: 'sec_matriz_cursos',
    scope: 'supervisor',
    cat: 'Gestão CH-12.2',
    icon: '📚',
    title: 'Consultas Avançadas & Matriz de Cursos da Seção',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🏛️ Seção CH-12.2 ▸ Consultas & Cursos',
    keywords: 'cursos qualificacao matriz consulta pronto uso especialidade militar',
    howItWorks: 'Lista e filtra instantaneamente todos os cursos e qualificações dos militares da seção para respostas rápidas quando o Comando solicita.',
    steps: ['Em 🏛️ Seção CH-12.2, abra a sub-aba Consultas & Cursos.', 'Filtre pelo nome do curso ou abra a Matriz de Cursos para visão consolidada.'],
    run: () => { if (smmIrAbaSecao('secao122', 'trocarSubPainelSecao122', 'consultas') && typeof abrirModalMatrizCursosSecao === 'function') abrirModalMatrizCursosSecao(); }
  },
  {
    id: 'sec_adestramento_links',
    scope: 'supervisor',
    cat: 'Gestão CH-12.2',
    icon: '🎓',
    title: 'Capacitação para Serviço SMM & Links Exclusivos com Foto',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🎓 Capacitação & SMM ▸ Papeletas',
    keywords: 'capacitacao adestramento papeleta link exclusivo celular foto militar auxiliar supervisor smm',
    howItWorks: 'Controla o efetivo geral que concorre ao serviço SMM (praças/oficiais da seção e externos), cria Fichas de Capacitação editáveis e gera links exclusivos mobile-first com envio de foto e auto-cadastro para OS.',
    steps: ['Abra 🎓 Capacitação & SMM na Área Exclusiva.', 'Clique em 📋 Nova Capacitação / Link — escolha um militar ou clique em ➕ Digitar novo militar agora.', 'Envie o link exclusivo pelo WhatsApp e acompanhe o retorno automático em tempo real.'],
    run: () => smmIrAbaSecao('adestramento', 'trocarSubPainelAdestramento', 'papeletas')
  },
  {
    id: 'sec_os_leitor',
    scope: 'supervisor',
    cat: 'Gestão CH-12.2',
    icon: '📜',
    title: 'Ordens de Serviço (OS) & Leitor Automático OCR de PDF',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🎓 Capacitação & SMM ▸ Ordens de Serviço',
    keywords: 'ordem servico os ocr pdf importar leitor automatico previsor supervisor minuta brasao',
    howItWorks: 'Emite minutas oficiais de OS (Previsor e Supervisor) com o brasão da Marinha extraído da OS real e lê PDFs de OS assinadas (texto digital + OCR local) para preencher os campos e cadastrar automaticamente o militar no Efetivo.',
    steps: ['Abra 🎓 Capacitação & SMM → sub-aba Ordens de Serviço.', 'Use ⚡ Importar PDF de OS para extração automática ou clique em 📜 Nova / Cadastrar OS.', 'Ao baixar a OS ou anexar PDF assinado, ela fica vinculada no Card do militar.'],
    run: () => smmIrAbaSecao('adestramento', 'trocarSubPainelAdestramento', 'os')
  },
  {
    id: 'sec_atendimento',
    scope: 'supervisor',
    cat: 'Gestão CH-12.2',
    icon: '📦',
    title: 'Atendimento ao Cliente & Estatísticas da Central',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 📦 Atendimento',
    keywords: 'atendimento cliente estatistica central busca historico pedido resposta zip',
    howItWorks: 'Pesquisa rapidamente boletins/avisos para demandas externas da seção, gera respostas padronizadas, exporta ZIPs e apresenta estatísticas da Central de Atendimento.',
    steps: ['Clique em 📦 Atendimento na barra lateral da Área Exclusiva.', 'Use a sub-aba de Busca para montar o pacote de entrega ou Estatísticas para ver métricas.'],
    run: () => smmIrAbaSecao('atendimento', 'trocarSubPainelAtendimento', 'busca')
  },
  {
    id: 'sec_usuarios',
    scope: 'supervisor',
    cat: 'Administração (CH-12.2)',
    icon: '👥',
    title: 'Gestão de Usuários, Senhas e Perfis (Operador / Supervisor)',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 👥 Usuários',
    keywords: 'usuarios login conta senha criar cadastrar promover operador supervisor resetar excluir',
    howItWorks: 'Permite cadastrar contas individuais no Supabase Auth vinculadas aos militares do efetivo, gerar senhas fortes, copiar mensagem de boas-vindas, redefinir senhas ou excluir usuários.',
    steps: ['Clique em 👥 Usuários na barra lateral da Área Exclusiva.', 'Selecione um militar no preenchimento rápido ou preencha nome, e-mail e perfil.', 'Clique em Cadastrar e envie as credenciais em 1 clique.'],
    run: () => smmIrAbaSecao('usuarios')
  },
  {
    id: 'sec_admin_ia_storage',
    scope: 'supervisor',
    cat: 'Administração (CH-12.2)',
    icon: '⚙️',
    title: 'Admin & Sistema (Chave IA Gemini, Backup, Storage e Audit Log)',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ ⚙️ Admin & Sistema',
    keywords: 'admin sistema ia gemini chave api key backup snapshot storage audit log trilha lixeira',
    howItWorks: 'Configura a chave da API Google Gemini (gemini-helium), gerencia regras de validação, snapshots de backup, migração de anexos legados para Supabase Storage e consulta a Trilha de Auditoria imutável.',
    steps: ['Abra ⚙️ Admin & Sistema na Área Exclusiva.', 'Configure a chave Gemini na aba Geral, gerencie Pastas/Regras/Backup ou abra Audit & Storage.'],
    run: () => smmIrAbaSecao('tarefas', 'trocarSubPainelTarefas', 'geral')
  },
  {
    id: 'sec_historico',
    scope: 'supervisor',
    cat: 'Administração (CH-12.2)',
    icon: '🗄️',
    title: 'Histórico Permanente de Rodadas Comparadas',
    breadcrumb: 'Área Exclusiva CH-12.2 ▸ 🗄️ Histórico',
    keywords: 'historico rodadas comparacao avisos meteoromarinha anteriores reabrir',
    howItWorks: 'Armazena todas as rodadas de comparação executadas para reabertura instantânea, conferência ou exportação.',
    steps: ['Clique em 🗄️ Histórico na barra lateral da Área Exclusiva.', 'Filtre por tipo de rodada e clique para reabrir.'],
    run: () => smmIrAbaSecao('historico')
  }
];

function obterCatalogoPermitidoSMM() {
  const isSup = ehSupervisorAutenticadoSMM();
  return SMM_CAPABILITIES_CATALOG.filter(c => c.scope === 'common' || isSup);
}

function executarAtalhoCatalogoSMM(id) {
  const cap = obterCatalogoPermitidoSMM().find(c => c.id === id);
  if (!cap) {
    if (typeof mostrarToast === 'function') mostrarToast('🔒 Este atalho exige acesso de Supervisor da Seção CH-12.2.');
    return false;
  }
  try {
    if (typeof fecharModal === 'function') {
      fecharModal('smmQuickSearchBackdrop');
      fecharModal('smmAiHelpBackdrop');
      fecharModal('smmMobileToolsBackdrop');
    }
    fecharDropdownAtalhosFixadosSMM();
    if (typeof cap.run === 'function') cap.run();
    return true;
  } catch (e) {
    return false;
  }
}

// -----------------------------------------------------------------------------
// 5) MEUS ATALHOS FIXADOS (POR PERFIL, COM ARMAZENAMENTO SEGURO DE IDS)
// -----------------------------------------------------------------------------
function lerIdsAtalhosFixadosSMM() {
  try {
    const raw = localStorage.getItem(SMM_PINNED_SHORTCUTS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter(x => typeof x === 'string') : [];
  } catch (e) {
    return [];
  }
}

function obterAtalhosFixadosPermitidosSMM() {
  const ids = lerIdsAtalhosFixadosSMM();
  const allowedMap = new Map(obterCatalogoPermitidoSMM().map(c => [c.id, c]));
  return ids.map(id => allowedMap.get(id)).filter(Boolean);
}

function fixarAtalhoSMM(id) {
  const allowed = obterCatalogoPermitidoSMM();
  if (!allowed.some(c => c.id === id)) {
    if (typeof mostrarToast === 'function') mostrarToast('🔒 Atalho não disponível para o perfil atual.');
    return false;
  }
  const ids = lerIdsAtalhosFixadosSMM();
  if (!ids.includes(id)) {
    ids.unshift(id);
    try { localStorage.setItem(SMM_PINNED_SHORTCUTS_KEY, JSON.stringify(ids.slice(0, 12))); } catch (e) {}
  }
  atualizarUiAtalhosFixadosSMM();
  if (typeof mostrarToast === 'function') mostrarToast('⭐ Atalho fixado em "Meus Atalhos"!');
  return true;
}

function desafixarAtalhoSMM(id) {
  const ids = lerIdsAtalhosFixadosSMM().filter(x => x !== id);
  try { localStorage.setItem(SMM_PINNED_SHORTCUTS_KEY, JSON.stringify(ids)); } catch (e) {}
  atualizarUiAtalhosFixadosSMM();
  if (typeof mostrarToast === 'function') mostrarToast('Atalho removido de "Meus Atalhos".');
  return true;
}

function alternarFixarAtalhoSMM(id) {
  const ids = lerIdsAtalhosFixadosSMM();
  if (ids.includes(id)) return desafixarAtalhoSMM(id);
  return fixarAtalhoSMM(id);
}

function atualizarUiAtalhosFixadosSMM() {
  const pinned = obterAtalhosFixadosPermitidosSMM();
  const btn = document.getElementById('btnPinnedShortcutsTop');
  const badge = document.getElementById('pinnedShortcutsCountBadge');
  if (btn) {
    btn.style.display = pinned.length ? 'inline-flex' : 'none';
    if (badge) badge.textContent = String(pinned.length);
  }
  const bar = document.getElementById('smmAiHelpPinnedBar');
  if (bar) {
    if (!pinned.length) {
      bar.style.display = 'none';
      bar.innerHTML = '';
    } else {
      bar.style.display = 'flex';
      bar.innerHTML = `<span style="font-size:0.71rem;font-weight:800;color:#fde047;">⭐ Meus Atalhos:</span>` +
        pinned.map(c => `<span style="display:inline-flex;align-items:center;gap:3px;background:rgba(250,204,21,0.14);border:1px solid rgba(250,204,21,0.42);border-radius:999px;padding:2px 7px;font-size:0.71rem;">
          <button type="button" style="border:none;background:transparent;color:#fef08a;font-weight:700;cursor:pointer;padding:0;" onclick="executarAtalhoCatalogoSMM('${smmEsc(c.id)}')">${smmEsc(c.icon)} ${smmEsc(c.title.split('(')[0].trim())}</button>
          <button type="button" style="border:none;background:transparent;color:#fca5a5;cursor:pointer;padding:0 2px;font-size:0.68rem;" onclick="desafixarAtalhoSMM('${smmEsc(c.id)}')" title="Remover atalho">✕</button>
        </span>`).join('');
    }
  }
  const drop = document.getElementById('smmPinnedShortcutsDropdown');
  if (drop && drop.classList.contains('open')) {
    renderizarDropdownAtalhosFixadosSMM();
  }
}

function renderizarDropdownAtalhosFixadosSMM() {
  const drop = document.getElementById('smmPinnedShortcutsDropdown');
  if (!drop) return;
  const pinned = obterAtalhosFixadosPermitidosSMM();
  drop.innerHTML = `
    <div class="smm-pres-head" style="background:linear-gradient(90deg,rgba(250,204,21,0.16),rgba(56,189,248,0.08));">
      <div class="smm-pres-head-title" style="color:#fde047;">⭐ Meus Atalhos (${pinned.length})</div>
      <button type="button" class="btn btn-xs btn-ghost" onclick="fecharDropdownAtalhosFixadosSMM()">✕</button>
    </div>
    <div style="padding:8px;display:flex;flex-direction:column;gap:6px;">
      ${pinned.length ? pinned.map(c => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;border-radius:8px;background:var(--bg-subtle);border:1px solid var(--border);">
          <button type="button" style="border:none;background:transparent;text-align:left;cursor:pointer;color:var(--text);flex:1;min-width:0;padding:0;" onclick="executarAtalhoCatalogoSMM('${smmEsc(c.id)}')">
            <div style="font-size:0.78rem;font-weight:800;">${smmEsc(c.icon)} ${smmEsc(c.title)}</div>
            <div style="font-size:0.68rem;color:var(--text-muted);">${smmEsc(c.breadcrumb)}</div>
          </button>
          <button type="button" class="btn btn-xs btn-ghost" onclick="desafixarAtalhoSMM('${smmEsc(c.id)}')" title="Desafixar">🗑️</button>
        </div>`).join('') : `<div style="font-size:0.76rem;color:var(--text-muted);padding:8px;">Nenhum atalho fixado ainda. Use 🔍 Buscar ou 🤖 Ajuda para fixar.</div>`}
    </div>`;
}

function alternarDropdownAtalhosFixadosSMM(anchorEl, ev) {
  if (ev) { ev.preventDefault(); ev.stopPropagation(); }
  const drop = document.getElementById('smmPinnedShortcutsDropdown');
  if (!drop) return;
  if (drop.classList.contains('open')) {
    fecharDropdownAtalhosFixadosSMM();
    return;
  }
  renderizarDropdownAtalhosFixadosSMM();
  drop.classList.add('open');
  drop.setAttribute('aria-hidden', 'false');
  if (anchorEl) anchorEl.setAttribute('aria-expanded', 'true');
  if (anchorEl && anchorEl.getBoundingClientRect) {
    const r = anchorEl.getBoundingClientRect();
    const vw = window.innerWidth || 1280;
    const w = Math.min(340, Math.floor(vw * 0.92));
    const left = Math.max(8, Math.min(Math.round(r.right - w), vw - w - 8));
    drop.style.width = `${w}px`;
    drop.style.top = `${Math.round(r.bottom + 8)}px`;
    drop.style.left = `${left}px`;
  }
}

function fecharDropdownAtalhosFixadosSMM() {
  const drop = document.getElementById('smmPinnedShortcutsDropdown');
  if (drop) {
    drop.classList.remove('open');
    drop.setAttribute('aria-hidden', 'true');
  }
  const btn = document.getElementById('btnPinnedShortcutsTop');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

// -----------------------------------------------------------------------------
// 6) BUSCA RÁPIDA UNIVERSAL POR PERFIL (CTRL+K / BOTÃO 🔍)
// -----------------------------------------------------------------------------
const smmQuickSearchState = {
  cat: 'ALL',
  query: '',
  results: [],
  activeIdx: 0,
  debounceTimer: null
};

function pontuarMatchBuscaSMM(qNorm, tokens, primaryTxt, secondaryTxt = '') {
  if (!qNorm) return 10;
  const p = smmNormTxt(primaryTxt);
  const s = smmNormTxt(secondaryTxt);
  const all = `${p} ${s}`;
  if (!tokens.every(t => all.includes(t))) return 0;
  let score = 20;
  if (p === qNorm) score += 100;
  else if (p.startsWith(qNorm)) score += 60;
  else if (p.includes(qNorm)) score += 40;
  tokens.forEach(t => { if (p.includes(t)) score += 12; });
  return score;
}

function executarBuscaRapidaSMM(query = '', catFilter = 'ALL') {
  const qNorm = smmNormTxt(query);
  const tokens = qNorm ? qNorm.split(/\s+/).filter(Boolean) : [];
  const isSup = ehSupervisorAutenticadoSMM();
  const allowedCats = isSup
    ? ['ALL', 'TELAS', 'ATALHOS', 'OPERACAO', 'RAMAIS', 'ARQUIVOS', 'MILITARES', 'AUDITORIA']
    : ['ALL', 'TELAS', 'ATALHOS', 'OPERACAO', 'RAMAIS'];
  const activeCat = allowedCats.includes(catFilter) ? catFilter : 'ALL';
  const results = [];

  // A) Atalhos Fixados pelo usuário (filtrados pelo perfil!)
  if (activeCat === 'ALL' || activeCat === 'ATALHOS') {
    obterAtalhosFixadosPermitidosSMM().forEach(c => {
      const sc = pontuarMatchBuscaSMM(qNorm, tokens, c.title, `${c.breadcrumb} ${c.keywords}`);
      if (sc > 0) {
        results.push({
          key: 'pin_' + c.id,
          group: 'ATALHOS',
          icon: '⭐',
          title: c.title,
          subtitle: `Meu Atalho • ${c.breadcrumb}`,
          score: sc + 18,
          capId: c.id,
          action: () => executarAtalhoCatalogoSMM(c.id)
        });
      }
    });
  }

  // B) Telas & Funcionalidades permitidas ao perfil
  if (activeCat === 'ALL' || activeCat === 'TELAS') {
    obterCatalogoPermitidoSMM().forEach(c => {
      const sc = pontuarMatchBuscaSMM(qNorm, tokens, c.title, `${c.cat} ${c.breadcrumb} ${c.keywords} ${c.howItWorks}`);
      if (sc > 0) {
        results.push({
          key: 'cap_' + c.id,
          group: 'TELAS',
          icon: c.icon,
          title: c.title,
          subtitle: c.breadcrumb,
          score: sc + 10,
          capId: c.id,
          action: () => executarAtalhoCatalogoSMM(c.id)
        });
      }
    });
  }

  // C) Operação Diária (Fainas + BPMEs — Área Comum)
  if (activeCat === 'ALL' || activeCat === 'OPERACAO') {
    const tasks = typeof getAllScheduledTasks === 'function' ? (getAllScheduledTasks() || []) : [];
    tasks.forEach(t => {
      const titleTxt = `${t.time ? `[${t.time}] ` : ''}${t.title || t.label || ''}`.trim();
      const sc = pontuarMatchBuscaSMM(qNorm, tokens, titleTxt, t.hint || t.category || '');
      if (sc > 0) {
        results.push({
          key: 'task_' + t.id,
          group: 'OPERACAO',
          icon: '⏰',
          title: titleTxt,
          subtitle: 'Checklist 24h (Faina Horária)',
          score: sc,
          action: () => smmIrAbaComum('checklist')
        });
      }
    });

    const bpmes = (typeof state !== 'undefined' && Array.isArray(state?.bpmes)) ? state.bpmes : [];
    bpmes.forEach(b => {
      const titleTxt = `BPME: ${b.sol || ''}`;
      const sub = `${b.cat || 'ESPECIAL'} • Início ${b.inicio || '—'} • ${b.obs || ''}`;
      const sc = pontuarMatchBuscaSMM(qNorm, tokens, titleTxt, sub);
      if (sc > 0) {
        results.push({
          key: 'bpme_' + b.id,
          group: 'OPERACAO',
          icon: '🚢',
          title: titleTxt,
          subtitle: sub,
          score: sc + 4,
          action: () => {
            smmIrAbaComum('checklist');
            if (typeof abrirModalBpme === 'function') abrirModalBpme(b.id);
          }
        });
      }
    });
  }

  // D) Ramais (Área Comum)
  if (activeCat === 'ALL' || activeCat === 'RAMAIS') {
    const ramais = typeof garantirRamais === 'function'
      ? (garantirRamais() || [])
      : ((typeof state !== 'undefined' && Array.isArray(state?.ramais)) ? state.ramais : []);
    ramais.forEach(r => {
      const titleTxt = `${r.nome || ''} (${r.numero || ''})`;
      const sub = `Ramal • ${r.cat || 'Setor'}${r.obs ? ` — ${r.obs}` : ''}`;
      const sc = pontuarMatchBuscaSMM(qNorm, tokens, titleTxt, sub);
      if (sc > 0) {
        results.push({
          key: 'ramal_' + (r.id || r.nome),
          group: 'RAMAIS',
          icon: '📞',
          title: titleTxt,
          subtitle: sub,
          score: sc + 2,
          action: () => {
            smmIrAbaComum('ramais');
            const inp = document.getElementById('ramaisSearchInput');
            if (inp) {
              inp.value = r.nome || r.numero || '';
              if (typeof renderizarAbaRamais === 'function') renderizarAbaRamais();
            }
          }
        });
      }
    });

    // D2) Senhas Operacionais (Área Comum — exibe apenas título/categoria/login na busca rápida, sem expor a senha no snippet)
    const senhasList = typeof garantirSenhasOperacionais === 'function'
      ? (garantirSenhasOperacionais() || [])
      : ((typeof state !== 'undefined' && Array.isArray(state?.senhasOperacionais)) ? state.senhasOperacionais : []);
    senhasList.filter(s => !s.arquivada).forEach(s => {
      const titleTxt = s.titulo || 'Senha operacional';
      const sub = `Senha • ${s.categoria || 'Plantão'}${s.login ? ` — Login: ${s.login}` : ''}`;
      const sc = pontuarMatchBuscaSMM(qNorm, tokens, titleTxt, `${sub} ${s.obs || ''}`);
      if (sc > 0) {
        results.push({
          key: 'senha_' + (s.id || titleTxt),
          group: 'RAMAIS',
          icon: '🔑',
          title: titleTxt,
          subtitle: sub,
          score: sc + 2,
          action: () => {
            smmIrAbaComum('senhas');
            const inp = document.getElementById('senhasSearchInput');
            if (inp) {
              inp.value = titleTxt;
              if (typeof renderizarAbaSenhas === 'function') renderizarAbaSenhas();
            }
          }
        });
      }
    });
  }

  // E) SOMENTE SUPERVISORES CH-12.2 AUTENTICADOS: Arquivos, Militares/OS e Auditoria SGQ
  if (isSup) {
    if (activeCat === 'ALL' || activeCat === 'ARQUIVOS') {
      const files = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.files)) ? sectionData.files : [];
      files.forEach(f => {
        const sc = pontuarMatchBuscaSMM(
          qNorm,
          tokens,
          f.fileName || f.originalName || '',
          `${f.numAviso || ''} ${f.category || ''} ${f.refDate || ''} ${f.sourceSubfolder || ''} ${f.detectedMeta || ''} ${(f.areasDetectadas || []).join(' ')}`
        );
        if (sc > 0) {
          results.push({
            key: 'file_' + f.id,
            group: 'ARQUIVOS',
            icon: f.category === 'avisos' ? '⚠️' : (f.category === 'meteoromarinha' ? '🌊' : (f.category === 'ship' ? '🚢' : '🗺️')),
            title: f.fileName || f.originalName || 'Arquivo',
            subtitle: `${f.refDate || ''} • ${f.targetFolder || ''}${f.sourceSubfolder ? ` • Origem: ${f.sourceSubfolder}` : ''}`,
            score: sc + 5,
            action: () => {
              smmIrAbaSecao('arquivos');
              const catEl = document.getElementById('secFilterCat'); if (catEl) catEl.value = 'ALL';
              const mEl = document.getElementById('secFilterMonth'); if (mEl) mEl.value = 'ALL';
              const sEl = document.getElementById('secFilesSearch');
              if (sEl) sEl.value = f.fileName || f.numAviso || '';
              if (typeof selecionarAnoArquivosSecao === 'function') selecionarAnoArquivosSecao('ALL');
              else if (typeof renderizarArquivosSecao === 'function') renderizarArquivosSecao();
            }
          });
        }
      });
    }

    if (activeCat === 'ALL' || activeCat === 'MILITARES') {
      const people = (typeof adestData !== 'undefined' && Array.isArray(adestData?.people)) ? adestData.people : [];
      people.forEach(p => {
        const isLockedOf = typeof militarEstaBloqueadoOficial === 'function' && militarEstaBloqueadoOficial(p);
        const titleTxt = `${p.rank || ''} ${p.nomeGuerra || p.nomeCompleto || ''}`.trim();
        const extraSec = isLockedOf
          ? `${p.circle || ''} Oficial`
          : `${p.nomeCompleto || ''} ${p.nip || ''} ${p.originSector || ''} ${(p.qualifiedRoles || []).join(' ')}`;
        const sc = pontuarMatchBuscaSMM(qNorm, tokens, titleTxt, extraSec);
        if (sc > 0) {
          results.push({
            key: 'mil_' + p.id,
            group: 'MILITARES',
            icon: isLockedOf ? '🔒' : (p.isSectionMember ? '🏛️' : '🪪'),
            title: titleTxt,
            subtitle: `${p.isSectionMember ? 'Seção CH-12.2' : (p.originSector || 'Efetivo SMM')} • Clique para abrir o Card Completo`,
            score: sc + 8,
            action: () => {
              if (p.isSectionMember) smmIrAbaSecao('secao122', 'trocarSubPainelSecao122', 'efetivo');
              else smmIrAbaSecao('adestramento', 'trocarSubPainelAdestramento', 'smm');
              abrirDossieMilitarSMM(p.id);
            }
          });
        }
      });

      const orders = (typeof adestData !== 'undefined' && Array.isArray(adestData?.orders)) ? adestData.orders : [];
      orders.forEach(o => {
        const titleTxt = `OS ${o.osNumber || 's/n'}-${o.osYear || ''} • ${o.rank || ''} ${o.nomeCompleto || ''}`.trim();
        const sc = pontuarMatchBuscaSMM(qNorm, tokens, titleTxt, `${o.nup || ''} ${o.roleName || ''}`);
        if (sc > 0) {
          results.push({
            key: 'os_' + o.id,
            group: 'MILITARES',
            icon: '📜',
            title: titleTxt,
            subtitle: `${o.roleName || 'Serviço SMM'} • ${o.status || 'OS'}`,
            score: sc + 3,
            action: () => {
              smmIrAbaSecao('adestramento', 'trocarSubPainelAdestramento', 'os');
              if (typeof abrirModalOsAdest === 'function') abrirModalOsAdest(o.id);
            }
          });
        }
      });
    }

    if (activeCat === 'ALL' || activeCat === 'AUDITORIA') {
      const audItems = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.auditoriaIncorretos)) ? sectionData.auditoriaIncorretos : [];
      audItems.forEach(it => {
        const titleTxt = it.modulo === 'AVISOS'
          ? `Auditoria Aviso ${it.numAviso || 'S/N'} (${it.area || ''})`
          : `Auditoria Meteoro ${it.dataBR || it.data || ''} (${it.area || ''})`;
        const sub = `${it.statusAtual || 'INCORRETO'} • ${it.tipo || it.parametro || ''} • ${it.diagnostico || ''}`;
        const sc = pontuarMatchBuscaSMM(qNorm, tokens, titleTxt, sub);
        if (sc > 0) {
          results.push({
            key: 'aud_' + it.id,
            group: 'AUDITORIA',
            icon: '🔎',
            title: titleTxt,
            subtitle: sub,
            score: sc + 1,
            action: () => {
              smmIrAbaSecao('auditoria');
              const modEl = document.getElementById('secAuditModuleFilter'); if (modEl) modEl.value = 'ALL';
              const sEl = document.getElementById('secAuditSearch');
              if (sEl) sEl.value = it.numAviso || it.area || '';
              if (typeof renderizarAuditoriaIncorretos === 'function') renderizarAuditoriaIncorretos();
            }
          });
        }
      });
    }
  }

  results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'pt-BR'));
  return results.slice(0, qNorm ? 40 : 18);
}

function renderizarBuscaRapidaSMM() {
  const inp = document.getElementById('smmQuickSearchInput');
  const catsEl = document.getElementById('smmQuickSearchCats');
  const resEl = document.getElementById('smmQuickSearchResults');
  const metaEl = document.getElementById('smmQuickSearchMeta');
  if (!resEl) return;

  const isSup = ehSupervisorAutenticadoSMM();
  const catsDef = [
    ['ALL', 'Tudo'],
    ['TELAS', 'Telas & Funções'],
    ['ATALHOS', '⭐ Meus Atalhos'],
    ['OPERACAO', 'Fainas & BPMEs'],
    ['RAMAIS', 'Ramais']
  ];
  if (isSup) {
    catsDef.push(['ARQUIVOS', 'Arquivos CH-12.2'], ['MILITARES', 'Militares & OS'], ['AUDITORIA', 'Auditoria SGQ']);
  }
  if (!catsDef.some(([k]) => k === smmQuickSearchState.cat)) smmQuickSearchState.cat = 'ALL';

  if (catsEl) {
    catsEl.innerHTML = catsDef.map(([k, lbl]) =>
      `<button type="button" class="smm-qs-cat-btn ${smmQuickSearchState.cat === k ? 'active' : ''}" onclick="smmQuickSearchState.cat='${k}';smmQuickSearchState.activeIdx=0;renderizarBuscaRapidaSMM()">${smmEsc(lbl)}</button>`
    ).join('');
  }

  const query = inp ? inp.value : smmQuickSearchState.query;
  smmQuickSearchState.query = query;
  const items = executarBuscaRapidaSMM(query, smmQuickSearchState.cat);
  smmQuickSearchState.results = items;
  if (smmQuickSearchState.activeIdx >= items.length) smmQuickSearchState.activeIdx = 0;

  if (metaEl) {
    const scopeTxt = isSup ? 'Supervisor CH-12.2 (sistema completo)' : 'Área Comum do Serviço';
    metaEl.textContent = `${items.length} resultado(s) • Perfil: ${scopeTxt}`;
  }

  if (!items.length) {
    resEl.innerHTML = `<div class="empty-state" style="padding:28px;">Nenhum resultado encontrado para "<b>${smmEsc(query)}</b>". Experimente perguntar ao <b>🤖 Assistente de Ajuda</b>!</div>`;
    return;
  }

  const pinnedSet = new Set(lerIdsAtalhosFixadosSMM());
  resEl.innerHTML = items.map((it, idx) => {
    const isAct = idx === smmQuickSearchState.activeIdx;
    const pinBtn = it.capId
      ? `<button type="button" class="btn btn-xs ${pinnedSet.has(it.capId) ? 'btn-warn' : 'btn-ghost'}" onclick="event.stopPropagation();alternarFixarAtalhoSMM('${smmEsc(it.capId)}');renderizarBuscaRapidaSMM();" title="${pinnedSet.has(it.capId) ? 'Remover de Meus Atalhos' : 'Fixar em Meus Atalhos'}">⭐</button>`
      : '';
    return `<div class="smm-qs-item ${isAct ? 'active' : ''}" role="button" tabindex="0" onclick="executarResultadoBuscaRapidaSMM(${idx})" onmouseenter="smmQuickSearchState.activeIdx=${idx}">
      <div class="smm-qs-item-main">
        <span class="smm-qs-item-ico">${smmEsc(it.icon)}</span>
        <div class="smm-qs-item-body">
          <div class="smm-qs-item-title">${smmEsc(it.title)}</div>
          <div class="smm-qs-item-sub">${smmEsc(it.subtitle)}</div>
        </div>
      </div>
      <div class="smm-qs-item-actions">
        ${pinBtn}
        <span class="btn btn-xs btn-info">🚀 Abrir</span>
      </div>
    </div>`;
  }).join('');
}

function executarResultadoBuscaRapidaSMM(idx) {
  const item = smmQuickSearchState.results[idx];
  if (!item) return;
  if (typeof fecharModal === 'function') fecharModal('smmQuickSearchBackdrop');
  if (typeof item.action === 'function') item.action();
}

function agendarBuscaRapidaSMM() {
  if (smmQuickSearchState.debounceTimer) clearTimeout(smmQuickSearchState.debounceTimer);
  smmQuickSearchState.activeIdx = 0;
  smmQuickSearchState.debounceTimer = setTimeout(renderizarBuscaRapidaSMM, 80);
}

function tratarTecladoBuscaRapidaSMM(ev) {
  const n = smmQuickSearchState.results.length;
  if (ev.key === 'ArrowDown') {
    ev.preventDefault();
    if (n) {
      smmQuickSearchState.activeIdx = (smmQuickSearchState.activeIdx + 1) % n;
      renderizarBuscaRapidaSMM();
    }
  } else if (ev.key === 'ArrowUp') {
    ev.preventDefault();
    if (n) {
      smmQuickSearchState.activeIdx = (smmQuickSearchState.activeIdx - 1 + n) % n;
      renderizarBuscaRapidaSMM();
    }
  } else if (ev.key === 'Enter') {
    ev.preventDefault();
    executarResultadoBuscaRapidaSMM(smmQuickSearchState.activeIdx);
  } else if (ev.key === 'Escape') {
    ev.preventDefault();
    if (typeof fecharModal === 'function') fecharModal('smmQuickSearchBackdrop');
  }
}

function abrirBuscaRapidaSMM(presetQuery = '') {
  const back = document.getElementById('smmQuickSearchBackdrop');
  const inp = document.getElementById('smmQuickSearchInput');
  if (!back || !inp) return;
  smmQuickSearchState.cat = 'ALL';
  smmQuickSearchState.activeIdx = 0;
  inp.value = String(presetQuery || '');
  back.classList.add('open');
  renderizarBuscaRapidaSMM();
  setTimeout(() => inp.focus(), 50);
}

// -----------------------------------------------------------------------------
// 7) ASSISTENTE DE AJUDA COM IA (gemini-helium) + CRIADOR DE ATALHOS
// -----------------------------------------------------------------------------
const smmAiHelpHistory = [];

const SMM_HELP_STOPWORDS = new Set([
  'como', 'fazer', 'faco', 'onde', 'fica', 'fico', 'qual', 'quais', 'quem',
  'quero', 'saber', 'ver', 'veja', 'vejo', 'criar', 'crio', 'abrir', 'abro',
  'usar', 'uso', 'sistema', 'funcao', 'funcoes', 'para', 'pela', 'pelo',
  'com', 'sem', 'uma', 'uns', 'umas', 'dos', 'das', 'nos', 'nas', 'sobre',
  'tudo', 'pode', 'posso', 'consigo', 'isso', 'esse', 'essa', 'este', 'esta',
  'aqui', 'ali', 'mais', 'muito', 'entre', 'apos', 'fazer', 'esta', 'estao',
  'tem', 'tenho', 'ter', 'nao', 'sim', 'seu', 'sua', 'meu', 'minha', 'por'
]);

function pontuarCatalogoAjudaSMM(tokens, cap) {
  if (!tokens.length || !cap) return 0;
  const titleNorm = smmNormTxt(cap.title);
  const keyNorm = smmNormTxt(cap.keywords);
  const hay = smmNormTxt(`${cap.title} ${cap.cat} ${cap.breadcrumb} ${cap.keywords} ${cap.howItWorks} ${(cap.steps || []).join(' ')}`);
  let sc = 0;
  let hitsTitleKey = 0;
  let hitsTotal = 0;
  tokens.forEach(t => {
    const inT = titleNorm.includes(t);
    const inK = keyNorm.includes(t);
    const inH = hay.includes(t);
    if (inT) sc += 28;
    if (inK) sc += 20;
    if (inH) { sc += 8; hitsTotal++; }
    if (inT || inK) hitsTitleKey++;
  });
  if (tokens.length > 1 && hitsTotal === tokens.length) sc += 30;
  if (hitsTitleKey >= 2) sc += 18;
  return sc;
}

function responderAjudaLocalSMM(pergunta = '') {
  const qNorm = smmNormTxt(pergunta);
  const rawTokens = qNorm.split(/[^a-z0-9]+/).filter(w => w.length >= 2);
  const filtered = rawTokens.filter(w => !SMM_HELP_STOPWORDS.has(w));
  const tokens = filtered.length ? filtered : rawTokens;
  const isSup = ehSupervisorAutenticadoSMM();
  const allowed = obterCatalogoPermitidoSMM();

  // Detecta se um Operador perguntou especificamente por um módulo exclusivo da Seção CH-12.2
  if (!isSup && tokens.length) {
    const supMatches = SMM_CAPABILITIES_CATALOG.filter(c => c.scope === 'supervisor').map(c => ({
      c,
      sc: pontuarCatalogoAjudaSMM(tokens, c)
    })).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc);
    const commonMatches = allowed.map(c => ({
      c,
      sc: pontuarCatalogoAjudaSMM(tokens, c)
    })).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc);

    if (supMatches.length && (!commonMatches.length || supMatches[0].sc >= commonMatches[0].sc + 12)) {
      const topCommon = (commonMatches.length ? commonMatches : allowed.slice(0, 3).map(c => ({ c }))).slice(0, 3).map(x => x.c);
      return {
        restrictedNotice: true,
        resposta: `Esse recurso (${supMatches[0].c.title}) é exclusivo da Área Restrita da Supervisão CH-12.2 e não fica habilitado no perfil de Operador. Se você for Supervisor da Seção, entre na Área Exclusiva (botão 🔒 Seção) para desbloquear todas as rotas e atalhos.`,
        caminho: 'Área Comum do Serviço (recursos disponíveis no seu perfil atual)',
        passos: [
          'Operadores utilizam o Checklist 24h, BPMEs, Transmissões, Bandeiras, Passagem A4, Alertas CNPA, Apoio Meteo, Chat, Mural e Ramais.',
          'Para comparações SGQ, Auditoria, Ficha CH-12.2 e Usuários, é necessário acesso de Supervisor CH-12.2.'
        ],
        shortcuts: topCommon
      };
    }
  }

  if (!tokens.length) {
    const baseList = allowed.slice(0, 3);
    return {
      restrictedNotice: false,
      resposta: 'Posso explicar qualquer módulo do sistema, informar exatamente o caminho até lá e criar botões de atalho direto que você pode fixar no topo.',
      caminho: baseList.map(c => c.breadcrumb).join(' | '),
      passos: ['Digite sua dúvida abaixo ou clique em uma das perguntas prontas acima.'],
      shortcuts: baseList
    };
  }

  const scored = allowed.map(c => {
    let sc = pontuarCatalogoAjudaSMM(tokens, c);
    if (qNorm && smmNormTxt(c.title).includes(qNorm)) sc += 45;
    return { c, sc };
  }).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc);

  const chosen = scored.length ? scored.slice(0, 3).map(x => x.c) : allowed.slice(0, 2);
  const best = chosen[0];
  return {
    restrictedNotice: false,
    resposta: `${best.title}: ${best.howItWorks}`,
    caminho: best.breadcrumb,
    passos: best.steps.slice(),
    shortcuts: chosen
  };
}

function renderizarHistoricoAjudaSMM() {
  const box = document.getElementById('smmAiHelpMessages');
  if (!box) return;
  const pinnedIds = new Set(lerIdsAtalhosFixadosSMM());
  box.innerHTML = smmAiHelpHistory.map(m => {
    if (m.role === 'user') {
      return `<div class="smm-ai-msg user">${smmEsc(m.text)}</div>`;
    }
    const d = m.data || {};
    const pathHtml = d.caminho ? `<div class="smm-ai-path-box">🧭 Caminho: ${smmEsc(d.caminho)}</div>` : '';
    const stepsHtml = (Array.isArray(d.passos) && d.passos.length)
      ? `<ol class="smm-ai-steps">${d.passos.map(p => `<li>${smmEsc(p)}</li>`).join('')}</ol>`
      : '';
    const shortcutsHtml = (Array.isArray(d.shortcuts) && d.shortcuts.length)
      ? `<div class="smm-ai-shortcuts-wrap">${d.shortcuts.map(c => {
          const isPinned = pinnedIds.has(c.id);
          return `<div class="smm-ai-shortcut-card">
            <div style="min-width:0;flex:1;">
              <div style="font-size:0.80rem;font-weight:800;">${smmEsc(c.icon)} ${smmEsc(c.title)}</div>
              <div style="font-size:0.70rem;color:var(--text-muted);">${smmEsc(c.breadcrumb)}</div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="executarAtalhoCatalogoSMM('${smmEsc(c.id)}')">🚀 Ir direto para lá</button>
              <button type="button" class="btn btn-xs ${isPinned ? 'btn-warn' : 'btn-ghost'}" onclick="alternarFixarAtalhoSMM('${smmEsc(c.id)}');renderizarHistoricoAjudaSMM();">${isPinned ? '⭐ Fixado' : '📌 Fixar Atalho'}</button>
            </div>
          </div>`;
        }).join('')}</div>`
      : '';
    const sourceBadge = m.source === 'gemini'
      ? `<span class="badge badge-purple" style="font-size:0.63rem;">✨ Gemini (${typeof SMM_GEMINI_MODEL !== 'undefined' ? SMM_GEMINI_MODEL : 'gemini-helium'})</span>`
      : `<span class="badge badge-info" style="font-size:0.63rem;">📘 Guia Integrado</span>`;
    return `<div class="smm-ai-msg assistant">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
        <strong style="font-size:0.78rem;color:var(--accent);">🤖 Assistente SMM</strong>
        ${sourceBadge}
      </div>
      <div>${smmEsc(d.resposta || '')}</div>
      ${pathHtml}
      ${stepsHtml}
      ${shortcutsHtml}
    </div>`;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

function abrirAssistenteAjudaIASMM(perguntaInicial = '') {
  const back = document.getElementById('smmAiHelpBackdrop');
  const sugEl = document.getElementById('smmAiHelpSuggestions');
  const badgeEl = document.getElementById('smmAiHelpModeBadge');
  const inp = document.getElementById('smmAiHelpInput');
  if (!back) return;

  const isSup = ehSupervisorAutenticadoSMM();
  if (badgeEl) {
    const aiOn = typeof iaGeminiDisponivelSMM === 'function' && iaGeminiDisponivelSMM();
    badgeEl.textContent = aiOn
      ? `✨ Gemini (${typeof SMM_GEMINI_MODEL !== 'undefined' ? SMM_GEMINI_MODEL : 'gemini-helium'}) • ${isSup ? 'Supervisor CH-12.2' : 'Operador'}`
      : `📘 Guia Integrado • ${isSup ? 'Supervisor CH-12.2' : 'Operador'}`;
  }

  const sugs = isSup ? [
    'Como fazer a comparação do aviso?',
    'Onde vejo os dados completos de um militar?',
    'Como cadastrar BPME programada com Carta e Satélite?',
    'Como importar subpastas das pastas do PC?',
    'Como criar link de capacitação para o celular?'
  ] : [
    'Como preencher uma nova BPME com data futura?',
    'Onde vejo METAR, TAF e alertas da Defesa Civil?',
    'Como emitir um Alerta CNPA e preencher a passagem A4?',
    'Como encontrar rapidamente um ramal ou faina?'
  ];
  if (sugEl) {
    sugEl.innerHTML = sugs.map(q =>
      `<button type="button" class="smm-ai-chip" onclick="enviarPerguntaAjudaIASMM('${smmEsc(q)}')">${smmEsc(q)}</button>`
    ).join('');
  }

  if (!smmAiHelpHistory.length) {
    smmAiHelpHistory.push({
      role: 'assistant',
      source: 'local',
      data: responderAjudaLocalSMM('')
    });
  }
  atualizarUiAtalhosFixadosSMM();
  renderizarHistoricoAjudaSMM();
  back.classList.add('open');
  if (perguntaInicial && inp) {
    inp.value = perguntaInicial;
    enviarPerguntaAjudaIASMM();
  } else if (inp) {
    setTimeout(() => inp.focus(), 60);
  }
}

async function enviarPerguntaAjudaIASMM(perguntaDireta = null) {
  const inp = document.getElementById('smmAiHelpInput');
  const sendBtn = document.getElementById('btnAiHelpSend');
  const pergunta = String(perguntaDireta !== null ? perguntaDireta : (inp?.value || '')).trim();
  if (!pergunta) return;
  if (inp && perguntaDireta === null) inp.value = '';

  smmAiHelpHistory.push({ role: 'user', text: pergunta });
  const localReply = responderAjudaLocalSMM(pergunta);
  const msgObj = { role: 'assistant', source: 'local', data: localReply };
  smmAiHelpHistory.push(msgObj);
  renderizarHistoricoAjudaSMM();

  if (localReply.restrictedNotice) return;
  if (typeof iaGeminiDisponivelSMM !== 'function' || !iaGeminiDisponivelSMM() || typeof executarInteracaoGeminiSMM !== 'function') {
    return;
  }

  const allowed = obterCatalogoPermitidoSMM();
  const allowedIds = new Set(allowed.map(c => c.id));
  const compactCatalog = allowed.map(c => ({
    id: c.id,
    titulo: c.title,
    caminho: c.breadcrumb,
    resumo: c.howItWorks
  }));

  iniciarBarraTopoSMM('ai_ajuda_sistema');
  if (sendBtn) { sendBtn.disabled = true; sendBtn.classList.add('is-smm-busy'); }
  try {
    const res = await executarInteracaoGeminiSMM({
      action: 'ajuda_sistema',
      supervisorOnly: false,
      systemInstruction: 'Você é o Assistente Oficial de Ajuda do Sistema de Gestão Operacional SMM (CH-12.2 / CHM / Marinha do Brasil). Responda em pt-BR de forma clara, prática e objetiva como funciona o recurso perguntado, exatamente como chegar lá usando apenas o catálogo permitido, e retorne até 3 shortcut_ids válidos do catálogo para o usuário ir direto em 1 clique.',
      input: JSON.stringify({
        pergunta,
        perfil: ehSupervisorAutenticadoSMM() ? 'Supervisor CH-12.2' : 'Operador do Serviço',
        catalogoPermitido: compactCatalog
      }),
      jsonSchema: {
        type: 'object',
        properties: {
          resposta: { type: 'string' },
          caminho: { type: 'string' },
          passos: { type: 'array', items: { type: 'string' } },
          shortcut_ids: { type: 'array', items: { type: 'string' } }
        },
        required: ['resposta', 'caminho', 'passos', 'shortcut_ids']
      }
    });

    if (res?.ok && res.json && typeof res.json.resposta === 'string') {
      const ids = Array.isArray(res.json.shortcut_ids)
        ? res.json.shortcut_ids.filter(id => allowedIds.has(id))
        : [];
      const shortcuts = ids.length
        ? ids.map(id => allowed.find(c => c.id === id)).filter(Boolean)
        : localReply.shortcuts;
      msgObj.source = 'gemini';
      msgObj.data = {
        resposta: res.json.resposta,
        caminho: res.json.caminho || localReply.caminho,
        passos: Array.isArray(res.json.passos) && res.json.passos.length ? res.json.passos : localReply.passos,
        shortcuts
      };
      renderizarHistoricoAjudaSMM();
    }
  } catch (e) {
    // Mantém resposta instantânea do guia integrado sem erro
  } finally {
    finalizarBarraTopoSMM('ai_ajuda_sistema');
    if (sendBtn) { sendBtn.disabled = false; sendBtn.classList.remove('is-smm-busy'); }
  }
}

// -----------------------------------------------------------------------------
// 8) ATALHOS DE TECLADO GLOBAIS (Ctrl+K / Esc) & INICIALIZAÇÃO SEGURA
// -----------------------------------------------------------------------------
let smmUxListenersReady = false;
function instalarAtalhosGlobaisUxSMM() {
  if (smmUxListenersReady || typeof document === 'undefined') return;
  smmUxListenersReady = true;

  document.addEventListener('keydown', ev => {
    const pubActive = document.getElementById('adestPublicHost')?.classList.contains('active');
    const pinOpen = document.getElementById('pinLockOverlay')?.classList.contains('open');
    if (pubActive || pinOpen) return;

    if ((ev.ctrlKey || ev.metaKey) && String(ev.key || '').toLowerCase() === 'k') {
      ev.preventDefault();
      abrirBuscaRapidaSMM();
      return;
    }
    if (ev.key === 'Escape') {
      fecharDropdownAtalhosFixadosSMM();
      if (document.getElementById('milDossierBackdrop')?.classList.contains('open') && typeof fecharModal === 'function') {
        fecharModal('milDossierBackdrop');
      } else if (document.getElementById('smmManualBackdropV64')?.classList.contains('open') && typeof fecharModal === 'function') {
        fecharModal('smmManualBackdropV64');
      } else if (document.getElementById('smmQuickSearchBackdrop')?.classList.contains('open') && typeof fecharModal === 'function') {
        fecharModal('smmQuickSearchBackdrop');
      } else if (document.getElementById('smmAiHelpBackdrop')?.classList.contains('open') && typeof fecharModal === 'function') {
        fecharModal('smmAiHelpBackdrop');
      } else if (document.getElementById('smmMobileToolsBackdrop')?.classList.contains('open') && typeof fecharModal === 'function') {
        fecharModal('smmMobileToolsBackdrop');
      }
    }
  });

  document.addEventListener('click', ev => {
    const drop = document.getElementById('smmPinnedShortcutsDropdown');
    if (!drop || !drop.classList.contains('open')) return;
    const t = ev.target;
    if (t && (t.closest?.('#smmPinnedShortcutsDropdown') || t.closest?.('#btnPinnedShortcutsTop'))) return;
    fecharDropdownAtalhosFixadosSMM();
  });
}

function inicializarModuloUxV41() {
  instalarWrappersProgressoSMM();
  instalarDebounceFiltrosPesadosSMM();
  instalarHooksNavMobileSMM();
  sincronizarNavInferiorMobileSMM();
  atualizarUiAtalhosFixadosSMM();
  instalarAtalhosGlobaisUxSMM();
}

if (typeof document !== 'undefined') {
  setTimeout(inicializarModuloUxV41, 0);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(instalarWrappersProgressoSMM, 50));
  } else {
    setTimeout(instalarWrappersProgressoSMM, 150);
  }
}
