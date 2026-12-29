// =============================================================================
// MÓDULO 13 (v43.1): SINCRONIZAÇÃO PARTICIONADA POR ANO (SHARDING),
// RECUPERAÇÃO UNIFICADA DE STORAGE + LEGADO, CONSOLIDAÇÃO DE RODADAS E
// MOTOR DE COMPARAÇÃO INCREMENTAL DIÁRIA / AUTOMÁTICA
// =============================================================================

const SECTION_FILES_SHARD_PREFIX = 'smm-sec-files-';
let smmSavedFileShardSigs = {};
const smmOpenMeteoCache = new Map();
let smmAutoCompTimer = null;
let smmAutoCompPendingOpts = { avisos: false, meteoro: false, motivo: '' };
let smmCompCancelRequested = false;
let smmCompAbortController = null;

function obterOuCriarCompAbortControllerSMM(forceNew = false) {
  if (forceNew) {
    smmCompCancelRequested = false;
    if (typeof globalThis !== 'undefined') globalThis.smmCompCancelRequested = false;
  }
  if (forceNew || !smmCompAbortController || smmCompAbortController.signal?.aborted) {
    smmCompAbortController = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (typeof globalThis !== 'undefined') globalThis.smmCompAbortController = smmCompAbortController;
  }
  return smmCompAbortController;
}

function obterCompAbortSignalSMM() {
  return smmCompAbortController?.signal || (typeof globalThis !== 'undefined' ? globalThis.smmCompAbortController?.signal : null) || null;
}

function estaComparacaoCanceladaSMM(extraSignal = null) {
  return Boolean(
    smmCompCancelRequested
    || (typeof globalThis !== 'undefined' && globalThis.smmCompCancelRequested)
    || extraSignal?.aborted
    || obterCompAbortSignalSMM()?.aborted
  );
}

function limparCompAbortControllerSMM() {
  smmCompAbortController = null;
  if (typeof globalThis !== 'undefined') globalThis.smmCompAbortController = null;
}

if (typeof globalThis !== 'undefined') {
  globalThis.obterOuCriarCompAbortControllerSMM = obterOuCriarCompAbortControllerSMM;
  globalThis.obterCompAbortSignalSMM = obterCompAbortSignalSMM;
  globalThis.estaComparacaoCanceladaSMM = estaComparacaoCanceladaSMM;
  globalThis.limparCompAbortControllerSMM = limparCompAbortControllerSMM;
}
if (typeof window !== 'undefined') {
  window.obterOuCriarCompAbortControllerSMM = obterOuCriarCompAbortControllerSMM;
  window.obterCompAbortSignalSMM = obterCompAbortSignalSMM;
  window.estaComparacaoCanceladaSMM = estaComparacaoCanceladaSMM;
  window.limparCompAbortControllerSMM = limparCompAbortControllerSMM;
}

function resetarCacheShardsArquivosSMM() {
  smmSavedFileShardSigs = {};
}

// -----------------------------------------------------------------------------
// 1.1 FETCH SUPABASE COM RENOVAÇÃO AUTOMÁTICA DE JWT (RETRY EM HTTP 401)
// -----------------------------------------------------------------------------
function descreverErroHttpSupabaseSMM(status, contexto = '') {
  const s = Number(status || 0);
  const ctx = contexto ? `${contexto} • ` : '';
  if (s === 401) return `Sessão expirada (${ctx}HTTP 401) — faça login novamente com sua conta de Supervisor.`;
  if (s === 403) return `Acesso negado (${ctx}HTTP 403) — confira se está logado como Supervisor (não Operador).`;
  if (s === 413) return `Pacote muito grande (${ctx}HTTP 413) — use a sincronização particionada por ano.`;
  if (s === 500 || s === 504 || s === 502 || s === 503) {
    return `Tempo limite ou sobrecarga no servidor (${ctx}HTTP ${s}) — clique em "🚑 Recuperar da Nuvem" se o índice estiver grande.`;
  }
  if (s === 0) return `Sem conexão com o Supabase${contexto ? ` (${contexto})` : ''}.`;
  return `Falha de comunicação (${ctx}HTTP ${s}).`;
}

async function fetchSupabaseComAuthRetrySMM(url, fetchOpts = {}, extraHeaders = {}) {
  const anonKey = (typeof cloudSyncCfg !== 'undefined' && cloudSyncCfg?.anonKey) ? cloudSyncCfg.anonKey : '';
  const rawOpts = (fetchOpts && typeof fetchOpts === 'object') ? fetchOpts : {};
  const timeoutMs = Math.max(1000, Number(rawOpts.timeoutMs || 20000));
  const extSignal = rawOpts.signal || null;
  const cleanOpts = { ...rawOpts };
  delete cleanOpts.timeoutMs;
  delete cleanOpts.signal;

  if (extSignal?.aborted) {
    const abortErr = new Error('SMM_SUPABASE_ABORTED');
    abortErr.name = 'AbortError';
    throw abortErr;
  }

  if (typeof renovarTokenSupabaseAuthSePreciso === 'function') {
    await renovarTokenSupabaseAuthSePreciso(false).catch(() => false);
  }
  const buildHeaders = () => {
    const base = typeof montarHeadersSupabase === 'function'
      ? montarHeadersSupabase(anonKey, extraHeaders)
      : { apikey: anonKey, ...extraHeaders };
    return { ...base, ...extraHeaders };
  };

  const runOnce = async () => {
    if (extSignal?.aborted) {
      const abortErr = new Error('SMM_SUPABASE_ABORTED');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let onExtAbort = null;
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (timer) clearTimeout(timer);
      if (extSignal && onExtAbort && typeof extSignal.removeEventListener === 'function') {
        extSignal.removeEventListener('abort', onExtAbort);
      }
    };
    if (ctrl && extSignal && typeof extSignal.addEventListener === 'function') {
      onExtAbort = () => { try { ctrl.abort(extSignal.reason || new Error('SMM_SUPABASE_ABORTED')); } catch (_) {} };
      extSignal.addEventListener('abort', onExtAbort, { once: true });
    }
    const timer = ctrl ? setTimeout(() => {
      try { ctrl.abort(new Error('SMM_SUPABASE_TIMEOUT')); } catch (_) {}
    }, timeoutMs) : null;
    if (timer && typeof timer.unref === 'function') timer.unref();
    try {
      const hdrs = buildHeaders();
      const reqOpts = { ...cleanOpts, headers: hdrs };
      if (ctrl) reqOpts.signal = ctrl.signal;
      const resp = await fetch(url, reqOpts);
      const reqMethod = String(cleanOpts.method || 'GET').toUpperCase();
      const prefHdr = String(hdrs?.Prefer || hdrs?.prefer || '').toLowerCase();
      const noBodyExpected = !resp || !ctrl || resp.status === 204 || resp.status === 304 || reqMethod === 'HEAD' || prefHdr.includes('return=minimal');
      if (noBodyExpected) {
        cleanup();
        return resp;
      }
      const wrapRead = (mName) => function () {
        if (typeof resp[mName] !== 'function') {
          cleanup();
          return Promise.resolve(null);
        }
        return new Promise((resolve, reject) => {
          if (ctrl.signal.aborted) {
            cleanup();
            const ae = ctrl.signal.reason instanceof Error ? ctrl.signal.reason : new Error('SMM_SUPABASE_TIMEOUT');
            ae.name = 'AbortError';
            reject(ae);
            return;
          }
          const onAb = () => {
            cleanup();
            const ae = ctrl.signal.reason instanceof Error ? ctrl.signal.reason : new Error('SMM_SUPABASE_TIMEOUT');
            ae.name = 'AbortError';
            reject(ae);
          };
          ctrl.signal.addEventListener('abort', onAb, { once: true });
          Promise.resolve(resp[mName].call(resp)).then(
            (v) => { ctrl.signal.removeEventListener('abort', onAb); cleanup(); resolve(v); },
            (e) => { ctrl.signal.removeEventListener('abort', onAb); cleanup(); reject(e); }
          );
        });
      };
      return {
        ok: resp.ok,
        status: resp.status,
        statusText: resp.statusText,
        headers: resp.headers,
        url: resp.url,
        redirected: resp.redirected,
        type: resp.type,
        body: resp.body,
        clone: () => (typeof resp.clone === 'function' ? resp.clone() : resp),
        text: wrapRead('text'),
        json: wrapRead('json'),
        arrayBuffer: wrapRead('arrayBuffer'),
        blob: wrapRead('blob')
      };
    } catch (err) {
      cleanup();
      throw err;
    }
  };

  let resp = await runOnce();
  if (resp && resp.status === 401 && !extSignal?.aborted && typeof smmAuthSession !== 'undefined' && smmAuthSession?.refresh_token && typeof renovarTokenSupabaseAuthSePreciso === 'function') {
    const renewed = await renovarTokenSupabaseAuthSePreciso(true).catch(() => false);
    if (renewed) {
      resp = await runOnce();
    }
  }
  return resp;
}

