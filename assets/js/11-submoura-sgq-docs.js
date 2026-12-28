// =============================================================================
// MÓDULO 11: PLANILHAS AUTOMÁTICAS SUB MOURA (SAFETYNET / IRIDIUM),
// FICHAS OFICIAIS SGQ ("APRESENTAÇÃO DOS INDICADORES DE DESEMPENHO - ID")
// E DOCUMENTO OFICIAL DE PAPELETA DE CAPACITAÇÃO + OS (v42.0)
// =============================================================================

const SMM_SUBMOURA_MESES_ABR = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const SMM_SUBMOURA_DEFAULT_CFG = {
  signatoryName: 'JULIO CESAR DE CASTRO ROCHA',
  signatoryRank: 'Capitão de Corveta',
  signatoryTitle: 'Encarregado da Divisão de Previsões Meteoceanográficas',
  superintendencia: 'CH-10',
  divisao: 'CH-12',
  responsavel: 'CH-12.2'
};

const SMM_SGQ_INDICADORES_OFICIAIS = [
  {
    key: 'IAAMT',
    nome: 'Indicador de Acertos dos Avisos de Mau Tempo',
    sigla: 'IAAMT',
    fileSlug: 'IAAMT',
    metaPct: 85,
    metaLabel: '≥ 85%',
    tipo: 'ACERTO',
    chartTitle: '',
    legendPos: 'bottom',
    seriesLabels: ['CORRETO + ACEITÁVEL', 'INCORRETO'],
    trimLabelStyle: '4TRIM'
  },
  {
    key: 'IAMET24',
    nome: 'Indicador do Grau de Acerto METEOROMARINHA – 24 Horas',
    sigla: 'IAMET',
    fileSlug: 'IAMET24',
    metaPct: 95,
    metaLabel: '≥ 95%',
    tipo: 'ACERTO',
    chartTitle: '',
    legendPos: 'right',
    seriesLabels: ['Correto + Aceitável', 'Incorreto'],
    trimLabelStyle: '4TRI'
  },
  {
    key: 'IAMET48',
    nome: 'Indicador do Grau de Acerto do Meteoromarinha – 48 Horas',
    sigla: 'IAMET48H',
    fileSlug: 'IAMET48',
    metaPct: 95,
    metaLabel: '≥ 95%',
    tipo: 'ACERTO',
    chartTitle: '',
    legendPos: 'right',
    seriesLabels: ['Correto + Aceitável', 'Incorreto'],
    trimLabelStyle: '4TRI'
  },
  {
    key: 'ITRMET_INMARSAT',
    nome: 'Indicador de Transmissão do METEOROMARINHA via INMARSAT',
    sigla: 'ITRMET- INMARSAT',
    fileSlug: 'ITRMET-INMARSAT',
    metaPct: 95,
    metaLabel: '≥ 95%',
    tipo: 'TRANSMISSAO',
    chartTitle: 'ITRMET-INMARSAT',
    legendPos: 'right',
    seriesLabels: ['NORMAL (N)', 'ATRASADO (A)', 'NÃO ENVIADO (X)'],
    trimLabelStyle: '4TRIM'
  },
  {
    key: 'ITRMET_IRIDIUM',
    nome: 'Indicador de Transmissão do METEOROMARINHA via IRIDIUM',
    sigla: 'ITRMET- IRIDIUM',
    fileSlug: 'ITRMET-IRIDIUM',
    metaPct: 95,
    metaLabel: '≥ 95%',
    tipo: 'TRANSMISSAO',
    chartTitle: 'ITRMET-IRIDIUM',
    legendPos: 'right',
    seriesLabels: ['NORMAL (N)', 'ATRASADO (A)', 'NÃO ENVIADO (X)'],
    trimLabelStyle: '4TRIM'
  },
  {
    key: 'ITRMET_RECIM',
    nome: 'Indicador de Transmissão do METEOROMARINHA via RECIM',
    sigla: 'ITRMET- RECIM',
    fileSlug: 'ITRMET-RECIM',
    metaPct: 95,
    metaLabel: '≥ 95%',
    tipo: 'TRANSMISSAO',
    chartTitle: 'ITRMET-RECIM',
    legendPos: 'right',
    seriesLabels: ['NORMAL (N)', 'ATRASADO (A)', 'NÃO ENVIADO (X)'],
    trimLabelStyle: '4TRIM'
  },
  {
    key: 'IATEND',
    nome: 'Indicador de Atendimento ao Cliente e Satisfação (CH-12.2)',
    sigla: 'IATEND',
    fileSlug: 'IATEND',
    metaPct: 95,
    metaLabel: '≥ 95%',
    tipo: 'ATENDIMENTO',
    chartTitle: 'IATEND — ATENDIMENTO AO CLIENTE',
    legendPos: 'bottom',
    seriesLabels: ['NO PRAZO (≤ 2 d.u.)', 'SATISFAÇÃO (≥ 4 ★)'],
    trimLabelStyle: '4TRIM'
  }
];

let subMouraModalCanal = 'INMARSAT';
let subMouraModalAno = new Date().getFullYear();
let subMouraModalMes = new Date().getMonth() + 1;
let subMouraEditingDayIso = '';
let sgqIdModalCiclo = null;
let sgqIdModalTri = null;
let smmSyncLivroTimerId = null;
let _subMouraBookCache = { sig: '', data: null };

const SMM_SUBMOURA_ZOOM_KEY = 'smm_submoura_font_scale_v54';
const SMM_FEID_DEFAULTS_V54 = {
  feidRef: 'FEID 12-01/2024',
  IAAMT: 85,
  IAMET24: 95,
  IAMET48: 95,
  ITRMET: 95,
  IATEND: 95
};

function obterZoomSubMouraV54() {
  try {
    const n = Number(localStorage.getItem(SMM_SUBMOURA_ZOOM_KEY));
    if (Number.isFinite(n) && n >= 85 && n <= 160) return Math.round(n);
  } catch (_) {}
  return 100;
}

function aplicarZoomPreviaFichaIdV54() {
  const pct = obterZoomSubMouraV54();
  const lbl = document.getElementById('sgqIdZoomPctLblV54');
  if (lbl) lbl.textContent = `${pct}%`;
  const page = document.querySelector('#sgqIdPreviewBody .sgq-id-print-page');
  if (page) page.style.zoom = (pct / 100).toFixed(2);
}

function definirZoomSubMouraV54(pct) {
  const clamped = Math.max(85, Math.min(160, Math.round(Number(pct) || 100)));
  try { localStorage.setItem(SMM_SUBMOURA_ZOOM_KEY, String(clamped)); } catch (_) {}
  if (document.getElementById('subMouraSheetsBackdrop')?.classList.contains('open')) {
    renderizarModalPlanilhasSubMoura();
  }
  if (document.getElementById('sgqIdPreviewBackdrop')?.classList.contains('open')) {
    aplicarZoomPreviaFichaIdV54();
  }
  return clamped;
}

function ajustarZoomSubMouraV54(delta) {
  return definirZoomSubMouraV54(obterZoomSubMouraV54() + Number(delta || 0));
}

function _normPctMetaV54(v, fallback) {
  const raw = String(v ?? '').replace(',', '.').replace(/[^\d.]/g, '');
  const n = Number(raw);
  return (raw !== '' && Number.isFinite(n) && n >= 1 && n <= 100) ? Math.round(n * 10) / 10 : fallback;
}

function obterMetasFeidSMM() {
  const raw = (typeof sectionData !== 'undefined' && sectionData?.sgqFeidConfig && typeof sectionData.sgqFeidConfig === 'object')
    ? sectionData.sgqFeidConfig : {};
  return {
    feidRef: String(raw.feidRef || SMM_FEID_DEFAULTS_V54.feidRef).trim() || SMM_FEID_DEFAULTS_V54.feidRef,
    IAAMT: _normPctMetaV54(raw.IAAMT, SMM_FEID_DEFAULTS_V54.IAAMT),
    IAMET24: _normPctMetaV54(raw.IAMET24, SMM_FEID_DEFAULTS_V54.IAMET24),
    IAMET48: _normPctMetaV54(raw.IAMET48, SMM_FEID_DEFAULTS_V54.IAMET48),
    ITRMET: _normPctMetaV54(raw.ITRMET, SMM_FEID_DEFAULTS_V54.ITRMET),
    IATEND: _normPctMetaV54(raw.IATEND, SMM_FEID_DEFAULTS_V54.IATEND)
  };
}

function obterIndicadorOficialComMetaSMM(indKey) {
  const base = SMM_SGQ_INDICADORES_OFICIAIS.find(x => x.key === indKey) || SMM_SGQ_INDICADORES_OFICIAIS[0];
  const cfg = obterMetasFeidSMM();
  let metaPct = base.metaPct;
  if (base.key === 'IAAMT') metaPct = cfg.IAAMT;
  else if (base.key === 'IAMET24') metaPct = cfg.IAMET24;
  else if (base.key === 'IAMET48') metaPct = cfg.IAMET48;
  else if (base.key.startsWith('ITRMET_')) metaPct = cfg.ITRMET;
  else if (base.key === 'IATEND') metaPct = cfg.IATEND;
  const metaTxt = Number.isInteger(metaPct) ? String(metaPct) : String(metaPct).replace('.', ',');
  return {
    ...base,
    metaPct,
    metaLabel: `≥ ${metaTxt}%`,
    feidRef: cfg.feidRef
  };
}

async function salvarMetasFeidSMM(patch = {}) {
  if (typeof sectionData === 'undefined' || !sectionData) return obterMetasFeidSMM();
  const cur = obterMetasFeidSMM();
  const next = {
    feidRef: String(patch.feidRef !== undefined ? patch.feidRef : cur.feidRef).trim() || SMM_FEID_DEFAULTS_V54.feidRef,
    IAAMT: _normPctMetaV54(patch.IAAMT !== undefined ? patch.IAAMT : cur.IAAMT, cur.IAAMT),
    IAMET24: _normPctMetaV54(patch.IAMET24 !== undefined ? patch.IAMET24 : cur.IAMET24, cur.IAMET24),
    IAMET48: _normPctMetaV54(patch.IAMET48 !== undefined ? patch.IAMET48 : cur.IAMET48, cur.IAMET48),
    ITRMET: _normPctMetaV54(patch.ITRMET !== undefined ? patch.ITRMET : cur.ITRMET, cur.ITRMET),
    IATEND: _normPctMetaV54(patch.IATEND !== undefined ? patch.IATEND : cur.IATEND, cur.IATEND)
  };
  sectionData.sgqFeidConfig = next;
  if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem().catch(() => {});
  if (typeof renderizarGraficosSgq === 'function') renderizarGraficosSgq();
  if (typeof renderizarPainelComando === 'function') renderizarPainelComando();
  if (typeof renderizarCentralApresentacaoSgqSubMoura === 'function') renderizarCentralApresentacaoSgqSubMoura();
  if (typeof renderizarSeletorArquivosCompV48 === 'function') {
    renderizarSeletorArquivosCompV48('AVISOS');
    renderizarSeletorArquivosCompV48('METEOROMARINHA');
  }
  if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('sgq');
  return next;
}

// -----------------------------------------------------------------------------
// 1. INTEGRAÇÃO DIÁRIA DA ABA TRANSMISSÕES (LOTES DE AVISOS & HISTÓRICO)
// -----------------------------------------------------------------------------
function normalizarLoteAvisoTxObj(lote = {}) {
  return {
    id: lote.id || ('avtx_' + Date.now() + '_' + Math.floor(Math.random() * 999)),
    nr: String(lote.nr || '').trim(),
    snHora: String(lote.snHora || '').trim(),
    snTrm: String(lote.snTrm || '').trim(),
    snId: String(lote.snId || '').trim(),
    snEgc: String(lote.snEgc || '').trim(),
    irHora: String(lote.irHora || '').trim(),
    irTrm: String(lote.irTrm || '').trim(),
    irId: String(lote.irId || '').trim(),
    irKb: String(lote.irKb || '').trim()
  };
}

function sincronizarTextoAvisosComLotesTx() {
  if (!state?.txMeta) return;
  const list = Array.isArray(state.txMeta.avisosTxList) ? state.txMeta.avisosTxList : [];
  const nums = list.map(l => String(l.nr || '').trim()).filter(v => v && !/^NIL\.?$/i.test(v));
  if (nums.length) {
    const joined = nums.join(' ; ');
    state.txMeta.avisos = joined;
    state.avisosEmitidos = joined;
    const el = typeof document !== 'undefined' ? document.getElementById('txMetaAvisos') : null;
    if (el && document.activeElement !== el) el.value = joined;
  }
}

function adicionarLoteAvisoTxSubMoura() {
  if (!state?.txMeta) state.txMeta = {};
  if (!Array.isArray(state.txMeta.avisosTxList)) state.txMeta.avisosTxList = [];
  const z = typeof formatTimeZulu === 'function' ? formatTimeZulu(new Date()).replace('Z', '') : '';
  const txtAvisos = String(state.txMeta.avisos || state.avisosEmitidos || '').trim();
  const nrSug = (!txtAvisos || /^NIL\.?$/i.test(txtAvisos)) ? '' : (state.txMeta.avisosTxList.length === 0 ? txtAvisos : '');
  state.txMeta.avisosTxList.push(normalizarLoteAvisoTxObj({
    nr: nrSug,
    snHora: z,
    snTrm: z,
    irHora: z,
    irTrm: z
  }));
  sincronizarTextoAvisosComLotesTx();
  if (typeof salvarEstado === 'function') salvarEstado();
  registrarDiaAtualNoLivroSubMoura();
  renderizarLotesAvisosTransmissoes();
}

function marcarAvisosNilDiaTxSubMoura() {
  if (!state?.txMeta) state.txMeta = {};
  state.txMeta.avisosTxList = [];
  state.txMeta.avisos = 'NIL.';
  state.avisosEmitidos = '';
  const el = typeof document !== 'undefined' ? document.getElementById('txMetaAvisos') : null;
  if (el) el.value = 'NIL.';
  if (typeof salvarEstado === 'function') salvarEstado();
  registrarDiaAtualNoLivroSubMoura();
  renderizarLotesAvisosTransmissoes();
  if (typeof mostrarToast === 'function') mostrarToast('⚠️ Avisos do dia marcados como NIL.');
}

function atualizarLoteAvisoTxSubMoura(idx, field, val) {
  const list = state?.txMeta?.avisosTxList;
  if (!Array.isArray(list) || !list[idx]) return;
  list[idx][field] = String(val || '');
  if (field === 'nr') sincronizarTextoAvisosComLotesTx();
  if (typeof salvarEstado === 'function') salvarEstado();
  registrarDiaAtualNoLivroSubMoura();
}

function removerLoteAvisoTxSubMoura(idx) {
  const list = state?.txMeta?.avisosTxList;
  if (!Array.isArray(list)) return;
  list.splice(idx, 1);
  if (!list.length) {
    state.txMeta.avisos = 'NIL.';
    state.avisosEmitidos = '';
    const el = typeof document !== 'undefined' ? document.getElementById('txMetaAvisos') : null;
    if (el) el.value = 'NIL.';
  } else {
    sincronizarTextoAvisosComLotesTx();
  }
  if (typeof salvarEstado === 'function') salvarEstado();
  registrarDiaAtualNoLivroSubMoura();
  renderizarLotesAvisosTransmissoes();
}

function renderizarLotesAvisosTransmissoes() {
  if (typeof document === 'undefined') return;
  const wrap = document.getElementById('txAvisosSubMouraList');
  if (!wrap) return;
  const list = Array.isArray(state?.txMeta?.avisosTxList) ? state.txMeta.avisosTxList : [];
  if (!list.length) {
    wrap.innerHTML = `<div style="font-size:0.67rem;color:var(--text-muted);line-height:1.3;">Use <b>+ Lote SN/IR</b> para registrar hora/ID dos Avisos direto nas planilhas SafetyNET e Iridium.</div>`;
    return;
  }
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  wrap.innerHTML = list.map((l, idx) => `
    <div class="tx-av-lote-card">
      <div class="tx-av-lote-row">
        <strong style="font-size:0.68rem;color:#bef264;">Lote #${idx + 1}</strong>
        <input class="sf-in" style="width:94px;" type="text" value="${esc(l.nr)}" placeholder="Nº Avisos (865)" oninput="atualizarLoteAvisoTxSubMoura(${idx},'nr',this.value)" />
        <button type="button" class="btn btn-xs btn-ghost" style="margin-left:auto;padding:1px 5px;" onclick="removerLoteAvisoTxSubMoura(${idx})" title="Remover lote">✕</button>
      </div>
      <div class="tx-av-lote-row">
        <span style="font-size:0.64rem;font-weight:800;color:var(--accent);min-width:24px;">SN</span>
        <input class="sf-in" style="width:46px;text-align:center;" type="text" value="${esc(l.snHora)}" placeholder="INS Z" oninput="atualizarLoteAvisoTxSubMoura(${idx},'snHora',this.value)" />
        <input class="sf-in" style="width:46px;text-align:center;" type="text" value="${esc(l.snTrm)}" placeholder="TRM Z" oninput="atualizarLoteAvisoTxSubMoura(${idx},'snTrm',this.value)" />
        <input class="sf-in" style="flex:1 1 70px;" type="text" value="${esc(l.snId)}" placeholder="Ref SN" oninput="atualizarLoteAvisoTxSubMoura(${idx},'snId',this.value)" />
        <input class="sf-in" style="width:54px;text-align:center;" type="text" value="${esc(l.snEgc)}" placeholder="EGC" oninput="atualizarLoteAvisoTxSubMoura(${idx},'snEgc',this.value)" />
      </div>
      <div class="tx-av-lote-row">
        <span style="font-size:0.64rem;font-weight:800;color:#c084fc;min-width:24px;">IR</span>
        <input class="sf-in" style="width:46px;text-align:center;" type="text" value="${esc(l.irHora)}" placeholder="INS Z" oninput="atualizarLoteAvisoTxSubMoura(${idx},'irHora',this.value)" />
        <input class="sf-in" style="width:46px;text-align:center;" type="text" value="${esc(l.irTrm)}" placeholder="TRM Z" oninput="atualizarLoteAvisoTxSubMoura(${idx},'irTrm',this.value)" />
        <input class="sf-in" style="flex:1 1 70px;" type="text" value="${esc(l.irId)}" placeholder="Ref Iridium" oninput="atualizarLoteAvisoTxSubMoura(${idx},'irId',this.value)" />
        <input class="sf-in" style="width:48px;text-align:right;" type="text" value="${esc(l.irKb)}" placeholder="KB" oninput="atualizarLoteAvisoTxSubMoura(${idx},'irKb',this.value)" />
      </div>
    </div>`).join('');
}

function registrarDiaAtualNoLivroSubMoura() {
  if (typeof state === 'undefined' || !state) return;
  const dt = String(state.txDate || state.serviceDate || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
  if (smmSyncLivroTimerId) clearTimeout(smmSyncLivroTimerId);
  smmSyncLivroTimerId = setTimeout(() => {
    smmSyncLivroTimerId = null;
    try {
      const map = typeof carregarMapaHistorico === 'function' ? carregarMapaHistorico() : {};
      const prev = map[dt] && typeof map[dt] === 'object' ? map[dt] : {};
      map[dt] = {
        ...prev,
        savedAt: new Date().toISOString(),
        serviceDate: prev.serviceDate || dt,
        txDate: dt,
        avisosEmitidos: state.avisosEmitidos || '',
        txMeta: JSON.parse(JSON.stringify(state.txMeta || {}))
      };
      if (typeof salvarMapaHistoricoLocalSMM === 'function') {
        salvarMapaHistoricoLocalSMM(map);
      } else if (typeof HISTORY_KEY !== 'undefined' && typeof localStorage !== 'undefined') {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(map));
      }
      _subMouraBookCache.sig = '';
      if (typeof agendarPushCloudSync === 'function') agendarPushCloudSync();
    } catch (e) {}
  }, 420);
}

// -----------------------------------------------------------------------------
// 2. CONSOLIDAÇÃO DO LIVRO DIÁRIO + REGRA OFICIAL DE ITRMET
// -----------------------------------------------------------------------------
function converterTxMetaParaRegistroDiaSMM(txMeta, avisosStr = '') {
  const m = (txMeta && typeof txMeta === 'object') ? txMeta : {};
  let s07 = m.safety0730Data;
  let s19 = m.safety1930Data;
  if ((!s07 || (!s07.snHora && !s07.irHora && !s07.snId && !s07.irId)) && m.safety0730 && typeof parseLegadoSafetyTexto === 'function') {
    s07 = { snTrm: '', snEgc: '', irTrm: '', ...parseLegadoSafetyTexto(m.safety0730) };
  }
  if ((!s19 || (!s19.snHora && !s19.irHora && !s19.snId && !s19.irId)) && m.safety1930 && typeof parseLegadoSafetyTexto === 'function') {
    s19 = { snTrm: '', snEgc: '', irTrm: '', ...parseLegadoSafetyTexto(m.safety1930) };
  }
  s07 = s07 || {};
  s19 = s19 || {};

  const out = {};
  const arrSn07 = [s07.snHora || '', s07.snTrm || (s07.snHora || s07.snId ? '07:30' : ''), s07.snId || '', s07.snEgc || ''];
  const arrSn19 = [s19.snHora || '', s19.snTrm || (s19.snHora || s19.snId ? '19:30' : ''), s19.snId || '', s19.snEgc || ''];
  const arrIr07 = [s07.irHora || '', s07.irTrm || (s07.irHora || s07.irId ? '07:30' : ''), s07.irId || '', s07.irKb || ''];
  const arrIr19 = [s19.irHora || '', s19.irTrm || (s19.irHora || s19.irId ? '19:30' : ''), s19.irId || '', s19.irKb || ''];
  if (arrSn07.some(Boolean)) out.sn07 = arrSn07;
  if (arrSn19.some(Boolean)) out.sn19 = arrSn19;
  if (arrIr07.some(Boolean)) out.ir07 = arrIr07;
  if (arrIr19.some(Boolean)) out.ir19 = arrIr19;
  if (m.met12 || m.met18 || m.met00) {
    out.recim = {
      m12: String(m.met12 || '').trim(),
      m18: String(m.met18 || '').trim(),
      m00: String(m.met00 || '').trim()
    };
  }
  const avList = Array.isArray(m.avisosTxList) ? m.avisosTxList : [];
  if (avList.length) {
    out.av = avList.map(l => ({
      nr: String(l.nr || '').trim(),
      sn: [l.snHora || '', l.snTrm || '', l.snId || '', l.snEgc || ''],
      ir: [l.irHora || '', l.irTrm || '', l.irId || '', l.irKb || '']
    }));
  } else {
    const rawAv = String(m.avisos || avisosStr || '').trim();
    if (rawAv && !/^NIL\.?$/i.test(rawAv)) {
      out.av = [{ nr: rawAv }];
    } else if (/^NIL\.?$/i.test(rawAv)) {
      out.nil = 1;
    }
  }
  const dr = (m.delayReasons && typeof m.delayReasons === 'object') ? m.delayReasons : {};
  const reasons = {};
  if (dr.sn0730?.motivo) reasons.sn07 = String(dr.sn0730.motivo).trim();
  if (dr.sn1930?.motivo) reasons.sn19 = String(dr.sn1930.motivo).trim();
  if (dr.ir0730?.motivo) reasons.ir07 = String(dr.ir0730.motivo).trim();
  if (dr.ir1930?.motivo) reasons.ir19 = String(dr.ir1930.motivo).trim();
  const joinRecimReason = (kSmm, kRad) => {
    const parts = [];
    if (dr[kSmm]?.motivo) parts.push(`[SMM] ${String(dr[kSmm].motivo).trim()}`);
    if (dr[kRad]?.motivo) parts.push(`[Rádio] ${String(dr[kRad].motivo).trim()}`);
    return parts.join(' | ');
  };
  const r12 = joinRecimReason('met12', 'met12_radio');
  const r18 = joinRecimReason('met18', 'met18_radio');
  const r00 = joinRecimReason('met00', 'met00_radio');
  if (r12) reasons.recim12 = r12;
  if (r18) reasons.recim18 = r18;
  if (r00) reasons.recim00 = r00;
  if (Object.keys(reasons).length) out.reasons = reasons;
  return out;
}

