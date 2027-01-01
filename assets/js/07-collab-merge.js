// =============================================================================
// MÓDULO 35 (v39.2): COLABORAÇÃO MULTIUSUÁRIO SEM SOBRESCRITA
// 1. MERGE 3-WAY CAMPO-A-CAMPO & POR ID DE REGISTRO (previne "lost update")
// 2. VERIFICAÇÃO OTIMISTA DE VERSÃO ANTES DE GRAVAR EM TODAS AS 3 SALAS
// 3. PRESENÇA AO VIVO ("🟢 X online • Fulano em Auditoria") + REALTIME EFETIVO
// =============================================================================

const smmRoomBaseCache = {}; // roomId -> { updatedAt: string, snapshot: object }
const smmRoomSaveQueue = {}; // roomId -> Promise chain (serializa gravações locais)
let smmPresenceChannel = null;
let smmPresencePeers = []; // lista atual de usuários online

function smmDeepCloneSafe(obj) {
  try { return obj == null ? obj : JSON.parse(JSON.stringify(obj)); } catch (e) { return obj; }
}

function smmDeepEqualSafe(a, b) {
  if (a === b) return true;
  if (a == null || b == null || typeof a !== typeof b) return false;
  if (typeof a !== 'object') return false;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; }
}

function smmExtrairChaveItemArray(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  for (const k of ['id', 'auditKey', 'docKey', 'token', 'date', 'key', 'code', 'fileName']) {
    if (item[k] !== undefined && item[k] !== null && String(item[k]).trim() !== '') {
      return `${k}:${String(item[k])}`;
    }
  }
  return null;
}

function smmArrayEhDeRegistrosChaveados(arr) {
  if (!Array.isArray(arr) || !arr.length) return false;
  let hits = 0;
  const sampleLen = Math.min(arr.length, 6);
  for (let i = 0; i < sampleLen; i++) {
    if (smmExtrairChaveItemArray(arr[i])) hits++;
  }
  return hits >= Math.ceil(sampleLen * 0.7);
}

/**
 * Merge 3-Way determinístico (base = último estado sincronizado, local = sua edição, remote = edição do colega):
 * - Preserva alterações em itens/campos distintos feitos por pessoas diferentes;
 * - Respeita exclusões reais (item que estava no base e foi removido por um dos lados);
 * - Registra conflitos reais apenas quando ambos alteraram EXATAMENTE o mesmo campo para valores distintos.
 */
function merge3WaySMM(base, local, remote, path = '', conflicts = []) {
  if (smmDeepEqualSafe(local, remote)) return smmDeepCloneSafe(local);
  if (smmDeepEqualSafe(local, base)) return smmDeepCloneSafe(remote);
  if (smmDeepEqualSafe(remote, base)) return smmDeepCloneSafe(local);

  // Arrays de registros com chave (bpmes, files, auditoriaIncorretos, people, orders, sheets, tasks, ramais, schedule...)
  if (Array.isArray(local) && Array.isArray(remote)) {
    const baseArr = Array.isArray(base) ? base : [];
    const keyed = smmArrayEhDeRegistrosChaveados(local) || smmArrayEhDeRegistrosChaveados(remote) || smmArrayEhDeRegistrosChaveados(baseArr);
    if (keyed) {
      const toMap = (arr) => {
        const m = new Map();
        const order = [];
        arr.forEach((it, idx) => {
          const k = smmExtrairChaveItemArray(it) || `__idx_${idx}`;
          if (!m.has(k)) order.push(k);
          m.set(k, it);
        });
        return { m, order };
      };
      const bM = toMap(baseArr);
      const lM = toMap(local);
      const rM = toMap(remote);

      const allKeys = [];
      const seen = new Set();
      [...lM.order, ...rM.order].forEach(k => {
        if (!seen.has(k)) { seen.add(k); allKeys.push(k); }
      });

      const out = [];
      for (const k of allKeys) {
        const inB = bM.m.has(k);
        const inL = lM.m.has(k);
        const inR = rM.m.has(k);
        if (inL && inR) {
          const mergedItem = merge3WaySMM(inB ? bM.m.get(k) : undefined, lM.m.get(k), rM.m.get(k), path ? `${path}[${k}]` : k, conflicts);
          out.push(mergedItem);
        } else if (inL && !inR) {
          // Só no local: mantém se foi adicionado agora OU se foi editado localmente contra o base
          if (!inB || !smmDeepEqualSafe(bM.m.get(k), lM.m.get(k))) {
            out.push(smmDeepCloneSafe(lM.m.get(k)));
          }
          // Caso contrário, o colega excluiu intencionalmente → respeita a exclusão!
        } else if (!inL && inR) {
          // Só no remoto: mantém se o colega adicionou agora OU editou contra o base
          if (!inB || !smmDeepEqualSafe(bM.m.get(k), rM.m.get(k))) {
            out.push(smmDeepCloneSafe(rM.m.get(k)));
          }
          // Caso contrário, você excluiu intencionalmente → respeita a sua exclusão!
        }
      }
      return out;
    }
    // Array simples de primitivos (ex.: lista de strings): união respeitando remoção
    const baseSet = new Set(baseArr.map(x => JSON.stringify(x)));
    const localSet = new Set(local.map(x => JSON.stringify(x)));
    const remoteSet = new Set(remote.map(x => JSON.stringify(x)));
    const mergedArr = [];
    const pushed = new Set();
    [...local, ...remote].forEach(item => {
      const s = JSON.stringify(item);
      if (pushed.has(s)) return;
      const inB = baseSet.has(s), inL = localSet.has(s), inR = remoteSet.has(s);
      if ((inL && inR) || (inL && !inB) || (inR && !inB)) {
        pushed.add(s);
        mergedArr.push(smmDeepCloneSafe(item));
      }
    });
    return mergedArr;
  }

  // Objetos planos / dicionários (checklist, mmRounds, flags, manualSgq, sitrepDays, sectionProfile...)
  if (local && remote && typeof local === 'object' && typeof remote === 'object' && !Array.isArray(local) && !Array.isArray(remote)) {
    const baseObj = (base && typeof base === 'object' && !Array.isArray(base)) ? base : {};
    const keys = new Set([...Object.keys(baseObj), ...Object.keys(local), ...Object.keys(remote)]);
    const res = {};
    for (const k of keys) {
      if (k === 'updatedAt') {
        res[k] = new Date().toISOString();
        continue;
      }
      const inB = Object.prototype.hasOwnProperty.call(baseObj, k);
      const inL = Object.prototype.hasOwnProperty.call(local, k);
      const inR = Object.prototype.hasOwnProperty.call(remote, k);
      const subPath = path ? `${path}.${k}` : k;
      if (inL && inR) {
        res[k] = merge3WaySMM(inB ? baseObj[k] : undefined, local[k], remote[k], subPath, conflicts);
      } else if (inL && !inR) {
        if (!inB || !smmDeepEqualSafe(baseObj[k], local[k])) res[k] = smmDeepCloneSafe(local[k]);
      } else if (!inL && inR) {
        if (!inB || !smmDeepEqualSafe(baseObj[k], remote[k])) res[k] = smmDeepCloneSafe(remote[k]);
      }
    }
    return res;
  }

  // Sem base sincronizada ainda (ex.: boot antes do pull): preserva conclusão/dados preenchidos no remoto
  if (base === undefined) {
    if (typeof local === 'boolean' && typeof remote === 'boolean' && /\.done$/i.test(path)) {
      return local || remote;
    }
    if (local === null && remote !== null) {
      return smmDeepCloneSafe(remote);
    }
    if (typeof local === 'string' && typeof remote === 'string' && local.trim() === '' && remote.trim() !== '') {
      return remote;
    }
    if (/\.status$/i.test(path) && local === 'pending' && (remote === 'done' || remote === 'na')) {
      return remote;
    }
  }

  // Conflito real no mesmo campo primitivo: mantém a alteração mais recente (local) e registra o aviso
  if (path && !/updatedAt|savedAt|lastSync/i.test(path)) {
    conflicts.push(path);
  }
  return smmDeepCloneSafe(local);
}

