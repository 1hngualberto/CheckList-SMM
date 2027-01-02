// =============================================================================
// MÓDULO 14 (v43.2): PRÉ-VOO DOS 3 ARQUIVOS OBRIGATÓRIOS, LEITOR DE DETALHE DE
// SERVIÇO (PDF IMAGEM/TEXTO/OCR/IA + CONFERÊNCIA), PADRONIZAÇÃO DE PREVISORES
// (CT NERIS, ETC.), RECIBO DA RODADA E AUTO-RECUPERAÇÃO DA NUVEM
// =============================================================================

let smmAutoRecoveryChecked = false;
let smmActiveDetalheModalPeriod = '';

// -----------------------------------------------------------------------------
// 1.1 PADRONIZAÇÃO DE PREVISORES, DETECÇÃO DE LIXO (CTERES) & LIMPEZA DE RODADAS
// -----------------------------------------------------------------------------
const SMM_PREVISOR_CANONICAL_ENTRIES = {
  'NERIS': 'CT NERIS',
  'CT NERIS': 'CT NERIS',
  'CT T NERIS': 'CT NERIS',
  'NERES': 'CT NERIS',
  'CT NERES': 'CT NERIS',
  'CT T NERES': 'CT NERIS',
  'ROMAO': 'CT ROMÃO',
  'CT ROMAO': 'CT ROMÃO',
  'CT T ROMAO': 'CT ROMÃO',
  'FELLIPE ROMAO': 'CT ROMÃO',
  'FELLIPE ROMAO SOUSA CORREIA': 'CT ROMÃO',
  'DUMAS': '1T DUMAS',
  '1T DUMAS': '1T DUMAS',
  '1T T DUMAS': '1T DUMAS',
  '1OT DUMAS': '1T DUMAS',
  'BRUNO PIRES DUMAS': '1T DUMAS',
  'MYLENA': 'CT MYLENA',
  'MYLENA VIEIRA': 'CT MYLENA',
  'MYLENA VIEIRA SILVA': 'CT MYLENA',
  'CT MYLENA': 'CT MYLENA',
  'CT MYLENA VIEIRA': 'CT MYLENA',
  'CT T MYLENA VIEIRA': 'CT MYLENA',
  'CT T MYLENA': 'CT MYLENA',
  'RAFAEL PEREIRA': 'CT RAFAEL PEREIRA',
  'RAFAEL FERNANDES PEREIRA': 'CT RAFAEL PEREIRA',
  'CT RAFAEL PEREIRA': 'CT RAFAEL PEREIRA',
  'CT T RAFAEL PEREIRA': 'CT RAFAEL PEREIRA',
  'RENATA GONZALES': 'CT RENATA GONZALES',
  'RENATA GONZALES DA SILVA': 'CT RENATA GONZALES',
  'CT RENATA GONZALES': 'CT RENATA GONZALES',
  'CT T RENATA GONZALES': 'CT RENATA GONZALES',
  'PEDROSO': 'CT PEDROSO',
  'CT PEDROSO': 'CT PEDROSO',
  'CT T PEDROSO': 'CT PEDROSO',
  'CHRISTIAN LIMA': 'CT CHRISTIAN LIMA',
  'CT CHRISTIAN LIMA': 'CT CHRISTIAN LIMA',
  'CT T CHRISTIAN LIMA': 'CT CHRISTIAN LIMA',
  'BRUNNA PENNA': '1T BRUNNA PENNA',
  '1T BRUNNA PENNA': '1T BRUNNA PENNA',
  '1T T BRUNNA PENNA': '1T BRUNNA PENNA',
  'EDUARDA VANZAN': '2T EDUARDA VANZAN',
  '2T EDUARDA VANZAN': '2T EDUARDA VANZAN',
  '2T AA EDUARDA VANZAN': '2T EDUARDA VANZAN',
  'MATHEUS FRANCISCO PEREIRA': 'GM FRANCISCO',
  'MATHEUS FRANCISCO': 'GM FRANCISCO',
  'GM FRANCISCO': 'GM FRANCISCO',
  '2T FRANCISCO': '2T FRANCISCO',
  // Oficiais adicionais dos notebooks Colab oficiais
  'CESAR': 'CT CESAR',
  'CT CESAR': 'CT CESAR',
  'CRISTIAN': 'CT CHRISTIAN LIMA',
  'CRISTIAN LIMA': 'CT CHRISTIAN LIMA',
  'CHRISTIAN': 'CT CHRISTIAN LIMA',
  'GONZALES': 'CT RENATA GONZALES',
  'RENATA': 'CT RENATA GONZALES',
  'VIEIRA': 'CT MYLENA',
  'PENNA': '1T BRUNNA PENNA',
  'BRUNNA': '1T BRUNNA PENNA',
  'VANZAN': '2T EDUARDA VANZAN',
  'EDUARDA': '2T EDUARDA VANZAN',
  'IZANA': '1T IZANA',
  '1T IZANA': '1T IZANA',
  '1T T IZANA': '1T IZANA',
  'RAFAEL': 'CT RAFAEL PEREIRA',
  'PEREIRA': 'CT RAFAEL PEREIRA'
};

const SMM_ANALISTA_CANONICAL_ENTRIES = [
  ['LETICIA MAURITY', 'SG LETÍCIA MAURITY'],
  ['MAURITY', 'SG LETÍCIA MAURITY'],
  ['LETICIA LIMA', 'SG LETÍCIA LIMA'],
  ['LETICIA IZABEL', 'SG LETÍCIA LIMA'],
  ['LETICIA', 'SG LETÍCIA LIMA'],
  ['RAIANA MARQUES', 'SG RAIANA MARQUES'],
  ['RAIANA', 'SG RAIANA MARQUES'],
  ['SAO MARTINHO', 'SG SÃO MARTINHO'],
  ['MARTINHO', 'SG SÃO MARTINHO'],
  ['CESAR AUGUSTO', 'SG CÉSAR'],
  ['CESAR', 'SG CÉSAR'],
  ['SARDI', 'SG SARDI'],
  ['SADY', 'SG SARDI'],
  ['AGHATA', 'CB ÁGATHA'],
  ['AGATHA', 'CB ÁGATHA'],
  ['NICOLAS', 'CB NICOLAS'],
  ['GUALBERTO', 'SG GUALBERTO'],
  ['CARVALHO', 'SG CARVALHO'],
  ['COELHO', 'SG COELHO'],
  ['ANTUNES', 'SG ANTUNES'],
  ['MARIANA', 'SG MARIANA'],
  ['MARTINS', 'SG MARTINS'],
  ['JONEI', 'SG JONEI'],
  ['JONE', 'SG JONEI'],
  ['MACEDO', 'SG MACEDO'],
  ['JULIANA', 'SG JULIANA'],
  ['ANABEL', 'SG ANABEL'],
  ['MALTEZ', 'SG MALTEZ'],
  ['CRISTINA', 'SG CRISTINA'],
  ['ROSILENE', 'SG ROSILENE'],
  ['TATYANE', 'SG TATYANE'],
  ['CUNHA', 'SG CUNHA'],
  ['MOTTA', 'SG MOTTA'],
  ['MATEUS', 'SG MATEUS'],
  ['MAIA', 'SG MAIA']
];

const SMM_LIXO_PREVISOR_TOKENS = new Set([
  'CTERES', 'CTR', 'CTER', 'CARACTERES', 'FORECASTER', 'SECTOR', 'DIRECTION',
  'AVISO', 'AVISOS', 'MARINHA', 'HIDROGRAFIA', 'PREVISAO', 'VENTO', 'VALIDO',
  'METAREA', 'CANCELAMENTO', 'CANCELA', 'SUBSTITUI', 'TEMPO', 'OBSERVACAO',
  'RESSACA', 'TEMPESTADE', 'NEVOEIRO', 'CENTRO', 'SERVICO', 'SUPERINTENDENCIA'
]);