function mesclarRegistroDiaSMM(base, patch) {
  const b = (base && typeof base === 'object') ? base : {};
  const p = (patch && typeof patch === 'object') ? patch : {};
  const res = { ...b };
  ['sn07', 'sn19', 'ir07', 'ir19'].forEach(k => {
    if (Array.isArray(p[k]) && p[k].some(Boolean)) {
      const prev = Array.isArray(b[k]) ? b[k] : ['', '', '', ''];
      res[k] = [0, 1, 2, 3].map(idx => (p[k][idx] ? p[k][idx] : (prev[idx] || '')));
    }
  });
  if (p.recim && (p.recim.m12 || p.recim.m18 || p.recim.m00)) {
    res.recim = {
      m12: p.recim.m12 || b.recim?.m12 || '',
      m18: p.recim.m18 || b.recim?.m18 || '',
      m00: p.recim.m00 || b.recim?.m00 || ''
    };
  }
  if (Array.isArray(p.av) && p.av.length) {
    res.av = p.av;
    delete res.nil;
  } else if (p.nil && !res.av) {
    res.nil = 1;
  }
  if (p.reasons && typeof p.reasons === 'object') {
    res.reasons = { ...(b.reasons || {}), ...p.reasons };
  }
  return res;
}

function obterLivroTransmissoesConsolidadoSMM(filtroAno = null) {
  const histVer = typeof _smmHistoryCacheVer === 'number'
    ? _smmHistoryCacheVer
    : ((typeof localStorage !== 'undefined' && typeof HISTORY_KEY !== 'undefined') ? (localStorage.getItem(HISTORY_KEY) || '').length : 0);
  const seedCount = (typeof SMM_SUBMOURA_TX_SEED === 'object' && SMM_SUBMOURA_TX_SEED) ? Object.keys(SMM_SUBMOURA_TX_SEED).length : 0;
  const secBook = (typeof sectionData === 'object' && sectionData?.txHistoryBook && typeof sectionData.txHistoryBook === 'object') ? sectionData.txHistoryBook : {};
  const secBookSig = `${Object.keys(secBook).length}|${sectionData?.txHistoryBookUpdatedAt || ''}`;
  const sig = `${seedCount}|${histVer}|${secBookSig}|${state?.txDate || ''}|${state?.avisosEmitidos || ''}|${JSON.stringify(state?.txMeta || {})}`;

  let fullBook = (_subMouraBookCache && _subMouraBookCache.sig === sig && _subMouraBookCache.data) ? _subMouraBookCache.data : null;
  if (!fullBook) {
    fullBook = {};

    // 1) Base histórica oficial 2025/2026 (pasta de svç sub moura)
    if (typeof SMM_SUBMOURA_TX_SEED === 'object' && SMM_SUBMOURA_TX_SEED) {
      Object.keys(SMM_SUBMOURA_TX_SEED).forEach(dt => {
        fullBook[dt] = { ...SMM_SUBMOURA_TX_SEED[dt] };
      });
    }

    // 1B) Planilhas importadas / sincronizadas na nuvem da Seção (sectionData.txHistoryBook)
    Object.keys(secBook).forEach(dt => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
      const imp = secBook[dt];
      if (!imp || typeof imp !== 'object') return;
      const ovCh = imp._overwriteChannels || {};
      const cur = fullBook[dt] ? { ...fullBook[dt] } : {};
      if (ovCh.INMARSAT) {
        if (Array.isArray(imp.sn07)) cur.sn07 = [...imp.sn07]; else delete cur.sn07;
        if (Array.isArray(imp.sn19)) cur.sn19 = [...imp.sn19]; else delete cur.sn19;
      }
      if (ovCh.IRIDIUM) {
        if (Array.isArray(imp.ir07)) cur.ir07 = [...imp.ir07]; else delete cur.ir07;
        if (Array.isArray(imp.ir19)) cur.ir19 = [...imp.ir19]; else delete cur.ir19;
      }
      fullBook[dt] = mesclarRegistroDiaSMM(cur, imp);
      if (ovCh.INMARSAT || ovCh.IRIDIUM) {
        if (Array.isArray(imp.av) && imp.av.length) fullBook[dt].av = imp.av;
        else if (imp.nil) { delete fullBook[dt].av; fullBook[dt].nil = 1; }
      }
    });

    // 2) Histórico diário consolidado (localStorage + Supabase permanent room)
    const histMap = typeof carregarMapaHistorico === 'function' ? carregarMapaHistorico() : {};
    Object.keys(histMap).forEach(dt => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
      const snap = histMap[dt];
      if (!snap || typeof snap !== 'object') return;
      const conv = converterTxMetaParaRegistroDiaSMM(snap.txMeta, snap.avisosEmitidos);
      if (Object.keys(conv).length) {
        fullBook[dt] = mesclarRegistroDiaSMM(fullBook[dt], conv);
      }
    });

    // 3) Dia ativo atual em state.txMeta
    if (typeof state !== 'undefined' && state?.txMeta) {
      const dtCur = String(state.txDate || state.serviceDate || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(dtCur)) {
        const convCur = converterTxMetaParaRegistroDiaSMM(state.txMeta, state.avisosEmitidos);
        if (Object.keys(convCur).length) {
          fullBook[dtCur] = mesclarRegistroDiaSMM(fullBook[dtCur], convCur);
        }
      }
    }

    // 4) Correções manuais explícitas feitas no modal da Planilha do Sub
    const overrides = (histMap.__subMouraOverrides && typeof histMap.__subMouraOverrides === 'object')
      ? histMap.__subMouraOverrides : {};
    Object.keys(overrides).forEach(dt => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
      const ov = overrides[dt];
      if (!ov || typeof ov !== 'object') return;
      fullBook[dt] = JSON.parse(JSON.stringify(ov));
    });

    _subMouraBookCache = { sig, data: fullBook };
  }

  if (!filtroAno) return fullBook;
  const targetPrefix = `${filtroAno}-`;
  const sub = {};
  Object.keys(fullBook).forEach(dt => {
    if (dt.startsWith(targetPrefix)) sub[dt] = fullBook[dt];
  });
  return sub;
}

function extrairMinutosHoraZSMM(rawTxt) {
  const s = String(rawTxt || '').trim();
  if (!s) return null;
  // Evita capturar parte de DDHHMMZ dentro de parênteses; prioriza padrão HH:MM
  const m = s.match(/(\d{1,2})\s*[:hH]\s*(\d{2})/);
  if (!m) return null;
  const hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (!Number.isFinite(hh) || !Number.isFinite(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

function classificarTransmissaoBoletimSMM(tipo, slot, reg) {
  if (tipo === 'inmarsat' || tipo === 'iridium') {
    const arr = Array.isArray(reg) ? reg : [];
    const ins = String(arr[0] || '').trim();
    const trm = String(arr[1] || '').trim();
    const ref = String(arr[2] || '').trim();
    if (!ins && !ref) return 'X'; // Não enviado

    let mIns = extrairMinutosHoraZSMM(ins);
    const mTrm = extrairMinutosHoraZSMM(trm);

    if (slot === '0730') {
      // Inserção na noite anterior (>= 18:00Z) para o boletim de 07:30Z é adiantamento = NORMAL
      if (mIns !== null && mIns >= 18 * 60) mIns -= 1440;
      const insAtrasou = mIns !== null && mIns > (7 * 60 + 25);
      const trmAtrasou = mTrm !== null && mTrm > (7 * 60 + 30);
      return (insAtrasou || trmAtrasou) ? 'A' : 'N';
    }
    const insAtrasou = mIns !== null && mIns > (19 * 60 + 25);
    const trmAtrasou = mTrm !== null && mTrm > (19 * 60 + 30);
    return (insAtrasou || trmAtrasou) ? 'A' : 'N';
  }

  if (tipo === 'recim') {
    const raw = String(reg || '').trim();
    if (!raw) return 'X';
    // Remove prefixo inicial "12 –", "18 –", "00 –" antes de ler os horários SMM e Rádio (DHG)
    const cleaned = raw.replace(/^(?:12|18|00)\s*[-–]\s*/i, '');
    const minsList = [];
    const rxHm = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g;
    let mmMatch;
    while ((mmMatch = rxHm.exec(cleaned)) !== null) {
      minsList.push(parseInt(mmMatch[1], 10) * 60 + parseInt(mmMatch[2], 10));
    }
    const rxDhg = /(?:^|[^0-9])(?:[OIPR])?\d{2}([01]\d|2[0-3])([0-5]\d)Z\b/gi;
    let dhgMatch;
    while ((dhgMatch = rxDhg.exec(cleaned)) !== null) {
      minsList.push(parseInt(dhgMatch[1], 10) * 60 + parseInt(dhgMatch[2], 10));
    }
    if (!minsList.length) {
      const mFallback = extrairMinutosHoraZSMM(raw);
      if (mFallback === null) return 'X';
      minsList.push(mFallback);
    }
    if (slot === '12') return minsList.some(m => m > (17 * 60 + 30)) ? 'A' : 'N';
    if (slot === '18') return minsList.some(m => m > (23 * 60 + 30)) ? 'A' : 'N';
    // PORT 00 (limite 05:30Z; envio entre 18:00Z e 23:59Z da noite anterior = no prazo)
    return minsList.some(mRaw => {
      const m = mRaw >= 18 * 60 ? mRaw - 1440 : mRaw;
      return m > (5 * 60 + 30);
    }) ? 'A' : 'N';
  }

  return 'X';
}

function listarDatasTrimestreSgqSMM(cicloAno, triNum, cutoffIso = null) {
  const y = Number(cicloAno);
  const t = Number(triNum);
  const meses = t === 1
    ? [[y - 1, 12], [y, 1], [y, 2]]
    : t === 2
      ? [[y, 3], [y, 4], [y, 5]]
      : t === 3
        ? [[y, 6], [y, 7], [y, 8]]
        : [[y, 9], [y, 10], [y, 11]];
  const dates = [];
  meses.forEach(([yy, mm]) => {
    const lastDay = new Date(yy, mm, 0).getDate();
    for (let d = 1; d <= lastDay; d++) {
      const iso = `${String(yy).padStart(4, '0')}-${String(mm).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (!cutoffIso || iso <= cutoffIso) dates.push(iso);
    }
  });
  return dates;
}

function calcularItrmetTrimestreSMM(canal, cicloAno, triNum, cutoffIso = null) {
  const hojeIso = cutoffIso || (typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10));
  const dates = listarDatasTrimestreSgqSMM(cicloAno, triNum, hojeIso);
  if (!dates.length) {
    return { normalPct: null, atrasadoPct: null, naoEnviadoPct: null, counts: { n: 0, a: 0, x: 0, total: 0 }, source: 'SEM_DADOS' };
  }
  const livro = obterLivroTransmissoesConsolidadoSMM(null);
  let n = 0, a = 0, x = 0;
  let hasAnyNonEmpty = false;

  dates.forEach(iso => {
    const rec = livro[iso] || {};
    if (canal === 'INMARSAT') {
      const c07 = classificarTransmissaoBoletimSMM('inmarsat', '0730', rec.sn07);
      const c19 = classificarTransmissaoBoletimSMM('inmarsat', '1930', rec.sn19);
      if (c07 !== 'X' || c19 !== 'X') hasAnyNonEmpty = true;
      [c07, c19].forEach(c => { if (c === 'N') n++; else if (c === 'A') a++; else x++; });
    } else if (canal === 'IRIDIUM') {
      const c07 = classificarTransmissaoBoletimSMM('iridium', '0730', rec.ir07);
      const c19 = classificarTransmissaoBoletimSMM('iridium', '1930', rec.ir19);
      if (c07 !== 'X' || c19 !== 'X') hasAnyNonEmpty = true;
      [c07, c19].forEach(c => { if (c === 'N') n++; else if (c === 'A') a++; else x++; });
    } else if (canal === 'RECIM') {
      const r = rec.recim || {};
      const c12 = classificarTransmissaoBoletimSMM('recim', '12', r.m12);
      const c18 = classificarTransmissaoBoletimSMM('recim', '18', r.m18);
      const c00 = classificarTransmissaoBoletimSMM('recim', '00', r.m00);
      if (c12 !== 'X' || c18 !== 'X' || c00 !== 'X') hasAnyNonEmpty = true;
      [c12, c18, c00].forEach(c => { if (c === 'N') n++; else if (c === 'A') a++; else x++; });
    }
  });

  if (!hasAnyNonEmpty) {
    return { normalPct: null, atrasadoPct: null, naoEnviadoPct: null, counts: { n: 0, a: 0, x: 0, total: 0 }, source: 'SEM_DADOS' };
  }
  const total = n + a + x;
  const r1 = v => Number(((v * 100) / total).toFixed(1));
  return {
    normalPct: r1(n),
    atrasadoPct: r1(a),
    naoEnviadoPct: r1(x),
    counts: { n, a, x, total },
    source: 'AUTOMATICO_LIVRO'
  };
}

// -----------------------------------------------------------------------------
// 3. EXPORTADORES NATIVOS .ODS E .XLSX DAS 2 PLANILHAS DO SUB MOURA
// -----------------------------------------------------------------------------
function escapeXmlOdfSMM(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function montarLinhasAbaMesSubMouraSMM(canal, ano, mes, livro) {
  const isIr = canal === 'IRIDIUM';
  const hdr = isIr
    ? ['DIA', 'HORA INS SISTEMA (FUSO ZULU)', 'HORA TRM IRIDIUM  (FUSO ZULU)', 'NR AVISOS TR', 'REFERENCE NUMBER (#)', 'TAMANHO (Kb)']
    : ['DIA', 'HORA INS SISTEMA (FUSO ZULU)', 'HORA TRM INMARSAT  (FUSO ZULU)', 'NR AVISOS TR', 'REFERENCE NUMBER', 'EGC ID'];
  const rows = [{ cells: hdr, isHeader: true }];
  const lastDay = new Date(ano, mes, 0).getDate();
  const yy2 = String(ano).slice(-2);
  const mm2 = String(mes).padStart(2, '0');
  const todayIso = typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10);

  for (let d = 1; d <= lastDay; d++) {
    const dd2 = String(d).padStart(2, '0');
    const iso = `${ano}-${mm2}-${dd2}`;
    const rec = livro[iso] || {};
    const slot07 = (isIr ? rec.ir07 : rec.sn07) || ['', '', '', ''];
    const slot19 = (isIr ? rec.ir19 : rec.sn19) || ['', '', '', ''];

    // Linha 1: 7:25
    const trm07Default = (slot07[0] || slot07[2] || iso <= todayIso) ? (slot07[1] || '07:30') : '';
    rows.push({
      iso,
      slotKind: '0730',
      cells: [`${d}/${mes}/${yy2} 7:25`, slot07[0] || '', trm07Default, '', slot07[2] || '', slot07[3] || ''],
      status: iso <= todayIso ? classificarTransmissaoBoletimSMM(isIr ? 'iridium' : 'inmarsat', '0730', slot07) : '',
      reason: String(rec?.reasons?.[isIr ? 'ir07' : 'sn07'] || '').trim()
    });

    // Linha 2: AVISOS (fundo verde-limão #9ACD32)
    const avList = Array.isArray(rec.av) ? rec.av : [];
    const avCells = [`${dd2}/${mm2}/${ano}  AVISOS`];
    if (avList.length > 0) {
      avList.forEach(av => {
        const sub = (isIr ? av.ir : av.sn) || ['', '', '', ''];
        const nrVal = av.nr || (iso <= todayIso && !sub.some(Boolean) ? 'NIL' : '');
        avCells.push(sub[0] || '', sub[1] || '', nrVal, sub[2] || '', sub[3] || '');
      });
    } else {
      avCells.push('', '', iso <= todayIso ? 'NIL' : '', '', '');
    }
    rows.push({ iso, slotKind: 'av', isAvisoRow: true, cells: avCells });

    // Linha 3: 19:25
    const trm19Default = (slot19[0] || slot19[2] || iso <= todayIso) ? (slot19[1] || '19:30') : '';
    rows.push({
      iso,
      slotKind: '1930',
      cells: [`${d}/${mes}/${yy2} 19:25`, slot19[0] || '', trm19Default, '', slot19[2] || '', slot19[3] || ''],
      status: iso <= todayIso ? classificarTransmissaoBoletimSMM(isIr ? 'iridium' : 'inmarsat', '1930', slot19) : '',
      reason: String(rec?.reasons?.[isIr ? 'ir19' : 'sn19'] || '').trim()
    });
  }
  return rows;
}

function montarDadosPlanilhaSubMouraAnoSMM(canal, ano = new Date().getFullYear(), opts = {}) {
  const y = Number(ano) || new Date().getFullYear();
  const livro = obterLivroTransmissoesConsolidadoSMM(null);
  const sheets = [];
  if (canal === 'IRIDIUM' && opts.include2025Tail && y === 2026) {
    [9, 10, 11, 12].forEach(m => {
      sheets.push({
        name: `${SMM_SUBMOURA_MESES_ABR[m - 1]}25`,
        rows: montarLinhasAbaMesSubMouraSMM(canal, 2025, m, livro)
      });
    });
  }
  for (let m = 1; m <= 12; m++) {
    const abName = canal === 'IRIDIUM'
      ? `${SMM_SUBMOURA_MESES_ABR[m - 1]}${String(y).slice(-2)}`
      : `${SMM_SUBMOURA_MESES_ABR[m - 1]}${y}`;
    sheets.push({
      name: abName,
      rows: montarLinhasAbaMesSubMouraSMM(canal, y, m, livro)
    });
  }
  return sheets;
}

function gerarBlobOdsNativoSMM(sheets, opts = {}) {
  if (typeof gerarBlobZip !== 'function') throw new Error('gerarBlobZip indisponível');
  const enc = new TextEncoder();
  const now = new Date();
  const canalLbl = opts.canal === 'IRIDIUM' ? 'SAFETYCAST / IRIDIUM' : 'SAFETYNET / INMARSAT';
  const anoLbl = opts.ano || new Date().getFullYear();
  const safeSheets = (Array.isArray(sheets) && sheets.length ? sheets : []).map((sh, i) => ({
    name: String(sh.name || `Aba_${i + 1}`).slice(0, 31),
    rows: Array.isArray(sh.rows) ? sh.rows : []
  }));

  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0">
  <office:styles/>
  <office:automatic-styles/>
  <office:master-styles><style:master-page style:name="Default" style:page-layout-name="pm1"/></office:master-styles>
</office:document-styles>`;

  const tablesXml = safeSheets.map(sh => {
    const colXml = [
      '<table:table-column table:style-name="coDate"/>',
      '<table:table-column table:style-name="coTime"/>',
      '<table:table-column table:style-name="coTime"/>',
      '<table:table-column table:style-name="coRef"/>',
      '<table:table-column table:style-name="coWide"/>',
      '<table:table-column table:style-name="coRef"/>',
      '<table:table-column table:style-name="coStat"/>'
    ].join('');
    let zebraIdx = 0;
    let cntN = 0, cntA = 0, cntX = 0;
    const titleCells = [`MARINHA DO BRASIL — CHM / SEÇÃO CH-12.2 • ${canalLbl} (${sh.name} / ${anoLbl})`, '', '', '', '', '', ''];
    const titleRowXml = `<table:table-row table:style-name="roTitle">${titleCells.map(v => v ? `<table:table-cell table:style-name="ceTitle" office:value-type="string"><text:p>${escapeXmlOdfSMM(v)}</text:p></table:table-cell>` : '<table:table-cell table:style-name="ceTitle"/>').join('')}</table:table-row>`;

    const rowsXml = sh.rows.map(rowObj => {
      const cells = Array.isArray(rowObj) ? rowObj.slice(0, 6) : (rowObj.cells ? rowObj.cells.slice(0, 6) : []);
      while (cells.length < 6) cells.push('');
      const isHdr = Boolean(rowObj.isHeader);
      const isAv = Boolean(rowObj.isAvisoRow);
      const stCode = isHdr ? 'ITRMET' : (rowObj.status || '');
      if (stCode === 'N') cntN++;
      else if (stCode === 'A') cntA++;
      else if (stCode === 'X') cntX++;
      cells.push(stCode);

      let rowStyle = isHdr ? 'ceHead' : (isAv ? 'ceAviso' : (zebraIdx++ % 2 === 1 ? 'ceZebra' : 'ceNorm'));
      const cellsXml = cells.map((val, cIdx) => {
        const vStr = String(val ?? '');
        let stName = rowStyle;
        if (cIdx === 6 && !isHdr) {
          if (vStr === 'N') stName = 'ceStatOk';
          else if (vStr === 'A') stName = 'ceStatWarn';
          else if (vStr === 'X') stName = 'ceStatErr';
        }
        if (!vStr) return `<table:table-cell table:style-name="${stName}"/>`;
        return `<table:table-cell table:style-name="${stName}" office:value-type="string"><text:p>${escapeXmlOdfSMM(vStr)}</text:p></table:table-cell>`;
      }).join('');
      return `<table:table-row table:style-name="${isHdr ? 'roHead' : 'roNorm'}">${cellsXml}</table:table-row>`;
    }).join('');

    const sumCells = [`RESUMO ${sh.name}`, `Normal (N): ${cntN}`, `Atrasado (A): ${cntA}`, `Não Transmitido (X): ${cntX}`, '', '', `Total: ${cntN + cntA + cntX}`];
    const sumRowXml = `<table:table-row table:style-name="roNorm">${sumCells.map(v => v ? `<table:table-cell table:style-name="ceFoot" office:value-type="string"><text:p>${escapeXmlOdfSMM(v)}</text:p></table:table-cell>` : '<table:table-cell table:style-name="ceFoot"/>').join('')}</table:table-row>`;

    return `<table:table table:name="${escapeXmlOdfSMM(sh.name)}" table:style-name="ta1">${colXml}${titleRowXml}${rowsXml}${sumRowXml}</table:table>`;
  }).join('');

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">
  <office:automatic-styles>
    <style:style style:name="coDate" style:family="table-column"><style:table-column-properties style:column-width="4.4cm"/></style:style>
    <style:style style:name="coTime" style:family="table-column"><style:table-column-properties style:column-width="3.5cm"/></style:style>
    <style:style style:name="coRef" style:family="table-column"><style:table-column-properties style:column-width="3.4cm"/></style:style>
    <style:style style:name="coWide" style:family="table-column"><style:table-column-properties style:column-width="5.2cm"/></style:style>
    <style:style style:name="coStat" style:family="table-column"><style:table-column-properties style:column-width="2.4cm"/></style:style>
    <style:style style:name="roTitle" style:family="table-row"><style:table-row-properties style:row-height="0.72cm"/></style:style>
    <style:style style:name="roHead" style:family="table-row"><style:table-row-properties style:row-height="0.62cm"/></style:style>
    <style:style style:name="roNorm" style:family="table-row"><style:table-row-properties style:row-height="0.54cm"/></style:style>
    <style:style style:name="ta1" style:family="table"><style:table-properties table:display="true"/></style:style>
    <style:style style:name="ceTitle" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#0F294A" fo:border="0.06pt solid #0F294A" style:vertical-align="middle"/>
      <style:text-properties fo:color="#FFFFFF" fo:font-weight="bold" fo:font-size="10.5pt"/>
    </style:style>
    <style:style style:name="ceHead" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#1B365D" fo:border="0.06pt solid #0F294A" style:vertical-align="middle"/>
      <style:text-properties fo:color="#FFFFFF" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceNorm" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#FFFFFF" fo:border="0.06pt solid #CBD5E1" style:vertical-align="middle"/>
      <style:text-properties fo:color="#0F172A" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceZebra" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#F8FAFC" fo:border="0.06pt solid #CBD5E1" style:vertical-align="middle"/>
      <style:text-properties fo:color="#0F172A" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceAviso" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#D9F99D" fo:border="0.06pt solid #65A30D" style:vertical-align="middle"/>
      <style:text-properties fo:color="#1A2E05" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceStatOk" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#DCFCE7" fo:border="0.06pt solid #CBD5E1" style:vertical-align="middle"/>
      <style:text-properties fo:color="#166534" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceStatWarn" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#FEF3C7" fo:border="0.06pt solid #CBD5E1" style:vertical-align="middle"/>
      <style:text-properties fo:color="#92400E" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceStatErr" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#FEE2E2" fo:border="0.06pt solid #CBD5E1" style:vertical-align="middle"/>
      <style:text-properties fo:color="#991B1B" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceFoot" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#E2E8F0" fo:border="0.06pt solid #94A3B8" style:vertical-align="middle"/>
      <style:text-properties fo:color="#0F172A" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
  </office:automatic-styles>
  <office:body><office:spreadsheet>${tablesXml}</office:spreadsheet></office:body>
</office:document-content>`;

  const manifestEntries = [
    `<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.spreadsheet"/>`,
    `<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>`
  ];
  const metaXml = typeof gerarMetaXmlOdfSMM === 'function'
    ? gerarMetaXmlOdfSMM('Planilha Controle de Transmissao SMM')
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:meta/></office:document-meta>`;

  const entries = [
    { path: 'mimetype', bytes: enc.encode('application/vnd.oasis.opendocument.spreadsheet'), date: now },
    { path: 'content.xml', bytes: enc.encode(contentXml), date: now },
    { path: 'styles.xml', bytes: enc.encode(stylesXml), date: now },
    { path: 'meta.xml', bytes: enc.encode(metaXml), date: now },
    { path: 'META-INF/manifest.xml', bytes: enc.encode(`<?xml version="1.0" encoding="UTF-8"?>\n<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">\n  ${manifestEntries.join('\n  ')}\n</manifest:manifest>`), date: now }
  ];
  const zipBlob = gerarBlobZip(entries);
  return new Blob([zipBlob], { type: 'application/vnd.oasis.opendocument.spreadsheet' });
}

async function baixarPlanilhaSubMouraOds(canal, ano = new Date().getFullYear()) {
  try {
    if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
      await garantirSubMouraSeedCarregadoSMM();
    }
    const y = Number(ano) || new Date().getFullYear();
    const sheets = montarDadosPlanilhaSubMouraAnoSMM(canal, y, { include2025Tail: canal === 'IRIDIUM' && y === 2026 });
    const blob = gerarBlobOdsNativoSMM(sheets, { canal, ano: y });
    const nome = canal === 'IRIDIUM'
      ? `CONTROLE DE TRANSMISSAO SAFETYCAST-IRIDIUM_${y}.ods`
      : `CONTROLE DE TRANSMISSAO SAFETYNET ${y}.ods`;
    let ok = false;
    if (typeof baixarBlobGenerico === 'function') ok = baixarBlobGenerico(nome, blob);
    else {
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); } catch (e) {} try { URL.revokeObjectURL(u); } catch (e) {} }, 4000);
      ok = true;
    }
    if (ok && typeof mostrarToast === 'function') mostrarToast(`📗 Planilha ${nome} gerada com sucesso!`);
  } catch (err) {
    if (typeof mostrarToast === 'function') mostrarToast('❌ Erro ao gerar .ODS: ' + (err?.message || err));
  }
}