function resetarBaseCacheSalaSMM(roomId) {
  if (roomId) {
    delete smmRoomBaseCache[roomId];
  } else {
    Object.keys(smmRoomBaseCache).forEach(k => delete smmRoomBaseCache[k]);
  }
}
if (typeof window !== 'undefined') {
  window.resetarBaseCacheSalaSMM = resetarBaseCacheSalaSMM;
}

function registrarBaseSnapshotSalaSMM(roomId, snapshotObj, updatedAt) {
  if (!roomId || !snapshotObj || typeof snapshotObj !== 'object') return;
  smmRoomBaseCache[roomId] = {
    updatedAt: String(updatedAt || snapshotObj.updatedAt || ''),
    snapshot: smmDeepCloneSafe(snapshotObj)
  };
}

async function verificarEMesclarAntesDeSalvarSMM(roomId, localObj, applyMergedFn, transformRemoteFn = null) {
  if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey || !roomId) {
    return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };
  }
  const baseEntry = smmRoomBaseCache[roomId];
  try {
    // Checagem ultra-leve: só updated_at e updated_by (com renovação automática de JWT se preciso)
    const metaUrl = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(roomId)}&select=updated_at,updated_by`;
    const rMeta = typeof fetchSupabaseComAuthRetrySMM === 'function'
      ? await fetchSupabaseComAuthRetrySMM(metaUrl, {}, { 'Accept': 'application/json' })
      : await fetch(metaUrl, { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) });
    if (!rMeta.ok) return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };
    const metaRows = await rMeta.json();
    const meta = metaRows?.[0];
    if (!meta || !meta.updated_at) return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };

    const ehProprio = String(meta.updated_by || '').startsWith(`${SYNC_CLIENT_ID}|`);
    const mesmoTs = baseEntry && baseEntry.updatedAt && meta.updated_at === baseEntry.updatedAt;
    if (mesmoTs || (ehProprio && baseEntry)) {
      return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };
    }

    // Outro usuário gravou antes de nós → baixa o remoto e aplica Merge 3-Way!
    const fullUrl = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(roomId)}&select=state_json,updated_at,updated_by`;
    const rFull = typeof fetchSupabaseComAuthRetrySMM === 'function'
      ? await fetchSupabaseComAuthRetrySMM(fullUrl, {}, { 'Accept': 'application/json' })
      : await fetch(fullUrl, { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) });
    if (!rFull.ok) return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };
    const fullRows = await rFull.json();
    let remoteJson = fullRows?.[0]?.state_json;
    if (!remoteJson || typeof remoteJson !== 'object' || !Object.keys(remoteJson).length) {
      return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };
    }
    if (typeof transformRemoteFn === 'function') {
      remoteJson = await transformRemoteFn(remoteJson);
    }

    const remoteActor = String(fullRows?.[0]?.updated_by || '').split('|')[1] || 'outro usuário';
    const conflicts = [];
    const baseSnapshot = (baseEntry && baseEntry.snapshot && typeof baseEntry.snapshot === 'object') ? baseEntry.snapshot : undefined;
    const merged = merge3WaySMM(baseSnapshot, localObj, remoteJson, '', conflicts);
    if (typeof applyMergedFn === 'function') applyMergedFn(merged);

    if (conflicts.length) {
      const campos = conflicts.slice(0, 3).map(c => c.split('.').slice(-2).join('.')).join(', ');
      mostrarToast(`⚠️ ${remoteActor} editou o mesmo campo (${campos}) ao mesmo tempo — sua alteração foi preservada e os demais dados foram mesclados!`);
    } else {
      mostrarToast(`🔄 Alterações simultâneas de ${remoteActor} foram mescladas automaticamente sem perda!`);
    }
    return { merged, hadRemoteChange: true, conflicts, remoteActor };
  } catch (e) {
    return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };
  }
}

function enfileirarSalvamentoSalaSMM(roomId, taskFn, opts = {}) {
  const rid = String(roomId || 'default');
  const timeoutMs = Math.max(2000, Number(opts?.timeoutMs || 35000));
  const prev = smmRoomSaveQueue[rid] || Promise.resolve();
  const next = prev.catch(() => {}).then(() => {
    let timer = null;
    const watchdog = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`SMM_SAVE_QUEUE_TIMEOUT:${rid}`));
      }, timeoutMs);
      if (typeof timer.unref === 'function') timer.unref();
    });
    return Promise.race([Promise.resolve().then(() => taskFn()), watchdog])
      .finally(() => {
        if (timer) clearTimeout(timer);
      });
  });
  const tail = next.catch(() => {});
  smmRoomSaveQueue[rid] = tail;
  tail.finally(() => {
    if (smmRoomSaveQueue[rid] === tail) delete smmRoomSaveQueue[rid];
  });
  return next;
}