// -----------------------------------------------------------------------------
// 1.2 SHARDING ANUAL DO ÍNDICE DE ARQUIVOS DA SEÇÃO (smm-sec-files-YYYY)
// -----------------------------------------------------------------------------
function obterAnoShardArquivoSecaoSMM(f) {
  const ref = String(f?.refDate || '').slice(0, 4);
  if (/^(19|20)\d{2}$/.test(ref)) return ref;
  const up = String(f?.uploadedAt || '').slice(0, 4);
  if (/^(19|20)\d{2}$/.test(up)) return up;
  return 'other';
}

function sanitizarTextoShardSMM(txt, maxLen = 0) {
  if (typeof sanitizarTextoJsonb === 'function') return sanitizarTextoJsonb(txt, maxLen);
  const clean = String(txt || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF]/g, '');
  const lim = Number(maxLen || 0);
  return lim > 0 ? clean.slice(0, lim) : clean;
}

function compactarListaArquivosParaShardSMM(filesArr, anoKey, anoAtual = new Date().getFullYear()) {
  const list = Array.isArray(filesArr) ? filesArr : [];
  const isCurrentYear = String(anoKey) === String(anoAtual);
  const compactItems = list.map(f => {
    if (!f || typeof f !== 'object') return null;
    const clone = { ...f };
    clone.fileName = sanitizarTextoShardSMM(clone.fileName || '', 260);
    clone.originalName = sanitizarTextoShardSMM(clone.originalName || '', 260);
    const hasCloudCopy = Boolean(clone.cloudSaved && (clone.storagePath || clone.docKey));
    if (hasCloudCopy) {
      const rawTxt = String(clone.text || '');
      const inlineLimit = clone.category === 'carta_sinotica' ? 200 : 12000;
      const shouldDefer = !isCurrentYear || list.length > 120 || clone.textDeferred || rawTxt.length > inlineLimit;
      if (shouldDefer) {
        if (rawTxt && !clone.textDeferred && clone.id && typeof smmHydratedTextCache !== 'undefined' && !smmHydratedTextCache.has(clone.id)) {
          if (smmHydratedTextCache.size > 400) {
            const firstKey = smmHydratedTextCache.keys().next().value;
            if (firstKey) smmHydratedTextCache.delete(firstKey);
          }
          smmHydratedTextCache.set(clone.id, rawTxt);
        }
        clone.text = sanitizarTextoShardSMM(rawTxt, 160);
        clone.textDeferred = true;
      } else {
        clone.text = sanitizarTextoShardSMM(rawTxt, Number.MAX_SAFE_INTEGER);
      }
    } else {
      clone.text = sanitizarTextoShardSMM(clone.text || '', clone.category === 'carta_sinotica' ? 600 : Number.MAX_SAFE_INTEGER);
    }
    return clone;
  }).filter(Boolean);

  // Salvaguarda: se um único ano ficar > 1.8 MB, zera o texto inline dos itens que já estão no Storage/legado
  try {
    const rawSize = JSON.stringify(compactItems).length;
    if (rawSize > 1.8 * 1024 * 1024) {
      compactItems.forEach(c => {
        if (c.cloudSaved && (c.storagePath || c.docKey)) {
          c.text = '';
          c.textDeferred = true;
        }
      });
    }
  } catch (e) {}

  return compactItems;
}

function calcularAssinaturaShardArquivosSMM(list) {
  const arr = Array.isArray(list) ? list : [];
  if (!arr.length) return '0|0||';
  let sumSize = 0;
  let maxUp = '';
  let cloudCnt = 0;
  let revCnt = 0;
  for (let i = 0; i < arr.length; i++) {
    const f = arr[i];
    if (!f) continue;
    sumSize += Number(f.size || 0);
    if (f.cloudSaved) cloudCnt++;
    if (f.uploadedAt && f.uploadedAt > maxUp) maxUp = f.uploadedAt;
    if (f.numAviso) revCnt++;
  }
  const first = arr[0];
  const last = arr[arr.length - 1];
  const firstKey = `${first?.id || ''}:${first?.fileName || ''}:${first?.refDate || ''}:${first?.category || ''}:${first?.textDeferred ? 1 : 0}`;
  const lastKey = `${last?.id || ''}:${last?.fileName || ''}:${last?.refDate || ''}:${last?.category || ''}:${last?.textDeferred ? 1 : 0}`;
  return `${arr.length}|${sumSize}|${cloudCnt}|${revCnt}|${maxUp}|${firstKey}|${lastKey}`;
}