function colIndexToLetterV46(idx) {
  let n = idx + 1, s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function gerarBlobXlsxSubMouraEstilizadoV46(canal, ano, rawSheets) {
  if (typeof gerarBlobZip !== 'function') throw new Error('gerarBlobZip indisponível');
  const enc = new TextEncoder();
  const now = new Date();
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const canalLbl = canal === 'IRIDIUM' ? 'SAFETYCAST / IRIDIUM' : 'SAFETYNET / INMARSAT';
  const sheets = (Array.isArray(rawSheets) ? rawSheets : []).map((sh, i) => ({
    name: String(sh.name || `Aba_${i + 1}`).replace(/[\[\]\*\?\/\\:]/g, '_').slice(0, 31),
    rows: Array.isArray(sh.rows) ? sh.rows : []
  }));

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="7">
    <font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF1A2E05"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF166534"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF92400E"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF991B1B"/><name val="Calibri"/></font>
  </fonts>
  <fills count="10">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0F294A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1B365D"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD9F99D"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="9">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="6" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="7" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="8" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="9" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

  const sheetXmls = sheets.map(sh => {
    let xmlRows = '';
    const allMatrix = [];
    allMatrix.push({ style: 1, cells: [`MARINHA DO BRASIL — CHM / SEÇÃO CH-12.2 • ${canalLbl} (${sh.name} / ${ano})`, '', '', '', '', '', ''] });
    let z = 0, cntN = 0, cntA = 0, cntX = 0;
    sh.rows.forEach(r => {
      const cells = Array.isArray(r) ? r.slice(0, 6) : (r.cells ? r.cells.slice(0, 6) : []);
      while (cells.length < 6) cells.push('');
      const stCode = r.isHeader ? 'ITRMET' : (r.status || '');
      if (stCode === 'N') cntN++;
      else if (stCode === 'A') cntA++;
      else if (stCode === 'X') cntX++;
      cells.push(stCode);
      const stId = r.isHeader ? 2 : (r.isAvisoRow ? 4 : (z++ % 2 === 1 ? 3 : 0));
      allMatrix.push({ style: stId, isHeader: Boolean(r.isHeader), cells });
    });
    allMatrix.push({ style: 8, cells: [`RESUMO ${sh.name}`, `Normal (N): ${cntN}`, `Atrasado (A): ${cntA}`, `Não Transmitido (X): ${cntX}`, '', '', `Total: ${cntN + cntA + cntX}`] });

    allMatrix.forEach((rowObj, rIdx) => {
      const rNum = rIdx + 1;
      const ht = rIdx === 0 ? 24 : (rowObj.isHeader ? 21 : 17);
      let cXml = '';
      rowObj.cells.forEach((val, cIdx) => {
        const ref = `${colIndexToLetterV46(cIdx)}${rNum}`;
        const vStr = String(val ?? '');
        let sId = rowObj.style;
        if (cIdx === 6 && rIdx > 0 && !rowObj.isHeader && rIdx < allMatrix.length - 1) {
          if (vStr === 'N') sId = 5;
          else if (vStr === 'A') sId = 6;
          else if (vStr === 'X') sId = 7;
        }
        cXml += `<c r="${ref}" s="${sId}" t="inlineStr"><is><t>${esc(vStr)}</t></is></c>`;
      });
      xmlRows += `<row r="${rNum}" ht="${ht}" customHeight="1">${cXml}</row>`;
    });

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <cols>
    <col min="1" max="1" width="24" customWidth="1"/>
    <col min="2" max="3" width="18" customWidth="1"/>
    <col min="4" max="4" width="17" customWidth="1"/>
    <col min="5" max="5" width="28" customWidth="1"/>
    <col min="6" max="6" width="17" customWidth="1"/>
    <col min="7" max="7" width="13" customWidth="1"/>
  </cols>
  <sheetData>${xmlRows}</sheetData>
</worksheet>`;
  });

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>
</workbook>`;

  const entries = [
    { path: '[Content_Types].xml', bytes: enc.encode(contentTypes), date: now },
    { path: '_rels/.rels', bytes: enc.encode(rootRels), date: now },
    { path: 'xl/workbook.xml', bytes: enc.encode(workbookXml), date: now },
    { path: 'xl/_rels/workbook.xml.rels', bytes: enc.encode(wbRels), date: now },
    { path: 'xl/styles.xml', bytes: enc.encode(stylesXml), date: now },
    ...sheetXmls.map((xml, i) => ({ path: `xl/worksheets/sheet${i + 1}.xml`, bytes: enc.encode(xml), date: now }))
  ];
  const zipBlob = gerarBlobZip(entries);
  return new Blob([zipBlob], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

async function baixarPlanilhaSubMouraXlsx(canal, ano = new Date().getFullYear()) {
  try {
    if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
      await garantirSubMouraSeedCarregadoSMM();
    }
    const y = Number(ano) || new Date().getFullYear();
    const rawSheets = montarDadosPlanilhaSubMouraAnoSMM(canal, y, { include2025Tail: canal === 'IRIDIUM' && y === 2026 });
    const nome = canal === 'IRIDIUM'
      ? `CONTROLE DE TRANSMISSAO SAFETYCAST-IRIDIUM_${y}.xlsx`
      : `CONTROLE DE TRANSMISSAO SAFETYNET ${y}.xlsx`;
    const blob = gerarBlobXlsxSubMouraEstilizadoV46(canal, y, rawSheets);
    if (typeof baixarBlobGenerico === 'function') baixarBlobGenerico(nome, blob);
    else {
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); } catch (e) {} try { URL.revokeObjectURL(u); } catch (e) {} }, 4000);
    }
    if (typeof mostrarToast === 'function') mostrarToast(`📊 Planilha ${nome} exportada em .XLSX com formatação profissional!`);
  } catch (err) {
    if (typeof mostrarToast === 'function') mostrarToast('❌ Erro ao gerar .XLSX: ' + (err?.message || err));
  }
}

// -----------------------------------------------------------------------------
// 4. MODAL VISUALIZADOR / EDITOR DAS PLANILHAS DO SUB MOURA
// -----------------------------------------------------------------------------
function abrirModalPlanilhasSubMoura(canalPref = null, anoPref = null, mesPref = null) {
  if (canalPref) subMouraModalCanal = canalPref;
  const nowDt = typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10);
  const curDt = /^\d{4}-\d{2}/.test(nowDt) ? nowDt : String((typeof state !== 'undefined' && (state?.txDate || state?.serviceDate)) || '').slice(0, 10);
  if (anoPref) subMouraModalAno = Number(anoPref);
  else if (/^\d{4}-/.test(curDt)) subMouraModalAno = Number(curDt.slice(0, 4));
  if (mesPref) subMouraModalMes = Number(mesPref);
  else if (/^\d{4}-\d{2}/.test(curDt)) subMouraModalMes = Number(curDt.slice(5, 7));
  subMouraEditingDayIso = '';
  renderizarModalPlanilhasSubMoura(true);
  document.getElementById('subMouraSheetsBackdrop')?.classList.add('open');
  setTimeout(() => {
    document.getElementById('smSubMouraTodayRow')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, 90);
}

function salvarCelulaInlineSubMouraV45(iso, slotKind, colIdx, val) {
  const livro = obterLivroTransmissoesConsolidadoSMM(null);
  const rec = JSON.parse(JSON.stringify(livro[iso] || {}));
  const isIr = subMouraModalCanal === 'IRIDIUM';
  const v = String(val || '').trim();
  const cIdx = Number(colIdx);

  if (slotKind === '0730' || slotKind === '1930') {
    const key = isIr ? (slotKind === '0730' ? 'ir07' : 'ir19') : (slotKind === '0730' ? 'sn07' : 'sn19');
    const arr = Array.isArray(rec[key]) ? [...rec[key]] : ['', '', '', ''];
    while (arr.length < 4) arr.push('');
    const mapColToArr = { 1: 0, 2: 1, 4: 2, 5: 3 };
    if (mapColToArr[cIdx] !== undefined) {
      arr[mapColToArr[cIdx]] = v;
      rec[key] = arr;
    }
  } else if (slotKind === 'av') {
    if (!Array.isArray(rec.av) || !rec.av.length) rec.av = [{ nr: '', sn: ['', '', '', ''], ir: ['', '', '', ''] }];
    const av0 = rec.av[0];
    if (cIdx === 3) av0.nr = v;
    else {
      const chKey = isIr ? 'ir' : 'sn';
      const arr = Array.isArray(av0[chKey]) ? [...av0[chKey]] : ['', '', '', ''];
      while (arr.length < 4) arr.push('');
      const mapColToArr = { 1: 0, 2: 1, 4: 2, 5: 3 };
      if (mapColToArr[cIdx] !== undefined) arr[mapColToArr[cIdx]] = v;
      av0[chKey] = arr;
    }
  }
  rec.updatedAt = new Date().toISOString();

  const histMap = typeof carregarMapaHistorico === 'function' ? carregarMapaHistorico() : {};
  if (!histMap.__subMouraOverrides || typeof histMap.__subMouraOverrides !== 'object') {
    histMap.__subMouraOverrides = {};
  }
  histMap.__subMouraOverrides[iso] = rec;
  if (typeof salvarMapaHistoricoLocalSMM === 'function') salvarMapaHistoricoLocalSMM(histMap);
  else if (typeof HISTORY_KEY !== 'undefined') localStorage.setItem(HISTORY_KEY, JSON.stringify(histMap));
  _subMouraBookCache.sig = '';
  if (typeof agendarPushCloudSync === 'function') agendarPushCloudSync();
  renderizarModalPlanilhasSubMoura(false);
  if (typeof mostrarToast === 'function') mostrarToast(`💾 Célula de ${iso.split('-').reverse().join('/')} salva!`);
}

function editarDiaPlanilhaSubMoura(iso) {
  subMouraEditingDayIso = subMouraEditingDayIso === iso ? '' : iso;
  renderizarModalPlanilhasSubMoura();
}

function salvarEdicaoDiaPlanilhaSubMoura(iso) {
  const livro = obterLivroTransmissoesConsolidadoSMM(null);
  const rec = JSON.parse(JSON.stringify(livro[iso] || {}));
  const isIr = subMouraModalCanal === 'IRIDIUM';
  const k07 = isIr ? 'ir07' : 'sn07';
  const k19 = isIr ? 'ir19' : 'sn19';
  rec[k07] = [
    document.getElementById('smEdit07Ins')?.value.trim() || '',
    document.getElementById('smEdit07Trm')?.value.trim() || '',
    document.getElementById('smEdit07Ref')?.value.trim() || '',
    document.getElementById('smEdit07Ex')?.value.trim() || ''
  ];
  rec[k19] = [
    document.getElementById('smEdit19Ins')?.value.trim() || '',
    document.getElementById('smEdit19Trm')?.value.trim() || '',
    document.getElementById('smEdit19Ref')?.value.trim() || '',
    document.getElementById('smEdit19Ex')?.value.trim() || ''
  ];
  const r07 = document.getElementById('smEdit07Reason')?.value.trim() || '';
  const r19 = document.getElementById('smEdit19Reason')?.value.trim() || '';
  if (!rec.reasons || typeof rec.reasons !== 'object') rec.reasons = {};
  if (r07) rec.reasons[k07] = r07; else delete rec.reasons[k07];
  if (r19) rec.reasons[k19] = r19; else delete rec.reasons[k19];
  rec.updatedAt = new Date().toISOString();

  const histMap = typeof carregarMapaHistorico === 'function' ? carregarMapaHistorico() : {};
  if (!histMap.__subMouraOverrides || typeof histMap.__subMouraOverrides !== 'object') {
    histMap.__subMouraOverrides = {};
  }
  histMap.__subMouraOverrides[iso] = rec;
  if (typeof salvarMapaHistoricoLocalSMM === 'function') salvarMapaHistoricoLocalSMM(histMap);
  else if (typeof HISTORY_KEY !== 'undefined') localStorage.setItem(HISTORY_KEY, JSON.stringify(histMap));
  _subMouraBookCache.sig = '';
  if (typeof agendarPushCloudSync === 'function') agendarPushCloudSync();
  subMouraEditingDayIso = '';
  renderizarModalPlanilhasSubMoura();
  if (typeof secCmdInnerTab !== 'undefined' && secCmdInnerTab === 'apresentacao' && document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
    renderizarApresentacaoTrimestralComando();
  }
  if (typeof mostrarToast === 'function') mostrarToast(`💾 Registro de ${iso.split('-').reverse().join('/')} atualizado!`);
}