// -----------------------------------------------------------------------------
// INSTALAÇÃO DOS WRAPPERS DE MERGE 3-WAY NAS 3 SALAS PRINCIPAIS
// -----------------------------------------------------------------------------
function instalarMotorMergeColaborativoSMM() {
  // 1) SALA COMUM (smm-chm-principal)
  const origAplicarSnap = window.aplicarSnapshotRemoto;
  if (typeof origAplicarSnap === 'function' && !origAplicarSnap.__smmCollabWrapped) {
    const wrappedSnap = function (row) {
      const ok = origAplicarSnap.apply(this, arguments);
      if (row?.state_json && cloudSyncCfg?.roomId) {
        registrarBaseSnapshotSalaSMM(cloudSyncCfg.roomId, state, row.updated_at);
      }
      return ok;
    };
    wrappedSnap.__smmCollabWrapped = true;
    window.aplicarSnapshotRemoto = wrappedSnap;
  }

  const origEnviarComum = window.enviarEstadoParaNuvem;
  if (typeof origEnviarComum === 'function' && !origEnviarComum.__smmCollabWrapped) {
    const wrappedEnviar = function (avisar = false, opts = {}) {
      const rid = cloudSyncCfg?.roomId || 'smm-chm-principal';
      return enfileirarSalvamentoSalaSMM(rid, async () => {
        if (cloudSyncApplyingRemote) return;
        const mRes = opts?.skipMerge
          ? { merged: state, hadRemoteChange: false, conflicts: [], remoteActor: '' }
          : await verificarEMesclarAntesDeSalvarSMM(rid, state, (merged) => {
              state = typeof normalizarEstado === 'function'
                ? normalizarEstado(merged)
                : { ...(typeof criarEstadoInicial === 'function' ? criarEstadoInicial(null) : {}), ...merged };
              if (typeof garantirPortDualDataSMM === 'function') garantirPortDualDataSMM();
              try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
            });
        const r = await origEnviarComum.call(this, avisar, opts);
        registrarBaseSnapshotSalaSMM(rid, state, cloudSyncLastUpdatedAt || new Date().toISOString());
        if (mRes.hadRemoteChange && typeof renderizarTudo === 'function') {
          cloudSyncApplyingRemote = true;
          try { renderizarTudo(); } finally { cloudSyncApplyingRemote = false; }
        }
        return r;
      });
    };
    wrappedEnviar.__smmCollabWrapped = true;
    window.enviarEstadoParaNuvem = wrappedEnviar;
  }

  // 2) ÁREA EXCLUSIVA (smm-chm-secao-comparacoes)
  const cloneSecaoSemFilesSMM = (sec) => {
    if (!sec || typeof sec !== 'object') return sec;
    const isSqlNormalized = Boolean(sec.sqlNormalizedV50);
    const isFilesSharded = Boolean(sec.sqlNormalizedV50 || sec.filesSharded);
    const {
      files: _ignoredFiles,
      runs: _ignoredRuns,
      auditoriaIncorretos: _ignoredAuds,
      autoCompareMeta: _rawAuto,
      ...rest
    } = sec;
    const leanAuto = (_rawAuto && typeof _rawAuto === 'object')
      ? { ..._rawAuto, evaluatedFiles: isSqlNormalized ? {} : (_rawAuto.evaluatedFiles || {}) }
      : _rawAuto;
    if (isSqlNormalized) {
      return { ...rest, runs: [], auditoriaIncorretos: [], autoCompareMeta: leanAuto };
    }
    if (isFilesSharded) {
      return { ...rest, runs: _ignoredRuns, auditoriaIncorretos: _ignoredAuds, autoCompareMeta: leanAuto };
    }
    return { ...rest, files: _ignoredFiles, runs: _ignoredRuns, auditoriaIncorretos: _ignoredAuds, autoCompareMeta: leanAuto };
  };
  const origCarregarSec = window.carregarDadosSecaoNuvem;
  if (typeof origCarregarSec === 'function' && !origCarregarSec.__smmCollabWrapped) {
    const wrappedLoadSec = async function (...args) {
      const res = await origCarregarSec.apply(this, args);
      if (sectionData && typeof SECTION_ROOM_ID !== 'undefined') {
        registrarBaseSnapshotSalaSMM(SECTION_ROOM_ID, cloneSecaoSemFilesSMM(sectionData), sectionData.updatedAt);
      }
      return res;
    };
    wrappedLoadSec.__smmCollabWrapped = true;
    window.carregarDadosSecaoNuvem = wrappedLoadSec;
  }

  const origSalvarSec = window.salvarDadosSecaoNuvem;
  if (typeof origSalvarSec === 'function' && !origSalvarSec.__smmCollabWrapped) {
    const wrappedSaveSec = function (opts = {}) {
      return enfileirarSalvamentoSalaSMM(SECTION_ROOM_ID, async () => {
        if (opts && (opts.skipMerge || opts.isCheckpoint)) {
          const okFast = await origSalvarSec.call(this, opts);
          if (okFast) registrarBaseSnapshotSalaSMM(SECTION_ROOM_ID, cloneSecaoSemFilesSMM(sectionData), sectionData.updatedAt);
          return okFast;
        }
        const mRes = await verificarEMesclarAntesDeSalvarSMM(SECTION_ROOM_ID, cloneSecaoSemFilesSMM(sectionData), (merged) => {
          const localFiles = sectionData.files;
          const localRuns = sectionData.runs;
          const localAuds = sectionData.auditoriaIncorretos;
          const usaSqlNorm = Boolean(sectionData.sqlNormalizedV50);
          sectionData = {
            ...sectionData,
            ...merged,
            files: Array.isArray(localFiles) && localFiles.length ? localFiles : (Array.isArray(merged?.files) ? merged.files : []),
            // v55.6 P1-C: no modo legado (sem SQL normalizado), preserva o resultado do 3-Way Merge em runs e auditoriaIncorretos
            runs: usaSqlNorm
              ? (Array.isArray(localRuns) && localRuns.length ? localRuns : (Array.isArray(merged?.runs) ? merged.runs : []))
              : (Array.isArray(merged?.runs) ? merged.runs : (Array.isArray(localRuns) ? localRuns : [])),
            auditoriaIncorretos: usaSqlNorm
              ? (Array.isArray(localAuds) && localAuds.length ? localAuds : (Array.isArray(merged?.auditoriaIncorretos) ? merged.auditoriaIncorretos : []))
              : (Array.isArray(merged?.auditoriaIncorretos) ? merged.auditoriaIncorretos : (Array.isArray(localAuds) ? localAuds : []))
          };
          if (typeof salvarDadosSecaoLocal === 'function') salvarDadosSecaoLocal();
        });
        const ok = await origSalvarSec.call(this, opts);
        if (ok) registrarBaseSnapshotSalaSMM(SECTION_ROOM_ID, cloneSecaoSemFilesSMM(sectionData), sectionData.updatedAt);
        if (mRes.hadRemoteChange && sectionUnlocked && document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
          if (typeof renderizarWorkspaceSecao === 'function') renderizarWorkspaceSecao();
        }
        return ok;
      });
    };
    wrappedSaveSec.__smmCollabWrapped = true;
    window.salvarDadosSecaoNuvem = wrappedSaveSec;
  }

  // 3) EFETIVO & ADESTRAMENTO (smm-chm-adestramento)
  const origSyncAdest = window.sincronizarAdestramentoNuvem;
  if (typeof origSyncAdest === 'function' && !origSyncAdest.__smmCollabWrapped) {
    const wrappedSyncAdest = async function (...args) {
      const res = await origSyncAdest.apply(this, args);
      if (typeof adestData !== 'undefined' && typeof ADEST_ROOM_ID !== 'undefined') {
        registrarBaseSnapshotSalaSMM(ADEST_ROOM_ID, adestData, adestData.updatedAt);
      }
      if (typeof atualizarPresencaTelaAtualSMM === 'function') {
        setTimeout(atualizarPresencaTelaAtualSMM, 30);
      }
      return res;
    };
    wrappedSyncAdest.__smmCollabWrapped = true;
    window.sincronizarAdestramentoNuvem = wrappedSyncAdest;
  }

  const origSalvarAdest = window.salvarAdestNuvem;
  if (typeof origSalvarAdest === 'function' && !origSalvarAdest.__smmCollabWrapped) {
    const wrappedSaveAdest = function (opts = {}) {
      if (!window.adestLoadedFromCloud && !opts?.forceBeforeLoad) {
        return Promise.resolve(false);
      }
      return enfileirarSalvamentoSalaSMM(ADEST_ROOM_ID, async () => {
        if (!window.adestLoadedFromCloud && !opts?.forceBeforeLoad) return false;
        const localById = new Map();
        (Array.isArray(adestData?.people) ? adestData.people : []).forEach(p => {
          if (p && p.id) localById.set(p.id, p);
        });
        const transformRemote = typeof window.hidratarAdestRemotoParaMergeSMM === 'function'
          ? window.hidratarAdestRemotoParaMergeSMM
          : null;
        const mRes = await verificarEMesclarAntesDeSalvarSMM(ADEST_ROOM_ID, adestData, (merged) => {
          if (merged && Array.isArray(merged.people)) {
            const safePeople = merged.people.map(mp => {
              if (!mp || !mp.isSectionMember) return mp;
              const lp = mp.id ? localById.get(mp.id) : null;
              const hasPlain = Boolean(
                String(mp.nomeCompleto || '').trim()
                || String(mp.nip || '').trim()
                || String(mp.obs || '').trim()
                || String(mp.photoDataUrl || '').trim()
                || (mp.secProfile && typeof mp.secProfile === 'object' && Object.keys(mp.secProfile).length > 0)
              );
              const isOff = mp.circle === 'Oficial';
              const localUnlocked = lp && (isOff ? !lp._officerLocked : !lp._sectionLocked);
              const localHasPlain = lp && Boolean(
                String(lp.nomeCompleto || '').trim()
                || String(lp.nip || '').trim()
                || String(lp.obs || '').trim()
                || String(lp.photoDataUrl || '').trim()
                || (lp.secProfile && typeof lp.secProfile === 'object' && Object.keys(lp.secProfile).length > 0)
              );
              if (!hasPlain && localUnlocked && localHasPlain) {
                return {
                  ...mp,
                  nomeCompleto: lp.nomeCompleto || '',
                  nip: lp.nip || '',
                  sectionRole: mp.sectionRole || lp.sectionRole || '',
                  obs: lp.obs || '',
                  photoDataUrl: lp.photoDataUrl || '',
                  secProfile: lp.secProfile || null,
                  ...(isOff ? { _officerLocked: false } : { _sectionLocked: false })
                };
              }
              if (!hasPlain && (mp.encSectionData || mp.encOfficerData)) {
                return {
                  ...mp,
                  ...(isOff ? { _officerLocked: true } : { _sectionLocked: true })
                };
              }
              return mp;
            });
            adestData = { ...adestData, ...merged, people: safePeople };
            if (typeof salvarAdestLocal === 'function') salvarAdestLocal();
          }
        }, transformRemote);
        const ok = await origSalvarAdest.call(this, opts);
        if (ok) registrarBaseSnapshotSalaSMM(ADEST_ROOM_ID, adestData, adestData.updatedAt);
        if (mRes.hadRemoteChange) {
          if (document.getElementById('secSubSecao122')?.classList.contains('active') && typeof renderizarPainelSecaoCH122 === 'function') renderizarPainelSecaoCH122();
          if (document.getElementById('secSubAdestramento')?.classList.contains('active') && typeof renderizarPainelAdestramento === 'function') renderizarPainelAdestramento();
        }
        return ok;
      });
    };
    wrappedSaveAdest.__smmCollabWrapped = true;
    window.salvarAdestNuvem = wrappedSaveAdest;
  }
}

