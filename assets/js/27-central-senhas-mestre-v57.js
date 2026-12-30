/* ============================================================================
   MÓDULO 27 (v57.1): CENTRAL DE SENHAS & CHAVE MESTRA UNIFICADA (CH-12.2)
   - Zero senhas hardcoded em texto claro (somente hashes PBKDF2 + AES-256-GCM)
   - Chave Mestra (mín. 8 caracteres) definida pelo Supervisor na 1ª utilização
   - Envelope criptográfico AES-256-GCM para abrir/rotacionar Fichas dos Oficiais
   - Painel único para gerenciar: Chave Mestra, Conta Supabase Auth + Usuários,
     PIN Área da Seção, Senha Modo Admin, Senha Supervisor/RH e Senha dos Oficiais
   - Compatível com CSP estrita (zero eval / zero new Function)
   ============================================================================ */
(function (global) {
  'use strict';

  const getCrypto = () => {
    if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) return globalThis.crypto;
    if (typeof crypto !== 'undefined' && crypto?.subtle) return crypto;
    if (typeof require === 'function') {
      try { return require('crypto').webcrypto; } catch (_) {}
    }
    return null;
  };

  let masterSessionUnlockedV57 = false;
  let masterSessionAesKeyV57 = null;

  /* --------------------------------------------------------------------------
     1. PRIMITIVAS CRIPTOGRÁFICAS (PBKDF2-HMAC-SHA256 150k + AES-256-GCM)
     -------------------------------------------------------------------------- */
  function bytesToB64(u8) {
    if (typeof global.bytesParaB64 === 'function') return global.bytesParaB64(u8);
    if (typeof Buffer !== 'undefined') return Buffer.from(u8).toString('base64');
    let bin = '';
    for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
    return btoa(bin);
  }

  function b64ToBytes(b64) {
    if (typeof global.b64ParaBytes === 'function') return global.b64ParaBytes(b64);
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(String(b64 || ''), 'base64'));
    const bin = atob(String(b64 || ''));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function bytesToHex(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i++) s += u8[i].toString(16).padStart(2, '0');
    return s;
  }

  async function sha256HexLocal(str) {
    const c = getCrypto();
    const raw = new TextEncoder().encode(String(str || ''));
    const buf = await c.subtle.digest('SHA-256', raw);
    return bytesToHex(new Uint8Array(buf));
  }

  async function derivarChaveMestrePbkdf2V57(passphrase, saltB64) {
    const c = getCrypto();
    if (!c?.subtle) throw new Error('Web Crypto API indisponível.');
    const enc = new TextEncoder();
    const baseKey = await c.subtle.importKey('raw', enc.encode(String(passphrase || '')), 'PBKDF2', false, ['deriveBits']);
    const salt = b64ToBytes(saltB64);
    const bits = await c.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' },
      baseKey,
      512
    );
    const full = new Uint8Array(bits);
    const verRaw = full.subarray(0, 32);
    const aesRaw = full.subarray(32, 64);

    // Duplo SHA-256 no verificador para que o hash armazenado nunca exponha os bits da chave AES
    const verHashBuf = await c.subtle.digest('SHA-256', verRaw);
    const verifierHex = bytesToHex(new Uint8Array(verHashBuf));
    const aesWrapKey = await c.subtle.importKey('raw', aesRaw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);

    try { verRaw.fill(0); aesRaw.fill(0); } catch (_) {}
    return { verifierHex, aesWrapKey };
  }

  async function cifrarComMestreAes(aesKey, obj) {
    const c = getCrypto();
    const iv = c.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify(obj));
    const ct = await c.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plain);
    return { v: 1, iv: bytesToB64(iv), ct: bytesToB64(new Uint8Array(ct)) };
  }

  async function decifrarComMestreAes(aesKey, pkg) {
    const c = getCrypto();
    if (!pkg || !pkg.iv || !pkg.ct) throw new Error('Envelope inválido.');
    const iv = b64ToBytes(pkg.iv);
    const ct = b64ToBytes(pkg.ct);
    const plain = await c.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
    return JSON.parse(new TextDecoder().decode(plain));
  }

  /* --------------------------------------------------------------------------
     2. LEITURA / PERSISTÊNCIA DA CHAVE MESTRA E ENVELOPE DOS OFICIAIS
     -------------------------------------------------------------------------- */
  function getAdestObj() {
    try { if (typeof adestData === 'object' && adestData) return adestData; } catch (_) {}
    return (typeof global.adestData === 'object' && global.adestData) ? global.adestData : null;
  }

  function getSecObj() {
    if (typeof global._smmSecPinOpsV57?.getSectionData === 'function') {
      const sdOp = global._smmSecPinOpsV57.getSectionData();
      if (sdOp && typeof sdOp === 'object') return sdOp;
    }
    try { if (typeof sectionData === 'object' && sectionData) return sectionData; } catch (_) {}
    return (typeof global.sectionData === 'object' && global.sectionData) ? global.sectionData : null;
  }

  function getAuthSessObj() {
    try { if (typeof smmAuthSession === 'object' && smmAuthSession) return smmAuthSession; } catch (_) {}
    return (typeof global.smmAuthSession === 'object' && global.smmAuthSession) ? global.smmAuthSession : null;
  }

  function getCloudCfgObj() {
    try { if (typeof cloudSyncCfg === 'object' && cloudSyncCfg) return cloudSyncCfg; } catch (_) {}
    return (typeof global.cloudSyncCfg === 'object' && global.cloudSyncCfg) ? global.cloudSyncCfg : null;
  }

  function getSecUsersObj() {
    try { if (typeof secUsersState === 'object' && secUsersState) return secUsersState; } catch (_) {}
    return (typeof global.secUsersState === 'object' && global.secUsersState) ? global.secUsersState : null;
  }

  function getMasterCfg() {
    const ad = getAdestObj();
    if (ad) {
      if (!ad.securityCfg || typeof ad.securityCfg !== 'object') {
        ad.securityCfg = typeof global.garantirSecurityCfg === 'function' ? global.garantirSecurityCfg() : {};
      }
      if (ad.securityCfg.masterAuth && ad.securityCfg.masterAuth.enabled) {
        return ad.securityCfg.masterAuth;
      }
    }
    const sd = getSecObj();
    if (sd?.masterAuthVerifier?.enabled && sd.masterAuthVerifier.salt && sd.masterAuthVerifier.verifierHex) {
      return {
        enabled: true,
        salt: sd.masterAuthVerifier.salt,
        verifierHex: sd.masterAuthVerifier.verifierHex,
        checkCipher: null,
        wrappedOfficerKey: null
      };
    }
    return null;
  }

  function masterAuthEstaConfiguradaV57() {
    return Boolean(getMasterCfg()?.enabled);
  }

  function masterAuthEstaDesbloqueadaV57() {
    return Boolean(masterSessionUnlockedV57 && masterSessionAesKeyV57);
  }

  function bloquearSessaoMestreV57(silencioso = false) {
    masterSessionUnlockedV57 = false;
    masterSessionAesKeyV57 = null;
    atualizarUiMestreStatusV57();
    if (!silencioso && typeof global.mostrarToast === 'function') {
      global.mostrarToast('🔒 Chave Mestra bloqueada nesta sessão.');
    }
  }

  async function validarSenhaMestreV57(rawPass) {
    const pass = String(rawPass || '').trim();
    if (!pass) return false;
    const cfg = getMasterCfg();
    if (!cfg || !cfg.enabled || !cfg.salt || !cfg.verifierHex) return false;
    try {
      const derived = await derivarChaveMestrePbkdf2V57(pass, cfg.salt);
      if (derived.verifierHex.toLowerCase() !== String(cfg.verifierHex).toLowerCase()) {
        return false;
      }
      if (cfg.checkCipher) {
        const chk = await decifrarComMestreAes(derived.aesWrapKey, cfg.checkCipher);
        if (chk?.ok !== 'SMM_MASTER_OK') return false;
      }
      masterSessionUnlockedV57 = true;
      masterSessionAesKeyV57 = derived.aesWrapKey;
      atualizarUiMestreStatusV57();
      return true;
    } catch (_) {
      return false;
    }
  }

  async function sincronizarEnvelopeMestreOficiaisV57(officerAesKey, opts = {}) {
    if (!masterSessionUnlockedV57 || !masterSessionAesKeyV57 || !officerAesKey) return false;
    const ad = getAdestObj();
    if (!ad?.securityCfg?.masterAuth?.enabled) return false;
    const c = getCrypto();
    try {
      const jwk = await c.subtle.exportKey('jwk', officerAesKey);
      ad.securityCfg.masterAuth.wrappedOfficerKey = await cifrarComMestreAes(masterSessionAesKeyV57, {
        v: 1,
        jwk,
        linkedAt: new Date().toISOString()
      });
      if (!opts.skipSave && typeof global.salvarAdestNuvem === 'function') {
        await global.salvarAdestNuvem();
      }
      atualizarUiMestreStatusV57();
      return true;
    } catch (err) {
      console.warn('[SMM Mestre] Falha ao vincular envelope dos Oficiais:', err);
      return false;
    }
  }

  async function destravarOficiaisComChaveMestreSessaoV57(rawPass = '') {
    const passOpt = String(rawPass || '').trim();
    if (!getAdestObj()?.securityCfg?.masterAuth?.wrappedOfficerKey && typeof global.sincronizarAdestramentoNuvem === 'function') {
      await global.sincronizarAdestramentoNuvem(false).catch(() => {});
    }
    const ad = getAdestObj();
    const secCfg = ad?.securityCfg;
    const mAuth = secCfg?.masterAuth;
    if (passOpt && mAuth?.salt && mAuth?.checkCipher) {
      try {
        const d2 = await derivarChaveMestrePbkdf2V57(passOpt, mAuth.salt);
        if (d2.verifierHex.toLowerCase() === String(mAuth.verifierHex || '').toLowerCase()) {
          const chk = await decifrarComMestreAes(d2.aesWrapKey, mAuth.checkCipher);
          if (chk?.ok === 'SMM_MASTER_OK') {
            masterSessionUnlockedV57 = true;
            masterSessionAesKeyV57 = d2.aesWrapKey;
          }
        }
      } catch (_) {}
    }
    if (!masterSessionUnlockedV57 || !masterSessionAesKeyV57) return { ok: false, reason: 'mestre_bloqueada' };
    if (!secCfg?.officerPassEnabled) return { ok: true, notNeeded: true };
    const pkg = secCfg?.masterAuth?.wrappedOfficerKey;
    if (!pkg) return { ok: false, reason: 'envelope_ausente' };
    const bridge = global._smmOfficerCryptoBridgeV57;
    if (!bridge) return { ok: false, reason: 'bridge_indisponivel' };
    try {
      const payload = await decifrarComMestreAes(masterSessionAesKeyV57, pkg);
      if (!payload?.jwk) throw new Error('JWK ausente');
      const c = getCrypto();
      const aesOff = await c.subtle.importKey('jwk', payload.jwk, { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);
      await bridge.setAes(aesOff);
      await bridge.decryptAll();
      if (typeof bridge.atualizarPills === 'function') bridge.atualizarPills();
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: err?.message || 'erro_envelope' };
    }
  }

  async function destravarTudoComSenhaMestreV57(rawPass) {
    const pass = String(rawPass || '').trim();
    if (!pass) return { ok: false, error: 'Informe a Chave Mestra.' };

    // Garante carga mais recente de adestData se possível
    if (!getAdestObj()?.securityCfg?.masterAuth?.enabled && typeof global.sincronizarAdestramentoNuvem === 'function') {
      await global.sincronizarAdestramentoNuvem(false).catch(() => {});
    }

    const valid = await validarSenhaMestreV57(pass);
    if (!valid) return { ok: false, error: 'Chave Mestra incorreta.' };

    // Se havia somente verifier da sectionData antes, recarrega adestData completo para pegar wrappedOfficerKey
    if (!getAdestObj()?.securityCfg?.masterAuth?.checkCipher && typeof global.sincronizarAdestramentoNuvem === 'function') {
      await global.sincronizarAdestramentoNuvem(false).catch(() => {});
      // Re-deriva aesWrapKey garantindo compatibilidade com o checkCipher completo
      const fullCfg = getAdestObj()?.securityCfg?.masterAuth;
      if (fullCfg?.salt && fullCfg?.checkCipher) {
        const d2 = await derivarChaveMestrePbkdf2V57(pass, fullCfg.salt);
        const chk = await decifrarComMestreAes(d2.aesWrapKey, fullCfg.checkCipher);
        if (chk?.ok === 'SMM_MASTER_OK') masterSessionAesKeyV57 = d2.aesWrapKey;
      }
    }

    // 1) Área Exclusiva da Seção
    try {
      if (typeof global._smmSecPinOpsV57?.unlockSession === 'function') {
        global._smmSecPinOpsV57.unlockSession();
      }
      global.sectionUnlocked = true;
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('smm_section_unlocked_sess_v1', '1');
      if (typeof global.atualizarBotaoSecaoUI === 'function') global.atualizarBotaoSecaoUI();
    } catch (_) {}

    // 2) Modo Administrador
    if (typeof global.ativarModoAdminPorMestreV57 === 'function') {
      global.ativarModoAdminPorMestreV57();
    }

    // 3) Delegação de Supervisor / RH
    if (typeof global.ativarDelegacaoSupPorMestreV57 === 'function') {
      global.ativarDelegacaoSupPorMestreV57();
    }

    // 4) Fichas Criptografadas dos Oficiais (via envelope AES-GCM)
    let officerStatus = { ok: true, notNeeded: true };
    const secCfg = getAdestObj()?.securityCfg;
    if (secCfg?.officerPassEnabled) {
      const curBridge = global._smmOfficerCryptoBridgeV57;
      if (curBridge && curBridge.getAes()) {
        // Já estava aberto: garante que o envelope está vinculado!
        await sincronizarEnvelopeMestreOficiaisV57(curBridge.getAes());
        officerStatus = { ok: true };
      } else {
        officerStatus = await destravarOficiaisComChaveMestreSessaoV57();
      }
    }

    // Atualiza UIs ativas
    try {
      if (typeof global.renderizarWorkspaceSecao === 'function' && document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
        global.renderizarWorkspaceSecao();
      }
      if (typeof global.renderizarPainelSecaoCH122 === 'function' && document.getElementById('secSubSecao122')?.classList.contains('active')) {
        global.renderizarPainelSecaoCH122();
      }
      if (typeof global.sincronizarBadgesConfigSecaoV47 === 'function') {
        global.sincronizarBadgesConfigSecaoV47();
      }
    } catch (_) {}

    atualizarUiMestreStatusV57();
    return {
      ok: true,
      officerLinked: Boolean(officerStatus.ok),
      officerReason: officerStatus.reason || ''
    };
  }

  async function configurarOuAlterarSenhaMestreV57(novaSenha, confirmSenha, senhaAtual = '') {
    const p1 = String(novaSenha || '').trim();
    const p2 = String(confirmSenha || '').trim();
    const pOld = String(senhaAtual || '').trim();
    if (p1.length < 8) return { ok: false, error: 'A Chave Mestra deve ter no mínimo 8 caracteres.' };
    if (p1 !== p2) return { ok: false, error: 'A confirmação não confere com a nova Chave Mestra.' };

    const ad = getAdestObj();
    if (!ad) return { ok: false, error: 'Dados da Seção (adestData) indisponíveis no momento.' };
    if (!ad.securityCfg || typeof ad.securityCfg !== 'object') {
      ad.securityCfg = typeof global.garantirSecurityCfg === 'function' ? global.garantirSecurityCfg() : {};
    }

    const existing = ad.securityCfg.masterAuth;
    let preservedOfficerAes = global._smmOfficerCryptoBridgeV57?.getAes?.() || null;

    if (existing?.enabled) {
      if (!pOld) return { ok: false, error: 'Informe a Chave Mestra atual para alterá-la.' };
      const okOld = await validarSenhaMestreV57(pOld);
      if (!okOld) return { ok: false, error: 'Chave Mestra atual incorreta.' };

      if (!preservedOfficerAes && existing.wrappedOfficerKey && masterSessionAesKeyV57) {
        try {
          const dec = await decifrarComMestreAes(masterSessionAesKeyV57, existing.wrappedOfficerKey);
          if (dec?.jwk) {
            preservedOfficerAes = await getCrypto().subtle.importKey('jwk', dec.jwk, { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);
          }
        } catch (_) {}
      }
    }

    const c = getCrypto();
    const salt = bytesToB64(c.getRandomValues(new Uint8Array(16)));
    const derived = await derivarChaveMestrePbkdf2V57(p1, salt);
    const checkCipher = await cifrarComMestreAes(derived.aesWrapKey, {
      ok: 'SMM_MASTER_OK',
      createdAt: new Date().toISOString()
    });

    const actor = (getAuthSessObj()?.email) || 'Supervisor';
    let wrappedOfficerKey = existing?.wrappedOfficerKey || null;
    if (preservedOfficerAes) {
      const offJwk = await c.subtle.exportKey('jwk', preservedOfficerAes);
      wrappedOfficerKey = await cifrarComMestreAes(derived.aesWrapKey, {
        v: 1,
        jwk: offJwk,
        linkedAt: new Date().toISOString()
      });
    }

    ad.securityCfg.masterAuth = {
      enabled: true,
      salt,
      verifierHex: derived.verifierHex,
      checkCipher,
      wrappedOfficerKey,
      updatedAt: new Date().toISOString(),
      updatedBy: actor
    };
    masterSessionUnlockedV57 = true;
    masterSessionAesKeyV57 = derived.aesWrapKey;

    // Espelho leve em sectionData (apenas salt e verifierHex, sem chaves nem checkCipher)
    const sd = getSecObj();
    if (sd) {
      sd.masterAuthVerifier = { enabled: true, salt, verifierHex: derived.verifierHex };
    }
    let st = typeof global.getSmmStateV45 === 'function' ? global.getSmmStateV45() : null;
    if (!st) { try { if (typeof state === 'object' && state) st = state; } catch (_) {} }
    if (!st && typeof global.state === 'object' && global.state) st = global.state;
    if (st && typeof global.salvarEstado === 'function') {
      st.masterAuthHint = { enabled: true };
      global.salvarEstado();
    }

    if (typeof global.salvarAdestNuvem === 'function') await global.salvarAdestNuvem();
    if (sd && typeof global.salvarDadosSecaoNuvem === 'function') {
      await global.salvarDadosSecaoNuvem({ lightMetaSync: true, silent: true });
    }
    atualizarUiMestreStatusV57();
    return {
      ok: true,
      officerLinked: Boolean(wrappedOfficerKey || !ad.securityCfg.officerPassEnabled)
    };
  }

  /* --------------------------------------------------------------------------
     3. ROTAÇÃO CENTRALIZADA DE TODAS AS 5 SENHAS DO SISTEMA
     -------------------------------------------------------------------------- */
  async function alterarMinhaSenhaSupabaseAuthV57(novaSenha, confirmSenha) {
    const p1 = String(novaSenha || '').trim();
    const p2 = String(confirmSenha || '').trim();
    if (p1.length < 6) return { ok: false, error: 'A senha da conta deve ter no mínimo 6 caracteres.' };
    if (p1 !== p2) return { ok: false, error: 'A confirmação não confere.' };
    const sess = getAuthSessObj();
    const cfg = getCloudCfgObj();
    if (!sess?.access_token || !cfg?.url || !cfg?.anonKey) {
      return { ok: false, error: 'Sessão Supabase Auth não encontrada.' };
    }
    const url = `${cfg.url.replace(/\/+$/, '')}/auth/v1/user`;
    const r = await fetch(url, {
      method: 'PUT',
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${sess.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ password: p1 })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, error: j.msg || j.error_description || j.message || `Erro HTTP ${r.status}` };
    return { ok: true, email: sess.email || '' };
  }

  async function alterarPinSecaoCentralV57(novoPin, confirmPin, pinAtual = '') {
    const n1 = String(novoPin || '').trim().toLowerCase();
    const n2 = String(confirmPin || '').trim().toLowerCase();
    if (n1.length < 4) return { ok: false, error: 'O código da Área da Seção deve ter no mínimo 4 caracteres.' };
    if (n1 !== n2) return { ok: false, error: 'A confirmação não confere.' };

    const ops = global._smmSecPinOpsV57;
    if (!ops) return { ok: false, error: 'Operações de PIN da Seção indisponíveis.' };

    if (!masterAuthEstaDesbloqueadaV57()) {
      const curHash = ops.getHash();
      const oldH = await sha256HexLocal(String(pinAtual || '').trim().toLowerCase());
      if (oldH !== String(curHash || '').toLowerCase()) {
        return { ok: false, error: 'Código atual incorreto (ou destrave a Chave Mestra para redefinir).' };
      }
    }
    const newHash = await sha256HexLocal(n1);
    await ops.setHash(newHash);
    return { ok: true };
  }

  async function alterarSenhaAdminCentralV57(novaSenha, confirmSenha, senhaAtual = '') {
    const p1 = String(novaSenha || '').trim();
    const p2 = String(confirmSenha || '').trim();
    if (p1.length < 4) return { ok: false, error: 'A senha do Modo Admin deve ter no mínimo 4 caracteres.' };
    if (p1 !== p2) return { ok: false, error: 'A confirmação não confere.' };

    const jaAdmin = typeof global.estaModoAdminAtivoV45 === 'function' && global.estaModoAdminAtivoV45();
    if (!masterAuthEstaDesbloqueadaV57() && !jaAdmin) {
      const okOld = typeof global.validarSenhaAdminDiretaV45 === 'function'
        ? await global.validarSenhaAdminDiretaV45(senhaAtual)
        : false;
      if (!okOld) return { ok: false, error: 'Senha Admin atual incorreta (ou destrave a Chave Mestra).' };
    }
    const hex = await sha256HexLocal(p1);
    if (typeof global.definirHashAdminDiretoV57 !== 'function') {
      return { ok: false, error: 'Helper de atualização Admin indisponível.' };
    }
    global.definirHashAdminDiretoV57(hex);
    return { ok: true };
  }

  async function alterarSenhaSupervisorCentralV57(novaSenha, confirmSenha, senhaAtual = '') {
    const p1 = String(novaSenha || '').trim();
    const p2 = String(confirmSenha || '').trim();
    if (p1.length < 4) return { ok: false, error: 'A senha de Supervisor deve ter no mínimo 4 caracteres.' };
    if (p1 !== p2) return { ok: false, error: 'A confirmação não confere.' };

    const jaSup = typeof global.estaSupDelegacaoDesbloqueadoV57 === 'function' && global.estaSupDelegacaoDesbloqueadoV57();
    if (!masterAuthEstaDesbloqueadaV57() && !jaSup) {
      const okOld = typeof global.validarSenhaSupervisorV46 === 'function'
        ? await global.validarSenhaSupervisorV46(senhaAtual)
        : false;
      if (!okOld) return { ok: false, error: 'Senha de Supervisor atual incorreta (ou destrave a Chave Mestra).' };
    }
    const hex = await sha256HexLocal(p1);
    if (typeof global.definirHashSupDiretoV57 !== 'function') {
      return { ok: false, error: 'Helper de atualização Supervisor indisponível.' };
    }
    await global.definirHashSupDiretoV57(hex);
    return { ok: true };
  }

  async function alterarSenhaOficiaisComReencripV57(novaSenha, confirmSenha, senhaAtualOuMestre = '') {
    const p1 = String(novaSenha || '').trim();
    const p2 = String(confirmSenha || '').trim();
    if (p1.length < 6) return { ok: false, error: 'A Senha dos Oficiais deve ter no mínimo 6 caracteres.' };
    if (p1 !== p2) return { ok: false, error: 'A confirmação não confere.' };

    const ad = getAdestObj();
    const bridge = global._smmOfficerCryptoBridgeV57;
    if (!ad || !bridge) return { ok: false, error: 'Módulo de criptografia dos Oficiais indisponível.' };
    if (!ad.securityCfg || typeof ad.securityCfg !== 'object') {
      ad.securityCfg = typeof global.garantirSecurityCfg === 'function' ? global.garantirSecurityCfg() : {};
    }
    const cfg = ad.securityCfg;

    if (cfg.officerPassEnabled && !bridge.getAes()) {
      const cred = String(senhaAtualOuMestre || '').trim();
      let unlocked = false;
      if (masterAuthEstaDesbloqueadaV57()) {
        const resM = await destravarOficiaisComChaveMestreSessaoV57();
        unlocked = Boolean(resM.ok);
      }
      if (!unlocked && cred) {
        if (await validarSenhaMestreV57(cred)) {
          const resM = await destravarOficiaisComChaveMestreSessaoV57();
          unlocked = Boolean(resM.ok);
        }
        if (!unlocked && cfg.officerSalt && cfg.officerCheckCipher) {
          try {
            const oldAes = await bridge.derivarChaveAesPbkdf2(cred, cfg.officerSalt);
            const chk = await bridge.descriptografarAesGcm(oldAes, cfg.officerCheckCipher);
            if (chk?.ok === 'SMM_OFFICER_OK') {
              await bridge.setAes(oldAes);
              await bridge.decryptAll();
              unlocked = true;
            }
          } catch (_) {}
        }
      }
      if (!unlocked) {
        return { ok: false, error: 'Desbloqueie os Oficiais (com a senha atual dos Oficiais ou Chave Mestra vinculada) antes de alterar esta senha.' };
      }
    }

    // Garante que todos os Oficiais estejam descriptografados em memória antes de re-cifrar com a nova chave
    const lockedOfficer = (ad.people || []).find(p => p && p.isSectionMember && p.circle === 'Oficial' && p._officerLocked);
    if (lockedOfficer) {
      return { ok: false, error: `A ficha do oficial "${lockedOfficer.nomeGuerra || 'Oficial'}" permanece bloqueada — desbloqueie primeiro para não perder dados.` };
    }

    const c = getCrypto();
    const newSalt = bytesToB64(c.getRandomValues(new Uint8Array(16)));
    const newAes = await bridge.derivarChaveAesPbkdf2(p1, newSalt);
    const newChk = typeof bridge.criptografarAesGcm === 'function'
      ? await bridge.criptografarAesGcm(newAes, {
        ok: 'SMM_OFFICER_OK',
        rotatedAt: new Date().toISOString()
      })
      : null;

    cfg.officerPassEnabled = true;
    cfg.officerSalt = newSalt;
    cfg.officerCheckCipher = newChk;

    await bridge.setAes(newAes);
    for (const p of (ad.people || [])) {
      if (p && p.isSectionMember && p.circle === 'Oficial') {
        p._officerLocked = false;
        p._allowEmptyEncrypt = true;
      }
    }

    if (masterAuthEstaDesbloqueadaV57()) {
      await sincronizarEnvelopeMestreOficiaisV57(newAes, { skipSave: true });
    }
    if (typeof global.salvarAdestNuvem === 'function') {
      await global.salvarAdestNuvem();
    }
    if (typeof bridge.atualizarPills === 'function') bridge.atualizarPills();
    return { ok: true, masterLinked: masterAuthEstaDesbloqueadaV57() };
  }

  /* --------------------------------------------------------------------------
     4. INTERFACE MODAL: CENTRAL DE SENHAS & CHAVE MESTRA
     -------------------------------------------------------------------------- */
  function escHtml(s) {
    if (typeof global.escapeHtml === 'function') return global.escapeHtml(s);
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function atualizarUiMestreStatusV57() {
    if (typeof document === 'undefined') return;
    const badge = document.getElementById('smmMasterStatusBadgeV57');
    if (badge) {
      if (!masterAuthEstaConfiguradaV57()) {
        badge.textContent = '⚠️ Chave Mestra não configurada';
        badge.className = 'badge badge-warn';
      } else if (masterAuthEstaDesbloqueadaV57()) {
        badge.textContent = '🟢 Chave Mestra Desbloqueada';
        badge.className = 'badge badge-success';
      } else {
        badge.textContent = '🔒 Chave Mestra Bloqueada';
        badge.className = 'badge badge-muted';
      }
    }
  }

  function abrirModalCentralSenhasMestreV57() {
    if (typeof document === 'undefined') return;
    const bd = document.getElementById('smmCentralSenhasBackdropV57');
    if (!bd) return;
    bd.classList.add('open');
    renderizarModalCentralSenhasMestreV57();
    if (typeof global.carregarListaUsuariosSistema === 'function' && (!getSecUsersObj()?.loaded)) {
      global.carregarListaUsuariosSistema(false).then(() => {
        if (bd.classList.contains('open')) renderizarModalCentralSenhasMestreV57();
      }).catch(() => {});
    }
  }

  function fecharModalCentralSenhasMestreV57() {
    if (typeof document === 'undefined') return;
    document.getElementById('smmCentralSenhasBackdropV57')?.classList.remove('open');
  }

  async function acionarDestravarTudoUiV57() {
    const inp = document.getElementById('smmMasterUnlockInpV57');
    const err = document.getElementById('smmMasterMsgV57');
    const pass = (inp?.value || '').trim();
    if (err) err.textContent = '⏳ Verificando Chave Mestra e destravando cofres...';
    const res = await destravarTudoComSenhaMestreV57(pass);
    if (!res.ok) {
      if (err) err.textContent = `❌ ${res.error}`;
      return;
    }
    if (inp) inp.value = '';
    renderizarModalCentralSenhasMestreV57();
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(
        res.officerLinked
          ? '🔓 Tudo destravado com a Chave Mestra (Seção, Admin, Supervisor e Oficiais)!'
          : '🔓 Seção, Admin e Supervisor destravados! Desbloqueie os Oficiais 1x com a senha atual para vincular o cofre à Chave Mestra.'
      );
    }
  }

  async function acionarSalvarMestreUiV57() {
    const oldP = document.getElementById('smmMasterOldInpV57')?.value || '';
    const n1 = document.getElementById('smmMasterNew1InpV57')?.value || '';
    const n2 = document.getElementById('smmMasterNew2InpV57')?.value || '';
    const err = document.getElementById('smmMasterMsgV57');
    if (err) err.textContent = '⏳ Gerando chave PBKDF2 + AES-256-GCM...';
    const res = await configurarOuAlterarSenhaMestreV57(n1, n2, oldP);
    if (!res.ok) {
      if (err) err.textContent = `❌ ${res.error}`;
      return;
    }
    if (typeof global.mostrarToast === 'function') global.mostrarToast('👑 Chave Mestra salva na nuvem com criptografia!');
    renderizarModalCentralSenhasMestreV57();
  }

  async function acionarTrocarMinhaContaUiV57() {
    const n1 = document.getElementById('smmMyAuthNew1V57')?.value || '';
    const n2 = document.getElementById('smmMyAuthNew2V57')?.value || '';
    const msg = document.getElementById('smmAuthMsgV57');
    if (msg) msg.textContent = '⏳ Atualizando senha da conta no Supabase Auth...';
    const res = await alterarMinhaSenhaSupabaseAuthV57(n1, n2);
    if (!res.ok) { if (msg) msg.textContent = `❌ ${res.error}`; return; }
    if (msg) msg.textContent = `✅ Senha da conta ${res.email} atualizada!`;
    if (typeof global.mostrarToast === 'function') global.mostrarToast('🔑 Senha da sua conta de login atualizada!');
  }

  async function acionarResetOutroUsuarioUiV57() {
    const uid = document.getElementById('smmOtherUserSelV57')?.value || '';
    const p1 = (document.getElementById('smmOtherUserPassV57')?.value || '').trim();
    const msg = document.getElementById('smmAuthMsgV57');
    if (!uid) { if (msg) msg.textContent = '⚠️ Selecione um usuário na lista.'; return; }
    if (p1.length < 6) { if (msg) msg.textContent = '⚠️ A nova senha do usuário deve ter no mínimo 6 caracteres.'; return; }
    if (msg) msg.textContent = '⏳ Redefinindo senha do usuário...';
    if (typeof global.chamarEdgeGerenciarUsuarios !== 'function') {
      if (msg) msg.textContent = '⚠️ Gerenciador de usuários indisponível.';
      return;
    }
    const res = await global.chamarEdgeGerenciarUsuarios('reset_password', { user_id: uid, password: p1 });
    if (!res.ok) { if (msg) msg.textContent = `❌ ${res.error || 'Erro ao redefinir senha.'}`; return; }
    document.getElementById('smmOtherUserPassV57').value = '';
    if (msg) msg.textContent = '✅ Senha do usuário redefinida com sucesso!';
    if (typeof global.mostrarToast === 'function') global.mostrarToast('🔑 Senha do usuário atualizada!');
  }

  async function acionarTrocarPinSecaoUiV57() {
    const o = document.getElementById('smmPinSecOldV57')?.value || '';
    const n1 = document.getElementById('smmPinSecNew1V57')?.value || '';
    const n2 = document.getElementById('smmPinSecNew2V57')?.value || '';
    const msg = document.getElementById('smmPinSecMsgV57');
    const res = await alterarPinSecaoCentralV57(n1, n2, o);
    if (!res.ok) { if (msg) msg.textContent = `❌ ${res.error}`; return; }
    if (msg) msg.textContent = '✅ PIN da Área da Seção atualizado!';
    if (typeof global.mostrarToast === 'function') global.mostrarToast('🔑 PIN da Área Exclusiva atualizado!');
  }

  async function acionarTrocarAdminUiV57() {
    const o = document.getElementById('smmAdmOldV57')?.value || '';
    const n1 = document.getElementById('smmAdmNew1V57')?.value || '';
    const n2 = document.getElementById('smmAdmNew2V57')?.value || '';
    const msg = document.getElementById('smmAdmMsgV57');
    const res = await alterarSenhaAdminCentralV57(n1, n2, o);
    if (!res.ok) { if (msg) msg.textContent = `❌ ${res.error}`; return; }
    if (msg) msg.textContent = '✅ Senha do Modo Administrador atualizada!';
    if (typeof global.mostrarToast === 'function') global.mostrarToast('🔑 Senha do Modo Administrador atualizada!');
  }

  async function acionarTrocarSupUiV57() {
    const o = document.getElementById('smmSupOldV57')?.value || '';
    const n1 = document.getElementById('smmSupNew1V57')?.value || '';
    const n2 = document.getElementById('smmSupNew2V57')?.value || '';
    const msg = document.getElementById('smmSupMsgV57');
    const res = await alterarSenhaSupervisorCentralV57(n1, n2, o);
    if (!res.ok) { if (msg) msg.textContent = `❌ ${res.error}`; return; }
    if (msg) msg.textContent = '✅ Senha de Supervisor / Delegação RH atualizada!';
    if (typeof global.mostrarToast === 'function') global.mostrarToast('🔑 Senha de Supervisor atualizada!');
  }

  async function acionarTrocarOficiaisUiV57() {
    const o = document.getElementById('smmOffOldV57')?.value || '';
    const n1 = document.getElementById('smmOffNew1V57')?.value || '';
    const n2 = document.getElementById('smmOffNew2V57')?.value || '';
    const msg = document.getElementById('smmOffMsgV57');
    if (msg) msg.textContent = '⏳ Re-criptografando fichas dos Oficiais com a nova chave...';
    const res = await alterarSenhaOficiaisComReencripV57(n1, n2, o);
    if (!res.ok) { if (msg) msg.textContent = `❌ ${res.error}`; return; }
    if (msg) msg.textContent = '✅ Senha dos Oficiais atualizada e fichas re-criptografadas!';
    if (typeof global.mostrarToast === 'function') global.mostrarToast('🎖️ Senha dos Oficiais atualizada com sucesso!');
    renderizarModalCentralSenhasMestreV57();
  }

  function renderizarModalCentralSenhasMestreV57() {
    const body = document.getElementById('smmCentralSenhasBodyV57');
    if (!body) return;

    const mCfg = getMasterCfg();
    const hasMaster = Boolean(mCfg?.enabled);
    const mOpen = masterAuthEstaDesbloqueadaV57();
    const ad = getAdestObj();
    const offEnabled = Boolean(ad?.securityCfg?.officerPassEnabled);
    const offOpen = Boolean(global._smmOfficerCryptoBridgeV57?.getAes?.());
    const offLinked = Boolean(ad?.securityCfg?.masterAuth?.wrappedOfficerKey);
    const jaAdmin = typeof global.estaModoAdminAtivoV45 === 'function' && global.estaModoAdminAtivoV45();
    const jaSup = typeof global.estaSupDelegacaoDesbloqueadoV57 === 'function' && global.estaSupDelegacaoDesbloqueadoV57();
    const authEmail = getAuthSessObj()?.email || '(não autenticado)';
    const usersList = Array.isArray(getSecUsersObj()?.users) ? getSecUsersObj().users : [];

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <!-- CARD 1: CHAVE MESTRA UNIVERSAL -->
        <div class="gov-card" style="border:1.5px solid rgba(250,204,21,0.55);background:linear-gradient(135deg,rgba(250,204,21,0.10),rgba(15,23,42,0.18));display:flex;flex-direction:column;gap:9px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:0.92rem;color:#fbbf24;">👑 1. Chave Mestra Universal (Acesso Total &amp; Recuperação)</strong>
            <span id="smmMasterStatusBadgeV57" class="badge ${!hasMaster ? 'badge-warn' : (mOpen ? 'badge-success' : 'badge-muted')}">
              ${!hasMaster ? '⚠️ Ainda não configurada' : (mOpen ? '🟢 Desbloqueada nesta sessão' : '🔒 Bloqueada')}
            </span>
          </div>
          <div style="font-size:0.76rem;color:var(--text-muted);line-height:1.45;">
            A Chave Mestra não possui senha padrão no código: você define e altera aqui. Ela destrava em 1 clique a <b>Área da Seção</b>, <b>Modo Admin</b>, <b>Delegação de Supervisor</b>, <b>Fichas Criptografadas dos Oficiais</b> e permite redefinir todas as outras senhas sem precisar da senha antiga.
          </div>

          ${hasMaster && !mOpen ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;background:var(--bg);padding:9px;border-radius:8px;border:1px solid var(--border);">
              <div class="field" style="flex:1;min-width:220px;margin:0;">
                <label for="smmMasterUnlockInpV57">Digite a Chave Mestra para Destravar Tudo</label>
                <input id="smmMasterUnlockInpV57" type="password" placeholder="Sua Chave Mestra..." onkeydown="if(event.key==='Enter')acionarDestravarTudoUiV57()" />
              </div>
              <button type="button" class="btn btn-sm btn-warn" style="font-weight:800;" onclick="acionarDestravarTudoUiV57()">🔓 Destravar Tudo na Sessão</button>
            </div>
          ` : ''}

          ${mOpen ? `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.35);padding:7px 10px;border-radius:7px;font-size:0.76rem;">
              <span>✅ Chave Mestra ativa: você pode alterar qualquer senha abaixo sem digitar a senha antiga. ${offEnabled && !offLinked ? '<br/><strong style="color:#fbbf24;">⚠️ Aviso: desbloqueie a Senha dos Oficiais 1x nesta sessão para vincular o cofre criptografado à Chave Mestra.</strong>' : ''}</span>
              <button type="button" class="btn btn-xs btn-danger" onclick="bloquearSessaoMestreV57();renderizarModalCentralSenhasMestreV57()">🔒 Trancar Chave Mestra</button>
            </div>
          ` : ''}

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;align-items:end;padding-top:4px;border-top:1px dashed var(--border);">
            ${hasMaster ? `
              <div class="field" style="margin:0;">
                <label for="smmMasterOldInpV57">Chave Mestra Atual *</label>
                <input id="smmMasterOldInpV57" type="password" placeholder="Chave Mestra atual" />
              </div>
            ` : ''}
            <div class="field" style="margin:0;">
              <label for="smmMasterNew1InpV57">${hasMaster ? 'Nova Chave Mestra (mín. 8)' : 'Definir Chave Mestra (mín. 8)'} *</label>
              <input id="smmMasterNew1InpV57" type="password" placeholder="Mínimo 8 caracteres" />
            </div>
            <div class="field" style="margin:0;">
              <label for="smmMasterNew2InpV57">Confirmar Chave Mestra *</label>
              <input id="smmMasterNew2InpV57" type="password" placeholder="Repita a chave" onkeydown="if(event.key==='Enter')acionarSalvarMestreUiV57()" />
            </div>
            <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="acionarSalvarMestreUiV57()">${hasMaster ? '🔑 Alterar Chave Mestra' : '👑 Criar Chave Mestra'}</button>
          </div>
          <div id="smmMasterMsgV57" style="font-size:0.76rem;color:var(--warn);"></div>
        </div>

        <!-- GRADE DAS 5 SENHAS DO SISTEMA -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:10px;">

          <!-- CARD 2: CONTA SUPABASE AUTH + USUÁRIOS -->
          <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
            <strong style="font-size:0.84rem;color:var(--accent);">👤 2. Contas de Login (Supabase Auth)</strong>
            <div style="font-size:0.74rem;color:var(--text-muted);">Conta atual: <strong class="mono">${escHtml(authEmail)}</strong></div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <input id="smmMyAuthNew1V57" class="inline-input" type="password" placeholder="Minha nova senha (mín. 6)" />
              <input id="smmMyAuthNew2V57" class="inline-input" type="password" placeholder="Confirmar senha" />
            </div>
            <button type="button" class="btn btn-xs btn-primary" onclick="acionarTrocarMinhaContaUiV57()">🔑 Alterar Minha Senha de Login</button>
            <div style="border-top:1px dashed var(--border);padding-top:7px;margin-top:2px;display:flex;flex-direction:column;gap:6px;">
              <span style="font-size:0.73rem;font-weight:700;">Redefinir senha de outro usuário (Equipe / Supervisor):</span>
              <select id="smmOtherUserSelV57" class="inline-input" style="font-size:0.75rem;">
                <option value="">${usersList.length ? '— Selecione o usuário —' : 'Carregando / abra aba Usuários...'}</option>
                ${usersList.map(u => `<option value="${escHtml(u.id)}">${escHtml((u.full_name || u.email) + ' (' + u.role + ')')}</option>`).join('')}
              </select>
              <div style="display:flex;gap:6px;">
                <input id="smmOtherUserPassV57" class="inline-input" type="text" placeholder="Nova senha do usuário (mín. 6)" style="flex:1;" />
                <button type="button" class="btn btn-xs btn-info" onclick="acionarResetOutroUsuarioUiV57()">💾 Redefinir</button>
              </div>
            </div>
            <div id="smmAuthMsgV57" style="font-size:0.74rem;color:var(--text-muted);"></div>
          </div>

          <!-- CARD 3: PIN ÁREA DA SEÇÃO -->
          <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
            <strong style="font-size:0.84rem;color:var(--accent);">🔐 3. Código / PIN da Área Exclusiva da Seção</strong>
            <div style="font-size:0.74rem;color:var(--text-muted);">${mOpen ? '🟢 Chave Mestra ativa: senha atual dispensada.' : 'Informe o código atual ou destrave a Chave Mestra acima.'}</div>
            ${!mOpen ? '<input id="smmPinSecOldV57" class="inline-input" type="password" placeholder="Código atual da Seção" />' : ''}
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <input id="smmPinSecNew1V57" class="inline-input" type="password" placeholder="Novo código (mín. 4)" />
              <input id="smmPinSecNew2V57" class="inline-input" type="password" placeholder="Confirmar código" />
            </div>
            <button type="button" class="btn btn-xs btn-primary" onclick="acionarTrocarPinSecaoUiV57()">🔑 Atualizar PIN da Seção</button>
            <div id="smmPinSecMsgV57" style="font-size:0.74rem;color:var(--text-muted);"></div>
          </div>

          <!-- CARD 4: SENHA MODO ADMINISTRADOR -->
          <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
            <strong style="font-size:0.84rem;color:var(--accent);">🛡️ 4. Senha do Modo Administrador</strong>
            <div style="font-size:0.74rem;color:var(--text-muted);">${(mOpen || jaAdmin) ? '🟢 Desbloqueado nesta sessão: senha atual dispensada.' : 'Informe a senha Admin atual ou destrave a Chave Mestra.'}</div>
            ${!(mOpen || jaAdmin) ? '<input id="smmAdmOldV57" class="inline-input" type="password" placeholder="Senha Admin atual" />' : ''}
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <input id="smmAdmNew1V57" class="inline-input" type="password" placeholder="Nova senha Admin (mín. 4)" />
              <input id="smmAdmNew2V57" class="inline-input" type="password" placeholder="Confirmar senha" />
            </div>
            <button type="button" class="btn btn-xs btn-primary" onclick="acionarTrocarAdminUiV57()">🔑 Atualizar Senha Admin</button>
            <div id="smmAdmMsgV57" style="font-size:0.74rem;color:var(--text-muted);"></div>
          </div>

          <!-- CARD 5: SENHA SUPERVISOR / DELEGAÇÃO RH -->
          <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
            <strong style="font-size:0.84rem;color:var(--accent);">📋 5. Senha Exclusiva de Supervisor / Delegação RH</strong>
            <div style="font-size:0.74rem;color:var(--text-muted);">${(mOpen || jaSup) ? '🟢 Desbloqueado nesta sessão: senha atual dispensada.' : 'Informe a senha Supervisor atual ou destrave a Chave Mestra.'}</div>
            ${!(mOpen || jaSup) ? '<input id="smmSupOldV57" class="inline-input" type="password" placeholder="Senha Supervisor atual" />' : ''}
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <input id="smmSupNew1V57" class="inline-input" type="password" placeholder="Nova senha Supervisor (mín. 4)" />
              <input id="smmSupNew2V57" class="inline-input" type="password" placeholder="Confirmar senha" />
            </div>
            <button type="button" class="btn btn-xs btn-primary" onclick="acionarTrocarSupUiV57()">🔑 Atualizar Senha Supervisor</button>
            <div id="smmSupMsgV57" style="font-size:0.74rem;color:var(--text-muted);"></div>
          </div>

          <!-- CARD 6: SENHA EXCLUSIVA DOS OFICIAIS (AES-256-GCM) -->
          <div class="gov-card" style="grid-column:1/-1;display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:0.84rem;color:#fbbf24;">🎖️ 6. Senha Exclusiva dos Oficiais (Criptografia AES-256-GCM + FEID)</strong>
              <span class="badge ${!offEnabled ? 'badge-muted' : (offOpen ? 'badge-success' : 'badge-warn')}">
                ${!offEnabled ? 'Não ativada ainda' : (offOpen ? '🔓 Desbloqueada' : (offLinked && mOpen ? '🔗 Pronta via Chave Mestra' : '🔒 Bloqueada'))}
              </span>
            </div>
            <div style="font-size:0.74rem;color:var(--text-muted);">
              ${!offEnabled
                ? 'Ao definir pela primeira vez, todas as fichas de Oficiais serão criptografadas com AES-256-GCM (e vinculadas à Chave Mestra se ela estiver ativa).'
                : ((offOpen || (mOpen && offLinked))
                  ? '🟢 Pronto para trocar: todas as fichas de Oficiais serão re-criptografadas automaticamente com a nova senha (e o envelope da Chave Mestra atualizado).'
                  : 'Informe a senha atual dos Oficiais (ou destrave após vincular o envelope) para re-criptografar as fichas com segurança.')}
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:6px;align-items:end;">
              ${(offEnabled && !offOpen && !(mOpen && offLinked)) ? '<input id="smmOffOldV57" class="inline-input" type="password" placeholder="Senha atual dos Oficiais" />' : ''}
              <input id="smmOffNew1V57" class="inline-input" type="password" placeholder="Nova senha dos Oficiais (mín. 6)" />
              <input id="smmOffNew2V57" class="inline-input" type="password" placeholder="Confirmar nova senha" />
              <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="acionarTrocarOficiaisUiV57()">🎖️ ${offEnabled ? 'Alterar & Re-criptografar Fichas' : 'Ativar Senha dos Oficiais'}</button>
            </div>
            <div id="smmOffMsgV57" style="font-size:0.74rem;color:var(--text-muted);"></div>
          </div>

        </div>
      </div>`;
  }

  /* --------------------------------------------------------------------------
     5. EXPOSIÇÃO GLOBAL
     -------------------------------------------------------------------------- */
  const exportsObj = {
    masterAuthEstaConfiguradaV57,
    masterAuthEstaDesbloqueadaV57,
    bloquearSessaoMestreV57,
    validarSenhaMestreV57,
    sincronizarEnvelopeMestreOficiaisV57,
    destravarOficiaisComChaveMestreSessaoV57,
    destravarTudoComSenhaMestreV57,
    configurarOuAlterarSenhaMestreV57,
    alterarMinhaSenhaSupabaseAuthV57,
    alterarPinSecaoCentralV57,
    alterarSenhaAdminCentralV57,
    alterarSenhaSupervisorCentralV57,
    alterarSenhaOficiaisComReencripV57,
    abrirModalCentralSenhasMestreV57,
    fecharModalCentralSenhasMestreV57,
    renderizarModalCentralSenhasMestreV57,
    acionarDestravarTudoUiV57,
    acionarSalvarMestreUiV57,
    acionarTrocarMinhaContaUiV57,
    acionarResetOutroUsuarioUiV57,
    acionarTrocarPinSecaoUiV57,
    acionarTrocarAdminUiV57,
    acionarTrocarSupUiV57,
    acionarTrocarOficiaisUiV57,
    atualizarUiMestreStatusV57
  };

  Object.keys(exportsObj).forEach(k => { global[k] = exportsObj[k]; });
  global.SMM_CENTRAL_SENHAS_MESTRE = {
    ...exportsObj,
    _crypto: { derivarChaveMestrePbkdf2V57, cifrarComMestreAes, decifrarComMestreAes, sha256HexLocal }
  };
})(typeof window !== 'undefined' ? window : globalThis);
