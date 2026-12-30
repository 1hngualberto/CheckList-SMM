// =============================================================================
// MÓDULO 36 (v40.0 — FASE 2):
// 1. MOTOR DE IA GOOGLE GEMINI (modelo atual: gemini-helium via Interactions API)
//    - Híbrido: tenta Edge Function smm-ai-meteo e usa fallback direto seguro
//      com chave salva em sectionData.aiCfg (sala smm-chm-secao com RLS Supervisor)
//    - Copiloto na Auditoria SGQ (✨ por linha e ✨ em lote — rascunho editável)
//    - Visão Multimodal Gemini p/ PDFs/Imagens escaneados em 🔎 Ler e Corrigir
//    - ✨ Resumo Executivo IA no Painel Comando e na Passagem de Serviço
// 2. ALERTAS PREDITIVOS DE SERVIÇO
//    - Aviso de Mau Tempo prestes a expirar (padrão ≤ 2h) sem renovação/cancelamento
//    - Divergência METAR/SPECI (SBRJ/SBGL) vs Alerta CNPA ativo (vento/TS/visib.)
// =============================================================================

const SMM_GEMINI_MODEL = 'gemini-helium';
const SMM_GEMINI_INTERACTIONS_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const SMM_PRED_CFG_KEY = 'smm_predictive_thresholds_v1';
const SMM_PRED_ACK_KEY = 'smm_predictive_alert_ack_v1';

let smmAiEdgeRetryAfterMs = 0;
let smmAiBatchBusy = false;
let smmAiBatchAbortCtrl = null;
let smmAiBatchCancelRequested = false;
let smmAiBatchProgress = { active: false, done: 0, total: 0, ok: 0 };
let smmAiModalContext = { mode: '', text: '' };
let smmPredTimerId = null;

function obterEstadoLoteIAAuditoria() {
  return { ...smmAiBatchProgress, busy: smmAiBatchBusy, cancelRequested: smmAiBatchCancelRequested };
}

function pararAnaliseIAAuditoria() {
  smmAiBatchCancelRequested = true;
  try { if (smmAiBatchAbortCtrl) smmAiBatchAbortCtrl.abort(); } catch (_) {}
  if (typeof renderizarBarraRevisorAuditoria === 'function') renderizarBarraRevisorAuditoria();
  if (typeof mostrarToast === 'function') {
    mostrarToast('⏹️ Interrompendo análise com IA (rascunhos já gerados serão mantidos)...');
  }
}

// -----------------------------------------------------------------------------
// 1) GESTÃO DA CHAVE GOOGLE GEMINI (EXCLUSIVA SUPERVISOR — ZERO localStorage)
// -----------------------------------------------------------------------------
function obterChaveGeminiSecao() {
  return String(typeof sectionData !== 'undefined' ? (sectionData?.aiCfg?.geminiApiKey || '') : '').trim();
}

function iaGeminiDisponivelSMM() {
  const edgeReady = Date.now() >= smmAiEdgeRetryAfterMs;
  return Boolean(obterChaveGeminiSecao() || (edgeReady && smmAuthSession?.access_token));
}

function atualizarStatusUiGeminiSMM() {
  const key = obterChaveGeminiSecao();
  const bdg = document.getElementById('secGeminiStatusBadge');
  if (bdg) {
    if (key) {
      bdg.className = 'badge badge-success';
      bdg.textContent = `🟢 Conectada (${SMM_GEMINI_MODEL})`;
    } else {
      bdg.className = 'badge badge-warn';
      bdg.textContent = '⚪ Aguardando chave';
    }
  }
  const inp = document.getElementById('secGeminiApiKeyInput');
  if (inp && key && !inp.value) {
    inp.placeholder = `Chave salva na nuvem (${key.slice(0, 6)}••••${key.slice(-4)}) — cole nova para substituir`;
  }
}

async function salvarChaveGeminiSecao() {
  if (!smmAuthSession?.isSupervisor || !sectionUnlocked) {
    mostrarToast('🔒 Somente Supervisores da Seção CH-12.2 podem configurar a chave da IA.');
    return;
  }
  const inp = document.getElementById('secGeminiApiKeyInput');
  const raw = String(inp?.value || '').trim();
  if (!raw) {
    mostrarToast('⚠️ Cole a chave da API Google AI Studio (começa com AIza...) antes de salvar.');
    inp?.focus();
    return;
  }
  if (raw.length < 20) {
    mostrarToast('⚠️ A chave informada parece curta demais. Verifique se copiou por completo do Google AI Studio.');
    inp?.focus();
    return;
  }
  sectionData.aiCfg = {
    ...(sectionData.aiCfg || {}),
    geminiApiKey: raw,
    model: SMM_GEMINI_MODEL,
    updatedBy: smmAuthSession.email || 'supervisor',
    updatedAt: new Date().toISOString()
  };
  if (inp) inp.value = '';
  const ok = await salvarDadosSecaoNuvem();
  atualizarStatusUiGeminiSMM();
  if (typeof registrarAuditLogSMM === 'function') {
    registrarAuditLogSMM('IA_GEMINI', 'CONFIG_API_KEY', SMM_GEMINI_MODEL, 'Chave da API Google Gemini atualizada na sala restrita de Supervisores');
  }
  mostrarToast(ok
    ? `✅ Chave Google Gemini (${SMM_GEMINI_MODEL}) salva com segurança na área de Supervisores! Clique em "🧪 Testar IA".`
    : '⚠️ Chave salva na sessão, mas houve erro ao sincronizar com o Supabase.');
}

async function removerChaveGeminiSecao() {
  if (!smmAuthSession?.isSupervisor || !sectionUnlocked) return;
  abrirConfirmacao(
    '🗑️ Remover Chave Google Gemini',
    'Deseja apagar a chave da API Google Gemini salva na Seção CH-12.2?',
    async () => {
      sectionData.aiCfg = {};
      await salvarDadosSecaoNuvem();
      const inp = document.getElementById('secGeminiApiKeyInput');
      if (inp) { inp.value = ''; inp.placeholder = 'Cole aqui sua chave gratuita do Google AI Studio (AIza...)'; }
      atualizarStatusUiGeminiSMM();
      mostrarToast('🗑️ Chave Google Gemini removida.');
    },
    'Remover Chave',
    true
  );
}

// -----------------------------------------------------------------------------
// 2) CLIENTE INTERACTIONS API (gemini-helium — REST + FALLBACK EDGE FUNCTION)
// -----------------------------------------------------------------------------
function extrairTextoInteracaoGemini(respObj) {
  if (!respObj || typeof respObj !== 'object') return '';
  if (typeof respObj.output_text === 'string' && respObj.output_text.trim()) {
    return respObj.output_text.trim();
  }
  const steps = Array.isArray(respObj.steps) ? respObj.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const st = steps[i];
    if (st && st.type === 'model_output' && Array.isArray(st.content)) {
      const txt = st.content
        .filter(c => c && c.type === 'text' && typeof c.text === 'string')
        .map(c => c.text)
        .join('')
        .trim();
      if (txt) return txt;
    }
  }
  return '';
}

function extrairJsonSeguroGemini(txt) {
  if (!txt) return null;
  const clean = String(txt).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(clean);
  } catch (e) {
    const m = clean.match(/\{[\s\S]*\}/);
    if (m) {
      try { return JSON.parse(m[0]); } catch (e2) {}
    }
    return null;
  }
}

function bytesParaBase64SeguroIA(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
  }
  return btoa(bin);
}