// -----------------------------------------------------------------------------
// PRESENÇA AO VIVO NOMINAL + DROPDOWN ORGANIZADO (v40.1) + REALTIME ADESTRAMENTO
// -----------------------------------------------------------------------------
let smmPresUsersPreloadTried = false;
const smmPresenceDropState = {
  open: false,
  pinned: false,
  anchorEl: null,
  closeTimer: null,
  listenersReady: false
};

function ehNomePresencaGenericoSMM(txt) {
  const s = String(txt || '').trim();
  if (!s) return true;
  return /^(terminal(\b|\s|_|-)|militar\s|cli_|anon\b|usu[aá]rio(\s|$)|guest\b|sem nome)/i.test(s);
}

function formatarLocalPartEmailPresencaSMM(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!e || !e.includes('@')) return '';
  const local = e.split('@')[0].replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!local) return '';
  return local.split(' ').map(w => w ? (w.charAt(0).toUpperCase() + w.slice(1)) : '').join(' ');
}

function formatarNomeCurtoPresencaSMM(displayName, nomeGuerra = '') {
  const ng = String(nomeGuerra || '').trim();
  if (ng && !ehNomePresencaGenericoSMM(ng)) {
    const isAllUpper = ng === ng.toUpperCase() && ng.length > 3;
    return isAllUpper ? ng.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') : ng;
  }
  const dn = String(displayName || '').trim();
  if (!dn) return 'Online';
  const tokens = dn.split(/\s+/).filter(Boolean);
  if (tokens.length === 1) return tokens[0].slice(0, 18);
  const rankRe = /^([123][º°o]?\s*(SG|TEN|T|SGT)|SO|CB|MN|GM|CT|CC|CF|CMG|AE|VA|CA|SC|SUB|SGT|TEN|CAP)([-–][A-Z0-9]+)?$/i;
  if (rankRe.test(tokens[0]) && tokens.length >= 2) {
    const resto = tokens.slice(1).join(' ');
    const isAllUpper = resto === resto.toUpperCase() && resto.length > 3;
    const cleanRest = isAllUpper ? resto.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') : resto;
    return cleanRest.slice(0, 18);
  }
  return tokens[0].slice(0, 18);
}

function obterIniciaisPresencaSMM(displayName) {
  const dn = String(displayName || '').trim();
  if (!dn) return 'SM';
  const rankRe = /^([123][º°o]?\s*(SG|TEN|T|SGT)|SO|CB|MN|GM|CT|CC|CF|CMG|AE|VA|CA|SC|SUB|SGT|TEN|CAP)([-–][A-Z0-9]+)?$/i;
  let tokens = dn.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && rankRe.test(tokens[0])) tokens = tokens.slice(1);
  if (!tokens.length) return 'SM';
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return (tokens[0].charAt(0) + tokens[tokens.length - 1].charAt(0)).toUpperCase();
}

