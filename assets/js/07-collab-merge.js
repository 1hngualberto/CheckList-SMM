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

  // Conflito real no mesmo campo primitivo: mantém a alteração mais recente (local) e registra o aviso
  if (path && !/updatedAt|savedAt|lastSync/i.test(path)) {
    conflicts.push(path);
  }
  return smmDeepCloneSafe(local);
}

function registrarBaseSnapshotSalaSMM(roomId, snapshotObj, updatedAt) {
  if (!roomId || !snapshotObj || typeof snapshotObj !== 'object') return;
  smmRoomBaseCache[roomId] = {
    updatedAt: String(updatedAt || snapshotObj.updatedAt || ''),
    snapshot: smmDeepCloneSafe(snapshotObj)
  };
}

async function verificarEMesclarAntesDeSalvarSMM(roomId, localObj, applyMergedFn) {
  if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey || !roomId) {
    return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };
  }
  const baseEntry = smmRoomBaseCache[roomId];
  try {
    // Checagem ultra-leve: só updated_at e updated_by
    const rMeta = await fetch(
      `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(roomId)}&select=updated_at,updated_by`,
      { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) }
    );
    if (!rMeta.ok) return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };
    const metaRows = await rMeta.json();
    const meta = metaRows?.[0];
    if (!meta || !meta.updated_at) return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };

    const ehProprio = String(meta.updated_by || '').startsWith(`${SYNC_CLIENT_ID}|`);
    const mesmoTs = baseEntry && baseEntry.updatedAt && meta.updated_at === baseEntry.updatedAt;
    if (ehProprio || mesmoTs) {
      return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };
    }

    // Outro usuário gravou antes de nós → baixa o remoto e aplica Merge 3-Way!
    const rFull = await fetch(
      `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(roomId)}&select=state_json,updated_at,updated_by`,
      { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) }
    );
    if (!rFull.ok) return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };
    const fullRows = await rFull.json();
    const remoteJson = fullRows?.[0]?.state_json;
    if (!remoteJson || typeof remoteJson !== 'object' || !Object.keys(remoteJson).length) {
      return { merged: localObj, hadRemoteChange: false, conflicts: [], remoteActor: '' };
    }

    const remoteActor = String(fullRows?.[0]?.updated_by || '').split('|')[1] || 'outro usuário';
    const conflicts = [];
    const merged = merge3WaySMM(baseEntry?.snapshot || {}, localObj, remoteJson, '', conflicts);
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