async function executarInteracaoGeminiSMM({ action = 'geral', systemInstruction = '', input = '', jsonSchema = null, supervisorOnly = true, signal = null } = {}) {
  if (signal?.aborted) {
    return { ok: false, aborted: true, error: 'Análise interrompida pelo usuário.' };
  }
  if (supervisorOnly && (!smmAuthSession?.access_token || !smmAuthSession?.isSupervisor)) {
    return { ok: false, error: 'Esta função de IA é exclusiva para Supervisores autenticados da Seção CH-12.2.' };
  }
  await (typeof renovarTokenSupabaseAuthSePreciso === 'function' ? renovarTokenSupabaseAuthSePreciso() : Promise.resolve());
  if (signal?.aborted) {
    return { ok: false, aborted: true, error: 'Análise interrompida pelo usuário.' };
  }

  const fetchAi = typeof smmFetchComTimeoutIntegral === 'function'
    ? (u, o) => smmFetchComTimeoutIntegral(u, o, 35000)
    : (u, o) => fetch(u, o);

  // 0) v56.3 — Via Principal: Proxy Multi-IA no Cloudflare Worker (/proxy/ai)
  //    Funciona para Operadores (BPME/Ajuda) e Supervisores, zero CORS, rodízio automático Gemini + ChatGPT
  const workerBase = String(typeof window !== 'undefined' ? (window.SMM_R2_GATEWAY_URL_V50 || '') : '').replace(/\/+$/, '');
  if (workerBase && smmAuthSession?.access_token) {
    try {
      const workerPayload = {
        action,
        system_instruction: systemInstruction,
        input,
        json_schema: jsonSchema,
        expect_json: Boolean(jsonSchema || action === 'bpme_parse')
      };
      if (smmAuthSession.isSupervisor) {
        const localProvs = obterListaProvedoresAiSecaoV56();
        if (localProvs.length) workerPayload.fallback_providers = localProvs;
      }
      const fetchOptsW = {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${smmAuthSession.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(workerPayload)
      };
      if (signal) fetchOptsW.signal = signal;
      const rW = await fetchAi(`${workerBase}/proxy/ai`, fetchOptsW);
      if (rW.status !== 404) {
        const jW = await rW.json().catch(() => ({}));
        if (rW.ok && jW?.ok) {
          return {
            ok: true,
            via: jW.via || 'worker_ai_proxy',
            provider: jW.provider || 'gemini',
            label: jW.label || '',
            model: jW.model || SMM_GEMINI_MODEL,
            text: jW.text || '',
            json: jW.json || (jsonSchema ? extrairJsonSeguroGemini(jW.text) : null),
            attempts: jW.attempts || []
          };
        }
        // Se for erro definitivo de auth/falta de chave e não houver fallback local de supervisor, retorna direto
        if (!smmAuthSession.isSupervisor || !obterListaProvedoresAiSecaoV56().length) {
          return {
            ok: false,
            needsKey: Boolean(jW?.needsKey),
            attempts: jW?.attempts || [],
            error: jW?.error || `Gateway Multi-IA retornou HTTP ${rW.status}`
          };
        }
      }
    } catch (eW) {
      if (eW?.name === 'AbortError' || signal?.aborted) {
        return { ok: false, aborted: true, error: 'Análise interrompida pelo usuário.' };
      }
    }
  }
  if (signal?.aborted) {
    return { ok: false, aborted: true, error: 'Análise interrompida pelo usuário.' };
  }

  // 1) Tenta Edge Function smm-ai-meteo (legado, se disponível)
  if (Date.now() >= smmAiEdgeRetryAfterMs && cloudSyncCfg?.url && cloudSyncCfg?.anonKey && smmAuthSession?.access_token) {
    try {
      const fetchOptsFn = {
        method: 'POST',
        headers: {
          'apikey': cloudSyncCfg.anonKey,
          'Authorization': `Bearer ${smmAuthSession.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action,
          system_instruction: systemInstruction,
          input,
          json_schema: jsonSchema
        })
      };
      if (signal) fetchOptsFn.signal = signal;
      const rFn = await fetchAi(`${cloudSyncCfg.url.replace(/\/+$/, '')}/functions/v1/smm-ai-meteo`, fetchOptsFn);
      if (rFn.status === 404) {
        smmAiEdgeRetryAfterMs = Date.now() + 5 * 60 * 1000;
      } else {
        const jFn = await rFn.json().catch(() => ({}));
        if (rFn.ok && jFn?.ok) {
          smmAiEdgeRetryAfterMs = 0;
          return {
            ok: true,
            via: 'edge_function',
            model: jFn.model || SMM_GEMINI_MODEL,
            text: jFn.text || '',
            json: jFn.json || (jsonSchema ? extrairJsonSeguroGemini(jFn.text) : null)
          };
        }
        // Se a Edge Function respondeu erro explícito diferente de falta de chave, tenta fallback se tiver chave local
        if (!obterChaveGeminiSecao()) {
          return { ok: false, error: jFn?.error || `Edge Function smm-ai-meteo retornou HTTP ${rFn.status}` };
        }
      }
    } catch (e) {
      if (e?.name === 'AbortError' || signal?.aborted) {
        return { ok: false, aborted: true, error: 'Análise interrompida pelo usuário.' };
      }
      smmAiEdgeRetryAfterMs = Date.now() + 60 * 1000;
    }
  }
  if (signal?.aborted) {
    return { ok: false, aborted: true, error: 'Análise interrompida pelo usuário.' };
  }

  // 2) Fallback direto para Supervisores percorrendo toda a fila Multi-IA local (Gemini + OpenAI)
  const localQueue = obterListaProvedoresAiSecaoV56();
  if (!localQueue.length) {
    return {
      ok: false,
      needsKey: true,
      error: 'Nenhuma API de IA configurada ainda. Clique em ⚙️ APIs IA (ou ⚙️ Configurações → 🤖 APIs de IA) para cadastrar chaves Google Gemini ou ChatGPT.'
    };
  }

  const attempts = [];
  for (let i = 0; i < localQueue.length; i++) {
    const prov = localQueue[i];
    if (signal?.aborted) return { ok: false, aborted: true, error: 'Análise interrompida pelo usuário.' };
    try {
      const expectJson = Boolean(jsonSchema || action === 'bpme_parse');
      let resDirect;
      if (prov.provider === 'openai') {
        const msgs = [];
        if (systemInstruction) msgs.push({ role: 'system', content: systemInstruction });
        if (Array.isArray(input)) {
          const content = input.map((p) => (p?.type === 'image' && p.data
            ? { type: 'image_url', image_url: { url: `data:${p.mime_type || 'image/png'};base64,${p.data}` } }
            : { type: 'text', text: String(p?.text || '') }));
          msgs.push({ role: 'user', content });
        } else {
          msgs.push({ role: 'user', content: String(input || '') });
        }
        const oBody = { model: prov.model || 'gpt-4o-mini', messages: msgs };
        if (expectJson) oBody.response_format = { type: 'json_object' };
        const optsO = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${prov.apiKey}` }, body: JSON.stringify(oBody) };
        if (signal) optsO.signal = signal;
        const rO = await fetchAi('https://api.openai.com/v1/chat/completions', optsO);
        const jO = await rO.json().catch(() => ({}));
        if (!rO.ok) {
          attempts.push({ provider: 'openai', label: prov.label, model: prov.model, status: rO.status, error: jO?.error?.message || `HTTP ${rO.status}` });
          continue;
        }
        const text = String(jO?.choices?.[0]?.message?.content || '').trim();
        resDirect = { ok: true, via: 'direct_openai', provider: 'openai', label: prov.label, model: prov.model || 'gpt-4o-mini', text, json: expectJson ? extrairJsonSeguroGemini(text) : null, attempts };
      } else {
        const gModel = encodeURIComponent(prov.model || 'gemini-2.5-flash');
        const parts = Array.isArray(input)
          ? input.map((p) => ((p?.type === 'image' || p?.type === 'document') && p.data
            ? { inline_data: { mime_type: p.mime_type || 'image/png', data: String(p.data) } }
            : { text: String(p?.text || '') }))
          : [{ text: String(input || '') }];
        const gBody = { contents: [{ role: 'user', parts }] };
        if (systemInstruction) gBody.systemInstruction = { parts: [{ text: systemInstruction }] };
        if (expectJson) gBody.generationConfig = { responseMimeType: 'application/json' };
        const optsG = { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': prov.apiKey }, body: JSON.stringify(gBody) };
        if (signal) optsG.signal = signal;
        const rG = await fetchAi(`https://generativelanguage.googleapis.com/v1beta/models/${gModel}:generateContent`, optsG);
        const jG = await rG.json().catch(() => ({}));
        if (!rG.ok) {
          attempts.push({ provider: 'gemini', label: prov.label, model: prov.model, status: rG.status, error: jG?.error?.message || `HTTP ${rG.status}` });
          continue;
        }
        const text = (jG?.candidates?.[0]?.content?.parts || []).map((p) => p?.text || '').join('').trim();
        resDirect = { ok: true, via: 'direct_gemini', provider: 'gemini', label: prov.label, model: prov.model || 'gemini-2.5-flash', text, json: expectJson ? extrairJsonSeguroGemini(text) : null, attempts };
      }
      if (resDirect && resDirect.ok) return resDirect;
    } catch (e) {
      if (e?.name === 'AbortError' || signal?.aborted) return { ok: false, aborted: true, error: 'Análise interrompida pelo usuário.' };
      attempts.push({ provider: prov.provider, label: prov.label, model: prov.model, status: 0, error: String(e?.message || e) });
    }
  }
  const lastErr = attempts.length ? attempts[attempts.length - 1].error : 'Todas as APIs falharam.';
  return { ok: false, error: `Todas as ${attempts.length} API(s) falharam (${lastErr}).`, attempts };
}

function orientarConfiguracaoGeminiSMM(errMsg = '') {
  mostrarToast(`🤖 ${errMsg || 'Configure sua chave gratuita do Google Gemini em ⚙️ Admin & Sistema.'}`);
  if (smmAuthSession?.isSupervisor && sectionUnlocked) {
    if (!document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
      abrirWorkspaceSecao();
    }
    trocarSubAbaSecao('tarefas');
    trocarSubPainelTarefas('geral');
    setTimeout(() => document.getElementById('secGeminiApiKeyInput')?.focus(), 180);
  }
}

async function testarConexaoGeminiSMM() {
  const btn = document.getElementById('btnTestGeminiSMM');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Testando...'; }
  try {
    const res = await executarInteracaoGeminiSMM({
      action: 'ping_ai',
      systemInstruction: 'Você é o assistente técnico do Serviço Meteorológico Marinho (SMM / CHM). Seja ultraconciso.',
      input: 'Responda exatamente: OK CH-12.2 — IA Gemini operacional.',
      supervisorOnly: true
    });
    if (res.ok) {
      mostrarToast(`✅ Conexão IA OK (${res.model} via ${res.via === 'edge_function' ? 'Edge Function' : 'Interactions API'}): ${res.text.slice(0, 80)}`);
    } else {
      mostrarToast(`⚠️ Falha no teste IA: ${res.error}`);
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🧪 Testar IA'; }
  }
}

// -----------------------------------------------------------------------------
// 3) COPILOTO IA NA AUDITORIA SGQ (✨ POR LINHA E ✨ EM LOTE — RASCUNHO EDITÁVEL)
// -----------------------------------------------------------------------------
const SMM_AUDIT_IA_SCHEMA = {
  type: 'object',
  properties: {
    classificacao_sugerida: {
      type: 'string',
      enum: ['CORRETO', 'ACEITÁVEL', 'NÃO OBSERVADO', 'INCORRETO'],
      description: 'Veredito técnico sugerido para reclassificação SGQ.'
    },
    justificativa_tecnica: {
      type: 'string',
      description: 'Justificativa técnica objetiva em português (padrão CHM/SGQ, 1 a 2 frases curtas, máx. 180 caracteres).'
    },
    evidencia_recomendada: {
      type: 'string',
      description: 'Fonte comprobatória sugerida (ex.: Passagem ASCAT, Carta Sinótica 12Z, Boia PNBOIA, Boia SiMCosta, Navio MB / SHIP, Imagem GOES-19, METAR / SPECI).'
    }
  },
  required: ['classificacao_sugerida', 'justificativa_tecnica', 'evidencia_recomendada']
};

async function gerarSugestaoItemAuditoriaIA(it, signal = null) {
  const sys = 'Você é meteorologista auditor sênior do Centro de Hidrografia da Marinha (CHM / Seção CH-12.2 / METAREA V). '
    + 'Analise itens marcados automaticamente como INCORRETO na verificação SGQ de Avisos de Mau Tempo (IAAMT) ou Meteoromarinha. '
    + 'Seja tecnicamente rigoroso e conservador: só sugira CORRETO ou ACEITÁVEL quando o diagnóstico indicar limitação observacional clara '
    + '(ex.: boia costeira não representativa de área oceânica, apenas METAR em terra, sem dado in situ, ou divergência limítrofe passível de conferência em ASCAT/carta); '
    + 'caso a divergência seja clara em dado marinho representativo, mantenha INCORRETO ou sugira NÃO OBSERVADO se não houver observação válida. '
    + 'Responda exclusivamente no JSON solicitado em português técnico naval conciso.';

  const prompt = `Item de Auditoria SGQ (${it.modulo || 'AVISOS'}):
- Referência/Aviso: ${it.modulo === 'AVISOS' ? (it.numAviso || 'S/N') : `${it.dataBR || it.data} ${it.prazo || ''}`}
- Área METAREA V: ${it.area || '—'}
- Tipo / Parâmetro: ${it.modulo === 'AVISOS' ? (it.tipo || '—') : (it.parametro || '—')}
- Vigência: ${it.vigencia || it.dataBR || '—'}
- Previsto: ${it.previsto || '—'}
- Observado: ${it.observado || '—'}
- Desvio: ${it.desvio || '—'}
- Fonte observacional atual: ${it.fonte || '—'}
- Diagnóstico automático: ${it.diagnostico || '—'}

Gere o rascunho técnico de auditoria para conferência do Revisor da Seção CH-12.2.`;

  return executarInteracaoGeminiSMM({
    action: 'sugerir_auditoria',
    systemInstruction: sys,
    input: prompt,
    jsonSchema: SMM_AUDIT_IA_SCHEMA,
    supervisorOnly: true,
    signal
  });
}

async function sugerirLinhaAuditoriaComIA(itemId) {
  const revAuth = typeof obterRevisorAutenticadoCH122 === 'function' ? obterRevisorAutenticadoCH122() : { autorizado: false, motivo: 'Acesso restrito.' };
  if (!revAuth.autorizado) {
    mostrarToast(`🔒 ${revAuth.motivo}`);
    return;
  }
  const it = (sectionData?.auditoriaIncorretos || []).find(x => x.id === itemId);
  if (!it) return;

  if (!auditReviewerSession?.ativo && typeof iniciarSessaoRevisaoAuditoria === 'function') {
    iniciarSessaoRevisaoAuditoria();
  }

  const btn = document.getElementById(`aud_ai_btn_${itemId}`);
  if (btn) { btn.disabled = true; btn.textContent = '⏳'; }
  const ownCtrl = (!smmAiBatchBusy && typeof AbortController !== 'undefined') ? new AbortController() : null;
  if (ownCtrl) {
    smmAiBatchAbortCtrl = ownCtrl;
    smmAiBatchCancelRequested = false;
  }
  try {
    const res = await gerarSugestaoItemAuditoriaIA(it, ownCtrl?.signal || null);
    if (res.aborted) {
      mostrarToast('⏹️ Análise individual com IA interrompida.');
      return;
    }
    if (!res.ok) {
      if (res.needsKey) orientarConfiguracaoGeminiSMM(res.error);
      else mostrarToast(`⚠️ IA Auditoria: ${res.error}`);
      return;
    }
    const obj = res.json;
    if (!obj || !obj.classificacao_sugerida) {
      mostrarToast('⚠️ A IA retornou formato inesperado. Tente novamente.');
      return;
    }
    const clsEl = document.getElementById(`aud_cls_${itemId}`);
    const jusEl = document.getElementById(`aud_jus_${itemId}`);
    const eviEl = document.getElementById(`aud_evi_${itemId}`);
    if (clsEl) clsEl.value = obj.classificacao_sugerida;
    if (jusEl) jusEl.value = String(obj.justificativa_tecnica || '').slice(0, 260);
    if (eviEl) eviEl.value = String(obj.evidencia_recomendada || '').slice(0, 120);
    if (typeof registrarRascunhoAuditoria === 'function') registrarRascunhoAuditoria(itemId);
    if (typeof registrarAuditLogSMM === 'function') {
      registrarAuditLogSMM('IA_GEMINI', 'SUGERIR_AUDITORIA', String(it.numAviso || it.data || itemId), `Sugestão IA (${obj.classificacao_sugerida}) gerada para revisão de ${revAuth.nome}`);
    }
    mostrarToast(`✨ Sugestão IA preenchida (${obj.classificacao_sugerida}) — confira os campos e clique em 💾 para aplicar!`);
  } finally {
    if (ownCtrl && smmAiBatchAbortCtrl === ownCtrl) smmAiBatchAbortCtrl = null;
    if (btn) { btn.disabled = false; btn.textContent = '✨'; }
  }
}

async function sugerirLoteAuditoriaComIA() {
  if (smmAiBatchBusy) return;
  const revAuth = typeof obterRevisorAutenticadoCH122 === 'function' ? obterRevisorAutenticadoCH122() : { autorizado: false, motivo: 'Acesso restrito.' };
  if (!revAuth.autorizado) {
    mostrarToast(`🔒 ${revAuth.motivo}`);
    return;
  }
  if (!auditReviewerSession?.ativo && typeof iniciarSessaoRevisaoAuditoria === 'function') {
    iniciarSessaoRevisaoAuditoria();
  }

  // Coleta até 6 linhas pendentes atualmente visíveis na tabela de Auditoria
  const rows = Array.from(document.querySelectorAll('#secAuditTableBody tr[id^="aud_row_"]'));
  const targetIds = [];
  for (const tr of rows) {
    const id = tr.id.replace('aud_row_', '');
    const it = (sectionData?.auditoriaIncorretos || []).find(x => x.id === id);
    if (!it) continue;
    const isRev = String(it.statusAtual || '').startsWith('REVISADO');
    const jaTemRasc = Boolean(auditReviewerSession?.drafts?.[id]?.cls);
    if (!isRev && !jaTemRasc) targetIds.push(id);
    if (targetIds.length >= 6) break;
  }
  if (!targetIds.length) {
    mostrarToast('ℹ️ Nenhuma linha pendente sem rascunho visível neste filtro.');
    return;
  }

  smmAiBatchBusy = true;
  smmAiBatchCancelRequested = false;
  smmAiBatchProgress = { active: true, done: 0, total: targetIds.length, ok: 0 };
  if (typeof renderizarBarraRevisorAuditoria === 'function') renderizarBarraRevisorAuditoria();
  mostrarToast(`✨ Gerando sugestões técnicas com IA Gemini para ${targetIds.length} linha(s) pendente(s)...`);
  let okCount = 0;
  try {
    for (let i = 0; i < targetIds.length; i++) {
      if (smmAiBatchCancelRequested) break;
      const id = targetIds[i];
      const it = (sectionData?.auditoriaIncorretos || []).find(x => x.id === id);
      if (!it) continue;
      smmAiBatchAbortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const res = await gerarSugestaoItemAuditoriaIA(it, smmAiBatchAbortCtrl?.signal || null);
      if (res.aborted || smmAiBatchCancelRequested) {
        break;
      }
      if (!res.ok) {
        if (res.needsKey) { orientarConfiguracaoGeminiSMM(res.error); break; }
        mostrarToast(`⚠️ Lote IA interrompido (${okCount} preenchida(s)): ${res.error}`);
        break;
      }
      const obj = res.json;
      if (obj?.classificacao_sugerida) {
        const clsEl = document.getElementById(`aud_cls_${id}`);
        const jusEl = document.getElementById(`aud_jus_${id}`);
        const eviEl = document.getElementById(`aud_evi_${id}`);
        if (clsEl) clsEl.value = obj.classificacao_sugerida;
        if (jusEl) jusEl.value = String(obj.justificativa_tecnica || '').slice(0, 260);
        if (eviEl) eviEl.value = String(obj.evidencia_recomendada || '').slice(0, 120);
        if (typeof registrarRascunhoAuditoria === 'function') registrarRascunhoAuditoria(id);
        okCount++;
      }
      smmAiBatchProgress.done = i + 1;
      smmAiBatchProgress.ok = okCount;
      if (typeof renderizarBarraRevisorAuditoria === 'function') renderizarBarraRevisorAuditoria();
    }
    if (smmAiBatchCancelRequested) {
      mostrarToast(`⏹️ Análise com IA interrompida — ${okCount} rascunho(s) já preenchido(s) mantido(s).`);
    } else if (okCount > 0) {
      mostrarToast(`✨ ${okCount} rascunho(s) sugerido(s) pela IA Gemini! Revise cada linha e clique em "✅ Aplicar".`);
    }
  } finally {
    smmAiBatchBusy = false;
    smmAiBatchAbortCtrl = null;
    smmAiBatchProgress = { active: false, done: 0, total: 0, ok: 0 };
    if (typeof renderizarBarraRevisorAuditoria === 'function') renderizarBarraRevisorAuditoria();
  }
}

// -----------------------------------------------------------------------------
// 4) VISÃO MULTIMODAL GEMINI PARA PDFs/IMAGENS ESCANEADOS EM "🔎 LER E CORRIGIR"
// -----------------------------------------------------------------------------
const SMM_OCR_AVISO_SCHEMA = {
  type: 'object',
  properties: {
    eh_modelo_em_branco: { type: 'boolean' },
    numero_aviso: { type: 'string', description: 'Apenas o número inteiro do aviso (ex.: 865), vazio se S/N ou modelo.' },
    ano_aviso: { type: 'string', description: 'Ano com 4 dígitos (ex.: 2026 ou 2027).' },
    data_referencia_iso: { type: 'string', description: 'Data de emissão/início no formato YYYY-MM-DD, se visível.' },
    tipo_fenomeno: { type: 'string', description: 'Tipo oficial do aviso (VENTO FORTE, VENTO MUITO FORTE, MAR GROSSO, MAR MUITO GROSSO, RESSACA, NEVOEIRO, TEMPESTADE, CANCELAMENTO).' },
    areas_metarea_v: { type: 'array', items: { type: 'string' }, description: 'Áreas METAREA V citadas (ALFA, BRAVO, CHARLIE, DELTA, ECHO, FOXTROT, GOLF, HOTEL, SUL OCEANICA, NORTE OCEANICA).' },
    texto_transcrito: { type: 'string', description: 'Transcrição limpa do texto principal do Aviso de Mau Tempo.' }
  },
  required: ['eh_modelo_em_branco', 'numero_aviso', 'ano_aviso', 'tipo_fenomeno', 'areas_metarea_v', 'texto_transcrito']
};

async function extrairAvisoEscaneadoComGemini(bytes, mimeType = 'application/pdf', fileName = 'aviso.pdf') {
  if (!bytes || !bytes.length) return { ok: false, error: 'Arquivo vazio.' };
  const isPdf = String(mimeType || '').includes('pdf') || /\.pdf$/i.test(fileName);
  const mime = isPdf ? 'application/pdf' : (String(mimeType || '').startsWith('image/') ? mimeType : 'image/png');
  const b64 = bytesParaBase64SeguroIA(bytes);

  const res = await executarInteracaoGeminiSMM({
    action: 'ocr_aviso_pdf',
    systemInstruction: 'Você extrai metadados e transcrição limpa de Avisos de Mau Tempo da Marinha do Brasil (CHM / METAREA V). Se for um modelo em branco com XXX/XX ou fraseologia sem número real, marque eh_modelo_em_branco=true.',
    input: [
      { type: isPdf ? 'document' : 'image', data: b64, mime_type: mime },
      { type: 'text', text: `Leia este documento escaneado ("${fileName}") e extraia número do aviso, ano, data ISO, tipo do fenômeno, áreas da METAREA V e o texto principal transcrito.` }
    ],
    jsonSchema: SMM_OCR_AVISO_SCHEMA,
    supervisorOnly: true
  });
  return res;
}

// -----------------------------------------------------------------------------
// 5) ✨ RESUMO EXECUTIVO IA (PAINEL COMANDO & PASSAGEM DE SERVIÇO)
// -----------------------------------------------------------------------------
function abrirModalResultadoIASMM(titulo, texto, mode = 'comando') {
  smmAiModalContext = { mode, text: texto };
  const ttl = document.getElementById('aiBriefingModalTitle');
  const ta = document.getElementById('aiBriefingOutputText');
  const foot = document.getElementById('aiBriefingModalFoot');
  if (ttl) ttl.textContent = titulo;
  if (ta) ta.value = texto;
  if (foot) {
    if (mode === 'comando') {
      foot.innerHTML = `
        <button type="button" class="btn" onclick="fecharModal('smmAiResultBackdrop')">Fechar</button>
        <button type="button" class="btn btn-info" onclick="copiarTexto(document.getElementById('aiBriefingOutputText')?.value||'','📋 Briefing Executivo IA copiado!')">📋 Copiar Briefing</button>
        <button type="button" class="btn btn-warn" style="font-weight:800;" onclick="enviarResumoIAParaNotasApresentacao()">📽️ Anexar na Apresentação Trimestral</button>`;
    } else {
      foot.innerHTML = `
        <button type="button" class="btn" onclick="fecharModal('smmAiResultBackdrop')">Fechar</button>
        <button type="button" class="btn btn-info" onclick="copiarTexto(document.getElementById('aiBriefingOutputText')?.value||'','📋 Resumo IA copiado!')">📋 Copiar Resumo</button>
        <button type="button" class="btn btn-success" style="font-weight:800;" onclick="inserirResumoIANoCampoFPassagem()">📝 Inserir no Campo F (Novidades)</button>`;
    }
  }
  document.getElementById('smmAiResultBackdrop')?.classList.add('open');
}

async function enviarResumoIAParaNotasApresentacao() {
  const txt = (document.getElementById('aiBriefingOutputText')?.value || '').trim();
  if (!txt) return;
  const atual = String(sectionData?.cmdApresentacaoNotes || '').trim();
  sectionData.cmdApresentacaoNotes = atual ? `${atual}\n\n--- BRIEFING IA (${formatDateBR(formatDateISO(new Date()))}) ---\n${txt}` : txt;
  await salvarDadosSecaoNuvem();
  fecharModal('smmAiResultBackdrop');
  if (typeof trocarSubPainelComando === 'function') trocarSubPainelComando('apresentacao');
  mostrarToast('📽️ Briefing IA anexado nas notas da Apresentação Trimestral!');
}

function inserirResumoIANoCampoFPassagem() {
  const txt = (document.getElementById('aiBriefingOutputText')?.value || '').trim();
  if (!txt) return;
  const inp = document.getElementById('psObsDiaInput');
  if (inp) {
    const prev = inp.value.trim();
    inp.value = prev ? `${prev}\n\n${txt}` : txt;
    if (typeof atualizarNotaPassagem === 'function') atualizarNotaPassagem('obsDia', inp.value);
  }
  fecharModal('smmAiResultBackdrop');
  mostrarToast('📝 Resumo IA inserido no Campo F da Passagem de Serviço!');
}

async function gerarResumoExecutivoComandoIA() {
  if (!smmAuthSession?.isSupervisor || !sectionUnlocked) {
    mostrarToast('🔒 Acesso restrito a Supervisores CH-12.2.');
    return;
  }
  if (typeof coletarDadosExecutivosComando !== 'function') {
    mostrarToast('⚠️ Painel Comando ainda não carregado.');
    return;
  }
  mostrarToast('✨ Gerando Briefing Executivo com IA Google Gemini...');
  const d = coletarDadosExecutivosComando(typeof secCmdSelectedYear !== 'undefined' ? secCmdSelectedYear : null);
  const topDiags = {};
  (sectionData?.auditoriaIncorretos || []).filter(x => !String(x.statusAtual || '').startsWith('REVISADO')).forEach(x => {
    const k = String(x.diagnostico || 'Outros').split('(')[0].trim();
    topDiags[k] = (topDiags[k] || 0) + 1;
  });
  const topDiagsTxt = Object.entries(topDiags).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k}: ${v}`).join('; ') || 'Nenhum pendente';

  const prompt = `Elabore um Briefing Executivo conciso em português do Brasil (máx. 18 linhas, estilo Marinha do Brasil / CHM) para o Chefe da Seção CH-12.2 apresentar ao Comandante sobre o Ciclo SGQ ${d.fYear}:
- Avisos de Mau Tempo (IAAMT — meta >= 85%): ${d.av.proj.pct != null ? d.av.proj.pct.toFixed(1) + '%' : 'Sem dados'} (${d.av.ok}/${d.av.aval} C/A; I=${d.av.i}; tendência: ${d.av.trend.label}; projeção: ${d.av.proj.texto})
- Meteoromarinha 24H (meta >= 95%): ${d.mm24.proj.pct != null ? d.mm24.proj.pct.toFixed(1) + '%' : 'Sem dados'} (${d.mm24.st.c + d.mm24.st.a}/${d.mm24.st.aval}; projeção: ${d.mm24.proj.texto})
- Meteoromarinha 48H (meta >= 95%): ${d.mm48.proj.pct != null ? d.mm48.proj.pct.toFixed(1) + '%' : 'Sem dados'} (${d.mm48.st.c + d.mm48.st.a}/${d.mm48.st.aval}; projeção: ${d.mm48.proj.texto})
- Auditoria de Incorretos: ${d.audit.rev} revisados / ${d.audit.pend} pendentes (principais causas pendentes: ${topDiagsTxt})
- Alertas CNPA (Baía de Guanabara): ${d.cnpa.total} no acervo (${d.cnpa.pend} pendentes de conferência)

Estruture em 3 blocos curtos: (1) Panorama de Metas SGQ, (2) Pontos de Atenção / Auditoria e (3) Recomendações Práticas para o Trimestre.`;

  const res = await executarInteracaoGeminiSMM({
    action: 'resumo_comando',
    systemInstruction: 'Você é assessor técnico sênior do Serviço Meteorológico Marinho (CHM / Seção CH-12.2). Redija textos objetivos, formais e claros em português do Brasil, sem inventar números fora dos dados fornecidos.',
    input: prompt,
    supervisorOnly: true
  });
  if (!res.ok) {
    if (res.needsKey) orientarConfiguracaoGeminiSMM(res.error);
    else mostrarToast(`⚠️ Briefing IA: ${res.error}`);
    return;
  }
  abrirModalResultadoIASMM(`✨ Briefing Executivo IA — Ciclo SGQ ${d.fYear} (${res.model})`, res.text, 'comando');
}

async function gerarResumoPassagemTurnoIA() {
  mostrarToast('✨ Redigindo Resumo de Passagem de Serviço com IA Gemini...');
  const tasks = state?.tasks || [];
  const doneCnt = tasks.filter(t => t.done).length;
  const pct = tasks.length ? Math.round((doneCnt / tasks.length) * 100) : 0;
  const bpmes = (state?.bpmes || []).filter(b => b.cat !== 'AGUARDANDO');
  const bpmePendPortal = (state?.bpmes || []).filter(b => b.addPortal === 'NÃO' || b.addPortal === 'NAO').map(b => b.name);
  const avariasAbertas = (state?.avarias || []).filter(a => !a.resolved).map(a => a.desc);
  const atrasos = String(state?.passagem?.atrasos || '').trim();
  const avisosTxt = String(document.getElementById('avisosEmitidosInput')?.value || state?.avisosEmitidos || '').trim();
  const obsAtuais = String(document.getElementById('psObsDiaInput')?.value || state?.passagem?.obsDia || '').trim();

  const prompt = `Redija um parágrafo técnico conciso e objetivo (padrão Livro/Folha de Passagem de Serviço do SMM/CHM, 5 a 8 linhas) resumindo o turno de ${state?.serviceDate || ''}:
- Checklist 24h concluído: ${doneCnt}/${tasks.length} fainas (${pct}%)
- Avisos de Mau Tempo emitidos no turno: ${avisosTxt || 'NIL'}
- BPMEs em vigor: ${bpmes.length} (${bpmes.slice(0, 6).map(b => b.name).join(', ') || 'nenhuma'})
- BPMEs pendentes de inclusão no Portal: ${bpmePendPortal.length ? bpmePendPortal.join(', ') : 'Nenhuma'}
- Atrasos de transmissão registrados: ${atrasos || 'Sem atrasos'}
- Avarias em aberto: ${avariasAbertas.length ? avariasAbertas.join('; ') : 'Sem avarias'}
- Anotações já lançadas no Campo F: ${obsAtuais || 'Nenhuma'}

Não invente dados; apenas organize e sintetize os fatos acima de forma profissional para conferência e assinatura.`;

  const res = await executarInteracaoGeminiSMM({
    action: 'resumo_passagem',
    systemInstruction: 'Você é Supervisor de Serviço do Serviço Meteorológico Marinho (SMM/CHM). Escreva de forma enxuta, impessoal e clara em português do Brasil.',
    input: prompt,
    supervisorOnly: false
  });
  if (!res.ok) {
    if (res.needsKey) orientarConfiguracaoGeminiSMM(res.error);
    else mostrarToast(`⚠️ Resumo IA: ${res.error}`);
    return;
  }
  abrirModalResultadoIASMM(`✨ Resumo de Passagem de Serviço IA (${res.model})`, res.text, 'passagem');
}

// -----------------------------------------------------------------------------
// 6) ALERTAS PREDITIVOS DE SERVIÇO (EXPIRAÇÃO DE AVISOS ≤ 2H + DIVERGÊNCIA CNPA)
// -----------------------------------------------------------------------------
function carregarCfgAlertasPreditivos() {
  const def = { avisosExpOn: true, avisosLeadMin: 120, cnpaDivOn: true, windKt: 25, visM: 1000 };
  try {
    const raw = localStorage.getItem(SMM_PRED_CFG_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    return {
      avisosExpOn: p.avisosExpOn !== false,
      avisosLeadMin: Math.max(15, Math.min(720, parseInt(p.avisosLeadMin, 10) || 120)),
      cnpaDivOn: p.cnpaDivOn !== false,
      windKt: Math.max(10, Math.min(80, parseInt(p.windKt, 10) || 25)),
      visM: Math.max(200, Math.min(5000, parseInt(p.visM, 10) || 1000))
    };
  } catch (e) {
    return def;
  }
}

function sincronizarInputsAlertasPreditivosUI() {
  const c = carregarCfgAlertasPreditivos();
  const setVal = (id, v, isChk = false) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (isChk) el.checked = Boolean(v);
    else el.value = String(v);
  };
  setVal('cfgPredAvisosExpOn', c.avisosExpOn, true);
  setVal('cfgPredAvisosMin', c.avisosLeadMin);
  setVal('cfgPredCnpaDivOn', c.cnpaDivOn, true);
  setVal('cfgPredWindKt', c.windKt);
  setVal('cfgPredVisM', c.visM);
}

function salvarCfgAlertasPreditivosUI() {
  const c = {
    avisosExpOn: Boolean(document.getElementById('cfgPredAvisosExpOn')?.checked),
    avisosLeadMin: Math.max(15, Math.min(720, parseInt(document.getElementById('cfgPredAvisosMin')?.value, 10) || 120)),
    cnpaDivOn: Boolean(document.getElementById('cfgPredCnpaDivOn')?.checked),
    windKt: Math.max(10, Math.min(80, parseInt(document.getElementById('cfgPredWindKt')?.value, 10) || 25)),
    visM: Math.max(200, Math.min(5000, parseInt(document.getElementById('cfgPredVisM')?.value, 10) || 1000))
  };
  try { localStorage.setItem(SMM_PRED_CFG_KEY, JSON.stringify(c)); } catch (e) {}
  sincronizarInputsAlertasPreditivosUI();
  mostrarToast(`🔮 Limiares preditivos salvos (Avisos ≤ ${c.avisosLeadMin} min • METAR ≥ ${c.windKt} kt / < ${c.visM} m).`);
}

function extrairExpiracaoAvisoUtc(textoRaw, fallbackYear = null) {
  const norm = String(textoRaw || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const MES_MAP = { JAN: 0, FEV: 1, FEB: 1, MAR: 2, ABR: 3, APR: 3, MAI: 4, MAY: 4, JUN: 5, JUL: 6, AGO: 7, AUG: 7, SET: 8, SEP: 8, OUT: 9, OCT: 9, NOV: 10, DEZ: 11, DEC: 11 };
  // Ex.: VALIDO ATE 241800Z/DEZ/2026 ou ATE 241800Z DEZ 2026 ou VALID UNTIL 241800Z/DEC/2026
  const m1 = norm.match(/(?:VALIDO[\s\S]{0,40}?ATE|VALID[\s\S]{0,30}?UNTIL|ATE\s+AS?)\s+(\d{2})(\d{2})(\d{2})\s*Z?\s*[\/\-\s]?\s*(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)(?:\s*[\/\-\s]?\s*(\d{2,4}))?/);
  if (m1 && MES_MAP[m1[4]] !== undefined) {
    let yr = m1[5] ? parseInt(m1[5], 10) : (fallbackYear || new Date().getUTCFullYear());
    if (yr < 100) yr += 2000;
    const d = new Date(Date.UTC(yr, MES_MAP[m1[4]], parseInt(m1[1], 10), parseInt(m1[2], 10), parseInt(m1[3], 10), 0));
    if (!isNaN(d.getTime())) return d;
  }
  // Ex.: ATE 24/12/2026 18:00Z
  const m2 = norm.match(/(?:ATE|UNTIL)\s+(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):?(\d{2})\s*Z?/);
  if (m2) {
    const d = new Date(Date.UTC(parseInt(m2[3], 10), parseInt(m2[2], 10) - 1, parseInt(m2[1], 10), parseInt(m2[4], 10), parseInt(m2[5], 10), 0));
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

function detectarAvisosProximosExpiracao(filesList, leadMinutes = 120, nowMs = Date.now()) {
  const avisos = (filesList || []).filter(f => f && f.category === 'avisos' && !f.isTemplate);
  const cancelNums = new Set();
  avisos.forEach(f => {
    const t = String(f.text || '').toUpperCase();
    if (/CANCELAMENTO|CANCELA\s+O\s+AVISO/.test(t)) {
      const mc = t.match(/AVISO\s*(?:NR|N[ºO.]?)?\s*(\d{1,4})/);
      if (mc) cancelNums.add(mc[1].replace(/^0+/, ''));
    }
  });
  const expiring = [];
  avisos.forEach(f => {
    if (/CANCELAMENTO/i.test(String(f.tipoAviso || f.fileName || ''))) return;
    const numClean = String(f.numAviso || '').split('/')[0].replace(/^0+/, '');
    if (numClean && cancelNums.has(numClean)) return;
    const yrFb = parseInt(String(f.refDate || '').slice(0, 4), 10) || new Date(nowMs).getUTCFullYear();
    const expDate = extrairExpiracaoAvisoUtc(f.text || '', yrFb);
    if (!expDate) return;
    const diffMin = Math.round((expDate.getTime() - nowMs) / 60000);
    if (diffMin > 0 && diffMin <= leadMinutes) {
      expiring.push({
        fileName: f.fileName,
        numAviso: f.numAviso || f.fileName,
        areas: (f.areasDetectadas || []).join(', ') || 'METAREA V',
        tipo: f.tipoAviso || 'Aviso de Mau Tempo',
        expiresUtc: expDate.toISOString().slice(0, 16).replace('T', ' ') + 'Z',
        minutesLeft: diffMin
      });
    }
  });
  return expiring;
}

function analisarDivergenciaMetarCnpa(metarLines, cnpaList, cfg, nowDate = new Date()) {
  const windLim = Number(cfg?.windKt) || 25;
  const visLim = Number(cfg?.visM) || 1000;
  const hojeBr = `${String(nowDate.getDate()).padStart(2, '0')}/${String(nowDate.getMonth() + 1).padStart(2, '0')}/${nowDate.getFullYear()}`;
  const cnpaHoje = (cnpaList || []).filter(c => c && (String(c.emitido || '').includes(hojeBr) || String(c.date || '').slice(0, 10) === nowDate.toISOString().slice(0, 10)));
  const cnpaTxt = cnpaHoje.map(c => JSON.stringify(c)).join(' ').toUpperCase();

  const divs = [];
  (metarLines || []).forEach(line => {
    const up = String(line || '').toUpperCase();
    const stM = up.match(/\b(SBRJ|SBGL)\b/);
    if (!stM) return;
    const st = stM[1];
    const motivos = [];
    const windM = up.match(/\b(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?KT\b/);
    if (windM) {
      const spd = parseInt(windM[2], 10);
      const gst = windM[3] ? parseInt(windM[3], 10) : 0;
      if (gst >= windLim || spd >= windLim) {
        if (!/VENTO/.test(cnpaTxt)) {
          motivos.push(`Vento/rajada ${Math.max(spd, gst)} kt (≥ ${windLim} kt) sem CNPA de Vento ativo`);
        }
      }
    }
    if (/\b([+-]?TS|VCTS|TSRA|TSGR)\b/.test(up) && !/CHUVA|TROVOADA|VENTO/.test(cnpaTxt)) {
      motivos.push('Trovoada (TS) detectada no METAR/SPECI sem CNPA ativo');
    }
    const visM = up.match(/\b(?:\d{3}|VRB)\d{2,3}(?:G\d{2,3})?KT(?:\s+\d{3}V\d{3})?\s+(\d{4})\b/);
    if (visM) {
      const vis = parseInt(visM[1], 10);
      if (!isNaN(vis) && vis < visLim && !/VISIBILIDADE|NEVOEIRO/.test(cnpaTxt)) {
        motivos.push(`Visibilidade ${vis} m (< ${visLim} m) sem CNPA de Baixa Visibilidade ativo`);
      }
    }
    if (motivos.length) divs.push({ station: st, raw: line, motivos });
  });
  return divs;
}

async function executarVarreduraAlertasPreditivosSMM(manual = false) {
  const cfg = carregarCfgAlertasPreditivos();
  const avisosExp = cfg.avisosExpOn
    ? detectarAvisosProximosExpiracao(typeof sectionData !== 'undefined' ? sectionData?.files : [], cfg.avisosLeadMin)
    : [];

  let cnpaDivs = [];
  if (cfg.cnpaDivOn && typeof buscarMetarSpeciCodificado === 'function') {
    try {
      const met = await buscarMetarSpeciCodificado();
      if (met?.ok && Array.isArray(met.lines)) {
        const cnpaArchive = (typeof state !== 'undefined' && Array.isArray(state?.cnpaArchive)) ? state.cnpaArchive : [];
        cnpaDivs = analisarDivergenciaMetarCnpa(met.lines, cnpaArchive, cfg, new Date());
      }
    } catch (e) {}
  }

  if (!avisosExp.length && !cnpaDivs.length) {
    if (manual) mostrarToast(`🔮 Vigilância preditiva OK: nenhum Aviso expirando em ≤ ${cfg.avisosLeadMin} min e nenhuma divergência METAR/CNPA detectada.`);
    return;
  }

  const hash = JSON.stringify({ a: avisosExp.map(x => x.numAviso + x.expiresUtc), c: cnpaDivs.map(x => x.raw) });
  if (!manual) {
    try { if (sessionStorage.getItem(SMM_PRED_ACK_KEY) === hash) return; } catch (e) {}
  }

  const body = document.getElementById('meteoDangerBody');
  const titleEl = document.getElementById('meteoDangerTitle');
  if (!body) return;
  if (titleEl) titleEl.textContent = '🔮 ALERTA PREDITIVO DE SERVIÇO — CH-12.2 / SMM';

  const expHtml = avisosExp.map(a => `
    <div style="background:rgba(245,158,11,0.16);border:1.5px solid rgba(245,158,11,0.65);border-radius:8px;padding:9px 11px;">
      <div style="font-weight:800;color:#fde68a;font-size:0.86rem;">⏳ Aviso ${escapeHtml(a.numAviso)} (${escapeHtml(a.areas)}) expira em ${a.minutesLeft} min!</div>
      <div style="font-size:0.76rem;color:#e2e8f0;margin-top:3px;">${escapeHtml(a.tipo)} • Validade até <b>${escapeHtml(a.expiresUtc)}</b> — avalie renovação ou cancelamento antes do vencimento.</div>
    </div>`).join('');

  const divHtml = cnpaDivs.map(p => `
    <div style="background:rgba(239,68,68,0.14);border:1.5px solid rgba(239,68,68,0.65);border-radius:8px;padding:9px 11px;">
      <div style="font-weight:800;color:#fca5a5;font-size:0.86rem;">🚨 Divergência ${escapeHtml(p.station)} (Baía de Guanabara) — ${escapeHtml(p.motivos.join(' • '))}</div>
      <code style="display:block;margin-top:5px;font-size:0.77rem;color:#fff;background:rgba(15,23,42,0.75);padding:6px 8px;border-radius:6px;word-break:break-word;">${escapeHtml(p.raw)}</code>
      <div style="margin-top:6px;"><button type="button" class="btn btn-xs btn-danger" onclick="fecharModal('meteoDangerBackdrop');if(typeof abrirModalCnpa==='function')abrirModalCnpa();">🚨 Abrir Emissão de Alerta CNPA</button></div>
    </div>`).join('');

  body.innerHTML = `
    <div style="font-size:0.81rem;color:var(--text);">
      A vigilância preditiva automática identificou pontos que exigem atenção imediata do serviço:
    </div>
    ${expHtml}
    ${divHtml}`;
  try { sessionStorage.setItem(SMM_PRED_ACK_KEY, hash); } catch (e) {}
  if (typeof abrirAlertaMeteoComAutoFechamentoSMM === 'function') {
    abrirAlertaMeteoComAutoFechamentoSMM(6000);
  } else {
    document.getElementById('meteoDangerBackdrop')?.classList.add('open');
    setTimeout(() => {
      if (typeof fecharModal === 'function') fecharModal('meteoDangerBackdrop');
      else document.getElementById('meteoDangerBackdrop')?.classList.remove('open');
    }, 6000);
  }
  if (typeof tocarSomAlerta === 'function') tocarSomAlerta();
}

function iniciarMonitorPreditivoSMM() {
  sincronizarInputsAlertasPreditivosUI();
  atualizarStatusUiGeminiSMM();
  if (smmPredTimerId) return;
  setTimeout(() => {
    if (smmAuthSession?.access_token) executarVarreduraAlertasPreditivosSMM(false);
  }, 15000);
  smmPredTimerId = setInterval(() => {
    if (smmAuthSession?.access_token) executarVarreduraAlertasPreditivosSMM(false);
  }, 10 * 60000);
}

iniciarMonitorPreditivoSMM();

// =============================================================================
// v56.3: GERENCIADOR MULTI-IA (GOOGLE GEMINI + OPENAI/CHATGPT + RODÍZIO)
// =============================================================================
let _smmAiProvidersUiListV56 = [];
let _smmAiSecretsSummaryV56 = { gemini: 0, openai: 0 };

function obterListaProvedoresAiSecaoV56() {
  const out = [];
  const cfg = typeof sectionData !== 'undefined' && sectionData && sectionData.aiCfg ? sectionData.aiCfg : {};
  if (Array.isArray(cfg.providers)) {
    cfg.providers.forEach((p) => {
      if (p && p.enabled !== false && p.apiKey && (p.provider === 'gemini' || p.provider === 'openai')) out.push(p);
    });
  }
  const legacyKey = String(cfg.geminiApiKey || '').trim();
  if (legacyKey && !out.some((x) => x.apiKey === legacyKey)) {
    out.push({ id: 'legacy_gemini', provider: 'gemini', label: 'Google Gemini (Legado)', model: 'gemini-2.5-flash', apiKey: legacyKey, enabled: true });
  }
  return out;
}

function atualizarModeloPadraoFormAiV56() {
  const sel = document.getElementById('aiProvNewTypeV56');
  const inp = document.getElementById('aiProvNewModelV56');
  if (!sel || !inp) return;
  inp.value = sel.value === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash';
}

async function abrirModalConfigAiProvidersV56() {
  const modal = document.getElementById('aiProvidersModalBackdropV56');
  if (modal) modal.classList.add('open');
  const isSup = Boolean(typeof smmAuthSession !== 'undefined' && smmAuthSession?.isSupervisor);
  const supBox = document.getElementById('aiProvSupEditorBoxV56');
  const opBox = document.getElementById('aiProvOpReadonlyBoxV56');
  if (supBox) supBox.style.display = isSup ? 'flex' : 'none';
  if (opBox) opBox.style.display = isSup ? 'none' : 'block';
  await carregarConfigAiProvidersV56();
}

async function carregarConfigAiProvidersV56() {
  const workerBase = String(window.SMM_R2_GATEWAY_URL_V50 || '').replace(/\/+$/, '');
  const infoEl = document.getElementById('aiProvSecretsInfoV56');
  const opBox = document.getElementById('aiProvOpReadonlyBoxV56');
  const isSup = Boolean(typeof smmAuthSession !== 'undefined' && smmAuthSession?.isSupervisor);

  if (!isSup) {
    try {
      const rH = await fetch(`${workerBase}/health`);
      const jH = await rH.json().catch(() => ({}));
      const okW = Boolean(jH && jH.aiProxyConfigured);
      if (infoEl) infoEl.textContent = okW ? '🟢 Gateway Multi-IA (/proxy/ai) operacional.' : '⚪ Gateway Multi-IA aguardando atualização.';
      if (opBox) {
        opBox.innerHTML = okW
          ? '✅ <strong>IA pronta para uso no plantão!</strong> Você pode clicar em <strong>✨ Decifrar com IA</strong> no Digitalizador BPME.<br><span style="color:var(--text-muted);">O cadastro, ordenação e troca das chaves Google Gemini e ChatGPT é exclusivo de Supervisores CH-12.2.</span>'
          : '⚠️ O cadastro de chaves de IA (Google Gemini e ChatGPT) é restrito a <strong>Supervisores CH-12.2</strong>. Solicite ao Supervisor que configure as chaves em <em>Configurações → 🤖 APIs de IA</em>.';
      }
    } catch (_) {
      if (infoEl) infoEl.textContent = '⚠️ Não foi possível consultar o gateway Multi-IA.';
    }
    return;
  }

  if (workerBase && smmAuthSession?.access_token) {
    try {
      const r = await fetch(`${workerBase}/proxy/ai/config`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${smmAuthSession.access_token}` }
      });
      if (r.ok) {
        const j = await r.json().catch(() => ({}));
        _smmAiProvidersUiListV56 = Array.isArray(j.providers) ? j.providers : [];
        _smmAiSecretsSummaryV56 = j.secretsSummary || { gemini: 0, openai: 0 };
        if (infoEl) {
          infoEl.textContent = `🟢 Gateway /proxy/ai ativo • Secrets Worker: ${_smmAiSecretsSummaryV56.gemini} Gemini, ${_smmAiSecretsSummaryV56.openai} ChatGPT • Chaves salvas na fila: ${_smmAiProvidersUiListV56.length}`;
        }
        renderizarListaAiProvidersV56();
        return;
      }
    } catch (_) {}
  }

  // Fallback local se Worker ainda não responder
  _smmAiProvidersUiListV56 = obterListaProvedoresAiSecaoV56().map((p) => ({
    ...p,
    keyMasked: p.apiKey ? `${p.apiKey.slice(0, 4)}••••${p.apiKey.slice(-4)}` : '••••'
  }));
  if (infoEl) infoEl.textContent = `⚠️ Modo local (Worker /proxy/ai indisponível) • ${_smmAiProvidersUiListV56.length} chave(s) na Seção.`;
  renderizarListaAiProvidersV56();
}