function normalizarTextoPresencaSMM(txt) {
  return String(txt || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function resolverPerfilUsuarioCadastradoPresenca({ userId = '', email = '', fullName = '', rawName = '', role = '', isSelf = false } = {}) {
  const emailLow = String(email || '').trim().toLowerCase();
  const localPart = emailLow.includes('@') ? emailLow.split('@')[0] : '';

  // 1) Diretório oficial de usuários cadastrados no Supabase Auth (secUsersState.users)
  let userCadName = '';
  let userCadRole = '';
  const usersDir = (typeof secUsersState !== 'undefined' && Array.isArray(secUsersState?.users)) ? secUsersState.users : [];
  if (usersDir.length && (userId || emailLow)) {
    const matchedUsr = usersDir.find(u =>
      (userId && u.id && String(u.id) === String(userId)) ||
      (emailLow && u.email && String(u.email).trim().toLowerCase() === emailLow)
    );
    if (matchedUsr) {
      if (!ehNomePresencaGenericoSMM(matchedUsr.full_name)) {
        userCadName = String(matchedUsr.full_name).trim();
      }
      if (matchedUsr.is_supervisor || String(matchedUsr.role || '').toLowerCase() === 'supervisor') {
        userCadRole = 'Supervisor';
      } else if (matchedUsr.role) {
        userCadRole = 'Operador';
      }
    }
  }

  // 2) Efetivo cadastrado da Seção / SMM (adestData.people) — cruza e-mail, prefixo ou nome de guerra p/ nome e foto
  let matchedPerson = null;
  const peopleDir = (typeof adestData !== 'undefined' && Array.isArray(adestData?.people)) ? adestData.people : [];
  if (peopleDir.length) {
    if (emailLow) {
      matchedPerson = peopleDir.find(p => {
        const pr = p.sectionProfile || {};
        const ez = String(pr.emailZimbra || '').trim().toLowerCase();
        const ep = String(pr.emailPessoal || '').trim().toLowerCase();
        const pe = String(p.email || '').trim().toLowerCase();
        if (ez === emailLow || ep === emailLow || pe === emailLow) return true;
        if (localPart.length >= 4) {
          const zPre = ez.includes('@') ? ez.split('@')[0] : '';
          const pPre = ep.includes('@') ? ep.split('@')[0] : '';
          if ((zPre && zPre === localPart) || (pPre && pPre === localPart)) return true;
        }
        return false;
      }) || null;
    }
    // Se ainda não achou por e-mail, tenta cruzar pelo nome oficial ou prefixo do e-mail para aproveitar posto/nome de guerra e foto
    if (!matchedPerson) {
      const refNome = normalizarTextoPresencaSMM(userCadName || fullName || rawName || localPart);
      const refLocal = normalizarTextoPresencaSMM(localPart);
      if (refNome.length >= 4 || refLocal.length >= 4) {
        matchedPerson = peopleDir.find(p => {
          const ng = normalizarTextoPresencaSMM(p.nomeGuerra);
          return ng.length >= 4 && ((refNome && refNome.includes(ng)) || (refLocal && refLocal.includes(ng)));
        }) || null;
      }
    }
  }

  const personDisplay = matchedPerson
    ? [matchedPerson.rank, matchedPerson.nomeGuerra || matchedPerson.nomeCompleto].filter(Boolean).join(' ').trim()
    : '';
  const photoDataUrl = (matchedPerson?.photoDataUrl && String(matchedPerson.photoDataUrl).startsWith('data:image/'))
    ? matchedPerson.photoDataUrl
    : '';
  const personNomeGuerra = matchedPerson?.nomeGuerra || '';

  // 3) fullName da sessão / payload do Realtime
  const cleanFullName = !ehNomePresencaGenericoSMM(fullName) ? String(fullName).trim() : '';

  // 4) Perfil de chat do próprio usuário (corrigindo bug anterior: função real é carregarPerfilChat().nome)
  let chatNome = '';
  if (isSelf && typeof carregarPerfilChat === 'function') {
    try {
      const cp = carregarPerfilChat();
      const cn = String(cp?.nome || cp?.name || '').trim();
      if (!ehNomePresencaGenericoSMM(cn)) chatNome = cn;
    } catch (e) {}
  }

  // 5) rawName não genérico ou prefixo do e-mail formatado (jamais "Terminal ...")
  const cleanRaw = !ehNomePresencaGenericoSMM(rawName) ? String(rawName).trim() : '';
  const emailNice = formatarLocalPartEmailPresencaSMM(emailLow);
  const cadIgualLocal = Boolean(userCadName && localPart && normalizarTextoPresencaSMM(userCadName) === normalizarTextoPresencaSMM(localPart));

  let displayName = 'Usuário conectado';
  let nameQuality = 0;
  if (userCadName && !(cadIgualLocal && personDisplay)) {
    displayName = userCadName;
    nameQuality = 5;
  } else if (personDisplay) {
    displayName = personDisplay;
    nameQuality = 4;
  } else if (cleanFullName && !(localPart && normalizarTextoPresencaSMM(cleanFullName) === normalizarTextoPresencaSMM(localPart))) {
    displayName = cleanFullName;
    nameQuality = 3;
  } else if (chatNome) {
    displayName = chatNome;
    nameQuality = 2;
  } else if (cleanRaw && !(localPart && normalizarTextoPresencaSMM(cleanRaw) === normalizarTextoPresencaSMM(localPart))) {
    displayName = cleanRaw;
    nameQuality = 1;
  } else if (emailNice) {
    displayName = emailNice;
    nameQuality = 0;
  }

  const shortName = formatarNomeCurtoPresencaSMM(displayName, personNomeGuerra);
  const resolvedRole = (role === 'Supervisor' || userCadRole === 'Supervisor') ? 'Supervisor' : 'Operador';

  return {
    displayName,
    shortName,
    nameQuality,
    email: emailLow,
    role: resolvedRole,
    photoDataUrl,
    initials: obterIniciaisPresencaSMM(displayName)
  };
}

function obterIdentidadePresencaSMM() {
  const loc = typeof capturarEstadoNavegacaoAtual === 'function'
    ? capturarEstadoNavegacaoAtual()
    : { scope: 'common', mainTab: 'checklist', secTab: '', secInner: '', label: 'Checklist' };
  const userId = smmAuthSession?.userId || '';
  const email = smmAuthSession?.email || '';
  const fullName = smmAuthSession?.fullName || '';
  const role = smmAuthSession?.isSupervisor ? 'Supervisor' : 'Operador';
  const resolved = resolverPerfilUsuarioCadastradoPresenca({
    userId,
    email,
    fullName,
    rawName: fullName,
    role,
    isSelf: true
  });
  return {
    clientId: typeof SYNC_CLIENT_ID !== 'undefined' ? SYNC_CLIENT_ID : ('cli_' + Math.random().toString(36).slice(2, 7)),
    userId,
    email,
    fullName: fullName || resolved.displayName,
    name: resolved.displayName,
    role: resolved.role,
    scope: loc.scope,
    screenKey: `${loc.scope}|${loc.mainTab}|${loc.secTab}|${loc.secInner}`,
    screenLabel: loc.label || 'Checklist',
    at: new Date().toISOString()
  };
}

function consolidarUsuariosOnlineSMM() {
  const selfId = typeof SYNC_CLIENT_ID !== 'undefined' ? SYNC_CLIENT_ID : '';
  const myLoc = obterIdentidadePresencaSMM();
  const myEmail = String(smmAuthSession?.email || myLoc.email || '').trim().toLowerCase();
  const myUserId = String(smmAuthSession?.userId || myLoc.userId || '').trim();

  const rawList = Array.isArray(smmPresencePeers) && smmPresencePeers.length
    ? smmPresencePeers.slice()
    : [];

  // Garante que o usuário atual autenticado apareça mesmo antes do 1º evento sync do WebSocket
  if (smmAuthSession?.access_token) {
    const hasSelf = rawList.some(p =>
      (selfId && p.clientId === selfId) ||
      (myEmail && String(p.email || '').trim().toLowerCase() === myEmail) ||
      (myUserId && p.userId && String(p.userId) === myUserId)
    );
    if (!hasSelf) rawList.push(myLoc);
  }

  const byUser = new Map();
  rawList.forEach(p => {
    if (!p) return;
    const pEmail = String(p.email || '').trim().toLowerCase();
    const pUserId = String(p.userId || '').trim();
    const pClientId = String(p.clientId || '').trim();
    const isSelf = Boolean(
      (selfId && pClientId === selfId) ||
      (myEmail && pEmail === myEmail) ||
      (myUserId && pUserId && pUserId === myUserId)
    );
    const groupKey = pEmail ? `e:${pEmail}` : (pUserId ? `u:${pUserId}` : `c:${pClientId || Math.random()}`);

    const profile = resolverPerfilUsuarioCadastradoPresenca({
      userId: pUserId || (isSelf ? myUserId : ''),
      email: pEmail || (isSelf ? myEmail : ''),
      fullName: p.fullName || (isSelf ? smmAuthSession?.fullName : ''),
      rawName: p.name || '',
      role: p.role || (isSelf && smmAuthSession?.isSupervisor ? 'Supervisor' : 'Operador'),
      isSelf
    });

    const screenLabel = String(p.screenLabel || 'Checklist').trim() || 'Checklist';
    const screenKey = String(p.screenKey || '').trim();

    if (!byUser.has(groupKey)) {
      byUser.set(groupKey, {
        key: groupKey,
        userId: pUserId || (isSelf ? myUserId : ''),
        email: profile.email,
        displayName: profile.displayName,
        shortName: profile.shortName,
        nameQuality: profile.nameQuality || 0,
        role: profile.role,
        photoDataUrl: profile.photoDataUrl,
        initials: profile.initials,
        isSelf,
        tabsCount: 1,
        screens: [screenLabel],
        screenKeys: screenKey ? [screenKey] : [],
        clientIds: pClientId ? [pClientId] : [],
        at: p.at || ''
      });
    } else {
      const cur = byUser.get(groupKey);
      cur.isSelf = cur.isSelf || isSelf;
      if (!pClientId || !cur.clientIds.includes(pClientId)) {
        cur.tabsCount += 1;
        if (pClientId) cur.clientIds.push(pClientId);
      }
      if (screenLabel && !cur.screens.includes(screenLabel)) cur.screens.push(screenLabel);
      if (screenKey && !cur.screenKeys.includes(screenKey)) cur.screenKeys.push(screenKey);
      if (profile.role === 'Supervisor') cur.role = 'Supervisor';
      if (!cur.photoDataUrl && profile.photoDataUrl) cur.photoDataUrl = profile.photoDataUrl;
      if ((profile.nameQuality || 0) > (cur.nameQuality || 0) || (ehNomePresencaGenericoSMM(cur.displayName) && !ehNomePresencaGenericoSMM(profile.displayName))) {
        cur.displayName = profile.displayName;
        cur.shortName = profile.shortName;
        cur.nameQuality = profile.nameQuality || 0;
        cur.initials = profile.initials;
      }
      if (p.at && (!cur.at || p.at > cur.at)) cur.at = p.at;
    }
  });

  const list = Array.from(byUser.values());
  list.sort((a, b) => {
    const ra = a.role === 'Supervisor' ? 0 : 1;
    const rb = b.role === 'Supervisor' ? 0 : 1;
    if (ra !== rb) return ra - rb;
    if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
    return a.displayName.localeCompare(b.displayName, 'pt-BR', { sensitivity: 'base' });
  });
  return list;
}

function formatarTextoBotaoPresencaSMM(users) {
  const list = Array.isArray(users) ? users : [];
  const n = list.length;
  if (n <= 0) return '🟢 Online ▾';
  if (n === 1) {
    const u0 = list[0];
    const lbl = u0.displayName.length > 24
      ? (u0.shortName || (u0.displayName.slice(0, 22) + '…'))
      : u0.displayName;
    return `🟢 ${lbl} ▾`;
  }
  if (n === 2) {
    return `🟢 ${list[0].shortName}, ${list[1].shortName} (2) ▾`;
  }
  return `🟢 ${list[0].shortName}, ${list[1].shortName} +${n - 2} (${n}) ▾`;
}

function atualizarPresencaTelaAtualSMM() {
  if (smmPresenceChannel) {
    try {
      smmPresenceChannel.track(obterIdentidadePresencaSMM());
    } catch (e) {}
  }
  renderizarIndicadoresPresencaSMM();
}

function encerrarPresencaOnlineSMM() {
  try { fecharDropdownPresencaOnline(true); } catch (e) {}
  if (smmPresenceChannel) {
    const ch = smmPresenceChannel;
    smmPresenceChannel = null;
    try { ch.untrack?.(); } catch (e) {}
    try {
      if (typeof cloudSyncRealtimeClient !== 'undefined' && cloudSyncRealtimeClient?.removeChannel) {
        cloudSyncRealtimeClient.removeChannel(ch);
      } else if (typeof ch.unsubscribe === 'function') {
        ch.unsubscribe();
      }
    } catch (e) {}
  }
  smmPresencePeers = [];
  renderizarIndicadoresPresencaSMM();
}
if (typeof window !== 'undefined') window.encerrarPresencaOnlineSMM = encerrarPresencaOnlineSMM;

function renderizarIndicadoresPresencaSMM() {
  const users = consolidarUsuariosOnlineSMM();
  const myLoc = obterIdentidadePresencaSMM();
  const btnText = formatarTextoBotaoPresencaSMM(users);
  const ariaSummary = users.length
    ? `Usuários online agora (${users.length}): ${users.map(u => u.displayName).join(', ')}`
    : 'Ver usuários online agora';

  ['smmOnlinePresencePill', 'secOnlinePresencePill'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!smmAuthSession?.access_token) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'inline-flex';
    el.textContent = btnText;
    el.removeAttribute('title');
    el.setAttribute('aria-label', ariaSummary);
  });

  if (!smmAuthSession?.access_token && smmPresenceDropState.open) {
    fecharDropdownPresencaOnline(true);
  }

  const othersSameScreen = users.filter(u => !u.isSelf && u.screenKeys.includes(myLoc.screenKey));
  const banner = document.getElementById('secCollabSameScreenBanner');
  if (banner) {
    if (othersSameScreen.length && myLoc.scope === 'section') {
      const nomes = othersSameScreen.map(u => `<b>${escapeHtml(u.displayName)}</b>`).join(', ');
      banner.style.display = 'flex';
      banner.innerHTML = `<span>👀 ${nomes} também está em <b>${escapeHtml(myLoc.screenLabel)}</b> agora — alterações em itens/campos diferentes são mescladas automaticamente (Merge 3-Way).</span>
        <button type="button" class="btn btn-xs btn-ghost" onclick="alternarDropdownPresencaOnline(document.getElementById('secOnlinePresencePill') || this, event)">Ver equipe online</button>`;
    } else {
      banner.style.display = 'none';
      banner.innerHTML = '';
    }
  }

  if (smmPresenceDropState.open) {
    renderizarConteudoDropdownPresenca();
    if (smmPresenceDropState.anchorEl) posicionarDropdownPresenca(smmPresenceDropState.anchorEl);
  }
}