async function salvarShardsArquivosSecaoSMM(filesArr, opts = {}) {
  const baseUrl = (typeof cloudSyncCfg !== 'undefined' && cloudSyncCfg?.url) ? cloudSyncCfg.url.replace(/\/+$/, '') : '';
  const all = Array.isArray(filesArr) ? filesArr : [];
  const groups = {};
  const inlineLocalOnly = [];

  for (let i = 0; i < all.length; i++) {
    const f = all[i];
    if (!f || typeof f !== 'object') continue;
    const yr = obterAnoShardArquivoSecaoSMM(f);
    if (!groups[yr]) groups[yr] = [];
    groups[yr].push(f);
    if (!f.cloudSaved && inlineLocalOnly.length < 50) {
      inlineLocalOnly.push({
        ...f,
        text: sanitizarTextoShardSMM(f.text || '', f.category === 'carta_sinotica' ? 400 : 4000)
      });
    }
  }

  const sortedYearsDesc = Object.keys(groups).sort((a, b) => b.localeCompare(a));
  if (!baseUrl || !cloudSyncCfg?.anonKey) {
    return { ok: false, status: 0, error: 'Supabase não configurado', years: sortedYearsDesc, inlineLocalOnly, totalCount: all.length, savedShardsCount: 0 };
  }

  const anoAtual = new Date().getFullYear();
  const prevYears = Object.keys(smmSavedFileShardSigs);
  const allYearsToCheck = Array.from(new Set([...sortedYearsDesc, ...prevYears]));
  const dirtyTasks = [];
  const pendingSigs = {};

  for (let i = 0; i < allYearsToCheck.length; i++) {
    const yr = allYearsToCheck[i];
    const items = groups[yr] || [];
    const compacted = items.length ? compactarListaArquivosParaShardSMM(items, yr, anoAtual) : [];
    const sig = calcularAssinaturaShardArquivosSMM(compacted);
    if (!opts?.forceAllShards && smmSavedFileShardSigs[yr] === sig) continue;
    pendingSigs[yr] = sig;
    dirtyTasks.push({ yr, compacted, sig });
  }

  if (!dirtyTasks.length) {
    return { ok: true, status: 200, years: sortedYearsDesc, inlineLocalOnly, totalCount: all.length, savedShardsCount: 0 };
  }

  const actor = (typeof SYNC_CLIENT_ID !== 'undefined' ? SYNC_CLIENT_ID : 'web') + '|' + (cloudSyncCfg.terminal || 'SMM');
  const nowIso = new Date().toISOString();
  const failedYears = [];
  let lastFailStatus = 0;
  let lastFailText = '';
  let savedShardsCount = 0;

  for (let i = 0; i < dirtyTasks.length; i += 3) {
    const batch = dirtyTasks.slice(i, i + 3);
    const results = await Promise.all(batch.map(async (task) => {
      const roomId = `${SECTION_FILES_SHARD_PREFIX}${task.yr}`;
      const bodyStr = JSON.stringify({
        room_id: roomId,
        state_json: {
          shardVersion: 1,
          year: task.yr,
          files: task.compacted,
          updatedAt: nowIso
        },
        cnpa_json: {},
        history_json: {},
        updated_by: actor,
        updated_at: nowIso
      }).replace(/\\u0000/g, '');
      try {
        const r = await fetchSupabaseComAuthRetrySMM(`${baseUrl}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          body: bodyStr
        }, {
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates,return=minimal'
        });
        if (!r.ok) {
          const errTxt = await r.text().catch(() => '');
          return { ok: false, yr: task.yr, status: r.status, errTxt };
        }
        return { ok: true, yr: task.yr, sig: task.sig };
      } catch (e) {
        return { ok: false, yr: task.yr, status: 0, errTxt: String(e?.message || e) };
      }
    }));

    results.forEach(res => {
      if (res.ok) {
        smmSavedFileShardSigs[res.yr] = res.sig;
        savedShardsCount++;
      } else {
        failedYears.push(res.yr);
        lastFailStatus = res.status;
        lastFailText = res.errTxt || '';
      }
    });
  }

  if (failedYears.length) {
    return {
      ok: false,
      status: lastFailStatus,
      error: descreverErroHttpSupabaseSMM(lastFailStatus, `Shards ${failedYears.join(',')}`) + (lastFailText ? ` (${lastFailText.slice(0, 90)})` : ''),
      years: sortedYearsDesc,
      failedYears,
      inlineLocalOnly,
      totalCount: all.length,
      savedShardsCount
    };
  }

  return {
    ok: true,
    status: 200,
    years: sortedYearsDesc,
    inlineLocalOnly,
    totalCount: all.length,
    savedShardsCount
  };
}

async function carregarShardsArquivosSecaoSMM(yearsList = null) {
  const baseUrl = (typeof cloudSyncCfg !== 'undefined' && cloudSyncCfg?.url) ? cloudSyncCfg.url.replace(/\/+$/, '') : '';
  if (!baseUrl || !cloudSyncCfg?.anonKey) return { ok: false, files: [], loadedYears: [], status: 0 };

  const collected = [];
  const loadedYears = [];
  let lastStatus = 200;

  if (!Array.isArray(yearsList) || !yearsList.length) {
    try {
      const rAll = await fetchSupabaseComAuthRetrySMM(
        `${baseUrl}/rest/v1/smm_sync_rooms?room_id=like.${encodeURIComponent(SECTION_FILES_SHARD_PREFIX)}*&select=room_id,state_json,updated_at`,
        {},
        { Accept: 'application/json' }
      );
      lastStatus = rAll.status;
      if (!rAll.ok) return { ok: false, files: [], loadedYears: [], status: rAll.status };
      const rows = await rAll.json();
      (rows || []).forEach(row => {
        const yr = String(row.room_id || '').replace(SECTION_FILES_SHARD_PREFIX, '') || String(row.state_json?.year || 'other');
        const arr = Array.isArray(row.state_json?.files) ? row.state_json.files : [];
        smmSavedFileShardSigs[yr] = calcularAssinaturaShardArquivosSMM(arr);
        loadedYears.push(yr);
        collected.push(...arr);
      });
      return { ok: true, files: collected, loadedYears, status: 200 };
    } catch (e) {
      return { ok: false, files: [], loadedYears: [], status: 0 };
    }
  }

  const cleanYears = Array.from(new Set(yearsList.map(y => String(y || '').trim()).filter(Boolean)));
  for (let i = 0; i < cleanYears.length; i += 3) {
    const batch = cleanYears.slice(i, i + 3);
    const inList = batch.map(yr => encodeURIComponent(`${SECTION_FILES_SHARD_PREFIX}${yr}`)).join(',');
    try {
      const r = await fetchSupabaseComAuthRetrySMM(
        `${baseUrl}/rest/v1/smm_sync_rooms?room_id=in.(${inList})&select=room_id,state_json,updated_at`,
        {},
        { Accept: 'application/json' }
      );
      lastStatus = r.status;
      if (!r.ok) return { ok: false, files: collected, loadedYears, status: r.status };
      const rows = await r.json();
      (rows || []).forEach(row => {
        const yr = String(row.room_id || '').replace(SECTION_FILES_SHARD_PREFIX, '') || String(row.state_json?.year || 'other');
        const arr = Array.isArray(row.state_json?.files) ? row.state_json.files : [];
        smmSavedFileShardSigs[yr] = calcularAssinaturaShardArquivosSMM(arr);
        loadedYears.push(yr);
        collected.push(...arr);
      });
    } catch (e) {
      return { ok: false, files: collected, loadedYears, status: 0 };
    }
  }

  return { ok: true, files: collected, loadedYears, status: lastStatus };
}

// -----------------------------------------------------------------------------
// 1.3 RECUPERAÇÃO UNIFICADA DO STORAGE (smm-arquivos/secao) + LEGADO
// -----------------------------------------------------------------------------
function reconstruirMetaArquivoPorStorageKeySMM(docKey, storagePath = '', meta = {}) {
  const rawKey = String(docKey || (storagePath ? storagePath.split('/').pop() : '') || '').trim();
  const explicitName = String(meta.file_name || meta.fileName || '').trim();
  const mKey = rawKey.match(/^sec-(avisos|meteoromarinha|ship|carta_sinotica|detalhe|pnboia)-(\d{4}-\d{2}-\d{2})-(.+?)(?:-(\d{10,16}))?$/);
  const mesesMap = (typeof PASTAS_MESES_OFICIAIS === 'object' && PASTAS_MESES_OFICIAIS) ? PASTAS_MESES_OFICIAIS : {
    '01': '01_JANEIRO', '02': '02_FEVEREIRO', '03': '03_MARCO', '04': '04_ABRIL',
    '05': '05_MAIO', '06': '06_JUNHO', '07': '07_JULHO', '08': '08_AGOSTO',
    '09': '09_SETEMBRO', '10': '10_OUTUBRO', '11': '11_NOVEMBRO', '12': '12_DEZEMBRO'
  };

  let category = mKey ? mKey[1] : '';
  let refDate = mKey ? mKey[2] : '';
  let fileName = explicitName || (mKey ? mKey[3] : rawKey);

  // Limpa sufixos de slug duplicados e restaura extensão se truncada pela chave (>60 chars)
  fileName = String(fileName || 'arquivo.txt').replace(/^_+/, '') || 'arquivo.txt';
  const MIME_TO_EXT = {
    'application/vnd.oasis.opendocument.text': 'odt',
    'application/pdf': 'pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/msword': 'doc',
    'text/plain': 'txt',
    'text/csv': 'csv',
    'application/json': 'json',
    'text/html': 'html',
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/gif': 'gif',
    'image/tiff': 'tif',
    'image/webp': 'webp'
  };
  if (!category) {
    const upper = fileName.toUpperCase();
    if (/^M\d{6}|METEORO/.test(upper)) category = 'meteoromarinha';
    else if (/SHIP|BBXX|NAVIO/.test(upper)) category = 'ship';
    else if (/PNBOIA|REMOBS|CH[-_]?11|\.(CSV|JSON)$/i.test(upper) && !/DETALHE|ESCALA/.test(upper)) category = 'pnboia';
    else if (/^CS_|^C\.?20\d{2}|CARTA|SINOT|\.(PNG|JPG|JPEG|GIF|TIF|TIFF|WEBP|BMP)$/i.test(upper)) category = 'carta_sinotica';
    else if (/DETALHE|ESCALA/.test(upper)) category = 'detalhe';
    else category = 'avisos';
  }
  const rawMimeIn = String(meta.mime_type || meta.mimetype || '').split(';')[0].trim().toLowerCase();
  if (!/\.[a-z0-9]{2,5}$/i.test(fileName)) {
    const catExtFallback = category === 'detalhe' ? 'pdf' : category === 'ship' ? 'txt' : category === 'pnboia' ? 'csv' : category === 'carta_sinotica' ? 'png' : 'odt';
    const restoredExt = MIME_TO_EXT[rawMimeIn] || catExtFallback;
    fileName = `${fileName}.${restoredExt}`;
  }
  if (!refDate) {
    const mDateInName = fileName.match(/(20\d{2})[-_]?(\d{2})[-_]?(\d{2})/);
    const mMesPtAno = fileName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
      .match(/(?:^|[^A-Z])(JANEIRO|FEVEREIRO|MARCO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO)[_\-\s]*(20\d{2})(?=$|[^0-9])/);
    const mesPtMap = { JANEIRO:'01', FEVEREIRO:'02', MARCO:'03', ABRIL:'04', MAIO:'05', JUNHO:'06', JULHO:'07', AGOSTO:'08', SETEMBRO:'09', OUTUBRO:'10', NOVEMBRO:'11', DEZEMBRO:'12' };
    if (mDateInName) refDate = `${mDateInName[1]}-${mDateInName[2]}-${mDateInName[3]}`;
    else if (mMesPtAno && mesPtMap[mMesPtAno[1]]) refDate = `${mMesPtAno[2]}-${mesPtMap[mMesPtAno[1]]}-01`;
    else refDate = String(meta.uploaded_at || meta.created_at || new Date().toISOString()).slice(0, 10);
  }

  const ano = refDate.slice(0, 4);
  const mes = refDate.slice(5, 7);
  const pm = mesesMap[mes] || `${mes}_MES`;
  const targetFolder = category === 'meteoromarinha' ? `validacao_chm/METEOROMARINHA/${ano}/${pm}/`
    : category === 'ship' ? `comparacao_avisos/navios/${ano}/${pm}/`
      : category === 'carta_sinotica' ? `cartas_sinoticas/${ano}/${pm}/`
        : category === 'pnboia' ? `validacao_chm/PNBOIA_CH11/${ano}/${pm}/`
          : category === 'detalhe' ? `validacao_chm/DETALHES_SERVICO/${ano}/${pm}/`
            : `comparacao_avisos/avisos/${ano}/${pm}/`;

  let numAviso = '';
  if (category === 'avisos') {
    const mNum = fileName.match(/^(\d{1,4})[_/\-](20\d{2})(?=[_.\-\/\s]|$)/);
    if (mNum) numAviso = `${Number(mNum[1])}/${mNum[2]}`;
  }

  const ext = (fileName.split('.').pop() || '').toLowerCase();
  const mimeGuess = meta.mime_type || meta.mimetype || (
    ext === 'pdf' ? 'application/pdf'
      : ext === 'odt' ? 'application/vnd.oasis.opendocument.text'
        : ext === 'png' ? 'image/png'
          : (ext === 'jpg' || ext === 'jpeg') ? 'image/jpeg'
            : 'text/plain'
  );

  return {
    id: 'sf_rec_' + Date.now() + '_' + Math.floor(Math.random() * 99999),
    docKey: rawKey,
    storagePath: storagePath || '',
    refDate,
    category,
    fileName: sanitizarTextoShardSMM(fileName, 260),
    originalName: sanitizarTextoShardSMM(fileName, 260),
    targetFolder,
    detectedMeta: storagePath ? `Recuperado do Storage (${refDate})` : `Recuperado da nuvem (${refDate})`,
    numAviso,
    areasDetectadas: [],
    mimeType: mimeGuess,
    size: Number(meta.size || 0),
    text: '',
    textDeferred: true,
    cloudSaved: true,
    uploadedBy: meta.uploaded_by ? `${meta.uploaded_by} (Recuperado)` : 'Nuvem (Recuperado)',
    uploadedAt: meta.uploaded_at || meta.created_at || new Date().toISOString()
  };
}

async function listarObjetosStorageSecaoPaginadoSMM(baseUrl, onProgress = null) {
  const bucket = (typeof SMM_STORAGE_BUCKET === 'string' && SMM_STORAGE_BUCKET) ? SMM_STORAGE_BUCKET : 'smm-arquivos';
  const cleanUrl = String(baseUrl || '').replace(/\/+$/, '');
  const out = [];
  let offset = 0;
  let ready = false;

  while (offset < 20000) {
    if (typeof pcSyncCancelRequested !== 'undefined' && pcSyncCancelRequested) break;
    const r = await fetchSupabaseComAuthRetrySMM(`${cleanUrl}/storage/v1/object/list/${bucket}`, {
      method: 'POST',
      body: JSON.stringify({ prefix: 'secao', limit: 500, offset, sortBy: { column: 'name', order: 'desc' } })
    }, { 'Content-Type': 'application/json' });
    if (!r.ok) {
      return { ok: false, ready, status: r.status, items: out };
    }
    ready = true;
    const rows = await r.json();
    if (!Array.isArray(rows) || !rows.length) break;
    rows.forEach(item => {
      if (!item || !item.name || item.id === null || item.name.endsWith('.emptyFolderPlaceholder')) return;
      out.push({
        doc_key: item.name,
        storage_path: `secao/${item.name}`,
        size: Number(item.metadata?.size || 0),
        mime_type: item.metadata?.mimetype || '',
        created_at: item.created_at || item.updated_at || ''
      });
    });
    if (onProgress) onProgress(out.length);
    if (rows.length < 500) break;
    offset += 500;
  }

  return { ok: true, ready, status: 200, items: out };
}

async function listarDocsLegadoSecaoPaginadoSMM(baseUrl, onProgress = null) {
  const cleanUrl = String(baseUrl || '').replace(/\/+$/, '');
  const room = typeof SECTION_ROOM_ID === 'string' ? SECTION_ROOM_ID : 'smm-chm-secao-comparacoes';
  const out = [];
  let offset = 0;
  let pageLimit = 1000;
  let useOrder = true;

  while (offset < 20000) {
    if (typeof pcSyncCancelRequested !== 'undefined' && pcSyncCancelRequested) break;
    const orderParam = useOrder ? '&order=uploaded_at.desc' : '';
    const r = await fetchSupabaseComAuthRetrySMM(
      `${cleanUrl}/rest/v1/smm_shared_docs?room_id=eq.${encodeURIComponent(room)}&select=doc_key,file_name,mime_type,uploaded_by,uploaded_at${orderParam}&limit=${pageLimit}&offset=${offset}`,
      {},
      { Accept: 'application/json' }
    );
    if (!r.ok) {
      if ((r.status === 500 || r.status === 504) && (useOrder || pageLimit > 300)) {
        useOrder = false;
        pageLimit = 300;
        continue;
      }
      return { ok: false, status: r.status, items: out };
    }
    const rows = await r.json();
    if (!Array.isArray(rows) || !rows.length) break;
    out.push(...rows);
    if (onProgress) onProgress(out.length);
    if (rows.length < pageLimit) break;
    offset += pageLimit;
  }

  return { ok: true, status: 200, items: out };
}

// -----------------------------------------------------------------------------
// 1.4 CONSOLIDAÇÃO DE RODADAS (ZERO DUPLICIDADE + REVISÕES + HISTÓRICO LEVE)
// -----------------------------------------------------------------------------
function _normAreaChaveSMM(s) {
  if (typeof normTxtSemAcento === 'function') return normTxtSemAcento(s || '');
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
}

function _normNumAvisoChaveSMM(n) {
  if (typeof normNumAvisoCurto === 'function') return normNumAvisoCurto(n);
  const s = String(n || '').trim().toUpperCase();
  const m = s.match(/^0*(\d{1,4})(?:\s*[\/_\-]\s*(\d{2,4}))?/);
  if (m) return `${m[1]}/${m[2] ? (m[2].length === 2 ? '20' + m[2] : m[2]) : '2026'}`;
  return s || 'S/N';
}

function extrairPeriodoRealLinhaAvisoSMM(rw, fallbackPeriodo = '') {
  const candidates = [
    String(rw?.dtIniISO || ''),
    String(rw?.refDate || ''),
    String(rw?.janela || ''),
    String(rw?.dtFimISO || '')
  ];
  for (let i = 0; i < candidates.length; i++) {
    const m = candidates[i].match(/(20\d{2}|19\d{2})-([01]\d)/);
    if (m) return `${m[1]}-${m[2]}`;
  }
  const fb = String(fallbackPeriodo || '').trim();
  if (/^\d{4}-\d{2}$/.test(fb)) return fb;
  const mNum = String(rw?.numAviso || '').match(/\/(20\d{2})$/);
  if (mNum) return `${mNum[1]}-01`;
  return '2026-01';
}

function gerarChaveUnicaLinhaAvisoSMM(rw, fallbackPeriodo = '') {
  const per = extrairPeriodoRealLinhaAvisoSMM(rw, fallbackPeriodo);
  const numNorm = _normNumAvisoChaveSMM(rw?.numAviso);
  const numKey = (!numNorm || numNorm === 'S/N' || numNorm === 'SN')
    ? `SN_${String(rw?.dtIniISO || rw?.refDate || '').slice(0, 13)}_${_normAreaChaveSMM(rw?.tipo || '')}`
    : numNorm;
  return `AV|${per}|${numKey}|${_normAreaChaveSMM(rw?.area || '')}`;
}

function gerarChaveUnicaLinhaMeteoroSMM(rw, fallbackPeriodo = '') {
  const fb = /^\d{4}-\d{2}$/.test(String(fallbackPeriodo || '')) ? `${fallbackPeriodo}-01` : '';
  const dt = String(rw?.data || fb || '').slice(0, 10);
  const prazo = String(rw?.prazo || '24H').toUpperCase();
  return `MM|${dt}|${prazo}|${_normAreaChaveSMM(rw?.area || '')}`;
}

function linhaFoiRevisadaManualmenteSMM(rw) {
  return Boolean(rw && (rw.manualEdited || rw.revisadoPor || rw.notaRevisao || rw.origVeredito));
}

function calcularTaxaBasicaRowsSMM(tipo, rows) {
  const arr = Array.isArray(rows) ? rows : [];
  if (!arr.length) return { c: 0, a: 0, i: 0, n: 0, taxaPct: null };
  let c = 0, a = 0, i = 0, n = 0;
  if (tipo === 'METEOROMARINHA' && arr.some(r => r.sgqC != null)) {
    arr.forEach(r => { c += r.sgqC || 0; a += r.sgqA || 0; i += r.sgqI || 0; n += r.sgqN || 0; });
  } else {
    arr.forEach(r => {
      const v = String(r?.veredito || '').toUpperCase();
      if (v === 'CORRETO') c++;
      else if (v === 'ACEITÁVEL') a++;
      else if (v === 'INCORRETO') i++;
      else n++;
    });
  }
  const aval = c + a + i;
  const taxaPct = aval > 0 ? Number((((c + a) * 100) / aval).toFixed(1)) : null;
  return { c, a, i, n, taxaPct };
}

function reaplicarRevisoesAuditoriaNasRodadasSMM(runsArr, auditoriaArr) {
  if (!Array.isArray(runsArr) || !Array.isArray(auditoriaArr) || !auditoriaArr.length) return 0;
  let count = 0;
  const avMap = new Map();
  const mmMap = new Map();

  runsArr.forEach(run => {
    if (!run || !Array.isArray(run.rows)) return;
    run.rows.forEach(rw => {
      if (run.tipo === 'AVISOS') avMap.set(gerarChaveUnicaLinhaAvisoSMM(rw, run.periodo), rw);
      else mmMap.set(gerarChaveUnicaLinhaMeteoroSMM(rw, run.periodo), rw);
    });
  });

  auditoriaArr.forEach(it => {
    if (!it || !it.classificacaoRevisada || !it.revisadoEm) return;
    if (it.modulo === 'AVISOS') {
      const key = `AV|${it.periodo}|${_normNumAvisoChaveSMM(it.numAviso)}|${_normAreaChaveSMM(it.area)}`;
      const rw = avMap.get(key);
      if (rw && rw.veredito !== it.classificacaoRevisada) {
        if (!rw.origVeredito) rw.origVeredito = rw.veredito;
        rw.veredito = it.classificacaoRevisada;
        rw.revisadoPor = it.revisor || rw.revisadoPor || 'CH-12.2';
        rw.nota = `REVISÃO TÉCNICA (${rw.revisadoPor}): ${it.justificativa || ''} [${it.evidencia || ''}]`;
        rw.manualEdited = true;
        count++;
      }
    } else if (it.modulo === 'METEOROMARINHA') {
      const key = `MM|${String(it.data || '').slice(0, 10)}|${String(it.prazo || '24H').toUpperCase()}|${_normAreaChaveSMM(it.area)}`;
      const rw = mmMap.get(key);
      if (rw) {
        if (it.parametro && it.parametro !== 'Geral' && typeof MAPA_PARAM_METEORO_SIGLA === 'object' && typeof MAPA_CLS_CONCEITO === 'object' && typeof parsearMapaParametrosMeteoro === 'function') {
          const sigla = MAPA_PARAM_METEORO_SIGLA[_normAreaChaveSMM(it.parametro)];
          const conc = MAPA_CLS_CONCEITO[it.classificacaoRevisada];
          if (sigla && conc) {
            const pMap = parsearMapaParametrosMeteoro(rw.previsao);
            if (sigla in pMap && pMap[sigla] !== conc) {
              if (!rw.origPrevisao) rw.origPrevisao = rw.previsao;
              pMap[sigla] = conc;
              rw.previsao = serializarMapaParametrosMeteoro(pMap);
              if (typeof recalcularResumoLinhaMeteoro === 'function') recalcularResumoLinhaMeteoro(rw);
              rw.manualEdited = true;
              count++;
            }
          }
        } else if (rw.veredito !== it.classificacaoRevisada) {
          if (!rw.origVeredito) rw.origVeredito = rw.veredito;
          rw.veredito = it.classificacaoRevisada;
          rw.manualEdited = true;
          count++;
        }
        rw.revisadoPor = it.revisor || rw.revisadoPor || 'CH-12.2';
        rw.notaRevisao = rw.notaRevisao || `REVISÃO TÉCNICA (${rw.revisadoPor}): ${it.justificativa || ''} [${it.evidencia || ''}]`;
      }
    }
  });
  return count;
}

function consolidarRodadasSecaoSMM(runsArr, auditoriaArr = [], existingLog = []) {
  const inputRuns = Array.isArray(runsArr) ? runsArr.filter(Boolean) : [];
  const logOut = Array.isArray(existingLog) ? existingLog.slice(0, 120) : [];
  const seenLogIds = new Set(logOut.map(l => l && l.id).filter(Boolean));
  const buckets = new Map(); // `${tipo}|${YYYY-MM}` -> { tipo, periodo, createdAt, driveCount, webCount, rowMap: Map }
  let rawRowsTotal = 0;

  // Ordena cronologicamente do mais antigo para o mais novo para que o mais recente sobrescreva o automático anterior
  const chrono = [...inputRuns].sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
  chrono.forEach(run => {
    const tipo = run.tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const rows = Array.isArray(run.rows) ? run.rows : [];
    rawRowsTotal += rows.length;

    const runIdStr = String(run.id || '');
    if (!runIdStr.startsWith('cons_') && !seenLogIds.has(runIdStr) && rows.length > 0) {
      seenLogIds.add(runIdStr);
      const st = calcularTaxaBasicaRowsSMM(tipo, rows);
      logOut.unshift({
        id: runIdStr || `log_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        tipo,
        periodo: String(run.periodo || 'TODOS'),
        modo: run.modo || (run.origem === 'DRIVE_COLAB' ? 'Histórica' : 'Completa'),
        origem: run.origem || 'WEB',
        createdAt: run.createdAt || new Date().toISOString(),
        totalLinhas: rows.length,
        corretos: st.c,
        aceitaveis: st.a,
        incorretos: st.i,
        naoObs: st.n,
        taxaPct: st.taxaPct
      });
    }

    rows.forEach(rw => {
      if (!rw || typeof rw !== 'object') return;
      const per = tipo === 'AVISOS'
        ? extrairPeriodoRealLinhaAvisoSMM(rw, run.periodo)
        : (String(rw.data || '').match(/^\d{4}-\d{2}/)?.[0] || (/^\d{4}-\d{2}$/.test(String(run.periodo || '')) ? run.periodo : '2026-01'));
      const bucketKey = `${tipo}|${per}`;
      if (!buckets.has(bucketKey)) {
        buckets.set(bucketKey, {
          tipo,
          periodo: per,
          createdAt: run.createdAt || new Date().toISOString(),
          executadoEm: run.executadoEm || run.receipt?.executadoEm || run.createdAt || '',
          executadoPor: run.executadoPor || run.receipt?.executor || '',
          folderHashV49: run.folderHashV49 || '',
          engineVersion: run.engineVersion || '',
          receipt: run.receipt || null,
          driveCount: 0,
          webCount: 0,
          shipCount: 0,
          rowMap: new Map()
        });
      }
      const b = buckets.get(bucketKey);
      if (run.createdAt && run.createdAt >= b.createdAt) {
        b.createdAt = run.createdAt;
        if (run.executadoEm || run.receipt?.executadoEm) b.executadoEm = run.executadoEm || run.receipt?.executadoEm;
        if (run.executadoPor || run.receipt?.executor) b.executadoPor = run.executadoPor || run.receipt?.executor;
        if (run.folderHashV49) b.folderHashV49 = run.folderHashV49;
        if (run.engineVersion) b.engineVersion = run.engineVersion;
        if (run.receipt) b.receipt = run.receipt;
      } else {
        if (!b.executadoEm && (run.executadoEm || run.receipt?.executadoEm)) b.executadoEm = run.executadoEm || run.receipt?.executadoEm;
        if (!b.executadoPor && (run.executadoPor || run.receipt?.executor)) b.executadoPor = run.executadoPor || run.receipt?.executor;
        if (!b.folderHashV49 && run.folderHashV49) b.folderHashV49 = run.folderHashV49;
        if (!b.engineVersion && run.engineVersion) b.engineVersion = run.engineVersion;
        if (!b.receipt && run.receipt) b.receipt = run.receipt;
      }
      if (run.origem === 'DRIVE_COLAB') b.driveCount++;
      else b.webCount++;
      if ((run.shipCount || 0) > b.shipCount) b.shipCount = run.shipCount || 0;

      const rowKey = tipo === 'AVISOS'
        ? gerarChaveUnicaLinhaAvisoSMM(rw, per)
        : gerarChaveUnicaLinhaMeteoroSMM(rw, per);
      const prev = b.rowMap.get(rowKey);
      if (!prev) {
        b.rowMap.set(rowKey, { ...rw, __ts: run.createdAt || '' });
        return;
      }

      const prevManual = linhaFoiRevisadaManualmenteSMM(prev);
      const curManual = linhaFoiRevisadaManualmenteSMM(rw);
      if (prevManual && !curManual) return; // Revisão manual/Auditoria nunca é sobrescrita pelo automático!
      if (!prevManual && curManual) {
        b.rowMap.set(rowKey, { ...rw, __ts: run.createdAt || '' });
        return;
      }
      // Para Meteoromarinha: não sobrescrever uma avaliação com sgqC preenchido por uma linha NÃO OBSERVADO vazia
      if (tipo === 'METEOROMARINHA' && prev.sgqC != null && rw.sgqC == null && String(rw.veredito || '') === 'NÃO OBSERVADO') {
        return;
      }
      b.rowMap.set(rowKey, { ...rw, __ts: run.createdAt || '' });
    });
  });

  const outRuns = [];
  let consRowsTotal = 0;
  buckets.forEach(b => {
    const cleanRows = Array.from(b.rowMap.values()).map(r => {
      const copy = { ...r };
      delete copy.__ts;
      return copy;
    });
    consRowsTotal += cleanRows.length;
    const slugTipo = b.tipo === 'AVISOS' ? 'AV' : 'MM';
    outRuns.push({
      id: `cons_${slugTipo}_${b.periodo}`,
      tipo: b.tipo,
      periodo: b.periodo,
      origem: (b.driveCount > 0 && b.webCount === 0) ? 'DRIVE_COLAB' : 'CONSOLIDADA',
      ...(b.engineVersion ? { engineVersion: b.engineVersion } : {}),
      createdAt: b.createdAt,
      ...(b.executadoEm ? { executadoEm: b.executadoEm } : {}),
      ...(b.executadoPor ? { executadoPor: b.executadoPor } : {}),
      ...(b.folderHashV49 ? { folderHashV49: b.folderHashV49 } : {}),
      shipCount: b.shipCount,
      rows: cleanRows,
      ...(b.receipt ? { receipt: b.receipt } : {})
    });
  });

  outRuns.sort((a, b) => String(b.periodo || '').localeCompare(String(a.periodo || '')));
  reaplicarRevisoesAuditoriaNasRodadasSMM(outRuns, auditoriaArr);
  logOut.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  const hadDuplicates = (inputRuns.length !== outRuns.length) || (rawRowsTotal > consRowsTotal);
  return {
    runs: outRuns,
    runsHistoryLog: logOut.slice(0, 120),
    hadDuplicates,
    removedRowsCount: Math.max(0, rawRowsTotal - consRowsTotal)
  };
}

function substituirMesNaRodadaPreservandoRevisoesSMM(runsArr, novoRun, auditoriaArr = [], existingLog = []) {
  const tipo = novoRun?.tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
  const per = String(novoRun?.periodo || '').slice(0, 7);
  const inputRuns = Array.isArray(runsArr) ? runsArr.filter(Boolean) : [];
  const outrasRuns = [];
  const manualMap = new Map();

  inputRuns.forEach(r => {
    if (r.tipo === tipo && String(r.periodo || '').slice(0, 7) === per) {
      (r.rows || []).forEach(rw => {
        if (linhaFoiRevisadaManualmenteSMM(rw)) {
          const rk = tipo === 'AVISOS'
            ? gerarChaveUnicaLinhaAvisoSMM(rw, per)
            : gerarChaveUnicaLinhaMeteoroSMM(rw, per);
          manualMap.set(rk, rw);
        }
      });
    } else {
      outrasRuns.push(r);
    }
  });

  const newRowsMap = new Map();
  (novoRun?.rows || []).forEach(rw => {
    if (!rw || typeof rw !== 'object') return;
    const rk = tipo === 'AVISOS'
      ? gerarChaveUnicaLinhaAvisoSMM(rw, per)
      : gerarChaveUnicaLinhaMeteoroSMM(rw, per);
    newRowsMap.set(rk, { ...rw });
  });

  let revisoesPreservadas = 0;
  manualMap.forEach((revRw, rk) => {
    const fresh = newRowsMap.get(rk);
    if (fresh) {
      fresh.origVeredito = revRw.origVeredito || fresh.veredito;
      fresh.veredito = revRw.veredito;
      fresh.revisadoPor = revRw.revisadoPor || fresh.revisadoPor;
      fresh.manualEdited = true;
      if (tipo === 'AVISOS') {
        fresh.nota = revRw.nota || fresh.nota || '';
      } else {
        if (revRw.previsao) fresh.previsao = revRw.previsao;
        if (revRw.obsTexto) fresh.obsTexto = revRw.obsTexto;
        if (revRw.sgqC != null) {
          fresh.sgqC = revRw.sgqC; fresh.sgqA = revRw.sgqA; fresh.sgqI = revRw.sgqI; fresh.sgqN = revRw.sgqN;
        }
        if (revRw.notaRevisao) fresh.notaRevisao = revRw.notaRevisao;
      }
      revisoesPreservadas++;
    } else {
      newRowsMap.set(rk, { ...revRw });
      revisoesPreservadas++;
    }
  });

  const slugTipo = tipo === 'AVISOS' ? 'AV' : 'MM';
  const receiptOut = novoRun?.receipt ? { ...novoRun.receipt, revisoesPreservadas } : undefined;
  const runMes = {
    id: `cons_${slugTipo}_${per}`,
    tipo,
    periodo: per,
    origem: novoRun?.origem || 'CONSOLIDADA',
    ...(novoRun?.engineVersion ? { engineVersion: novoRun.engineVersion } : {}),
    createdAt: novoRun?.createdAt || new Date().toISOString(),
    executadoEm: novoRun?.executadoEm || novoRun?.receipt?.executadoEm || novoRun?.createdAt || new Date().toISOString(),
    ...(novoRun?.executadoPor || novoRun?.receipt?.executor ? { executadoPor: novoRun.executadoPor || novoRun.receipt?.executor } : {}),
    ...(novoRun?.folderHashV49 ? { folderHashV49: novoRun.folderHashV49 } : {}),
    shipCount: Number(novoRun?.shipCount || 0),
    rows: Array.from(newRowsMap.values()),
    ...(receiptOut ? { receipt: receiptOut } : {})
  };

  const outRuns = [...outrasRuns, runMes];
  outRuns.sort((a, b) => String(b.periodo || '').localeCompare(String(a.periodo || '')));
  const revAudCount = reaplicarRevisoesAuditoriaNasRodadasSMM(outRuns, auditoriaArr);
  if (runMes.receipt) {
    runMes.receipt.revisoesPreservadas = Math.max(runMes.receipt.revisoesPreservadas || 0, revAudCount);
  }

  const logOut = Array.isArray(existingLog) ? existingLog.slice(0, 120) : [];
  logOut.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  return {
    runs: outRuns,
    runsHistoryLog: logOut,
    runMes,
    revisoesPreservadas: runMes.receipt?.revisoesPreservadas || revisoesPreservadas
  };
}

function registrarExecucaoNoHistoricoLeveSMM(info) {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!Array.isArray(sectionData.runsHistoryLog)) sectionData.runsHistoryLog = [];
  const entry = {
    id: info?.id || `exec_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    tipo: info?.tipo || 'AVISOS',
    periodo: String(info?.periodo || 'INCREMENTAL'),
    modo: info?.modo || 'Incremental',
    origem: info?.origem || 'WEB',
    createdAt: info?.createdAt || new Date().toISOString(),
    totalLinhas: Number(info?.totalLinhas || 0),
    corretos: Number(info?.corretos || 0),
    aceitaveis: Number(info?.aceitaveis || 0),
    incorretos: Number(info?.incorretos || 0),
    naoObs: Number(info?.naoObs || 0),
    taxaPct: info?.taxaPct ?? null
  };
  sectionData.runsHistoryLog.unshift(entry);
  sectionData.runsHistoryLog = sectionData.runsHistoryLog.slice(0, 120);
}

// -----------------------------------------------------------------------------
// 1.5 COMPARAÇÃO INCREMENTAL AUTOMÁTICA (PÓS-UPLOAD + ROTINA DIÁRIA)
// -----------------------------------------------------------------------------
function solicitarParadaComparacaoAutoSMM() {
  smmCompCancelRequested = true;
  if (typeof globalThis !== 'undefined') globalThis.smmCompCancelRequested = true;
  try {
    const ctrl = smmCompAbortController || (typeof globalThis !== 'undefined' ? globalThis.smmCompAbortController : null);
    if (ctrl && typeof ctrl.abort === 'function' && !ctrl.signal?.aborted) {
      ctrl.abort(new Error('SMM_COMP_CANCELLED'));
    }
  } catch (_) {}
  if (smmAutoCompTimer) { clearTimeout(smmAutoCompTimer); smmAutoCompTimer = null; }
  if (typeof mostrarToast === 'function') mostrarToast('⏹️ Interrompendo comparação imediatamente (downloads, APIs e validações)...');
  renderizarBannerAutoComparacaoSMM();
}

function obterAssinaturaArquivoAvalSMM(f) {
  return `${f?.size || 0}|${f?.uploadedAt || ''}|${f?.fileName || ''}`;
}

function listarArquivosPendentesComparacaoSMM(tipo, opts = {}) {
  const isAv = tipo === 'AVISOS';
  const cat = isAv ? 'avisos' : 'meteoromarinha';
  const files = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.files)) ? sectionData.files : [];
  const runs = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.runs)) ? sectionData.runs : [];
  const evalMap = (typeof sectionData !== 'undefined' && sectionData?.autoCompareMeta?.evaluatedFiles && typeof sectionData.autoCompareMeta.evaluatedFiles === 'object')
    ? sectionData.autoCompareMeta.evaluatedFiles : {};

  // Monta índices rápidos das linhas já existentes nas rodadas consolidadas
  const avNumsAval = new Set();
  const avNumAreasAval = new Map();
  const mmDatasAval = new Set();
  runs.forEach(r => {
    if (!r || r.tipo !== tipo || !Array.isArray(r.rows)) return;
    r.rows.forEach(rw => {
      if (isAv) {
        const nk = _normNumAvisoChaveSMM(rw.numAviso);
        if (nk && nk !== 'S/N') {
          avNumsAval.add(nk);
          if (!avNumAreasAval.has(nk)) avNumAreasAval.set(nk, new Set());
          avNumAreasAval.get(nk).add(_normAreaChaveSMM(rw.area));
        }
      } else {
        const dt = String(rw.data || '').slice(0, 10);
        if (dt) mmDatasAval.add(dt);
      }
    });
  });

  const candidatos = files.filter(f => {
    if (!f || f.category !== cat || f.isTemplate) return false;
    if (!opts.allFiles && opts.periodo && !String(f.refDate || '').startsWith(opts.periodo)) return false;
    return true;
  });

  const pendentes = [];
  let jaAvaliados = 0;

  candidatos.forEach(f => {
    const fKey = f.docKey || f.id || `${cat}|${f.fileName}|${f.refDate}`;
    const sig = obterAssinaturaArquivoAvalSMM(f);
    const ev = evalMap[fKey];
    if (ev && ev.hash === sig) {
      jaAvaliados++;
      return;
    }
    // Se já veio do histórico consolidado (DRIVE_COLAB) com a mesma numeração/data, considera avaliado
    if (isAv && f.numAviso) {
      const nk = _normNumAvisoChaveSMM(f.numAviso);
      if (avNumsAval.has(nk)) {
        const detAreas = Array.isArray(f.areasDetectadas) ? f.areasDetectadas : [];
        const areasRun = avNumAreasAval.get(nk);
        if (!detAreas.length || (areasRun && detAreas.every(a => areasRun.has(_normAreaChaveSMM(a))))) {
          jaAvaliados++;
          return;
        }
      }
    } else if (!isAv && f.refDate && mmDatasAval.has(String(f.refDate).slice(0, 10))) {
      jaAvaliados++;
      return;
    }
    pendentes.push(f);
  });

  // Mais recentes primeiro (garante que o trimestre atual atualize na hora)
  pendentes.sort((a, b) => String(b.refDate || '').localeCompare(String(a.refDate || '')));
  return { pendentes, totalCategoria: candidatos.length, jaAvaliados };
}

function marcarArquivosComoAvaliadosSMM(tipo, filesList) {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!sectionData.autoCompareMeta || typeof sectionData.autoCompareMeta !== 'object') {
    sectionData.autoCompareMeta = { enabled: false, lastDailyRunDate: '', lastRunAt: '', lastSummary: '', evaluatedFiles: {} };
  }
  if (!sectionData.autoCompareMeta.evaluatedFiles || typeof sectionData.autoCompareMeta.evaluatedFiles !== 'object') {
    sectionData.autoCompareMeta.evaluatedFiles = {};
  }
  const nowIso = new Date().toISOString();
  (filesList || []).forEach(f => {
    if (!f) return;
    const fKey = f.docKey || f.id || `${f.category}|${f.fileName}|${f.refDate}`;
    sectionData.autoCompareMeta.evaluatedFiles[fKey] = {
      hash: obterAssinaturaArquivoAvalSMM(f),
      evaluatedAt: nowIso,
      tipo
    };
  });
}

function alternarAutoComparacaoDiariaSMM(enabled) {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!sectionData.autoCompareMeta || typeof sectionData.autoCompareMeta !== 'object') {
    sectionData.autoCompareMeta = { enabled: false, policyVersion: 2, lastDailyRunDate: '', lastRunAt: '', lastSummary: '', evaluatedFiles: {} };
  }
  sectionData.autoCompareMeta.enabled = Boolean(enabled);
  sectionData.autoCompareMeta.policyVersion = 2;
  if (typeof salvarDadosSecaoNuvem === 'function') salvarDadosSecaoNuvem().catch(() => {});
  renderizarBannerAutoComparacaoSMM();
}

function agendarComparacaoIncrementalAutoSMM(opts = {}) {
  if (typeof sectionData === 'undefined' || sectionData?.autoCompareMeta?.enabled !== true) return;
  if (opts.avisos) smmAutoCompPendingOpts.avisos = true;
  if (opts.meteoro) smmAutoCompPendingOpts.meteoro = true;
  if (opts.motivo) smmAutoCompPendingOpts.motivo = opts.motivo;
  if (smmAutoCompTimer) clearTimeout(smmAutoCompTimer);

  smmAutoCompTimer = setTimeout(async () => {
    smmAutoCompTimer = null;
    if (typeof pcSyncRunning !== 'undefined' && pcSyncRunning) {
      agendarComparacaoIncrementalAutoSMM(smmAutoCompPendingOpts);
      return;
    }
    const req = { ...smmAutoCompPendingOpts };
    smmAutoCompPendingOpts = { avisos: false, meteoro: false, motivo: '' };
    const mesAtual = typeof formatDateISO === 'function' ? formatDateISO(new Date()).slice(0, 7) : new Date().toISOString().slice(0, 7);

    if (req.avisos && typeof executarComparacaoAvisosWeb === 'function') {
      const prontAv = typeof analisarProntidaoMesComparacaoSMM === 'function' ? analisarProntidaoMesComparacaoSMM('AVISOS', mesAtual) : { blocked: false };
      if (!prontAv.blocked) {
        await executarComparacaoAvisosWeb(true, { periodo: mesAtual, confirmedPartial: true, origemAuto: req.motivo || 'Automática (mês atual)' });
      }
    }
    if (req.meteoro && typeof executarComparacaoMeteoroWeb === 'function') {
      const prontMm = typeof analisarProntidaoMesComparacaoSMM === 'function' ? analisarProntidaoMesComparacaoSMM('METEOROMARINHA', mesAtual) : { blocked: false };
      if (!prontMm.blocked) {
        await executarComparacaoMeteoroWeb(true, { periodo: mesAtual, confirmedPartial: true, origemAuto: req.motivo || 'Automática (mês atual)' });
      }
    }
    renderizarBannerAutoComparacaoSMM();
  }, 1600);
}

function verificarEDispararComparacaoDiariaSMM() {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!sectionData.autoCompareMeta || typeof sectionData.autoCompareMeta !== 'object') {
    sectionData.autoCompareMeta = { enabled: false, lastDailyRunDate: '', lastRunAt: '', lastSummary: '', evaluatedFiles: {} };
  }
  if (sectionData.autoCompareMeta.enabled !== true) {
    renderizarBannerAutoComparacaoSMM();
    return;
  }
  const hojeIso = typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10);
  const mesAtual = hojeIso.slice(0, 7);
  const prontAv = typeof analisarProntidaoMesComparacaoSMM === 'function' ? analisarProntidaoMesComparacaoSMM('AVISOS', mesAtual) : { blocked: true };
  const prontMm = typeof analisarProntidaoMesComparacaoSMM === 'function' ? analisarProntidaoMesComparacaoSMM('METEOROMARINHA', mesAtual) : { blocked: true };
  const pendAv = listarArquivosPendentesComparacaoSMM('AVISOS', { periodo: mesAtual, allFiles: false });
  const pendMm = listarArquivosPendentesComparacaoSMM('METEOROMARINHA', { periodo: mesAtual, allFiles: false });

  if ((!prontAv.blocked && pendAv.pendentes.length > 0) || (!prontMm.blocked && pendMm.pendentes.length > 0)) {
    sectionData.autoCompareMeta.lastDailyRunDate = hojeIso;
    agendarComparacaoIncrementalAutoSMM({
      avisos: !prontAv.blocked && pendAv.pendentes.length > 0,
      meteoro: !prontMm.blocked && pendMm.pendentes.length > 0,
      motivo: 'Rotina automática (mês atual)'
    });
  } else {
    sectionData.autoCompareMeta.lastDailyRunDate = hojeIso;
  }
  renderizarBannerAutoComparacaoSMM();
}

function renderizarBannerAutoComparacaoSMM() {
  if (typeof document === 'undefined') return;
  const enabled = typeof sectionData !== 'undefined' && sectionData?.autoCompareMeta?.enabled === true;
  const lastAt = sectionData?.autoCompareMeta?.lastRunAt ? new Date(sectionData.autoCompareMeta.lastRunAt).toLocaleString('pt-BR') : 'Manual (sob seu comando)';
  const runningAv = typeof autoCompRunning !== 'undefined' && autoCompRunning.avisos;
  const runningMm = typeof autoCompRunning !== 'undefined' && autoCompRunning.meteoro;

  const fillEl = (elId, isRunning) => {
    const el = document.getElementById(elId);
    if (!el) return;
    const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
    const statusBadge = isRunning
      ? `<span class="badge badge-warn">⏳ Comparando mês selecionado...</span> <button type="button" class="btn btn-xs btn-danger" onclick="solicitarParadaComparacaoAutoSMM()">⏹️ Parar</button>`
      : (enabled
        ? `<span class="badge badge-info">🤖 Auto ativo (somente mês atual completo)</span>`
        : `<span class="badge badge-success">🎛️ Execução 100% sob seu comando</span>`);

    el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:0.73rem;">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        ${statusBadge}
        <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;color:var(--text-muted);" title="Opção avançada: desligada por padrão. Se ativada, compara apenas o mês atual em andamento quando os 3 arquivos existirem.">
          <input type="checkbox" ${enabled ? 'checked' : ''} onchange="alternarAutoComparacaoDiariaSMM(this.checked)" /> Modo automático avançado (só mês atual)
        </label>
      </div>
      <span style="color:var(--text-muted);">Última execução: ${esc(lastAt)}</span>
    </div>`;
  };

  fillEl('secAvisosAutoStatus', runningAv);
  fillEl('secMeteoroAutoStatus', runningMm);
}