function renderizarListaAiProvidersV56() {
  const box = document.getElementById('aiProvListBodyV56');
  if (!box) return;
  if (!_smmAiProvidersUiListV56.length) {
    box.innerHTML = '<div style="font-size:0.76rem;color:var(--text-muted);padding:10px;text-align:center;">Nenhuma chave cadastrada na fila ainda. Adicione uma chave Google Gemini (gratuita no AI Studio) ou OpenAI/ChatGPT acima.</div>';
    return;
  }
  box.innerHTML = _smmAiProvidersUiListV56.map((p, idx) => {
    const provBadge = p.provider === 'openai'
      ? '<span class="badge badge-success">ChatGPT / OpenAI</span>'
      : '<span class="badge badge-info">Google Gemini</span>';
    const stBadge = p.lastStatus === 'ok'
      ? '<span class="badge badge-success">🟢 OK</span>'
      : (p.lastStatus === 'quota' ? '<span class="badge badge-warn">⚠️ Cota esgotada</span>'
        : (p.lastStatus === 'error' ? '<span class="badge badge-danger">🔴 Erro</span>' : '<span class="badge badge-muted">⚪ Sem teste</span>'));
    return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 10px;border:1px solid var(--border);border-radius:8px;background:var(--bg-subtle);opacity:${p.enabled === false ? '0.55' : '1'};">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;">
        <strong style="font-size:0.78rem;color:var(--accent);">#${idx + 1}</strong>
        ${provBadge}
        <strong style="font-size:0.78rem;">${escapeHtml(p.label || p.provider)}</strong>
        <code style="font-size:0.71rem;">${escapeHtml(p.model || '')}</code>
        <span class="mono" style="font-size:0.71rem;color:var(--text-muted);">${escapeHtml(p.keyMasked || '••••')}</span>
        ${stBadge}
        ${p.lastError ? `<span style="font-size:0.69rem;color:#ef4444;" title="${escapeHtml(p.lastError)}">${escapeHtml(p.lastError.slice(0, 60))}</span>` : ''}
      </div>
      <div style="display:flex;gap:4px;align-items:center;">
        <button type="button" class="btn btn-xs btn-ghost" ${idx === 0 ? 'disabled' : ''} onclick="moverChaveAiProviderV56(${idx},-1)" title="Subir prioridade">↑</button>
        <button type="button" class="btn btn-xs btn-ghost" ${idx === _smmAiProvidersUiListV56.length - 1 ? 'disabled' : ''} onclick="moverChaveAiProviderV56(${idx},1)" title="Descer prioridade">↓</button>
        <button type="button" class="btn btn-xs btn-ghost" onclick="alternarChaveAiProviderV56(${idx})" title="Ativar ou pausar chave">${p.enabled === false ? '▶️ Ativar' : '⏸️ Pausar'}</button>
        <button type="button" class="btn btn-xs btn-info" onclick="testarChaveAiProviderV56(${idx})">🧪 Testar</button>
        <button type="button" class="btn btn-xs btn-danger" onclick="removerChaveAiProviderV56(${idx})" title="Remover chave">🗑️</button>
      </div>
    </div>`;
  }).join('');
}

async function salvarConfigAiProvidersV56() {
  const workerBase = String(window.SMM_R2_GATEWAY_URL_V50 || '').replace(/\/+$/, '');
  if (workerBase && smmAuthSession?.access_token) {
    try {
      const r = await fetch(`${workerBase}/proxy/ai/config`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${smmAuthSession.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ providers: _smmAiProvidersUiListV56 })
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        _smmAiProvidersUiListV56 = Array.isArray(j.providers) ? j.providers : _smmAiProvidersUiListV56;
        _smmAiSecretsSummaryV56 = j.secretsSummary || _smmAiSecretsSummaryV56;
        renderizarListaAiProvidersV56();
        atualizarStatusUiGeminiSMM();
        if (typeof mostrarToast === 'function') mostrarToast('✅ Fila de APIs de IA salva com segurança no Cloudflare Worker!', 'success');
        return true;
      }
      if (typeof mostrarToast === 'function') mostrarToast('⚠️ Erro ao salvar no Worker: ' + (j.error || `HTTP ${r.status}`), 'warn');
    } catch (e) {
      if (typeof mostrarToast === 'function') mostrarToast('⚠️ Erro de rede ao salvar APIs de IA: ' + (e?.message || e), 'warn');
    }
  }
  return false;
}

async function adicionarChaveAiProviderV56() {
  const prov = document.getElementById('aiProvNewTypeV56')?.value || 'gemini';
  const label = (document.getElementById('aiProvNewLabelV56')?.value || '').trim() || (prov === 'openai' ? `ChatGPT #${_smmAiProvidersUiListV56.length + 1}` : `Gemini #${_smmAiProvidersUiListV56.length + 1}`);
  const model = (document.getElementById('aiProvNewModelV56')?.value || '').trim() || (prov === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash');
  const keyEl = document.getElementById('aiProvNewKeyV56');
  const apiKey = (keyEl?.value || '').trim();
  if (apiKey.length < 15) {
    if (typeof mostrarToast === 'function') mostrarToast('⚠️ Cole uma chave API válida antes de adicionar.', 'warn');
    keyEl?.focus();
    return;
  }
  _smmAiProvidersUiListV56.push({
    id: `ai_${prov}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    provider: prov,
    label,
    model,
    apiKey,
    enabled: true,
    lastStatus: 'idle',
    lastError: ''
  });
  if (keyEl) keyEl.value = '';
  const lblEl = document.getElementById('aiProvNewLabelV56');
  if (lblEl) lblEl.value = '';
  await salvarConfigAiProvidersV56();
}

async function moverChaveAiProviderV56(idx, dir) {
  const target = idx + dir;
  if (target < 0 || target >= _smmAiProvidersUiListV56.length) return;
  const tmp = _smmAiProvidersUiListV56[idx];
  _smmAiProvidersUiListV56[idx] = _smmAiProvidersUiListV56[target];
  _smmAiProvidersUiListV56[target] = tmp;
  await salvarConfigAiProvidersV56();
}

async function alternarChaveAiProviderV56(idx) {
  const p = _smmAiProvidersUiListV56[idx];
  if (!p) return;
  p.enabled = p.enabled === false;
  await salvarConfigAiProvidersV56();
}

async function removerChaveAiProviderV56(idx) {
  if (idx < 0 || idx >= _smmAiProvidersUiListV56.length) return;
  _smmAiProvidersUiListV56.splice(idx, 1);
  await salvarConfigAiProvidersV56();
}

async function testarChaveAiProviderV56(idx) {
  const p = _smmAiProvidersUiListV56[idx];
  if (!p) return;
  const workerBase = String(window.SMM_R2_GATEWAY_URL_V50 || '').replace(/\/+$/, '');
  if (typeof mostrarToast === 'function') mostrarToast(`🧪 Testando ${p.label} (${p.model})...`);
  try {
    const r = await fetch(`${workerBase}/proxy/ai/test`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${smmAuthSession.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerId: p.id })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ok) {
      p.lastStatus = 'ok'; p.lastError = '';
      if (typeof mostrarToast === 'function') mostrarToast(`✅ ${p.label} respondeu OK!`, 'success');
    } else {
      p.lastStatus = /429|quota|billing|402/i.test(String(j.error || '')) ? 'quota' : 'error';
      p.lastError = j.error || `HTTP ${r.status}`;
      if (typeof mostrarToast === 'function') mostrarToast(`⚠️ ${p.label}: ${p.lastError}`, 'warn');
    }
    renderizarListaAiProvidersV56();
  } catch (e) {
    if (typeof mostrarToast === 'function') mostrarToast('⚠️ Erro ao testar chave: ' + (e?.message || e), 'warn');
  }
}

async function testarTodasChavesAiV56() {
  for (let i = 0; i < _smmAiProvidersUiListV56.length; i++) {
    if (_smmAiProvidersUiListV56[i].enabled !== false) await testarChaveAiProviderV56(i);
  }
}
