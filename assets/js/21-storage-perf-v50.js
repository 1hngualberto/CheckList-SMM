/* ============================================================================
   MÓDULO 21 (v50.0): PERFORMANCE EXTREMA, DELTA SYNC SQL, INDEXEDDB & R2
   - Substitui o JSONB monolítico de 5,3 MB por sync delta em tabelas SQL
     (smm_comp_runs, smm_auditoria_items, smm_files_index)
   - Cache assíncrono em IndexedDB (sem QuotaExceededError nem travamento de UI)
   - Suporte nativo ao Cloudflare R2 Gateway (10 GB grátis, egress zero)
   ============================================================================ */
(function (global) {
  'use strict';

  const SMM_IDB_NAME_V50 = 'smm_ch122_cache_v50';
  const SMM_IDB_STORE_V50 = 'kv';
  const SMM_R2_GATEWAY_URL_V50 = 'https://smm-r2-gateway.antunes-synop.workers.dev';

  let _idbPromise = null;
  let _r2HealthCheckedAt = 0;
  let _r2Healthy = null;
  const _R2_HEALTH_OK_TTL_MS = 5 * 60 * 1000;
  const _R2_HEALTH_FAIL_TTL_MS = 30 * 1000;
  let _r2Capabilities = {
    ok: false,
    r2Bound: false,
    ch11Configured: false,
    driveProxyConfigured: false,
    driveUrlConfigured: false
  };
  if (typeof global !== 'undefined') global.smmR2GatewayCapabilitiesV55 = { ..._r2Capabilities };

  const _sqlRunSigs = new Map();
  const _sqlAuditSigs = new Map();
  const _sqlFileSigs = new Map();
  let _sqlSyncPrimed = false;
  let _debouncedSaveTimer = null;

  function hashStrFnvV50(str) {
    const s = String(str || '');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, '0') + '_' + s.length;
  }

  function smmIdbOpenV50() {
    if (_idbPromise) return _idbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    _idbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open(SMM_IDB_NAME_V50, 1);
        req.onupgradeneeded = ev => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(SMM_IDB_STORE_V50)) {
            db.createObjectStore(SMM_IDB_STORE_V50);
          }
        };
        req.onsuccess = ev => resolve(ev.target.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return _idbPromise;
  }

  async function smmIdbGetV50(key) {
    const db = await smmIdbOpenV50();
    if (!db) return null;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(SMM_IDB_STORE_V50, 'readonly');
        const req = tx.objectStore(SMM_IDB_STORE_V50).get(String(key));
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function smmIdbSetV50(key, val) {
    const db = await smmIdbOpenV50();
    if (!db) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(SMM_IDB_STORE_V50, 'readwrite');
        const req = tx.objectStore(SMM_IDB_STORE_V50).put(val, String(key));
        req.onsuccess = () => resolve(true);
        req.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  async function smmIdbDelV50(key) {
    const db = await smmIdbOpenV50();
    if (!db) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(SMM_IDB_STORE_V50, 'readwrite');
        const req = tx.objectStore(SMM_IDB_STORE_V50).delete(String(key));
        req.onsuccess = () => resolve(true);
        req.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  function getCloudCfgV50() {
    if (typeof cloudSyncCfg !== 'undefined' && cloudSyncCfg) return cloudSyncCfg;
    return global.cloudSyncCfg || null;
  }

  function getAuthSessV50() {
    if (typeof smmAuthSession !== 'undefined' && smmAuthSession) return smmAuthSession;
    return global.smmAuthSession || null;
  }

  function getSupaFetchFn() {
    if (typeof global.fetchSupabaseComAuthRetrySMM === 'function') {
      return (url, opts, hdrs) => global.fetchSupabaseComAuthRetrySMM(url, opts, hdrs);
    }
    const cfg = getCloudCfgV50();
    const sess = getAuthSessV50();
    const mkHdrs = typeof global.montarHeadersSupabase === 'function'
      ? global.montarHeadersSupabase
      : (k, h) => ({ apikey: k, Authorization: `Bearer ${sess?.access_token || k}`, ...(h || {}) });
    return (url, opts, hdrs) => fetch(url, { ...(opts || {}), headers: mkHdrs(cfg?.anonKey, hdrs) });
  }

  async function fetchPostgrestPaginadoV50(relUrl, pageSize = 1000, maxPages = 60) {
    const cfg = getCloudCfgV50();
    if (!cfg?.url || !cfg?.anonKey) return { ok: false, rows: [] };
    const supaFetch = getSupaFetchFn();
    const fullUrl = `${cfg.url.replace(/\/+$/, '')}/rest/v1/${relUrl}`;
    const firstRes = await supaFetch(fullUrl, {}, {
      Accept: 'application/json',
      Prefer: 'count=exact',
      Range: `0-${pageSize - 1}`,
      'Range-Unit': 'items'
    });
    if (!firstRes.ok) return { ok: false, status: firstRes.status, rows: [] };
    const firstChunk = await firstRes.json();
    if (!Array.isArray(firstChunk) || !firstChunk.length) return { ok: true, rows: [] };
    if (firstChunk.length < pageSize) return { ok: true, rows: firstChunk };

    const cr = String(firstRes.headers?.get?.('Content-Range') || '');
    const mTot = cr.match(/\/(\d+)$/);
    if (mTot) {
      const totalRows = Math.min(Number(mTot[1]), maxPages * pageSize);
      const totalPages = Math.ceil(totalRows / pageSize);
      const pagesData = new Array(totalPages);
      pagesData[0] = firstChunk;
      const pending = [];
      for (let p = 1; p < totalPages; p++) pending.push(p);
      let cursor = 0;
      let failedStatus = 0;
      const workerCount = Math.min(4, pending.length);
      await Promise.all(Array.from({ length: workerCount }, async () => {
        while (!failedStatus) {
          const idx = cursor++;
          if (idx >= pending.length) break;
          const p = pending[idx];
          const from = p * pageSize;
          const to = from + pageSize - 1;
          const r = await supaFetch(fullUrl, {}, {
            Accept: 'application/json',
            Range: `${from}-${to}`,
            'Range-Unit': 'items'
          });
          if (!r.ok) { failedStatus = r.status; return; }
          const chunk = await r.json();
          pagesData[p] = Array.isArray(chunk) ? chunk : [];
        }
      }));
      if (failedStatus) return { ok: false, status: failedStatus, rows: pagesData.flat().filter(Boolean) };
      return { ok: true, rows: pagesData.flat() };
    }

    const out = [...firstChunk];
    for (let page = 1; page < maxPages; page++) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const r = await supaFetch(fullUrl, {}, {
        Accept: 'application/json',
        Range: `${from}-${to}`,
        'Range-Unit': 'items'
      });
      if (!r.ok) return { ok: false, status: r.status, rows: out };
      const chunk = await r.json();
      if (!Array.isArray(chunk) || !chunk.length) break;
      out.push(...chunk);
      if (chunk.length < pageSize) break;
    }
    return { ok: true, rows: out };
  }

  function runKeyDeRunV50(r) {
    const tipo = r?.tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
    const per = String(r?.periodo || '').slice(0, 7);
    return per ? `${tipo}|${per}` : String(r?.id || `${tipo}|_`);
  }

  function sigRunV50(r) {
    const rows = Array.isArray(r?.rows) ? r.rows : [];
    const revSample = rows.map(rw => `${rw.veredito || ''}|${rw.revisadoPor || ''}|${rw.notaRevisao || ''}`).join(';');
    return hashStrFnvV50([
      r?.tipo || '',
      r?.periodo || '',
      r?.engineVersion || '',
      r?.executadoEm || r?.createdAt || '',
      r?.executadoPor || '',
      r?.folderHashV49 || '',
      rows.length,
      r?.receipt?.revisoesPreservadas || 0,
      revSample
    ].join('||'));
  }

  function sigAuditV50(it) {
    return hashStrFnvV50(JSON.stringify(it || {}));
  }

  function docKeyDeFileV50(f) {
    return String(f?.docKey || f?.id || `${f?.category || 'outros'}|${f?.refDate || ''}|${f?.fileName || ''}`);
  }

  function sigFileV50(f) {
    return hashStrFnvV50([
      f?.id || '',
      f?.category || '',
      f?.refDate || '',
      f?.fileName || '',
      f?.originalName || '',
      f?.targetFolder || '',
      f?.size || 0,
      f?.contentHash || '',
      f?.storageProvider || '',
      f?.storagePath || '',
      f?.cloudSaved ? '1' : '0',
      String(f?.text || '').slice(0, 180),
      f?.uploadedAt || ''
    ].join('|'));
  }

  function resetarHashesDeltaSqlV50() {
    _sqlRunSigs.clear();
    _sqlAuditSigs.clear();
    _sqlFileSigs.clear();
    _sqlSyncPrimed = false;
    _sqlFilesSigPrimedV65 = false;
    _sqlCachedFilesRefV65 = null;
  }

  let _sqlLoadInFlightV65 = null;
  let _sqlFilesSigPrimedV65 = false;
  let _sqlCachedFilesRefV65 = null;

  function _mapearFileRowSqlV50(row, computeSig = true) {
    const txtPrev = String(row.text_preview || '');
    const rawRd = String(row.ref_date || '').slice(0, 10);
    const fnForDate = String(row.file_name || row.original_name || '');
    let effRd = rawRd;
    const mShip = fnForDate.match(/SHIP[_-]?(20\d{2})-(\d{2})-(\d{2})/i);
    const mMet = fnForDate.match(/^M(?:(20\d{2})|(\d{2}))(\d{2})(\d{2})(?:00|06|12|18)\b/i);
    const mCartaCs = fnForDate.match(/^(?:CS_|carta_)(20\d{2})(\d{2})(\d{2})\b/i);
    const mCarta = fnForDate.match(/^C(\d{2})(\d{2})(\d{2})(?:00|06|12|18)\b/i);
    if (mShip) effRd = `${mShip[1]}-${mShip[2]}-${mShip[3]}`;
    else if (mMet) effRd = `${mMet[1] || ('20' + mMet[2])}-${mMet[3]}-${mMet[4]}`;
    else if (mCartaCs) effRd = `${mCartaCs[1]}-${mCartaCs[2]}-${mCartaCs[3]}`;
    else if (mCarta) effRd = `20${mCarta[1]}-${mCarta[2]}-${mCarta[3]}`;
    const stPath = String(row.storage_path || '');
    const f = {
      id: row.file_id || `sf_sql_${row.doc_key}`,
      docKey: row.doc_key,
      storagePath: stPath,
      storageProvider: row.storage_provider || (stPath.startsWith('gdrive:') ? 'gdrive' : (stPath.startsWith('r2:') ? 'r2' : 'legacy_db')),
      ...(stPath.startsWith('gdrive:') ? { driveFileId: stPath.slice(7) } : {}),
      ...(row.content_hash ? { contentHash: row.content_hash } : {}),
      refDate: effRd,
      year: effRd.slice(0, 4),
      month: effRd.slice(5, 7),
      category: row.category || 'outros',
      fileName: row.file_name || row.doc_key,
      originalName: row.original_name || row.file_name || '',
      targetFolder: row.target_folder || '',
      sourceSubfolder: row.source_subfolder || '',
      detectedMeta: row.detected_meta || '',
      numAviso: row.num_aviso || '',
      tipoAviso: row.tipo_aviso || '',
      areasDetectadas: Array.isArray(row.areas_detectadas) ? row.areas_detectadas : [],
      isTemplate: Boolean(row.is_template),
      mimeType: row.mime_type || 'application/octet-stream',
      size: Number(row.size_bytes || 0),
      text: txtPrev,
      textDeferred: true,
      cloudSaved: row.cloud_saved !== false,
      uploadedBy: row.uploaded_by || '',
      uploadedAt: row.uploaded_at || ''
    };
    if (computeSig) _sqlFileSigs.set(row.doc_key, sigFileV50(f));
    return f;
  }

  async function _consultarCountRemotoFilesSqlV65() {
    const cfg = getCloudCfgV50();
    const supaFetch = getSupaFetchFn();
    if (!cfg?.url || !cfg?.anonKey) return -1;
    try {
      const r = await supaFetch(`${cfg.url.replace(/\/+$/, '')}/rest/v1/smm_files_index?select=doc_key&limit=1`, {}, {
        Accept: 'application/json',
        Prefer: 'count=exact',
        Range: '0-0',
        'Range-Unit': 'items'
      });
      if (!r.ok) return -1;
      const cr = String(r.headers?.get?.('Content-Range') || '');
      const m = cr.match(/\/(\d+)$/);
      return m ? Number(m[1]) : -1;
    } catch (_) {
      return -1;
    }
  }

  async function carregarSecaoSqlV50(opts = {}) {
    if (_sqlLoadInFlightV65 && !opts?.forceFull) return _sqlLoadInFlightV65;
    const run = _carregarSecaoSqlCoreV65(opts).finally(() => {
      if (_sqlLoadInFlightV65 === run) _sqlLoadInFlightV65 = null;
    });
    _sqlLoadInFlightV65 = run;
    return run;
  }

  async function _carregarSecaoSqlCoreV65(opts = {}) {
    const cfg = getCloudCfgV50();
    if (!cfg?.url || !cfg?.anonKey) return { ok: false };
    try {
      let cachedFiles = (Array.isArray(global.sectionData?.files) && global.sectionData.files.length >= 100)
        ? global.sectionData.files
        : [];
      if (!cachedFiles.length && typeof smmIdbGetV50 === 'function') {
        const cachedSec = await smmIdbGetV50('smm_section_cache_v1').catch(() => null);
        if (cachedSec && Array.isArray(cachedSec.files) && cachedSec.files.length >= 100) {
          cachedFiles = cachedSec.files;
        }
      }
      let lastFilesSyncAt = '';
      for (let i = 0; i < cachedFiles.length; i++) {
        const u = String(cachedFiles[i]?.uploadedAt || '');
        if (u && (!lastFilesSyncAt || u > lastFilesSyncAt)) lastFilesSyncAt = u;
      }
      const canTryDelta = Boolean(!opts?.forceFull && cachedFiles.length >= 100 && lastFilesSyncAt);

      const filesSelect = 'smm_files_index?select=doc_key,file_id,category,ref_date,file_name,original_name,target_folder,source_subfolder,detected_meta,num_aviso,tipo_aviso,areas_detectadas,is_template,mime_type,size_bytes,content_hash,storage_provider,storage_path,cloud_saved,text_preview,uploaded_by,uploaded_at';

      const [runsRes, auditRes, filesOrDeltaRes, remoteCount] = await Promise.all([
        fetchPostgrestPaginadoV50('smm_comp_runs?select=run_key,tipo,periodo,origem,engine_version,created_at,executado_em,executado_por,folder_hash,ship_count,row_count,rows_json,receipt_json&order=periodo.desc', 200, 10),
        fetchPostgrestPaginadoV50('smm_auditoria_items?select=id,modulo,periodo,run_id,status_atual,payload_json&order=id.asc', 1000, 15),
        canTryDelta
          ? fetchPostgrestPaginadoV50(`${filesSelect}&uploaded_at=gt.${encodeURIComponent(lastFilesSyncAt)}&order=uploaded_at.desc`, 1000, 5)
          : fetchPostgrestPaginadoV50(`${filesSelect}&order=uploaded_at.desc`, 1000, 60),
        canTryDelta ? _consultarCountRemotoFilesSqlV65() : Promise.resolve(-1)
      ]);

      let filesRes = filesOrDeltaRes;
      let files = [];
      let usedCacheDelta = false;

      if (canTryDelta && filesOrDeltaRes.ok) {
        const byKey = new Map();
        cachedFiles.forEach(f => {
          if (!f || typeof f !== 'object') return;
          const k = docKeyDeFileV50(f);
          if (k) byKey.set(k, f);
        });
        (filesOrDeltaRes.rows || []).forEach(row => {
          const mapped = _mapearFileRowSqlV50(row, false);
          byKey.set(docKeyDeFileV50(mapped), mapped);
        });
        const merged = Array.from(byKey.values());
        if (remoteCount >= 0 && merged.length === remoteCount) {
          files = merged;
          usedCacheDelta = true;
          _sqlCachedFilesRefV65 = merged;
          _sqlFilesSigPrimedV65 = false;
        } else {
          filesRes = await fetchPostgrestPaginadoV50(`${filesSelect}&order=uploaded_at.desc`, 1000, 60);
        }
      }

      if (!runsRes.ok || !auditRes.ok || !filesRes.ok) {
        return { ok: false, runsOk: runsRes.ok, auditOk: auditRes.ok, filesOk: filesRes.ok };
      }

      const runs = (runsRes.ok ? runsRes.rows : []).map(row => {
        const obj = {
          id: `cons_${row.tipo === 'METEOROMARINHA' ? 'MM' : 'AV'}_${row.periodo}`,
          tipo: row.tipo,
          periodo: row.periodo,
          origem: row.origem || 'CONSOLIDADA',
          ...(row.engine_version ? { engineVersion: isNaN(Number(row.engine_version)) ? row.engine_version : Number(row.engine_version) } : {}),
          createdAt: row.created_at || row.executado_em || '',
          ...(row.executado_em ? { executadoEm: row.executado_em } : {}),
          ...(row.executado_por ? { executadoPor: row.executado_por } : {}),
          ...(row.folder_hash ? { folderHashV49: row.folder_hash } : {}),
          shipCount: Number(row.ship_count || 0),
          rows: Array.isArray(row.rows_json) ? row.rows_json : [],
          ...(row.receipt_json ? { receipt: row.receipt_json } : {})
        };
        _sqlRunSigs.set(row.run_key || runKeyDeRunV50(obj), sigRunV50(obj));
        return obj;
      });

      const auditoriaIncorretos = (auditRes.ok ? auditRes.rows : [])
        .map(row => {
          const item = row.payload_json && typeof row.payload_json === 'object' ? { ...row.payload_json } : { id: row.id, modulo: row.modulo, periodo: row.periodo, runId: row.run_id, statusAtual: row.status_atual };
          _sqlAuditSigs.set(String(item.id || row.id), sigAuditV50(item));
          return item;
        });

      if (!usedCacheDelta) {
        files = (filesRes.ok ? filesRes.rows : []).map(row => _mapearFileRowSqlV50(row, true));
        _sqlCachedFilesRefV65 = files;
        _sqlFilesSigPrimedV65 = true;
      }

      _sqlSyncPrimed = true;
      return {
        ok: true,
        runsOk: runsRes.ok,
        auditOk: auditRes.ok,
        filesOk: filesRes.ok,
        usedCacheDelta,
        runs,
        auditoriaIncorretos,
        files
      };
    } catch (e) {
      console.warn('[SMM v50 SQL] Falha ao carregar tabelas SQL:', e);
      return { ok: false };
    }
  }

  async function upsertLotesPostgrestV50(table, onConflictCol, records, batchSize = 150) {
    if (!records.length) return true;
    const cfg = getCloudCfgV50();
    const supaFetch = getSupaFetchFn();
    const url = `${cfg.url.replace(/\/+$/, '')}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflictCol)}`;
    const hdrs = {
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal'
    };
    for (let i = 0; i < records.length; i += batchSize) {
      const slice = records.slice(i, i + batchSize);
      const r = await supaFetch(url, { method: 'POST', body: JSON.stringify(slice).replace(/\\u0000/g, '') }, hdrs);
      if (!r.ok) {
        console.warn(`[SMM v50 SQL] Falha upsert ${table}:`, r.status);
        return false;
      }
    }
    return true;
  }

  async function deletePorChavesPostgrestV50(table, col, keys, batchSize = 120) {
    if (!keys.length) return true;
    const cfg = getCloudCfgV50();
    const supaFetch = getSupaFetchFn();
    for (let i = 0; i < keys.length; i += batchSize) {
      const slice = keys.slice(i, i + batchSize);
      const inList = slice.map(k => `"${String(k).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`).join(',');
      const url = `${cfg.url.replace(/\/+$/, '')}/rest/v1/${table}?${encodeURIComponent(col)}=in.(${encodeURIComponent(inList)})`;
      const r = await supaFetch(url, { method: 'DELETE' }, { Prefer: 'return=minimal' });
      if (!r.ok) {
        console.warn(`[SMM v50 SQL] Falha delete ${table}:`, r.status);
        return false;
      }
    }
    return true;
  }

  function montarSlimRootPayloadV50(secData, runsCount, audsCount, filesCount) {
    const rawAuto = (secData.autoCompareMeta && typeof secData.autoCompareMeta === 'object') ? secData.autoCompareMeta : {};
    const { evaluatedFiles: _evIgnored, ...leanAutoMeta } = rawAuto;
    const inlineLocalOnly = (Array.isArray(secData.files) ? secData.files : [])
      .filter(f => f && typeof f === 'object' && !f.cloudSaved && !f.storagePath)
      .slice(0, 50);
    return {
      ...secData,
      sqlNormalizedV50: true,
      runs: [],
      auditoriaIncorretos: [],
      files: inlineLocalOnly,
      filesSharded: true,
      runsTotalCount: runsCount,
      auditoriaTotalCount: audsCount,
      filesTotalCount: filesCount,
      autoCompareMeta: { ...leanAutoMeta, evaluatedFiles: {} }
    };
  }

  async function salvarDeltaSecaoSqlV50(secData, opts = {}) {
    const cfg = getCloudCfgV50();
    const sess = getAuthSessV50();
    if (!cfg?.url || !cfg?.anonKey || !secData) return { ok: false, usedSql: false };
    // Somente supervisor tem policy de escrita ampla em smm_comp_runs e smm_auditoria_items
    if (sess && sess.isSupervisor === false) {
      return { ok: false, usedSql: false };
    }
    if (opts?.metadataOnly || (!_sqlSyncPrimed && !(secData.files || []).length && !(secData.runs || []).length)) {
      return { ok: false, usedSql: false };
    }

    try {
      const runs = Array.isArray(secData.runs) ? secData.runs : [];
      const auds = Array.isArray(secData.auditoriaIncorretos) ? secData.auditoriaIncorretos : [];
      const files = Array.isArray(secData.files) ? secData.files : [];

      if (_sqlSyncPrimed && Boolean(secData.sqlNormalizedV50) && opts?.lightMetaSync) {
        return {
          ok: true,
          usedSql: true,
          slimRootPayload: montarSlimRootPayloadV50(secData, runs.length, auds.length, files.length),
          stats: { upRuns: 0, upAuds: 0, upFiles: 0, deleted: 0 }
        };
      }

      // 1) Delta de runs
      const nextRunKeys = new Set();
      const upRuns = [];
      const nextRunSigs = new Map();
      runs.forEach(r => {
        if (!r || !r.tipo || !r.periodo) return;
        const rk = runKeyDeRunV50(r);
        const sg = sigRunV50(r);
        nextRunKeys.add(rk);
        nextRunSigs.set(rk, sg);
        if (!_sqlSyncPrimed || _sqlRunSigs.get(rk) !== sg) {
          upRuns.push({
            run_key: rk,
            tipo: r.tipo,
            periodo: String(r.periodo).slice(0, 7),
            origem: r.origem || 'CONSOLIDADA',
            engine_version: r.engineVersion != null ? String(r.engineVersion) : null,
            created_at: r.createdAt || new Date().toISOString(),
            executado_em: r.executadoEm || r.receipt?.executadoEm || r.createdAt || new Date().toISOString(),
            executado_por: r.executadoPor || r.receipt?.executor || '',
            folder_hash: r.folderHashV49 || null,
            ship_count: Number(r.shipCount || 0),
            row_count: Array.isArray(r.rows) ? r.rows.length : 0,
            rows_json: Array.isArray(r.rows) ? r.rows : [],
            receipt_json: r.receipt || null,
            updated_at: new Date().toISOString()
          });
        }
      });
      const delRuns = _sqlSyncPrimed ? Array.from(_sqlRunSigs.keys()).filter(k => !nextRunKeys.has(k)) : [];

      // 2) Delta de auditoria
      const nextAudKeys = new Set();
      const upAuds = [];
      const nextAudSigs = new Map();
      auds.forEach(a => {
        if (!a || !a.id) return;
        const id = String(a.id);
        const sg = sigAuditV50(a);
        nextAudKeys.add(id);
        nextAudSigs.set(id, sg);
        if (!_sqlSyncPrimed || _sqlAuditSigs.get(id) !== sg) {
          upAuds.push({
            id,
            modulo: a.modulo || 'AVISOS',
            periodo: String(a.periodo || '').slice(0, 7),
            run_id: a.runId || null,
            status_atual: a.statusAtual || 'INCORRETO',
            payload_json: a,
            updated_at: new Date().toISOString()
          });
        }
      });
      const delAuds = _sqlSyncPrimed ? Array.from(_sqlAuditSigs.keys()).filter(k => !nextAudKeys.has(k)) : [];

      // 3) Delta de files_index
      if (!_sqlFilesSigPrimedV65 && Array.isArray(_sqlCachedFilesRefV65) && _sqlCachedFilesRefV65.length) {
        _sqlFileSigs.clear();
        _sqlCachedFilesRefV65.forEach(cf => {
          if (cf && cf.fileName) _sqlFileSigs.set(docKeyDeFileV50(cf), sigFileV50(cf));
        });
        _sqlFilesSigPrimedV65 = true;
      }
      const nextFileKeys = new Set();
      const upFiles = [];
      const nextFileSigs = new Map();
      files.forEach(f => {
        if (!f || !f.fileName) return;
        const dk = docKeyDeFileV50(f);
        const sg = sigFileV50(f);
        nextFileKeys.add(dk);
        nextFileSigs.set(dk, sg);
        if (!_sqlSyncPrimed || _sqlFileSigs.get(dk) !== sg) {
          const rd = String(f.refDate || '');
          const prov = f.storageProvider || (String(f.storagePath || '').startsWith('r2:') ? 'r2' : (f.storagePath ? 'supabase_storage' : 'legacy_db'));
          upFiles.push({
            doc_key: dk,
            file_id: f.id || null,
            category: f.category || 'outros',
            ref_date: rd,
            ref_ym: rd.slice(0, 7),
            ref_year: rd.slice(0, 4),
            file_name: String(f.fileName || '').slice(0, 260),
            original_name: String(f.originalName || '').slice(0, 260),
            target_folder: f.targetFolder || '',
            source_subfolder: f.sourceSubfolder || '',
            detected_meta: f.detectedMeta || '',
            num_aviso: f.numAviso || '',
            tipo_aviso: f.tipoAviso || '',
            areas_detectadas: Array.isArray(f.areasDetectadas) ? f.areasDetectadas : [],
            is_template: Boolean(f.isTemplate),
            mime_type: f.mimeType || 'application/octet-stream',
            size_bytes: Number(f.size || 0),
            content_hash: f.contentHash || null,
            storage_provider: prov,
            storage_path: f.storagePath || '',
            cloud_saved: f.cloudSaved !== false,
            text_preview: String(f.text || '').slice(0, 180),
            uploaded_by: f.uploadedBy || '',
            uploaded_at: f.uploadedAt || new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        }
      });
      const delFiles = (!opts.isCheckpoint && _sqlSyncPrimed)
        ? Array.from(_sqlFileSigs.keys()).filter(k => !nextFileKeys.has(k))
        : [];

      const ok1 = await upsertLotesPostgrestV50('smm_comp_runs', 'run_key', upRuns, 5);
      const ok2 = await upsertLotesPostgrestV50('smm_auditoria_items', 'id', upAuds, 150);
      const ok3 = await upsertLotesPostgrestV50('smm_files_index', 'doc_key', upFiles, 250);
      const okD1 = delRuns.length ? await deletePorChavesPostgrestV50('smm_comp_runs', 'run_key', delRuns) : true;
      const okD2 = delAuds.length ? await deletePorChavesPostgrestV50('smm_auditoria_items', 'id', delAuds) : true;
      const okD3 = delFiles.length ? await deletePorChavesPostgrestV50('smm_files_index', 'doc_key', delFiles) : true;

      if (!ok1 || !ok2 || !ok3 || !okD1 || !okD2 || !okD3) {
        return { ok: false, usedSql: false };
      }

      _sqlRunSigs.clear(); nextRunSigs.forEach((v, k) => _sqlRunSigs.set(k, v));
      _sqlAuditSigs.clear(); nextAudSigs.forEach((v, k) => _sqlAuditSigs.set(k, v));
      _sqlFileSigs.clear(); nextFileSigs.forEach((v, k) => _sqlFileSigs.set(k, v));
      _sqlFilesSigPrimedV65 = true;
      _sqlCachedFilesRefV65 = files;
      _sqlSyncPrimed = true;

      // Payload raiz super-enxuto (~55 KB em vez de 5,3 MB) mantendo todas as configs, metas e alertas!
      const slimRootPayload = montarSlimRootPayloadV50(secData, runs.length, auds.length, files.length);

      return {
        ok: true,
        usedSql: true,
        slimRootPayload,
        stats: {
          upRuns: upRuns.length,
          upAuds: upAuds.length,
          upFiles: upFiles.length,
          deleted: delRuns.length + delAuds.length + delFiles.length
        }
      };
    } catch (e) {
      console.warn('[SMM v50 SQL] Erro no delta save:', e);
      return { ok: false, usedSql: false };
    }
  }

  function agendarSalvarDadosSecaoNuvemV50(opts = {}, delayMs = 350) {
    if (_debouncedSaveTimer) clearTimeout(_debouncedSaveTimer);
    _debouncedSaveTimer = setTimeout(() => {
      _debouncedSaveTimer = null;
      if (typeof global.salvarDadosSecaoNuvem === 'function') {
        global.salvarDadosSecaoNuvem({ silent: true, skipConsolidate: true, ...opts }).catch(() => {});
      }
    }, delayMs);
  }

  async function verificarR2GatewayV50(force = false) {
    const now = Date.now();
    if (!force && _r2Healthy !== null && _r2HealthCheckedAt > 0) {
      const ttl = _r2Healthy ? _R2_HEALTH_OK_TTL_MS : _R2_HEALTH_FAIL_TTL_MS;
      if ((now - _r2HealthCheckedAt) < ttl) return _r2Healthy;
    }
    _r2HealthCheckedAt = now;
    try {
      const doFetch = typeof global.smmFetchComTimeoutIntegral === 'function'
        ? (u, o) => global.smmFetchComTimeoutIntegral(u, o, 6000)
        : (u, o) => fetch(u, o);
      const r = await doFetch(`${SMM_R2_GATEWAY_URL_V50}/health`, { method: 'GET' });
      if (!r || !r.ok) { _r2Healthy = false; return false; }
      const j = await r.json().catch(() => ({}));
      _r2Capabilities = {
        ok: Boolean(j?.ok),
        r2Bound: Boolean(j?.r2Bound),
        ch11Configured: Boolean(j?.ch11Configured),
        driveProxyConfigured: Boolean(j?.driveProxyConfigured),
        driveUrlConfigured: Boolean(j?.driveUrlConfigured)
      };
      if (typeof global !== 'undefined') global.smmR2GatewayCapabilitiesV55 = { ..._r2Capabilities };
      _r2Healthy = Boolean(j?.ok && j?.r2Bound);
      return _r2Healthy;
    } catch (_) {
      _r2Healthy = false;
      return false;
    }
  }

  async function obterCapabilitiesR2GatewayV55(force = false) {
    await verificarR2GatewayV50(force);
    return { ..._r2Capabilities };
  }

  global.SMM_R2_GATEWAY_URL_V50 = SMM_R2_GATEWAY_URL_V50;
  global.smmIdbOpenV50 = smmIdbOpenV50;
  global.smmIdbGetV50 = smmIdbGetV50;
  global.smmIdbSetV50 = smmIdbSetV50;
  global.smmIdbDelV50 = smmIdbDelV50;
  global.carregarSecaoSqlV50 = carregarSecaoSqlV50;
  global.salvarDeltaSecaoSqlV50 = salvarDeltaSecaoSqlV50;
  global.resetarHashesDeltaSqlV50 = resetarHashesDeltaSqlV50;
  global.agendarSalvarDadosSecaoNuvemV50 = agendarSalvarDadosSecaoNuvemV50;
  global.verificarR2GatewayV50 = verificarR2GatewayV50;
  global.obterCapabilitiesR2GatewayV55 = obterCapabilitiesR2GatewayV55;
})(typeof window !== 'undefined' ? window : globalThis);