function renderizarModalPlanilhasSubMoura(scrollToToday = false) {
  const body = document.getElementById('subMouraSheetsBody');
  if (!body) return;
  const prevScrollTop = !scrollToToday ? (document.getElementById('smSubMouraTableScroll')?.scrollTop || 0) : 0;
  const todayIsoV45 = typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10);
  if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
    body.innerHTML = `<div class="empty-state" style="padding:26px;">⏳ Carregando histórico consolidado 2025–2026...</div>`;
    garantirSubMouraSeedCarregadoSMM().then(() => {
      if (document.getElementById('subMouraSheetsBackdrop')?.classList.contains('open')) {
        renderizarModalPlanilhasSubMoura();
      }
    });
    return;
  }
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  const livro = obterLivroTransmissoesConsolidadoSMM(null);
  const rows = montarLinhasAbaMesSubMouraSMM(subMouraModalCanal, subMouraModalAno, subMouraModalMes, livro);
  const years = Array.from(new Set([2025, 2026, 2027, new Date().getFullYear(), subMouraModalAno])).sort();

  let n = 0, a = 0, x = 0;
  rows.forEach(r => {
    if (!r.status) return;
    if (r.status === 'N') n++;
    else if (r.status === 'A') a++;
    else x++;
  });
  const tot = n + a + x;
  const pctN = tot ? ((n * 100) / tot).toFixed(1).replace('.', ',') : '—';

  const hdrCells = rows[0]?.cells || [];
  let editHtml = '';
  if (subMouraEditingDayIso) {
    const rec = livro[subMouraEditingDayIso] || {};
    const isIr = subMouraModalCanal === 'IRIDIUM';
    const d07 = (isIr ? rec.ir07 : rec.sn07) || ['', '', '', ''];
    const d19 = (isIr ? rec.ir19 : rec.sn19) || ['', '', '', ''];
    const r07 = rec?.reasons?.[isIr ? 'ir07' : 'sn07'] || '';
    const r19 = rec?.reasons?.[isIr ? 'ir19' : 'sn19'] || '';
    editHtml = `
      <div style="background:rgba(14,165,233,0.1);border:1px solid rgba(56,189,248,0.45);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:7px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:0.82rem;color:var(--accent);">✏️ Editar ${esc(subMouraEditingDayIso.split('-').reverse().join('/'))} (${esc(subMouraModalCanal)})</strong>
          <button type="button" class="btn btn-xs" onclick="subMouraEditingDayIso='';renderizarModalPlanilhasSubMoura()">Cancelar</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;">
          <div class="field"><label>07:25 INS Z</label><input id="smEdit07Ins" class="inline-input mono" value="${esc(d07[0] || '')}" placeholder="02:30" /></div>
          <div class="field"><label>07:30 TRM Z</label><input id="smEdit07Trm" class="inline-input mono" value="${esc(d07[1] || '')}" placeholder="07:30" /></div>
          <div class="field"><label>07:30 Ref #</label><input id="smEdit07Ref" class="inline-input mono" value="${esc(d07[2] || '')}" /></div>
          <div class="field"><label>${isIr ? '07:30 KB' : '07:30 EGC'}</label><input id="smEdit07Ex" class="inline-input mono" value="${esc(d07[3] || '')}" /></div>
          <div class="field"><label>Motivo 07:30 (A/X)</label><input id="smEdit07Reason" class="inline-input" value="${esc(r07)}" placeholder="Motivo do atraso ou não envio..." /></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;">
          <div class="field"><label>19:25 INS Z</label><input id="smEdit19Ins" class="inline-input mono" value="${esc(d19[0] || '')}" placeholder="16:20" /></div>
          <div class="field"><label>19:30 TRM Z</label><input id="smEdit19Trm" class="inline-input mono" value="${esc(d19[1] || '')}" placeholder="19:30" /></div>
          <div class="field"><label>19:30 Ref #</label><input id="smEdit19Ref" class="inline-input mono" value="${esc(d19[2] || '')}" /></div>
          <div class="field"><label>${isIr ? '19:30 KB' : '19:30 EGC'}</label><input id="smEdit19Ex" class="inline-input mono" value="${esc(d19[3] || '')}" /></div>
          <div class="field"><label>Motivo 19:30 (A/X)</label><input id="smEdit19Reason" class="inline-input" value="${esc(r19)}" placeholder="Motivo do atraso ou não envio..." /></div>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn btn-xs btn-success" onclick="salvarEdicaoDiaPlanilhaSubMoura('${subMouraEditingDayIso}')">💾 Salvar Alteração</button>
        </div>
      </div>`;
  }

  const axReasonsA = rows.filter(r => r.status === 'A').map(r => `${r.iso.split('-').reverse().join('/')} (${r.slotKind}): ${r.reason || 'Sem motivo lançado (use ✏️ p/ registrar)'}`);
  const axReasonsX = rows.filter(r => r.status === 'X').map(r => `${r.iso.split('-').reverse().join('/')} (${r.slotKind}): ${r.reason || 'Não enviado / aguardando justificativa'}`);
  let todayRowMarked = false;
  const trs = rows.slice(1).map(r => {
    const clsTr = r.isAvisoRow ? 'is-aviso-row' : (r.status === 'A' ? 'is-late-cell' : '');
    const isTodayMatch = r.iso === todayIsoV45 && !todayRowMarked;
    if (isTodayMatch) todayRowMarked = true;
    const trIdAttr = isTodayMatch ? 'id="smSubMouraTodayRow"' : '';
    const todayCls = r.iso === todayIsoV45 ? 'smm-today-row' : '';
    const motivoSlot = r.reason
      ? r.reason
      : (r.status === 'A' ? 'Atrasado — clique em ✏️ no dia para registrar/ver motivo' : (r.status === 'X' ? 'Não enviado — clique em ✏️ no dia para registrar motivo' : ''));
    const stTag = r.isAvisoRow
      ? '<span style="color:#365314;background:#d9f99d;padding:1px 5px;border-radius:4px;font-size:0.65rem;">AVISOS</span>'
      : (r.status === 'N' ? '<span class="badge badge-success smm-sub-legend-tip" style="font-size:0.62rem;" title="NORMAL (N) — transmitido no prazo oficial">N</span>'
        : (r.status === 'A' ? `<span class="badge badge-danger smm-sub-legend-tip" style="font-size:0.62rem;cursor:help;" data-reason="${esc(motivoSlot)}" title="${esc(motivoSlot)}">A</span>`
          : (r.status === 'X' ? `<span class="badge badge-warn smm-sub-legend-tip" style="font-size:0.62rem;cursor:help;" data-reason="${esc(motivoSlot)}" title="${esc(motivoSlot)}">X</span>` : '—')));
    const tds = [0, 1, 2, 3, 4, 5].map(idx => {
      const val = r.cells[idx] ?? '';
      const clsTd = (r.status === 'A' && idx === 1) ? 'status-a' : (r.status === 'X' && idx === 1 ? 'status-x' : '');
      const editable = idx > 0 && (r.isAvisoRow || idx !== 3);
      if (editable) {
        return `<td class="${clsTd}" style="padding:2px 3px;"><input class="sm-inline-cell" type="text" value="${esc(val)}" title="Edição direta — salva ao sair do campo" onchange="salvarCelulaInlineSubMouraV45('${r.iso}','${r.slotKind}',${idx},this.value)" /></td>`;
      }
      return `<td class="${clsTd}">${esc(val)}${isTodayMatch && idx === 0 ? ' <span class="badge badge-info" style="font-size:0.58rem;">HOJE</span>' : ''}</td>`;
    }).join('');
    const editBtn = r.slotKind === '0730'
      ? `<button type="button" class="btn btn-xs" style="padding:1px 5px;" onclick="editarDiaPlanilhaSubMoura('${r.iso}')" title="Abrir editor completo do dia">✏️</button>`
      : '';
    return `<tr ${trIdAttr} class="${clsTr} ${todayCls}">${tds}<td style="text-align:center;">${stTag}</td><td style="text-align:center;">${editBtn}</td></tr>`;
  }).join('');

  const zoomPctV54 = obterZoomSubMouraV54();
  body.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="pill-btn ${subMouraModalCanal === 'INMARSAT' ? 'active' : ''}" onclick="subMouraModalCanal='INMARSAT';renderizarModalPlanilhasSubMoura()">🛰️ SafetyNET (INMARSAT)</button>
        <button type="button" class="pill-btn ${subMouraModalCanal === 'IRIDIUM' ? 'active' : ''}" onclick="subMouraModalCanal='IRIDIUM';renderizarModalPlanilhasSubMoura()">📡 SafetyCast (IRIDIUM)</button>
        <select class="inline-input" style="width:92px;" onchange="subMouraModalAno=Number(this.value);renderizarModalPlanilhasSubMoura()">
          ${years.map(y => `<option value="${y}" ${y === subMouraModalAno ? 'selected' : ''}>${y}</option>`).join('')}
        </select>
        <select class="inline-input" style="width:120px;" onchange="subMouraModalMes=Number(this.value);renderizarModalPlanilhasSubMoura()">
          ${SMM_SUBMOURA_MESES_ABR.map((mName, idx) => `<option value="${idx + 1}" ${(idx + 1) === subMouraModalMes ? 'selected' : ''}>${mName} / ${subMouraModalAno}</option>`).join('')}
        </select>
        <div style="display:inline-flex;align-items:center;gap:3px;border:1px solid var(--border-strong);border-radius:7px;padding:2px 4px;background:var(--bg-card);" title="Ajustar tamanho da fonte da planilha">
          <button type="button" class="btn btn-xs" style="padding:2px 7px;font-weight:800;" onclick="ajustarZoomSubMouraV54(-15)" title="Diminuir letras">A−</button>
          <button type="button" class="btn btn-xs btn-ghost mono" style="padding:2px 6px;font-size:0.70rem;" onclick="definirZoomSubMouraV54(100)" title="Tamanho padrão (100%)">${zoomPctV54}%</button>
          <button type="button" class="btn btn-xs" style="padding:2px 7px;font-weight:800;" onclick="ajustarZoomSubMouraV54(15)" title="Aumentar letras">A+</button>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="baixarPlanilhaSubMouraOds('${subMouraModalCanal}', ${subMouraModalAno})">📗 Baixar .ODS (${subMouraModalAno})</button>
        <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="baixarPlanilhaSubMouraXlsx('${subMouraModalCanal}', ${subMouraModalAno})">📊 Baixar .XLSX (${subMouraModalAno})</button>
      </div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:0.74rem;">
      <span class="badge badge-info">📅 ${SMM_SUBMOURA_MESES_ABR[subMouraModalMes - 1]} ${subMouraModalAno}</span>
      <span class="badge badge-success smm-sub-legend-tip" data-reason="Transmissão realizada dentro da janela oficial de horário." title="Transmissão realizada dentro da janela oficial de horário.">NORMAL (N): ${n} (${pctN}%)</span>
      <span class="badge badge-danger smm-sub-legend-tip" data-reason="${esc(axReasonsA.length ? axReasonsA.slice(0, 6).join(' | ') : 'Nenhum atraso registrado neste mês.')}" title="${esc(axReasonsA.length ? axReasonsA.slice(0, 8).join('\n') : 'Nenhum atraso registrado neste mês.')}">ATRASADO (A): ${a}</span>
      <span class="badge badge-warn smm-sub-legend-tip" data-reason="${esc(axReasonsX.length ? axReasonsX.slice(0, 6).join(' | ') : 'Nenhum não-envio pendente neste mês.')}" title="${esc(axReasonsX.length ? axReasonsX.slice(0, 8).join('\n') : 'Nenhum não-envio pendente neste mês.')}">NÃO ENVIADO (X): ${x}</span>
      <span style="color:var(--text-muted);">Alimentada automaticamente pelo dia a dia na aba Transmissões (linhas em verde = Avisos de Mau Tempo).</span>
    </div>
    ${editHtml}
    <div id="smSubMouraTableScroll" style="overflow:auto;max-height:70vh;border:1px solid var(--border);border-radius:8px;--smm-sub-zoom:${(zoomPctV54 / 100).toFixed(2)};">
      <table class="submoura-ods-table">
        <thead><tr>${hdrCells.map(c => `<th>${esc(c)}</th>`).join('')}<th>ITRMET</th><th>Ação</th></tr></thead>
        <tbody>${trs}</tbody>
      </table>
    </div>`;
  if (scrollToToday) {
    setTimeout(() => document.getElementById('smSubMouraTodayRow')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
  } else if (prevScrollTop > 0) {
    const scEl = document.getElementById('smSubMouraTableScroll');
    if (scEl) scEl.scrollTop = prevScrollTop;
  }
}

// -----------------------------------------------------------------------------
// 5. MOTOR DAS 6 FICHAS OFICIAIS "APRESENTAÇÃO DOS INDICADORES DE DESEMPENHO - ID"
// -----------------------------------------------------------------------------
function obterCfgFichasIdSGQ() {
  const custom = (typeof sectionData !== 'undefined' && sectionData?.sgqIdConfig && typeof sectionData.sgqIdConfig === 'object')
    ? sectionData.sgqIdConfig : {};
  const todayBR = typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10);
  return {
    ...SMM_SUBMOURA_DEFAULT_CFG,
    reportDateIso: todayBR,
    ...custom
  };
}

function formatarDataFichaIdExtensoAbrSMM(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${SMM_SUBMOURA_MESES_ABR[parseInt(m, 10) - 1] || 'MES'}/${y}`;
}

function formatarPctBrSMM(val, casas = 1) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  return `${Number(val).toFixed(casas).replace('.', ',')}%`;
}

function listarJanela4TrimestresSMM(cicloAno, triFinalNum) {
  const out = [];
  let y = Number(cicloAno);
  let t = Number(triFinalNum);
  for (let k = 0; k < 4; k++) {
    out.unshift({ ciclo: y, tri: t });
    t -= 1;
    if (t < 1) { t = 4; y -= 1; }
  }
  return out;
}

function rotularTrimestreFichaIdSMM(style, ciclo, triNum) {
  if (style === '4TRI') return `${triNum}TRI${ciclo}`;
  return `${triNum}TRIM${ciclo}`;
}

function calcularAcertoIaamtNoSistemaSMM(ciclo, triNum) {
  const triLabel = `${triNum}º TRI`;
  const k = `${ciclo}|${triLabel}`;
  const man = (typeof sectionData !== 'undefined' && sectionData?.manualSgq?.avisos?.[k]) ? sectionData.manualSgq.avisos[k] : null;
  if (man && man.iaamtManual != null) {
    const c = Number(man.iaamtManual);
    return { val: Number(c.toFixed(1)), err: Number((100 - c).toFixed(1)), source: 'Gráficos SGQ (Manual)' };
  }
  let base = man;
  if (!base && typeof obterContagensBaseAvisosTri === 'function') {
    base = obterContagensBaseAvisosTri(ciclo, triLabel);
  }
  if (base && (base.c != null || base.a != null || base.i != null)) {
    const c = Number(base.c || 0), a = Number(base.a || 0), i = Number(base.i || 0);
    const tot = c + a + i;
    if (tot > 0) {
      const okPct = Number((((c + a) * 100) / tot).toFixed(1));
      return { val: okPct, err: Number((100 - okPct).toFixed(1)), source: man ? 'Gráficos SGQ (Editado)' : 'Gráficos SGQ (Automático)' };
    }
  }
  return null;
}

function calcularAcertoIametNoSistemaSMM(prazo, ciclo, triNum) {
  const triLabel = `${triNum}º TRI`;
  const k = `${ciclo}|${triLabel}`;
  const man = (typeof sectionData !== 'undefined' && sectionData?.manualSgq?.meteoro?.[k]) ? sectionData.manualSgq.meteoro[k] : null;
  const keySgq = prazo === 48 ? 'sgq48' : 'sgq24';
  const keyErr = prazo === 48 ? 'pi48' : 'pi24';
  if (man && man[keySgq] != null) {
    const v = Number(Number(man[keySgq]).toFixed(1));
    const err = man[keyErr] != null ? Number(Number(man[keyErr]).toFixed(1)) : Number((100 - v).toFixed(1));
    return { val: v, err, source: 'Gráficos SGQ (Editado)' };
  }
  if (typeof obterBaseMeteoroTri === 'function') {
    const base = obterBaseMeteoroTri(ciclo, triLabel);
    if (base && base[keySgq] != null) {
      const v = Number(Number(base[keySgq]).toFixed(1));
      return { val: v, err: Number((100 - v).toFixed(1)), source: 'Gráficos SGQ (Automático)' };
    }
  }
  return null;
}

function trimestreEstaEmAndamentoSgqSMM(cicloAno, triNum, nowDate = new Date()) {
  const y = Number(cicloAno);
  const t = Number(triNum);
  const pad = v => String(v).padStart(2, '0');
  const d = nowDate instanceof Date ? nowDate : new Date(nowDate);
  const hojeIso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  let iniIso = '';
  let fimIso = '';
  if (t === 1) {
    iniIso = `${y - 1}-12-01`;
    const lastFeb = new Date(y, 2, 0).getDate();
    fimIso = `${y}-02-${pad(lastFeb)}`;
  } else if (t === 2) {
    iniIso = `${y}-03-01`;
    fimIso = `${y}-05-31`;
  } else if (t === 3) {
    iniIso = `${y}-06-01`;
    fimIso = `${y}-08-31`;
  } else {
    iniIso = `${y}-09-01`;
    fimIso = `${y}-11-30`;
  }
  return hojeIso >= iniIso && hojeIso <= fimIso;
}

function ehTrimestreAssinadoCongeladoSMM(ciclo, triNum) {
  const y = Number(ciclo);
  const t = Number(triNum);
  return (y < 2026) || (y === 2026 && t <= 3);
}

function alternarFonteOficialSistemaFichaIdSMM(indKey, ciclo, triNum) {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!sectionData.sgqIdForceSystem || typeof sectionData.sgqIdForceSystem !== 'object') sectionData.sgqIdForceSystem = {};
  if (!sectionData.sgqIdForceSystem[indKey]) sectionData.sgqIdForceSystem[indKey] = {};
  const seedKey = `${ciclo}|${triNum}`;
  const nextVal = !Boolean(sectionData.sgqIdForceSystem[indKey][seedKey]);
  if (nextVal) sectionData.sgqIdForceSystem[indKey][seedKey] = true;
  else delete sectionData.sgqIdForceSystem[indKey][seedKey];
  if (typeof salvarDadosSecaoNuvem === 'function') salvarDadosSecaoNuvem();
  renderizarCentralApresentacaoSgqSubMoura();
  if (typeof mostrarToast === 'function') {
    mostrarToast(nextVal
      ? `↻ ${indKey} (${triNum}TRIM${ciclo}) recalculado com os dados vivos do sistema.`
      : `🔒 ${indKey} (${triNum}TRIM${ciclo}) voltou ao valor oficial assinado.`);
  }
}

function calcularAtendimentoTrimestreSMM(ciclo, triNum) {
  const stats = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.clientStats)) ? sectionData.clientStats : [];
  if (!stats.length) return null;
  const slaDias = typeof obterSlaDiasUteisAtendV53 === 'function' ? obterSlaDiasUteisAtendV53() : 2;
  const targetCiclo = Number(ciclo);
  const targetTri = Number(triNum);
  const matches = stats.filter(x => {
    const refDt = String(x?.requestDate || x?.date || '');
    if (!/^\d{4}-\d{2}/.test(refDt)) return false;
    const yy = Number(refDt.slice(0, 4));
    const mm = Number(refDt.slice(5, 7));
    const c = typeof obterCicloSgqDataISO === 'function'
      ? Number(obterCicloSgqDataISO(refDt))
      : (mm === 12 ? yy + 1 : yy);
    const t = mm === 12 || mm <= 2 ? 1 : (mm <= 5 ? 2 : (mm <= 8 ? 3 : 4));
    return c === targetCiclo && t === targetTri;
  });
  if (!matches.length) return null;
  let noPrazo = 0, qtdNotas = 0, somaNotas = 0, satisfeitos = 0;
  matches.forEach(x => {
    const refDt = x.requestDate || x.date || '';
    const sntDt = x.sentDate || x.date || '';
    const cls = x.prazoStatus || (typeof classificarPrazoAtendimentoV53 === 'function'
      ? classificarPrazoAtendimentoV53(refDt, sntDt, slaDias).status
      : 'NO_PRAZO');
    if (cls !== 'ATRASADO') noPrazo++;
    const nota = Number(x.avaliacaoCliente);
    if (Number.isFinite(nota) && nota >= 1 && nota <= 5) {
      qtdNotas++;
      somaNotas += nota;
      if (nota >= 4) satisfeitos++;
    }
  });
  const total = matches.length;
  return {
    total,
    noPrazo,
    noPrazoPct: Number(((noPrazo / total) * 100).toFixed(1)),
    qtdNotas,
    satisfeitos,
    satPct: qtdNotas > 0 ? Number(((satisfeitos / qtdNotas) * 100).toFixed(1)) : null,
    mediaNota: qtdNotas > 0 ? Number((somaNotas / qtdNotas).toFixed(2)) : null,
    slaDias
  };
}

function obterPontoTrimestreIndicadorSMM(indKey, ciclo, triNum) {
  const seedKey = `${ciclo}|${triNum}`;
  const ov = (typeof sectionData !== 'undefined' && sectionData?.sgqIdOverrides?.[indKey]?.[seedKey])
    ? sectionData.sgqIdOverrides[indKey][seedKey] : null;
  const off = (typeof SMM_SGQ_ID_OFFICIAL_SEED === 'object' && SMM_SGQ_ID_OFFICIAL_SEED?.[indKey]?.[seedKey])
    ? SMM_SGQ_ID_OFFICIAL_SEED[indKey][seedKey] : null;
  const isParcial = trimestreEstaEmAndamentoSgqSMM(ciclo, triNum);
  const isAssinado = ehTrimestreAssinadoCongeladoSMM(ciclo, triNum);
  const forceSys = Boolean(typeof sectionData !== 'undefined' && sectionData?.sgqIdForceSystem?.[indKey]?.[seedKey]);

  if (indKey === 'IAAMT' || indKey === 'IAMET24' || indKey === 'IAMET48') {
    if (ov && ov.c != null) {
      return { s1: Number(ov.c), s2: Number((100 - Number(ov.c)).toFixed(1)), s3: 0, main: Number(ov.c), source: 'Ajuste na Ficha ID', isParcial };
    }
    const sys = indKey === 'IAAMT'
      ? calcularAcertoIaamtNoSistemaSMM(ciclo, triNum)
      : calcularAcertoIametNoSistemaSMM(indKey === 'IAMET48' ? 48 : 24, ciclo, triNum);
    if (isAssinado && !forceSys && off) {
      return {
        s1: Number(off.c), s2: Number(off.i), s3: 0, main: Number(off.c),
        source: 'Oficial Assinado (Congelado)',
        isFrozenOfficial: true,
        hasSystemAlt: Boolean(sys),
        systemAltVal: sys ? sys.val : null,
        isParcial: false
      };
    }
    if (sys) {
      return {
        s1: sys.val, s2: sys.err, s3: 0, main: sys.val,
        source: isParcial ? `${sys.source} • Parcial` : sys.source,
        isParcial,
        canRevertOfficial: Boolean(isAssinado && off && forceSys)
      };
    }
    if (off) {
      return { s1: Number(off.c), s2: Number(off.i), s3: 0, main: Number(off.c), source: 'Oficial 2026 (Acervo)', isFrozenOfficial: isAssinado, isParcial: false };
    }
    return { s1: null, s2: null, s3: 0, main: null, source: 'Sem dados no trimestre', isParcial: false };
  }

  if (indKey === 'IATEND') {
    if (ov && ov.p != null) {
      return { s1: Number(ov.p), s2: ov.sat != null ? Number(ov.sat) : null, s3: 0, main: Number(ov.p), source: 'Ajuste na Ficha ID', isParcial };
    }
    const st = calcularAtendimentoTrimestreSMM(ciclo, triNum);
    if (st) {
      return {
        s1: st.noPrazoPct,
        s2: st.satPct,
        s3: 0,
        main: st.noPrazoPct,
        atendStats: st,
        source: isParcial ? 'Central Atendimento • Parcial' : 'Central Atendimento (CH-12.2)',
        isParcial
      };
    }
    return { s1: null, s2: null, s3: 0, main: null, source: 'Sem atendimentos no trimestre', isParcial: false };
  }

  // ITRMET (INMARSAT, IRIDIUM, RECIM)
  if (ov && ov.n != null) {
    const n = Number(ov.n), a = Number(ov.a || 0), x = Number(ov.x ?? Math.max(0, 100 - n - a));
    return { s1: n, s2: Number(a.toFixed(1)), s3: Number(x.toFixed(1)), main: n, source: 'Ajuste na Ficha ID', isParcial };
  }
  const canal = indKey.replace('ITRMET_', '');
  const auto = calcularItrmetTrimestreSMM(canal, ciclo, triNum);
  const hasAuto = Boolean(auto && auto.normalPct !== null);
  if (isAssinado && !forceSys && off) {
    return {
      s1: Number(off.n), s2: Number(off.a), s3: Number(off.x), main: Number(off.n),
      source: 'Oficial Assinado (Congelado)',
      isFrozenOfficial: true,
      hasSystemAlt: hasAuto,
      systemAltVal: hasAuto ? auto.normalPct : null,
      isParcial: false
    };
  }
  if (hasAuto) {
    return {
      s1: auto.normalPct, s2: auto.atrasadoPct, s3: auto.naoEnviadoPct, main: auto.normalPct,
      counts: auto.counts,
      source: isParcial ? 'Automático (Transmissões) • Parcial' : 'Automático (Transmissões + Planilha)',
      isParcial,
      canRevertOfficial: Boolean(isAssinado && off && forceSys)
    };
  }
  if (off) {
    return { s1: Number(off.n), s2: Number(off.a), s3: Number(off.x), main: Number(off.n), source: 'Oficial 2026 (Acervo)', isFrozenOfficial: isAssinado, isParcial: false };
  }
  const fb = (typeof SMM_SGQ_ID_OFFICIAL_SEED === 'object' && SMM_SGQ_ID_OFFICIAL_SEED?.[indKey]?.[`${ciclo}|${triNum}_FALLBACK`])
    ? SMM_SGQ_ID_OFFICIAL_SEED[indKey][`${ciclo}|${triNum}_FALLBACK`] : null;
  if (fb) {
    return { s1: Number(fb.n), s2: Number(fb.a), s3: Number(fb.x), main: Number(fb.n), source: 'Histórico 4TRIM2026 (Pasta Sub Moura)', isParcial: false };
  }
  return { s1: null, s2: null, s3: null, main: null, source: 'Sem registros diários', isParcial: false };
}