function enfileirarSalvamentoSalaSMM(roomId, taskFn) {
  const prev = smmRoomSaveQueue[roomId] || Promise.resolve();
  const next = prev.catch(() => {}).then(taskFn);
  smmRoomSaveQueue[roomId] = next;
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
    const wrappedEnviar = function (avisar = false) {
      const rid = cloudSyncCfg?.roomId || 'smm-chm-principal';
      return enfileirarSalvamentoSalaSMM(rid, async () => {
        if (cloudSyncApplyingRemote) return;
        const mRes = await verificarEMesclarAntesDeSalvarSMM(rid, state, (merged) => {
          state = normalizarEstado(merged);
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
        });
        const r = await origEnviarComum.call(this, avisar);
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
  const origCarregarSec = window.carregarDadosSecaoNuvem;
  if (typeof origCarregarSec === 'function' && !origCarregarSec.__smmCollabWrapped) {
    const wrappedLoadSec = async function (...args) {
      const res = await origCarregarSec.apply(this, args);
      if (sectionData && typeof SECTION_ROOM_ID !== 'undefined') {
        registrarBaseSnapshotSalaSMM(SECTION_ROOM_ID, sectionData, sectionData.updatedAt);
      }
      return res;
    };
    wrappedLoadSec.__smmCollabWrapped = true;
    window.carregarDadosSecaoNuvem = wrappedLoadSec;
  }

  const origSalvarSec = window.salvarDadosSecaoNuvem;
  if (typeof origSalvarSec === 'function' && !origSalvarSec.__smmCollabWrapped) {
    const wrappedSaveSec = function () {
      return enfileirarSalvamentoSalaSMM(SECTION_ROOM_ID, async () => {
        const mRes = await verificarEMesclarAntesDeSalvarSMM(SECTION_ROOM_ID, sectionData, (merged) => {
          sectionData = { ...sectionData, ...merged };
          if (typeof salvarDadosSecaoLocal === 'function') salvarDadosSecaoLocal();
        });
        const ok = await origSalvarSec.call(this);
        if (ok) registrarBaseSnapshotSalaSMM(SECTION_ROOM_ID, sectionData, sectionData.updatedAt);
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
      return res;
    };
    wrappedSyncAdest.__smmCollabWrapped = true;
    window.sincronizarAdestramentoNuvem = wrappedSyncAdest;
  }

  const origSalvarAdest = window.salvarAdestNuvem;
  if (typeof origSalvarAdest === 'function' && !origSalvarAdest.__smmCollabWrapped) {
    const wrappedSaveAdest = function () {
      return enfileirarSalvamentoSalaSMM(ADEST_ROOM_ID, async () => {
        // Mescla somente se não estiver em criptografia opaca
        const mRes = await verificarEMesclarAntesDeSalvarSMM(ADEST_ROOM_ID, adestData, (merged) => {
          if (merged && Array.isArray(merged.people)) {
            adestData = { ...adestData, ...merged };
            if (typeof salvarAdestLocal === 'function') salvarAdestLocal();
          }
        });
        const ok = await origSalvarAdest.call(this);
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
// PRESENÇA AO VIVO ("🟢 X online • Fulano em Auditoria") + REALTIME ADESTRAMENTO
// -----------------------------------------------------------------------------
function obterIdentidadePresencaSMM() {
  const loc = typeof capturarEstadoNavegacaoAtual === 'function'
    ? capturarEstadoNavegacaoAtual()
    : { scope: 'common', mainTab: 'checklist', secTab: '', secInner: '', label: 'Checklist' };
  const email = smmAuthSession?.email || '';
  const chatPerf = typeof obterPerfilChat === 'function' ? obterPerfilChat() : { name: '' };
  const shortEmail = email ? email.split('@')[0] : '';
  const name = chatPerf.name && !chatPerf.name.startsWith('Militar ') ? chatPerf.name : (shortEmail || cloudSyncCfg?.terminal || 'Terminal');
  return {
    clientId: typeof SYNC_CLIENT_ID !== 'undefined' ? SYNC_CLIENT_ID : ('cli_' + Math.random().toString(36).slice(2, 7)),
    name,
    email,
    role: smmAuthSession?.isSupervisor ? 'Supervisor' : 'Operador',
    scope: loc.scope,
    screenKey: `${loc.scope}|${loc.mainTab}|${loc.secTab}|${loc.secInner}`,
    screenLabel: loc.label || 'Checklist',
    at: new Date().toISOString()
  };
}

function atualizarPresencaTelaAtualSMM() {
  if (!smmPresenceChannel) return;
  try {
    smmPresenceChannel.track(obterIdentidadePresencaSMM());
  } catch (e) {}
  renderizarIndicadoresPresencaSMM();
}

function renderizarIndicadoresPresencaSMM() {
  const selfId = typeof SYNC_CLIENT_ID !== 'undefined' ? SYNC_CLIENT_ID : '';
  const peers = Array.isArray(smmPresencePeers) ? smmPresencePeers : [];
  const total = Math.max(1, peers.length);
  const others = peers.filter(p => p.clientId !== selfId);
  const myLoc = obterIdentidadePresencaSMM();
  const sameScreen = others.filter(p => p.screenKey === myLoc.screenKey);

  const tooltip = peers.length
    ? 'Online agora:\n' + peers.map(p => `• ${p.name} (${p.role}) — ${p.screenLabel}${p.clientId === selfId ? ' [você]' : ''}`).join('\n')
    : 'Você está online';

  ['smmOnlinePresencePill', 'secOnlinePresencePill'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!smmAuthSession?.access_token) { el.style.display = 'none'; return; }
    el.style.display = 'inline-flex';
    el.textContent = total > 1 ? `🟢 ${total} online` : `🟢 Online`;
    el.title = tooltip;
  });

  const banner = document.getElementById('secCollabSameScreenBanner');
  if (banner) {
    if (sameScreen.length && myLoc.scope === 'section') {
      const nomes = sameScreen.map(p => `<b>${escapeHtml(p.name)}</b>`).join(', ');
      banner.style.display = 'flex';
      banner.innerHTML = `<span>👀 ${nomes} também está em <b>${escapeHtml(myLoc.screenLabel)}</b> agora — alterações em itens/campos diferentes são mescladas automaticamente (Merge 3-Way).</span>
        <button type="button" class="btn btn-xs btn-ghost" onclick="mostrarDetalhesPresencaOnline()">Ver equipe online</button>`;
    } else {
      banner.style.display = 'none';
      banner.innerHTML = '';
    }
  }
}

function mostrarDetalhesPresencaOnline() {
  const selfId = typeof SYNC_CLIENT_ID !== 'undefined' ? SYNC_CLIENT_ID : '';
  const peers = smmPresencePeers.length ? smmPresencePeers : [obterIdentidadePresencaSMM()];
  const linhas = peers.map(p => `• ${p.name} (${p.role})${p.clientId === selfId ? ' [você]' : ''} → ${p.screenLabel}`).join('\n');
  abrirConfirmacao(
    `🟢 Equipe Conectada Agora (${peers.length})`,
    `${linhas}\n\nProteção ativa: quando duas pessoas salvam ao mesmo tempo, o sistema mescla automaticamente por item e campo (Merge 3-Way) para evitar perda de alterações.`,
    () => {},
    'Fechar',
    false
  );
}

let smmAdestRealtimeTimer = null;

async function iniciarPresencaERealtimeCollabSMM() {
  if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
  if (smmPresenceChannel) return;
  // Aguarda o cliente Realtime estar disponível (ou cria quando necessário)
  const tentar = async (tentativa = 0) => {
    if (!smmAuthSession?.access_token) {
      if (tentativa < 12) setTimeout(() => tentar(tentativa + 1), 2500);
      return;
    }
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
      const r = orig.apply(this, args);
      setTimeout(atualizarPresencaTelaAtualSMM, 60);
      return r;
    };
    wrapped.__smmPresWrapped = true;
    window[fnName] = wrapped;
  });
}

// Boot final unificado (v39.2)
instalarMotorMergeColaborativoSMM();
instalarHooksPresencaNavegacaoSMM();
iniciarAplicacao();
iniciarPresencaERealtimeCollabSMM();