function renderizarConteudoDropdownPresenca() {
  const drop = document.getElementById('smmPresenceDropdown');
  if (!drop) return;
  const users = consolidarUsuariosOnlineSMM();
  const supervisores = users.filter(u => u.role === 'Supervisor');
  const operadores = users.filter(u => u.role !== 'Supervisor');

  const renderItem = (u) => {
    const avatarHtml = u.photoDataUrl
      ? `<img class="smm-pres-avatar" src="${u.photoDataUrl}" alt="${escapeHtml(u.displayName)}" />`
      : `<span class="smm-pres-avatar">${escapeHtml(u.initials)}</span>`;
    const selfBadge = u.isSelf ? `<span class="smm-pres-self-badge">Você</span>` : '';
    const tabsBadge = u.tabsCount > 1 ? `<span class="smm-pres-tabs-badge">${u.tabsCount} abas</span>` : '';
    const emailHtml = u.email ? `<div class="smm-pres-email" title="${escapeHtml(u.email)}">${escapeHtml(u.email)}</div>` : '';
    const screensTxt = (u.screens && u.screens.length) ? u.screens.join(' • ') : 'Checklist';
    return `<div class="smm-pres-item${u.isSelf ? ' is-self' : ''}">
      <div class="smm-pres-avatar-wrap">${avatarHtml}<span class="smm-pres-dot" aria-hidden="true"></span></div>
      <div class="smm-pres-meta">
        <div class="smm-pres-name-row">
          <span class="smm-pres-name">${escapeHtml(u.displayName)}</span>
          ${selfBadge}${tabsBadge}
        </div>
        ${emailHtml}
        <div class="smm-pres-screen">📍 ${escapeHtml(screensTxt)}</div>
      </div>
    </div>`;
  };

  const renderGroup = (title, icon, list) => {
    if (!list.length) return '';
    return `<div class="smm-pres-group">
      <div class="smm-pres-group-title"><span>${icon} ${escapeHtml(title)}</span><span>${list.length}</span></div>
      <div class="smm-pres-list">${list.map(renderItem).join('')}</div>
    </div>`;
  };

  const bodyHtml = users.length
    ? (renderGroup('Supervisores CH-12.2', '🛡️', supervisores) + renderGroup('Operadores / Serviço SMM', '⚓', operadores))
    : `<div style="padding:14px;text-align:center;font-size:0.78rem;color:var(--text-muted);">Nenhum usuário conectado no momento.</div>`;

  const sess = typeof smmAuthSession !== 'undefined' ? smmAuthSession : null;
  const selfUser = users.find(u => u.isSelf) || null;
  const acctName = selfUser?.displayName || sess?.fullName || sess?.email || 'Sessão ativa';
  const acctEmail = sess?.email || selfUser?.email || '';
  const isSup = Boolean(sess?.isSupervisor || (typeof sectionUnlocked !== 'undefined' && sectionUnlocked));
  const masterOpen = typeof masterAuthEstaDesbloqueadaV57 === 'function' && masterAuthEstaDesbloqueadaV57();
  const roleBadgeHtml = isSup
    ? '<span class="badge badge-info">🛡️ Supervisor CH-12.2</span>'
    : '<span class="badge badge-muted">⚓ Serviço SMM</span>';
  const masterBadgeHtml = masterOpen
    ? '<span class="badge badge-warn">👑 Mestre Ativa</span>'
    : '';
  const pwdBtnHtml = isSup
    ? '<button type="button" class="btn btn-xs btn-ghost" onclick="fecharDropdownPresencaOnline(true);if(typeof abrirModalCentralSenhasMestreV57===\'function\')abrirModalCentralSenhasMestreV57()" title="Abrir Central de Senhas &amp; Chave Mestra">🔐 Senhas</button>'
    : '';

  const countLabel = users.length === 1 ? '1 usuário' : `${users.length} usuários`;
  drop.innerHTML = `
    <div class="smm-pres-head">
      <div class="smm-pres-head-title">
        <span>🟢 Online agora</span>
        <span class="smm-pres-head-count">${countLabel}</span>
      </div>
      <button type="button" class="btn btn-xs btn-ghost" style="padding:2px 6px;" onclick="fecharDropdownPresencaOnline(true)" aria-label="Fechar lista de usuários online">✕</button>
    </div>
    <div class="smm-pres-body">${bodyHtml}</div>
    <div class="smm-pres-account">
      <div class="smm-pres-account-info">
        <div class="smm-pres-account-name">${escapeHtml(acctName)}</div>
        ${acctEmail ? `<div class="smm-pres-account-email" title="${escapeHtml(acctEmail)}">${escapeHtml(acctEmail)}</div>` : ''}
        <div class="smm-pres-account-badges">${roleBadgeHtml}${masterBadgeHtml}</div>
      </div>
      <div class="smm-pres-account-actions">
        ${pwdBtnHtml}
        <button id="smmPresLogoutBtnV58" type="button" class="btn btn-xs btn-danger" onclick="fecharDropdownPresencaOnline(true);sairContaSupabaseAuth()" title="Encerrar sessão atual, trancar travas e trocar de conta">🚪 Sair / Trocar Conta</button>
      </div>
    </div>
    <div class="smm-pres-foot">
      <span>🤝 Merge 3-Way ativo — alterações simultâneas preservadas</span>
    </div>`;
}