function resolverTrimestreEfetivoIndicadorSMM(indKey, cicloAno, triFinalNum) {
  let y = Number(cicloAno);
  let t = Number(triFinalNum);
  for (let steps = 0; steps < 8; steps++) {
    const pt = obterPontoTrimestreIndicadorSMM(indKey, y, t);
    if (pt && pt.main !== null && pt.main !== undefined && Number.isFinite(Number(pt.main))) {
      return { effectiveCiclo: y, effectiveTri: t, recuou: steps > 0 };
    }
    t -= 1;
    if (t < 1) { t = 4; y -= 1; }
  }
  return { effectiveCiclo: Number(cicloAno), effectiveTri: Number(triFinalNum), recuou: false };
}

function obterSerie4TrimestresIndicadorSMM(indKey, cicloAno, triFinalNum) {
  const indCfg = obterIndicadorOficialComMetaSMM(indKey);
  const reqCiclo = Number(cicloAno);
  const reqTri = Number(triFinalNum);
  const { effectiveCiclo, effectiveTri, recuou } = resolverTrimestreEfetivoIndicadorSMM(indKey, reqCiclo, reqTri);
  const janelas = listarJanela4TrimestresSMM(effectiveCiclo, effectiveTri);
  const points = janelas.map(j => {
    const pt = obterPontoTrimestreIndicadorSMM(indKey, j.ciclo, j.tri);
    return {
      ciclo: j.ciclo,
      tri: j.tri,
      label: rotularTrimestreFichaIdSMM(indCfg.trimLabelStyle, j.ciclo, j.tri),
      ...pt
    };
  });
  const currentPt = points[points.length - 1] || { main: null, source: 'Sem dados' };
  return {
    indCfg,
    points,
    currentPt,
    requestedCiclo: reqCiclo,
    requestedTri: reqTri,
    effectiveCiclo,
    effectiveTri,
    recuou
  };
}

function obterTextosAnaliseFichaIdSMM(indKey, cicloAno, triNum) {
  const k = `${cicloAno}|${triNum}|${indKey}`;
  const raw = (typeof sectionData !== 'undefined' && sectionData?.sgqIdTexts?.[k]) ? sectionData.sgqIdTexts[k] : {};
  return {
    analise: raw.analise || 'x-x-x',
    causas: raw.causas || 'x-x-x',
    acoes: raw.acoes || 'x-x-x',
    andamento: raw.andamento || 'x-x-x'
  };
}

function renderizarGraficoIdCanvasDataUrlSMM(indCfg, points) {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 690;
  const ctx = canvas?.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return '';

  // Fundo branco puro idêntico ao Calc
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const hasTitle = Boolean(indCfg.chartTitle);
  const legendRight = indCfg.legendPos === 'right';
  const padL = 104;
  const padR = legendRight ? 265 : 44;
  const padT = hasTitle ? 86 : 68;
  const padB = legendRight ? 66 : 112;
  const plotW = canvas.width - padL - padR;
  const plotH = canvas.height - padT - padB;

  if (hasTitle) {
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 29px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(indCfg.chartTitle, canvas.width / 2, 42);
  }

  // Grade Y 0,0% a 100,0%
  ctx.lineWidth = 1.4;
  ctx.font = '20px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let p = 0; p <= 100; p += 10) {
    const y = padT + plotH - (p / 100) * plotH;
    ctx.strokeStyle = p === 0 ? '#666666' : '#B3B3B3';
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    ctx.fillStyle = '#222222';
    ctx.fillText(`${p},0%`, padL - 12, y);
  }

  // Eixo Y esquerdo
  ctx.strokeStyle = '#666666';
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + plotH);
  ctx.stroke();

  const colors = indCfg.tipo === 'ATENDIMENTO' ? ['#004586', '#00A933'] : ['#004586', '#FF420E', '#FFD320'];
  const nSeries = indCfg.tipo === 'TRANSMISSAO' ? 3 : 2;
  const nCats = points.length || 4;
  const catW = plotW / nCats;
  const barW = nSeries === 3 ? Math.min(54, catW * 0.24) : Math.min(72, catW * 0.34);
  const gap = nSeries === 3 ? 8 : 6;
  const groupW = nSeries * barW + (nSeries - 1) * gap;

  points.forEach((pt, idx) => {
    const cx = padL + idx * catW + catW / 2;
    const xStart = cx - groupW / 2;
    const vals = nSeries === 3 ? [pt.s1, pt.s2, pt.s3] : [pt.s1, pt.s2];

    vals.forEach((v, sIdx) => {
      if (v === null || v === undefined || !Number.isFinite(Number(v))) return;
      const pct = Math.max(0, Math.min(100, Number(v)));
      const bx = xStart + sIdx * (barW + gap);
      const bh = (pct / 100) * plotH;
      const by = padT + plotH - bh;
      ctx.fillStyle = colors[sIdx];
      if (bh > 0) ctx.fillRect(bx, by, barW, bh);

      // Rótulo formatado em XX,X% acima da barra com contorno branco (zero sobreposição c/ barra ou linha de meta)
      ctx.font = nSeries === 3 ? 'bold 17px Arial, sans-serif' : 'bold 20px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const lbl = `${pct.toFixed(1).replace('.', ',')}%`;
      const ly = Math.max(padT - 8, bh > 1 ? (by - 6) : (padT + plotH - 5));
      ctx.save();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeText(lbl, bx + barW / 2, ly);
      ctx.fillStyle = '#111111';
      ctx.fillText(lbl, bx + barW / 2, ly);
      ctx.restore();
    });

    // Rótulo do trimestre no eixo X
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(pt.label, cx, padT + plotH + 14);
  });

  // Linha vermelha oficial da meta (85% no IAAMT, 95% nos demais)
  const yMeta = padT + plotH - (indCfg.metaPct / 100) * plotH;
  ctx.strokeStyle = '#CC0000';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(padL, yMeta);
  ctx.lineTo(padL + plotW, yMeta);
  ctx.stroke();

  // Legenda fiel ao modelo
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '19px Arial, sans-serif';
  if (legendRight) {
    const lx = padL + plotW + 22;
    const lyBase = padT + plotH * 0.42;
    indCfg.seriesLabels.forEach((lbl, i) => {
      const yy = lyBase + i * 36;
      ctx.fillStyle = colors[i];
      ctx.fillRect(lx, yy - 8, 16, 16);
      ctx.fillStyle = '#111111';
      ctx.fillText(lbl, lx + 24, yy);
    });
  } else {
    const totalItems = indCfg.seriesLabels.length;
    const startX = padL + plotW * 0.25;
    const ly = canvas.height - 32;
    let curX = startX;
    indCfg.seriesLabels.forEach((lbl, i) => {
      ctx.fillStyle = colors[i];
      ctx.fillRect(curX, ly - 8, 16, 16);
      ctx.fillStyle = '#111111';
      ctx.fillText(lbl, curX + 24, ly);
      curX += ctx.measureText(lbl).width + 58;
    });
  }

  return canvas.toDataURL('image/png');
}