const _smmPropagacaoAtivaSetV496 = new Set();

function propagarAlteracaoSistemaSMM(dominio = 'all', opts = {}) {
  const domKey = String(dominio || 'all');
  if (_smmPropagacaoAtivaSetV496.has(domKey)) return false;
  _smmPropagacaoAtivaSetV496.add(domKey);
  try {
    const isAll = domKey === 'all';
    const isCompSgq = isAll || domKey === 'comp_sgq' || domKey === 'auditoria';
    const isArquivos = isAll || domKey === 'arquivos';
    const isMilitar = isAll || domKey === 'militar';
    const hasDom = typeof document !== 'undefined';

    if (isCompSgq) {
      if (typeof garantirListaAuditoriaIncorretos === 'function' && !opts.skipAuditRebuild) {
        try { garantirListaAuditoriaIncorretos(); } catch (_) {}
      }
      if (typeof renderizarBannerAutoComparacaoSMM === 'function') renderizarBannerAutoComparacaoSMM();
      if (typeof atualizarBadgeAuditoriaIncorretos === 'function') atualizarBadgeAuditoriaIncorretos();
      if (typeof renderizarHistoricoRodadasSecao === 'function') renderizarHistoricoRodadasSecao();
      if (typeof sincronizarRunsAtuaisCompSMM === 'function') sincronizarRunsAtuaisCompSMM(opts.tipo);
      if (typeof renderizarSeletorArquivosCompV48 === 'function') {
        renderizarSeletorArquivosCompV48('AVISOS');
        renderizarSeletorArquivosCompV48('METEOROMARINHA');
      }
      if (typeof renderizarSubAbaAuditoriaCompV50 === 'function') {
        renderizarSubAbaAuditoriaCompV50('AVISOS');
        renderizarSubAbaAuditoriaCompV50('METEOROMARINHA');
      }
      if (typeof atualizarSubAbaGraficosSeAbertaV50 === 'function') {
        atualizarSubAbaGraficosSeAbertaV50('AVISOS');
        atualizarSubAbaGraficosSeAbertaV50('METEOROMARINHA');
      }
      if (hasDom && !opts.skipAuditRender && document.getElementById('secSubAuditoria')?.classList.contains('active') && typeof renderizarAuditoriaIncorretos === 'function') {
        renderizarAuditoriaIncorretos();
      }
      if (hasDom && document.getElementById('secSubGraficos')?.classList.contains('active')) {
        if (typeof rerenderSgqPreservandoScroll === 'function') rerenderSgqPreservandoScroll();
        else if (typeof renderizarGraficosSgq === 'function') renderizarGraficosSgq();
      }
      if (typeof sincronizarQuadroTrimestralDestacadoV50 === 'function') sincronizarQuadroTrimestralDestacadoV50();
      if (hasDom && document.getElementById('secSubArquivos')?.classList.contains('active') && typeof renderizarTabelaArquivosSecao === 'function') {
        renderizarTabelaArquivosSecao();
      }
    }

    if (isArquivos) {
      if (typeof renderizarListaUploadsServico === 'function') renderizarListaUploadsServico();
      if (hasDom && document.getElementById('secSubArquivos')?.classList.contains('active') && typeof renderizarTabelaArquivosSecao === 'function') {
        renderizarTabelaArquivosSecao();
      }
      if (typeof renderizarSeletorArquivosCompV48 === 'function') {
        renderizarSeletorArquivosCompV48('AVISOS');
        renderizarSeletorArquivosCompV48('METEOROMARINHA');
      }
      if (typeof renderizarPreflightComparacaoSMM === 'function') {
        renderizarPreflightComparacaoSMM('AVISOS');
        renderizarPreflightComparacaoSMM('METEOROMARINHA');
      }
      if (hasDom && document.getElementById('secSubAtendimento')?.classList.contains('active')) {
        if (typeof renderizarArvoreAtendimentoV49 === 'function') renderizarArvoreAtendimentoV49();
        if (typeof buscarArquivosAtendimentoCliente === 'function') buscarArquivosAtendimentoCliente();
      }
    }

    if (isMilitar) {
      if (typeof renderizarPainelAdestSecao === 'function') renderizarPainelAdestSecao();
      if (typeof renderizarPainelSitrepSecao === 'function') renderizarPainelSitrepSecao();
      if (typeof renderizarPainelAdestramento === 'function') renderizarPainelAdestramento();
      if (typeof renderizarOsPreview === 'function') renderizarOsPreview();
      if (hasDom && document.getElementById('reqFeriasModalBackdropV48')?.classList.contains('open') && typeof atualizarPreviaReqFeriasV48 === 'function') {
        atualizarPreviaReqFeriasV48();
      }
      if (hasDom && document.getElementById('secSubAgenda')?.classList.contains('active') && typeof renderizarPainelAgendaSecaoV46 === 'function') {
        renderizarPainelAgendaSecaoV46();
      }
      if (hasDom && document.getElementById('secSubGraficos')?.classList.contains('active') && typeof secGrafModo !== 'undefined' && secGrafModo === 'SITREP' && typeof renderizarGraficosSgq === 'function') {
        renderizarGraficosSgq();
      }
    }

    if (typeof atualizarBadgesGovernanca === 'function') atualizarBadgesGovernanca();
    if (hasDom && document.getElementById('secSubComando')?.classList.contains('active')) {
      if (typeof renderizarPainelComandoAtivo === 'function') renderizarPainelComandoAtivo();
      else if (typeof secCmdInnerTab !== 'undefined' && secCmdInnerTab === 'apresentacao' && typeof renderizarCentralApresentacaoSgqSubMoura === 'function') {
        renderizarCentralApresentacaoSgqSubMoura();
      }
    }
    return true;
  } finally {
    _smmPropagacaoAtivaSetV496.delete(domKey);
  }
}

if (typeof globalThis !== 'undefined') globalThis.propagarAlteracaoSistemaSMM = propagarAlteracaoSistemaSMM;
if (typeof window !== 'undefined') window.propagarAlteracaoSistemaSMM = propagarAlteracaoSistemaSMM;

function atualizarGraficosEFichasSgqPosComparacaoSMM(opts = {}) {
  return propagarAlteracaoSistemaSMM('comp_sgq', opts);
}