function posicionarDropdownPresenca(anchorEl) {
  const drop = document.getElementById('smmPresenceDropdown');
  if (!drop || !anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  if (!rect || (rect.width === 0 && rect.height === 0)) return;
  const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;
  const dropW = Math.min(360, Math.floor(vw * 0.94));
  const top = Math.max(8, Math.round(rect.bottom + 8));

  // Se a bola verde estiver na metade direita da tela, alinha pela direita dela; caso contrário pela esquerda
  const preferRight = (rect.left + rect.width / 2) > (vw * 0.55);
  let left = preferRight ? Math.round(rect.right - dropW) : Math.round(rect.left);
  left = Math.max(8, Math.min(left, vw - dropW - 8));

  drop.style.width = `${dropW}px`;
  drop.style.top = `${top}px`;
  drop.style.left = `${left}px`;
  drop.style.maxHeight = `${Math.max(180, Math.min(Math.round(vh * 0.72), vh - top - 12))}px`;
}

function sincronizarAriaExpandedPresenca(expanded) {
  ['smmOnlinePresencePill', 'secOnlinePresencePill'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  });
}

function abrirDropdownPresencaOnline(anchorEl, pinned = false) {
  const drop = document.getElementById('smmPresenceDropdown');
  if (!drop) return;
  if (smmPresenceDropState.closeTimer) {
    clearTimeout(smmPresenceDropState.closeTimer);
    smmPresenceDropState.closeTimer = null;
  }
  const targetAnchor = anchorEl || obterBotaoPresencaVisivelSMM();
  if (!targetAnchor) return;

  if (typeof esconderTooltipGuiaSMM === 'function') esconderTooltipGuiaSMM();

  smmPresenceDropState.anchorEl = targetAnchor;
  smmPresenceDropState.open = true;
  if (pinned) smmPresenceDropState.pinned = true;

  renderizarConteudoDropdownPresenca();
  drop.classList.add('open');
  drop.setAttribute('aria-hidden', 'false');
  posicionarDropdownPresenca(targetAnchor);
  sincronizarAriaExpandedPresenca(true);
}

function fecharDropdownPresencaOnline(force = false) {
  if (!force && smmPresenceDropState.pinned) return;
  const drop = document.getElementById('smmPresenceDropdown');
  if (smmPresenceDropState.closeTimer) {
    clearTimeout(smmPresenceDropState.closeTimer);
    smmPresenceDropState.closeTimer = null;
  }
  smmPresenceDropState.open = false;
  smmPresenceDropState.pinned = false;
  smmPresenceDropState.anchorEl = null;
  if (drop) {
    drop.classList.remove('open');
    drop.setAttribute('aria-hidden', 'true');
  }
  sincronizarAriaExpandedPresenca(false);
}

function agendarFechamentoHoverPresenca() {
  if (smmPresenceDropState.pinned) return;
  if (smmPresenceDropState.closeTimer) clearTimeout(smmPresenceDropState.closeTimer);
  smmPresenceDropState.closeTimer = setTimeout(() => {
    fecharDropdownPresencaOnline(false);
  }, 260);
}

function obterBotaoPresencaVisivelSMM() {
  const secBack = document.getElementById('sectionWorkspaceBackdrop');
  const secOpen = secBack && secBack.classList.contains('open');
  const pref = secOpen
    ? document.getElementById('secOnlinePresencePill')
    : document.getElementById('smmOnlinePresencePill');
  if (pref && pref.style.display !== 'none') return pref;
  const alt = secOpen
    ? document.getElementById('smmOnlinePresencePill')
    : document.getElementById('secOnlinePresencePill');
  return (alt && alt.style.display !== 'none') ? alt : (pref || alt);
}