function montarHtmlFichaIdOficialA4SMM(indKey, cicloAno, triNum, chartDataUrl = '') {
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  const cfg = obterCfgFichasIdSGQ();
  const { indCfg, points, currentPt, effectiveCiclo, effectiveTri } = obterSerie4TrimestresIndicadorSMM(indKey, cicloAno, triNum);
  const texts = obterTextosAnaliseFichaIdSMM(indKey, effectiveCiclo, effectiveTri);
  const chartUrl = chartDataUrl || renderizarGraficoIdCanvasDataUrlSMM(indCfg, points);
  const brasao = (typeof BRASAO_CHM_SGQ_DATA_URL === 'string' && BRASAO_CHM_SGQ_DATA_URL)
    ? BRASAO_CHM_SGQ_DATA_URL : ((typeof BRASAO_CH122_DATA_URL === 'string') ? BRASAO_CH122_DATA_URL : '');
  const selo = (typeof SELO_Q_SGQ_DATA_URL === 'string' && SELO_Q_SGQ_DATA_URL) ? SELO_Q_SGQ_DATA_URL : '';
  const dataTxt = formatarDataFichaIdExtensoAbrSMM(cfg.reportDateIso);
  const idxObtidoTxt = currentPt?.main != null ? formatarPctBrSMM(currentPt.main, indKey === 'IAAMT' ? 2 : 1) : '—';
  const atendTableHtml = indCfg.tipo === 'ATENDIMENTO' ? `
    <table style="width:100%;border-collapse:collapse;font-family:'Liberation Sans',Arial,sans-serif;font-size:8.5pt;color:#000;margin-top:8px;">
      <thead>
        <tr style="background:#e5e7eb;font-weight:700;">
          <th style="border:1px solid #000;padding:3px 6px;text-align:left;">MÉTRICA ATENDIMENTO (4 TRIMESTRES)</th>
          ${points.map(pt => `<th style="border:1px solid #000;padding:3px 6px;text-align:center;">${esc(pt.label)}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        <tr><td style="border:1px solid #000;padding:3px 6px;">Solicitações Recebidas</td>${points.map(pt => `<td style="border:1px solid #000;padding:3px 6px;text-align:center;">${pt.atendStats ? pt.atendStats.total : '—'}</td>`).join('')}</tr>
        <tr><td style="border:1px solid #000;padding:3px 6px;">Atendidas no Prazo (≤ 2 d.u.)</td>${points.map(pt => `<td style="border:1px solid #000;padding:3px 6px;text-align:center;">${pt.atendStats ? pt.atendStats.noPrazo : '—'}</td>`).join('')}</tr>
        <tr><td style="border:1px solid #000;padding:3px 6px;font-weight:700;">% No Prazo</td>${points.map(pt => `<td style="border:1px solid #000;padding:3px 6px;text-align:center;font-weight:700;">${pt.s1 != null ? esc(formatarPctBrSMM(pt.s1, 1)) : '—'}</td>`).join('')}</tr>
        <tr><td style="border:1px solid #000;padding:3px 6px;">Satisfação Média (1–5 ★)</td>${points.map(pt => `<td style="border:1px solid #000;padding:3px 6px;text-align:center;">${pt.atendStats?.mediaNota != null ? esc(String(pt.atendStats.mediaNota).replace('.', ',') + ' ★ (' + pt.atendStats.qtdNotas + ')') : '—'}</td>`).join('')}</tr>
        <tr><td style="border:1px solid #000;padding:3px 6px;font-weight:700;">% Satisfeitos (≥ 4 ★)</td>${points.map(pt => `<td style="border:1px solid #000;padding:3px 6px;text-align:center;font-weight:700;">${pt.s2 != null ? esc(formatarPctBrSMM(pt.s2, 1)) : '—'}</td>`).join('')}</tr>
      </tbody>
    </table>` : '';

  return `
    <div class="sgq-id-print-page">
      <div style="display:grid;grid-template-columns:72px 1fr 78px;align-items:center;margin-bottom:14px;">
        <div style="text-align:left;">
          ${brasao ? `<img src="${brasao}" alt="Brasão CHM" style="height:64px;width:auto;" />` : ''}
        </div>
        <div style="text-align:center;font-family:'Liberation Sans',Arial,sans-serif;color:#000;line-height:1.32;">
          <div style="font-size:10.5pt;font-weight:700;">MARINHA DO BRASIL</div>
          <div style="font-size:10.5pt;font-weight:700;">CENTRO DE HIDROGRAFIA DA MARINHA</div>
          <div style="font-size:10.5pt;font-weight:400;margin-top:8px;">SISTEMA DE GESTÃO DA QUALIDADE</div>
        </div>
        <div style="text-align:right;">
          ${selo ? `<img src="${selo}" alt="Selo SGQ" style="height:66px;width:auto;" />` : ''}
        </div>
      </div>

      <table style="width:100%;border-collapse:collapse;font-family:'Liberation Sans',Arial,sans-serif;font-size:10pt;color:#000;margin-bottom:12px;">
        <tr><td style="border:1px solid #000;padding:4px 7px;">ASSUNTO: Apresentação dos Indicadores de Desempenho - ID</td></tr>
        <tr><td style="border:1px solid #000;padding:4px 7px;">NOME DO INDICADOR: ${esc(indCfg.nome)}</td></tr>
        <tr><td style="border:1px solid #000;padding:4px 7px;">SIGLA DO INDICADOR: ${esc(indCfg.sigla)}</td></tr>
        <tr><td style="border:1px solid #000;padding:4px 7px;">DATA: ${esc(dataTxt)}</td></tr>
        <tr><td style="border:1px solid #000;padding:4px 7px;">RESPONSÁVEL: ${esc(cfg.responsavel)}</td></tr>
      </table>

      <table style="width:100%;border-collapse:collapse;font-family:'Liberation Sans',Arial,sans-serif;font-size:10pt;color:#000;margin-bottom:26px;">
        <tr>
          <td style="border:1px solid #000;padding:4px 7px;width:24%;">SUPERINTENDÊNCIA</td>
          <td style="border:1px solid #000;padding:4px 7px;width:15%;">DIVISÃO</td>
          <td style="border:1px solid #000;padding:4px 7px;width:32%;">META(S) DO INDICADOR</td>
          <td style="border:1px solid #000;padding:4px 7px;width:29%;">ÍNDICE OBTIDO</td>
        </tr>
        <tr>
          <td style="border:1px solid #000;padding:4px 7px;">${esc(cfg.superintendencia)}</td>
          <td style="border:1px solid #000;padding:4px 7px;">${esc(cfg.divisao)}</td>
          <td style="border:1px solid #000;padding:4px 7px;">${esc(indCfg.metaLabel)}</td>
          <td style="border:1px solid #000;padding:4px 7px;font-weight:700;">${esc(idxObtidoTxt)}</td>
        </tr>
        <tr>
          <td colspan="4" style="border:1px solid #000;padding:6px 8px;">
            <div style="margin-bottom:4px;">Gráfico:</div>
            <div style="text-align:center;">
              ${chartUrl ? `<img src="${chartUrl}" alt="Gráfico ${esc(indCfg.sigla)}" style="width:100%;max-width:16.2cm;height:auto;display:inline-block;" />` : ''}
            </div>
            ${atendTableHtml}
          </td>
        </tr>
        <tr><td colspan="4" style="border:1px solid #000;padding:4px 7px;">Análise Crítica: ${esc(texts.analise)}</td></tr>
        <tr><td colspan="4" style="border:1px solid #000;padding:4px 7px;">Causas: ${esc(texts.causas)}</td></tr>
        <tr><td colspan="4" style="border:1px solid #000;padding:4px 7px;">Ações Decorrentes (AP ou AC): ${esc(texts.acoes)}</td></tr>
        <tr><td colspan="4" style="border:1px solid #000;padding:4px 7px;">Andamento das Ações Anteriormente Propostas: ${esc(texts.andamento)}</td></tr>
      </table>

      <div style="text-align:center;font-family:'Liberation Sans',Arial,sans-serif;font-size:10.5pt;color:#000;line-height:1.38;margin-top:26px;">
        <div>${esc(cfg.signatoryName)}</div>
        <div>${esc(cfg.signatoryRank)}</div>
        <div>${esc(cfg.signatoryTitle)}</div>
      </div>
    </div>`;
}

function base64ParaUint8SMM(dataUrlOrB64) {
  const b64 = String(dataUrlOrB64 || '').includes(',') ? String(dataUrlOrB64).split(',')[1] : String(dataUrlOrB64 || '');
  if (!b64) return new Uint8Array(0);
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
  return new Uint8Array(0);
}

function gerarBlobOdtFichaIdNativoSMM(indKey, cicloAno, triNum, chartDataUrlOverride = '') {
  if (typeof gerarBlobZip !== 'function') throw new Error('gerarBlobZip indisponível');
  const enc = new TextEncoder();
  const now = new Date();
  const cfg = obterCfgFichasIdSGQ();
  const { indCfg, points, currentPt, effectiveCiclo, effectiveTri } = obterSerie4TrimestresIndicadorSMM(indKey, cicloAno, triNum);
  const texts = obterTextosAnaliseFichaIdSMM(indKey, effectiveCiclo, effectiveTri);
  const chartUrl = chartDataUrlOverride || renderizarGraficoIdCanvasDataUrlSMM(indCfg, points);
  const dataTxt = formatarDataFichaIdExtensoAbrSMM(cfg.reportDateIso);
  const idxObtidoTxt = currentPt?.main != null ? formatarPctBrSMM(currentPt.main, indKey === 'IAAMT' ? 2 : 1) : '—';

  const brasaoBytes = base64ParaUint8SMM(typeof BRASAO_CHM_SGQ_DATA_URL === 'string' ? BRASAO_CHM_SGQ_DATA_URL : '');
  const seloBytes = base64ParaUint8SMM(typeof SELO_Q_SGQ_DATA_URL === 'string' ? SELO_Q_SGQ_DATA_URL : '');
  const chartBytes = base64ParaUint8SMM(chartUrl);

  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Liberation Sans" svg:font-family="&apos;Liberation Sans&apos;" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:styles>
    <style:style style:name="Standard" style:family="paragraph" style:class="text">
      <style:text-properties style:font-name="Liberation Sans" fo:font-size="10pt" fo:color="#000000"/>
    </style:style>
  </office:styles>
  <office:automatic-styles>
    <style:page-layout style:name="Mpm1">
      <style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="1.4cm" fo:margin-bottom="1.4cm" fo:margin-left="1.7cm" fo:margin-right="1.7cm"/>
      <style:header-style><style:header-footer-properties fo:min-height="2.5cm" fo:margin-bottom="0.3cm"/></style:header-style>
    </style:page-layout>
    <style:style style:name="HdrTbl" style:family="table"><style:table-properties style:width="17.6cm" table:align="center"/></style:style>
    <style:style style:name="HdrC1" style:family="table-column"><style:table-column-properties style:column-width="2.4cm"/></style:style>
    <style:style style:name="HdrC2" style:family="table-column"><style:table-column-properties style:column-width="12.8cm"/></style:style>
    <style:style style:name="HdrC3" style:family="table-column"><style:table-column-properties style:column-width="2.4cm"/></style:style>
    <style:style style:name="HdrCell" style:family="table-cell"><style:table-cell-properties fo:border="none" style:vertical-align="middle"/></style:style>
    <style:style style:name="HdrP" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="10.5pt" fo:font-weight="bold"/></style:style>
    <style:style style:name="HdrSub" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-top="0.22cm"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="10.5pt" fo:font-weight="normal"/></style:style>
    <style:style style:name="HdrRight" style:family="paragraph"><style:paragraph-properties fo:text-align="right"/></style:style>
    <style:style style:name="MfrImg" style:family="graphic"><style:graphic-properties style:horizontal-pos="center" style:vertical-pos="middle"/></style:style>
  </office:automatic-styles>
  <office:master-styles>
    <style:master-page style:name="Standard" style:page-layout-name="Mpm1">
      <style:header>
        <table:table table:name="HdrTbl" table:style-name="HdrTbl">
          <table:table-column table:style-name="HdrC1"/><table:table-column table:style-name="HdrC2"/><table:table-column table:style-name="HdrC3"/>
          <table:table-row>
            <table:table-cell table:style-name="HdrCell"><text:p>${brasaoBytes.length ? '<draw:frame draw:style-name="MfrImg" draw:name="BrasaoCHM" text:anchor-type="as-char" svg:width="1.25cm" svg:height="1.85cm"><draw:image xlink:href="Pictures/brasao_chm.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/></draw:frame>' : ''}</text:p></table:table-cell>
            <table:table-cell table:style-name="HdrCell"><text:p text:style-name="HdrP">MARINHA DO BRASIL</text:p><text:p text:style-name="HdrP">CENTRO DE HIDROGRAFIA DA MARINHA</text:p><text:p text:style-name="HdrSub">SISTEMA DE GESTÃO DA QUALIDADE</text:p></table:table-cell>
            <table:table-cell table:style-name="HdrCell"><text:p text:style-name="HdrRight">${seloBytes.length ? '<draw:frame draw:style-name="MfrImg" draw:name="SeloSGQ" text:anchor-type="as-char" svg:width="1.80cm" svg:height="1.80cm"><draw:image xlink:href="Pictures/selo_sgq.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/></draw:frame>' : ''}</text:p></table:table-cell>
          </table:table-row>
        </table:table>
      </style:header>
    </style:master-page>
  </office:master-styles>
</office:document-styles>`;

  const t1Rows = [
    `ASSUNTO: Apresentação dos Indicadores de Desempenho - ID`,
    `NOME DO INDICADOR: ${indCfg.nome}`,
    `SIGLA DO INDICADOR: ${indCfg.sigla}`,
    `DATA: ${dataTxt}`,
    `RESPONSÁVEL: ${cfg.responsavel}`
  ].map(line => `<table:table-row><table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">${escapeXmlOdfSMM(line)}</text:p></table:table-cell></table:table-row>`).join('');

  const t2FootRows = [
    `Análise Crítica: ${texts.analise}`,
    `Causas: ${texts.causas}`,
    `Ações Decorrentes (AP ou AC): ${texts.acoes}`,
    `Andamento das Ações Anteriormente Propostas: ${texts.andamento}`
  ].map(line => `<table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PBox">${escapeXmlOdfSMM(line)}</text:p></table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>`).join('');

  const atendOdtTbl = indCfg.tipo === 'ATENDIMENTO' ? `
      <text:p text:style-name="PSpacer"/>
      <table:table table:name="TabelaAtend4Tri" table:style-name="TblFull">
        <table:table-column table:style-name="C4Col3"/>
        <table:table-column table:style-name="C4Col2"/><table:table-column table:style-name="C4Col2"/>
        <table:table-column table:style-name="C4Col2"/><table:table-column table:style-name="C4Col2"/>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBoxBold">MÉTRICA ATENDIMENTO</text:p></table:table-cell>
          ${points.map(pt => `<table:table-cell table:style-name="CeBox"><text:p text:style-name="PBoxBold">${escapeXmlOdfSMM(pt.label)}</text:p></table:table-cell>`).join('')}
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">Solicitações Recebidas</text:p></table:table-cell>
          ${points.map(pt => `<table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">${escapeXmlOdfSMM(pt.atendStats ? String(pt.atendStats.total) : '—')}</text:p></table:table-cell>`).join('')}
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">No Prazo (≤ 2 d.u.)</text:p></table:table-cell>
          ${points.map(pt => `<table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">${escapeXmlOdfSMM(pt.atendStats ? String(pt.atendStats.noPrazo) : '—')}</text:p></table:table-cell>`).join('')}
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBoxBold">% No Prazo</text:p></table:table-cell>
          ${points.map(pt => `<table:table-cell table:style-name="CeBox"><text:p text:style-name="PBoxBold">${escapeXmlOdfSMM(pt.s1 != null ? formatarPctBrSMM(pt.s1, 1) : '—')}</text:p></table:table-cell>`).join('')}
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">Satisfação Média (★)</text:p></table:table-cell>
          ${points.map(pt => `<table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">${escapeXmlOdfSMM(pt.atendStats?.mediaNota != null ? String(pt.atendStats.mediaNota).replace('.', ',') + ' ★' : '—')}</text:p></table:table-cell>`).join('')}
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBoxBold">% Satisfeitos (≥ 4 ★)</text:p></table:table-cell>
          ${points.map(pt => `<table:table-cell table:style-name="CeBox"><text:p text:style-name="PBoxBold">${escapeXmlOdfSMM(pt.s2 != null ? formatarPctBrSMM(pt.s2, 1) : '—')}</text:p></table:table-cell>`).join('')}
        </table:table-row>
      </table:table>` : '';

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Liberation Sans" svg:font-family="&apos;Liberation Sans&apos;" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:automatic-styles>
    <style:style style:name="TblFull" style:family="table"><style:table-properties style:width="17.6cm" table:align="center" table:border-model="collapsing"/></style:style>
    <style:style style:name="C176" style:family="table-column"><style:table-column-properties style:column-width="17.6cm"/></style:style>
    <style:style style:name="C4Col1" style:family="table-column"><style:table-column-properties style:column-width="4.2cm"/></style:style>
    <style:style style:name="C4Col2" style:family="table-column"><style:table-column-properties style:column-width="2.6cm"/></style:style>
    <style:style style:name="C4Col3" style:family="table-column"><style:table-column-properties style:column-width="5.6cm"/></style:style>
    <style:style style:name="C4Col4" style:family="table-column"><style:table-column-properties style:column-width="5.2cm"/></style:style>
    <style:style style:name="CeBox" style:family="table-cell"><style:table-cell-properties fo:border="0.06pt solid #000000" fo:padding-top="0.08cm" fo:padding-bottom="0.08cm" fo:padding-left="0.18cm" fo:padding-right="0.18cm" style:vertical-align="middle"/></style:style>
    <style:style style:name="PBox" style:family="paragraph"><style:text-properties style:font-name="Liberation Sans" fo:font-size="10pt" fo:color="#000000"/></style:style>
    <style:style style:name="PBoxBold" style:family="paragraph"><style:text-properties style:font-name="Liberation Sans" fo:font-size="10pt" fo:font-weight="bold" fo:color="#000000"/></style:style>
    <style:style style:name="PGraf" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-top="0.08cm" fo:margin-bottom="0.08cm"/></style:style>
    <style:style style:name="PSpacer" style:family="paragraph"><style:paragraph-properties fo:margin-top="0.15cm" fo:margin-bottom="0.15cm"/></style:style>
    <style:style style:name="PSign" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="10.5pt" fo:color="#000000"/></style:style>
    <style:style style:name="FrChart" style:family="graphic"><style:graphic-properties style:horizontal-pos="center"/></style:style>
  </office:automatic-styles>
  <office:body>
    <office:text>
      <table:table table:name="Tabela1" table:style-name="TblFull">
        <table:table-column table:style-name="C176"/>
        ${t1Rows}
      </table:table>
      <text:p text:style-name="PSpacer"/>
      <table:table table:name="Tabela2" table:style-name="TblFull">
        <table:table-column table:style-name="C4Col1"/>
        <table:table-column table:style-name="C4Col2"/>
        <table:table-column table:style-name="C4Col3"/>
        <table:table-column table:style-name="C4Col4"/>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">SUPERINTENDÊNCIA</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">DIVISÃO</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">META(S) DO INDICADOR</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">ÍNDICE OBTIDO</text:p></table:table-cell>
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">${escapeXmlOdfSMM(cfg.superintendencia)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">${escapeXmlOdfSMM(cfg.divisao)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">${escapeXmlOdfSMM(indCfg.metaLabel)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBoxBold">${escapeXmlOdfSMM(idxObtidoTxt)}</text:p></table:table-cell>
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox" table:number-columns-spanned="4">
            <text:p text:style-name="PBox">Gráfico:</text:p>
            <text:p text:style-name="PGraf">${chartBytes.length ? '<draw:frame draw:style-name="FrChart" draw:name="GraficoID" text:anchor-type="as-char" svg:width="15.8cm" svg:height="9.08cm"><draw:image xlink:href="Pictures/grafico_id.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/></draw:frame>' : ''}</text:p>
          </table:table-cell>
          <table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/>
        </table:table-row>
        ${t2FootRows}
      </table:table>
      ${atendOdtTbl}
      <text:p text:style-name="PSpacer"/>
      <text:p text:style-name="PSpacer"/>
      <text:p text:style-name="PSign">${escapeXmlOdfSMM(cfg.signatoryName)}</text:p>
      <text:p text:style-name="PSign">${escapeXmlOdfSMM(cfg.signatoryRank)}</text:p>
      <text:p text:style-name="PSign">${escapeXmlOdfSMM(cfg.signatoryTitle)}</text:p>
    </office:text>
  </office:body>
</office:document-content>`;

  const manifestEntries = [
    `<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>`,
    `<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="settings.xml" manifest:media-type="text/xml"/>`
  ];
  const metaXml = typeof gerarMetaXmlOdfSMM === 'function'
    ? gerarMetaXmlOdfSMM(`${indCfg.fileSlug}_${effectiveTri}TRIM${effectiveCiclo}`)
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:meta/></office:document-meta>`;
  const settingsXml = typeof gerarSettingsXmlOdfSMM === 'function'
    ? gerarSettingsXmlOdfSMM()
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-settings xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:settings/></office:document-settings>`;
  const entries = [
    { path: 'mimetype', bytes: enc.encode('application/vnd.oasis.opendocument.text'), date: now },
    { path: 'content.xml', bytes: enc.encode(contentXml), date: now },
    { path: 'styles.xml', bytes: enc.encode(stylesXml), date: now },
    { path: 'meta.xml', bytes: enc.encode(metaXml), date: now },
    { path: 'settings.xml', bytes: enc.encode(settingsXml), date: now }
  ];
  if (brasaoBytes.length) {
    entries.push({ path: 'Pictures/brasao_chm.png', bytes: brasaoBytes, date: now });
    manifestEntries.push(`<manifest:file-entry manifest:full-path="Pictures/brasao_chm.png" manifest:media-type="image/png"/>`);
  }
  if (seloBytes.length) {
    entries.push({ path: 'Pictures/selo_sgq.png', bytes: seloBytes, date: now });
    manifestEntries.push(`<manifest:file-entry manifest:full-path="Pictures/selo_sgq.png" manifest:media-type="image/png"/>`);
  }
  if (chartBytes.length) {
    entries.push({ path: 'Pictures/grafico_id.png', bytes: chartBytes, date: now });
    manifestEntries.push(`<manifest:file-entry manifest:full-path="Pictures/grafico_id.png" manifest:media-type="image/png"/>`);
  }
  const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  ${manifestEntries.join('\n  ')}
</manifest:manifest>`;
  entries.push({ path: 'META-INF/manifest.xml', bytes: enc.encode(manifestXml), date: now });

  const zipBlob = gerarBlobZip(entries);
  return new Blob([zipBlob], { type: 'application/vnd.oasis.opendocument.text' });
}

async function baixarFichaIdOdtSMM(indKey, cicloAno, triNum) {
  try {
    if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
      await garantirSubMouraSeedCarregadoSMM();
    }
    const serie = obterSerie4TrimestresIndicadorSMM(indKey, cicloAno, triNum);
    const indCfg = serie.indCfg;
    const blob = gerarBlobOdtFichaIdNativoSMM(indKey, cicloAno, triNum);
    const nome = `${indCfg.fileSlug}_${serie.effectiveTri}TRIM${serie.effectiveCiclo}.odt`;
    let ok = false;
    if (typeof baixarBlobGenerico === 'function') ok = baixarBlobGenerico(nome, blob);
    else {
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); } catch (e) {} try { URL.revokeObjectURL(u); } catch (e) {} }, 4000);
      ok = true;
    }
    if (ok && typeof mostrarToast === 'function') mostrarToast(`📝 Ficha ${nome} gerada em .ODT!`);
  } catch (err) {
    if (typeof mostrarToast === 'function') mostrarToast('❌ Erro ao gerar ficha .ODT: ' + (err?.message || err));
  }
}

async function baixarPacote6FichasIdZipOdtSMM(cicloAno, triNum) {
  if (typeof gerarBlobZip !== 'function') return;
  try {
    if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
      await garantirSubMouraSeedCarregadoSMM();
    }
    const now = new Date();
    const entries = [];
    for (let i = 0; i < SMM_SGQ_INDICADORES_OFICIAIS.length; i++) {
      const ind = SMM_SGQ_INDICADORES_OFICIAIS[i];
      const serie = obterSerie4TrimestresIndicadorSMM(ind.key, cicloAno, triNum);
      const odtBlob = gerarBlobOdtFichaIdNativoSMM(ind.key, cicloAno, triNum);
      const bytes = new Uint8Array(await odtBlob.arrayBuffer());
      entries.push({ path: `${ind.fileSlug}_${serie.effectiveTri}TRIM${serie.effectiveCiclo}.odt`, bytes, date: now });
    }
    const zip = gerarBlobZip(entries);
    const zipName = `SGQ_FICHAS_ID_${triNum}TRIM${cicloAno}.zip`;
    let ok = false;
    if (typeof baixarBlobGenerico === 'function') ok = baixarBlobGenerico(zipName, zip);
    else {
      const u = URL.createObjectURL(zip);
      const a = document.createElement('a'); a.href = u; a.download = zipName; document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); } catch (e) {} try { URL.revokeObjectURL(u); } catch (e) {} }, 4000);
      ok = true;
    }
    if (ok && typeof mostrarToast === 'function') mostrarToast(`📦 Pacote ${zipName} com as ${entries.length} .ODT baixado!`);
  } catch (err) {
    if (typeof mostrarToast === 'function') mostrarToast('❌ Erro ao gerar pacote .ZIP/.ODT: ' + (err?.message || err));
  }
}

async function imprimirFichaIdOficialA4SMM(indKey, cicloAno, triNum) {
  if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
    await garantirSubMouraSeedCarregadoSMM();
  }
  const pa = document.getElementById('printArea');
  if (!pa) return;
  pa.classList.remove('is-multipage-print');
  pa.innerHTML = montarHtmlFichaIdOficialA4SMM(indKey, cicloAno, triNum);
  setTimeout(() => { window.print(); }, 60);
}

async function imprimirPacote6FichasIdA4SMM(cicloAno, triNum) {
  if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
    await garantirSubMouraSeedCarregadoSMM();
  }
  const pa = document.getElementById('printArea');
  if (!pa) return;
  pa.classList.add('is-multipage-print');
  pa.innerHTML = SMM_SGQ_INDICADORES_OFICIAIS.map(ind => montarHtmlFichaIdOficialA4SMM(ind.key, cicloAno, triNum)).join('');
  setTimeout(() => { window.print(); }, 80);
}

async function abrirPreviaFichaIdOficialSMM(indKey, cicloAno, triNum) {
  if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
    await garantirSubMouraSeedCarregadoSMM();
  }
  const def = (!Number.isFinite(Number(cicloAno)) || Number(triNum) < 1 || Number(triNum) > 4)
    ? detectarCicloTriSgqPadraoSMM()
    : null;
  const anoUse = def ? def.ciclo : Number(cicloAno);
  const triUse = def ? def.tri : Number(triNum);
  const { indCfg, effectiveCiclo, effectiveTri, recuou } = obterSerie4TrimestresIndicadorSMM(indKey, anoUse, triUse);
  const recBadge = recuou ? ` (Recuo auto → ${effectiveTri}TRIM${effectiveCiclo})` : '';
  const zoomPctId = obterZoomSubMouraV54();
  document.getElementById('sgqIdPreviewTitle').textContent = `📄 ${indCfg.fileSlug}_${effectiveTri}TRIM${effectiveCiclo} — Prévia Fiel A4${recBadge}`;
  document.getElementById('sgqIdPreviewBody').innerHTML = montarHtmlFichaIdOficialA4SMM(indKey, anoUse, triUse);
  document.getElementById('sgqIdPreviewFoot').innerHTML = `
    <div style="display:inline-flex;align-items:center;gap:4px;margin-right:auto;" title="Ajustar zoom visual da prévia">
      <button type="button" class="btn btn-xs" style="padding:2px 8px;font-weight:800;" onclick="ajustarZoomSubMouraV54(-15)">A−</button>
      <button id="sgqIdZoomPctLblV54" type="button" class="btn btn-xs btn-ghost mono" style="padding:2px 7px;" onclick="definirZoomSubMouraV54(100)">${zoomPctId}%</button>
      <button type="button" class="btn btn-xs" style="padding:2px 8px;font-weight:800;" onclick="ajustarZoomSubMouraV54(15)">A+</button>
    </div>
    <button type="button" class="btn" onclick="fecharModal('sgqIdPreviewBackdrop')">Fechar</button>
    <button type="button" class="btn btn-info" onclick="baixarFichaIdOdtSMM('${indKey}', ${anoUse}, ${triUse})">📝 Baixar .ODT (Editável)</button>
    <button type="button" class="btn btn-primary" style="font-weight:800;" onclick="imprimirFichaIdOficialA4SMM('${indKey}', ${anoUse}, ${triUse})">🖨️ Imprimir / Salvar PDF A4</button>`;
  document.getElementById('sgqIdPreviewBackdrop')?.classList.add('open');
  aplicarZoomPreviaFichaIdV54();
}

// -----------------------------------------------------------------------------
// 6. PAINEL DE APRESENTAÇÃO TRIMESTRAL NO PAINEL COMANDO
// -----------------------------------------------------------------------------
function abrirApresentacaoSgqNoComando() {
  if (!document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
    if (typeof abrirWorkspaceSecao === 'function') abrirWorkspaceSecao();
  }
  if (typeof trocarSubAbaSecao === 'function') trocarSubAbaSecao('comando');
  if (typeof trocarSubPainelComando === 'function') trocarSubPainelComando('apresentacao');
}

function salvarCfgFichaIdSMM(field, val) {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!sectionData.sgqIdConfig || typeof sectionData.sgqIdConfig !== 'object') sectionData.sgqIdConfig = {};
  sectionData.sgqIdConfig[field] = field === 'signatoryName' ? String(val || '').trim().toUpperCase() : String(val || '').trim();
  if (typeof salvarDadosSecaoNuvem === 'function') salvarDadosSecaoNuvem();
}

function salvarTextoAnaliseFichaIdSMM(indKey, cicloAno, triNum, field, val) {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!sectionData.sgqIdTexts || typeof sectionData.sgqIdTexts !== 'object') sectionData.sgqIdTexts = {};
  const k = `${cicloAno}|${triNum}|${indKey}`;
  if (!sectionData.sgqIdTexts[k]) sectionData.sgqIdTexts[k] = {};
  sectionData.sgqIdTexts[k][field] = String(val || '').trim() || 'x-x-x';
  if (typeof salvarDadosSecaoNuvem === 'function') salvarDadosSecaoNuvem();
}

function salvarOverrideFichaIdSMM(indKey, cicloAno, triNum, rawVal) {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!sectionData.sgqIdOverrides || typeof sectionData.sgqIdOverrides !== 'object') sectionData.sgqIdOverrides = {};
  if (!sectionData.sgqIdOverrides[indKey]) sectionData.sgqIdOverrides[indKey] = {};
  const seedKey = `${cicloAno}|${triNum}`;
  const clean = String(rawVal || '').trim().replace('%', '').replace(',', '.');
  if (!clean) {
    delete sectionData.sgqIdOverrides[indKey][seedKey];
  } else {
    const num = Math.max(0, Math.min(100, Number(clean)));
    if (!Number.isFinite(num)) return;
    if (indKey.startsWith('ITRMET_')) {
      sectionData.sgqIdOverrides[indKey][seedKey] = { n: Number(num.toFixed(1)), a: Number((100 - num).toFixed(1)), x: 0.0 };
    } else if (indKey === 'IATEND') {
      sectionData.sgqIdOverrides[indKey][seedKey] = { p: Number(num.toFixed(1)) };
    } else {
      sectionData.sgqIdOverrides[indKey][seedKey] = { c: Number(num.toFixed(1)) };
    }
  }
  if (typeof salvarDadosSecaoNuvem === 'function') salvarDadosSecaoNuvem();
  renderizarCentralApresentacaoSgqSubMoura();
}

function detectarCicloTriSgqPadraoSMM() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  let curCiclo = y;
  let curTri = 4;
  if (m === 12) { curCiclo = y + 1; curTri = 1; }
  else if (m <= 2) { curCiclo = y; curTri = 1; }
  else if (m <= 5) { curCiclo = y; curTri = 2; }
  else if (m <= 8) { curCiclo = y; curTri = 3; }
  else { curCiclo = y; curTri = 4; }

  let cy = curCiclo;
  let ct = curTri;
  for (let steps = 0; steps < 8; steps++) {
    const ptAv = obterPontoTrimestreIndicadorSMM('IAAMT', cy, ct);
    const ptTx = obterPontoTrimestreIndicadorSMM('ITRMET_INMARSAT', cy, ct);
    if ((ptAv && ptAv.main != null) || (ptTx && ptTx.main != null)) {
      return { ciclo: cy, tri: ct };
    }
    ct -= 1;
    if (ct < 1) { ct = 4; cy -= 1; }
  }
  return m === 12 ? { ciclo: y, tri: 4 } : { ciclo: curCiclo, tri: curTri };
}

function renderizarCentralApresentacaoSgqSubMoura() {
  const box = document.getElementById('secCmdPanelApresentacao');
  if (!box) return;
  if (typeof sincronizarRespostasPesquisaAtendimentoV53 === 'function') {
    const nowSync = Date.now();
    if (!window._sgqPesqAutoSyncTs || (nowSync - window._sgqPesqAutoSyncTs) > 20000) {
      window._sgqPesqAutoSyncTs = nowSync;
      sincronizarRespostasPesquisaAtendimentoV53(true).catch(() => {});
    }
  }
  if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
    box.innerHTML = `<div class="gov-card"><div class="empty-state" style="padding:26px;">⏳ Carregando histórico 2025–2026 e indicadores SGQ...</div></div>`;
    garantirSubMouraSeedCarregadoSMM().then(() => {
      if (document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
        renderizarCentralApresentacaoSgqSubMoura();
      }
    });
    return;
  }
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  if (!sgqIdModalCiclo || !sgqIdModalTri) {
    const def = detectarCicloTriSgqPadraoSMM();
    sgqIdModalCiclo = def.ciclo;
    sgqIdModalTri = def.tri;
  }
  const cfg = obterCfgFichasIdSGQ();
  const years = Array.from(new Set([2025, 2026, 2027, new Date().getFullYear(), new Date().getFullYear() + 1, sgqIdModalCiclo])).sort();

  const cardsHtml = SMM_SGQ_INDICADORES_OFICIAIS.map(indRaw => {
    const ind = obterIndicadorOficialComMetaSMM(indRaw.key);
    const { points, currentPt, effectiveCiclo, effectiveTri, recuou } = obterSerie4TrimestresIndicadorSMM(ind.key, sgqIdModalCiclo, sgqIdModalTri);
    const val = currentPt?.main;
    const okMeta = val == null ? true : val >= ind.metaPct;
    const texts = obterTextosAnaliseFichaIdSMM(ind.key, effectiveCiclo, effectiveTri);
    const seedKeyReq = `${sgqIdModalCiclo}|${sgqIdModalTri}`;
    const hasOvReq = Boolean(sectionData?.sgqIdOverrides?.[ind.key]?.[seedKeyReq]);
    const seriesBadges = points.map(p => `<span class="badge ${p.main != null && p.main < ind.metaPct ? 'badge-danger' : 'badge-muted'}" style="font-size:0.64rem;">${esc(p.label)}: <b>${formatarPctBrSMM(p.main, 1)}</b></span>`).join(' ');
    const recuoBanner = recuou
      ? `<div style="font-size:0.68rem;padding:4px 7px;border-radius:6px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.35);color:#bae6fd;">↩️ <b>${sgqIdModalTri}TRIM${sgqIdModalCiclo}</b> sem fechamento ainda → exibindo últimos 4 trimestres completos (<b>${effectiveTri}TRIM${effectiveCiclo}</b>). Ao lançar o dado de ${sgqIdModalTri}T no SGQ ou em "Ajuste %", avança sozinho.</div>`
      : '';
    const parcialBadge = currentPt?.isParcial
      ? ` <span class="badge badge-warn" style="font-size:0.60rem;">🟡 PARCIAL (atualiza todo dia)</span>`
      : '';
    const toggleFonteBtn = currentPt?.isFrozenOfficial && currentPt?.hasSystemAlt
      ? `<button type="button" class="btn btn-xs" style="padding:1px 6px;font-size:0.65rem;" onclick="alternarFonteOficialSistemaFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri})" title="Trocar este trimestre assinado pelo valor calculado pelas comparações do sistema">↻ Recalcular pelo sistema (${formatarPctBrSMM(currentPt.systemAltVal, 1)})</button>`
      : (currentPt?.canRevertOfficial
        ? `<button type="button" class="btn btn-xs btn-info" style="padding:1px 6px;font-size:0.65rem;" onclick="alternarFonteOficialSistemaFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri})" title="Restaurar o valor oficial dos PDFs assinados">🔒 Voltar ao Oficial</button>`
        : '');

    return `
      <div class="sgq-id-card ${!okMeta ? 'below-meta' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
          <div>
            <strong style="font-size:0.86rem;color:var(--accent);">${esc(ind.fileSlug)}${recuou ? ` <span class="badge badge-info" style="font-size:0.62rem;">${effectiveTri}T/${effectiveCiclo}</span>` : ''}${parcialBadge}</strong>
            <div style="font-size:0.71rem;color:var(--text-muted);">${esc(ind.nome)}</div>
          </div>
          <span class="badge ${val == null ? 'badge-muted' : (okMeta ? 'badge-success' : 'badge-danger')}" style="font-size:0.76rem;">
            ${formatarPctBrSMM(val, ind.key === 'IAAMT' ? 2 : 1)} <small style="opacity:0.85;">(${esc(ind.metaLabel)})</small>
          </span>
        </div>
        ${recuoBanner}
        <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">${seriesBadges}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;font-size:0.69rem;color:var(--text-muted);">
          <span style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">Origem: <b>${esc(currentPt?.source || '—')}</b> ${toggleFonteBtn}</span>
          <div style="display:inline-flex;align-items:center;gap:4px;">
            <span>Ajuste ${sgqIdModalTri}T%:</span>
            <input class="inline-input mono" style="width:76px;text-align:center;" type="text" value="${hasOvReq && !recuou && val != null ? String(val).replace('.', ',') : ''}" placeholder="${recuou ? `Lançar ${sgqIdModalTri}T` : 'Auto'}" onchange="salvarOverrideFichaIdSMM('${ind.key}', ${sgqIdModalCiclo}, ${sgqIdModalTri}, this.value)" title="Informe um percentual para o ${sgqIdModalTri}º TRI/${sgqIdModalCiclo} ou deixe em branco para cálculo automático" />
          </div>
        </div>
        ${!okMeta ? `<div style="font-size:0.71rem;padding:4px 7px;border-radius:6px;background:rgba(239,68,68,0.14);color:#fca5a5;">⚠️ Abaixo da meta (${esc(ind.metaLabel)}) — preencha Análise Crítica, Causas e AP/AC abaixo antes de assinar.</div>` : ''}
        <details style="font-size:0.72rem;" ${!okMeta ? 'open' : ''}>
          <summary style="cursor:pointer;font-weight:700;color:var(--text-muted);">✏️ Análise Crítica / Causas / AP ou AC — ${effectiveTri}TRIM${effectiveCiclo} (${texts.analise === 'x-x-x' ? 'padrão x-x-x' : 'preenchida'})</summary>
          <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px;">
            <div class="field"><label>Análise Crítica</label><input class="inline-input" type="text" value="${esc(texts.analise)}" onchange="salvarTextoAnaliseFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri}, 'analise', this.value)" /></div>
            <div class="field"><label>Causas</label><input class="inline-input" type="text" value="${esc(texts.causas)}" onchange="salvarTextoAnaliseFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri}, 'causas', this.value)" /></div>
            <div class="field"><label>Ações Decorrentes (AP ou AC)</label><input class="inline-input" type="text" value="${esc(texts.acoes)}" onchange="salvarTextoAnaliseFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri}, 'acoes', this.value)" /></div>
            <div class="field"><label>Andamento das Ações Anteriormente Propostas</label><input class="inline-input" type="text" value="${esc(texts.andamento)}" onchange="salvarTextoAnaliseFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri}, 'andamento', this.value)" /></div>
          </div>
        </details>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:auto;padding-top:4px;border-top:1px solid var(--border);">
          <button type="button" class="btn btn-xs btn-info" onclick="abrirPreviaFichaIdOficialSMM('${ind.key}', ${sgqIdModalCiclo}, ${sgqIdModalTri})">👁️ Prévia Fiel A4</button>
          <button type="button" class="btn btn-xs btn-primary" onclick="imprimirFichaIdOficialA4SMM('${ind.key}', ${sgqIdModalCiclo}, ${sgqIdModalTri})">🖨️ PDF A4</button>
          <button type="button" class="btn btn-xs btn-success" onclick="baixarFichaIdOdtSMM('${ind.key}', ${sgqIdModalCiclo}, ${sgqIdModalTri})">📝 .ODT</button>
        </div>
      </div>`;
  }).join('');

  box.innerHTML = `
    <div class="gov-card" style="display:flex;flex-direction:column;gap:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div>
          <h4 style="margin:0;color:var(--accent);font-size:0.96rem;">📽️ Apresentação dos Indicadores de Desempenho - ID &amp; Planilhas do Sub</h4>
          <div style="font-size:0.75rem;color:var(--text-muted);margin-top:2px;">
            Geração fiel das <b>7 Fichas Oficiais SGQ (.PDF A4 / .ODT)</b> (incluindo <b>IATEND — Atendimento ao Cliente</b>) integradas aos Gráficos SGQ e às <b>Planilhas SafetyNET e SafetyCast-Iridium (.ODS / .XLSX)</b>.
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="imprimirPacote6FichasIdA4SMM(${sgqIdModalCiclo}, ${sgqIdModalTri})">🖨️ Pacote 7 Fichas (PDF A4)</button>
          <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="baixarPacote6FichasIdZipOdtSMM(${sgqIdModalCiclo}, ${sgqIdModalTri})">📦 Baixar 7 Fichas (.ZIP de .ODT)</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:9px;">
        <div class="field">
          <label>Ciclo / Ano</label>
          <select class="inline-input" onchange="sgqIdModalCiclo=Number(this.value);renderizarCentralApresentacaoSgqSubMoura()">
            ${years.map(y => `<option value="${y}" ${y === sgqIdModalCiclo ? 'selected' : ''}>${y}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Trimestre</label>
          <select class="inline-input" onchange="sgqIdModalTri=Number(this.value);renderizarCentralApresentacaoSgqSubMoura()">
            ${[1, 2, 3, 4].map(t => `<option value="${t}" ${t === sgqIdModalTri ? 'selected' : ''}>${t}º TRIM (${t}TRIM${sgqIdModalCiclo})</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Data da Ficha</label>
          <input class="inline-input" type="date" value="${esc(cfg.reportDateIso)}" onchange="salvarCfgFichaIdSMM('reportDateIso', this.value)" />
        </div>
        <div class="field">
          <label>Signatário (Nome)</label>
          <input class="inline-input" type="text" value="${esc(cfg.signatoryName)}" onchange="salvarCfgFichaIdSMM('signatoryName', this.value)" />
        </div>
        <div class="field">
          <label>Posto</label>
          <input class="inline-input" type="text" value="${esc(cfg.signatoryRank)}" onchange="salvarCfgFichaIdSMM('signatoryRank', this.value)" />
        </div>
        <div class="field">
          <label>Cargo / Função</label>
          <input class="inline-input" type="text" value="${esc(cfg.signatoryTitle)}" onchange="salvarCfgFichaIdSMM('signatoryTitle', this.value)" />
        </div>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:6px 9px;border-radius:8px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.32);">
        <span style="font-size:0.75rem;font-weight:800;color:#6ee7b7;">🛰️ Planilhas Automáticas do Serviço (SafetyNET &amp; Iridium):</span>
        <button type="button" class="btn btn-xs btn-info" onclick="abrirModalPlanilhasSubMoura('INMARSAT', ${sgqIdModalCiclo})">👁️ Abrir / Conferir Planilhas</button>
        <button type="button" class="btn btn-xs btn-success" onclick="baixarPlanilhaSubMouraOds('INMARSAT', ${sgqIdModalCiclo})">📗 SafetyNET ${sgqIdModalCiclo} (.ODS)</button>
        <button type="button" class="btn btn-xs btn-success" onclick="baixarPlanilhaSubMouraOds('IRIDIUM', ${sgqIdModalCiclo})">📗 SafetyCast-Iridium ${sgqIdModalCiclo} (.ODS)</button>
        <button type="button" class="btn btn-xs" onclick="trocarSubAbaSecao('graficos')">📊 Ir p/ Gráficos SGQ</button>
      </div>
    </div>

    <div class="sgq-id-grid">${cardsHtml}</div>`;
}

// -----------------------------------------------------------------------------
// 7. DOCUMENTO OFICIAL DA PAPELETA DE CAPACITAÇÃO (.ODT & VÍNCULO COM OS)
// -----------------------------------------------------------------------------
function encontrarOsVinculadaAPapeletaSMM(sh) {
  if (!sh || typeof adestData === 'undefined' || !Array.isArray(adestData?.orders)) return null;
  return adestData.orders.find(o => o && o.sheetId === sh.id)
    || adestData.orders.find(o => o && sh.personId && o.personId === sh.personId)
    || null;
}

function encontrarPapeletaVinculadaAOsSMM(order) {
  if (!order || typeof adestData === 'undefined' || !Array.isArray(adestData?.sheets)) return null;
  if (order.sheetId) {
    const exact = adestData.sheets.find(s => s && s.id === order.sheetId);
    if (exact) return exact;
  }
  if (order.personId) {
    return adestData.sheets.find(s => s && s.personId === order.personId) || null;
  }
  return null;
}

function gerarBlobOdtPapeletaSMM(sh) {
  if (!sh || typeof gerarBlobZip !== 'function') throw new Error('gerarBlobZip indisponível');
  const enc = new TextEncoder();
  const now = new Date();
  const osCfg = (typeof adestData !== 'undefined' && adestData?.osConfig) ? adestData.osConfig : {
    directorName: 'ALEXANDRE FONSECA DE AZEREDO',
    directorRank: 'Capitão de Mar e Guerra',
    directorTitle: 'Diretor',
    sectionHeadName: 'Fellipe ROMÃO Sousa Correia',
    sectionHeadRank: 'Capitão-Tenente (T)',
    sectionHeadTitle: 'Encarregado da Seção de Previsão'
  };
  const osVinc = encontrarOsVinculadaAOsSMM_Compat(sh);
  const items = Array.isArray(sh.items) ? sh.items : [];
  const isLeitura = it => /leitura|adestramento/i.test(String(it?.group || ''));
  const tarefas = items.filter(it => !isLeitura(it));
  const leituras = items.filter(it => isLeitura(it));
  const isBlank = String(sh.nomeGuerra || '').includes('____');
  const roleTitle = sh.roleName === 'Supervisor' ? 'Supervisor / Analista e Auxiliar do SMM' : `${sh.roleName || ''} do SMM`;
  const inicioTxt = sh.createdAt ? (typeof formatDateBR === 'function' ? formatDateBR(sh.createdAt.slice(0, 10)) : sh.createdAt.slice(0, 10)) : '___/___/_____';
  const milNome = isBlank ? 'MIL avaliado' : `${sh.rank || ''} ${sh.nomeGuerra || ''}`.trim();

  const brasaoBytes = base64ParaUint8SMM(typeof BRASAO_CHM_SGQ_DATA_URL === 'string' ? BRASAO_CHM_SGQ_DATA_URL : '');

  let lastGrp = '';
  const tarefasRowsXml = tarefas.map(it => {
    let grpRow = '';
    const g = String(it.group || '').trim();
    if (g && g !== lastGrp) {
      lastGrp = g;
      grpRow = `<table:table-row><table:table-cell table:style-name="CeGrp" table:number-columns-spanned="4"><text:p text:style-name="PBold">${escapeXmlOdfSMM(g.toUpperCase())}</text:p></table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>`;
    }
    const sit = it.done ? 'APTO' : (isBlank ? '' : 'PENDENTE');
    const dtStr = it.date ? (typeof formatDateBR === 'function' ? formatDateBR(it.date) : it.date) : '';
    return `${grpRow}<table:table-row>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="P">${escapeXmlOdfSMM(it.text || '')}</text:p></table:table-cell>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="PCtr">${escapeXmlOdfSMM(sit)}</text:p></table:table-cell>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="PCtr">${escapeXmlOdfSMM(dtStr)}</text:p></table:table-cell>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="P">${escapeXmlOdfSMM(it.instructor || '')}</text:p></table:table-cell>
    </table:table-row>`;
  }).join('');

  const leitRowsXml = leituras.map(it => {
    const sit = it.done ? 'APTO' : (isBlank ? '' : 'PENDENTE');
    const dtStr = it.date ? (typeof formatDateBR === 'function' ? formatDateBR(it.date) : it.date) : '';
    return `<table:table-row>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="P">${escapeXmlOdfSMM(it.text || '')}</text:p></table:table-cell>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="PCtr">${escapeXmlOdfSMM(sit)}</text:p></table:table-cell>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="PCtr">${escapeXmlOdfSMM(dtStr)}</text:p></table:table-cell>
    </table:table-row>`;
  }).join('');

  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0">
  <office:styles><style:style style:name="Standard" style:family="paragraph"><style:text-properties style:font-name="Times New Roman" fo:font-size="9.5pt" fo:color="#000000"/></style:style></office:styles>
  <office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="1.3cm" fo:margin-bottom="1.3cm" fo:margin-left="1.5cm" fo:margin-right="1.5cm"/></style:page-layout></office:automatic-styles>
  <office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles>
</office:document-styles>`;

  const osRefLine = osVinc
    ? `<text:p text:style-name="PBold">Documento vinculado: Ordem de Serviço nº ${escapeXmlOdfSMM(osVinc.osNumber || '___')}/${escapeXmlOdfSMM(osVinc.osYear || new Date().getFullYear())}${osVinc.nup ? ` (NUP ${escapeXmlOdfSMM(osVinc.nup)})` : ''}</text:p>`
    : '';

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:automatic-styles>
    <style:style style:name="Tbl" style:family="table"><style:table-properties style:width="18cm" table:align="center" table:border-model="collapsing"/></style:style>
    <style:style style:name="C1" style:family="table-column"><style:table-column-properties style:column-width="10.2cm"/></style:style>
    <style:style style:name="C2" style:family="table-column"><style:table-column-properties style:column-width="2.1cm"/></style:style>
    <style:style style:name="C3" style:family="table-column"><style:table-column-properties style:column-width="2.3cm"/></style:style>
    <style:style style:name="C4" style:family="table-column"><style:table-column-properties style:column-width="3.4cm"/></style:style>
    <style:style style:name="C2L" style:family="table-column"><style:table-column-properties style:column-width="13.6cm"/></style:style>
    <style:style style:name="CSig" style:family="table-column"><style:table-column-properties style:column-width="9cm"/></style:style>
    <style:style style:name="Ce" style:family="table-cell"><style:table-cell-properties fo:border="0.06pt solid #000000" fo:padding="0.07cm"/></style:style>
    <style:style style:name="CeH" style:family="table-cell"><style:table-cell-properties fo:background-color="#E2E8F0" fo:border="0.06pt solid #000000" fo:padding="0.08cm"/></style:style>
    <style:style style:name="CeGrp" style:family="table-cell"><style:table-cell-properties fo:background-color="#F1F5F9" fo:border="0.06pt solid #000000" fo:padding="0.07cm"/></style:style>
    <style:style style:name="CeNone" style:family="table-cell"><style:table-cell-properties fo:border="none" fo:padding="0.1cm"/></style:style>
    <style:style style:name="P" style:family="paragraph"><style:text-properties style:font-name="Times New Roman" fo:font-size="9pt"/></style:style>
    <style:style style:name="PBold" style:family="paragraph"><style:text-properties style:font-name="Times New Roman" fo:font-size="9pt" fo:font-weight="bold"/></style:style>
    <style:style style:name="PCtr" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Times New Roman" fo:font-size="9pt"/></style:style>
    <style:style style:name="PTit" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Times New Roman" fo:font-size="10.5pt" fo:font-weight="bold"/></style:style>
  </office:automatic-styles>
  <office:body>
    <office:text>
      <text:p text:style-name="PTit">${brasaoBytes.length ? '<draw:frame draw:name="Brasao" text:anchor-type="as-char" svg:width="1.1cm" svg:height="1.65cm"><draw:image xlink:href="Pictures/brasao_chm.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/></draw:frame>' : ''}</text:p>
      <text:p text:style-name="PTit">MARINHA DO BRASIL</text:p>
      <text:p text:style-name="PTit">CENTRO DE HIDROGRAFIA DA MARINHA</text:p>
      <text:p text:style-name="PTit">DIVISÃO DE PREVISÕES METEOCEANOGRÁFICAS</text:p>
      <text:p text:style-name="PTit">CAPACITAÇÃO PARA O SERVIÇO METEOROLÓGICO MARINHO (SMM)</text:p>
      <text:p text:style-name="P">Função: ${escapeXmlOdfSMM(roleTitle)}   |   Início da avaliação: ${escapeXmlOdfSMM(inicioTxt)}</text:p>
      <text:p text:style-name="P">Avaliado: ${escapeXmlOdfSMM(milNome)}</text:p>
      ${osRefLine}
      <text:p text:style-name="P">Solicita-se aos responsáveis pela avaliação, indicar como APTO ou NÃO APTO ao lado dos itens a seguir, de acordo com as tarefas atribuídas à função pretendida, conforme a Ordem Interna 40-03D do CHM.</text:p>
      <table:table table:name="Tarefas" table:style-name="Tbl">
        <table:table-column table:style-name="C1"/><table:table-column table:style-name="C2"/><table:table-column table:style-name="C3"/><table:table-column table:style-name="C4"/>
        <table:table-row>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PBold">Tarefa</text:p></table:table-cell>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PCtr">Situação</text:p></table:table-cell>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PCtr">Data</text:p></table:table-cell>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PBold">Rubrica / Avaliador</text:p></table:table-cell>
        </table:table-row>
        ${tarefasRowsXml}
      </table:table>
      ${leituras.length ? `
      <table:table table:name="Leituras" table:style-name="Tbl">
        <table:table-column table:style-name="C2L"/><table:table-column table:style-name="C2"/><table:table-column table:style-name="C3"/>
        <table:table-row>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PBold">Adestramentos e leituras necessárias</text:p></table:table-cell>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PCtr">Situação</text:p></table:table-cell>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PCtr">Data</text:p></table:table-cell>
        </table:table-row>
        ${leitRowsXml}
      </table:table>` : ''}
      ${sh.supervisorNote ? `<text:p text:style-name="P">Parecer do Supervisor: ${escapeXmlOdfSMM(sh.supervisorNote)}</text:p>` : ''}
      <text:p text:style-name="P"/>
      <table:table table:name="Assinaturas" table:style-name="Tbl">
        <table:table-column table:style-name="CSig"/><table:table-column table:style-name="CSig"/>
        <table:table-row>
          <table:table-cell table:style-name="CeNone"><text:p text:style-name="PCtr">___________________________________</text:p><text:p text:style-name="PCtr">${escapeXmlOdfSMM(milNome)}</text:p><text:p text:style-name="PCtr">Militar Avaliado</text:p></table:table-cell>
          <table:table-cell table:style-name="CeNone"><text:p text:style-name="PCtr">___________________________________</text:p><text:p text:style-name="PCtr">${escapeXmlOdfSMM(osCfg.sectionHeadName)}</text:p><text:p text:style-name="PCtr">${escapeXmlOdfSMM(osCfg.sectionHeadRank)} — ${escapeXmlOdfSMM(osCfg.sectionHeadTitle)}</text:p></table:table-cell>
        </table:table-row>
      </table:table>
      <text:p text:style-name="PCtr">APROVO A CAPACITAÇÃO PARA CONSTAR NA ORDEM DE SERVIÇO DO SMM.</text:p>
      <text:p text:style-name="PCtr">___________________________________</text:p>
      <text:p text:style-name="PCtr">${escapeXmlOdfSMM(osCfg.directorName)}</text:p>
      <text:p text:style-name="PCtr">${escapeXmlOdfSMM(osCfg.directorRank)} — ${escapeXmlOdfSMM(osCfg.directorTitle)} do CHM</text:p>
    </office:text>
  </office:body>
</office:document-content>`;

  const manifestEntries = [
    `<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>`,
    `<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="settings.xml" manifest:media-type="text/xml"/>`
  ];
  const metaXml = typeof gerarMetaXmlOdfSMM === 'function'
    ? gerarMetaXmlOdfSMM(`Papeleta de Capacitacao - ${milNome}`)
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:meta/></office:document-meta>`;
  const settingsXml = typeof gerarSettingsXmlOdfSMM === 'function'
    ? gerarSettingsXmlOdfSMM()
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-settings xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:settings/></office:document-settings>`;
  const entries = [
    { path: 'mimetype', bytes: enc.encode('application/vnd.oasis.opendocument.text'), date: now },
    { path: 'content.xml', bytes: enc.encode(contentXml), date: now },
    { path: 'styles.xml', bytes: enc.encode(stylesXml), date: now },
    { path: 'meta.xml', bytes: enc.encode(metaXml), date: now },
    { path: 'settings.xml', bytes: enc.encode(settingsXml), date: now }
  ];
  if (brasaoBytes.length) {
    entries.push({ path: 'Pictures/brasao_chm.png', bytes: brasaoBytes, date: now });
    manifestEntries.push(`<manifest:file-entry manifest:full-path="Pictures/brasao_chm.png" manifest:media-type="image/png"/>`);
  }
  const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  ${manifestEntries.join('\n  ')}
</manifest:manifest>`;
  entries.push({ path: 'META-INF/manifest.xml', bytes: enc.encode(manifestXml), date: now });
  const zipBlob = gerarBlobZip(entries);
  return new Blob([zipBlob], { type: 'application/vnd.oasis.opendocument.text' });
}

function encontrarOsVinculadaAOsSMM_Compat(sh) {
  return encontrarOsVinculadaAPapeletaSMM(sh);
}

async function baixarPapeletaOficialOdt(sheetId) {
  try {
    if (typeof BRASAO_CHM_SGQ_DATA_URL === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
      await garantirSubMouraSeedCarregadoSMM();
    }
    const sh = (typeof adestData !== 'undefined' && Array.isArray(adestData?.sheets)) ? adestData.sheets.find(s => s.id === sheetId) : null;
    if (!sh) return;
    const blob = gerarBlobOdtPapeletaSMM(sh);
    const ng = String(sh.nomeGuerra || 'MILITAR').replace(/\s+/g, '_');
    const nome = `Papeleta_Capacitacao_${ng}.odt`;
    let ok = false;
    if (typeof baixarBlobGenerico === 'function') ok = baixarBlobGenerico(nome, blob);
    else {
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); } catch (e) {} try { URL.revokeObjectURL(u); } catch (e) {} }, 4000);
      ok = true;
    }
    if (ok && typeof mostrarToast === 'function') mostrarToast(`📝 Documento ${nome} baixado em .ODT!`);
  } catch (err) {
    if (typeof mostrarToast === 'function') mostrarToast('❌ Erro ao gerar Papeleta .ODT: ' + (err?.message || err));
  }
}

