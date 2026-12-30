// =============================================================================
// MÓDULO 28: PADRÃO OFICIAL DE ATENDIMENTO AO CLIENTE CH-10 (v58.0)
// Indicadores ITREC (FEID 10-02/2016) & IGSC (FEID 10-01/2021),
// Categorias Oficiais, Feriados e LIC (editáveis), Gráficos/Tabelas no padrão
// Controle_RC-CH10_2026.ods e Questionário Oficial .ODT (Word-compatible).
// PRIVACIDADE/LGPD: Zero dados pessoais (nomes/e-mails de clientes) no código.
// =============================================================================
(function (global) {
  'use strict';

  const SMM_ATEND_CATEGORIAS_CH10 = [
    'Informações SMM',
    'Cartas Sinóticas',
    'Dados BNDO',
    'Produtos Numéricos (CH-13)',
    'Cartografia e Seg. Nav (CH-30)',
    'Oceanografia (CH-11)',
    'Diversos'
  ];

  const SMM_ATEND_FERIADOS_LIC_PADRAO_V58 = [
    { date: '2025-12-22', desc: 'Recesso de Fim de Ano' },
    { date: '2025-12-23', desc: 'Recesso de Fim de Ano' },
    { date: '2025-12-24', desc: 'Véspera de Natal (Recesso)' },
    { date: '2025-12-25', desc: 'Natal (Feriado)' },
    { date: '2025-12-26', desc: 'Recesso de Fim de Ano' },
    { date: '2025-12-27', desc: 'Recesso de Fim de Ano' },
    { date: '2025-12-28', desc: 'Recesso de Fim de Ano' },
    { date: '2025-12-29', desc: 'Recesso de Fim de Ano' },
    { date: '2025-12-30', desc: 'Recesso de Fim de Ano' },
    { date: '2025-12-31', desc: 'Véspera de Ano Novo (Recesso)' },
    { date: '2026-01-01', desc: 'Confraternização Universal' },
    { date: '2026-01-02', desc: 'LICPAG' },
    { date: '2026-01-20', desc: 'São Sebastião' },
    { date: '2026-05-04', desc: 'LICPAG' },
    { date: '2026-06-10', desc: 'Licença Administrativa' },
    { date: '2026-06-11', desc: 'Dia da Marinha — Feriado' }
  ];

  const SMM_IGSC_QUESITOS_OFICIAIS_V58 = [
    { id: 'q1', label: '1) Tempo de resposta à solicitação' },
    { id: 'q2', label: '2) Clareza e objetividade das informações' },
    { id: 'q3', label: '3) Adequação às minhas necessidades' },
    { id: 'q4', label: '4) Satisfação geral com o produto' }
  ];

  let _attGrafCicloV58 = null;
  let _attGrafTriV58 = 'ALL';

  function esc(s) {
    if (typeof global.escapeHtml === 'function') return global.escapeHtml(s);
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
  }

  function toast(msg, ms) {
    if (typeof global.mostrarToast === 'function') global.mostrarToast(msg, ms);
  }

  function getSecData() {
    try {
      if (typeof sectionData === 'object' && sectionData) return sectionData;
    } catch (_) {}
    return global.sectionData && typeof global.sectionData === 'object' ? global.sectionData : null;
  }

  function getOfficialSeed() {
    try {
      if (typeof SMM_SGQ_ID_OFFICIAL_SEED === 'object' && SMM_SGQ_ID_OFFICIAL_SEED) return SMM_SGQ_ID_OFFICIAL_SEED;
    } catch (_) {}
    return global.SMM_SGQ_ID_OFFICIAL_SEED && typeof global.SMM_SGQ_ID_OFFICIAL_SEED === 'object'
      ? global.SMM_SGQ_ID_OFFICIAL_SEED
      : null;
  }

  function fmtPctBr(v, dec = 1) {
    if (v == null || !Number.isFinite(Number(v))) return '—';
    return `${Number(v).toFixed(dec).replace('.', ',')}%`;
  }

  function fmtDateBrSimple(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '').trim());
    return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '—');
  }

  function parseIsoDateLocalV58(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '').trim());
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
  }

  function dateToIsoV58(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // ---------------------------------------------------------------------------
  // 1. GESTÃO EDITÁVEL DE FERIADOS E LIC + DIAS ÚTEIS CH-10
  // ---------------------------------------------------------------------------
  function normalizarFeriadoItemV58(item) {
    if (!item) return null;
    const rawDate = typeof item === 'string' ? item : item.date;
    const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(rawDate || '').trim());
    if (!m) return null;
    const desc = typeof item === 'object' ? String(item.desc || '').trim() : '';
    return { date: m[1], desc: desc || 'Feriado / LIC' };
  }

  function obterFeriadosLicAtendimentoV58(secObj = null) {
    const sec = secObj || getSecData();
    if (!sec) return SMM_ATEND_FERIADOS_LIC_PADRAO_V58.map(x => ({ ...x }));
    if (!Array.isArray(sec.atendFeriadosLic)) {
      sec.atendFeriadosLic = SMM_ATEND_FERIADOS_LIC_PADRAO_V58.map(x => ({ ...x }));
    }
    const byDate = new Map();
    sec.atendFeriadosLic.forEach(raw => {
      const n = normalizarFeriadoItemV58(raw);
      if (n) byDate.set(n.date, n);
    });
    const sorted = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    sec.atendFeriadosLic = sorted;
    return sorted;
  }

  function obterSetFeriadosLicAtendimentoV58(secObj = null, overrideList = null) {
    if (overrideList instanceof Set) return overrideList;
    const arr = Array.isArray(overrideList) ? overrideList : obterFeriadosLicAtendimentoV58(secObj);
    const out = new Set();
    arr.forEach(item => {
      const n = normalizarFeriadoItemV58(item);
      if (n) out.add(n.date);
    });
    return out;
  }

  function calcularDiasUteisComFeriadosV58(isoStart, isoEnd, feriadosOverride = null, secObj = null) {
    const d1 = parseIsoDateLocalV58(isoStart);
    const d2 = parseIsoDateLocalV58(isoEnd || isoStart);
    if (!d1 || !d2) return 0;
    if (d2.getTime() <= d1.getTime()) return 0;
    const holSet = obterSetFeriadosLicAtendimentoV58(secObj, feriadosOverride);
    let count = 0;
    const cur = new Date(d1.getTime());
    while (cur.getTime() < d2.getTime()) {
      cur.setDate(cur.getDate() + 1);
      const wd = cur.getDay();
      if (wd === 0 || wd === 6) continue;
      const iso = dateToIsoV58(cur);
      if (holSet.has(iso)) continue;
      count++;
    }
    return count;
  }

  function recalcularPrazosAtendimentosV58(secObj = null) {
    const sec = secObj || getSecData();
    if (!sec || !Array.isArray(sec.clientStats)) return 0;
    const sla = obterSlaItrecV58(sec);
    let updated = 0;
    sec.clientStats.forEach(it => {
      if (!it || typeof it !== 'object') return;
      const reqDt = it.requestDate || it.date;
      const contatoDt = it.initialContactDate || it.sentDate || it.date;
      const finalDt = it.sentDate || it.initialContactDate || it.date;
      if (!reqDt || (!contatoDt && !finalDt)) return;
      const duResp = calcularDiasUteisComFeriadosV58(reqDt, contatoDt || finalDt, null, sec);
      const duAtend = calcularDiasUteisComFeriadosV58(reqDt, finalDt || contatoDt, null, sec);
      it.businessDays = duResp;
      it.serviceBusinessDays = duAtend;
      it.slaLimitDays = sla;
      it.prazoStatus = duResp <= sla ? 'NO_PRAZO' : 'ATRASADO';
      updated++;
    });
    return updated;
  }

  function _garantirModalFeriadosLicDOMV58() {
    if (typeof document === 'undefined') return null;
    let bd = document.getElementById('smmFeriadosLicModalV58');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'smmFeriadosLicModalV58';
    bd.className = 'modal-backdrop';
    bd.style.zIndex = '10150';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.addEventListener('click', ev => {
      if (ev.target === bd) {
        if (typeof global.fecharModal === 'function') global.fecharModal('smmFeriadosLicModalV58');
        else bd.classList.remove('open');
      }
    });
    bd.innerHTML = `
      <div class="std-modal" style="max-width:740px;width:96vw;max-height:90vh;display:flex;flex-direction:column;">
        <div class="std-modal-head">
          <h3>📅 Feriados e LIC — Base de Cálculo de Dias Úteis (ITREC CH-10)</h3>
          <button type="button" class="btn btn-xs" onclick="fecharModal('smmFeriadosLicModalV58')">✕</button>
        </div>
        <div id="smmFeriadosLicBodyV58" class="std-modal-body" style="overflow:auto;display:flex;flex-direction:column;gap:10px;"></div>
        <div class="std-modal-foot" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn-xs btn-warn" onclick="restaurarFeriadosLicPadraoV58()">↺ Restaurar Padrão CHM (16 datas)</button>
          <button type="button" class="btn btn-sm" onclick="fecharModal('smmFeriadosLicModalV58')">Fechar</button>
        </div>
      </div>`;
    document.body.appendChild(bd);
    return bd;
  }

  function renderizarCorpoModalFeriadosLicV58() {
    const body = document.getElementById('smmFeriadosLicBodyV58');
    if (!body) return;
    const list = obterFeriadosLicAtendimentoV58();
    body.innerHTML = `
      <div style="font-size:0.78rem;color:var(--text-muted);line-height:1.45;">
        Datas cadastradas aqui são excluídas automaticamente (junto com sábados e domingos) do cálculo do <b>Tempo de Resposta (ITREC)</b> e do <b>Tempo de Atendimento</b>, reproduzindo a aba <code>Feriados e LIC</code> da planilha oficial <code>Controle_RC-CH10</code>.
      </div>
      <div style="display:grid;grid-template-columns:150px 1fr auto;gap:8px;align-items:end;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:9px;">
        <div class="field"><label for="attFerNewDateV58">Data *</label><input id="attFerNewDateV58" class="inline-input" type="date" /></div>
        <div class="field"><label for="attFerNewDescV58">Descrição (Feriado / LIC / Recesso)</label><input id="attFerNewDescV58" class="inline-input" type="text" placeholder="Ex.: Dia da Marinha / LICPAG / Recesso..." onkeydown="if(event.key==='Enter')adicionarFeriadoLicV58()" /></div>
        <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="adicionarFeriadoLicV58()">➕ Adicionar</button>
      </div>
      <div class="sec-table-wrap" style="max-height:340px;overflow:auto;">
        <table class="sec-table">
          <thead><tr><th style="width:120px;">Data</th><th>Descrição / Tipo</th><th style="width:90px;text-align:center;">Ação</th></tr></thead>
          <tbody>
            ${list.length ? list.map(it => `
              <tr>
                <td class="mono" style="font-weight:700;">${esc(fmtDateBrSimple(it.date))}</td>
                <td>${esc(it.desc)}</td>
                <td style="text-align:center;"><button type="button" class="btn btn-xs btn-danger" onclick="removerFeriadoLicV58('${esc(it.date)}')" title="Remover data">🗑️</button></td>
              </tr>`).join('') : `<tr><td colspan="3" style="text-align:center;color:var(--text-muted);padding:16px;">Nenhuma data cadastrada.</td></tr>`}
          </tbody>
        </table>
      </div>
      <div style="font-size:0.73rem;color:var(--text-muted);">Total cadastrado: <b>${list.length}</b> data(s) não útil(eis).</div>`;
  }

  function abrirModalFeriadosLicAtendimentoV58() {
    const bd = _garantirModalFeriadosLicDOMV58();
    if (!bd) return;
    renderizarCorpoModalFeriadosLicV58();
    bd.classList.add('open');
    if (typeof global.decorarModaisExpansiveisV53 === 'function') global.decorarModaisExpansiveisV53(bd);
  }

  async function adicionarFeriadoLicV58() {
    const dt = String(document.getElementById('attFerNewDateV58')?.value || '').trim().slice(0, 10);
    const desc = String(document.getElementById('attFerNewDescV58')?.value || '').trim() || 'Feriado / LIC';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) {
      toast('⚠️ Informe uma data válida.');
      return;
    }
    const sec = getSecData();
    if (!sec) return;
    const list = obterFeriadosLicAtendimentoV58(sec).filter(x => x.date !== dt);
    list.push({ date: dt, desc });
    list.sort((a, b) => a.date.localeCompare(b.date));
    sec.atendFeriadosLic = list;
    recalcularPrazosAtendimentosV58(sec);
    renderizarCorpoModalFeriadosLicV58();
    _refrescarVisualAtendimentoSgqV58();
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem({ skipConsolidate: true, lightMetaSync: true }).catch(() => {});
    toast(`📅 Data ${fmtDateBrSimple(dt)} adicionada em Feriados e LIC!`);
  }

  async function removerFeriadoLicV58(dateIso) {
    const sec = getSecData();
    if (!sec) return;
    const dt = String(dateIso || '').slice(0, 10);
    sec.atendFeriadosLic = obterFeriadosLicAtendimentoV58(sec).filter(x => x.date !== dt);
    recalcularPrazosAtendimentosV58(sec);
    renderizarCorpoModalFeriadosLicV58();
    _refrescarVisualAtendimentoSgqV58();
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem({ skipConsolidate: true, lightMetaSync: true }).catch(() => {});
    toast(`🗑️ Data ${fmtDateBrSimple(dt)} removida de Feriados e LIC.`);
  }

  async function restaurarFeriadosLicPadraoV58() {
    const sec = getSecData();
    if (!sec) return;
    sec.atendFeriadosLic = SMM_ATEND_FERIADOS_LIC_PADRAO_V58.map(x => ({ ...x }));
    recalcularPrazosAtendimentosV58(sec);
    renderizarCorpoModalFeriadosLicV58();
    _refrescarVisualAtendimentoSgqV58();
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem({ skipConsolidate: true, lightMetaSync: true }).catch(() => {});
    toast('↺ Lista oficial de Feriados e LIC (16 datas) restaurada!');
  }

  function _refrescarVisualAtendimentoSgqV58() {
    if (typeof global.renderizarEstatisticasAtendimento === 'function') global.renderizarEstatisticasAtendimento();
    if (typeof global.renderizarGraficosSgq === 'function' && document.getElementById('secSubGraficos')?.classList.contains('active')) {
      global.renderizarGraficosSgq();
    }
    if (typeof global.renderizarPainelComando === 'function' && document.getElementById('secSubComando')?.classList.contains('active')) {
      global.renderizarPainelComando();
    }
  }

  // ---------------------------------------------------------------------------
  // 2. HELPERS DE CATEGORIA, CRITÉRIOS FEID E CÁLCULOS ITREC / IGSC
  // ---------------------------------------------------------------------------
  function inferirCategoriaAtendimentoCh10V58(rec) {
    const rawCat = String(rec?.category || '').trim();
    if (SMM_ATEND_CATEGORIAS_CH10.includes(rawCat)) return rawCat;
    const up = rawCat.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    if (up) {
      for (const official of SMM_ATEND_CATEGORIAS_CH10) {
        const offUp = official.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
        if (offUp === up || offUp.includes(up) || up.includes(offUp.split(' ')[0])) return official;
      }
      if (/SINOTIC|CARTA/.test(up)) return 'Cartas Sinóticas';
      if (/BNDO/.test(up)) return 'Dados BNDO';
      if (/NUMERIC|CH-?13/.test(up)) return 'Produtos Numéricos (CH-13)';
      if (/CARTOGRAF|SEG\.\s*NAV|CH-?30/.test(up)) return 'Cartografia e Seg. Nav (CH-30)';
      if (/OCEANOG|CH-?11|BOIA|PNBOIA/.test(up)) return 'Oceanografia (CH-11)';
      if (/SMM|AVISO|METEOROMAR|CNPA/.test(up)) return 'Informações SMM';
    }
    const t = (rec && typeof rec.types === 'object' && rec.types) ? rec.types : {};
    const keys = Object.keys(t);
    if (keys.includes('carta_sinotica') && !keys.includes('avisos') && !keys.includes('meteoromarinha')) {
      return 'Cartas Sinóticas';
    }
    if (keys.some(k => k === 'avisos' || k === 'meteoromarinha' || k === 'cnpa')) {
      return 'Informações SMM';
    }
    return 'Diversos';
  }

  function obterCicloTriDataIsoV58(isoDt) {
    const s = String(isoDt || '').trim();
    if (!/^\d{4}-\d{2}/.test(s)) return null;
    const yy = parseInt(s.slice(0, 4), 10);
    const mm = parseInt(s.slice(5, 7), 10);
    const ciclo = (typeof global.obterCicloSgqDataISO === 'function')
      ? Number(global.obterCicloSgqDataISO(s))
      : (mm === 12 ? yy + 1 : yy);
    const triNum = (mm === 12 || mm <= 2) ? 1 : (mm <= 5 ? 2 : (mm <= 8 ? 3 : 4));
    return { ciclo, triNum, anoCal: yy, mes: mm };
  }

  function obterSlaItrecV58(secObj = null) {
    if (typeof global.obterCriteriosFeidAtivosSMM === 'function') {
      const c = global.obterCriteriosFeidAtivosSMM('ITREC', secObj);
      if (Number.isFinite(Number(c?.slaDiasUteis)) && Number(c.slaDiasUteis) >= 1) {
        return Math.round(Number(c.slaDiasUteis));
      }
    }
    const sec = secObj || getSecData();
    const raw = Number(sec?.atendSlaDiasUteis);
    return Number.isFinite(raw) && raw >= 1 ? Math.round(raw) : 2;
  }

  function obterMetaItrecV58(secObj = null) {
    if (typeof global.obterCriteriosFeidAtivosSMM === 'function') {
      const c = global.obterCriteriosFeidAtivosSMM('ITREC', secObj);
      if (Number.isFinite(Number(c?.metaPct))) return Number(c.metaPct);
    }
    return 98;
  }

  function obterParamsIgscV58(secObj = null) {
    if (typeof global.obterCriteriosFeidAtivosSMM === 'function') {
      const c = global.obterCriteriosFeidAtivosSMM('IGSC', secObj);
      return {
        metaPct: Number.isFinite(Number(c?.metaPct)) ? Number(c.metaPct) : 90,
        incluirRegularNoIndice: c?.incluirRegularNoIndice !== false
      };
    }
    return { metaPct: 90, incluirRegularNoIndice: true };
  }

  function _catsVaziasObj() {
    const o = {};
    SMM_ATEND_CATEGORIAS_CH10.forEach(c => { o[c] = 0; });
    return o;
  }

  function calcularItrecTrimestreCH10V58(ciclo, triNum, secObj = null) {
    const sec = secObj || getSecData();
    const cy = Number(ciclo);
    const tr = Math.max(1, Math.min(4, Number(triNum) || 1));
    const slaDias = obterSlaItrecV58(sec);
    const metaPct = obterMetaItrecV58(sec);
    const list = Array.isArray(sec?.clientStats) ? sec.clientStats : [];

    const matches = list.filter(x => {
      if (!x || typeof x !== 'object') return false;
      const refDt = String(x.requestDate || x.date || '');
      const ct = obterCicloTriDataIsoV58(refDt);
      return Boolean(ct && ct.ciclo === cy && ct.triNum === tr);
    });

    if (matches.length > 0) {
      let mesmoDia = 0;
      let ate2Dias = 0;
      let maior2Dias = 0;
      let sumRespDu = 0;
      let sumAtendDu = 0;
      let questSim = 0;
      const cats = _catsVaziasObj();

      matches.forEach(x => {
        const reqDt = x.requestDate || x.date || '';
        const contatoDt = x.initialContactDate || x.sentDate || x.date || '';
        const finalDt = x.sentDate || x.initialContactDate || x.date || '';
        const du = calcularDiasUteisComFeriadosV58(reqDt, contatoDt, null, sec);
        const duAt = calcularDiasUteisComFeriadosV58(reqDt, finalDt, null, sec);
        sumRespDu += du;
        sumAtendDu += duAt;
        if (du === 0) mesmoDia++;
        else if (du <= slaDias) ate2Dias++;
        else maior2Dias++;

        const cat = inferirCategoriaAtendimentoCh10V58(x);
        cats[cat] = (cats[cat] || 0) + 1;
        if (String(x.surveySent || '').toUpperCase() === 'SIM' || x.surveyStatus === 'AGUARDANDO' || x.surveyStatus === 'RESPONDIDA') {
          questSim++;
        }
      });

      const total = matches.length;
      const noPrazo = mesmoDia + ate2Dias;
      const itrecPct = Number(((noPrazo / total) * 100).toFixed(1));
      return {
        ciclo: cy,
        triNum: tr,
        total,
        mesmoDia,
        ate2Dias,
        maior2Dias,
        noPrazo,
        itrecPct,
        metaPct,
        slaDias,
        avgRespDays: Number((sumRespDu / total).toFixed(2)),
        avgServiceDays: Number((sumAtendDu / total).toFixed(2)),
        questSim,
        cats,
        hasData: true,
        isLive: true,
        source: 'Central Atendimento (Vivos)'
      };
    }

    const seed = getOfficialSeed()?.ITREC?.[`${cy}|${tr}`];
    if (seed && seed.p != null) {
      const cats = _catsVaziasObj();
      if (seed.cats && typeof seed.cats === 'object') {
        Object.entries(seed.cats).forEach(([k, v]) => {
          const cat = SMM_ATEND_CATEGORIAS_CH10.includes(k) ? k : inferirCategoriaAtendimentoCh10V58({ category: k });
          cats[cat] = (cats[cat] || 0) + (Number(v) || 0);
        });
      }
      const total = Number(seed.total || 0);
      const mesmoDia = Number(seed.mesmoDia || 0);
      const ate2Dias = Number(seed.ate2Dias || 0);
      const maior2Dias = Number(seed.maior2Dias || 0);
      return {
        ciclo: cy,
        triNum: tr,
        total,
        mesmoDia,
        ate2Dias,
        maior2Dias,
        noPrazo: mesmoDia + ate2Dias,
        itrecPct: Number(Number(seed.p).toFixed(1)),
        metaPct,
        slaDias,
        avgRespDays: null,
        avgServiceDays: null,
        questSim: total,
        cats,
        hasData: true,
        isLive: false,
        source: total > 0 ? 'Oficial 2026 (Planilha RC CH-10)' : 'Oficial Histórico (Planilha RC CH-10)'
      };
    }

    return {
      ciclo: cy,
      triNum: tr,
      total: 0,
      mesmoDia: 0,
      ate2Dias: 0,
      maior2Dias: 0,
      noPrazo: 0,
      itrecPct: null,
      metaPct,
      slaDias,
      avgRespDays: null,
      avgServiceDays: null,
      questSim: 0,
      cats: _catsVaziasObj(),
      hasData: false,
      isLive: false,
      source: 'Sem dados no trimestre'
    };
  }

  function calcularItrecAnualCH10V58(ciclo, secObj = null) {
    const cy = Number(ciclo);
    const tris = [1, 2, 3, 4].map(t => calcularItrecTrimestreCH10V58(cy, t, secObj));
    const cats = _catsVaziasObj();
    let total = 0, mesmoDia = 0, ate2Dias = 0, maior2Dias = 0, hasLive = false;
    let sumPctWeighted = 0, cntTrisWithPct = 0;
    tris.forEach(t => {
      if (t.isLive) hasLive = true;
      total += t.total || 0;
      mesmoDia += t.mesmoDia || 0;
      ate2Dias += t.ate2Dias || 0;
      maior2Dias += t.maior2Dias || 0;
      Object.entries(t.cats || {}).forEach(([k, v]) => { cats[k] = (cats[k] || 0) + (Number(v) || 0); });
      if (t.itrecPct != null) { sumPctWeighted += t.itrecPct; cntTrisWithPct++; }
    });
    const itrecPct = total > 0
      ? Number((((mesmoDia + ate2Dias) / total) * 100).toFixed(1))
      : (cntTrisWithPct > 0 ? Number((sumPctWeighted / cntTrisWithPct).toFixed(1)) : null);
    return {
      ciclo: cy,
      tris,
      total,
      mesmoDia,
      ate2Dias,
      maior2Dias,
      noPrazo: mesmoDia + ate2Dias,
      itrecPct,
      metaPct: obterMetaItrecV58(secObj),
      slaDias: obterSlaItrecV58(secObj),
      cats,
      hasLive
    };
  }

  function normalizarConceitoIgscV58(raw) {
    if (raw === null || raw === undefined || raw === '') return '';
    if (typeof raw === 'number' || /^\d+$/.test(String(raw).trim())) {
      const n = Number(raw);
      if (n >= 4) return 'Ótimo';
      if (n === 3) return 'Regular';
      if (n >= 1 && n <= 2) return 'Ruim';
      return '';
    }
    const norm = String(raw).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (norm.includes('otimo') || norm.includes('excelente') || norm === 'bom') return 'Ótimo';
    if (norm.includes('regular') || norm.includes('medio')) return 'Regular';
    if (norm.includes('ruim') || norm.includes('pessimo')) return 'Ruim';
    return '';
  }

  function extrairContagemIgscItemV58(item) {
    if (!item || typeof item !== 'object') return { otimo: 0, regular: 0, ruim: 0, total: 0, questionarios: 0 };
    let otimo = 0, regular = 0, ruim = 0;
    const ratingsObj = (item.igscRatings && typeof item.igscRatings === 'object') ? item.igscRatings : null;
    if (ratingsObj) {
      ['q1', 'q2', 'q3', 'q4'].forEach(k => {
        const c = normalizarConceitoIgscV58(ratingsObj[k]);
        if (c === 'Ótimo') otimo++;
        else if (c === 'Regular') regular++;
        else if (c === 'Ruim') ruim++;
      });
    } else if (item.answers && typeof item.answers === 'object') {
      Object.entries(item.answers).forEach(([qid, val]) => {
        if (qid === 'q_obs' || qid === 'q5' || qid === 'q_prazo') return;
        const c = normalizarConceitoIgscV58(val);
        if (c === 'Ótimo') otimo++;
        else if (c === 'Regular') regular++;
        else if (c === 'Ruim') ruim++;
      });
    }
    // Fallback legado (estrelas 1–5) caso seja registro antigo sem igscRatings
    if (otimo + regular + ruim === 0 && Number.isFinite(Number(item.avaliacaoCliente)) && Number(item.avaliacaoCliente) >= 1) {
      const c = normalizarConceitoIgscV58(Number(item.avaliacaoCliente));
      if (c === 'Ótimo') otimo = 1;
      else if (c === 'Regular') regular = 1;
      else if (c === 'Ruim') ruim = 1;
    }
    const total = otimo + regular + ruim;
    return { otimo, regular, ruim, total, questionarios: total > 0 ? 1 : 0 };
  }

  function calcularIgscAnualCH10V58(anoNum, secObj = null) {
    const sec = secObj || getSecData();
    const yrStr = String(Number(anoNum) || new Date().getFullYear());
    const params = obterParamsIgscV58(sec);
    const incReg = params.incluirRegularNoIndice !== false;

    const seenIds = new Set();
    let otimo = 0, regular = 0, ruim = 0, questionarios = 0;

    const ingestItem = (it) => {
      if (!it || typeof it !== 'object') return;
      const dt = String(it.respondedAt || it.surveyRespondedAt || it.sentDate || it.date || it.requestDate || '');
      const itemYear = /^\d{4}/.test(dt) ? dt.slice(0, 4) : '';
      if (itemYear !== yrStr) return;
      const dedupeKey = String(it.surveyRespId || it.respId || it.id || '').trim();
      if (dedupeKey && seenIds.has(dedupeKey)) return;
      const c = extrairContagemIgscItemV58(it);
      if (c.total <= 0) return;
      if (dedupeKey) seenIds.add(dedupeKey);
      otimo += c.otimo;
      regular += c.regular;
      ruim += c.ruim;
      questionarios += c.questionarios;
    };

    (Array.isArray(sec?.igscResponses) ? sec.igscResponses : []).forEach(ingestItem);
    (Array.isArray(sec?.clientStats) ? sec.clientStats : []).forEach(ingestItem);

    const totalLive = otimo + regular + ruim;
    if (totalLive > 0) {
      const okCnt = otimo + (incReg ? regular : 0);
      const okPct = Number(((okCnt / totalLive) * 100).toFixed(1));
      const ruimPct = Number((100 - okPct).toFixed(1));
      return {
        ano: Number(yrStr),
        otimo,
        regular,
        ruim,
        totalResp: totalLive,
        questionarios,
        okCnt,
        okPct,
        ruimPct,
        metaPct: params.metaPct,
        incluirRegular: incReg,
        hasData: true,
        isLive: true,
        source: 'Questionários Vivos (CH-10)'
      };
    }

    const seed = getOfficialSeed()?.IGSC?.[yrStr];
    if (seed && seed.ok != null) {
      const hasCounts = seed.totalResp > 0;
      const oS = Number(seed.otimo || 0);
      const rS = Number(seed.regular || 0);
      const rmS = Number(seed.ruimCnt || 0);
      let okPct = Number(Number(seed.ok).toFixed(1));
      let ruimPct = Number(Number(seed.ruim != null ? seed.ruim : (100 - okPct)).toFixed(1));
      if (hasCounts && !incReg && seed.totalResp > 0) {
        okPct = Number(((oS / seed.totalResp) * 100).toFixed(1));
        ruimPct = Number((100 - okPct).toFixed(1));
      }
      return {
        ano: Number(yrStr),
        otimo: oS,
        regular: rS,
        ruim: rmS,
        totalResp: Number(seed.totalResp || 0),
        questionarios: Number(seed.questionarios || 0),
        okCnt: incReg ? (oS + rS) : oS,
        okPct,
        ruimPct,
        metaPct: params.metaPct,
        incluirRegular: incReg,
        hasData: true,
        isLive: false,
        source: 'Oficial Histórico (CH-10)'
      };
    }

    return {
      ano: Number(yrStr),
      otimo: 0,
      regular: 0,
      ruim: 0,
      totalResp: 0,
      questionarios: 0,
      okCnt: 0,
      okPct: null,
      ruimPct: null,
      metaPct: params.metaPct,
      incluirRegular: incReg,
      hasData: false,
      isLive: false,
      source: 'Sem pesquisas no ano'
    };
  }

  function calcularIgscTrimestreCompatV58(ciclo, triNum, secObj = null) {
    return calcularIgscAnualCH10V58(ciclo, secObj);
  }

  async function registrarRespostaIgscManualV58(rec = {}, secObj = null) {
    const sec = secObj || getSecData();
    if (!sec) return null;
    if (!Array.isArray(sec.igscResponses)) sec.igscResponses = [];
    const dt = String(rec.date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const ratings = {
      q1: normalizarConceitoIgscV58(rec.q1) || 'Ótimo',
      q2: normalizarConceitoIgscV58(rec.q2) || 'Ótimo',
      q3: normalizarConceitoIgscV58(rec.q3) || 'Ótimo',
      q4: normalizarConceitoIgscV58(rec.q4) || 'Ótimo'
    };
    const item = {
      id: 'igsc_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      date: dt,
      respondedAt: dt + 'T12:00:00Z',
      clientOptional: String(rec.clientOptional || '').trim(),
      comment: String(rec.comment || '').trim(),
      igscRatings: ratings,
      source: rec.source || 'QUESTIONARIO_MANUAL'
    };
    sec.igscResponses.unshift(item);
    if (typeof global.salvarDadosSecaoNuvem === 'function') {
      await global.salvarDadosSecaoNuvem({ skipConsolidate: true, lightMetaSync: true }).catch(() => {});
    }
    _refrescarVisualAtendimentoSgqV58();
    return item;
  }

  function abrirModalRegistrarIgscManualV58() {
    if (typeof document === 'undefined') return;
    let bd = document.getElementById('smmIgscRegModalV58');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'smmIgscRegModalV58';
      bd.className = 'modal-backdrop';
      bd.style.zIndex = '10152';
      bd.setAttribute('role', 'dialog');
      bd.setAttribute('aria-modal', 'true');
      bd.addEventListener('click', ev => {
        if (ev.target === bd) {
          if (typeof global.fecharModal === 'function') global.fecharModal('smmIgscRegModalV58');
          else bd.classList.remove('open');
        }
      });
      document.body.appendChild(bd);
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    const makeOpts = () => ['Ótimo', 'Regular', 'Ruim'].map(o => `<option value="${o}">${o}</option>`).join('');
    bd.innerHTML = `
      <div class="std-modal" style="max-width:680px;width:96vw;">
        <div class="std-modal-head">
          <h3>⭐ Registrar Questionário de Satisfação (IGSC — FEID 10-01/2021)</h3>
          <button type="button" class="btn btn-xs" onclick="fecharModal('smmIgscRegModalV58')">✕</button>
        </div>
        <div class="std-modal-body" style="display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:0.78rem;color:var(--text-muted);">Registre um questionário devolvido por e-mail (<code>.odt</code>) ou presencialmente. Apenas os conceitos (<code>Ótimo / Regular / Ruim</code>) entram no cálculo do <b>IGSC</b>.</div>
          <div style="display:grid;grid-template-columns:160px 1fr;gap:8px;">
            <div class="field"><label for="igscManDateV58">Data do Recebimento</label><input id="igscManDateV58" class="inline-input" type="date" value="${todayIso}" /></div>
            <div class="field"><label for="igscManClientV58">Identificação / OM (opcional)</label><input id="igscManClientV58" class="inline-input" type="text" placeholder="Opcional (pode deixar anônimo)" /></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr;gap:8px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:10px;">
            ${SMM_IGSC_QUESITOS_OFICIAIS_V58.map(q => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <label for="igscMan_${q.id}" style="font-size:0.80rem;font-weight:700;">${esc(q.label)}</label>
                <select id="igscMan_${q.id}" class="inline-input" style="width:130px;">${makeOpts()}</select>
              </div>`).join('')}
          </div>
          <div class="field"><label for="igscManObsV58">5) Sugestões, críticas ou comentários (opcional)</label><textarea id="igscManObsV58" rows="2" placeholder="Observações ou sugestões do cliente..."></textarea></div>
        </div>
        <div class="std-modal-foot">
          <button type="button" class="btn btn-sm" onclick="fecharModal('smmIgscRegModalV58')">Cancelar</button>
          <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="salvarModalRegistrarIgscManualV58()">✅ Registrar Questionário no IGSC</button>
        </div>
      </div>`;
    bd.classList.add('open');
  }

  async function salvarModalRegistrarIgscManualV58() {
    await registrarRespostaIgscManualV58({
      date: document.getElementById('igscManDateV58')?.value,
      clientOptional: document.getElementById('igscManClientV58')?.value,
      q1: document.getElementById('igscMan_q1')?.value,
      q2: document.getElementById('igscMan_q2')?.value,
      q3: document.getElementById('igscMan_q3')?.value,
      q4: document.getElementById('igscMan_q4')?.value,
      comment: document.getElementById('igscManObsV58')?.value
    });
    if (typeof global.fecharModal === 'function') global.fecharModal('smmIgscRegModalV58');
    else document.getElementById('smmIgscRegModalV58')?.classList.remove('open');
    toast('⭐ Questionário IGSC registrado e recalculado!');
  }

  // ---------------------------------------------------------------------------
  // 3. QUESTIONÁRIO OFICIAL DE SATISFAÇÃO EM .ODT (COMPATÍVEL COM WORD)
  // ---------------------------------------------------------------------------
  function _escX(s) {
    if (typeof global.escapeXmlOdfSMM === 'function') return global.escapeXmlOdfSMM(s);
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  function _b64ToBytes(dataUrlOrB64) {
    if (typeof global.base64ParaUint8SMM === 'function') return global.base64ParaUint8SMM(dataUrlOrB64);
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

  function gerarBlobOdtQuestionarioClienteV58(opts = {}) {
    const zipFn = typeof global.gerarBlobZip === 'function' ? global.gerarBlobZip : null;
    if (!zipFn) throw new Error('gerarBlobZip indisponível');
    const enc = new TextEncoder();
    const now = new Date();
    const ano = Number(opts.ano) || now.getFullYear();

    let brasaoUrl = '';
    let seloUrl = '';
    try { if (typeof BRASAO_CHM_SGQ_DATA_URL === 'string') brasaoUrl = BRASAO_CHM_SGQ_DATA_URL; } catch (_) {}
    if (!brasaoUrl && typeof global.BRASAO_CHM_SGQ_DATA_URL === 'string') brasaoUrl = global.BRASAO_CHM_SGQ_DATA_URL;
    try { if (typeof SELO_Q_SGQ_DATA_URL === 'string') seloUrl = SELO_Q_SGQ_DATA_URL; } catch (_) {}
    if (!seloUrl && typeof global.SELO_Q_SGQ_DATA_URL === 'string') seloUrl = global.SELO_Q_SGQ_DATA_URL;

    const brasaoBytes = _b64ToBytes(brasaoUrl);
    const seloBytes = _b64ToBytes(seloUrl);

    const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Liberation Sans" svg:font-family="&apos;Liberation Sans&apos;" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:styles>
    <style:style style:name="Standard" style:family="paragraph" style:class="text">
      <style:text-properties style:font-name="Liberation Sans" fo:font-size="11pt" fo:color="#000000"/>
    </style:style>
  </office:styles>
  <office:automatic-styles>
    <style:page-layout style:name="MpmQuest">
      <style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="1.8cm" fo:margin-bottom="1.8cm" fo:margin-left="2.0cm" fo:margin-right="2.0cm"/>
    </style:page-layout>
  </office:automatic-styles>
  <office:master-styles>
    <style:master-page style:name="Standard" style:page-layout-name="MpmQuest"/>
  </office:master-styles>
</office:document-styles>`;

    const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Liberation Sans" svg:font-family="&apos;Liberation Sans&apos;" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:automatic-styles>
    <style:style style:name="TblHdr" style:family="table"><style:table-properties style:width="17.0cm" table:align="center"/></style:style>
    <style:style style:name="CH1" style:family="table-column"><style:table-column-properties style:column-width="2.5cm"/></style:style>
    <style:style style:name="CH2" style:family="table-column"><style:table-column-properties style:column-width="12.0cm"/></style:style>
    <style:style style:name="CH3" style:family="table-column"><style:table-column-properties style:column-width="2.5cm"/></style:style>
    <style:style style:name="CeClean" style:family="table-cell"><style:table-cell-properties fo:border="none" style:vertical-align="middle"/></style:style>
    <style:style style:name="TblQ" style:family="table"><style:table-properties style:width="17.0cm" table:align="center" table:border-model="collapsing"/></style:style>
    <style:style style:name="CQ1" style:family="table-column"><style:table-column-properties style:column-width="9.5cm"/></style:style>
    <style:style style:name="CQ2" style:family="table-column"><style:table-column-properties style:column-width="2.5cm"/></style:style>
    <style:style style:name="CeQHead" style:family="table-cell"><style:table-cell-properties fo:border="0.75pt solid #000000" fo:background-color="#E6E6E6" fo:padding="0.16cm" style:vertical-align="middle"/></style:style>
    <style:style style:name="CeQCell" style:family="table-cell"><style:table-cell-properties fo:border="0.75pt solid #000000" fo:padding="0.18cm" style:vertical-align="middle"/></style:style>
    <style:style style:name="CeQTall" style:family="table-cell"><style:table-cell-properties fo:border="0.75pt solid #000000" fo:padding="0.22cm" style:vertical-align="top"/></style:style>
    <style:style style:name="PHdr" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="11.5pt" fo:font-weight="bold"/></style:style>
    <style:style style:name="PTitle" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-top="0.45cm" fo:margin-bottom="0.40cm"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="13pt" fo:font-weight="bold" fo:color="#008000" style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"/></style:style>
    <style:style style:name="PIntro" style:family="paragraph"><style:paragraph-properties fo:text-align="justify" fo:margin-bottom="0.45cm" fo:line-height="130%"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="11pt"/></style:style>
    <style:style style:name="PQHead" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="11pt" fo:font-weight="bold"/></style:style>
    <style:style style:name="PQLeft" style:family="paragraph"><style:paragraph-properties fo:text-align="left"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="10.5pt"/></style:style>
    <style:style style:name="PQMark" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="11pt"/></style:style>
    <style:style style:name="PReturn" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-top="0.55cm" fo:margin-bottom="0.35cm"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="10.5pt" fo:font-weight="bold"/></style:style>
    <style:style style:name="PFoot" style:family="paragraph"><style:paragraph-properties fo:text-align="justify" fo:margin-top="0.25cm" fo:line-height="125%"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="9.5pt" fo:font-style="italic" fo:color="#333333"/></style:style>
    <style:style style:name="PSpacer" style:family="paragraph"><style:paragraph-properties fo:margin-top="0.2cm" fo:margin-bottom="0.2cm"/></style:style>
    <style:style style:name="FrImg" style:family="graphic"><style:graphic-properties style:horizontal-pos="center" style:vertical-pos="middle"/></style:style>
  </office:automatic-styles>
  <office:body>
    <office:text>
      <table:table table:name="TblCabecalho" table:style-name="TblHdr">
        <table:table-column table:style-name="CH1"/><table:table-column table:style-name="CH2"/><table:table-column table:style-name="CH3"/>
        <table:table-row>
          <table:table-cell table:style-name="CeClean"><text:p>${brasaoBytes.length ? '<draw:frame draw:style-name="FrImg" draw:name="BrasaoMB" text:anchor-type="as-char" svg:width="1.35cm" svg:height="2.0cm"><draw:image xlink:href="Pictures/brasao_chm.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/></draw:frame>' : ''}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeClean"><text:p text:style-name="PHdr">MARINHA DO BRASIL</text:p><text:p text:style-name="PHdr">CENTRO DE HIDROGRAFIA DA MARINHA</text:p></table:table-cell>
          <table:table-cell table:style-name="CeClean"><text:p>${seloBytes.length ? '<draw:frame draw:style-name="FrImg" draw:name="EmblemaCHM" text:anchor-type="as-char" svg:width="1.85cm" svg:height="1.85cm"><draw:image xlink:href="Pictures/selo_sgq.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/></draw:frame>' : ''}</text:p></table:table-cell>
        </table:table-row>
      </table:table>

      <text:p text:style-name="PTitle">QUESTIONÁRIO DE SATISFAÇÃO DO CLIENTE</text:p>
      <text:p text:style-name="PIntro">Prezado Cliente, Com o objetivo de verificar seu grau de satisfação, solicitamos responder os quesitos abaixo, assinalando com um X o conceito que julgar pertinente à solicitação atendida. Sua opinião é essencial para melhorarmos a qualidade do nosso atendimento.</text:p>

      <table:table table:name="TblQuestionario" table:style-name="TblQ">
        <table:table-column table:style-name="CQ1"/><table:table-column table:style-name="CQ2"/><table:table-column table:style-name="CQ2"/><table:table-column table:style-name="CQ2"/>
        <table:table-row>
          <table:table-cell table:style-name="CeQHead"><text:p text:style-name="PQHead">Fator de avaliação</text:p></table:table-cell>
          <table:table-cell table:style-name="CeQHead"><text:p text:style-name="PQHead">Ótimo</text:p></table:table-cell>
          <table:table-cell table:style-name="CeQHead"><text:p text:style-name="PQHead">Regular</text:p></table:table-cell>
          <table:table-cell table:style-name="CeQHead"><text:p text:style-name="PQHead">Ruim</text:p></table:table-cell>
        </table:table-row>
        ${[
          '1) Tempo de resposta à solicitação',
          '2) Clareza e objetividade das informações',
          '3) Adequação as minhas necessidades',
          '4) Satisfação geral com o produto:'
        ].map(txt => `
        <table:table-row>
          <table:table-cell table:style-name="CeQCell"><text:p text:style-name="PQLeft">${_escX(txt)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeQCell"><text:p text:style-name="PQMark">(   )</text:p></table:table-cell>
          <table:table-cell table:style-name="CeQCell"><text:p text:style-name="PQMark">(   )</text:p></table:table-cell>
          <table:table-cell table:style-name="CeQCell"><text:p text:style-name="PQMark">(   )</text:p></table:table-cell>
        </table:table-row>`).join('')}
        <table:table-row>
          <table:table-cell table:style-name="CeQTall" table:number-columns-spanned="4">
            <text:p text:style-name="PQLeft">5) Sugestões, críticas ou comentários (opcional):</text:p>
            <text:p text:style-name="PSpacer"/>
            <text:p text:style-name="PSpacer"/>
            <text:p text:style-name="PSpacer"/>
          </table:table-cell>
          <table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/>
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeQCell" table:number-columns-spanned="4">
            <text:p text:style-name="PQLeft">Cliente (opcional): ____________________________________________________________</text:p>
          </table:table-cell>
          <table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/>
        </table:table-row>
      </table:table>

      <text:p text:style-name="PReturn">A avaliação deve ser encaminhada para: chm.meteorologia-oceanografia@marinha.mil.br</text:p>
      <text:p text:style-name="PFoot">Este documento faz parte da avaliação do Sistema de Gestão da Qualidade do Centro de Hidrografia da Marinha, devendo ser restituído ao seu remetente. Os resultados obtidos através desta pesquisa se refletirão em indicadores de desempenho, cuja análise permitirá a melhoria contínua dos serviços prestados ao usuário.</text:p>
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
    const metaXml = typeof global.gerarMetaXmlOdfSMM === 'function'
      ? global.gerarMetaXmlOdfSMM(`chm_avaliacao_cliente_${ano}`)
      : `<?xml version="1.0" encoding="UTF-8"?><office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:meta/></office:document-meta>`;
    const settingsXml = typeof global.gerarSettingsXmlOdfSMM === 'function'
      ? global.gerarSettingsXmlOdfSMM()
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
    const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  ${manifestEntries.join('\n  ')}