function _normPrevisorKeySMM(s) {
  return String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[º°]/g, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function _limparPostoSemQuadroSMM(rankRaw) {
  let r = String(rankRaw || '').trim()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
  r = r.replace(/^1[º°O]?\s*T(?:EN)?$/i, '1T')
    .replace(/^2[º°O]?\s*T(?:EN)?$/i, '2T')
    .replace(/^3[º°O]?\s*SG$/i, '3ºSG')
    .replace(/^2[º°O]?\s*SG$/i, '2ºSG')
    .replace(/^1[º°O]?\s*SG$/i, '1ºSG');
  return r;
}

function ehLixoPrevisorSMM(raw) {
  const s = String(raw || '').trim();
  if (!s || s === '—' || s === '-') return false;
  const k = _normPrevisorKeySMM(s);
  if (!k || k.length < 2) return true;
  if (SMM_LIXO_PREVISOR_TOKENS.has(k)) return true;
  // Detecta fragmentos recortados sem espaço após CT (ex.: CTERES de CARACTERES)
  if (/^CT[A-Z]{2,}$/.test(k) && !/^CT\s/.test(String(raw || '').trim().toUpperCase())) return true;
  const words = k.split(' ');
  if (words.some(w => /^(CARACTERES|FORECASTER|DIRECTION|METAREA|CANCELAMENTO|SUPERINTENDENCIA|HIDROGRAFIA)$/.test(w))) {
    return true;
  }
  return false;
}

function _buscarPrevisorNoEfetivoSMM(normKey) {
  if (!normKey || typeof adestData === 'undefined' || !Array.isArray(adestData?.people)) return '';
  for (let i = 0; i < adestData.people.length; i++) {
    const p = adestData.people[i];
    if (!p) continue;
    const rankClean = _limparPostoSemQuadroSMM(p.rank || '');
    const guerra = String(p.nomeGuerra || '').trim().toUpperCase();
    const full = String(p.fullName || '').trim().toUpperCase();
    if (!guerra && !full) continue;
    const candKeys = [
      _normPrevisorKeySMM(`${rankClean} ${guerra}`),
      _normPrevisorKeySMM(guerra),
      _normPrevisorKeySMM(full),
      _normPrevisorKeySMM(`${rankClean} ${full}`)
    ].filter(Boolean);
    if (candKeys.includes(normKey)) {
      const label = [rankClean, guerra || full.split(' ')[0]].filter(Boolean).join(' ').trim();
      if (label) return label;
    }
  }
  return '';
}

function _padronizarUmaPartePrevisorSMM(rawPart, opts = {}) {
  const s = String(rawPart || '').trim();
  if (!s || s === '—' || s === '-') return '—';
  if (ehLixoPrevisorSMM(s)) {
    return opts.fallbackDetalhe ? padronizarNomePrevisorSMM(opts.fallbackDetalhe, {}) : '—';
  }

  const normKey = _normPrevisorKeySMM(s);
  if (!normKey) return '—';

  // 1) Dicionário editável do usuário (sectionData.previsorAliases)
  const aliases = (typeof sectionData !== 'undefined' && sectionData?.previsorAliases && typeof sectionData.previsorAliases === 'object')
    ? sectionData.previsorAliases : {};
  if (aliases[normKey]) return String(aliases[normKey]).trim().toUpperCase();
  const rawUpper = s.toUpperCase().replace(/\s+/g, ' ').trim();
  if (aliases[rawUpper]) return String(aliases[rawUpper]).trim().toUpperCase();

  // 2) Efetivo cadastrado (adestData.people)
  const fromEfetivo = _buscarPrevisorNoEfetivoSMM(normKey);
  if (fromEfetivo) return fromEfetivo;

  // 3) Mapa canônico oficial CH-12.2
  if (SMM_PREVISOR_CANONICAL_ENTRIES[normKey]) {
    return SMM_PREVISOR_CANONICAL_ENTRIES[normKey];
  }

  // 4) Limpeza padrão: corrige confusão OCR IT->1T, remove quadro entre ()/[] e normaliza 1ºT->1T
  let clean = s
    .replace(/^\s*IT\s*(?=[\(\[])/i, '1T ')
    .replace(/[\(\[]\s*[A-Za-z0-9\-]{1,8}\s*[\)\]]?/g, ' ')
    .replace(/^\s*(1|2)[º°o]?\s*T(?:EN)?\b/i, (_, n) => `${n}T`)
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();

  const cleanKey = _normPrevisorKeySMM(clean);
  if (SMM_PREVISOR_CANONICAL_ENTRIES[cleanKey]) return SMM_PREVISOR_CANONICAL_ENTRIES[cleanKey];
  return clean || '—';
}

function padronizarNomePrevisorSMM(raw, opts = {}) {
  const txt = String(raw || '').trim();
  if (!txt || txt === '—' || txt === '-') {
    return opts.fallbackDetalhe ? padronizarNomePrevisorSMM(opts.fallbackDetalhe, {}) : '—';
  }
  if (txt.includes('/')) {
    const parts = txt.split('/').map(p => _padronizarUmaPartePrevisorSMM(p, opts)).filter(p => p && p !== '—');
    const uniq = Array.from(new Set(parts));
    if (uniq.length) return uniq.join(' / ');
    return opts.fallbackDetalhe ? padronizarNomePrevisorSMM(opts.fallbackDetalhe, {}) : '—';
  }
  return _padronizarUmaPartePrevisorSMM(txt, opts);
}

function padronizarNomeAnalistaSMM(raw) {
  const s = String(raw || '').trim();
  if (!s || s === '—' || s === '-') return '—';
  const cleaned = s
    .replace(/\((?:S|O)\)/gi, '')
    .replace(/[*#]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
  if (!cleaned) return '—';
  // Preserva posto/especialidade completo vindo do PDF oficial do Detalhe (ex.: 2ºSG-HN MAIA, 3ºSG-ME LETÍCIA MAURITY)
  if (/^(?:SO|[123][º°]SG|CB|MN)-[A-Z]{2}\s+/.test(cleaned)) {
    return cleaned.replace(/\bSADY\b/g, 'SARDI');
  }
  const norm = cleaned
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  if (typeof SMM_ANALISTA_CANONICAL_ENTRIES !== 'undefined') {
    for (let i = 0; i < SMM_ANALISTA_CANONICAL_ENTRIES.length; i++) {
      const [key, canonical] = SMM_ANALISTA_CANONICAL_ENTRIES[i];
      if (norm === key || norm.includes(key)) return canonical;
    }
  }
  return cleaned;
}

function extrairPrevisorDeTextoAvisoSMM(rawText) {
  const raw = String(rawText || '').replace(/\r/g, '\n');
  if (!raw.trim()) return '';

  // 1) Assinatura explícita imediatamente acima de "Previsor(a) de Serviço" / "Oficial de Serviço"
  const mAss = raw.match(/([A-ZÀ-Ú0-9º°()./\-\s]{4,75})\n\s*(?:Previsor(?:\(a\))?\s*de\s*Servi[cç]o|Oficial\s*de\s*Servi[cç]o|Meteorologista\s*de\s*Servi[cç]o)/i);
  if (mAss && mAss[1]) {
    const linesAss = mAss[1].split('\n').map(l => l.trim()).filter(Boolean);
    const candAss = linesAss[linesAss.length - 1] || '';
    if (candAss && !ehLixoPrevisorSMM(candAss)) {
      const p = padronizarNomePrevisorSMM(candAss);
      if (p && p !== '—') return p;
    }
  }

  // 2) Busca posto+nome somente nas últimas 18 linhas com limite de palavra e espaço obrigatório
  const allLines = raw.split('\n').map(l => l.trim()).filter(Boolean);
  const tailText = allLines.slice(-18).join('\n');
  const reRank = /(?:^|[\s\n])(CMG|CF|CC|CT|1[º°]?T|2[º°]?T|GM)\s+(?:\([A-Z0-9\-]{1,5}\)\s+)?([A-ZÀ-Ú]{2,}(?:\s+(?:DA|DE|DO|DOS|DAS|[A-ZÀ-Ú]{2,})){0,3})\b/g;
  let m;
  const candidatos = [];
  while ((m = reRank.exec(tailText)) !== null) {
    const cand = `${m[1]} ${m[2]}`.replace(/\s+/g, ' ').trim();
    if (ehLixoPrevisorSMM(cand)) continue;
    if (/FORTE|MUITO|GROSSO|ALTO|MAR|VENTO|ONDA|VISIBILIDADE|METAREA|VALIDO|EMITIDO|CANCELAMENTO|PORTUGUES|INGLES|UTC/.test(cand.toUpperCase())) continue;
    candidatos.push(cand);
  }
  if (candidatos.length) {
    const p = padronizarNomePrevisorSMM(candidatos[candidatos.length - 1]);
    if (p && p !== '—') return p;
  }

  return '';
}

function limparPrevisoresEmRodadasSMM(opts = {}) {
  const sec = opts.sectionObj || (typeof sectionData !== 'undefined' ? sectionData : null);
  if (!sec || !Array.isArray(sec.runs)) return { alteredRows: 0, changesMap: {} };
  const detalhesByPer = (sec.detalhesParsedByPeriod && typeof sec.detalhesParsedByPeriod === 'object') ? sec.detalhesParsedByPeriod : {};
  const changesMap = {};
  let alteredRows = 0;

  sec.runs.forEach(run => {
    if (!run || !Array.isArray(run.rows)) return;
    const perFallback = String(run.periodo || '').slice(0, 7);
    run.rows.forEach(rw => {
      if (!rw || typeof rw !== 'object') return;
      const oldPrev = String(rw.previsor || '').trim();
      const dtIso = String(rw.data || rw.dtIniISO || '').slice(0, 10);
      const per = /^\d{4}-\d{2}$/.test(dtIso.slice(0, 7)) ? dtIso.slice(0, 7) : perFallback;
      const detDay = detalhesByPer[per]?.days?.[dtIso] || null;
      const fallbackDetalhe = detDay?.previsor1 || '';
      const newPrev = padronizarNomePrevisorSMM(oldPrev, { fallbackDetalhe });

      if (oldPrev && oldPrev !== newPrev) {
        if (!changesMap[oldPrev]) changesMap[oldPrev] = { to: newPrev, count: 0 };
        changesMap[oldPrev].count++;
        alteredRows++;
        if (!opts.dryRun) rw.previsor = newPrev;
      } else if (!oldPrev && fallbackDetalhe && run.tipo === 'METEOROMARINHA') {
        const mappedFb = padronizarNomePrevisorSMM(fallbackDetalhe);
        if (mappedFb && mappedFb !== '—') {
          if (!changesMap['(vazio)']) changesMap['(vazio)'] = { to: mappedFb, count: 0 };
          changesMap['(vazio)'].count++;
          alteredRows++;
          if (!opts.dryRun) rw.previsor = mappedFb;
        }
      }

      if (run.tipo === 'METEOROMARINHA' && rw.analista) {
        const oldAn = String(rw.analista || '').trim();
        const newAn = padronizarNomeAnalistaSMM(oldAn);
        if (oldAn && oldAn !== newAn && !opts.dryRun) rw.analista = newAn;
      }
    });
  });

  return { alteredRows, changesMap };
}

function abrirModalLimpezaPrevisoresSMM() {
  const modal = document.getElementById('previsoresCleanModalBackdrop');
  if (!modal) return;
  renderizarModalLimpezaPrevisoresSMM();
  modal.classList.add('open');
}

function renderizarModalLimpezaPrevisoresSMM() {
  const body = document.getElementById('previsoresCleanModalBody');
  if (!body || typeof sectionData === 'undefined') return;
  const dry = limparPrevisoresEmRodadasSMM({ dryRun: true });
  const aliases = (sectionData.previsorAliases && typeof sectionData.previsorAliases === 'object') ? sectionData.previsorAliases : {};
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));

  const changesEntries = Object.entries(dry.changesMap).sort((a, b) => b[1].count - a[1].count);
  const previewRowsHtml = changesEntries.length
    ? changesEntries.map(([fromName, info]) => `
      <tr>
        <td style="color:#fca5a5;"><code>${esc(fromName)}</code></td>
        <td style="text-align:center;">→</td>
        <td style="color:#6ee7b7;font-weight:800;">${esc(info.to)}</td>
        <td class="mono" style="text-align:right;">${info.count} linha(s)</td>
      </tr>`).join('')
    : `<tr><td colspan="4"><div class="empty-state" style="padding:14px;">✅ Todos os nomes de Previsores nas rodadas salvas já estão padronizados!</div></td></tr>`;

  const aliasEntries = Object.entries(aliases);
  const aliasHtml = aliasEntries.length
    ? aliasEntries.map(([k, v]) => `
      <span class="badge badge-info" style="display:inline-flex;align-items:center;gap:6px;padding:4px 8px;">
        <code>${esc(k)}</code> → <b>${esc(v)}</b>
        <button type="button" class="btn btn-xs btn-danger" style="padding:0 5px;" onclick="removerAliasPrevisorSMM('${esc(k).replace(/'/g, "\\'")}')">✕</button>
      </span>`).join('')
    : `<span style="font-size:0.74rem;color:var(--text-muted);">Nenhum apelido personalizado adicionado ainda (o dicionário padrão já corrige CT NERIS, CT ROMÃO, 1T DUMAS, CT MYLENA, CT RAFAEL PEREIRA, CT RENATA GONZALES e remove CTERES).</span>`;

  body.innerHTML = `
    <div style="font-size:0.78rem;color:var(--text-muted);line-height:1.45;">
      Padroniza todos os nomes no formato oficial <b>Posto + Nome de Guerra</b> (ex.: <code>CT NERIS</code>, <code>CT ROMÃO</code>, <code>1T DUMAS</code>), remove falsos positivos como <code>CTERES</code> (recortado de <i>CARACTERES</i>) e unifica registros duplicados em todas as rodadas já salvas na nuvem.
    </div>
    <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:8px;">
      <strong style="font-size:0.80rem;color:var(--accent);">📖 Dicionário Editável de Correções (Opcional)</strong>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <input id="prevAliasFromIn" class="inline-input" style="flex:1;min-width:170px;" placeholder="Nome errado/antigo (ex.: CT NERES)" />
        <span>→</span>
        <input id="prevAliasToIn" class="inline-input" style="flex:1;min-width:170px;" placeholder="Nome oficial (ex.: CT NERIS)" />
        <button type="button" class="btn btn-xs btn-primary" onclick="salvarAliasPrevisorSMM()">➕ Adicionar Regra</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">${aliasHtml}</div>
    </div>
    <div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <strong style="font-size:0.80rem;">🔎 Prévia das correções nas rodadas salvas (${dry.alteredRows} linha(s) serão corrigidas):</strong>
      </div>
      <div class="sec-table-wrap" style="max-height:260px;">
        <table class="sec-table">
          <thead><tr><th>Nome Atual (Sujo/Duplicado)</th><th style="width:30px;"></th><th>Nome Padronizado</th><th style="text-align:right;">Ocorrências</th></tr></thead>
          <tbody>${previewRowsHtml}</tbody>
        </table>
      </div>
    </div>`;
}

async function salvarAliasPrevisorSMM() {
  const fromEl = document.getElementById('prevAliasFromIn');
  const toEl = document.getElementById('prevAliasToIn');
  const fromKey = _normPrevisorKeySMM(fromEl?.value || '');
  const toVal = String(toEl?.value || '').trim().toUpperCase();
  if (!fromKey || !toVal) {
    if (typeof mostrarToast === 'function') mostrarToast('⚠️ Preencha o nome antigo e o nome oficial.');
    return;
  }
  if (!sectionData.previsorAliases || typeof sectionData.previsorAliases !== 'object') sectionData.previsorAliases = {};
  sectionData.previsorAliases[fromKey] = toVal;
  if (fromEl) fromEl.value = '';
  if (toEl) toEl.value = '';
  if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem({ skipMerge: true });
  renderizarModalLimpezaPrevisoresSMM();
  if (typeof mostrarToast === 'function') mostrarToast(`✅ Regra "${fromKey} → ${toVal}" adicionada!`);
}

async function removerAliasPrevisorSMM(key) {
  if (!sectionData.previsorAliases) return;
  delete sectionData.previsorAliases[key];
  if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem({ skipMerge: true });
  renderizarModalLimpezaPrevisoresSMM();
}

async function aplicarLimpezaPrevisoresNoHistoricoSMM() {
  if (typeof sectionData === 'undefined') return;
  const res = limparPrevisoresEmRodadasSMM({ dryRun: false });
  if (res.alteredRows > 0 && typeof salvarDadosSecaoNuvem === 'function') {
    await salvarDadosSecaoNuvem();
  }
  if (typeof currentAvisosRun !== 'undefined' && currentAvisosRun && typeof renderizarResultadoAvisos === 'function') {
    renderizarResultadoAvisos(currentAvisosRun);
  }
  if (typeof currentMeteoroRun !== 'undefined' && currentMeteoroRun && typeof renderizarResultadoMeteoro === 'function') {
    renderizarResultadoMeteoro(currentMeteoroRun);
  }
  if (typeof atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') atualizarGraficosEFichasSgqPosComparacaoSMM();
  if (typeof renderizarPreflightComparacaoSMM === 'function') {
    renderizarPreflightComparacaoSMM('AVISOS');
    renderizarPreflightComparacaoSMM('METEOROMARINHA');
  }
  if (typeof fecharModal === 'function') fecharModal('previsoresCleanModalBackdrop');
  if (typeof mostrarToast === 'function') {
    mostrarToast(res.alteredRows > 0
      ? `✅ ${res.alteredRows} linha(s) higienizada(s) em todas as rodadas e salvas na nuvem!`
      : '✅ Todos os Previsores já estavam padronizados.');
  }
}

// -----------------------------------------------------------------------------
// 1.2 LEITOR COMPLETO DO DETALHE DE SERVIÇO (PDF PÁG.1 IMAGEM + PÁG.2 TEXTO + CSV)
// -----------------------------------------------------------------------------
const SMM_MESES_PT_NUM = {
  JANEIRO: '01', FEVEREIRO: '02', MARCO: '03', ABRIL: '04', MAIO: '05', JUNHO: '06',
  JULHO: '07', AGOSTO: '08', SETEMBRO: '09', OUTUBRO: '10', NOVEMBRO: '11', DEZEMBRO: '12'
};

function _detectarPeriodoTextoDetalheSMM(txtNorm, periodoHint = '') {
  if (/^\d{4}-\d{2}$/.test(String(periodoHint || '').trim())) return String(periodoHint).trim();
  const mCab = txtNorm.match(/\b(JANEIRO|FEVEREIRO|MARCO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO)\s*[\/_\-\s]+\s*(2\s*0\s*[23]\s*\d)\b/);
  if (mCab) {
    const mes = SMM_MESES_PT_NUM[mCab[1]];
    const ano = mCab[2].replace(/\s+/g, '');
    if (mes && /^\d{4}$/.test(ano)) return `${ano}-${mes}`;
  }
  const mDtFull = txtNorm.match(/\b[0-3]\d\/(0[1-9]|1[0-2])\/(2\d)\b/);
  if (mDtFull) return `20${mDtFull[2]}-${mDtFull[1]}`;
  return '';
}

function parsearDetalheServicoTextoSMM(texto, periodoHint = '') {
  const raw = String(texto || '').replace(/\r/g, '\n');
  const txtNorm = typeof normTxtSemAcento === 'function'
    ? normTxtSemAcento(raw)
    : raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

  const periodo = _detectarPeriodoTextoDetalheSMM(txtNorm, periodoHint) || (typeof formatDateISO === 'function' ? formatDateISO(new Date()).slice(0, 7) : new Date().toISOString().slice(0, 7));
  const [anoBaseStr, mesBaseStr] = periodo.split('-');
  const anoBase = parseInt(anoBaseStr, 10) || new Date().getFullYear();
  const mesBase = parseInt(mesBaseStr, 10) || 1;
  const days = {};
  const ensureDay = (iso) => {
    if (!days[iso]) days[iso] = { previsor1: '', previsor2: '', retem: '', analistaDia: '', analistaNoite: '', operador: '' };
    return days[iso];
  };

  const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
  const rankOficialRe = /\b(?:CMG|CF|CC|CT|1[º°]?T|2[º°]?T|IT(?=\s*[\(\[])|GM)\s*(?:[\(\[][A-Za-z0-9\-]{1,6}[\)\]]?)?(?:\s+(?!(?:CMG|CF|CC|CT|1[º°]?T|2[º°]?T|IT(?=\s*[\(\[])|GM)\b|[\(\[][OS][\)\]])[A-ZÀ-Úa-zà-ú]{2,}){1,3}/g;
  const rankPracaRe = /\b(?:[123][º°]?\s*SG|SO|CB|MN)(?:\s*-\s*[A-Za-z]{2})?(?:\s+(?!(?:[123][º°]?\s*SG|SO|CB|MN|In[ií]cio|T[eé]rmino|Destaque|Dispensa|F[eé]rias|Observa[cç]|Alt(?:era[cç])?|Troca|Licen[cç]|Recesso|Curso|Ciasa|Obs|Acompanh)\b)[A-ZÀ-Úa-zà-ú]{2,}[*#]*){1,3}/gi;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNorm = typeof normTxtSemAcento === 'function'
      ? normTxtSemAcento(line)
      : line.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

    // Formato 1: CSV exportado do painel (DATA;ANALISTA_NOITE;ANALISTA_DIA;OPERADOR;PREVISOR...)
    if (line.includes(';') && !/^DATA\b/i.test(lineNorm)) {
      const cols = line.split(';').map(c => c.trim());
      const mIso = cols[0]?.match(/^(\d{4}-\d{2}-\d{2})$/);
      const mBr = cols[0]?.match(/^(\d{2})\/(\d{2})\/(\d{2,4})$/);
      let iso = '';
      if (mIso) iso = mIso[1];
      else if (mBr) {
        let yy = parseInt(mBr[3], 10); if (yy < 100) yy += 2000;
        iso = `${yy}-${mBr[2]}-${mBr[1]}`;
      }
      if (iso) {
        const dObj = ensureDay(iso);
        if (cols[1] && !dObj.analistaNoite) dObj.analistaNoite = padronizarNomeAnalistaSMM(cols[1]);
        if (cols[2] && !dObj.analistaDia) dObj.analistaDia = padronizarNomeAnalistaSMM(cols[2]);
        if (cols[3] && !dObj.operador) dObj.operador = padronizarNomeAnalistaSMM(cols[3]);
        if (cols[4] && !dObj.previsor1) dObj.previsor1 = padronizarNomePrevisorSMM(cols[4]);
        if (cols[5] && !dObj.previsor2) dObj.previsor2 = padronizarNomePrevisorSMM(cols[5]);
        continue;
      }
    }

    // Formato 2: Página 2 do Detalhe Oficial (DD/MM/YY DIA-DA-SEMANA PRACA1 PRACA2 PRACA3 ...)
    const mEq = line.match(/^[\s|[\](){}_-]*(\d{2})\/(\d{2})\/(\d{2,4})\s+(SEGUNDA|TER[CÇ]A|QUARTA|QUINTA|SEXTA|S[AÁ]BADO|DOMINGO)(?:-FEIRA)?\s+(.+)$/i);
    if (mEq) {
      let yy = parseInt(mEq[3], 10); if (yy < 100) yy += 2000;
      const iso = `${yy}-${mEq[2]}-${mEq[1]}`;
      let resto = mEq[5];
      // Se próxima linha é continuação de nome quebrado (ex.: "MAURITY" sem começar por data/observação)
      if (lines[i + 1] && !/^\d{2}\/\d{2}/.test(lines[i + 1]) && !/^(LEGENDA|NITER|JULIO|ASSINADO|IN[IÍ]CIO|T[EÉ]RMINO|DESTAQUE|DISPENSA)/i.test(lines[i + 1])) {
        const nextTrim = lines[i + 1].trim();
        if (/^[A-ZÀ-Ú]{2,}/.test(nextTrim) && nextTrim.length < 28) {
          resto += ' ' + nextTrim;
        }
      }
      const pracas = resto.match(rankPracaRe) || [];
      if (pracas.length) {
        const dObj = ensureDay(iso);
        if (pracas[0]) dObj.analistaNoite = padronizarNomeAnalistaSMM(pracas[0]);
        if (pracas[1]) dObj.analistaDia = padronizarNomeAnalistaSMM(pracas[1]);
        if (pracas[2]) dObj.operador = padronizarNomeAnalistaSMM(pracas[2]);
      }
      continue;
    }

    // Formato 3: Página 1 do Detalhe Oficial / OCR (DD/MM-dia PREVISOR1 PREVISOR2 RETEM ...)
    const linePrev = line.replace(/^([\s|[\](){}_-]*)O(\d\s*[\/\-])/, '$10$2');
    const mPrev = linePrev.match(/^[\s|[\](){}_-]*(\d{1,2})\s*[\/\-]\s*(\d{1,2})(?:[\/\-](\d{2,4}))?[\s\-_.|]*(?:seg|ter|qua|qui|sex|s[aá]b|dom)?[A-Za-zÀ-ú\-]*[\s|]+(.+)$/i);
    if (mPrev) {
      const ddNum = parseInt(mPrev[1], 10);
      const mmNum = parseInt(mPrev[2], 10);
      if (ddNum < 1 || ddNum > 31 || mmNum < 1 || mmNum > 12) continue;
      let yy = mPrev[3] ? parseInt(mPrev[3], 10) : anoBase;
      if (yy < 100) yy += 2000;
      else if (!mPrev[3] && mesBase === 12 && mmNum === 1) yy = anoBase + 1;
      const iso = `${yy}-${String(mmNum).padStart(2, '0')}-${String(ddNum).padStart(2, '0')}`;
      const cleanResto = String(mPrev[4] || '').replace(/[|]+/g, '  ');
      const oficiais = cleanResto.match(rankOficialRe) || [];
      if (oficiais.length) {
        const dObj = ensureDay(iso);
        if (oficiais[0]) dObj.previsor1 = padronizarNomePrevisorSMM(oficiais[0]);
        if (oficiais[1]) dObj.previsor2 = padronizarNomePrevisorSMM(oficiais[1]);
        if (oficiais[2]) dObj.retem = padronizarNomePrevisorSMM(oficiais[2]);
      }
    }
  }

  let previsorDaysCount = 0;
  let equipeDaysCount = 0;
  Object.keys(days).forEach(k => {
    if (k.startsWith(periodo)) {
      if (days[k].previsor1) previsorDaysCount++;
      if (days[k].analistaDia || days[k].analistaNoite) equipeDaysCount++;
    }
  });

  return { periodo, days, previsorDaysCount, equipeDaysCount };
}

function _mesclarParsedDetalheSMM(baseParsed, novoParsed, opts = {}) {
  const res = {
    periodo: novoParsed?.periodo || baseParsed?.periodo || '',
    days: { ...(baseParsed?.days || {}) },
    previsorDaysCount: 0,
    equipeDaysCount: 0
  };
  const overwrite = Boolean(opts.overwrite);
  const inDays = novoParsed?.days || {};
  Object.keys(inDays).forEach(iso => {
    const cur = res.days[iso] || { previsor1: '', previsor2: '', retem: '', analistaDia: '', analistaNoite: '', operador: '' };
    const inc = inDays[iso] || {};
    const pick = (a, b) => overwrite ? (b || a || '') : (a || b || '');
    res.days[iso] = {
      previsor1: pick(cur.previsor1, inc.previsor1),
      previsor2: pick(cur.previsor2, inc.previsor2),
      retem: pick(cur.retem, inc.retem),
      analistaDia: pick(cur.analistaDia, inc.analistaDia),
      analistaNoite: pick(cur.analistaNoite, inc.analistaNoite),
      operador: pick(cur.operador, inc.operador),
      manual: Boolean(cur.manual || inc.manual)
    };
  });
  Object.keys(res.days).forEach(k => {
    if (!res.periodo || k.startsWith(res.periodo)) {
      if (res.days[k].previsor1) res.previsorDaysCount++;
      if (res.days[k].analistaDia || res.days[k].analistaNoite) res.equipeDaysCount++;
    }
  });
  return res;
}

const SMM_DETALHE_GEMINI_SCHEMA = {
  type: 'object',
  properties: {
    periodo_ym: { type: 'string', description: 'Mês/Ano no formato YYYY-MM (ex.: 2026-12).' },
    linhas: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          dia: { type: 'integer' },
          mes: { type: 'integer' },
          previsor1: { type: 'string' },
          previsor2: { type: 'string' },
          retem: { type: 'string' },
          analista_noite: { type: 'string' },
          analista_dia: { type: 'string' },
          operador: { type: 'string' }
        },
        required: ['dia', 'mes']
      }
    }
  },
  required: ['linhas']
};

async function extrairDetalheServicoArquivoSMM(fileObj, opts = {}) {
  if (!fileObj) return null;
  const signal = opts?.signal || (typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null);
  const isCancelled = () => Boolean(
    signal?.aborted
    || (typeof estaComparacaoCanceladaSMM === 'function' && estaComparacaoCanceladaSMM(signal))
  );
  if (isCancelled()) return { cancelled: true, periodo: '', days: {}, previsorDaysCount: 0, equipeDaysCount: 0 };

  const periodoAlvo = String(opts.periodo || fileObj.refDate?.slice(0, 7) || '').slice(0, 7);
  if (!opts.forceReextract && fileObj.detalheParsed?.days && (fileObj.detalheParsed.previsorDaysCount || 0) > 0) {
    return fileObj.detalheParsed;
  }

  const onProg = typeof opts.onProgress === 'function' ? opts.onProgress : () => {};
  const isPdf = /pdf/i.test(fileObj.mimeType || '') || /\.pdf$/i.test(fileObj.fileName || fileObj.originalName || '');
  let parsedTotal = parsearDetalheServicoTextoSMM(fileObj.text || '', periodoAlvo);

  let rawPdfBytes = null;
  if (opts.rawBytes instanceof Uint8Array && opts.rawBytes.length) {
    rawPdfBytes = opts.rawBytes;
  } else if (opts.rawBytes instanceof ArrayBuffer && opts.rawBytes.byteLength) {
    rawPdfBytes = new Uint8Array(opts.rawBytes);
  } else if (isPdf && typeof baixarArquivoStorageOuLegadoSMM === 'function' && (fileObj.docKey || fileObj.storagePath)) {
    onProg('⏳ Baixando PDF do Detalhe de Serviço da nuvem...');
    const dl = await (
      opts?.signal
        ? baixarArquivoStorageOuLegadoSMM(fileObj.docKey || '', fileObj.storagePath || '', fileObj.storageProvider || '', { signal: opts.signal, timeoutMs: 15000 })
        : baixarArquivoStorageOuLegadoSMM(fileObj.docKey || '', fileObj.storagePath || '', fileObj.storageProvider || '')
    ).catch(() => null);
    if (isCancelled()) return { cancelled: true, periodo: '', days: {}, previsorDaysCount: 0, equipeDaysCount: 0 };
    if (dl && dl.bytes && dl.bytes.length) rawPdfBytes = dl.bytes;
  }

  if (isCancelled()) return { cancelled: true, periodo: '', days: {}, previsorDaysCount: 0, equipeDaysCount: 0 };

  if (isPdf && typeof garantirPdfJs === 'function' && rawPdfBytes && rawPdfBytes.length) {
    try {
      const lib = await garantirPdfJs();
      if (isCancelled()) return { cancelled: true, periodo: '', days: {}, previsorDaysCount: 0, equipeDaysCount: 0 };
      const task = lib.getDocument({ data: new Uint8Array(rawPdfBytes.slice(0)), disableWorker: !lib.__smmWorkerOk });
      const pdf = await task.promise;
      const paginasTexto = [];
      const pageTextLens = {};
      const numPages = Math.min(pdf.numPages || 1, 30);

      for (let p = 1; p <= numPages; p++) {
        if (isCancelled()) return { cancelled: true, periodo: '', days: {}, previsorDaysCount: 0, equipeDaysCount: 0 };
        const page = await pdf.getPage(p);
        const tc = await page.getTextContent();
        const rawItems = [];
        for (const it of (tc.items || [])) {
          const s = String(it?.str || '');
          if (!s) continue;
          const tf = it?.transform || [];
          const x = Number(tf[4] || 0);
          const y = Number(tf[5] || 0);
          const fs = Math.max(6, Math.hypot(Number(tf[0] || 0), Number(tf[1] || 0)) || Math.abs(Number(tf[3] || 0)) || Number(it?.height || 0) || 10);
          rawItems.push({ str: s, x, y, width: Number(it?.width || 0), fs });
        }
        rawItems.sort((a, b) => (b.y - a.y) || (a.x - b.x));
        const rowGroups = [];
        for (const it of rawItems) {
          const tolY = Math.max(2.5, Math.min(5, it.fs * 0.38));
          const grp = rowGroups.find(g => Math.abs(it.y - g.y) <= tolY);
          if (grp) grp.items.push(it);
          else rowGroups.push({ y: it.y, items: [it] });
        }
        const lines = rowGroups.map(grp => {
          grp.items.sort((a, b) => a.x - b.x);
          let lineStr = '';
          let prev = null;
          for (const cur of grp.items) {
            if (!cur.str.trim()) {
              if (lineStr && !lineStr.endsWith(' ')) lineStr += ' ';
              continue;
            }
            if (!prev) {
              lineStr = cur.str;
              prev = cur;
              continue;
            }
            const hasCoords = (prev.width > 0) || (cur.x !== prev.x);
            if (!hasCoords) {
              if (!lineStr.endsWith(' ') && !cur.str.startsWith(' ')) lineStr += ' ';
              lineStr += cur.str;
              prev = cur;
              continue;
            }
            const estW = prev.width > 0 ? prev.width : (prev.str.length * Math.max(2.8, prev.fs * 0.45));
            const gap = cur.x - (prev.x + estW);
            const thresh = Math.max(1.5, Math.min(prev.fs, cur.fs) * 0.22);
            if (gap > thresh && !lineStr.endsWith(' ') && !cur.str.startsWith(' ')) lineStr += ' ';
            lineStr += cur.str;
            prev = cur;
          }
          return lineStr.replace(/\s+/g, ' ').trim();
        }).filter(Boolean);
        const pageTxt = lines.join('\n');
        paginasTexto.push(pageTxt);
        pageTextLens[p] = pageTxt.length;
      }

      const nativeAll = paginasTexto.join('\n\n').trim();
      if (nativeAll) {
        fileObj.text = typeof sanitizarTextoJsonb === 'function'
          ? sanitizarTextoJsonb(nativeAll, Number.MAX_SAFE_INTEGER)
          : String(nativeAll || '').replace(/\u0000/g, '');
        parsedTotal = _mesclarParsedDetalheSMM(parsedTotal, parsearDetalheServicoTextoSMM(nativeAll, periodoAlvo));
      }

      // Páginas em imagem (comum na Pág. 1 de Previsores do Detalhe Oficial CHM) -> Gemini Vision ou Tesseract OCR local
      const ocrPages = [];
      if (parsedTotal.previsorDaysCount < 5 && numPages >= 1) ocrPages.push(1);
      if (parsedTotal.equipeDaysCount < 5 && numPages >= 2 && (pageTextLens[2] || 0) < 250) ocrPages.push(2);

      for (const pageNum of ocrPages) {
        if (isCancelled() || typeof document === 'undefined') break;
        const labelPag = pageNum === 1 ? 'Previsores' : `Equipe (pág. ${pageNum})`;
        onProg(`🔎 Lendo página ${pageNum} (${labelPag}) por imagem/OCR...`);
        const pageObj = await pdf.getPage(pageNum);
        if (isCancelled()) break;
        const vp1 = pageObj.getViewport({ scale: 1 });
        const scale = Math.min(2.4, Math.max(1.8, 1900 / Math.max(1, vp1.width)));
        const vp = pageObj.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await pageObj.render({ canvasContext: ctx, viewport: vp }).promise;
        if (isCancelled()) break;

        let leuViaIa = false;
        if (typeof iaGeminiDisponivelSMM === 'function' && iaGeminiDisponivelSMM() && typeof executarInteracaoGeminiSMM === 'function') {
          try {
            onProg(`🤖 Lendo tabela de ${labelPag} via IA Google Gemini...`);
            const dataUrl = canvas.toDataURL('image/png');
            const b64 = dataUrl.split(',')[1] || '';
            if (b64 && !isCancelled()) {
              const resIa = await executarInteracaoGeminiSMM({
                action: 'ocr_detalhe_previsores',
                systemInstruction: 'Extraia todas as linhas da escala de serviço do SMM (Previsores e/ou Equipe de Praça), preservando exatamente dia e mês.',
                input: [
                  { type: 'image', data: b64, mime_type: 'image/png' },
                  { type: 'text', text: 'Extraia todas as linhas da tabela desta página da escala do SMM.' }
                ],
                jsonSchema: SMM_DETALHE_GEMINI_SCHEMA,
                supervisorOnly: true
              });
              if (isCancelled()) break;
              if (resIa.ok && Array.isArray(resIa.json?.linhas) && resIa.json.linhas.length >= 5) {
                const perUse = /^\d{4}-\d{2}$/.test(resIa.json.periodo_ym || '') ? resIa.json.periodo_ym : (parsedTotal.periodo || periodoAlvo);
                const anoUse = parseInt(String(perUse || '').slice(0, 4), 10) || new Date().getFullYear();
                const mesUse = parseInt(String(perUse || '').slice(5, 7), 10) || 1;
                const daysIa = {};
                resIa.json.linhas.forEach(ln => {
                  const dd = parseInt(ln.dia, 10);
                  const mm = parseInt(ln.mes, 10);
                  if (!dd || !mm) return;
                  const yy = (mesUse === 12 && mm === 1) ? anoUse + 1 : anoUse;
                  const iso = `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
                  daysIa[iso] = {
                    previsor1: ln.previsor1 ? padronizarNomePrevisorSMM(ln.previsor1) : '',
                    previsor2: ln.previsor2 ? padronizarNomePrevisorSMM(ln.previsor2) : '',
                    retem: ln.retem ? padronizarNomePrevisorSMM(ln.retem) : '',
                    analistaDia: ln.analista_dia ? padronizarNomeAnalistaSMM(ln.analista_dia) : '',
                    analistaNoite: ln.analista_noite ? padronizarNomeAnalistaSMM(ln.analista_noite) : '',
                    operador: ln.operador ? padronizarNomeAnalistaSMM(ln.operador) : ''
                  };
                });
                parsedTotal = _mesclarParsedDetalheSMM(parsedTotal, { periodo: perUse, days: daysIa });
                leuViaIa = pageNum === 1 ? (parsedTotal.previsorDaysCount >= 5) : (parsedTotal.equipeDaysCount >= 5);
              }
            }
          } catch (e) {}
        }

        if (!leuViaIa && !isCancelled() && typeof executarOcrEmCanvas === 'function') {
          try {
            onProg(`🔎 Extraindo ${labelPag} por OCR local no navegador...`);
            const ocrTxt = await executarOcrEmCanvas(canvas, msg => onProg(msg));
            if (!isCancelled() && ocrTxt) {
              parsedTotal = _mesclarParsedDetalheSMM(parsedTotal, parsearDetalheServicoTextoSMM(ocrTxt, periodoAlvo || parsedTotal.periodo));
            }
          } catch (e) {}
        }
      }
    } catch (e) {
      console.warn('[SMM Detalhe] Falha ao extrair PDF:', e);
    }
  } else if (parsedTotal.previsorDaysCount === 0 && parsedTotal.equipeDaysCount === 0 && typeof garantirTextoCompletoArquivoSecaoSMM === 'function') {
    if (isCancelled()) return { cancelled: true, periodo: '', days: {}, previsorDaysCount: 0, equipeDaysCount: 0 };
    const fullTxt = await garantirTextoCompletoArquivoSecaoSMM(fileObj, { signal, timeoutMs: 15000 });
    if (isCancelled()) return { cancelled: true, periodo: '', days: {}, previsorDaysCount: 0, equipeDaysCount: 0 };
    if (fullTxt) {
      fileObj.text = fullTxt;
      parsedTotal = _mesclarParsedDetalheSMM(parsedTotal, parsearDetalheServicoTextoSMM(fullTxt, periodoAlvo));
    }
  }

  if (isCancelled()) return { cancelled: true, periodo: '', days: {}, previsorDaysCount: 0, equipeDaysCount: 0 };

  fileObj.detalheParsed = parsedTotal;
  const perKey = periodoAlvo || parsedTotal.periodo;
  if (perKey && typeof sectionData !== 'undefined' && sectionData) {
    if (!sectionData.detalhesParsedByPeriod || typeof sectionData.detalhesParsedByPeriod !== 'object') {
      sectionData.detalhesParsedByPeriod = {};
    }
    const existing = sectionData.detalhesParsedByPeriod[perKey] || null;
    const merged = existing
      ? _mesclarParsedDetalheSMM(existing, parsedTotal, { overwrite: Boolean(opts.overwrite) })
      : parsedTotal;
    sectionData.detalhesParsedByPeriod[perKey] = {
      ...merged,
      periodo: perKey,
      sourceFileId: fileObj.id || '',
      sourceFileName: fileObj.fileName || '',
      sourceVersionRank: Number.isFinite(Number(opts.sourceVersionRank)) ? Number(opts.sourceVersionRank) : _v54ObterRankVersaoDetalheSMM(fileObj),
      updatedAt: new Date().toISOString()
    };
  }
  return parsedTotal;
}

function _v54ObterRankVersaoDetalheSMM(fileObj) {
  const txt = typeof normTxtSemAcento === 'function'
    ? normTxtSemAcento(`${fileObj?.originalName || ''} ${fileObj?.fileName || ''}`)
    : String(`${fileObj?.originalName || ''} ${fileObj?.fileName || ''}`).toUpperCase();
  const matches = [];
  const reAltNum = /(?:^|[^A-Z0-9])ALT[\s_\-]*0*(\d+)(?=$|[^0-9A-Z])/g;
  let m;
  while ((m = reAltNum.exec(txt)) !== null) {
    matches.push(parseInt(m[1], 10));
  }
  if (matches.length) return Math.max(...matches);
  if (/(?:^|[^A-Z0-9])ALT(?=$|[^A-Z0-9])/.test(txt)) return 1;
  return 0;
}

function _encontrarArquivosDetalheMesSMM(periodo) {
  const files = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.files)) ? sectionData.files : [];
  const per = String(periodo || '').slice(0, 7);
  if (!per || !/^\d{4}-\d{2}$/.test(per)) return [];
  const [yr, mo] = per.split('-');
  const mesNomeMap = {
    '01': 'JANEIRO', '02': 'FEVEREIRO', '03': 'MARCO', '04': 'ABRIL', '05': 'MAIO', '06': 'JUNHO',
    '07': 'JULHO', '08': 'AGOSTO', '09': 'SETEMBRO', '10': 'OUTUBRO', '11': 'NOVEMBRO', '12': 'DEZEMBRO'
  };
  const mesNome = mesNomeMap[mo] || '';
  return files.filter(f => {
    if (!f || f.category !== 'detalhe') return false;
    if (String(f.refDate || '').startsWith(per)) return true;
    const nNorm = (typeof normTxtSemAcento === 'function' ? normTxtSemAcento(`${f.fileName || ''} ${f.originalName || ''}`) : String(f.fileName || '').toUpperCase());
    if (mesNome && nNorm.includes(mesNome) && nNorm.includes(yr)) return true;
    return false;
  }).sort((a, b) => {
    const rDiff = _v54ObterRankVersaoDetalheSMM(a) - _v54ObterRankVersaoDetalheSMM(b);
    if (rDiff !== 0) return rDiff;
    const upCmp = String(a?.uploadedAt || '').localeCompare(String(b?.uploadedAt || ''));
    if (upCmp !== 0) return upCmp;
    return String(a?.fileName || a?.originalName || '').localeCompare(String(b?.fileName || b?.originalName || ''));
  });
}

async function obterMapaDetalheMesSMM(periodo, opts = {}) {
  const per = String(periodo || '').slice(0, 7);
  if (!per) return { periodo: '', days: {}, previsorDaysCount: 0, equipeDaysCount: 0, sourceFiles: [] };
  const signal = opts?.signal || (typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null);
  const detFiles = _encontrarArquivosDetalheMesSMM(per);
  let stored = (typeof sectionData !== 'undefined' && sectionData?.detalhesParsedByPeriod?.[per])
    ? sectionData.detalhesParsedByPeriod[per]
    : null;
  const maxRank = detFiles.length ? Math.max(...detFiles.map(_v54ObterRankVersaoDetalheSMM)) : 0;
  const latestDf = detFiles.length ? detFiles[detFiles.length - 1] : null;
  const hasNewerVersion = Boolean(
    detFiles.length && stored && (
      maxRank > Number(stored.sourceVersionRank ?? -1)
      || (maxRank > 0 && latestDf?.id && stored.sourceFileId && stored.sourceFileId !== latestDf.id)
    )
  );

  if (detFiles.length && (!stored || (stored.previsorDaysCount || 0) === 0 || opts.forceReextract || hasNewerVersion)) {
    if (opts.autoExtract) {
      for (let i = 0; i < detFiles.length; i++) {
        const df = detFiles[i];
        if (signal?.aborted || (typeof estaComparacaoCanceladaSMM === 'function' && estaComparacaoCanceladaSMM(signal))) {
          return { periodo: per, days: stored?.days || {}, previsorDaysCount: Number(stored?.previsorDaysCount || 0), equipeDaysCount: Number(stored?.equipeDaysCount || 0), sourceFiles: detFiles, updatedAt: stored?.updatedAt || '', cancelled: true };
        }
        const dfRank = _v54ObterRankVersaoDetalheSMM(df);
        await extrairDetalheServicoArquivoSMM(df, {
          periodo: per,
          forceReextract: Boolean(opts.forceReextract || hasNewerVersion),
          overwrite: i > 0 || hasNewerVersion,
          sourceVersionRank: dfRank,
          onProgress: opts.onProgress,
          signal
        });
      }
      stored = sectionData?.detalhesParsedByPeriod?.[per] || latestDf?.detalheParsed || stored;
    } else {
      let mergedMem = null;
      for (const df of detFiles) {
        const parsedDf = df?.detalheParsed
          ? df.detalheParsed
          : (df?.text ? parsearDetalheServicoTextoSMM(df.text, per) : null);
        if (parsedDf) {
          mergedMem = mergedMem ? _mesclarParsedDetalheSMM(mergedMem, parsedDf, { overwrite: true }) : parsedDf;
        }
      }
      if (mergedMem) {
        const canMergeStored = stored && Number(stored.sourceVersionRank ?? 0) >= maxRank;
        stored = canMergeStored ? _mesclarParsedDetalheSMM(mergedMem, stored, { overwrite: false }) : mergedMem;
      }
    }
  }

  return {
    periodo: per,
    days: stored?.days || {},
    previsorDaysCount: Number(stored?.previsorDaysCount || 0),
    equipeDaysCount: Number(stored?.equipeDaysCount || 0),
    sourceFiles: detFiles,
    updatedAt: stored?.updatedAt || ''
  };
}

async function abrirModalConferenciaDetalheMesSMM(periodo) {
  const per = String(periodo || document.getElementById('secMeteoroPeriod')?.value || document.getElementById('secAvisosPeriod')?.value || '').slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(per)) {
    if (typeof mostrarToast === 'function') mostrarToast('⚠️ Escolha primeiro o mês (AAAA-MM).');
    return;
  }
  smmActiveDetalheModalPeriod = per;
  const modal = document.getElementById('detalheMesModalBackdrop');
  if (!modal) return;
  modal.classList.add('open');

  const body = document.getElementById('detalheMesModalBody');
  if (body) body.innerHTML = `<div class="empty-state" style="padding:20px;">⏳ Lendo Detalhe de Serviço de ${per.split('-').reverse().join('/')}...</div>`;

  const info = await obterMapaDetalheMesSMM(per, { autoExtract: true });
  renderizarModalDetalheMesSMM(per, info);
}

function renderizarModalDetalheMesSMM(periodo, info) {
  const body = document.getElementById('detalheMesModalBody');
  const title = document.getElementById('detalheMesModalTitle');
  if (title) title.textContent = `📋 Detalhe de Serviço — ${periodo.split('-').reverse().join('/')}`;
  if (!body) return;

  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  const totalDias = obterDiasNoMesSMM(periodo);
  const srcName = info?.sourceFiles?.[0]?.fileName || 'Nenhum arquivo anexado (edite manual ou importe da escala)';

  const rowsHtml = [];
  for (let d = 1; d <= totalDias; d++) {
    const dd = String(d).padStart(2, '0');
    const iso = `${periodo}-${dd}`;
    const dObj = info?.days?.[iso] || {};
    rowsHtml.push(`<tr>
      <td class="mono" style="white-space:nowrap;"><strong>${dd}/${periodo.slice(5, 7)}</strong></td>
      <td><input data-det-day="${iso}" data-det-col="previsor1" class="inline-input" style="width:100%;min-width:155px;" value="${esc(dObj.previsor1 || '')}" placeholder="Ex.: CT NERIS" /></td>
      <td><input data-det-day="${iso}" data-det-col="previsor2" class="inline-input" style="width:100%;min-width:155px;" value="${esc(dObj.previsor2 || '')}" placeholder="Opcional" /></td>
      <td><input data-det-day="${iso}" data-det-col="analistaDia" class="inline-input" style="width:100%;min-width:155px;" value="${esc(dObj.analistaDia || '')}" placeholder="Ex.: 2ºSG-ME MARIANA" /></td>
      <td><input data-det-day="${iso}" data-det-col="analistaNoite" class="inline-input" style="width:100%;min-width:155px;" value="${esc(dObj.analistaNoite || '')}" placeholder="Opcional" /></td>
    </tr>`);
  }

  body.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
      <div style="font-size:0.75rem;">
        <div><strong>Arquivo de origem:</strong> <code>${esc(srcName)}</code></div>
        <div style="color:var(--text-muted);margin-top:2px;">Preenchidos: <b>${info?.previsorDaysCount || 0}/${totalDias}</b> dias de Previsor • <b>${info?.equipeDaysCount || 0}/${totalDias}</b> dias de Analista</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="btn btn-xs btn-info" onclick="reextrairDetalheMesComOcrOuIaSMM('${esc(periodo)}')">🔎 Re-ler PDF (OCR / IA)</button>
        <button type="button" class="btn btn-xs" onclick="importarEscalaPainelParaDetalheMesSMM('${esc(periodo)}')">⚡ Puxar da Escala do Painel</button>
      </div>
    </div>
    <div class="sec-table-wrap" style="max-height:56vh;">
      <table class="sec-table">
        <thead><tr><th>Data</th><th>Previsor 1 (Principal)</th><th>Previsor 2 (Apoio)</th><th>Analista Dia</th><th>Analista Noite</th></tr></thead>
        <tbody>${rowsHtml.join('')}</tbody>
      </table>
    </div>`;
}

async function reextrairDetalheMesComOcrOuIaSMM(periodo) {
  const progMsg = (m) => { if (typeof mostrarToast === 'function') mostrarToast(m); };
  const info = await obterMapaDetalheMesSMM(periodo, { autoExtract: true, forceReextract: true, onProgress: progMsg });
  renderizarModalDetalheMesSMM(periodo, info);
  if (typeof renderizarPreflightComparacaoSMM === 'function') {
    renderizarPreflightComparacaoSMM('AVISOS');
    renderizarPreflightComparacaoSMM('METEOROMARINHA');
  }
}

function importarEscalaPainelParaDetalheMesSMM(periodo) {
  if (typeof state === 'undefined' || !Array.isArray(state?.schedule)) return;
  const days = {};
  state.schedule.forEach(s => {
    if (!s || !String(s.date || '').startsWith(periodo)) return;
    const prevRaw = String(s.prev || s.previsor || '').trim();
    const prevParts = prevRaw ? prevRaw.split(/\s*\/\s*/).map(x => x.trim()).filter(Boolean) : [];
    const diaRaw = s.dia || s.analistaDia || '';
    const noiteRaw = s.noite || s.analistaNoite || '';
    const opRaw = s.op || s.operador || '';
    days[s.date] = {
      previsor1: prevParts[0] ? padronizarNomePrevisorSMM(prevParts[0]) : '',
      previsor2: prevParts[1] ? padronizarNomePrevisorSMM(prevParts[1]) : '',
      retem: '',
      analistaDia: diaRaw ? padronizarNomeAnalistaSMM(diaRaw) : '',
      analistaNoite: noiteRaw ? padronizarNomeAnalistaSMM(noiteRaw) : '',
      operador: opRaw ? padronizarNomeAnalistaSMM(opRaw) : ''
    };
  });
  const count = Object.keys(days).length;
  if (!count) {
    if (typeof mostrarToast === 'function') mostrarToast(`⚠️ A Escala do Painel não tem dias para ${periodo.split('-').reverse().join('/')}.`);
    return;
  }
  Object.keys(days).forEach(iso => {
    ['previsor1', 'previsor2', 'analistaDia', 'analistaNoite'].forEach(col => {
      const inp = document.querySelector(`[data-det-day="${iso}"][data-det-col="${col}"]`);
      if (inp && days[iso][col] && !inp.value.trim()) inp.value = days[iso][col];
    });
  });
  if (typeof mostrarToast === 'function') mostrarToast(`⚡ ${count} dia(s) preenchido(s) a partir da Escala do Painel — confira e clique em Salvar.`);
}

function sincronizarDetalheParaEscalaPainelSMM(parsed, opts = {}) {
  if (!parsed || !parsed.days || typeof parsed.days !== 'object') {
    return { totalDays: 0, prevDays: 0, eqDays: 0, periodo: '', meses: [] };
  }
  const dayKeys = Object.keys(parsed.days).filter(iso => /^\d{4}-\d{2}-\d{2}$/.test(iso)).sort();
  if (!dayKeys.length) {
    return { totalDays: 0, prevDays: 0, eqDays: 0, periodo: parsed.periodo || '', meses: [] };
  }

  if (typeof state !== 'undefined' && state) {
    if (!Array.isArray(state.schedule)) state.schedule = [];
  }

  let prevDays = 0;
  let eqDays = 0;
  const mesesSet = new Set();
  const daysPorMes = {};

  dayKeys.forEach(iso => {
    const d = parsed.days[iso] || {};
    const p1 = d.previsor1 && d.previsor1 !== '—' ? String(d.previsor1).trim() : '';
    const p2 = d.previsor2 && d.previsor2 !== '—' ? String(d.previsor2).trim() : '';
    const noite = d.analistaNoite && d.analistaNoite !== '—' ? String(d.analistaNoite).trim() : '';
    const dia = d.analistaDia && d.analistaDia !== '—' ? String(d.analistaDia).trim() : '';
    const op = d.operador && d.operador !== '—' ? String(d.operador).trim() : '';
    const prevJoin = [p1, p2].filter(Boolean).join(' / ');
    if (!noite && !dia && !op && !prevJoin) return;

    const ym = iso.slice(0, 7);
    mesesSet.add(ym);
    if (!daysPorMes[ym]) daysPorMes[ym] = {};
    daysPorMes[ym][iso] = { previsor1: p1, previsor2: p2, retem: d.retem || '', analistaDia: dia, analistaNoite: noite, operador: op, manual: Boolean(d.manual) };

    if (prevJoin) prevDays++;
    if (dia || noite || op) eqDays++;

    if (typeof state !== 'undefined' && state && Array.isArray(state.schedule)) {
      let ex = state.schedule.find(r => r && r.date === iso);
      if (!ex) {
        ex = { date: iso, noite: '', dia: '', op: '', prev: '' };
        state.schedule.push(ex);
      }
      if (noite) ex.noite = noite;
      if (dia) ex.dia = dia;
      if (op) ex.op = op;
      if (prevJoin) ex.prev = prevJoin;
    }
  });

  if (typeof state !== 'undefined' && state && Array.isArray(state.schedule)) {
    state.schedule.sort((a, b) => String(a?.date || '').localeCompare(String(b?.date || '')));
    if (typeof aplicarEscalaNoObjeto === 'function') aplicarEscalaNoObjeto(state);
    if (typeof salvarEstado === 'function') salvarEstado();
  }

  // Alimenta Comparações (detalhesParsedByPeriod) para cada mês lido
  const meses = Array.from(mesesSet).sort();
  if (typeof sectionData !== 'undefined' && sectionData) {
    if (!sectionData.detalhesParsedByPeriod || typeof sectionData.detalhesParsedByPeriod !== 'object') {
      sectionData.detalhesParsedByPeriod = {};
    }
    meses.forEach(ym => {
      const existing = sectionData.detalhesParsedByPeriod[ym] || null;
      const inc = { periodo: ym, days: daysPorMes[ym] };
      const merged = existing
        ? _mesclarParsedDetalheSMM(existing, inc, { overwrite: Boolean(opts.fromUpload) })
        : _mesclarParsedDetalheSMM({ periodo: ym, days: {} }, inc, { overwrite: true });
      sectionData.detalhesParsedByPeriod[ym] = {
        ...merged,
        periodo: ym,
        sourceFileName: opts.sourceFileName || existing?.sourceFileName || 'Escala PDF',
        updatedAt: new Date().toISOString()
      };
    });
    if (!opts.skipSectionSave && typeof smmAuthSession !== 'undefined' && smmAuthSession?.isSupervisor) {
      if (typeof agendarSalvarDadosSecaoNuvemV50 === 'function') {
        agendarSalvarDadosSecaoNuvemV50({ silent: true, skipConsolidate: true });
      } else if (typeof salvarDadosSecaoNuvem === 'function') {
        salvarDadosSecaoNuvem({ silent: true, skipConsolidate: true }).catch(() => {});
      }
    }
  }

  const periodoPrincipal = parsed.periodo || meses[0] || '';
  if (typeof document !== 'undefined') {
    const sel = document.getElementById('scaleMonthFilter');
    if (sel && periodoPrincipal) {
      if (typeof popularFiltroMesesEscala === 'function') popularFiltroMesesEscala();
      if ([...sel.options].some(o => o.value === periodoPrincipal)) sel.value = periodoPrincipal;
    }
  }

  if (typeof renderizarTudo === 'function') renderizarTudo();
  if (typeof renderizarPainelSitrepSecao === 'function') renderizarPainelSitrepSecao();
  if (typeof registrarLog === 'function' && (eqDays > 0 || prevDays > 0)) {
    registrarLog(`Escala PDF lida (${opts.sourceFileName || periodoPrincipal}): ${dayKeys.length} dia(s) • ${eqDays} Praças • ${prevDays} Previsores.`);
  }

  return { totalDays: dayKeys.length, prevDays, eqDays, periodo: periodoPrincipal, meses };
}

function _atualizarStatusExtracaoEscalaUiSMM(msg, tone = 'info') {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('pdfEscalaExtractStatus');
  if (!el) return;
  el.style.display = msg ? 'block' : 'none';
  if (!msg) return;
  const colors = {
    info: { bg: 'rgba(14,165,233,0.10)', bd: 'rgba(56,189,248,0.40)', fg: 'var(--text)' },
    ok: { bg: 'rgba(16,185,129,0.12)', bd: 'rgba(52,211,153,0.45)', fg: '#6ee7b7' },
    warn: { bg: 'rgba(245,158,11,0.12)', bd: 'rgba(251,191,36,0.45)', fg: '#fcd34d' }
  }[tone] || { bg: 'var(--bg-subtle)', bd: 'var(--border)', fg: 'var(--text)' };
  el.style.background = colors.bg;
  el.style.borderColor = colors.bd;
  el.style.color = colors.fg;
  el.textContent = msg;
}

async function extrairEscalaDoPdfAnexadoAtualSMM(opts = {}) {
  const ses = (typeof sessionPdfEscala !== 'undefined' && sessionPdfEscala) ? sessionPdfEscala : null;
  const fileName = String(opts.fileName || ses?.name || 'Escala_SMM.pdf');
  let rawBytes = opts.rawBytes || ses?.rawBytes || null;

  if (!rawBytes && ses?.url) {
    try {
      _atualizarStatusExtracaoEscalaUiSMM(`⏳ Carregando PDF "${fileName}" para extrair militares de serviço...`, 'info');
      const r = await fetch(ses.url);
      if (r.ok) {
        const ab = await r.arrayBuffer();
        rawBytes = new Uint8Array(ab);
        if (ses) ses.rawBytes = rawBytes;
      }
    } catch (_) {}
  }

  if (!rawBytes || !rawBytes.length) {
    const msg = '⚠️ Nenhum PDF da Escala carregado no momento — anexe o arquivo primeiro.';
    _atualizarStatusExtracaoEscalaUiSMM(msg, 'warn');
    if (opts.manual && typeof mostrarToast === 'function') mostrarToast(msg);
    return null;
  }

  _atualizarStatusExtracaoEscalaUiSMM(`⏳ Lendo militares de serviço de "${fileName}" (Praças e Previsores)...`, 'info');
  const fakeFileObj = {
    id: `escala_painel_${Date.now()}`,
    fileName,
    originalName: fileName,
    mimeType: 'application/pdf',
    refDate: '',
    text: ''
  };
  const parsed = await extrairDetalheServicoArquivoSMM(fakeFileObj, {
    rawBytes,
    forceReextract: true,
    overwrite: true,
    onProgress: m => _atualizarStatusExtracaoEscalaUiSMM(m, 'info')
  });

  const syncRes = sincronizarDetalheParaEscalaPainelSMM(parsed, {
    fromUpload: true,
    sourceFileName: fileName
  });

  if (syncRes.totalDays === 0) {
    const msg = `⚠️ Não foi possível reconhecer datas/militares no PDF "${fileName}". Verifique se é o PDF do Detalhe Mensal CHM ou cole o texto em "Inserir Novas Escalas".`;
    _atualizarStatusExtracaoEscalaUiSMM(msg, 'warn');
    if (typeof mostrarToast === 'function') mostrarToast(msg);
    return syncRes;
  }

  const perBr = syncRes.periodo ? syncRes.periodo.split('-').reverse().join('/') : 'escala';
  if (syncRes.eqDays > 0 && syncRes.prevDays === 0) {
    const msg = `⚠️ Praças preenchidos (${perBr}: ${syncRes.eqDays} dia(s)), mas a página de Previsores (imagem) não pôde ser lida — confira na sub-aba "Inserir Novas Escalas".`;
    _atualizarStatusExtracaoEscalaUiSMM(msg, 'warn');
    if (typeof mostrarToast === 'function') mostrarToast(msg);
  } else {
    const msg = `✅ Escala lida automaticamente (${perBr}): ${syncRes.totalDays} dia(s) • ${syncRes.eqDays} Praças • ${syncRes.prevDays} Previsores — Passagem, Checklist, Comparações e SITREP atualizados!`;
    _atualizarStatusExtracaoEscalaUiSMM(msg, 'ok');
    if (typeof mostrarToast === 'function') mostrarToast(msg);
  }
  return syncRes;
}

if (typeof globalThis !== 'undefined') {
  globalThis.sincronizarDetalheParaEscalaPainelSMM = sincronizarDetalheParaEscalaPainelSMM;
  globalThis.extrairEscalaDoPdfAnexadoAtualSMM = extrairEscalaDoPdfAnexadoAtualSMM;
}

async function salvarDetalheEditadoMesSMM() {
  const periodo = smmActiveDetalheModalPeriod;
  if (!periodo || typeof sectionData === 'undefined') return;
  if (!sectionData.detalhesParsedByPeriod || typeof sectionData.detalhesParsedByPeriod !== 'object') {
    sectionData.detalhesParsedByPeriod = {};
  }
  const prevObj = sectionData.detalhesParsedByPeriod[periodo] || { periodo, days: {} };
  const days = { ...(prevObj.days || {}) };
  let prevCount = 0;
  let eqCount = 0;

  document.querySelectorAll('#detalheMesModalBody [data-det-day]').forEach(inp => {
    const iso = inp.getAttribute('data-det-day');
    const col = inp.getAttribute('data-det-col');
    if (!iso || !col) return;
    if (!days[iso]) days[iso] = { previsor1: '', previsor2: '', retem: '', analistaDia: '', analistaNoite: '', operador: '' };
    const val = String(inp.value || '').trim();
    if (col === 'previsor1' || col === 'previsor2') {
      days[iso][col] = val ? padronizarNomePrevisorSMM(val) : '';
    } else {
      days[iso][col] = val ? padronizarNomeAnalistaSMM(val) : '';
    }
    days[iso].manual = true;
  });

  Object.keys(days).forEach(iso => {
    if (iso.startsWith(periodo)) {
      if (days[iso].previsor1) prevCount++;
      if (days[iso].analistaDia || days[iso].analistaNoite) eqCount++;
    }
  });

  sectionData.detalhesParsedByPeriod[periodo] = {
    ...prevObj,
    periodo,
    days,
    previsorDaysCount: prevCount,
    equipeDaysCount: eqCount,
    updatedAt: new Date().toISOString()
  };

  if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem({ skipMerge: true });
  sincronizarDetalheParaEscalaPainelSMM(sectionData.detalhesParsedByPeriod[periodo], {
    fromUpload: true,
    skipSectionSave: true,
    sourceFileName: prevObj.sourceFileName || `Detalhe ${periodo}`
  });
  if (typeof fecharModal === 'function') fecharModal('detalheMesModalBackdrop');
  if (typeof renderizarPreflightComparacaoSMM === 'function') {
    renderizarPreflightComparacaoSMM('AVISOS');
    renderizarPreflightComparacaoSMM('METEOROMARINHA');
  }
  if (typeof mostrarToast === 'function') {
    mostrarToast(`✅ Detalhe de ${periodo.split('-').reverse().join('/')} salvo (${prevCount} dia(s) de Previsor)!`);
  }
}

// -----------------------------------------------------------------------------
// 1.3 PRÉ-VOO DOS 3 GRUPOS OBRIGATÓRIOS, PÍLULAS DE MESES & RECIBO DA RODADA
// -----------------------------------------------------------------------------
function obterDiasNoMesSMM(ym) {
  const m = String(ym || '').match(/^(\d{4})-(\d{2})$/);
  if (!m) return 30;
  return new Date(parseInt(m[1], 10), parseInt(m[2], 10), 0).getDate();
}

function listarMesesDisponiveisSecaoSMM(tipo = 'AVISOS') {
  const map = new Map(); // ym -> { ym, primaryCount, shipCount, detalheCount, hasRun }
  const ensure = (ym) => {
    if (!/^\d{4}-\d{2}$/.test(ym)) return null;
    if (!map.has(ym)) map.set(ym, { ym, primaryCount: 0, shipCount: 0, detalheCount: 0, hasRun: false });
    return map.get(ym);
  };
  const catMain = tipo === 'METEOROMARINHA' ? 'meteoromarinha' : 'avisos';
  const files = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.files)) ? sectionData.files : [];
  files.forEach(f => {
    if (!f || f.isTemplate) return;
    const effRd = typeof refDateEfetivoArquivoSMM === 'function' ? refDateEfetivoArquivoSMM(f) : String(f.refDate || '').slice(0, 10);
    const ym = String(effRd || '').slice(0, 7);
    const entry = ensure(ym);
    if (!entry) return;
    if (f.category === catMain) entry.primaryCount++;
    else if (f.category === 'ship') entry.shipCount++;
    else if (f.category === 'detalhe') entry.detalheCount++;
  });
  const runs = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.runs)) ? sectionData.runs : [];
  runs.forEach(r => {
    if (!r || r.tipo !== tipo) return;
    const entry = ensure(String(r.periodo || '').slice(0, 7));
    if (entry && (r.rows || []).length > 0) entry.hasRun = true;
  });
  const dets = (typeof sectionData !== 'undefined' && sectionData?.detalhesParsedByPeriod) ? sectionData.detalhesParsedByPeriod : {};
  Object.keys(dets).forEach(ym => {
    const entry = ensure(ym);
    if (entry && (dets[ym]?.previsorDaysCount > 0 || dets[ym]?.equipeDaysCount > 0)) {
      entry.detalheCount = Math.max(entry.detalheCount, 1);
    }
  });
  return Array.from(map.values()).sort((a, b) => b.ym.localeCompare(a.ym));
}

function analisarProntidaoMesComparacaoSMM(tipo, periodo, nowRef = new Date()) {
  const isAv = tipo === 'AVISOS';
  const per = String(periodo || '').slice(0, 7);
  const totalDiasMes = obterDiasNoMesSMM(per);
  const curYm = `${nowRef.getFullYear()}-${String(nowRef.getMonth() + 1).padStart(2, '0')}`;
  const isMonthInProgress = per === curYm;
  const maxDiaEsperado = isMonthInProgress ? Math.min(totalDiasMes, Math.max(1, nowRef.getDate())) : totalDiasMes;
  const expectedDays = [];
  for (let d = 1; d <= maxDiaEsperado; d++) expectedDays.push(String(d).padStart(2, '0'));

  const files = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.files)) ? sectionData.files : [];
  const mainCat = isAv ? 'avisos' : 'meteoromarinha';

  const effDateFile = f => (typeof refDateEfetivoArquivoSMM === 'function' ? refDateEfetivoArquivoSMM(f) : String(f?.refDate || '').slice(0, 10));
  const rawMain = files.filter(f => f && f.category === mainCat && effDateFile(f).startsWith(per));
  const validMain = rawMain.filter(f => !f.isTemplate);
  const templateCount = rawMain.length - validMain.length;

  // Grupo 1: Avisos ou Meteoromarinha
  let grupo1 = null;
  if (isAv) {
    const nums = [];
    let snCount = 0;
    validMain.forEach(f => {
      const m = String(f.numAviso || '').match(/^(\d{1,4})\//);
      if (m) nums.push(parseInt(m[1], 10));
      else snCount++;
    });
    const minNum = nums.length ? Math.min(...nums) : null;
    const maxNum = nums.length ? Math.max(...nums) : null;
    grupo1 = {
      key: 'avisos',
      label: '1. Avisos de Mau Tempo',
      status: validMain.length === 0 ? 'MISSING' : 'OK',
      count: validMain.length,
      templateCount,
      snCount,
      minNum,
      maxNum,
      missingDays: [],
      files: validMain,
      detailText: validMain.length === 0
        ? 'Nenhum Aviso de Mau Tempo neste mês.'
        : `${validMain.length} aviso(s)${minNum != null ? ` (nº ${minNum} a ${maxNum})` : ''}${snCount ? ` • ${snCount} S/N` : ''}${templateCount ? ` • ${templateCount} modelo ignorado` : ''}`
    };
  } else {
    const daysSet = new Set(validMain.map(f => effDateFile(f).slice(8, 10)).filter(Boolean));
    const missingDays = expectedDays.filter(dd => !daysSet.has(dd));
    const st = validMain.length === 0 ? 'MISSING' : (missingDays.length > 0 ? 'PARTIAL' : 'OK');
    grupo1 = {
      key: 'meteoromarinha',
      label: '1. Boletins Meteoromarinha',
      status: st,
      count: validMain.length,
      daysCovered: daysSet.size,
      expectedDaysCount: maxDiaEsperado,
      missingDays,
      files: validMain,
      detailText: validMain.length === 0
        ? 'Nenhum boletim Meteoromarinha neste mês.'
        : `${validMain.length} boletim(ns) • ${daysSet.size}/${maxDiaEsperado} dia(s)${missingDays.length ? ` • Faltam: ${missingDays.slice(0, 8).join(', ')}${missingDays.length > 8 ? ` (+${missingDays.length - 8})` : ''}` : ''}`
    };
  }

  // Grupo 2: Navios / SHIP
  const shipFiles = files.filter(f => f && f.category === 'ship' && effDateFile(f).startsWith(per));
  const shipDaysSet = new Set(shipFiles.map(f => effDateFile(f).slice(8, 10)).filter(Boolean));
  const shipMissingDays = expectedDays.filter(dd => !shipDaysSet.has(dd));
  const grupo2 = {
    key: 'ship',
    label: '2. Pasta Navios (SHIP)',
    status: shipFiles.length === 0 ? 'MISSING' : (shipMissingDays.length > 0 ? 'PARTIAL' : 'OK'),
    count: shipFiles.length,
    daysCovered: shipDaysSet.size,
    expectedDaysCount: maxDiaEsperado,
    missingDays: shipMissingDays,
    files: shipFiles,
    detailText: shipFiles.length === 0
      ? 'Nenhum arquivo SHIP/Navios neste mês.'
      : `${shipFiles.length} arquivo(s) • ${shipDaysSet.size}/${maxDiaEsperado} dia(s)${shipMissingDays.length ? ` • Faltam: ${shipMissingDays.slice(0, 8).join(', ')}${shipMissingDays.length > 8 ? ` (+${shipMissingDays.length - 8})` : ''}` : ''}`
  };

  // Grupo 3: Detalhe de Serviço
  const detFiles = _encontrarArquivosDetalheMesSMM(per);
  const storedDet = (typeof sectionData !== 'undefined' && sectionData?.detalhesParsedByPeriod?.[per]) ? sectionData.detalhesParsedByPeriod[per] : null;
  let prevDias = Number(storedDet?.previsorDaysCount || 0);
  let eqDias = Number(storedDet?.equipeDaysCount || 0);
  if (!storedDet && detFiles.length && detFiles[0]?.detalheParsed) {
    prevDias = Number(detFiles[0].detalheParsed.previsorDaysCount || 0);
    eqDias = Number(detFiles[0].detalheParsed.equipeDaysCount || 0);
  }
  let detStatus = 'OK';
  if (detFiles.length === 0 && prevDias === 0 && eqDias === 0) detStatus = 'MISSING';
  else if (prevDias === 0) detStatus = 'PARTIAL';
  else if (prevDias < Math.min(maxDiaEsperado, totalDiasMes)) detStatus = 'PARTIAL';

  const grupo3 = {
    key: 'detalhe',
    label: '3. Detalhe de Serviço',
    status: detStatus,
    count: detFiles.length,
    previsorDaysCount: prevDias,
    equipeDaysCount: eqDias,
    expectedDaysCount: maxDiaEsperado,
    files: detFiles,
    detailText: detStatus === 'MISSING'
      ? 'Nenhum Detalhe de Serviço anexado para este mês.'
      : (prevDias > 0
        ? `${detFiles[0]?.fileName || 'Escala conferida'} • ${prevDias}/${maxDiaEsperado} dias de Previsor${eqDias ? ` • ${eqDias} dias Analista` : ''}`
        : `${detFiles[0]?.fileName || 'Detalhe anexado'} • clique em "👁️ Conferir Detalhe" para extrair/confirmar Previsores`)
  };

  const blockingReasons = [];
  if (grupo1.status === 'MISSING') blockingReasons.push(`${grupo1.label} (${grupo1.detailText})`);

  const partialWarnings = [];
  if (grupo1.status === 'PARTIAL') partialWarnings.push(`${grupo1.label}: faltam ${grupo1.missingDays.length} dia(s) (${grupo1.missingDays.slice(0, 12).join(', ')}${grupo1.missingDays.length > 12 ? '...' : ''})`);
  if (grupo2.status === 'MISSING') partialWarnings.push(`${grupo2.label}: ausente neste período — comparação usará METAR, PNBOIA CH-11, Plataformas, SiMCosta e ERA5`);
  else if (grupo2.status === 'PARTIAL') partialWarnings.push(`${grupo2.label}: faltam ${grupo2.missingDays.length} dia(s) (${grupo2.missingDays.slice(0, 12).join(', ')}${grupo2.missingDays.length > 12 ? '...' : ''})`);
  if (grupo3.status === 'MISSING') partialWarnings.push(`${grupo3.label}: ausente neste período — Previsores virão da assinatura do documento ou escala disponível`);
  else if (grupo3.status === 'PARTIAL') partialWarnings.push(`${grupo3.label}: ${grupo3.detailText}`);

  return {
    tipo,
    periodo: per,
    isMonthInProgress,
    blocked: blockingReasons.length > 0,
    isPartial: !blockingReasons.length && partialWarnings.length > 0,
    blockingReasons,
    partialWarnings,
    grupo1,
    grupo2,
    grupo3,
    filesList: [...validMain, ...shipFiles, ...detFiles]
  };
}

function renderizarPreflightComparacaoSMM(tipo) {
  if (typeof document === 'undefined') return;
  const isAv = tipo === 'AVISOS';
  const periodEl = document.getElementById(isAv ? 'secAvisosPeriod' : 'secMeteoroPeriod');
  const pillsEl = document.getElementById(isAv ? 'secAvisosMonthPills' : 'secMeteoroMonthPills');
  const boxEl = document.getElementById(isAv ? 'secAvisosPreflight' : 'secMeteoroPreflight');
  const btnRun = document.getElementById(isAv ? 'btnRunAvisosComp' : 'btnRunMeteoroComp');
  const summaryEl = document.getElementById(isAv ? 'secAvisosInputSummary' : 'secMeteoroInputSummary');
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));

  const per = String(periodEl?.value || (typeof formatDateISO === 'function' ? formatDateISO(new Date()).slice(0, 7) : '2026-12')).slice(0, 7);
  if (periodEl && !periodEl.value) periodEl.value = per;

  // 1) Pílulas rápidas dos meses disponíveis
  if (pillsEl) {
    const meses = listarMesesDisponiveisSecaoSMM(tipo);
    const hasCurrent = meses.some(m => m.ym === per);
    const pillsList = hasCurrent ? meses : [{ ym: per, primaryCount: 0, shipCount: 0, detalheCount: 0, hasRun: false }, ...meses];
    pillsEl.innerHTML = `<span style="font-size:0.71rem;font-weight:800;color:var(--text-muted);">📅 Meses no banco:</span>` + pillsList.slice(0, 14).map(m => {
      const mmBr = `${m.ym.slice(5, 7)}/${m.ym.slice(0, 4)}`;
      const isActive = m.ym === per;
      const totArq = m.primaryCount + m.shipCount + m.detalheCount;
      const badgeRun = m.hasRun ? ' ✓' : '';
      return `<button type="button" class="smm-month-pill ${isActive ? 'active' : ''}" onclick="selecionarMesComparacaoSMM('${tipo}','${m.ym}')">${esc(mmBr)}${badgeRun} <span class="badge badge-muted" style="font-size:0.62rem;">${totArq}</span></button>`;
    }).join('');
  }

  const pront = analisarProntidaoMesComparacaoSMM(tipo, per);
  if (summaryEl) {
    summaryEl.textContent = `${pront.grupo1.count} ${isAv ? 'aviso(s)' : 'bol.'} • ${pront.grupo2.count} SHIP • ${pront.grupo3.status !== 'MISSING' ? 'Detalhe OK' : 'Sem Detalhe'}`;
    summaryEl.className = pront.blocked ? 'badge badge-danger' : (pront.isPartial ? 'badge badge-warn' : 'badge badge-success');
  }
  if (btnRun) {
    const perBr = `${per.slice(5, 7)}/${per.slice(0, 4)}`;
    btnRun.textContent = pront.blocked
      ? `🔒 Falta arquivo em ${perBr}`
      : `▶️ Rodar Comparação de ${perBr}`;
  }

  if (!boxEl) return;
  const totalBaseFiles = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.files)) ? sectionData.files.length : 0;
  const renderCard = (g, quickActionHtml) => {
    const cls = g.status === 'OK' ? 'is-ok' : (g.status === 'PARTIAL' ? 'is-warn' : 'is-missing');
    const stBadge = g.status === 'OK'
      ? '<span class="badge badge-success">🟢 COMPLETO</span>'
      : (g.status === 'PARTIAL' ? '<span class="badge badge-warn">🟡 PARCIAL</span>' : '<span class="badge badge-danger">🔴 FALTANDO</span>');
    return `<div class="smm-preflight-card ${cls}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
        <strong style="font-size:0.78rem;">${esc(g.label)}</strong>
        ${stBadge}
      </div>
      <div style="font-size:0.72rem;color:var(--text-muted);line-height:1.35;">${esc(g.detailText)}</div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:auto;">${quickActionHtml}</div>
    </div>`;
  };

  const act1 = `<button type="button" class="btn btn-xs btn-primary" onclick="anexarRapidoParaMesComparacaoSMM('${isAv ? 'avisos' : 'meteoromarinha'}','${tipo}')">➕ Anexar ${isAv ? 'Avisos' : 'Boletins'}</button>`;
  const act2 = `<button type="button" class="btn btn-xs btn-primary" onclick="anexarRapidoParaMesComparacaoSMM('ship','${tipo}')">➕ Anexar Navios (SHIP)</button>`;
  const act3 = `<button type="button" class="btn btn-xs btn-primary" onclick="anexarRapidoParaMesComparacaoSMM('detalhe','${tipo}')">➕ Anexar Detalhe</button>`
    + (pront.grupo3.status !== 'MISSING' ? `<button type="button" class="btn btn-xs btn-info" onclick="abrirModalConferenciaDetalheMesSMM('${per}')">👁️ Conferir Detalhe</button>` : '');

  const filesPreviewHtml = pront.filesList.length
    ? `<details style="margin-top:6px;font-size:0.72rem;">
        <summary style="cursor:pointer;color:var(--accent);font-weight:700;">📄 Ver lista exata dos ${pront.filesList.length} arquivo(s) que entrarão nesta comparação (${per.slice(5, 7)}/${per.slice(0, 4)})</summary>
        <div style="max-height:150px;overflow:auto;margin-top:5px;padding:6px 8px;background:rgba(0,0,0,0.22);border-radius:6px;display:flex;flex-direction:column;gap:2px;">
          ${pront.filesList.map(f => `<div>• <span class="badge badge-muted" style="font-size:0.62rem;">${esc(f.category)}</span> <code>${esc(f.fileName)}</code> <span style="color:var(--text-muted);">(${esc(f.refDate || '')})</span></div>`).join('')}
        </div>
      </details>`
    : '';

  const emptyCloudNotice = (totalBaseFiles === 0 || (pront.grupo1.count === 0 && pront.grupo2.count === 0 && pront.grupo3.count === 0))
    ? `<div style="margin-top:6px;padding:6px 9px;border-radius:7px;background:rgba(56,189,248,0.10);border:1px solid rgba(56,189,248,0.35);font-size:0.73rem;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <span>ℹ️ Índice local tem <b>${totalBaseFiles}</b> arquivo(s) no total. Se você subiu os arquivos em outro computador (ex.: no trabalho), clique ao lado para puxar da nuvem.</span>
        <button type="button" class="btn btn-xs btn-info" style="font-weight:800;" onclick="reindexarArquivosDaNuvemSecao()">🚑 Verificar / Recuperar da Nuvem</button>
      </div>`
    : '';

  const bannerStatus = pront.blocked
    ? `<div style="font-size:0.74rem;color:#fca5a5;font-weight:700;margin-bottom:6px;">⛔ Execução bloqueada para ${per.slice(5, 7)}/${per.slice(0, 4)} — é obrigatório ter ao menos 1 arquivo de ${isAv ? 'Avisos de Mau Tempo' : 'Boletins Meteoromarinha'}.</div>`
    : (pront.isPartial
      ? `<div style="font-size:0.74rem;color:#fde68a;font-weight:700;margin-bottom:6px;">⚠️ Mês ${pront.isMonthInProgress ? 'em andamento' : 'parcial'}: auto-coleta pronta para rodar (faltam ${[pront.grupo2.status === 'MISSING' ? 'SHIP' : '', pront.grupo3.status === 'MISSING' ? 'Detalhe' : ''].filter(Boolean).join(' e ') || 'alguns dias'} — o sistema usará os demais sensores/escala disponíveis).</div>`
      : `<div style="font-size:0.74rem;color:#6ee7b7;font-weight:700;margin-bottom:6px;">✅ Conferência completa para ${per.slice(5, 7)}/${per.slice(0, 4)} — os 3 grupos (Boletins + SHIP + Detalhe) estão prontos e auto-coletados!</div>`);

  boxEl.innerHTML = `
    ${bannerStatus}
    <div class="smm-preflight-grid">
      ${renderCard(pront.grupo1, act1)}
      ${renderCard(pront.grupo2, act2)}
      ${renderCard(pront.grupo3, act3)}
    </div>
    ${filesPreviewHtml}
    ${emptyCloudNotice}`;
}

function selecionarMesComparacaoSMM(tipo, ym) {
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  const isAv = tipo === 'AVISOS';
  const per = /^\d{4}-\d{2}$/.test(String(ym || '')) ? String(ym).slice(0, 7) : (typeof formatDateISO === 'function' ? formatDateISO(new Date()).slice(0, 7) : '2026-12');
  const periodEl = document.getElementById(isAv ? 'secAvisosPeriod' : 'secMeteoroPeriod');
  if (periodEl) periodEl.value = per;

  renderizarPreflightComparacaoSMM(tipo);
  const runMes = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.runs))
    ? sectionData.runs.find(r => r && r.tipo === tipo && r.periodo === per)
    : null;

  if (isAv) {
    if (typeof currentAvisosRun !== 'undefined') currentAvisosRun = runMes || null;
    if (runMes && typeof renderizarResultadoAvisos === 'function') {
      renderizarResultadoAvisos(runMes);
    } else {
      const pront = analisarProntidaoMesComparacaoSMM('AVISOS', per);
      const pendingFiles = pront?.grupo1?.files || [];
      const kpi = document.getElementById('secAvisosKpis');
      if (kpi) {
        kpi.innerHTML = pendingFiles.length ? `
          <div class="sec-kpi-card"><div class="k-lbl">Período</div><div class="k-val" style="font-size:0.95rem;color:var(--accent);">${esc(per.slice(5, 7) + '/' + per.slice(0, 4))}</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">⏳ Aguardando</div><div class="k-val" style="color:#cbd5e1;">${pendingFiles.length}</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">✅ Correto</div><div class="k-val" style="color:var(--text-muted);">—</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">🟦 Aceitável</div><div class="k-val" style="color:var(--text-muted);">—</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">❌ Incorreto</div><div class="k-val" style="color:var(--text-muted);">—</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">🎯 IAAMT</div><div class="k-val" style="color:var(--text-muted);">—</div></div>` : '';
      }
      const areaEl = document.getElementById('secAvisosAreaStats');
      if (areaEl) areaEl.innerHTML = pendingFiles.length ? `<span class="smm-pending-badge">⏳ Ainda não comparado — nenhum item marcado como incorreto</span>` : '';
      const tb = document.getElementById('secAvisosResultBody');
      if (tb) {
        if (pendingFiles.length) {
          tb.innerHTML = pendingFiles.slice(0, 120).map(f => {
            const areasTxt = Array.isArray(f.areasDetectadas) && f.areasDetectadas.length ? f.areasDetectadas.join(', ') : '—';
            const numTxt = f.numAviso || f.fileName || '—';
            return `<tr>
              <td><strong>${esc(numTxt)}</strong><div style="font-size:0.69rem;color:var(--text-muted);">${esc(f.tipoAviso || f.fileName || '')}</div></td>
              <td><span class="badge badge-muted">${esc(areasTxt)}</span></td>
              <td class="mono" style="font-size:0.70rem;">${esc(f.refDate || '—')}</td>
              <td style="font-size:0.71rem;color:var(--text-muted);">—</td>
              <td style="font-size:0.71rem;color:var(--text-muted);">Ainda não processado</td>
              <td><span class="smm-pending-badge">⏳ AGUARDANDO COMPARAÇÃO</span></td>
              <td style="font-size:0.70rem;color:var(--text-muted);">Clique em Rodar Comparação</td>
              <td style="font-size:0.71rem;color:var(--text-muted);">—</td>
            </tr>`;
          }).join('') + (pendingFiles.length > 120 ? `<tr><td colspan="8" style="text-align:center;font-size:0.72rem;color:var(--text-muted);padding:8px;">+${pendingFiles.length - 120} aviso(s) aguardando comparação em ${esc(per.slice(5, 7) + '/' + per.slice(0, 4))}.</td></tr>` : '');
        } else {
          tb.innerHTML = `<tr><td colspan="8"><div class="empty-state" style="padding:20px;">Nenhuma comparação salva ainda para <b>${esc(per.slice(5, 7) + '/' + per.slice(0, 4))}</b>. Confira os 3 cartões acima e clique em <b>▶️ Rodar Comparação</b>.</div></td></tr>`;
        }
      }
    }
  } else {
    if (typeof currentMeteoroRun !== 'undefined') currentMeteoroRun = runMes || null;
    if (runMes && typeof renderizarResultadoMeteoro === 'function') {
      renderizarResultadoMeteoro(runMes);
    } else {
      const pront = analisarProntidaoMesComparacaoSMM('METEOROMARINHA', per);
      const pendingFiles = pront?.grupo1?.files || [];
      const kpi = document.getElementById('secMeteoroKpis');
      if (kpi) {
        kpi.innerHTML = pendingFiles.length ? `
          <div class="sec-kpi-card"><div class="k-lbl">Período</div><div class="k-val" style="font-size:0.95rem;color:var(--accent);">${esc(per.slice(5, 7) + '/' + per.slice(0, 4))}</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">⏳ Boletins</div><div class="k-val" style="color:#cbd5e1;">${pendingFiles.length}</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">✅ Correto</div><div class="k-val" style="color:var(--text-muted);">—</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">🟦 Aceitável</div><div class="k-val" style="color:var(--text-muted);">—</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">❌ Incorreto</div><div class="k-val" style="color:var(--text-muted);">—</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">🎯 SGQ</div><div class="k-val" style="color:var(--text-muted);">—</div></div>` : '';
      }
      const prevEl = document.getElementById('secMeteoroPrevStats');
      if (prevEl) prevEl.innerHTML = pendingFiles.length ? `<span class="smm-pending-badge">⏳ Ainda não comparado — nenhum item marcado como incorreto</span>` : '';
      const rowInfo = document.getElementById('secMeteoroRowInfo');
      if (rowInfo) rowInfo.textContent = pendingFiles.length ? `${pendingFiles.length} boletim(ns) aguardando` : '';
      const tb = document.getElementById('secMeteoroResultBody');
      if (tb) {
        if (pendingFiles.length) {
          tb.innerHTML = pendingFiles.slice(0, 120).map(f => `<tr>
            <td class="mono">${esc(typeof formatDateBR === 'function' ? formatDateBR(f.refDate) : (f.refDate || '—'))}</td>
            <td><span class="badge badge-muted">24H / 48H</span></td>
            <td><span class="badge badge-muted">METAREA V</span></td>
            <td style="font-size:0.71rem;color:var(--text-muted);"><code>${esc(f.fileName || 'Boletim')}</code></td>
            <td style="font-size:0.71rem;color:var(--text-muted);">Ainda não processado</td>
            <td><span class="smm-pending-badge">⏳ AGUARDANDO COMPARAÇÃO</span></td>
            <td style="font-size:0.71rem;color:var(--text-muted);">—</td>
            <td style="font-size:0.71rem;color:var(--text-muted);">—</td>
          </tr>`).join('');
        } else {
          tb.innerHTML = `<tr><td colspan="8"><div class="empty-state" style="padding:20px;">Nenhuma comparação salva ainda para <b>${esc(per.slice(5, 7) + '/' + per.slice(0, 4))}</b>. Confira os 3 cartões acima e clique em <b>▶️ Rodar Comparação</b>.</div></td></tr>`;
        }
      }
    }
  }
  renderizarReciboRodadaComparacaoSMM(tipo, runMes);
  renderizarBannersRodadasLegadasSMM();
}

function renderizarReciboRodadaComparacaoSMM(tipo, run) {
  if (typeof document === 'undefined') return;
  const el = document.getElementById(tipo === 'AVISOS' ? 'secAvisosReceipt' : 'secMeteoroReceipt');
  if (!el) return;
  if (!run || (!run.receipt && !(run.rows || []).length)) {
    el.innerHTML = '';
    el.style.display = 'none';
    return;
  }
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  const rec = run.receipt || null;
  const isLegacyWeb = run.origem !== 'DRIVE_COLAB' && !String(run.engineVersion || '').startsWith('44');
  const engLabel = run.origem === 'DRIVE_COLAB'
    ? 'Base Histórica Colab'
    : (isLegacyWeb ? 'Motor Antigo (Pré-v44)' : `Motor v${run.engineVersion} (Colab)`);
  const clearBtn = `<button type="button" class="btn btn-xs btn-danger" onclick="limparRodadaMesAtualSMM('${tipo}','${esc(run.periodo)}')" title="Apaga apenas esta rodada não revisada e volta o mês para AGUARDANDO COMPARAÇÃO">🗑️ Limpar Rodada deste Mês</button>`;
  const legacyActionHtml = isLegacyWeb
    ? `<button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="${tipo === 'AVISOS' ? 'executarComparacaoAvisosWeb' : 'executarComparacaoMeteoroWeb'}(false,{periodo:'${esc(run.periodo)}'})">🔄 Re-rodar no Motor v44</button>`
    : '';

  el.style.display = 'block';

  if (!rec) {
    const prevs = Array.from(new Set((run.rows || []).map(r => r.previsor).filter(p => p && p !== '—')));
    el.innerHTML = `<div class="smm-receipt-box" style="${isLegacyWeb ? 'background:rgba(245,158,11,0.09);border-color:rgba(245,158,11,0.45);' : ''}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <strong style="font-size:0.78rem;color:${isLegacyWeb ? '#fde68a' : 'var(--accent)'};">🧾 Rodada salva para ${esc(run.periodo)} (${esc(engLabel)})</strong>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span style="font-size:0.71rem;color:var(--text-muted);">${(run.rows || []).length} linha(s) • Previsores: ${prevs.length ? esc(prevs.join(', ')) : 'não vinculados'}</span>
          ${legacyActionHtml}
          ${run.origem !== 'DRIVE_COLAB' ? clearBtn : ''}
        </div>
      </div>
    </div>`;
    return;
  }

  const prevsChips = (rec.previsoresIdentificados || []).length
    ? rec.previsoresIdentificados.map(p => `<span class="badge badge-info">${esc(p)}</span>`).join(' ')
    : '<span class="badge badge-warn">Nenhum previsor identificado</span>';

  const orig = rec.previsorOrigemCounts || {};
  const detOriginStr = tipo === 'AVISOS'
    ? `Assinatura no texto: ${orig.texto || 0} • Detalhe do dia: ${orig.detalhe || 0} • Sem previsor: ${orig.ausente || 0}`
    : `Detalhe (dt_prev/dt_alvo): ${orig.detalhe || 0} • Sem previsor: ${orig.ausente || 0}`;

  const sr = rec.sensoresResumo || null;
  const sensorsHtml = sr ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:5px;">
    ${sr.pnboiaCh11 ? `<span class="smm-sensor-pill">🛟 PNBOIA CH-11: ${sr.pnboiaCh11}</span>` : ''}
    ${sr.ship ? `<span class="smm-sensor-pill">🚢 SHIP: ${sr.ship}</span>` : ''}
    ${sr.metar ? `<span class="smm-sensor-pill">✈️ METAR: ${sr.metar}</span>` : ''}
    ${sr.plataforma ? `<span class="smm-sensor-pill">🛢️ Plataformas @10m: ${sr.plataforma}</span>` : ''}
    ${sr.simcosta ? `<span class="smm-sensor-pill">🛟 SiMCosta: ${sr.simcosta}</span>` : ''}
    ${sr.contingencia ? `<span class="smm-sensor-pill" style="border-color:var(--warn-border);color:var(--warn);">🌐 Contingência ERA5/OM: ${sr.contingencia}</span>` : ''}
    ${sr.naoObs ? `<span class="smm-sensor-pill" style="border-color:var(--border-strong);color:var(--text-muted);">⚪ Não Obs.: ${sr.naoObs}</span>` : ''}
    ${typeof rec.coberturaInSituPct === 'number' ? `<span class="smm-sensor-pill" style="border-color:var(--accent-border);color:var(--accent);">🎯 Cobertura In Situ: ${rec.coberturaInSituPct}%</span>` : ''}
  </div>` : '';
  const cov4 = rec.coberturaArquivos4Grupos || null;
  const cov4Html = cov4 ? `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:5px;font-size:0.71rem;">
    <strong>📦 Conferência dos 4 Grupos de Arquivos:</strong>
    <span class="badge ${cov4.primarioUsados > 0 ? 'badge-success' : 'badge-warn'}">${esc(cov4.primarioLabel || 'Boletins')}: ${cov4.primarioUsados}/${cov4.primarioTotal}</span>
    <span class="badge ${cov4.shipComTexto > 0 ? 'badge-success' : 'badge-warn'}">SHIP: ${cov4.shipComTexto}/${cov4.shipTotal} (${cov4.shipObs} obs.)</span>
    <span class="badge ${cov4.detalheDiasPrevisor > 0 ? 'badge-success' : 'badge-warn'}">Detalhe: ${cov4.detalheTotal} arq. (${cov4.detalheDiasPrevisor}d Prev.${cov4.detalheDiasAnalista ? ` / ${cov4.detalheDiasAnalista}d An.` : ''})</span>
  </div>` : '';
  const confHtml = Array.isArray(rec.alertasConfianca) && rec.alertasConfianca.length
    ? `<div style="font-size:0.72rem;color:var(--warn);margin-top:4px;font-weight:600;">🔎 <b>Auditoria de Confiança:</b> ${rec.alertasConfianca.map(esc).join(' • ')}</div>`
    : '';

  const usedFiles = rec.arquivosUsados || [];
  const ignoredFiles = rec.arquivosIgnorados || [];
  const missingInfo = rec.diasFaltantes || {};
  const missMsgs = [];
  if (missingInfo.boletins?.length) missMsgs.push(`Boletins sem dia: ${missingInfo.boletins.join(', ')}`);
  if (missingInfo.ship?.length) missMsgs.push(`SHIP sem dia: ${missingInfo.ship.join(', ')}`);

  el.innerHTML = `<div class="smm-receipt-box" style="${isLegacyWeb ? 'background:var(--warn-soft);border-color:var(--warn-border);' : ''}">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
      <strong style="font-size:0.80rem;color:${isLegacyWeb ? 'var(--warn)' : 'var(--success)'};">🧾 Recibo da Rodada — ${esc(rec.periodoLabel || rec.periodo)} (${esc(rec.executadoEmBR || '')}) • ${esc(engLabel)}</strong>
      <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:0.71rem;align-items:center;">
        <span class="badge badge-success">👤 ${esc(rec.executor || 'Supervisor')}</span>
        ${rec.revisoesPreservadas > 0 ? `<span class="badge badge-info">🛡️ ${rec.revisoesPreservadas} revisão(ões) preservada(s)</span>` : ''}
        ${legacyActionHtml}
        ${clearBtn}
      </div>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:0.73rem;margin-top:5px;">
      <span>📄 <b>${rec.qtdPrimario || 0}</b> ${tipo === 'AVISOS' ? 'aviso(s)' : 'boletim(ns)'}</span>
      <span>🚢 <b>${rec.qtdShipArquivos || 0}</b> arq. SHIP (<b>${rec.qtdShipObs || 0}</b> obs. decodificadas)</span>
      <span>📋 Detalhe: <b>${esc(rec.detalheResumo || 'Não utilizado')}</b></span>
      <span>📊 Total de linhas geradas: <b>${rec.totalLinhas || 0}</b></span>
    </div>
    ${cov4Html}
    ${sensorsHtml}
    ${confHtml}
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px;font-size:0.72rem;">
      <strong>👨‍✈️ Previsores:</strong> ${prevsChips}
      <span style="color:var(--text-muted);">(${esc(detOriginStr)})</span>
    </div>
    ${missMsgs.length ? `<div style="font-size:0.71rem;color:var(--warn);margin-top:4px;">⚠️ ${esc(missMsgs.join(' • '))}</div>` : ''}
    <details style="margin-top:6px;font-size:0.71rem;">
      <summary style="cursor:pointer;color:var(--accent);font-weight:700;">🔍 Detalhar arquivos usados (${usedFiles.length}) e ignorados (${ignoredFiles.length})</summary>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;">
        <div style="background:rgba(0,0,0,0.22);border-radius:6px;padding:6px 8px;max-height:140px;overflow:auto;">
          <strong style="color:#6ee7b7;">✅ Processados (${usedFiles.length})</strong>
          ${usedFiles.map(u => `<div>• [${esc(u.cat)}] <code>${esc(u.fileName)}</code></div>`).join('') || '<div>—</div>'}
        </div>
        <div style="background:rgba(0,0,0,0.22);border-radius:6px;padding:6px 8px;max-height:140px;overflow:auto;">
          <strong style="color:#fca5a5;">⏭️ Ignorados (${ignoredFiles.length})</strong>
          ${ignoredFiles.map(ig => `<div>• <code>${esc(ig.fileName)}</code> — ${esc(ig.motivo)}</div>`).join('') || '<div>Nenhum arquivo ignorado.</div>'}
        </div>
      </div>
    </details>
  </div>`;
}

function diagnosticarRodadasLegadasPreV44SMM() {
  const runs = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.runs)) ? sectionData.runs : [];
  const aud = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.auditoriaIncorretos)) ? sectionData.auditoriaIncorretos : [];
  const reTpl = /^SN_\d{8}_(?:CANCELAMENTO|AVISO|TEMPESTADE|RESSACA|NEVOEIRO|VENTO_FORTE|MAR_)/i;
  const legacyRuns = runs.filter(r => r && r.origem !== 'DRIVE_COLAB' && !String(r.engineVersion || '').startsWith('44'));
  const legacyPendAud = aud.filter(x => {
    if (!x || x.revisadoEm || String(x.statusAtual || '').startsWith('REVISADO')) return false;
    if (x.modulo === 'AVISOS' && reTpl.test(String(x.numAviso || ''))) return true;
    return legacyRuns.some(r => r.id === x.runId);
  });
  return { legacyRuns, legacyPendAud };
}

function renderizarBannersRodadasLegadasSMM() {
  if (typeof document === 'undefined') return;
  const { legacyRuns, legacyPendAud } = diagnosticarRodadasLegadasPreV44SMM();
  const ids = ['secAvisosLegacyBanner', 'secMeteoroLegacyBanner', 'secAuditLegacyBanner'];
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  if (!legacyRuns.length && !legacyPendAud.length) {
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.style.display = 'none'; el.innerHTML = ''; }
    });
    return;
  }
  const html = `
    <div style="flex:1;min-width:240px;">
      <strong>⚠️ Existem ${legacyRuns.length} rodada(s) gerada(s) pelo motor antigo/automático (pré-v44)</strong>
      ${legacyPendAud.length ? `com <b>${legacyPendAud.length}</b> item(ns) pendente(s) na Auditoria (incluindo possíveis falsos incorretos ou modelos em branco).` : ''}
      <span style="color:var(--text-muted);"> Limpar preserva 100% do histórico Colab e todas as revisões manuais já salvas.</span>
    </div>
    <button type="button" class="btn btn-xs btn-danger" style="font-weight:800;" onclick="limparRodadasAntigasPreV44SMM()">🧹 Limpar Rodadas Antigas (Pré-v44)</button>`;
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.innerHTML = html; el.style.display = 'flex'; }
  });
}

async function limparRodadasAntigasPreV44SMM(silencioso = false) {
  if (typeof sectionData === 'undefined' || !sectionData) return { removedRuns: 0, removedAud: 0 };
  const executar = async () => {
    const beforeRuns = (sectionData.runs || []).length;
    const beforeAud = (sectionData.auditoriaIncorretos || []).length;
    const legacyIds = new Set(
      (sectionData.runs || [])
        .filter(r => r && r.origem !== 'DRIVE_COLAB' && !String(r.engineVersion || '').startsWith('44'))
        .map(r => r.id)
    );
    const reTpl = /^SN_\d{8}_(?:CANCELAMENTO|AVISO|TEMPESTADE|RESSACA|NEVOEIRO|VENTO_FORTE|MAR_)/i;
    // Remove apenas rodadas web pré-v44 (preserva linhas manualmente editadas transformando-as ou mantendo só revisadas)
    sectionData.runs = (sectionData.runs || []).filter(r => !legacyIds.has(r?.id));
    sectionData.auditoriaIncorretos = (sectionData.auditoriaIncorretos || []).filter(x => {
      if (!x) return false;
      if (x.revisadoEm || String(x.statusAtual || '').startsWith('REVISADO')) return true;
      if (x.modulo === 'AVISOS' && reTpl.test(String(x.numAviso || ''))) return false;
      if (legacyIds.has(x.runId)) return false;
      return true;
    });
    if (typeof garantirListaAuditoriaIncorretos === 'function') garantirListaAuditoriaIncorretos();
    const removedRuns = beforeRuns - (sectionData.runs || []).length;
    const removedAud = beforeAud - (sectionData.auditoriaIncorretos || []).length;
    if (typeof currentAvisosRun !== 'undefined' && currentAvisosRun && legacyIds.has(currentAvisosRun.id)) currentAvisosRun = null;
    if (typeof currentMeteoroRun !== 'undefined' && currentMeteoroRun && legacyIds.has(currentMeteoroRun.id)) currentMeteoroRun = null;
    if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem({ skipMerge: true });
    if (typeof selecionarMesComparacaoSMM === 'function') {
      const pAv = document.getElementById('secAvisosPeriod')?.value;
      const pMm = document.getElementById('secMeteoroPeriod')?.value;
      if (pAv) selecionarMesComparacaoSMM('AVISOS', pAv);
      if (pMm) selecionarMesComparacaoSMM('METEOROMARINHA', pMm);
    }
    if (typeof renderizarAuditoriaIncorretos === 'function' && document.getElementById('secSubAuditoria')?.classList.contains('active')) {
      renderizarAuditoriaIncorretos();
    }
    if (typeof atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') atualizarGraficosEFichasSgqPosComparacaoSMM();
    renderizarBannersRodadasLegadasSMM();
    if (!silencioso && typeof mostrarToast === 'function') {
      mostrarToast(`🧹 Limpeza concluída: ${removedRuns} rodada(s) pré-v44 e ${removedAud} item(ns) pendente(s) removidos! Histórico Colab e revisões preservados.`);
    }
    return { removedRuns, removedAud };
  };

  if (!silencioso && typeof abrirConfirmacao === 'function') {
    const { legacyRuns, legacyPendAud } = diagnosticarRodadasLegadasPreV44SMM();
    abrirConfirmacao(
      '🧹 Limpar Rodadas Antigas (Pré-v44)',
      `Serão removidas ${legacyRuns.length} rodada(s) web gerada(s) antes da v44.0 e ${legacyPendAud.length} item(ns) pendente(s) não revisado(s) (incluindo modelos SN_*).\n\n✅ O histórico Colab e todas as revisões manuais já salvas permanecerão intactos.\n⏳ Os meses limpos voltarão para "AGUARDANDO COMPARAÇÃO".`,
      executar,
      '🧹 Confirmar Limpeza',
      true
    );
    return null;
  }
  return executar();
}

async function limparRodadaMesAtualSMM(tipo, periodo, silencioso = false) {
  const per = String(periodo || '').slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(per) || typeof sectionData === 'undefined' || !sectionData) return;
  const executar = async () => {
    sectionData.runs = (sectionData.runs || []).filter(r => !(r && r.tipo === tipo && String(r.periodo || '').slice(0, 7) === per && r.origem !== 'DRIVE_COLAB'));
    if (typeof garantirListaAuditoriaIncorretos === 'function') garantirListaAuditoriaIncorretos();
    if (tipo === 'AVISOS' && typeof currentAvisosRun !== 'undefined') currentAvisosRun = null;
    if (tipo === 'METEOROMARINHA' && typeof currentMeteoroRun !== 'undefined') currentMeteoroRun = null;
    if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem({ skipMerge: true });
    selecionarMesComparacaoSMM(tipo, per);
    if (typeof atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') atualizarGraficosEFichasSgqPosComparacaoSMM();
    if (!silencioso && typeof mostrarToast === 'function') {
      mostrarToast(`🧹 Rodada de ${per.slice(5, 7)}/${per.slice(0, 4)} limpa — mês voltou para AGUARDANDO COMPARAÇÃO.`);
    }
  };
  if (!silencioso && typeof abrirConfirmacao === 'function') {
    abrirConfirmacao(
      `🗑️ Limpar Rodada de ${per.slice(5, 7)}/${per.slice(0, 4)}`,
      `Remover a rodada salva de ${tipo === 'AVISOS' ? 'Avisos' : 'Meteoromarinha'} para ${per.slice(5, 7)}/${per.slice(0, 4)}?\n\nRevisões manuais já concluídas na Auditoria permanecem preservadas. Os itens pendentes não revisados serão removidos e o mês voltará para "AGUARDANDO COMPARAÇÃO".`,
      executar,
      '🗑️ Limpar Mês',
      true
    );
    return;
  }
  await executar();
}

function anexarRapidoParaMesComparacaoSMM(cat, tipo) {
  const per = String(document.getElementById(tipo === 'AVISOS' ? 'secAvisosPeriod' : 'secMeteoroPeriod')?.value || '').slice(0, 7);
  const dtEl = document.getElementById('svcUpDate');
  if (dtEl && /^\d{4}-\d{2}$/.test(per)) dtEl.value = `${per}-01`;
  if (cat === 'avisos') document.getElementById('secAvisosExtraInput')?.click();
  else if (cat === 'meteoromarinha') document.getElementById('secMeteoroExtraInput')?.click();
  else if (cat === 'ship') document.getElementById('secQuickShipInput')?.click();
  else if (cat === 'detalhe') document.getElementById('secQuickDetalheInput')?.click();
}

// -----------------------------------------------------------------------------
// 1.4 AUTO-RECUPERAÇÃO SILENCIOSA DA NUVEM AO ABRIR ÁREA EXCLUSIVA
// -----------------------------------------------------------------------------
async function verificarAutoRecuperacaoNuvemSMM() {
  if (smmAutoRecoveryChecked) return;
  if (typeof smmAuthSession === 'undefined' || !smmAuthSession?.isSupervisor) return;
  if (typeof sectionData === 'undefined' || !sectionData || (sectionData.files || []).length > 0) return;
  if (typeof pcSyncRunning !== 'undefined' && pcSyncRunning) return;
  smmAutoRecoveryChecked = true;
  if (typeof reindexarArquivosDaNuvemSecao === 'function') {
    await reindexarArquivosDaNuvemSecao({ silencioso: true });
    if ((sectionData.files || []).length > 0) {
      if (typeof renderizarPreflightComparacaoSMM === 'function') {
        renderizarPreflightComparacaoSMM('AVISOS');
        renderizarPreflightComparacaoSMM('METEOROMARINHA');
      }
    }
  }
}