function imprimirDossieOsEPapeletaA4(orderOrObj, sheetId = '') {
  const osObj = (typeof orderOrObj === 'string' && typeof adestData !== 'undefined')
    ? (adestData.orders || []).find(o => o.id === orderOrObj) : orderOrObj;
  let sh = sheetId && typeof adestData !== 'undefined'
    ? (adestData.sheets || []).find(s => s.id === sheetId) : null;
  if (!sh && osObj) sh = encontrarPapeletaVinculadaAOsSMM(osObj);
  if (!osObj && !sh) return;

  const pa = document.getElementById('printArea');
  if (!pa) return;
  pa.classList.add('is-multipage-print');
  const parts = [];
  if (osObj && typeof montarHtmlOsOficialA4 === 'function') {
    parts.push(`<div class="smm-a4-page-break">${montarHtmlOsOficialA4(osObj)}</div>`);
  }
  if (sh && typeof montarHtmlPapeletaA4 === 'function') {
    parts.push(`<div>${montarHtmlPapeletaA4(sh, { osVinculada: osObj || null })}</div>`);
  }
  pa.innerHTML = parts.join('');
  setTimeout(() => { window.print(); }, 80);
}

function imprimirOsMaisPapeletaModalActual() {
  const osObj = typeof lerDadosModalOs === 'function' ? lerDadosModalOs() : null;
  if (!osObj) return;
  const sh = encontrarPapeletaVinculadaAOsSMM(osObj);
  if (!sh) {
    if (typeof mostrarToast === 'function') mostrarToast('ℹ️ Nenhuma Papeleta vinculada a este militar/OS ainda — imprimindo somente a OS.');
    if (typeof imprimirOsAdestA4 === 'function') imprimirOsAdestA4();
    return;
  }
  imprimirDossieOsEPapeletaA4(osObj, sh.id);
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('afterprint', () => {
    document.getElementById('printArea')?.classList.remove('is-multipage-print');
  });
}

