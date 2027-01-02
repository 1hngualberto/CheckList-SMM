    /* -------------------------------------------------------------------------
       17. SINCRONIZAÇÃO EM TEMPO REAL (SUPABASE REALTIME + CONTINGÊNCIA HTTPS)
       ------------------------------------------------------------------------- */
    const SYNC_CLIENT_ID = (() => {
      try {
        let id = sessionStorage.getItem('smm_sync_client_id');
        if (!id) { id = 'pc_' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('smm_sync_client_id', id); }
        return id;
      } catch (e) { return 'pc_' + Math.random().toString(36).slice(2, 10); }
    })();

    let cloudSyncCfg = null;
    if (typeof window !== 'undefined') {
      const _bridge02 = typeof window._smmBridgeLexicalGlobal === 'function'
        ? window._smmBridgeLexicalGlobal
        : (name, getFn, setFn) => {
            try {
              const desc = Object.getOwnPropertyDescriptor(window, name);
              if (desc && desc.configurable === false) return;
              if (Object.prototype.hasOwnProperty.call(window, name) && !desc?.get && window[name] !== undefined && getFn() == null && typeof setFn === 'function') {
                setFn(window[name]);
              }
              const pd = { get: getFn, configurable: true, enumerable: true };
              if (typeof setFn === 'function') pd.set = setFn;
              Object.defineProperty(window, name, pd);
            } catch (_) {}
          };
      _bridge02('SYNC_CLIENT_ID', () => SYNC_CLIENT_ID);
      _bridge02('cloudSyncCfg', () => cloudSyncCfg, (v) => { cloudSyncCfg = v; });
    }
    let cloudSyncTimer = null;
    let cloudSyncPollTimer = null;
    let cloudSyncRealtimeClient = null;
    let cloudSyncRealtimeChannel = null;
    let cloudSyncSecRealtimeChannel = null;
    let cloudSyncRealtimeReconnectTimer = null;
    let cloudSyncApplyingRemote = false;
    let cloudSyncLastUpdatedAt = null;
    let cloudSyncOnlineState = 'local'; // local | syncing | online | error
    let cloudSyncLastActor = '';
    let cloudSyncRealtimeConnected = false;
    let cloudSyncLastAppliedSig = '';
    let _smmSyncLifecycleBound = false;
    let _smmLastFocusPullMs = 0;
    let _smmPendingPushDirty = false;
    let _smmCloudInitialPullDone = false;
    let _smmUserDirtyBeforePull = false;
    let _smmSystemMutating = false;
    let _permRoomsBootLoaded = false;
    let _lastPushedCnpaSig = '';
    let _lastPushedHistVer = -1;
    let _lastUiTickMinute = -1;

    function resetarEstadoSyncSalaComumSMM() {
      _smmCloudInitialPullDone = false;
      _smmUserDirtyBeforePull = false;
      _smmPendingPushDirty = false;
      cloudSyncLastAppliedSig = '';
      cloudSyncLastUpdatedAt = null;
      clearTimeout(cloudSyncTimer);
      cloudSyncTimer = null;
      if (typeof resetarBaseCacheSalaSMM === 'function') resetarBaseCacheSalaSMM();
    }

    function carregarConfigCloudSync() {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(CLOUD_SYNC_CFG_KEY) || '{}') || {}; } catch (e) {}
      let pinVal = '';
      return {
        url: (saved.url || CLOUD_SYNC_DEFAULTS.url || '').trim().replace(/\/+$/, ''),
        anonKey: (saved.anonKey || CLOUD_SYNC_DEFAULTS.anonKey || '').trim(),
        roomId: (saved.roomId || CLOUD_SYNC_DEFAULTS.roomId || 'smm-chm-principal').trim(),
        pin: pinVal || '',
        terminal: (saved.terminal || '').trim() || `Terminal ${SYNC_CLIENT_ID.slice(-4).toUpperCase()}`
      };
    }

    function atualizarIndicadorCloudSyncUI(status, msg) {
      cloudSyncOnlineState = status;
      const dot = document.getElementById('cloudSyncDot');
      if (dot) {
        dot.className = `sync-dot ${status === 'online' ? 'online' : status === 'syncing' ? 'syncing' : status === 'error' ? 'error' : ''}`;
        dot.title = msg || (status === 'online' ? 'Sincronização automática ativa (Nuvem)' : status === 'syncing' ? 'Sincronizando automaticamente...' : status === 'error' ? 'Sem acesso à nuvem (modo local)' : 'Modo local');
      }
      const titleEl = document.getElementById('cloudSyncStatusTitle');
      const descEl = document.getElementById('cloudSyncStatusDesc');
      if (titleEl && descEl) {
        if (status === 'online') {
          titleEl.textContent = `🟢 Conectado ao vivo — Sala "${cloudSyncCfg.roomId}"`;
          titleEl.style.color = 'var(--success)';
          descEl.textContent = msg || `Última sincronia: ${cloudSyncLastUpdatedAt ? formatTimeHMS(new Date(cloudSyncLastUpdatedAt)) : 'agora'}${cloudSyncLastActor ? ` (${cloudSyncLastActor})` : ''}`;
        } else if (status === 'syncing') {
          titleEl.textContent = '🟡 Sincronizando com a nuvem...';
          titleEl.style.color = 'var(--warn)';
          descEl.textContent = msg || 'Atualizando dados entre os computadores da seção.';
        } else if (status === 'error') {
          titleEl.textContent = '🔴 Erro na sincronização (modo local ativo)';
          titleEl.style.color = 'var(--danger)';
          descEl.textContent = msg || 'Verifique a conexão ou as credenciais do Supabase.';
        } else {
          titleEl.textContent = '⚪ Modo Local (apenas este computador)';
          titleEl.style.color = 'var(--accent)';
          descEl.textContent = msg || 'Configure a URL e Chave do Supabase abaixo para sincronizar os 4 PCs ao vivo.';
        }
      }
    }

    function abrirModalCloudSync() {
      cloudSyncCfg = carregarConfigCloudSync();
      document.getElementById('syncTerminalInput').value = cloudSyncCfg.terminal || '';
      document.getElementById('syncRoomInput').value = cloudSyncCfg.roomId || 'smm-chm-principal';
      document.getElementById('syncSupabaseUrl').value = cloudSyncCfg.url || '';
      document.getElementById('syncSupabaseKey').value = cloudSyncCfg.anonKey || '';
      document.getElementById('syncPinInput').value = cloudSyncCfg.pin || '';
      atualizarIndicadorCloudSyncUI(cloudSyncOnlineState);
      document.getElementById('cloudSyncBackdrop').classList.add('open');
    }

    async function salvarConfigCloudSync() {
      const cfg = {
        terminal: document.getElementById('syncTerminalInput').value.trim() || `Terminal ${SYNC_CLIENT_ID.slice(-4).toUpperCase()}`,
        roomId: document.getElementById('syncRoomInput').value.trim() || 'smm-chm-principal',
        url: document.getElementById('syncSupabaseUrl').value.trim().replace(/\/+$/, ''),
        anonKey: document.getElementById('syncSupabaseKey').value.trim(),
        pin: document.getElementById('syncPinInput').value.trim()
      };
      try { localStorage.setItem(CLOUD_SYNC_CFG_KEY, JSON.stringify(cfg)); } catch (e) {}
      cloudSyncCfg = cfg;
      fecharModal('cloudSyncBackdrop');
      await iniciarMotorCloudSync(true);
    }

    function desconectarSincronizacaoNuvem() {
      pararMotorCloudSync();
      const cfg = carregarConfigCloudSync();
      cfg.url = ''; cfg.anonKey = '';
      try { localStorage.setItem(CLOUD_SYNC_CFG_KEY, JSON.stringify(cfg)); } catch (e) {}
      cloudSyncCfg = cfg;
      atualizarIndicadorCloudSyncUI('local', 'Sincronização em nuvem desconectada neste navegador.');
      mostrarToast('⚪ Sincronização em nuvem desativada.');
    }

    function pararMotorCloudSync() {
      if (cloudSyncPollTimer) { clearTimeout(cloudSyncPollTimer); clearInterval(cloudSyncPollTimer); cloudSyncPollTimer = null; }
      if (cloudSyncRealtimeReconnectTimer) { clearTimeout(cloudSyncRealtimeReconnectTimer); cloudSyncRealtimeReconnectTimer = null; }
      cloudSyncRealtimeConnected = false;
      try { if (cloudSyncRealtimeChannel && cloudSyncRealtimeClient) cloudSyncRealtimeClient.removeChannel(cloudSyncRealtimeChannel); } catch (e) {}
      try { if (cloudSyncSecRealtimeChannel && cloudSyncRealtimeClient) cloudSyncRealtimeClient.removeChannel(cloudSyncSecRealtimeChannel); } catch (e) {}
      cloudSyncRealtimeChannel = null;
      cloudSyncSecRealtimeChannel = null;
    }

    function agendarPushCloudSync() {
      if (cloudSyncApplyingRemote) return;
      if (!cloudSyncCfg || !cloudSyncCfg.url || !cloudSyncCfg.anonKey) return;
      if (!_smmCloudInitialPullDone) {
        if (!_smmSystemMutating) {
          _smmPendingPushDirty = true;
          _smmUserDirtyBeforePull = true;
        }
        return;
      }
      _smmPendingPushDirty = true;
      clearTimeout(cloudSyncTimer);
      cloudSyncTimer = setTimeout(() => {
        enviarEstadoParaNuvem(false);
      }, 400);
    }

    function flushPushCloudSyncImediatoSMM() {
      if (!_smmPendingPushDirty || cloudSyncApplyingRemote) return;
      if (!_smmCloudInitialPullDone) return;
      if (!cloudSyncCfg || !cloudSyncCfg.url || !cloudSyncCfg.anonKey) return;
      clearTimeout(cloudSyncTimer);
      cloudSyncTimer = null;
      _smmPendingPushDirty = false;
      try {
        enviarEstadoParaNuvem(false, { keepalive: true });
      } catch (e) {}
    }

    async function sincronizarChecklistAgoraSMM() {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) {
        mostrarToast('⚠️ Configure a sincronização na nuvem primeiro.');
        return;
      }
      if (!_smmCloudInitialPullDone) {
        await buscarEstadoDaNuvem(true);
        return;
      }
      if (_smmPendingPushDirty) await enviarEstadoParaNuvem(false);
      await buscarEstadoDaNuvem(true);
    }

    function aplicarSnapshotRemoto(row) {
      if (!row || !row.state_json || !Object.keys(row.state_json).length) return false;
      const rowSig = `${row.updated_at || ''}|${row.updated_by || ''}`;
      if (row.updated_by && String(row.updated_by).startsWith(`${SYNC_CLIENT_ID}|`)) {
        cloudSyncLastUpdatedAt = row.updated_at || cloudSyncLastUpdatedAt;
        if (rowSig !== '|') cloudSyncLastAppliedSig = rowSig;
        return false;
      }
      if (rowSig !== '|' && cloudSyncLastAppliedSig && rowSig === cloudSyncLastAppliedSig) {
        return false;
      }
      cloudSyncApplyingRemote = true;
      try {
        let nextState = { ...criarEstadoInicial(null), ...row.state_json };
        const deveMesclarEdicaoLocal = _smmPendingPushDirty && (_smmUserDirtyBeforePull || _smmCloudInitialPullDone);
        if (deveMesclarEdicaoLocal && typeof merge3WaySMM === 'function') {
          const rid = cloudSyncCfg?.roomId || 'smm-chm-principal';
          const baseSnap = (typeof smmRoomBaseCache === 'object' && smmRoomBaseCache[rid]?.snapshot) || undefined;
          nextState = { ...criarEstadoInicial(null), ...merge3WaySMM(baseSnap, state, row.state_json, '', []) };
        } else {
          _smmPendingPushDirty = false;
        }
        state = nextState;
        if (state?.passagem?.a4ManualHtml && typeof sanitizarHtmlPassagemA4SMM === 'function') {
          state.passagem.a4ManualHtml = sanitizarHtmlPassagemA4SMM(state.passagem.a4ManualHtml);
        }
        if (typeof garantirPortDualDataSMM === 'function') garantirPortDualDataSMM();
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
        if (row.cnpa_json && Array.isArray(row.cnpa_json.items)) {
          const mergedCnpa = mesclarAcervosCnpa(carregarAcervoCnpa(), row.cnpa_json);
          try { localStorage.setItem(CNPA_ARCHIVE_KEY, JSON.stringify(desidratarAcervoParaStorage(mergedCnpa, 15))); } catch (e) {}
        }
        if (row.history_json && typeof row.history_json === 'object' && Object.keys(row.history_json).length) {
          const mergedHist = mesclarMapasHistorico(carregarMapaHistorico(), row.history_json);
          if (typeof salvarMapaHistoricoLocalSMM === 'function') salvarMapaHistoricoLocalSMM(mergedHist);
          else { try { localStorage.setItem(HISTORY_KEY, JSON.stringify(mergedHist)); } catch (e) {} }
        }
        cloudSyncLastUpdatedAt = row.updated_at || new Date().toISOString();
        cloudSyncLastAppliedSig = rowSig !== '|' ? rowSig : `${cloudSyncLastUpdatedAt}|${row.updated_by || 'remoto'}`;
        cloudSyncLastActor = String(row.updated_by || '').split('|')[1] || 'outro dispositivo';
        if (typeof sincronizarBaselineUndoSMM === 'function') sincronizarBaselineUndoSMM();
        renderizarTudo();
        if (typeof atualizarUiTravaChecklistSMM === 'function') atualizarUiTravaChecklistSMM();
        if (typeof sincronizarUiContingenciaMeteoroRemotaSMM === 'function') sincronizarUiContingenciaMeteoroRemotaSMM();
        if (typeof renderizarFullscreenChecklistV45 === 'function' && document.getElementById('smmChecklistFullscreenHost')?.classList.contains('active')) {
          renderizarFullscreenChecklistV45();
        }
        if (typeof atualizarHeroPlantaoV51 === 'function') atualizarHeroPlantaoV51();
        if (document.getElementById('cnpaArchiveBackdrop')?.classList.contains('open')) renderizarAcervoCnpa();
        atualizarIndicadorCloudSyncUI('online', `Atualizado ao vivo por ${cloudSyncLastActor} às ${formatTimeHMS(new Date())}`);
      } finally {
        cloudSyncApplyingRemote = false;
      }
      return true;
    }

    const SMM_AUTH_SESSION_KEY = 'smm_supabase_auth_session_v1';
    const SMM_TRANSITION_BYPASS_KEY = 'smm_auth_transition_bypass_v1';
    let smmAuthSession = null;
    if (typeof window !== 'undefined' && typeof window._smmBridgeLexicalGlobal === 'function') {
      window._smmBridgeLexicalGlobal('smmAuthSession', () => smmAuthSession, (v) => { smmAuthSession = v; });
    } else if (typeof window !== 'undefined') {
      try {
        const d = Object.getOwnPropertyDescriptor(window, 'smmAuthSession');
        if (!d || d.configurable !== false) {
          if (Object.prototype.hasOwnProperty.call(window, 'smmAuthSession') && !d?.get && window.smmAuthSession !== undefined) smmAuthSession = window.smmAuthSession;
          Object.defineProperty(window, 'smmAuthSession', { get: () => smmAuthSession, set: (v) => { smmAuthSession = v; }, configurable: true, enumerable: true });
        }
      } catch (_) {}
    }

    function ehEmailSupervisorAuth(email, appMeta) {
      const e = String(email || '').trim().toLowerCase();
      const role = String(appMeta?.role || '').trim().toLowerCase();
      return role === 'supervisor' || role === 'chefe' || role === 'admin' || e === 'supervisor@ch122.smm' || e === 'chefe@ch122.smm';
    }

    function carregarSessaoSupabaseAuthLocal() {
      try {
        const raw = localStorage.getItem(SMM_AUTH_SESSION_KEY) || sessionStorage.getItem(SMM_AUTH_SESSION_KEY);
        if (!raw) return null;
        const obj = JSON.parse(raw);
        if (obj && obj.access_token) { smmAuthSession = obj; return obj; }
      } catch (e) {}
      return null;
    }

    function salvarSessaoSupabaseAuthLocal(sessObj, persist = true) {
      smmAuthSession = sessObj;
      try {
        localStorage.removeItem(SMM_AUTH_SESSION_KEY);
        sessionStorage.removeItem(SMM_AUTH_SESSION_KEY);
        if (sessObj) (persist ? localStorage : sessionStorage).setItem(SMM_AUTH_SESSION_KEY, JSON.stringify(sessObj));
      } catch (e) {}
    }

    let _smmRefreshTokenPromise = null;
    let _smmRefreshCooldownUntil = 0;
    let _smmLastRefreshOkAt = 0;
    let _smmSessionExpiredNotified = false;

    if (typeof window !== 'undefined' && !window.__smmAuthStorageListenerBound) {
      window.__smmAuthStorageListenerBound = true;
      window.addEventListener('storage', (ev) => {
        if (ev?.key !== SMM_AUTH_SESSION_KEY) return;
        try {
          const parsed = ev.newValue ? JSON.parse(ev.newValue) : null;
          if (parsed && parsed.access_token) {
            smmAuthSession = parsed;
            _smmSessionExpiredNotified = false;
            _smmRefreshCooldownUntil = 0;
            if (typeof cloudSyncRealtimeClient !== 'undefined') aplicarTokenRealtimeAuth(cloudSyncRealtimeClient);
          }
        } catch (_) {}
      });
    }

    function tratarSessaoSupabaseExpiradaSMM(motivo = '') {
      salvarSessaoSupabaseAuthLocal(null);
      sectionUnlocked = false;
      try { sessionStorage.removeItem(SECTION_UNLOCKED_SESSION_KEY); } catch (_) {}
      pararMotorCloudSync();
      try { cloudSyncRealtimeClient?.realtime?.disconnect?.(); } catch (_) {}
      cloudSyncRealtimeClient = null;
      if (typeof window !== 'undefined') {
        window.__smmSectionCloudLoaded = false;
        window.__smmSectionCloudState = 'auth_expired';
        window.__smmSectionCloudError = motivo || 'Sessão expirada no servidor — faça login novamente.';
      }
      if (typeof atualizarBotaoSecaoUI === 'function') atualizarBotaoSecaoUI();
      if (typeof renderizarArquivosSecao === 'function') {
        try { renderizarArquivosSecao(); } catch (_) {}
      }
      if (!_smmSessionExpiredNotified) {
        _smmSessionExpiredNotified = true;
        const noticeEl = document.getElementById('pinLockNotice');
        if (noticeEl) {
          noticeEl.textContent = '🔒 Sua sessão expirou ou foi renovada em outra aba. Faça login novamente para reconectar o acervo de Arquivos e o Google Drive.';
          noticeEl.style.display = 'block';
        }
        document.getElementById('pinLockOverlay')?.classList.add('open');
        if (typeof atualizarUiCredenciaisSalvasLoginV58 === 'function') {
          atualizarUiCredenciaisSalvasLoginV58(true);
        }
      }
    }

    if (typeof window !== 'undefined') {
      window.abrirTelaLoginSessaoExpiradaSMM = () => {
        _smmSessionExpiredNotified = false;
        tratarSessaoSupabaseExpiradaSMM('Sessão expirada — faça login novamente.');
      };
    }

    async function renovarTokenSupabaseAuthSePreciso(force = false) {
      carregarSessaoSupabaseAuthLocal();
      if (!force && smmAuthSession?.access_token && smmAuthSession.expires_at && Date.now() < smmAuthSession.expires_at - 120000) {
        return true;
      }
      if (force && (Date.now() - _smmLastRefreshOkAt) < 12000 && smmAuthSession?.access_token) {
        return true;
      }
      if (!smmAuthSession?.refresh_token || !cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return false;
      if (Date.now() < _smmRefreshCooldownUntil) return false;
      if (_smmRefreshTokenPromise) return await _smmRefreshTokenPromise;

      const usedRefreshToken = smmAuthSession.refresh_token;
      _smmRefreshTokenPromise = (async () => {
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => { try { ctrl.abort(new Error('SMM_REFRESH_TIMEOUT')); } catch (_) {} }, 10000) : null;
        if (timer && typeof timer.unref === 'function') timer.unref();
        try {
          const r = await fetch(`${cloudSyncCfg.url}/auth/v1/token?grant_type=refresh_token`, {
            method: 'POST',
            headers: { 'apikey': cloudSyncCfg.anonKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: usedRefreshToken }),
            ...(ctrl ? { signal: ctrl.signal } : {})
          });
          if (r.status === 429) {
            const ra = Number(r.headers?.get?.('retry-after') || 0);
            const waitMs = Math.max(45000, (Number.isFinite(ra) && ra > 0 ? ra * 1000 : 60000));
            _smmRefreshCooldownUntil = Date.now() + waitMs;
            return false;
          }
          if (r.status === 400 || r.status === 401) {
            const errJson = await r.json().catch(() => ({}));
            const fresh = carregarSessaoSupabaseAuthLocal();
            if (fresh?.refresh_token && fresh.refresh_token !== usedRefreshToken && fresh.expires_at > Date.now() + 30000) {
              smmAuthSession = fresh;
              _smmLastRefreshOkAt = Date.now();
              _smmSessionExpiredNotified = false;
              _smmRefreshCooldownUntil = 0;
              if (typeof cloudSyncRealtimeClient !== 'undefined') aplicarTokenRealtimeAuth(cloudSyncRealtimeClient);
              return true;
            }
            tratarSessaoSupabaseExpiradaSMM(errJson?.error_description || errJson?.msg || 'Refresh token inválido ou revogado');
            return false;
          }
          if (!r.ok) {
            _smmRefreshCooldownUntil = Date.now() + 15000;
            return false;
          }
          const j = await r.json();
          if (!j?.access_token) return false;
          const persist = Boolean(localStorage.getItem(SMM_AUTH_SESSION_KEY));
          salvarSessaoSupabaseAuthLocal({
            access_token: j.access_token,
            refresh_token: j.refresh_token || usedRefreshToken,
            expires_at: Date.now() + (Number(j.expires_in || 3600) * 1000),
            userId: j.user?.id || smmAuthSession?.userId || '',
            fullName: String(j.user?.user_metadata?.full_name || j.user?.user_metadata?.name || smmAuthSession?.fullName || '').trim(),
            email: j.user?.email || smmAuthSession?.email || '',
            isSupervisor: ehEmailSupervisorAuth(j.user?.email || smmAuthSession?.email, j.user?.app_metadata)
          }, persist);
          _smmLastRefreshOkAt = Date.now();
          _smmSessionExpiredNotified = false;
          _smmRefreshCooldownUntil = 0;
          if (typeof cloudSyncRealtimeClient !== 'undefined') aplicarTokenRealtimeAuth(cloudSyncRealtimeClient);
          return true;
        } catch (_) {
          _smmRefreshCooldownUntil = Date.now() + 10000;
          return false;
        } finally {
          if (timer) clearTimeout(timer);
        }
      })().finally(() => {
        _smmRefreshTokenPromise = null;
      });

      return await _smmRefreshTokenPromise;
    }

    function aplicarTokenRealtimeAuth(client) {
      try { if (client?.realtime && smmAuthSession?.access_token) client.realtime.setAuth(smmAuthSession.access_token); } catch (e) {}
    }

    function montarHeadersSupabase(key, extra = {}) {
      const h = { 'apikey': key, ...extra };
      if (smmAuthSession?.access_token) h['Authorization'] = `Bearer ${smmAuthSession.access_token}`;
      else if (String(key || '').startsWith('eyJ')) h['Authorization'] = `Bearer ${key}`;
      return h;
    }

    async function chamarRpcSupabase(fnName, params = {}) {
      if ((!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) && typeof carregarConfigCloudSync === 'function') {
        cloudSyncCfg = carregarConfigCloudSync();
      }
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) {
        return { ok: false, status: 0, data: null, error: 'Configuração Supabase indisponível' };
      }
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/rpc/${encodeURIComponent(fnName)}`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Accept': 'application/json' }),
          body: JSON.stringify(params || {})
        });
        if (!r.ok) {
          const errTxt = await r.text().catch(() => '');
          return { ok: false, status: r.status, data: null, error: errTxt || `HTTP ${r.status}` };
        }
        const txt = await r.text();
        return { ok: true, status: r.status, data: txt ? JSON.parse(txt) : true };
      } catch (e) {
        return { ok: false, status: 0, data: null, error: String(e?.message || 'sem conexão') };
      }
    }

    let _smmPullInFlightV65 = null;
    let _smmPushInFlightV65 = null;
    let _smmPushQueuedAfterV65 = null;
    let _smmCloudMotorInFlightV65 = null;
    let _smmCloudMotorRoomV65 = '';
    let _smmDeferredSecLoadTimerV65 = null;

    async function buscarEstadoDaNuvem(avisar = false) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return null;
      if (!avisar && _smmPullInFlightV65) return _smmPullInFlightV65;
      const runPull = _buscarEstadoDaNuvemCoreV65(avisar).finally(() => {
        if (_smmPullInFlightV65 === runPull) _smmPullInFlightV65 = null;
      });
      if (!avisar) _smmPullInFlightV65 = runPull;
      return runPull;
    }

    async function _buscarEstadoDaNuvemCoreV65(avisar = false) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return null;
      try {
        // Polling ultraleve: quando já sincronizado e não for consulta manual, checa apenas updated_at / updated_by (~120 bytes)
        if (!avisar && cloudSyncLastAppliedSig) {
          const metaEndpoint = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(cloudSyncCfg.roomId)}&select=updated_at,updated_by`;
          const rMeta = typeof fetchSupabaseComAuthRetrySMM === 'function'
            ? await fetchSupabaseComAuthRetrySMM(metaEndpoint, {}, { 'Accept': 'application/json' })
            : await fetch(metaEndpoint, { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) });
          if (rMeta.ok) {
            const metaRows = await rMeta.json();
            const meta = Array.isArray(metaRows) ? metaRows[0] : null;
            const selfPrefix = `${SYNC_CLIENT_ID}|`;
            const metaSig = meta ? `${meta.updated_at || ''}|${meta.updated_by || ''}` : '';
            if (meta && meta.updated_at && (metaSig === cloudSyncLastAppliedSig || String(meta.updated_by || '').startsWith(selfPrefix))) {
              if (String(meta.updated_by || '').startsWith(selfPrefix) && metaSig !== '|') {
                cloudSyncLastAppliedSig = metaSig;
                cloudSyncLastUpdatedAt = meta.updated_at;
              }
              _smmCloudInitialPullDone = true;
              if (typeof smmPerfStats === 'object' && smmPerfStats) smmPerfStats.pollsSkipped++;
              return null;
            }
          }
        }

        if (typeof smmPerfStats === 'object' && smmPerfStats) smmPerfStats.pollsFull++;
        const endpoint = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(cloudSyncCfg.roomId)}&select=room_id,state_json,cnpa_json,history_json,updated_by,updated_at`;
        const r = typeof fetchSupabaseComAuthRetrySMM === 'function'
          ? await fetchSupabaseComAuthRetrySMM(endpoint, {}, { 'Accept': 'application/json' })
          : await fetch(endpoint, { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) });
        if (!r.ok) {
          const msgErr = typeof descreverErroHttpSupabaseSMM === 'function'
            ? descreverErroHttpSupabaseSMM(r.status, 'Checklist')
            : `Servidor retornou HTTP ${r.status}`;
          atualizarIndicadorCloudSyncUI('error', msgErr);
          return null;
        }
        const rows = await r.json();
        const row = Array.isArray(rows) ? rows[0] : null;
        // Também puxa e mescla os arquivos permanentes (apenas no boot inicial, pedido manual ou quando houve atualização remota)
        if (avisar || !_permRoomsBootLoaded || row) {
          try {
            const permUrl = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=in.(${encodeURIComponent(PERM_CNPA_ROOM_ID)},${encodeURIComponent(PERM_HISTORY_ROOM_ID)})&select=room_id,cnpa_json,history_json`;
            const rPerm = typeof fetchSupabaseComAuthRetrySMM === 'function'
              ? await fetchSupabaseComAuthRetrySMM(permUrl, {}, { 'Accept': 'application/json' })
              : await fetch(permUrl, { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) });
            if (rPerm.ok) {
              const pRows = await rPerm.json();
              (pRows || []).forEach(pr => {
                if (pr.room_id === PERM_CNPA_ROOM_ID && pr.cnpa_json?.items) {
                  const mc = mesclarAcervosCnpa(carregarAcervoCnpa(), pr.cnpa_json);
                  try { localStorage.setItem(CNPA_ARCHIVE_KEY, JSON.stringify(desidratarAcervoParaStorage(mc, 15))); } catch (e) {}
                  atualizarBadgeAcervoCnpa();
                }
                if (pr.room_id === PERM_HISTORY_ROOM_ID && pr.history_json) {
                  const mh = mesclarMapasHistorico(carregarMapaHistorico(), pr.history_json);
                  if (typeof salvarMapaHistoricoLocalSMM === 'function') salvarMapaHistoricoLocalSMM(mh);
                  else { try { localStorage.setItem(HISTORY_KEY, JSON.stringify(mh)); } catch (e) {} }
                }
              });
              _permRoomsBootLoaded = true;
            }
          } catch (e) {}
        }
        if (row) {
          const tinhaEdicaoUsuarioAntes = _smmUserDirtyBeforePull;
          const mudou = aplicarSnapshotRemoto(row);
          _smmCloudInitialPullDone = true;
          _smmUserDirtyBeforePull = false;
          if (tinhaEdicaoUsuarioAntes) agendarPushCloudSync();
          if (!mudou) atualizarIndicadorCloudSyncUI('online', `Conectado • Sala "${cloudSyncCfg.roomId}" (${formatTimeHMS(new Date())})`);
          if (avisar) mostrarToast(mudou ? `☁️ Dados atualizados da nuvem (${cloudSyncLastActor})!` : '☁️ Seu painel já está na versão mais recente.');
          return row;
        }
        // Sala ainda vazia na nuvem -> envia estado local inicial
        _smmCloudInitialPullDone = true;
        await enviarEstadoParaNuvem(avisar, { allowInitialSeed: true });
        return null;
      } catch (e) {
        atualizarIndicadorCloudSyncUI('error', 'Sem acesso à nuvem agora — continuando localmente.');
        return null;
      }
    }

    async function enviarEstadoParaNuvem(avisar = false, opts = {}) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey || cloudSyncApplyingRemote) return;
      if (!_smmCloudInitialPullDone && !opts?.allowInitialSeed) return;
      if (_smmPushInFlightV65 && !opts?.keepalive) {
        _smmPushQueuedAfterV65 = { avisar: Boolean(avisar), opts: { ...(opts || {}) } };
        return _smmPushInFlightV65;
      }
      const runPush = _enviarEstadoParaNuvemCoreV65(avisar, opts).finally(() => {
        if (_smmPushInFlightV65 === runPush) _smmPushInFlightV65 = null;
        if (_smmPushQueuedAfterV65) {
          const next = _smmPushQueuedAfterV65;
          _smmPushQueuedAfterV65 = null;
          setTimeout(() => enviarEstadoParaNuvem(next.avisar, next.opts), 60);
        }
      });
      if (!opts?.keepalive) _smmPushInFlightV65 = runPush;
      return runPush;
    }

    async function _enviarEstadoParaNuvemCoreV65(avisar = false, opts = {}) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey || cloudSyncApplyingRemote) return;
      if (!_smmCloudInitialPullDone && !opts?.allowInitialSeed) return;
      _smmPendingPushDirty = false;
      atualizarIndicadorCloudSyncUI('syncing', 'Enviando alterações para a equipe...');
      try {
        const prevMs = cloudSyncLastUpdatedAt ? Date.parse(cloudSyncLastUpdatedAt) : 0;
        const nowIso = new Date(Math.max(Date.now(), (Number.isFinite(prevMs) ? prevMs : 0) + 1)).toISOString();
        const rawCnpa = carregarAcervoCnpa();
        const cnpaDesid = desidratarAcervoParaNuvem(rawCnpa);
        const cnpaSig = `${rawCnpa?.lastNumber || 0}|${(rawCnpa?.items || []).length}|${rawCnpa?.items?.[0]?.updatedAt || ''}`;
        const histMap = carregarMapaHistorico();
        const histVer = typeof _smmHistoryCacheVer === 'number' ? _smmHistoryCacheVer : -1;
        const actorLabel = String(smmAuthSession?.fullName || smmAuthSession?.email || cloudSyncCfg.terminal || '').trim() || cloudSyncCfg.terminal;
        const actorKey = `${SYNC_CLIENT_ID}|${actorLabel}`;
        const payload = {
          room_id: cloudSyncCfg.roomId,
          state_json: state,
          cnpa_json: cnpaDesid,
          history_json: histMap,
          updated_by: actorKey,
          updated_at: nowIso
        };
        const bodyStr = JSON.stringify(payload);
        const postUrl = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`;
        const postHdrs = { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' };
        const fetchOpts = { method: 'POST', body: bodyStr };
        if (opts?.keepalive && bodyStr.length < 60000) fetchOpts.keepalive = true;
        const r = typeof fetchSupabaseComAuthRetrySMM === 'function'
          ? await fetchSupabaseComAuthRetrySMM(postUrl, fetchOpts, postHdrs)
          : await fetch(postUrl, { ...fetchOpts, headers: montarHeadersSupabase(cloudSyncCfg.anonKey, postHdrs) });
        const pushExtraRoom = (roomId, cnpaPayload, histPayload) => {
          const exBody = JSON.stringify({
            room_id: roomId,
            state_json: {},
            cnpa_json: cnpaPayload,
            history_json: histPayload,
            updated_by: `${SYNC_CLIENT_ID}|${cloudSyncCfg.terminal}`,
            updated_at: nowIso
          });
          const exOpts = { method: 'POST', body: exBody };
          if (opts?.keepalive && exBody.length < 60000) exOpts.keepalive = true;
          return (typeof fetchSupabaseComAuthRetrySMM === 'function'
            ? fetchSupabaseComAuthRetrySMM(postUrl, exOpts, postHdrs)
            : fetch(postUrl, { ...exOpts, headers: montarHeadersSupabase(cloudSyncCfg.anonKey, postHdrs) })
          ).catch(() => {});
        };
        // Só envia salas permanentes quando CNPA ou Histórico realmente mudarem (poupando 2 POSTs por clique!)
        if (avisar || !_lastPushedCnpaSig || cnpaSig !== _lastPushedCnpaSig) {
          _lastPushedCnpaSig = cnpaSig;
          pushExtraRoom(PERM_CNPA_ROOM_ID, cnpaDesid, {});
        } else if (typeof smmPerfStats === 'object' && smmPerfStats) {
          smmPerfStats.postsAvoided++;
        }
        if (avisar || _lastPushedHistVer === -1 || histVer !== _lastPushedHistVer) {
          _lastPushedHistVer = histVer;
          pushExtraRoom(PERM_HISTORY_ROOM_ID, {}, histMap);
        } else if (typeof smmPerfStats === 'object' && smmPerfStats) {
          smmPerfStats.postsAvoided++;
        }
        if (!r.ok) {
          atualizarIndicadorCloudSyncUI('error', `Falha ao enviar (HTTP ${r.status})`);
          return;
        }
        cloudSyncLastUpdatedAt = nowIso;
        cloudSyncLastAppliedSig = `${nowIso}|${actorKey}`;
        cloudSyncLastActor = cloudSyncCfg.terminal;
        atualizarIndicadorCloudSyncUI('online', `Salvo na nuvem por ${cloudSyncCfg.terminal} às ${formatTimeHMS(new Date())}`);
      } catch (e) {
        atualizarIndicadorCloudSyncUI('error', 'Erro de rede ao sincronizar (alterações preservadas localmente).');
      }
    }

    async function forcarSincronizacaoNuvem(dir) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) {
        mostrarToast('⚠️ Configure primeiro a URL e Chave do Supabase para sincronizar.');
        return;
      }
      if (dir === 'push') await enviarEstadoParaNuvem(true);
      else await buscarEstadoDaNuvem(true);
    }

    function carregarSdkSupabaseDinamico() {
      if (window.supabase?.createClient) return Promise.resolve(window.supabase);
      return new Promise(resolve => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
        s.async = true;
        s.onload = () => resolve(window.supabase || null);
        s.onerror = () => resolve(null);
        document.head.appendChild(s);
      });
    }

    if (typeof window !== 'undefined' && typeof window.__smmSectionCloudLoaded !== 'boolean') {
      window.__smmSectionCloudLoaded = false;
    }

    async function iniciarMotorCloudSync(avisar = false) {
      cloudSyncCfg = carregarConfigCloudSync();
      if (!cloudSyncCfg.url || !cloudSyncCfg.anonKey) {
        pararMotorCloudSync();
        atualizarIndicadorCloudSyncUI('local');
        return;
      }
      if (!avisar && _smmCloudMotorInFlightV65 && _smmCloudMotorRoomV65 === cloudSyncCfg.roomId) {
        return _smmCloudMotorInFlightV65;
      }
      if (!avisar && cloudSyncRealtimeConnected && cloudSyncPollTimer && _smmCloudMotorRoomV65 === cloudSyncCfg.roomId) {
        return;
      }
      const runMotor = _iniciarMotorCloudSyncCoreV65(avisar).finally(() => {
        if (_smmCloudMotorInFlightV65 === runMotor) _smmCloudMotorInFlightV65 = null;
      });
      _smmCloudMotorRoomV65 = cloudSyncCfg.roomId;
      _smmCloudMotorInFlightV65 = runMotor;
      return runMotor;
    }

    async function _iniciarMotorCloudSyncCoreV65(avisar = false) {
      pararMotorCloudSync();
      cloudSyncCfg = carregarConfigCloudSync();
      if (!cloudSyncCfg.url || !cloudSyncCfg.anonKey) {
        atualizarIndicadorCloudSyncUI('local');
        return;
      }
      atualizarIndicadorCloudSyncUI('syncing', 'Conectando à sala da equipe...');
      if (typeof renovarTokenSupabaseAuthSePreciso === 'function') {
        await renovarTokenSupabaseAuthSePreciso(false).catch(() => false);
      }
      const secNeedsNow = Boolean(
        avisar
        || document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')
        || document.getElementById('viewSinotica')?.classList.contains('active')
      );
      await Promise.allSettled([
        buscarEstadoDaNuvem(avisar),
        secNeedsNow ? carregarDadosSecaoNuvem(false) : Promise.resolve(),
        buscarPdfEscalaDaNuvem(false),
        carregarMensagensChat(false),
        (sectionUnlocked && secNeedsNow && typeof sincronizarAdestramentoNuvem === 'function') ? sincronizarAdestramentoNuvem(false) : Promise.resolve()
      ]);
      if (!secNeedsNow) {
        if (_smmDeferredSecLoadTimerV65) clearTimeout(_smmDeferredSecLoadTimerV65);
        _smmDeferredSecLoadTimerV65 = setTimeout(() => {
          _smmDeferredSecLoadTimerV65 = null;
          if (!document.hidden && (sectionUnlocked || smmAuthSession?.isSupervisor)) {
            if (!window.__smmSectionCloudLoaded && typeof carregarDadosSecaoNuvem === 'function') {
              carregarDadosSecaoNuvem(false).catch(() => {});
            }
            if (typeof sincronizarAdestramentoNuvem === 'function') {
              sincronizarAdestramentoNuvem(false).catch(() => {});
            }
          }
        }, 2200);
      }

      // Polling adaptativo e leve (60s quando WebSocket Realtime ativo; 8s em contingência)
      let pollCycleCount = 0;
      const agendarProximoPollNuvem = () => {
        const intervaloMs = cloudSyncRealtimeConnected ? 60000 : 8000;
        cloudSyncPollTimer = setTimeout(async () => {
          cloudSyncPollTimer = null;
          if (!document.hidden && cloudSyncCfg?.url && cloudSyncCfg?.anonKey) {
            if (typeof renovarTokenSupabaseAuthSePreciso === 'function') {
              await renovarTokenSupabaseAuthSePreciso(false).catch(() => false);
            }
            await buscarEstadoDaNuvem(false);
            pollCycleCount++;
            const chatOpen = Boolean(document.getElementById('chatDrawerBackdrop')?.classList.contains('open') || document.getElementById('chatPanel')?.classList.contains('open'));
            if (!cloudSyncRealtimeConnected || chatOpen || pollCycleCount % 3 === 0) {
              await carregarMensagensChat(false);
            }
            if (pollCycleCount % 2 === 0 && typeof sincronizarSitrepNuvem === 'function' && (sectionUnlocked && adestLoadedFromCloud)) {
              sincronizarSitrepNuvem(formatDateISO(new Date()), true);
            }
            if (pollCycleCount % 3 === 0 && window.__smmSectionCloudLoaded) verificarAtualizacaoSecaoNuvem();
          }
          if (cloudSyncCfg?.url && cloudSyncCfg?.anonKey) agendarProximoPollNuvem();
        }, intervaloMs);
      };
      agendarProximoPollNuvem();

      // WebSocket Realtime separado por permissão RLS:
      // 1) Canal comum (Checklist + Chat + PDF Escala) — todas as contas (Serviço e Supervisor)
      // 2) Canal exclusivo da Seção (Seção + SITREP) — apenas Supervisor autenticado (evita falha RLS em contas comuns!)
      try {
        const sb = await carregarSdkSupabaseDinamico();
        if (sb?.createClient) {
          cloudSyncRealtimeClient = sb.createClient(cloudSyncCfg.url, cloudSyncCfg.anonKey, { auth: { persistSession: false } });
          if (typeof aplicarTokenRealtimeAuth === 'function') aplicarTokenRealtimeAuth(cloudSyncRealtimeClient);
          cloudSyncRealtimeChannel = cloudSyncRealtimeClient
            .channel(`smm-room-common-${cloudSyncCfg.roomId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'smm_sync_rooms', filter: `room_id=eq.${cloudSyncCfg.roomId}` }, payload => {
              if (payload?.new) aplicarSnapshotRemoto(payload.new);
            })
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'smm_chat_messages', filter: `room_id=eq.${cloudSyncCfg.roomId}` }, payload => {
              if (payload?.new) receberMensagemChatRealtime(payload.new);
            })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'smm_shared_docs', filter: `room_id=eq.${cloudSyncCfg.roomId}` }, payload => {
              if (payload?.new) aplicarPdfEscalaRemoto(payload.new, true);
            })
            .subscribe(status => {
              cloudSyncRealtimeConnected = (status === 'SUBSCRIBED');
              if (status === 'SUBSCRIBED') {
                if (cloudSyncRealtimeReconnectTimer) { clearTimeout(cloudSyncRealtimeReconnectTimer); cloudSyncRealtimeReconnectTimer = null; }
                atualizarIndicadorCloudSyncUI('online', `Tempo real ativo (WebSocket) • Sala "${cloudSyncCfg.roomId}"`);
                const sub = document.getElementById('chatOnlineSubtitle');
                if (sub) sub.textContent = `🟢 Online em tempo real • Sala "${cloudSyncCfg.roomId}"`;
              } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                cloudSyncRealtimeConnected = false;
                if (!cloudSyncRealtimeReconnectTimer && cloudSyncCfg?.url && cloudSyncCfg?.anonKey) {
                  cloudSyncRealtimeReconnectTimer = setTimeout(async () => {
                    cloudSyncRealtimeReconnectTimer = null;
                    if (typeof renovarTokenSupabaseAuthSePreciso === 'function') {
                      await renovarTokenSupabaseAuthSePreciso(false).catch(() => false);
                    }
                    if (cloudSyncRealtimeClient) aplicarTokenRealtimeAuth(cloudSyncRealtimeClient);
                    if (cloudSyncCfg?.url && cloudSyncCfg?.anonKey) {
                      await buscarEstadoDaNuvem(false);
                      iniciarMotorCloudSync(false);
                    }
                  }, 5000);
                }
              }
            });

          if (smmAuthSession?.isSupervisor || sectionUnlocked) {
            const todaySitrepRoom = `smm-sitrep-${formatDateISO(new Date())}`;
            cloudSyncSecRealtimeChannel = cloudSyncRealtimeClient
              .channel(`smm-room-sec-${SECTION_ROOM_ID}`)
              .on('postgres_changes', { event: '*', schema: 'public', table: 'smm_sync_rooms', filter: `room_id=eq.${SECTION_ROOM_ID}` }, payload => {
                const row = payload?.new;
                if (!row) return;
                if (typeof pcSyncRunning !== 'undefined' && pcSyncRunning) return;
                if (String(row.updated_by || '').startsWith(`${SYNC_CLIENT_ID}|`)) return;
                if (sectionRealtimeTimer) clearTimeout(sectionRealtimeTimer);
                sectionRealtimeTimer = setTimeout(() => { carregarDadosSecaoNuvem(false); }, 1500);
              })
              .on('postgres_changes', { event: '*', schema: 'public', table: 'smm_sync_rooms', filter: `room_id=eq.${todaySitrepRoom}` }, payload => {
                if (typeof aplicarEventoSitrepRealtime === 'function' && payload?.new) aplicarEventoSitrepRealtime(payload.new);
              })
              .subscribe();
          }
        }
      } catch (e) {}

      // Garante flush ao minimizar/sair e pull imediato ao retornar ao app no celular ou desktop
      if (!_smmSyncLifecycleBound && typeof document !== 'undefined' && typeof window !== 'undefined') {
        _smmSyncLifecycleBound = true;
        const puxarSeThrottled = () => {
          const agora = Date.now();
          if (agora - _smmLastFocusPullMs < 2500) return;
          _smmLastFocusPullMs = agora;
          if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
          if (typeof renovarTokenSupabaseAuthSePreciso === 'function') {
            renovarTokenSupabaseAuthSePreciso(false).then(() => {
              if (cloudSyncRealtimeClient) aplicarTokenRealtimeAuth(cloudSyncRealtimeClient);
            }).catch(() => {});
          }
          buscarEstadoDaNuvem(false);
        };
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) flushPushCloudSyncImediatoSMM();
          else puxarSeThrottled();
        });
        window.addEventListener('focus', puxarSeThrottled);
        window.addEventListener('online', () => {
          if (_smmPendingPushDirty) flushPushCloudSyncImediatoSMM();
          puxarSeThrottled();
        });
      }
    }

    async function salvarHistoricoPermanenteNuvemAgoraSMM(histMap) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return { ok: false, reason: 'no_cloud' };
      try {
        let mergedHist = (histMap && typeof histMap === 'object') ? histMap : {};
        try {
          const getUrl = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(PERM_HISTORY_ROOM_ID)}&select=history_json`;
          const fPull = typeof smmFetchComTimeoutIntegral === 'function' ? smmFetchComTimeoutIntegral : fetch;
          const rPull = await fPull(getUrl, {
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
          }, 4000);
          if (rPull && rPull.ok) {
            const pRows = await rPull.json();
            const remoteHist = pRows?.[0]?.history_json;
            if (remoteHist && typeof remoteHist === 'object' && typeof mesclarMapasHistorico === 'function') {
              mergedHist = mesclarMapasHistorico(remoteHist, mergedHist);
            }
          }
        } catch (_) {}
        const nowIso = new Date().toISOString();
        const actorLabel = String(smmAuthSession?.fullName || smmAuthSession?.email || cloudSyncCfg.terminal || '').trim() || cloudSyncCfg.terminal;
        const postUrl = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`;
        const postHdrs = { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' };
        const payload = {
          room_id: PERM_HISTORY_ROOM_ID,
          state_json: {},
          cnpa_json: {},
          history_json: mergedHist,
          updated_by: `${SYNC_CLIENT_ID}|${actorLabel}`,
          updated_at: nowIso
        };
        const r = typeof fetchSupabaseComAuthRetrySMM === 'function'
          ? await fetchSupabaseComAuthRetrySMM(postUrl, { method: 'POST', body: JSON.stringify(payload) }, postHdrs)
          : await fetch(postUrl, { method: 'POST', headers: montarHeadersSupabase(cloudSyncCfg.anonKey, postHdrs), body: JSON.stringify(payload) });
        if (r && r.ok) {
          _lastPushedHistVer = typeof _smmHistoryCacheVer === 'number' ? _smmHistoryCacheVer : _lastPushedHistVer;
          return { ok: true, status: r.status };
        }
        return { ok: false, status: r?.status || 0 };
      } catch (e) {
        return { ok: false, error: e?.message || String(e) };
      }
    }

    if (typeof window !== 'undefined') {
      window.flushPushCloudSyncImediatoSMM = flushPushCloudSyncImediatoSMM;
      window.sincronizarChecklistAgoraSMM = sincronizarChecklistAgoraSMM;
      window.salvarHistoricoPermanenteNuvemAgoraSMM = salvarHistoricoPermanenteNuvemAgoraSMM;
    }

    let sectionRealtimeTimer = null;
    async function verificarAtualizacaoSecaoNuvem() {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
      if (typeof pcSyncRunning !== 'undefined' && pcSyncRunning) return;
      try {
        const metaUrl = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(SECTION_ROOM_ID)}&select=updated_at,updated_by`;
        const r = typeof fetchSupabaseComAuthRetrySMM === 'function'
          ? await fetchSupabaseComAuthRetrySMM(metaUrl, {}, { 'Accept': 'application/json' })
          : await fetch(metaUrl, { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) });
        if (!r.ok) return;
        const rows = await r.json();
        const row = rows?.[0];
        if (!row || !row.updated_at) return;
        if (String(row.updated_by || '').startsWith(`${SYNC_CLIENT_ID}|`)) return;
        if (row.updated_at !== sectionData.updatedAt) {
          await carregarDadosSecaoNuvem(false);
        }
      } catch (e) {}
      if (typeof sincronizarPapeletasPublicasSilencioso === 'function' && (sectionUnlocked || (typeof adestData !== 'undefined' && (adestData.sheets || []).some(s => s.status !== 'APROVADA')))) {
        sincronizarPapeletasPublicasSilencioso();
      }
    }

    /* -------------------------------------------------------------------------
       18. SINCRONIZAÇÃO DE PDF DA ESCALA & CHAT AO VIVO ENTRE SALAS (SUPABASE)
       ------------------------------------------------------------------------- */
    let chatMessages = [];
    let chatLastSeenId = 0;
    let chatUnreadCount = 0;

    function obterPerfilChat() {
      try {
        const p = JSON.parse(localStorage.getItem(CHAT_PROFILE_KEY) || '{}') || {};
        return {
          name: (p.name || '').trim() || cloudSyncCfg?.terminal || `Militar ${SYNC_CLIENT_ID.slice(-4).toUpperCase()}`,
          role: p.role || 'Sala / Supervisão'
        };
      } catch (e) {
        return { name: `Militar ${SYNC_CLIENT_ID.slice(-4).toUpperCase()}`, role: 'Sala / Supervisão' };
      }
    }

    function salvarPerfilChat() {
      const name = (document.getElementById('chatSenderName')?.value || '').trim();
      const role = document.getElementById('chatSenderRole')?.value || 'Sala / Supervisão';
      try { localStorage.setItem(CHAT_PROFILE_KEY, JSON.stringify({ name, role })); } catch (e) {}
    }

    function tocarSomChat(urgente = false) {
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        const now = audioCtx.currentTime;
        const notas = urgente ? [880, 1175, 880] : [660, 880];
        notas.forEach((freq, idx) => {
          const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
          osc.type = urgente ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.13);
          g.gain.setValueAtTime(urgente ? 0.16 : 0.09, now + idx * 0.13);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.13 + 0.16);
          osc.connect(g); g.connect(audioCtx.destination);
          osc.start(now + idx * 0.13);
          osc.stop(now + idx * 0.13 + 0.17);
        });
      } catch (e) {}
    }

    function atualizarBadgeChatUI() {
      const b = document.getElementById('chatUnreadBadge');
      if (!b) return;
      b.textContent = chatUnreadCount > 99 ? '99+' : String(chatUnreadCount);
      b.classList.toggle('visible', chatUnreadCount > 0);
    }

    function abrirChatEquipe() {
      const prof = obterPerfilChat();
      const nEl = document.getElementById('chatSenderName');
      const rEl = document.getElementById('chatSenderRole');
      if (nEl) nEl.value = prof.name;
      if (rEl) rEl.value = prof.role;
      chatUnreadCount = 0;
      atualizarBadgeChatUI();
      document.getElementById('chatDrawerBackdrop').classList.add('open');
      renderizarMensagensChat();
      carregarMensagensChat(false);
      setTimeout(() => document.getElementById('chatMsgInput')?.focus(), 80);
    }

    function fecharChatEquipe() {
      document.getElementById('chatDrawerBackdrop').classList.remove('open');
    }

    let chatReplyTarget = null; // { id, sender, snippet }
    let chatEditTargetId = null;
    let chatOpenReactPickerId = null;
    let chatPinnedMsgId = null;
    const chatMediaUrlCache = new Map();
    let chatMediaRecorder = null;
    let chatAudioChunks = [];
    let chatRecStartTs = 0;
    let chatRecTickTimer = null;
    let chatRecCancelled = false;

    function corNomeChat(nome) {
      const palette = ['#53bdeb', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c', '#2dd4bf', '#93c5fd'];
      let h = 0;
      const s = String(nome || '');
      for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return palette[h % palette.length];
    }

    function parsePayloadMensagemChat(rawMsg) {
      const s = String(rawMsg || '');
      if (s.startsWith('::WA_EVT::')) {
        try { return { isEvent: true, evt: JSON.parse(s.slice(10)) }; } catch (e) { return { isEvent: true, evt: null }; }
      }
      if (s.startsWith('::WA::')) {
        try {
          const obj = JSON.parse(s.slice(6));
          return { isEvent: false, text: obj.text || '', reply: obj.reply || null, att: obj.att || null };
        } catch (e) {}
      }
      return { isEvent: false, text: s, reply: null, att: null };
    }

    function compilarEstadoChatWhatsApp(rawRows) {
      const msgMap = new Map();
      const ordered = [];
      let pinnedId = null;
      (rawRows || []).forEach(row => {
        const parsed = parsePayloadMensagemChat(row.message);
        if (parsed.isEvent) {
          const ev = parsed.evt;
          if (!ev || !ev.type) return;
          if (ev.type === 'pin') {
            pinnedId = ev.targetId || null;
          } else if (ev.type === 'edit' && ev.targetId && msgMap.has(ev.targetId)) {
            const m = msgMap.get(ev.targetId);
            if (!m.deleted && String(m.sender_name || '').toLowerCase() === String(row.sender_name || '').toLowerCase()) {
              m.text = String(ev.text || '');
              m.edited = true;
            }
          } else if (ev.type === 'delete' && ev.targetId && msgMap.has(ev.targetId)) {
            const m = msgMap.get(ev.targetId);
            if (String(m.sender_name || '').toLowerCase() === String(row.sender_name || '').toLowerCase()) {
              m.deleted = true;
              m.text = '';
              m.att = null;
            }
          } else if (ev.type === 'react' && ev.targetId && msgMap.has(ev.targetId) && ev.emoji) {
            const m = msgMap.get(ev.targetId);
            if (!m.reactions[ev.emoji]) m.reactions[ev.emoji] = new Set();
            const who = String(row.sender_name || 'Militar');
            if (m.reactions[ev.emoji].has(who)) m.reactions[ev.emoji].delete(who);
            else m.reactions[ev.emoji].add(who);
            if (m.reactions[ev.emoji].size === 0) delete m.reactions[ev.emoji];
          }
          return;
        }
        const item = {
          id: row.id,
          sender_name: row.sender_name || 'Militar',
          sender_role: row.sender_role || 'Serviço',
          is_urgent: !!row.is_urgent,
          created_at: row.created_at,
          text: parsed.text || '',
          reply: parsed.reply || null,
          att: parsed.att || null,
          edited: false,
          deleted: false,
          reactions: {}
        };
        msgMap.set(item.id, item);
        ordered.push(item);
      });
      chatPinnedMsgId = (pinnedId && msgMap.has(pinnedId) && !msgMap.get(pinnedId).deleted) ? pinnedId : null;
      return { ordered, msgMap, pinnedId: chatPinnedMsgId };
    }

    function rotuloDiaChat(dt) {
      const today = formatDateISO(new Date());
      const yest = typeof somarDiasIso === 'function' ? somarDiasIso(today, -1) : '';
      const iso = formatDateISO(dt);
      if (iso === today) return 'Hoje';
      if (iso === yest) return 'Ontem';
      return `${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}/${dt.getFullYear()}`;
    }

    function alternarBuscaChat(forceState) {
      const bar = document.getElementById('chatSearchBar');
      if (!bar) return;
      const open = forceState !== undefined ? forceState : !bar.classList.contains('open');
      bar.classList.toggle('open', open);
      if (open) setTimeout(() => document.getElementById('chatSearchInput')?.focus(), 40);
      else renderizarMensagensChat();
    }

    function alternarEmojiTrayChat() {
      document.getElementById('chatEmojiTray')?.classList.toggle('open');
    }

    function inserirEmojiChat(emoji) {
      const inp = document.getElementById('chatMsgInput');
      if (!inp) return;
      const s = inp.selectionStart ?? inp.value.length;
      const e = inp.selectionEnd ?? inp.value.length;
      inp.value = inp.value.slice(0, s) + emoji + inp.value.slice(e);
      inp.focus();
      inp.selectionStart = inp.selectionEnd = s + emoji.length;
    }

    function iniciarReplyChat(msgId) {
      const { msgMap } = compilarEstadoChatWhatsApp(chatMessages);
      const m = msgMap.get(msgId);
      if (!m || m.deleted) return;
      chatEditTargetId = null;
      const snip = m.text || (m.att ? (m.att.kind === 'audio' ? '🎙️ Mensagem de áudio' : (m.att.kind === 'image' ? '📷 Foto' : `📎 ${m.att.name}`)) : '');
      chatReplyTarget = { id: m.id, sender: m.sender_name, snippet: snip.slice(0, 120) };
      const ban = document.getElementById('chatReplyBanner');
      if (ban) {
        document.getElementById('chatReplyAuthor').textContent = `↩️ Respondendo a ${m.sender_name}`;
        document.getElementById('chatReplyPreview').textContent = chatReplyTarget.snippet;
        ban.classList.add('open');
      }
      document.getElementById('chatMsgInput')?.focus();
    }

    function iniciarEdicaoChat(msgId) {
      const { msgMap } = compilarEstadoChatWhatsApp(chatMessages);
      const m = msgMap.get(msgId);
      if (!m || m.deleted) return;
      chatReplyTarget = null;
      chatEditTargetId = m.id;
      const ban = document.getElementById('chatReplyBanner');
      if (ban) {
        document.getElementById('chatReplyAuthor').textContent = '✏️ Editando mensagem';
        document.getElementById('chatReplyPreview').textContent = m.text.slice(0, 120);
        ban.classList.add('open');
      }
      const inp = document.getElementById('chatMsgInput');
      if (inp) { inp.value = m.text; inp.focus(); }
    }

    function cancelarModoReplyEditChat() {
      chatReplyTarget = null;
      chatEditTargetId = null;
      document.getElementById('chatReplyBanner')?.classList.remove('open');
    }

    function pularParaMensagemChat(msgId) {
      const el = document.getElementById(`chatMsg_${msgId}`);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('flash-hl');
      setTimeout(() => el.classList.remove('flash-hl'), 1500);
    }

    function pularParaMensagemFixadaChat() {
      if (chatPinnedMsgId) pularParaMensagemChat(chatPinnedMsgId);
    }

    async function publicarEventoChatWhatsApp(evtObj) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
      salvarPerfilChat();
      const prof = obterPerfilChat();
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_chat_messages`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'return=representation' }),
          body: JSON.stringify({
            room_id: cloudSyncCfg.roomId,
            sender_name: prof.name,
            sender_role: prof.role,
            message: `::WA_EVT::${JSON.stringify(evtObj)}`,
            is_urgent: false
          })
        });
        if (r.ok) {
          const created = await r.json();
          const row = Array.isArray(created) ? created[0] : created;
          if (row?.id) receberMensagemChatRealtime(row);
        }
      } catch (e) {}

      // Garante flush ao minimizar/sair e pull imediato ao retornar ao app no celular ou desktop
      if (!_smmSyncLifecycleBound && typeof document !== 'undefined' && typeof window !== 'undefined') {
        _smmSyncLifecycleBound = true;
        const puxarSeThrottled = () => {
          const agora = Date.now();
          if (agora - _smmLastFocusPullMs < 2500) return;
          _smmLastFocusPullMs = agora;
          if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
          if (typeof renovarTokenSupabaseAuthSePreciso === 'function') {
            renovarTokenSupabaseAuthSePreciso(false).then(() => {
              if (cloudSyncRealtimeClient) aplicarTokenRealtimeAuth(cloudSyncRealtimeClient);
            }).catch(() => {});
          }
          buscarEstadoDaNuvem(false);
        };
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) flushPushCloudSyncImediatoSMM();
          else puxarSeThrottled();
        });
        window.addEventListener('focus', puxarSeThrottled);
        window.addEventListener('online', () => {
          if (_smmPendingPushDirty) flushPushCloudSyncImediatoSMM();
          puxarSeThrottled();
        });
      }
    }

    if (typeof window !== 'undefined') {
      window.flushPushCloudSyncImediatoSMM = flushPushCloudSyncImediatoSMM;
      window.sincronizarChecklistAgoraSMM = sincronizarChecklistAgoraSMM;
    }

    function reagirMensagemChat(msgId, emoji) {
      chatOpenReactPickerId = null;
      publicarEventoChatWhatsApp({ type: 'react', targetId: msgId, emoji });
    }

    function fixarMensagemChat(msgId) {
      publicarEventoChatWhatsApp({ type: 'pin', targetId: msgId });
      mostrarToast('📌 Mensagem fixada no topo do chat!');
    }

    function desafixarMensagemChat() {
      publicarEventoChatWhatsApp({ type: 'pin', targetId: null });
    }

    function apagarMensagemChat(msgId) {
      abrirConfirmacao('🗑️ Apagar Mensagem', 'Apagar esta mensagem para toda a equipe no chat?', () => {
        publicarEventoChatWhatsApp({ type: 'delete', targetId: msgId });
      }, 'Apagar', true);
    }

    function encaminharMensagemChatWhatsapp(msgId) {
      const { msgMap } = compilarEstadoChatWhatsApp(chatMessages);
      const m = msgMap.get(msgId);
      if (!m || m.deleted) return;
      const txt = `💬 *${m.sender_name} (${m.sender_role}):*\n${m.text || (m.att ? `[Anexo: ${m.att.name}]` : '')}`;
      abrirWhatsappUrl('', txt);
    }

    // v55.6 P1-C: cache LRU (máx. 30 itens) com URL.revokeObjectURL para evitar vazamento de memória em plantões longos
    const SMM_CHAT_MEDIA_CACHE_MAX = 30;
    function _guardarUrlMidiaChatCacheSMM(docKey, blobUrl) {
      if (!docKey || !blobUrl || typeof chatMediaUrlCache === 'undefined') return blobUrl;
      if (chatMediaUrlCache.has(docKey)) {
        const prev = chatMediaUrlCache.get(docKey);
        if (prev && prev !== blobUrl) {
          try { URL.revokeObjectURL(prev); } catch (_) {}
        }
        chatMediaUrlCache.delete(docKey);
      }
      chatMediaUrlCache.set(docKey, blobUrl);
      while (chatMediaUrlCache.size > SMM_CHAT_MEDIA_CACHE_MAX) {
        const oldestKey = chatMediaUrlCache.keys().next().value;
        const oldestUrl = chatMediaUrlCache.get(oldestKey);
        chatMediaUrlCache.delete(oldestKey);
        if (oldestUrl) {
          try { URL.revokeObjectURL(oldestUrl); } catch (_) {}
        }
      }
      return blobUrl;
    }

    async function carregarMidiaChatSobDemanda(docKey, elId, kind, storagePath = '', storageProvider = '') {
      if (!docKey || !cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
      let url = chatMediaUrlCache.get(docKey);
      if (url) {
        // Promove item mais recente no LRU
        chatMediaUrlCache.delete(docKey);
        chatMediaUrlCache.set(docKey, url);
      }
      if (!url) {
        try {
          if (typeof baixarArquivoStorageOuLegadoSMM === 'function') {
            const dl = await baixarArquivoStorageOuLegadoSMM(docKey, storagePath || `chat/${docKey}`, storageProvider || '');
            if (dl?.bytes?.length) {
              const blob = new Blob([dl.bytes], { type: dl.mimeType || 'application/octet-stream' });
              url = _guardarUrlMidiaChatCacheSMM(docKey, URL.createObjectURL(blob));
            }
          } else {
            const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(docKey)}&select=data_base64,mime_type,file_name`, {
              headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
            });
            if (!r.ok) return;
            const rows = await r.json();
            const d = rows?.[0];
            if (!d?.data_base64) return;
            const bin = atob(d.data_base64);
            const u8 = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
            const blob = new Blob([u8], { type: d.mime_type || 'application/octet-stream' });
            url = _guardarUrlMidiaChatCacheSMM(docKey, URL.createObjectURL(blob));
          }
        } catch (e) { return; }
      }
      if (!url) return;
      const host = document.getElementById(elId);
      if (!host) return;
      if (kind === 'image') {
        host.innerHTML = `<img class="chat-att-img" src="${url}" alt="Imagem do chat" onclick="window.open('${url}','_blank')" />`;
      } else if (kind === 'audio') {
        host.innerHTML = `<div class="chat-att-audio"><audio controls src="${url}"></audio></div>`;
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = host.getAttribute('data-fname') || 'arquivo';
        a.click();
      }
    }

    async function enviarArquivoMidiaParaChat(file, kindOverride = '', durSec = 0) {
      if (!file || !cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
      if (file.size > 5 * 1024 * 1024) { mostrarToast('⚠️ Limite máximo no chat: 5 MB por arquivo.'); return; }
      try {
        mostrarToast('⏳ Enviando mídia no chat...');
        const isImg = kindOverride === 'image' || String(file.type || '').startsWith('image/');
        const isAud = kindOverride === 'audio' || String(file.type || '').startsWith('audio/');
        let bytes, mime = file.type || 'application/octet-stream', name = file.name || (isAud ? 'audio_smm.webm' : 'imagem.jpg');
        if (isImg && typeof comprimirImagemDocumentoSeNecessario === 'function') {
          const prep = await comprimirImagemDocumentoSeNecessario(file);
          bytes = prep.bytes; mime = prep.mime; name = prep.name;
        } else {
          bytes = new Uint8Array(await file.arrayBuffer());
        }
        const docKey = `chat-att-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
        let storagePath = '';
        let storageProvider = '';
        if (typeof uploadArquivoStorageOuLegadoSMM === 'function') {
          const senderNome = (typeof obterPerfilChat === 'function' ? obterPerfilChat()?.name : '') || cloudSyncCfg?.terminal || 'SMM';
          const upRes = await uploadArquivoStorageOuLegadoSMM('chat', docKey, bytes, name, mime, cloudSyncCfg.roomId, senderNome);
          if (!upRes?.ok) throw new Error(upRes?.error || 'Falha no upload de mídia do chat');
          storagePath = upRes.storagePath || '';
          storageProvider = upRes.storageMode || '';
        } else {
          const b64 = typeof bytesParaB64 === 'function' ? bytesParaB64(bytes) : btoa(String.fromCharCode(...bytes));
          const rDoc = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?on_conflict=doc_key`, {
            method: 'POST',
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
            body: JSON.stringify({ doc_key: docKey, room_id: cloudSyncCfg.roomId, file_name: name, mime_type: mime, data_base64: b64, uploaded_by: obterPerfilChat().name, uploaded_at: new Date().toISOString() })
          });
          if (!rDoc.ok) throw new Error(`HTTP ${rDoc.status}`);
          storageProvider = 'legacy_db';
        }
        const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
        _guardarUrlMidiaChatCacheSMM(docKey, blobUrl);
        const inp = document.getElementById('chatMsgInput');
        const caption = (inp?.value || '').trim();
        await enviarMensagemChat({
          kind: isAud ? 'audio' : (isImg ? 'image' : 'file'),
          docKey,
          ...(storagePath ? { storagePath } : {}),
          ...(storageProvider ? { storageProvider } : {}),
          name,
          mime,
          sizeKb: Math.max(1, Math.round(bytes.length / 1024)),
          durSec
        }, caption);
      } catch (e) {
        mostrarToast(`⚠️ Erro ao enviar mídia no chat: ${e?.message || e}`);
      }
    }

    function enviarAnexoChat(inputEl) {
      const f = inputEl?.files?.[0];
      if (inputEl) inputEl.value = '';
      if (f) enviarArquivoMidiaParaChat(f);
    }

    function tratarPasteImagemChat(ev) {
      const items = ev.clipboardData?.items || [];
      for (const it of items) {
        if (it.type && it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) {
            ev.preventDefault();
            enviarArquivoMidiaParaChat(f, 'image');
            return;
          }
        }
      }
    }

    async function iniciarGravacaoAudioChat() {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        mostrarToast('⚠️ Gravação de áudio não suportada neste navegador.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chatAudioChunks = [];
        chatRecCancelled = false;
        chatMediaRecorder = new MediaRecorder(stream);
        chatMediaRecorder.ondataavailable = e => { if (e.data && e.data.size > 0) chatAudioChunks.push(e.data); };
        chatMediaRecorder.onstop = () => {
          stream.getTracks().forEach(t => t.stop());
          clearInterval(chatRecTickTimer);
          document.getElementById('chatRecBar')?.classList.remove('open');
          if (!chatRecCancelled && chatAudioChunks.length) {
            const durSec = Math.max(1, Math.round((Date.now() - chatRecStartTs) / 1000));
            const mime = chatMediaRecorder.mimeType || 'audio/webm';
            const blob = new Blob(chatAudioChunks, { type: mime });
            const file = new File([blob], `audio_${Date.now()}.webm`, { type: mime });
            enviarArquivoMidiaParaChat(file, 'audio', durSec);
          }
        };
        chatMediaRecorder.start();
        chatRecStartTs = Date.now();
        document.getElementById('chatRecBar')?.classList.add('open');
        const tEl = document.getElementById('chatRecTimer');
        if (tEl) tEl.textContent = '00:00';
        chatRecTickTimer = setInterval(() => {
          const sec = Math.floor((Date.now() - chatRecStartTs) / 1000);
          if (tEl) tEl.textContent = `${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)}`;
        }, 500);
      } catch (e) {
        mostrarToast('⚠️ Permissão de microfone negada ou microfone indisponível.');
      }
    }

    function cancelarGravacaoAudioChat() {
      chatRecCancelled = true;
      if (chatMediaRecorder && chatMediaRecorder.state !== 'inactive') chatMediaRecorder.stop();
    }

    function finalizarEEnviarAudioChat() {
      chatRecCancelled = false;
      if (chatMediaRecorder && chatMediaRecorder.state !== 'inactive') chatMediaRecorder.stop();
    }

    function renderizarMensagensChat() {
      const listEl = document.getElementById('chatMessagesList');
      if (!listEl) return;
      const { ordered, msgMap, pinnedId } = compilarEstadoChatWhatsApp(chatMessages);
      const pinBar = document.getElementById('chatPinnedBar');
      if (pinBar) {
        if (pinnedId && msgMap.has(pinnedId)) {
          const pm = msgMap.get(pinnedId);
          document.getElementById('chatPinnedText').textContent = `${pm.sender_name}: ${pm.text || (pm.att ? pm.att.name : 'Anexo')}`;
          pinBar.classList.add('visible');
        } else {
          pinBar.classList.remove('visible');
        }
      }

      const q = (document.getElementById('chatSearchInput')?.value || '').trim().toLowerCase();
      const visible = q ? ordered.filter(m => `${m.sender_name} ${m.text} ${m.att?.name || ''}`.toLowerCase().includes(q)) : ordered;

      if (!visible.length) {
        listEl.innerHTML = `<div class="empty-state" style="margin-top:24px;color:#8696a0;">${q ? 'Nenhuma mensagem encontrada nessa busca.' : 'Nenhuma mensagem ainda.<br>Envie texto, áudio 🎙️, foto/print (Ctrl+V) ou documento 📎!'}</div>`;
        return;
      }

      const meuNome = obterPerfilChat().name.toLowerCase();
      let lastDayKey = '';
      const mediaQueue = [];
      const chunks = [];

      visible.forEach(m => {
        const dt = m.created_at ? new Date(m.created_at) : new Date();
        const dayKey = formatDateISO(dt);
        if (dayKey !== lastDayKey) {
          lastDayKey = dayKey;
          chunks.push(`<div class="chat-day-sep">${escapeHtml(rotuloDiaChat(dt))}</div>`);
        }
        const mine = String(m.sender_name || '').trim().toLowerCase() === meuNome;
        const hora = formatTimeHM(dt);
        const nameColor = mine ? '#a7f3d0' : corNomeChat(m.sender_name);

        let bodyHtml = '';
        if (m.deleted) {
          bodyHtml = '<div>🚫 <i>Esta mensagem foi apagada</i></div>';
        } else {
          const quoteHtml = m.reply ? `<div class="chat-quote-box" onclick="pularParaMensagemChat(${Number(m.reply.id) || 0})"><strong>${escapeHtml(m.reply.sender || '')}</strong><span>${escapeHtml(m.reply.snippet || '')}</span></div>` : '';
          let attHtml = '';
          if (m.att && m.att.docKey) {
            const holderId = `chatMedia_${m.id}`;
            if (m.att.kind === 'image') {
              const cached = chatMediaUrlCache.get(m.att.docKey);
              attHtml = cached
                ? `<div id="${holderId}"><img class="chat-att-img" src="${cached}" alt="${escapeHtml(m.att.name || 'Foto')}" onclick="window.open('${cached}','_blank')" /></div>`
                : `<div id="${holderId}" style="padding:10px;background:rgba(0,0,0,0.22);border-radius:8px;font-size:0.75rem;color:#94a3b8;">⏳ Carregando imagem...</div>`;
              if (!cached) mediaQueue.push({ docKey: m.att.docKey, elId: holderId, kind: 'image', storagePath: m.att.storagePath || '', storageProvider: m.att.storageProvider || '' });
            } else if (m.att.kind === 'audio') {
              const cached = chatMediaUrlCache.get(m.att.docKey);
              attHtml = cached
                ? `<div id="${holderId}" class="chat-att-audio"><audio controls src="${cached}"></audio><div style="font-size:0.67rem;color:#94a3b8;">🎙️ Áudio${m.att.durSec ? ` (${m.att.durSec}s)` : ''}</div></div>`
                : `<div id="${holderId}" style="padding:6px;font-size:0.75rem;color:#94a3b8;">🎙️ Carregando áudio...</div>`;
              if (!cached) mediaQueue.push({ docKey: m.att.docKey, elId: holderId, kind: 'audio', storagePath: m.att.storagePath || '', storageProvider: m.att.storageProvider || '' });
            } else {
              attHtml = `<div id="${holderId}" data-fname="${escapeHtml(m.att.name || 'documento')}" class="chat-att-doc">
                <div style="min-width:0;overflow:hidden;"><strong style="font-size:0.78rem;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">📎 ${escapeHtml(m.att.name || 'Documento')}</strong><span style="font-size:0.68rem;color:#94a3b8;">${m.att.sizeKb || 1} KB</span></div>
                <button type="button" class="btn btn-xs btn-info" onclick="carregarMidiaChatSobDemanda('${escapeHtml(m.att.docKey)}','${holderId}','file','${escapeHtml(m.att.storagePath || '')}','${escapeHtml(m.att.storageProvider || '')}')">⬇ Baixar</button>
              </div>`;
            }
          }
          const txtHtml = m.text ? `<div style="white-space:pre-wrap;">${escapeHtml(m.text)}</div>` : '';
          bodyHtml = `${quoteHtml}${attHtml}${txtHtml}`;
        }

        const reactEntries = Object.entries(m.reactions || {});
        const reactsHtml = reactEntries.length ? `<div class="chat-reactions-row">${reactEntries.map(([emo, setWho]) => {
          const arr = Array.from(setWho);
          const isMineR = arr.some(n => n.toLowerCase() === meuNome);
          return `<button type="button" class="chat-react-pill ${isMineR ? 'mine-react' : ''}" title="${escapeHtml(arr.join(', '))}" onclick="reagirMensagemChat(${m.id},'${emo}')">${emo} ${arr.length}</button>`;
        }).join('')}</div>` : '';

        const pickerHtml = chatOpenReactPickerId === m.id ? `<div class="chat-react-picker">${['👍','❤️','😂','😮','🙏','✅','🚨'].map(e => `<button type="button" onclick="reagirMensagemChat(${m.id},'${e}')">${e}</button>`).join('')}</div>` : '';

        const actionsHtml = m.deleted ? '' : `<div class="chat-msg-actions">
          <button type="button" class="chat-act-btn" title="Reagir" onclick="chatOpenReactPickerId=(chatOpenReactPickerId===${m.id}?null:${m.id});renderizarMensagensChat()">😊</button>
          <button type="button" class="chat-act-btn" title="Responder / Citar" onclick="iniciarReplyChat(${m.id})">↩️</button>
          <button type="button" class="chat-act-btn" title="Fixar no topo" onclick="fixarMensagemChat(${m.id})">📌</button>
          <button type="button" class="chat-act-btn" title="Encaminhar p/ WhatsApp" onclick="encaminharMensagemChatWhatsapp(${m.id})">📲</button>
          ${mine && !m.att ? `<button type="button" class="chat-act-btn" title="Editar" onclick="iniciarEdicaoChat(${m.id})">✏️</button>` : ''}
          ${mine ? `<button type="button" class="chat-act-btn" title="Apagar" onclick="apagarMensagemChat(${m.id})">🗑️</button>` : ''}
        </div>`;

        chunks.push(`<div id="chatMsg_${m.id}" class="chat-msg ${mine ? 'mine' : ''} ${m.is_urgent ? 'urgent' : ''} ${m.deleted ? 'is-deleted' : ''}">
          ${actionsHtml}
          <div class="chat-msg-meta">
            <strong style="color:${nameColor};">${m.is_urgent ? '🚨 ' : ''}${escapeHtml(m.sender_name)} <span style="font-weight:500;opacity:0.78;">(${escapeHtml(m.sender_role || 'Serviço')})</span></strong>
          </div>
          ${bodyHtml}
          ${reactsHtml}
          ${pickerHtml}
          <div class="chat-msg-foot">
            ${m.edited && !m.deleted ? '<span>editada</span>' : ''}
            <span class="mono">${hora}</span>
            ${mine && !m.deleted ? '<span class="chat-ticks" title="Entregue à equipe">✓✓</span>' : ''}
          </div>
        </div>`);
      });

      listEl.innerHTML = chunks.join('');
      listEl.scrollTop = listEl.scrollHeight;
      mediaQueue.forEach(item => carregarMidiaChatSobDemanda(item.docKey, item.elId, item.kind, item.storagePath || '', item.storageProvider || ''));
    }

    function receberMensagemChatRealtime(msg) {
      if (!msg || !msg.id) return;
      if (chatMessages.some(x => x.id === msg.id)) return;
      chatMessages.push(msg);
      if (chatMessages.length > 260) chatMessages = chatMessages.slice(-260);
      const parsed = parsePayloadMensagemChat(msg.message);
      const isOpen = document.getElementById('chatDrawerBackdrop')?.classList.contains('open');
      const meuNome = obterPerfilChat().name.toLowerCase();
      const isMine = String(msg.sender_name || '').trim().toLowerCase() === meuNome;
      if (isOpen) {
        renderizarMensagensChat();
        if (!isMine && !parsed.isEvent) tocarSomChat(!!msg.is_urgent);
      } else if (!isMine && !parsed.isEvent) {
        chatUnreadCount++;
        atualizarBadgeChatUI();
        tocarSomChat(!!msg.is_urgent);
        const w = document.getElementById('toastWrap');
        if (w) {
          const el = document.createElement('div');
          el.className = 'toast';
          el.style.cursor = 'pointer';
          const prev = parsed.text || (parsed.att ? (parsed.att.kind === 'audio' ? '🎙️ Áudio' : (parsed.att.kind === 'image' ? '📷 Foto' : `📎 ${parsed.att.name}`)) : '');
          el.textContent = `${msg.is_urgent ? '🚨 URGENTE ' : '💬 '}${msg.sender_name}: ${String(prev).slice(0, 72)}`;
          el.onclick = () => { el.remove(); abrirChatEquipe(); };
          w.appendChild(el);
          setTimeout(() => el.remove(), 6500);
        }
      }
      if (msg.id > chatLastSeenId) chatLastSeenId = msg.id;
    }

    async function carregarMensagensChat(avisar = false) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
      try {
        const incremental = !avisar && chatLastSeenId > 0;
        const endpoint = incremental
          ? `${cloudSyncCfg.url}/rest/v1/smm_chat_messages?room_id=eq.${encodeURIComponent(cloudSyncCfg.roomId)}&id=gt.${chatLastSeenId}&order=id.asc&limit=50`
          : `${cloudSyncCfg.url}/rest/v1/smm_chat_messages?room_id=eq.${encodeURIComponent(cloudSyncCfg.roomId)}&order=created_at.desc&limit=180`;
        const r = await fetch(endpoint, { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) });
        if (!r.ok) return;
        const rows = await r.json();
        if (!Array.isArray(rows)) return;
        if (incremental) {
          if (!rows.length) {
            if (typeof smmPerfStats === 'object' && smmPerfStats) smmPerfStats.chatPollsSkipped++;
            return;
          }
          const novas = rows.filter(x => x && !chatMessages.some(m => m.id === x.id));
          if (!novas.length) {
            chatLastSeenId = Math.max(chatLastSeenId, rows[rows.length - 1]?.id || chatLastSeenId);
            return;
          }
          if (typeof smmPerfStats === 'object' && smmPerfStats) smmPerfStats.chatPollsDelta += novas.length;
          chatMessages.push(...novas);
          if (chatMessages.length > 260) chatMessages = chatMessages.slice(-260);
          chatLastSeenId = Math.max(chatLastSeenId, novas[novas.length - 1].id || chatLastSeenId);
          const visiveis = novas.filter(x => !String(x.message || '').startsWith('::WA_EVT::'));
          const isOpen = document.getElementById('chatDrawerBackdrop')?.classList.contains('open');
          if (isOpen) {
            renderizarMensagensChat();
          } else if (visiveis.length) {
            const meuNome = obterPerfilChat().name.toLowerCase();
            const deOutros = visiveis.filter(m => String(m.sender_name || '').trim().toLowerCase() !== meuNome);
            if (deOutros.length) {
              chatUnreadCount += deOutros.length;
              atualizarBadgeChatUI();
              const ult = deOutros[deOutros.length - 1];
              tocarSomChat(!!ult.is_urgent);
            }
          }
          return;
        }
        const ordenadas = rows.reverse();
        const prevMax = chatLastSeenId;
        const newOnes = prevMax ? ordenadas.filter(x => x.id > prevMax && !String(x.message || '').startsWith('::WA_EVT::')) : [];
        chatMessages = ordenadas;
        if (ordenadas.length) chatLastSeenId = ordenadas[ordenadas.length - 1].id;
        const isOpen = document.getElementById('chatDrawerBackdrop')?.classList.contains('open');
        if (isOpen) {
          renderizarMensagensChat();
        } else if (newOnes.length) {
          const meuNome = obterPerfilChat().name.toLowerCase();
          const deOutros = newOnes.filter(m => String(m.sender_name || '').trim().toLowerCase() !== meuNome);
          if (deOutros.length) {
            chatUnreadCount += deOutros.length;
            atualizarBadgeChatUI();
            const ult = deOutros[deOutros.length - 1];
            tocarSomChat(!!ult.is_urgent);
          }
        }
        if (avisar) mostrarToast('💬 Chat atualizado!');
      } catch (e) {}
    }

    function enviarMensagemRapidaChat(txt) {
      const inp = document.getElementById('chatMsgInput');
      if (inp) { inp.value = txt; enviarMensagemChat(); }
    }

    async function enviarMensagemChat(attObj = null, captionOverride = null) {
      const inp = document.getElementById('chatMsgInput');
      const txt = captionOverride !== null ? String(captionOverride) : (inp?.value || '').trim();
      if (!txt && !attObj) return;
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) {
        mostrarToast('⚠️ Conecte a sincronização na nuvem (☁️) para usar o chat entre salas.');
        return;
      }
      if (chatEditTargetId && !attObj) {
        const targetId = chatEditTargetId;
        cancelarModoReplyEditChat();
        if (inp) { inp.value = ''; inp.style.height = '36px'; }
        await publicarEventoChatWhatsApp({ type: 'edit', targetId, text: txt });
        mostrarToast('✏️ Mensagem editada!');
        return;
      }
      salvarPerfilChat();
      const prof = obterPerfilChat();
      const urgentChk = document.getElementById('chatUrgentChk');
      const isUrgent = !!urgentChk?.checked;
      const btn = document.getElementById('btnSendChat');
      if (btn) btn.disabled = true;
      const finalPayload = (chatReplyTarget || attObj)
        ? `::WA::${JSON.stringify({ text: txt, reply: chatReplyTarget || null, att: attObj || null })}`
        : txt;
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_chat_messages`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          }),
          body: JSON.stringify({
            room_id: cloudSyncCfg.roomId,
            sender_name: prof.name,
            sender_role: prof.role,
            message: finalPayload,
            is_urgent: isUrgent
          })
        });
        if (r.ok) {
          const created = await r.json();
          const row = Array.isArray(created) ? created[0] : created;
          if (row?.id) receberMensagemChatRealtime(row);
          if (inp) { inp.value = ''; inp.style.height = '36px'; }
          if (urgentChk) urgentChk.checked = false;
          cancelarModoReplyEditChat();
          document.getElementById('chatEmojiTray')?.classList.remove('open');
        } else {
          mostrarToast(`⚠️ Não foi possível enviar a mensagem (HTTP ${r.status}).`);
        }
      } catch (e) {
        mostrarToast('⚠️ Erro de conexão ao enviar mensagem no chat.');
      }
      if (btn) btn.disabled = false;
      inp?.focus();
    }

    // Sincronização em tempo real do PDF da Escala Anexado (smm_shared_docs)
    function aplicarPdfEscalaRemoto(doc, notificar = false) {
      if (!doc || !doc.data_base64 || !doc.file_name) return;
      if (sessionPdfEscala?.uploadedAt && doc.uploaded_at && sessionPdfEscala.uploadedAt === doc.uploaded_at) return;
      try {
        if (sessionPdfEscala?.url) URL.revokeObjectURL(sessionPdfEscala.url);
        const bin = atob(doc.data_base64);
        const rawBytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) rawBytes[i] = bin.charCodeAt(i);
        const blobUrl = URL.createObjectURL(new Blob([rawBytes], { type: doc.mime_type || 'application/pdf' }));
        sessionPdfEscala = {
          name: doc.file_name,
          url: blobUrl,
          rawBytes,
          uploadedBy: doc.uploaded_by || 'Equipe SMM',
          uploadedAt: doc.uploaded_at || new Date().toISOString()
        };
        renderizarPdfEscalaUnico();
        if (notificar) mostrarToast(`📎 Novo PDF da Escala recebido: "${doc.file_name}" (por ${sessionPdfEscala.uploadedBy})`);
        if ((!state?.schedule || state.schedule.length === 0) && window.__smmAutoExtractedPdfAt !== doc.uploaded_at && typeof extrairEscalaDoPdfAnexadoAtualSMM === 'function') {
          window.__smmAutoExtractedPdfAt = doc.uploaded_at;
          setTimeout(() => {
            if (typeof extrairEscalaDoPdfAnexadoAtualSMM === 'function') {
              extrairEscalaDoPdfAnexadoAtualSMM({ rawBytes, fileName: doc.file_name, autoFromCloud: true }).catch(() => {});
            }
          }, 400);
        }
      } catch (e) {}

      // Garante flush ao minimizar/sair e pull imediato ao retornar ao app no celular ou desktop
      if (!_smmSyncLifecycleBound && typeof document !== 'undefined' && typeof window !== 'undefined') {
        _smmSyncLifecycleBound = true;
        const puxarSeThrottled = () => {
          const agora = Date.now();
          if (agora - _smmLastFocusPullMs < 2500) return;
          _smmLastFocusPullMs = agora;
          if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
          if (typeof renovarTokenSupabaseAuthSePreciso === 'function') {
            renovarTokenSupabaseAuthSePreciso(false).then(() => {
              if (cloudSyncRealtimeClient) aplicarTokenRealtimeAuth(cloudSyncRealtimeClient);
            }).catch(() => {});
          }
          buscarEstadoDaNuvem(false);
        };
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) flushPushCloudSyncImediatoSMM();
          else puxarSeThrottled();
        });
        window.addEventListener('focus', puxarSeThrottled);
        window.addEventListener('online', () => {
          if (_smmPendingPushDirty) flushPushCloudSyncImediatoSMM();
          puxarSeThrottled();
        });
      }
    }

    if (typeof window !== 'undefined') {
      window.flushPushCloudSyncImediatoSMM = flushPushCloudSyncImediatoSMM;
      window.sincronizarChecklistAgoraSMM = sincronizarChecklistAgoraSMM;
    }

    async function enviarPdfEscalaParaNuvem(fileName, mimeType, dataBase64) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
      try {
        const docKey = `${cloudSyncCfg.roomId}:escala_pdf`;
        const uploader = obterPerfilChat().name || cloudSyncCfg.terminal || 'Equipe SMM';
        const nowIso = new Date().toISOString();
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?on_conflict=doc_key`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          }),
          body: JSON.stringify({
            doc_key: docKey,
            room_id: cloudSyncCfg.roomId,
            file_name: fileName,
            mime_type: mimeType || 'application/pdf',
            data_base64: dataBase64,
            uploaded_by: uploader,
            uploaded_at: nowIso
          })
        });
        if (r.ok) {
          if (sessionPdfEscala) sessionPdfEscala.uploadedAt = nowIso;
          mostrarToast(`☁️ PDF "${fileName}" sincronizado — já disponível em todos os PCs do serviço!`);
        } else {
          mostrarToast(`⚠️ PDF salvo localmente, mas houve erro ao sincronizar (HTTP ${r.status}).`);
        }
      } catch (e) {}

      // Garante flush ao minimizar/sair e pull imediato ao retornar ao app no celular ou desktop
      if (!_smmSyncLifecycleBound && typeof document !== 'undefined' && typeof window !== 'undefined') {
        _smmSyncLifecycleBound = true;
        const puxarSeThrottled = () => {
          const agora = Date.now();
          if (agora - _smmLastFocusPullMs < 2500) return;
          _smmLastFocusPullMs = agora;
          if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
          if (typeof renovarTokenSupabaseAuthSePreciso === 'function') {
            renovarTokenSupabaseAuthSePreciso(false).then(() => {
              if (cloudSyncRealtimeClient) aplicarTokenRealtimeAuth(cloudSyncRealtimeClient);
            }).catch(() => {});
          }
          buscarEstadoDaNuvem(false);
        };
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) flushPushCloudSyncImediatoSMM();
          else puxarSeThrottled();
        });
        window.addEventListener('focus', puxarSeThrottled);
        window.addEventListener('online', () => {
          if (_smmPendingPushDirty) flushPushCloudSyncImediatoSMM();
          puxarSeThrottled();
        });
      }
    }

    if (typeof window !== 'undefined') {
      window.flushPushCloudSyncImediatoSMM = flushPushCloudSyncImediatoSMM;
      window.sincronizarChecklistAgoraSMM = sincronizarChecklistAgoraSMM;
    }

    async function buscarPdfEscalaDaNuvem(notificar = false) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
      try {
        const docKey = `${cloudSyncCfg.roomId}:escala_pdf`;
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(docKey)}&select=doc_key,file_name,mime_type,data_base64,uploaded_by,uploaded_at`, {
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
        });
        if (!r.ok) return;
        const rows = await r.json();
        if (Array.isArray(rows) && rows[0]) aplicarPdfEscalaRemoto(rows[0], notificar);
      } catch (e) {}
    }

    function limparCachesExclusivosNavegador(zerarMemoria = false) {
      try {
        localStorage.removeItem(SECTION_CACHE_KEY);
        sessionStorage.removeItem(SECTION_CACHE_KEY);
        localStorage.removeItem('smm_adestramento_v1');
        sessionStorage.removeItem('smm_adestramento_v1');
        if (typeof ADEST_CACHE_KEY !== 'undefined') {
          localStorage.removeItem(ADEST_CACHE_KEY);
          sessionStorage.removeItem(ADEST_CACHE_KEY);
        }
        localStorage.removeItem('smm_last_audit_reviewer_v1');
        sessionStorage.removeItem('smm_last_audit_reviewer_v1');
        sessionStorage.removeItem(SMM_TRANSITION_BYPASS_KEY);
      } catch (e) {}
      if (zerarMemoria) {
        try {
          if (typeof resetarCacheShardsArquivosSMM === 'function') resetarCacheShardsArquivosSMM();
          sectionData = { pinHash: DEFAULT_SECTION_PIN_HASH, files: [], runs: [], runsHistoryLog: [], autoCompareMeta: { enabled: false, policyVersion: 2, lastDailyRunDate: '', lastRunAt: '', lastSummary: '', evaluatedFiles: {} }, sgqIdForceSystem: {}, filesSharded: false, fileShardYears: [], tasks: [], auditoriaIncorretos: [], manualSgq: { avisos: {}, meteoro: {} }, aprovacoesComando: [], licoesAprendidas: [], historicoRegras: [], pcFoldersRemoteLog: [], pcFoldersRemoteMeta: {}, clientStats: [], sgqLabelOverrides: {}, sgqIdConfig: {}, sgqIdTexts: {}, sgqIdOverrides: {}, sgqFeidConfig: {}, feidCatalogV55: null, cmdPresentationsV55: {}, cmdApresentacaoNotes: '', aiCfg: {}, updatedAt: '' };
          if (typeof adestLoadedFromCloud !== 'undefined') adestLoadedFromCloud = false;
          else if (typeof window !== 'undefined') window.adestLoadedFromCloud = false;
          if (typeof resetarBaseCacheSalaSMM === 'function') {
            resetarBaseCacheSalaSMM('smm-chm-adestramento');
            resetarBaseCacheSalaSMM('smm-chm-secao-comparacoes');
          }
          if (typeof adestData !== 'undefined' && adestData) {
            adestData.people = [];
            adestData.sheets = [];
            adestData.orders = [];
            adestData.sitrepDays = {};
          }
        } catch (e) {}
      }
    }

    const SMM_SAVED_LOGIN_CREDS_KEY = 'smm_saved_login_creds_v58';
    const SMM_DEVICE_LOGIN_KEY = 'smm_device_login_k_v58';

    function smmBytesToB64LoginV58(bytes) {
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin);
    }

    function smmB64ToBytesLoginV58(b64) {
      const bin = atob(String(b64 || ''));
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }

    async function obterOuCriarChaveDispositivoLoginV58() {
      const subtle = typeof crypto !== 'undefined' ? crypto.subtle : null;
      if (!subtle) return null;
      let rawB64 = '';
      try { rawB64 = localStorage.getItem(SMM_DEVICE_LOGIN_KEY) || ''; } catch (e) {}
      if (!rawB64) {
        const rnd = new Uint8Array(32);
        crypto.getRandomValues(rnd);
        rawB64 = smmBytesToB64LoginV58(rnd);
        try { localStorage.setItem(SMM_DEVICE_LOGIN_KEY, rawB64); } catch (e) {}
      }
      const keyBytes = smmB64ToBytesLoginV58(rawB64);
      return subtle.importKey('raw', keyBytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    }

    async function salvarCredenciaisLoginLocalV58(email, password) {
      const cleanEmail = String(email || '').trim();
      const rawPass = String(password || '');
      if (!cleanEmail || !rawPass) return false;
      const payloadStr = JSON.stringify({ email: cleanEmail, password: rawPass, savedAt: new Date().toISOString() });
      try {
        const key = await obterOuCriarChaveDispositivoLoginV58();
        if (key && typeof TextEncoder !== 'undefined') {
          const iv = new Uint8Array(12);
          crypto.getRandomValues(iv);
          const enc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(payloadStr));
          localStorage.setItem(SMM_SAVED_LOGIN_CREDS_KEY, JSON.stringify({
            v: 'aes-gcm-v1',
            email: cleanEmail,
            iv: smmBytesToB64LoginV58(iv),
            ct: smmBytesToB64LoginV58(new Uint8Array(enc))
          }));
          return true;
        }
      } catch (e) {}
      try {
        const bytes = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(payloadStr) : Uint8Array.from(Array.from(payloadStr).map(c => c.charCodeAt(0)));
        localStorage.setItem(SMM_SAVED_LOGIN_CREDS_KEY, JSON.stringify({
          v: 'local-b64-v1',
          email: cleanEmail,
          ct: smmBytesToB64LoginV58(bytes)
        }));
        return true;
      } catch (e) { return false; }
    }

    async function carregarCredenciaisLoginLocalV58() {
      let raw = '';
      try { raw = localStorage.getItem(SMM_SAVED_LOGIN_CREDS_KEY) || ''; } catch (e) {}
      if (!raw) return null;
      try {
        const box = JSON.parse(raw);
        if (!box || !box.ct) return null;
        if (box.v === 'aes-gcm-v1') {
          const key = await obterOuCriarChaveDispositivoLoginV58();
          if (!key) return null;
          const dec = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: smmB64ToBytesLoginV58(box.iv) }, key, smmB64ToBytesLoginV58(box.ct));
          const txt = new TextDecoder().decode(dec);
          const parsed = JSON.parse(txt);
          return parsed && parsed.email ? parsed : null;
        }
        if (box.v === 'local-b64-v1') {
          const bytes = smmB64ToBytesLoginV58(box.ct);
          const txt = typeof TextDecoder !== 'undefined' ? new TextDecoder().decode(bytes) : String.fromCharCode.apply(null, Array.from(bytes));
          const parsed = JSON.parse(txt);
          return parsed && parsed.email ? parsed : null;
        }
      } catch (e) {}
      return null;
    }

    function atualizarUiCredenciaisSalvasLoginV58(autoFill = false) {
      let hasMeta = null;
      try {
        const raw = localStorage.getItem(SMM_SAVED_LOGIN_CREDS_KEY);
        if (raw) hasMeta = JSON.parse(raw);
      } catch (e) {}
      const bar = document.getElementById('authSavedCredsBar');
      const useBtn = document.getElementById('btnUseSavedCreds');
      const saveChk = document.getElementById('authSaveCreds');
      if (bar) bar.style.display = hasMeta?.email ? 'flex' : 'none';
      if (useBtn && hasMeta?.email) useBtn.textContent = `🔑 Usar conta salva (${hasMeta.email})`;
      if (saveChk) {
        saveChk.dataset.autoClear = hasMeta?.email ? '1' : '0';
        if (autoFill && hasMeta?.email) saveChk.checked = true;
        else if (!hasMeta?.email && autoFill) saveChk.checked = false;
      }
      if (autoFill && hasMeta?.email) {
        return preencherCredenciaisSalvasLoginV58();
      }
      return Promise.resolve(false);
    }

    async function preencherCredenciaisSalvasLoginV58() {
      const creds = await carregarCredenciaisLoginLocalV58();
      if (!creds) return false;
      const emailEl = document.getElementById('authLoginEmail');
      const passEl = document.getElementById('authLoginPass');
      const saveChk = document.getElementById('authSaveCreds');
      if (emailEl) emailEl.value = creds.email || '';
      if (passEl) passEl.value = creds.password || '';
      if (saveChk) { saveChk.checked = true; saveChk.dataset.autoClear = '1'; }
      return true;
    }

    function esquecerCredenciaisSalvasLoginV58() {
      try {
        localStorage.removeItem(SMM_SAVED_LOGIN_CREDS_KEY);
        localStorage.removeItem(SMM_DEVICE_LOGIN_KEY);
      } catch (e) {}
      const bar = document.getElementById('authSavedCredsBar');
      const saveChk = document.getElementById('authSaveCreds');
      if (bar) bar.style.display = 'none';
      if (saveChk) { saveChk.checked = false; saveChk.dataset.autoClear = '0'; }
      mostrarToast('🧹 E-mail e senha salvos neste computador foram apagados.');
      return true;
    }

    function verificarBloqueioPinSecao() {
      cloudSyncCfg = carregarConfigCloudSync();
      // Blindagem v39.3: limpa quaisquer resíduos legados em localStorage / bypass de transição
      try {
        localStorage.removeItem(SECTION_CACHE_KEY);
        localStorage.removeItem('smm_adestramento_v1');
        localStorage.removeItem('smm_last_audit_reviewer_v1');
        sessionStorage.removeItem(SMM_TRANSITION_BYPASS_KEY);
      } catch (e) {}
      carregarSessaoSupabaseAuthLocal();
      if (smmAuthSession?.access_token) {
        renovarTokenSupabaseAuthSePreciso().then(async () => {
          if (!smmAuthSession?.access_token) return;
          const persist = Boolean(localStorage.getItem(SMM_AUTH_SESSION_KEY));
          // Hidrata userId e fullName caso a sessão salva seja anterior à v39.3
          if (!smmAuthSession.fullName || !smmAuthSession.userId) {
            try {
              const rUser = await fetch(`${cloudSyncCfg.url}/auth/v1/user`, {
                headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
              });
              if (rUser.ok) {
                const u = await rUser.json().catch(() => ({}));
                if (u?.id) smmAuthSession.userId = u.id;
                const fn = String(u?.user_metadata?.full_name || u?.user_metadata?.name || '').trim();
                if (fn) smmAuthSession.fullName = fn;
                if (u?.email) smmAuthSession.email = u.email;
                salvarSessaoSupabaseAuthLocal(smmAuthSession, persist);
                if (typeof atualizarPresencaTelaAtualSMM === 'function') atualizarPresencaTelaAtualSMM();
              }
            } catch (e) {}
          }
          const rpcSup = await chamarRpcSupabase('smm_is_supervisor', {});
          if (rpcSup.ok && typeof rpcSup.data === 'boolean') {
            smmAuthSession.isSupervisor = rpcSup.data;
            salvarSessaoSupabaseAuthLocal(smmAuthSession, persist);
            if (rpcSup.data) {
              sectionUnlocked = true;
              try { sessionStorage.setItem(SECTION_UNLOCKED_SESSION_KEY, '1'); } catch (e) {}
              atualizarBotaoSecaoUI();
              if (typeof renderizarBarraRevisorAuditoria === 'function') renderizarBarraRevisorAuditoria();
              if (typeof sincronizarRespostasPesquisaAtendimentoV53 === 'function') {
                setTimeout(() => sincronizarRespostasPesquisaAtendimentoV53(true).catch(() => {}), 3500);
                if (!window._smmPesqAutoSyncTimerV53) {
                  window._smmPesqAutoSyncTimerV53 = setInterval(() => {
                    if (!document.hidden && sectionUnlocked && typeof sincronizarRespostasPesquisaAtendimentoV53 === 'function') {
                      sincronizarRespostasPesquisaAtendimentoV53(true).catch(() => {});
                    }
                  }, 90000);
                }
              }
            }
          }
          if (typeof atualizarPresencaTelaAtualSMM === 'function') atualizarPresencaTelaAtualSMM();
          if (typeof precarregarDiretorioUsuariosPresencaSMM === 'function') precarregarDiretorioUsuariosPresencaSMM();
        });
        if (smmAuthSession.isSupervisor) {
          sectionUnlocked = true;
          try { sessionStorage.setItem(SECTION_UNLOCKED_SESSION_KEY, '1'); } catch (e) {}
          atualizarBotaoSecaoUI();
        }
        return false;
      }
      document.getElementById('pinLockOverlay').classList.add('open');
      atualizarUiCredenciaisSalvasLoginV58(true);
      setTimeout(() => document.getElementById('authLoginEmail')?.focus(), 80);
      return true;
    }

    async function entrarComSupabaseAuth() {
      const email = (document.getElementById('authLoginEmail')?.value || '').trim();
      const password = document.getElementById('authLoginPass')?.value || '';
      const keep = Boolean(document.getElementById('authKeepLogged')?.checked);
      const saveCreds = Boolean(document.getElementById('authSaveCreds')?.checked);
      const errEl = document.getElementById('pinLockErr');
      const noticeEl = document.getElementById('pinLockNotice');
      if (noticeEl) { noticeEl.textContent = ''; noticeEl.style.display = 'none'; }
      if (!email || !password) {
        if (errEl) errEl.textContent = 'Informe o e-mail e a senha cadastrados no Supabase Auth.';
        return;
      }
      cloudSyncCfg = carregarConfigCloudSync();
      const btn = document.getElementById('btnAuthLoginSubmit');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Autenticando no servidor...'; }
      if (errEl) errEl.textContent = '';
      try {
        const r = await fetch(`${cloudSyncCfg.url}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: { 'apikey': cloudSyncCfg.anonKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.access_token) {
          if (errEl) errEl.textContent = j.error_description || j.msg || 'E-mail ou senha incorretos.';
          return;
        }
        let isSup = ehEmailSupervisorAuth(j.user?.email || email, j.user?.app_metadata);
        salvarSessaoSupabaseAuthLocal({
          access_token: j.access_token,
          refresh_token: j.refresh_token || '',
          expires_at: Date.now() + (Number(j.expires_in || 3600) * 1000),
          userId: j.user?.id || '',
          fullName: String(j.user?.user_metadata?.full_name || j.user?.user_metadata?.name || '').trim(),
          email: j.user?.email || email,
          isSupervisor: isSup
        }, keep);
        if (saveCreds) {
          await salvarCredenciaisLoginLocalV58(email, password);
        } else {
          try {
            const rawSaved = localStorage.getItem(SMM_SAVED_LOGIN_CREDS_KEY);
            const savedMeta = rawSaved ? JSON.parse(rawSaved) : null;
            if (savedMeta?.email && String(savedMeta.email).toLowerCase() === email.toLowerCase()) {
              esquecerCredenciaisSalvasLoginV58();
            }
          } catch (e) {}
        }
        // Consulta também o servidor (RPC smm_is_supervisor) para reconhecer qualquer e-mail promovido no SQL!
        const rpcSup = await chamarRpcSupabase('smm_is_supervisor', {});
        if (rpcSup.ok && typeof rpcSup.data === 'boolean') {
          isSup = rpcSup.data;
          smmAuthSession.isSupervisor = isSup;
          salvarSessaoSupabaseAuthLocal(smmAuthSession, keep);
        }
        try { sessionStorage.removeItem(SMM_TRANSITION_BYPASS_KEY); } catch (e) {}
        _smmSessionExpiredNotified = false;
        _smmRefreshCooldownUntil = 0;
        _smmLastRefreshOkAt = Date.now();
        if (typeof window !== 'undefined') {
          window.__smmSectionCloudState = 'idle';
          window.__smmSectionCloudError = '';
        }
        if (isSup) {
          sectionUnlocked = true;
          try { sessionStorage.setItem(SECTION_UNLOCKED_SESSION_KEY, '1'); } catch (e) {}
        } else {
          sectionUnlocked = false;
          try { sessionStorage.removeItem(SECTION_UNLOCKED_SESSION_KEY); } catch (e) {}
          limparCachesExclusivosNavegador(true);
        }
        const passEl = document.getElementById('authLoginPass');
        if (passEl) passEl.value = '';
        if (noticeEl) { noticeEl.textContent = ''; noticeEl.style.display = 'none'; }
        atualizarBotaoSecaoUI();
        document.getElementById('pinLockOverlay')?.classList.remove('open');
        if (typeof atualizarVisibilidadeMonitorPorSessaoV50 === 'function') atualizarVisibilidadeMonitorPorSessaoV50();
        if (typeof sincronizarEstadoNavV51 === 'function') sincronizarEstadoNavV51();
        if (typeof renderizarMaisMobileV51 === 'function') renderizarMaisMobileV51();
        mostrarToast(isSup ? `🔐 Bem-vindo, Supervisor (${email})! Área Exclusiva liberada.` : `🔓 Acesso liberado (${email}) — Equipe de Serviço SMM!`);
        resetarEstadoSyncSalaComumSMM();
        iniciarMotorCloudSync(false);
        if (isSup && typeof sincronizarRespostasPesquisaAtendimentoV53 === 'function') {
          setTimeout(() => sincronizarRespostasPesquisaAtendimentoV53(true).catch(() => {}), 3500);
          if (!window._smmPesqAutoSyncTimerV53) {
            window._smmPesqAutoSyncTimerV53 = setInterval(() => {
              if (!document.hidden && sectionUnlocked && typeof sincronizarRespostasPesquisaAtendimentoV53 === 'function') {
                sincronizarRespostasPesquisaAtendimentoV53(true).catch(() => {});
              }
            }, 90000);
          }
        }
        if (typeof atualizarPresencaTelaAtualSMM === 'function') atualizarPresencaTelaAtualSMM();
        if (typeof precarregarDiretorioUsuariosPresencaSMM === 'function') precarregarDiretorioUsuariosPresencaSMM();
        if (typeof iniciarPresencaERealtimeCollabSMM === 'function') iniciarPresencaERealtimeCollabSMM();
      } catch (e) {
        if (errEl) errEl.textContent = 'Falha de conexão com o servidor de autenticação.';
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '🔐 Entrar com Segurança'; }
      }
    }

    async function entrarModoTransicaoSemRls() {
      const errEl = document.getElementById('pinLockErr');
      if (errEl) errEl.textContent = '🛡️ O modo transição foi removido por segurança (v39.3). Faça login com seu e-mail e senha cadastrados.';
      mostrarToast('🛡️ Acesso exige autenticação individual via Supabase Auth.');
    }

    async function sairContaSupabaseAuth(opts = {}) {
      const sessAtiva = (smmAuthSession && smmAuthSession.access_token) ? smmAuthSession : null;
      const contaDesc = sessAtiva
        ? `${sessAtiva.fullName ? `${sessAtiva.fullName} (` : ''}${sessAtiva.email || 'conta atual'}${sessAtiva.fullName ? ')' : ''} — ${sessAtiva.isSupervisor ? 'Supervisor CH-12.2' : 'Equipe de Serviço SMM'}`
        : 'sessão atual';

      if (!opts?.skipConfirm && typeof confirm === 'function') {
        const confirmado = confirm(
          `Sair / Trocar Conta?\n\n` +
          `Conta conectada: ${contaDesc}\n\n` +
          `Isso encerrará a sessão atual, bloqueará Área da Seção, Chave Mestra, Modo Admin e Fichas dos Oficiais, e abrirá a tela de login para entrar com outra conta.`
        );
        if (!confirmado) return false;
      }

      if (typeof flushPushCloudSyncImediatoSMM === 'function') {
        try { flushPushCloudSyncImediatoSMM(); } catch (e) {}
      }

      if (sessAtiva?.access_token && cloudSyncCfg?.url && cloudSyncCfg?.anonKey) {
        const baseUrl = String(cloudSyncCfg.url).replace(/\/+$/, '');
        const ac = typeof AbortController === 'function' ? new AbortController() : null;
        const timer = ac ? setTimeout(() => { try { ac.abort(); } catch (e) {} }, 2500) : null;
        try {
          const r = await fetch(`${baseUrl}/auth/v1/logout`, {
            method: 'POST',
            headers: {
              'apikey': cloudSyncCfg.anonKey,
              'Authorization': `Bearer ${sessAtiva.access_token}`,
              'Content-Type': 'application/json'
            },
            signal: ac ? ac.signal : undefined
          });
          if (r && typeof r.text === 'function') await r.text().catch(() => '');
        } catch (e) {
        } finally {
          if (timer) clearTimeout(timer);
        }
      }

      salvarSessaoSupabaseAuthLocal(null);
      resetarEstadoSyncSalaComumSMM();
      sectionUnlocked = false;
      try { sessionStorage.removeItem(SECTION_UNLOCKED_SESSION_KEY); } catch (e) {}
      try { sessionStorage.removeItem(SMM_TRANSITION_BYPASS_KEY); } catch (e) {}
      if (typeof bloquearSessaoMestreV57 === 'function') bloquearSessaoMestreV57(true);
      if (typeof sairModoAdminV45 === 'function') sairModoAdminV45(true);
      if (typeof bloquearDelegacaoSupV57 === 'function') bloquearDelegacaoSupV57();
      if (typeof auditReviewerSession !== 'undefined') {
        auditReviewerSession = { ativo: false, nome: '', drafts: {} };
      }
      limparCachesExclusivosNavegador(true);
      if (typeof bloquearSenhaOficiaisSecao === 'function') bloquearSenhaOficiaisSecao(true);
      if (typeof bloquearSessaoOficiais === 'function') bloquearSessaoOficiais();
      if (typeof encerrarPresencaOnlineSMM === 'function') encerrarPresencaOnlineSMM();
      pararMotorCloudSync();
      try { cloudSyncRealtimeClient?.realtime?.disconnect?.(); } catch (e) {}
      cloudSyncRealtimeClient = null;
      if (typeof window !== 'undefined') {
        if (window._smmPesqAutoSyncTimerV53) {
          clearInterval(window._smmPesqAutoSyncTimerV53);
          window._smmPesqAutoSyncTimerV53 = null;
        }
        window.__smmSectionCloudLoaded = false;
      }

      if (typeof fecharMenuMaisDesktopV51 === 'function') fecharMenuMaisDesktopV51();
      if (typeof fecharDropdownPresencaOnline === 'function') fecharDropdownPresencaOnline(true);

      const modalsToClose = [
        'sectionWorkspaceBackdrop', 'configBackdrop', 'secSettingsModalV47',
        'smmCentralSenhasBackdropV57', 'secFichaBackdrop', 'adestPersonBackdrop',
        'secOfficerPinBackdrop', 'secUserPwdBackdrop', 'secCursosBackdrop',
        'secCustomFieldsBackdrop', 'secCryptoSetupBackdrop', 'smmAdminModalV45',
        'smmDelegacaoSupBackdropV46', 'smmAgendaBackdropV46', 'chatDrawerBackdrop',
        'smmMeteoroContingenciaBackdrop', 'sectionLoginBackdrop'
      ];
      modalsToClose.forEach(id => {
        if (typeof fecharModal === 'function') fecharModal(id);
        else document.getElementById(id)?.classList.remove('open');
      });
      if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
        document.querySelectorAll('.modal-backdrop.open').forEach(el => el.classList.remove('open'));
      }

      if (typeof trocarAbaPrincipal === 'function') trocarAbaPrincipal('checklist', true);
      if (typeof definirAbaMobileV51 === 'function' && typeof window !== 'undefined' && window.innerWidth <= 768) {
        definirAbaMobileV51('hoje', 'agora');
      }

      atualizarBotaoSecaoUI();
      if (typeof atualizarVisibilidadeMonitorPorSessaoV50 === 'function') atualizarVisibilidadeMonitorPorSessaoV50();
      if (typeof sincronizarEstadoNavV51 === 'function') sincronizarEstadoNavV51();
      if (typeof renderizarMaisMobileV51 === 'function') renderizarMaisMobileV51();

      const emailEl = document.getElementById('authLoginEmail');
      const passEl = document.getElementById('authLoginPass');
      const errEl = document.getElementById('pinLockErr');
      const noticeEl = document.getElementById('pinLockNotice');
      if (emailEl) emailEl.value = '';
      if (passEl) passEl.value = '';
      if (errEl) errEl.textContent = '';
      atualizarUiCredenciaisSalvasLoginV58(false);
      if (noticeEl) {
        noticeEl.textContent = '✅ Sessão encerrada. Informe o e-mail e a senha da nova conta.';
        noticeEl.style.display = 'block';
      }
      document.getElementById('pinLockOverlay')?.classList.add('open');
      setTimeout(() => document.getElementById('authLoginEmail')?.focus?.(), 80);
      mostrarToast('🚪 Sessão encerrada com segurança (Chave Mestra, Admin e Seção bloqueados).');
      return true;
    }

    function validarPinSecao() {
      entrarComSupabaseAuth();
    }

    function aplicarBrasaoOficialCH122() {
      if (typeof BRASAO_CH122_DATA_URL !== 'string' || !BRASAO_CH122_DATA_URL) return;
      document.querySelectorAll('.crest-ch122-img').forEach(img => {
        if (!img.getAttribute('src')) img.src = BRASAO_CH122_DATA_URL;
      });
    }

    let smmIntroTimer = null;
    let smmIntroHideTimer = null;
    function fecharVinhetaSMM() {
      if (typeof document !== 'undefined') document.documentElement.classList.remove('smm-boot-intro');
      if (typeof window !== 'undefined') window.__smmIntroSkippedByUser = true;
      const ov = document.getElementById('smmIntroOverlay');
      if (smmIntroTimer) { clearTimeout(smmIntroTimer); smmIntroTimer = null; }
      if (!ov) return;
      if (!ov.classList.contains('open')) {
        ov.classList.remove('is-visible', 'is-hiding');
        ov.style.display = 'none';
        if (smmIntroHideTimer) { clearTimeout(smmIntroHideTimer); smmIntroHideTimer = null; }
        smmIntroHideTimer = setTimeout(() => {
          ov.style.display = '';
          smmIntroHideTimer = null;
        }, 50);
        return;
      }
      ov.classList.remove('is-visible');
      ov.classList.add('is-hiding');
      if (smmIntroHideTimer) clearTimeout(smmIntroHideTimer);
      smmIntroHideTimer = setTimeout(() => {
        ov.classList.remove('open', 'is-hiding');
        ov.style.display = '';
        smmIntroHideTimer = null;
      }, 650);
    }

    function reproduzirVinhetaSMM(autoPlay = false) {
      const ov = document.getElementById('smmIntroOverlay');
      if (!ov) {
        if (typeof document !== 'undefined') document.documentElement.classList.remove('smm-boot-intro');
        return;
      }
      if (autoPlay && typeof window !== 'undefined' && window.__smmIntroSkippedByUser) {
        if (typeof document !== 'undefined') document.documentElement.classList.remove('smm-boot-intro');
        ov.classList.remove('open', 'is-visible', 'is-hiding');
        ov.style.display = '';
        return;
      }
      if (!autoPlay && typeof window !== 'undefined') {
        window.__smmIntroSkippedByUser = false;
      }
      ov.style.display = '';
      aplicarBrasaoOficialCH122();
      if (smmIntroTimer) { clearTimeout(smmIntroTimer); smmIntroTimer = null; }
      if (smmIntroHideTimer) { clearTimeout(smmIntroHideTimer); smmIntroHideTimer = null; }
      // Reinicia animações CSS (brasão, barra, títulos) ao clicar no botão 🎬
      const bar = ov.querySelector('.smm-intro-progress-bar');
      const stage = ov.querySelector('.smm-intro-stage');
      ov.classList.remove('is-visible', 'is-hiding');
      ov.classList.add('open');
      if (stage) void stage.offsetWidth;
      if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
      requestAnimationFrame(() => {
        ov.classList.add('is-visible');
        if (typeof document !== 'undefined') document.documentElement.classList.remove('smm-boot-intro');
      });
      smmIntroTimer = setTimeout(() => fecharVinhetaSMM(), autoPlay ? 7200 : 7500);
    }

    if (typeof document !== 'undefined' && !globalThis.__smmIntroKeyListenerBoundV57) {
      globalThis.__smmIntroKeyListenerBoundV57 = true;
      document.addEventListener('keydown', (ev) => {
        const k = ev?.key;
        if (k !== 'Escape' && k !== 'Enter' && k !== ' ') return;
        const ov = document.getElementById('smmIntroOverlay');
        const vis = document.documentElement.classList.contains('smm-boot-intro') ||
          (ov && ov.classList.contains('open') && !ov.classList.contains('is-hiding'));
        if (vis) {
          ev.preventDefault();
          fecharVinhetaSMM();
        }
      });
    }

    function iniciarAplicacao() {
      if (typeof carregarConfigCloudSync === 'function') {
        cloudSyncCfg = carregarConfigCloudSync();
      }
      const qs = new URLSearchParams(window.location.search);
      const adestToken = qs.get('adestramento');
      if (adestToken && typeof iniciarModoPapeletaPublica === 'function') {
        if (typeof document !== 'undefined') document.documentElement.classList.remove('smm-boot-intro');
        aplicarBrasaoOficialCH122();
        iniciarModoPapeletaPublica(adestToken);
        return;
      }
      const fichaToken = qs.get('ficha');
      if (fichaToken && typeof iniciarModoFichaPublica === 'function') {
        if (typeof document !== 'undefined') document.documentElement.classList.remove('smm-boot-intro');
        aplicarBrasaoOficialCH122();
        iniciarModoFichaPublica(fichaToken);
        return;
      }
      if ((qs.get('cadastro') || qs.get('portal')) && typeof iniciarModoPortalGeralPublico === 'function') {
        if (typeof document !== 'undefined') document.documentElement.classList.remove('smm-boot-intro');
        aplicarBrasaoOficialCH122();
        iniciarModoPortalGeralPublico();
        return;
      }
      if (qs.get('sitrep') && typeof iniciarModoSitrepPublico === 'function') {
        if (typeof document !== 'undefined') document.documentElement.classList.remove('smm-boot-intro');
        aplicarBrasaoOficialCH122();
        iniciarModoSitrepPublico();
        return;
      }
      if ((qs.get('pesquisa') || qs.has('pesquisa')) && typeof iniciarModoPesquisaPublicaV53 === 'function') {
        if (typeof document !== 'undefined') document.documentElement.classList.remove('smm-boot-intro');
        aplicarBrasaoOficialCH122();
        iniciarModoPesquisaPublicaV53(qs.get('t') || qs.get('token') || '', qs.get('link') || qs.get('nome') || qs.get('slug') || qs.get('pesquisa') || '');
        return;
      }
      aplicarBrasaoOficialCH122();
      reproduzirVinhetaSMM(true);
      carregarEstado();
      popularSelectsBandeira();
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.getVoices();
          window.speechSynthesis.onvoiceschanged = () => { try { popularSeletorVozBriefing(); } catch (e) {} };
        } catch (e) {}
      }
      const snEl = document.getElementById('serviceNotes');
      if (snEl) {
        snEl.addEventListener('input', e => {
          state.serviceNotes = e.target.value; state.passagem.obsDia = e.target.value; salvarEstado();
          const o = document.getElementById('psObsDiaInput'); if (o && document.activeElement !== o) o.value = e.target.value;
          if (typeof sincronizarCampoFNaFolhaA4SMM === 'function') sincronizarCampoFNaFolhaA4SMM();
        });
      }
      document.addEventListener('keydown', e => {
        if (e.altKey && e.key === 'ArrowLeft') {
          if (typeof navegarVoltarHistorico === 'function' && smmNavHistory.length) {
            e.preventDefault();
            navegarVoltarHistorico();
          }
          return;
        }
        if (e.key === 'Escape') {
          fecharVinhetaSMM();
          fecharBriefingTurno();
          fecharChatEquipe();
          ['startShiftBackdrop', 'bpmeBackdrop', 'bizuBackdrop', 'configBackdrop', 'newTaskBackdrop', 'reportBackdrop', 'cnpaModalBackdrop', 'cnpaArchiveBackdrop', 'meteoSupportBackdrop', 'cloudSyncBackdrop', 'delayReasonBackdrop', 'inlineInputBackdrop', 'confirmModalBackdrop', 'confirmUploadDestBackdrop', 'handoverSummaryBackdrop', 'historyModalBackdrop', 'serviceUploadBackdrop', 'sectionLoginBackdrop', 'sectionWorkspaceBackdrop', 'muralBackdrop', 'adestPersonBackdrop', 'adestReviewBackdrop', 'adestOsBackdrop', 'smmTrashBackdrop', 'meteoDangerBackdrop', 'sgqLabelEditBackdrop', 'cnpaImportHistBackdrop', 'secCryptoSetupBackdrop', 'secOfficerPinBackdrop', 'secCustomFieldsBackdrop', 'smmPhotoCropBackdrop', 'sitrepAlertBackdrop', 'secUserPwdBackdrop'].forEach(fecharModal);
          if (typeof cancelarConfirmacaoUpload === 'function' && pendingUploadBatch) cancelarConfirmacaoUpload();
          fecharModalPdf();
        }
      });
      if (sessionStorage.getItem(SECTION_UNLOCKED_SESSION_KEY) === '1') {
        sectionUnlocked = true;
      }
      atualizarBotaoSecaoUI();
      atualizarRelogios();
      atualizarStatusAudioUI();
      _smmSystemMutating = true;
      try {
        verificarViradaDeDataAutomatica(true);
        verificarLdmAutomatico(new Date(), false);
        verificarBpmeAguardando();
      } finally {
        _smmSystemMutating = false;
      }
      atualizarBadgeAnexosServico();
      renderizarTudo();
      _smmSystemMutating = true;
      try { salvarDiaNoHistorico(false); } finally { _smmSystemMutating = false; }
      if (typeof inicializarPastasLocaisPC === 'function') inicializarPastasLocaisPC();
      if (typeof inicializarModoGuiaSMM === 'function') inicializarModoGuiaSMM();
      if (typeof atualizarBadgeLixeiraSMM === 'function') atualizarBadgeLixeiraSMM();
      if (typeof iniciarMonitoramentoMeteoPerigo === 'function') iniciarMonitoramentoMeteoPerigo();
      if (typeof iniciarAgendadorSitrep0930 === 'function') iniciarAgendadorSitrep0930();
      const bloqueadoPorPin = verificarBloqueioPinSecao();
      if (!bloqueadoPorPin) iniciarMotorCloudSync(false);

      // Previsão automática dos Sinais de Bandeira rodando silenciosamente em segundo plano para o dia seguinte
      if (state.flags.autoFetchedFor !== state.flags.date) {
        puxarPrevisaoBandeiras(true);
      }

      setInterval(atualizarRelogios, 1000);
      setInterval(() => {
        verificarViradaDeDataAutomatica(false);
        verificarAlertasAgendados();
        verificarBpmeAguardando();
        if (typeof verificarAgendamentoPastasPC === 'function') verificarAgendamentoPastasPC();
        const curMin = Math.floor(Date.now() / 60000);
        if (curMin !== _lastUiTickMinute) {
          _lastUiTickMinute = curMin;
          if (document.getElementById('viewChecklist')?.classList.contains('active')) {
            if (typeof renderizarBannerAlertasValidade === 'function') renderizarBannerAlertasValidade();
            if (typeof renderizarBannerMuralChecklist === 'function') renderizarBannerMuralChecklist();
            renderizarFainasProgramadas();
          }
          atualizarContadoresTopo();
        }
      }, 30000);
    }

    /* =========================================================================
       19. ÁREA EXCLUSIVA DA SEÇÃO + ENVIO DE ANEXOS + MOTOR DE COMPARAÇÃO WEB
       ========================================================================= */
    const SECTION_UNLOCKED_SESSION_KEY = 'smm_section_unlocked_session_v1';
    let sectionUnlocked = false;
    let pendingUploadBatch = null;
    let sectionData = carregarDadosSecaoLocal();
    let currentAvisosRun = null;
    let currentMeteoroRun = null;
    if (typeof window !== 'undefined') {
      const _bSec02 = typeof window._smmBridgeLexicalGlobal === 'function'
        ? window._smmBridgeLexicalGlobal
        : (name, getFn, setFn) => {
            try {
              const desc = Object.getOwnPropertyDescriptor(window, name);
              if (desc && desc.configurable === false) return;
              if (Object.prototype.hasOwnProperty.call(window, name) && !desc?.get && window[name] !== undefined && getFn() == null && typeof setFn === 'function') setFn(window[name]);
              const pd = { get: getFn, configurable: true, enumerable: true };
              if (typeof setFn === 'function') pd.set = setFn;
              Object.defineProperty(window, name, pd);
            } catch (_) {}
          };
      _bSec02('sectionUnlocked', () => sectionUnlocked, (v) => { sectionUnlocked = Boolean(v); });
      _bSec02('sectionData', () => sectionData, (v) => { sectionData = v; });
      _bSec02('currentAvisosRun', () => currentAvisosRun, (v) => { currentAvisosRun = v; });
      _bSec02('currentMeteoroRun', () => currentMeteoroRun, (v) => { currentMeteoroRun = v; });
    }

    // SHA-256 puro em JS (funciona em HTTP e HTTPS sem depender de crypto.subtle)
    function sha256Hex(ascii) {
      function rightRotate(v, amt) { return (v >>> amt) | (v << (32 - amt)); }
      const mathPow = Math.pow, maxWord = mathPow(2, 32);
      const bytes = Array.from(new TextEncoder().encode(String(ascii ?? '')));
      let i, j, result = '';
      const words = [], asciiBitLength = bytes.length * 8;
      let hash = [], k = [], primeCounter = 0;
      const isComposite = {};
      for (let candidate = 2; primeCounter < 64; candidate++) {
        if (!isComposite[candidate]) {
          for (i = 0; i < 313; i += candidate) isComposite[i] = candidate;
          hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
          k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
        }
      }
      bytes.push(0x80);
      while (bytes.length % 64 - 56) bytes.push(0);
      for (i = 0; i < bytes.length; i++) {
        j = bytes[i];
        words[i >> 2] |= j << ((3 - i) % 4) * 8;
      }
      words[words.length] = ((asciiBitLength / maxWord) | 0);
      words[words.length] = (asciiBitLength | 0);
      for (j = 0; j < words.length;) {
        const w = words.slice(j, j += 16), oldHash = hash.slice(0, 8);
        hash = hash.slice(0, 8);
        for (i = 0; i < 64; i++) {
          const w15 = w[i - 15], w2 = w[i - 2];
          const a = hash[0], e = hash[4];
          const temp1 = hash[7]
            + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
            + ((e & hash[5]) ^ ((~e) & hash[6]))
            + k[i]
            + (w[i] = (i < 16) ? (w[i] | 0) : (
              w[i - 16]
              + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
              + w[i - 7]
              + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
            ) | 0);
          const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
            + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
          hash = [(temp1 + temp2) | 0].concat(hash);
          hash[4] = (hash[4] + temp1) | 0;
        }
        for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
      }
      for (i = 0; i < 8; i++) {
        for (j = 3; j + 1; j--) {
          const b = (hash[i] >> (j * 8)) & 255;
          result += ((b < 16) ? '0' : '') + b.toString(16);
        }
      }
      return result;
    }

    function normalizarManualSgqObj(obj) {
      const o = (obj && typeof obj === 'object') ? obj : {};
      return {
        avisos: (o.avisos && typeof o.avisos === 'object' && !Array.isArray(o.avisos)) ? { ...o.avisos } : {},
        meteoro: (o.meteoro && typeof o.meteoro === 'object' && !Array.isArray(o.meteoro)) ? { ...o.meteoro } : {}
      };
    }

    function _sanitizarCh11CfgPublicaSMM(raw) {
      if (!raw || typeof raw !== 'object') return null;
      if (typeof sanitizarConfigApiCh11PublicaV52 === 'function') return sanitizarConfigApiCh11PublicaV52(raw);
      const { apiKey: _discard, ...rest } = raw;
      return {
        enabled: Boolean(rest.enabled && rest.baseUrl),
        baseUrl: String(rest.baseUrl || '').trim().replace(/\/+$/, ''),
        authHeader: String(rest.authHeader ?? 'Authorization').trim(),
        authPrefix: rest.authPrefix != null ? String(rest.authPrefix) : 'Bearer ',
        paramToken: String(rest.paramToken || '').trim(),
        adjust10m: Boolean(rest.adjust10m),
        useWorkerProxy: true,
        updatedAt: String(rest.updatedAt || '')
      };
    }

    function carregarDadosSecaoLocal() {
      try {
        // Blindagem v39.3: nunca persistir dados da Área Exclusiva em localStorage
        localStorage.removeItem(SECTION_CACHE_KEY);
        const sessAtiva = Boolean(smmAuthSession?.isSupervisor) || sessionStorage.getItem(SECTION_UNLOCKED_SESSION_KEY) === '1';
        const raw = sessAtiva ? sessionStorage.getItem(SECTION_CACHE_KEY) : null;
        if (raw) {
          const p = JSON.parse(raw);
          if (p && typeof p === 'object') {
            return {
              pinHash: (!p.pinHash || LEGACY_SECTION_PIN_HASHES.has(p.pinHash)) ? DEFAULT_SECTION_PIN_HASH : p.pinHash,
              files: Array.isArray(p.files) ? p.files : [],
              runs: Array.isArray(p.runs) ? p.runs : [],
              runsHistoryLog: Array.isArray(p.runsHistoryLog) ? p.runsHistoryLog : [],
              autoCompareMeta: (() => {
                const rawMeta = (p.autoCompareMeta && typeof p.autoCompareMeta === 'object') ? p.autoCompareMeta : {};
                const migrated = Number(rawMeta.policyVersion || 0) >= 2;
                return { enabled: false, policyVersion: 2, lastDailyRunDate: '', lastRunAt: '', lastSummary: '', evaluatedFiles: {}, ...rawMeta, enabled: migrated ? (rawMeta.enabled === true) : false, policyVersion: 2 };
              })(),
              previsorAliases: (p.previsorAliases && typeof p.previsorAliases === 'object') ? p.previsorAliases : {},
              detalhesParsedByPeriod: (p.detalhesParsedByPeriod && typeof p.detalhesParsedByPeriod === 'object') ? p.detalhesParsedByPeriod : {},
              sgqIdForceSystem: (p.sgqIdForceSystem && typeof p.sgqIdForceSystem === 'object') ? p.sgqIdForceSystem : {},
              filesSharded: Boolean(p.filesSharded),
              fileShardYears: Array.isArray(p.fileShardYears) ? p.fileShardYears : [],
              tasks: Array.isArray(p.tasks) ? p.tasks : [],
              auditoriaIncorretos: Array.isArray(p.auditoriaIncorretos) ? p.auditoriaIncorretos : [],
              manualSgq: normalizarManualSgqObj(p.manualSgq),
              aprovacoesComando: Array.isArray(p.aprovacoesComando) ? p.aprovacoesComando : [],
              encarregadoDelegation: (p.encarregadoDelegation && typeof p.encarregadoDelegation === 'object') ? p.encarregadoDelegation : { delegates: [], allowSupervisorDispatch: false, updatedAt: '' },
              atendSlaDiasUteis: Number.isFinite(Number(p.atendSlaDiasUteis)) ? Number(p.atendSlaDiasUteis) : 2,
              atendEmailTemplate: (p.atendEmailTemplate && typeof p.atendEmailTemplate === 'object') ? p.atendEmailTemplate : null,
              surveyConfig: (p.surveyConfig && typeof p.surveyConfig === 'object') ? p.surveyConfig : null,
              surveyImportedIds: Array.isArray(p.surveyImportedIds) ? p.surveyImportedIds : [],
              customPublicBaseUrl: typeof p.customPublicBaseUrl === 'string' ? p.customPublicBaseUrl : '',
              maskPersonalTokenUrl: Boolean(p.maskPersonalTokenUrl),
              licoesAprendidas: Array.isArray(p.licoesAprendidas) ? p.licoesAprendidas : [],
              historicoRegras: Array.isArray(p.historicoRegras) ? p.historicoRegras : [],
              pcFoldersRemoteLog: Array.isArray(p.pcFoldersRemoteLog) ? p.pcFoldersRemoteLog : [],
              pcFoldersRemoteMeta: (p.pcFoldersRemoteMeta && typeof p.pcFoldersRemoteMeta === 'object') ? p.pcFoldersRemoteMeta : {},
              clientStats: Array.isArray(p.clientStats) ? p.clientStats : [],
              sgqLabelOverrides: (p.sgqLabelOverrides && typeof p.sgqLabelOverrides === 'object') ? p.sgqLabelOverrides : {},
              sgqIdConfig: (p.sgqIdConfig && typeof p.sgqIdConfig === 'object') ? p.sgqIdConfig : {},
              sgqIdTexts: (p.sgqIdTexts && typeof p.sgqIdTexts === 'object') ? p.sgqIdTexts : {},
              sgqIdOverrides: (p.sgqIdOverrides && typeof p.sgqIdOverrides === 'object') ? p.sgqIdOverrides : {},
              sgqFeidConfig: (p.sgqFeidConfig && typeof p.sgqFeidConfig === 'object') ? p.sgqFeidConfig : {},
              feidCatalogV55: (p.feidCatalogV55 && typeof p.feidCatalogV55 === 'object') ? p.feidCatalogV55 : null,
              cmdPresentationsV55: (p.cmdPresentationsV55 && typeof p.cmdPresentationsV55 === 'object') ? p.cmdPresentationsV55 : {},
              verifiedAlertsV50: (p.verifiedAlertsV50 && typeof p.verifiedAlertsV50 === 'object') ? p.verifiedAlertsV50 : {},
              cmdApresentacaoNotes: typeof p.cmdApresentacaoNotes === 'string' ? p.cmdApresentacaoNotes : '',
              aiCfg: (p.aiCfg && typeof p.aiCfg === 'object') ? p.aiCfg : {},
              driveBridgeCfg: (p.driveBridgeCfg && typeof p.driveBridgeCfg === 'object') ? p.driveBridgeCfg : null,
              ch11ApiCfg: _sanitizarCh11CfgPublicaSMM(p.ch11ApiCfg),
              updatedAt: p.updatedAt || ''
            };
          }
        }
      } catch (e) {}
      return { pinHash: DEFAULT_SECTION_PIN_HASH, files: [], runs: [], runsHistoryLog: [], autoCompareMeta: { enabled: false, policyVersion: 2, lastDailyRunDate: '', lastRunAt: '', lastSummary: '', evaluatedFiles: {} }, previsorAliases: {}, detalhesParsedByPeriod: {}, sgqIdForceSystem: {}, filesSharded: false, fileShardYears: [], tasks: [], auditoriaIncorretos: [], manualSgq: { avisos: {}, meteoro: {} }, aprovacoesComando: [], licoesAprendidas: [], historicoRegras: [], pcFoldersRemoteLog: [], pcFoldersRemoteMeta: {}, clientStats: [], sgqLabelOverrides: {}, sgqIdConfig: {}, sgqIdTexts: {}, sgqIdOverrides: {}, sgqFeidConfig: {}, feidCatalogV55: null, cmdPresentationsV55: {}, verifiedAlertsV50: {}, cmdApresentacaoNotes: '', aiCfg: {}, driveBridgeCfg: null, ch11ApiCfg: null, updatedAt: '' };
    }

    let _smmIdbSecSaveTimer = null;

    function salvarDadosSecaoLocal() {
      try { localStorage.removeItem(SECTION_CACHE_KEY); } catch (e) {}
      if (sectionData && sectionData.ch11ApiCfg && typeof sectionData.ch11ApiCfg === 'object') {
        sectionData.ch11ApiCfg = _sanitizarCh11CfgPublicaSMM(sectionData.ch11ApiCfg);
      }
      if (smmAuthSession?.isSupervisor && sectionUnlocked) {
        // v53.4: debounced + idle write no IndexedDB para nao travar main thread (INP) durante cliques seguidos
        if (typeof smmIdbSetV50 === 'function') {
          if (_smmIdbSecSaveTimer) clearTimeout(_smmIdbSecSaveTimer);
          _smmIdbSecSaveTimer = setTimeout(() => {
            _smmIdbSecSaveTimer = null;
            const runSave = () => smmIdbSetV50(SECTION_CACHE_KEY, sectionData).catch(() => {});
            if (typeof requestIdleCallback === 'function') requestIdleCallback(runSave, { timeout: 1200 });
            else runSave();
          }, 600);
        }
        // No sessionStorage mantem apenas envelope leve (< 60 KB) para boot instantaneo sem JSON.stringify de 6 MB
        try {
          const metaOnly = {
            pinHash: sectionData.pinHash || DEFAULT_SECTION_PIN_HASH,
            files: [],
            runs: [],
            runsHistoryLog: (sectionData.runsHistoryLog || []).slice(0, 40),
            autoCompareMeta: { ...(sectionData.autoCompareMeta || {}), evaluatedFiles: {} },
            previsorAliases: sectionData.previsorAliases || {},
            detalhesParsedByPeriod: sectionData.detalhesParsedByPeriod || {},
            sgqIdForceSystem: sectionData.sgqIdForceSystem || {},
            filesSharded: Boolean(sectionData.filesSharded),
            fileShardYears: Array.isArray(sectionData.fileShardYears) ? sectionData.fileShardYears : [],
            tasks: sectionData.tasks || [],
            auditoriaIncorretos: [],
            manualSgq: sectionData.manualSgq || { avisos: {}, meteoro: {} },
            aprovacoesComando: sectionData.aprovacoesComando || [],
            encarregadoDelegation: sectionData.encarregadoDelegation || { delegates: [], allowSupervisorDispatch: false, updatedAt: '' },
            atendSlaDiasUteis: Number.isFinite(Number(sectionData.atendSlaDiasUteis)) ? Number(sectionData.atendSlaDiasUteis) : 2,
            atendEmailTemplate: sectionData.atendEmailTemplate || null,
            surveyConfig: sectionData.surveyConfig || null,
            surveyImportedIds: Array.isArray(sectionData.surveyImportedIds) ? sectionData.surveyImportedIds : [],
            customPublicBaseUrl: typeof sectionData.customPublicBaseUrl === 'string' ? sectionData.customPublicBaseUrl : '',
            maskPersonalTokenUrl: Boolean(sectionData.maskPersonalTokenUrl),
            licoesAprendidas: sectionData.licoesAprendidas || [],
            historicoRegras: (sectionData.historicoRegras || []).slice(0, 60),
            pcFoldersRemoteLog: sectionData.pcFoldersRemoteLog || [],
            pcFoldersRemoteMeta: sectionData.pcFoldersRemoteMeta || {},
            clientStats: (sectionData.clientStats || []).slice(0, 120),
            sgqLabelOverrides: sectionData.sgqLabelOverrides || {},
            sgqIdConfig: sectionData.sgqIdConfig || {},
            sgqIdTexts: sectionData.sgqIdTexts || {},
            sgqIdOverrides: sectionData.sgqIdOverrides || {},
            sgqFeidConfig: sectionData.sgqFeidConfig || {},
            feidCatalogV55: sectionData.feidCatalogV55 || null,
            cmdPresentationsV55: sectionData.cmdPresentationsV55 || {},
            verifiedAlertsV50: sectionData.verifiedAlertsV50 || {},
            cmdApresentacaoNotes: sectionData.cmdApresentacaoNotes || '',
            aiCfg: sectionData.aiCfg || {},
            driveBridgeCfg: sectionData.driveBridgeCfg || null,
            ch11ApiCfg: _sanitizarCh11CfgPublicaSMM(sectionData.ch11ApiCfg),
            updatedAt: sectionData.updatedAt || ''
          };
          sessionStorage.setItem(SECTION_CACHE_KEY, JSON.stringify(metaOnly));
        } catch (e) {}
      } else {
        try { sessionStorage.removeItem(SECTION_CACHE_KEY); } catch (e) {}
        if (typeof smmIdbDelV50 === 'function') smmIdbDelV50(SECTION_CACHE_KEY).catch(() => {});
      }
      atualizarBadgeAnexosServico();
      if (typeof atualizarBadgeAuditoriaIncorretos === 'function') atualizarBadgeAuditoriaIncorretos();
    }

    if (typeof window !== 'undefined') {
      setTimeout(async () => {
        try {
          if (typeof smmIdbGetV50 !== 'function') return;
          const sessAtiva = Boolean(smmAuthSession?.isSupervisor) || sessionStorage.getItem(SECTION_UNLOCKED_SESSION_KEY) === '1';
          if (!sessAtiva || (sectionData?.runs?.length || sectionData?.files?.length)) return;
          const cached = await smmIdbGetV50(SECTION_CACHE_KEY);
          if (cached && typeof cached === 'object' && (!sectionData?.runs?.length && !sectionData?.files?.length)) {
            sectionData = { ...sectionData, ...cached };
            atualizarBadgeAnexosServico();
            if (typeof atualizarBadgeAuditoriaIncorretos === 'function') atualizarBadgeAuditoriaIncorretos();
            if (sectionUnlocked && document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) renderizarWorkspaceSecao();
          }
        } catch (_) {}
      }, 60);
    }

    async function carregarDadosSecaoNuvem(avisar = false) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return sectionData;
      if (globalThis._smmSectionLoadPromise && !avisar) return globalThis._smmSectionLoadPromise;
      const runLoad = async () => {
        if (typeof window !== 'undefined') {
          window.__smmSectionCloudState = 'loading';
          window.__smmSectionCloudError = '';
        }
        try {
          if (typeof renovarTokenSupabaseAuthSePreciso === 'function') {
            await renovarTokenSupabaseAuthSePreciso(false).catch(() => false);
          }
          if (!smmAuthSession?.access_token) {
            if (typeof window !== 'undefined') {
              window.__smmSectionCloudLoaded = false;
              window.__smmSectionCloudState = 'auth_expired';
              window.__smmSectionCloudError = 'Sessão expirada (sem token) — faça login novamente.';
            }
            if (typeof renderizarArquivosSecao === 'function') renderizarArquivosSecao();
            return sectionData;
          }
          const rootUrl = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(SECTION_ROOM_ID)}&select=room_id,state_json,updated_at`;
          const r = typeof fetchSupabaseComAuthRetrySMM === 'function'
            ? await fetchSupabaseComAuthRetrySMM(rootUrl, {}, { 'Accept': 'application/json' })
            : await fetch(rootUrl, { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) });
          let remote = null;
          let rows = [];
          let msgErr = '';
          if (r.ok) {
            rows = await r.json();
            remote = rows?.[0]?.state_json || null;
          } else {
            msgErr = typeof descreverErroHttpSupabaseSMM === 'function'
              ? descreverErroHttpSupabaseSMM(r.status, 'Área da Seção')
              : `⚠️ Falha ao carregar Área da Seção (HTTP ${r.status}).`;
            if (avisar) mostrarToast(`⚠️ ${msgErr}`);
            if (typeof adicionarLogPastasPC === 'function') adicionarLogPastasPC(msgErr, 'err');
          }

          let sqlUsed = false;
          let sqlRes = null;
          if (typeof carregarSecaoSqlV50 === 'function') {
            sqlRes = await carregarSecaoSqlV50().catch(() => ({ ok: false }));
          }

            const hasRemoteObj = Boolean(remote && typeof remote === 'object' && Object.keys(remote).length);
          if (hasRemoteObj || (sqlRes && sqlRes.ok) || (!r.ok && typeof carregarShardsArquivosSecaoSMM === 'function')) {
            const baseRemote = hasRemoteObj ? remote : {};
            let mergedFiles = Array.isArray(baseRemote.files) ? baseRemote.files : [];
            let fileShardYears = Array.isArray(baseRemote.fileShardYears) ? baseRemote.fileShardYears : [];
            const filesSharded = Boolean(baseRemote.filesSharded);
            let finalRuns = Array.isArray(baseRemote.runs) ? baseRemote.runs : [];
            let finalLog = Array.isArray(baseRemote.runsHistoryLog) ? baseRemote.runsHistoryLog : [];
            let auditoriaArr = Array.isArray(baseRemote.auditoriaIncorretos) ? baseRemote.auditoriaIncorretos : [];

            const podeUsarSqlComoFontePrincipal = Boolean(
              sqlRes?.ok && (Boolean(baseRemote?.sqlNormalizedV50) || (!hasRemoteObj && !r.ok))
            );
            if (podeUsarSqlComoFontePrincipal) {
              const inlineLocalFiles = Array.isArray(baseRemote.files)
                ? baseRemote.files.filter(f => f && typeof f === 'object' && !f.cloudSaved && !f.storagePath)
                : [];
              if (sqlRes.filesOk) {
                const byKeySql = new Map();
                (sqlRes.files || []).forEach(f => {
                  if (!f || typeof f !== 'object') return;
                  const k = f.docKey || f.id || `${f.category}|${f.fileName}|${f.refDate}`;
                  byKeySql.set(k, f);
                });
                inlineLocalFiles.forEach(f => {
                  const k = f.docKey || f.id || `${f.category}|${f.fileName}|${f.refDate}`;
                  byKeySql.set(k, f);
                });
                mergedFiles = Array.from(byKeySql.values());
                sqlUsed = true;
              }
              if (sqlRes.runsOk) {
                finalRuns = Array.isArray(sqlRes.runs) ? sqlRes.runs : [];
                sqlUsed = true;
              }
              if (sqlRes.auditOk) {
                auditoriaArr = Array.isArray(sqlRes.auditoriaIncorretos) ? sqlRes.auditoriaIncorretos : [];
                sqlUsed = true;
              }
            }

            if (!sqlUsed && (filesSharded || !r.ok) && typeof carregarShardsArquivosSecaoSMM === 'function') {
              const shRes = await carregarShardsArquivosSecaoSMM(fileShardYears.length ? fileShardYears : null);
              if (shRes.ok) {
                const byKey = new Map();
                [...shRes.files, ...mergedFiles].forEach(f => {
                  if (!f || typeof f !== 'object') return;
                  const k = f.docKey || f.id || `${f.category}|${f.fileName}|${f.refDate}`;
                  if (!byKey.has(k)) byKey.set(k, f);
                });
                mergedFiles = Array.from(byKey.values());
                if (shRes.loadedYears.length) fileShardYears = shRes.loadedYears;
              }
            }

            if (!sqlUsed && typeof consolidarRodadasSecaoSMM === 'function' && finalRuns.length) {
              const cons = consolidarRodadasSecaoSMM(finalRuns, auditoriaArr, finalLog);
              finalRuns = cons.runs;
              finalLog = cons.runsHistoryLog;
            }

            const rawPreservedDrive = (baseRemote.driveBridgeCfg && typeof baseRemote.driveBridgeCfg === 'object')
              ? baseRemote.driveBridgeCfg
              : (sectionData?.driveBridgeCfg || null);
            const preservedDrive = rawPreservedDrive
              ? (() => {
                  const c = { ...rawPreservedDrive };
                  if (typeof window !== 'undefined' && window.smmR2GatewayCapabilitiesV55?.driveProxyConfigured) {
                    c.token = '';
                  }
                  return c;
                })()
              : null;
            const preservedCh11 = _sanitizarCh11CfgPublicaSMM(
              (baseRemote.ch11ApiCfg && typeof baseRemote.ch11ApiCfg === 'object')
                ? baseRemote.ch11ApiCfg
                : (sectionData?.ch11ApiCfg || null)
            );
            sectionData = {
              pinHash: (!baseRemote.pinHash || LEGACY_SECTION_PIN_HASHES.has(baseRemote.pinHash)) ? (sectionData?.pinHash || DEFAULT_SECTION_PIN_HASH) : baseRemote.pinHash,
              sqlNormalizedV50: Boolean(sqlUsed),
              files: mergedFiles,
              runs: finalRuns,
              runsHistoryLog: finalLog,
              autoCompareMeta: (() => {
                const rawMeta = (baseRemote.autoCompareMeta && typeof baseRemote.autoCompareMeta === 'object') ? baseRemote.autoCompareMeta : {};
                const migrated = Number(rawMeta.policyVersion || 0) >= 2;
                return { enabled: false, policyVersion: 2, lastDailyRunDate: '', lastRunAt: '', lastSummary: '', evaluatedFiles: {}, ...rawMeta, enabled: migrated ? (rawMeta.enabled === true) : false, policyVersion: 2 };
              })(),
              previsorAliases: (baseRemote.previsorAliases && typeof baseRemote.previsorAliases === 'object') ? baseRemote.previsorAliases : (sectionData?.previsorAliases || {}),
              detalhesParsedByPeriod: (baseRemote.detalhesParsedByPeriod && typeof baseRemote.detalhesParsedByPeriod === 'object') ? baseRemote.detalhesParsedByPeriod : (sectionData?.detalhesParsedByPeriod || {}),
              sgqIdForceSystem: (baseRemote.sgqIdForceSystem && typeof baseRemote.sgqIdForceSystem === 'object') ? baseRemote.sgqIdForceSystem : (sectionData?.sgqIdForceSystem || {}),
              filesSharded,
              fileShardYears,
              tasks: Array.isArray(baseRemote.tasks) ? baseRemote.tasks : (sectionData?.tasks || []),
              auditoriaIncorretos: auditoriaArr,
              manualSgq: hasRemoteObj ? normalizarManualSgqObj(baseRemote.manualSgq) : (sectionData?.manualSgq || { avisos: {}, meteoro: {} }),
              aprovacoesComando: Array.isArray(baseRemote.aprovacoesComando) ? baseRemote.aprovacoesComando : (sectionData?.aprovacoesComando || []),
              encarregadoDelegation: (baseRemote.encarregadoDelegation && typeof baseRemote.encarregadoDelegation === 'object') ? baseRemote.encarregadoDelegation : (sectionData?.encarregadoDelegation || { delegates: [], allowSupervisorDispatch: false, updatedAt: '' }),
              atendSlaDiasUteis: Number.isFinite(Number(baseRemote.atendSlaDiasUteis)) ? Number(baseRemote.atendSlaDiasUteis) : (Number.isFinite(Number(sectionData?.atendSlaDiasUteis)) ? Number(sectionData.atendSlaDiasUteis) : 2),
              atendEmailTemplate: (baseRemote.atendEmailTemplate && typeof baseRemote.atendEmailTemplate === 'object') ? baseRemote.atendEmailTemplate : (sectionData?.atendEmailTemplate || null),
              surveyConfig: (baseRemote.surveyConfig && typeof baseRemote.surveyConfig === 'object') ? baseRemote.surveyConfig : (sectionData?.surveyConfig || null),
              surveyImportedIds: Array.isArray(baseRemote.surveyImportedIds) ? baseRemote.surveyImportedIds : (Array.isArray(sectionData?.surveyImportedIds) ? sectionData.surveyImportedIds : []),
              customPublicBaseUrl: typeof baseRemote.customPublicBaseUrl === 'string' ? baseRemote.customPublicBaseUrl : (typeof sectionData?.customPublicBaseUrl === 'string' ? sectionData.customPublicBaseUrl : ''),
              maskPersonalTokenUrl: typeof baseRemote.maskPersonalTokenUrl === 'boolean' ? baseRemote.maskPersonalTokenUrl : Boolean(sectionData?.maskPersonalTokenUrl),
              licoesAprendidas: Array.isArray(baseRemote.licoesAprendidas) ? baseRemote.licoesAprendidas : (sectionData?.licoesAprendidas || []),
              historicoRegras: Array.isArray(baseRemote.historicoRegras) ? baseRemote.historicoRegras : (sectionData?.historicoRegras || []),
              pcFoldersRemoteLog: Array.isArray(baseRemote.pcFoldersRemoteLog) ? baseRemote.pcFoldersRemoteLog : (sectionData?.pcFoldersRemoteLog || []),
              pcFoldersRemoteMeta: (baseRemote.pcFoldersRemoteMeta && typeof baseRemote.pcFoldersRemoteMeta === 'object') ? baseRemote.pcFoldersRemoteMeta : (sectionData?.pcFoldersRemoteMeta || {}),
              clientStats: Array.isArray(baseRemote.clientStats) ? baseRemote.clientStats : (sectionData?.clientStats || []),
              sgqLabelOverrides: (baseRemote.sgqLabelOverrides && typeof baseRemote.sgqLabelOverrides === 'object') ? baseRemote.sgqLabelOverrides : (sectionData?.sgqLabelOverrides || {}),
              sgqIdConfig: (baseRemote.sgqIdConfig && typeof baseRemote.sgqIdConfig === 'object') ? baseRemote.sgqIdConfig : (sectionData?.sgqIdConfig || {}),
              sgqIdTexts: (baseRemote.sgqIdTexts && typeof baseRemote.sgqIdTexts === 'object') ? baseRemote.sgqIdTexts : (sectionData?.sgqIdTexts || {}),
              sgqIdOverrides: (baseRemote.sgqIdOverrides && typeof baseRemote.sgqIdOverrides === 'object') ? baseRemote.sgqIdOverrides : (sectionData?.sgqIdOverrides || {}),
              sgqFeidConfig: (baseRemote.sgqFeidConfig && typeof baseRemote.sgqFeidConfig === 'object') ? baseRemote.sgqFeidConfig : (sectionData?.sgqFeidConfig || {}),
              feidCatalogV55: (baseRemote.feidCatalogV55 && typeof baseRemote.feidCatalogV55 === 'object') ? baseRemote.feidCatalogV55 : (sectionData?.feidCatalogV55 || null),
              cmdPresentationsV55: (baseRemote.cmdPresentationsV55 && typeof baseRemote.cmdPresentationsV55 === 'object') ? baseRemote.cmdPresentationsV55 : (sectionData?.cmdPresentationsV55 || {}),
              verifiedAlertsV50: (baseRemote.verifiedAlertsV50 && typeof baseRemote.verifiedAlertsV50 === 'object') ? baseRemote.verifiedAlertsV50 : (sectionData?.verifiedAlertsV50 || {}),
              cmdApresentacaoNotes: typeof baseRemote.cmdApresentacaoNotes === 'string' ? baseRemote.cmdApresentacaoNotes : (sectionData?.cmdApresentacaoNotes || ''),
              aiCfg: (baseRemote.aiCfg && typeof baseRemote.aiCfg === 'object') ? baseRemote.aiCfg : (sectionData?.aiCfg || {}),
              driveBridgeCfg: preservedDrive,
              ch11ApiCfg: preservedCh11,
              masterAuthVerifier: (baseRemote.masterAuthVerifier && typeof baseRemote.masterAuthVerifier === 'object') ? baseRemote.masterAuthVerifier : (sectionData?.masterAuthVerifier || null),
              updatedAt: rows?.[0]?.updated_at || new Date().toISOString()
            };
            if (preservedDrive?.webAppUrl) {
              try {
                if (!localStorage.getItem('smm_drive_bridge_cfg_v51')) {
                  localStorage.setItem('smm_drive_bridge_cfg_v51', JSON.stringify({ ...preservedDrive, token: '' }));
                }
              } catch (_) {}
            }
            if (preservedCh11?.baseUrl || preservedCh11?.apiKey) {
              try {
                if (!localStorage.getItem('smm_ch11_api_cfg_v52')) {
                  localStorage.setItem('smm_ch11_api_cfg_v52', JSON.stringify(preservedCh11));
                }
              } catch (_) {}
            }
            if (typeof reconciliarDatasAcervoPorNomeSMM === 'function') {
              reconciliarDatasAcervoPorNomeSMM(false);
            }
            if (typeof window !== 'undefined') {
              if (r.ok || sqlUsed) {
                window.__smmSectionCloudLoaded = true;
                window.__smmSectionCloudState = 'loaded';
                window.__smmSectionCloudError = '';
              } else {
                const authLost = !smmAuthSession?.access_token || r.status === 401;
                window.__smmSectionCloudLoaded = false;
                window.__smmSectionCloudState = authLost ? 'auth_expired' : 'error';
                window.__smmSectionCloudError = authLost
                  ? 'Sessão expirada (HTTP 401) — faça login novamente.'
                  : (msgErr || 'Falha ao consultar o servidor.');
              }
            }
            if (typeof renderizarAlertaEncarregadoPendentesV53 === 'function') {
              renderizarAlertaEncarregadoPendentesV53();
            }
            if (typeof sincronizarRespostasPesquisaAtendimentoV53 === 'function') {
              sincronizarRespostasPesquisaAtendimentoV53(true).catch(() => {});
            }
            if (sectionData.runs.length && typeof limparPrevisoresEmRodadasSMM === 'function') {
              limparPrevisoresEmRodadasSMM({ dryRun: false });
            }
            podarArquivosCnpa3AnosSecaoSMM();
            salvarDadosSecaoLocal();
            if (typeof atualizarStatusUiGeminiSMM === 'function') atualizarStatusUiGeminiSMM();
            if (avisar) mostrarToast(`☁️ Dados da Seção atualizados (${sectionData.files.length} anexo(s), ${sectionData.runs.length} rodada(s), ${sectionData.auditoriaIncorretos.length} auditoria).`);
          } else {
            if (typeof window !== 'undefined') {
              const authLost = !smmAuthSession?.access_token || r.status === 401;
              window.__smmSectionCloudLoaded = false;
              window.__smmSectionCloudState = authLost ? 'auth_expired' : 'error';
              window.__smmSectionCloudError = authLost
                ? 'Sessão expirada (HTTP 401) — faça login novamente.'
                : (msgErr || `Falha ao carregar acervo da nuvem (HTTP ${r.status || 0}).`);
            }
            if (typeof renderizarArquivosSecao === 'function') renderizarArquivosSecao();
          }
          const bdg = document.getElementById('sectionWsSyncBadge');
          if (bdg) bdg.textContent = `☁️ Online • ${sectionData.files.length} arq.`;
          atualizarBadgeAnexosServico();
          if (typeof atualizarBotaoSecaoUI === 'function') atualizarBotaoSecaoUI();
          if (typeof sincronizarEstadoNavV51 === 'function') sincronizarEstadoNavV51();
          if (typeof atualizarBadgeAuditoriaIncorretos === 'function') atualizarBadgeAuditoriaIncorretos();
          if (typeof renderizarBannerAutoComparacaoSMM === 'function') renderizarBannerAutoComparacaoSMM();
          if (typeof atualizarVisibilidadeMonitorPorSessaoV50 === 'function') atualizarVisibilidadeMonitorPorSessaoV50();
          if ((sectionData.files || []).length === 0 && smmAuthSession?.isSupervisor && typeof verificarAutoRecuperacaoNuvemSMM === 'function') {
            setTimeout(() => { verificarAutoRecuperacaoNuvemSMM(); }, 600);
          }
          if (document.getElementById('serviceUploadBackdrop')?.classList.contains('open')) renderizarListaUploadsServico();
          if (sectionUnlocked && document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) renderizarWorkspaceSecao();
        } catch (e) {
          if (typeof window !== 'undefined') {
            const authLost = !smmAuthSession?.access_token;
            window.__smmSectionCloudLoaded = false;
            window.__smmSectionCloudState = authLost ? 'auth_expired' : 'error';
            window.__smmSectionCloudError = authLost
              ? 'Sessão expirada — faça login novamente.'
              : String(e?.message || 'Sem conexão com a nuvem');
          }
          if (typeof renderizarArquivosSecao === 'function') {
            try { renderizarArquivosSecao(); } catch (_) {}
          }
          if (avisar) mostrarToast('⚠️ Sem conexão com a nuvem para recarregar Área da Seção.');
        }
        return sectionData;
      };
      globalThis._smmSectionLoadPromise = runLoad().finally(() => { globalThis._smmSectionLoadPromise = null; });
      return globalThis._smmSectionLoadPromise;
    }

    function refDateEfetivoArquivoSMM(f) {
      if (!f || typeof f !== 'object') return '';
      const nm = String(f.fileName || f.originalName || '').trim();
      const valid = (y, m, d) => {
        const yi = parseInt(y, 10), mi = parseInt(m, 10), di = parseInt(d, 10);
        return yi >= 2000 && yi <= 2035 && mi >= 1 && mi <= 12 && di >= 1 && di <= 31;
      };
      const mShip = nm.match(/SHIP[_-]?(20\d{2})-(\d{2})-(\d{2})/i);
      if (mShip && valid(mShip[1], mShip[2], mShip[3])) return `${mShip[1]}-${mShip[2]}-${mShip[3]}`;
      const mMet = nm.match(/^M(?:(20\d{2})|(\d{2}))(\d{2})(\d{2})(?:00|06|12|18)\b/i);
      if (mMet) {
        const yMet = mMet[1] || ('20' + mMet[2]);
        if (valid(yMet, mMet[3], mMet[4])) return `${yMet}-${mMet[3]}-${mMet[4]}`;
      }
      const mCartaCs = nm.match(/^(?:CS_|carta_)(20\d{2})(\d{2})(\d{2})\b/i);
      if (mCartaCs && valid(mCartaCs[1], mCartaCs[2], mCartaCs[3])) return `${mCartaCs[1]}-${mCartaCs[2]}-${mCartaCs[3]}`;
      const mCarta = nm.match(/^C(\d{2})(\d{2})(\d{2})(?:00|06|12|18)\b/i);
      if (mCarta && valid('20' + mCarta[1], mCarta[2], mCarta[3])) return `20${mCarta[1]}-${mCarta[2]}-${mCarta[3]}`;
      return String(f.refDate || '').slice(0, 10);
    }

    async function reconciliarDatasAcervoPorNomeSMM(salvarNuvem = false) {
      const files = Array.isArray(sectionData?.files) ? sectionData.files : [];
      let fixed = 0;
      files.forEach(f => {
        if (!f || typeof f !== 'object') return;
        const eff = refDateEfetivoArquivoSMM(f);
        if (!eff || !/^\d{4}-\d{2}-\d{2}$/.test(eff)) return;
        const curRef = String(f.refDate || '').slice(0, 10);
        const y = eff.slice(0, 4);
        const m = eff.slice(5, 7);
        if (curRef !== eff || f.year !== y || f.month !== m) {
          if (curRef !== eff) fixed++;
          f.refDate = eff;
          f.year = y;
          f.month = m;
          const pastaMes = (typeof PASTAS_MESES_OFICIAIS === 'object' && PASTAS_MESES_OFICIAIS[m]) ? PASTAS_MESES_OFICIAIS[m] : `${m}_MES`;
          if (f.category === 'ship') f.targetFolder = `validacao_chm/NAVIOS_SHIP/${y}/${pastaMes}/`;
          else if (f.category === 'meteoromarinha') f.targetFolder = `validacao_chm/METEOROMARINHA/${y}/${pastaMes}/`;
          else if (f.category === 'carta_sinotica') f.targetFolder = `CARTAS_SINOTICAS/${y}/${pastaMes}/`;
          else if (f.category === 'pnboia') f.targetFolder = `validacao_chm/PNBOIA_CH11/${y}/${pastaMes}/`;
        }
      });
      if (salvarNuvem) {
        if (fixed > 0) {
          await salvarDadosSecaoNuvem({ skipConsolidate: true });
        }
        if (typeof renderizarArquivosSecao === 'function') renderizarArquivosSecao();
        if (typeof renderizarPreflightComparacaoSMM === 'function') {
          renderizarPreflightComparacaoSMM('AVISOS');
          renderizarPreflightComparacaoSMM('METEOROMARINHA');
        }
        if (typeof mostrarToast === 'function') {
          mostrarToast(fixed > 0
            ? `📅 ${fixed} arquivo(s) tiveram a data reconciliada pelo nome oficial!`
            : '✅ Todas as datas do acervo já estavam coerentes com os nomes.');
        }
      }
      return fixed;
    }

    const smmHydratedTextCache = new Map();

    function ehArquivoCicloVigenteSMM(f, refNow = new Date()) {
      if (!f || !f.refDate) return true;
      const anoAtual = refNow.getFullYear();
      const anoArq = Number(String(f.refDate).slice(0, 4)) || 0;
      if (!anoArq) return true;
      return anoArq >= anoAtual;
    }

    function aplicarCompactacaoMultiAnoEmSectionDataSMM(forceAggressive = false) {
      if (!Array.isArray(sectionData?.files) || !sectionData.files.length) {
        return { compactedCount: 0, savedChars: 0 };
      }
      const files = sectionData.files;
      const keepRecentSet = new Set();
      if (forceAggressive) {
        const vigentes = files.filter(f => f && ehArquivoCicloVigenteSMM(f));
        vigentes.slice(-120).forEach(f => { if (f.id) keepRecentSet.add(f.id); });
      }
      let compactedCount = 0;
      let savedChars = 0;
      files.forEach(f => {
        if (!f) return;
        const temCopiaNuvem = Boolean(f.cloudSaved && (f.storagePath || f.docKey));
        if (!temCopiaNuvem) return;
        const isVigente = ehArquivoCicloVigenteSMM(f);
        const deveCompactar = !isVigente || (forceAggressive && !keepRecentSet.has(f.id));
        if (!deveCompactar) return;
        const txt = String(f.text || '');
        const maxKeep = forceAggressive ? 0 : 180;
        if (!f.textDeferred && txt.length > maxKeep) {
          if (f.id && !smmHydratedTextCache.has(f.id)) {
            if (smmHydratedTextCache.size > 400) {
              const firstKey = smmHydratedTextCache.keys().next().value;
              if (firstKey) smmHydratedTextCache.delete(firstKey);
            }
            smmHydratedTextCache.set(f.id, txt);
          }
          const resumo = maxKeep > 0 ? sanitizarTextoJsonb(txt, maxKeep) : '';
          savedChars += Math.max(0, txt.length - resumo.length);
          f.text = resumo;
          f.textDeferred = true;
          compactedCount++;
        } else if (f.textDeferred && forceAggressive && txt.length > 0) {
          savedChars += txt.length;
          f.text = '';
          compactedCount++;
        }
      });
      return { compactedCount, savedChars };
    }

    async function garantirTextoCompletoArquivoSecaoSMM(f, opts = {}) {
      if (!f) return '';
      const signal = opts?.signal || (typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null);
      const timeoutMs = Number(opts?.timeoutMs || 15000);
      if (signal?.aborted) return String(f.text || '');
      if (f.id && smmHydratedTextCache.has(f.id)) {
        return smmHydratedTextCache.get(f.id) || '';
      }
      if (!f.textDeferred && f.text) {
        return String(f.text);
      }
      if (typeof baixarArquivoStorageOuLegadoSMM === 'function' && (f.docKey || f.storagePath)) {
        try {
          const downloaded = await baixarArquivoStorageOuLegadoSMM(
            f.docKey || '',
            f.storagePath || '',
            f.storageProvider || '',
            { signal, timeoutMs }
          );
          if (signal?.aborted) return String(f.text || '');
          if (downloaded && downloaded.bytes) {
            let txt = '';
            const mime = downloaded.mimeType || (/\.pdf$/i.test(f.fileName || f.originalName || '') ? 'application/pdf' : 'text/plain');
            if (typeof extrairTextoDeArquivoAnexado === 'function' && typeof File !== 'undefined') {
              const fakeFile = new File([downloaded.bytes], f.fileName || f.originalName || 'arquivo', { type: mime });
              txt = await extrairTextoDeArquivoAnexado(fakeFile);
            } else if (typeof TextDecoder !== 'undefined') {
              txt = new TextDecoder('utf-8', { fatal: false }).decode(downloaded.bytes);
            }
            txt = sanitizarTextoJsonb(txt || '', Number.MAX_SAFE_INTEGER);
            if (txt && f.id) {
              if (smmHydratedTextCache.size > 400) {
                const firstKey = smmHydratedTextCache.keys().next().value;
                if (firstKey) smmHydratedTextCache.delete(firstKey);
              }
              smmHydratedTextCache.set(f.id, txt);
            }
            return txt || String(f.text || '');
          }
        } catch (errHyd) {
          if (!signal?.aborted) {
            console.warn('[SMM Hydrate] Erro ao hidratar arquivo sob demanda:', f.fileName || f.id, errHyd);
          }
        }
      }
      return String(f.text || '');
    }

    function estimarTamanhoIndiceSecaoMB() {
      try {
        const json = JSON.stringify(sectionData || {});
        const mb = json.length / (1024 * 1024);
        const files = Array.isArray(sectionData?.files) ? sectionData.files : [];
        const deferredCount = files.filter(f => f && f.textDeferred).length;
        const compactableCount = files.filter(f => f && !f.textDeferred && f.cloudSaved && (f.storagePath || f.docKey) && (f.text || '').length > 180).length;
        return { bytes: json.length, mb, totalFiles: files.length, deferredCount, compactableCount };
      } catch (e) {
        return { bytes: 0, mb: 0, totalFiles: 0, deferredCount: 0, compactableCount: 0 };
      }
    }

    async function salvarDadosSecaoNuvem(opts = {}) {
      if (typeof window !== 'undefined' && !window.__smmSectionCloudLoaded && (!sectionData?.files?.length) && !opts?.forceEmptySave) {
        console.warn('[SMM Seção] Salvamento adiado: aguardando carga inicial da nuvem para proteger acervo.');
        return false;
      }
      sectionData.updatedAt = new Date().toISOString();
      if (!sectionData.autoCompareMeta || typeof sectionData.autoCompareMeta !== 'object') {
        sectionData.autoCompareMeta = { enabled: false, lastDailyRunDate: '', lastRunAt: '', lastSummary: '', evaluatedFiles: {} };
      }
      if (!sectionData.previsorAliases || typeof sectionData.previsorAliases !== 'object') sectionData.previsorAliases = {};
      if (!sectionData.detalhesParsedByPeriod || typeof sectionData.detalhesParsedByPeriod !== 'object') sectionData.detalhesParsedByPeriod = {};
      if (!Array.isArray(sectionData.runsHistoryLog)) sectionData.runsHistoryLog = [];
      if (!sectionData.sgqIdForceSystem || typeof sectionData.sgqIdForceSystem !== 'object') sectionData.sgqIdForceSystem = {};

      if (!opts?.isCheckpoint && !opts?.skipConsolidate && typeof consolidarRodadasSecaoSMM === 'function' && Array.isArray(sectionData.runs) && sectionData.runs.length) {
        const cons = consolidarRodadasSecaoSMM(sectionData.runs, sectionData.auditoriaIncorretos || [], sectionData.runsHistoryLog);
        sectionData.runs = cons.runs;
        sectionData.runsHistoryLog = cons.runsHistoryLog;
      }

      if (!opts?.lightMetaSync && Array.isArray(sectionData.files)) {
        sectionData.files.forEach(f => {
          if (!f) return;
          if (f._sanitizedV53 && !opts?.forceSanitize) return;
          if (!f.textDeferred) {
            f.text = sanitizarTextoJsonb(f.text || '', f.category === 'carta_sinotica' ? 600 : Number.MAX_SAFE_INTEGER);
          } else {
            f.text = sanitizarTextoJsonb(f.text || '', 180);
          }
          f.fileName = sanitizarTextoJsonb(f.fileName || '', 260);
          f.originalName = sanitizarTextoJsonb(f.originalName || '', 260);
          f._sanitizedV53 = true;
        });
      }
      salvarDadosSecaoLocal();
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return false;
      const bdgSyncStart = document.getElementById('sectionWsSyncBadge');
      if (bdgSyncStart) bdgSyncStart.textContent = '⏳ Salvando...';

      try {
        let statePayload = sectionData;
        let usedSqlDelta = false;
        if (typeof salvarDeltaSecaoSqlV50 === 'function') {
          const sqlSave = await salvarDeltaSecaoSqlV50(sectionData, opts);
          if (sqlSave?.ok && sqlSave.usedSql && sqlSave.slimRootPayload) {
            statePayload = sqlSave.slimRootPayload;
            usedSqlDelta = true;
          }
        }
        if (!usedSqlDelta && typeof salvarShardsArquivosSecaoSMM === 'function') {
          const shardRes = await salvarShardsArquivosSecaoSMM(sectionData.files || [], opts);
          if (!shardRes.ok) {
            if (typeof adicionarLogPastasPC === 'function') adicionarLogPastasPC(shardRes.error || 'Falha ao salvar índice por ano.', 'err');
            if (!opts?.silent) mostrarToast(`⚠️ ${shardRes.error || 'Falha ao sincronizar índice de arquivos.'}`);
            const bdgErr = document.getElementById('sectionWsSyncBadge');
            if (bdgErr) bdgErr.textContent = `⚠️ Sync pendente • ${(sectionData.files || []).length} arq.`;
            return false;
          }
          sectionData.filesSharded = true;
          sectionData.fileShardYears = shardRes.years;
          statePayload = {
            ...sectionData,
            filesSharded: true,
            fileShardYears: shardRes.years,
            filesTotalCount: shardRes.totalCount,
            files: shardRes.inlineLocalOnly
          };
        } else if (!usedSqlDelta) {
          aplicarCompactacaoMultiAnoEmSectionDataSMM(false);
          salvarDadosSecaoLocal();
        }

        let bodyStr = JSON.stringify({
          room_id: SECTION_ROOM_ID,
          state_json: statePayload,
          cnpa_json: {},
          history_json: {},
          updated_by: `${SYNC_CLIENT_ID}|${cloudSyncCfg.terminal}`,
          updated_at: sectionData.updatedAt
        }).replace(/\\u0000/g, '');
        if (bodyStr.length > 5.8 * 1024 * 1024) {
          aplicarCompactacaoMultiAnoEmSectionDataSMM(true);
          salvarDadosSecaoLocal();
          if (statePayload === sectionData) {
            bodyStr = JSON.stringify({
              room_id: SECTION_ROOM_ID,
              state_json: sectionData,
              cnpa_json: {},
              history_json: {},
              updated_by: `${SYNC_CLIENT_ID}|${cloudSyncCfg.terminal}`,
              updated_at: sectionData.updatedAt
            }).replace(/\\u0000/g, '');
          }
        }
        const postUrl = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`;
        const postHdrs = { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' };
        const r = typeof fetchSupabaseComAuthRetrySMM === 'function'
          ? await fetchSupabaseComAuthRetrySMM(postUrl, { method: 'POST', body: bodyStr }, postHdrs)
          : await fetch(postUrl, { method: 'POST', headers: montarHeadersSupabase(cloudSyncCfg.anonKey, postHdrs), body: bodyStr });
        if (!r.ok) {
          const errTxt = await r.text().catch(() => '');
          console.error('[SMM Seção] Falha ao gravar:', r.status, errTxt);
          const msgErr = typeof descreverErroHttpSupabaseSMM === 'function'
            ? descreverErroHttpSupabaseSMM(r.status, 'Índice da Seção')
            : `Erro ao gravar índice da Seção (HTTP ${r.status})`;
          if (typeof adicionarLogPastasPC === 'function') {
            adicionarLogPastasPC(`${msgErr}: ${errTxt.slice(0, 140)}`, 'err');
          }
          if (!opts?.silent) mostrarToast(`⚠️ ${msgErr}`);
          const bdgErr = document.getElementById('sectionWsSyncBadge');
          if (bdgErr) bdgErr.textContent = `⚠️ Sync pendente • ${(sectionData.files || []).length} arq.`;
          return false;
        }
        if (usedSqlDelta) {
          sectionData.sqlNormalizedV50 = true;
          sectionData.filesSharded = true;
        }
        const bdg = document.getElementById('sectionWsSyncBadge');
        if (bdg) bdg.textContent = `☁️ Online • ${(sectionData.files || []).length} arq.`;
        return true;
      } catch (e) {
        console.error('[SMM Seção] Erro de rede ao gravar:', e);
        if (typeof adicionarLogPastasPC === 'function') {
          adicionarLogPastasPC(`Erro de rede ao gravar índice da Seção: ${e?.message || e}`, 'err');
        }
        if (!opts?.silent) mostrarToast('⚠️ Erro de rede ao gravar índice da Seção na nuvem.');
        const bdgErr = document.getElementById('sectionWsSyncBadge');
        if (bdgErr) bdgErr.textContent = `⚠️ Sync pendente • ${(sectionData.files || []).length} arq.`;
        return false;
      }
    }

    function decodificarEntidadesXmlSeguras(str) {
      return String(str || '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&#x([0-9a-fA-F]+);/gi, (_, hex) => {
          const cp = parseInt(hex, 16);
          if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF)) return '';
          if (cp === 160) return ' ';
          try { return String.fromCodePoint(cp); } catch (_) { return ''; }
        })
        .replace(/&#(\d+);/g, (_, dec) => {
          const cp = parseInt(dec, 10);
          if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF)) return '';
          if (cp === 160) return ' ';
          try { return String.fromCodePoint(cp); } catch (_) { return ''; }
        })
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    }

    function limparTagsXmlParaTexto(xml) {
      const stripped = String(xml || '')
        .replace(/<text:line-break\s*\/?>/gi, '\n')
        .replace(/<text:tab\s*\/?>/gi, ' ')
        .replace(/<text:s(?:\s+text:c="(\d+)")?\s*\/?>/gi, (_, c) => ' '.repeat(Math.min(10, parseInt(c || '1', 10) || 1)))
        .replace(/<\/?(?:text:span|w:rPr|w:r)\b[^>]*>/gi, '')
        .replace(/<\/(?:text:p|text:h|w:p|table:table-row|w:tr)>/gi, '\n')
        .replace(/<\/(?:table:table-cell|w:tc)>/gi, ' | ')
        .replace(/<[^>]+>/g, '');
      return decodificarEntidadesXmlSeguras(stripped)
        .replace(/\u00A0/g, ' ')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }

    function extrairCabecalhosRodapesStylesOdt(stylesXml) {
      const s = String(stylesXml || '');
      if (!s) return { headers: '', footers: '' };
      const hdrParts = [];
      const ftrParts = [];
      const reHdr = /<style:header(?:-left|-first)?\b[^>]*>([\s\S]*?)<\/style:header(?:-left|-first)?>/gi;
      let mh;
      while ((mh = reHdr.exec(s)) !== null) {
        const clean = limparTagsXmlParaTexto(mh[1]);
        if (clean) hdrParts.push(clean);
      }
      const reFtr = /<style:footer(?:-left|-first)?\b[^>]*>([\s\S]*?)<\/style:footer(?:-left|-first)?>/gi;
      let mf;
      while ((mf = reFtr.exec(s)) !== null) {
        const clean = limparTagsXmlParaTexto(mf[1]);
        if (clean) ftrParts.push(clean);
      }
      if (!hdrParts.length && !ftrParts.length) {
        const mMaster = s.match(/<office:master-styles\b[^>]*>([\s\S]*?)<\/office:master-styles>/i);
        if (mMaster) {
          const cleanM = limparTagsXmlParaTexto(mMaster[1]);
          if (cleanM) hdrParts.push(cleanM);
        }
      }
      return {
        headers: Array.from(new Set(hdrParts)).join('\n').trim(),
        footers: Array.from(new Set(ftrParts)).join('\n').trim()
      };
    }

    async function extrairEntradaZip(arrayBuffer, targetEntryName) {
      const u8 = new Uint8Array(arrayBuffer);
      const dv = new DataView(arrayBuffer);
      let eocd = -1;
      for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
        if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
      }
      if (eocd < 0) throw new Error('ZIP inválido (EOCD não encontrado)');
      const cdEntries = dv.getUint16(eocd + 10, true);
      let off = dv.getUint32(eocd + 16, true);
      const dec = new TextDecoder('utf-8');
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
        if (name === targetEntryName) {
          const lNameLen = dv.getUint16(localOff + 26, true);
          const lExtraLen = dv.getUint16(localOff + 28, true);
          const dataStart = localOff + 30 + lNameLen + lExtraLen;
          const raw = u8.subarray(dataStart, dataStart + compSize);
          if (compMethod === 0) return dec.decode(raw);
          if (compMethod === 8 && typeof DecompressionStream !== 'undefined') {
            const ds = new DecompressionStream('deflate-raw');
            const writer = ds.writable.getWriter();
            writer.write(raw);
            writer.close();
            const buf = await new Response(ds.readable).arrayBuffer();
            return dec.decode(buf);
          }
          throw new Error(`Método de compressão ZIP não suportado (${compMethod})`);
        }
      }
      throw new Error(`Entrada "${targetEntryName}" não encontrada no arquivo.`);
    }

    function decodificarAscii85Pdf(str) {
      let clean = String(str || '').replace(/\s+/g, '');
      const endIdx = clean.indexOf('~>');
      if (endIdx >= 0) clean = clean.slice(0, endIdx);
      if (clean.startsWith('<~')) clean = clean.slice(2);
      const out = [];
      let i = 0;
      while (i < clean.length) {
        if (clean[i] === 'z') {
          out.push(0, 0, 0, 0);
          i++;
          continue;
        }
        let tuple = 0;
        let cnt = 0;
        const block = [];
        while (cnt < 5 && i < clean.length) {
          const code = clean.charCodeAt(i++);
          if (code < 33 || code > 117) continue;
          block.push(code - 33);
          cnt++;
        }
        if (cnt === 0) break;
        const pad = 5 - cnt;
        for (let p = 0; p < pad; p++) block.push(84);
        for (let k = 0; k < 5; k++) tuple = tuple * 85 + block[k];
        if (tuple > 0xffffffff) return null;
        const b0 = (tuple >>> 24) & 0xff;
        const b1 = (tuple >>> 16) & 0xff;
        const b2 = (tuple >>> 8) & 0xff;
        const b3 = tuple & 0xff;
        const bytes = [b0, b1, b2, b3];
        for (let k = 0; k < 4 - pad; k++) out.push(bytes[k]);
      }
      return new Uint8Array(out);
    }

    async function descomprimirZlibBytes(u8) {
      if (!u8 || u8.length < 2 || typeof DecompressionStream === 'undefined') return null;
      const pareceZlibRfc1950 = (u8[0] & 0x0F) === 8 && (u8[0] >> 4) <= 7 && (((u8[0] << 8) + u8[1]) % 31) === 0;
      const formatos = pareceZlibRfc1950 ? ['deflate', 'deflate-raw'] : ['deflate-raw'];
      for (const fmt of formatos) {
        try {
          const ds = new DecompressionStream(fmt);
          const writer = ds.writable.getWriter();
          const reader = ds.readable.getReader();
          const writeP = writer.write(u8).then(() => writer.close()).catch(() => {});
          const readP = (async () => {
            const chunks = [];
            let total = 0;
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              if (value && value.length) {
                chunks.push(value);
                total += value.length;
              }
            }
            const merged = new Uint8Array(total);
            let off = 0;
            for (const c of chunks) { merged.set(c, off); off += c.length; }
            return merged;
          })();
          const [wRes, rRes] = await Promise.allSettled([writeP, readP]);
          if (rRes.status === 'fulfilled' && rRes.value && rRes.value.length) {
            return rRes.value;
          }
          if (wRes.status === 'rejected') { /* já tratado via allSettled */ }
        } catch (e) {}
      }
      return null;
    }

    function decodificarStringPdfWinAnsi(rawStr) {
      let s = String(rawStr || '');
      s = s.replace(/\\([0-7]{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
      s = s.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t')
        .replace(/\\b/g, '').replace(/\\f/g, '\n')
        .replace(/\\\(/g, '(').replace(/\\\)/g, ')').replace(/\\\\/g, '\\');
      if (s.length >= 4 && s.charCodeAt(0) === 0xFE && s.charCodeAt(1) === 0xFF) {
        let u16 = '';
        for (let i = 2; i + 1 < s.length; i += 2) {
          const cp = (s.charCodeAt(i) << 8) | s.charCodeAt(i + 1);
          if (cp === 9 || cp === 10 || cp === 13 || cp >= 32) u16 += String.fromCharCode(cp);
        }
        return u16;
      }
      return s;
    }

    function decodificarHexUtf16Pdf(hex) {
      let h = String(hex || '').replace(/\s+/g, '');
      if (h.length % 2 === 1) h += '0';
      if (h.toUpperCase().startsWith('FEFF') && h.length >= 8) {
        let out = '';
        for (let i = 4; i + 3 < h.length; i += 4) {
          const cp = parseInt(h.slice(i, i + 4), 16);
          if (cp === 9 || cp === 10 || cp === 13 || (cp >= 32 && !(cp >= 0xD800 && cp <= 0xDFFF))) {
            out += String.fromCharCode(cp);
          }
        }
        return out;
      }
      let out = '';
      for (let i = 0; i + 3 < h.length; i += 4) {
        const cp = parseInt(h.slice(i, i + 4), 16);
        if (cp === 9 || cp === 10 || cp === 13 || (cp >= 32 && !(cp >= 0xD800 && cp <= 0xDFFF))) {
          out += String.fromCharCode(cp);
        }
      }
      return out;
    }

    function parsearToUnicodeCMapPdf(streamTexts) {
      const cmap = new Map();
      for (const st of (streamTexts || [])) {
        if (!st || (!st.includes('beginbfchar') && !st.includes('beginbfrange'))) continue;
        const reChar = /beginbfchar([\s\S]*?)endbfchar/g;
        let mc;
        while ((mc = reChar.exec(st)) !== null) {
          const rePair = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g;
          let mp;
          while ((mp = rePair.exec(mc[1])) !== null) {
            cmap.set(mp[1].toUpperCase(), decodificarHexUtf16Pdf(mp[2]));
          }
        }
        const reRange = /beginbfrange([\s\S]*?)endbfrange/g;
        let mr;
        while ((mr = reRange.exec(st)) !== null) {
          const lines = mr[1].split(/\r?\n/);
          for (const ln of lines) {
            const mArr = ln.match(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\[([^\]]+)\]/);
            if (mArr) {
              const start = parseInt(mArr[1], 16);
              const end = parseInt(mArr[2], 16);
              const hexLen = mArr[1].length;
              const vals = Array.from(mArr[3].matchAll(/<([0-9a-fA-F]+)>/g)).map(x => x[1]);
              for (let k = start; k <= end && (k - start) < vals.length; k++) {
                cmap.set(k.toString(16).toUpperCase().padStart(hexLen, '0'), decodificarHexUtf16Pdf(vals[k - start]));
              }
              continue;
            }
            const mRng = ln.match(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/);
            if (mRng) {
              const start = parseInt(mRng[1], 16);
              const end = parseInt(mRng[2], 16);
              const hexLen = mRng[1].length;
              let dst = parseInt(mRng[3], 16);
              const limit = Math.min(end, start + 512);
              for (let k = start; k <= limit; k++, dst++) {
                if (dst >= 32 && !(dst >= 0xD800 && dst <= 0xDFFF)) {
                  cmap.set(k.toString(16).toUpperCase().padStart(hexLen, '0'), String.fromCharCode(dst));
                }
              }
            }
          }
        }
      }
      return cmap;
    }

    function decodificarHexPdfSeguro(hexRaw, cmap) {
      const hex = String(hexRaw || '').replace(/\s+/g, '').toUpperCase();
      if (!hex) return '';
      if (cmap && cmap.size) {
        let out = '';
        let hits = 0;
        const step = (hex.length >= 4 && hex.length % 4 === 0 && cmap.has(hex.slice(0, 4))) ? 4
          : (cmap.has(hex.slice(0, 2)) ? 2 : (hex.length % 4 === 0 ? 4 : 2));
        for (let i = 0; i + step <= hex.length; i += step) {
          const tok = hex.slice(i, i + step);
          if (cmap.has(tok)) {
            out += cmap.get(tok);
            hits++;
          }
        }
        if (hits > 0) return out;
      }
      // Sem CMap: aceita UTF-16BE com BOM explícito FEFF
      if (hex.startsWith('FEFF') && hex.length >= 8) {
        return decodificarHexUtf16Pdf(hex);
      }
      // Rejeita glifos CID de 16 bits sem CMap (evita corrupção tipo \x00\x03 -> lixo)
      if (hex.length >= 4 && hex.length % 4 === 0) {
        let hasNullOrCtrl = false;
        for (let i = 0; i + 1 < hex.length; i += 2) {
          const b = parseInt(hex.slice(i, i + 2), 16);
          if (b < 32 || b === 127) { hasNullOrCtrl = true; break; }
        }
        if (hasNullOrCtrl) return '';
      }
      // Aceita bytes hex puramente ASCII/WinAnsi legíveis (ex.: <415649534F>)
      if (hex.length % 2 === 0) {
        let out = '';
        let validBytes = 0;
        const totalBytes = hex.length / 2;
        for (let i = 0; i < hex.length; i += 2) {
          const b = parseInt(hex.slice(i, i + 2), 16);
          if ((b >= 32 && b <= 126) || (b >= 192 && b <= 255)) {
            out += String.fromCharCode(b);
            validBytes++;
          }
        }
        if (totalBytes > 0 && validBytes === totalBytes) return out;
      }
      return '';
    }

    function extrairOperadoresTextoPdf(streamText, cmap = null) {
      const parts = [];
      const re = /\(((?:\\.|[^\\)])*)\)\s*Tj|<([0-9a-fA-F\s]+)>\s*Tj|\[((?:\\.|[^\]])*?)\]\s*TJ/g;
      let m;
      while ((m = re.exec(streamText)) !== null) {
        if (m[1] !== undefined) {
          const t = decodificarStringPdfWinAnsi(m[1]).trim();
          if (t) parts.push(t);
        } else if (m[2] !== undefined) {
          const t = decodificarHexPdfSeguro(m[2], cmap).trim();
          if (t) parts.push(t);
        } else if (m[3] !== undefined) {
          const inner = [];
          const reIn = /\(((?:\\.|[^\\)])*)\)|<([0-9a-fA-F\s]+)>/g;
          let m2;
          while ((m2 = reIn.exec(m[3])) !== null) {
            if (m2[1] !== undefined) inner.push(decodificarStringPdfWinAnsi(m2[1]));
            else if (m2[2] !== undefined) inner.push(decodificarHexPdfSeguro(m2[2], cmap));
          }
          const joined = inner.join('').trim();
          if (joined) parts.push(joined);
        }
      }
      return parts.join('\n');
    }

    function textoPdfPareceCorrompido(str) {
      const clean = String(str || '').replace(/\s+/g, '');
      if (clean.length < 10) return true;
      let legiveis = 0;
      let ctrlOuEstranho = 0;
      for (let i = 0; i < clean.length; i++) {
        const c = clean.charCodeAt(i);
        if ((c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || (c >= 192 && c <= 255) || '.,;:/-_()[]°ºª%+='.includes(clean[i])) {
          legiveis++;
        } else if (c < 32 || c === 65533) {
          ctrlOuEstranho++;
        }
      }
      return (legiveis / clean.length) < 0.55 || (ctrlOuEstranho / clean.length) > 0.15;
    }

    function bytesParaLatin1(u8) {
      let out = '';
      const chunk = 0x8000;
      for (let i = 0; i < u8.length; i += chunk) {
        out += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
      }
      return out;
    }

    async function extrairTextoPdfNativo(arrayBuffer) {
      const u8 = new Uint8Array(arrayBuffer);
      const rawLatin = bytesParaLatin1(u8);
      const decodedStreams = [];
      let pos = 0;
      while (pos < rawLatin.length) {
        const i = rawLatin.indexOf('stream', pos);
        if (i < 0) break;
        if (i >= 3 && rawLatin.slice(i - 3, i) === 'end') { pos = i + 6; continue; }
        let dataStart = i + 6;
        if (rawLatin[dataStart] === '\r' && rawLatin[dataStart + 1] === '\n') dataStart += 2;
        else if (rawLatin[dataStart] === '\n' || rawLatin[dataStart] === '\r') dataStart += 1;
        const j = rawLatin.indexOf('endstream', dataStart);
        if (j < 0) break;
        let dataEnd = j;
        while (dataEnd > dataStart && (rawLatin[dataEnd - 1] === '\n' || rawLatin[dataEnd - 1] === '\r')) dataEnd--;
        const chunkBytes = u8.subarray(dataStart, dataEnd);
        const chunkStr = rawLatin.slice(dataStart, dataEnd).trim();
        let decodedText = '';
        const ehStreamTextoPuro = (chunkStr.includes('Tj') || chunkStr.includes('TJ') || chunkStr.includes('beginbfchar') || chunkStr.includes('beginbfrange'))
          && !/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(chunkStr.slice(0, Math.min(256, chunkStr.length)));

        // 0) Stream texto puro legível
        if (ehStreamTextoPuro) {
          decodedText = chunkStr;
        }
        // 1) ReportLab padrão: ASCII85Decode + FlateDecode
        if (!decodedText && (chunkStr.includes('~>') || /^[!-uz\s]{12,}$/.test(chunkStr.slice(0, Math.min(80, chunkStr.length))))) {
          const a85 = decodificarAscii85Pdf(chunkStr);
          if (a85 && a85.length) {
            const inf = await descomprimirZlibBytes(a85);
            if (inf) decodedText = bytesParaLatin1(inf);
            else {
              const tryTxt = bytesParaLatin1(a85);
              if (tryTxt.includes('Tj') || tryTxt.includes('TJ') || tryTxt.includes('beginbfchar') || tryTxt.includes('beginbfrange')) decodedText = tryTxt;
            }
          }
        }
        // 2) FlateDecode direto
        if (!decodedText) {
          const infDirect = await descomprimirZlibBytes(chunkBytes);
          if (infDirect) decodedText = bytesParaLatin1(infDirect);
        }
        // 3) Fallback stream texto
        if (!decodedText && (chunkStr.includes('Tj') || chunkStr.includes('TJ') || chunkStr.includes('beginbfchar') || chunkStr.includes('beginbfrange'))) {
          decodedText = chunkStr;
        }
        if (decodedText) decodedStreams.push(decodedText);
        pos = j + 9;
      }
      const cmap = parsearToUnicodeCMapPdf(decodedStreams);
      const blocks = [];
      for (const st of decodedStreams) {
        if (st.includes('Tj') || st.includes('TJ')) {
          const extTxt = extrairOperadoresTextoPdf(st, cmap);
          if (extTxt.trim() && !textoPdfPareceCorrompido(extTxt)) blocks.push(extTxt.trim());
        }
      }
      const out = blocks.join('\n').replace(/\n{3,}/g, '\n\n').trim();
      return textoPdfPareceCorrompido(out) ? '' : out;
    }

    function sanitizarTextoJsonb(str, maxLen = 0) {
      const clean = String(str || '')
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF]/g, '');
      const lim = Number(maxLen || 0);
      return (Number.isFinite(lim) && lim > 0) ? clean.slice(0, lim) : clean;
    }

    function extrairTextoLegivelBinarioDoc(ab, maxLen = 0) {
      const u8 = new Uint8Array(ab);
      // 1) Extração UTF-16LE (texto real em português do Microsoft Word 97-2003 .doc)
      const utf16Blocos = [];
      let cur = '';
      const ehCharBom = (cp) =>
        cp === 9 || cp === 10 || cp === 13 ||
        (cp >= 32 && cp <= 126) ||
        (cp >= 160 && cp <= 254 && cp !== 173) || // exclui 0xFF (ÿ)
        cp === 0x2013 || cp === 0x2014 || cp === 0x2022;
      for (let i = 0; i + 1 < u8.length; i += 2) {
        const cp = u8[i] | (u8[i + 1] << 8);
        if (ehCharBom(cp)) {
          cur += cp === 13 ? '\n' : String.fromCharCode(cp);
        } else {
          const limpo = cur.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n').trim();
          if (limpo.length >= 6 && (limpo.match(/[A-Za-zÀ-Þà-þ0-9]/g) || []).length >= 4 &&
            !/Root Entry|Word\.Document|CompObj|Times New Roman|Calibri|Normal\.dot|Microsoft Office|SummaryInformation|MSWordDoc|Heading \d|Default Paragraph/i.test(limpo)) {
            utf16Blocos.push(limpo);
          }
          cur = '';
        }
      }
      if (cur.trim().length >= 6) utf16Blocos.push(cur.replace(/[ \t]+/g, ' ').trim());

      // 2) Extração Latin-1 / Windows-1252 EXCLUINDO 0xFF (ÿ) que polui cabeçalhos OLE2
      const raw = new TextDecoder('iso-8859-1').decode(u8);
      const blocos = raw.match(/[A-Za-zÀ-Þà-þ0-9°ºª·/.,:;()\-–+=\r\n\t ]{6,}/g) || [];
      const latinBlocos = [];
      for (const b of blocos) {
        const limpo = b.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n').trim();
        if (limpo.length < 6) continue;
        if ((limpo.match(/[A-Za-zÀ-Þà-þ0-9]/g) || []).length < 4) continue;
        if (/Root Entry|Word\.Document|CompObj|Times New Roman|Calibri|Normal\.dot|Microsoft Office|SummaryInformation|MSWordDoc|Table|1Table|0Table|bjbj/i.test(limpo)) continue;
        latinBlocos.push(limpo);
      }

      const txtU16 = utf16Blocos.join('\n').replace(/\r\n?/g, '\n').trim();
      const txtLat = latinBlocos.join('\n').replace(/\r\n?/g, '\n').trim();
      const pontuarCandidato = (s) => {
        if (!s) return 0;
        const clean = s.replace(/\b(?:Fonte\s+par[aá]g\.|T[ií]tulo\s+\d|Tabela\s+normal|WW8Num\d\w*|Hyperlink|hps\s*atn|msonormal|Sem\s+lista|Ref\.\s+de\s+coment[aá]rio\d*)\b/gi, ' ');
        const words = (clean.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).length;
        const bonusMet = /(PARTE\s+TR[ÊE]S|PREVIS[ÃA]O\s+DO\s+TEMPO|METEOROMARINHA|AVISO\s+NR|CANCELA\s+O\s+AVISO|WARNING\s+NR)/i.test(clean) ? 200 : 0;
        const bonusTermo = (clean.match(/\b(?:VENTO|ONDAS|VISIBILIDADE|ÁREA|AREA|METAREA|FORÇA|FORCA|ALFA|BRAVO|CHARLIE|DELTA|ECHO|FOXTROT|GOLF|HOTEL)\b/gi) || []).length * 15;
        return words + bonusMet + bonusTermo;
      };
      const scU16 = pontuarCandidato(txtU16);
      const scLat = pontuarCandidato(txtLat);
      if (scLat > scU16 && txtLat.length >= 40) {
        return sanitizarTextoJsonb(txtLat, maxLen);
      }
      if (scU16 > 0 && txtU16.length >= 40) {
        return sanitizarTextoJsonb(txtU16, maxLen);
      }
      if (txtLat.length >= 40) {
        return sanitizarTextoJsonb(txtLat, maxLen);
      }
      const combinado = [txtU16, txtLat].filter(Boolean).join('\n').trim();
      return sanitizarTextoJsonb(combinado, maxLen);
    }

    async function extrairTextoPdfComPdfJs(ab) {
      if (typeof garantirPdfJs !== 'function') return '';
      try {
        const lib = await garantirPdfJs();
        const task = lib.getDocument({ data: new Uint8Array(ab.slice(0)), disableWorker: !lib.__smmWorkerOk });
        const pdf = await task.promise;
        const paginas = [];
        const maxPages = Math.min(pdf.numPages || 1, 200);
        for (let p = 1; p <= maxPages; p++) {
          const page = await pdf.getPage(p);
          const tc = await page.getTextContent();
          const rawItems = [];
          for (const item of (tc.items || [])) {
            const rawStr = String(item?.str || '');
            if (!rawStr) continue;
            const tf = item?.transform || [];
            const x = Number(tf[4] || 0);
            const y = Number(tf[5] || 0);
            const fs = Math.max(6, Math.hypot(Number(tf[0] || 0), Number(tf[1] || 0)) || Math.abs(Number(tf[3] || 0)) || Number(item?.height || 0) || 10);
            rawItems.push({ str: rawStr, x, y, width: Number(item?.width || 0), fs });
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
          const pTxt = lines.join('\n').trim();
          if (pTxt) paginas.push(pTxt);
        }
        return paginas.join('\n\n').trim();
      } catch (e) {
        return '';
      }
    }

    async function extrairTextoDeArquivoAnexado(file) {
      const ext = (String(file?.name || '').split('.').pop() || '').toLowerCase();
      const kb = Math.max(1, Math.round((file?.size || 0) / 1024));
      try {
        if (['odt'].includes(ext)) {
          const ab = await file.arrayBuffer();
          const u8 = new Uint8Array(ab);
          if (u8[0] === 0x50 && u8[1] === 0x4B) {
            let bodyTxt = '';
            try {
              const xml = await extrairEntradaZip(ab, 'content.xml');
              if (xml) bodyTxt = limparTagsXmlParaTexto(xml);
            } catch (_) {}
            let stylesInfo = { headers: '', footers: '' };
            try {
              const stylesXml = await extrairEntradaZip(ab, 'styles.xml');
              if (stylesXml) stylesInfo = extrairCabecalhosRodapesStylesOdt(stylesXml);
            } catch (_) {}
            if (bodyTxt || stylesInfo.headers || stylesInfo.footers) {
              const parts = [];
              if (stylesInfo.headers && !bodyTxt.includes(stylesInfo.headers)) parts.push(stylesInfo.headers);
              if (bodyTxt) parts.push(bodyTxt);
              if (stylesInfo.footers && !bodyTxt.includes(stylesInfo.footers)) parts.push(stylesInfo.footers);
              return sanitizarTextoJsonb(parts.join('\n\n').trim());
            }
            try {
              const xmlDocx = await extrairEntradaZip(ab, 'word/document.xml');
              if (xmlDocx) return sanitizarTextoJsonb(limparTagsXmlParaTexto(xmlDocx));
            } catch (_) {}
          }
          if (u8[0] === 0xD0 && u8[1] === 0xCF && u8[2] === 0x11 && u8[3] === 0xE0) {
            const txtDoc = extrairTextoLegivelBinarioDoc(ab);
            if (txtDoc.length >= 20) return txtDoc;
          }
          // Fallback: arquivos .odt salvos como texto puro / telex FM-13 SHIP (mesmo com bytes 0x00)
          const isZipOrDocSig = (u8.length >= 4 && ((u8[0] === 0x50 && u8[1] === 0x4B) || (u8[0] === 0xD0 && u8[1] === 0xCF)));
          if (!isZipOrDocSig) {
            let nonNullO = 0, printO = 0;
            const limO = Math.min(u8.length, 4096);
            for (let i = 0; i < limO; i++) {
              const b = u8[i];
              if (b === 0) continue;
              nonNullO++;
              if (b === 9 || b === 10 || b === 13 || (b >= 32 && b <= 126) || (b >= 160 && b <= 255)) printO++;
            }
            if (nonNullO >= 6 && (printO / nonNullO) >= 0.72) {
              let tRaw = new TextDecoder('utf-8', { fatal: false }).decode(u8);
              if (tRaw.includes('\uFFFD')) tRaw = new TextDecoder('iso-8859-1').decode(u8);
              tRaw = tRaw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ').trim();
              if (tRaw) return sanitizarTextoJsonb(tRaw);
            }
          }
          return sanitizarTextoJsonb(`[Documento ODT salvo na nuvem: ${file.name} (${kb} KB)]`);
        }
        if (['docx'].includes(ext)) {
          const ab = await file.arrayBuffer();
          const xml = await extrairEntradaZip(ab, 'word/document.xml');
          return sanitizarTextoJsonb(limparTagsXmlParaTexto(xml));
        }
        if (['ods'].includes(ext)) {
          try {
            const ab = await file.arrayBuffer();
            const xml = await extrairEntradaZip(ab, 'content.xml');
            return sanitizarTextoJsonb(limparTagsXmlParaTexto(xml));
          } catch (e) {
            return sanitizarTextoJsonb(`[Planilha ODS salva na nuvem: ${file.name} (${kb} KB)]`);
          }
        }
        if (['xlsx'].includes(ext)) {
          try {
            const ab = await file.arrayBuffer();
            // v55.6 P1-C: leitura integral de todas as abas (strings + números + datas + inlineStr), sem truncar
            if (typeof window !== 'undefined'
              && typeof window.lerEntradasZipPlanilhaSubMouraV54 === 'function'
              && typeof window.extrairMatrizesXlsxEntriesV54 === 'function') {
              const entries = await window.lerEntradasZipPlanilhaSubMouraV54(new Uint8Array(ab));
              const sheets = window.extrairMatrizesXlsxEntriesV54(entries) || [];
              if (sheets.length) {
                const blocos = [];
                sheets.forEach((sh) => {
                  const linhas = (sh.rows || [])
                    .map((r) => (r || []).map((c) => String(c ?? '').trim()).join('\t').replace(/\t+$/, ''))
                    .filter((l) => l.trim() !== '');
                  if (linhas.length) blocos.push(`=== ${sh.name || 'Planilha'} ===\n${linhas.join('\n')}`);
                });
                if (blocos.length) return sanitizarTextoJsonb(blocos.join('\n\n'), Number.MAX_SAFE_INTEGER);
              }
            }
            // Fallback autônomo: combina xl/sharedStrings.xml + xl/worksheets/sheet1.xml (números + strings + inlineStr)
            const sstXml = await extrairEntradaZip(ab, 'xl/sharedStrings.xml').catch(() => '');
            const sst = [];
            if (sstXml) {
              const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/gi;
              let mSi;
              while ((mSi = siRe.exec(sstXml)) !== null) {
                const txt = mSi[1].replace(/<t\b[^>]*>([\s\S]*?)<\/t>/gi, '$1').replace(/<[^>]+>/g, '');
                sst.push(txt
                  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
                  .replace(/&quot;/g, '"').replace(/&apos;/g, "'"));
              }
            }
            const sheetXml = await extrairEntradaZip(ab, 'xl/worksheets/sheet1.xml').catch(() => '');
            if (sheetXml) {
              const outLines = [];
              const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/gi;
              let mRow;
              while ((mRow = rowRe.exec(sheetXml)) !== null) {
                const cells = [];
                const cRe = /<c\b([^>]*)>([\s\S]*?)<\/c>/gi;
                let mC;
                while ((mC = cRe.exec(mRow[1])) !== null) {
                  const attrs = mC[1] || '';
                  const inner = mC[2] || '';
                  const tMatch = /\bt="([^"]+)"/i.exec(attrs);
                  const tipo = tMatch ? tMatch[1] : '';
                  let val = '';
                  if (tipo === 'inlineStr') {
                    val = inner.replace(/<t\b[^>]*>([\s\S]*?)<\/t>/gi, '$1').replace(/<[^>]+>/g, '');
                  } else {
                    const vMatch = /<v\b[^>]*>([\s\S]*?)<\/v>/i.exec(inner);
                    if (vMatch) {
                      const rawV = vMatch[1];
                      if (tipo === 's') {
                        const idx = parseInt(rawV, 10);
                        val = Number.isFinite(idx) && sst[idx] != null ? sst[idx] : rawV;
                      } else {
                        val = rawV;
                      }
                    }
                  }
                  cells.push(String(val).trim());
                }
                const line = cells.join('\t').replace(/\t+$/, '');
                if (line.trim()) outLines.push(line);
              }
              if (outLines.length) return sanitizarTextoJsonb(outLines.join('\n'), Number.MAX_SAFE_INTEGER);
            }
            if (sst.length) return sanitizarTextoJsonb(sst.join('\n'), Number.MAX_SAFE_INTEGER);
            return sanitizarTextoJsonb(`[Planilha XLSX salva na nuvem: ${file.name} (${kb} KB)]`);
          } catch (e) {
            return sanitizarTextoJsonb(`[Planilha XLSX salva na nuvem: ${file.name} (${kb} KB)]`);
          }
        }
        if (['doc', 'dot'].includes(ext)) {
          const ab = await file.arrayBuffer();
          const u8 = new Uint8Array(ab);
          if (u8[0] === 0x50 && u8[1] === 0x4B) {
            const xmlDocx = await extrairEntradaZip(ab, 'word/document.xml') || await extrairEntradaZip(ab, 'content.xml');
            if (xmlDocx) return sanitizarTextoJsonb(limparTagsXmlParaTexto(xmlDocx));
          }
          const txtDoc = extrairTextoLegivelBinarioDoc(ab);
          if (txtDoc.length >= 20) return txtDoc;
          return sanitizarTextoJsonb(`[Documento DOC salvo na nuvem: ${file.name} (${kb} KB)]`);
        }
        if (['xls', 'ppt', 'zip', 'rar', '7z'].includes(ext)) {
          return sanitizarTextoJsonb(`[Arquivo ${ext.toUpperCase()} salvo na nuvem: ${file.name} (${kb} KB)]`);
        }
        if (['rtf'].includes(ext)) {
          const raw = await file.text();
          const limpo = raw.replace(/\\'[0-9a-f]{2}/gi, ' ').replace(/\\[a-z]+-?\d*\s?/gi, '').replace(/[{}]/g, ' ').replace(/\s+/g, ' ').trim();
          return sanitizarTextoJsonb(limpo);
        }
        if (['html', 'htm'].includes(ext)) {
          const txt = await file.text();
          return sanitizarTextoJsonb(limparTagsXmlParaTexto(txt.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')));
        }
        if (['txt', 'csv', 'json', 'log', 'md'].includes(ext)) {
          const ab = await file.arrayBuffer();
          let t = new TextDecoder('utf-8', { fatal: false }).decode(ab);
          if (t.includes('\uFFFD')) t = new TextDecoder('iso-8859-1').decode(ab);
          return sanitizarTextoJsonb(t.trim(), Number.MAX_SAFE_INTEGER);
        }
        if (['pdf'].includes(ext)) {
          const ab = await file.arrayBuffer();
          const pdfJsTxt = await extrairTextoPdfComPdfJs(ab);
          if (pdfJsTxt && pdfJsTxt.replace(/\s+/g, '').length >= 20) return sanitizarTextoJsonb(pdfJsTxt);
          const pdfTxt = await extrairTextoPdfNativo(ab);
          if (pdfTxt && pdfTxt.replace(/\s+/g, '').length >= 20) return sanitizarTextoJsonb(pdfTxt);
          return sanitizarTextoJsonb(`[Arquivo PDF salvo na nuvem: ${file.name} (${kb} KB) — PDF sem texto selecionável (imagem/escaneado) ou compressão não suportada.]`);
        }
        if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'tif', 'tiff', 'bmp'].includes(ext)) {
          return sanitizarTextoJsonb(`[Imagem / Carta Sinótica: ${file.name} (${kb} KB)]`);
        }
        const ab = await file.arrayBuffer();
        const u8 = new Uint8Array(ab);
        const isZipOrBinSig = (u8.length >= 4 && ((u8[0] === 0x50 && u8[1] === 0x4B) || (u8[0] === 0x25 && u8[1] === 0x50) || (u8[0] === 0xD0 && u8[1] === 0xCF)));
        let nonNull = 0, printable = 0;
        const limit = Math.min(u8.length, 4096);
        for (let i = 0; i < limit; i++) {
          const b = u8[i];
          if (b === 0) continue;
          nonNull++;
          if (b === 9 || b === 10 || b === 13 || (b >= 32 && b <= 126) || (b >= 160 && b <= 255)) printable++;
        }
        if (!isZipOrBinSig && nonNull >= 8 && (printable / nonNull) >= 0.75) {
          let txtClean = new TextDecoder('utf-8', { fatal: false }).decode(u8);
          if (txtClean.includes('\uFFFD')) txtClean = new TextDecoder('iso-8859-1').decode(u8);
          txtClean = txtClean.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ').trim();
          if (txtClean) return sanitizarTextoJsonb(txtClean);
        }
        if (nonNull < limit || isZipOrBinSig) {
          return sanitizarTextoJsonb(`[Arquivo binário (${ext.toUpperCase() || 'BIN'}) salvo na nuvem: ${file.name} (${kb} KB)]`);
        }
        return sanitizarTextoJsonb(new TextDecoder('utf-8', { fatal: false }).decode(ab));
      } catch (e) {
        return sanitizarTextoJsonb(`[Não foi possível extrair texto automaticamente de ${file.name}: ${e.message}. Arquivo original preservado na nuvem.]`);
      }
    }

    function arrayBufferParaBase64(ab) {
      const bytes = new Uint8Array(ab);
      let bin = '';
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
      }
      return btoa(bin);
    }

    function atualizarBadgeAnexosServico() {
      const hoje = state.serviceDate || formatDateISO(new Date());
      const qtdHoje = (sectionData?.files || []).filter(f => f.refDate === hoje).length;
      ['serviceAttachBadge', 'topbarAttachBadgeV58'].forEach(id => {
        const b = document.getElementById(id);
        if (!b) return;
        if (qtdHoje > 0) {
          b.style.display = 'inline-flex';
          b.textContent = String(qtdHoje);
          b.className = 'badge badge-success';
        } else {
          b.style.display = 'none';
        }
      });
    }

    function abrirModalUploadServico() {
      const dtEl = document.getElementById('svcUpDate');
      if (dtEl && !dtEl.value) dtEl.value = state.serviceDate || formatDateISO(new Date());
      document.getElementById('svcUpProgress').classList.remove('visible');
      document.getElementById('serviceUploadBackdrop').classList.add('open');
      renderizarListaUploadsServico();
      carregarDadosSecaoNuvem(false);
    }

    function formatarCategoriaAnexo(cat) {
      const m = {
        meteoromarinha: '🌊 Meteoromarinha',
        avisos: '⚠️ Aviso Mau Tempo',
        ship: '🚢 Mensagens SHIP',
        detalhe: '📋 Detalhe de Serviço',
        carta_sinotica: '🗺️ Carta Sinótica',
        pnboia: '🛟 Boias PNBOIA (CH-11)',
        cnpa: '🚨 Alerta CNPA',
        planilhas: '📊 Planilha Gerada'
      };
      return m[cat] || cat;
    }

    function podarArquivosCnpa3AnosSecaoSMM(refDate = new Date()) {
      const files = Array.isArray(sectionData?.files) ? sectionData.files : [];
      if (!files.length) return 0;
      const anoAtual = refDate instanceof Date && !isNaN(refDate.getTime()) ? refDate.getFullYear() : new Date().getFullYear();
      const anoMin = (typeof obterJanelaRetencaoCnpa3AnosSMM === 'function')
        ? obterJanelaRetencaoCnpa3AnosSMM(refDate).anoMin
        : (anoAtual - 2);
      const before = files.length;
      sectionData.files = files.filter(f => {
        if (!f || (f.category !== 'cnpa' && f.category !== 'alerta_cnpa')) return true;
        const yr = parseInt(String(f.refDate || '').slice(0, 4), 10);
        if (!yr || yr < 1950) return true;
        return yr >= anoMin;
      });
      return before - sectionData.files.length;
    }
    if (typeof window !== 'undefined') window.podarArquivosCnpa3AnosSecaoSMM = podarArquivosCnpa3AnosSecaoSMM;

    const PASTAS_MESES_OFICIAIS = {
      '01': '01_JANEIRO', '02': '02_FEVEREIRO', '03': '03_MARCO', '04': '04_ABRIL',
      '05': '05_MAIO', '06': '06_JUNHO', '07': '07_JULHO', '08': '08_AGOSTO',
      '09': '09_SETEMBRO', '10': '10_OUTUBRO', '11': '11_NOVEMBRO', '12': '12_DEZEMBRO'
    };
    let autoCompRunning = { avisos: false, meteoro: false };

    function classificarERenomearArquivoInteligente(file, textoExtraido, categoriaSugerida, refDateFallback, opts = {}) {
      const origName = String(file?.name || 'arquivo.txt');
      const relPath = String(opts?.relPath || file?.webkitRelativePath || '');
      const extMatch = origName.match(/\.([a-z0-9]{2,5})$/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : 'txt';
      const txtNorm = normTxtSemAcento(textoExtraido || '');
      const nameNorm = normTxtSemAcento(origName);
      const relNorm = normTxtSemAcento(relPath);

      const relSlash = relPath.replace(/\\/g, '/');
      const slashIdx = relSlash.lastIndexOf('/');
      const sourceSubfolder = slashIdx > 0 ? relSlash.slice(0, slashIdx) : '';

      // 1. Auto-detecção da categoria pelo conteúdo e subpasta (prioritária mesmo se enviado em campo genérico)
      let cat = categoriaSugerida && categoriaSugerida !== 'auto' ? categoriaSugerida : 'avisos';
      const ehImg = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'tif', 'tiff', 'bmp'].includes(ext);
      const ehCnpa = /\bCNPA\b|ALERTA[\s_\-]*CNPA/.test(nameNorm) || /\bCNPA\b/.test(relNorm) || /ALERTA\s+CNPA/.test(txtNorm);
      const ehCarta = !ehCnpa && (/CARTA[\s_\-]*SINOT|^CS[\s_\-]*\d{6,8}|SINOTICA|^C[\._\-]?(?:19|20)\d{2}[\._\-]?[01]\d[\._\-]?[0-3]\d|^C\d{2}[01]\d[0-3]\d(?:00|06|12|18)(?:\s*\.|\b)/.test(nameNorm)
        || (/CARTA|SINOT/.test(relNorm) && ehImg));
      const ehShip = /\b99\d{3}\s+[1357]\d{4}\b|\bBBXX\b/.test(txtNorm) || /\bSHIP\b|\bNAVIOS\b/.test(nameNorm) || (/\bSHIP\b|\bNAVIOS?\b/.test(relNorm) && !/AVISO|METEOROMARINHA/.test(nameNorm));
      const ehMeteoro = /PARTE\s+UM|PARTE\s+TRES|METEOROMARINHA|PREVISAO\s+DO\s+TEMPO\s+VALIDA\s+DE|PREVISAO\s+24\s+HORAS/.test(txtNorm) || /^M\d{6}(?:00|06|12|18)\s*\./i.test(origName) || /METEOROMARINHA/.test(nameNorm) || (/METEOROMARINHA/.test(relNorm) && !/AVISO|\bSHIP\b/.test(nameNorm));
      const ehAviso = /AVISO\s+(?:DE\s+MAU\s+TEMPO|NR|N[ºO.]|\d{1,4}\/\d{2,4})|WARNING\s+NR|GALE\s+WARNING|VENTO\s+FORTE|VENTO\s+MUITO\s+FORTE|MAR\s+GROSSO|RESSACA|CANCELAMENTO|CANCELA\s+O\s+AVISO/.test(txtNorm) || (/AVISO|MAU[\s_]*TEMPO/.test(relNorm) && !/METEOROMARINHA|\bSHIP\b/.test(nameNorm));
      const ehDetalhe = /DETALHE\s+MENSAL|ESCALA\s+DE\s+SERVICO/.test(txtNorm) || (/PREVISOR/.test(txtNorm) && /ANALISTA/.test(txtNorm)) || /DETALHE|ESCALA/.test(nameNorm) || (/DETALHE|ESCALA/.test(relNorm) && !/AVISO|METEOROMARINHA|\bSHIP\b/.test(nameNorm));
      const ehDadosTab = ['csv', 'json', 'txt'].includes(ext);
      const ehPnboiaNomeOuPasta = /\b(?:PNBOIA|REMOBS|CH[\s_\-]?11|BMO[\s_\-]?BR|TRIAXYS|SPOTTER|ONDOGRAFO)\b/.test(nameNorm)
        || /\b(?:PNBOIA|REMOBS|CH[\s_\-]?11|BOIAS[\s_\-]?CH11)\b/.test(relNorm);
      const headPnboia = txtNorm.slice(0, 2500);
      const ehPnboiaConteudo = (ext === 'csv' || ext === 'json' || /[,;"']/.test(headPnboia))
        && /\b(?:SWVHT1?|WVDIR1?|WSPD1?|FLAG_SWVHT|FLAG_WSPD|BUOY_ID|BUOY_NAME|HSIG)\b/.test(headPnboia);
      const ehPnboia = !ehCnpa && !ehCarta && ehDadosTab && (ehPnboiaNomeOuPasta || ehPnboiaConteudo)
        && !ehShip && !ehMeteoro && !ehAviso && !ehDetalhe;
      const catDetected = Boolean(ehCnpa || ehCarta || ehShip || ehMeteoro || ehPnboia || ehAviso || ehDetalhe);

      if (categoriaSugerida === 'auto' || !categoriaSugerida) {
        if (ehCnpa) cat = 'cnpa';
        else if (ehCarta) cat = 'carta_sinotica';
        else if (ehShip) cat = 'ship';
        else if (ehMeteoro) cat = 'meteoromarinha';
        else if (ehPnboia) cat = 'pnboia';
        else if (ehAviso) cat = 'avisos';
        else if (ehDetalhe) cat = 'detalhe';
      } else if (categoriaSugerida !== 'carta_sinotica') {
        // Mesmo nos cards específicos, corrige automaticamente caso o conteúdo seja claramente de outra categoria
        if (ehShip && cat !== 'ship') cat = 'ship';
        else if (ehMeteoro && !ehAviso && cat !== 'meteoromarinha') cat = 'meteoromarinha';
        else if (ehPnboia && !ehAviso && cat !== 'pnboia') cat = 'pnboia';
        else if (ehAviso && !ehMeteoro && cat !== 'avisos') cat = 'avisos';
      }

      // 2. Auto-detecção da data de referência (YYYY-MM-DD) — ampliada para novos anos (2027, 2028...) e caminho de pastas
      let refDate = refDateFallback || state.serviceDate || formatDateISO(new Date());
      let dateDetected = false;
      const validYmd = (y, m, d) => {
        const yi = parseInt(y, 10), mi = parseInt(m, 10), di = parseInt(d, 10);
        return yi >= 1957 && yi <= 2035 && mi >= 1 && mi <= 12 && di >= 1 && di <= 31;
      };
      const mCartaC = (origName + ' ' + relPath).match(/(?:^|[\\\/_\-\s])(?:C|carta)[\._\-]?(19\d{2}|20\d{2})[\._\-]?([01]\d)[\._\-]?([0-3]\d)(?:00|06|12|18)?(?:\s*\.|[^\d]|$)/i);
      const mCartaC2 = (origName + ' ' + relPath).match(/(?:^|[\\\/_\-\s])C(\d{2})([01]\d)([0-3]\d)(00|06|12|18)(?:\d|\s*\.|[^\d]|$)/i);
      const mIsoName = origName.match(/(?:^|[^\d])(19\d{2}|20\d{2})[\-_]?([01]\d)[\-_]?([0-3]\d)(?:[^\d]|$)/);
      const mBrName = origName.match(/(?:^|[^\d])([0-3]\d)[\-_\/]([01]\d)[\-_\/](19\d{2}|20\d{2})(?:[^\d]|$)/);
      const mDdMmYyyyName = origName.match(/(?:^|[^\d])([0-3]\d)([01]\d)(19\d{2}|20\d{2})(?:[^\d]|$)/);
      const mMetName = origName.match(/^M(?:(20\d{2})|(\d{2}))(\d{2})(\d{2})\d{2}\s*\./i);
      const mCarta6Z = origName.match(/(?:^|[^\d])(\d{2})([01]\d)([0-3]\d)(?:00|06|12|18)Z/i);
      const mTxtMes = (nameNorm + ' ' + txtNorm).match(/\b([0-3]\d)[\s\/_\-]+(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)[\s\/_\-]+(\d{2,4})\b/);
      const mEm1 = txtNorm.match(/EMITIDO\s+AS\s+\d{4}\s*Z\s*[-–]\s*[A-Z]{3}\s*[-–]\s*(\d{2})\s*\/\s*(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)\s*\/\s*(\d{4})/);
      const mEm2 = txtNorm.match(/EMITIDO\s+AS\s+(\d{2})\d{4}\s*UTC\s*(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)\s*(\d{4})/);
      const mNav = txtNorm.match(/\b(\d{2})(\d{2})(\d{2})\s*(?:Z|UTC)\s*[\/\-\s]?\s*(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)(?:\s*[\/\-\s]?\s*(\d{2,4}))?\b/);
      const mAvAno = (txtNorm + ' ' + nameNorm).match(/(?:AVISO\s*(?:DE\s+MAU\s+TEMPO\s*)?(?:NR|N[ºO.]?)?\s*\d{1,4}\s*\/\s*(19\d{2}|20[0-3]\d))|(?:(?:^|[\s\\\/_])\d{1,4}[\s_\-\/](19\d{2}|20[0-3]\d)\b)/);
      const mBr = txtNorm.match(/\b(\d{2})\/(\d{2})\/(\d{4})\b/);
      const mDetMesAno = (cat === 'detalhe' || /DETALHE|ESCALA/.test(nameNorm))
        ? (nameNorm + ' ' + txtNorm).match(/(?:^|[^A-Z])(JANEIRO|FEVEREIRO|MARCO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO)\s*(?:[\/_\-\s]+(?:ALT[\s_\-]*\d+|ORIGINAL|V\d+))?\s*[\/_\-\s]+\s*(2\s*0\s*[23]\s*\d)(?=$|[^0-9A-Z])/)
        : null;
      const mDetCurto = (cat === 'detalhe') ? txtNorm.match(/\b(\d{2})\/(\d{2})\/(2\d)\b/) : null;
      const MES_DET_EXT_MAP = {
        JANEIRO: '01', FEVEREIRO: '02', MARCO: '03', ABRIL: '04', MAIO: '05', JUNHO: '06',
        JULHO: '07', AGOSTO: '08', SETEMBRO: '09', OUTUBRO: '10', NOVEMBRO: '11', DEZEMBRO: '12'
      };

      if (cat === 'ship' && mTxtMes && MESES_NAVAL_MAP[mTxtMes[2]] !== undefined) {
        let yyShip = parseInt(mTxtMes[3], 10);
        if (yyShip < 100) yyShip += yyShip > 50 ? 1900 : 2000;
        const mmShip = String(MESES_NAVAL_MAP[mTxtMes[2]] + 1).padStart(2, '0');
        if (validYmd(yyShip, mmShip, mTxtMes[1])) {
          refDate = `${yyShip}-${mmShip}-${mTxtMes[1]}`; dateDetected = true;
        }
      } else if (mCartaC && validYmd(mCartaC[1], mCartaC[2], mCartaC[3])) {
        refDate = `${mCartaC[1]}-${mCartaC[2]}-${mCartaC[3]}`; dateDetected = true;
      } else if (mCartaC2 && validYmd((parseInt(mCartaC2[1], 10) > 50 ? '19' : '20') + mCartaC2[1], mCartaC2[2], mCartaC2[3])) {
        const y4c = (parseInt(mCartaC2[1], 10) > 50 ? '19' : '20') + mCartaC2[1];
        refDate = `${y4c}-${mCartaC2[2]}-${mCartaC2[3]}`; dateDetected = true;
      } else if (mDetMesAno && MES_DET_EXT_MAP[mDetMesAno[1]]) {
        const yClean = mDetMesAno[2].replace(/\s+/g, '');
        if (validYmd(yClean, MES_DET_EXT_MAP[mDetMesAno[1]], '01')) {
          refDate = `${yClean}-${MES_DET_EXT_MAP[mDetMesAno[1]]}-01`; dateDetected = true;
        }
      } else if (mMetName && validYmd(mMetName[1] || ('20' + mMetName[2]), mMetName[3], mMetName[4])) {
        const yMet = mMetName[1] || ('20' + mMetName[2]);
        refDate = `${yMet}-${mMetName[3]}-${mMetName[4]}`; dateDetected = true;
      } else if (mIsoName && validYmd(mIsoName[1], mIsoName[2], mIsoName[3])) {
        refDate = `${mIsoName[1]}-${mIsoName[2]}-${mIsoName[3]}`; dateDetected = true;
      } else if (mBrName && validYmd(mBrName[3], mBrName[2], mBrName[1])) {
        refDate = `${mBrName[3]}-${mBrName[2]}-${mBrName[1]}`; dateDetected = true;
      } else if (mDdMmYyyyName && validYmd(mDdMmYyyyName[3], mDdMmYyyyName[2], mDdMmYyyyName[1])) {
        refDate = `${mDdMmYyyyName[3]}-${mDdMmYyyyName[2]}-${mDdMmYyyyName[1]}`; dateDetected = true;
      } else if (mCarta6Z && validYmd((parseInt(mCarta6Z[1], 10) > 50 ? '19' : '20') + mCarta6Z[1], mCarta6Z[2], mCarta6Z[3])) {
        const y4 = (parseInt(mCarta6Z[1], 10) > 50 ? '19' : '20') + mCarta6Z[1];
        refDate = `${y4}-${mCarta6Z[2]}-${mCarta6Z[3]}`; dateDetected = true;
      } else if ((mEm1 || mEm2) && MESES_NAVAL_MAP[(mEm1 || mEm2)[2]] !== undefined) {
        const em = mEm1 || mEm2;
        const mm = String(MESES_NAVAL_MAP[em[2]] + 1).padStart(2, '0');
        refDate = `${em[3]}-${mm}-${em[1]}`; dateDetected = true;
      } else if (mNav && MESES_NAVAL_MAP[mNav[4]] !== undefined) {
        let yy = mNav[5]
          ? parseInt(mNav[5], 10)
          : (mAvAno ? parseInt(mAvAno[1] || mAvAno[2], 10) : parseInt(refDate.slice(0, 4), 10));
        if (yy < 100) yy += 2000;
        const mm = String(MESES_NAVAL_MAP[mNav[4]] + 1).padStart(2, '0');
        if (validYmd(yy, mm, mNav[1])) { refDate = `${yy}-${mm}-${mNav[1]}`; dateDetected = true; }
      } else if (mTxtMes && MESES_NAVAL_MAP[mTxtMes[2]] !== undefined) {
        let yy = parseInt(mTxtMes[3], 10);
        if (yy < 100) yy += yy > 50 ? 1900 : 2000;
        const mm = String(MESES_NAVAL_MAP[mTxtMes[2]] + 1).padStart(2, '0');
        if (validYmd(yy, mm, mTxtMes[1])) { refDate = `${yy}-${mm}-${mTxtMes[1]}`; dateDetected = true; }
      } else if (mBr && validYmd(mBr[3], mBr[2], mBr[1])) {
        refDate = `${mBr[3]}-${mBr[2]}-${mBr[1]}`; dateDetected = true;
      } else if (mDetCurto && validYmd('20' + mDetCurto[3], mDetCurto[2], mDetCurto[1])) {
        refDate = `20${mDetCurto[3]}-${mDetCurto[2]}-01`; dateDetected = true;
      }
      if (!dateDetected && cat === 'pnboia') {
        const txtHeadPnb = String(textoExtraido || '').slice(0, 4000);
        const mPnbIso = txtHeadPnb.match(/(?:^|[^\d])(19\d{2}|20[0-3]\d)-([01]\d)-([0-3]\d)(?:[^\d]|$)/);
        const mPnbBr = txtHeadPnb.match(/(?:^|[^\d])([0-3]\d)\/([01]\d)\/(19\d{2}|20[0-3]\d)(?:[^\d]|$)/);
        if (mPnbIso && validYmd(mPnbIso[1], mPnbIso[2], mPnbIso[3])) {
          refDate = `${mPnbIso[1]}-${mPnbIso[2]}-${mPnbIso[3]}`; dateDetected = true;
        } else if (mPnbBr && validYmd(mPnbBr[3], mPnbBr[2], mPnbBr[1])) {
          refDate = `${mPnbBr[3]}-${mPnbBr[2]}-${mPnbBr[1]}`; dateDetected = true;
        }
      }

      // Fallback inteligente pelo caminho da pasta (ex.: 2027/01_JANEIRO/arquivo.odt ou 2028/MARCO/...)
      if (!dateDetected && relNorm) {
        const mAnoRel = relNorm.match(/(?:^|[\\\/_\-\s])(19\d{2}|20[0-3]\d)(?:$|[\\\/_\-\s])/);
        const mMesNumRel = relNorm.match(/(?:^|[\\\/_\-\s])(0[1-9]|1[0-2])(?:_[A-Z]+)?(?:$|[\\\/_\-\s])/);
        const MES_EXT_MAP = {
          JANEIRO: '01', FEVEREIRO: '02', MARCO: '03', ABRIL: '04', MAIO: '05', JUNHO: '06',
          JULHO: '07', AGOSTO: '08', SETEMBRO: '09', OUTUBRO: '10', NOVEMBRO: '11', DEZEMBRO: '12',
          JAN: '01', FEV: '02', FEB: '02', MAR: '03', ABR: '04', APR: '04', MAI: '05', MAY: '05',
          JUN: '06', JUL: '07', AGO: '08', AUG: '08', SET: '09', SEP: '09', OUT: '10', OCT: '10',
          NOV: '11', DEZ: '12', DEC: '12'
        };
        const mMesTxtRel = relNorm.match(/(?:^|[\\\/_\-\s0-9])(JANEIRO|FEVEREIRO|MARCO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO|JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)(?:$|[\\\/_\-\s])/);
        const anoRel = mAnoRel ? mAnoRel[1] : '';
        const mesRel = mMesNumRel ? mMesNumRel[1] : (mMesTxtRel ? MES_EXT_MAP[mMesTxtRel[1]] : '');
        if (anoRel && mesRel) {
          let diaRel = '01';
          if (file?.lastModified) {
            const dLm = new Date(file.lastModified);
            if (!isNaN(dLm.getTime()) && String(dLm.getFullYear()) === anoRel && String(dLm.getMonth() + 1).padStart(2, '0') === mesRel) {
              diaRel = String(dLm.getDate()).padStart(2, '0');
            }
          }
          if (validYmd(anoRel, mesRel, diaRel)) {
            refDate = `${anoRel}-${mesRel}-${diaRel}`;
            dateDetected = true;
          }
        }
      }

      if (!dateDetected && (opts?.modoAcervo || opts?.fromFolderImport) && file?.lastModified) {
        const dLm = new Date(file.lastModified);
        if (!isNaN(dLm.getTime()) && dLm.getFullYear() >= 1990) {
          refDate = formatDateISO(dLm);
          dateDetected = true;
        }
      }
      const ano = refDate.slice(0, 4);
      const yy2 = ano.slice(-2);
      const mesNum = refDate.slice(5, 7);
      const dd = refDate.slice(8, 10);
      const pastaMes = PASTAS_MESES_OFICIAIS[mesNum] || `${mesNum}_MES`;
      const nomeMesCurto = (pastaMes.split('_')[1] || 'MES');

      // 3. Renomeação oficial exata dos scripts Colab + pasta destino
      let fileName = origName;
      let targetFolder = '';
      let detectedMeta = '';
      let numAvisoPadrao = '';
      let areasDet = [];

      if (cat === 'meteoromarinha') {
        const mHoraTxt = txtNorm.match(/METEOROMARINHA[\s\S]{0,60}?[-–—]\s*(00|12)\s*00\s*Z?/)
          || txtNorm.match(/(?:[-–—]\s*|\b)(00|12)\s*00\s*Z\b|\b(00|12)\s*Z\b|\b(00|12)\s*HMG\b/);
        const mHoraName = origName.match(/^M\d{6}(00|12)\b/i) || nameNorm.match(/(?:^|[\s_\-])(00|12)\s*Z\b/);
        const horaMm = (mHoraTxt && (mHoraTxt[1] || mHoraTxt[2] || mHoraTxt[3]))
          || (mHoraName && mHoraName[1])
          || '12';
        fileName = `M${yy2}${mesNum}${dd}${horaMm}.${ext}`;
        targetFolder = `validacao_chm/METEOROMARINHA/${ano}/${pastaMes}/`;
        const tem24 = /24\s*H/.test(txtNorm);
        const tem48 = /48\s*H/.test(txtNorm);
        detectedMeta = `Boletim ${dd}/${mesNum}/${ano} • ${horaMm}00Z${tem24 && tem48 ? ' • 24H/48H' : tem24 ? ' • 24H' : ''}`;
      } else if (cat === 'avisos') {
        const avInfo = extrairMetadadosAvisoCompletos(textoExtraido, origName, refDate);
        const areaSlug = (avInfo.areasDetectadas || [])
          .map(a => normTxtSemAcento(a).replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, ''))
          .filter(Boolean)
          .join('_')
          .slice(0, 36);
        areasDet = avInfo.areasDetectadas || [];
        if (avInfo.isTemplate) {
          fileName = `MODELO_${avInfo.tipoCanon}.${ext}`;
          detectedMeta = `📄 Modelo em branco (não entra na auditoria) • ${avInfo.tipoLabel}`;
        } else if (avInfo.numInt != null && !isNaN(avInfo.numInt)) {
          numAvisoPadrao = `${avInfo.numInt}/${avInfo.anoAv}`;
          fileName = areaSlug
            ? `${avInfo.numInt}_${avInfo.anoAv}_${avInfo.tipoCanon}_${areaSlug}.${ext}`
            : `${avInfo.numInt}_${avInfo.anoAv}_${avInfo.tipoCanon}.${ext}`;
          detectedMeta = `Aviso ${numAvisoPadrao} • ${avInfo.tipoLabel}${areasDet.length ? ` • ${areasDet.join(', ')}` : ''}`;
        } else {
          fileName = areaSlug
            ? `SN_${ano}${mesNum}${dd}_${avInfo.tipoCanon}_${areaSlug}.${ext}`
            : `SN_${ano}${mesNum}${dd}_${avInfo.tipoCanon}.${ext}`;
          detectedMeta = `Aviso S/N (${dd}/${mesNum}) • ${avInfo.tipoLabel}${areasDet.length ? ` • ${areasDet.join(', ')}` : ''}`;
        }
        targetFolder = `comparacao_avisos/avisos/${ano}/${pastaMes}/`;
        const avBaseInfo = {
          category: cat, refDate, fileName, originalName: origName, targetFolder, sourceSubfolder, detectedMeta,
          numAviso: numAvisoPadrao, tipoAviso: avInfo.tipoLabel, areasDetectadas: areasDet, isTemplate: avInfo.isTemplate,
          dateDetected: Boolean(dateDetected), catDetected: Boolean(catDetected)
        };
        const chkAv = avaliarPertencimentoAcervoSMM(file, textoExtraido, avBaseInfo, relPath);
        return { ...avBaseInfo, acervoPertence: chkAv.pertence, acervoMotivo: chkAv.motivo };
      } else if (cat === 'ship') {
        fileName = `SHIP_${refDate}.${ext}`;
        targetFolder = `comparacao_avisos/navios/${ano}/${pastaMes}/`;
        const qtdShip = (txtNorm.match(/\b99\d{3}\s+[1357]\d{4}\b/g) || []).length;
        detectedMeta = `${qtdShip} obs. SHIP detectada(s)`;
      } else if (cat === 'carta_sinotica') {
        const mHora = (mCartaC2 ? [null, mCartaC2[4]] : null)
          || nameNorm.match(/\b(00|06|12|18)Z\b/)
          || nameNorm.match(/(?:20\d{2}|19\d{2})[\._\-]?[01]\d[\._\-]?[0-3]\d[\._\-T]?(00|06|12|18)/);
        const horaTag = mHora ? `${mHora[1]}Z` : '';
        const baseClean = origName.replace(/\.[^.]+$/, '').replace(/[^\w\-]/g, '_').slice(0, 28);
        fileName = horaTag ? `CS_${ano}${mesNum}${dd}_${horaTag}.${ext}` : `CS_${ano}${mesNum}${dd}_${baseClean}.${ext}`;
        targetFolder = `cartas_sinoticas/${ano}/${pastaMes}/`;
        detectedMeta = `Carta Sinótica ${dd}/${mesNum}/${ano}${horaTag ? ' ' + horaTag : ''}`;
      } else if (cat === 'pnboia') {
        const baseClean = origName.replace(/\.[^.]+$/, '').replace(/[^\w\-]/g, '_').slice(0, 42);
        fileName = /^PNBOIA_/i.test(baseClean) ? `${baseClean}.${ext}` : `PNBOIA_${refDate}_${baseClean}.${ext}`;
        targetFolder = `validacao_chm/PNBOIA_CH11/${ano}/${pastaMes}/`;
        const nLin = Math.max(0, String(textoExtraido || '').split(/\r?\n/).filter(l => l.trim()).length - 1);
        detectedMeta = `Boias PNBOIA (CH-11) • ${dd}/${mesNum}/${ano}${nLin > 0 ? ` • ${nLin} linha(s)` : ''}`;
      } else if (cat === 'cnpa') {
        const baseClean = origName.replace(/\.[^.]+$/, '').replace(/[^\w\-]/g, '_').slice(0, 36);
        fileName = `Alerta_CNPA_${refDate}_${baseClean}.${ext}`;
        targetFolder = `cnpa/${ano}/${pastaMes}/`;
        detectedMeta = `Alerta CNPA (${dd}/${mesNum}/${ano})`;
      } else {
        const mAltVer = nameNorm.match(/(?:^|[^A-Z0-9])ALT[\s_\-]*0*(\d+)(?=$|[^0-9A-Z])/);
        const verTag = mAltVer ? `_ALT${parseInt(mAltVer[1], 10)}` : (/(?:^|[^A-Z0-9])ALT(?=$|[^A-Z0-9])/.test(nameNorm) ? '_ALT1' : (/(?:^|[^A-Z0-9])ORIGINAL(?=$|[^A-Z0-9])/.test(nameNorm) ? '_ORIGINAL' : ''));
        fileName = `Detalhe_Mensal_SMM_${nomeMesCurto}_${ano}${verTag}.${ext}`;
        targetFolder = `validacao_chm/DETALHES_SERVICO/${ano}/${pastaMes}/`;
        detectedMeta = `Escala / Detalhe ${nomeMesCurto}/${ano}${verTag ? ' (' + verTag.slice(1) + ')' : ''}`;
      }

      const baseInfo = {
        category: cat, refDate, fileName, originalName: origName, targetFolder, sourceSubfolder, detectedMeta,
        numAviso: numAvisoPadrao, areasDetectadas: areasDet,
        dateDetected: Boolean(dateDetected), catDetected: Boolean(catDetected)
      };
      const chkPert = avaliarPertencimentoAcervoSMM(file, textoExtraido, baseInfo, relPath);
      return { ...baseInfo, acervoPertence: chkPert.pertence, acervoMotivo: chkPert.motivo };
    }

    function avaliarPertencimentoAcervoSMM(file, textoExtraido, info = {}, relPath = '') {
      const origName = String(file?.name || info?.originalName || info?.fileName || '').trim();
      const rel = String(relPath || file?.webkitRelativePath || info?.sourceSubfolder || '').trim();
      const extMatch = origName.match(/\.([a-z0-9]{1,8})$/i);
      const ext = extMatch ? extMatch[1].toLowerCase() : '';
      const nameNorm = normTxtSemAcento(origName);
      const relNorm = normTxtSemAcento(rel);
      const txtNorm = normTxtSemAcento(String(textoExtraido || ''));
      const fullTxt = `${nameNorm} ${relNorm} ${txtNorm.slice(0, 8000)}`;

      const EXTS_BLOQUEADAS = new Set([
        'mp4', 'mov', 'avi', 'mkv', 'wmv', 'flv', 'webm', 'mp3', 'wav', 'ogg', 'm4a', 'aac',
        'exe', 'msi', 'bat', 'cmd', 'ps1', 'sh', 'dll', 'lnk', 'apk', 'iso', 'dmg', 'rar', '7z', 'zip'
      ]);
      if (ext && EXTS_BLOQUEADAS.has(ext)) {
        return { pertence: false, motivo: `Formato ".${ext}" fora do padrão documental do acervo SMM` };
      }

      if (info?.isTemplate === true || /(?:^|[^A-Z0-9])MODELO(?:$|[^A-Z0-9])/.test(nameNorm)) {
        return { pertence: false, motivo: 'Modelo em branco / fraseologia de aviso (MODELO)' };
      }

      const temAssinaturaMeteo = /\b(METAREA\s*V|AVISO\s+(?:DE\s+MAU\s+TEMPO|NR|N[ºO.]|\d{1,4}\/\d{2,4})|MARINHA\s+(?:DO\s+BRASIL|INFORMA)|CHM\b|CENTRO\s+DE\s+HIDROGRAFIA|METEOROMARINHA|PARTE\s+(?:UM|DOIS|TRES)|VENTO\s+(?:FORTE|MUITO\s+FORTE)|MAR\s+GROSSO|RESSACA|NEVOEIRO|CANCELAMENTO|CANCELA\s+O\s+AVISO|GALE\s+WARNING|WARNING\s+NR|DETALHE\s+MENSAL|ESCALA\s+DE\s+SERVICO|PREVISOR|ANALISTA|SAFETYNET|SAFETYCAST|IRIDIUM|PNBOIA|REMOBS|CNPA|CARTA\s+SINOTICA|SINOTICA|SUB\s*MOURA|SGQ|FEID|IAAMT|IAMET|ITRMET|ITREC|IGSC|IATEND|SITREP|BBXX)\b/.test(fullTxt.replace(/_/g, ' '))
        || /\b99\d{3}\s+[1357]\d{4}\b/.test(txtNorm)
        || /^C\d{2}[01]\d[0-3]\d(?:00|06|12|18)(?:\s*\.|\b)/.test(nameNorm)
        || /^C[\._\-]?(?:19|20)\d{2}[\._\-]?[01]\d[\._\-]?[0-3]\d/.test(nameNorm)
        || /^M\d{6}(?:00|06|12|18)(?:\s*\.|\b)/.test(nameNorm);

      const ehAparentementePessoal = /(?:^|[^A-Z0-9])(WHATSAPP|SCREENSHOT|PRINT\s*SCREEN|CAPTURA(?:\s+DE\s+TELA)?|BOLETO|NOTA[\s_]*FISCAL|DANFE|COMPROVANTE|CURRICULO|CV|RECEITA|CONTRATO|PIX|EXTRATO|TESTE|IMG_\d+|DSC_?\d+|PXL_\d+|DCIM|SELFIE)(?:$|[^A-Z0-9])/.test(nameNorm);
      if (ehAparentementePessoal && !temAssinaturaMeteo) {
        return { pertence: false, motivo: 'Arquivo aparentemente pessoal/externo sem assinatura do acervo SMM/CH-12.2' };
      }

      const cat = String(info?.category || '').toLowerCase();
      if (cat === 'carta_sinotica') {
        const ehCartaValida = /(?:^|[\s\\\/_\-])C\d{2}[01]\d[0-3]\d(?:00|06|12|18)(?:\s*\.|\b)/.test(nameNorm)
          || /(?:^|[\s\\\/_\-])C[\._\-]?(?:19|20)\d{2}[\._\-]?[01]\d[\._\-]?[0-3]\d/.test(nameNorm)
          || /(?:^|[\s\\\/_\-])CS[\s_\-]?\d{6,8}/.test(nameNorm)
          || /CARTA[\s_\-]*SINOT|SINOTICA/.test(`${nameNorm} ${relNorm}`);
        if (!ehCartaValida) {
          return { pertence: false, motivo: 'Imagem sem padrão oficial de Carta Sinótica (CyyMMDDHH)' };
        }
        return { pertence: true, motivo: '' };
      }

      if (cat === 'avisos') {
        const okAviso = /\b(AVISO\s+(?:DE\s+MAU\s+TEMPO|NR|N[ºO.]|\d{1,4}\/\d{2,4})|WARNING\s+NR|GALE\s+WARNING|METAREA\s*V|MARINHA\s+INFORMA|VENTO\s+(?:FORTE|MUITO\s+FORTE)|MAR\s+GROSSO|RESSACA|NEVOEIRO|CANCELAMENTO|CANCELA\s+O\s+AVISO)\b/.test(txtNorm)
          || (/AVISO|MAU[\s_]*TEMPO/.test(`${nameNorm} ${relNorm}`) && /\b(KT|NOS|METROS|AREA|ALFA|BRAVO|CHARLIE|DELTA|ECHO|FOXTROT|GOLF|HOTEL|VALIDO|EMITIDO|MARINHA|CHM)\b/.test(txtNorm));
        return okAviso
          ? { pertence: true, motivo: '' }
          : { pertence: false, motivo: 'Documento não contém termos/estrutura de Aviso de Mau Tempo da METAREA V' };
      }

      if (cat === 'meteoromarinha') {
        const okMet = /\b(METEOROMARINHA|PARTE\s+(?:UM|DOIS|TRES)|PREVISAO\s+DO\s+TEMPO\s+VALIDA\s+DE|PREVISAO\s+24\s+HORAS)\b/.test(txtNorm)
          || /^M\d{6}(?:00|06|12|18)(?:\s*\.|\b)/.test(nameNorm)
          || /METEOROMARINHA/.test(`${nameNorm} ${relNorm}`);
        return okMet
          ? { pertence: true, motivo: '' }
          : { pertence: false, motivo: 'Documento sem assinatura de boletim Meteoromarinha' };
      }

      if (cat === 'ship') {
        const okShip = /\b99\d{3}\s+[1357]\d{4}\b|\bBBXX\b/.test(txtNorm)
          || /\bSHIP\b|\bNAVIOS?\b/.test(`${nameNorm} ${relNorm}`);
        return okShip
          ? { pertence: true, motivo: '' }
          : { pertence: false, motivo: 'Arquivo sem observações FM-13 SHIP ou identificador de navios' };
      }

      if (cat === 'detalhe') {
        const okDet = /\b(DETALHE\s+MENSAL|ESCALA\s+DE\s+SERVICO)\b/.test(txtNorm)
          || (/PREVISOR/.test(txtNorm) && /ANALISTA/.test(txtNorm))
          || (/DETALHE|ESCALA/.test(`${nameNorm} ${relNorm}`) && (/SMM|CHM|SERVICO|NOITE|DIA|OPERADOR/.test(fullTxt) || Boolean(info?.dateDetected)));
        return okDet
          ? { pertence: true, motivo: '' }
          : { pertence: false, motivo: 'Documento sem padrão de Detalhe de Serviço / Escala do SMM' };
      }

      if (cat === 'pnboia') {
        const headPnb = txtNorm.slice(0, 3000);
        const okPnb = /\b(?:PNBOIA|REMOBS|CH[\s_\-]?11|BMO[\s_\-]?BR|TRIAXYS|SPOTTER|ONDOGRAFO|SWVHT1?|WVDIR1?|WSPD1?|FLAG_SWVHT|FLAG_WSPD|BUOY_ID|BUOY_NAME|HSIG)\b/.test(`${nameNorm} ${relNorm} ${headPnb}`);
        return okPnb
          ? { pertence: true, motivo: '' }
          : { pertence: false, motivo: 'Arquivo tabular sem metadados de Boias PNBOIA/REMObs (CH-11)' };
      }

      if (cat === 'cnpa') {
        const okCnpa = /\bCNPA\b|ALERTA[\s_\-]*CNPA|BAIA\s+DE\s+GUANABARA/.test(fullTxt);
        return okCnpa
          ? { pertence: true, motivo: '' }
          : { pertence: false, motivo: 'Arquivo sem referência a Alerta CNPA' };
      }

      if (cat === 'planilhas') {
        const okPlan = /\b(SAFETYNET|SAFETYCAST|IRIDIUM|SUB\s*MOURA|SGQ|FEID|IAAMT|IAMET|ITRMET|ITREC|IGSC|IATEND|SITREP|PRESENCA|CH[\s_\-]?12\.?2|SMM|METEOROMARINHA|AVISOS|CNPA)\b/.test(fullTxt);
        return okPlan
          ? { pertence: true, motivo: '' }
          : { pertence: false, motivo: 'Planilha sem identificação oficial do SMM / Sub Moura / SGQ' };
      }

      return temAssinaturaMeteo
        ? { pertence: true, motivo: '' }
        : { pertence: false, motivo: 'Conteúdo sem padrão reconhecido do acervo SMM / CH-12.2 (CHM)' };
    }
    if (typeof window !== 'undefined') window.avaliarPertencimentoAcervoSMM = avaliarPertencimentoAcervoSMM;
    if (typeof globalThis !== 'undefined') globalThis.avaliarPertencimentoAcervoSMM = avaliarPertencimentoAcervoSMM;

    async function otimizarCartaSinoticaSePesadaSMM(file, rawAb = null) {
      const origName = String(file?.name || 'carta.png');
      const extMatch = origName.match(/\.([a-z0-9]{2,5})$/i);
      const extOrig = extMatch ? extMatch[1].toLowerCase() : 'png';
      const origAb = rawAb || (file && typeof file.arrayBuffer === 'function' ? await file.arrayBuffer() : null);
      const origBytes = origAb ? new Uint8Array(origAb) : new Uint8Array(0);
      const origSize = Number(file?.size || origBytes.byteLength || 0);
      const mimeOrig = String(file?.type || (extOrig === 'png' ? 'image/png' : `image/${extOrig}`));
      if (!origBytes.byteLength || !/^image\//i.test(mimeOrig) || origSize <= 700 * 1024) {
        return { bytes: origBytes, mime: mimeOrig, ext: extOrig, compressed: false };
      }
      if (typeof document === 'undefined' || typeof Image === 'undefined' || typeof FileReader === 'undefined') {
        return { bytes: origBytes, mime: mimeOrig, ext: extOrig, compressed: false };
      }
      try {
        const blobUrl = URL.createObjectURL(new Blob([origBytes], { type: mimeOrig }));
        try {
          const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('img_decode_fail'));
            el.src = blobUrl;
          });
          const maxDim = 2400;
          const maxSide = Math.max(img.width || 1, img.height || 1);
          const scale = maxSide > maxDim ? (maxDim / maxSide) : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
          canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) return { bytes: origBytes, mime: mimeOrig, ext: extOrig, compressed: false };
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const outBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.90));
          if (outBlob && outBlob.size > 0 && outBlob.size <= origBytes.byteLength * 0.75) {
            const compBytes = new Uint8Array(await outBlob.arrayBuffer());
            return { bytes: compBytes, mime: 'image/jpeg', ext: 'jpg', compressed: true };
          }
        } finally {
          try { URL.revokeObjectURL(blobUrl); } catch (_) {}
        }
      } catch (_) {}
      return { bytes: origBytes, mime: mimeOrig, ext: extOrig, compressed: false };
    }
    if (typeof window !== 'undefined') window.otimizarCartaSinoticaSePesadaSMM = otimizarCartaSinoticaSePesadaSMM;
    if (typeof globalThis !== 'undefined') globalThis.otimizarCartaSinoticaSePesadaSMM = otimizarCartaSinoticaSePesadaSMM;

    function renderizarListaUploadsServico() {
      const dt = document.getElementById('svcUpDate')?.value || state.serviceDate || formatDateISO(new Date());
      const el = document.getElementById('svcUpFilesList');
      if (!el) return;
      const list = (sectionData.files || []).filter(f => f.refDate === dt).sort((a, b) => (b.uploadedAt || '').localeCompare(a.uploadedAt || ''));
      if (!list.length) {
        el.innerHTML = `<div class="empty-state" style="padding:12px;font-size:0.76rem;">Nenhum arquivo anexado para ${formatDateBR(dt)} ainda.</div>`;
        return;
      }
      el.innerHTML = list.map(f => {
        const renomeado = f.originalName && f.originalName !== f.fileName;
        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;background:var(--bg-card);border:1px solid var(--border);border-radius:6px;font-size:0.74rem;">
          <div style="display:flex;flex-direction:column;gap:2px;min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="badge badge-info">${escapeHtml(formatarCategoriaAnexo(f.category))}</span>
              <strong style="word-break:break-all;color:var(--accent);">${escapeHtml(f.fileName)}</strong>
              <span style="color:var(--text-muted);">(${Math.max(1, Math.round((f.size || 0) / 1024))} KB)</span>
            </div>
            <div style="font-size:0.69rem;color:var(--text-muted);">
              📁 <code>${escapeHtml(f.targetFolder || '')}</code>${f.detectedMeta ? ` • ${escapeHtml(f.detectedMeta)}` : ''}${renomeado ? ` • <i>← original: ${escapeHtml(f.originalName)}</i>` : ''}
            </div>
          </div>
          <span style="color:var(--text-muted);font-size:0.70rem;white-space:nowrap;">${escapeHtml(f.uploadedBy || 'Serviço')} • ${escapeHtml((f.uploadedAt || '').slice(11, 16))}</span>
        </div>`;
      }).join('');
    }

    async function enviarAnexosServico(category, inputEl, chamadoDeDentroDaSecao = false, opts = {}) {
      const rawFiles = Array.from(inputEl?.files || []);
      if (!rawFiles.length) return;
      const files = rawFiles.filter(f => {
        const low = String(f.name || '').toLowerCase();
        if (low.startsWith('~$') || low.startsWith('.') || /^xxx/i.test(low) || low === 'thumbs.db' || low === 'desktop.ini') return false;
        if (typeof PC_ALLOWED_EXTS !== 'undefined') {
          const ext = low.includes('.') ? low.split('.').pop() : '';
          if (opts.fromFolderImport && !PC_ALLOWED_EXTS.has(ext)) return false;
        }
        return f.size > 0 && f.size <= 10 * 1024 * 1024;
      });
      if (!files.length) {
        if (inputEl) inputEl.value = '';
        mostrarToast('⚠️ Nenhum arquivo compatível encontrado (verifique extensão/tamanho até 10 MB).');
        return;
      }
      const modoAcervo = Boolean(opts && opts.modoAcervo);
      const refDateBase = (chamadoDeDentroDaSecao ? (state.serviceDate || formatDateISO(new Date())) : (document.getElementById('svcUpDate')?.value || state.serviceDate || formatDateISO(new Date())));
      const prog = chamadoDeDentroDaSecao ? (document.getElementById('pcFoldersProgress') || document.getElementById('svcUpProgress')) : document.getElementById('svcUpProgress');
      if (prog) {
        prog.classList.add('visible');
        prog.textContent = `⏳ Analisando ${files.length} arquivo(s) para confirmar o destino antes de salvar...`;
      }
      if (chamadoDeDentroDaSecao && files.length > 10) {
        mostrarToast(`⏳ Analisando ${files.length} arquivo(s)... aguarde um instante.`);
      }
      const items = [];
      let idxF = 0;
      if (typeof iniciarHudProgressoSMM === 'function') {
        iniciarHudProgressoSMM('upload_analise', {
          title: '📂 Analisando Arquivos & Subpastas',
          step: `Preparando ${files.length} arquivo(s)...`,
          current: 0,
          total: files.length
        });
      }
      try {
        for (const file of files) {
          idxF++;
          const relLbl = file.webkitRelativePath || file.name;
          if (prog && (idxF === 1 || idxF % 5 === 0 || idxF === files.length)) {
            prog.textContent = `⏳ Analisando (${idxF}/${files.length}): ${relLbl}...`;
          }
          if (typeof atualizarHudProgressoSMM === 'function') {
            atualizarHudProgressoSMM('upload_analise', { current: idxF, total: files.length, step: relLbl });
          }
          const texto = await extrairTextoDeArquivoAnexado(file);
          const info = classificarERenomearArquivoInteligente(file, texto, category, refDateBase, {
            modoAcervo,
            fromFolderImport: Boolean(opts?.fromFolderImport),
            relPath: file.webkitRelativePath || ''
          });
          items.push({ file, texto, categorySugerida: category, info, selected: info.acervoPertence !== false });
          if (idxF % 4 === 0 && typeof smmYieldMainThread === 'function') await smmYieldMainThread();
        }
      } finally {
        if (typeof finalizarHudProgressoSMM === 'function') finalizarHudProgressoSMM('upload_analise');
      }
      if (inputEl) inputEl.value = '';

      const todosPertencemAoAcervo = items.length > 0 && items.every(it => it.info && it.info.acervoPertence === true);
      const todosIdentificadosComSeguranca = items.length > 0 && todosPertencemAoAcervo && items.every(it => it.info && it.info.dateDetected && it.info.catDetected);
      pendingUploadBatch = { items, chamadoDeDentroDaSecao, origCategory: category, refDateBase, modoAcervo, autoSaved: todosIdentificadosComSeguranca };
      if (todosIdentificadosComSeguranca && !opts?.forceConfirmModal) {
        const subirDireto = typeof obterPrefUploadDiretoV45 === 'function' && obterPrefUploadDiretoV45();
        if (!subirDireto && !opts?.skipDiagnostic && typeof exibirDiagnosticoUploadV45 === 'function') {
          if (prog) prog.textContent = `📊 Diagnóstico pronto para ${items.length} arquivo(s) — aguardando sua autorização...`;
          const diagItems = items.map(it => ({
            file: it.file,
            category: it.info.category,
            year: String(it.info.refDate || '').slice(0, 4),
            month: String(it.info.refDate || '').slice(5, 7),
            relOrigin: it.info.sourceSubfolder || '',
            sizeBytes: it.file?.size || 0
          }));
          exibirDiagnosticoUploadV45(diagItems, () => { confirmarEnvioAnexosDestino(); }, () => { cancelarConfirmacaoUpload(); });
          return;
        }
        if (prog) prog.textContent = `📁 Ano e mês identificados automaticamente — salvando ${items.length} arquivo(s) nas pastas corretas...`;
        await confirmarEnvioAnexosDestino();
        return;
      }
      if (prog) {
        prog.textContent = todosPertencemAoAcervo
          ? '⏸️ Alguns arquivos precisaram de conferência manual de data/tipo...'
          : '🛡️ Detectado(s) arquivo(s) que parecem não pertencer ao acervo SMM — confirme se realmente deseja subir.';
      }
      renderizarTabelaConfirmUpload();
      document.getElementById('confirmUploadDestBackdrop').classList.add('open');
    }

    function atualizarCampoConfirmUpload(idx, campo, val) {
      if (!pendingUploadBatch || !pendingUploadBatch.items[idx]) return;
      const it = pendingUploadBatch.items[idx];
      if (campo === 'category') {
        it.info = classificarERenomearArquivoInteligente(it.file, it.texto, val, it.info.refDate || pendingUploadBatch.refDateBase);
      } else if (campo === 'refDate') {
        const newDate = val || pendingUploadBatch.refDateBase;
        it.info = classificarERenomearArquivoInteligente(it.file, it.texto, it.info.category, newDate);
        it.info.refDate = newDate;
        const ano = newDate.slice(0, 4);
        const mesNum = newDate.slice(5, 7);
        const pastaMes = PASTAS_MESES_OFICIAIS[mesNum] || `${mesNum}_MES`;
        if (it.info.category === 'meteoromarinha') {
          it.info.targetFolder = `validacao_chm/METEOROMARINHA/${ano}/${pastaMes}/`;
          const ext = (it.file.name.split('.').pop() || 'odt').toLowerCase();
          it.info.fileName = `M${ano.slice(-2)}${mesNum}${newDate.slice(8, 10)}12.${ext}`;
        } else if (it.info.category === 'avisos') {
          it.info.targetFolder = `comparacao_avisos/avisos/${ano}/${pastaMes}/`;
        } else if (it.info.category === 'ship') {
          it.info.targetFolder = `comparacao_avisos/navios/${ano}/${pastaMes}/`;
          const ext = (it.file.name.split('.').pop() || 'txt').toLowerCase();
          it.info.fileName = `SHIP_${newDate}.${ext}`;
        } else if (it.info.category === 'carta_sinotica') {
          it.info.targetFolder = `cartas_sinoticas/${ano}/${pastaMes}/`;
        } else if (it.info.category === 'pnboia') {
          it.info.targetFolder = `validacao_chm/PNBOIA_CH11/${ano}/${pastaMes}/`;
        }
      }
      renderizarTabelaConfirmUpload();
    }

    function calcularHashConteudoArquivoSMM(abOrBytes, textoFallback = '') {
      let bytes = null;
      if (abOrBytes instanceof ArrayBuffer && abOrBytes.byteLength > 0) {
        bytes = new Uint8Array(abOrBytes);
      } else if (ArrayBuffer.isView(abOrBytes) && abOrBytes.byteLength > 0) {
        bytes = new Uint8Array(abOrBytes.buffer, abOrBytes.byteOffset, abOrBytes.byteLength);
      }
      if (bytes && bytes.length > 0) {
        let h1 = 0x811c9dc5;
        let h2 = 0x9e3779b1;
        for (let i = 0; i < bytes.length; i++) {
          const b = bytes[i];
          h1 ^= b;
          h1 = Math.imul(h1, 16777619);
          h2 ^= (b + ((i * 13) & 255));
          h2 = Math.imul(h2, 2246822519);
        }
        return `fnv_${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}_${bytes.length}`;
      }
      const txt = String(textoFallback || '').trim();
      if (!txt) return '';
      let h1 = 0x811c9dc5;
      let h2 = 0x9e3779b1;
      for (let i = 0; i < txt.length; i++) {
        const c = txt.charCodeAt(i);
        h1 ^= c;
        h1 = Math.imul(h1, 16777619);
        h2 ^= (c + ((i * 13) & 255));
        h2 = Math.imul(h2, 2246822519);
      }
      return `txt_${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}_${txt.length}`;
    }
    if (typeof globalThis !== 'undefined') globalThis.calcularHashConteudoArquivoSMM = calcularHashConteudoArquivoSMM;
    if (typeof window !== 'undefined') window.calcularHashConteudoArquivoSMM = calcularHashConteudoArquivoSMM;

    function alternarSelecaoConfirmUpload(idx, checked) {
      if (!pendingUploadBatch || !pendingUploadBatch.items[idx]) return;
      pendingUploadBatch.items[idx].selected = Boolean(checked);
      renderizarTabelaConfirmUpload();
    }

    function selecionarConfirmUploadPreset(mode) {
      if (!pendingUploadBatch || !Array.isArray(pendingUploadBatch.items)) return;
      pendingUploadBatch.items.forEach(it => {
        if (!it) return;
        it.selected = mode === 'all' ? true : Boolean(it.info?.acervoPertence !== false);
      });
      renderizarTabelaConfirmUpload();
    }
    if (typeof window !== 'undefined') {
      window.alternarSelecaoConfirmUpload = alternarSelecaoConfirmUpload;
      window.selecionarConfirmUploadPreset = selecionarConfirmUploadPreset;
    }

    function renderizarTabelaConfirmUpload() {
      const tb = document.getElementById('confirmUploadDestBody');
      const cnt = document.getElementById('confirmUploadDestCount');
      const foreignAlert = document.getElementById('confirmUploadForeignAlert');
      const foreignMsg = document.getElementById('confirmUploadForeignMsg');
      if (!tb || !pendingUploadBatch) return;
      const items = pendingUploadBatch.items || [];
      const foreignItems = items.filter(it => it && it.info && it.info.acervoPertence === false);
      const selectedCount = items.filter(it => it && it.selected !== false).length;
      if (foreignAlert) {
        foreignAlert.style.display = foreignItems.length > 0 ? 'block' : 'none';
      }
      if (foreignMsg && foreignItems.length > 0) {
        foreignMsg.innerHTML = `${foreignItems.length} arquivo(s) fora do acervo SMM veio(vieram) <b>desmarcado(s) por padrão</b>. Deseja realmente arquivar esse conteúdo ou manter somente os arquivos oficiais?`;
      }
      if (cnt) {
        cnt.textContent = `${selectedCount} de ${items.length} arquivo(s) marcado(s) para arquivamento${foreignItems.length ? ` • ${foreignItems.length} fora do acervo` : ''} — nada foi salvo ainda.`;
      }
      tb.innerHTML = items.map((it, idx) => {
        const info = it.info;
        const ehEstranho = info.acervoPertence === false;
        const checked = it.selected !== false;
        const y = parseInt(String(info.refDate || '').slice(0, 4), 10) || 2026;
        const m = parseInt(String(info.refDate || '').slice(5, 7), 10) || 1;
        const tri = obterTrimestreSgq(m);
        const ciclo = obterAnoCicloSgq(y, m);
        const dup = (sectionData.files || []).some(ex =>
          ex.category === info.category && (
            ex.fileName === info.fileName ||
            (ex.originalName && ex.originalName === info.originalName && ex.refDate === info.refDate)
          )
        );
        return `<tr style="${ehEstranho ? 'background:rgba(220,38,38,0.09);' : ''}">
          <td style="text-align:center;vertical-align:middle;">
            <input type="checkbox" ${checked ? 'checked' : ''} title="${ehEstranho ? 'Marque apenas se realmente desejar subir este arquivo fora do acervo' : 'Incluir no envio'}" onchange="alternarSelecaoConfirmUpload(${idx},this.checked)" />
          </td>
          <td style="max-width:290px;">
            <div style="font-size:0.70rem;color:var(--text-muted);word-break:break-all;">Orig.: ${escapeHtml(info.originalName)}</div>
            <div style="font-weight:800;color:${ehEstranho ? '#f87171' : 'var(--accent)'};word-break:break-all;margin-top:2px;">→ ${escapeHtml(info.fileName)}</div>
            ${ehEstranho ? `<div style="margin-top:3px;"><span class="badge badge-danger">🚫 Fora do acervo SMM</span> <span style="font-size:0.68rem;color:#fca5a5;">${escapeHtml(info.acervoMotivo || 'Não reconhecido')}</span></div>` : ''}
            ${dup ? `<span class="badge badge-warn" style="margin-top:2px;">♻️ Já existe (idêntico descarta / alterado substitui)</span>` : ''}
          </td>
          <td>
            <select class="inline-input" style="width:152px;font-size:0.73rem;" onchange="atualizarCampoConfirmUpload(${idx},'category',this.value)">
              <option value="avisos" ${info.category === 'avisos' ? 'selected' : ''}>⚠️ Aviso Mau Tempo</option>
              <option value="meteoromarinha" ${info.category === 'meteoromarinha' ? 'selected' : ''}>🌊 Meteoromarinha</option>
              <option value="ship" ${info.category === 'ship' ? 'selected' : ''}>🚢 Mensagens SHIP</option>
              <option value="carta_sinotica" ${info.category === 'carta_sinotica' ? 'selected' : ''}>🗺️ Carta Sinótica</option>
              <option value="pnboia" ${info.category === 'pnboia' ? 'selected' : ''}>🛟 Boias PNBOIA (CH-11)</option>
              <option value="cnpa" ${info.category === 'cnpa' ? 'selected' : ''}>🚨 Alerta CNPA (3 anos)</option>
              <option value="detalhe" ${info.category === 'detalhe' ? 'selected' : ''}>📋 Detalhe de Serviço</option>
            </select>
          </td>
          <td><input class="inline-input" type="date" style="width:128px;font-size:0.73rem;" value="${escapeHtml(info.refDate || '')}" onchange="atualizarCampoConfirmUpload(${idx},'refDate',this.value)" /></td>
          <td><span class="badge badge-info">${escapeHtml(tri)} • Ciclo ${escapeHtml(ciclo)}</span></td>
          <td><code style="font-size:0.70rem;word-break:break-all;">${escapeHtml(info.targetFolder || '')}</code>${info.detectedMeta ? `<div style="font-size:0.68rem;color:var(--text-muted);margin-top:2px;">${escapeHtml(info.detectedMeta)}</div>` : ''}</td>
        </tr>`;
      }).join('');
    }

    function cancelarConfirmacaoUpload() {
      pendingUploadBatch = null;
      fecharModal('confirmUploadDestBackdrop');
      const prog = document.getElementById('svcUpProgress');
      if (prog) prog.textContent = 'Salvamento cancelado — nenhum arquivo foi gravado.';
      mostrarToast('Cancelado: nenhum arquivo foi salvo.');
    }

    async function confirmarEnvioAnexosDestino() {
      if (!pendingUploadBatch || !pendingUploadBatch.items?.length) {
        fecharModal('confirmUploadDestBackdrop');
        return;
      }
      const batch = pendingUploadBatch;
      const selectedItems = (batch.items || []).filter(it => it && it.selected !== false);
      pendingUploadBatch = null;
      const btn = document.getElementById('btnConfirmUploadDest');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Salvando...'; }
      fecharModal('confirmUploadDestBackdrop');

      if (!selectedItems.length) {
        if (btn) { btn.disabled = false; btn.textContent = '✅ Confirmar e Salvar'; }
        const progEmpty = document.getElementById('svcUpProgress');
        if (progEmpty) progEmpty.textContent = '🛡️ Nenhum arquivo selecionado — itens fora do acervo não foram salvos.';
        mostrarToast('🛡️ Nenhum arquivo selecionado — arquivos fora do acervo não foram salvos.');
        return;
      }

      const { chamadoDeDentroDaSecao, origCategory, modoAcervo, autoSaved } = batch;
      const items = selectedItems;
      const prog = document.getElementById('svcUpProgress');
      if (prog && !chamadoDeDentroDaSecao) {
        prog.classList.add('visible');
        prog.textContent = `⏳ Enviando ${items.length} arquivo(s) para as pastas Ano/Mês na nuvem...`;
      }
      const autor = (typeof carregarPerfilChat === 'function' ? carregarPerfilChat()?.nome : '') || cloudSyncCfg?.terminal || 'Equipe de Serviço';
      let okCount = 0;
      let cloudFailCount = 0;
      let substituicoes = 0;
      let descartadosIdenticos = 0;
      let ignoredCnpaOld = 0;
      let backfilledHashCount = 0;
      const resumoNomes = [];
      const pastasDestinoSet = new Set();
      const novosAvisosInfo = [];
      let dispararAvisos = false;
      let dispararMeteoro = false;
      let okIndiceFinal = false;

      if (typeof iniciarHudProgressoSMM === 'function') {
        iniciarHudProgressoSMM('upload_nuvem', {
          title: '☁️ Enviando Arquivos ao Banco da Seção',
          step: `Enviando ${items.length} arquivo(s)...`,
          current: 0,
          total: items.length
        });
      }
      const folderProgV45 = {};
      items.forEach(it => {
        const anoP0 = String(it.info?.refDate || '').slice(0, 4) || '----';
        const mesP0 = String(it.info?.refDate || '').slice(5, 7) || '--';
        const kP0 = `${it.info?.category || 'outros'}::${anoP0}/${mesP0}`;
        if (!folderProgV45[kP0]) {
          folderProgV45[kP0] = { label: `${String(it.info?.category || '').toUpperCase()} • ${anoP0}/${mesP0}`, done: 0, total: 0, active: false };
        }
        folderProgV45[kP0].total++;
      });
      if (typeof atualizarProgressoPastasUploadV45 === 'function') atualizarProgressoPastasUploadV45(folderProgV45);
      try {
        for (let idxItem = 0; idxItem < items.length; idxItem++) {
          const it = items[idxItem];
          const { file, texto, info } = it;
          const kP = `${info.category || 'outros'}::${String(info.refDate || '').slice(0, 4) || '----'}/${String(info.refDate || '').slice(5, 7) || '--'}`;
          Object.values(folderProgV45).forEach(fp => { fp.active = false; });
          if (folderProgV45[kP]) folderProgV45[kP].active = true;
          if (typeof atualizarProgressoPastasUploadV45 === 'function') atualizarProgressoPastasUploadV45(folderProgV45);
          try {
            if (typeof atualizarHudProgressoSMM === 'function') {
              atualizarHudProgressoSMM('upload_nuvem', {
                current: idxItem + 1,
                total: items.length,
                step: info.sourceSubfolder ? `${info.sourceSubfolder}/${info.fileName}` : info.fileName
              });
            }
          if (info.category === 'cnpa' || info.category === 'alerta_cnpa') {
            const winCnpaUp = typeof obterJanelaRetencaoCnpa3AnosSMM === 'function' ? obterJanelaRetencaoCnpa3AnosSMM() : { anoMin: new Date().getFullYear() - 2, anoAtual: new Date().getFullYear() };
            const anoArqCnpa = parseInt(String(info.refDate || '').slice(0, 4), 10);
            if (anoArqCnpa && anoArqCnpa < winCnpaUp.anoMin) {
              ignoredCnpaOld++;
              if (folderProgV45[kP]) {
                folderProgV45[kP].done++;
                folderProgV45[kP].active = folderProgV45[kP].done < folderProgV45[kP].total;
                if (typeof atualizarProgressoPastasUploadV45 === 'function') atualizarProgressoPastasUploadV45(folderProgV45);
              }
              continue;
            }
          }
          const ab = (file && typeof file.arrayBuffer === 'function' && (file.size || 0) <= 15 * 1024 * 1024)
            ? await file.arrayBuffer()
            : null;
          let abUploadFinal = ab;
          let uploadMime = file.type || 'application/octet-stream';
          let uploadSize = file.size || 0;
          if (info.category === 'carta_sinotica' && abUploadFinal && typeof otimizarCartaSinoticaSePesadaSMM === 'function') {
            const optC = await otimizarCartaSinoticaSePesadaSMM(file, abUploadFinal);
            if (optC?.compressed && optC.bytes?.byteLength) {
              abUploadFinal = optC.bytes.buffer.slice(optC.bytes.byteOffset, optC.bytes.byteOffset + optC.bytes.byteLength);
              uploadMime = optC.mime || uploadMime;
              uploadSize = optC.bytes.byteLength;
              info.fileName = info.fileName.replace(/\.[^.]+$/, `.${optC.ext}`);
            }
          }
          const normTextoNovo = sanitizarTextoJsonb(texto || '', info.category === 'carta_sinotica' ? 600 : Number.MAX_SAFE_INTEGER);
          const contentHash = calcularHashConteudoArquivoSMM(abUploadFinal || ab, normTextoNovo);
          const ymNovo = String(info.refDate || '').slice(0, 7);

          const candKey = typeof chaveDedupArquivoV49 === 'function'
            ? chaveDedupArquivoV49({ category: info.category, refDate: info.refDate, fileName: info.fileName, originalName: info.originalName })
            : '';
          const dupIdx = (sectionData.files || []).findIndex(ex =>
            ex && ex.category === info.category && (
              ex.fileName === info.fileName ||
              (ex.originalName && ex.originalName === info.originalName && ex.refDate === info.refDate) ||
              (candKey && typeof chaveDedupArquivoV49 === 'function' && chaveDedupArquivoV49(ex) === candKey) ||
              (contentHash && ex.contentHash && ex.contentHash === contentHash && String(ex.refDate || '').slice(0, 7) === ymNovo)
            )
          );

          if (dupIdx >= 0) {
            const ex = sectionData.files[dupIdx];
            let ehIdentico = false;
            if (ex.contentHash && contentHash) {
              ehIdentico = (ex.contentHash === contentHash);
            } else if (ex.text && normTextoNovo) {
              ehIdentico = (ex.text === normTextoNovo) && (!ex.size || Number(ex.size) === Number(file.size || 0));
            } else {
              ehIdentico = (Number(ex.size || 0) > 0 && Number(ex.size) === Number(file.size || 0));
            }
            if (ehIdentico) {
              if (!ex.contentHash && contentHash) {
                ex.contentHash = contentHash;
                backfilledHashCount++;
                if (typeof sincronizarHashBackfillPastaCompV49 === 'function') {
                  sincronizarHashBackfillPastaCompV49(info.category, String(ex.refDate || info.refDate || '').slice(0, 7));
                }
              }
              descartadosIdenticos++;
              if (folderProgV45[kP]) {
                folderProgV45[kP].done++;
                folderProgV45[kP].active = folderProgV45[kP].done < folderProgV45[kP].total;
                if (typeof atualizarProgressoPastasUploadV45 === 'function') atualizarProgressoPastasUploadV45(folderProgV45);
              }
              continue;
            }
          }

          const ts = Date.now() + Math.floor(Math.random() * 999);
          const slug = info.fileName.replace(/[^\w.\-]/g, '_').slice(0, 60);
          const docKey = `sec-${info.category}-${info.refDate}-${slug}-${ts}`;

          if (info.category === 'avisos') {
            dispararAvisos = true;
            novosAvisosInfo.push({ numAviso: info.numAviso || '', periodo: ymNovo });
          }
          if (info.category === 'ship') { dispararAvisos = true; dispararMeteoro = true; }
          if (info.category === 'meteoromarinha') dispararMeteoro = true;

          const oldDocKey = dupIdx >= 0 ? sectionData.files[dupIdx].docKey : null;
          const oldStoragePath = dupIdx >= 0 ? (sectionData.files[dupIdx].storagePath || '') : '';

          let cloudSaved = false;
          let storagePath = '';
          let storageProvider = 'legacy_db';
          if (cloudSyncCfg?.url && cloudSyncCfg?.anonKey && file.size <= 15 * 1024 * 1024) {
            try {
              const abUpload = abUploadFinal || ab || (typeof file.arrayBuffer === 'function' ? await file.arrayBuffer() : null);
              if (abUpload) {
                if (typeof uploadArquivoStorageOuLegadoSMM === 'function') {
                  const up = await uploadArquivoStorageOuLegadoSMM('secao', docKey, abUpload, info.fileName, uploadMime, SECTION_ROOM_ID, autor);
                  cloudSaved = up.ok;
                  storagePath = up.storagePath || '';
                  storageProvider = up.storageMode || (storagePath ? 'supabase_storage' : 'legacy_db');
                  if (cloudSaved && oldDocKey && oldDocKey !== docKey && typeof excluirArquivoStorageOuLegadoSMM === 'function') {
                    excluirArquivoStorageOuLegadoSMM(oldDocKey, oldStoragePath, sectionData.files[dupIdx]?.storageProvider || '').catch(() => {});
                  }
                } else {
                  const b64 = arrayBufferParaBase64(abUpload);
                  const rDoc = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?on_conflict=doc_key`, {
                    method: 'POST',
                    headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
                      'Content-Type': 'application/json',
                      'Prefer': 'resolution=merge-duplicates,return=minimal'
                    }),
                    body: JSON.stringify({
                      doc_key: docKey,
                      room_id: SECTION_ROOM_ID,
                      file_name: info.fileName,
                      mime_type: uploadMime,
                      data_base64: b64,
                      uploaded_by: autor,
                      uploaded_at: new Date().toISOString()
                    })
                  });
                  cloudSaved = rDoc.ok;
                }
              }
            } catch (e) {}
          }
          if (!cloudSaved) cloudFailCount++;

          const novoObj = {
            id: 'sf_' + ts,
            docKey,
            storagePath,
            storageProvider,
            contentHash,
            refDate: info.refDate,
            category: info.category,
            fileName: info.fileName,
            originalName: info.originalName,
            targetFolder: info.targetFolder,
            sourceSubfolder: info.sourceSubfolder || '',
            detectedMeta: info.detectedMeta,
            numAviso: info.numAviso || '',
            tipoAviso: info.tipoAviso || '',
            areasDetectadas: info.areasDetectadas || [],
            isTemplate: Boolean(info.isTemplate),
            mimeType: uploadMime,
            size: uploadSize,
            text: normTextoNovo,
            cloudSaved,
            uploadedBy: autor,
            uploadedAt: new Date().toISOString()
          };
          if (dupIdx >= 0) {
            sectionData.files.splice(dupIdx, 1, novoObj);
            substituicoes++;
          } else {
            sectionData.files.unshift(novoObj);
          }
          if (info.category === 'detalhe' && typeof extrairDetalheServicoArquivoSMM === 'function' && typeof sincronizarDetalheParaEscalaPainelSMM === 'function') {
            const curYm = new Date().toISOString().slice(0, 7);
            const nextYm = new Date(Date.now() + 32 * 86400000).toISOString().slice(0, 7);
            const fileYm = String(info.refDate || '').slice(0, 7);
            if (items.length <= 4 || !fileYm || fileYm === curYm || fileYm === nextYm) {
              try {
                const detParsed = await extrairDetalheServicoArquivoSMM(novoObj, {
                  rawBytes: abUpload ? new Uint8Array(abUpload) : null,
                  forceReextract: true,
                  overwrite: true
                });
                if (detParsed && Object.keys(detParsed.days || {}).length) {
                  sincronizarDetalheParaEscalaPainelSMM(detParsed, {
                    fromUpload: true,
                    skipSectionSave: true,
                    sourceFileName: novoObj.fileName
                  });
                }
              } catch (_) {}
            }
          }
          if (typeof invalidarHashPastaCompV49 === 'function' && ymNovo) {
            invalidarHashPastaCompV49(info.category, ymNovo);
          }
            resumoNomes.push(info.fileName);
            const anoP = String(info.refDate || '').slice(0, 4);
            const mesP = String(info.refDate || '').slice(5, 7);
            if (anoP && mesP) pastasDestinoSet.add(`${anoP}/${PASTAS_MESES_OFICIAIS[mesP] || mesP}`);
            if (folderProgV45[kP]) {
              folderProgV45[kP].done++;
              folderProgV45[kP].active = folderProgV45[kP].done < folderProgV45[kP].total;
              if (typeof atualizarProgressoPastasUploadV45 === 'function') atualizarProgressoPastasUploadV45(folderProgV45);
            }
            okCount++;
            if (okCount > 0 && okCount % 25 === 0) {
              if (typeof atualizarHudProgressoSMM === 'function') {
                atualizarHudProgressoSMM('upload_nuvem', {
                  current: idxItem + 1,
                  total: items.length,
                  step: `Checkpoint na nuvem (${okCount}/${items.length})...`
                });
              }
              await salvarDadosSecaoNuvem({ skipMerge: true, isCheckpoint: true, silent: true });
              if (typeof smmYieldMainThread === 'function') await smmYieldMainThread();
            }
          } catch (errItem) {
            console.warn('[SMM Upload] Falha no arquivo:', info?.fileName, errItem);
          }
        }

        okIndiceFinal = (okCount > 0 || substituicoes > 0 || backfilledHashCount > 0)
          ? await salvarDadosSecaoNuvem()
          : true;
      } finally {
        if (typeof finalizarHudProgressoSMM === 'function') finalizarHudProgressoSMM('upload_nuvem');
        if (btn) { btn.disabled = false; btn.textContent = '✅ Confirmar e Salvar'; }
      }
      renderizarListaUploadsServico();
      if (sectionUnlocked) renderizarWorkspaceSecao();
      if ((okCount > 0 || substituicoes > 0) && typeof propagarAlteracaoSistemaSMM === 'function') {
        propagarAlteracaoSistemaSMM('arquivos');
      } else if (typeof buscarArquivosAtendimentoCliente === 'function' && document.getElementById('secSubAtendimento')?.classList.contains('active')) {
        buscarArquivosAtendimentoCliente();
      }

      // Anti-duplicação de rodada automática
      const normNumShort = s => {
        const m = String(s || '').trim().match(/^0*(\d+)/);
        return m ? m[1] : String(s || '').trim().toUpperCase();
      };
      let avisosJaNoDrive = false;
      let mesesJaNoDrive = [];
      if (novosAvisosInfo.length > 0 && novosAvisosInfo.every(a => a.numAviso && a.periodo)) {
        const todosPresentes = novosAvisosInfo.every(a => {
          const runDrv = (sectionData.runs || []).find(r => r.tipo === 'AVISOS' && r.origem === 'DRIVE_COLAB' && r.periodo === a.periodo);
          if (!runDrv) return false;
          return (runDrv.rows || []).some(rw => normNumShort(rw.numAviso) === normNumShort(a.numAviso));
        });
        if (todosPresentes) {
          avisosJaNoDrive = true;
          mesesJaNoDrive = Array.from(new Set(novosAvisosInfo.map(a => a.periodo)));
        }
      }

      const autoStatus = [];
      if (!modoAcervo && okIndiceFinal && sectionData?.autoCompareMeta?.enabled === true) {
        const querAv = Boolean(dispararAvisos && (sectionData.files || []).some(f => f.category === 'avisos') && (!avisosJaNoDrive || origCategory === 'ship'));
        const querMm = Boolean(dispararMeteoro && (sectionData.files || []).some(f => f.category === 'meteoromarinha'));
        if (querAv) autoStatus.push('Avisos');
        if (querMm) autoStatus.push('Meteoromarinha');
        if (querAv || querMm) {
          if (typeof agendarComparacaoIncrementalAutoSMM === 'function') {
            agendarComparacaoIncrementalAutoSMM({ avisos: querAv, meteoro: querMm, motivo: 'Novos arquivos anexados' });
          }
        }
      }

      const pastasList = Array.from(pastasDestinoSet);
      const pastasTxt = pastasList.length
        ? `${pastasList.slice(0, 3).join(', ')}${pastasList.length > 3 ? ` (+${pastasList.length - 3})` : ''}`
        : 'pasta oficial';
      const msgDup = substituicoes ? ` (${substituicoes} atualizado(s) por divergência)` : '';
      const msgIdent = descartadosIdenticos ? ` • ${descartadosIdenticos} idêntico(s) descartado(s) sem duplicar` : '';
      const msgDrive = !modoAcervo && avisosJaNoDrive && !autoStatus.includes('Avisos')
        ? ` • ℹ️ Todos já constam na rodada oficial do Drive (${mesesJaNoDrive.map(m => m.split('-').reverse().join('/')).join(', ')}); clique em "▶️ Rodar Comparação" se quiser reprocessar.`
        : '';
      const msgAcervo = modoAcervo ? ' • 📦 Modo acervo histórico: arquivado para busca rápida/.ZIP sem reprocessar comparações.' : '';
      const temFalhaNuvem = !okIndiceFinal || cloudFailCount > 0;
      const avisoFalha = !okIndiceFinal
        ? '⚠️ Arquivos lidos localmente, mas FALHA ao gravar índice no Supabase (clique em 🔄 Sincronizar ou confira se está logado como Supervisor).'
        : (cloudFailCount > 0 ? `⚠️ ${cloudFailCount} arquivo(s) não subiram para a nuvem — o índice foi salvo, mas revise a conexão.` : '');
      const somenteDescartados = okCount === 0 && substituicoes === 0 && descartadosIdenticos > 0;
      if (prog && !chamadoDeDentroDaSecao) {
        if (temFalhaNuvem) {
          prog.textContent = avisoFalha;
        } else if (somenteDescartados) {
          prog.textContent = `ℹ️ ${descartadosIdenticos} arquivo(s) já existia(m) com conteúdo idêntico e foi(foram) descartado(s) — mantida cópia única sem alterar comparações.`;
        } else {
          prog.textContent = `✅ ${okCount} arquivo(s) arquivado(s) em ${pastasTxt}${msgDup}${msgIdent}: ${resumoNomes.join(', ')}${autoStatus.length ? ` • 🤖 Auto-comparação incremental agendada: ${autoStatus.join(' + ')}!` : ''}${msgDrive}${msgAcervo}`;
        }
      }
      registrarLog(somenteDescartados
        ? `${descartadosIdenticos} arquivo(s) idêntico(s) descartado(s) sem duplicar.`
        : `${okCount} anexo(s) ${autoSaved ? 'arquivado(s)' : 'confirmado(s)'} em ${pastasTxt}${msgDup}${msgIdent}${temFalhaNuvem ? ' (COM ALERTA DE NUVEM)' : ''}.`);
      const msgCnpaOld = ignoredCnpaOld ? ` • 🧹 ${ignoredCnpaOld} CNPA > 3 anos ignorado(s)` : '';
      if (temFalhaNuvem) {
        mostrarToast(avisoFalha);
      } else if (somenteDescartados) {
        mostrarToast(`ℹ️ ${descartadosIdenticos} arquivo(s) idêntico(s) descartado(s) — mantida cópia única sem alterar comparações.${msgCnpaOld}`);
      } else {
        mostrarToast(autoSaved
          ? `📁 ${okCount} arquivo(s) salvo(s) na nuvem em ${pastasTxt}${msgDup}${msgIdent}${msgCnpaOld}!`
          : `✅ ${okCount} arquivo(s) salvo(s) na nuvem em ${pastasTxt}${msgDup}${msgIdent}${msgCnpaOld}!`);
      }
    }

    async function vincularEscalaAtualComoDetalhe() {
      const refDate = document.getElementById('svcUpDate')?.value || state.serviceDate || formatDateISO(new Date());
      const linhas = (state.schedule || []).map(s => `${s.date};${s.analistaNoite || ''};${s.analistaDia || ''};${s.operador || ''};${s.previsor || ''}`);
      const texto = 'DATA;ANALISTA_NOITE;ANALISTA_DIA;OPERADOR;PREVISOR\n' + linhas.join('\n');
      const ts = Date.now();
      sectionData.files.unshift({
        id: 'sf_' + ts,
        docKey: `sec-detalhe-${refDate}-escala_painel-${ts}`,
        refDate,
        category: 'detalhe',
        fileName: `Escala_SMM_Painel_${refDate}.csv`,
        mimeType: 'text/csv',
        size: texto.length,
        text: texto,
        cloudSaved: true,
        uploadedBy: cloudSyncCfg?.terminal || 'Painel SMM',
        uploadedAt: new Date().toISOString()
      });
      await salvarDadosSecaoNuvem();
      renderizarListaUploadsServico();
      mostrarToast(`⚡ Escala atual (${linhas.length} dias) vinculada como Detalhe de Serviço!`);
    }

    function atualizarBotaoSecaoUI() {
      if (typeof aplicarVisibilidadePorPerfilSupabaseV559 === 'function') {
        aplicarVisibilidadePorPerfilSupabaseV559();
      }
      const btn = document.getElementById('btnSectionLogin');
      if (!btn) return;
      if (sectionUnlocked) {
        btn.classList.add('is-unlocked');
        btn.innerHTML = '🔓 Seção (Ativa)';
        btn.title = 'Sessão da Área Exclusiva ativa — clique para voltar sem digitar senha novamente';
      } else {
        btn.classList.remove('is-unlocked');
        btn.innerHTML = '🔐 Seção';
        btn.title = 'Área Exclusiva da Seção (Login)';
      }
    }

    function abrirLoginSecao() {
      if (smmAuthSession?.access_token && !smmAuthSession.isSupervisor) {
        mostrarToast(`🔒 Logado como "${smmAuthSession.email}" (Equipe de Serviço). A Área Exclusiva exige a conta de Supervisor (supervisor@ch122.smm ou e-mail promovido no Supabase). Troque em ⚙️ Configurações.`);
        return;
      }
      if (sectionUnlocked || smmAuthSession?.isSupervisor) {
        sectionUnlocked = true;
        atualizarBotaoSecaoUI();
        abrirWorkspaceSecao();
        return;
      }
      document.getElementById('sectionPinInput').value = '';
      document.getElementById('sectionPinErr').textContent = '';
      document.getElementById('sectionLoginBackdrop').classList.add('open');
      setTimeout(() => document.getElementById('sectionPinInput')?.focus(), 80);
    }

    async function validarLoginSecao() {
      const pin = normalizarPinSecao(document.getElementById('sectionPinInput')?.value);
      if (!pin) { document.getElementById('sectionPinErr').textContent = 'Digite o código da seção.'; return; }
      await carregarDadosSecaoNuvem(false);
      const esperadoHash = sectionData.pinHash || '';
      const viaMaster = (typeof validarSenhaMestreV57 === 'function')
        ? await validarSenhaMestreV57(pin).catch(() => false)
        : false;
      if (!esperadoHash && !viaMaster) {
        document.getElementById('sectionPinErr').textContent = 'Faça login com a conta de Supervisor (supervisor@ch122.smm) para acessar a Área Exclusiva.';
        return;
      }
      if (viaMaster || sha256Hex(pin) === esperadoHash) {
        sectionUnlocked = true;
        try { sessionStorage.setItem(SECTION_UNLOCKED_SESSION_KEY, '1'); } catch (e) {}
        if (viaMaster) {
          if (typeof ativarModoAdminPorMestreV57 === 'function') ativarModoAdminPorMestreV57();
          if (typeof ativarDelegacaoSupPorMestreV57 === 'function') ativarDelegacaoSupPorMestreV57();
          if (typeof destravarOficiaisComChaveMestreSessaoV57 === 'function') {
            await destravarOficiaisComChaveMestreSessaoV57(pin).catch(() => {});
          }
        }
        atualizarBotaoSecaoUI();
        fecharModal('sectionLoginBackdrop');
        abrirWorkspaceSecao();
        mostrarToast(viaMaster
          ? '🔐 Sessão iniciada na Área Exclusiva com a Chave Mestre!'
          : '🔓 Sessão iniciada na Área Exclusiva da Seção! Alterne livremente até clicar em "🔒 Bloquear / Sair".');
      } else {
        document.getElementById('sectionPinErr').textContent = 'Código incorreto para a Área da Seção.';
        document.getElementById('sectionPinInput').value = '';
        document.getElementById('sectionPinInput').focus();
      }
    }

    let secMeteoroShowAll = false;
    if (typeof window !== 'undefined' && typeof window._smmBridgeLexicalGlobal === 'function') {
      window._smmBridgeLexicalGlobal('secMeteoroShowAll', () => secMeteoroShowAll, (v) => { secMeteoroShowAll = Boolean(v); });
    }

    function abrirWorkspaceSecao(_skipHist = false) {
      if (!_skipHist && typeof registrarPassoNavegacao === 'function') registrarPassoNavegacao();
      const mesAtual = (state.serviceDate || formatDateISO(new Date())).slice(0, 7);
      const mesesAv = typeof listarMesesDisponiveisSecaoSMM === 'function' ? listarMesesDisponiveisSecaoSMM('AVISOS') : [];
      const mesesMm = typeof listarMesesDisponiveisSecaoSMM === 'function' ? listarMesesDisponiveisSecaoSMM('METEOROMARINHA') : [];
      const perAvInit = mesesAv[0]?.ym || mesAtual;
      const perMmInit = mesesMm[0]?.ym || mesAtual;
      const avP = document.getElementById('secAvisosPeriod'); if (avP && !avP.value) avP.value = perAvInit;
      const mtP = document.getElementById('secMeteoroPeriod'); if (mtP && !mtP.value) mtP.value = perMmInit;
      atualizarBotaoSecaoUI();
      document.getElementById('sectionWorkspaceBackdrop').classList.add('open');
      renderizarWorkspaceSecao();
      if (typeof selecionarMesComparacaoSMM === 'function') {
        selecionarMesComparacaoSMM('AVISOS', avP?.value || perAvInit);
        selecionarMesComparacaoSMM('METEOROMARINHA', mtP?.value || perMmInit);
      } else {
        const runs = sectionData.runs || [];
        if (!currentAvisosRun || !runs.some(r => r.id === currentAvisosRun.id)) {
          currentAvisosRun = runs.find(r => r.tipo === 'AVISOS' && (r.rows || []).length > 0) || runs.find(r => r.tipo === 'AVISOS') || null;
        }
        if (!currentMeteoroRun || !runs.some(r => r.id === currentMeteoroRun.id)) {
          currentMeteoroRun = runs.find(r => r.tipo === 'METEOROMARINHA' && (r.rows || []).length > 0) || runs.find(r => r.tipo === 'METEOROMARINHA') || null;
        }
        if (currentAvisosRun) renderizarResultadoAvisos(currentAvisosRun);
        if (currentMeteoroRun) renderizarResultadoMeteoro(currentMeteoroRun);
      }
      if (typeof atualizarBotoesVoltarUI === 'function') atualizarBotoesVoltarUI();
      if (typeof verificarLembreteApresentacaoComando === 'function') verificarLembreteApresentacaoComando();
      if (typeof renderizarBannerAutoComparacaoSMM === 'function') renderizarBannerAutoComparacaoSMM();
      if ((typeof window !== 'undefined' && !window.__smmSectionCloudLoaded) || ((sectionData.files || []).length === 0 && smmAuthSession?.access_token)) {
        carregarDadosSecaoNuvem(false);
      } else if (sectionData?.autoCompareMeta?.enabled === true) {
        setTimeout(() => {
          if (sectionUnlocked && typeof verificarEDispararComparacaoDiariaSMM === 'function') {
            verificarEDispararComparacaoDiariaSMM();
          }
        }, 1800);
      }
    }

    function minimizarAreaSecao(_skipHist = false) {
      if (!_skipHist && typeof registrarPassoNavegacao === 'function') registrarPassoNavegacao();
      fecharModal('sectionWorkspaceBackdrop');
      atualizarBotaoSecaoUI();
      if (typeof atualizarBotoesVoltarUI === 'function') atualizarBotoesVoltarUI();
      mostrarToast('↩️ Área Comum aberta — sessão da Seção segue ativa. Clique em "🔓 Seção (Ativa)" para retornar.');
    }

    function fecharAreaSecao(motivoAuto = '') {
      sectionUnlocked = false;
      try { sessionStorage.removeItem(SECTION_UNLOCKED_SESSION_KEY); } catch (e) {}
      if (typeof auditReviewerSession !== 'undefined') {
        auditReviewerSession = { ativo: false, nome: '', drafts: {} };
      }
      limparCachesExclusivosNavegador(false);
      if (typeof bloquearSenhaOficiaisSecao === 'function') bloquearSenhaOficiaisSecao(true);
      atualizarBotaoSecaoUI();
      if (typeof atualizarVisibilidadeMonitorPorSessaoV50 === 'function') atualizarVisibilidadeMonitorPorSessaoV50();
      ['sectionWorkspaceBackdrop', 'secFichaBackdrop', 'adestPersonBackdrop', 'secOfficerPinBackdrop', 'secUserPwdBackdrop', 'secCursosBackdrop', 'secCustomFieldsBackdrop', 'secCryptoSetupBackdrop'].forEach(id => fecharModal(id));
      mostrarToast(motivoAuto || '🔒 Sessão encerrada — Área da Seção e fichas dos Oficiais bloqueadas.');
    }

    if (typeof window !== 'undefined') {
      window.getSectionDataV45 = () => sectionData;
    }

    function trocarSubAbaSecao(aba, _skipHist = false) {
      if ((aba === 'tarefas' || aba === 'usuarios') && typeof estaModoAdminAtivoV45 === 'function' && !estaModoAdminAtivoV45()) {
        if (typeof abrirModalAdminV45 === 'function') abrirModalAdminV45();
        mostrarToast('🔒 Função restrita ao Administrador. Informe a senha Admin.');
        return;
      }
      if (typeof window !== 'undefined') {
        window.estadoSecao = { ...(window.estadoSecao || {}), subTab: aba };
      }
      if (!_skipHist && typeof registrarPassoNavegacao === 'function') registrarPassoNavegacao();
      const auditTabTarget = (document.getElementById('secAuditModuleFilter')?.value === 'METEOROMARINHA') ? 'secTabMeteoro' : 'secTabAvisos';
      const map = {
        arquivos: ['secSubArquivos', 'secTabArquivos'],
        avisos: ['secSubAvisos', 'secTabAvisos'],
        meteoro: ['secSubMeteoro', 'secTabMeteoro'],
        cnpa: ['secSubCnpa', 'secTabCnpa'],
        auditoria: ['secSubAuditoria', auditTabTarget],
        graficos: ['secSubGraficos', 'secTabGraficos'],
        comando: ['secSubComando', 'secTabComando'],
        atendimento: ['secSubAtendimento', 'secTabAtendimento'],
        bpme: ['secSubBpme', 'secTabBpme'],
        historico: ['secSubHistorico', 'secTabHistorico'],
        tarefas: ['secSubTarefas', 'secTabTarefas'],
        secao122: ['secSubSecao122', 'secTabSecao122'],
        adestramento: ['secSubAdestramento', 'secTabAdestramento'],
        usuarios: ['secSubUsuarios', 'secTabUsuarios']
      };
      document.querySelectorAll('.section-subview').forEach(el => el.classList.remove('active'));
      document.querySelectorAll('#sectionWorkspaceBackdrop .section-ws-tabs .pill-btn').forEach(el => el.classList.remove('active'));
      const [viewId, tabId] = map[aba] || map.arquivos;
      document.getElementById(viewId)?.classList.add('active');
      document.getElementById(tabId)?.classList.add('active');
      const compBar = document.getElementById('secCompUnifiedTabsBar');
      if (compBar) compBar.style.display = 'none';
      if (aba === 'arquivos' && typeof renderizarExplorerBreadcrumbV48 === 'function') renderizarExplorerBreadcrumbV48();
      if (aba === 'avisos') {
        atualizarResumoEntradaAvisos();
        if (typeof renderizarSeletorArquivosCompV48 === 'function') renderizarSeletorArquivosCompV48('AVISOS');
      }
      if (aba === 'meteoro') {
        atualizarResumoEntradaMeteoro();
        if (typeof renderizarSeletorArquivosCompV48 === 'function') renderizarSeletorArquivosCompV48('METEOROMARINHA');
      }
      if (aba === 'cnpa' && typeof renderizarCnpaSecao === 'function') renderizarCnpaSecao();
      if (aba === 'auditoria' && typeof renderizarAuditoriaIncorretos === 'function') {
        renderizarAuditoriaIncorretos();
      }
      if (aba === 'graficos' && typeof renderizarGraficosSgq === 'function') renderizarGraficosSgq();
      if (aba === 'comando' && typeof renderizarPainelComando === 'function') renderizarPainelComando();
      if (aba === 'atendimento' && typeof abrirSubAbaAtendimentoCliente === 'function') {
        abrirSubAbaAtendimentoCliente();
        if (typeof sincronizarRespostasPesquisaAtendimentoV53 === 'function') {
          sincronizarRespostasPesquisaAtendimentoV53(true).catch(() => {});
        }
      }
      if (aba === 'bpme' && typeof renderizarCentralBpmeV56 === 'function') renderizarCentralBpmeV56('sec');
      if (aba === 'historico') renderizarHistoricoRodadasSecao();
      if (aba === 'tarefas') {
        renderizarTarefasSecao();
        if (typeof trocarSubPainelTarefas === 'function') trocarSubPainelTarefas(secTarefasInnerTab || 'geral');
      }
      if (aba === 'secao122' && typeof abrirSubAbaSecaoCH122 === 'function') abrirSubAbaSecaoCH122();
      if (aba === 'adestramento' && typeof abrirSubAbaAdestramento === 'function') abrirSubAbaAdestramento();
      if (aba === 'usuarios' && typeof abrirSubAbaUsuariosSecao === 'function') abrirSubAbaUsuariosSecao();
      if (typeof atualizarBotoesVoltarUI === 'function') atualizarBotoesVoltarUI();
      if (typeof sincronizarEstadoNavV51 === 'function') sincronizarEstadoNavV51();
    }

    function renderizarWorkspaceSecao() {
      renderizarArquivosSecao();
      atualizarResumoEntradaAvisos();
      atualizarResumoEntradaMeteoro();
      if (typeof atualizarBadgeAcervoCnpa === 'function') atualizarBadgeAcervoCnpa();
      if (document.getElementById('secSubCnpa')?.classList.contains('active') && typeof renderizarCnpaSecao === 'function') renderizarCnpaSecao();
      if (typeof atualizarBadgeAuditoriaIncorretos === 'function') atualizarBadgeAuditoriaIncorretos();
      if (document.getElementById('secSubAuditoria')?.classList.contains('active') && typeof renderizarAuditoriaIncorretos === 'function') renderizarAuditoriaIncorretos();
      if (document.getElementById('secSubGraficos')?.classList.contains('active') && typeof renderizarGraficosSgq === 'function') renderizarGraficosSgq();
      if (typeof atualizarBadgeAlertasComando === 'function') atualizarBadgeAlertasComando();
      if (typeof atualizarBadgesGovernanca === 'function') atualizarBadgesGovernanca();
      if (typeof atualizarBadgesAdestramento === 'function') atualizarBadgesAdestramento();
      if (document.getElementById('secSubComando')?.classList.contains('active') && typeof renderizarPainelComandoAtivo === 'function') renderizarPainelComandoAtivo();
      if (document.getElementById('secSubAtendimento')?.classList.contains('active') && typeof buscarArquivosAtendimentoCliente === 'function') buscarArquivosAtendimentoCliente();
      if (document.getElementById('secSubBpme')?.classList.contains('active') && typeof renderizarCentralBpmeV56 === 'function') renderizarCentralBpmeV56('sec');
      if (document.getElementById('secSubSecao122')?.classList.contains('active') && typeof renderizarPainelSecaoCH122 === 'function') renderizarPainelSecaoCH122();
      if (document.getElementById('secSubAdestramento')?.classList.contains('active') && typeof renderizarPainelAdestramento === 'function') renderizarPainelAdestramento();
      renderizarHistoricoRodadasSecao();
      renderizarTarefasSecao();
      if (document.getElementById('secSubTarefas')?.classList.contains('active') && typeof trocarSubPainelTarefas === 'function') trocarSubPainelTarefas(secTarefasInnerTab || 'geral');
    }

    let secFilesSelectedYear = 'ALL';
    if (typeof window !== 'undefined' && typeof window._smmBridgeLexicalGlobal === 'function') {
      window._smmBridgeLexicalGlobal('secFilesSelectedYear', () => secFilesSelectedYear, (v) => { secFilesSelectedYear = String(v || 'ALL'); });
    }

    function selecionarAnoArquivosSecao(yr) {
      secFilesSelectedYear = yr || 'ALL';
      const triSel = document.getElementById('secFilterTri');
      if (triSel) triSel.value = 'ALL';
      const mSel = document.getElementById('secFilterMonth');
      if (mSel) mSel.value = 'ALL';
      renderizarArquivosSecao();
    }

    function selecionarPastaMesArquivosSecao(ymVal) {
      const mSel = document.getElementById('secFilterMonth');
      if (mSel) mSel.value = ymVal || 'ALL';
      if (ymVal && ymVal !== 'ALL') {
        const triSel = document.getElementById('secFilterTri');
        if (triSel) triSel.value = 'ALL';
      }
      renderizarArquivosSecao();
    }

    function filtrarPastaInternaArquivos(cat) {
      const sel = document.getElementById('secFilterCat');
      if (sel) sel.value = cat || 'ALL';
      renderizarArquivosSecao();
    }

    let secAvisosSortDir = 'desc';

    function extrairChaveNumericaAviso(numOuFileName, refDate = '') {
      const s = String(numOuFileName || '').trim();
      const anoRef = parseInt(String(refDate || '').slice(0, 4), 10) || 0;
      const mSlash = s.match(/(\d{1,4})\s*\/\s*(\d{2,4})/);
      if (mSlash) {
        let yr = parseInt(mSlash[2], 10);
        if (yr < 100) yr += 2000;
        return { hasNum: true, ano: yr, num: parseInt(mSlash[1], 10) };
      }
      const mFile = s.match(/^(\d{1,4})[_\-\s]+(\d{2,4})\b/);
      if (mFile) {
        let yr = parseInt(mFile[2], 10);
        if (yr < 100) yr += 2000;
        if (yr >= 2000 && yr <= 2100) return { hasNum: true, ano: yr, num: parseInt(mFile[1], 10) };
      }
      const mLead = s.match(/^(\d{1,4})(?=[\s_\-A-Za-zÀ-ÿ]|$)/);
      if (mLead && !/^SN_/i.test(s) && !/^MODELO_/i.test(s)) {
        return { hasNum: true, ano: anoRef || 2026, num: parseInt(mLead[1], 10) };
      }
      return { hasNum: false, ano: anoRef || 0, num: -1 };
    }

    function compararAvisosNumerico(itemA, itemB, dir = secAvisosSortDir) {
      const ka = extrairChaveNumericaAviso(itemA.numAviso || itemA.fileName || itemA.originalName, itemA.refDate || itemA.periodo || itemA.dtIniISO);
      const kb = extrairChaveNumericaAviso(itemB.numAviso || itemB.fileName || itemB.originalName, itemB.refDate || itemB.periodo || itemB.dtIniISO);
      // Itens numerados sempre antes dos S/N ou Modelos
      if (ka.hasNum !== kb.hasNum) return ka.hasNum ? -1 : 1;
      const mult = dir === 'asc' ? 1 : -1;
      if (ka.hasNum && kb.hasNum) {
        if (ka.ano !== kb.ano) return (ka.ano - kb.ano) * mult;
        if (ka.num !== kb.num) return (ka.num - kb.num) * mult;
      }
      const da = String(itemA.refDate || itemA.dtIniISO || itemA.periodo || '');
      const db = String(itemB.refDate || itemB.dtIniISO || itemB.periodo || '');
      if (da !== db) return da.localeCompare(db) * mult;
      return String(itemA.area || itemA.fileName || '').localeCompare(String(itemB.area || itemB.fileName || ''), 'pt-BR');
    }

    function atualizarLabelsOrdemAvisos() {
      const lbl = secAvisosSortDir === 'asc' ? '↕️ Ordem: Cresc' : '↕️ Ordem: Desc';
      ['btnSecFilesSortDir', 'btnSecAvisosSortDir', 'btnSecAuditSortDir'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = lbl;
      });
    }

    function alternarOrdemNumericaAvisos() {
      secAvisosSortDir = secAvisosSortDir === 'desc' ? 'asc' : 'desc';
      atualizarLabelsOrdemAvisos();
      if (typeof renderizarArquivosSecao === 'function') renderizarArquivosSecao();
      if (typeof currentAvisosRun !== 'undefined' && currentAvisosRun && typeof renderizarResultadoAvisos === 'function') renderizarResultadoAvisos(currentAvisosRun);
      if (typeof renderizarAuditoriaIncorretos === 'function') renderizarAuditoriaIncorretos();
      mostrarToast(secAvisosSortDir === 'asc' ? '🔢 Avisos ordenados em ordem crescente (1 → 999).' : '🔢 Avisos ordenados em ordem decrescente (mais recentes no topo).');
    }

    function renderizarArquivosSecao() {
      atualizarLabelsOrdemAvisos();
      const files = sectionData.files || [];
      const driveRuns = (sectionData.runs || []).filter(r => r.origem === 'DRIVE_COLAB' && (r.rows || []).length > 0);
      const getMetaTriDt = dtStr => {
        const s = String(dtStr || '');
        const y = parseInt(s.slice(0, 4), 10) || 2026;
        const m = parseInt(s.slice(5, 7), 10) || 1;
        return { tri: obterTrimestreSgq(m), ciclo: String(obterAnoCicloSgq(y, m)), anoCal: String(y), mesNum: String(m).padStart(2, '0') };
      };

      // Unifica exclusivamente dados internos armazenados no Supabase (arquivos + rodadas consolidadas)
      const unified = [];
      let hiddenModelCountV49 = 0;
      let dupGroupedCountV49 = 0;
      const showModelsV49 = typeof window !== 'undefined' && typeof secFilesShowModelsV49 !== 'undefined'
        ? Boolean(secFilesShowModelsV49)
        : false;
      const seenDedupV49 = new Map();

      files.forEach(f => {
        if (!showModelsV49 && typeof ehArquivoModeloOuTesteV49 === 'function' && ehArquivoModeloOuTesteV49(f)) {
          hiddenModelCountV49++;
          return;
        }
        const mt = getMetaTriDt(f.refDate);
        const item = { kind: 'FILE', refDate: f.refDate || '', category: f.category, fileName: f.fileName, originalName: f.originalName, numAviso: f.numAviso || '', targetFolder: f.targetFolder || '', sourceSubfolder: f.sourceSubfolder || '', detectedMeta: f.detectedMeta || '', size: f.size || 0, uploadedBy: f.uploadedBy || 'Serviço', id: f.id, textDeferred: Boolean(f.textDeferred), cloudSaved: Boolean(f.cloudSaved), uploadedAt: f.uploadedAt || '', tri: mt.tri, ciclo: mt.ciclo, anoCal: mt.anoCal, mesNum: mt.mesNum, _dupCount: 1 };
        if (typeof chaveDedupArquivoV49 === 'function') {
          const dk = chaveDedupArquivoV49(item);
          if (seenDedupV49.has(dk)) {
            const prev = seenDedupV49.get(dk);
            prev._dupCount = (prev._dupCount || 1) + 1;
            dupGroupedCountV49++;
            return;
          }
          seenDedupV49.set(dk, item);
        }
        unified.push(item);
      });
      driveRuns.forEach(r => {
        const per = String(r.periodo || '');
        const dtRef = per.length >= 7 ? `${per.slice(0, 7)}-01` : '2026-01-01';
        const mt = getMetaTriDt(dtRef);
        const isAv = r.tipo === 'AVISOS';
        const pastaMes = PASTAS_MESES_OFICIAIS[mt.mesNum] || mt.mesNum;
        unified.push({
          kind: 'HIST_RUN',
          runId: r.id,
          runTipo: r.tipo,
          refDate: dtRef,
          periodo: per,
          category: 'drive_lote',
          origCatLabel: isAv ? '⚠️ Rodada Avisos' : '🌊 Rodada Meteoro.',
          fileName: `${isAv ? 'Avisos de Mau Tempo' : 'Meteoromarinha'} — ${mt.mesNum}/${mt.anoCal} (${r.rows.length} reg.)`,
          targetFolder: isAv ? `avisos/${mt.anoCal}/${pastaMes}/` : `meteoromarinha/${mt.anoCal}/${pastaMes}/`,
          detectedMeta: `Rodada consolidada salva na base interna (Supabase)`,
          size: 0,
          uploadedBy: 'Base Interna SMM',
          tri: mt.tri, ciclo: mt.ciclo, anoCal: mt.anoCal, mesNum: mt.mesNum
        });
      });

      if (typeof carregarAcervoCnpa === 'function') {
        const cnpaArch = carregarAcervoCnpa();
        (cnpaArch?.items || []).forEach(rec => {
          let dtRef = String(rec.emitidoISO || '').slice(0, 10);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dtRef)) {
            const mBr = String(rec.emitidoEm || '').match(/(\d{2})\/(\d{2})\/(\d{4})/);
            dtRef = mBr ? `${mBr[3]}-${mBr[2]}-${mBr[1]}` : `${rec.ano || new Date().getFullYear()}-01-01`;
          }
          const mt = getMetaTriDt(dtRef);
          const pastaMes = PASTAS_MESES_OFICIAIS[mt.mesNum] || mt.mesNum;
          const descFens = (rec.fenomenos || []).map(x => `${x.label} (${x.ocorreu})`).join(' • ');
          unified.push({
            kind: 'CNPA_ITEM',
            cnpaId: rec.id,
            id: `cnpa_arch_${rec.id}`,
            refDate: dtRef,
            category: 'cnpa',
            origCatLabel: '🚨 Alerta CNPA',
            fileName: `Alerta CNPA ${rec.controle || rec.id}`,
            originalName: rec.controle || '',
            numAviso: rec.controle || '',
            targetFolder: `cnpa/${mt.anoCal}/${pastaMes}/`,
            sourceSubfolder: '',
            detectedMeta: descFens || rec.resumoMetar || 'Alerta CNPA — Baía de Guanabara',
            size: 0,
            uploadedBy: 'Acervo CNPA (3 anos)',
            tri: mt.tri,
            ciclo: mt.ciclo,
            anoCal: mt.anoCal,
            mesNum: mt.mesNum,
            _dupCount: 1
          });
        });
      }

      const badge = document.getElementById('secFilesCountBadge');
      if (badge) badge.textContent = String(unified.length);

      const hygieneBar = document.getElementById('secFilesHygieneBarV49');
      if (hygieneBar) {
        if (hiddenModelCountV49 > 0 || dupGroupedCountV49 > 0) {
          hygieneBar.style.display = 'flex';
          const parts = [];
          if (hiddenModelCountV49 > 0) parts.push(`${hiddenModelCountV49} arquivo(s) de teste/modelo ocultos`);
          if (dupGroupedCountV49 > 0) parts.push(`${dupGroupedCountV49} cópia(s) duplicada(s) unificadas na exibição`);
          hygieneBar.innerHTML = `<span>ℹ️ ${escapeHtml(parts.join(' • '))}</span>
            <div style="display:flex;gap:8px;align-items:center;">
              ${hiddenModelCountV49 > 0 ? `<button type="button" class="btn btn-xs btn-ghost" onclick="alternarMostrarModelosArquivosV49()">Mostrar modelos</button>` : ''}
              ${dupGroupedCountV49 > 0 ? `<button type="button" class="btn btn-xs btn-ghost" data-admin-only="1" onclick="deduplicarAcervoArquivosNuvemV49()">Limpar duplicatas</button>` : ''}
            </div>`;
        } else {
          hygieneBar.style.display = 'none';
        }
      }

      const anosMap = {};
      unified.forEach(u => { anosMap[u.anoCal] = (anosMap[u.anoCal] || 0) + 1; });
      if (secFilesSelectedYear !== 'ALL' && !anosMap[secFilesSelectedYear]) secFilesSelectedYear = 'ALL';

      const byYear = secFilesSelectedYear === 'ALL' ? unified : unified.filter(u => u.anoCal === secFilesSelectedYear);

      const mesesMap = {};
      byYear.forEach(u => {
        const ym = String(u.refDate || '').slice(0, 7);
        if (ym && /^\d{4}-\d{2}$/.test(ym)) mesesMap[ym] = (mesesMap[ym] || 0) + 1;
      });
      const meses = Object.keys(mesesMap).sort().reverse();
      const mSel = document.getElementById('secFilterMonth');
      if (mSel) {
        const prev = mSel.value || 'ALL';
        mSel.innerHTML = `<option value="ALL">Todos meses (${meses.length})</option>` + meses.map(m => {
          const [yy, mm] = m.split('-');
          const pMes = PASTAS_MESES_OFICIAIS[mm] || mm;
          return `<option value="${m}">${yy} / ${pMes} (${mesesMap[m]})</option>`;
        }).join('');
        if (meses.includes(prev)) mSel.value = prev;
      }

      const triSel = document.getElementById('secFilterTri');
      const fTri = triSel?.value || 'ALL';
      const fCatAtual = document.getElementById('secFilterCat')?.value || 'ALL';
      if (typeof renderizarArvoreArquivosV49 === 'function') {
        renderizarArvoreArquivosV49(unified);
      }

      const fMes = document.getElementById('secFilterMonth')?.value || 'ALL';
      const fCat = document.getElementById('secFilterCat')?.value || 'ALL';
      const q = (document.getElementById('secFilesSearch')?.value || '').trim().toLowerCase();
      const filtered = byYear.filter(u => {
        if (fTri !== 'ALL' && u.tri !== fTri) return false;
        if (fMes !== 'ALL' && !String(u.refDate || '').startsWith(fMes)) return false;
        if (fCat !== 'ALL' && u.category !== fCat) return false;
        if (q && !`${u.fileName} ${u.targetFolder} ${u.category} ${u.uploadedBy}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const tb = document.getElementById('secFilesTableBody');
      if (!tb) return;
      const isInsideFolder = fCat !== 'ALL' && !q;
      const tblEl = document.getElementById('secFilesTableV49');
      if (tblEl) tblEl.classList.toggle('is-hide-cat-col', isInsideFolder);
      const colSpanTbl = isInsideFolder ? 6 : 7;

      if (!filtered.length) {
        const cloudState = typeof window !== 'undefined' ? window.__smmSectionCloudState : '';
        const authLost = cloudState === 'auth_expired' || !smmAuthSession?.access_token;
        const cloudErr = typeof window !== 'undefined' ? window.__smmSectionCloudError : '';
        const carregando = !authLost && typeof window !== 'undefined' && !window.__smmSectionCloudLoaded && cloudState !== 'error' && cloudState !== 'loaded';
        if (authLost) {
          tb.innerHTML = `<tr><td colspan="${colSpanTbl}"><div class="empty-state" style="padding:24px;">🔒 Sessão expirada ou desconectada — faça login novamente para acessar o acervo na nuvem. <button type="button" class="btn btn-xs btn-primary" style="margin-left:8px;" onclick="abrirTelaLoginSessaoExpiradaSMM()">🔑 Fazer Login Novamente</button></div></td></tr>`;
        } else if (cloudState === 'error') {
          tb.innerHTML = `<tr><td colspan="${colSpanTbl}"><div class="empty-state" style="padding:24px;">⚠️ Falha ao carregar o acervo da nuvem (${escapeHtml(cloudErr || 'erro de rede')}). <button type="button" class="btn btn-xs btn-info" style="margin-left:8px;" onclick="carregarDadosSecaoNuvem(true)">🔄 Tentar Novamente</button> <button type="button" class="btn btn-xs btn-ghost" style="margin-left:6px;" onclick="abrirTelaLoginSessaoExpiradaSMM()">🔑 Reconectar Sessão</button></div></td></tr>`;
        } else {
          tb.innerHTML = carregando
            ? `<tr><td colspan="${colSpanTbl}"><div class="empty-state" style="padding:22px;">⏳ Carregando acervo da nuvem (${(sectionData.files || []).length} índice(s))... <button type="button" class="btn btn-xs btn-info" style="margin-left:8px;" onclick="carregarDadosSecaoNuvem(true)">🔄 Recarregar Agora</button></div></td></tr>`
            : `<tr><td colspan="${colSpanTbl}"><div class="empty-state" style="padding:22px;">Nenhum arquivo nesta pasta ou filtro. Selecione outra categoria à esquerda ou clique em "＋ Importar". <button type="button" class="btn btn-xs btn-ghost" style="margin-left:8px;" onclick="carregarDadosSecaoNuvem(true)">🔄 Atualizar Nuvem</button></div></td></tr>`;
        }
        if (typeof renderizarExplorerBreadcrumbV48 === 'function') renderizarExplorerBreadcrumbV48();
        return;
      }
      const selIds = globalThis.__secSelectedFileIds || (globalThis.__secSelectedFileIds = new Set());
      const updateSelBar = () => {
        const bar = document.getElementById('secCompSelectionBar');
        const cntEl = document.getElementById('secCompSelCount');
        if (cntEl) cntEl.textContent = String(selIds.size);
        if (bar) bar.style.display = selIds.size > 0 ? 'flex' : 'none';
      };
      updateSelBar();

      const pagState = globalThis.__secFilesPag || (globalThis.__secFilesPag = { limit: 200, sig: '' });
      const sigFiltro = `${secFilesSelectedYear}|${fTri}|${fMes}|${fCat}|${q}|${secAvisosSortDir}`;
      if (pagState.sig !== sigFiltro) {
        pagState.sig = sigFiltro;
        pagState.limit = 200;
      }

      const grupos = {};
      filtered.forEach(u => {
        const key = `${u.anoCal}|${u.mesNum}`;
        if (!grupos[key]) grupos[key] = { anoCal: u.anoCal, mesNum: u.mesNum, tri: u.tri, ciclo: u.ciclo, items: [] };
        grupos[key].items.push(u);
      });
      const sortedKeys = Object.keys(grupos).sort((a, b) => {
        const [ya, ma] = a.split('|'); const [yb, mb] = b.split('|');
        if (yb !== ya) return Number(yb) - Number(ya);
        return Number(mb) - Number(ma);
      });

      let remainingRows = pagState.limit;
      let renderedCount = 0;
      const chunksHtml = [];
      for (let ki = 0; ki < sortedKeys.length; ki++) {
        if (remainingRows <= 0) break;
        const k = sortedKeys[ki];
        const g = grupos[k];
        // Ordenação numérica real para Avisos + cronológica para Meteoromarinha/Cartas/SHIP
        const mult = secAvisosSortDir === 'asc' ? 1 : -1;
        g.items.sort((a, b) => {
          if (a.category === 'avisos' && b.category === 'avisos') {
            return compararAvisosNumerico(a, b, secAvisosSortDir);
          }
          if (fCat === 'ALL' && a.category !== b.category) {
            const da = String(a.refDate || '');
            const db = String(b.refDate || '');
            if (da !== db) return da.localeCompare(db) * mult;
          }
          const da = String(a.refDate || '');
          const db = String(b.refDate || '');
          if (da !== db) return da.localeCompare(db) * mult;
          return String(a.fileName || '').localeCompare(String(b.fileName || ''), 'pt-BR', { numeric: true }) * mult;
        });
        const sliceItems = g.items.slice(0, remainingRows);
        remainingRows -= sliceItems.length;
        renderedCount += sliceItems.length;
        const pastaMesLbl = PASTAS_MESES_OFICIAIS[g.mesNum] || g.mesNum;
        const countLbl = sliceItems.length < g.items.length
          ? `${sliceItems.length} de ${g.items.length} documento(s)`
          : `${g.items.length} documento(s)`;
        const headerRow = `<tr class="files-tri-group-row"><td colspan="${colSpanTbl}">📁 ${escapeHtml(g.anoCal)} / ${escapeHtml(pastaMesLbl)} &nbsp;•&nbsp; ${escapeHtml(g.tri)} — ${countLbl}</td></tr>`;

        const renderFileRowHtml = u => {
          if (u.kind === 'CNPA_ITEM') {
            return `<tr style="background:rgba(168,85,247,0.06);">
              <td style="text-align:center;">—</td>
              <td class="mono">${escapeHtml(formatDateBR(u.refDate || ''))}</td>
              <td class="col-cat-v49"><span class="badge badge-info">${escapeHtml(u.origCatLabel)}</span></td>
              <td>
                <strong style="color:var(--text);">${escapeHtml(u.fileName)}</strong>
                ${u.detectedMeta ? `<div style="font-size:0.69rem;color:var(--text-muted);">${escapeHtml(u.detectedMeta)}</div>` : ''}
              </td>
              <td class="mono">Arte 960×720</td>
              <td>${escapeHtml(u.uploadedBy)}</td>
              <td style="white-space:nowrap;">
                <button class="btn btn-xs btn-info" onclick="abrirModalAcervoCnpa('${escapeHtml(u.cnpaId)}','galeria')" title="Ver arte e evidência do Alerta CNPA">👁️</button>
                <button class="btn btn-xs btn-danger" onclick="excluirAlertaCnpaAcervo('${escapeHtml(u.cnpaId)}');if(typeof renderizarArquivosSecao==='function')renderizarArquivosSecao()" title="Excluir Alerta CNPA">🗑️</button>
              </td>
            </tr>`;
          }
          if (u.kind === 'HIST_RUN' || u.kind === 'DRIVE_RUN') {
            return `<tr style="background:rgba(16,185,129,0.06);">
              <td style="text-align:center;">—</td>
              <td class="mono">${escapeHtml(u.mesNum)}/${escapeHtml(u.anoCal)}</td>
              <td class="col-cat-v49"><span class="badge badge-success">${escapeHtml(u.origCatLabel)}</span></td>
              <td>
                <strong style="color:var(--text);">${escapeHtml(u.fileName)}</strong>
                ${isInsideFolder ? '' : `<div style="font-size:0.69rem;color:var(--text-muted);">📁 <code>${escapeHtml(u.targetFolder)}</code> • ${escapeHtml(u.detectedMeta)}</div>`}
              </td>
              <td class="mono">Consolidado</td>
              <td>${escapeHtml(u.uploadedBy)}</td>
              <td style="white-space:nowrap;">
                <button class="btn btn-xs btn-primary" onclick="reabrirRodadaSecao('${u.runId}')" title="Abrir esta rodada comparada">📊 Abrir Rodada</button>
              </td>
            </tr>`;
          }
          const renomeado = u.originalName && u.originalName !== u.fileName;
          const badgeLeve = u.textDeferred ? ` <span class="badge badge-info" style="font-size:0.62rem;" title="Texto integral carregado sob demanda da nuvem">🗜️ Leve</span>` : '';
          const badgeDup = (u._dupCount || 1) > 1 ? ` <span class="badge badge-muted" style="font-size:0.62rem;" title="${u._dupCount} cópias idênticas agrupadas">×${u._dupCount}</span>` : '';
          const subMeta = isInsideFolder
            ? [u.detectedMeta || '', renomeado ? `← ${u.originalName}` : ''].filter(Boolean).join(' • ')
            : `📁 <code>${escapeHtml(u.targetFolder || '')}</code>${u.sourceSubfolder ? ` • 🗂️ <code>${escapeHtml(u.sourceSubfolder)}</code>` : ''}${u.detectedMeta ? ` • ${escapeHtml(u.detectedMeta)}` : ''}${renomeado ? ` • <i>← ${escapeHtml(u.originalName)}</i>` : ''}`;
          const isChecked = selIds.has(u.id);
          return `<tr class="${isChecked ? 'is-row-done' : ''}">
            <td style="text-align:center;"><input type="checkbox" class="sec-file-select-chk" ${isChecked ? 'checked' : ''} onchange="alternarSelecaoArquivoSecaoV45('${u.id}', this.checked)" title="Selecionar para comparação" /></td>
            <td class="mono">${escapeHtml(formatDateBR(u.refDate || ''))}</td>
            <td class="col-cat-v49"><span class="badge badge-info">${escapeHtml(formatarCategoriaAnexo(u.category))}</span>${badgeLeve}</td>
            <td>
              <strong style="color:var(--text);">${escapeHtml(u.fileName)}</strong>${badgeDup}${isInsideFolder ? badgeLeve : ''}
              ${subMeta ? `<div style="font-size:0.69rem;color:var(--text-muted);">${isInsideFolder ? escapeHtml(subMeta) : subMeta}</div>` : ''}
            </td>
            <td class="mono">${Math.max(1, Math.round((u.size || 0) / 1024))} KB</td>
            <td>${escapeHtml(u.uploadedBy || 'Serviço')}</td>
            <td style="white-space:nowrap;">
              <button class="btn btn-xs btn-info" onclick="visualizarTextoAnexoSecao('${u.id}')" title="Visualizar arquivo">👁️</button>
              <button class="btn btn-xs" onclick="baixarAnexoSecaoNuvem('${u.id}')" title="Baixar original">⬇️</button>
              <button class="btn btn-xs btn-danger" onclick="excluirAnexoSecao('${u.id}')" title="Excluir anexo">🗑️</button>
            </td>
          </tr>`;
        };

        let bodyRowsHtml = '';
        if (fCat === 'ALL') {
          const catOrder = ['avisos', 'meteoromarinha', 'ship', 'detalhe', 'carta_sinotica', 'pnboia', 'cnpa', 'planilhas', 'drive_lote'];
          const catLabels = {
            avisos: '⚠️ Avisos de Mau Tempo',
            meteoromarinha: '🌊 Meteoromarinha (00Z / 12Z)',
            ship: '🚢 Mensagens SHIP / Navios',
            detalhe: '📋 Detalhes de Serviço',
            carta_sinotica: '🗺️ Cartas Sinóticas',
            pnboia: '🛟 Boias PNBOIA (CH-11)',
            cnpa: '🚨 Alertas CNPA (últ. 3 anos)',
            planilhas: '📊 Planilhas Geradas (Sistema)',
            drive_lote: '📊 Rodadas Consolidadas'
          };
          const ymKey = `${g.anoCal}-${g.mesNum}`;
          const byCat = {};
          sliceItems.forEach(u => {
            const ck = u.category || 'outros';
            if (!byCat[ck]) byCat[ck] = [];
            byCat[ck].push(u);
          });
          const catKeys = [...catOrder.filter(c => byCat[c]), ...Object.keys(byCat).filter(c => !catOrder.includes(c))];
          bodyRowsHtml = catKeys.map(ck => {
            const arr = byCat[ck];
            arr.sort((a, b) => {
              if (ck === 'avisos') return compararAvisosNumerico(a, b, secAvisosSortDir);
              const da = String(a.refDate || ''), db = String(b.refDate || '');
              if (da !== db) return da.localeCompare(db) * mult;
              return String(a.fileName || '').localeCompare(String(b.fileName || ''), 'pt-BR', { numeric: true }) * mult;
            });
            const subHdr = `<tr class="files-cat-subgroup-row-v49"><td colspan="${colSpanTbl}"><div class="smm-cat-sub-bar-v49"><span>${escapeHtml(catLabels[ck] || ck)} <span class="badge badge-muted" style="margin-left:4px;">${arr.length}</span></span><button type="button" class="btn btn-xs btn-ghost" onclick="selecionarItemArvoreArquivosV49('${escapeHtml(ck)}','${escapeHtml(ymKey)}','mes')">Abrir pasta →</button></div></td></tr>`;
            return subHdr + arr.map(renderFileRowHtml).join('');
          }).join('');
        } else {
          bodyRowsHtml = sliceItems.map(renderFileRowHtml).join('');
        }
        chunksHtml.push(headerRow + bodyRowsHtml);
      }
      if (filtered.length > renderedCount) {
        chunksHtml.push(`<tr><td colspan="${colSpanTbl}" style="text-align:center;padding:14px;background:rgba(2,132,199,0.06);">
          <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:8px;">Exibindo <strong>${renderedCount}</strong> de <strong>${filtered.length}</strong> registro(s) nesta visão (paginação automática para fluidez do navegador).</div>
          <button type="button" class="btn btn-xs btn-primary" onclick="carregarMaisArquivosSecaoSMM()">📄 Carregar mais 200</button>
          <button type="button" class="btn btn-xs" style="margin-left:6px;" onclick="mostrarTodosArquivosSecaoSMM(${filtered.length})">📚 Mostrar todos (${filtered.length})</button>
        </td></tr>`);
      }
      tb.innerHTML = chunksHtml.join('');
      if (typeof renderizarExplorerBreadcrumbV48 === 'function') renderizarExplorerBreadcrumbV48();
    }

    function alternarSelecaoArquivoSecaoV45(id, checked) {
      const selIds = globalThis.__secSelectedFileIds || (globalThis.__secSelectedFileIds = new Set());
      if (checked) selIds.add(id); else selIds.delete(id);
      const cntEl = document.getElementById('secCompSelCount');
      const bar = document.getElementById('secCompSelectionBar');
      if (cntEl) cntEl.textContent = String(selIds.size);
      if (bar) bar.style.display = selIds.size > 0 ? 'flex' : 'none';
    }

    function limparSelecaoArquivosSecaoV45() {
      const selIds = globalThis.__secSelectedFileIds || (globalThis.__secSelectedFileIds = new Set());
      selIds.clear();
      renderizarArquivosSecao();
    }

    async function compararArquivosSelecionadosV45() {
      const selIds = Array.from(globalThis.__secSelectedFileIds || []);
      if (!selIds.length) {
        mostrarToast('⚠️ Selecione pelo menos um arquivo de Aviso ou Meteoromarinha para comparar.');
        return;
      }
      const chosen = (sectionData.files || []).filter(f => selIds.includes(f.id) && !f.isTemplate);
      const avSel = chosen.filter(f => f.category === 'avisos');
      const mmSel = chosen.filter(f => f.category === 'meteoromarinha');
      if (!avSel.length && !mmSel.length) {
        mostrarToast('⚠️ Os arquivos selecionados não são Avisos nem Meteoromarinha. Selecione ao menos um boletim ou aviso.');
        return;
      }
      const targetTipo = avSel.length >= mmSel.length ? 'AVISOS' : 'METEOROMARINHA';
      const targetArr = targetTipo === 'AVISOS' ? avSel : mmSel;
      const targetIds = targetArr.map(x => x.id);

      if (typeof globalThis.coletarPacoteAutoComparacaoV66 === 'function' && globalThis.compMultiStateV49?.[targetTipo]) {
        const pkg = globalThis.coletarPacoteAutoComparacaoV66(targetTipo, { fileIds: targetIds });
        const mst = globalThis.compMultiStateV49[targetTipo];
        mst.selectedMonths = new Set();
        mst.selectedDays = new Set(pkg.days || []);
        mst.selectedFileIds = new Set(targetIds);
        const perTop = (pkg.months && pkg.months.length) ? [...pkg.months].sort().reverse()[0] : String(targetArr[0].refDate || '').slice(0, 7);
        const inp = document.getElementById(targetTipo === 'AVISOS' ? 'secAvisosPeriod' : 'secMeteoroPeriod');
        if (inp && perTop) inp.value = perTop;
        trocarSubAbaSecao(targetTipo === 'AVISOS' ? 'avisos' : 'meteoro');
        if (typeof globalThis.renderizarSeletorArquivosCompV48 === 'function') globalThis.renderizarSeletorArquivosCompV48(targetTipo);
        if (typeof globalThis.executarLoteComparacaoColabV49 === 'function') {
          await globalThis.executarLoteComparacaoColabV49(targetTipo);
          return;
        }
      }

      const per = String(targetArr[0].refDate || '').slice(0, 7);
      const inp = document.getElementById(targetTipo === 'AVISOS' ? 'secAvisosPeriod' : 'secMeteoroPeriod');
      if (inp && per) inp.value = per;
      trocarSubAbaSecao(targetTipo === 'AVISOS' ? 'avisos' : 'meteoro');
      if (targetTipo === 'AVISOS') {
        await executarComparacaoAvisosWeb(false, { periodo: per, selectedIds: targetIds, confirmedPartial: true, forceFull: true });
      } else {
        await executarComparacaoMeteoroWeb(false, { periodo: per, selectedIds: targetIds, confirmedPartial: true, forceFull: true });
      }
    }

    function carregarMaisArquivosSecaoSMM() {
      const pagState = globalThis.__secFilesPag || (globalThis.__secFilesPag = { limit: 200, sig: '' });
      pagState.limit += 200;
      renderizarArquivosSecao();
    }

    function mostrarTodosArquivosSecaoSMM(total) {
      const pagState = globalThis.__secFilesPag || (globalThis.__secFilesPag = { limit: 200, sig: '' });
      pagState.limit = Math.max(200, Number(total) || 50000);
      renderizarArquivosSecao();
    }

    async function visualizarTextoAnexoSecao(id, opts = {}) {
      if (typeof abrirVisualizadorArquivoSecaoV45 === 'function') {
        return await abrirVisualizadorArquivoSecaoV45(id, opts);
      }
      const f = (sectionData.files || []).find(x => x.id === id);
      if (!f) return;
      document.getElementById('secFilePreviewTitle').textContent = `👁️ ${f.fileName} (${formatarCategoriaAnexo(f.category)} • ${formatDateBR(f.refDate)})`;
      const prevEl = document.getElementById('secFilePreviewText');
      document.getElementById('secFilePreviewBox').style.display = 'block';
      if (f.textDeferred || !f.text) {
        prevEl.textContent = '⏳ Carregando texto completo do arquivo na nuvem...';
        const txt = await garantirTextoCompletoArquivoSecaoSMM(f);
        prevEl.textContent = txt || '(Sem texto extraído)';
      } else {
        prevEl.textContent = f.text || '(Sem texto extraído)';
      }
    }

    async function baixarAnexoSecaoNuvem(id) {
      const f = (sectionData.files || []).find(x => x.id === id);
      if (!f) return;
      if (cloudSyncCfg?.url && cloudSyncCfg?.anonKey && (f.storagePath || f.docKey)) {
        try {
          if (typeof baixarArquivoStorageOuLegadoSMM === 'function') {
            const dl = await baixarArquivoStorageOuLegadoSMM(f.docKey, f.storagePath || '', f.storageProvider || '');
            if (dl && dl.bytes && dl.bytes.length) {
              const blob = new Blob([dl.bytes], { type: dl.mimeType || f.mimeType || 'application/octet-stream' });
              const u = URL.createObjectURL(blob);
              const a = document.createElement('a'); a.href = u; a.download = f.fileName || dl.fileName || 'arquivo';
              document.body.appendChild(a); a.click(); a.remove();
              setTimeout(() => URL.revokeObjectURL(u), 8000);
              return;
            }
          }
        } catch (e) {}
      }
      baixarArquivo(`${f.fileName}.txt`, f.text || '', 'text/plain;charset=utf-8');
    }

    function excluirAnexoSecao(id) {
      const f = (sectionData.files || []).find(x => x.id === id);
      if (!f) return;
      abrirConfirmacao('🗑️ Excluir Arquivo', `Mover "${f.fileName}" para a Lixeira? (Você poderá restaurar se excluiu por engano.)`, async () => {
        if (typeof enviarParaLixeiraSMM === 'function') {
          enviarParaLixeiraSMM({ tipo: 'ARQUIVO_SECAO', titulo: f.fileName, detalhe: `${formatarCategoriaAnexo(f.category)} • ${f.refDate || '—'}`, payload: f });
        }
        sectionData.files = sectionData.files.filter(x => x.id !== id);
        if (typeof invalidarHashPastaCompV49 === 'function') {
          invalidarHashPastaCompV49(f.category, String(f.refDate || '').slice(0, 7));
        }
        await salvarDadosSecaoNuvem();
        renderizarWorkspaceSecao();
        if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('arquivos');
        mostrarToast('🗑️ Arquivo movido para a Lixeira (recuperável).');
      }, 'Mover p/ Lixeira', true);
    }

    const METAREA_V_CENTROS = {
      'ALFA': [-32.0, -48.5],
      'BRAVO': [-27.0, -43.0],
      'CHARLIE': [-25.0, -45.5],
      'DELTA': [-21.5, -38.5],
      'ECHO': [-17.0, -36.5],
      'FOXTROT': [-8.5, -33.5],
      'GOLF': [-2.5, -37.5],
      'HOTEL': [2.5, -45.0],
      'SUL OCEÂNICA': [-25.5, -28.0],
      'NORTE OCEÂNICA': [-5.0, -27.0]
    };
    const METAREA_V_ORDEM = Object.keys(METAREA_V_CENTROS);
    const MESES_NAVAL_MAP = { JAN:0, FEV:1, FEB:1, MAR:2, ABR:3, APR:3, MAI:4, MAY:4, JUN:5, JUL:6, AGO:7, AUG:7, SET:8, SEP:8, OUT:9, OCT:9, NOV:10, DEZ:11, DEC:11 };

    function normTxtSemAcento(s) {
      return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    }

    function nosParaBeaufortWeb(kt) {
      const v = Number(kt) || 0;
      if (v < 1) return 0; if (v <= 3) return 1; if (v <= 6) return 2; if (v <= 10) return 3;
      if (v <= 16) return 4; if (v <= 21) return 5; if (v <= 27) return 6; if (v <= 33) return 7;
      if (v <= 40) return 8; if (v <= 47) return 9; if (v <= 55) return 10; if (v <= 63) return 11;
      return 12;
    }

    // Polígonos oficiais da METAREA V (lon, lat) — NORMAM-701/DHN / comparacao_avisos.py
    const POLIGONOS_METAREA_V = {
      'ALFA': [[-53.37,-33.73],[-48.00,-35.83],[-43.00,-31.00],[-48.82,-28.60],[-49.72,-29.33],[-50.20,-30.18],[-52.10,-32.03]],
      'CHARLIE': [[-48.82,-28.60],[-42.00,-23.01],[-43.17,-22.95],[-44.71,-23.22],[-46.33,-23.96],[-47.92,-25.01],[-48.50,-25.52],[-48.66,-26.90],[-48.55,-27.60]],
      'BRAVO': [[-48.82,-28.60],[-43.00,-31.00],[-38.00,-26.00],[-42.00,-23.01]],
      'DELTA': [[-42.00,-23.01],[-38.00,-26.00],[-33.00,-21.00],[-39.20,-17.77],[-39.75,-18.71],[-40.29,-20.31],[-41.05,-22.04]],
      'ECHO': [[-39.20,-17.77],[-33.00,-21.00],[-33.00,-15.00],[-38.53,-13.02],[-39.03,-14.79],[-39.06,-16.45]],
      'FOXTROT': [[-38.53,-13.02],[-33.00,-15.00],[-29.00,-3.00],[-35.20,-5.75],[-34.87,-8.05],[-35.73,-9.66],[-37.05,-10.95]],
      'GOLF': [[-35.20,-5.75],[-29.00,-3.00],[-38.00,2.00],[-44.30,-2.48],[-41.77,-2.90],[-38.52,-3.72],[-35.48,-5.16]],
      'HOTEL': [[-44.30,-2.48],[-38.00,2.00],[-49.00,7.00],[-51.55,4.43],[-49.92,1.68],[-48.50,-1.45],[-46.10,-1.20]],
      'SUL OCEÂNICA': [[-33.00,-15.00],[-20.00,-15.00],[-20.00,-35.83],[-48.00,-35.83],[-43.00,-31.00],[-38.00,-26.00],[-33.00,-21.00]],
      'NORTE OCEÂNICA': [[-33.00,-15.00],[-20.00,-15.00],[-20.00,7.00],[-49.00,7.00],[-38.00,2.00],[-29.00,-3.00]]
    };
    const ORDEM_AREAS_COSTEIRAS = ['ALFA','CHARLIE','DELTA','ECHO','FOXTROT','GOLF','HOTEL'];
    const MARCOS_COSTEIROS_CHM = [
      ['CHUI','ALFA'],['RIO GRANDE','ALFA'],['PELOTAS','ALFA'],['MOSTARDAS','ALFA'],['MOSTARDA','ALFA'],['TRAMANDAI','ALFA'],['TORRES','ALFA'],['SANTA MARTA','ALFA'],['JAGUARUNA','ALFA'],
      ['LAGUNA','CHARLIE'],['IMBITUBA','CHARLIE'],['GAROPABA','CHARLIE'],['FLORIANOPOLIS','CHARLIE'],['ITAJAI','CHARLIE'],['NAVEGANTES','CHARLIE'],['PARANAGUA','CHARLIE'],['CANANEIA','CHARLIE'],['SANTOS','CHARLIE'],['SAO SEBASTIAO','CHARLIE'],['ILHABELA','CHARLIE'],['UBATUBA','CHARLIE'],['PARATY','CHARLIE'],['ILHA GRANDE','CHARLIE'],['ANGRA DOS REIS','CHARLIE'],['ITAGUAI','CHARLIE'],['RIO DE JANEIRO','CHARLIE'],['NITEROI','CHARLIE'],['ARRAIAL DO CABO','CHARLIE'],
      ['CABO FRIO','DELTA'],['BUZIOS','DELTA'],['MACAE','DELTA'],['SAO TOME','DELTA'],['CAMPOS','DELTA'],['SAO FRANCISCO DE ITABAPOANA','DELTA'],['MARATAIZES','DELTA'],['ITAOCA','DELTA'],['VITORIA','DELTA'],['SAO MATEUS','DELTA'],
      ['ABROLHOS','ECHO'],['CARAVELAS','ECHO'],['ALCOBACA','ECHO'],['PORTO SEGURO','ECHO'],['ILHEUS','ECHO'],['MARAU','ECHO'],['SALVADOR','ECHO'],
      ['ITAPUA','FOXTROT'],['ARACAJU','FOXTROT'],['MACEIO','FOXTROT'],['SUAPE','FOXTROT'],['RECIFE','FOXTROT'],['JOAO PESSOA','FOXTROT'],['NATAL','FOXTROT'],
      ['TOUROS','GOLF'],['CALCANHAR','GOLF'],['FORTALEZA','GOLF'],['PARNAIBA','GOLF'],['SAO LUIS','GOLF'],
      ['ALCANTARA','HOTEL'],['BRAGANCA','HOTEL'],['BELEM','HOTEL'],['MARAJO','HOTEL'],['MACAPA','HOTEL'],['OIAPOQUE','HOTEL']
    ];

    function pontoEmPoligono(lon, lat, poly) {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1];
        const xj = poly[j][0], yj = poly[j][1];
        const intersect = ((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    }

    function distPontoSegmento(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1;
      if (dx === 0 && dy === 0) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function pontoNaAreaMetarea(lon, lat, poly, tol = 0.35) {
      if (pontoEmPoligono(lon, lat, poly)) return true;
      for (let i = 0; i < poly.length; i++) {
        const p1 = poly[i], p2 = poly[(i + 1) % poly.length];
        if (distPontoSegmento(lon, lat, p1[0], p1[1], p2[0], p2[1]) <= tol) return true;
      }
      return false;
    }

    function enquadrarAreaMetareaSimples(lat, lon) {
      if (lat == null || lon == null || isNaN(lat) || isNaN(lon)) return [];
      const oceanicas = new Set(['BRAVO', 'SUL OCEÂNICA', 'NORTE OCEÂNICA']);
      return METAREA_V_ORDEM.filter(a => {
        const poly = POLIGONOS_METAREA_V[a];
        if (pontoEmPoligono(lon, lat, poly)) return true;
        if (oceanicas.has(a)) return false;
        return pontoNaAreaMetarea(lon, lat, poly, 0.25);
      });
    }

    function decodificarMensagensShip(textosArray) {
      const obs = [];
      const reMsg = /99(\d{3})\s+([1357])(\d{4})\s+(\d)(\d{2})(\d{2})\s+(\d{1,2}\/|\/|\d)(\d{2})(\d{2})([^=]*)/g;
      (textosArray || []).forEach(txt => {
        const clean = String(txt || '').replace(/\r?\n/g, ' ').replace(/\s+/g, ' ');
        let m;
        while ((m = reMsg.exec(clean)) !== null) {
          const latRaw = parseInt(m[1], 10) / 10.0;
          const qc = parseInt(m[2], 10);
          const lonRaw = parseInt(m[3], 10) / 10.0;
          const lat = (qc === 3 || qc === 5) ? -latRaw : latRaw;
          const lon = (qc === 5 || qc === 7) ? -lonRaw : lonRaw;
          const ffStr = m[9];
          const ffKt = /^\d{2}$/.test(ffStr) ? parseInt(ffStr, 10) : null;
          const ddStr = m[8];
          const ddDeg = /^\d{2}$/.test(ddStr) ? parseInt(ddStr, 10) * 10 : null;
          let hsM = null;
          const mw = String(m[10] || '').match(/\b2\d{2}(\d{2})\b/);
          if (mw) hsM = parseInt(mw[1], 10) * 0.5;
          const areas = enquadrarAreaMetareaSimples(lat, lon);
          if (!areas.length) continue;
          const before = clean.slice(Math.max(0, m.index - 32), m.index);
          const md = before.match(/\b(\d{2})(\d{2})[0134]\b/);
          obs.push({
            day: md ? parseInt(md[1], 10) : null,
            hour: md ? parseInt(md[2], 10) : null,
            lat, lon, areas,
            ddDeg, windKt: ffKt, bft: ffKt != null ? nosParaBeaufortWeb(ffKt) : null,
            waveM: hsM,
            raw: m[0].slice(0, 60)
          });
        }
      });
      return obs;
    }

    function extrairBlocoPortuguesAvisoSMM(fullNorm) {
      const s = String(fullNorm || '');
      const idxEng = s.search(/\b(?:METAREA\s+V\s+WARNING|WARNING\s+NR|NEAR\s+GALE|GALE\s+WARNING|SEVERE\s+WEATHER|SEA\s+WARNING|ROUGH(?:\s*\/\s*VERY\s+ROUGH)?\s+SEA|HIGH\s+SEAS|STORM\s+WARNING|FOG\s+WARNING|SWELL\s+WARNING|CANCELLATION\s+OF\s+WARNING)\b/);
      const idxPt = s.search(/\b(?:METAREA\s+V\s+AVISO|AVISO\s+(?:NR|N[º°O.]|NUMERO)\s*[:.\-]?\s*\d|AVISO\s+DE\s+(?:VENTO|MAR|RESSACA|TEMPESTADE|NEVOEIRO|BAIXA\s+VISIBILIDADE|CICLONE|DEPRESSAO)|AVISO\s+ESPECIAL\b|CANCELAMENTO\s+(?:DE\s+)?AVISO|EMITIDO\s+(?:AS|EM)\b)/);
      if (idxEng >= 0 && idxPt >= 0) {
        let out = '';
        if (idxPt < idxEng) {
          out = s.slice(0, idxEng);
        } else {
          // Nos modelos 2022-2025 o bloco em inglês precede o bloco em português
          const before = s.slice(Math.max(0, idxPt - 40), idxPt);
          const mMet = before.match(/METAREA\s+V\s*$/);
          out = s.slice(mMet ? (idxPt - mMet[0].length) : idxPt);
        }
        if (out.trim().length >= 90) return out;
      }
      return s;
    }
    if (typeof window !== 'undefined') window.extrairBlocoPortuguesAvisoSMM = extrairBlocoPortuguesAvisoSMM;
    if (typeof globalThis !== 'undefined') globalThis.extrairBlocoPortuguesAvisoSMM = extrairBlocoPortuguesAvisoSMM;

    function _syncIsolarCorpoAviso(txtNorm) {
      let s = String(txtNorm || '');
      s = s.split(/VALID[OA]\s+AT[ÉE]|VALID\s+UNTIL|PREVISOR(?:\(A\))?\s+DE\s+SERVICO|WWW\.MARINHA\.MIL\.BR|ESTE\s+AVISO\s+SUBSTITUI|THIS\s+WARNING\s+REPLACES/)[0] || s;
      const mHdr = s.match(/\b(?:AVISO(?:\s+DE\s+[A-Z\s\/]{2,38})?(?:\s*NR|\s*N[º°O.])?\s*\d{1,4}\/\d{2,4}|CANCELAMENTO)\b/);
      if (mHdr && mHdr.index > 0 && /MARINHA DO BRASIL|HIDROGRAFIA|SERVICO METEOROLOGICO|CHM/.test(s.slice(0, mHdr.index))) {
        s = s.slice(mHdr.index);
      }
      return s
        .replace(/(?:EMITIDO\s+(?:AS|EM)|ISSUED\s+AT)[^\n]{0,65}(?:\n|$)/g, ' ')
        .replace(/(?:DIRETORIA|CENTRO|SERVICO)\s+(?:DE\s+)?(?:HIDROGRAFIA|METEOROLOGICO)[^\n]{0,90}?(?:RIO DE JANEIRO|NITEROI)(?:\s*[-\/,]\s*RJ)?/g, ' ')
        .replace(/\bPONTA DA ARMACAO\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function _syncExtrairCoordenadasPoligono(txtNorm) {
      if (typeof _v44ExtrairCoordenadasPoligono === 'function') {
        return _v44ExtrairCoordenadasPoligono(txtNorm);
      }
      const coords = [];
      const pNum = s => parseFloat(String(s || '0').replace(',', '.'));
      const re = /\b(\d{1,2}(?:[.,]\d+)?)\s*(?:(?:°|º)\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:'|’|′|MIN)?(?:\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:"|”|″|SEG)?)?)?)?\s*([NS])(?:\s*\/\s*|\s*,\s*|\s*-\s*|\s*)(\d{2,3}(?:[.,]\d+)?)\s*(?:(?:°|º)\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:'|’|′|MIN)?(?:\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:"|”|″|SEG)?)?)?)?\s*([EWO])(?![A-Z0-9])/g;
      let mc;
      while ((mc = re.exec(txtNorm)) !== null) {
        let lat = pNum(mc[1]) + (mc[2] ? pNum(mc[2]) / 60 : 0) + (mc[3] ? pNum(mc[3]) / 3600 : 0);
        if (mc[4] === 'S') lat = -lat;
        let lon = pNum(mc[5]) + (mc[6] ? pNum(mc[6]) / 60 : 0) + (mc[7] ? pNum(mc[7]) / 3600 : 0);
        if (mc[8] === 'W' || mc[8] === 'O') lon = -lon;
        if (Number.isFinite(lat) && Number.isFinite(lon) && lat >= -40 && lat <= 12 && lon >= -60 && lon <= -15) {
          coords.push([Number(lon.toFixed(5)), Number(lat.toFixed(5))]);
        }
      }
      return coords;
    }

    function _syncSobreposicao5PctFallback(coords, pctMin = 5.0) {
      const areaSig = p => {
        let s = 0;
        for (let i = 0; i < p.length; i++) {
          const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length];
          s += (x1 * y2 - x2 * y1);
        }
        return s * 0.5;
      };
      const orient = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const triangulate = poly => {
        const ccw = areaSig(poly) < 0 ? poly.slice().reverse() : poly.slice();
        if (ccw.length < 3) return [];
        if (ccw.length === 3) return [ccw];
        const idx = ccw.map((_, i) => i), tris = [];
        let g = ccw.length * ccw.length + 10;
        while (idx.length > 3 && g-- > 0) {
          let ok = false;
          for (let i = 0; i < idx.length; i++) {
            const ia = idx[(i - 1 + idx.length) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length];
            const a = ccw[ia], b = ccw[ib], c = ccw[ic];
            if (orient(a, b, c) <= 1e-11) continue;
            let inside = false;
            for (const ij of idx) {
              if (ij === ia || ij === ib || ij === ic) continue;
              const p = ccw[ij];
              if (orient(a, b, p) >= -1e-11 && orient(b, c, p) >= -1e-11 && orient(c, a, p) >= -1e-11) { inside = true; break; }
            }
            if (!inside) { tris.push([a, b, c]); idx.splice(i, 1); ok = true; break; }
          }
          if (!ok) break;
        }
        if (idx.length === 3) tris.push([ccw[idx[0]], ccw[idx[1]], ccw[idx[2]]]);
        return tris;
      };
      const clipTri = (subj, clip) => {
        let out = subj.slice();
        for (let i = 0; i < clip.length; i++) {
          const A = clip[i], B = clip[(i + 1) % clip.length], inp = out;
          out = [];
          if (!inp.length) break;
          const ins = p => orient(A, B, p) >= -1e-11;
          const isec = (s, e) => {
            const dx1 = e[0] - s[0], dy1 = e[1] - s[1], dx2 = B[0] - A[0], dy2 = B[1] - A[1];
            const den = dx1 * dy2 - dy1 * dx2;
            if (Math.abs(den) < 1e-14) return e;
            const t = ((A[0] - s[0]) * dy2 - (A[1] - s[1]) * dx2) / den;
            return [s[0] + t * dx1, s[1] + t * dy1];
          };
          let S = inp[inp.length - 1];
          for (const E of inp) {
            if (ins(E)) { if (!ins(S)) out.push(isec(S, E)); out.push(E); }
            else if (ins(S)) out.push(isec(S, E));
            S = E;
          }
        }
        return out;
      };
      const latRef = coords.reduce((a, p) => a + p[1], 0) / coords.length;
      const fx = Math.max(0.1, Math.cos(latRef * Math.PI / 180));
      const proj = p => p.map(([lo, la]) => [lo * fx, la]);
      const avProj = proj(coords);
      const tAv = triangulate(avProj);
      const areasInter = {};
      let sumMar = 0;
      METAREA_V_ORDEM.forEach(a => {
        const tOf = triangulate(proj(POLIGONOS_METAREA_V[a]));
        let arA = 0;
        for (const ta of tAv) for (const tb of tOf) {
          const cl = clipTri(ta, tb);
          if (cl.length >= 3) arA += Math.abs(areaSig(cl));
        }
        if (arA > 1e-10) { areasInter[a] = arA; sumMar += arA; }
      });
      const denom = sumMar > 0.0005 ? sumMar : Math.abs(areaSig(avProj));
      const sel = [];
      if (denom > 0) {
        METAREA_V_ORDEM.forEach(a => {
          if (areasInter[a] && (areasInter[a] / denom) * 100 >= pctMin) sel.push(a);
        });
        if (!sel.length && Object.keys(areasInter).length) {
          sel.push(Object.entries(areasInter).sort((a, b) => b[1] - a[1])[0][0]);
        }
      }
      return sel;
    }

    function identificarAreasNoTexto(txtNorm) {
      const corpo = _syncIsolarCorpoAviso(txtNorm);
      // 1. Menção explícita "AREA ALFA", "SUL OCEANICA", etc.
      const explicitas = [];
      METAREA_V_ORDEM.forEach(a => {
        const aNorm = normTxtSemAcento(a);
        if (new RegExp(`\\bAREA\\s+${aNorm}\\b`).test(corpo)) explicitas.push(a);
      });
      if (explicitas.length) return explicitas;

      // 2. Polígono por coordenadas com projeção planar cos(lat), clipping poligonal e UNIAO_MAR_METAREA_V (regra >= 5%)
      const coords = _syncExtrairCoordenadasPoligono(corpo);
      if (coords.length >= 3) {
        const res = (typeof _v44CalcularSobreposicaoMetarea5Pct === 'function')
          ? _v44CalcularSobreposicaoMetarea5Pct(coords, 5.0).areas
          : _syncSobreposicao5PctFallback(coords, 5.0);
        if (res && res.length) return res;
      } else if (coords.length > 0) {
        const s = new Set();
        coords.forEach(([lon, lat]) => enquadrarAreaMetareaSimples(lat, lon).forEach(a => s.add(a)));
        if (s.size) return METAREA_V_ORDEM.filter(a => s.has(a));
      }

      // 3. Marcos costeiros sobre o corpo isolado (com guarda contra RIO GRANDE DO SUL/NORTE)
      const cHits = [];
      MARCOS_COSTEIROS_CHM.forEach(([nome, area]) => {
        const reM = nome === 'RIO GRANDE'
          ? /\bRIO GRANDE\b(?!\s+DO\s+(?:SUL|NORTE))/
          : new RegExp(`\\b${nome}\\b`);
        if (reM.test(corpo)) cHits.push(area);
      });
      if (cHits.length) {
        const idxs = cHits.map(a => ORDEM_AREAS_COSTEIRAS.indexOf(a)).filter(i => i >= 0);
        if (idxs.length) {
          const lo = Math.min(...idxs), hi = Math.max(...idxs);
          return ORDEM_AREAS_COSTEIRAS.slice(lo, hi + 1);
        }
      }

      // 4. Último recurso: nome de área avulso no texto ou menção "ÁREA OCEÂNICA"
      const soltas = [];
      METAREA_V_ORDEM.forEach(a => {
        const aNorm = normTxtSemAcento(a);
        if (new RegExp(`\\b${aNorm}\\b`).test(corpo)) soltas.push(a);
      });
      if (soltas.length) return soltas;
      if (/\bAREA\s+OCEANICA\b|\bOCEANICA\b/.test(corpo)) {
        return /\bNORTE\b/.test(corpo) ? ['NORTE OCEÂNICA'] : ['SUL OCEÂNICA'];
      }
      return [];
    }

    function ehTextoCorrompidoOuSemExtracao(txt) {
      const s = String(txt || '').trim();
      if (!s || s.length < 15) return true;
      if (/^\[(?:Arquivo|Documento|Planilha|Não foi possível)/i.test(s)) return true;
      const yCount = (s.match(/ÿ/g) || []).length;
      if (yCount > 12 && yCount / s.length > 0.25) return true;
      return false;
    }

    function ehModeloAvisoEmBranco(txtNorm, origName = '') {
      const s = String(txtNorm || '');
      if (/AVISO\s+(?:DE\s+[A-Z\s\/]{2,32})?(?:NR|N[º°O.])?\s*(?:_{2,}|X{2,})\s*\/\s*(?:A{2,4}|X{2,4}|20\d{2}|20XX)/i.test(s)) return true;
      if (/ESTE\s+AVISO\s+SUBSTITUI\s+O\s+AVISO\s+NR\s*_{2,}/i.test(s)) return true;
      if (/\bDDHHMM\s*Z\b|\bHHMM\s*Z\s*-\s*DDD\b/i.test(s)) return true;
      if (/AT[EÉ]\s+50MN\s+DA\s+COSTA[\s\S]{0,60}UP\s+TO\s+50NM\s+OFFSHORE/i.test(s) && !/\b\d{1,4}\s*\/\s*20\d{2}\b/.test(s)) return true;
      if (/\bMODELO\b|\bTEMPLATE\b|\bFRASEOLOGIA\b/i.test(normTxtSemAcento(origName))) return true;
      return false;
    }

    function extrairMetadadosAvisoCompletos(txtRaw, origName = '', refDateFallback = '') {
      const raw = String(txtRaw || '');
      const fullNorm = normTxtSemAcento(raw);
      const ptTxt = extrairBlocoPortuguesAvisoSMM(fullNorm);
      const nameNorm = normTxtSemAcento(origName);
      const anoBase = parseInt(String(refDateFallback || '').slice(0, 4), 10) || new Date().getFullYear();

      // 1) Número oficial dentro do texto do aviso (prioridade máxima)
      const mNumTxt =
        ptTxt.match(/(?:AVISO(?:\s+DE\s+[A-Z\s\/]{2,38})?)\s*(?:[·•\-–—,:]\s*)?(?:NR|N[º°O.]|NUMERO)\s*[:.\-]?\s*(\d{1,4})\s*\/\s*(\d{2,4})/) ||
        ptTxt.match(/\bAVISO\s+(?:DE\s+MAU\s+TEMPO\s+)?(?:NR|N[º°O.])?\s*[:.\-]?\s*(\d{1,4})\s*\/\s*(\d{2,4})\b/) ||
        fullNorm.match(/\b(?:NR|N[º°O.]|WARNING\s+NR)\s*[:.\-]?\s*(\d{1,4})\s*\/\s*(\d{2,4})\b/) ||
        ptTxt.match(/\bAVISO\s*(?:NR|N[º°O.])?\s*(\d{1,4})\s*[-_]\s*(\d{2,4})\b/);

      // Fallback no nome original (inclusive colado sem espaço: "856VENTO FORTE (AREA OCEÂNICA).pdf")
      const cleanOrig = String(origName || '').replace(/^SN_\d{8}_/i, '');
      const mNumOrigFull = cleanOrig.match(/^(\d{1,4})[\s_\-\/]+(\d{2,4})\b/);
      const mNumOrigShort = cleanOrig.match(/^(\d{1,4})[\s_\-]*(?=[A-Za-zÀ-ÿ])/);

      let numInt = null;
      let anoAv = anoBase;
      if (mNumTxt) {
        numInt = parseInt(mNumTxt[1], 10);
        anoAv = parseInt(mNumTxt[2], 10); if (anoAv < 100) anoAv += 2000;
      } else if (mNumOrigFull && parseInt(mNumOrigFull[2], 10) >= 20 && parseInt(mNumOrigFull[2], 10) <= 2100) {
        numInt = parseInt(mNumOrigFull[1], 10);
        anoAv = parseInt(mNumOrigFull[2], 10); if (anoAv < 100) anoAv += 2000;
      } else if (mNumOrigShort) {
        numInt = parseInt(mNumOrigShort[1], 10);
      }

      // 2) Modelo em branco? (se não tiver número real e bater padrão de modelo)
      const isTemplate = (numInt == null) && ehModeloAvisoEmBranco(fullNorm, origName);

      // 3) Tipo / Fenômeno (prioriza texto interno, depois nome do arquivo)
      const detTipo = (src) => {
        if (/CANCELAMENTO|CANCELA\s+O\s+AVISO/.test(src)) return ['CANCELAMENTO', 'CANCELAMENTO'];
        if (/VENTO\s+FORTE\s*[\/_]\s*MUITO\s+FORTE/.test(src)) return ['VENTO_FORTE_MUITO_FORTE', 'VENTO FORTE/MUITO FORTE'];
        if (/VENTO\s+MUITO\s+FORTE|VENTO\s+DURO/.test(src)) return ['VENTO_MUITO_FORTE', 'VENTO MUITO FORTE'];
        if (/TEMPESTADE|\bGALE\b/.test(src)) return ['TEMPESTADE', 'TEMPESTADE'];
        if (/MAR\s+MUITO\s+GROSSO\s*[\/_]\s*ALTO/.test(src)) return ['MAR_MUITO_GROSSO_ALTO', 'MAR MUITO GROSSO/ALTO'];
        if (/MAR\s+GROSSO\s*[\/_]\s*MUITO\s+GROSSO/.test(src)) return ['MAR_GROSSO_MUITO_GROSSO', 'MAR GROSSO/MUITO GROSSO'];
        if (/MAR\s+MUITO\s+GROSSO/.test(src)) return ['MAR_MUITO_GROSSO', 'MAR MUITO GROSSO'];
        if (/RESSACA/.test(src)) return ['RESSACA', 'RESSACA'];
        if (/MAR\s+GROSSO/.test(src)) return ['MAR_GROSSO', 'MAR GROSSO'];
        if (/NEVOEIRO|BAIXA\s+VISIBILIDADE/.test(src)) return ['NEVOEIRO', 'NEVOEIRO'];
        if (/VENTO\s+FORTE/.test(src)) return ['VENTO_FORTE', 'VENTO FORTE'];
        return null;
      };
      const [tipoCanon, tipoLabel] = (!ehTextoCorrompidoOuSemExtracao(raw) && detTipo(ptTxt)) || detTipo(nameNorm) || ['AVISO', 'AVISO'];

      // 4) Área(s) correspondente(s) (prioriza texto interno, depois nome do arquivo)
      let areasDetectadas = !ehTextoCorrompidoOuSemExtracao(raw) ? identificarAreasNoTexto(ptTxt) : [];
      if (!areasDetectadas.length && !ehTextoCorrompidoOuSemExtracao(raw)) {
        areasDetectadas = identificarAreasNoTexto(fullNorm);
      }
      if (!areasDetectadas.length) {
        areasDetectadas = identificarAreasNoTexto(nameNorm);
      }

      return {
        numInt,
        anoAv,
        numAviso: (numInt != null && !isNaN(numInt)) ? `${numInt}/${anoAv}` : '',
        tipoCanon,
        tipoLabel,
        areasDetectadas,
        isTemplate
      };
    }

    function extrairDataNavalUtc(txtNorm, anoPadrao) {
      const re = /\b(\d{2})(\d{2})(\d{2})\s*(?:Z|UTC)\s*[\/\-\s]?\s*(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)(?:\s*[\/\-\s]?\s*(\d{2,4}))?\b/g;
      const datas = [];
      let m;
      while ((m = re.exec(txtNorm)) !== null) {
        const mo = MESES_NAVAL_MAP[m[4]];
        if (mo === undefined) continue;
        let y = m[5] ? parseInt(m[5], 10) : anoPadrao;
        if (y < 100) y += 2000;
        const maxD = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
        datas.push(new Date(Date.UTC(y, mo, Math.min(parseInt(m[1], 10), maxD), parseInt(m[2], 10), parseInt(m[3], 10))));
      }
      return datas;
    }

    function parsearAvisoWeb(fileObj, detalheMap = null) {
      const raw = String(fileObj.text || '');
      const fullNorm = normTxtSemAcento(raw);
      const ptTxt = extrairBlocoPortuguesAvisoSMM(fullNorm);
      const meta = extrairMetadadosAvisoCompletos(raw, fileObj.originalName || fileObj.fileName || '', fileObj.refDate || '');

      // Ignora modelos em branco (ex.: "AVISO NR ___/AAAA") e textos corrompidos sem número para não gerar falsos incorretos
      if (fileObj.isTemplate || meta.isTemplate) return [];
      if (ehTextoCorrompidoOuSemExtracao(raw) && !meta.numAviso && !fileObj.numAviso) return [];

      const numAviso = meta.numAviso || fileObj.numAviso || fileObj.fileName.replace(/\.[^.]+$/, '');
      const tipo = (meta.tipoLabel && meta.tipoLabel !== 'AVISO') ? meta.tipoLabel : (fileObj.tipoAviso || 'VENTO FORTE');
      if (tipo === 'CANCELAMENTO') return [];

      const areas = meta.areasDetectadas.length
        ? meta.areasDetectadas
        : (Array.isArray(fileObj.areasDetectadas) && fileObj.areasDetectadas.length ? fileObj.areasDetectadas : ['CHARLIE']);
      const refIso = fileObj.refDate || formatDateISO(new Date());
      const anoRef = parseInt(refIso.slice(0, 4), 10) || new Date().getFullYear();
      const mesRef0 = (parseInt(refIso.slice(5, 7), 10) || 1) - 1;
      const diaRef = parseInt(refIso.slice(8, 10), 10) || 1;
      let dtIni = null;
      let dtFim = null;
      if (typeof _v44ExtrairVigenciaAviso === 'function') {
        const vig = _v44ExtrairVigenciaAviso(ptTxt, refIso, fullNorm);
        dtIni = vig.dtIni;
        dtFim = vig.dtFim;
      } else {
        const parseCurto = (ddStr, hhStr, mmStr, baseDt) => {
          const dRaw = parseInt(ddStr, 10), h = parseInt(hhStr, 10), mi = parseInt(mmStr, 10);
          let y = baseDt.getUTCFullYear(), m = baseDt.getUTCMonth();
          if (dRaw < baseDt.getUTCDate() - 15) { m++; if (m > 11) { m = 0; y++; } }
          else if (dRaw > baseDt.getUTCDate() + 15) { m--; if (m < 0) { m = 11; y--; } }
          const maxD = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
          return new Date(Date.UTC(y, m, Math.min(dRaw, maxD), h, mi));
        };
        const semEm = ptTxt.replace(/(?:EMITIDO\s+(?:AS|EM)|ISSUED\s+AT)\s+[^.\n]{4,56}/g, ' ');
        const datas = extrairDataNavalUtc(semEm, anoRef);
        const baseEm = new Date(Date.UTC(anoRef, mesRef0, diaRef, 12, 0));
        const mIniC = ptTxt.match(/(?:A\s+PARTIR\s+D[EA]S?|INICIO\s+EM)\s+([^\n.;]{5,40})/);
        const mFimC = ptTxt.match(/(?:VALID[OA]\s+AT[ÉE]|VALID\s+UNTIL)\s+([^\n.;]{5,40})/);
        if (mIniC) {
          const di = extrairDataNavalUtc(mIniC[1], anoRef);
          if (di[0]) dtIni = di[0];
          else {
            const mc = mIniC[1].match(/(\d{2})(\d{2})(\d{2})\s*(?:Z|UTC)/);
            if (mc) dtIni = parseCurto(mc[1], mc[2], mc[3], baseEm);
          }
        }
        if (!dtIni) dtIni = datas[0] || new Date(`${refIso}T00:00:00Z`);
        let fimHasYear = false;
        if (mFimC) {
          const df = extrairDataNavalUtc(mFimC[1], dtIni.getUTCFullYear());
          if (df[0]) { dtFim = df[0]; fimHasYear = /\d{4}/.test(mFimC[1]); }
          else {
            const mc = mFimC[1].match(/(\d{2})(\d{2})(\d{2})\s*(?:Z|UTC)/);
            if (mc) dtFim = parseCurto(mc[1], mc[2], mc[3], dtIni);
          }
        }
        if (!dtFim) dtFim = datas[1] || null;
        if (dtFim && dtFim <= dtIni && !fimHasYear && dtIni.getUTCMonth() === 11 && dtFim.getUTCMonth() <= 1) {
          const nextY = dtIni.getUTCFullYear() + 1;
          const maxD = new Date(Date.UTC(nextY, dtFim.getUTCMonth() + 1, 0)).getUTCDate();
          dtFim = new Date(Date.UTC(nextY, dtFim.getUTCMonth(), Math.min(dtFim.getUTCDate(), maxD), dtFim.getUTCHours(), dtFim.getUTCMinutes()));
        }
        if (!dtFim || dtFim <= dtIni) dtFim = new Date(dtIni.getTime() + 24 * 3600000);
      }

      let bftMin = null, bftMax = null;
      const mBft = ptTxt.match(/FORCA\s*(\d{1,2})\s*(?:A|\/|-|E)\s*(\d{1,2})/) || ptTxt.match(/FORCA\s*(\d{1,2})/);
      if (mBft) { bftMin = parseInt(mBft[1], 10); bftMax = mBft[2] ? parseInt(mBft[2], 10) : bftMin + 1; }
      const mKt = ptTxt.match(/(\d{2})\s*(?:A|\/|-)\s*(\d{2})\s*(?:NOS|KT)/) || ptTxt.match(/RAJADAS?\s*(?:DE\s*)?(?:ATE\s*)?(\d{2})\s*(?:NOS|KT)/);
      if (bftMin == null && mKt) {
        bftMin = nosParaBeaufortWeb(parseInt(mKt[1], 10));
        bftMax = mKt[2] ? nosParaBeaufortWeb(parseInt(mKt[2], 10)) : bftMin;
      }
      if (bftMin == null && (tipo.includes('VENTO') || tipo === 'TEMPESTADE')) { bftMin = 7; bftMax = 8; }

      let ondaMin = null, ondaMax = null;
      const mOnda = ptTxt.match(/(\d(?:[.,]\d)?)\s*(?:A|\/|-)\s*(\d(?:[.,]\d)?)\s*M(?:ETROS)?\b/) || ptTxt.match(/(?:ONDAS?|RESSACA)[^.\n]{0,20}(\d(?:[.,]\d)?)\s*M\b/);
      if (mOnda) {
        ondaMin = parseFloat(String(mOnda[1]).replace(',', '.'));
        ondaMax = mOnda[2] ? parseFloat(String(mOnda[2]).replace(',', '.')) : ondaMin + 1.0;
      }
      if (ondaMin == null && (tipo.includes('MAR ') || tipo === 'RESSACA')) { ondaMin = 2.5; ondaMax = 4.0; }

      const dtIniDia = dtIni.toISOString().slice(0, 10);
      const detPrevisorRaw = detalheMap?.[refIso]?.previsor1 || detalheMap?.[dtIniDia]?.previsor1 || '';
      const txtPrev = typeof extrairPrevisorDeTextoAvisoSMM === 'function' ? extrairPrevisorDeTextoAvisoSMM(raw) : '';
      let previsor = '—';
      let previsorOrigem = 'ausente';
      if (txtPrev && txtPrev !== '—') {
        previsor = txtPrev;
        previsorOrigem = 'texto';
      } else if (detPrevisorRaw) {
        previsor = typeof padronizarNomePrevisorSMM === 'function' ? padronizarNomePrevisorSMM(detPrevisorRaw) : detPrevisorRaw;
        if (previsor && previsor !== '—') previsorOrigem = 'detalhe';
      }

      return areas.map(area => ({
        id: `${fileObj.id}_${area}`,
        numAviso, tipo, area,
        dtIniISO: dtIni.toISOString(),
        dtFimISO: dtFim.toISOString(),
        bftMin, bftMax, ondaMin, ondaMax,
        previsor,
        previsorOrigem,
        obsTexto: '',
        veredito: 'NÃO OBSERVADO',
        nota: ''
      }));
    }

    async function consultarSerieMarineOpenMeteo(lat, lon, iniISO, fimISO) {
      const d1 = iniISO.slice(0, 10), d2 = fimISO.slice(0, 10);
      const cacheKey = `${Number(lat).toFixed(2)}|${Number(lon).toFixed(2)}|${d1}|${d2}`;
      if (typeof smmOpenMeteoCache !== 'undefined' && smmOpenMeteoCache.has(cacheKey)) {
        return smmOpenMeteoCache.get(cacheKey);
      }
      const out = { maxWindKt: null, maxBft: null, maxWaveM: null, fonte: '' };
      try {
        const [rW, rM] = await Promise.all([
          fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=wind_speed_10m,wind_gusts_10m&wind_speed_unit=kn&timezone=UTC&start_date=${d1}&end_date=${d2}`),
          fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&hourly=wave_height&timezone=UTC&start_date=${d1}&end_date=${d2}`)
        ]);
        if (rW.ok) {
          const jw = await rW.json();
          const ws = (jw.hourly?.wind_speed_10m || []).filter(v => v != null);
          const gs = (jw.hourly?.wind_gusts_10m || []).filter(v => v != null);
          const peak = Math.max(...ws, ...gs.map(v => v * 0.85), -1);
          if (peak >= 0) { out.maxWindKt = Math.round(peak); out.maxBft = nosParaBeaufortWeb(peak); out.fonte += 'ECMWF/Open-Meteo '; }
        }
        if (rM.ok) {
          const jm = await rM.json();
          const hs = (jm.hourly?.wave_height || []).filter(v => v != null);
          if (hs.length) { out.maxWaveM = Number(Math.max(...hs).toFixed(1)); out.fonte += 'Marine'; }
        }
      } catch (e) {}
      if (typeof smmOpenMeteoCache !== 'undefined') {
        if (smmOpenMeteoCache.size > 600) smmOpenMeteoCache.clear();
        smmOpenMeteoCache.set(cacheKey, out);
      }
      return out;
    }

    function avaliarRegraFeid(item, obsBft, obsWaveM) {
      const partes = [];
      let melhor = null;
      const prio = { 'CORRETO': 3, 'ACEITÁVEL': 2, 'INCORRETO': 1 };
      const reg = v => { if (!melhor || prio[v] > prio[melhor]) melhor = v; };

      if (item.bftMin != null && obsBft != null) {
        const diff = (obsBft >= item.bftMin && obsBft <= item.bftMax) ? 0 : Math.min(Math.abs(obsBft - item.bftMin), Math.abs(obsBft - item.bftMax));
        const v = diff === 0 ? 'CORRETO' : diff === 1 ? 'ACEITÁVEL' : 'INCORRETO';
        reg(v); partes.push(`Bft ${obsBft}`);
      }
      if (item.ondaMin != null && obsWaveM != null) {
        const diff = (obsWaveM >= item.ondaMin && obsWaveM <= item.ondaMax) ? 0 : Math.min(Math.abs(obsWaveM - item.ondaMin), Math.abs(obsWaveM - item.ondaMax));
        const v = diff <= 0.5 ? 'CORRETO' : diff <= 1.0 ? 'ACEITÁVEL' : 'INCORRETO';
        reg(v); partes.push(`Onda ${obsWaveM}m`);
      }
      return { veredito: melhor || 'NÃO OBSERVADO', resumo: partes.join(' | ') || 'Sem dado compatível' };
    }

    function atualizarResumoEntradaAvisos() {
      if (typeof renderizarPreflightComparacaoSMM === 'function') {
        renderizarPreflightComparacaoSMM('AVISOS');
        return;
      }
      const per = document.getElementById('secAvisosPeriod')?.value || '';
      const files = sectionData.files || [];
      const avisos = files.filter(f => f.category === 'avisos' && (!per || String(f.refDate || '').startsWith(per)));
      const ships = files.filter(f => f.category === 'ship' && (!per || String(f.refDate || '').startsWith(per)));
      const el = document.getElementById('secAvisosInputSummary');
      if (el) el.textContent = `${avisos.length} aviso(s) • ${ships.length} SHIP`;
    }

    function atualizarResumoEntradaMeteoro() {
      if (typeof renderizarPreflightComparacaoSMM === 'function') {
        renderizarPreflightComparacaoSMM('METEOROMARINHA');
        return;
      }
      const per = document.getElementById('secMeteoroPeriod')?.value || '';
      const files = sectionData.files || [];
      const mets = files.filter(f => f.category === 'meteoromarinha' && (!per || String(f.refDate || '').startsWith(per)));
      const ships = files.filter(f => f.category === 'ship' && (!per || String(f.refDate || '').startsWith(per)));
      const el = document.getElementById('secMeteoroInputSummary');
      if (el) el.textContent = `${mets.length} boletim(ns) • ${ships.length} SHIP`;
    }

    async function hidratarListaArquivosParaLeituraSMM(lista, progEl, label, opts = {}) {
      const arr = Array.isArray(lista) ? lista : [];
      const out = new Array(arr.length);
      const signal = opts?.signal || (typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null);
      const concurrency = Math.max(1, Math.min(8, Number(opts?.concurrency || 6)));
      const timeoutMs = Math.max(2000, Number(opts?.timeoutMs || 15000));
      const isCancelled = () => Boolean(
        signal?.aborted
        || (typeof estaComparacaoCanceladaSMM === 'function' && estaComparacaoCanceladaSMM(signal))
        || (typeof smmCompCancelRequested !== 'undefined' && smmCompCancelRequested)
        || (typeof globalThis !== 'undefined' && globalThis.smmCompCancelRequested)
      );

      const pendingIdx = [];
      for (let i = 0; i < arr.length; i++) {
        const f = arr[i];
        if (!f) continue;
        if (!f.textDeferred && f.text) {
          out[i] = f;
        } else {
          pendingIdx.push(i);
        }
      }
      const deferCount = pendingIdx.length;
      if (!deferCount) return out.filter(Boolean);

      let cursor = 0;
      let hydrated = 0;
      const runOne = async (f) => {
        if (isCancelled()) return '';
        let gTimer = null;
        try {
          const hydPromise = garantirTextoCompletoArquivoSecaoSMM(f, { signal, timeoutMs });
          const guardPromise = new Promise(resolve => {
            gTimer = setTimeout(() => resolve(String(f.text || '')), timeoutMs + 2500);
            if (typeof gTimer.unref === 'function') gTimer.unref();
          });
          return await Promise.race([hydPromise, guardPromise]);
        } catch (_) {
          return String(f.text || '');
        } finally {
          if (gTimer) clearTimeout(gTimer);
        }
      };

      const workerCount = Math.min(concurrency, deferCount);
      await Promise.all(Array.from({ length: workerCount }, async () => {
        while (!isCancelled()) {
          const myPos = cursor++;
          if (myPos >= deferCount) break;
          const origIdx = pendingIdx[myPos];
          const f = arr[origIdx];
          if (!f) continue;
          const fullTxt = await runOne(f);
          if (isCancelled()) break;
          out[origIdx] = { ...f, text: fullTxt || f.text || '' };
          hydrated++;
          if (progEl && (hydrated === 1 || hydrated % 4 === 0 || hydrated === deferCount)) {
            progEl.textContent = `⏳ Hidratando ${label} da nuvem (${hydrated}/${deferCount})...`;
          }
          if (typeof opts?.onProgress === 'function') {
            try { opts.onProgress(hydrated, deferCount); } catch (_) {}
          }
          if (hydrated % 8 === 0 && typeof smmYieldMainThread === 'function') await smmYieldMainThread();
        }
      }));
      return out.filter(Boolean);
    }

    function gerarSigArquivoCompV45(f) {
      return `${f?.fileName || ''}|${f?.size || 0}|${f?.uploadedAt || ''}|${(f?.text || '').length}`;
    }

    function gerarSigLoteCompV45(arr) {
      return (Array.isArray(arr) ? arr : []).map(gerarSigArquivoCompV45).sort().join(';;');
    }

    function _v52MontarAuditoriaConfiancaComp(sr, pront, ch11Count) {
      const s = sr || {};
      const inSitu = Number(s.pnboiaCh11 || 0) + Number(s.ship || 0) + Number(s.metar || 0) + Number(s.plataforma || 0) + Number(s.simcosta || 0);
      const cont = Number(s.contingencia || 0);
      const totObs = inSitu + cont;
      const coberturaInSituPct = totObs > 0 ? Math.round((inSitu / totObs) * 100) : 0;
      const alertasConfianca = [];
      if (pront?.grupo2?.status === 'MISSING') {
        alertasConfianca.push('Rodada executada sem mensagens SHIP neste período — validação realizada com METAR, PNBOIA CH-11, Plataformas, SiMCosta e ERA5.');
      } else if (pront?.grupo2?.missingDays?.length) {
        alertasConfianca.push(`Faltam ${pront.grupo2.missingDays.length} dia(s) de mensagens SHIP neste mês.`);
      }
      if (pront?.grupo3?.status === 'MISSING') {
        alertasConfianca.push('Rodada executada sem Detalhe de Serviço anexado neste mês — Previsores obtidos da assinatura do documento ou escala disponível.');
      }
      if (totObs > 0 && coberturaInSituPct < 50) {
        alertasConfianca.push(`Cobertura in situ de ${coberturaInSituPct}% (${cont} avaliação(ões) via contingência ERA5/Open-Meteo — mais dados SHIP/CH-11 elevam a precisão).`);
      }
      const ch11Enabled = typeof obterConfigApiCh11V52 === 'function' && Boolean(obterConfigApiCh11V52()?.enabled);
      if (!ch11Enabled && !ch11Count) {
        alertasConfianca.push('API CH-11 (PNBOIA/REMObs) pronta para ativação em Configurações → API CH-11.');
      }
      return { coberturaInSituPct, alertasConfianca };
    }

    async function executarComparacaoAvisosWeb(silencioso = false, opts = {}) {
      const perRaw = String(opts.periodo || document.getElementById('secAvisosPeriod')?.value || '').slice(0, 7);
      if (autoCompRunning.avisos) {
        if (!silencioso && typeof mostrarToast === 'function') {
          mostrarToast('⏳ Já existe uma comparação de Avisos em andamento. Aguarde ou clique em ⏹ Parar.');
        }
        return { ok: false, skippedBusy: true, periodo: perRaw };
      }
      if (!/^\d{4}-\d{2}$/.test(perRaw)) {
        if (!silencioso) mostrarToast('⚠️ Escolha primeiro o mês da comparação (MM/AAAA).');
        return { ok: false, blocked: true, reason: 'invalid_period', periodo: perRaw };
      }
      const per = perRaw;
      const perBr = `${per.slice(5, 7)}/${per.slice(0, 4)}`;

      // Pré-voo obrigatório dos 3 grupos (Avisos + Navios/SHIP + Detalhe de Serviço)
      const pront = typeof analisarProntidaoMesComparacaoSMM === 'function'
        ? analisarProntidaoMesComparacaoSMM('AVISOS', per)
        : null;
      if (pront?.blocked) {
        const msgBlock = `⛔ Faltam arquivos obrigatórios para comparar ${perBr}: ${pront.blockingReasons.join(' | ')}`;
        const prog0 = document.getElementById('secAvisosProgress');
        if (prog0) { prog0.classList.add('visible'); prog0.textContent = msgBlock; }
        if (!silencioso) {
          if (typeof abrirConfirmacao === 'function') {
            abrirConfirmacao(
              `⛔ Faltam arquivos em ${perBr}`,
              `Para rodar a comparação de Avisos de ${perBr} é obrigatório ter os 3 grupos:\n\n• ${pront.blockingReasons.join('\n• ')}\n\nSe os arquivos foram enviados de outro computador, clique em "🚑 Recuperar da Nuvem" abaixo.`,
              () => { if (typeof reindexarArquivosDaNuvemSecao === 'function') reindexarArquivosDaNuvemSecao(); },
              '🚑 Verificar / Recuperar da Nuvem',
              false
            );
          } else {
            mostrarToast(msgBlock);
          }
        }
        return { ok: false, blocked: true, reasons: pront.blockingReasons || [], periodo: per };
      }
      if (pront?.isPartial && !opts.confirmedPartial && !opts.partialDaysMerge && !silencioso && typeof abrirConfirmacao === 'function') {
        abrirConfirmacao(
          `⚠️ Mês parcial detectado (${perBr})`,
          `Todos os 3 grupos existem em ${perBr}, mas há dias incompletos:\n\n• ${pront.partialWarnings.join('\n• ')}\n\nDeseja rodar a comparação de ${perBr} mesmo assim com os arquivos disponíveis?`,
          () => { executarComparacaoAvisosWeb(false, { ...opts, periodo: per, confirmedPartial: true }); },
          `▶️ Confirmar e Rodar ${perBr}`,
          false
        );
        return { ok: false, awaitingConfirmation: true, periodo: per };
      }

      const selIdSet = Array.isArray(opts.selectedIds) && opts.selectedIds.length ? new Set(opts.selectedIds) : null;
      const avisosFilesAll = (sectionData.files || []).filter(f => f && f.category === 'avisos' && !f.isTemplate && refDateEfetivoArquivoSMM(f).startsWith(per));
      const avisosFiles = selIdSet ? avisosFilesAll.filter(f => selIdSet.has(f.id)) : avisosFilesAll;
      if (!avisosFiles.length) {
        if (!silencioso) mostrarToast(`⚠️ Nenhum Aviso de Mau Tempo válido encontrado em ${perBr}.`);
        return { ok: false, blocked: true, reason: 'no_files', periodo: per };
      }

      if (!opts.forceFull && !opts._fromBatchV49 && typeof obterInfoCachePastaCompV49 === 'function') {
        const cacheAv = obterInfoCachePastaCompV49('AVISOS', per);
        if (cacheAv?.cached && cacheAv.savedRun) {
          currentAvisosRun = cacheAv.savedRun;
          renderizarResultadoAvisos(currentAvisosRun);
          const progAvCache = document.getElementById('secAvisosProgress');
          if (progAvCache) {
            progAvCache.classList.add('visible');
            progAvCache.textContent = `⚡ Avisos de ${perBr} já foram comparados e não houve alteração nos arquivos — resultado mantido.`;
          }
          if (!silencioso) {
            mostrarToast(`⚡ Avisos de ${perBr} já comparados e sem divergência — resultado preservado. Marque "Forçar" para reprocessar.`);
          }
          return { ...(currentAvisosRun || {}), ok: true, fromCache: true, periodo: per, run: currentAvisosRun };
        }
      }

      // Inclui SHIP do mês escolhido (+ último dia do mês anterior / dia 01 do mês seguinte se houver virada de aviso)
      const [yyP, mmP] = per.split('-').map(n => parseInt(n, 10));
      const dtPrevEnd = new Date(Date.UTC(yyP, mmP - 1, 0)).toISOString().slice(0, 10);
      const dtNextStart = new Date(Date.UTC(yyP, mmP, 1)).toISOString().slice(0, 10);
      const selShipSet = Array.isArray(opts.shipIds) && opts.shipIds.length ? new Set(opts.shipIds) : null;
      const selDetSet = Array.isArray(opts.detIds) && opts.detIds.length ? new Set(opts.detIds) : null;
      const shipFilesAll = (sectionData.files || []).filter(f => {
        if (!f || f.category !== 'ship') return false;
        const eff = refDateEfetivoArquivoSMM(f);
        return eff.startsWith(per) || eff === dtPrevEnd || eff === dtNextStart;
      });
      const shipFiles = selShipSet ? shipFilesAll.filter(f => selShipSet.has(f.id)) : shipFilesAll;
      const detByHelperAv = typeof _encontrarArquivosDetalheMesSMM === 'function' ? _encontrarArquivosDetalheMesSMM(per) : [];
      const detHelperAvIds = new Set(detByHelperAv.map(d => d?.id).filter(Boolean));
      const detFilesMesAll = (sectionData.files || []).filter(f => f && f.category === 'detalhe' && (refDateEfetivoArquivoSMM(f).startsWith(per) || detHelperAvIds.has(f.id)));
      const detFilesMes = selDetSet ? detFilesMesAll.filter(f => selDetSet.has(f.id)) : detFilesMesAll;
      const curFileSigs = {};
      avisosFiles.forEach(f => { curFileSigs[f.fileName] = gerarSigArquivoCompV45(f); });
      const curShipSig = gerarSigLoteCompV45(shipFiles);
      const curDetSig = gerarSigLoteCompV45(detFilesMes);
      const curBundleSigAv = `${gerarSigLoteCompV45(avisosFiles)}##${curShipSig}##${curDetSig}`;
      const engExpected = typeof SMM_V44_ENGINE_VERSION !== 'undefined' ? SMM_V44_ENGINE_VERSION : '43.2';
      const prevRunAv = (!opts.forceFull && !selIdSet)
        ? (sectionData.runs || []).find(r => r.tipo === 'AVISOS' && r.periodo === per && (r.engineVersion || '43.2') === engExpected)
        : null;

      if (prevRunAv && prevRunAv.bundleSig === curBundleSigAv) {
        const nowIsoQuick = new Date().toISOString();
        if (prevRunAv.receipt) {
          prevRunAv.receipt.executadoEm = nowIsoQuick;
          prevRunAv.receipt.executadoEmBR = new Date(nowIsoQuick).toLocaleString('pt-BR');
          prevRunAv.receipt.modo = `⚡ Leitura Rápida Incremental (${perBr} — sem alterações nos arquivos)`;
        }
        currentAvisosRun = prevRunAv;
        const progQ = document.getElementById('secAvisosProgress');
        if (progQ) { progQ.classList.add('visible'); progQ.textContent = `⚡ Leitura rápida (${perBr}): nenhuma mudança detectada — ${prevRunAv.rows?.length || 0} linha(s) reaproveitadas.`; }
        renderizarResultadoAvisos(prevRunAv);
        if (typeof renderizarReciboRodadaComparacaoSMM === 'function') renderizarReciboRodadaComparacaoSMM('AVISOS', prevRunAv);
        if (!silencioso) mostrarToast(`⚡ Leitura rápida (${perBr}): nenhuma mudança detectada — resultado reaproveitado.`);
        return { ...(prevRunAv || {}), ok: true, fromCache: true, periodo: per, run: prevRunAv };
      }

      let avisosToProcess = avisosFiles;
      let reusedRowsAv = [];
      if (prevRunAv && prevRunAv.fileSigs && prevRunAv.shipSig === curShipSig && prevRunAv.detSig === curDetSig && Array.isArray(prevRunAv.rows)) {
        const changedList = avisosFiles.filter(f => prevRunAv.fileSigs[f.fileName] !== curFileSigs[f.fileName]);
        const unchangedNames = new Set(avisosFiles.filter(f => prevRunAv.fileSigs[f.fileName] === curFileSigs[f.fileName]).map(f => f.fileName));
        if (unchangedNames.size > 0 && changedList.length > 0 && changedList.length < avisosFiles.length) {
          const matchedRows = prevRunAv.rows.filter(r => {
            const src = String(r.srcFileName || r.arquivoOrigem || '').trim();
            return src && src.split(' + ').every(part => unchangedNames.has(part.trim()));
          });
          if (matchedRows.length > 0) {
            avisosToProcess = changedList;
            reusedRowsAv = matchedRows;
          }
        }
      }

      autoCompRunning.avisos = true;
      if (!opts._fromBatchV49) {
        if (typeof obterOuCriarCompAbortControllerSMM === 'function') obterOuCriarCompAbortControllerSMM(true);
        else {
          if (typeof smmCompCancelRequested !== 'undefined') smmCompCancelRequested = false;
          if (typeof globalThis !== 'undefined') globalThis.smmCompCancelRequested = false;
        }
      }
      const compSignalAv = typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null;
      const isCancelledAv = () => Boolean(
        (typeof estaComparacaoCanceladaSMM === 'function' && estaComparacaoCanceladaSMM(compSignalAv))
        || (typeof smmCompCancelRequested !== 'undefined' && smmCompCancelRequested)
        || (typeof globalThis !== 'undefined' && globalThis.smmCompCancelRequested)
      );
      if (typeof renderizarBannerAutoComparacaoSMM === 'function') renderizarBannerAutoComparacaoSMM();
      const prog = document.getElementById('secAvisosProgress');
      const btn = document.getElementById('btnRunAvisosComp');
      if (btn) btn.disabled = true;
      const ownMonitorAv = !opts._fromBatchV49 && !silencioso && typeof iniciarMonitorComparacaoV50 === 'function';
      const folderIdxAv = Number(opts.folderIdx || 1);
      const folderTotAv = Number(opts.folderTotal || 1);
      const calcBatchPctAv = localPct => {
        if (folderTotAv <= 1) return localPct;
        const base = ((folderIdxAv - 1) / folderTotAv) * 100;
        const span = 100 / folderTotAv;
        return Math.round(base + (localPct / 100) * span);
      };
      const reportAv = (msg, localPct, logLevel = 'info', forceLog = false) => {
        if (prog) prog.textContent = msg;
        if (typeof atualizarProgressoComparacaoV50 === 'function' && !silencioso) {
          atualizarProgressoComparacaoV50({
            step: msg,
            pct: localPct != null ? calcBatchPctAv(localPct) : undefined,
            folderIdx: folderIdxAv,
            folderTotal: folderTotAv,
            folderLabel: perBr
          });
        }
        if (forceLog && typeof registrarLogComparacaoV50 === 'function' && !silencioso) {
          registrarLogComparacaoV50(msg, logLevel);
        }
      };
      if (ownMonitorAv) {
        iniciarMonitorComparacaoV50({
          tipo: 'AVISOS',
          titulo: `⚠️ Comparando Avisos — ${perBr}`,
          step: `Lendo Detalhe de Serviço, ${avisosFiles.length} aviso(s) e ${shipFiles.length} SHIP...`,
          totalFolders: 1,
          folderLabel: perBr
        });
      }
      if (prog) {
        prog.classList.add('visible');
        prog.textContent = `⏳ Lendo Detalhe de Serviço, ${avisosFiles.length} aviso(s) e ${shipFiles.length} arquivo(s) SHIP de ${perBr}...`;
      }
      let wasCancelledAv = false;
      try {
        reportAv(`📋 [${perBr}] Lendo Detalhe de Serviço e Previsores...`, 8, 'info', true);
        const detInfo = typeof obterMapaDetalheMesSMM === 'function'
          ? await obterMapaDetalheMesSMM(per, { autoExtract: true, signal: compSignalAv, onProgress: m => reportAv(m, 14) })
          : { days: {}, previsorDaysCount: 0, equipeDaysCount: 0, sourceFiles: [] };
        if (detInfo?.cancelled || isCancelledAv()) {
          wasCancelledAv = true;
          reportAv(`⏹ Comparação de ${perBr} cancelada durante leitura do Detalhe de Serviço.`, 95, 'warn', true);
          return { ok: false, cancelled: true, periodo: per };
        }
        const detalheMap = detInfo?.days || {};

        reportAv(`🚢 [${perBr}] Hidratando ${shipFiles.length} arquivo(s) SHIP...`, 18, 'info', true);
        const shipHidratados = await hidratarListaArquivosParaLeituraSMM(shipFiles, prog, 'SHIP', { signal: compSignalAv, concurrency: 6, timeoutMs: 15000 });
        if (isCancelledAv()) {
          wasCancelledAv = true;
          reportAv(`⏹ Comparação de ${perBr} cancelada durante hidratação SHIP.`, 95, 'warn', true);
          return { ok: false, cancelled: true, periodo: per };
        }
        reportAv(`⚠️ [${perBr}] Hidratando ${avisosToProcess.length} arquivo(s) de Aviso...`, 24, 'info', true);
        const avisosHidratados = await hidratarListaArquivosParaLeituraSMM(avisosToProcess, prog, 'Avisos', { signal: compSignalAv, concurrency: 6, timeoutMs: 15000 });
        if (isCancelledAv()) {
          wasCancelledAv = true;
          reportAv(`⏹ Comparação de ${perBr} cancelada durante hidratação de Avisos.`, 95, 'warn', true);
          return { ok: false, cancelled: true, periodo: per };
        }
        const useV44 = typeof decodificarShipColabV44 === 'function' && typeof auditarAvisoColabV44 === 'function';
        const shipObs = useV44
          ? decodificarShipColabV44(shipHidratados, yyP, mmP)
          : decodificarMensagensShip(shipHidratados.map(s => s.text));

        const arquivosUsados = [];
        const arquivosIgnorados = [];
        let linhas = [];

        if (useV44) {
          const parsedList = [];
          avisosHidratados.forEach(fObj => {
            const raw = String(fObj.text || '');
            const meta = extrairMetadadosAvisoCompletos(raw, fObj.originalName || fObj.fileName || '', fObj.refDate || '');
            if (fObj.isTemplate || meta.isTemplate) {
              arquivosIgnorados.push({ fileName: fObj.fileName, motivo: 'Modelo em branco (fraseologia)' });
              return;
            }
            if (ehTextoCorrompidoOuSemExtracao(raw) && !meta.numAviso && !fObj.numAviso) {
              arquivosIgnorados.push({ fileName: fObj.fileName, motivo: 'Texto ilegível / PDF escaneado sem número' });
              return;
            }
            if (meta.tipoLabel === 'CANCELAMENTO' || fObj.tipoAviso === 'CANCELAMENTO') {
              arquivosIgnorados.push({ fileName: fObj.fileName, motivo: 'Aviso de Cancelamento (não entra no IAAMT)' });
              return;
            }
            const parsed = parsearAvisoColabV44(fObj, detalheMap);
            if (!parsed) {
              arquivosIgnorados.push({ fileName: fObj.fileName, motivo: 'Sem linhas válidas extraídas / Cancelamento' });
              return;
            }
            arquivosUsados.push({ cat: 'AVISO', fileName: fObj.fileName, refDate: fObj.refDate || '' });
            parsedList.push(parsed);
          });
          linhas = consolidarAvisosPorAreaV44(parsedList);
        } else {
          avisosHidratados.forEach(fObj => {
            const raw = String(fObj.text || '');
            const meta = extrairMetadadosAvisoCompletos(raw, fObj.originalName || fObj.fileName || '', fObj.refDate || '');
            if (fObj.isTemplate || meta.isTemplate) {
              arquivosIgnorados.push({ fileName: fObj.fileName, motivo: 'Modelo em branco (fraseologia)' });
              return;
            }
            if (ehTextoCorrompidoOuSemExtracao(raw) && !meta.numAviso && !fObj.numAviso) {
              arquivosIgnorados.push({ fileName: fObj.fileName, motivo: 'Texto ilegível / PDF escaneado sem número' });
              return;
            }
            if (meta.tipoLabel === 'CANCELAMENTO' || fObj.tipoAviso === 'CANCELAMENTO') {
              arquivosIgnorados.push({ fileName: fObj.fileName, motivo: 'Aviso de Cancelamento (não entra no IAAMT)' });
              return;
            }
            const parsedRows = parsearAvisoWeb(fObj, detalheMap);
            if (!parsedRows.length) {
              arquivosIgnorados.push({ fileName: fObj.fileName, motivo: 'Sem linhas válidas extraídas' });
              return;
            }
            parsedRows.forEach(r => { r.srcFileName = fObj.fileName; });
            arquivosUsados.push({ cat: 'AVISO', fileName: fObj.fileName, refDate: fObj.refDate || '' });
            linhas.push(...parsedRows);
          });
        }

        const selectedDaysSetMm = Array.isArray(opts.selectedDays) && opts.selectedDays.length
          ? new Set(opts.selectedDays.map(d => String(d || '').slice(0, 10)))
          : null;
        if (selectedDaysSetMm && linhasProcessadas.length) {
          linhasProcessadas = linhasProcessadas.filter(rw => {
            const isoRw = normalizarDataIsoQualquer(rw.dtAlvoISO || rw.data || '');
            return !isoRw || selectedDaysSetMm.has(isoRw);
          });
        }
        shipHidratados.forEach(sf => arquivosUsados.push({ cat: 'SHIP', fileName: sf.fileName, refDate: sf.refDate || '' }));
        (detInfo?.sourceFiles || []).forEach(df => arquivosUsados.push({ cat: 'DETALHE', fileName: df.fileName, refDate: df.refDate || '' }));

        let metarList = [], simcostaList = [], ch11List = [];
        if (useV44 && linhas.length) {
          const mesesSet = new Map();
          mesesSet.set(`${yyP}-${mmP}`, [yyP, mmP]);
          linhas.forEach(it => {
            if (it.dtIni && it.dtFim && typeof _v44MesesNaJanela === 'function') {
              _v44MesesNaJanela(new Date(it.dtIni.getTime() - 6 * 3600000), new Date(it.dtFim.getTime() + 6 * 3600000)).forEach(([y, m]) => {
                mesesSet.set(`${y}-${m}`, [y, m]);
              });
            }
          });
          const mesesArr = Array.from(mesesSet.values());
          reportAv(`🛰️ [${perBr}] Carregando METAR/Plataformas, Boias SiMCosta e PNBOIA CH-11 (${mesesArr.length} mês/meses)...`, 30, 'info', true);
          const [metarResArr, simResArr, ch11ResArr] = await Promise.all([
            Promise.all(mesesArr.map(([y, m]) => carregarMetarMesIemV44(y, m, msg => reportAv(msg, 34), { signal: compSignalAv }))),
            Promise.all(mesesArr.map(([y, m]) => carregarSimcostaMesV44(y, m, msg => reportAv(msg, 38), { signal: compSignalAv }))),
            typeof carregarCh11PnboiaMesV52 === 'function'
              ? Promise.all(mesesArr.map(([y, m]) => carregarCh11PnboiaMesV52(y, m, msg => reportAv(msg, 40), { signal: compSignalAv })))
              : Promise.resolve([])
          ]);
          metarResArr.forEach(mr => metarList.push(...(mr?.list || [])));
          simResArr.forEach(sr => simcostaList.push(...(sr?.list || [])));
          ch11ResArr.forEach(cr => ch11List.push(...(cr?.list || [])));
          if (isCancelledAv()) {
            wasCancelledAv = true;
            reportAv(`⏹ Comparação de ${perBr} cancelada durante consulta às APIs in situ.`, 95, 'warn', true);
            return { ok: false, cancelled: true, periodo: per };
          }
        }

        if (!silencioso && typeof iniciarHudProgressoSMM === 'function' && typeof iniciarMonitorComparacaoV50 !== 'function') {
          iniciarHudProgressoSMM('comp_avisos', {
            title: `⚠️ Comparando Avisos — ${perBr}`,
            step: `Validando ${linhas.length} linha(s) (Fase 1 in situ)...`,
            current: 0,
            total: Math.max(1, linhas.length)
          });
        }
        reportAv(`🔍 [${perBr}] Fase 1: Validando ${linhas.length} linha(s) de aviso(s) contra observações in situ...`, 46, 'info', true);

        const sensoresResumo = { pnboiaCh11: 0, ship: 0, metar: 0, plataforma: 0, simcosta: 0, contingencia: 0, naoObs: 0 };
        const linhasFinais = [];
        const pendentesContIndices = [];
        let avalCount = 0;

        for (let i = 0; i < linhas.length; i++) {
          if (isCancelledAv()) {
            wasCancelledAv = true;
            break;
          }
          const it = linhas[i];
          if (useV44) {
            const avRes = auditarAvisoColabV44(it, { metarList, shipList: shipObs, simcostaList, ch11List, usarContingencia: false });
            if (avRes.veredito === 'NÃO OBSERVADO') pendentesContIndices.push(i);
            const { dtIni: _di, dtFim: _df, geom: _g, geomCosta: _gc, bbox: _bb, ...slimRow } = avRes;
            slimRow.srcFileName = avRes.arquivoOrigem || it.arquivoOrigem || it.srcFileName || '';
            linhasFinais.push(slimRow);
          } else {
            const obsAreaShip = shipObs.filter(o => o.areas.includes(it.area));
            const maxShipBft = obsAreaShip.filter(o => o.bft != null).reduce((acc, o) => Math.max(acc, o.bft), -1);
            const maxShipWave = obsAreaShip.filter(o => o.waveM != null).reduce((acc, o) => Math.max(acc, o.waveM), -1);
            const centro = METAREA_V_CENTROS[it.area] || [-25.0, -43.0];
            const mar = await consultarSerieMarineOpenMeteo(centro[0], centro[1], it.dtIniISO, it.dtFimISO);
            const bftFinal = maxShipBft >= 0 ? maxShipBft : mar.maxBft;
            const waveFinal = maxShipWave >= 0 ? maxShipWave : mar.maxWaveM;
            const fonteTxt = maxShipBft >= 0 || maxShipWave >= 0 ? `SHIP (${obsAreaShip.length})` : (mar.fonte || 'API');
            const av = avaliarRegraFeid(it, bftFinal, waveFinal);
            it.veredito = av.veredito;
            it.obsTexto = `${fonteTxt}: ${av.resumo}`;
            linhasFinais.push(it);
          }
          avalCount++;
          if (i % 10 === 0 && typeof smmYieldMainThread === 'function') await smmYieldMainThread();
        }

        if (wasCancelledAv || isCancelledAv()) {
          wasCancelledAv = true;
          reportAv(`⏹ Comparação de ${perBr} interrompida (${avalCount}/${linhas.length} avaliado(s)); meses já salvos preservados.`, 95, 'warn', true);
          return { ok: false, cancelled: true, periodo: per };
        }

        // Fase 2 (sob demanda): somente se houver avisos não resolvidos pelas camadas in situ
        if (useV44 && pendentesContIndices.length > 0 && !isCancelledAv()) {
          const mesesPendMap = new Map();
          const ptsPend = [];
          let hasVisPend = false;
          let hasOndaPend = false;
          pendentesContIndices.forEach(idxP => {
            const itP = linhas[idxP];
            if (!itP) return;
            const tNorm = typeof _v44Norm === 'function' ? _v44Norm(itP.tipo || '') : String(itP.tipo || '').toUpperCase();
            if (/VISIBILIDADE|NEVOEIRO/.test(tNorm)) hasVisPend = true;
            if (/MAR|RESSACA/.test(tNorm)) hasOndaPend = true;
            if (itP.dtIni && itP.dtFim && typeof _v44MesesNaJanela === 'function') {
              _v44MesesNaJanela(new Date(itP.dtIni.getTime() - 6 * 3600000), new Date(itP.dtFim.getTime() + 6 * 3600000)).forEach(([y, m]) => {
                mesesPendMap.set(`${y}-${m}`, [y, m]);
              });
            }
            const repsP = SMM_V44_PONTOS_REPRESENTATIVOS_AREAS[itP.area] || [];
            repsP.slice(0, 3).forEach(p => ptsPend.push(p));
            const ehMar = (la, lo) => typeof enquadrarAreaMetareaV44 !== 'function' || enquadrarAreaMetareaV44(la, lo, false).length > 0;
            if (itP.bbox?.latCentro != null && (!hasOndaPend || ehMar(itP.bbox.latCentro, itP.bbox.lonCentro))) {
              ptsPend.push([itP.bbox.latCentro, itP.bbox.lonCentro]);
            }
            (itP.bbox?.pontos || []).slice(0, 2).forEach(p => {
              if (!hasOndaPend || ehMar(p[0], p[1])) ptsPend.push(p);
            });
          });
          const mesesPendArr = mesesPendMap.size ? Array.from(mesesPendMap.values()) : [[yyP, mmP]];
          reportAv(`🌐 [${perBr}] Fase 2 sob demanda: carregando ERA5 / Open-Meteo apenas para ${pendentesContIndices.length} aviso(s) sem sensor in situ...`, 58, 'info', true);
          await Promise.all(mesesPendArr.map(([y, m]) => carregarGradeOpenMeteoMesLoteV44(ptsPend, y, m, {
            incluirVisibilidade: hasVisPend,
            skipMarine: !hasOndaPend,
            signal: compSignalAv
          })));
          if (isCancelledAv()) {
            wasCancelledAv = true;
            reportAv(`⏹ Comparação de ${perBr} cancelada durante contingência Open-Meteo.`, 95, 'warn', true);
            return { ok: false, cancelled: true, periodo: per };
          }
          for (let j = 0; j < pendentesContIndices.length; j++) {
            if (isCancelledAv()) { wasCancelledAv = true; break; }
            const idxP = pendentesContIndices[j];
            const itP = linhas[idxP];
            const avRes2 = auditarAvisoColabV44(itP, { metarList, shipList: shipObs, simcostaList, ch11List, usarContingencia: true });
            const { dtIni: _di2, dtFim: _df2, geom: _g2, geomCosta: _gc2, bbox: _bb2, ...slimRow2 } = avRes2;
            slimRow2.srcFileName = avRes2.arquivoOrigem || itP.arquivoOrigem || itP.srcFileName || '';
            linhasFinais[idxP] = slimRow2;
          }
          if (wasCancelledAv || isCancelledAv()) {
            wasCancelledAv = true;
            reportAv(`⏹ Comparação de ${perBr} interrompida durante Fase 2.`, 95, 'warn', true);
            return { ok: false, cancelled: true, periodo: per };
          }
        }

        const liveCountsAv = { c: 0, a: 0, i: 0, n: 0 };
        reusedRowsAv.forEach(rr => {
          if (rr.veredito === 'CORRETO') liveCountsAv.c++;
          else if (rr.veredito === 'ACEITÁVEL') liveCountsAv.a++;
          else if (rr.veredito === 'INCORRETO') liveCountsAv.i++;
          else liveCountsAv.n++;
        });
        for (let i = 0; i < linhasFinais.length; i++) {
          const rowAv = linhasFinais[i];
          if (useV44) {
            const fNorm = normTxtSemAcento(rowAv?.fonte || '');
            if (rowAv?.veredito === 'NÃO OBSERVADO') sensoresResumo.naoObs++;
            else if (fNorm.includes('PNBOIA') || fNorm.includes('CH-11')) sensoresResumo.pnboiaCh11++;
            else if (fNorm.includes('NAVIO') || fNorm.includes('SHIP')) sensoresResumo.ship++;
            else if (fNorm.includes('PLATAFORMA')) sensoresResumo.plataforma++;
            else if (fNorm.includes('SIMCOSTA')) sensoresResumo.simcosta++;
            else if (fNorm.includes('METAR')) sensoresResumo.metar++;
            else sensoresResumo.contingencia++;
          }
          if (rowAv?.veredito === 'CORRETO') liveCountsAv.c++;
          else if (rowAv?.veredito === 'ACEITÁVEL') liveCountsAv.a++;
          else if (rowAv?.veredito === 'INCORRETO') liveCountsAv.i++;
          else liveCountsAv.n++;
        }

        if (linhasFinais.length) {
          const liveObjAv = {
            id: 'live_av_' + per,
            tipo: 'AVISOS',
            periodo: per,
            rows: [...reusedRowsAv, ...linhasFinais],
            isLive: true,
            folderIdx: folderIdxAv,
            folderTotal: folderTotAv
          };
          if (typeof globalThis !== 'undefined' && globalThis.smmLiveCompRun) {
            globalThis.smmLiveCompRun.AVISOS = liveObjAv;
          }
          if (!silencioso && typeof atualizarKpisLiveCompV50 === 'function') {
            atualizarKpisLiveCompV50('AVISOS', liveObjAv, { force: true });
          }
          if (!silencioso && typeof agendarAtualizacaoGraficosSgqAoVivoV50 === 'function') {
            agendarAtualizacaoGraficosSgqAoVivoV50('AVISOS');
          }
          if (!silencioso && typeof atualizarProgressoComparacaoV50 === 'function') {
            atualizarProgressoComparacaoV50({
              pct: calcBatchPctAv(92),
              itemIdx: linhasFinais.length,
              itemTotal: linhas.length,
              step: `${linhasFinais.length} aviso(s) validado(s) (${pendentesContIndices.length} contingência sob demanda)`,
              counts: { ...liveCountsAv }
            });
          }
          if (!silencioso && typeof atualizarHudProgressoSMM === 'function' && typeof iniciarMonitorComparacaoV50 !== 'function') {
            atualizarHudProgressoSMM('comp_avisos', { current: linhasFinais.length, total: linhas.length, step: `${linhasFinais.length} linha(s) avaliada(s)` });
          }
        }

        const linhasProcessadas = [...reusedRowsAv, ...linhasFinais.slice(0, avalCount)];
        const nowIso = new Date().toISOString();
        const prevOrigCounts = {
          texto: linhasProcessadas.filter(x => x.previsorOrigem === 'texto').length,
          detalhe: linhasProcessadas.filter(x => x.previsorOrigem === 'detalhe').length,
          ausente: linhasProcessadas.filter(x => !x.previsor || x.previsor === '—').length
        };
        const previsoresIdentificados = Array.from(new Set(linhasProcessadas.map(x => x.previsor).filter(p => p && p !== '—'))).sort();
        const executor = (typeof smmAuthSession !== 'undefined' && (smmAuthSession?.fullName || smmAuthSession?.email))
          || (typeof cloudSyncCfg !== 'undefined' && cloudSyncCfg?.terminal)
          || 'Supervisor';

        const confAv = _v52MontarAuditoriaConfiancaComp(sensoresResumo, pront, ch11List.length);
        const shipEmptyAv = shipHidratados.filter(s => !String(s?.text || '').trim());
        const avEmpty = avisosHidratados.filter(a => !String(a?.text || '').trim());
        shipEmptyAv.forEach(s => {
          arquivosIgnorados.push({ fileName: s.fileName, motivo: 'SHIP sem texto após hidratação (verificar binário)' });
        });
        if (shipEmptyAv.length) confAv.alertasConfianca.push(`${shipEmptyAv.length} arquivo(s) SHIP estavam sem texto na nuvem.`);
        if (avEmpty.length) confAv.alertasConfianca.push(`${avEmpty.length} aviso(s) estavam sem texto legível após hidratação.`);
        const coberturaArquivos4GruposAv = {
          primarioLabel: 'Avisos de Mau Tempo',
          primarioTotal: avisosFiles.length,
          primarioUsados: arquivosUsados.filter(u => u.cat === 'AVISO').length,
          shipTotal: shipFiles.length,
          shipComTexto: shipHidratados.length - shipEmptyAv.length,
          shipObs: shipObs.length,
          detalheTotal: detInfo?.sourceFiles?.length || detFilesMes.length,
          detalheDiasPrevisor: detInfo?.previsorDaysCount || 0,
          detalheDiasAnalista: detInfo?.equipeDaysCount || 0
        };
        const receipt = {
          periodo: per,
          periodoLabel: perBr,
          engineVersion: useV44 ? SMM_V44_ENGINE_VERSION : '43.2',
          executadoEm: nowIso,
          executadoEmBR: new Date(nowIso).toLocaleString('pt-BR'),
          executor,
          modo: opts.origemAuto || `Completa do mês ${perBr} (Motor v${useV44 ? `${SMM_V44_ENGINE_VERSION} Colab` : '43.2'})`,
          qtdPrimario: avisosFiles.length,
          qtdShipArquivos: shipFiles.length,
          qtdShipObs: shipObs.length,
          detalheResumo: detInfo?.sourceFiles?.[0]
            ? `${detInfo.sourceFiles[0].fileName} (${detInfo.previsorDaysCount || 0} dias Prev.)`
            : `${detInfo?.previsorDaysCount || 0} dias de Previsor`,
          totalLinhas: linhasProcessadas.length,
          previsoresIdentificados,
          previsorOrigemCounts: prevOrigCounts,
          sensoresResumo,
          coberturaInSituPct: confAv.coberturaInSituPct,
          alertasConfianca: confAv.alertasConfianca,
          coberturaArquivos4Grupos: coberturaArquivos4GruposAv,
          diasFaltantes: { ship: pront?.grupo2?.missingDays || [], boletins: [] },
          arquivosUsados,
          arquivosIgnorados,
          revisoesPreservadas: 0
        };

        let linhasFinaisSaveAv = linhasProcessadas;
        if (opts.partialDaysMerge) {
          const prevMesAv = (sectionData.runs || []).find(r => r && r.tipo === 'AVISOS' && r.periodo === per);
          if (prevMesAv && Array.isArray(prevMesAv.rows) && prevMesAv.rows.length) {
            const procKeysAv = new Set(linhasProcessadas.map(rw => (typeof gerarChaveUnicaLinhaAvisoSMM === 'function'
              ? gerarChaveUnicaLinhaAvisoSMM(rw, per)
              : `${rw.numAviso || ''}|${rw.area || ''}|${rw.inicio || rw.emissao || ''}`)));
            const procFilesAv = new Set(avisosFiles.map(f => String(f.fileName || '').trim()));
            const keptOldAv = prevMesAv.rows.filter(oldRw => {
              const okKey = typeof gerarChaveUnicaLinhaAvisoSMM === 'function'
                ? gerarChaveUnicaLinhaAvisoSMM(oldRw, per)
                : `${oldRw.numAviso || ''}|${oldRw.area || ''}|${oldRw.inicio || oldRw.emissao || ''}`;
              if (procKeysAv.has(okKey)) return false;
              const src = String(oldRw.srcFileName || oldRw.arquivoOrigem || '').trim();
              if (src && src.split(' + ').some(part => procFilesAv.has(part.trim()))) return false;
              return true;
            });
            linhasFinaisSaveAv = [...linhasProcessadas, ...keptOldAv];
          }
        }

        const feidActiveAv = typeof obterFeidAtivaV55 === 'function' ? obterFeidAtivaV55('IAAMT') : null;
        const runTemp = {
          id: 'run_av_' + Date.now(),
          tipo: 'AVISOS',
          periodo: per,
          engineVersion: useV44 ? SMM_V44_ENGINE_VERSION : undefined,
          modo: receipt.modo,
          createdAt: nowIso,
          executadoEm: nowIso,
          executadoPor: executor,
          shipCount: shipObs.length,
          rows: linhasFinaisSaveAv,
          bundleSig: opts.partialDaysMerge ? '' : curBundleSigAv,
          shipSig: curShipSig,
          detSig: curDetSig,
          fileSigs: opts.partialDaysMerge ? {} : curFileSigs,
          ...(feidActiveAv ? {
            feidStampV55: {
              controlNo: feidActiveAv.numeroControle,
              revisionNumber: feidActiveAv.revisionNumber,
              paramsSignature: feidActiveAv.paramsSignature,
              publishedAt: feidActiveAv.publishedAt || ''
            }
          } : {}),
          receipt
        };

        if (typeof registrarExecucaoNoHistoricoLeveSMM === 'function') {
          const stExec = typeof calcularTaxaBasicaRowsSMM === 'function' ? calcularTaxaBasicaRowsSMM('AVISOS', linhasProcessadas) : { c: 0, a: 0, i: 0, n: 0, taxaPct: null };
          registrarExecucaoNoHistoricoLeveSMM({
            id: runTemp.id,
            tipo: 'AVISOS',
            periodo: per,
            modo: receipt.modo,
            origem: opts.origemAuto ? 'AUTO' : 'WEB',
            createdAt: nowIso,
            totalLinhas: linhasProcessadas.length,
            corretos: stExec.c, aceitaveis: stExec.a, incorretos: stExec.i, naoObs: stExec.n, taxaPct: stExec.taxaPct
          });
        }

        if (typeof substituirMesNaRodadaPreservandoRevisoesSMM === 'function') {
          const subRes = substituirMesNaRodadaPreservandoRevisoesSMM(sectionData.runs || [], runTemp, sectionData.auditoriaIncorretos || [], sectionData.runsHistoryLog || []);
          sectionData.runs = subRes.runs;
          sectionData.runsHistoryLog = subRes.runsHistoryLog;
          currentAvisosRun = subRes.runMes;
        } else {
          currentAvisosRun = runTemp;
          sectionData.runs = [runTemp, ...(sectionData.runs || []).filter(r => !(r.tipo === 'AVISOS' && r.periodo === per))];
        }

        if (!opts.partialDaysMerge && typeof marcarArquivosComoAvaliadosSMM === 'function' && (!smmCompCancelRequested || avalCount === linhas.length)) {
          marcarArquivosComoAvaliadosSMM('AVISOS', avisosFiles);
        }
        if (sectionData.autoCompareMeta) {
          sectionData.autoCompareMeta.lastRunAt = nowIso;
          sectionData.autoCompareMeta.lastSummary = `Avisos ${perBr}: ${linhasProcessadas.length} linha(s)`;
        }

        if (typeof registrarMesConcluidoLoteStatsV50 === 'function' && opts._fromBatchV49) {
          registrarMesConcluidoLoteStatsV50('AVISOS', currentAvisosRun?.rows || linhasProcessadas);
        }
        if (typeof globalThis !== 'undefined' && globalThis.smmLiveCompRun) {
          globalThis.smmLiveCompRun.AVISOS = null;
        }
        if (!opts.partialDaysMerge && (!smmCompCancelRequested || avalCount === linhas.length) && typeof calcularHashPastaCompV49 === 'function') {
          const hashAvV49 = calcularHashPastaCompV49('AVISOS', per);
          if (currentAvisosRun) currentAvisosRun.folderHashV49 = hashAvV49;
          if (typeof salvarHashPastaCompV49 === 'function') salvarHashPastaCompV49('AVISOS', per, hashAvV49);
        }
        if (typeof garantirListaAuditoriaIncorretos === 'function') garantirListaAuditoriaIncorretos();
        await salvarDadosSecaoNuvem();
        renderizarResultadoAvisos(currentAvisosRun);
        if (typeof renderizarPreflightComparacaoSMM === 'function') renderizarPreflightComparacaoSMM('AVISOS');
        if (typeof renderizarReciboRodadaComparacaoSMM === 'function') renderizarReciboRodadaComparacaoSMM('AVISOS', currentAvisosRun);
        if (typeof atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') atualizarGraficosEFichasSgqPosComparacaoSMM();
        else {
          renderizarHistoricoRodadasSecao();
          if (typeof atualizarBadgeAuditoriaIncorretos === 'function') atualizarBadgeAuditoriaIncorretos();
        }
        if (!silencioso && typeof agendarAtualizacaoGraficosSgqAoVivoV50 === 'function') {
          agendarAtualizacaoGraficosSgqAoVivoV50('AVISOS', true);
        }
        const revMsg = currentAvisosRun?.receipt?.revisoesPreservadas ? ` • ${currentAvisosRun.receipt.revisoesPreservadas} revisão(ões) preservada(s)` : '';
        if (prog) prog.textContent = `✅ Comparação de ${perBr} concluída! ${linhasProcessadas.length} linha(s) • ${shipObs.length} obs. SHIP • ${previsoresIdentificados.length} previsor(es)${revMsg}.`;
        if (ownMonitorAv && typeof finalizarMonitorComparacaoV50 === 'function') {
          finalizarMonitorComparacaoV50({
            status: 'done',
            summary: `✅ Avisos ${perBr}: ${linhasProcessadas.length} linha(s) avaliadas.`,
            diag: { processed: [`${perBr} (${linhasProcessadas.length} linhas)`], skipped: [], pending: [] }
          });
        }
        if (!silencioso) {
          mostrarToast(`✅ Avisos de ${perBr} comparados (${linhasProcessadas.length} linhas) — Recibo e Gráficos SGQ atualizados!`);
        }
        return { ...(currentAvisosRun || {}), ok: true, periodo: per, run: currentAvisosRun };
      } catch (errAv) {
        if (ownMonitorAv && typeof finalizarMonitorComparacaoV50 === 'function') {
          finalizarMonitorComparacaoV50({
            status: 'error',
            summary: `⚠️ Erro ao comparar Avisos ${perBr}: ${errAv?.message || errAv}`,
            diag: { processed: [], skipped: [], pending: [`${perBr} (erro)`] }
          });
        }
        throw errAv;
      } finally {
        if (typeof globalThis !== 'undefined' && globalThis.smmLiveCompRun) {
          globalThis.smmLiveCompRun.AVISOS = null;
        }
        if (ownMonitorAv && wasCancelledAv && typeof finalizarMonitorComparacaoV50 === 'function') {
          finalizarMonitorComparacaoV50({
            status: 'cancelled',
            summary: `⏹ Comparação de Avisos ${perBr} interrompida.`,
            diag: { processed: [], skipped: [], pending: [`${perBr} (interrompido)`] }
          });
        }
        if (!silencioso && typeof finalizarHudProgressoSMM === 'function') finalizarHudProgressoSMM('comp_avisos');
        autoCompRunning.avisos = false;
        if (!opts._fromBatchV49) {
          if (typeof limparCompAbortControllerSMM === 'function') limparCompAbortControllerSMM();
          if (typeof smmCompCancelRequested !== 'undefined') smmCompCancelRequested = false;
          if (typeof globalThis !== 'undefined') globalThis.smmCompCancelRequested = false;
        }
        if (btn) btn.disabled = false;
        if (typeof renderizarBannerAutoComparacaoSMM === 'function') renderizarBannerAutoComparacaoSMM();
      }
    }

    let secAvisosPageLimit = 150;
    let _secAvisosPagerKey = '';

    function expandirTabelaAvisosSMM(mostrarTodos = false) {
      if (mostrarTodos) secAvisosPageLimit = 1000000;
      else secAvisosPageLimit += 150;
      if (currentAvisosRun) renderizarResultadoAvisos(currentAvisosRun, { keepPage: true });
    }
    if (typeof globalThis !== 'undefined') globalThis.expandirTabelaAvisosSMM = expandirTabelaAvisosSMM;
    if (typeof window !== 'undefined') window.expandirTabelaAvisosSMM = expandirTabelaAvisosSMM;

    function renderizarResultadoAvisos(run, opts = {}) {
      const kpiEl = document.getElementById('secAvisosKpis');
      const areaEl = document.getElementById('secAvisosAreaStats');
      const tb = document.getElementById('secAvisosResultBody');
      if (!run || !tb) return;
      const rows = run.rows || [];

      const areaSel = document.getElementById('secAvisosAreaFilter');
      if (areaSel) {
        const prevA = areaSel.value || 'ALL';
        const areasUniq = Array.from(new Set(rows.map(r => r.area).filter(Boolean))).sort();
        areaSel.innerHTML = `<option value="ALL">Todas áreas (${areasUniq.length})</option>` + areasUniq.map(ar => `<option value="${escapeHtml(ar)}">${escapeHtml(ar)}</option>`).join('');
        if (areasUniq.includes(prevA)) areaSel.value = prevA;
      }

      const fArea = areaSel?.value || 'ALL';
      const fVer = document.getElementById('secAvisosVereditoFilter')?.value || 'ALL';
      const q = (document.getElementById('secAvisosSearch')?.value || '').trim().toLowerCase();
      const filterSig = `${run.id || ''}|${fArea}|${fVer}|${q}`;
      if (!opts?.keepPage && filterSig !== _secAvisosPagerKey) {
        secAvisosPageLimit = 150;
      }
      _secAvisosPagerKey = filterSig;

      const filteredIdx = rows.map((r, idx) => ({ r, idx })).filter(({ r }) => {
        if (fArea !== 'ALL' && r.area !== fArea) return false;
        if (fVer !== 'ALL' && r.veredito !== fVer) return false;
        if (q && !`${r.numAviso} ${r.tipo} ${r.area} ${r.previsor} ${r.obsTexto} ${r.previsto || ''}`.toLowerCase().includes(q)) return false;
        return true;
      }).sort((a, b) => compararAvisosNumerico(a.r, b.r, secAvisosSortDir));

      const baseKpi = filteredIdx.map(x => x.r);
      const c = baseKpi.filter(r => r.veredito === 'CORRETO').length;
      const a = baseKpi.filter(r => r.veredito === 'ACEITÁVEL').length;
      const inc = baseKpi.filter(r => r.veredito === 'INCORRETO').length;
      const no = baseKpi.filter(r => r.veredito === 'NÃO OBSERVADO').length;
      const aval = c + a + inc;
      const iaamt = aval ? Math.round(((c + a) / aval) * 100) : 0;
      const tae = aval ? Math.round((c / aval) * 100) : 0;

      const filteredUnfiltered = fArea === 'ALL' && fVer === 'ALL' && !q;
      const batchStatsAv = typeof globalThis !== 'undefined' ? globalThis.smmLiveBatchStats?.AVISOS : null;
      if (filteredUnfiltered && batchStatsAv && (batchStatsAv.totalFolders > 1 || batchStatsAv.completedFolders > 0) && typeof atualizarKpisLiveCompV50 === 'function') {
        atualizarKpisLiveCompV50('AVISOS', run, { force: true });
      } else if (kpiEl) {
        if (kpiEl.dataset) delete kpiEl.dataset.smmKpiLiveShell;
        kpiEl.innerHTML = `
        <div class="sec-kpi-card"><div class="k-lbl">Período</div><div class="k-val" style="font-size:0.95rem;color:var(--accent);">${escapeHtml(run.periodo)}${run.origem === 'DRIVE_COLAB' ? ' ☁️' : ''}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">Total Aval.</div><div class="k-val">${baseKpi.length}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">✅ Correto</div><div class="k-val" style="color:var(--success);">${c}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">🟦 Aceitável</div><div class="k-val" style="color:var(--info,#38bdf8);">${a}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">❌ Incorreto</div><div class="k-val" style="color:var(--danger);">${inc}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">⚪ Não Obs.</div><div class="k-val">${no}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">🎯 IAAMT</div><div class="k-val" style="color:var(--accent);">${aval ? iaamt + '%' : '—'}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">TAE Estrito</div><div class="k-val">${aval ? tae + '%' : '—'}</div></div>`;
      }

      if (areaEl) {
        const areas = Array.from(new Set(rows.map(r => r.area).filter(Boolean)));
        areaEl.innerHTML = areas.map(ar => {
          const rs = rows.filter(x => x.area === ar);
          const ok = rs.filter(x => x.veredito === 'CORRETO' || x.veredito === 'ACEITÁVEL').length;
          const tot = rs.filter(x => x.veredito !== 'NÃO OBSERVADO').length;
          return `<span class="badge badge-muted"><b>${escapeHtml(ar)}:</b> ${tot ? Math.round((ok / tot) * 100) + '%' : '—'} (${rs.length})</span>`;
        }).join('');
      }

      if (!filteredIdx.length) {
        tb.innerHTML = `<tr><td colspan="8"><div class="empty-state" style="padding:18px;">Nenhuma linha encontrada neste filtro.</div></td></tr>`;
        return;
      }

      const visibleIdx = filteredIdx.slice(0, secAvisosPageLimit);
      const pagerRowHtml = filteredIdx.length > visibleIdx.length
        ? `<tr class="smm-table-pager-row"><td colspan="8" style="text-align:center;padding:10px;background:var(--bg-subtle);">Mostrando <strong>${visibleIdx.length}</strong> de <strong>${filteredIdx.length}</strong> aviso(s) <button type="button" class="btn btn-xs btn-primary" style="margin-left:8px;" onclick="expandirTabelaAvisosSMM(false)">+150 linhas</button> <button type="button" class="btn btn-xs" style="margin-left:4px;" onclick="expandirTabelaAvisosSMM(true)">Mostrar todos (${filteredIdx.length})</button></td></tr>`
        : '';

      tb.innerHTML = visibleIdx.map(({ r, idx: i }) => {
        const janelaHtml = r.janela
          ? escapeHtml(r.janela)
          : `${escapeHtml((r.dtIniISO || '').slice(5, 16).replace('T', ' '))}Z<br>→ ${escapeHtml((r.dtFimISO || '').slice(5, 16).replace('T', ' '))}Z`;
        const prevHtml = r.previsto
          ? escapeHtml(r.previsto)
          : `${r.bftMin != null ? `Bft ${r.bftMin}-${r.bftMax}` : ''}${r.ondaMin != null ? ` ${r.ondaMin}-${r.ondaMax}m` : ''}`;
        return `<tr>
          <td><strong>${escapeHtml(r.numAviso)}</strong><div style="font-size:0.69rem;color:var(--text-muted);">${escapeHtml(r.tipo)}</div></td>
          <td><span class="badge badge-info">${escapeHtml(r.area)}</span></td>
          <td class="mono" style="font-size:0.70rem;">${janelaHtml}</td>
          <td class="mono" style="font-size:0.71rem;">${prevHtml || '—'}</td>
          <td style="font-size:0.72rem;max-width:255px;" title="${escapeHtml(r.sensorEspecifico || '')}">${escapeHtml(r.obsTexto || '—')}${r.tipoOrigem ? `<div style="font-size:0.65rem;margin-top:2px;color:${r.tipoOrigem.includes('CONTING') ? '#fde68a' : (r.tipoOrigem.includes('REAL') ? '#6ee7b7' : 'var(--text-muted)')};">${escapeHtml(r.tipoOrigem)}${r.dataHoraObs && r.dataHoraObs !== '—' ? ` • ${escapeHtml(r.dataHoraObs)}` : ''}</div>` : ''}</td>
          <td>
            <div style="display:flex;align-items:center;gap:4px;">
              <select class="inline-input" style="width:128px;font-weight:700;" onchange="atualizarVereditoRunAvisos('${run.id}',${i},this.value)">
                ${['CORRETO','ACEITÁVEL','INCORRETO','NÃO OBSERVADO'].map(v => `<option value="${v}" ${r.veredito === v ? 'selected' : ''}>${v}</option>`).join('')}
              </select>
              <button type="button" class="btn btn-xs ${r.veredito === 'INCORRETO' ? 'btn-danger' : ''}" onclick="abrirModalAuditoriaErroImediatoV50('AVISOS','${escapeHtml(run.id)}',${i})" title="Auditoria imediata deste aviso">🔎</button>
            </div>
          </td>
          <td><input class="inline-input" style="width:140px;" value="${escapeHtml(r.nota || '')}" placeholder="Revisão..." onchange="atualizarNotaRunAvisos('${run.id}',${i},this.value)" /></td>
          <td style="font-size:0.72rem;">${escapeHtml(r.previsor || '—')}</td>
        </tr>`;
      }).join('') + pagerRowHtml;
    }

    function definirRunAtualComparacaoSMM(tipo, run) {
      const key = tipo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
      if (key === 'METEOROMARINHA') {
        currentMeteoroRun = run || null;
        renderizarResultadoMeteoro(currentMeteoroRun);
        if (typeof renderizarReciboRodadaComparacaoSMM === 'function') renderizarReciboRodadaComparacaoSMM('METEOROMARINHA', currentMeteoroRun);
      } else {
        currentAvisosRun = run || null;
        renderizarResultadoAvisos(currentAvisosRun);
        if (typeof renderizarReciboRodadaComparacaoSMM === 'function') renderizarReciboRodadaComparacaoSMM('AVISOS', currentAvisosRun);
      }
      return run || null;
    }
    if (typeof globalThis !== 'undefined') globalThis.definirRunAtualComparacaoSMM = definirRunAtualComparacaoSMM;
    if (typeof window !== 'undefined') window.definirRunAtualComparacaoSMM = definirRunAtualComparacaoSMM;

    function sincronizarRunsAtuaisCompSMM(tipoAlvo) {
      const runs = Array.isArray(sectionData?.runs) ? sectionData.runs : [];
      if ((!tipoAlvo || tipoAlvo === 'AVISOS') && currentAvisosRun) {
        const refAv = runs.find(r => r && r.tipo === 'AVISOS' && (r.id === currentAvisosRun.id || String(r.periodo || '') === String(currentAvisosRun.periodo || '')));
        definirRunAtualComparacaoSMM('AVISOS', refAv || null);
      }
      if ((!tipoAlvo || tipoAlvo === 'METEOROMARINHA') && currentMeteoroRun) {
        const refMm = runs.find(r => r && r.tipo === 'METEOROMARINHA' && (r.id === currentMeteoroRun.id || String(r.periodo || '') === String(currentMeteoroRun.periodo || '')));
        definirRunAtualComparacaoSMM('METEOROMARINHA', refMm || null);
      }
    }
    if (typeof globalThis !== 'undefined') globalThis.sincronizarRunsAtuaisCompSMM = sincronizarRunsAtuaisCompSMM;
    if (typeof window !== 'undefined') window.sincronizarRunsAtuaisCompSMM = sincronizarRunsAtuaisCompSMM;

    async function atualizarVereditoRunAvisos(runId, idx, val) {
      const run = sectionData.runs.find(x => x.id === runId);
      if (!run?.rows?.[idx]) return;
      const rw = run.rows[idx];
      if (!rw.origVeredito) rw.origVeredito = rw.veredito;
      rw.veredito = val;
      rw.manualEdited = true;
      currentAvisosRun = run;
      if (typeof garantirListaAuditoriaIncorretos === 'function') garantirListaAuditoriaIncorretos();
      await salvarDadosSecaoNuvem();
      renderizarResultadoAvisos(run);
      if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('comp_sgq', { tipo: 'AVISOS' });
      else if (typeof atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') atualizarGraficosEFichasSgqPosComparacaoSMM();
      else {
        renderizarHistoricoRodadasSecao();
        if (document.getElementById('secSubGraficos')?.classList.contains('active') && typeof renderizarGraficosSgq === 'function') renderizarGraficosSgq();
      }
    }

    async function atualizarNotaRunAvisos(runId, idx, val) {
      const run = sectionData.runs.find(x => x.id === runId);
      if (!run?.rows?.[idx]) return;
      run.rows[idx].nota = val;
      await salvarDadosSecaoNuvem();
    }

    function parsearBoletimMeteoroWeb(fileObj, detalheMap = null) {
      const raw = String(fileObj.text || '');
      const norm = normTxtSemAcento(raw);
      const dtBase = fileObj.refDate || formatDateISO(new Date());
      const out = [];
      const dDia = detalheMap?.[dtBase] || null;
      const previsorDia = dDia?.previsor1
        ? (typeof padronizarNomePrevisorSMM === 'function' ? padronizarNomePrevisorSMM(dDia.previsor1) : dDia.previsor1)
        : '—';
      const analistaDia = dDia
        ? (typeof padronizarNomeAnalistaSMM === 'function' ? padronizarNomeAnalistaSMM(dDia.analistaDia || dDia.analistaNoite || '—') : (dDia.analistaDia || dDia.analistaNoite || '—'))
        : '—';
      const idx48 = norm.search(/PREVISAO\s*48\s*H|48\s*HORAS/);
      const blocos = [{ prazo: '24H', txt: idx48 > 60 ? norm.slice(0, idx48) : norm }];
      if (idx48 > 60) blocos.push({ prazo: '48H', txt: norm.slice(idx48) });

      blocos.forEach(bl => {
        METAREA_V_ORDEM.forEach(area => {
          const aNorm = normTxtSemAcento(area);
          const re = new RegExp(`(?:AREA\\s+)?\\b${aNorm}\\b[:\\-\\s]+([\\s\\S]{15,240}?)(?=(?:AREA\\s+)?\\b(?:ALFA|BRAVO|CHARLIE|DELTA|ECHO|FOXTROT|GOLF|HOTEL|SUL OCEANICA|NORTE OCEANICA)\\b|$)`);
          const m = bl.txt.match(re);
          if (!m) return;
          const trecho = m[1].replace(/\s+/g, ' ').trim();
          const mBft = trecho.match(/FORCA\s*(\d{1,2})(?:\s*(?:A|\/|-)\s*(\d{1,2}))?/);
          const mOnda = trecho.match(/(\d(?:[.,]\d)?)\s*(?:A|\/|-)\s*(\d(?:[.,]\d)?)\s*M/);
          out.push({
            id: `${fileObj.id}_${bl.prazo}_${area}`,
            data: dtBase,
            prazo: bl.prazo,
            area,
            previsao: trecho.slice(0, 95),
            bftMin: mBft ? parseInt(mBft[1], 10) : null,
            bftMax: mBft ? parseInt(mBft[2] || mBft[1], 10) : null,
            ondaMin: mOnda ? parseFloat(mOnda[1].replace(',', '.')) : null,
            ondaMax: mOnda ? parseFloat(mOnda[2].replace(',', '.')) : null,
            obsTexto: '',
            veredito: 'NÃO OBSERVADO',
            previsor: previsorDia || '—',
            previsorOrigem: (previsorDia && previsorDia !== '—') ? 'detalhe' : 'ausente',
            analista: analistaDia || '—'
          });
        });
      });
      return out;
    }

    async function executarComparacaoMeteoroWeb(silencioso = false, opts = {}) {
      const perRaw = String(opts.periodo || document.getElementById('secMeteoroPeriod')?.value || '').slice(0, 7);
      if (autoCompRunning.meteoro) {
        if (!silencioso && typeof mostrarToast === 'function') {
          mostrarToast('⏳ Já existe uma comparação de Meteoromarinha em andamento. Aguarde ou clique em ⏹ Parar.');
        }
        return { ok: false, skippedBusy: true, periodo: perRaw };
      }
      if (!/^\d{4}-\d{2}$/.test(perRaw)) {
        if (!silencioso) mostrarToast('⚠️ Escolha primeiro o mês da comparação (MM/AAAA).');
        return { ok: false, blocked: true, reason: 'invalid_period', periodo: perRaw };
      }
      const per = perRaw;
      const perBr = `${per.slice(5, 7)}/${per.slice(0, 4)}`;

      const pront = typeof analisarProntidaoMesComparacaoSMM === 'function'
        ? analisarProntidaoMesComparacaoSMM('METEOROMARINHA', per)
        : null;
      if (pront?.blocked) {
        const msgBlock = `⛔ Faltam arquivos obrigatórios para comparar Meteoromarinha em ${perBr}: ${pront.blockingReasons.join(' | ')}`;
        const prog0 = document.getElementById('secMeteoroProgress');
        if (prog0) { prog0.classList.add('visible'); prog0.textContent = msgBlock; }
        if (!silencioso) {
          if (typeof abrirConfirmacao === 'function') {
            abrirConfirmacao(
              `⛔ Faltam arquivos em ${perBr}`,
              `Para rodar a comparação Meteoromarinha de ${perBr} é obrigatório ter os 3 grupos:\n\n• ${pront.blockingReasons.join('\n• ')}\n\nSe os arquivos foram enviados de outro computador, clique em "🚑 Verificar / Recuperar da Nuvem".`,
              () => { if (typeof reindexarArquivosDaNuvemSecao === 'function') reindexarArquivosDaNuvemSecao(); },
              '🚑 Verificar / Recuperar da Nuvem',
              false
            );
          } else {
            mostrarToast(msgBlock);
          }
        }
        return { ok: false, blocked: true, reasons: pront.blockingReasons || [], periodo: per };
      }
      if (pront?.isPartial && !opts.confirmedPartial && !opts.partialDaysMerge && !silencioso && typeof abrirConfirmacao === 'function') {
        abrirConfirmacao(
          `⚠️ Mês parcial detectado (${perBr})`,
          `Todos os 3 grupos existem em ${perBr}, mas há dias incompletos:\n\n• ${pront.partialWarnings.join('\n• ')}\n\nDeseja rodar a comparação Meteoromarinha de ${perBr} mesmo assim?`,
          () => { executarComparacaoMeteoroWeb(false, { ...opts, periodo: per, confirmedPartial: true }); },
          `▶️ Confirmar e Rodar ${perBr}`,
          false
        );
        return { ok: false, awaitingConfirmation: true, periodo: per };
      }

      const selIdSetMm = Array.isArray(opts.selectedIds) && opts.selectedIds.length ? new Set(opts.selectedIds) : null;
      const ctxIdSetMm = Array.isArray(opts.contextIds) && opts.contextIds.length ? new Set(opts.contextIds) : null;
      const metFilesAll = (sectionData.files || []).filter(f => f && f.category === 'meteoromarinha' && !f.isTemplate && refDateEfetivoArquivoSMM(f).startsWith(per));
      const metFiles = selIdSetMm ? metFilesAll.filter(f => selIdSetMm.has(f.id)) : metFilesAll;
      if (!metFiles.length) {
        if (!silencioso) mostrarToast(`⚠️ Nenhum boletim Meteoromarinha válido encontrado em ${perBr}.`);
        return { ok: false, blocked: true, reason: 'no_files', periodo: per };
      }

      if (!opts.forceFull && !opts._fromBatchV49 && typeof obterInfoCachePastaCompV49 === 'function') {
        const cacheMm = obterInfoCachePastaCompV49('METEOROMARINHA', per);
        if (cacheMm?.cached && cacheMm.savedRun) {
          currentMeteoroRun = cacheMm.savedRun;
          renderizarResultadoMeteoro(currentMeteoroRun);
          const progMmCache = document.getElementById('secMeteoroProgress');
          if (progMmCache) {
            progMmCache.classList.add('visible');
            progMmCache.textContent = `⚡ Meteoromarinha de ${perBr} já foi comparado e não houve alteração nos arquivos — resultado mantido.`;
          }
          if (!silencioso) {
            mostrarToast(`⚡ Meteoromarinha de ${perBr} já comparado e sem divergência — resultado preservado. Marque "Forçar" para reprocessar.`);
          }
          return { ...(currentMeteoroRun || {}), ok: true, fromCache: true, periodo: per, run: currentMeteoroRun };
        }
      }
      // Inclui últimos 2 dias do mês anterior (ou D-1/D-2 da seleção por dia) para montar pares 24H (D-1) e 48H (D-2)
      const [yyM, mmM] = per.split('-').map(n => parseInt(n, 10));
      const dtMPrev1 = new Date(Date.UTC(yyM, mmM - 1, 0)).toISOString().slice(0, 10);
      const dtMPrev2 = new Date(Date.UTC(yyM, mmM - 1, -1)).toISOString().slice(0, 10);
      const dtMNext1 = new Date(Date.UTC(yyM, mmM, 1)).toISOString().slice(0, 10);
      const perAnt = dtMPrev1.slice(0, 7);
      const precisaViradaMesMm = !selIdSetMm || metFiles.some(f => {
        const dd = refDateEfetivoArquivoSMM(f).slice(8, 10);
        return dd === '01' || dd === '02';
      });
      const metFilesContext = (sectionData.files || []).filter(f => {
        if (!f || f.category !== 'meteoromarinha' || f.isTemplate) return false;
        if (ctxIdSetMm && ctxIdSetMm.has(f.id)) return true;
        const eff = refDateEfetivoArquivoSMM(f);
        if (eff.startsWith(per)) return selIdSetMm ? selIdSetMm.has(f.id) : true;
        if (eff === dtMPrev1 || eff === dtMPrev2) {
          return selIdSetMm ? (selIdSetMm.has(f.id) || precisaViradaMesMm) : true;
        }
        return false;
      });
      const selShipMmSet = Array.isArray(opts.shipIds) && opts.shipIds.length ? new Set(opts.shipIds) : null;
      const selDetMmSet = Array.isArray(opts.detIds) && opts.detIds.length ? new Set(opts.detIds) : null;
      const shipFilesAllMm = (sectionData.files || []).filter(f => {
        if (!f || f.category !== 'ship') return false;
        const eff = refDateEfetivoArquivoSMM(f);
        return eff.startsWith(per) || eff === dtMPrev1 || eff === dtMNext1;
      });
      const shipFiles = selShipMmSet ? shipFilesAllMm.filter(f => selShipMmSet.has(f.id)) : shipFilesAllMm;
      const detByHelperMm = typeof _encontrarArquivosDetalheMesSMM === 'function' ? _encontrarArquivosDetalheMesSMM(per) : [];
      const detHelperMmIds = new Set(detByHelperMm.map(d => d?.id).filter(Boolean));
      const detFilesMesAllMm = (sectionData.files || []).filter(f => f && f.category === 'detalhe' && (refDateEfetivoArquivoSMM(f).startsWith(per) || detHelperMmIds.has(f.id)));
      const detFilesMesMm = selDetMmSet ? detFilesMesAllMm.filter(f => selDetMmSet.has(f.id)) : detFilesMesAllMm;
      const curBundleSigMm = `${gerarSigLoteCompV45(metFilesContext)}##${gerarSigLoteCompV45(shipFiles)}##${gerarSigLoteCompV45(detFilesMesMm)}`;
      const engExpectedMm = typeof SMM_V44_ENGINE_VERSION !== 'undefined' ? SMM_V44_ENGINE_VERSION : '43.2';
      const prevRunMm = (!opts.forceFull && !selIdSetMm)
        ? (sectionData.runs || []).find(r => r.tipo === 'METEOROMARINHA' && r.periodo === per && (r.engineVersion || '43.2') === engExpectedMm)
        : null;
      if (prevRunMm && prevRunMm.bundleSig === curBundleSigMm) {
        const nowIsoQuickMm = new Date().toISOString();
        if (prevRunMm.receipt) {
          prevRunMm.receipt.executadoEm = nowIsoQuickMm;
          prevRunMm.receipt.executadoEmBR = new Date(nowIsoQuickMm).toLocaleString('pt-BR');
          prevRunMm.receipt.modo = `⚡ Leitura Rápida Incremental (${perBr} — sem alterações nos boletins/sensores)`;
        }
        currentMeteoroRun = prevRunMm;
        const progQmm = document.getElementById('secMeteoroProgress');
        if (progQmm) { progQmm.classList.add('visible'); progQmm.textContent = `⚡ Leitura rápida (${perBr}): nenhuma mudança detectada — ${prevRunMm.rows?.length || 0} linha(s) reaproveitadas.`; }
        renderizarResultadoMeteoro(prevRunMm);
        if (typeof renderizarReciboRodadaComparacaoSMM === 'function') renderizarReciboRodadaComparacaoSMM('METEOROMARINHA', prevRunMm);
        if (!silencioso) mostrarToast(`⚡ Leitura rápida Meteoromarinha (${perBr}): nenhuma alteração detectada!`);
        return { ...(prevRunMm || {}), ok: true, fromCache: true, periodo: per, run: prevRunMm };
      }

      autoCompRunning.meteoro = true;
      if (!opts._fromBatchV49) {
        if (typeof obterOuCriarCompAbortControllerSMM === 'function') obterOuCriarCompAbortControllerSMM(true);
        else {
          if (typeof smmCompCancelRequested !== 'undefined') smmCompCancelRequested = false;
          if (typeof globalThis !== 'undefined') globalThis.smmCompCancelRequested = false;
        }
      }
      const compSignalMm = typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null;
      const isCancelledMm = () => Boolean(
        (typeof estaComparacaoCanceladaSMM === 'function' && estaComparacaoCanceladaSMM(compSignalMm))
        || (typeof smmCompCancelRequested !== 'undefined' && smmCompCancelRequested)
        || (typeof globalThis !== 'undefined' && globalThis.smmCompCancelRequested)
      );
      if (typeof renderizarBannerAutoComparacaoSMM === 'function') renderizarBannerAutoComparacaoSMM();
      const prog = document.getElementById('secMeteoroProgress');
      const btn = document.getElementById('btnRunMeteoroComp');
      if (btn) btn.disabled = true;
      const ownMonitorMm = !opts._fromBatchV49 && !silencioso && typeof iniciarMonitorComparacaoV50 === 'function';
      const folderIdxMm = Number(opts.folderIdx || 1);
      const folderTotMm = Number(opts.folderTotal || 1);
      const calcBatchPctMm = localPct => {
        if (folderTotMm <= 1) return localPct;
        const base = ((folderIdxMm - 1) / folderTotMm) * 100;
        const span = 100 / folderTotMm;
        return Math.round(base + (localPct / 100) * span);
      };
      const reportMm = (msg, localPct, logLevel = 'info', forceLog = false) => {
        if (prog) prog.textContent = msg;
        if (typeof atualizarProgressoComparacaoV50 === 'function' && !silencioso) {
          atualizarProgressoComparacaoV50({
            step: msg,
            pct: localPct != null ? calcBatchPctMm(localPct) : undefined,
            folderIdx: folderIdxMm,
            folderTotal: folderTotMm,
            folderLabel: perBr
          });
        }
        if (forceLog && typeof registrarLogComparacaoV50 === 'function' && !silencioso) {
          registrarLogComparacaoV50(msg, logLevel);
        }
      };
      if (ownMonitorMm) {
        iniciarMonitorComparacaoV50({
          tipo: 'METEOROMARINHA',
          titulo: `🌊 Comparando Meteoromarinha — ${perBr}`,
          step: `Lendo Detalhe de Serviço, ${metFilesContext.length} boletim(ns) e ${shipFiles.length} SHIP...`,
          totalFolders: 1,
          folderLabel: perBr
        });
      }
      if (prog) {
        prog.classList.add('visible');
        prog.textContent = `⏳ Lendo Detalhe de Serviço, ${metFilesContext.length} boletim(ns) e ${shipFiles.length} arquivo(s) SHIP de ${perBr}...`;
      }
      let wasCancelledMm = false;
      try {
        reportMm(`📋 [${perBr}] Lendo Detalhe de Serviço e Previsores/Analistas...`, 8, 'info', true);
        const detInfo = typeof obterMapaDetalheMesSMM === 'function'
          ? await obterMapaDetalheMesSMM(per, { autoExtract: true, signal: compSignalMm, onProgress: m => reportMm(m, 14) })
          : { days: {}, previsorDaysCount: 0, equipeDaysCount: 0, sourceFiles: [] };
        if (detInfo?.cancelled || isCancelledMm()) {
          wasCancelledMm = true;
          reportMm(`⏹ Comparação Meteoromarinha de ${perBr} cancelada no Detalhe de Serviço.`, 95, 'warn', true);
          return { ok: false, cancelled: true, periodo: per };
        }
        const detAnt = (typeof obterMapaDetalheMesSMM === 'function' && perAnt !== per)
          ? await obterMapaDetalheMesSMM(perAnt, { autoExtract: true, signal: compSignalMm }).catch(() => ({ days: {} }))
          : { days: {} };
        if (detAnt?.cancelled || isCancelledMm()) {
          wasCancelledMm = true;
          reportMm(`⏹ Comparação Meteoromarinha de ${perBr} cancelada no Detalhe anterior.`, 95, 'warn', true);
          return { ok: false, cancelled: true, periodo: per };
        }
        const detalheMap = { ...(detAnt?.days || {}), ...(detInfo?.days || {}) };

        reportMm(`🚢 [${perBr}] Hidratando ${shipFiles.length} arquivo(s) SHIP...`, 18, 'info', true);
        const shipHidratados = await hidratarListaArquivosParaLeituraSMM(shipFiles, prog, 'SHIP', { signal: compSignalMm, concurrency: 6, timeoutMs: 15000 });
        if (isCancelledMm()) {
          wasCancelledMm = true;
          reportMm(`⏹ Comparação Meteoromarinha de ${perBr} cancelada na hidratação SHIP.`, 95, 'warn', true);
          return { ok: false, cancelled: true, periodo: per };
        }
        reportMm(`🌊 [${perBr}] Hidratando ${metFilesContext.length} boletim(ns) Meteoromarinha...`, 24, 'info', true);
        const metHidratados = await hidratarListaArquivosParaLeituraSMM(metFilesContext, prog, 'Meteoromarinha', { signal: compSignalMm, concurrency: 6, timeoutMs: 15000 });
        if (isCancelledMm()) {
          wasCancelledMm = true;
          reportMm(`⏹ Comparação Meteoromarinha de ${perBr} cancelada na hidratação de boletins.`, 95, 'warn', true);
          return { ok: false, cancelled: true, periodo: per };
        }
        const useV44 = typeof decodificarShipColabV44 === 'function' && typeof auditarMesMeteoromarinhaColabV44 === 'function';
        const shipObs = useV44
          ? decodificarShipColabV44(shipHidratados, yyM, mmM)
          : decodificarMensagensShip(shipHidratados.map(s => s.text));

        const arquivosUsados = [];
        const arquivosIgnorados = [];
        let linhasProcessadas = [];
        let sensoresResumo = null;

        let ch11MmCount = 0;
        if (useV44) {
          reportMm(`🛰️ [${perBr}] Carregando METAR/Plataformas, Boias SiMCosta e PNBOIA CH-11...`, 30, 'info', true);
          const [metarRes, simRes, ch11Res] = await Promise.all([
            carregarMetarMesIemV44(yyM, mmM, msg => reportMm(msg, 35), { signal: compSignalMm }),
            carregarSimcostaMesV44(yyM, mmM, msg => reportMm(msg, 40), { signal: compSignalMm }),
            typeof carregarCh11PnboiaMesV52 === 'function'
              ? carregarCh11PnboiaMesV52(yyM, mmM, msg => reportMm(msg, 42), { signal: compSignalMm })
              : Promise.resolve({ list: [], byDayArea: new Map() })
          ]);
          if (isCancelledMm()) {
            wasCancelledMm = true;
            reportMm(`⏹ Comparação Meteoromarinha de ${perBr} cancelada nas APIs in situ.`, 95, 'warn', true);
            return { ok: false, cancelled: true, periodo: per };
          }
          ch11MmCount = ch11Res?.list?.length || 0;
          const ptsTodos = [];
          Object.values(SMM_V44_PONTOS_REPRESENTATIVOS_AREAS).forEach(arrP => arrP.forEach(p => ptsTodos.push(p)));
          reportMm(`🌐 [${perBr}] Carregando contingência ERA5 / Open-Meteo Marine (${ptsTodos.length} pontos)...`, 45, 'info', true);
          await carregarGradeOpenMeteoMesLoteV44(ptsTodos, yyM, mmM, { incluirVisibilidade: true, signal: compSignalMm });
          if (isCancelledMm()) {
            wasCancelledMm = true;
            reportMm(`⏹ Comparação Meteoromarinha de ${perBr} cancelada na grade Open-Meteo.`, 95, 'warn', true);
            return { ok: false, cancelled: true, periodo: per };
          }

          if (!silencioso && typeof iniciarHudProgressoSMM === 'function' && typeof iniciarMonitorComparacaoV50 !== 'function') {
            iniciarHudProgressoSMM('comp_meteoro', {
              title: `🌊 Comparando Meteoromarinha — ${perBr}`,
              step: 'Auditando 6 parâmetros SGQ (24H e 48H)...',
              current: 1,
              total: 2
            });
          }
          reportMm(`🔍 [${perBr}] Auditando dias do mês (24H + 48H • 6 parâmetros SGQ)...`, 50, 'info', true);
          const mmRes = await auditarMesMeteoromarinhaColabV44(metHidratados, per, {
            detalheMap,
            shipList: shipObs,
            metarByDayIcao: metarRes?.byDayIcao,
            simcostaByDayArea: simRes?.byDayArea,
            ch11ByDayArea: ch11Res?.byDayArea,
            onDayProgress: ({ day, totalDays, isoAlvo, allRows }) => {
              const liveObjMm = {
                id: 'live_mm_' + per,
                tipo: 'METEOROMARINHA',
                periodo: per,
                rows: allRows,
                isLive: true,
                folderIdx: folderIdxMm,
                folderTotal: folderTotMm
              };
              if (typeof globalThis !== 'undefined' && globalThis.smmLiveCompRun) {
                globalThis.smmLiveCompRun.METEOROMARINHA = liveObjMm;
              }
              if (!silencioso && typeof atualizarKpisLiveCompV50 === 'function') {
                atualizarKpisLiveCompV50('METEOROMARINHA', liveObjMm);
              }
              if (!silencioso && typeof agendarAtualizacaoGraficosSgqAoVivoV50 === 'function') {
                agendarAtualizacaoGraficosSgqAoVivoV50('METEOROMARINHA');
              }
              const stepMsg = `Dia ${formatDateBR(isoAlvo)} (${day}/${totalDays}) — ${allRows.length} linha(s)`;
              if (prog) prog.textContent = `⏳ ${perBr}: ${stepMsg}...`;
              if (!silencioso && typeof atualizarProgressoComparacaoV50 === 'function') {
                const localPct = 50 + Math.round((day / Math.max(1, totalDays)) * 46);
                const c = allRows.filter(x => x.veredito === 'CORRETO').length;
                const a = allRows.filter(x => x.veredito === 'ACEITÁVEL').length;
                const inc = allRows.filter(x => x.veredito === 'INCORRETO').length;
                const no = allRows.filter(x => x.veredito === 'NÃO OBSERVADO').length;
                atualizarProgressoComparacaoV50({
                  pct: calcBatchPctMm(localPct),
                  itemIdx: day,
                  itemTotal: totalDays,
                  step: stepMsg,
                  counts: { c, a, i: inc, n: no }
                });
              }
              if (!silencioso && typeof registrarLogComparacaoV50 === 'function' && (day === 1 || day % 5 === 0 || day === totalDays)) {
                registrarLogComparacaoV50(`• [${perBr}] ${stepMsg}`, 'muted');
              }
            }
          });
          if (mmRes?.cancelled || isCancelledMm()) {
            wasCancelledMm = true;
            reportMm(`⏹ Comparação Meteoromarinha de ${perBr} interrompida; meses já finalizados foram preservados.`, 95, 'warn', true);
            return { ok: false, cancelled: true, periodo: per };
          }
          linhasProcessadas = mmRes.rows || [];
          sensoresResumo = mmRes.sensoresResumo || null;
          const usedSet = new Set(mmRes.usedFiles || []);
          metHidratados.forEach(fObj => {
            if (usedSet.has(fObj.fileName)) arquivosUsados.push({ cat: 'METEORO', fileName: fObj.fileName, refDate: fObj.refDate || '' });
            else arquivosIgnorados.push({ fileName: fObj.fileName, motivo: 'Sem par 24H/48H dentro do mês selecionado' });
          });
        } else {
          const linhas = [];
          metHidratados.forEach(fObj => {
            if (!String(fObj.refDate || '').startsWith(per)) return;
            const parsedRows = parsearBoletimMeteoroWeb(fObj, detalheMap);
            if (!parsedRows.length) {
              arquivosIgnorados.push({ fileName: fObj.fileName, motivo: 'Sem áreas METAREA V reconhecidas no texto' });
              return;
            }
            arquivosUsados.push({ cat: 'METEORO', fileName: fObj.fileName, refDate: fObj.refDate || '' });
            linhas.push(...parsedRows);
          });
          linhasProcessadas = linhas;
        }
        const selectedDaysSetMm = Array.isArray(opts.selectedDays) && opts.selectedDays.length
          ? new Set(opts.selectedDays.map(d => String(d || '').slice(0, 10)))
          : null;
        if (selectedDaysSetMm && linhasProcessadas.length) {
          linhasProcessadas = linhasProcessadas.filter(rw => {
            const isoRw = normalizarDataIsoQualquer(rw.dtAlvoISO || rw.data || '');
            return !isoRw || selectedDaysSetMm.has(isoRw);
          });
        }
        shipHidratados.forEach(sf => arquivosUsados.push({ cat: 'SHIP', fileName: sf.fileName, refDate: sf.refDate || '' }));
        (detInfo?.sourceFiles || []).forEach(df => arquivosUsados.push({ cat: 'DETALHE', fileName: df.fileName, refDate: df.refDate || '' }));

        const nowIso = new Date().toISOString();
        const previsoresIdentificados = Array.from(new Set(linhasProcessadas.map(x => x.previsor).filter(p => p && p !== '—'))).sort();
        const executor = (typeof smmAuthSession !== 'undefined' && (smmAuthSession?.fullName || smmAuthSession?.email))
          || (typeof cloudSyncCfg !== 'undefined' && cloudSyncCfg?.terminal)
          || 'Supervisor';

        const confMm = _v52MontarAuditoriaConfiancaComp(sensoresResumo, pront, ch11MmCount);
        const shipEmptyMm = shipHidratados.filter(s => !String(s?.text || '').trim());
        const metEmptyMm = metHidratados.filter(m => !String(m?.text || '').trim());
        shipEmptyMm.forEach(s => {
          arquivosIgnorados.push({ fileName: s.fileName, motivo: 'SHIP sem texto após hidratação (verificar binário)' });
        });
        if (shipEmptyMm.length) confMm.alertasConfianca.push(`${shipEmptyMm.length} arquivo(s) SHIP estavam sem texto na nuvem.`);
        if (metEmptyMm.length) confMm.alertasConfianca.push(`${metEmptyMm.length} boletim(ns) Meteoromarinha estavam sem texto após hidratação.`);
        const coberturaArquivos4GruposMm = {
          primarioLabel: 'Meteoromarinha (+D-1/D-2)',
          primarioTotal: metFilesContext.length,
          primarioUsados: arquivosUsados.filter(u => u.cat === 'METEORO').length,
          shipTotal: shipFiles.length,
          shipComTexto: shipHidratados.length - shipEmptyMm.length,
          shipObs: shipObs.length,
          detalheTotal: detInfo?.sourceFiles?.length || detFilesMesMm.length,
          detalheDiasPrevisor: detInfo?.previsorDaysCount || 0,
          detalheDiasAnalista: detInfo?.equipeDaysCount || 0
        };
        const receipt = {
          periodo: per,
          periodoLabel: perBr,
          engineVersion: useV44 ? SMM_V44_ENGINE_VERSION : '43.2',
          executadoEm: nowIso,
          executadoEmBR: new Date(nowIso).toLocaleString('pt-BR'),
          executor,
          modo: opts.origemAuto || `Completa do mês ${perBr} (Motor v${useV44 ? `${SMM_V44_ENGINE_VERSION} Colab — 6 Parâm.` : '43.2'})`,
          qtdPrimario: metFiles.length,
          qtdShipArquivos: shipFiles.length,
          qtdShipObs: shipObs.length,
          detalheResumo: detInfo?.sourceFiles?.[0]
            ? `${detInfo.sourceFiles[0].fileName} (${detInfo.previsorDaysCount || 0} dias Prev. / ${detInfo.equipeDaysCount || 0} An.)`
            : `${detInfo?.previsorDaysCount || 0} dias de Previsor`,
          totalLinhas: linhasProcessadas.length,
          previsoresIdentificados,
          previsorOrigemCounts: {
            detalhe: linhasProcessadas.filter(x => x.previsorOrigem === 'detalhe').length,
            ausente: linhasProcessadas.filter(x => !x.previsor || x.previsor === '—').length
          },
          sensoresResumo,
          coberturaInSituPct: confMm.coberturaInSituPct,
          alertasConfianca: confMm.alertasConfianca,
          coberturaArquivos4Grupos: coberturaArquivos4GruposMm,
          diasFaltantes: { boletins: pront?.grupo1?.missingDays || [], ship: pront?.grupo2?.missingDays || [] },
          arquivosUsados,
          arquivosIgnorados,
          revisoesPreservadas: 0
        };

        let linhasFinaisSaveMm = linhasProcessadas;
        if (opts.partialDaysMerge) {
          const prevMesMm = (sectionData.runs || []).find(r => r && r.tipo === 'METEOROMARINHA' && r.periodo === per);
          if (prevMesMm && Array.isArray(prevMesMm.rows) && prevMesMm.rows.length) {
            const procKeysMm = new Set(linhasProcessadas.map(rw => (typeof gerarChaveUnicaLinhaMeteoroSMM === 'function'
              ? gerarChaveUnicaLinhaMeteoroSMM(rw, per)
              : `${rw.data || ''}|${rw.prazo || ''}|${rw.area || ''}`)));
            const keptOldMm = prevMesMm.rows.filter(oldRw => {
              const isoOld = normalizarDataIsoQualquer(oldRw.dtAlvoISO || oldRw.data || '');
              if (selectedDaysSetMm && isoOld && selectedDaysSetMm.has(isoOld)) return false;
              const okKey = typeof gerarChaveUnicaLinhaMeteoroSMM === 'function'
                ? gerarChaveUnicaLinhaMeteoroSMM(oldRw, per)
                : `${oldRw.data || ''}|${oldRw.prazo || ''}|${oldRw.area || ''}`;
              return !procKeysMm.has(okKey);
            });
            linhasFinaisSaveMm = [...linhasProcessadas, ...keptOldMm];
          }
        }

        const feid24Mm = typeof obterFeidAtivaV55 === 'function' ? obterFeidAtivaV55('IAMET24') : null;
        const feid48Mm = typeof obterFeidAtivaV55 === 'function' ? obterFeidAtivaV55('IAMET48') : null;
        const runTemp = {
          id: 'run_mm_' + Date.now(),
          tipo: 'METEOROMARINHA',
          periodo: per,
          engineVersion: useV44 ? SMM_V44_ENGINE_VERSION : undefined,
          modo: receipt.modo,
          createdAt: nowIso,
          executadoEm: nowIso,
          executadoPor: executor,
          shipCount: shipObs.length,
          rows: linhasFinaisSaveMm,
          bundleSig: opts.partialDaysMerge ? '' : curBundleSigMm,
          ...(feid24Mm && feid48Mm ? {
            feidStampV55: {
              m24: {
                controlNo: feid24Mm.numeroControle,
                revisionNumber: feid24Mm.revisionNumber,
                paramsSignature: feid24Mm.paramsSignature
              },
              m48: {
                controlNo: feid48Mm.numeroControle,
                revisionNumber: feid48Mm.revisionNumber,
                paramsSignature: feid48Mm.paramsSignature
              }
            }
          } : {}),
          receipt
        };

        if (typeof registrarExecucaoNoHistoricoLeveSMM === 'function') {
          const stExec = typeof calcularTaxaBasicaRowsSMM === 'function' ? calcularTaxaBasicaRowsSMM('METEOROMARINHA', linhasProcessadas) : { c: 0, a: 0, i: 0, n: 0, taxaPct: null };
          registrarExecucaoNoHistoricoLeveSMM({
            id: runTemp.id,
            tipo: 'METEOROMARINHA',
            periodo: per,
            modo: receipt.modo,
            origem: opts.origemAuto ? 'AUTO' : 'WEB',
            createdAt: nowIso,
            totalLinhas: linhasProcessadas.length,
            corretos: stExec.c, aceitaveis: stExec.a, incorretos: stExec.i, naoObs: stExec.n, taxaPct: stExec.taxaPct
          });
        }

        if (typeof substituirMesNaRodadaPreservandoRevisoesSMM === 'function') {
          const subRes = substituirMesNaRodadaPreservandoRevisoesSMM(sectionData.runs || [], runTemp, sectionData.auditoriaIncorretos || [], sectionData.runsHistoryLog || []);
          sectionData.runs = subRes.runs;
          sectionData.runsHistoryLog = subRes.runsHistoryLog;
          currentMeteoroRun = subRes.runMes;
        } else {
          currentMeteoroRun = runTemp;
          sectionData.runs = [runTemp, ...(sectionData.runs || []).filter(r => !(r.tipo === 'METEOROMARINHA' && r.periodo === per))];
        }

        if (!opts.partialDaysMerge && typeof marcarArquivosComoAvaliadosSMM === 'function' && !smmCompCancelRequested && !wasCancelledMm) {
          marcarArquivosComoAvaliadosSMM('METEOROMARINHA', metFiles);
        }
        if (sectionData.autoCompareMeta) {
          sectionData.autoCompareMeta.lastRunAt = nowIso;
          sectionData.autoCompareMeta.lastSummary = `Meteoro ${perBr}: ${linhasProcessadas.length} linha(s)`;
        }

        if (typeof registrarMesConcluidoLoteStatsV50 === 'function' && opts._fromBatchV49) {
          registrarMesConcluidoLoteStatsV50('METEOROMARINHA', currentMeteoroRun?.rows || linhasProcessadas);
        }
        if (typeof globalThis !== 'undefined' && globalThis.smmLiveCompRun) {
          globalThis.smmLiveCompRun.METEOROMARINHA = null;
        }
        if (!opts.partialDaysMerge && !smmCompCancelRequested && !wasCancelledMm && typeof calcularHashPastaCompV49 === 'function') {
          const hashMmV49 = calcularHashPastaCompV49('METEOROMARINHA', per);
          if (currentMeteoroRun) currentMeteoroRun.folderHashV49 = hashMmV49;
          if (typeof salvarHashPastaCompV49 === 'function') salvarHashPastaCompV49('METEOROMARINHA', per, hashMmV49);
        }
        if (typeof garantirListaAuditoriaIncorretos === 'function') garantirListaAuditoriaIncorretos();
        await salvarDadosSecaoNuvem();
        renderizarResultadoMeteoro(currentMeteoroRun);
        if (typeof renderizarPreflightComparacaoSMM === 'function') renderizarPreflightComparacaoSMM('METEOROMARINHA');
        if (typeof renderizarReciboRodadaComparacaoSMM === 'function') renderizarReciboRodadaComparacaoSMM('METEOROMARINHA', currentMeteoroRun);
        if (typeof atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') atualizarGraficosEFichasSgqPosComparacaoSMM();
        else {
          renderizarHistoricoRodadasSecao();
          if (typeof atualizarBadgeAuditoriaIncorretos === 'function') atualizarBadgeAuditoriaIncorretos();
        }
        if (!silencioso && typeof agendarAtualizacaoGraficosSgqAoVivoV50 === 'function') {
          agendarAtualizacaoGraficosSgqAoVivoV50('METEOROMARINHA', true);
        }
        const revMsg = currentMeteoroRun?.receipt?.revisoesPreservadas ? ` • ${currentMeteoroRun.receipt.revisoesPreservadas} revisão(ões) preservada(s)` : '';
        if (prog) prog.textContent = `✅ Comparação de ${perBr} concluída! ${linhasProcessadas.length} linha(s) • ${shipObs.length} obs. SHIP • ${previsoresIdentificados.length} previsor(es)${revMsg}.`;
        if (ownMonitorMm && typeof finalizarMonitorComparacaoV50 === 'function') {
          finalizarMonitorComparacaoV50({
            status: 'done',
            summary: `✅ Meteoromarinha ${perBr}: ${linhasProcessadas.length} linha(s) avaliadas.`,
            diag: { processed: [`${perBr} (${linhasProcessadas.length} linhas)`], skipped: [], pending: [] }
          });
        }
        if (!silencioso) {
          mostrarToast(`✅ Meteoromarinha de ${perBr} comparado (${linhasProcessadas.length} linhas) — Recibo e Gráficos SGQ atualizados!`);
        }
        return { ...(currentMeteoroRun || {}), ok: true, periodo: per, run: currentMeteoroRun };
      } catch (errMm) {
        if (ownMonitorMm && typeof finalizarMonitorComparacaoV50 === 'function') {
          finalizarMonitorComparacaoV50({
            status: 'error',
            summary: `⚠️ Erro ao comparar Meteoromarinha ${perBr}: ${errMm?.message || errMm}`,
            diag: { processed: [], skipped: [], pending: [`${perBr} (erro)`] }
          });
        }
        throw errMm;
      } finally {
        if (typeof globalThis !== 'undefined' && globalThis.smmLiveCompRun) {
          globalThis.smmLiveCompRun.METEOROMARINHA = null;
        }
        if (ownMonitorMm && wasCancelledMm && typeof finalizarMonitorComparacaoV50 === 'function') {
          finalizarMonitorComparacaoV50({
            status: 'cancelled',
            summary: `⏹ Comparação Meteoromarinha ${perBr} interrompida.`,
            diag: { processed: [], skipped: [], pending: [`${perBr} (interrompido)`] }
          });
        }
        if (!silencioso && typeof finalizarHudProgressoSMM === 'function') finalizarHudProgressoSMM('comp_meteoro');
        autoCompRunning.meteoro = false;
        if (!opts._fromBatchV49) {
          if (typeof limparCompAbortControllerSMM === 'function') limparCompAbortControllerSMM();
          if (typeof smmCompCancelRequested !== 'undefined') smmCompCancelRequested = false;
          if (typeof globalThis !== 'undefined') globalThis.smmCompCancelRequested = false;
        }
        if (btn) btn.disabled = false;
        if (typeof renderizarBannerAutoComparacaoSMM === 'function') renderizarBannerAutoComparacaoSMM();
      }
    }

    function renderizarResultadoMeteoro(run) {
      const kpiEl = document.getElementById('secMeteoroKpis');
      const prevStatsEl = document.getElementById('secMeteoroPrevStats');
      const rowInfoEl = document.getElementById('secMeteoroRowInfo');
      const tb = document.getElementById('secMeteoroResultBody');
      if (!run || !tb) return;
      const rows = run.rows || [];

      const areaSel = document.getElementById('secMeteoroAreaFilter');
      if (areaSel) {
        const prevA = areaSel.value || 'ALL';
        const areasUniq = Array.from(new Set(rows.map(r => r.area).filter(Boolean))).sort();
        areaSel.innerHTML = `<option value="ALL">Todas áreas</option>` + areasUniq.map(ar => `<option value="${escapeHtml(ar)}">${escapeHtml(ar)}</option>`).join('');
        if (areasUniq.includes(prevA)) areaSel.value = prevA;
      }
      const prevSel = document.getElementById('secMeteoroPrevFilter');
      if (prevSel) {
        const prevP = prevSel.value || 'ALL';
        const prevUniq = Array.from(new Set(rows.map(r => r.previsor).filter(Boolean))).sort();
        prevSel.innerHTML = `<option value="ALL">Todos previsores</option>` + prevUniq.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
        if (prevUniq.includes(prevP)) prevSel.value = prevP;
      }

      const fPrazo = document.getElementById('secMeteoroPrazoFilter')?.value || 'ALL';
      const fArea = areaSel?.value || 'ALL';
      const fPrev = prevSel?.value || 'ALL';
      const q = (document.getElementById('secMeteoroSearch')?.value || '').trim().toLowerCase();
      const filteredIdx = rows.map((r, idx) => ({ r, idx })).filter(({ r }) => {
        if (fPrazo !== 'ALL' && r.prazo !== fPrazo) return false;
        if (fArea !== 'ALL' && r.area !== fArea) return false;
        if (fPrev !== 'ALL' && r.previsor !== fPrev) return false;
        if (q && !`${r.data} ${r.area} ${r.previsor} ${r.analista} ${r.previsao}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const base = filteredIdx.map(x => x.r);
      const hasSgqParams = base.some(r => r.sgqC != null);
      const c = base.filter(r => r.veredito === 'CORRETO').length;
      const a = base.filter(r => r.veredito === 'ACEITÁVEL').length;
      const inc = base.filter(r => r.veredito === 'INCORRETO').length;
      const aval = c + a + inc;
      let taxa = aval ? Math.round(((c + a) / aval) * 100) : 0;
      let sgqLabel = '🎯 Índice Acerto';
      if (hasSgqParams) {
        const sC = base.reduce((acc, r) => acc + (r.sgqC || 0), 0);
        const sA = base.reduce((acc, r) => acc + (r.sgqA || 0), 0);
        const sI = base.reduce((acc, r) => acc + (r.sgqI || 0), 0);
        const sTot = sC + sA + sI;
        taxa = sTot ? Math.round(((sC + sA) / sTot) * 1000) / 10 : 0;
        sgqLabel = '🎯 SGQ (C+A Parâm.)';
      }
      const mmUnfiltered = fPrazo === 'ALL' && fArea === 'ALL' && fPrev === 'ALL' && !q;
      const batchStatsMm = typeof globalThis !== 'undefined' ? globalThis.smmLiveBatchStats?.METEOROMARINHA : null;
      if (mmUnfiltered && batchStatsMm && (batchStatsMm.totalFolders > 1 || batchStatsMm.completedFolders > 0) && typeof atualizarKpisLiveCompV50 === 'function') {
        atualizarKpisLiveCompV50('METEOROMARINHA', run, { force: true });
      } else if (kpiEl) {
        if (kpiEl.dataset) delete kpiEl.dataset.smmKpiLiveShell;
        kpiEl.innerHTML = `
        <div class="sec-kpi-card"><div class="k-lbl">Período</div><div class="k-val" style="font-size:0.95rem;color:var(--accent);">${escapeHtml(run.periodo)}${run.origem === 'DRIVE_COLAB' ? ' ☁️' : ''}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">Total Linhas</div><div class="k-val">${base.length}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">✅ Correto</div><div class="k-val" style="color:var(--success);">${c}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">🟦 Aceitável</div><div class="k-val" style="color:var(--info,#38bdf8);">${a}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">❌ Incorreto</div><div class="k-val" style="color:var(--danger);">${inc}</div></div>
        <div class="sec-kpi-card"><div class="k-lbl">${sgqLabel}</div><div class="k-val" style="color:var(--accent);">${base.length ? taxa + '%' : '—'}</div></div>`;
      }

      if (prevStatsEl) {
        const byPrev = {};
        base.forEach(r => {
          const p = r.previsor || '—';
          if (p === '—') return;
          if (!byPrev[p]) byPrev[p] = { c: 0, a: 0, i: 0, n: 0 };
          if (hasSgqParams) { byPrev[p].c += r.sgqC || 0; byPrev[p].a += r.sgqA || 0; byPrev[p].i += r.sgqI || 0; }
          else {
            if (r.veredito === 'CORRETO') byPrev[p].c++;
            else if (r.veredito === 'ACEITÁVEL') byPrev[p].a++;
            else if (r.veredito === 'INCORRETO') byPrev[p].i++;
          }
          byPrev[p].n++;
        });
        const entries = Object.entries(byPrev).sort((x, y) => y[1].n - x[1].n);
        prevStatsEl.innerHTML = entries.map(([nome, st]) => {
          const t = st.c + st.a + st.i;
          const pct = t ? Math.round(((st.c + st.a) / t) * 100) : 0;
          return `<span class="badge badge-muted"><b>${escapeHtml(nome)}:</b> ${t ? pct + '%' : '—'} (${st.n})</span>`;
        }).join('');
      }

      const cap = secMeteoroShowAll ? filteredIdx.length : 250;
      const visible = filteredIdx.slice(0, cap);
      if (rowInfoEl) rowInfoEl.textContent = filteredIdx.length > visible.length ? `Mostrando ${visible.length} de ${filteredIdx.length}` : `${filteredIdx.length} linha(s)`;

      const rowsHtml = visible.map(({ r, idx: i }) => {
        const dets = Array.isArray(r.paramDetalhes) ? r.paramDetalhes : null;
        let prevCellHtml = escapeHtml(r.previsao || '');
        if (dets && dets.length) {
          prevCellHtml = `<div class="smm-param-chips">${dets.map(pd => {
            const conc = pd.classificacao === 'CORRETO' ? 'C' : (pd.classificacao === 'ACEITÁVEL' ? 'A' : (pd.classificacao === 'INCORRETO' ? 'I' : 'N'));
            const isErr = conc === 'I';
            const isRev = Boolean(pd.revisadoManual || pd.confirmadoManual);
            const clsExtra = (isErr || isRev) ? ' is-auditable' : ' is-inspectable';
            const revMark = pd.revisadoManual ? ' ✓' : '';
            const tip = `${pd.parametro}: ${pd.classificacao}\nPrevisto: ${pd.prevRef || pd.previsto}\nObservado: ${pd.observado}\nDesvio: ${pd.desvio} | Fonte: ${pd.fonte}${pd.revisaoResumo ? `\nRevisão: ${pd.revisaoResumo}` : ''}\n(Clique para auditar imediatamente)`;
            return `<span class="smm-param-chip st-${conc}${clsExtra}" role="button" tabindex="0" title="${escapeHtml(tip)}" onclick="abrirModalAuditoriaErroImediatoV50('METEOROMARINHA','${escapeHtml(run.id)}',${i},'${escapeHtml(pd.sigla)}')">${escapeHtml(pd.sigla)}:${conc}${revMark}</span>`;
          }).join('')}</div>`;
        } else if (/^[A-Za-z]+:[CAIN]\s*\|/.test(String(r.previsao || ''))) {
          prevCellHtml = `<div class="smm-param-chips">${String(r.previsao).split('|').map(seg => {
            const m = seg.trim().match(/^([A-Za-z]+):([CAIN])/);
            if (!m) return escapeHtml(seg);
            const clsExtra = m[2] === 'I' ? ' is-auditable' : ' is-inspectable';
            return `<span class="smm-param-chip st-${m[2]}${clsExtra}" role="button" tabindex="0" title="Clique para auditar ${escapeHtml(m[1])}" onclick="abrirModalAuditoriaErroImediatoV50('METEOROMARINHA','${escapeHtml(run.id)}',${i},'${escapeHtml(m[1])}')">${escapeHtml(m[1])}:${m[2]}</span>`;
          }).join('')}</div>`;
        }
        return `<tr>
        <td class="mono">${escapeHtml(formatDateBR(r.data))}</td>
        <td><span class="badge badge-info">${escapeHtml(r.prazo)}</span></td>
        <td><strong>${escapeHtml(r.area)}</strong></td>
        <td style="font-size:0.72rem;max-width:290px;">${prevCellHtml}</td>
        <td class="mono" style="font-size:0.71rem;">${escapeHtml(r.obsTexto || '—')}</td>
        <td>
          <select class="inline-input" style="width:128px;font-weight:700;" onchange="atualizarVereditoRunMeteoro('${run.id}',${i},this.value)">
            ${['CORRETO','ACEITÁVEL','INCORRETO','NÃO OBSERVADO'].map(v => `<option value="${v}" ${r.veredito === v ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </td>
        <td style="font-size:0.72rem;">${escapeHtml(r.previsor || '—')}</td>
        <td style="font-size:0.72rem;">${escapeHtml(r.analista || '—')}</td>
      </tr>`;
      }).join('');

      const moreBtn = filteredIdx.length > visible.length
        ? `<tr><td colspan="8" style="text-align:center;padding:8px;"><button class="btn btn-xs btn-primary" onclick="secMeteoroShowAll=true;renderizarResultadoMeteoro(currentMeteoroRun)">Mostrar todas as ${filteredIdx.length} linhas</button></td></tr>`
        : '';
      tb.innerHTML = (rowsHtml || `<tr><td colspan="8"><div class="empty-state" style="padding:18px;">Nenhuma linha encontrada neste filtro.</div></td></tr>`) + moreBtn;
    }

    async function atualizarVereditoRunMeteoro(runId, idx, val) {
      const run = sectionData.runs.find(x => x.id === runId);
      if (!run?.rows?.[idx]) return;
      const rw = run.rows[idx];
      if (!rw.origVeredito) rw.origVeredito = rw.veredito;
      rw.veredito = val;
      rw.manualEdited = true;
      currentMeteoroRun = run;
      if (typeof garantirListaAuditoriaIncorretos === 'function') garantirListaAuditoriaIncorretos();
      await salvarDadosSecaoNuvem();
      renderizarResultadoMeteoro(run);
      if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('comp_sgq', { tipo: 'METEOROMARINHA' });
      else if (typeof atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') atualizarGraficosEFichasSgqPosComparacaoSMM();
      else {
        renderizarHistoricoRodadasSecao();
        if (document.getElementById('secSubGraficos')?.classList.contains('active') && typeof renderizarGraficosSgq === 'function') renderizarGraficosSgq();
      }
    }

    function gerarHtmlExportacaoRun(run, titulo) {
      const rows = run?.rows || [];
      const isAv = run.tipo === 'AVISOS';
      const ths = isAv
        ? '<th>Aviso</th><th>Tipo</th><th>Área</th><th>Janela UTC</th><th>Previsto</th><th>Observado</th><th>Veredito</th><th>Nota</th><th>Previsor</th>'
        : '<th>Data</th><th>Prazo</th><th>Área</th><th>Previsão</th><th>Observado</th><th>Veredito</th><th>Previsor</th><th>Analista</th>';
      const trs = rows.map(r => {
        const bg = r.veredito === 'CORRETO' ? '#14532d' : r.veredito === 'ACEITÁVEL' ? '#1e3a5f' : r.veredito === 'INCORRETO' ? '#450a0a' : '#334155';
        const fg = r.veredito === 'CORRETO' ? '#4ade80' : r.veredito === 'ACEITÁVEL' ? '#38bdf8' : r.veredito === 'INCORRETO' ? '#f87171' : '#e2e8f0';
        return isAv
          ? `<tr><td>${escapeHtml(r.numAviso)}</td><td>${escapeHtml(r.tipo)}</td><td>${escapeHtml(r.area)}</td><td>${escapeHtml(r.janela || `${(r.dtIniISO||'').slice(0,16)} → ${(r.dtFimISO||'').slice(0,16)}`)}</td><td>${escapeHtml(r.previsto || `Bft ${r.bftMin ?? '-'}-${r.bftMax ?? '-'} / Onda ${r.ondaMin ?? '-'}-${r.ondaMax ?? '-'}m`)}</td><td>${escapeHtml(r.obsTexto)}</td><td style="background:${bg};color:${fg};font-weight:bold;">${escapeHtml(r.veredito)}</td><td>${escapeHtml(r.nota || '')}</td><td>${escapeHtml(r.previsor || '')}</td></tr>`
          : `<tr><td>${escapeHtml(formatDateBR(r.data))}</td><td>${escapeHtml(r.prazo)}</td><td>${escapeHtml(r.area)}</td><td>${escapeHtml(r.previsao)}</td><td>${escapeHtml(r.obsTexto)}</td><td style="background:${bg};color:${fg};font-weight:bold;">${escapeHtml(r.veredito)}</td><td>${escapeHtml(r.previsor || '')}</td><td>${escapeHtml(r.analista || '')}</td></tr>`;
      }).join('');
      return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapeHtml(titulo)}</title><style>body{font-family:Arial,sans-serif;background:#0a2220;color:#eefbf7;padding:16px;}h2{color:#5eead4;}table{width:100%;border-collapse:collapse;font-size:12px;}th{background:#113934;color:#5eead4;border:1px solid #2c6259;padding:7px;text-align:left;}td{border:1px solid #1e4b44;padding:6px;}</style></head><body><h2>${escapeHtml(titulo)}</h2><p>Gerado em ${new Date().toLocaleString('pt-BR')} • Período: ${escapeHtml(run.periodo)} • Total: ${rows.length} linha(s)</p><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></body></html>`;
    }

    function exportarComparacaoAvisosXLS() {
      const run = currentAvisosRun || (sectionData.runs || []).find(r => r.tipo === 'AVISOS');
      if (!run) { mostrarToast('⚠️ Rode uma comparação de Avisos primeiro.'); return; }
      baixarArquivo(`comparacao-avisos-iaamt-${run.periodo}.xls`, gerarHtmlExportacaoRun(run, 'SMM/CHM — Comparação de Avisos de Mau Tempo (IAAMT)'), 'application/vnd.ms-excel;charset=utf-8');
    }
    function exportarComparacaoAvisosHTML() {
      const run = currentAvisosRun || (sectionData.runs || []).find(r => r.tipo === 'AVISOS');
      if (!run) { mostrarToast('⚠️ Rode uma comparação de Avisos primeiro.'); return; }
      baixarArquivo(`comparacao-avisos-iaamt-${run.periodo}.html`, gerarHtmlExportacaoRun(run, 'SMM/CHM — Comparação de Avisos de Mau Tempo (IAAMT)'), 'text/html;charset=utf-8');
    }
    function exportarComparacaoMeteoroXLS() {
      const run = currentMeteoroRun || (sectionData.runs || []).find(r => r.tipo === 'METEOROMARINHA');
      if (!run) { mostrarToast('⚠️ Rode uma comparação Meteoromarinha primeiro.'); return; }
      baixarArquivo(`comparacao-meteoromarinha-${run.periodo}.xls`, gerarHtmlExportacaoRun(run, 'SMM/CHM — Comparação Meteoromarinha (24H/48H)'), 'application/vnd.ms-excel;charset=utf-8');
    }
    function exportarComparacaoMeteoroHTML() {
      const run = currentMeteoroRun || (sectionData.runs || []).find(r => r.tipo === 'METEOROMARINHA');
      if (!run) { mostrarToast('⚠️ Rode uma comparação Meteoromarinha primeiro.'); return; }
      baixarArquivo(`comparacao-meteoromarinha-${run.periodo}.html`, gerarHtmlExportacaoRun(run, 'SMM/CHM — Comparação Meteoromarinha (24H/48H)'), 'text/html;charset=utf-8');
    }

    function exportarRodadaSecaoXLS(id) {
      const r = (sectionData.runs || []).find(x => x.id === id);
      if (!r) return;
      const titulo = r.tipo === 'AVISOS'
        ? `SMM/CHM — Comparação de Avisos de Mau Tempo (${r.periodo})`
        : `SMM/CHM — Comparação Meteoromarinha 24H/48H (${r.periodo})`;
      baixarArquivo(`comparacao-${r.tipo.toLowerCase()}-${r.periodo}.xls`, gerarHtmlExportacaoRun(r, titulo), 'application/vnd.ms-excel;charset=utf-8');
    }

    function renderizarHistoricoRodadasSecao() {
      const tb = document.getElementById('secHistoryRunsBody');
      if (!tb) return;
      const fTipo = document.getElementById('secHistTypeFilter')?.value || 'ALL';
      const runs = (sectionData.runs || []).filter(r => fTipo === 'ALL' || r.tipo === fTipo);
      const logs = (sectionData.runsHistoryLog || []).filter(l => fTipo === 'ALL' || l.tipo === fTipo);
      if (!runs.length && !logs.length) {
        tb.innerHTML = `<tr><td colspan="5"><div class="empty-state" style="padding:20px;">Nenhuma rodada salva neste filtro.</div></td></tr>`;
        return;
      }
      const rowsHtml = runs.map(r => {
        const rows = r.rows || [];
        const hasSgq = r.tipo === 'METEOROMARINHA' && rows.some(x => x.sgqC != null);
        let pctStr = '—';
        if (hasSgq) {
          const sC = rows.reduce((acc, x) => acc + (x.sgqC || 0), 0);
          const sA = rows.reduce((acc, x) => acc + (x.sgqA || 0), 0);
          const sI = rows.reduce((acc, x) => acc + (x.sgqI || 0), 0);
          pctStr = (sC + sA + sI) ? `${Math.round(((sC + sA) / (sC + sA + sI)) * 1000) / 10}% SGQ` : '—';
        } else {
          const ok = rows.filter(x => x.veredito === 'CORRETO' || x.veredito === 'ACEITÁVEL').length;
          const aval = rows.filter(x => x.veredito !== 'NÃO OBSERVADO').length;
          pctStr = aval ? `${Math.round((ok / aval) * 1000) / 10}%` : '—';
        }
        const origBadge = r.origem === 'DRIVE_COLAB'
          ? `<span class="badge badge-success" style="margin-right:4px;">🗄️ Base Histórica</span>`
          : `<span class="badge badge-info" style="margin-right:4px;">📦 Consolidado</span>`;
        return `<tr>
          <td class="mono">${origBadge}${new Date(r.createdAt).toLocaleString('pt-BR')}</td>
          <td><span class="badge ${r.tipo === 'AVISOS' ? 'badge-warn' : 'badge-info'}">${escapeHtml(r.tipo)}</span></td>
          <td class="mono"><strong>${escapeHtml(r.periodo)}</strong></td>
          <td>${rows.length} linha(s) únicas • Taxa: <b>${pctStr}</b></td>
          <td style="white-space:nowrap;">
            <button class="btn btn-xs btn-primary" onclick="reabrirRodadaSecao('${r.id}')">👁️ Abrir</button>
            <button class="btn btn-xs btn-success" onclick="exportarRodadaSecaoXLS('${r.id}')">📊 .XLS</button>
            <button class="btn btn-xs btn-danger" onclick="excluirRodadaSecao('${r.id}')">🗑️</button>
          </td>
        </tr>`;
      }).join('');
      const logHtml = logs.length ? `
        <tr><td colspan="5" style="background:rgba(15,23,42,0.55);font-size:0.74rem;font-weight:800;color:var(--accent);padding:7px 10px;">📜 Registro Leve de Execuções Recentes (${logs.length} execução(ões) sem duplicar dados nos gráficos)</td></tr>
        ${logs.slice(0, 30).map(l => `<tr>
          <td class="mono" style="font-size:0.72rem;color:var(--text-muted);">${new Date(l.createdAt).toLocaleString('pt-BR')}</td>
          <td><span class="badge badge-muted">${escapeHtml(l.tipo)}</span> <span class="badge badge-info">${escapeHtml(l.modo || 'Execução')}</span></td>
          <td class="mono" style="font-size:0.74rem;">${escapeHtml(l.periodo || '—')}</td>
          <td style="font-size:0.73rem;">${l.totalLinhas || 0} aval. (${l.corretos || 0}C / ${l.aceitaveis || 0}A / ${l.incorretos || 0}I) • Taxa: <b>${l.taxaPct != null ? l.taxaPct + '%' : '—'}</b></td>
          <td style="font-size:0.70rem;color:var(--text-muted);">Resumo leve</td>
        </tr>`).join('')}` : '';
      tb.innerHTML = rowsHtml + logHtml;
    }

    function reabrirRodadaSecao(id) {
      const r = (sectionData.runs || []).find(x => x.id === id);
      if (!r) return;
      if (r.tipo === 'AVISOS') {
        currentAvisosRun = r;
        trocarSubAbaSecao('avisos');
        if (typeof selecionarMesComparacaoSMM === 'function' && /^\d{4}-\d{2}$/.test(String(r.periodo || ''))) {
          selecionarMesComparacaoSMM('AVISOS', r.periodo);
        } else {
          renderizarResultadoAvisos(r);
          if (typeof renderizarReciboRodadaComparacaoSMM === 'function') renderizarReciboRodadaComparacaoSMM('AVISOS', r);
        }
      } else {
        currentMeteoroRun = r;
        trocarSubAbaSecao('meteoro');
        if (typeof selecionarMesComparacaoSMM === 'function' && /^\d{4}-\d{2}$/.test(String(r.periodo || ''))) {
          selecionarMesComparacaoSMM('METEOROMARINHA', r.periodo);
        } else {
          renderizarResultadoMeteoro(r);
          if (typeof renderizarReciboRodadaComparacaoSMM === 'function') renderizarReciboRodadaComparacaoSMM('METEOROMARINHA', r);
        }
      }
    }

    function excluirRodadaSecao(id) {
      abrirConfirmacao('🗑️ Excluir Rodada', 'Remover esta rodada salva do histórico permanente da Seção? Itens pendentes não revisados dessa rodada serão removidos da Auditoria (revisões já salvas permanecem preservadas).', async () => {
        const alvo = (sectionData.runs || []).find(x => x.id === id);
        sectionData.runs = (sectionData.runs || []).filter(x => x.id !== id);
        if (alvo && typeof invalidarHashPastaCompV49 === 'function') {
          invalidarHashPastaCompV49(alvo.tipo, String(alvo.periodo || '').slice(0, 7));
        }
        if (alvo && typeof currentAvisosRun !== 'undefined' && currentAvisosRun?.id === id) currentAvisosRun = null;
        if (alvo && typeof currentMeteoroRun !== 'undefined' && currentMeteoroRun?.id === id) currentMeteoroRun = null;
        if (typeof garantirListaAuditoriaIncorretos === 'function') garantirListaAuditoriaIncorretos();
        await salvarDadosSecaoNuvem();
        if (alvo && typeof selecionarMesComparacaoSMM === 'function' && /^\d{4}-\d{2}$/.test(String(alvo.periodo || ''))) {
          selecionarMesComparacaoSMM(alvo.tipo, alvo.periodo);
        }
        if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('comp_sgq', { tipo: alvo?.tipo });
        else if (typeof atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') atualizarGraficosEFichasSgqPosComparacaoSMM();
        else renderizarHistoricoRodadasSecao();
        if (typeof renderizarBannersRodadasLegadasSMM === 'function') renderizarBannersRodadasLegadasSMM();
      }, 'Excluir', true);
    }

    function renderizarTarefasSecao() {
      const g = document.getElementById('secTasksGrid');
      if (!g) return;
      const tasks = sectionData.tasks || [];
      if (!tasks.length) {
        g.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:16px;">Espaço pronto para cadastrar novas tarefas, rotinas e scripts futuros exclusivos da sua seção.</div>`;
        return;
      }
      g.innerHTML = tasks.map(t => `<div class="sec-task-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
          <strong style="font-size:0.83rem;">${escapeHtml(t.title)}</strong>
          <button class="btn btn-xs btn-ghost" onclick="excluirTarefaSecao('${t.id}')">🗑️</button>
        </div>
        ${t.desc ? `<div style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(t.desc)}</div>` : ''}
        ${t.url ? `<a class="btn btn-xs btn-info" href="${escapeHtml(t.url)}" target="_blank" rel="noreferrer" style="align-self:flex-start;text-decoration:none;">↗ Abrir</a>` : ''}
      </div>`).join('');
    }

    async function adicionarTarefaSecao() {
      const title = (document.getElementById('secNewTaskTitle')?.value || '').trim();
      const url = (document.getElementById('secNewTaskUrl')?.value || '').trim();
      const desc = (document.getElementById('secNewTaskDesc')?.value || '').trim();
      if (!title) { mostrarToast('⚠️ Informe o título da tarefa da seção.'); return; }
      sectionData.tasks.unshift({ id: 'st_' + Date.now(), title, url, desc, createdAt: new Date().toISOString() });
      document.getElementById('secNewTaskTitle').value = '';
      document.getElementById('secNewTaskUrl').value = '';
      document.getElementById('secNewTaskDesc').value = '';
      await salvarDadosSecaoNuvem();
      renderizarTarefasSecao();
      mostrarToast('✅ Tarefa adicionada à Área da Seção!');
    }

    async function excluirTarefaSecao(id) {
      sectionData.tasks = (sectionData.tasks || []).filter(t => t.id !== id);
      await salvarDadosSecaoNuvem();
      renderizarTarefasSecao();
    }

    async function alterarPinAreaSecao() {
      const oldP = normalizarPinSecao(document.getElementById('secPinOld')?.value);
      const newP = normalizarPinSecao(document.getElementById('secPinNew')?.value);
      const confP = normalizarPinSecao(document.getElementById('secPinConf')?.value);
      if (sha256Hex(oldP) !== (sectionData.pinHash || DEFAULT_SECTION_PIN_HASH)) {
        mostrarToast('❌ Código atual incorreto.'); return;
      }
      if (newP.length < 4 || newP !== confP) {
        mostrarToast('⚠️ O novo código deve ter no mínimo 4 caracteres e coincidir com a confirmação.'); return;
      }
      sectionData.pinHash = sha256Hex(newP);
      if (typeof registrarMudancaRegraAuto === 'function') {
        registrarMudancaRegraAuto('Segurança', 'Código de acesso da Área Exclusiva atualizado', 'Hash SHA-256 rotacionado na sala exclusiva da seção (código nunca é registrado em log).', '', { save: false });
      }
      await salvarDadosSecaoNuvem();
      document.getElementById('secPinOld').value = '';
      document.getElementById('secPinNew').value = '';
      document.getElementById('secPinConf').value = '';
      mostrarToast('🔑 Código da Área da Seção atualizado com sucesso!');
    }

    (function registrarSecPinOpsV57() {
      const _root = typeof window !== 'undefined' ? window : globalThis;
      _root._smmSecPinOpsV57 = {
        getHash: () => sectionData.pinHash || DEFAULT_SECTION_PIN_HASH,
        setHash: async (h) => {
          sectionData.pinHash = String(h || '').toLowerCase();
          await salvarDadosSecaoNuvem({ lightMetaSync: true });
        },
        unlockSession: () => {
          sectionUnlocked = true;
          try { sessionStorage.setItem(SECTION_UNLOCKED_SESSION_KEY, '1'); } catch (_) {}
          atualizarBotaoSecaoUI();
        },
        getSectionData: () => sectionData
      };
    })();