</manifest:manifest>`;
    entries.push({ path: 'META-INF/manifest.xml', bytes: enc.encode(manifestXml), date: now });

    const zipBlob = zipFn(entries);
    return new Blob([zipBlob], { type: 'application/vnd.oasis.opendocument.text' });
  }

  function baixarQuestionarioSatisfacaoOdtSMM(ano = new Date().getFullYear()) {
    try {
      const y = Number(ano) || new Date().getFullYear();
      const blob = gerarBlobOdtQuestionarioClienteV58({ ano: y });
      const nome = `chm_avaliacao_cliente_${y}.odt`;
      if (typeof global.baixarBlobGenerico === 'function') global.baixarBlobGenerico(nome, blob);
      else if (typeof document !== 'undefined') {
        const u = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click();
        setTimeout(() => { try { a.remove(); } catch (_) {} try { URL.revokeObjectURL(u); } catch (_) {} }, 4000);
      }
      toast(`📝 Questionário oficial ${nome} baixado (compatível com Word/LibreOffice)!`);
      return true;
    } catch (err) {
      toast('❌ Erro ao gerar Questionário .ODT: ' + (err?.message || err));
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // 4. GRÁFICOS & TABELAS NO PADRÃO CONTROLE_RC-CH10_2026.ODS
  // ---------------------------------------------------------------------------
  function _renderCardHeaderCompat(title, subtitle, origKey) {
    if (typeof global.renderSvgChartCardHeader === 'function') {
      return global.renderSvgChartCardHeader(title, subtitle, origKey || title);
    }
    return `<div class="sgq-chart-head"><div><div class="sgq-chart-title">${esc(title)}</div>${subtitle ? `<div class="sgq-chart-sub">${esc(subtitle)}</div>` : ''}</div></div>`;
  }

  function _renderLegendCompat(series) {
    if (typeof global.renderSvgLegend === 'function') return global.renderSvgLegend(series);
    return `<div class="sgq-legend">${series.map(s => `<span class="sgq-legend-item"><span class="sgq-dot" style="background:${s.color};"></span>${esc(s.name)}</span>`).join('')}</div>`;
  }

  function _renderSvgItrecTrimestresCardV58(ciclo, pts, metaPct, subtitle) {
    const title = `ITREC — 4 Trimestres (${ciclo})`;
    const W = 620, H = 268;
    const padL = 54, padR = 68, padT = 32, padB = 42;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const validVals = pts.map(p => p.itrecPct).filter(v => v != null && Number.isFinite(Number(v)));
    const minData = validVals.length ? Math.min(...validVals, metaPct) : 80;
    const yMin = minData < 80 ? 0 : 80;
    const yMax = 100;
    const span = yMax - yMin;
    const yAt = v => padT + plotH - ((Math.max(yMin, Math.min(yMax, Number(v))) - yMin) / span) * plotH;

    let grid = '';
    const step = yMin === 80 ? 5 : 20;
    for (let v = yMin; v <= 100; v += step) {
      const y = yAt(v);
      grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${v === yMin ? '#64748b' : '#cbd5e1'}" stroke-width="1"/>`;
      grid += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="600" fill="#334155">${v},0%</text>`;
    }

    const nCat = Math.max(1, pts.length);
    const catW = plotW / nCat;
    const barW = Math.min(58, catW * 0.48);
    let bars = '';
    pts.forEach((pt, idx) => {
      const cx = padL + idx * catW + catW / 2;
      const bx = cx - barW / 2;
      if (pt.itrecPct != null && Number.isFinite(Number(pt.itrecPct))) {
        const val = Number(pt.itrecPct);
        const by = yAt(val);
        const bh = Math.max(2, padT + plotH - by);
        bars += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="#004586"><title>${esc(pt.label)}: ${fmtPctBr(val, 1)}</title></rect>`;
        bars += `<text x="${cx.toFixed(1)}" y="${Math.max(14, by - 6).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a" paint-order="stroke" stroke="#ffffff" stroke-width="3">${fmtPctBr(val, 1)}</text>`;
      } else {
        bars += `<text x="${cx.toFixed(1)}" y="${(padT + plotH - 10).toFixed(1)}" text-anchor="middle" font-size="10.5" fill="#64748b">—</text>`;
      }
      bars += `<text x="${cx.toFixed(1)}" y="${(padT + plotH + 18).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#1e293b">${esc(pt.label)}</text>`;
    });

    const yMeta = yAt(metaPct);
    const metaOverlay = `
      <line x1="${padL}" y1="${yMeta.toFixed(1)}" x2="${W - padR}" y2="${yMeta.toFixed(1)}" stroke="#CC0000" stroke-width="2.4"/>
      <text x="${(W - padR + 6).toFixed(1)}" y="${(yMeta + 4).toFixed(1)}" font-size="10.5" font-weight="800" fill="#CC0000">Meta ${String(metaPct).replace('.', ',')}%</text>`;

    return `<div class="sgq-chart-card">
      ${_renderCardHeaderCompat(title, subtitle, title)}
      <div class="sgq-chart-svg-wrap"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(title)}">${grid}${bars}${metaOverlay}<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.2"/><line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.2"/></svg></div>
      ${_renderLegendCompat([{ name: `ITREC (≤ ${obterSlaItrecV58()} d.u.)`, color: '#004586' }, { name: `Meta ≥ ${String(metaPct).replace('.', ',')}%`, color: '#CC0000' }])}
    </div>`;
  }

  function _renderSvgIgscEmpilhadoCardV58(igscSeries, metaPct) {
    const title = 'IGSC — Grau de Satisfação do Cliente (Evolução Anual)';
    const subtitle = `Padrão FEID 10-01/2021 • Meta ≥ ${String(metaPct).replace('.', ',')}%`;
    const W = 620, H = 268;
    const padL = 54, padR = 68, padT = 26, padB = 42;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const yAt = v => padT + plotH - (Math.max(0, Math.min(100, Number(v))) / 100) * plotH;

    let grid = '';
    for (let v = 0; v <= 100; v += 20) {
      const y = yAt(v);
      grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${v === 0 ? '#64748b' : '#cbd5e1'}" stroke-width="1"/>`;
      grid += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="600" fill="#334155">${v}%</text>`;
    }

    const nCat = Math.max(1, igscSeries.length);
    const catW = plotW / nCat;
    const barW = Math.min(58, catW * 0.48);
    let bars = '';
    igscSeries.forEach((pt, idx) => {
      const cx = padL + idx * catW + catW / 2;
      const bx = cx - barW / 2;
      if (pt.okPct != null) {
        const okV = Math.max(0, Math.min(100, Number(pt.okPct)));
        const rmV = Math.max(0, Math.min(100 - okV, Number(pt.ruimPct || 0)));
        const yOkTop = yAt(okV);
        const hOk = Math.max(0, padT + plotH - yOkTop);
        const yTop = yAt(okV + rmV);
        const hRm = Math.max(0, yOkTop - yTop);
        if (hOk > 0) {
          bars += `<rect x="${bx.toFixed(1)}" y="${yOkTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${hOk.toFixed(1)}" fill="#004586"><title>${pt.ano} • Satisfeitos: ${fmtPctBr(okV, 1)}</title></rect>`;
          bars += `<text x="${cx.toFixed(1)}" y="${(yOkTop + hOk / 2 + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff">${fmtPctBr(okV, 1)}</text>`;
        }
        if (hRm > 0.5) {
          bars += `<rect x="${bx.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${hRm.toFixed(1)}" fill="#FF420E"><title>${pt.ano} • Ruim: ${fmtPctBr(rmV, 1)}</title></rect>`;
          bars += `<text x="${cx.toFixed(1)}" y="${(yTop - 5).toFixed(1)}" text-anchor="middle" font-size="10.2" font-weight="700" fill="#FF420E" paint-order="stroke" stroke="#ffffff" stroke-width="2.6">${fmtPctBr(rmV, 1)}</text>`;
        }
      } else {
        bars += `<text x="${cx.toFixed(1)}" y="${(padT + plotH - 10).toFixed(1)}" text-anchor="middle" font-size="10.5" fill="#64748b">—</text>`;
      }
      bars += `<text x="${cx.toFixed(1)}" y="${(padT + plotH + 18).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e293b">${esc(String(pt.ano))}</text>`;
    });

    const yMeta = yAt(metaPct);
    const metaOverlay = `
      <line x1="${padL}" y1="${yMeta.toFixed(1)}" x2="${W - padR}" y2="${yMeta.toFixed(1)}" stroke="#CC0000" stroke-width="2.4"/>
      <text x="${(W - padR + 6).toFixed(1)}" y="${(yMeta + 4).toFixed(1)}" font-size="10.5" font-weight="800" fill="#CC0000">Meta ${String(metaPct).replace('.', ',')}%</text>`;

    const lblPos = obterParamsIgscV58().incluirRegularNoIndice ? 'Ótimo + Regular' : 'Ótimo';
    return `<div class="sgq-chart-card">
      ${_renderCardHeaderCompat(title, subtitle, title)}
      <div class="sgq-chart-svg-wrap"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(title)}">${grid}${bars}${metaOverlay}<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.2"/><line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.2"/></svg></div>
      ${_renderLegendCompat([{ name: lblPos, color: '#004586' }, { name: 'Ruim', color: '#FF420E' }, { name: `Meta ≥ ${String(metaPct).replace('.', ',')}%`, color: '#CC0000' }])}
    </div>`;
  }

  function _renderTabelaFreqV58(titulo, colNome, rows, totalCount, extraBadge = '') {
    const tot = Number(totalCount) || 0;
    return `
      <div class="sgq-section-card" style="padding:10px 12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <strong style="font-size:0.80rem;color:var(--accent);">${esc(titulo)}</strong>
          ${extraBadge}
        </div>
        <div class="excel-doc-wrap">
          <table class="excel-doc-table" style="width:100%;">
            <thead><tr><th style="text-align:left;">${esc(colNome)}</th><th>Freq.</th><th>Freq. Rel.</th></tr></thead>
            <tbody>
              ${rows.map(r => {
                const freq = Number(r.freq || 0);
                const rel = tot > 0 ? ((freq / tot) * 100) : 0;
                return `<tr><td style="text-align:left;font-weight:600;">${esc(r.label)}</td><td class="mono">${freq}</td><td class="mono">${fmtPctBr(rel, 1)}</td></tr>`;
              }).join('')}
              <tr style="font-weight:800;background:rgba(56,189,248,0.08);"><td style="text-align:left;">TOTAL</td><td class="mono">${tot}</td><td class="mono">${tot > 0 ? '100,0%' : '0,0%'}</td></tr>
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderizarPainelGraficosAtendimentoCH10SMM(containerId, opts = {}) {
    if (typeof document === 'undefined') return '';
    const cont = document.getElementById(containerId);
    if (!cont) return '';

    const sec = getSecData();
    const curCiclo = (typeof global.obterCicloETriAtualSGQV53 === 'function')
      ? global.obterCicloETriAtualSGQV53().cicloAtual
      : new Date().getFullYear();

    const yearsSet = new Set([2025, 2026, curCiclo]);
    (Array.isArray(sec?.clientStats) ? sec.clientStats : []).forEach(x => {
      const ct = obterCicloTriDataIsoV58(x?.requestDate || x?.date);
      if (ct) yearsSet.add(ct.ciclo);
    });
    const yearsSorted = Array.from(yearsSet).sort((a, b) => b - a);
    if (!_attGrafCicloV58 || !yearsSet.has(Number(_attGrafCicloV58))) {
      _attGrafCicloV58 = yearsSet.has(2026) ? 2026 : curCiclo;
    }
    const yrSel = Number(opts.ciclo || _attGrafCicloV58);
    const triSel = String(opts.tri || _attGrafTriV58 || 'ALL');
    const triNumSel = (triSel !== 'ALL' && /^[1-4]$/.test(triSel)) ? Number(triSel) : null;

    const itrecAnual = calcularItrecAnualCH10V58(yrSel, sec);
    const trisData = itrecAnual.tris;
    const activeData = triNumSel ? trisData[triNumSel - 1] : itrecAnual;

    // 1) Gráfico ITREC (4 Trimestres do ciclo selecionado)
    const itrecPts = trisData.map((t, idx) => ({
      label: `${idx + 1}ºTRIM ${yrSel}`,
      itrecPct: t.itrecPct,
      total: t.total
    }));
    const slaDias = obterSlaItrecV58(sec);
    const metaItrec = obterMetaItrecV58(sec);
    const chItrec = _renderSvgItrecTrimestresCardV58(
      yrSel,
      itrecPts,
      metaItrec,
      `Meta FEID 10-02/2016: ≥ ${String(metaItrec).replace('.', ',')}% (resposta ≤ ${slaDias} d.u., excluindo Feriados/LIC)`
    );

    // 2) Gráfico IGSC (4 Anos — 2023 até max(2026, yrSel))
    const endIgscYr = Math.max(2026, yrSel);
    const igscAnos = [endIgscYr - 3, endIgscYr - 2, endIgscYr - 1, endIgscYr].map(y => calcularIgscAnualCH10V58(y, sec));
    const metaIgsc = obterParamsIgscV58(sec).metaPct;
    const chIgsc = _renderSvgIgscEmpilhadoCardV58(igscAnos, metaIgsc);

    // 3) Gráfico & Tabela: Solicitações por Categoria (7 Categorias Oficiais)
    const catValues = SMM_ATEND_CATEGORIAS_CH10.map(c => Number(activeData.cats?.[c] || 0));
    const chCategorias = typeof global.renderSvgHorizontalBarChart === 'function'
      ? global.renderSvgHorizontalBarChart({
          title: `Solicitações por Categoria — ${triNumSel ? `${triNumSel}º TRIM ${yrSel}` : `Anual ${yrSel}`}`,
          subtitle: `Total: ${activeData.total} solicitação(ões)`,
          categories: SMM_ATEND_CATEGORIAS_CH10,
          series: [{ name: 'Solicitações', color: '#004586', values: catValues }],
          isPercent: false
        })
      : '';
    const tblCategorias = _renderTabelaFreqV58(
      `📋 Solicitações por Categoria (${triNumSel ? `${triNumSel}º TRIM ${yrSel}` : `Consolidado ${yrSel}`})`,
      'Categoria (CH-10)',
      SMM_ATEND_CATEGORIAS_CH10.map((c, idx) => ({ label: c, freq: catValues[idx] })),
      activeData.total,
      `<span class="badge ${triNumSel && !activeData.isLive ? 'badge-info' : 'badge-success'}" style="font-size:0.65rem;">${esc(triNumSel ? activeData.source : (activeData.hasLive ? 'Registros Vivos + Seed' : 'Oficial 2026 (RC CH-10)'))}</span>`
    );

    // 4) Gráfico & Tabela: Tempo de Resposta (ITREC)
    const respBuckets = [
      { label: 'Mesmo dia', freq: activeData.mesmoDia || 0 },
      { label: `Entre 1 e ${slaDias} dias`, freq: activeData.ate2Dias || 0 },
      { label: `Maior que ${slaDias} dias`, freq: activeData.maior2Dias || 0 }
    ];
    const chTempoResp = typeof global.renderSvgGroupedBarChart === 'function'
      ? global.renderSvgGroupedBarChart({
          title: `Tempo de Resposta (ITREC) — ${triNumSel ? `${triNumSel}º TRIM ${yrSel}` : `Anual ${yrSel}`}`,
          subtitle: `Dias úteis excluindo fins de semana e Feriados/LIC • ITREC: ${fmtPctBr(activeData.itrecPct, 1)}`,
          categories: respBuckets.map(b => b.label),
          series: [{ name: 'Solicitações', color: '#004586', values: respBuckets.map(b => b.freq) }],
          isPercent: false
        })
      : '';
    const tblTempoResp = _renderTabelaFreqV58(
      `⏱️ Tempo de Resposta — ITREC (${triNumSel ? `${triNumSel}º TRIM ${yrSel}` : `Consolidado ${yrSel}`})`,
      'Tempo de Resposta (dias úteis)',
      respBuckets,
      activeData.total,
      `<span class="badge ${activeData.itrecPct != null && activeData.itrecPct >= metaItrec ? 'badge-success' : 'badge-warn'}" style="font-size:0.65rem;">ITREC: ${fmtPctBr(activeData.itrecPct, 1)}</span>`
    );

    // 5) Comparativo Trimestral (1TRIM / 2TRIM / 3TRIM / 4TRIM por Categoria & por Tempo de Resposta)
    const triNames = ['1º TRIM', '2º TRIM', '3º TRIM', '4º TRIM'];
    const triColors = ['#004586', '#FF420E', '#FFD320', '#579D1C'];
    const chCompCat = typeof global.renderSvgGroupedBarChart === 'function'
      ? global.renderSvgGroupedBarChart({
          title: `Comparativo Trimestral por Categoria (${yrSel})`,
          subtitle: 'Distribuição 1º a 4º Trimestre nas 7 categorias CH-10',
          categories: SMM_ATEND_CATEGORIAS_CH10,
          series: trisData.map((t, i) => ({
            name: triNames[i],
            color: triColors[i],
            values: SMM_ATEND_CATEGORIAS_CH10.map(c => Number(t.cats?.[c] || 0))
          })),
          isPercent: false,
          full: true
        })
      : '';
    const chCompResp = typeof global.renderSvgGroupedBarChart === 'function'
      ? global.renderSvgGroupedBarChart({
          title: `Comparativo Trimestral — Tempo de Resposta (${yrSel})`,
          subtitle: 'Mesmo dia vs Entre 1–2 dias vs Maior que 2 dias por trimestre',
          categories: triNames.map(n => `${n} ${yrSel}`),
          series: [
            { name: 'Mesmo dia', color: '#004586', values: trisData.map(t => t.mesmoDia || 0) },
            { name: `1 a ${slaDias} d.u.`, color: '#579D1C', values: trisData.map(t => t.ate2Dias || 0) },
            { name: `> ${slaDias} d.u.`, color: '#FF420E', values: trisData.map(t => t.maior2Dias || 0) }
          ],
          isPercent: false
        })
      : '';

    const igscSummaryTable = `
      <div class="sgq-section-card" style="padding:10px 12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <strong style="font-size:0.80rem;color:var(--accent);">⭐ Quadro Anual IGSC (FEID 10-01/2021 — Meta ≥ ${String(metaIgsc).replace('.', ',')}%)</strong>
          <span class="badge badge-info" style="font-size:0.65rem;">${obterParamsIgscV58(sec).incluirRegularNoIndice ? '(Ótimo + Regular) / Total' : 'Ótimo / Total'}</span>
        </div>
        <div class="excel-doc-wrap">
          <table class="excel-doc-table" style="width:100%;">
            <thead><tr><th>Ano</th><th>Ótimo</th><th>Regular</th><th>Ruim</th><th>Total Resp.</th><th>IGSC (%)</th></tr></thead>
            <tbody>
              ${igscAnos.map(pt => `
                <tr>
                  <td class="mono" style="font-weight:700;">${pt.ano}</td>
                  <td class="mono">${pt.totalResp > 0 ? pt.otimo : '—'}</td>
                  <td class="mono">${pt.totalResp > 0 ? pt.regular : '—'}</td>
                  <td class="mono">${pt.totalResp > 0 ? pt.ruim : '—'}</td>
                  <td class="mono">${pt.totalResp > 0 ? pt.totalResp : '—'}</td>
                  <td class="mono" style="font-weight:800;color:${pt.okPct != null && pt.okPct < metaIgsc ? '#dc2626' : '#004586'};">${fmtPctBr(pt.okPct, 1)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;

    const headerBar = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 11px;">
        <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
          <strong style="font-size:0.84rem;color:var(--accent);">📦 Indicadores Oficiais de Atendimento ao Cliente (CH-10) — ITREC &amp; IGSC</strong>
          <select class="inline-input" style="width:118px;" onchange="selecionarFiltroGrafAtendCH10V58('${esc(containerId)}', this.value, null)">
            ${yearsSorted.map(y => `<option value="${y}" ${y === yrSel ? 'selected' : ''}>Ciclo ${y}</option>`).join('')}
          </select>
          <select class="inline-input" style="width:155px;" onchange="selecionarFiltroGrafAtendCH10V58('${esc(containerId)}', null, this.value)">
            <option value="ALL" ${triSel === 'ALL' ? 'selected' : ''}>Anual Consolidado</option>
            ${[1, 2, 3, 4].map(t => `<option value="${t}" ${triSel === String(t) ? 'selected' : ''}>${t}º TRIM (${t}º Tri)</option>`).join('')}
          </select>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="abrirPreviaFichaIdOficialSMM('ITREC', ${yrSel}, ${triNumSel || 1})">📄 Ficha ITREC (A4/.ODT)</button>
          <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="abrirPreviaFichaIdOficialSMM('IGSC', ${yrSel}, 4)">📄 Ficha IGSC (A4/.ODT)</button>
          <button type="button" class="btn btn-xs btn-info" onclick="baixarQuestionarioSatisfacaoOdtSMM(${yrSel})">📝 Questionário (.ODT)</button>
          <button type="button" class="btn btn-xs" onclick="abrirModalFeriadosLicAtendimentoV58()">📅 Feriados e LIC</button>
          <button type="button" class="btn btn-xs btn-success" onclick="abrirModalRegistrarIgscManualV58()">⭐ + Questionário IGSC</button>
        </div>
      </div>`;

    const html = `
      ${headerBar}
      <div class="sgq-charts-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:12px;">
        ${chItrec}
        ${chIgsc}
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px;">
        ${tblTempoResp}
        ${igscSummaryTable}
      </div>
      <div class="sgq-charts-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:12px;">
        ${chCategorias}
        ${chTempoResp}
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px;">
        ${tblCategorias}
        ${chCompResp}
      </div>
      ${chCompCat}`;

    cont.innerHTML = html;
    return html;
  }

  function selecionarFiltroGrafAtendCH10V58(containerId, anoVal, triVal) {
    if (anoVal !== null && anoVal !== undefined && anoVal !== '') _attGrafCicloV58 = Number(anoVal);
    if (triVal !== null && triVal !== undefined && triVal !== '') _attGrafTriV58 = String(triVal);
    renderizarPainelGraficosAtendimentoCH10SMM(containerId, { ciclo: _attGrafCicloV58, tri: _attGrafTriV58 });
  }

  // Exporta API pública no escopo global
  const exportsMap = {
    SMM_ATEND_CATEGORIAS_CH10,
    SMM_ATEND_FERIADOS_LIC_PADRAO_V58,
    SMM_IGSC_QUESITOS_OFICIAIS_V58,
    obterFeriadosLicAtendimentoV58,
    obterSetFeriadosLicAtendimentoV58,
    calcularDiasUteisComFeriadosV58,
    recalcularPrazosAtendimentosV58,
    abrirModalFeriadosLicAtendimentoV58,
    adicionarFeriadoLicV58,
    removerFeriadoLicV58,
    restaurarFeriadosLicPadraoV58,
    inferirCategoriaAtendimentoCh10V58,
    obterCicloTriDataIsoV58,
    calcularItrecTrimestreCH10V58,
    calcularItrecAnualCH10V58,
    normalizarConceitoIgscV58,
    extrairContagemIgscItemV58,
    calcularIgscAnualCH10V58,
    calcularIgscTrimestreCompatV58,
    registrarRespostaIgscManualV58,
    abrirModalRegistrarIgscManualV58,
    salvarModalRegistrarIgscManualV58,
    gerarBlobOdtQuestionarioClienteV58,
    baixarQuestionarioSatisfacaoOdtSMM,
    renderizarPainelGraficosAtendimentoCH10SMM,
    selecionarFiltroGrafAtendCH10V58
  };

  Object.entries(exportsMap).forEach(([k, v]) => { global[k] = v; });
})(typeof window !== 'undefined' ? window : globalThis);