// -----------------------------------------------------------------------------
// 8. IMPORTADOR OCULTO DA PLANILHA ATUAL DO SUB MOURA (.ODS / .XLSX) (v54.4)
// -----------------------------------------------------------------------------
function _decodificarXmlEntidadesSMM(str) {
  return String(str ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

async function lerEntradasZipPlanilhaSubMouraV54(arrayBuffer) {
  const u8 = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Arquivo inválido (estrutura ZIP .ODS/.XLSX não encontrada).');
  const cdEntries = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder('utf-8');
  const entries = new Map();

  for (let i = 0; i < cdEntries; i++) {
    if (dv.getUint32(off, true) !== 0x02014b50) break;
    const compMethod = dv.getUint16(off + 10, true);
    const compSize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const commentLen = dv.getUint16(off + 32, true);
    const localOff = dv.getUint32(off + 42, true);
    const name = dec.decode(u8.subarray(off + 46, off + 46 + nameLen));
    off += 46 + nameLen + extraLen + commentLen;
    if (!/(\.xml|\.rels)$/i.test(name)) continue;

    const lNameLen = dv.getUint16(localOff + 26, true);
    const lExtraLen = dv.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    const raw = u8.subarray(dataStart, dataStart + compSize);
    if (compMethod === 0) {
      entries.set(name, dec.decode(raw));
    } else if (compMethod === 8) {
      if (typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(raw);
        writer.close();
        const buf = await new Response(ds.readable).arrayBuffer();
        entries.set(name, dec.decode(buf));
      } else if (typeof require === 'function') {
        const zlib = require('zlib');
        entries.set(name, zlib.inflateRawSync(raw).toString('utf8'));
      } else {
        throw new Error('Navegador sem suporte a DecompressionStream para descompactar planilha.');
      }
    }
  }
  return entries;
}

function extrairMatrizesOdsXmlV54(contentXml) {
  const xml = String(contentXml || '');
  const tables = [];
  const rxTbl = /<table:table\b[^>]*table:name="([^"]+)"[^>]*>([\s\S]*?)<\/table:table>/gi;
  let tm;
  while ((tm = rxTbl.exec(xml)) !== null) {
    const sheetName = _decodificarXmlEntidadesSMM(tm[1]);
    const body = tm[2];
    const matrix = [];
    const rxRow = /<table:table-row\b([^>]*)>([\s\S]*?)<\/table:table-row>/gi;
    let rm;
    while ((rm = rxRow.exec(body)) !== null) {
      const rowAttrs = rm[1] || '';
      const rowRep = Math.min(200, Math.max(1, Number((rowAttrs.match(/table:number-rows-repeated="(\d+)"/i) || [])[1] || 1)));
      const rowXml = rm[2] || '';
      const cells = [];
      const rxCell = /<table:(?:covered-)?table-cell\b([^>]*?)(?:\/>|>([\s\S]*?)<\/table:(?:covered-)?table-cell>)/gi;
      let cm;
      while ((cm = rxCell.exec(rowXml)) !== null) {
        const cAttrs = cm[1] || '';
        const cInner = cm[2] || '';
        const colRep = Math.min(40, Math.max(1, Number((cAttrs.match(/table:number-columns-repeated="(\d+)"/i) || [])[1] || 1)));
        const txt = _decodificarXmlEntidadesSMM(cInner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
        for (let k = 0; k < colRep && cells.length < 48; k++) cells.push(txt);
      }
      while (cells.length && !cells[cells.length - 1]) cells.pop();
      if (cells.length) {
        for (let r = 0; r < rowRep && matrix.length < 400; r++) matrix.push(cells);
      }
    }
    if (matrix.length) tables.push({ name: sheetName, rows: matrix });
  }
  return tables;
}

function _excelColRefParaIdxV54(ref) {
  const letters = String(ref || '').replace(/[^A-Z]/gi, '').toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) col = col * 26 + (letters.charCodeAt(i) - 64);
  return Math.max(0, col - 1);
}

function _converterValorCelulaXlsxV54(rawVal, typeAttr, isFirstCol = false) {
  const s = String(rawVal ?? '').trim();
  if (!s) return '';
  if (typeAttr === 's' || typeAttr === 'str' || typeAttr === 'inlineStr' || typeAttr === 'b') return s;
  if (/^\d+(?:\.\d+)?$/.test(s)) {
    const num = Number(s);
    if (isFirstCol && num > 40000 && num < 70000) {
      const wholeDays = Math.floor(num);
      const frac = num - wholeDays;
      const ms = Date.UTC(1899, 11, 30) + wholeDays * 86400000;
      const dt = new Date(ms);
      const d = dt.getUTCDate();
      const m = dt.getUTCMonth() + 1;
      const y = dt.getUTCFullYear();
      const totMin = Math.round(frac * 1440);
      const hh = Math.floor(totMin / 60) % 24;
      const mm = totMin % 60;
      if (totMin > 0) return `${d}/${m}/${String(y).slice(-2)} ${hh}:${String(mm).padStart(2, '0')}`;
      return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
    }
    if (!isFirstCol && num > 0 && num < 1) {
      const totMin = Math.round(num * 1440);
      const hh = String(Math.floor(totMin / 60) % 24).padStart(2, '0');
      const mm = String(totMin % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    }
  }
  return s;
}

function extrairMatrizesXlsxEntriesV54(entries) {
  const wbXml = entries.get('xl/workbook.xml') || '';
  const relsXml = entries.get('xl/_rels/workbook.xml.rels') || '';
  const sstXml = entries.get('xl/sharedStrings.xml') || '';
  const sharedStrings = [];
  if (sstXml) {
    const rxSi = /<si\b[^>]*>([\s\S]*?)<\/si>/gi;
    let m;
    while ((m = rxSi.exec(sstXml)) !== null) {
      const txt = _decodificarXmlEntidadesSMM(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      sharedStrings.push(txt);
    }
  }
  const relMap = new Map();
  const rxRel = /<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/gi;
  let rm;
  while ((rm = rxRel.exec(relsXml)) !== null) {
    let tgt = rm[2].replace(/^\/+/, '');
    if (!tgt.startsWith('xl/')) tgt = `xl/${tgt}`;
    relMap.set(rm[1], tgt);
  }
  const sheetSpecs = [];
  const rxSh = /<sheet\b[^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/gi;
  let sm;
  while ((sm = rxSh.exec(wbXml)) !== null) {
    const pathTarget = relMap.get(sm[2]);
    if (pathTarget && entries.has(pathTarget)) sheetSpecs.push({ name: _decodificarXmlEntidadesSMM(sm[1]), path: pathTarget });
  }
  if (!sheetSpecs.length) {
    for (const k of entries.keys()) {
      if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(k)) sheetSpecs.push({ name: k.split('/').pop(), path: k });
    }
  }

  return sheetSpecs.map(sp => {
    const wsXml = entries.get(sp.path) || '';
    const matrix = [];
    const rxRow = /<row\b[^>]*>([\s\S]*?)<\/row>/gi;
    let rowM;
    while ((rowM = rxRow.exec(wsXml)) !== null) {
      const cells = [];
      const rxC = /<c\b([^>]*)>([\s\S]*?)<\/c>/gi;
      let cm;
      while ((cm = rxC.exec(rowM[1])) !== null) {
        const attrs = cm[1] || '';
        const body = cm[2] || '';
        const rAttr = (attrs.match(/\br="([A-Z]+\d+)"/i) || [])[1] || '';
        const tAttr = (attrs.match(/\bt="([^"]+)"/i) || [])[1] || '';
        const colIdx = rAttr ? _excelColRefParaIdxV54(rAttr) : cells.length;
        let val = '';
        if (tAttr === 'inlineStr') {
          val = _decodificarXmlEntidadesSMM(body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
        } else {
          const vMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/i);
          const rawV = vMatch ? _decodificarXmlEntidadesSMM(vMatch[1]) : '';
          if (tAttr === 's' && /^\d+$/.test(rawV)) val = sharedStrings[Number(rawV)] || '';
          else val = _converterValorCelulaXlsxV54(rawV, tAttr, colIdx === 0);
        }
        while (cells.length <= colIdx) cells.push('');
        cells[colIdx] = val;
      }
      while (cells.length && !cells[cells.length - 1]) cells.pop();
      if (cells.length) matrix.push(cells);
    }
    return { name: sp.name, rows: matrix };
  }).filter(s => s.rows.length > 0);
}

function _parseDataDiaColSubMouraV54(col0) {
  const s = String(col0 || '').trim();
  if (!s) return null;
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
  if (m) {
    let y = Number(m[3]);
    if (y < 100) y += 2000;
    const mo = Number(m[2]), d = Number(m[1]);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }
  m = s.match(/^(20\d{2})-(\d{2})-(\d{2})\b/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return null;
}

function parsearMatrizesPlanilhaSubMouraV54(sheetsList, canalHint = 'AUTO', fileName = '') {
  const sheets = Array.isArray(sheetsList) ? sheetsList : [];
  let canal = (canalHint === 'INMARSAT' || canalHint === 'IRIDIUM') ? canalHint : '';
  const fnUp = String(fileName || '').toUpperCase();
  const hdrJoined = sheets.slice(0, 2).flatMap(s => (s.rows || []).slice(0, 3).flat()).join(' ').toUpperCase();
  if (!canal) {
    if (/IRIDIUM|SAFETYCAST|TAMANHO\s*\(KB\)/.test(hdrJoined) || /IRIDIUM|SAFETYCAST/.test(fnUp)) canal = 'IRIDIUM';
    else if (/INMARSAT|EGC\s*ID/.test(hdrJoined) || /SAFETYNET|INMARSAT/.test(fnUp)) canal = 'INMARSAT';
    else canal = 'INMARSAT';
  }
  const slotPrefix = canal === 'IRIDIUM' ? 'ir' : 'sn';
  const records = {};
  let diasLidos = 0;

  sheets.forEach(sh => {
    (sh.rows || []).forEach(cells => {
      if (!Array.isArray(cells) || !cells.length) return;
      const col0 = String(cells[0] || '').trim();
      const iso = _parseDataDiaColSubMouraV54(col0);
      if (!iso) return;
      if (!records[iso]) { records[iso] = {}; diasLidos++; }

      const up0 = col0.toUpperCase();
      if (up0.includes('AVISO')) {
        const avList = [];
        for (let i = 1; i < cells.length; i += 5) {
          const ins = String(cells[i] || '').trim();
          const trm = String(cells[i + 1] || '').trim();
          const nr = String(cells[i + 2] || '').trim();
          const ref = String(cells[i + 3] || '').trim();
          const extra = String(cells[i + 4] || '').trim();
          if (!ins && !trm && !nr && !ref && !extra) continue;
          if (/^NIL\.?$/i.test(nr) && (!ins || /^NIL\.?$/i.test(ins)) && !ref) continue;
          const obj = { nr: nr || '' };
          obj[slotPrefix] = [
            /^NIL\.?$/i.test(ins) ? '' : ins,
            /^NIL\.?$/i.test(trm) ? '' : trm,
            ref,
            extra
          ];
          avList.push(obj);
        }
        if (avList.length) {
          records[iso].av = avList;
          delete records[iso].nil;
        } else if (cells.some(c => /^NIL\.?$/i.test(String(c || '').trim()))) {
          if (!records[iso].av) records[iso].nil = 1;
        }
        return;
      }

      const is07 = /(?:^|\s)0?7:25\b/.test(up0);
      const is19 = /(?:^|\s)19:25\b/.test(up0);
      if (!is07 && !is19) return;
      const c1 = String(cells[1] || '').trim();
      const c2 = String(cells[2] || '').trim();
      const c3 = String(cells[3] || '').trim();
      const c4 = String(cells[4] || '').trim();
      const c5 = String(cells[5] || '').trim();
      // Suporta layout original (col 3 = Ref, col 4 = EGC/KB) e layout exportado pelo sistema (col 3 vazio, col 4 = Ref, col 5 = EGC/KB)
      const refVal = c3 ? c3 : c4;
      const extraVal = c3 ? c4 : c5;
      if (c1 || c2 || refVal || extraVal) {
        records[iso][`${slotPrefix}${is07 ? '07' : '19'}`] = [c1, c2, refVal, extraVal];
      }
    });
  });

  return {
    canal,
    sheetsCount: sheets.length,
    diasComLinha: diasLidos,
    records
  };
}

function mesclarDadosImportadosSubMouraV54(parsed, mode = 'fill_empty', targetSecObj = null) {
  const secObj = targetSecObj || (typeof sectionData === 'object' ? sectionData : null);
  if (!secObj) throw new Error('Objeto sectionData indisponível.');
  if (!secObj.txHistoryBook || typeof secObj.txHistoryBook !== 'object') secObj.txHistoryBook = {};
  const book = secObj.txHistoryBook;
  const canal = parsed?.canal === 'IRIDIUM' ? 'IRIDIUM' : 'INMARSAT';
  const slotPrefix = canal === 'IRIDIUM' ? 'ir' : 'sn';
  const keysSlots = [`${slotPrefix}07`, `${slotPrefix}19`];
  const baseBook = typeof obterLivroTransmissoesConsolidadoSMM === 'function' ? obterLivroTransmissoesConsolidadoSMM(null) : {};
  const overwrite = mode === 'overwrite';

  let insertedDays = 0;
  let updatedDays = 0;
  let skippedExisting = 0;

  Object.keys(parsed?.records || {}).forEach(iso => {
    const src = parsed.records[iso];
    if (!src || typeof src !== 'object') return;
    const hasPayload = keysSlots.some(k => Array.isArray(src[k]) && src[k].some(Boolean)) || (Array.isArray(src.av) && src.av.length) || Boolean(src.nil);
    if (!hasPayload) return;

    const existing = baseBook[iso] || {};
    const curBookEntry = book[iso] && typeof book[iso] === 'object' ? { ...book[iso] } : {};
    let touched = false;

    keysSlots.forEach(k => {
      if (!Array.isArray(src[k]) || !src[k].some(Boolean)) return;
      const curSlot = Array.isArray(curBookEntry[k]) ? curBookEntry[k] : (Array.isArray(existing[k]) ? existing[k] : ['', '', '', '']);
      if (overwrite) {
        curBookEntry[k] = [...src[k]];
        touched = true;
      } else {
        const merged = [0, 1, 2, 3].map(idx => (curSlot[idx] ? curSlot[idx] : (src[k][idx] || '')));
        if (JSON.stringify(merged) !== JSON.stringify(curSlot)) {
          curBookEntry[k] = merged;
          touched = true;
        } else if (curSlot.some(Boolean)) {
          skippedExisting++;
        }
      }
    });

    if (Array.isArray(src.av) && src.av.length) {
      if (overwrite || !Array.isArray(existing.av) || !existing.av.length) {
        const prevAv = Array.isArray(existing.av) ? existing.av : [];
        curBookEntry.av = src.av.map((item, idx) => {
          const old = prevAv[idx] || {};
          return {
            nr: item.nr || old.nr || '',
            sn: canal === 'INMARSAT' ? (item.sn || ['', '', '', '']) : (old.sn || ['', '', '', '']),
            ir: canal === 'IRIDIUM' ? (item.ir || ['', '', '', '']) : (old.ir || ['', '', '', ''])
          };
        });
        delete curBookEntry.nil;
        touched = true;
      }
    } else if (src.nil && (overwrite || (!existing.av && !existing.nil))) {
      if (overwrite) delete curBookEntry.av;
      curBookEntry.nil = 1;
      touched = true;
    }

    if (overwrite) {
      curBookEntry._overwriteChannels = { ...(curBookEntry._overwriteChannels || {}), [canal]: true };
    }
    if (touched) {
      if (!book[iso] && !existing.sn07 && !existing.ir07) insertedDays++;
      else updatedDays++;
      book[iso] = curBookEntry;
    }
  });

  secObj.txHistoryBookUpdatedAt = new Date().toISOString();
  _subMouraBookCache.sig = '';
  return { canal, mode, insertedDays, updatedDays, skippedExisting };
}

async function extrairEMesclarArquivoPlanilhaSubMouraV54(fileOrBuf, fileName = 'planilha.ods', canalHint = 'AUTO', mode = 'fill_empty', targetSecObj = null) {
  const buf = (fileOrBuf && typeof fileOrBuf.arrayBuffer === 'function')
    ? await fileOrBuf.arrayBuffer()
    : fileOrBuf;
  const entries = await lerEntradasZipPlanilhaSubMouraV54(buf);
  const isOds = /\.ods$/i.test(fileName) || entries.has('content.xml');
  const sheets = isOds
    ? extrairMatrizesOdsXmlV54(entries.get('content.xml') || '')
    : extrairMatrizesXlsxEntriesV54(entries);
  if (!sheets.length) throw new Error('Nenhuma aba com dados legíveis encontrada no arquivo.');
  const parsed = parsearMatrizesPlanilhaSubMouraV54(sheets, canalHint, fileName);
  const stats = mesclarDadosImportadosSubMouraV54(parsed, mode, targetSecObj);
  return { ...stats, sheetsCount: parsed.sheetsCount, diasComLinha: parsed.diasComLinha };
}

async function importarPlanilhaSubMouraUiV54() {
  const fileEl = document.getElementById('cfgSubMouraImpFileV54');
  const canalHint = document.getElementById('cfgSubMouraImpCanalV54')?.value || 'AUTO';
  const mode = document.getElementById('cfgSubMouraImpModoV54')?.value || 'fill_empty';
  const diagEl = document.getElementById('cfgSubMouraImpDiagV54');
  const file = fileEl?.files?.[0];
  if (!file) {
    if (typeof mostrarToast === 'function') mostrarToast('⚠️ Selecione o arquivo .ODS ou .XLSX da planilha do Sub Moura.', 'warn');
    return null;
  }
  if (diagEl) {
    diagEl.style.display = 'block';
    diagEl.style.color = 'var(--text-muted)';
    diagEl.textContent = `⏳ Lendo ${file.name}...`;
  }
  try {
    const res = await extrairEMesclarArquivoPlanilhaSubMouraV54(file, file.name, canalHint, mode);
    if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem().catch(() => {});
    if (document.getElementById('subMouraSheetsBackdrop')?.classList.contains('open')) {
      renderizarModalPlanilhasSubMoura();
    }
    if (typeof renderizarCentralApresentacaoSgqSubMoura === 'function') {
      renderizarCentralApresentacaoSgqSubMoura();
    }
    if (diagEl) {
      diagEl.style.display = 'block';
      diagEl.style.color = 'var(--success, #10b981)';
      diagEl.textContent = `✅ Canal ${res.canal}: ${res.sheetsCount} aba(s) lida(s), ${res.insertedDays} dia(s) novo(s) e ${res.updatedDays} dia(s) atualizado(s) (modo: ${mode === 'overwrite' ? 'Sobrescrever' : 'Só vazios'}).`;
    }
    if (fileEl) fileEl.value = '';
    return res;
  } catch (e) {
    if (diagEl) {
      diagEl.style.display = 'block';
      diagEl.style.color = 'var(--danger, #f87171)';
      diagEl.textContent = `❌ Falha ao importar planilha: ${e?.message || e}`;
    }
    if (typeof mostrarToast === 'function') mostrarToast(`❌ Falha ao importar planilha: ${e?.message || e}`, 'error');
    return null;
  }
}

if (typeof renderizarLotesAvisosTransmissoes === 'function') renderizarLotesAvisosTransmissoes();
if (typeof verificarLembreteApresentacaoComando === 'function') verificarLembreteApresentacaoComando();

