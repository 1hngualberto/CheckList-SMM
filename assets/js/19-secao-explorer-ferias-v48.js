/* ============================================================================
   MODULO 19: UX SECAO CH-12.2, REQUERIMENTO DE FERIAS, SITREP ELABORADO,
   EXPLORER DE ARQUIVOS, EXCLUSAO EM MASSA & COMPARACOES 1-CLIQUE (v48.0)
   ============================================================================ */
(function (global) {
  'use strict';

  const SMM_DISMISSED_ALERTS_KEY_V48 = 'smm_dismissed_alerts_v48';
  const SMM_GRAD_EXTENSO_MB_V48 = {
    MN: 'Marinheiro',
    SD: 'Soldado',
    CB: 'Cabo',
    '3ºSG': 'Terceiro-Sargento',
    '3SG': 'Terceiro-Sargento',
    '2ºSG': 'Segundo-Sargento',
    '2SG': 'Segundo-Sargento',
    '1ºSG': 'Primeiro-Sargento',
    '1SG': 'Primeiro-Sargento',
    SO: 'Suboficial',
    GM: 'Guarda-Marinha',
    '2ºT': 'Segundo-Tenente',
    '2T': 'Segundo-Tenente',
    '1ºT': 'Primeiro-Tenente',
    '1T': 'Primeiro-Tenente',
    CT: 'Capitão-Tenente',
    CC: 'Capitão de Corveta',
    CF: 'Capitão de Fragata',
    CMG: 'Capitão de Mar e Guerra',
    CA: 'Contra-Almirante',
    VA: 'Vice-Almirante',
    AE: 'Almirante de Esquadra'
  };

  const NAVAL_MONTHS_ABR_V48 = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const PT_WEEKDAYS_V48 = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

  const PASTAS_MESES_V48 = {
    '01': '01_JANEIRO', '02': '02_FEVEREIRO', '03': '03_MARÇO', '04': '04_ABRIL',
    '05': '05_MAIO', '06': '06_JUNHO', '07': '07_JULHO', '08': '08_AGOSTO',
    '09': '09_SETEMBRO', '10': '10_OUTUBRO', '11': '11_NOVEMBRO', '12': '12_DEZEMBRO'
  };

  let secExplorerPathV48 = { year: '', month: '', category: '' };
  let activeReqFeriasCtxV48 = null;
  let activeCompStateV48 = {
    AVISOS: { period: '', selectedIds: new Set(), shipIds: new Set(), detIds: new Set(), activeTab: 'tabela', running: false, pct: 0, log: '', auditScope: 'all' },
    METEOROMARINHA: { period: '', selectedIds: new Set(), shipIds: new Set(), detIds: new Set(), activeTab: 'tabela', running: false, pct: 0, log: '', auditScope: 'all' }
  };

  function getEscV48() {
    return global.escapeHtml || (s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
  }

  function getSecDataV48() {
    if (typeof global.getSectionDataV45 === 'function') return global.getSectionDataV45();
    if (typeof sectionData !== 'undefined' && sectionData) return sectionData;
    return global.sectionData || { files: [], runs: [] };
  }

  function getAdestDataV48() {
    if (typeof global.getAdestDataV46 === 'function') return global.getAdestDataV46();
    if (typeof adestData !== 'undefined' && adestData) return adestData;
    return global.adestData || { people: [] };
  }

  function getAuthSessV48() {
    if (typeof smmAuthSession !== 'undefined' && smmAuthSession) return smmAuthSession;
    return global.smmAuthSession || null;
  }

  /* --------------------------------------------------------------------------
     1. SISTEMA INTELIGENTE DE ALERTAS (SEM AUTO-ALERTA & DISPENSAR APOS CONFERIR)
     -------------------------------------------------------------------------- */
  function obterChaveDismissedAlertV48() {
    const out = {};
    try {
      const raw = localStorage.getItem(SMM_DISMISSED_ALERTS_KEY_V48);
      if (raw) Object.assign(out, JSON.parse(raw) || {});
    } catch (_) {}
    const ad = getAdestDataV48();
    if (ad?.dismissedAlertsV48 && typeof ad.dismissedAlertsV48 === 'object') {
      Object.assign(out, ad.dismissedAlertsV48);
    }
    const sec = getSecDataV48();
    if (sec?.verifiedAlertsV50 && typeof sec.verifiedAlertsV50 === 'object') {
      Object.assign(out, sec.verifiedAlertsV50);
    }
    return out;
  }

  function alertaFoiVerificadoV48(alertSig) {
    if (!alertSig) return false;
    const map = obterChaveDismissedAlertV48();
    const val = map[String(alertSig)];
    if (!val) return false;
    return Boolean(val);
  }

  function marcarAlertaVerificadoV48(alertSig, skipSync = false) {
    if (!alertSig) return false;
    const sig = String(alertSig);
    const map = obterChaveDismissedAlertV48();
    map[sig] = new Date().toISOString();
    try { localStorage.setItem(SMM_DISMISSED_ALERTS_KEY_V48, JSON.stringify(map)); } catch (_) {}
    const ad = getAdestDataV48();
    if (ad) {
      if (!ad.dismissedAlertsV48 || typeof ad.dismissedAlertsV48 !== 'object') ad.dismissedAlertsV48 = {};
      ad.dismissedAlertsV48[sig] = map[sig];
      if (!skipSync && typeof global.salvarAdestNuvem === 'function') {
        global.salvarAdestNuvem().catch(() => {});
      }
    }
    const sec = getSecDataV48();
    if (sec) {
      if (!sec.verifiedAlertsV50 || typeof sec.verifiedAlertsV50 !== 'object') sec.verifiedAlertsV50 = {};
      sec.verifiedAlertsV50[sig] = map[sig];
      if (!skipSync) {
        if (typeof global.agendarSalvarDadosSecaoNuvemV50 === 'function') {
          global.agendarSalvarDadosSecaoNuvemV50({ silent: true, skipConsolidate: true });
        } else if (typeof global.salvarDadosSecaoNuvem === 'function') {
          global.salvarDadosSecaoNuvem({ silent: true, skipConsolidate: true }).catch(() => {});
        }
      }
    }
    if (typeof global.renderizarPainelAdestSecao === 'function') global.renderizarPainelAdestSecao();
    if (typeof global.renderizarKpisSecaoCH122 === 'function') global.renderizarKpisSecaoCH122();
    if (typeof global.renderizarBannerAprovacoesSupervisorV46 === 'function') global.renderizarBannerAprovacoesSupervisorV46();
    if (typeof global.renderizarAlertasPessoaisMilitarV46 === 'function') global.renderizarAlertasPessoaisMilitarV46();
    if (typeof global.mostrarToast === 'function') global.mostrarToast('✓ Alerta verificado e removido da tela.', 'info');
    return true;
  }

  function ehAcaoDaPropriaContaLogadaV48(metaObj) {
    if (!metaObj || typeof metaObj !== 'object') return false;
    if (String(metaObj.source || '').toLowerCase() === 'celular') return false;
    const curEmail = String(getAuthSessV48()?.email || '').trim().toLowerCase();
    if (!curEmail) return false;
    const actor = String(
      metaObj.updatedByEmail ||
      metaObj.createdByEmail ||
      metaObj.submittedByEmail ||
      metaObj.submittedBy ||
      metaObj.actorEmail ||
      ''
    ).trim().toLowerCase();
    return Boolean(actor && actor === curEmail);
  }

  function agruparAlertasSecaoV48(alertsRaw) {
    const raw = Array.isArray(alertsRaw) ? alertsRaw : [];
    const groupedMap = new Map();
    const result = [];

    raw.forEach((a, idx) => {
      if (!a) return;
      const baseSig = String(a.sig || `${a.personId || 'sec'}_${a.tab || 'geral'}_${String(a.title || '').slice(0, 60)}`);
      a.sig = baseSig;
      if (alertaFoiVerificadoV48(baseSig)) return;

      // Agrupa afastamentos coletivos idênticos (ex.: recesso coletivo até mesma data / mesma obs)
      if (a.groupKey) {
        const gSig = `grp_${a.groupKey}`;
        if (alertaFoiVerificadoV48(gSig)) return;
        if (!groupedMap.has(gSig)) {
          groupedMap.set(gSig, { ...a, sig: gSig, _members: [a] });
        } else {
          groupedMap.get(gSig)._members.push(a);
        }
        return;
      }
      result.push(a);
    });

    groupedMap.forEach((grp) => {
      const members = grp._members || [];
      if (members.length > 1) {
        const nomes = members.map(m => m.shortName || m.title || m.personId).filter(Boolean).slice(0, 5);
        const mais = members.length > 5 ? ` e +${members.length - 5}` : '';
        result.push({
          ...grp,
          personId: '',
          isGroup: true,
          groupCount: members.length,
          title: `📅 ${grp.groupTitle || grp.groupTitlePrefix || 'Afastamento Coletivo'} — ${members.length} militares`,
          detail: `${grp.groupDetail || grp.detail || ''} (${nomes.join(', ')}${mais})`
        });
      } else if (members.length === 1) {
        result.push(members[0]);
      }
    });

    return result.sort((x, y) => (Number(x.priority) || 99) - (Number(y.priority) || 99));
  }

  /* --------------------------------------------------------------------------
     2. REQUERIMENTO DE FERIAS FIEL AO MODELO & AUTORIDADE EDITAVEL
     -------------------------------------------------------------------------- */
  function obterConfigAutoridadeDocsV48() {
    const ad = getAdestDataV48();
    const cur = (ad && ad.docAuthorityCfg && typeof ad.docAuthorityCfg === 'object') ? ad.docAuthorityCfg : {};
    return {
      destinatario: cur.destinatario || 'Diretor do Centro de Hidrografia da Marinha',
      porOrdemNome: cur.porOrdemNome || 'LEONARDO OGG FERREIRA LOURENÇO',
      porOrdemPosto: cur.porOrdemPosto || 'Capitão de Corveta',
      porOrdemCargo: cur.porOrdemCargo || 'Superintendente de Administração',
      despachoTexto: cur.despachoTexto || 'DEFERIDO, de acordo com as alíneas d e e do inciso II do Art. 2º, todos da MP nº 2.215-10, de 31AGO2001; Art. 80 e seu § 2º e Art. 82 e seu parágrafo único, todos do Dec nº 4.307, de 18JUL2002.',
      localAssinatura: cur.localAssinatura || 'Niterói, RJ, na data da assinatura.'
    };
  }

  async function salvarConfigAutoridadeDocsV48(patch = null) {
    const ad = getAdestDataV48();
    if (!ad) return false;
    const g = id => String(document.getElementById(id)?.value || '').trim();
    const prev = obterConfigAutoridadeDocsV48();
    const normPatch = (patch && typeof patch === 'object') ? {
      ...patch,
      ...(patch.nome !== undefined && patch.porOrdemNome === undefined ? { porOrdemNome: String(patch.nome || '').toUpperCase() } : {}),
      ...(patch.posto !== undefined && patch.porOrdemPosto === undefined ? { porOrdemPosto: patch.posto } : {}),
      ...(patch.cargo !== undefined && patch.porOrdemCargo === undefined ? { porOrdemCargo: patch.cargo } : {})
    } : null;
    const next = normPatch ? { ...prev, ...normPatch } : {
      destinatario: g('cfgDocDestinatarioV48') || prev.destinatario,
      porOrdemNome: (g('cfgDocPorOrdemNomeV48') || prev.porOrdemNome).toUpperCase(),
      porOrdemPosto: g('cfgDocPorOrdemPostoV48') || prev.porOrdemPosto,
      porOrdemCargo: g('cfgDocPorOrdemCargoV48') || prev.porOrdemCargo,
      despachoTexto: g('cfgDocDespachoV48') || prev.despachoTexto,
      localAssinatura: g('cfgDocLocalV48') || prev.localAssinatura
    };
    ad.docAuthorityCfg = next;
    if (typeof global.salvarAdestNuvem === 'function') await global.salvarAdestNuvem().catch(() => {});
    if (typeof global.mostrarToast === 'function') global.mostrarToast('✍️ Autoridade e cabeçalho padrão dos documentos salvos!');
    return true;
  }

  function formatarPostoExtensoReqV48(rankStr) {
    const raw = String(rankStr || '').trim().toUpperCase();
    if (!raw) return 'Militar';
    const clean = raw.replace(/\s+/g, '');
    const m = clean.match(/^([0-9]+º?(?:SG|T)|MN|SD|CB|SO|GM|CT|CC|CF|CMG|CA|VA|AE)[- ]?\(?([A-ZÀ-Ü]{1,6})?\)?/i);
    if (!m) return rankStr;
    const baseKey = m[1].toUpperCase();
    const ext = SMM_GRAD_EXTENSO_MB_V48[baseKey] || m[1];
    const esp = m[2] ? ` (${m[2].toUpperCase()})` : '';
    return `${ext}${esp}`;
  }

  function formatarDataNavalReqV48(iso) {
    const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return '___MMM____';
    const mmIdx = Math.max(0, Math.min(11, parseInt(m[2], 10) - 1));
    return `${m[3]}${NAVAL_MONTHS_ABR_V48[mmIdx]}${m[1]}`;
  }

  function formatarPeriodosFeriasReqV48(stages) {
    const valid = (Array.isArray(stages) ? stages : []).filter(s => s && s.startDate);
    if (!valid.length) return '___MMM____ a ___MMM____';
    const parts = valid.map(s => {
      const ini = formatarDataNavalReqV48(s.startDate);
      const fim = formatarDataNavalReqV48(s.endDate || s.startDate);
      return `${ini} a ${fim}`;
    });
    if (parts.length === 1) return parts[0];
    if (parts.length === 2) return `${parts[0]} e ${parts[1]}`;
    return `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`;
  }

  function montarModeloDadosReqFeriasV48(p, vpIdx = 0) {
    const auth = obterConfigAutoridadeDocsV48();
    const prof = p?.secProfile || {};
    const plans = Array.isArray(prof.vacationPlans) ? prof.vacationPlans : [];
    const vp = plans[vpIdx] || plans[0] || { year: String(new Date().getFullYear()), stages: [] };
    const nome = String(p?.fullName || p?.nomeCompleto || `${p?.rank || ''} ${p?.nomeGuerra || ''}`).trim().toUpperCase();
    const rankNip = `${String(p?.rank || '').trim()} ${String(p?.nip || '').trim()}`.trim();
    const exercicio = String(vp.year || new Date().getFullYear());
    const periodos = formatarPeriodosFeriasReqV48(vp.stages);
    const bodyText = `${nome}, ${rankNip}, servindo presentemente neste Centro, requer que se digne conceder o direito pecuniário abaixo especificado, referente às férias regulamentares do exercício de ${exercicio}, a serem gozadas nos períodos de ${periodos}, de acordo com as alíneas d e e do inciso II, todos do Art. 2º da MP nº 2.215-10, de 31AGO2001; Art. 80 e seu § 2º e Art. 82 e seu parágrafo único, todos do Dec nº 4.307, de 18JUL2002:`;

    return {
      personId: p?.id || '',
      vpIdx,
      nome,
      rankNip,
      rankExtenso: formatarPostoExtensoReqV48(p?.rank || ''),
      exercicio,
      periodos,
      destinatario: auth.destinatario,
      despachoTexto: auth.despachoTexto,
      localAssinatura: auth.localAssinatura,
      porOrdemNome: auth.porOrdemNome,
      porOrdemPosto: auth.porOrdemPosto,
      porOrdemCargo: auth.porOrdemCargo,
      bodyText,
      optAdicionalFerias: true,
      optAdicionalNatalino: false,
      optRemuneracaoFerias: false
    };
  }

  function atualizarPreviaReqFeriasV48() {
    const prev = document.getElementById('reqFeriasPreviewV48');
    if (!prev) return;
    const d = lerCamposModalReqFeriasV48();
    const esc = getEscV48();
    const simX = v => v ? 'SIM ( X ) &nbsp;&nbsp; NÃO ( &nbsp;&nbsp; )' : 'SIM ( &nbsp;&nbsp; ) &nbsp;&nbsp; NÃO ( X )';
    prev.innerHTML = `
      <div class="smm-req-ferias-a4">
        <div style="margin-bottom:14px;">${esc(d.destinatario)}</div>
        <div style="margin-left:44%;margin-bottom:16px;text-align:justify;">
          <div>${esc(d.despachoTexto)}</div>
          <div style="margin-top:16px;text-align:right;">${esc(d.localAssinatura)}</div>
          <div style="margin-top:14px;">Por ordem:</div>
          <div style="margin-top:24px;text-align:center;">
            <div style="font-weight:700;">${esc(d.porOrdemNome)}</div>
            <div>${esc(d.porOrdemPosto)}</div>
            <div>${esc(d.porOrdemCargo)}</div>
          </div>
        </div>
        <div style="text-align:justify;text-indent:42px;line-height:1.5;margin-bottom:18px;">${esc(d.bodyText)}</div>
        <div style="margin-left:38px;display:flex;flex-direction:column;gap:6px;margin-bottom:18px;">
          <div style="display:flex;justify-content:space-between;max-width:440px;"><span>a) Adicional de Férias:</span><span>${simX(d.optAdicionalFerias)}</span></div>
          <div style="display:flex;justify-content:space-between;max-width:440px;"><span>b) Adicional Natalino:</span><span>${simX(d.optAdicionalNatalino)}</span></div>
          <div style="display:flex;justify-content:space-between;max-width:440px;"><span>c) Remuneração de Férias:</span><span>${simX(d.optRemuneracaoFerias)}</span></div>
        </div>
        <div style="margin-bottom:12px;">Nestes termos, pede deferimento.</div>
        <div style="margin-bottom:28px;">${esc(d.localAssinatura)}</div>
        <div style="text-align:center;">
          <div style="font-weight:700;">${esc(d.nome)}</div>
          <div>${esc(d.rankExtenso)}</div>
        </div>
      </div>`;
  }

  function lerCamposModalReqFeriasV48() {
    const g = id => String(document.getElementById(id)?.value || '').trim();
    const b = id => Boolean(document.getElementById(id)?.checked);
    const base = activeReqFeriasCtxV48 || {};
    return {
      ...base,
      destinatario: g('reqFerDestV48') || base.destinatario || 'Diretor do Centro de Hidrografia da Marinha',
      despachoTexto: g('reqFerDespV48') || base.despachoTexto || '',
      porOrdemNome: g('reqFerAuthNomeV48') || base.porOrdemNome || '',
      porOrdemPosto: g('reqFerAuthPostoV48') || base.porOrdemPosto || '',
      porOrdemCargo: g('reqFerAuthCargoV48') || base.porOrdemCargo || '',
      localAssinatura: g('reqFerLocalV48') || base.localAssinatura || 'Niterói, RJ, na data da assinatura.',
      bodyText: g('reqFerBodyV48') || base.bodyText || '',
      nome: (g('reqFerMilNomeV48') || base.nome || '').toUpperCase(),
      rankExtenso: g('reqFerMilExtV48') || base.rankExtenso || '',
      optAdicionalFerias: b('reqFerOptAV48'),
      optAdicionalNatalino: b('reqFerOptBV48'),
      optRemuneracaoFerias: b('reqFerOptCV48')
    };
  }

  function abrirModalReqFeriasV48(personId, vpIdx = 0) {
    const ad = getAdestDataV48();
    const p = (ad?.people || []).find(x => x.id === personId);
    if (!p) return null;
    if (typeof global.lerCamposAtuaisFichaParaObjeto === 'function') global.lerCamposAtuaisFichaParaObjeto();
    const dados = montarModeloDadosReqFeriasV48(p, vpIdx);
    activeReqFeriasCtxV48 = dados;

    const modal = document.getElementById('reqFeriasModalV48');
    const body = document.getElementById('reqFeriasModalBodyV48');
    const esc = getEscV48();
    if (body) {
      body.innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 1.15fr;gap:12px;align-items:start;">
          <div style="display:flex;flex-direction:column;gap:8px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:9px;padding:10px;">
            <strong style="font-size:0.82rem;color:var(--accent);">✏️ Campos Editáveis do Requerimento</strong>
            <div class="field"><label>Destinatário</label><input id="reqFerDestV48" class="inline-input" value="${esc(dados.destinatario)}" oninput="atualizarPreviaReqFeriasV48()" /></div>
            <div class="field"><label>Texto do Despacho</label><textarea id="reqFerDespV48" class="notes-area" rows="3" oninput="atualizarPreviaReqFeriasV48()">${esc(dados.despachoTexto)}</textarea></div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <div class="field"><label>Autoridade "Por ordem" (Nome)</label><input id="reqFerAuthNomeV48" class="inline-input" data-uppercase="1" value="${esc(dados.porOrdemNome)}" oninput="atualizarPreviaReqFeriasV48()" /></div>
              <div class="field"><label>Posto da Autoridade</label><input id="reqFerAuthPostoV48" class="inline-input" value="${esc(dados.porOrdemPosto)}" oninput="atualizarPreviaReqFeriasV48()" /></div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <div class="field"><label>Cargo ("Por ordem")</label><input id="reqFerAuthCargoV48" class="inline-input" value="${esc(dados.porOrdemCargo)}" oninput="atualizarPreviaReqFeriasV48()" /></div>
              <div class="field"><label>Local e Data</label><input id="reqFerLocalV48" class="inline-input" value="${esc(dados.localAssinatura)}" oninput="atualizarPreviaReqFeriasV48()" /></div>
            </div>
            <div class="field"><label>Texto Principal do Requerimento</label><textarea id="reqFerBodyV48" class="notes-area" rows="5" oninput="atualizarPreviaReqFeriasV48()">${esc(dados.bodyText)}</textarea></div>
            <div style="display:flex;gap:12px;flex-wrap:wrap;background:var(--bg-card);padding:7px 9px;border-radius:7px;border:1px solid var(--border);font-size:0.78rem;">
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input id="reqFerOptAV48" type="checkbox" ${dados.optAdicionalFerias ? 'checked' : ''} onchange="atualizarPreviaReqFeriasV48()" /> a) Adicional de Férias</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input id="reqFerOptBV48" type="checkbox" ${dados.optAdicionalNatalino ? 'checked' : ''} onchange="atualizarPreviaReqFeriasV48()" /> b) Adicional Natalino</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input id="reqFerOptCV48" type="checkbox" ${dados.optRemuneracaoFerias ? 'checked' : ''} onchange="atualizarPreviaReqFeriasV48()" /> c) Remuneração de Férias</label>
            </div>
            <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:6px;">
              <div class="field"><label>Assinatura (Nome Completo)</label><input id="reqFerMilNomeV48" class="inline-input" data-uppercase="1" value="${esc(dados.nome)}" oninput="atualizarPreviaReqFeriasV48()" /></div>
              <div class="field"><label>Posto/Grad por Extenso</label><input id="reqFerMilExtV48" class="inline-input" value="${esc(dados.rankExtenso)}" oninput="atualizarPreviaReqFeriasV48()" /></div>
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-xs btn-ghost" onclick="salvarConfigAutoridadeDocsV48({ destinatario: document.getElementById('reqFerDestV48')?.value, porOrdemNome: document.getElementById('reqFerAuthNomeV48')?.value, porOrdemPosto: document.getElementById('reqFerAuthPostoV48')?.value, porOrdemCargo: document.getElementById('reqFerAuthCargoV48')?.value, despachoTexto: document.getElementById('reqFerDespV48')?.value, localAssinatura: document.getElementById('reqFerLocalV48')?.value })">💾 Salvar Autoridade como Padrão</button>
            </div>
          </div>
          <div id="reqFeriasPreviewV48" style="max-height:70vh;overflow:auto;"></div>
        </div>`;
      atualizarPreviaReqFeriasV48();
    }
    if (modal) modal.classList.add('open');
    return dados;
  }

  function gerarBlobOdtReqFeriasV48(dadosOverride = null) {
    const d = dadosOverride || lerCamposModalReqFeriasV48();
    const escXml = (typeof global.escapeXmlOdfSMM === 'function')
      ? global.escapeXmlOdfSMM
      : (s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
    const mkChoice = (lbl, sim) => `${lbl}    ${sim ? 'SIM ( X )   NÃO (   )' : 'SIM (   )   NÃO ( X )'}`;

    const mimetype = 'application/vnd.oasis.opendocument.text';
    const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:media-type="${mimetype}"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">
  <office:automatic-styles>
    <style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="2cm" fo:margin-bottom="2cm" fo:margin-left="2.5cm" fo:margin-right="2cm"/></style:page-layout>
  </office:automatic-styles>
  <office:master-styles>
    <style:master-page style:name="Standard" style:page-layout-name="pm1"/>
  </office:master-styles>
</office:document-styles>`;

    const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">
  <office:automatic-styles>
    <style:style style:name="PNormal" style:family="paragraph"><style:paragraph-properties fo:line-height="130%" fo:margin-bottom="0.22cm"/><style:text-properties fo:font-family="Liberation Sans" fo:font-size="11pt"/></style:style>
    <style:style style:name="PDesp" style:family="paragraph"><style:paragraph-properties fo:margin-left="7.6cm" fo:text-align="justify" fo:line-height="125%" fo:margin-bottom="0.20cm"/><style:text-properties fo:font-family="Liberation Sans" fo:font-size="11pt"/></style:style>
    <style:style style:name="PDespRight" style:family="paragraph"><style:paragraph-properties fo:margin-left="7.6cm" fo:text-align="end" fo:margin-top="0.25cm" fo:margin-bottom="0.25cm"/><style:text-properties fo:font-family="Liberation Sans" fo:font-size="11pt"/></style:style>
    <style:style style:name="PAuthCenter" style:family="paragraph"><style:paragraph-properties fo:margin-left="7.6cm" fo:text-align="center" fo:line-height="120%"/><style:text-properties fo:font-family="Liberation Sans" fo:font-size="11pt"/></style:style>
    <style:style style:name="PCorpo" style:family="paragraph"><style:paragraph-properties fo:text-align="justify" fo:text-indent="1.25cm" fo:line-height="135%" fo:margin-top="0.35cm" fo:margin-bottom="0.35cm"/><style:text-properties fo:font-family="Liberation Sans" fo:font-size="11pt"/></style:style>
    <style:style style:name="PItem" style:family="paragraph"><style:paragraph-properties fo:margin-left="1.25cm" fo:line-height="135%" fo:margin-bottom="0.14cm"/><style:text-properties fo:font-family="Liberation Sans" fo:font-size="11pt"/></style:style>
    <style:style style:name="PCenter" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:line-height="125%"/><style:text-properties fo:font-family="Liberation Sans" fo:font-size="11pt"/></style:style>
  </office:automatic-styles>
  <office:body>
    <office:text>
      <text:p text:style-name="PNormal">${escXml(d.destinatario)}</text:p>
      <text:p text:style-name="PDesp">${escXml(d.despachoTexto)}</text:p>
      <text:p text:style-name="PDespRight">${escXml(d.localAssinatura)}</text:p>
      <text:p text:style-name="PDesp">Por ordem:</text:p>
      <text:p text:style-name="PAuthCenter"><text:line-break/></text:p>
      <text:p text:style-name="PAuthCenter">${escXml(d.porOrdemNome)}</text:p>
      <text:p text:style-name="PAuthCenter">${escXml(d.porOrdemPosto)}</text:p>
      <text:p text:style-name="PAuthCenter">${escXml(d.porOrdemCargo)}</text:p>
      <text:p text:style-name="PCorpo">${escXml(d.bodyText)}</text:p>
      <text:p text:style-name="PItem">${escXml(mkChoice('a) Adicional de Férias:....................', d.optAdicionalFerias))}</text:p>
      <text:p text:style-name="PItem">${escXml(mkChoice('b) Adicional Natalino:.....................', d.optAdicionalNatalino))}</text:p>
      <text:p text:style-name="PItem">${escXml(mkChoice('c) Remuneração de Férias:..............', d.optRemuneracaoFerias))}</text:p>
      <text:p text:style-name="PNormal"><text:line-break/>Nestes termos, pede deferimento.</text:p>
      <text:p text:style-name="PNormal">${escXml(d.localAssinatura)}</text:p>
      <text:p text:style-name="PCenter"><text:line-break/><text:line-break/>${escXml(d.nome)}</text:p>
      <text:p text:style-name="PCenter">${escXml(d.rankExtenso)}</text:p>
    </office:text>
  </office:body>
</office:document-content>`;

    if (typeof global.gerarBlobZip === 'function') {
      const enc = new TextEncoder();
      const blob = global.gerarBlobZip([
        { path: 'mimetype', bytes: enc.encode(mimetype) },
        { path: 'META-INF/manifest.xml', bytes: enc.encode(manifestXml) },
        { path: 'styles.xml', bytes: enc.encode(stylesXml) },
        { path: 'content.xml', bytes: enc.encode(contentXml) }
      ]);
      return new Blob([blob], { type: mimetype });
    }
    return new Blob([contentXml], { type: 'text/xml;charset=utf-8' });
  }

  function baixarOdtReqFeriasV48() {
    const d = lerCamposModalReqFeriasV48();
    const blob = gerarBlobOdtReqFeriasV48(d);
    const slug = String(d.nome || 'MILITAR').replace(/[^A-Z0-9]+/gi, '_').slice(0, 28);
    const nome = `Req_Ferias_${slug}.odt`;
    if (typeof global.baixarBlobGenerico === 'function') {
      global.baixarBlobGenerico(nome, blob);
    }
    if (typeof global.mostrarToast === 'function') global.mostrarToast(`📝 Requerimento de Férias (${nome}) baixado em .ODT!`);
  }

  function imprimirReqFeriasV48() {
    const d = lerCamposModalReqFeriasV48();
    const pa = document.getElementById('printArea');
    const prev = document.getElementById('reqFeriasPreviewV48');
    if (pa && prev) {
      pa.innerHTML = prev.innerHTML;
      window.print();
    } else if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(`🖨️ Pronto para imprimir requerimento de ${d.nome}.`);
    }
  }

  function copiarSigadReqFeriasV48() {
    const d = lerCamposModalReqFeriasV48();
    const simX = v => v ? 'SIM ( X )   NÃO (   )' : 'SIM (   )   NÃO ( X )';
    const txt = [
      d.destinatario,
      '',
      d.despachoTexto,
      d.localAssinatura,
      'Por ordem:',
      d.porOrdemNome,
      d.porOrdemPosto,
      d.porOrdemCargo,
      '',
      d.bodyText,
      '',
      `a) Adicional de Férias: ${simX(d.optAdicionalFerias)}`,
      `b) Adicional Natalino: ${simX(d.optAdicionalNatalino)}`,
      `c) Remuneração de Férias: ${simX(d.optRemuneracaoFerias)}`,
      '',
      'Nestes termos, pede deferimento.',
      d.localAssinatura,
      '',
      d.nome,
      d.rankExtenso
    ].join('\n');
    if (typeof global.copiarTexto === 'function') {
      global.copiarTexto(txt, '📋 Requerimento de Férias copiado para colar no SIGAD!');
    }
    return txt;
  }

  /* --------------------------------------------------------------------------
     3. SITREP ELABORADO (CABECALHO + METAR/SPECI + TFM + CARTAO PNG C/ BRASAO)
     -------------------------------------------------------------------------- */
  function obterUltimoMetarSpeciSitrepV48() {
    const c = String(global.smmUltimoMetarSpeciCacheV48 || '').trim();
    if (c) return c;
    const boxTxt = typeof document !== 'undefined'
      ? String(document.getElementById('meteoMetarBox')?.innerText || '').trim().split(/\r?\n/).find(l => /^(METAR|SPECI|SBRJ|SBGL)/i.test(l.trim())) || ''
      : '';
    return boxTxt.trim() || 'Consulte REDEMET / Apoio Meteo (sem cache local no momento)';
  }

  async function atualizarMetarParaSitrepV48() {
    if (typeof global.buscarMetarSpeciCodificado === 'function') {
      const res = await global.buscarMetarSpeciCodificado();
      if (res?.ok && Array.isArray(res.lines) && res.lines.length) {
        global.smmUltimoMetarSpeciCacheV48 = res.lines.find(l => /SBRJ/i.test(l)) || res.lines[0];
        if (typeof global.renderizarPainelSitrepSecao === 'function') global.renderizarPainelSitrepSecao();
        if (typeof global.mostrarToast === 'function') global.mostrarToast('🌦️ Último METAR/SPECI atualizado no SITREP!');
        return global.smmUltimoMetarSpeciCacheV48;
      }
    }
    return obterUltimoMetarSpeciSitrepV48();
  }

  function verificarDiaTfmV48(isoDate) {
    const m = String(isoDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const dt = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0) : new Date();
    const dow = dt.getDay();
    const isTfm = dow === 1 || dow === 3 || dow === 5;
    return {
      isTfm,
      dow,
      weekdayName: PT_WEEKDAYS_V48[dow] || '',
      label: isTfm ? '🏃 TFM — Hoje há Treinamento Físico Militar (Seg/Qua/Sex)' : ''
    };
  }

  function montarTextoSitrepElaboradoV48(isoDate, incluirRetorno = false) {
    const dtStr = String(isoDate || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const [yy, mm, dd] = dtStr.split('-');
    const dataBr = (yy && mm && dd) ? `${dd}/${mm}/${yy}` : dtStr;
    const tfm = verificarDiaTfmV48(dtStr);
    const metar = obterUltimoMetarSpeciSitrepV48();
    const secPeople = (typeof global.obterPessoasOrdenadasAdest === 'function'
      ? global.obterPessoasOrdenadasAdest()
      : (getAdestDataV48().people || [])).filter(p => p.isSectionMember);

    let prontos = 0, afastados = 0;
    const bodyLines = secPeople.map(p => {
      const st = (typeof global.obterSituacaoSitrepMilitarData === 'function')
        ? global.obterSituacaoSitrepMilitarData(p, dtStr)
        : { label: 'a bordo', isAway: false };
      if (st.isAway) afastados++; else prontos++;
      let txt = st.label || st.status || 'a bordo';
      if (incluirRetorno && st.isAway && st.returnDate && typeof global.formatarDataBRCurta === 'function') {
        txt += ` (retorno ${global.formatarDataBRCurta(st.returnDate)})`;
      }
      const nm = (typeof global.formatarNomeSitrepMilitar === 'function')
        ? global.formatarNomeSitrepMilitar(p)
        : `${p.rank || ''} ${p.nomeGuerra || ''}`.trim();
      return `• ${nm}: ${txt}`;
    });

    const lines = [
      '⚓ *SEÇÃO DE SERVIÇO METEOROLÓGICO MARINHO — CH-12.2*',
      `📅 *SITREP DIÁRIO — ${tfm.weekdayName}, ${dataBr}*`,
      `🌦️ *Último METAR/SPECI:* \`${metar}\``
    ];
    if (tfm.isTfm) lines.push('🏃 *TFM:* Hoje há Treinamento Físico Militar (Seg/Qua/Sex)');
    lines.push('────────────────────────────');
    lines.push(...bodyLines);
    lines.push('────────────────────────────');
    lines.push(`📊 *Efetivo:* ${secPeople.length} | Prontos/Svc: ${prontos} | Afastados: ${afastados}`);
    return lines.join('\n');
  }

  async function renderizarCanvasSitrepBrasaoV48(isoDate) {
    if (typeof document === 'undefined') return null;
    const dtStr = String(isoDate || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const [yy, mm, dd] = dtStr.split('-');
    const dataBr = `${dd}/${mm}/${yy}`;
    const tfm = verificarDiaTfmV48(dtStr);
    const metar = obterUltimoMetarSpeciSitrepV48();
    const secPeople = (typeof global.obterPessoasOrdenadasAdest === 'function'
      ? global.obterPessoasOrdenadasAdest()
      : (getAdestDataV48().people || [])).filter(p => p.isSectionMember);

    const W = 1080;
    const H = Math.max(540, 290 + secPeople.length * 46 + 90);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#071a2b');
    grad.addColorStop(1, '#0b2239');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0f3654';
    ctx.fillRect(0, 0, W, 155);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 155, W, 4);

    if (typeof global.BRASAO_CH122_DATA_URL === 'string' && global.BRASAO_CH122_DATA_URL.startsWith('data:image')) {
      try {
        const img = await new Promise((resolve) => {
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = () => resolve(null);
          im.src = global.BRASAO_CH122_DATA_URL;
        });
        if (img) ctx.drawImage(img, 36, 22, 110, 110);
      } catch (_) {}
    }

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 21px Segoe UI, sans-serif';
    ctx.fillText('CENTRO DE HIDROGRAFIA DA MARINHA • SEÇÃO CH-12.2', 168, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Segoe UI, sans-serif';
    ctx.fillText(`SITREP DIÁRIO — ${tfm.weekdayName}, ${dataBr}`, 168, 102);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 18px Consolas, monospace';
    ctx.fillText(`METAR/SPECI: ${metar.slice(0, 74)}`, 168, 136);

    let y = 188;
    if (tfm.isTfm) {
      ctx.fillStyle = 'rgba(16,185,129,0.22)';
      ctx.fillRect(36, y - 22, W - 72, 36);
      ctx.fillStyle = '#6ee7b7';
      ctx.font = 'bold 20px Segoe UI, sans-serif';
      ctx.fillText('🏃 HOJE É DIA DE TFM — TREINAMENTO FÍSICO MILITAR (SEG / QUA / SEX)', 54, y + 3);
      y += 50;
    }

    secPeople.forEach((p, idx) => {
      const st = (typeof global.obterSituacaoSitrepMilitarData === 'function')
        ? global.obterSituacaoSitrepMilitarData(p, dtStr)
        : { label: 'a bordo', isAway: false };
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(36, y - 16, W - 72, 40);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 22px Segoe UI, sans-serif';
      ctx.fillText(`${p.rank || ''} ${p.nomeGuerra || ''}`.trim(), 54, y + 11);
      ctx.fillStyle = st.isAway ? '#fcd34d' : '#6ee7b7';
      ctx.font = 'bold 21px Segoe UI, sans-serif';
      ctx.fillText(String(st.label || st.status || 'a bordo'), 460, y + 11);
      y += 46;
    });

    return canvas;
  }

  async function copiarOuBaixarCartaoSitrepPngV48(downloadOnly = false) {
    const dtEl = typeof document !== 'undefined' ? document.getElementById('sitrepDateSel') : null;
    const iso = (dtEl?.value || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const canvas = await renderizarCanvasSitrepBrasaoV48(iso);
    if (!canvas) return false;
    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
    if (!blob) return false;

    if (!downloadOnly && typeof navigator !== 'undefined' && navigator.clipboard && typeof ClipboardItem !== 'undefined') {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        if (typeof global.mostrarToast === 'function') global.mostrarToast('🖼️ Cartão SITREP com Brasão copiado! Cole direto no WhatsApp (Ctrl+V).');
        return true;
      } catch (_) {}
    }
    if (typeof global.baixarBlobGenerico === 'function') {
      global.baixarBlobGenerico(`SITREP_CH122_${iso}.png`, blob);
    }
    if (typeof global.mostrarToast === 'function') global.mostrarToast(`📥 Cartão SITREP_CH122_${iso}.png baixado!`);
    return true;
  }

  /* --------------------------------------------------------------------------
     4. WINDOWS EXPLORER DE ARQUIVOS & EXCLUSAO EM MASSA SEGURA (3 NIVEIS)
     -------------------------------------------------------------------------- */
  function abrirPastaExplorerV48(year = '', month = '', category = '') {
    secExplorerPathV48 = { year: String(year || ''), month: String(month || ''), category: String(category || '') };
    if (typeof global.secFilesSelectedYear !== 'undefined') {
      global.secFilesSelectedYear = secExplorerPathV48.year || 'ALL';
    }
    const mSel = document.getElementById('secFilterMonth');
    if (mSel) mSel.value = secExplorerPathV48.month || 'ALL';
    const cSel = document.getElementById('secFilterCat');
    if (cSel) cSel.value = secExplorerPathV48.category || 'ALL';
    if (typeof global.renderizarArquivosSecao === 'function') global.renderizarArquivosSecao();
    else renderizarExplorerBreadcrumbV48();
  }

  function subirNivelExplorerV48() {
    if (secExplorerPathV48.category) return abrirPastaExplorerV48(secExplorerPathV48.year, secExplorerPathV48.month, '');
    if (secExplorerPathV48.month) return abrirPastaExplorerV48(secExplorerPathV48.year, '', '');
    if (secExplorerPathV48.year) return abrirPastaExplorerV48('', '', '');
  }

  function renderizarExplorerBreadcrumbV48() {
    const box = document.getElementById('secExplorerBreadcrumbV48');
    if (!box) return;
    const esc = getEscV48();
    const files = Array.isArray(getSecDataV48().files) ? getSecDataV48().files : [];
    const yrSel = secExplorerPathV48.year || (typeof global.secFilesSelectedYear !== 'undefined' && global.secFilesSelectedYear !== 'ALL' ? global.secFilesSelectedYear : '') || (document.getElementById('secFilterMonth')?.value || '').slice(0, 4);
    const monRaw = document.getElementById('secFilterMonth')?.value || 'ALL';
    const triRaw = document.getElementById('secFilterTri')?.value || 'ALL';
    const catRaw = document.getElementById('secFilterCat')?.value || 'ALL';
    const monSel = secExplorerPathV48.month || (monRaw !== 'ALL' ? monRaw : '');
    const catSel = secExplorerPathV48.category || (catRaw !== 'ALL' ? catRaw : '');

    const catLabels = {
      avisos: 'Avisos',
      meteoromarinha: 'Meteoromarinha',
      ship: 'Navios / SHIP',
      detalhe: 'Detalhes',
      carta_sinotica: 'Cartas Sinóticas',
      pnboia: 'Boias PNBOIA (CH-11)',
      drive_lote: 'Rodadas'
    };

    const crumbs = [
      `<button type="button" class="smm-exp-crumb" onclick="abrirPastaExplorerV48('','','')">Acervo (${files.length})</button>`
    ];
    if (yrSel && yrSel !== 'ALL') {
      crumbs.push(`<span class="smm-exp-sep">›</span><button type="button" class="smm-exp-crumb" onclick="abrirPastaExplorerV48('${esc(yrSel)}','','')">${esc(yrSel)}</button>`);
    }
    if (catSel && catSel !== 'ALL') {
      crumbs.push(`<span class="smm-exp-sep">›</span><button type="button" class="smm-exp-crumb" onclick="abrirPastaExplorerV48('${esc(yrSel)}','','${esc(catSel)}')">${esc(catLabels[catSel] || catSel)}</button>`);
    }
    if (monSel && monSel !== 'ALL') {
      const mm = monSel.slice(5, 7);
      const yrM = monSel.slice(0, 4);
      crumbs.push(`<span class="smm-exp-sep">›</span><span class="smm-exp-crumb is-current">${esc(PASTAS_MESES_V48[mm] || monSel)} / ${esc(yrM)}</span>`);
    } else if (triRaw && triRaw !== 'ALL') {
      crumbs.push(`<span class="smm-exp-sep">›</span><span class="smm-exp-crumb is-current">${esc(triRaw)}</span>`);
    }

    const hasAvInScope = files.some(f => f && f.category === 'avisos' && !ehArquivoModeloOuTesteV49(f) && (!yrSel || yrSel === 'ALL' || String(f.refDate || '').startsWith(yrSel)) && (!monSel || monSel === 'ALL' || String(f.refDate || '').startsWith(monSel)));
    const hasMmInScope = files.some(f => f && f.category === 'meteoromarinha' && !ehArquivoModeloOuTesteV49(f) && (!yrSel || yrSel === 'ALL' || String(f.refDate || '').startsWith(yrSel)) && (!monSel || monSel === 'ALL' || String(f.refDate || '').startsWith(monSel)));
    let quickCompBtns = '';
    if (catSel === 'avisos' && hasAvInScope) {
      quickCompBtns = `<button type="button" class="btn btn-xs btn-primary" style="margin-left:auto;font-weight:800;" onclick="compararPastaAtualArquivosV66('AVISOS')">⚡ Comparar esta pasta (auto-coleta SHIP/Detalhe)</button>`;
    } else if (catSel === 'meteoromarinha' && hasMmInScope) {
      quickCompBtns = `<button type="button" class="btn btn-xs btn-primary" style="margin-left:auto;font-weight:800;" onclick="compararPastaAtualArquivosV66('METEOROMARINHA')">⚡ Comparar esta pasta (auto-coleta SHIP/Detalhe)</button>`;
    } else if ((!catSel || catSel === 'ALL') && (yrSel || monSel || (triRaw && triRaw !== 'ALL'))) {
      const b1 = hasAvInScope ? `<button type="button" class="btn btn-xs btn-primary" onclick="compararPastaAtualArquivosV66('AVISOS')">⚡ Comp. Avisos desta pasta</button>` : '';
      const b2 = hasMmInScope ? `<button type="button" class="btn btn-xs btn-info" onclick="compararPastaAtualArquivosV66('METEOROMARINHA')">⚡ Comp. Meteoro desta pasta</button>` : '';
      if (b1 || b2) quickCompBtns = `<span style="margin-left:auto;display:inline-flex;gap:5px;flex-wrap:wrap;">${b1}${b2}</span>`;
    }

    box.innerHTML = crumbs.join('') + quickCompBtns;
  }

  async function removerLoteArquivosSecaoV48(listaParaRemover, descTitulo = '') {
    const sec = getSecDataV48();
    const list = Array.isArray(listaParaRemover) ? listaParaRemover : [];
    if (!list.length) return 0;
    const idsSet = new Set(list.map(x => x.id));
    if (typeof global.enviarParaLixeiraSMM === 'function') {
      global.enviarParaLixeiraSMM({
        tipo: 'LOTE_ARQUIVOS_SECAO',
        titulo: descTitulo || `Lote de ${list.length} arquivo(s)`,
        detalhe: `${list.length} arquivos removidos em lote`,
        payload: { count: list.length, names: list.slice(0, 20).map(x => x.fileName) }
      });
    }
    sec.files = (sec.files || []).filter(f => !idsSet.has(f.id));
    list.forEach(f => {
      invalidarHashPastaCompV49(f.category, String(f.refDate || '').slice(0, 7));
    });
    [global.__secSelectedFileIds, global.secFilesSelectedIdsV45].forEach(selSet => {
      if (selSet instanceof Set) idsSet.forEach(id => selSet.delete(id));
    });
    for (const f of list) {
      if ((f.docKey || f.storagePath) && typeof global.excluirArquivoStorageOuLegadoSMM === 'function') {
        await global.excluirArquivoStorageOuLegadoSMM(f.docKey, f.storagePath || '', f.storageProvider || '').catch(() => {});
      }
    }
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem().catch(() => {});
    if (typeof global.renderizarWorkspaceSecao === 'function') global.renderizarWorkspaceSecao();
    if (typeof global.propagarAlteracaoSistemaSMM === 'function') global.propagarAlteracaoSistemaSMM('arquivos');
    if (typeof global.mostrarToast === 'function') global.mostrarToast(`🗑️ ${list.length} arquivo(s) excluído(s) do acervo!`);
    return list.length;
  }

  function excluirArquivosSelecionadosV48() {
    const sec = getSecDataV48();
    const sel = (global.__secSelectedFileIds instanceof Set && global.__secSelectedFileIds.size)
      ? global.__secSelectedFileIds
      : (global.secFilesSelectedIdsV45 instanceof Set ? global.secFilesSelectedIdsV45 : new Set());
    const targets = (sec.files || []).filter(f => sel.has(f.id));
    if (!targets.length) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('⚠️ Nenhum arquivo marcado nos checkboxes.');
      return;
    }
    if (typeof global.abrirConfirmacao === 'function') {
      global.abrirConfirmacao('🗑️ Excluir Arquivos Selecionados', `Deseja excluir ${targets.length} arquivo(s) marcado(s) do acervo e da nuvem?`, () => removerLoteArquivosSecaoV48(targets, `${targets.length} selecionados`), 'Excluir Selecionados', true);
    } else {
      removerLoteArquivosSecaoV48(targets, `${targets.length} selecionados`);
    }
  }

  function excluirPastaAtualArquivosV48() {
    const sec = getSecDataV48();
    const fMes = document.getElementById('secFilterMonth')?.value || 'ALL';
    const fCat = document.getElementById('secFilterCat')?.value || 'ALL';
    const q = String(document.getElementById('secFilesSearch')?.value || '').trim().toLowerCase();
    const yr = secExplorerPathV48.year || (global.secFilesSelectedYear && global.secFilesSelectedYear !== 'ALL' ? global.secFilesSelectedYear : '');
    const targets = (sec.files || []).filter(f => {
      if (yr && !String(f.refDate || '').startsWith(yr)) return false;
      if (fMes !== 'ALL' && !String(f.refDate || '').startsWith(fMes)) return false;
      if (fCat !== 'ALL' && f.category !== fCat) return false;
      if (q && !`${f.fileName} ${f.targetFolder} ${f.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (!targets.length) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('Nenhum arquivo encontrado nesta pasta/filtro.');
      return;
    }
    const label = `${yr || 'Todos anos'} / ${fMes} / ${fCat}`;
    if (typeof global.abrirConfirmacao === 'function') {
      global.abrirConfirmacao('🧹 Excluir Pasta Atual', `Confirmar exclusão de ${targets.length} arquivo(s) da pasta (${label})?`, () => removerLoteArquivosSecaoV48(targets, `Pasta ${label}`), `Excluir ${targets.length} arquivos`, true);
    } else {
      removerLoteArquivosSecaoV48(targets, `Pasta ${label}`);
    }
  }

  function abrirModalLimparAcervoV48() {
    const modal = document.getElementById('secBulkDeleteModalV48');
    const cnt = document.getElementById('secBulkDeleteCountLblV48');
    const inp = document.getElementById('secBulkDeleteConfirmInputV48');
    const total = (getSecDataV48().files || []).length;
    if (cnt) cnt.textContent = String(total);
    if (inp) inp.value = '';
    if (modal) modal.classList.add('open');
  }

  async function confirmarLimparTodoAcervoV48() {
    const inp = document.getElementById('secBulkDeleteConfirmInputV48');
    if (String(inp?.value || '').trim().toUpperCase() !== 'EXCLUIR') {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('⚠️ Digite exatamente EXCLUIR para confirmar.');
      return false;
    }
    const allFiles = [...(getSecDataV48().files || [])];
    if (typeof global.fecharModal === 'function') global.fecharModal('secBulkDeleteModalV48');
    await removerLoteArquivosSecaoV48(allFiles, 'Limpeza total do acervo');
    return true;
  }

  /* --------------------------------------------------------------------------
     4B. EXPLORADOR 2 COLUNAS, HIGIENE (MODELO/TESTE), DEDUPLICACAO & MENUS (v49.0)
     -------------------------------------------------------------------------- */
  let secFilesTreeModeV49 = 'mes'; // 'mes' | 'tri'
  let secFilesShowModelsV49 = false;
  let secFilesSidebarCollapsedV49 = false;
  let secFilesExpandedCatV49 = null;
  let secFilesLastCatV49 = 'ALL';

  function ehArquivoModeloOuTesteV49(item) {
    if (!item || typeof item !== 'object') return false;
    if (item.isTemplate) return true;
    const raw = `${item.fileName || ''} ${item.originalName || ''}`.trim();
    const norm = raw.normalize ? raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : raw;
    return /(^|[\s._\-\/])(modelo|modelos|teste|testes|test|fraseologia)([\s._\-\/]|$)/i.test(norm) || /^modelo/i.test(norm);
  }

  function chaveDedupArquivoV49(item) {
    if (!item || typeof item !== 'object') return '';
    const cat = String(item.category || 'outros').toLowerCase();
    const ym = String(item.refDate || '').slice(0, 7) || '0000-00';
    const rawName = String(item.fileName || item.originalName || '').trim().toLowerCase();
    const normName = (rawName.normalize ? rawName.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : rawName).replace(/\s+/g, ' ');
    return `${cat}|${ym}|${normName}`;
  }

  function obterStatusComparacaoMesV49(cat, ym) {
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return 'none';
    const tipo = cat === 'avisos' ? 'AVISOS' : (cat === 'meteoromarinha' ? 'METEOROMARINHA' : '');
    if (!tipo) return 'none';
    const sec = getSecDataV48();
    const runs = (sec.runs || []).filter(r => r.tipo === tipo && String(r.periodo || '').startsWith(ym));
    const v44Run = runs.find(r => parseFloat(String(r.engineVersion || '0')) >= 44 || String(r.origem || '') === 'DRIVE_COLAB');
    const filesMes = (sec.files || []).filter(f => f && f.category === cat && !ehArquivoModeloOuTesteV49(f) && String(f.refDate || '').startsWith(ym));
    if (!v44Run) return filesMes.length ? 'pending' : 'none';
    const runTs = Date.parse(v44Run.executadoEm || v44Run.receipt?.executadoEm || v44Run.createdAt || '') || 0;
    const hasNewer = runTs > 0 && filesMes.some(f => {
      const fTs = Date.parse(f.uploadedAt || '') || 0;
      return fTs > (runTs + 60000);
    });
    return hasNewer ? 'pending' : 'compared';
  }

  function fecharDropdownsV49() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('.smm-dropdown-menu.is-open').forEach(el => el.classList.remove('is-open'));
  }

  function alternarDropdownMenuV49(menuId, ev) {
    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
    const menu = document.getElementById(menuId);
    if (!menu) return;
    const wasOpen = menu.classList.contains('is-open');
    fecharDropdownsV49();
    if (!wasOpen) menu.classList.add('is-open');
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('click', (ev) => {
      if (!ev?.target?.closest || !ev.target.closest('.smm-dropdown-wrap')) {
        fecharDropdownsV49();
      }
    });
  }

  function alternarSidebarArquivosV49() {
    secFilesSidebarCollapsedV49 = !secFilesSidebarCollapsedV49;
    const shell = document.getElementById('secFilesExplorerShellV49');
    if (shell) shell.classList.toggle('is-sidebar-collapsed', secFilesSidebarCollapsedV49);
  }

  function definirModoArvoreArquivosV49(mode) {
    secFilesTreeModeV49 = mode === 'tri' ? 'tri' : 'mes';
    if (secFilesTreeModeV49 === 'mes') {
      const triSel = document.getElementById('secFilterTri');
      if (triSel) triSel.value = 'ALL';
    } else {
      const mSel = document.getElementById('secFilterMonth');
      if (mSel) mSel.value = 'ALL';
    }
    if (typeof global.renderizarArquivosSecao === 'function') global.renderizarArquivosSecao();
  }

  function alternarMostrarModelosArquivosV49() {
    secFilesShowModelsV49 = !secFilesShowModelsV49;
    fecharDropdownsV49();
    const btn = document.getElementById('btnToggleShowModelsV49');
    if (btn) btn.textContent = secFilesShowModelsV49 ? '👁️ Modelos/Testes: Visíveis' : '👁️ Modelos/Testes: Ocultos';
    if (typeof global.renderizarArquivosSecao === 'function') global.renderizarArquivosSecao();
  }

  function selecionarItemArvoreArquivosV49(cat = 'ALL', subKey = 'ALL', mode = 'mes', fromCatHeader = false) {
    const cSel = document.getElementById('secFilterCat');
    const mSel = document.getElementById('secFilterMonth');
    const tSel = document.getElementById('secFilterTri');
    const catNorm = cat || 'ALL';
    const curCat = cSel ? (cSel.value || 'ALL') : 'ALL';
    if (fromCatHeader === true && catNorm === curCat && secFilesExpandedCatV49 === catNorm) {
      // 2º clique na pasta já aberta: recolhe somente os subitens sem perder o filtro atual da tabela
      secFilesExpandedCatV49 = null;
      if (typeof global.renderizarArquivosSecao === 'function') global.renderizarArquivosSecao();
      return;
    }
    secFilesExpandedCatV49 = catNorm;
    secFilesLastCatV49 = catNorm;
    if (cSel) cSel.value = catNorm;
    if (mode === 'tri') {
      if (tSel) tSel.value = subKey || 'ALL';
      if (mSel) mSel.value = 'ALL';
    } else {
      if (mSel) mSel.value = subKey || 'ALL';
      if (tSel) tSel.value = 'ALL';
    }
    const yrCur = (typeof global.secFilesSelectedYear !== 'undefined' && global.secFilesSelectedYear !== 'ALL')
      ? global.secFilesSelectedYear
      : (subKey && subKey !== 'ALL' && mode === 'mes' ? subKey.slice(0, 4) : '');
    secExplorerPathV48 = {
      year: yrCur,
      month: (mode === 'mes' && subKey !== 'ALL') ? subKey : '',
      category: (cat && cat !== 'ALL') ? cat : ''
    };
    if (typeof global.renderizarArquivosSecao === 'function') global.renderizarArquivosSecao();
  }

  function renderizarArvoreArquivosV49(unifiedClean) {
    const treeBox = document.getElementById('secFilesTreeCategoriesV49');
    const yearSel = document.getElementById('secFilesYearSelectV49');
    if (!treeBox) return;
    const esc = getEscV48();
    const list = Array.isArray(unifiedClean) ? unifiedClean : [];

    // Popula dropdown de anos
    const anosMap = {};
    list.forEach(u => {
      const y = String(u.anoCal || String(u.refDate || '').slice(0, 4) || '2026');
      anosMap[y] = (anosMap[y] || 0) + 1;
    });
    const anosOrd = Object.keys(anosMap).sort((a, b) => Number(b) - Number(a));
    const curYr = typeof global.secFilesSelectedYear !== 'undefined' ? global.secFilesSelectedYear : 'ALL';
    if (yearSel) {
      yearSel.innerHTML = `<option value="ALL">Todos os anos (${list.length})</option>` +
        anosOrd.map(y => `<option value="${esc(y)}" ${curYr === y ? 'selected' : ''}>Ano ${esc(y)} (${anosMap[y]})</option>`).join('');
      yearSel.value = curYr;
    }

    const btnMes = document.getElementById('btnTreeModeMesV49');
    const btnTri = document.getElementById('btnTreeModeTriV49');
    if (btnMes) btnMes.classList.toggle('is-active', secFilesTreeModeV49 === 'mes');
    if (btnTri) btnTri.classList.toggle('is-active', secFilesTreeModeV49 === 'tri');

    const byYear = curYr === 'ALL' ? list : list.filter(u => String(u.anoCal || '') === curYr);
    const fCat = document.getElementById('secFilterCat')?.value || 'ALL';
    const fMes = document.getElementById('secFilterMonth')?.value || 'ALL';
    const fTri = document.getElementById('secFilterTri')?.value || 'ALL';
    if (fCat !== secFilesLastCatV49) {
      secFilesLastCatV49 = fCat;
      secFilesExpandedCatV49 = fCat;
    } else if (secFilesExpandedCatV49 === null && (fMes !== 'ALL' || fTri !== 'ALL') && secFilesLastCatV49 === fCat) {
      secFilesExpandedCatV49 = fCat;
    }

    const catsMeta = [
      ['ALL', '🗄️ Todos os arquivos'],
      ['avisos', '⚠️ Avisos'],
      ['meteoromarinha', '🌊 Meteoromarinha'],
      ['ship', '🚢 Navios / SHIP'],
      ['detalhe', '📋 Detalhes de Serviço'],
      ['carta_sinotica', '🗺️ Cartas Sinóticas'],
      ['pnboia', '🛟 Boias PNBOIA (CH-11)'],
      ['cnpa', '🚨 Alertas CNPA (3 anos)'],
      ['planilhas', '📊 Planilhas Geradas'],
      ['drive_lote', '📊 Rodadas Consolidadas']
    ];

    const html = catsMeta.map(([catKey, catLbl]) => {
      const catItems = catKey === 'ALL' ? byYear : byYear.filter(u => u.category === catKey);
      const isActiveCat = fCat === catKey;
      const isExpandedCat = (secFilesExpandedCatV49 === catKey) && catItems.length > 0;
      let subHtml = '';

      if (isExpandedCat) {
        if (secFilesTreeModeV49 === 'tri') {
          const triCounts = { '1º TRI': 0, '2º TRI': 0, '3º TRI': 0, '4º TRI': 0 };
          catItems.forEach(u => { if (triCounts[u.tri] !== undefined) triCounts[u.tri]++; });
          const trisWithData = Object.keys(triCounts).filter(t => triCounts[t] > 0);
          const triList = typeof global.obterTrimestresDisponiveisCicloSGQV53 === 'function'
            ? global.obterTrimestresDisponiveisCicloSGQV53(curYr, trisWithData)
            : ['1º TRI', '2º TRI', '3º TRI', '4º TRI'];
          if (typeof global.sincronizarSelectTrimestresSGQV53 === 'function') {
            global.sincronizarSelectTrimestresSGQV53(document.getElementById('secFilterTri'), curYr, trisWithData, 'Todos os trimestres');
          }
          subHtml = `<div class="smm-tree-sub-list">
            <button type="button" class="smm-tree-sub-btn ${fTri === 'ALL' ? 'is-active' : ''}" onclick="selecionarItemArvoreArquivosV49('${esc(catKey)}','ALL','tri')">
              <span>Todos os trimestres</span><span class="smm-tree-count">${catItems.length}</span>
            </button>
            ${triList.filter(t => triCounts[t] > 0).map(t => `
              <button type="button" class="smm-tree-sub-btn ${fTri === t ? 'is-active' : ''}" onclick="selecionarItemArvoreArquivosV49('${esc(catKey)}','${esc(t)}','tri')">
                <span>${esc(t)}</span><span class="smm-tree-count">${triCounts[t]}</span>
              </button>`).join('')}
          </div>`;
        } else {
          const mMap = {};
          catItems.forEach(u => {
            const ym = String(u.refDate || '').slice(0, 7);
            if (/^\d{4}-\d{2}$/.test(ym)) mMap[ym] = (mMap[ym] || 0) + 1;
          });
          const meses = Object.keys(mMap).sort().reverse();
          subHtml = `<div class="smm-tree-sub-list">
            <button type="button" class="smm-tree-sub-btn ${fMes === 'ALL' ? 'is-active' : ''}" onclick="selecionarItemArvoreArquivosV49('${esc(catKey)}','ALL','mes')">
              <span>Todos os meses</span><span class="smm-tree-count">${catItems.length}</span>
            </button>
            ${meses.map(ym => {
              const mm = ym.slice(5, 7);
              const yy = ym.slice(0, 4);
              const pNome = (PASTAS_MESES_V48[mm] || mm).replace(/^\d+_/, '');
              const lbl = curYr === 'ALL' ? `${pNome}/${yy.slice(-2)}` : pNome;
              const st = obterStatusComparacaoMesV49(catKey, ym);
              const dotHtml = st === 'compared'
                ? `<span class="smm-dot-status smm-dot-compared" title="Já comparado no Motor v44"></span>`
                : (st === 'pending' ? `<span class="smm-dot-status smm-dot-pending" title="Arquivos novos aguardando comparação v44"></span>` : '');
              const subCatHtml = (catKey === 'ALL' && fMes === ym) ? (() => {
                const subCats = [
                  ['avisos', '⚠️ Avisos'],
                  ['meteoromarinha', '🌊 Meteoromarinha'],
                  ['ship', '🚢 Navios / SHIP'],
                  ['detalhe', '📋 Detalhes'],
                  ['carta_sinotica', '🗺️ Cartas Sinóticas'],
                  ['pnboia', '🛟 Boias PNBOIA (CH-11)'],
                  ['cnpa', '🚨 Alertas CNPA (3 anos)'],
                  ['planilhas', '📊 Planilhas Geradas'],
                  ['drive_lote', '📊 Rodadas']
                ];
                const monthItems = byYear.filter(u => String(u.refDate || '').startsWith(ym));
                const parts = subCats.map(([ck, cl]) => {
                  const cnt = monthItems.filter(u => u.category === ck).length;
                  if (!cnt) return '';
                  return `<button type="button" class="smm-tree-sub-btn" onclick="selecionarItemArvoreArquivosV49('${esc(ck)}','${esc(ym)}','mes')">
                    <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(cl)}</span>
                    <span class="smm-tree-count">${cnt}</span>
                  </button>`;
                }).filter(Boolean).join('');
                return parts ? `<div class="smm-tree-sub-cat-list-v49">${parts}</div>` : '';
              })() : '';
              return `<button type="button" class="smm-tree-sub-btn ${fMes === ym ? 'is-active' : ''}" onclick="selecionarItemArvoreArquivosV49('${esc(catKey)}','${esc(ym)}','mes')">
                <span style="display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;text-overflow:ellipsis;">${dotHtml}<span>${esc(lbl)}</span></span>
                <span class="smm-tree-count">${mMap[ym]}</span>
              </button>${subCatHtml}`;
            }).join('')}
          </div>`;
        }
      }

      const caret = catItems.length > 0 ? (isExpandedCat ? '▾' : '▸') : '';
      return `<div class="smm-tree-cat-group">
        <button type="button" class="smm-tree-cat-btn ${isActiveCat ? 'is-active' : ''}" onclick="selecionarItemArvoreArquivosV49('${esc(catKey)}','ALL','${esc(secFilesTreeModeV49)}',true)">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${caret ? `<span style="display:inline-block;width:11px;color:#64748b;">${caret}</span>` : ''}${esc(catLbl)}</span>
          <span class="smm-tree-count">${catItems.length}</span>
        </button>
        ${subHtml}
      </div>`;
    }).join('');

    treeBox.innerHTML = html;
  }

  function deduplicarAcervoArquivosNuvemV49(skipConfirm = false) {
    const sec = getSecDataV48();
    const files = Array.isArray(sec.files) ? sec.files : [];
    const groups = new Map();
    files.forEach(f => {
      if (!f) return;
      const k = chaveDedupArquivoV49(f);
      if (!k) return;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(f);
    });

    const toRemove = [];
    groups.forEach(arr => {
      if (arr.length <= 1) return;
      arr.sort((a, b) => {
        if (Boolean(b.cloudSaved) !== Boolean(a.cloudSaved)) return (b.cloudSaved ? 1 : 0) - (a.cloudSaved ? 1 : 0);
        const ta = Date.parse(a.uploadedAt || '') || 0;
        const tb = Date.parse(b.uploadedAt || '') || 0;
        if (tb !== ta) return tb - ta;
        return (Number(b.size) || 0) - (Number(a.size) || 0);
      });
      toRemove.push(...arr.slice(1));
    });

    if (!toRemove.length) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('✅ Nenhuma duplicata encontrada no acervo!');
      return 0;
    }

    if (!skipConfirm && typeof global.abrirConfirmacao === 'function') {
      global.abrirConfirmacao(
        '🧹 Deduplicar Acervo na Nuvem',
        `Foram encontradas ${toRemove.length} cópia(s) duplicada(s) (mesma categoria, mês e nome de arquivo). Deseja manter a versão mais recente de cada e remover as cópias duplicadas?`,
        () => removerLoteArquivosSecaoV48(toRemove, `Deduplicação (${toRemove.length} duplicatas)`),
        `Remover ${toRemove.length} duplicatas`,
        true
      );
      return toRemove.length;
    }
    removerLoteArquivosSecaoV48(toRemove, `Deduplicação (${toRemove.length} duplicatas)`);
    return toRemove.length;
  }

  /* --------------------------------------------------------------------------
     4C. CAIXA ALTA GLOBAL EM TODAS AS FICHAS (EXCETO E-MAILS EM CAIXA BAIXA) v49.1
     -------------------------------------------------------------------------- */
  const FICHA_SCOPES_V49 = '#secFichaBackdrop, #adestPersonBackdrop, #adestPublicHost, #adestReviewBackdrop, #reqFeriasModalV48';
  const FICHA_SKIP_IDS_V49 = new Set(['sfNip', 'adestPersonNip', 'pfNip', 'pCapNip', 'sfAddrCep', 'pfAddrCep', 'sfPhone', 'sfEmergPhone', 'pfPhone', 'pfEmergP', 'pCapPhone']);
  let caixaAltaListenerInstalledV49 = false;

  function ehCampoEmailFichaV49(el) {
    if (!el) return false;
    const t = String(el.type || '').toLowerCase();
    const id = String(el.id || '').toLowerCase();
    const ds = el.dataset || {};
    return t === 'email' || ds.lowercase === '1' || id.includes('email') || id.includes('zimbra');
  }

  function aplicarCaixaTextoFichaV49(el) {
    if (!el || typeof el.value !== 'string') return;
    const tag = String(el.tagName || '').toUpperCase();
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') return;
    const t = String(el.type || 'text').toLowerCase();
    if (['date', 'number', 'file', 'checkbox', 'radio', 'hidden', 'password', 'color', 'range', 'time', 'datetime-local', 'month'].includes(t)) return;
    if (FICHA_SKIP_IDS_V49.has(el.id) || (el.dataset && el.dataset.mask)) return;
    const cur = el.value;
    const next = ehCampoEmailFichaV49(el) ? cur.toLowerCase() : cur.toUpperCase();
    if (cur === next) return;
    const s = typeof el.selectionStart === 'number' ? el.selectionStart : null;
    const e = typeof el.selectionEnd === 'number' ? el.selectionEnd : null;
    el.value = next;
    if (s !== null && e !== null && typeof el.setSelectionRange === 'function') {
      try { el.setSelectionRange(s, e); } catch (_) {}
    }
  }

  function instalarCaixaAltaFichasV49() {
    if (caixaAltaListenerInstalledV49 || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return false;
    caixaAltaListenerInstalledV49 = true;
    document.addEventListener('input', ev => {
      const target = ev && ev.target;
      if (!target || typeof target.closest !== 'function') return;
      if (!target.closest(FICHA_SCOPES_V49)) return;
      aplicarCaixaTextoFichaV49(target);
    }, true);
    return true;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', () => instalarCaixaAltaFichasV49());
    } else {
      instalarCaixaAltaFichasV49();
    }
  }

  /* --------------------------------------------------------------------------
     5. COMP. AVISOS & COMP. METEOROMARINHA (1-CLIQUE, D-1 12H/D-2 12H, LOADING & AUDITORIA)
     -------------------------------------------------------------------------- */
  /* --------------------------------------------------------------------------
     4D. EXPLORADOR 2 COLUNAS ESTILO WINDOWS NA ABA ATENDIMENTO (v49.1)
     -------------------------------------------------------------------------- */
  let secAtendYearV49 = 'ALL';
  let secAtendCatV49 = 'ALL';
  let secAtendMonthV49 = 'ALL';
  let secAtendSidebarCollapsedV49 = false;
  let secAtendExpandedCatV49 = 'ALL';
  let secAtendLastCatV49 = 'ALL';

  const ATEND_CAT_CHK_MAP_V49 = {
    avisos: 'secCliChkAvisos',
    meteoromarinha: 'secCliChkMeteoro',
    carta_sinotica: 'secCliChkCartas'
  };

  function alternarSidebarAtendimentoV49() {
    secAtendSidebarCollapsedV49 = !secAtendSidebarCollapsedV49;
    const shell = document.getElementById('secAtendExplorerShellV49');
    if (shell) shell.classList.toggle('is-sidebar-collapsed', secAtendSidebarCollapsedV49);
  }

  function alternarDrawerAtendimentoV49() {
    const dr = document.getElementById('secAtendStatsDrawerV49');
    if (!dr) return;
    const willOpen = dr.style.display === 'none';
    dr.style.display = willOpen ? 'block' : 'none';
    if (willOpen) {
      const df = document.getElementById('secCliDateFrom')?.value || '';
      const dt = document.getElementById('secCliDateTo')?.value || '';
      const rf = document.getElementById('secCliReqPeriodFrom');
      const rt = document.getElementById('secCliReqPeriodTo');
      if (rf && !rf.value && df) rf.value = df;
      if (rt && !rt.value && dt) rt.value = dt;
    }
  }

  function selecionarAnoArvoreAtendimentoV49(ano) {
    secAtendYearV49 = String(ano || 'ALL');
    secAtendMonthV49 = 'ALL';
    const dFrom = document.getElementById('secCliDateFrom');
    const dTo = document.getElementById('secCliDateTo');
    if (secAtendYearV49 === 'ALL') {
      if (dFrom) dFrom.value = '';
      if (dTo) dTo.value = '';
    } else {
      if (dFrom) dFrom.value = `${secAtendYearV49}-01-01`;
      if (dTo) dTo.value = `${secAtendYearV49}-12-31`;
    }
    if (typeof global.buscarArquivosAtendimentoCliente === 'function') global.buscarArquivosAtendimentoCliente();
    else renderizarArvoreAtendimentoV49();
  }

  function selecionarItemArvoreAtendimentoV49(catKey = 'ALL', monthKey = 'ALL', fromCatHeader = false) {
    const nextCat = String(catKey || 'ALL');
    if (fromCatHeader === true && nextCat === secAtendCatV49 && secAtendExpandedCatV49 === nextCat) {
      secAtendExpandedCatV49 = null;
      renderizarArvoreAtendimentoV49();
      return;
    }
    secAtendExpandedCatV49 = nextCat;
    secAtendLastCatV49 = nextCat;
    secAtendCatV49 = nextCat;
    secAtendMonthV49 = String(monthKey || 'ALL');
    Object.entries(ATEND_CAT_CHK_MAP_V49).forEach(([ck, id]) => {
      const el = document.getElementById(id);
      if (el) el.checked = (secAtendCatV49 === 'ALL' || secAtendCatV49 === ck);
    });
    // Sincronizar pílulas visuais de categoria
    document.querySelectorAll('#secCliPanelBusca .smm-toggle-pill-btn').forEach(btn => {
      const oc = String(btn.getAttribute('onclick') || '');
      const m = oc.match(/'(secCliChk[A-Za-z]+)'/);
      if (m) {
        const chkEl = document.getElementById(m[1]);
        if (chkEl) btn.classList.toggle('is-active', Boolean(chkEl.checked));
      }
    });
    const dFrom = document.getElementById('secCliDateFrom');
    const dTo = document.getElementById('secCliDateTo');
    if (secAtendMonthV49 !== 'ALL' && /^\d{4}-\d{2}$/.test(secAtendMonthV49)) {
      const [yy, mm] = secAtendMonthV49.split('-').map(n => parseInt(n, 10));
      const lastDay = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
      if (dFrom) dFrom.value = `${secAtendMonthV49}-01`;
      if (dTo) dTo.value = `${secAtendMonthV49}-${String(lastDay).padStart(2, '0')}`;
      secAtendYearV49 = String(yy);
    } else if (secAtendYearV49 !== 'ALL') {
      if (dFrom) dFrom.value = `${secAtendYearV49}-01-01`;
      if (dTo) dTo.value = `${secAtendYearV49}-12-31`;
    } else {
      if (dFrom) dFrom.value = '';
      if (dTo) dTo.value = '';
    }
    if (typeof global.buscarArquivosAtendimentoCliente === 'function') global.buscarArquivosAtendimentoCliente();
    else renderizarArvoreAtendimentoV49();
  }

  function renderizarArvoreAtendimentoV49() {
    const treeBox = document.getElementById('secAtendTreeCategoriesV49');
    const yearSel = document.getElementById('secAtendYearSelectV49');
    const crumbEl = document.getElementById('secAtendBreadcrumbV49');
    if (!treeBox) return;
    const esc = getEscV48();
    const rawFiles = Array.isArray(getSecDataV48().files) ? getSecDataV48().files : [];
    const files = rawFiles.filter(f =>
      f &&
      !ehArquivoModeloOuTesteV49(f) &&
      ['avisos', 'meteoromarinha', 'carta_sinotica'].includes(String(f.category || '').toLowerCase()) &&
      !/\.vgf$/i.test(String(f.fileName || f.originalName || '')) &&
      !(f.storageProvider === 'legacy_db' && !Number(f.size || f.sizeBytes || 0) && !f.storagePath)
    );
    const anosMap = {};
    const allItems = [];
    const seenAt = new Set();
    files.forEach(f => {
      const dk = chaveDedupArquivoV49(f);
      if (seenAt.has(dk)) return;
      seenAt.add(dk);
      const dt = String(f.refDate || '').slice(0, 10);
      const y = dt.slice(0, 4);
      if (/^\d{4}$/.test(y)) anosMap[y] = (anosMap[y] || 0) + 1;
      allItems.push({ cat: f.category, ym: dt.slice(0, 7), yr: y });
    });
    const anosOrd = Object.keys(anosMap).sort((a, b) => Number(b) - Number(a));
    if (yearSel) {
      yearSel.innerHTML = `<option value="ALL">Todos os anos (${allItems.length})</option>` +
        anosOrd.map(y => `<option value="${esc(y)}" ${secAtendYearV49 === y ? 'selected' : ''}>Ano ${esc(y)} (${anosMap[y]})</option>`).join('');
      yearSel.value = secAtendYearV49;
    }
    const byYear = secAtendYearV49 === 'ALL' ? allItems : allItems.filter(u => u.yr === secAtendYearV49);
    const catsMeta = [
      ['ALL', '🗄️ Todo o acervo'],
      ['avisos', '⚠️ Avisos'],
      ['meteoromarinha', '🌊 Meteoromarinha'],
      ['carta_sinotica', '🗺️ Cartas Sinóticas']
    ];
    if (secAtendCatV49 !== secAtendLastCatV49) {
      secAtendLastCatV49 = secAtendCatV49;
      secAtendExpandedCatV49 = secAtendCatV49;
    }
    treeBox.innerHTML = catsMeta.map(([ck, cl]) => {
      const catItems = ck === 'ALL' ? byYear : byYear.filter(u => u.cat === ck);
      const isAct = secAtendCatV49 === ck;
      const isExpandedCat = (secAtendExpandedCatV49 === ck) && catItems.length > 0;
      let subHtml = '';
      if (isExpandedCat) {
        const mMap = {};
        catItems.forEach(u => { if (/^\d{4}-\d{2}$/.test(u.ym)) mMap[u.ym] = (mMap[u.ym] || 0) + 1; });
        const meses = Object.keys(mMap).sort().reverse();
        subHtml = `<div class="smm-tree-sub-list">
          <button type="button" class="smm-tree-sub-btn ${secAtendMonthV49 === 'ALL' ? 'is-active' : ''}" onclick="selecionarItemArvoreAtendimentoV49('${esc(ck)}','ALL')">
            <span>Todos os meses</span><span class="smm-tree-count">${catItems.length}</span>
          </button>
          ${meses.map(ym => {
            const pNome = (PASTAS_MESES_V48[ym.slice(5, 7)] || ym.slice(5, 7)).replace(/^\d+_/, '');
            const lbl = secAtendYearV49 === 'ALL' ? `${pNome}/${ym.slice(2, 4)}` : pNome;
            const subCatHtml = (ck === 'ALL' && secAtendMonthV49 === ym) ? (() => {
              const mItems = byYear.filter(u => u.ym === ym);
              const parts = catsMeta.slice(1).map(([sck, scl]) => {
                const scnt = mItems.filter(u => u.cat === sck).length;
                if (!scnt) return '';
                return `<button type="button" class="smm-tree-sub-btn" onclick="selecionarItemArvoreAtendimentoV49('${esc(sck)}','${esc(ym)}')"><span>${esc(scl)}</span><span class="smm-tree-count">${scnt}</span></button>`;
              }).filter(Boolean).join('');
              return parts ? `<div class="smm-tree-sub-cat-list-v49">${parts}</div>` : '';
            })() : '';
            return `<button type="button" class="smm-tree-sub-btn ${secAtendMonthV49 === ym ? 'is-active' : ''}" onclick="selecionarItemArvoreAtendimentoV49('${esc(ck)}','${esc(ym)}')">
              <span>${esc(lbl)}</span><span class="smm-tree-count">${mMap[ym]}</span>
            </button>${subCatHtml}`;
          }).join('')}
        </div>`;
      }
      const caret = catItems.length > 0 ? (isExpandedCat ? '▾' : '▸') : '';
      return `<div class="smm-tree-cat-group">
        <button type="button" class="smm-tree-cat-btn ${isAct ? 'is-active' : ''}" onclick="selecionarItemArvoreAtendimentoV49('${esc(ck)}','ALL',true)">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${caret ? `<span style="display:inline-block;width:11px;color:#64748b;">${caret}</span>` : ''}${esc(cl)}</span>
          <span class="smm-tree-count">${catItems.length}</span>
        </button>
        ${subHtml}
      </div>`;
    }).join('');
    if (crumbEl) {
      const catLbl = (catsMeta.find(c => c[0] === secAtendCatV49) || ['', 'Todo o acervo'])[1];
      const parts = [
        `<button type="button" class="smm-exp-crumb" onclick="selecionarAnoArvoreAtendimentoV49('ALL');selecionarItemArvoreAtendimentoV49('ALL','ALL')">Atendimento</button>`
      ];
      if (secAtendYearV49 !== 'ALL') parts.push(`<button type="button" class="smm-exp-crumb" onclick="selecionarAnoArvoreAtendimentoV49('${esc(secAtendYearV49)}')">${esc(secAtendYearV49)}</button>`);
      if (secAtendCatV49 !== 'ALL') parts.push(`<button type="button" class="smm-exp-crumb" onclick="selecionarItemArvoreAtendimentoV49('${esc(secAtendCatV49)}','ALL')">${esc(catLbl)}</button>`);
      if (secAtendMonthV49 !== 'ALL') parts.push(`<span class="smm-exp-crumb is-current">${esc(PASTAS_MESES_V48[secAtendMonthV49.slice(5, 7)] || secAtendMonthV49)}</span>`);
      crumbEl.innerHTML = parts.join('<span style="color:#475569;font-size:0.75rem;">›</span>');
    }
  }

  /* --------------------------------------------------------------------------
     5. COMP. AVISOS & COMP. METEOROMARINHA — SELEÇÃO LIVRE + MODO RÁPIDO COLAB (v49.1)
     -------------------------------------------------------------------------- */
  const SMM_COMP_HASHES_KEY_V49 = 'smm_comp_folder_hashes_v49';
  const compMultiStateV49 = {
    AVISOS: { selectedMonths: new Set(), selectedDays: new Set(), selectedFileIds: new Set(), fastMode: true, forceReprocess: false, lastDiag: null, expandedMonths: new Set(), expandedDays: new Set() },
    METEOROMARINHA: { selectedMonths: new Set(), selectedDays: new Set(), selectedFileIds: new Set(), fastMode: true, forceReprocess: false, lastDiag: null, expandedMonths: new Set(), expandedDays: new Set() }
  };
  let compModalTipoV49 = 'AVISOS';
  let compModalDraftMonthsV49 = new Set();
  let compModalDraftDaysV66 = new Set();
  let compModalDraftFilesV49 = new Set();

  function lerHashesPastasCompV49() {
    try {
      const raw = localStorage.getItem(SMM_COMP_HASHES_KEY_V49);
      return raw ? JSON.parse(raw) : {};
    } catch (_) { return {}; }
  }

  function salvarHashPastaCompV49(tipo, ym, hash) {
    try {
      const map = lerHashesPastasCompV49();
      map[`${tipo}|${ym}`] = hash;
      localStorage.setItem(SMM_COMP_HASHES_KEY_V49, JSON.stringify(map));
    } catch (_) {}
  }

  function _effDateV49(f) {
    if (!f || typeof f !== 'object') return '';
    return typeof global.refDateEfetivoArquivoSMM === 'function'
      ? global.refDateEfetivoArquivoSMM(f)
      : String(f.refDate || '').slice(0, 10);
  }

  function _filtrarDetalhesMesV52(files, ym) {
    if (!ym) return (files || []).filter(f => f && f.category === 'detalhe');
    const byHelper = typeof global._encontrarArquivosDetalheMesSMM === 'function'
      ? global._encontrarArquivosDetalheMesSMM(ym)
      : [];
    const byHelperIds = new Set((byHelper || []).map(x => x?.id).filter(Boolean));
    return (files || []).filter(f => {
      if (!f || f.category !== 'detalhe') return false;
      if (_effDateV49(f).startsWith(ym)) return true;
      return byHelperIds.has(f.id);
    });
  }

  function _ehArquivoPnboiaV49(f) {
    if (!f || typeof f !== 'object') return false;
    return f.category === 'pnboia' || /\b(?:pnboia|remobs|ch[-_]?11)\b/i.test(String(f.fileName || ''));
  }

  function filtrarArquivosPastaCompV49(tipo, ym, filesOverride = null) {
    const files = Array.isArray(filesOverride) ? filesOverride : (getSecDataV48().files || []);
    const mainCat = tipo === 'METEOROMARINHA' ? 'meteoromarinha' : 'avisos';
    let dtPrev1 = '';
    let dtPrev2 = '';
    let dtNext1 = '';
    const ymStr = String(ym || '');
    const ymYear = /^\d{4}-\d{2}$/.test(ymStr) ? ymStr.slice(0, 4) : '';
    if (ymYear) {
      const [yy, mm] = ymStr.split('-').map(n => parseInt(n, 10));
      dtPrev1 = new Date(Date.UTC(yy, mm - 1, 0)).toISOString().slice(0, 10);
      dtPrev2 = new Date(Date.UTC(yy, mm - 1, -1)).toISOString().slice(0, 10);
      dtNext1 = new Date(Date.UTC(yy, mm, 1)).toISOString().slice(0, 10);
    }
    const detMesIds = new Set(_filtrarDetalhesMesV52(files, ym).map(d => d.id));
    return files.filter(f => {
      if (!f || ehArquivoModeloOuTesteV49(f)) return false;
      const rd = _effDateV49(f);
      const fym = rd.slice(0, 7);
      if (fym === ym && (f.category === mainCat || f.category === 'ship' || f.category === 'detalhe')) {
        return true;
      }
      if (f.category === 'ship' && (rd === dtPrev1 || rd === dtNext1)) {
        return true;
      }
      if (f.category === 'detalhe' && detMesIds.has(f.id)) {
        return true;
      }
      if (_ehArquivoPnboiaV49(f)) {
        if (!fym || fym === ym || rd === dtPrev1 || rd === dtNext1 || (ymYear && fym.slice(0, 4) === ymYear)) {
          return true;
        }
      }
      if (tipo === 'METEOROMARINHA' && f.category === 'meteoromarinha' && (rd === dtPrev1 || rd === dtPrev2)) {
        return true;
      }
      return false;
    });
  }

  function calcularHashPastaCompV49(tipo, ym, filesOverride = null) {
    const rel = filtrarArquivosPastaCompV49(tipo, ym, filesOverride);
    const engVer = String(global.SMM_V44_ENGINE_VERSION || '44.2');
    const secCh11 = getSecDataV48()?.ch11ApiCfg;
    const ch11Cfg = (typeof global.obterConfigApiCh11V52 === 'function')
      ? global.obterConfigApiCh11V52()
      : (secCh11 && typeof secCh11 === 'object' ? secCh11 : null);
    const ch11Sig = [
      (ch11Cfg?.enabled && String(ch11Cfg?.baseUrl || '').trim()) ? '1' : '0',
      String(ch11Cfg?.baseUrl || '').trim().replace(/\/+$/, '').toLowerCase(),
      ch11Cfg?.adjust10m ? '10m' : 'raw',
      String(ch11Cfg?.authHeader || '').trim().toLowerCase(),
      String(ch11Cfg?.paramToken || '').trim().toLowerCase()
    ].join(':');
    const sig = rel
      .map(f => `${f.category}|${String(f.fileName || '').trim().toUpperCase()}|${_effDateV49(f)}|${Number(f.size || 0)}|${f.contentHash || ''}`)
      .sort()
      .join('||') + `||v${engVer}||ch11:${ch11Sig}`;
    let h = 2166136261;
    for (let i = 0; i < sig.length; i++) {
      h ^= sig.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `v44c_${(h >>> 0).toString(16).padStart(8, '0')}_${rel.length}`;
  }

  function invalidarHashPastaCompV49(tipoOuCat, ym) {
    if (!ym) return;
    const raw = String(tipoOuCat || '').trim();
    const low = raw.toLowerCase();
    let tipos = [];
    if (low === 'avisos') tipos = ['AVISOS'];
    else if (low === 'meteoromarinha') tipos = ['METEOROMARINHA'];
    else if (low === 'ship' || low === 'detalhe' || low === 'pnboia') tipos = ['AVISOS', 'METEOROMARINHA'];
    else if (raw.toUpperCase() === 'AVISOS' || raw.toUpperCase() === 'METEOROMARINHA') tipos = [raw.toUpperCase()];
    if (!tipos.length) return;

    const map = lerHashesPastasCompV49();
    let changed = false;
    const sec = getSecDataV48();
    tipos.forEach(t => {
      if (map[`${t}|${ym}`]) {
        delete map[`${t}|${ym}`];
        changed = true;
      }
      (sec.runs || []).forEach(r => {
        if (r && r.tipo === t && String(r.periodo || '').startsWith(ym) && r.folderHashV49) {
          delete r.folderHashV49;
        }
      });
    });
    if (changed) {
      try { localStorage.setItem(SMM_COMP_HASHES_KEY_V49, JSON.stringify(map)); } catch (_) {}
    }
  }

  function sincronizarHashBackfillPastaCompV49(cat, ym) {
    if (!ym) return;
    const low = String(cat || '').toLowerCase();
    const tipos = low === 'avisos'
      ? ['AVISOS']
      : (low === 'meteoromarinha' ? ['METEOROMARINHA'] : ((low === 'ship' || low === 'detalhe' || low === 'pnboia') ? ['AVISOS', 'METEOROMARINHA'] : []));
    if (!tipos.length) return;
    const sec = getSecDataV48();
    tipos.forEach(t => {
      const savedRun = (sec.runs || []).find(r => r && r.tipo === t && String(r.periodo || '').startsWith(ym) && (parseFloat(String(r.engineVersion || '0')) >= 44 || r.origem === 'DRIVE_COLAB'));
      if (!savedRun) return;
      const runMs = Date.parse(savedRun.executadoEm || savedRun.createdAt || '') || 0;
      const rel = filtrarArquivosPastaCompV49(t, ym);
      const temMaisNovo = runMs > 0 && rel.some(f => (Date.parse(f.uploadedAt || '') || 0) > (runMs + 5000));
      if (savedRun.folderHashV49 || !temMaisNovo) {
        const curHash = calcularHashPastaCompV49(t, ym);
        savedRun.folderHashV49 = curHash;
        salvarHashPastaCompV49(t, ym, curHash);
      }
    });
  }

  function _checarFeidDesatualizadaRunV55(tipo, savedRun) {
    if (!savedRun || !savedRun.feidStampV55 || typeof global.obterFeidAtivaV55 !== 'function') {
      return { feidOutdated: false, feidRunLabel: '' };
    }
    const stp = savedRun.feidStampV55;
    if (tipo === 'AVISOS' && stp.paramsSignature) {
      const cur = global.obterFeidAtivaV55('IAAMT');
      const diff = stp.paramsSignature !== cur.paramsSignature;
      return {
        feidOutdated: diff,
        feidRunLabel: `FEID ${stp.controlNo || '—'} Rev.${stp.revisionNumber || 1}`
      };
    }
    if (tipo === 'METEOROMARINHA' && (stp.m24 || stp.m48)) {
      const c24 = global.obterFeidAtivaV55('IAMET24');
      const c48 = global.obterFeidAtivaV55('IAMET48');
      const d24 = stp.m24 && stp.m24.paramsSignature && stp.m24.paramsSignature !== c24.paramsSignature;
      const d48 = stp.m48 && stp.m48.paramsSignature && stp.m48.paramsSignature !== c48.paramsSignature;
      return {
        feidOutdated: Boolean(d24 || d48),
        feidRunLabel: `24H Rev.${stp.m24?.revisionNumber || 1} • 48H Rev.${stp.m48?.revisionNumber || 1}`
      };
    }
    return { feidOutdated: false, feidRunLabel: '' };
  }

  function obterInfoCachePastaCompV49(tipo, ym, filesOverride = null) {
    const sec = getSecDataV48();
    const rel = filtrarArquivosPastaCompV49(tipo, ym, filesOverride);
    const curHash = calcularHashPastaCompV49(tipo, ym, filesOverride);
    const savedRun = (sec.runs || []).find(r => r && r.tipo === tipo && String(r.periodo || '').startsWith(ym) && (parseFloat(String(r.engineVersion || '0')) >= 44 || r.origem === 'DRIVE_COLAB'));
    const hashMap = lerHashesPastasCompV49();
    const storedHash = savedRun?.folderHashV49 || hashMap[`${tipo}|${ym}`] || '';
    const feidCheck = _checarFeidDesatualizadaRunV55(tipo, savedRun);
    if (!savedRun) {
      return { curHash, storedHash, savedRun: null, cached: false, reason: 'nunca_comparado', ...feidCheck };
    }
    if (storedHash.startsWith('v44c_')) {
      const ok = storedHash === curHash;
      return { curHash, storedHash, savedRun, cached: ok, reason: ok ? 'sem_divergencia' : 'divergente', ...feidCheck };
    }
    const runMs = Date.parse(savedRun.executadoEm || savedRun.createdAt || '') || 0;
    const temMaisNovo = rel.some(f => (Date.parse(f.uploadedAt || '') || 0) > (runMs + 5000));
    if (runMs > 0 && rel.length > 0 && !temMaisNovo) {
      salvarHashPastaCompV49(tipo, ym, curHash);
      return { curHash, storedHash: curHash, savedRun, cached: true, reason: 'sem_divergencia', ...feidCheck };
    }
    return { curHash, storedHash, savedRun, cached: false, reason: 'divergente', ...feidCheck };
  }

  function _ehDiaIsoValidoV66(s) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
  }

  function _deslocarDiaIsoV66(dayIso, deltaDays) {
    if (!_ehDiaIsoValidoV66(dayIso)) return '';
    const [yy, mm, dd] = dayIso.split('-').map(n => parseInt(n, 10));
    return new Date(Date.UTC(yy, mm - 1, dd + Number(deltaDays || 0))).toISOString().slice(0, 10);
  }

  function coletarPacoteAutoComparacaoV66(tipo, opts = {}) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const mainCat = key === 'METEOROMARINHA' ? 'meteoromarinha' : 'avisos';
    const rawFiles = Array.isArray(opts.filesOverride) ? opts.filesOverride : (getSecDataV48().files || []);
    const files = rawFiles.filter(f => f && !ehArquivoModeloOuTesteV49(f) && !f.isTemplate);

    const monthsSet = new Set(Array.from(opts.months || []).filter(ym => /^\d{4}-\d{2}$/.test(String(ym || ''))).map(ym => String(ym).slice(0, 7)));
    const daysInputSet = new Set(Array.from(opts.days || []).map(d => String(d || '').slice(0, 10)).filter(_ehDiaIsoValidoV66));
    const fileIdsInputSet = new Set(Array.from(opts.fileIds || []).filter(Boolean));

    const bucketsMap = new Map();
    const ensureBucket = (ym, isFull) => {
      if (!/^\d{4}-\d{2}$/.test(ym)) return null;
      if (!bucketsMap.has(ym)) {
        bucketsMap.set(ym, {
          ym,
          isFullMonth: Boolean(isFull),
          selectedDays: new Set(),
          selectedMainIds: new Set()
        });
      } else if (isFull) {
        bucketsMap.get(ym).isFullMonth = true;
      }
      return bucketsMap.get(ym);
    };

    monthsSet.forEach(ym => ensureBucket(ym, true));
    daysInputSet.forEach(d => {
      const ym = d.slice(0, 7);
      const b = ensureBucket(ym, false);
      if (b && !b.isFullMonth) b.selectedDays.add(d);
    });
    if (fileIdsInputSet.size) {
      files.forEach(f => {
        if (!fileIdsInputSet.has(f.id) || f.category !== mainCat) return;
        const rd = _effDateV49(f).slice(0, 10);
        const ym = rd.slice(0, 7);
        const b = ensureBucket(ym, false);
        if (!b || b.isFullMonth) return;
        b.selectedMainIds.add(f.id);
        if (_ehDiaIsoValidoV66(rd)) b.selectedDays.add(rd);
      });
    }

    const allMainMap = new Map();
    const allContextMetMap = new Map();
    const allShipMap = new Map();
    const allDetMap = new Map();
    const allPnboiaMap = new Map();
    const buckets = [];

    Array.from(bucketsMap.keys()).sort().forEach(ym => {
      const b = bucketsMap.get(ym);
      const [yy, mm] = ym.split('-').map(n => parseInt(n, 10));
      const dtPrev1 = new Date(Date.UTC(yy, mm - 1, 0)).toISOString().slice(0, 10);
      const dtPrev2 = new Date(Date.UTC(yy, mm - 1, -1)).toISOString().slice(0, 10);
      const dtNext1 = new Date(Date.UTC(yy, mm, 1)).toISOString().slice(0, 10);

      let mainFiles = [];
      const contextMetFiles = [];
      const shipDatesNeeded = new Set();
      const detMonthsNeeded = new Set([ym]);
      const pnboiaYearsNeeded = new Set([ym.slice(0, 4)]);

      if (b.isFullMonth) {
        mainFiles = files.filter(f => f.category === mainCat && _effDateV49(f).startsWith(ym));
        if (key === 'METEOROMARINHA') {
          files.forEach(f => {
            if (f.category !== 'meteoromarinha') return;
            const rd = _effDateV49(f).slice(0, 10);
            if (rd === dtPrev1 || rd === dtPrev2) contextMetFiles.push(f);
          });
        }
        shipDatesNeeded.add(dtPrev1);
        shipDatesNeeded.add(dtNext1);
      } else {
        mainFiles = files.filter(f => {
          if (f.category !== mainCat) return false;
          const rd = _effDateV49(f).slice(0, 10);
          if (!rd.startsWith(ym)) return false;
          if (b.selectedMainIds.size && b.selectedMainIds.has(f.id)) return true;
          if (b.selectedDays.has(rd)) {
            if (!b.selectedMainIds.size) return true;
            // Se houver IDs específicos apenas em outro dia, respeita o dia inteiro selecionado sem filtro de ID
            const hasExplicitOnDay = files.some(x => x.category === mainCat && _effDateV49(x).slice(0, 10) === rd && b.selectedMainIds.has(x.id));
            return !hasExplicitOnDay;
          }
          return false;
        });

        const dayContextDates = new Set();
        b.selectedDays.forEach(d => {
          shipDatesNeeded.add(d);
          const dM1 = _deslocarDiaIsoV66(d, -1);
          const dM2 = _deslocarDiaIsoV66(d, -2);
          const dP1 = _deslocarDiaIsoV66(d, 1);
          if (dM1) { shipDatesNeeded.add(dM1); dayContextDates.add(dM1); detMonthsNeeded.add(dM1.slice(0, 7)); pnboiaYearsNeeded.add(dM1.slice(0, 4)); }
          if (dM2) { dayContextDates.add(dM2); detMonthsNeeded.add(dM2.slice(0, 7)); pnboiaYearsNeeded.add(dM2.slice(0, 4)); }
          if (dP1) { shipDatesNeeded.add(dP1); detMonthsNeeded.add(dP1.slice(0, 7)); pnboiaYearsNeeded.add(dP1.slice(0, 4)); }
        });

        if (key === 'METEOROMARINHA' && dayContextDates.size) {
          const mainIdsSet = new Set(mainFiles.map(x => x.id));
          files.forEach(f => {
            if (f.category !== 'meteoromarinha' || mainIdsSet.has(f.id)) return;
            const rd = _effDateV49(f).slice(0, 10);
            if (dayContextDates.has(rd)) contextMetFiles.push(f);
          });
        }
      }

      const shipFiles = files.filter(f => {
        if (f.category !== 'ship') return false;
        const rd = _effDateV49(f).slice(0, 10);
        if (b.isFullMonth && rd.startsWith(ym)) return true;
        return shipDatesNeeded.has(rd);
      });

      const detMapLocal = new Map();
      detMonthsNeeded.forEach(dym => {
        _filtrarDetalhesMesV52(files, dym).forEach(df => detMapLocal.set(df.id, df));
      });
      const detFiles = Array.from(detMapLocal.values());

      const pnboiaFiles = files.filter(f => {
        if (!_ehArquivoPnboiaV49(f)) return false;
        const fym = _effDateV49(f).slice(0, 7);
        return !fym || fym.startsWith(ym) || pnboiaYearsNeeded.has(fym.slice(0, 4));
      });

      mainFiles.forEach(f => allMainMap.set(f.id, f));
      contextMetFiles.forEach(f => allContextMetMap.set(f.id, f));
      shipFiles.forEach(f => allShipMap.set(f.id, f));
      detFiles.forEach(f => allDetMap.set(f.id, f));
      pnboiaFiles.forEach(f => allPnboiaMap.set(f.id, f));

      buckets.push({
        ym,
        isFullMonth: b.isFullMonth,
        selectedDays: Array.from(b.selectedDays).sort(),
        mainFiles,
        contextMetFiles,
        shipFiles,
        detFiles,
        pnboiaFiles
      });
    });

    return {
      tipo: key,
      mainCat,
      buckets,
      months: buckets.map(b => b.ym),
      days: Array.from(new Set(buckets.flatMap(b => b.selectedDays))).sort(),
      mainFiles: Array.from(allMainMap.values()),
      contextMetFiles: Array.from(allContextMetMap.values()),
      shipFiles: Array.from(allShipMap.values()),
      detFiles: Array.from(allDetMap.values()),
      pnboiaFiles: Array.from(allPnboiaMap.values())
    };
  }

  function abrirModalSelecaoLivreCompV49(tipo) {
    compModalTipoV49 = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const mst = compMultiStateV49[compModalTipoV49];
    const st = activeCompStateV48[compModalTipoV49];
    compModalDraftMonthsV49 = new Set(mst.selectedMonths.size ? mst.selectedMonths : ((st.period && !(mst.selectedDays?.size || mst.selectedFileIds?.size)) ? [st.period] : []));
    compModalDraftDaysV66 = new Set(mst.selectedDays || []);
    compModalDraftFilesV49 = new Set(mst.selectedFileIds || []);
    const tit = document.getElementById('secCompFreeSelectorTitleV49');
    if (tit) tit.textContent = compModalTipoV49 === 'METEOROMARINHA'
      ? '🌊 Escolher Ano / Mês / Dia — Comp. Meteoromarinha (Auto-coleta)'
      : '⚠️ Escolher Ano / Mês / Dia — Comp. Avisos (Auto-coleta)';
    renderizarModalSelecaoLivreCompV49();
    const bd = document.getElementById('secCompFreeSelectorBackdropV49');
    if (bd) bd.classList.add('open');
  }

  function alternarAnoModalCompV49(ano, checked) {
    const meses = listarMesesDisponiveisCompV48().filter(ym => ym.startsWith(ano + '-'));
    meses.forEach(ym => {
      if (checked) compModalDraftMonthsV49.add(ym);
      else compModalDraftMonthsV49.delete(ym);
      Array.from(compModalDraftDaysV66).forEach(d => {
        if (d.startsWith(ym + '-')) compModalDraftDaysV66.delete(d);
      });
    });
    if (!checked) {
      const files = getSecDataV48().files || [];
      files.forEach(f => {
        if (f && _effDateV49(f).startsWith(ano + '-')) compModalDraftFilesV49.delete(f.id);
      });
    }
    renderizarModalSelecaoLivreCompV49();
  }

  function alternarMesModalCompV49(ym, checked) {
    if (checked) compModalDraftMonthsV49.add(ym);
    else compModalDraftMonthsV49.delete(ym);
    Array.from(compModalDraftDaysV66).forEach(d => {
      if (d.startsWith(ym + '-')) compModalDraftDaysV66.delete(d);
    });
    if (!checked) {
      const files = getSecDataV48().files || [];
      files.forEach(f => {
        if (f && _effDateV49(f).startsWith(ym + '-')) compModalDraftFilesV49.delete(f.id);
      });
    }
    renderizarModalSelecaoLivreCompV49();
  }

  function alternarDiaModalCompV66(ym, dayIso, checked) {
    const files = (getSecDataV48().files || []).filter(f => f && !ehArquivoModeloOuTesteV49(f) && !f.isTemplate);
    const mainCat = compModalTipoV49 === 'METEOROMARINHA' ? 'meteoromarinha' : 'avisos';
    const allDaysInMonth = Array.from(new Set(
      files.filter(f => f.category === mainCat && _effDateV49(f).startsWith(ym)).map(f => _effDateV49(f).slice(0, 10)).filter(_ehDiaIsoValidoV66)
    )).sort();

    if (compModalDraftMonthsV49.has(ym)) {
      compModalDraftMonthsV49.delete(ym);
      allDaysInMonth.forEach(d => { if (d !== dayIso) compModalDraftDaysV66.add(d); });
      if (checked) compModalDraftDaysV66.add(dayIso);
    } else if (checked) {
      compModalDraftDaysV66.add(dayIso);
    } else {
      compModalDraftDaysV66.delete(dayIso);
      files.forEach(f => {
        if (f.category === mainCat && _effDateV49(f).startsWith(dayIso)) compModalDraftFilesV49.delete(f.id);
      });
    }

    if (allDaysInMonth.length > 0 && allDaysInMonth.every(d => compModalDraftDaysV66.has(d))) {
      compModalDraftMonthsV49.add(ym);
      allDaysInMonth.forEach(d => compModalDraftDaysV66.delete(d));
    }
    renderizarModalSelecaoLivreCompV49();
  }

  function alternarExpandirMesModalCompV49(ym) {
    const exp = compMultiStateV49[compModalTipoV49].expandedMonths;
    if (exp.has(ym)) exp.delete(ym); else exp.add(ym);
    renderizarModalSelecaoLivreCompV49();
  }

  function alternarExpandirDiaModalCompV66(dayIso) {
    const exp = compMultiStateV49[compModalTipoV49].expandedDays;
    if (exp.has(dayIso)) exp.delete(dayIso); else exp.add(dayIso);
    renderizarModalSelecaoLivreCompV49();
  }

  function alternarArquivoModalCompV49(fileId, ym, dayOrChecked, optChecked) {
    const isFourArgs = typeof optChecked === 'boolean';
    const dayIso = isFourArgs ? String(dayOrChecked || '') : '';
    const checked = isFourArgs ? optChecked : Boolean(dayOrChecked);
    const files = (getSecDataV48().files || []).filter(f => f && !ehArquivoModeloOuTesteV49(f) && !f.isTemplate);
    const mainCat = compModalTipoV49 === 'METEOROMARINHA' ? 'meteoromarinha' : 'avisos';

    if (checked) {
      compModalDraftFilesV49.add(fileId);
      if (!compModalDraftMonthsV49.has(ym) && _ehDiaIsoValidoV66(dayIso)) {
        compModalDraftDaysV66.add(dayIso);
      }
    } else {
      if (compModalDraftMonthsV49.has(ym)) {
        compModalDraftMonthsV49.delete(ym);
        files.filter(f => f.category === mainCat && _effDateV49(f).startsWith(ym)).forEach(f => {
          const d = _effDateV49(f).slice(0, 10);
          if (d !== dayIso) compModalDraftDaysV66.add(d);
          else if (f.id !== fileId) compModalDraftFilesV49.add(f.id);
        });
      } else if (_ehDiaIsoValidoV66(dayIso) && compModalDraftDaysV66.has(dayIso) && compModalDraftFilesV49.size === 0) {
        files.filter(f => f.category === mainCat && _effDateV49(f).startsWith(dayIso)).forEach(f => {
          if (f.id !== fileId) compModalDraftFilesV49.add(f.id);
        });
      } else {
        compModalDraftFilesV49.delete(fileId);
        if (_ehDiaIsoValidoV66(dayIso)) {
          const anyLeftOnDay = files.some(f => f.category === mainCat && _effDateV49(f).startsWith(dayIso) && compModalDraftFilesV49.has(f.id));
          if (!anyLeftOnDay) compModalDraftDaysV66.delete(dayIso);
        }
      }
    }
    const pkgDraft = coletarPacoteAutoComparacaoV66(compModalTipoV49, {
      months: compModalDraftMonthsV49,
      days: compModalDraftDaysV66,
      fileIds: compModalDraftFilesV49,
      filesOverride: files
    });
    const sum = document.getElementById('secCompFreeSelSummaryV49');
    if (sum) sum.textContent = `${pkgDraft.mainFiles.length} ${mainCat === 'avisos' ? 'aviso(s)' : 'bol.'} • Auto: ${pkgDraft.shipFiles.length} SHIP, ${pkgDraft.detFiles.length} Det.`;
  }

  function renderizarModalSelecaoLivreCompV49() {
    const body = document.getElementById('secCompFreeSelectorBodyV49');
    const sumEl = document.getElementById('secCompFreeSelSummaryV49');
    if (!body) return;
    const esc = getEscV48();
    const files = (getSecDataV48().files || []).filter(f => f && !ehArquivoModeloOuTesteV49(f) && !f.isTemplate);
    const mainCat = compModalTipoV49 === 'METEOROMARINHA' ? 'meteoromarinha' : 'avisos';
    const meses = listarMesesDisponiveisCompV48();
    const exp = compMultiStateV49[compModalTipoV49].expandedMonths;
    const expDays = compMultiStateV49[compModalTipoV49].expandedDays || new Set();

    const byYear = {};
    meses.forEach(ym => {
      const y = ym.slice(0, 4);
      if (!byYear[y]) byYear[y] = [];
      byYear[y].push(ym);
    });
    const anos = Object.keys(byYear).sort((a, b) => Number(b) - Number(a));
    const pkgDraft = coletarPacoteAutoComparacaoV66(compModalTipoV49, {
      months: compModalDraftMonthsV49,
      days: compModalDraftDaysV66,
      fileIds: compModalDraftFilesV49,
      filesOverride: files
    });
    if (sumEl) {
      sumEl.textContent = `${compModalDraftMonthsV49.size} mês(es) • ${compModalDraftDaysV66.size} dia(s) • ${pkgDraft.mainFiles.length} ${mainCat === 'avisos' ? 'aviso(s)' : 'bol.'} • Auto: ${pkgDraft.shipFiles.length} SHIP, ${pkgDraft.detFiles.length} Det.`;
    }

    const bannerAuto = `<div style="padding:8px 10px;border-radius:8px;background:rgba(14,165,233,0.10);border:1px solid rgba(56,189,248,0.35);font-size:0.75rem;line-height:1.4;margin-bottom:8px;">
      🤖 <strong>Auto-coleta ativa por Ano, Mês ou Dia:</strong> selecione apenas o(s) Ano(s), Mês(es) ou Dia(s) desejados; o sistema coleta automaticamente <strong>Mensagens SHIP (incluindo D-1/D+1)</strong>, <strong>Detalhes de Serviço</strong>, <strong>boias PNBOIA</strong> e boletins <strong>D-1/D-2</strong>. Períodos sem SHIP ou Detalhe ainda podem ser comparados usando METAR/PNBOIA/ERA5.
    </div>`;

    body.innerHTML = anos.length ? `${bannerAuto}<div class="smm-comp-modal-tree-v49">${anos.map(y => {
      const yMonths = byYear[y];
      const allYChecked = yMonths.every(ym => compModalDraftMonthsV49.has(ym));
      return `<div class="smm-comp-year-group-v49">
        <label style="display:flex;align-items:center;gap:8px;font-weight:800;font-size:0.84rem;cursor:pointer;">
          <input type="checkbox" ${allYChecked ? 'checked' : ''} onchange="alternarAnoModalCompV49('${esc(y)}',this.checked)" />
          <span>📁 Ano ${esc(y)} (${yMonths.length} mês/meses)</span>
        </label>
        ${yMonths.map(ym => {
          const mMain = files.filter(f => f.category === mainCat && _effDateV49(f).startsWith(ym));
          const pkgMes = coletarPacoteAutoComparacaoV66(compModalTipoV49, { months: [ym], filesOverride: files });
          const cacheInfo = obterInfoCachePastaCompV49(compModalTipoV49, ym, files);
          const dot = cacheInfo.cached ? '🟢 Em cache v44' : (mMain.length ? '🟡 Novo/Alterado' : '⚪ Sem base');
          const feidBadge = cacheInfo.feidOutdated ? `<span class="badge badge-warn" title="Comparada sob ${esc(cacheInfo.feidRunLabel)}. Marque Forçar p/ recalcular pela nova FEID.">📜 FEID ant.</span>` : '';
          const isExp = exp.has(ym);
          const pLbl = PASTAS_MESES_V48[ym.slice(5, 7)] || ym;
          const mesFullChecked = compModalDraftMonthsV49.has(ym);
          const daysMarkedInMonth = Array.from(compModalDraftDaysV66).filter(d => d.startsWith(ym + '-')).length;

          // Agrupa arquivos primários por dia para seleção granular Ano -> Mês -> Dia
          let daysHtml = '';
          if (isExp) {
            const byDay = new Map();
            mMain.forEach(f => {
              const dIso = _effDateV49(f).slice(0, 10) || `${ym}-01`;
              if (!byDay.has(dIso)) byDay.set(dIso, []);
              byDay.get(dIso).push(f);
            });
            const dayKeys = Array.from(byDay.keys()).sort();
            daysHtml = dayKeys.length ? `<div style="display:flex;flex-direction:column;gap:5px;margin-top:7px;padding-left:14px;border-left:2px solid rgba(56,189,248,0.28);">
              ${dayKeys.map(dIso => {
                const dFiles = byDay.get(dIso);
                const pkgDia = coletarPacoteAutoComparacaoV66(compModalTipoV49, { days: [dIso], filesOverride: files });
                const dayChecked = mesFullChecked || compModalDraftDaysV66.has(dIso);
                const isDayExp = expDays.has(dIso);
                const dBr = `${dIso.slice(8, 10)}/${dIso.slice(5, 7)}/${dIso.slice(0, 4)}`;
                return `<div style="background:rgba(15,23,42,0.38);border:1px solid rgba(148,163,184,0.18);border-radius:6px;padding:5px 8px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                    <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:0.75rem;font-weight:700;">
                      <input type="checkbox" ${dayChecked ? 'checked' : ''} onchange="alternarDiaModalCompV66('${esc(ym)}','${esc(dIso)}',this.checked)" />
                      <span>📅 Dia ${esc(dBr)}</span>
                      <span class="badge badge-info" style="font-size:0.65rem;">${dFiles.length} ${mainCat === 'avisos' ? 'aviso(s)' : 'bol.'}</span>
                    </label>
                    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:0.68rem;">
                      <span class="badge badge-muted" title="Coletado automaticamente ao selecionar este dia">🚢 ${pkgDia.shipFiles.length} SHIP</span>
                      <span class="badge badge-muted" title="Detalhe de Serviço do período">📋 ${pkgDia.detFiles.length} Det.</span>
                      ${keySafeButton(dIso, isDayExp)}
                    </div>
                  </div>
                  ${isDayExp ? `<div style="margin-top:5px;padding-top:5px;border-top:1px dashed rgba(148,163,184,0.2);display:flex;flex-direction:column;gap:2px;">
                    ${dFiles.map(f => {
                      const hasExplicitDayFiles = dFiles.some(df => compModalDraftFilesV49.has(df.id));
                      const fChecked = mesFullChecked || (compModalDraftDaysV66.has(dIso) && (!hasExplicitDayFiles || compModalDraftFilesV49.has(f.id))) || compModalDraftFilesV49.has(f.id);
                      return `<label class="smm-comp-chk-row"><input type="checkbox" ${fChecked ? 'checked' : ''} onchange="alternarArquivoModalCompV49('${esc(f.id)}','${esc(ym)}','${esc(dIso)}',this.checked)" /><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(f.fileName)}</span></label>`;
                    }).join('')}
                    <div style="font-size:0.67rem;color:#94a3b8;margin-top:2px;">Auto-coletados: ${pkgDia.shipFiles.length} SHIP (D-1/D/D+1), ${pkgDia.detFiles.length} Detalhe(s)${compModalTipoV49 === 'METEOROMARINHA' ? `, ${pkgDia.contextMetFiles.length} bol. D-1/D-2` : ''}.</div>
                  </div>` : ''}
                </div>`;
              }).join('')}
            </div>` : `<div style="font-size:0.71rem;color:#94a3b8;padding:6px 12px;">Nenhum arquivo de ${mainCat === 'avisos' ? 'Avisos' : 'Meteoromarinha'} neste mês.</div>`;
          }

          return `<div class="smm-comp-month-card-v49">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <label style="display:flex;align-items:center;gap:7px;cursor:pointer;font-weight:700;font-size:0.78rem;">
                <input type="checkbox" ${mesFullChecked ? 'checked' : ''} onchange="alternarMesModalCompV49('${esc(ym)}',this.checked)" />
                <span>${esc(ym.split('-').reverse().join('/'))} — ${esc(pLbl.replace(/^\d+_/, ''))}</span>
                ${!mesFullChecked && daysMarkedInMonth > 0 ? `<span class="badge badge-info" style="font-size:0.65rem;">${daysMarkedInMonth} dia(s)</span>` : ''}
              </label>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:0.71rem;">
                <span class="badge ${cacheInfo.cached ? 'badge-success' : 'badge-muted'}">${dot}</span>
                ${feidBadge}
                <span class="badge badge-info">${mainCat === 'avisos' ? 'Av' : 'MM'}: ${mMain.length}</span>
                <span class="badge badge-muted" title="Coletado automaticamente ao escolher o mês">SHIP: ${pkgMes.shipFiles.length}</span>
                <span class="badge badge-muted" title="Coletado automaticamente ao escolher o mês">Det: ${pkgMes.detFiles.length}</span>
                <button type="button" class="btn btn-xs btn-ghost" onclick="alternarExpandirMesModalCompV49('${esc(ym)}')">${isExp ? '▾ Ocultar dias' : '▸ Dias / Arq.'}</button>
              </div>
            </div>
            ${daysHtml}
          </div>`;
        }).join('')}
      </div>`;
    }).join('')}</div>` : '<div class="empty-state" style="padding:20px;">Nenhum arquivo no acervo ainda. Clique em "📁 + Subir Pasta do PC" abaixo.</div>';

    function keySafeButton(dIso, isDayExp) {
      return `<button type="button" class="btn btn-xs btn-ghost" style="padding:1px 6px;" onclick="alternarExpandirDiaModalCompV66('${esc(dIso)}')">${isDayExp ? '▾ Arq.' : '▸ Arq.'}</button>`;
    }
  }

  function confirmarSelecaoLivreCompV49() {
    const key = compModalTipoV49;
    const mst = compMultiStateV49[key];
    const st = activeCompStateV48[key];
    mst.selectedMonths = new Set(Array.from(compModalDraftMonthsV49).sort());
    mst.selectedDays = new Set(Array.from(compModalDraftDaysV66).sort());
    mst.selectedFileIds = new Set(Array.from(compModalDraftFilesV49));

    const pkg = coletarPacoteAutoComparacaoV66(key, {
      months: mst.selectedMonths,
      days: mst.selectedDays,
      fileIds: mst.selectedFileIds
    });

    if (pkg.months.length) {
      const firstYm = [...pkg.months].sort().reverse()[0];
      st.period = firstYm;
      const perInp = document.getElementById(key === 'METEOROMARINHA' ? 'secMeteoroPeriod' : 'secAvisosPeriod');
      if (perInp) perInp.value = firstYm;
      st.selectedIds = new Set([...pkg.mainFiles, ...pkg.contextMetFiles].map(f => f.id));
      st.shipIds = new Set(pkg.shipFiles.map(f => f.id));
      st.detIds = new Set(pkg.detFiles.map(f => f.id));
    } else {
      st.period = '';
      st.selectedIds = new Set();
      st.shipIds = new Set();
      st.detIds = new Set();
    }
    if (typeof global.fecharModal === 'function') global.fecharModal('secCompFreeSelectorBackdropV49');
    if (typeof global.renderizarPreflightComparacaoSMM === 'function') global.renderizarPreflightComparacaoSMM(key);
    renderizarSeletorArquivosCompV48(key);
  }

  function alternarOpcaoFastModeCompV49(tipo, field, checked) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const mst = compMultiStateV49[key];
    if (field === 'force') mst.forceReprocess = Boolean(checked);
    else mst.fastMode = Boolean(checked);
    renderizarSeletorArquivosCompV48(key);
  }

  async function executarLoteComparacaoColabV49(tipo) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const st = activeCompStateV48[key];
    if (st.running) {
      if (typeof global.mostrarToast === 'function') {
        global.mostrarToast('⏳ Comparação em lote já está em execução. Clique em ⏹ Parar para cancelar.');
      }
      return { ok: false, skippedBusy: true };
    }
    const mst = compMultiStateV49[key];
    const hasGranular = (mst.selectedDays && mst.selectedDays.size > 0) || (mst.selectedFileIds && mst.selectedFileIds.size > 0);
    const monthsInput = (mst.selectedMonths.size || hasGranular)
      ? Array.from(mst.selectedMonths).sort()
      : (st.period ? [st.period] : []);
    if (!monthsInput.length && !hasGranular) {
      abrirModalSelecaoLivreCompV49(key);
      return { ok: false, blocked: true, reason: 'no_months' };
    }
    const pkgAll = coletarPacoteAutoComparacaoV66(key, {
      months: monthsInput,
      days: mst.selectedDays || [],
      fileIds: mst.selectedFileIds || []
    });
    const buckets = pkgAll.buckets || [];
    if (!buckets.length) {
      abrirModalSelecaoLivreCompV49(key);
      return { ok: false, blocked: true, reason: 'no_months' };
    }
    const mainCat = key === 'METEOROMARINHA' ? 'meteoromarinha' : 'avisos';
    const skipped = [], processed = [], pending = [];
    const monthsBr = buckets.map(b => b.isFullMonth
      ? b.ym.split('-').reverse().join('/')
      : `${b.ym.split('-').reverse().join('/')} (${b.selectedDays.length}d)`);
    st.running = true; st.pct = 5;
    st.log = `Auto-coleta concluída (${pkgAll.mainFiles.length} ${mainCat}, ${pkgAll.shipFiles.length} SHIP, ${pkgAll.detFiles.length} Det.). Processando ${buckets.length} período(s)...`;
    mst.lastDiag = { skipped: [], processed: [], pending: [], ranAt: 'em andamento...', currentFolder: monthsBr[0] || '' };

    if (typeof global.obterOuCriarCompAbortControllerSMM === 'function') {
      global.obterOuCriarCompAbortControllerSMM(true);
    } else {
      global.smmCompCancelRequested = false;
    }

    if (typeof global.iniciarLoteStatsKpiV50 === 'function') {
      global.iniciarLoteStatsKpiV50(key, buckets.length);
    }
    if (typeof global.iniciarMonitorComparacaoV50 === 'function') {
      global.iniciarMonitorComparacaoV50({
        tipo: key,
        titulo: key === 'METEOROMARINHA'
          ? `🌊 Comparação Meteoromarinha (${buckets.length} período(s))`
          : `⚠️ Comparação de Avisos (${buckets.length} período(s))`,
        step: st.log,
        pct: 5,
        totalFolders: buckets.length,
        folderLabel: monthsBr[0] || '',
        foldersList: monthsBr
      });
    }
    renderizarSeletorArquivosCompV48(key);

    let wasCancelled = false;
    try {
      for (let i = 0; i < buckets.length; i++) {
        const cancelNow = (typeof global.estaComparacaoCanceladaSMM === 'function' && global.estaComparacaoCanceladaSMM())
          || (typeof smmCompCancelRequested !== 'undefined' && smmCompCancelRequested)
          || Boolean(global.smmCompCancelRequested);
        if (cancelNow) {
          wasCancelled = true;
          monthsBr.slice(i).forEach(rem => pending.push(`${rem} (não iniciada)`));
          break;
        }

        const bucket = buckets[i];
        const ym = bucket.ym;
        const ymBr = monthsBr[i];
        const pctBase = Math.round((i / Math.max(1, buckets.length)) * 90) + 5;
        const mMain = bucket.mainFiles || [];
        const contextMet = bucket.contextMetFiles || [];
        const mShip = bucket.shipFiles || [];
        const mDet = bucket.detFiles || [];

        if (!mMain.length) {
          pending.push(`${ymBr} (sem ${mainCat})`);
          mst.lastDiag = { skipped: [...skipped], processed: [...processed], pending: [...pending], ranAt: 'em andamento...', currentFolder: ymBr };
          if (typeof global.registrarLogComparacaoV50 === 'function') {
            global.registrarLogComparacaoV50(`⚠️ [${ymBr}] Pulada — sem arquivos de ${mainCat}.`, 'warn');
          }
          continue;
        }

        const cacheInfo = bucket.isFullMonth
          ? obterInfoCachePastaCompV49(key, ym)
          : { cached: false, curHash: '' };
        if (bucket.isFullMonth && mst.fastMode && !mst.forceReprocess && cacheInfo.cached) {
          skipped.push(cacheInfo.feidOutdated ? `${ymBr} (cache • FEID anterior)` : `${ymBr} (sem divergência)`);
          mst.lastDiag = { skipped: [...skipped], processed: [...processed], pending: [...pending], ranAt: 'em andamento...', currentFolder: ymBr };
          if (typeof global.registrarMesConcluidoLoteStatsV50 === 'function' && cacheInfo.savedRun?.rows) {
            global.registrarMesConcluidoLoteStatsV50(key, cacheInfo.savedRun.rows);
          }
          if (typeof global.registrarLogComparacaoV50 === 'function') {
            global.registrarLogComparacaoV50(
              cacheInfo.feidOutdated
                ? `⚠️ [${ymBr}] Mantida em cache (gerada sob ${cacheInfo.feidRunLabel} — marque "Forçar" para recalcular pela nova FEID).`
                : `⚡ [${ymBr}] Já comparada e sem divergência nos arquivos — mantida em cache.`,
              cacheInfo.feidOutdated ? 'warn' : 'ok'
            );
          }
          if (typeof global.atualizarProgressoComparacaoV50 === 'function') {
            global.atualizarProgressoComparacaoV50({
              pct: Math.round(((i + 1) / Math.max(1, buckets.length)) * 95),
              folderIdx: i + 1,
              folderTotal: buckets.length,
              folderLabel: ymBr,
              step: `Pasta ${ymBr} em cache (${i + 1}/${buckets.length})`,
              diagPatch: { skipped: [...skipped], processed: [...processed], pending: [...pending], currentFolder: '' }
            });
          }
          if (i === buckets.length - 1 && cacheInfo.savedRun) {
            if (key === 'AVISOS' && typeof global.renderizarResultadoAvisos === 'function') global.renderizarResultadoAvisos(cacheInfo.savedRun);
            if (key === 'METEOROMARINHA' && typeof global.renderizarResultadoMeteoro === 'function') global.renderizarResultadoMeteoro(cacheInfo.savedRun);
          }
          continue;
        }

        st.pct = pctBase;
        st.log = `Processando ${ymBr} (${i + 1}/${buckets.length}): ${mMain.length} ${mainCat}, ${mShip.length} SHIP auto, ${mDet.length} Det. auto...`;
        mst.lastDiag = { skipped: [...skipped], processed: [...processed], pending: [...pending], ranAt: 'em andamento...', currentFolder: `${ymBr} (${i + 1}/${buckets.length})` };
        if (typeof global.atualizarProgressoComparacaoV50 === 'function') {
          global.atualizarProgressoComparacaoV50({
            pct: pctBase,
            folderIdx: i + 1,
            folderTotal: buckets.length,
            folderLabel: ymBr,
            step: st.log,
            diagPatch: { skipped: [...skipped], processed: [...processed], pending: [...pending], currentFolder: `${ymBr} (${i + 1}/${buckets.length})` }
          });
        }
        renderizarSeletorArquivosCompV48(key);

        const optsRun = {
          periodo: ym,
          selectedIds: mMain.map(f => f.id),
          contextIds: contextMet.map(f => f.id),
          shipIds: mShip.map(f => f.id),
          detIds: mDet.map(f => f.id),
          selectedDays: bucket.isFullMonth ? null : bucket.selectedDays,
          partialDaysMerge: !bucket.isFullMonth,
          confirmedPartial: true,
          forceFull: Boolean(!bucket.isFullMonth || mst.forceReprocess || !mst.fastMode),
          _fromBatchV49: true,
          folderIdx: i + 1,
          folderTotal: buckets.length
        };
        try {
          let resRun = null;
          if (key === 'AVISOS' && typeof global.executarComparacaoAvisosWeb === 'function') {
            resRun = await global.executarComparacaoAvisosWeb(false, optsRun);
          } else if (key === 'METEOROMARINHA' && typeof global.executarComparacaoMeteoroWeb === 'function') {
            resRun = await global.executarComparacaoMeteoroWeb(false, optsRun);
          }
          if (resRun?.cancelled) {
            wasCancelled = true;
            pending.push(`${ymBr} (interrompida)`);
            monthsBr.slice(i + 1).forEach(rem => pending.push(`${rem} (não iniciada)`));
            break;
          }
          if (!resRun || resRun.ok !== true) {
            const motivo = resRun?.skippedBusy
              ? 'ocupada'
              : (resRun?.blocked
                ? (Array.isArray(resRun.reasons) && resRun.reasons.length ? resRun.reasons[0] : (resRun.reason || 'bloqueada'))
                : (resRun?.awaitingConfirmation ? 'aguardando confirmação' : 'não concluída'));
            pending.push(`${ymBr} (${motivo})`);
            if (typeof global.registrarLogComparacaoV50 === 'function') {
              global.registrarLogComparacaoV50(`⚠️ [${ymBr}] Não concluída (${motivo}) — hash não gravado.`, 'warn');
            }
          } else {
            if (bucket.isFullMonth && cacheInfo.curHash) {
              salvarHashPastaCompV49(key, ym, cacheInfo.curHash);
              const runRef = (getSecDataV48().runs || []).find(r => r && r.tipo === key && String(r.periodo || '').startsWith(ym));
              if (runRef) runRef.folderHashV49 = cacheInfo.curHash;
            }
            processed.push(`${ymBr} (${mMain.length} arq.)`);
            if (typeof global.registrarLogComparacaoV50 === 'function') {
              global.registrarLogComparacaoV50(`✅ [${ymBr}] Concluída (${mMain.length} arquivo(s) • SHIP: ${mShip.length} • Detalhe: ${mDet.length}).`, 'ok');
            }
          }
        } catch (e) {
          pending.push(`${ymBr} (erro: ${e?.message || e})`);
          if (typeof global.registrarLogComparacaoV50 === 'function') {
            global.registrarLogComparacaoV50(`❌ [${ymBr}] Erro: ${e?.message || e}`, 'err');
          }
        }
        mst.lastDiag = { skipped: [...skipped], processed: [...processed], pending: [...pending], ranAt: 'em andamento...', currentFolder: '' };
      }

      if (typeof global.finalizarLoteStatsKpiV50 === 'function') {
        global.finalizarLoteStatsKpiV50(key);
      }
      mst.lastDiag = { skipped, processed, pending, ranAt: new Date().toLocaleTimeString('pt-BR'), currentFolder: '' };
      st.pct = wasCancelled ? Math.round(((processed.length + skipped.length) / Math.max(1, buckets.length)) * 100) : 100;
      st.running = false;
      st.log = wasCancelled
        ? `⏹ Interrompido: ${processed.length} processada(s) • ${skipped.length} em cache • ${pending.length} restante(s).`
        : `✅ Concluído: ${processed.length} processada(s) • ${skipped.length} pulada(s) em cache • ${pending.length} pendência(s).`;

      if (typeof global.finalizarMonitorComparacaoV50 === 'function') {
        global.finalizarMonitorComparacaoV50({
          status: wasCancelled ? 'cancelled' : 'done',
          summary: st.log,
          diag: { processed, skipped, pending }
        });
      }
      if (typeof global.agendarAtualizacaoGraficosSgqAoVivoV50 === 'function') {
        global.agendarAtualizacaoGraficosSgqAoVivoV50(key, true);
      }
      renderizarSeletorArquivosCompV48(key);
      return { ok: !wasCancelled, cancelled: wasCancelled, processed, skipped, pending };
    } finally {
      st.running = false;
      if (typeof global.limparCompAbortControllerSMM === 'function') global.limparCompAbortControllerSMM();
    }
  }

  function listarMesesDisponiveisCompV48() {
    const files = Array.isArray(getSecDataV48().files) ? getSecDataV48().files : [];
    const set = new Set();
    files.forEach(f => {
      const ym = String(f?.refDate || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym)) set.add(ym);
    });
    return Array.from(set).sort().reverse();
  }

  function selecionarPeriodoCompV48(tipo, periodo) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const st = activeCompStateV48[key];
    st.period = String(periodo || '').slice(0, 7);
    const files = Array.isArray(getSecDataV48().files) ? getSecDataV48().files : [];
    const mainCat = key === 'METEOROMARINHA' ? 'meteoromarinha' : 'avisos';

    const perInp = document.getElementById(key === 'METEOROMARINHA' ? 'secMeteoroPeriod' : 'secAvisosPeriod');
    if (perInp && st.period) perInp.value = st.period;

    const mainList = files.filter(f => f && f.category === mainCat && !f.isTemplate && (!st.period || _effDateV49(f).startsWith(st.period)));
    let contextMet = [];
    let shipContextDates = new Set();
    if (/^\d{4}-\d{2}$/.test(st.period)) {
      const [yy, mm] = st.period.split('-').map(n => parseInt(n, 10));
      const dtPrev1 = new Date(Date.UTC(yy, mm - 1, 0)).toISOString().slice(0, 10);
      const dtPrev2 = new Date(Date.UTC(yy, mm - 1, -1)).toISOString().slice(0, 10);
      const dtNext1 = new Date(Date.UTC(yy, mm, 1)).toISOString().slice(0, 10);
      shipContextDates.add(dtPrev1);
      shipContextDates.add(dtNext1);
      if (key === 'METEOROMARINHA') {
        contextMet = files.filter(f => f && f.category === 'meteoromarinha' && !f.isTemplate && (_effDateV49(f) === dtPrev1 || _effDateV49(f) === dtPrev2));
      }
    }
    const shipList = files.filter(f => {
      if (!f || f.category !== 'ship') return false;
      if (!st.period) return true;
      const rd = _effDateV49(f);
      return rd.startsWith(st.period) || shipContextDates.has(rd);
    });
    const detList = _filtrarDetalhesMesV52(files, st.period);

    st.selectedIds = new Set([...mainList, ...contextMet].map(f => f.id));
    st.shipIds = new Set(shipList.map(f => f.id));
    st.detIds = new Set(detList.map(f => f.id));
    renderizarSeletorArquivosCompV48(key);
  }

  function calcularParesMeteoroV48(periodo, filesOverride = null) {
    const files = Array.isArray(filesOverride) ? filesOverride : (getSecDataV48().files || []);
    const metFiles = files.filter(f => f && f.category === 'meteoromarinha' && !f.isTemplate);
    const byDate12 = new Map();
    metFiles.forEach(f => {
      const dt = _effDateV49(f);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
      const is00z = /00z|0000|M\d{6}00/i.test(String(f.fileName || '') + ' ' + String(f.detectedMeta || ''));
      const prev = byDate12.get(dt);
      if (!prev || (!is00z && /00z|0000|M\d{6}00/i.test(prev.fileName))) byDate12.set(dt, f);
    });
    const daysInMonth = Array.from(new Set(metFiles.filter(f => !periodo || _effDateV49(f).startsWith(periodo)).map(f => _effDateV49(f)))).sort();
    return daysInMonth.map(dtAlvo => {
      const dObj = new Date(dtAlvo + 'T12:00:00Z');
      const d1 = new Date(dObj.getTime() - 86400000).toISOString().slice(0, 10);
      const d2 = new Date(dObj.getTime() - 2 * 86400000).toISOString().slice(0, 10);
      return {
        dtAlvo,
        d1Iso: d1,
        d2Iso: d2,
        file24h: byDate12.get(d1) || null,
        file48h: byDate12.get(d2) || null
      };
    });
  }

  function alternarArquivoCompV48(tipo, group, fileId, checked) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const st = activeCompStateV48[key];
    const targetSet = group === 'ship' ? st.shipIds : (group === 'detalhe' ? st.detIds : st.selectedIds);
    if (checked) targetSet.add(fileId);
    else targetSet.delete(fileId);
  }

  function renderizarSubAbaGraficosCompV50(tipo, liveRunOverride = null) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const pref = key === 'METEOROMARINHA' ? 'meteoro' : 'avisos';
    const graphEl = document.getElementById(`secCompGraphHost_${pref}_V48`);
    if (!graphEl) return;
    const esc = getEscV48();
    const st = activeCompStateV48[key];
    const sec = getSecDataV48();
    const live = liveRunOverride || global.smmLiveCompRun?.[key] || null;
    const curGlobal = key === 'AVISOS'
      ? (typeof currentAvisosRun !== 'undefined' ? currentAvisosRun : global.currentAvisosRun)
      : (typeof currentMeteoroRun !== 'undefined' ? currentMeteoroRun : global.currentMeteoroRun);
    const savedRuns = (sec.runs || []).filter(r => r && r.tipo === key);
    const targetRun = live || (curGlobal && curGlobal.tipo === key ? curGlobal : null)
      || savedRuns.find(r => st.period && String(r.periodo || '').startsWith(st.period))
      || savedRuns[0]
      || null;

    if (!targetRun || !Array.isArray(targetRun.rows) || !targetRun.rows.length) {
      graphEl.innerHTML = `
        <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:16px;text-align:center;color:var(--text-muted);">
          <div style="font-weight:700;margin-bottom:6px;">📊 Nenhum resultado carregado para ${esc(st.period || 'o período atual')}.</div>
          <div style="font-size:0.76rem;margin-bottom:10px;">Rode a comparação ou abra os Gráficos SGQ consolidados.</div>
          <button type="button" class="btn btn-xs btn-info" onclick="trocarSubAbaSecao('graficos');${key === 'METEOROMARINHA' ? "trocarModoGraficosSgq('METEOROMARINHA')" : "trocarModoGraficosSgq('AVISOS')"}">Ver Gráficos SGQ Completos</button>
        </div>`;
      return;
    }

    const rows = targetRun.rows;
    const c = rows.filter(r => r.veredito === 'CORRETO').length;
    const a = rows.filter(r => r.veredito === 'ACEITÁVEL').length;
    const inc = rows.filter(r => r.veredito === 'INCORRETO').length;
    const no = rows.filter(r => r.veredito === 'NÃO OBSERVADO').length;
    const totAval = c + a + inc;
    const totAll = Math.max(1, rows.length);
    const feidCfg = typeof global.obterMetasFeidSMM === 'function'
      ? global.obterMetasFeidSMM()
      : { IAAMT: 85, IAMET24: 95 };
    const meta = key === 'METEOROMARINHA' ? feidCfg.IAMET24 : feidCfg.IAAMT;
    let pctMain = totAval ? Math.round(((c + a) / totAval) * 1000) / 10 : 0;
    if (key === 'METEOROMARINHA' && rows.some(r => r.sgqC != null)) {
      const sC = rows.reduce((acc, r) => acc + (r.sgqC || 0), 0);
      const sA = rows.reduce((acc, r) => acc + (r.sgqA || 0), 0);
      const sI = rows.reduce((acc, r) => acc + (r.sgqI || 0), 0);
      const sTot = sC + sA + sI;
      pctMain = sTot ? Math.round(((sC + sA) / sTot) * 1000) / 10 : 0;
    }
    const wC = Math.round((c / totAll) * 100);
    const wA = Math.round((a / totAll) * 100);
    const wI = Math.round((inc / totAll) * 100);
    const wN = Math.max(0, 100 - wC - wA - wI);

    let breakdownHtml = '';
    if (key === 'AVISOS') {
      const byArea = new Map();
      rows.forEach(r => {
        const ar = String(r.area || 'OUTRAS');
        if (!byArea.has(ar)) byArea.set(ar, { c: 0, a: 0, i: 0, n: 0 });
        const b = byArea.get(ar);
        if (r.veredito === 'CORRETO') b.c++;
        else if (r.veredito === 'ACEITÁVEL') b.a++;
        else if (r.veredito === 'INCORRETO') b.i++;
        else b.n++;
      });
      breakdownHtml = Array.from(byArea.entries()).map(([ar, b]) => {
        const av = b.c + b.a + b.i;
        const pct = av ? Math.round(((b.c + b.a) / av) * 100) : null;
        const barColor = pct == null ? '#64748b' : (pct >= meta ? '#10b981' : '#f59e0b');
        return `<div style="display:grid;grid-template-columns:130px 1fr 78px;gap:8px;align-items:center;font-size:0.74rem;">
          <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(ar)}</strong>
          <div style="height:10px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;"><div style="height:100%;width:${pct ?? 0}%;background:${barColor};transition:width .25s;"></div></div>
          <span class="mono" style="text-align:right;">${pct != null ? pct + '%' : '—'} (${b.c + b.a}/${av})</span>
        </div>`;
      }).join('');
    } else {
      const params = [['WW', 'Tempo Pres.'], ['Vdd', 'Dir. Vento'], ['Vff', 'Vento'], ['OndD', 'Dir. Onda'], ['OndH', 'Alt. Onda'], ['Vis', 'Visibilid.']];
      breakdownHtml = params.map(([sg, lbl]) => {
        let pc = 0, pa = 0, pi = 0;
        rows.forEach(r => {
          const pd = Array.isArray(r.paramDetalhes) ? r.paramDetalhes.find(x => x?.sigla === sg) : null;
          let cls = pd?.classificacao;
          if (!cls && typeof r.previsao === 'string') {
            const m = r.previsao.match(new RegExp(`\\b${sg}\\s*:\\s*([CAIN])`, 'i'));
            if (m) cls = m[1] === 'C' ? 'CORRETO' : (m[1] === 'A' ? 'ACEITÁVEL' : (m[1] === 'I' ? 'INCORRETO' : 'NÃO OBSERVADO'));
          }
          if (cls === 'CORRETO') pc++;
          else if (cls === 'ACEITÁVEL') pa++;
          else if (cls === 'INCORRETO') pi++;
        });
        const av = pc + pa + pi;
        const pct = av ? Math.round(((pc + pa) / av) * 1000) / 10 : null;
        const barColor = pct == null ? '#64748b' : (pct >= meta ? '#10b981' : (pct >= 80 ? '#f59e0b' : '#ef4444'));
        return `<div style="display:grid;grid-template-columns:130px 1fr 78px;gap:8px;align-items:center;font-size:0.74rem;">
          <strong>${esc(sg)} (${esc(lbl)})</strong>
          <div style="height:10px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;"><div style="height:100%;width:${pct ?? 0}%;background:${barColor};transition:width .25s;"></div></div>
          <span class="mono" style="text-align:right;">${pct != null ? pct.toFixed(1) + '%' : '—'} (${pi} err.)</span>
        </div>`;
      }).join('');
    }

    graphEl.innerHTML = `
      <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:0.86rem;color:var(--accent);">📊 Desempenho da Comparação (${esc(targetRun.periodo || st.period || 'Atual')})</strong>
            ${targetRun.isLive ? '<span class="smm-comp-live-badge">● Atualizando ao vivo</span>' : ''}
            <span class="badge ${pctMain >= meta ? 'badge-success' : 'badge-warn'}">Meta ≥ ${meta}% • Atual: ${pctMain}%</span>
          </div>
          <button type="button" class="btn btn-xs btn-info" onclick="trocarSubAbaSecao('graficos');${key === 'METEOROMARINHA' ? "trocarModoGraficosSgq('METEOROMARINHA')" : "trocarModoGraficosSgq('AVISOS')"}">Ver Gráficos SGQ Completos</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;">
          <div class="stat-pill"><strong>${pctMain}%</strong><span>${key === 'METEOROMARINHA' ? 'Índice SGQ (C+A)' : 'IAAMT (C+A)'}</span></div>
          <div class="stat-pill"><strong style="color:#4ade80;">${c}</strong><span>Corretos</span></div>
          <div class="stat-pill"><strong style="color:#38bdf8;">${a}</strong><span>Aceitáveis</span></div>
          <div class="stat-pill"><strong style="color:#f87171;">${inc}</strong><span>Incorretos</span></div>
          <div class="stat-pill"><strong>${no}</strong><span>Não Obs.</span></div>
        </div>
        <div style="height:18px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;display:flex;" title="Verde: Correto • Azul: Aceitável • Vermelho: Incorreto • Cinza: Não Obs.">
          <div style="width:${wC}%;background:#10b981;"></div>
          <div style="width:${wA}%;background:#0284c7;"></div>
          <div style="width:${wI}%;background:#ef4444;"></div>
          <div style="width:${wN}%;background:#475569;"></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;padding-top:4px;">
          <div style="font-size:0.74rem;font-weight:800;color:#cbd5e1;">${key === 'AVISOS' ? 'Detalhamento por Área METAREA V' : 'Detalhamento por Parâmetro SGQ'}</div>
          ${breakdownHtml}
        </div>
      </div>`;
  }

  function atualizarSubAbaGraficosSeAbertaV50(tipo, liveRunObj) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    if (activeCompStateV48[key]?.activeTab === 'graficos') {
      renderizarSubAbaGraficosCompV50(key, liveRunObj);
    }
  }

  function renderizarSubAbaAuditoriaCompV50(tipo) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const pref = key === 'METEOROMARINHA' ? 'meteoro' : 'avisos';
    const auditEl = document.getElementById(`secCompAuditHost_${pref}_V48`);
    if (!auditEl) return;
    if (typeof global.garantirListaAuditoriaIncorretos === 'function') {
      try { global.garantirListaAuditoriaIncorretos(); } catch (_) {}
    }
    const esc = getEscV48();
    const st = activeCompStateV48[key];
    const allModRows = (getSecDataV48().auditoriaIncorretos || []).filter(it => it && it.modulo === key);
    const periodRows = st.period ? allModRows.filter(it => String(it.periodo || '').startsWith(st.period)) : allModRows;
    const scope = st.auditScope === 'month' && st.period ? 'month' : 'all';
    const rows = scope === 'month' ? periodRows : allModRows;
    const pendCnt = rows.filter(it => !String(it.statusAtual || '').startsWith('REVISADO')).length;

    auditEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:0.84rem;color:var(--accent);">🔎 Auditoria Integrada (${key === 'METEOROMARINHA' ? 'Meteoromarinha' : 'Avisos'}) — ${rows.length} item(ns) (${pendCnt} pendente(s))</strong>
          ${st.period ? `
            <button type="button" class="pill-btn ${scope === 'month' ? 'active' : ''}" onclick="alternarEscopoAuditLocalCompV50('${key}','month')">Mês ${esc(st.period)} (${periodRows.length})</button>
            <button type="button" class="pill-btn ${scope === 'all' ? 'active' : ''}" onclick="alternarEscopoAuditLocalCompV50('${key}','all')">Todos meses (${allModRows.length})</button>
          ` : ''}
        </div>
        <button type="button" class="btn btn-xs btn-primary" onclick="const sel=document.getElementById('secAuditModuleFilter');if(sel)sel.value='${key}';trocarSubAbaSecao('auditoria')">Abrir Auditoria Completa</button>
      </div>
      <div style="max-height:48vh;overflow:auto;border:1px solid var(--border);border-radius:8px;">
        <table class="sec-table">
          <thead><tr><th>Data / Nº</th><th>Área / Prazo</th><th>Tipo / Parâmetro</th><th>Previsto → Observado</th><th>Diagnóstico</th><th>Status</th><th>Ação</th></tr></thead>
          <tbody>${rows.slice(0, 150).map(r => {
            const isRev = String(r.statusAtual || '').startsWith('REVISADO');
            const refTxt = key === 'AVISOS' ? `${r.mes || r.periodo || ''} • ${r.numAviso || ''}` : `${r.dataBR || r.data || ''} • ${r.prazo || ''}`;
            const tpTxt = key === 'AVISOS' ? (r.tipo || '—') : (r.parametro || '—');
            return `<tr style="cursor:pointer;" onclick="abrirModalAuditoriaErroImediatoV50('${key}','${esc(r.runId || '')}',-1,null,'${esc(r.id)}')">
              <td class="mono">${esc(refTxt)}</td>
              <td>${esc(r.area || '—')}</td>
              <td>${esc(tpTxt)}</td>
              <td style="font-size:0.71rem;max-width:240px;"><b>${esc(r.previsto || '—')}</b> → ${esc(r.observado || '—')}</td>
              <td style="font-size:0.71rem;max-width:210px;color:var(--text-muted);">${esc(r.diagnostico || '—')}</td>
              <td><span class="badge ${isRev ? 'badge-success' : 'badge-danger'}">${esc(r.statusAtual || 'INCORRETO')}</span></td>
              <td><button type="button" class="btn btn-xs btn-warn" onclick="event.stopPropagation();abrirModalAuditoriaErroImediatoV50('${key}','${esc(r.runId || '')}',-1,null,'${esc(r.id)}')">🔎 Auditar</button></td>
            </tr>`;
          }).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:16px;">Nenhum item de auditoria registrado neste filtro.</td></tr>'}</tbody>
        </table>
      </div>`;
  }

  function alternarEscopoAuditLocalCompV50(tipo, scope) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    activeCompStateV48[key].auditScope = scope === 'month' ? 'month' : 'all';
    renderizarSubAbaAuditoriaCompV50(key);
  }

  function trocarSubAbaResultadoCompV48(tipo, subTab) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    activeCompStateV48[key].activeTab = subTab;
    renderizarSeletorArquivosCompV48(key);

    const pref = key === 'METEOROMARINHA' ? 'meteoro' : 'avisos';
    const wrapTbl = document.getElementById(key === 'METEOROMARINHA' ? 'secMeteoroTableWrap' : 'secAvisosTableWrap');
    const recEl = document.getElementById(key === 'METEOROMARINHA' ? 'secMeteoroReceipt' : 'secAvisosReceipt');
    const auditEl = document.getElementById(`secCompAuditHost_${pref}_V48`);
    const graphEl = document.getElementById(`secCompGraphHost_${pref}_V48`);

    if (wrapTbl) wrapTbl.style.display = subTab === 'tabela' ? '' : 'none';
    if (recEl) recEl.style.display = subTab === 'tabela' ? '' : 'none';
    if (graphEl) graphEl.style.display = subTab === 'graficos' ? 'block' : 'none';
    if (auditEl) auditEl.style.display = subTab === 'auditoria' ? 'block' : 'none';

    if (subTab === 'auditoria') {
      const modSel = document.getElementById('secAuditModuleFilter');
      if (modSel) modSel.value = key;
      if (typeof global.renderizarAuditoriaIncorretos === 'function') global.renderizarAuditoriaIncorretos();
      renderizarSubAbaAuditoriaCompV50(key);
    } else if (subTab === 'graficos') {
      renderizarSubAbaGraficosCompV50(key);
    }
  }

  const compChipsExpandedV496 = { AVISOS: false, METEOROMARINHA: false };

  function obterResumoUltimaComparacaoV496(tipo, filesOverride = null) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const sec = getSecDataV48();
    const runs = (Array.isArray(sec.runs) ? sec.runs : []).filter(r =>
      r && r.tipo === key && /^\d{4}-\d{2}/.test(String(r.periodo || ''))
    );

    const byMonth = new Map();
    let lastRun = null;
    let lastRunMs = -1;

    runs.forEach(r => {
      const ym = String(r.periodo || '').slice(0, 7);
      const tsStr = r.executadoEm || r.receipt?.executadoEm || r.createdAt || '';
      const tsMs = Date.parse(tsStr) || 0;
      const prevM = byMonth.get(ym);
      if (!prevM || tsMs >= prevM.tsMs) {
        byMonth.set(ym, { run: r, tsMs, tsStr });
      }
      if (tsMs >= lastRunMs) {
        lastRunMs = tsMs;
        lastRun = r;
      }
    });

    const histLogs = (Array.isArray(sec.runsHistoryLog) ? sec.runsHistoryLog : []).filter(h => h && h.tipo === key);
    let lastLog = null;
    let lastLogMs = -1;
    histLogs.forEach(h => {
      const hMs = Date.parse(h.createdAt || '') || 0;
      if (hMs >= lastLogMs) {
        lastLogMs = hMs;
        lastLog = h;
      }
    });

    const calcRateLabel = (runObj) => {
      if (!runObj) return '';
      const rows = Array.isArray(runObj.rows) ? runObj.rows : [];
      if (key === 'AVISOS') {
        const c = rows.filter(x => x.veredito === 'CORRETO').length;
        const a = rows.filter(x => x.veredito === 'ACEITÁVEL').length;
        const inc = rows.filter(x => x.veredito === 'INCORRETO').length;
        const av = c + a + inc;
        return av ? `IAAMT ${((c + a) * 100 / av).toFixed(1)}%` : '';
      }
      let c = 0, a = 0, inc = 0;
      rows.forEach(rw => {
        if (rw.sgqC != null || rw.sgqA != null || rw.sgqI != null) {
          c += Number(rw.sgqC || 0);
          a += Number(rw.sgqA || 0);
          inc += Number(rw.sgqI || 0);
        } else if (rw.veredito === 'CORRETO') c++;
        else if (rw.veredito === 'ACEITÁVEL') a++;
        else if (rw.veredito === 'INCORRETO') inc++;
      });
      const av = c + a + inc;
      return av ? `SGQ ${((c + a) * 100 / av).toFixed(1)}%` : '';
    };

    const fmtDateTime = iso => {
      const d = iso ? new Date(iso) : null;
      if (!d || isNaN(d.getTime())) return '';
      return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    const comparedMonths = Array.from(byMonth.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([ym, info]) => {
        const cacheInfo = obterInfoCachePastaCompV49(key, ym, filesOverride);
        const ymBr = ym.split('-').reverse().join('/');
        return {
          ym,
          ymBr,
          runId: info.run?.id || '',
          totalLinhas: Array.isArray(info.run?.rows) ? info.run.rows.length : 0,
          cached: Boolean(cacheInfo?.cached),
          updatedAtBr: fmtDateTime(info.tsStr)
        };
      });

    let lastInfo = null;
    if (lastRun) {
      const ym = String(lastRun.periodo || '').slice(0, 7);
      const ymBr = ym.split('-').reverse().join('/');
      const tsStr = lastRun.executadoEm || lastRun.receipt?.executadoEm || lastRun.createdAt || lastLog?.createdAt || '';
      lastInfo = {
        periodo: ym,
        periodoBr: ymBr,
        dataHoraBr: fmtDateTime(tsStr),
        totalLinhas: Array.isArray(lastRun.rows) ? lastRun.rows.length : (lastLog?.totalLinhas || 0),
        executadoPor: lastRun.executadoPor || lastRun.receipt?.executor || '',
        taxaLabel: calcRateLabel(lastRun)
      };
    } else if (lastLog) {
      const ym = String(lastLog.periodo || '').slice(0, 7);
      lastInfo = {
        periodo: ym,
        periodoBr: ym ? ym.split('-').reverse().join('/') : '—',
        dataHoraBr: fmtDateTime(lastLog.createdAt || ''),
        totalLinhas: Number(lastLog.totalLinhas || 0),
        executadoPor: '',
        taxaLabel: lastLog.taxaPct != null ? `${key === 'AVISOS' ? 'IAAMT' : 'SGQ'} ${Number(lastLog.taxaPct).toFixed(1)}%` : ''
      };
    }

    return { lastInfo, comparedMonths };
  }

  function abrirMesComparadoDiretoV496(tipo, ym) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const per = String(ym || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(per)) return;
    compMultiStateV49[key].selectedMonths = new Set([per]);
    selecionarPeriodoCompV48(key, per);
    const run = (getSecDataV48().runs || []).find(r => r && r.tipo === key && String(r.periodo || '').startsWith(per)) || null;
    if (typeof global.definirRunAtualComparacaoSMM === 'function') {
      global.definirRunAtualComparacaoSMM(key, run);
    } else if (run) {
      if (key === 'METEOROMARINHA' && typeof global.renderizarResultadoMeteoro === 'function') global.renderizarResultadoMeteoro(run);
      if (key === 'AVISOS' && typeof global.renderizarResultadoAvisos === 'function') global.renderizarResultadoAvisos(run);
    }
    renderizarSeletorArquivosCompV48(key);
  }

  function alternarChipsComparadosV496(tipo) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    compChipsExpandedV496[key] = !compChipsExpandedV496[key];
    renderizarSeletorArquivosCompV48(key);
  }

  function renderizarSeletorArquivosCompV48(tipo) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const hostId = key === 'METEOROMARINHA' ? 'secMeteoroCompWorkspaceV48' : 'secAvisosCompWorkspaceV48';
    const host = document.getElementById(hostId);
    if (!host) return;
    const esc = getEscV48();
    const meses = listarMesesDisponiveisCompV48();
    const st = activeCompStateV48[key];
    const mst = compMultiStateV49[key];
    if (!st.period && !mst.selectedMonths.size && meses.length) {
      mst.selectedMonths.add(meses[0]);
      selecionarPeriodoCompV48(key, meses[0]);
      return;
    }

    const files = (Array.isArray(getSecDataV48().files) ? getSecDataV48().files : []).filter(f => f && !ehArquivoModeloOuTesteV49(f));
    const mainCat = key === 'METEOROMARINHA' ? 'meteoromarinha' : 'avisos';
    const hasGranularSel = (mst.selectedDays && mst.selectedDays.size > 0) || (mst.selectedFileIds && mst.selectedFileIds.size > 0);
    const pkgVis = coletarPacoteAutoComparacaoV66(key, {
      months: (mst.selectedMonths.size || hasGranularSel) ? Array.from(mst.selectedMonths).sort() : (st.period ? [st.period] : []),
      days: mst.selectedDays || [],
      fileIds: mst.selectedFileIds || [],
      filesOverride: files
    });
    const selMonths = pkgVis.months || [];
    const mainFiles = pkgVis.mainFiles || [];
    const shipFiles = pkgVis.shipFiles || [];
    const detFiles = pkgVis.detFiles || [];
    const pnboiaFiles = pkgVis.pnboiaFiles || [];
    const pref = key === 'METEOROMARINHA' ? 'meteoro' : 'avisos';
    const menuId = `secCompMenu_${pref}_V49`;

    const selDaysArr = Array.from(mst.selectedDays || []).sort();
    const pillsLabel = (selDaysArr.length && !mst.selectedMonths.size)
      ? `${selDaysArr.length} dia(s): ${selDaysArr.slice(0, 3).map(d => `${d.slice(8, 10)}/${d.slice(5, 7)}`).join(', ')}${selDaysArr.length > 3 ? ` +${selDaysArr.length - 3}` : ''}`
      : (selMonths.length
        ? `${selMonths.length} pasta${selMonths.length > 1 ? 's' : ''}: ${selMonths.slice(0, 4).map(m => m.split('-').reverse().join('/')).join(', ')}${selMonths.length > 4 ? ` +${selMonths.length - 4}` : ''}`
        : 'Nenhuma pasta selecionada');
    const liveMon = typeof global.obterEstadoDiagnosticoVivoV50 === 'function' ? global.obterEstadoDiagnosticoVivoV50() : null;
    const isLiveThis = Boolean(liveMon && liveMon.active && liveMon.tipo === key && liveMon.status === 'running');
    const canShowLoading = typeof global.ehLoginMembroSecao122SMM === 'function' ? global.ehLoginMembroSecao122SMM() : true;

    let diag = (isLiveThis && liveMon?.diag) ? { ...liveMon.diag, ranAt: 'em andamento' } : mst.lastDiag;
    if (!diag && canShowLoading) {
      const prevSkip = [], prevProc = [], prevPend = [];
      (pkgVis.buckets || []).forEach(b => {
        const ymBr = b.isFullMonth
          ? b.ym.split('-').reverse().join('/')
          : `${b.ym.split('-').reverse().join('/')} (${b.selectedDays.length}d)`;
        if (!b.mainFiles.length) {
          prevPend.push(`${ymBr} (sem ${mainCat})`);
        } else {
          const cInfo = b.isFullMonth ? obterInfoCachePastaCompV49(key, b.ym, files) : { cached: false };
          if (cInfo.cached && mst.fastMode && !mst.forceReprocess) prevSkip.push(`${ymBr} (cache v44)`);
          else prevProc.push(`${ymBr} (pronta p/ rodar)`);
        }
      });
      diag = {
        ranAt: 'pré-visualização',
        skipped: prevSkip,
        processed: prevProc,
        pending: prevPend,
        currentFolder: ''
      };
    }

    const diagHtml = (canShowLoading && diag) ? `
      <details class="smm-comp-diag-panel-v49" open style="margin-top:6px;">
        <summary style="cursor:pointer;font-weight:800;color:#e2e8f0;">📊 Diagnóstico da Rodada (${esc(diag.ranAt)}) — ${(diag.processed || []).length} ${diag.ranAt === 'pré-visualização' ? 'a processar' : 'processada(s)'} • ${(diag.skipped || []).length} em cache • ${(diag.pending || []).length} pendência(s)</summary>
        ${diag.currentFolder ? `<div style="font-size:0.72rem;color:#7dd3fc;margin:4px 0;">⏳ Em processamento agora: <b>${esc(diag.currentFolder)}</b></div>` : ''}
        <div class="smm-comp-diag-grid-v49">
          <div class="smm-comp-diag-col-v49"><strong style="color:#34d399;">⚡ Puladas (em cache)</strong><div>${(diag.skipped || []).length ? diag.skipped.map(s => `<div>• ${esc(s)}</div>`).join('') : '<span style="color:#64748b;">Nenhuma</span>'}</div></div>
          <div class="smm-comp-diag-col-v49"><strong style="color:#38bdf8;">▶ ${diag.ranAt === 'pré-visualização' ? 'Prontas p/ Processar' : 'Processadas Agora'}</strong><div>${(diag.processed || []).length ? diag.processed.map(s => `<div>• ${esc(s)}</div>`).join('') : '<span style="color:#64748b;">Nenhuma</span>'}</div></div>
          <div class="smm-comp-diag-col-v49"><strong style="color:#fbbf24;">⚠️ Com Pendência</strong><div>${(diag.pending || []).length ? diag.pending.map(s => `<div>• ${esc(s)}</div>`).join('') : '<span style="color:#64748b;">Nenhuma</span>'}</div></div>
        </div>
      </details>` : '';

    const showLoadingBox = canShowLoading;
    const pctShow = isLiveThis ? Math.round(liveMon.pct || st.pct || 0) : Math.round(st.pct || 0);
    const txtShow = (isLiveThis ? (liveMon.step || st.log) : st.log)
      || `Pronto para comparar (${selMonths.length} pasta(s)) • Clique em ▶ Rodar Comparação ou 🖥️ OUTPUT LOGS`;

    const resumoUlt = obterResumoUltimaComparacaoV496(key, files);
    const showChipsMax = compChipsExpandedV496[key] ? resumoUlt.comparedMonths.length : 12;
    const chipsVisiveis = resumoUlt.comparedMonths.slice(0, showChipsMax);
    const chipsRestantes = Math.max(0, resumoUlt.comparedMonths.length - chipsVisiveis.length);
    const ultimaCompHtml = `
      <div class="smm-comp-last-bar-v496">
        <div class="smm-comp-last-meta-v496">
          <span>${resumoUlt.lastInfo
            ? `🕒 Última comparação: <strong>${esc(resumoUlt.lastInfo.periodoBr)}</strong>${resumoUlt.lastInfo.dataHoraBr ? ` em <strong>${esc(resumoUlt.lastInfo.dataHoraBr)}</strong>` : ''}${resumoUlt.lastInfo.totalLinhas ? ` • ${resumoUlt.lastInfo.totalLinhas} linha(s)` : ''}${resumoUlt.lastInfo.taxaLabel ? ` • <strong>${esc(resumoUlt.lastInfo.taxaLabel)}</strong>` : ''}${resumoUlt.lastInfo.executadoPor ? ` • por ${esc(resumoUlt.lastInfo.executadoPor)}` : ''}`
            : '🕒 Nenhuma comparação registrada ainda para este módulo.'}</span>
          <span style="font-size:0.69rem;color:#94a3b8;">🟢 atualizado &nbsp;|&nbsp; 🟡 recebeu arquivo novo/alterado</span>
        </div>
        ${resumoUlt.comparedMonths.length ? `
          <div class="smm-comp-chips-row-v496">
            <span>Já comparados (${resumoUlt.comparedMonths.length}):</span>
            ${chipsVisiveis.map(m => {
              const isAct = selMonths.includes(m.ym) || st.period === m.ym;
              const cls = `smm-comp-month-chip-v496 ${m.cached ? 'is-ok' : 'is-stale'} ${isAct ? 'is-active' : ''}`;
              const tip = `${m.ymBr}: ${m.totalLinhas} linha(s)${m.updatedAtBr ? ' • ' + m.updatedAtBr : ''} — ${m.cached ? 'Atualizado (clique para visualizar)' : 'Recebeu arquivo novo/alterado após a comparação (clique para abrir ou recomparar)'}`;
              return `<button type="button" class="${cls}" onclick="abrirMesComparadoDiretoV496('${key}','${esc(m.ym)}')" title="${esc(tip)}">${m.cached ? '🟢' : '🟡'} ${esc(m.ymBr)}</button>`;
            }).join('')}
            ${chipsRestantes > 0 ? `<button type="button" class="btn btn-xs btn-ghost" onclick="alternarChipsComparadosV496('${key}')">+${chipsRestantes} meses</button>` : (compChipsExpandedV496[key] && resumoUlt.comparedMonths.length > 12 ? `<button type="button" class="btn btn-xs btn-ghost" onclick="alternarChipsComparadosV496('${key}')">Recolher</button>` : '')}
          </div>` : ''}
      </div>`;

    host.innerHTML = `
      <div class="smm-comp-compact-bar-v49">
        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0;">
          <button type="button" class="btn btn-sm" style="font-weight:700;" onclick="abrirModalSelecaoLivreCompV49('${key}')">＋ Escolher Pastas / Arquivos</button>
          <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" ${st.running ? 'disabled' : ''} onclick="executarLoteComparacaoColabV49('${key}')">
            ${st.running ? '⏳ Comparando...' : '▶ Rodar Comparação'}
          </button>
          ${st.running ? `<button type="button" class="btn btn-sm btn-danger" onclick="solicitarParadaComparacaoV50()">⏹ Parar</button>` : ''}
          ${canShowLoading ? `<button type="button" class="btn btn-xs btn-info" onclick="abrirMonitorComparacaoFlutuanteV50()" title="Abrir janela flutuante arrastável OUTPUT LOGS (acompanhamento ao vivo)">🖥️ OUTPUT LOGS</button>` : ''}
          <span class="badge badge-info" style="font-weight:700;">${esc(pillsLabel)}</span>
          <span class="badge ${mainFiles.length ? 'badge-success' : 'badge-muted'}" title="${mainCat === 'avisos' ? 'Avisos de Mau Tempo selecionados' : 'Boletins Meteoromarinha selecionados'}">${mainCat === 'avisos' ? 'Avisos' : 'Boletins'}: ${mainFiles.length}</span>
          <span class="badge ${shipFiles.length ? 'badge-success' : 'badge-warn'}" title="Mensagens SHIP auto-coletadas (incl. D-1/D+1)">SHIP (auto): ${shipFiles.length}</span>
          <span class="badge ${detFiles.length ? 'badge-success' : 'badge-warn'}" title="Detalhes de Serviço auto-coletados">Detalhe (auto): ${detFiles.length}</span>
          ${pnboiaFiles.length ? `<span class="badge badge-success" title="Boias PNBOIA / CH-11 no acervo">PNBOIA: ${pnboiaFiles.length}</span>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <label style="display:inline-flex;align-items:center;gap:4px;font-size:0.71rem;color:#cbd5e1;cursor:pointer;" title="Pula instantaneamente pastas já processadas no Motor v44 sem alteração">
            <input type="checkbox" ${mst.fastMode ? 'checked' : ''} onchange="alternarOpcaoFastModeCompV49('${key}','fast',this.checked)" />
            <span>⚡ Modo Rápido</span>
          </label>
          <label style="display:inline-flex;align-items:center;gap:4px;font-size:0.71rem;color:#94a3b8;cursor:pointer;" title="Força reprocessamento mesmo se já houver cache v44">
            <input type="checkbox" ${mst.forceReprocess ? 'checked' : ''} onchange="alternarOpcaoFastModeCompV49('${key}','force',this.checked)" />
            <span>Forçar</span>
          </label>
          <div class="smm-dropdown-wrap">
            <button type="button" class="btn btn-xs btn-ghost" title="Mais ações" onclick="alternarDropdownMenuV49('${menuId}', event)">⋮</button>
            <div id="${menuId}" class="smm-dropdown-menu" style="right:0;left:auto;">
              <button type="button" class="smm-dropdown-item" onclick="fecharDropdownsV49();abrirVerificarIncorretos('${key}')">🔎 Verificar Incorretos</button>
              <button type="button" class="smm-dropdown-item" onclick="fecharDropdownsV49();${key === 'METEOROMARINHA' ? 'exportarComparacaoMeteoroXLS()' : 'exportarComparacaoAvisosXLS()'}">📊 Exportar Excel (.XLS)</button>
              <button type="button" class="smm-dropdown-item" onclick="fecharDropdownsV49();${key === 'METEOROMARINHA' ? 'exportarComparacaoMeteoroHTML()' : 'exportarComparacaoAvisosHTML()'}">🌐 Exportar .HTML</button>
              <div class="smm-dropdown-sep"></div>
              <button type="button" class="smm-dropdown-item" data-admin-only="1" onclick="fecharDropdownsV49();abrirModalLimpezaPrevisoresSMM()">🧹 Padronizar Previsores</button>
              <button type="button" class="smm-dropdown-item" data-admin-only="1" onclick="fecharDropdownsV49();lerECorrigirAbaAtivaSecao('${mainCat}')">🔎 Ler e Corrigir</button>
              <button type="button" class="smm-dropdown-item" data-admin-only="1" onclick="fecharDropdownsV49();reindexarArquivosDaNuvemSecao()">🚑 Verificar Nuvem</button>
              ${key === 'AVISOS' ? `<button type="button" class="smm-dropdown-item" onclick="fecharDropdownsV49();alternarOrdemNumericaAvisos()">↕️ Inverter Ordem</button>` : ''}
            </div>
          </div>
        </div>
      </div>
      <div id="sec${pref}CompLoadingV48" class="smm-comp-loading-bar" style="display:${showLoadingBox ? 'flex' : 'none'};margin-top:6px;">
        <div class="smm-comp-loading-head">
          <span class="smm-comp-loading-txt">${esc(txtShow)}</span>
          <span class="smm-comp-loading-meta mono">${pctShow}%</span>
        </div>
        <div class="smm-comp-loading-track"><div class="smm-comp-loading-fill" style="width:${pctShow}%;"></div></div>
      </div>
      ${ultimaCompHtml}
      ${diagHtml}
      <div style="display:flex;gap:6px;margin-top:7px;">
        <button type="button" class="pill-btn ${st.activeTab === 'tabela' ? 'active' : ''}" onclick="trocarSubAbaResultadoCompV48('${key}','tabela')">📋 Tabela &amp; KPIs</button>
        <button type="button" class="pill-btn ${st.activeTab === 'graficos' ? 'active' : ''}" onclick="trocarSubAbaResultadoCompV48('${key}','graficos')">📊 Gráficos</button>
        <button type="button" class="pill-btn ${st.activeTab === 'auditoria' ? 'active' : ''}" onclick="trocarSubAbaResultadoCompV48('${key}','auditoria')">🔎 Auditoria</button>
      </div>
      <div id="secCompGraphHost_${pref}_V48" style="display:${st.activeTab === 'graficos' ? 'block' : 'none'};margin-top:8px;"></div>
      <div id="secCompAuditHost_${pref}_V48" style="display:${st.activeTab === 'auditoria' ? 'block' : 'none'};margin-top:8px;"></div>`;

    const wrapTbl = document.getElementById(key === 'METEOROMARINHA' ? 'secMeteoroTableWrap' : 'secAvisosTableWrap');
    const recEl = document.getElementById(key === 'METEOROMARINHA' ? 'secMeteoroReceipt' : 'secAvisosReceipt');
    if (wrapTbl) wrapTbl.style.display = st.activeTab === 'tabela' ? '' : 'none';
    if (recEl) recEl.style.display = st.activeTab === 'tabela' ? '' : 'none';

    if (st.activeTab === 'graficos') renderizarSubAbaGraficosCompV50(key);
    else if (st.activeTab === 'auditoria') renderizarSubAbaAuditoriaCompV50(key);
  }

  async function executarCompAvisosV48() {
    const st = activeCompStateV48.AVISOS;
    st.running = true; st.pct = 20;
    st.log = `Lendo ${st.selectedIds.size} aviso(s), ${st.shipIds.size} SHIP e ${st.detIds.size} detalhe(s)...`;
    renderizarSeletorArquivosCompV48('AVISOS');
    try {
      if (typeof global.executarComparacaoAvisosWeb === 'function') {
        st.pct = 65; renderizarSeletorArquivosCompV48('AVISOS');
        await global.executarComparacaoAvisosWeb(false, {
          periodo: st.period,
          selectedIds: Array.from(st.selectedIds),
          shipIds: Array.from(st.shipIds),
          detIds: Array.from(st.detIds),
          confirmedPartial: true,
          forceFull: true
        });
      }
      st.pct = 100;
      st.log = `✅ Comparação de Avisos concluída (${st.period || 'lote'}). Tabela, Gráfico e Auditoria atualizados.`;
    } catch (e) {
      st.pct = 100;
      st.log = `⚠️ Erro na comparação: ${e?.message || e}`;
    } finally {
      st.running = false;
      renderizarSeletorArquivosCompV48('AVISOS');
    }
  }

  async function executarCompMeteoroV48() {
    const st = activeCompStateV48.METEOROMARINHA;
    st.running = true; st.pct = 20;
    st.log = `Pareando 24h (D-1 12h) e 48h (D-2 12h) com ${st.shipIds.size} SHIP e ${st.detIds.size} detalhe(s)...`;
    renderizarSeletorArquivosCompV48('METEOROMARINHA');
    try {
      if (typeof global.executarComparacaoMeteoroWeb === 'function') {
        st.pct = 65; renderizarSeletorArquivosCompV48('METEOROMARINHA');
        await global.executarComparacaoMeteoroWeb(false, {
          periodo: st.period,
          selectedIds: Array.from(st.selectedIds),
          shipIds: Array.from(st.shipIds),
          detIds: Array.from(st.detIds),
          confirmedPartial: true,
          forceFull: true
        });
      }
      st.pct = 100;
      st.log = `✅ Comparação Meteoromarinha (24h/48h) concluída (${st.period || 'lote'}). Tabela, Gráfico e Auditoria atualizados.`;
    } catch (e) {
      st.pct = 100;
      st.log = `⚠️ Erro na comparação: ${e?.message || e}`;
    } finally {
      st.running = false;
      renderizarSeletorArquivosCompV48('METEOROMARINHA');
    }
  }

  /* --------------------------------------------------------------------------
     6. DRAG & DROP DE ANTIGUIDADE NAS LISTAS & PROPAGACAO GLOBAL DA FICHA
     -------------------------------------------------------------------------- */
  let draggingPersonIdV48 = null;

  function reordenarPessoasPorDragV48(dragId, targetId, insertAfter = false) {
    if (!dragId || !targetId || dragId === targetId) return false;
    const ad = getAdestDataV48();
    const list = (typeof global.obterPessoasOrdenadasAdest === 'function')
      ? global.obterPessoasOrdenadasAdest()
      : [...(ad.people || [])];
    const fromIdx = list.findIndex(p => p.id === dragId);
    const toIdx = list.findIndex(p => p.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return false;

    const [moved] = list.splice(fromIdx, 1);
    let destIdx = list.findIndex(p => p.id === targetId);
    if (insertAfter) destIdx++;
    list.splice(destIdx, 0, moved);
    list.forEach((p, i) => { p.sortOrder = (i + 1) * 10; });

    if (typeof global.salvarAdestNuvem === 'function') global.salvarAdestNuvem().catch(() => {});
    if (typeof global.renderizarPainelAdestSecao === 'function') global.renderizarPainelAdestSecao();
    if (typeof global.renderizarPainelAdestramento === 'function') global.renderizarPainelAdestramento();
    if (typeof global.renderizarPainelSitrepSecao === 'function') global.renderizarPainelSitrepSecao();
    if (typeof global.mostrarToast === 'function') global.mostrarToast('↕️ Antiguidade reorganizada e salva em todas as listas!');
    return true;
  }

  function instalarDragDropOrdemMilitaresV48(containerEl, scope = 'secao') {
    if (!containerEl || typeof containerEl.querySelectorAll !== 'function') return 0;
    const rows = Array.from(containerEl.querySelectorAll('tr[data-person-id]'));
    rows.forEach(tr => {
      if (tr.dataset?.v48DragBound === '1') return;
      if (tr.dataset) tr.dataset.v48DragBound = '1';
      tr.setAttribute('draggable', 'true');

      tr.addEventListener('dragstart', (ev) => {
        draggingPersonIdV48 = tr.getAttribute('data-person-id');
        tr.classList.add('is-dragging-row');
        try { ev.dataTransfer.setData('text/plain', draggingPersonIdV48); ev.dataTransfer.effectAllowed = 'move'; } catch (_) {}
      });
      tr.addEventListener('dragend', () => {
        draggingPersonIdV48 = null;
        rows.forEach(r => r.classList.remove('is-dragging-row', 'smm-drag-over-top', 'smm-drag-over-bottom'));
      });
      tr.addEventListener('dragover', (ev) => {
        ev.preventDefault();
        const rect = tr.getBoundingClientRect ? tr.getBoundingClientRect() : { top: 0, height: 40 };
        const after = (ev.clientY - rect.top) > (rect.height / 2);
        rows.forEach(r => r.classList.remove('smm-drag-over-top', 'smm-drag-over-bottom'));
        tr.classList.add(after ? 'smm-drag-over-bottom' : 'smm-drag-over-top');
      });
      tr.addEventListener('drop', (ev) => {
        ev.preventDefault();
        const dragId = draggingPersonIdV48 || (ev.dataTransfer?.getData('text/plain') || '');
        const targetId = tr.getAttribute('data-person-id');
        const rect = tr.getBoundingClientRect ? tr.getBoundingClientRect() : { top: 0, height: 40 };
        const after = (ev.clientY - rect.top) > (rect.height / 2);
        rows.forEach(r => r.classList.remove('smm-drag-over-top', 'smm-drag-over-bottom'));
        reordenarPessoasPorDragV48(dragId, targetId, after);
      });
    });
    return rows.length;
  }

  function propagarAlteracoesMilitarSistemaV48(personId) {
    const ad = getAdestDataV48();
    const p = (ad?.people || []).find(x => x.id === personId);
    if (!p) return false;
    const nomeComp = String(p.nomeCompleto || p.fullName || '').trim().toUpperCase();
    p.nomeCompleto = nomeComp;
    p.fullName = nomeComp;
    if (p.secProfile) {
      p.secProfile.circle = p.circle;
      p.secProfile.rank = p.rank;
      p.secProfile.nomeCompleto = nomeComp;
      p.secProfile.fullName = nomeComp;
      p.secProfile.updatedByEmail = getAuthSessV48()?.email || p.secProfile.updatedByEmail || '';
      p.secProfile.source = 'pc_logado';
    }
    if (typeof global.propagarAlteracaoSistemaSMM === 'function') {
      global.propagarAlteracaoSistemaSMM('militar', { personId });
    } else {
      if (typeof global.renderizarPainelAdestSecao === 'function') global.renderizarPainelAdestSecao();
      if (typeof global.renderizarPainelSitrepSecao === 'function') global.renderizarPainelSitrepSecao();
      if (typeof global.renderizarPainelAdestramento === 'function') global.renderizarPainelAdestramento();
      if (typeof global.renderizarOsPreview === 'function') global.renderizarOsPreview();
    }
    return true;
  }

  async function compararPastaAtualArquivosV66(tipoForcado = '') {
    const files = (Array.isArray(getSecDataV48().files) ? getSecDataV48().files : []).filter(f => f && !ehArquivoModeloOuTesteV49(f) && !f.isTemplate);
    const yrSel = secExplorerPathV48.year || (typeof global.secFilesSelectedYear !== 'undefined' && global.secFilesSelectedYear !== 'ALL' ? global.secFilesSelectedYear : '');
    const monRaw = document.getElementById('secFilterMonth')?.value || 'ALL';
    const triRaw = document.getElementById('secFilterTri')?.value || 'ALL';
    const catRaw = document.getElementById('secFilterCat')?.value || 'ALL';
    const monSel = secExplorerPathV48.month || (monRaw !== 'ALL' ? monRaw : '');
    const catSel = secExplorerPathV48.category || (catRaw !== 'ALL' ? catRaw : '');

    const key = tipoForcado
      ? (tipoForcado === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS')
      : (catSel === 'meteoromarinha' ? 'METEOROMARINHA' : 'AVISOS');
    const mainCat = key === 'METEOROMARINHA' ? 'meteoromarinha' : 'avisos';

    const matched = files.filter(f => {
      if (f.category !== mainCat) return false;
      const rd = _effDateV49(f).slice(0, 10);
      if (yrSel && yrSel !== 'ALL' && !rd.startsWith(yrSel)) return false;
      if (monSel && monSel !== 'ALL' && !rd.startsWith(monSel)) return false;
      if (triRaw && triRaw !== 'ALL') {
        const triFile = typeof global.classificarTrimestreSGQV53 === 'function'
          ? global.classificarTrimestreSGQV53(rd)
          : (typeof global.classificarTrimestreSGQ === 'function' ? global.classificarTrimestreSGQ(rd) : '');
        if (triFile !== triRaw) return false;
      }
      return true;
    });

    if (!matched.length) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast(`⚠️ Nenhum arquivo de ${key === 'AVISOS' ? 'Avisos' : 'Meteoromarinha'} encontrado nesta pasta.`);
      return false;
    }

    const mst = compMultiStateV49[key];
    const st = activeCompStateV48[key];
    mst.selectedMonths = new Set();
    mst.selectedDays = new Set();
    mst.selectedFileIds = new Set();
    if (monSel && monSel !== 'ALL') {
      mst.selectedMonths.add(monSel.slice(0, 7));
    } else {
      const mSet = new Set(matched.map(f => _effDateV49(f).slice(0, 7)).filter(ym => /^\d{4}-\d{2}$/.test(ym)));
      mst.selectedMonths = mSet;
    }
    const pkg = coletarPacoteAutoComparacaoV66(key, {
      months: mst.selectedMonths,
      days: mst.selectedDays,
      fileIds: mst.selectedFileIds,
      filesOverride: files
    });
    if (pkg.months.length) {
      const firstYm = [...pkg.months].sort().reverse()[0];
      st.period = firstYm;
      const perInp = document.getElementById(key === 'METEOROMARINHA' ? 'secMeteoroPeriod' : 'secAvisosPeriod');
      if (perInp) perInp.value = firstYm;
    }
    st.selectedIds = new Set([...pkg.mainFiles, ...pkg.contextMetFiles].map(f => f.id));
    st.shipIds = new Set(pkg.shipFiles.map(f => f.id));
    st.detIds = new Set(pkg.detFiles.map(f => f.id));

    if (typeof global.trocarSubAbaSecao === 'function') global.trocarSubAbaSecao(key === 'METEOROMARINHA' ? 'meteoro' : 'avisos');
    renderizarSeletorArquivosCompV48(key);
    return await executarLoteComparacaoColabV49(key);
  }

  // Exportações globais v48.0
  global.SMM_GRAD_EXTENSO_MB_V48 = SMM_GRAD_EXTENSO_MB_V48;
  global.obterChaveDismissedAlertV48 = obterChaveDismissedAlertV48;
  global.alertaFoiVerificadoV48 = alertaFoiVerificadoV48;
  global.marcarAlertaVerificadoV48 = marcarAlertaVerificadoV48;
  global.ehAcaoDaPropriaContaLogadaV48 = ehAcaoDaPropriaContaLogadaV48;
  global.agruparAlertasSecaoV48 = agruparAlertasSecaoV48;

  global.obterConfigAutoridadeDocsV48 = obterConfigAutoridadeDocsV48;
  global.salvarConfigAutoridadeDocsV48 = salvarConfigAutoridadeDocsV48;
  global.formatarPostoExtensoReqV48 = formatarPostoExtensoReqV48;
  global.formatarDataNavalReqV48 = formatarDataNavalReqV48;
  global.formatarPeriodosFeriasReqV48 = formatarPeriodosFeriasReqV48;
  global.montarModeloDadosReqFeriasV48 = montarModeloDadosReqFeriasV48;
  global.atualizarPreviaReqFeriasV48 = atualizarPreviaReqFeriasV48;
  global.abrirModalReqFeriasV48 = abrirModalReqFeriasV48;
  global.gerarBlobOdtReqFeriasV48 = gerarBlobOdtReqFeriasV48;
  global.baixarOdtReqFeriasV48 = baixarOdtReqFeriasV48;
  global.imprimirReqFeriasV48 = imprimirReqFeriasV48;
  global.copiarSigadReqFeriasV48 = copiarSigadReqFeriasV48;

  global.obterUltimoMetarSpeciSitrepV48 = obterUltimoMetarSpeciSitrepV48;
  global.atualizarMetarParaSitrepV48 = atualizarMetarParaSitrepV48;
  global.verificarDiaTfmV48 = verificarDiaTfmV48;
  global.montarTextoSitrepElaboradoV48 = montarTextoSitrepElaboradoV48;
  global.renderizarCanvasSitrepBrasaoV48 = renderizarCanvasSitrepBrasaoV48;
  global.copiarOuBaixarCartaoSitrepPngV48 = copiarOuBaixarCartaoSitrepPngV48;

  global.abrirPastaExplorerV48 = abrirPastaExplorerV48;
  global.subirNivelExplorerV48 = subirNivelExplorerV48;
  global.renderizarExplorerBreadcrumbV48 = renderizarExplorerBreadcrumbV48;
  global.excluirArquivosSelecionadosV48 = excluirArquivosSelecionadosV48;
  global.excluirPastaAtualArquivosV48 = excluirPastaAtualArquivosV48;
  global.abrirModalLimparAcervoV48 = abrirModalLimparAcervoV48;
  global.confirmarLimparTodoAcervoV48 = confirmarLimparTodoAcervoV48;

  global.selecionarPeriodoCompV48 = selecionarPeriodoCompV48;
  global.calcularParesMeteoroV48 = calcularParesMeteoroV48;
  global.alternarArquivoCompV48 = alternarArquivoCompV48;
  global.trocarSubAbaResultadoCompV48 = trocarSubAbaResultadoCompV48;
  global.renderizarSeletorArquivosCompV48 = renderizarSeletorArquivosCompV48;
  global.executarCompAvisosV48 = executarCompAvisosV48;
  global.executarCompMeteoroV48 = executarCompMeteoroV48;

  global.reordenarPessoasPorDragV48 = reordenarPessoasPorDragV48;
  global.instalarDragDropOrdemMilitaresV48 = instalarDragDropOrdemMilitaresV48;
  global.propagarAlteracoesMilitarSistemaV48 = propagarAlteracoesMilitarSistemaV48;

  global.ehArquivoModeloOuTesteV49 = ehArquivoModeloOuTesteV49;
  global.chaveDedupArquivoV49 = chaveDedupArquivoV49;
  global.obterStatusComparacaoMesV49 = obterStatusComparacaoMesV49;
  global.fecharDropdownsV49 = fecharDropdownsV49;
  global.alternarDropdownMenuV49 = alternarDropdownMenuV49;
  global.alternarSidebarArquivosV49 = alternarSidebarArquivosV49;
  global.definirModoArvoreArquivosV49 = definirModoArvoreArquivosV49;
  global.alternarMostrarModelosArquivosV49 = alternarMostrarModelosArquivosV49;
  global.selecionarItemArvoreArquivosV49 = selecionarItemArvoreArquivosV49;
  global.renderizarArvoreArquivosV49 = renderizarArvoreArquivosV49;
  global.deduplicarAcervoArquivosNuvemV49 = deduplicarAcervoArquivosNuvemV49;
  global.instalarCaixaAltaFichasV49 = instalarCaixaAltaFichasV49;
  global.ehCampoEmailFichaV49 = ehCampoEmailFichaV49;
  global.aplicarCaixaTextoFichaV49 = aplicarCaixaTextoFichaV49;
  global.alternarSidebarAtendimentoV49 = alternarSidebarAtendimentoV49;
  global.alternarDrawerAtendimentoV49 = alternarDrawerAtendimentoV49;
  global.selecionarAnoArvoreAtendimentoV49 = selecionarAnoArvoreAtendimentoV49;
  global.selecionarItemArvoreAtendimentoV49 = selecionarItemArvoreAtendimentoV49;
  global.renderizarArvoreAtendimentoV49 = renderizarArvoreAtendimentoV49;
  global.calcularHashPastaCompV49 = calcularHashPastaCompV49;
  global.coletarPacoteAutoComparacaoV66 = coletarPacoteAutoComparacaoV66;
  global.compararPastaAtualArquivosV66 = compararPastaAtualArquivosV66;
  global.alternarDiaModalCompV66 = alternarDiaModalCompV66;
  global.alternarExpandirDiaModalCompV66 = alternarExpandirDiaModalCompV66;
  global.compMultiStateV49 = compMultiStateV49;
  global.invalidarHashPastaCompV49 = invalidarHashPastaCompV49;
  global.sincronizarHashBackfillPastaCompV49 = sincronizarHashBackfillPastaCompV49;
  global.salvarHashPastaCompV49 = salvarHashPastaCompV49;
  global.obterInfoCachePastaCompV49 = obterInfoCachePastaCompV49;
  global.abrirModalSelecaoLivreCompV49 = abrirModalSelecaoLivreCompV49;
  global.alternarAnoModalCompV49 = alternarAnoModalCompV49;
  global.alternarMesModalCompV49 = alternarMesModalCompV49;
  global.alternarExpandirMesModalCompV49 = alternarExpandirMesModalCompV49;
  global.alternarArquivoModalCompV49 = alternarArquivoModalCompV49;
  global.confirmarSelecaoLivreCompV49 = confirmarSelecaoLivreCompV49;
  global.alternarOpcaoFastModeCompV49 = alternarOpcaoFastModeCompV49;
  global.executarLoteComparacaoColabV49 = executarLoteComparacaoColabV49;
  global.obterResumoUltimaComparacaoV496 = obterResumoUltimaComparacaoV496;
  global.abrirMesComparadoDiretoV496 = abrirMesComparadoDiretoV496;
  global.alternarChipsComparadosV496 = alternarChipsComparadosV496;
  global.renderizarSubAbaGraficosCompV50 = renderizarSubAbaGraficosCompV50;
  global.atualizarSubAbaGraficosSeAbertaV50 = atualizarSubAbaGraficosSeAbertaV50;
  global.renderizarSubAbaAuditoriaCompV50 = renderizarSubAbaAuditoriaCompV50;
  global.alternarEscopoAuditLocalCompV50 = alternarEscopoAuditLocalCompV50;
})(typeof window !== 'undefined' ? window : globalThis);