function alternarDropdownPresencaOnline(anchorEl, ev) {
  if (ev) {
    ev.preventDefault();
    ev.stopPropagation();
  }
  const target = anchorEl || obterBotaoPresencaVisivelSMM();
  if (smmPresenceDropState.open && smmPresenceDropState.pinned && smmPresenceDropState.anchorEl === target) {
    fecharDropdownPresencaOnline(true);
    return;
  }
  abrirDropdownPresencaOnline(target, true);
}

function mostrarDetalhesPresencaOnline() {
  const target = obterBotaoPresencaVisivelSMM();
  abrirDropdownPresencaOnline(target, true);
}

function instalarInteracaoDropdownPresencaSMM() {
  if (smmPresenceDropState.listenersReady) return;
  smmPresenceDropState.listenersReady = true;

  ['smmOnlinePresencePill', 'secOnlinePresencePill'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('mouseenter', () => {
      if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
      abrirDropdownPresencaOnline(el, false);
    });
    el.addEventListener('mouseleave', () => {
      agendarFechamentoHoverPresenca();
    });
  });

  const drop = document.getElementById('smmPresenceDropdown');
  if (drop) {
    drop.addEventListener('mouseenter', () => {
      if (smmPresenceDropState.closeTimer) {
        clearTimeout(smmPresenceDropState.closeTimer);
        smmPresenceDropState.closeTimer = null;
      }
    });
    drop.addEventListener('mouseleave', () => {
      agendarFechamentoHoverPresenca();
    });
  }

  document.addEventListener('click', (ev) => {
    if (!smmPresenceDropState.open) return;
    const t = ev.target;
    if (t && (t.closest?.('#smmPresenceDropdown') || t.closest?.('#smmOnlinePresencePill') || t.closest?.('#secOnlinePresencePill'))) {
      return;
    }
    fecharDropdownPresencaOnline(true);
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && smmPresenceDropState.open) {
      fecharDropdownPresencaOnline(true);
    }
  });

  window.addEventListener('resize', () => {
    if (smmPresenceDropState.open && smmPresenceDropState.anchorEl) {
      posicionarDropdownPresenca(smmPresenceDropState.anchorEl);
    }
  });
}

async function precarregarDiretorioUsuariosPresencaSMM() {
  if (smmPresUsersPreloadTried) return;
  if (!smmAuthSession?.access_token || !smmAuthSession?.isSupervisor) return;
  if (typeof secUsersState !== 'undefined' && Array.isArray(secUsersState.users) && secUsersState.users.length) return;
  if (typeof chamarEdgeGerenciarUsuarios !== 'function') return;
  smmPresUsersPreloadTried = true;
  try {
    const res = await chamarEdgeGerenciarUsuarios('list');
    if (res?.ok && Array.isArray(res.data?.users) && typeof secUsersState !== 'undefined') {
      secUsersState.users = res.data.users;
      secUsersState.loaded = true;
      secUsersState.edgeReady = true;
      const badge = document.getElementById('secUsersCountBadge');
      if (badge) {
        badge.textContent = String(secUsersState.users.length);
        badge.style.display = secUsersState.users.length ? '' : 'none';
      }
      atualizarPresencaTelaAtualSMM();
    }
  } catch (e) {}
}

let smmAdestRealtimeTimer = null;

async function iniciarPresencaERealtimeCollabSMM() {
  instalarInteracaoDropdownPresencaSMM();
  if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
  if (smmPresenceChannel) return;
  // Aguarda o cliente Realtime estar disponível (ou cria quando necessário)
  const tentar = async (tentativa = 0) => {
    if (!smmAuthSession?.access_token) {
      if (tentativa < 12) setTimeout(() => tentar(tentativa + 1), 2500);
      return;
    }
    renderizarIndicadoresPresencaSMM();
    precarregarDiretorioUsuariosPresencaSMM();

    let client = typeof cloudSyncRealtimeClient !== 'undefined' ? cloudSyncRealtimeClient : null;
    if (!client && typeof carregarSdkSupabaseDinamico === 'function') {
      try {
        const sb = await carregarSdkSupabaseDinamico();
        if (sb?.createClient) {
          client = sb.createClient(cloudSyncCfg.url, cloudSyncCfg.anonKey, { auth: { persistSession: false } });
          if (typeof aplicarTokenRealtimeAuth === 'function') aplicarTokenRealtimeAuth(client);
        }
      } catch (e) {}
    }
    if (!client) {
      if (tentativa < 8) setTimeout(() => tentar(tentativa + 1), 2500);
      return;
    }
    if (typeof aplicarTokenRealtimeAuth === 'function') aplicarTokenRealtimeAuth(client);

    const selfKey = typeof SYNC_CLIENT_ID !== 'undefined' ? SYNC_CLIENT_ID : ('cli_' + Date.now());
    smmPresenceChannel = client
      .channel('smm-collab-presence-v1', { config: { presence: { key: selfKey } } })
      .on('presence', { event: 'sync' }, () => {
        try {
          const st = smmPresenceChannel.presenceState() || {};
          const list = [];
          Object.values(st).forEach(arr => {
            if (Array.isArray(arr) && arr[0]) list.push(arr[0]);
          });
          smmPresencePeers = list;
          renderizarIndicadoresPresencaSMM();
        } catch (e) {}
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'smm_sync_rooms', filter: `room_id=eq.${ADEST_ROOM_ID}` }, payload => {
        const row = payload?.new;
        if (!row) return;
        if (String(row.updated_by || '').startsWith(`${SYNC_CLIENT_ID}|`)) return;
        if (smmAdestRealtimeTimer) clearTimeout(smmAdestRealtimeTimer);
        smmAdestRealtimeTimer = setTimeout(() => {
          if (typeof sincronizarAdestramentoNuvem === 'function') sincronizarAdestramentoNuvem(false);
        }, 1200);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          atualizarPresencaTelaAtualSMM();
        }
      });
  };
  setTimeout(() => tentar(0), 1800);
}

// Atualiza presença automaticamente sempre que o usuário mudar de aba/tela
function instalarHooksPresencaNavegacaoSMM() {
  ['trocarAbaPrincipal', 'abrirWorkspaceSecao', 'minimizarAreaSecao', 'trocarSubAbaSecao',
   'trocarSubPainelSecao122', 'trocarSubPainelAdestramento', 'trocarSubPainelTarefas',
   'trocarSubPainelComando', 'trocarSubPainelAtendimento'].forEach(fnName => {
    const orig = window[fnName];
    if (typeof orig !== 'function' || orig.__smmPresWrapped) return;
    const wrapped = function (...args) {
      if (smmPresenceDropState.open) fecharDropdownPresencaOnline(true);
      const r = orig.apply(this, args);
      setTimeout(atualizarPresencaTelaAtualSMM, 60);
      return r;
    };
    wrapped.__smmPresWrapped = true;
    window[fnName] = wrapped;
  });
}

// Boot final unificado (v40.1)
instalarMotorMergeColaborativoSMM();
instalarHooksPresencaNavegacaoSMM();
instalarInteracaoDropdownPresencaSMM();
iniciarAplicacao();
iniciarPresencaERealtimeCollabSMM();
