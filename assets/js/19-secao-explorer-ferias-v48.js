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
    AVISOS: { period: '', selectedIds: new Set(), shipIds: new Set(), detIds: new Set(), activeTab: 'tabela', running: false, pct: 0, log: '' },
    METEOROMARINHA: { period: '', selectedIds: new Set(), shipIds: new Set(), detIds: new Set(), activeTab: 'tabela', running: false, pct: 0, log: '' }
  };

  function getEscV48() {
    return global.escapeHtml || (s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
  }

  function getSecDataV48() {
    if (typeof global.getSectionDataV45 === 'function') return global.getSectionDataV45();
    return global.sectionData || { files: [], runs: [] };
  }

  function getAdestDataV48() {
    if (typeof global.getAdestDataV46 === 'function') return global.getAdestDataV46();
    return global.adestData || { people: [] };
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
    return out;
  }

  function alertaFoiVerificadoV48(alertSig) {
    if (!alertSig) return false;
    const map = obterChaveDismissedAlertV48();
    const val = map[String(alertSig)];
    if (!val) return false;
    // Se gravado com timestamp e houver atualização posterior explicitada, ou boolean true:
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
    const curEmail = String(global.smmAuthSession?.email || '').trim().toLowerCase();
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

    box.innerHTML = crumbs.join('');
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
    [global.__secSelectedFileIds, global.secFilesSelectedIdsV45].forEach(selSet => {
      if (selSet instanceof Set) idsSet.forEach(id => selSet.delete(id));
    });
    for (const f of list) {
      if ((f.docKey || f.storagePath) && typeof global.excluirArquivoStorageOuLegadoSMM === 'function') {
        await global.excluirArquivoStorageOuLegadoSMM(f.docKey, f.storagePath || '').catch(() => {});
      }
    }
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem().catch(() => {});
    if (typeof global.renderizarWorkspaceSecao === 'function') global.renderizarWorkspaceSecao();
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

  function selecionarItemArvoreArquivosV49(cat = 'ALL', subKey = 'ALL', mode = 'mes') {
    const cSel = document.getElementById('secFilterCat');
    const mSel = document.getElementById('secFilterMonth');
    const tSel = document.getElementById('secFilterTri');
    if (cSel) cSel.value = cat || 'ALL';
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

    const catsMeta = [
      ['ALL', '🗄️ Todos os arquivos'],
      ['avisos', '⚠️ Avisos'],
      ['meteoromarinha', '🌊 Meteoromarinha'],
      ['ship', '🚢 Navios / SHIP'],
      ['detalhe', '📋 Detalhes de Serviço'],
      ['carta_sinotica', '🗺️ Cartas Sinóticas'],
      ['drive_lote', '📊 Rodadas Consolidadas']
    ];

    const html = catsMeta.map(([catKey, catLbl]) => {
      const catItems = catKey === 'ALL' ? byYear : byYear.filter(u => u.category === catKey);
      const isActiveCat = fCat === catKey;
      let subHtml = '';

      if (isActiveCat && catItems.length) {
        if (secFilesTreeModeV49 === 'tri') {
          const triList = ['1º TRI', '2º TRI', '3º TRI', '4º TRI'];
          const triCounts = { '1º TRI': 0, '2º TRI': 0, '3º TRI': 0, '4º TRI': 0 };
          catItems.forEach(u => { if (triCounts[u.tri] !== undefined) triCounts[u.tri]++; });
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
              return `<button type="button" class="smm-tree-sub-btn ${fMes === ym ? 'is-active' : ''}" onclick="selecionarItemArvoreArquivosV49('${esc(catKey)}','${esc(ym)}','mes')">
                <span style="display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;text-overflow:ellipsis;">${dotHtml}<span>${esc(lbl)}</span></span>
                <span class="smm-tree-count">${mMap[ym]}</span>
              </button>`;
            }).join('')}
          </div>`;
        }
      }

      return `<div class="smm-tree-cat-group">
        <button type="button" class="smm-tree-cat-btn ${isActiveCat ? 'is-active' : ''}" onclick="selecionarItemArvoreArquivosV49('${esc(catKey)}','ALL','${esc(secFilesTreeModeV49)}')">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(catLbl)}</span>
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
     5. COMP. AVISOS & COMP. METEOROMARINHA (1-CLIQUE, D-1 12H/D-2 12H, LOADING & AUDITORIA)
     -------------------------------------------------------------------------- */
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

    const mainList = files.filter(f => f && f.category === mainCat && !f.isTemplate && (!st.period || String(f.refDate || '').startsWith(st.period)));
    let contextMet = [];
    if (key === 'METEOROMARINHA' && /^\d{4}-\d{2}$/.test(st.period)) {
      const [yy, mm] = st.period.split('-').map(n => parseInt(n, 10));
      const dtPrev1 = new Date(Date.UTC(yy, mm - 1, 0)).toISOString().slice(0, 10);
      const dtPrev2 = new Date(Date.UTC(yy, mm - 1, -1)).toISOString().slice(0, 10);
      contextMet = files.filter(f => f && f.category === 'meteoromarinha' && !f.isTemplate && (f.refDate === dtPrev1 || f.refDate === dtPrev2));
    }
    const shipList = files.filter(f => f && f.category === 'ship' && (!st.period || String(f.refDate || '').startsWith(st.period)));
    const detList = files.filter(f => f && f.category === 'detalhe' && (!st.period || String(f.refDate || '').startsWith(st.period)));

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
      const dt = String(f.refDate || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
      const is00z = /00z|0000|M\d{6}00/i.test(String(f.fileName || '') + ' ' + String(f.detectedMeta || ''));
      const prev = byDate12.get(dt);
      if (!prev || (!is00z && /00z|0000|M\d{6}00/i.test(prev.fileName))) byDate12.set(dt, f);
    });
    const daysInMonth = Array.from(new Set(metFiles.filter(f => !periodo || String(f.refDate || '').startsWith(periodo)).map(f => String(f.refDate || '').slice(0, 10)))).sort();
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

  function trocarSubAbaResultadoCompV48(tipo, subTab) {
    const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    activeCompStateV48[key].activeTab = subTab;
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
      if (auditEl) {
        const rows = (getSecDataV48().auditItems || []).filter(it => String(it.modulo || it.tipo || '').toUpperCase().includes(key === 'METEOROMARINHA' ? 'METEOR' : 'AVISO') || key === 'AVISOS' && !String(it.modulo || '').toUpperCase().includes('METEOR'));
        const esc = getEscV48();
        auditEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <strong style="font-size:0.84rem;color:var(--accent);">🔎 Auditoria Integrada (${key === 'METEOROMARINHA' ? 'Meteoromarinha' : 'Avisos'}) — ${rows.length} registro(s)</strong>
            <button type="button" class="btn btn-xs btn-primary" onclick="trocarSubAbaSecao('auditoria')">Abrir Auditoria Completa</button>
          </div>
          <div style="max-height:46vh;overflow:auto;border:1px solid var(--border);border-radius:8px;">
            <table class="data-table"><thead><tr><th>Data / Nº</th><th>Área / Prazo</th><th>Diagnóstico</th><th>Status</th></tr></thead>
            <tbody>${rows.slice(0, 120).map(r => `<tr><td class="mono">${esc(r.data || r.numAviso || r.periodo || '—')}</td><td>${esc(r.area || r.prazo || '—')}</td><td>${esc(r.diagnostico || r.parametro || '—')}</td><td><span class="badge ${String(r.status || '').includes('INC') ? 'badge-danger' : 'badge-info'}">${esc(r.status || 'INCORRETO')}</span></td></tr>`).join('') || '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:14px;">Nenhum item de auditoria pendente neste módulo.</td></tr>'}</tbody></table>
          </div>`;
      }
    }
    if (subTab === 'graficos' && graphEl) {
      const runs = (getSecDataV48().runs || []).filter(r => r.tipo === key && (!activeCompStateV48[key].period || r.periodo === activeCompStateV48[key].period));
      const latest = runs[0] || {};
      const stats = latest.stats || {};
      const esc = getEscV48();
      const tot = (stats.corretos || 0) + (stats.parciais || 0) + (stats.incorretos || 0);
      const pctOk = tot ? Math.round(((stats.corretos || 0) * 100) / tot) : 0;
      graphEl.innerHTML = `
        <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <strong style="font-size:0.86rem;color:var(--accent);">📊 Gráfico de Desempenho da Comparação (${esc(latest.periodo || activeCompStateV48[key].period || 'Atual')})</strong>
            <button type="button" class="btn btn-xs btn-info" onclick="trocarSubAbaSecao('graficos')">Ver Gráficos SGQ Anuais</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:10px;">
            <div class="stat-pill"><strong>${pctOk}%</strong><span>Taxa de Acerto</span></div>
            <div class="stat-pill"><strong>${stats.corretos || 0}</strong><span>Corretos</span></div>
            <div class="stat-pill"><strong>${stats.parciais || 0}</strong><span>Parciais / Atraso</span></div>
            <div class="stat-pill"><strong>${stats.incorretos || 0}</strong><span>Incorretos</span></div>
          </div>
          <div style="height:22px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;display:flex;">
            <div style="width:${pctOk}%;background:#10b981;" title="Corretos ${pctOk}%"></div>
            <div style="width:${tot ? Math.round(((stats.parciais || 0) * 100) / tot) : 0}%;background:#f59e0b;"></div>
            <div style="width:${tot ? Math.round(((stats.incorretos || 0) * 100) / tot) : 0}%;background:#ef4444;"></div>
          </div>
        </div>`;
    }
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
    if (!st.period && meses.length) {
      selecionarPeriodoCompV48(key, meses[0]);
      return;
    }

    const files = Array.isArray(getSecDataV48().files) ? getSecDataV48().files : [];
    const mainCat = key === 'METEOROMARINHA' ? 'meteoromarinha' : 'avisos';
    const mainFiles = files.filter(f => f && f.category === mainCat && !f.isTemplate && (!st.period || String(f.refDate || '').startsWith(st.period)));
    const shipFiles = files.filter(f => f && f.category === 'ship' && (!st.period || String(f.refDate || '').startsWith(st.period)));
    const detFiles = files.filter(f => f && f.category === 'detalhe' && (!st.period || String(f.refDate || '').startsWith(st.period)));
    const pares = key === 'METEOROMARINHA' ? calcularParesMeteoroV48(st.period, files) : [];
    const pref = key === 'METEOROMARINHA' ? 'meteoro' : 'avisos';

    const renderChkList = (arr, setObj, groupName) => arr.slice(0, 80).map(f => `
      <label class="smm-comp-chk-row">
        <input type="checkbox" ${setObj.has(f.id) ? 'checked' : ''} onchange="alternarArquivoCompV48('${key}','${groupName}','${esc(f.id)}',this.checked)" />
        <span class="mono" style="font-size:0.68rem;color:var(--text-muted);">${esc((f.refDate || '').slice(5, 10))}</span>
        <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(f.fileName || '')}</span>
      </label>`).join('') || '<div style="font-size:0.72rem;color:var(--text-muted);padding:6px;">Nenhum arquivo neste período.</div>';

    host.innerHTML = `
      <div class="smm-comp-workspace-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <strong style="font-size:0.84rem;color:var(--accent);">${key === 'METEOROMARINHA' ? '🌊 Seleção 1-Clique — Comp. Meteoromarinha (24h D-1 12h + 48h D-2 12h)' : '⚠️ Seleção 1-Clique — Comp. Avisos de Mau Tempo'}</strong>
          <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" ${st.running ? 'disabled' : ''} onclick="${key === 'METEOROMARINHA' ? 'executarCompMeteoroV48()' : 'executarCompAvisosV48()'}">
            ${st.running ? '⏳ Comparando...' : '▶️ Comparar Selecionados'}
          </button>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
          <span style="font-size:0.72rem;font-weight:800;color:var(--text-muted);">Períodos (1 clique):</span>
          ${meses.slice(0, 12).map(m => `<button type="button" class="files-year-btn ${st.period === m ? 'active' : ''}" onclick="selecionarPeriodoCompV48('${key}','${esc(m)}')">${esc(m.split('-').reverse().join('/'))}</button>`).join('') || '<span class="badge badge-muted">Sem arquivos</span>'}
        </div>
        ${key === 'METEOROMARINHA' && pares.length ? `<div style="font-size:0.72rem;color:#7dd3fc;background:rgba(14,165,233,0.12);border:1px solid rgba(56,189,248,0.3);border-radius:7px;padding:6px 9px;margin-bottom:8px;">📅 Regra 24h/48h detectada em ${pares.length} dia(s): ex. Dia <b>${esc(pares[0].dtAlvo)}</b> usa 12h de <b>${esc(pares[0].d1Iso)}</b> (24h: ${pares[0].file24h ? '✓' : 'faltando'}) e 12h de <b>${esc(pares[0].d2Iso)}</b> (48h: ${pares[0].file48h ? '✓' : 'faltando'}).</div>` : ''}
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;">
          <div class="smm-comp-col"><div class="smm-comp-col-h">${key === 'METEOROMARINHA' ? '🌊 Boletins Meteo' : '⚠️ Avisos'} (${st.selectedIds.size}/${mainFiles.length})</div><div class="smm-comp-col-list">${renderChkList(mainFiles, st.selectedIds, 'main')}</div></div>
          <div class="smm-comp-col"><div class="smm-comp-col-h">🚢 Navios / SHIP (${st.shipIds.size}/${shipFiles.length})</div><div class="smm-comp-col-list">${renderChkList(shipFiles, st.shipIds, 'ship')}</div></div>
          <div class="smm-comp-col"><div class="smm-comp-col-h">📋 Detalhe Serviço (${st.detIds.size}/${detFiles.length})</div><div class="smm-comp-col-list">${renderChkList(detFiles, st.detIds, 'detalhe')}</div></div>
        </div>
        <div id="sec${pref}CompLoadingV48" class="smm-comp-loading-bar" style="display:${st.running || st.log ? 'block' : 'none'};margin-top:8px;">
          <div style="display:flex;justify-content:space-between;font-size:0.74rem;font-weight:700;margin-bottom:4px;"><span>${esc(st.log || 'Processando...')}</span><span>${st.pct}%</span></div>
          <div style="height:8px;background:rgba(255,255,255,0.1);border-radius:999px;overflow:hidden;"><div style="height:100%;width:${st.pct}%;background:linear-gradient(90deg,#0284c7,#10b981);transition:width 0.25s;"></div></div>
        </div>
        <div style="display:flex;gap:6px;margin-top:10px;border-top:1px solid var(--border);padding-top:8px;">
          <button type="button" class="pill-btn ${st.activeTab === 'tabela' ? 'active' : ''}" onclick="trocarSubAbaResultadoCompV48('${key}','tabela')">📋 Tabela &amp; Diagnóstico</button>
          <button type="button" class="pill-btn ${st.activeTab === 'graficos' ? 'active' : ''}" onclick="trocarSubAbaResultadoCompV48('${key}','graficos')">📊 Gráficos</button>
          <button type="button" class="pill-btn ${st.activeTab === 'auditoria' ? 'active' : ''}" onclick="trocarSubAbaResultadoCompV48('${key}','auditoria')">🔎 Auditoria</button>
        </div>
      </div>
      <div id="secCompGraphHost_${pref}_V48" style="display:${st.activeTab === 'graficos' ? 'block' : 'none'};margin-top:8px;"></div>
      <div id="secCompAuditHost_${pref}_V48" style="display:${st.activeTab === 'auditoria' ? 'block' : 'none'};margin-top:8px;"></div>`;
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
      p.secProfile.updatedByEmail = global.smmAuthSession?.email || p.secProfile.updatedByEmail || '';
      p.secProfile.source = 'pc_logado';
    }
    if (typeof global.renderizarPainelAdestSecao === 'function') global.renderizarPainelAdestSecao();
    if (typeof global.renderizarPainelSitrepSecao === 'function') global.renderizarPainelSitrepSecao();
    if (typeof global.renderizarPainelAdestramento === 'function') global.renderizarPainelAdestramento();
    if (typeof global.renderizarOsPreview === 'function') global.renderizarOsPreview();
    return true;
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
})(typeof window !== 'undefined' ? window : globalThis);
