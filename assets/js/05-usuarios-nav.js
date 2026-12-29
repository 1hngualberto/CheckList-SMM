    // =========================================================================
    // MÓDULO 32: GESTÃO DE USUÁRIOS & ACESSOS (EDGE FUNCTION smm-manage-users)
    // =========================================================================
    const SMM_USERS_EDGE_NAME = 'smm-manage-users';
    let secUsersState = {
      loaded: false,
      loading: false,
      edgeReady: false,
      forceShowGuide: false,
      errorMsg: '',
      users: [],
      search: '',
      roleFilter: 'ALL',
      lastCreds: null
    };

    const SMM_USERS_EDGE_CODE = [
      "// SUPABASE EDGE FUNCTION: smm-manage-users",
      "// Gestão segura de usuários (Área Exclusiva CH-12.2)",
      "import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';",
      "",
      "const corsHeaders = {",
      "  'Access-Control-Allow-Origin': '*',",
      "  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',",
      "  'Access-Control-Allow-Methods': 'POST, OPTIONS',",
      "};",
      "",
      "function jsonResp(data: Record<string, unknown>, status = 200) {",
      "  return new Response(JSON.stringify(data), {",
      "    status,",
      "    headers: { ...corsHeaders, 'Content-Type': 'application/json' },",
      "  });",
      "}",
      "",
      "function isSupervisorUser(user: { email?: string | null; app_metadata?: Record<string, unknown> } | null): boolean {",
      "  if (!user) return false;",
      "  const role = String(user.app_metadata?.role || '').trim().toLowerCase();",
      "  const email = String(user.email || '').trim().toLowerCase();",
      "  return role === 'supervisor' || role === 'chefe' || role === 'admin' || email === 'supervisor@ch122.smm' || email === 'chefe@ch122.smm';",
      "}",
      "",
      "Deno.serve(async (req: Request) => {",
      "  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });",
      "  if (req.method !== 'POST') return jsonResp({ error: 'Método não permitido. Use POST.' }, 405);",
      "  try {",
      "    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';",
      "    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';",
      "    if (!supabaseUrl || !serviceRoleKey) return jsonResp({ error: 'Variáveis do servidor ausentes.' }, 500);",
      "    const authHeader = req.headers.get('Authorization') || req.headers.get('authorization') || '';",
      "    const token = authHeader.replace(/^Bearer\\s+/i, '').trim();",
      "    if (!token) return jsonResp({ error: 'Sessão ausente. Faça login novamente.' }, 401);",
      "    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });",
      "    const { data: callerData, error: callerErr } = await supabaseAdmin.auth.getUser(token);",
      "    if (callerErr || !callerData?.user) return jsonResp({ error: 'Sessão inválida ou expirada.' }, 401);",
      "    const caller = callerData.user;",
      "    if (!isSupervisorUser(caller)) return jsonResp({ error: 'Acesso negado: apenas Supervisores CH-12.2.' }, 403);",
      "    const body = await req.json().catch(() => ({}));",
      "    const action = String(body?.action || '').trim().toLowerCase();",
      "    if (action === 'ping') return jsonResp({ ok: true, caller_email: caller.email, role: 'supervisor' });",
      "    if (action === 'list') {",
      "      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });",
      "      if (error) return jsonResp({ error: error.message }, 400);",
      "      const users = (data?.users || []).map((u) => ({",
      "        id: u.id,",
      "        email: u.email || '',",
      "        full_name: String(u.user_metadata?.full_name || u.user_metadata?.name || '').trim(),",
      "        role: isSupervisorUser(u) ? 'supervisor' : 'operador',",
      "        created_at: u.created_at || null,",
      "        last_sign_in_at: u.last_sign_in_at || null,",
      "        is_self: u.id === caller.id,",
      "      }));",
      "      users.sort((a, b) => (a.role !== b.role ? (a.role === 'supervisor' ? -1 : 1) : (a.full_name || a.email).localeCompare(b.full_name || b.email, 'pt-BR')));",
      "      return jsonResp({ ok: true, users });",
      "    }",
      "    if (action === 'create') {",
      "      const email = String(body?.email || '').trim().toLowerCase();",
      "      const password = String(body?.password || '');",
      "      const fullName = String(body?.full_name || '').trim();",
      "      const role = String(body?.role || 'operador').trim().toLowerCase() === 'supervisor' ? 'supervisor' : 'operador';",
      "      if (!email || !email.includes('@')) return jsonResp({ error: 'Informe um e-mail válido.' }, 400);",
      "      if (password.length < 6) return jsonResp({ error: 'A senha deve ter pelo menos 6 caracteres.' }, 400);",
      "      const { data, error } = await supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role }, user_metadata: fullName ? { full_name: fullName } : {} });",
      "      if (error) return jsonResp({ error: error.message }, 400);",
      "      return jsonResp({ ok: true, user: { id: data.user?.id, email: data.user?.email, full_name: fullName, role } });",
      "    }",
      "    if (action === 'update_role') {",
      "      const userId = String(body?.user_id || '').trim();",
      "      const role = String(body?.role || 'operador').trim().toLowerCase() === 'supervisor' ? 'supervisor' : 'operador';",
      "      if (!userId) return jsonResp({ error: 'ID do usuário ausente.' }, 400);",
      "      if (userId === caller.id && role !== 'supervisor') return jsonResp({ error: 'Você não pode rebaixar sua própria conta.' }, 400);",
      "      const { data: ex, error: gErr } = await supabaseAdmin.auth.admin.getUserById(userId);",
      "      if (gErr || !ex?.user) return jsonResp({ error: 'Usuário não encontrado.' }, 404);",
      "      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { app_metadata: { ...(ex.user.app_metadata || {}), role } });",
      "      if (error) return jsonResp({ error: error.message }, 400);",
      "      return jsonResp({ ok: true, user_id: userId, role });",
      "    }",
      "    if (action === 'reset_password') {",
      "      const userId = String(body?.user_id || '').trim();",
      "      const password = String(body?.password || '');",
      "      if (!userId) return jsonResp({ error: 'ID do usuário ausente.' }, 400);",
      "      if (password.length < 6) return jsonResp({ error: 'A senha deve ter pelo menos 6 caracteres.' }, 400);",
      "      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password });",
      "      if (error) return jsonResp({ error: error.message }, 400);",
      "      return jsonResp({ ok: true, user_id: userId });",
      "    }",
      "    if (action === 'update_name') {",
      "      const userId = String(body?.user_id || '').trim();",
      "      const fullName = String(body?.full_name || '').trim();",
      "      if (!userId) return jsonResp({ error: 'ID do usuário ausente.' }, 400);",
      "      const { data: ex, error: gErr } = await supabaseAdmin.auth.admin.getUserById(userId);",
      "      if (gErr || !ex?.user) return jsonResp({ error: 'Usuário não encontrado.' }, 404);",
      "      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { user_metadata: { ...(ex.user.user_metadata || {}), full_name: fullName } });",
      "      if (error) return jsonResp({ error: error.message }, 400);",
      "      return jsonResp({ ok: true, user_id: userId, full_name: fullName });",
      "    }",
      "    if (action === 'delete') {",
      "      const userId = String(body?.user_id || '').trim();",
      "      if (!userId) return jsonResp({ error: 'ID do usuário ausente.' }, 400);",
      "      if (userId === caller.id) return jsonResp({ error: 'Você não pode excluir a sua própria conta.' }, 400);",
      "      const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);",
      "      if (error) return jsonResp({ error: error.message }, 400);",
      "      return jsonResp({ ok: true, deleted: userId });",
      "    }",
      "    return jsonResp({ error: `Ação desconhecida: ${action}` }, 400);",
      "  } catch (err) {",
      "    return jsonResp({ error: String((err as Error)?.message || err || 'Erro interno') }, 500);",
      "  }",
      "});"
    ].join('\n');

    function obterUrlPainelFunctionsSupabase() {
      const m = String(cloudSyncCfg?.url || '').match(/https?:\/\/([a-z0-9-]+)\.supabase\.co/i);
      const ref = m ? m[1] : 'koqwzipurkcxznxximfr';
      return `https://supabase.com/dashboard/project/${ref}/functions`;
    }

    async function chamarEdgeGerenciarUsuarios(action, payload = {}) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) {
        return { ok: false, status: 0, code: 'NO_CFG', error: 'Supabase não configurado.' };
      }
      await renovarTokenSupabaseAuthSePreciso();
      if (!smmAuthSession?.access_token) {
        return { ok: false, status: 401, code: 'NO_SESSION', error: 'Sessão de Supervisor não autenticada. Saia e entre novamente com seu e-mail e senha.' };
      }
      const endpoint = `${cloudSyncCfg.url.replace(/\/+$/, '')}/functions/v1/${SMM_USERS_EDGE_NAME}`;
      try {
        const r = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': cloudSyncCfg.anonKey,
            'Authorization': `Bearer ${smmAuthSession.access_token}`
          },
          body: JSON.stringify({ action, ...payload })
        });
        const rawTxt = await r.text();
        let data = {};
        try { data = rawTxt ? JSON.parse(rawTxt) : {}; } catch (e) { data = { raw: rawTxt }; }
        if (!r.ok) {
          const msg = data?.error || data?.message || data?.msg || `HTTP ${r.status}`;
          const isNotDeployed = r.status === 404 || /not found/i.test(String(msg));
          const isLegacyJwt = r.status === 401 && /invalid jwt/i.test(String(msg));
          return {
            ok: false,
            status: r.status,
            code: isNotDeployed ? 'NOT_DEPLOYED' : (isLegacyJwt ? 'LEGACY_JWT' : 'API_ERROR'),
            error: msg,
            data
          };
        }
        return { ok: true, status: r.status, data };
      } catch (e) {
        return {
          ok: false,
          status: 0,
          code: 'NETWORK_OR_NOT_DEPLOYED',
          error: 'Função smm-manage-users ainda não publicada no Supabase (ou sem conexão).'
        };
      }
    }

    async function abrirSubAbaUsuariosSecao() {
      renderizarPainelUsuariosSecao();
      if (!secUsersState.loaded || !secUsersState.edgeReady) {
        await carregarListaUsuariosSistema(false);
      }
    }

    function alternarGuiaAtivacaoUsuarios() {
      secUsersState.forceShowGuide = !secUsersState.forceShowGuide;
      renderizarPainelUsuariosSecao();
    }

    async function carregarListaUsuariosSistema(showFeedback = false) {
      secUsersState.loading = true;
      renderizarPainelUsuariosSecao();
      const res = await chamarEdgeGerenciarUsuarios('list');
      secUsersState.loading = false;
      secUsersState.loaded = true;
      if (res.ok) {
        secUsersState.edgeReady = true;
        secUsersState.errorMsg = '';
        secUsersState.users = Array.isArray(res.data?.users) ? res.data.users : [];
        const badge = document.getElementById('secUsersCountBadge');
        if (badge) {
          badge.textContent = String(secUsersState.users.length);
          badge.style.display = secUsersState.users.length ? '' : 'none';
        }
        if (showFeedback) mostrarToast(`✅ ${secUsersState.users.length} usuário(s) carregado(s) do Supabase!`);
      } else {
        secUsersState.edgeReady = false;
        secUsersState.errorMsg = res.error || 'Falha ao consultar usuários.';
        if (res.code === 'LEGACY_JWT') {
          secUsersState.errorMsg = 'A função smm-manage-users está no ar, mas com "Verify JWT" legado ativado no Supabase. Abra Details da função no Supabase e desmarque "Verify JWT with legacy secret" (a própria função já valida o token e exige perfil Supervisor).';
        }
        if (showFeedback) mostrarToast(`⚠️ ${secUsersState.errorMsg}`);
      }
      renderizarPainelUsuariosSecao();
      if (typeof renderizarIndicadoresPresencaSMM === 'function') renderizarIndicadoresPresencaSMM();
    }

    function gerarSenhaForteUsuario(inputId = 'secUsrNewPwd') {
      const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
      const lower = 'abcdefghijkmnpqrstuvwxyz';
      const nums = '23456789';
      const pick = s => s[Math.floor(Math.random() * s.length)];
      const pwd = `Smm#${pick(nums)}${pick(nums)}${pick(nums)}${pick(nums)}${pick(upper)}${pick(lower)}`;
      const el = document.getElementById(inputId);
      if (el) { el.value = pwd; el.type = 'text'; }
      return pwd;
    }

    function sugerirEmailMilitarUsuario(p) {
      if (!p) return '';
      const prof = p.sectionProfile || {};
      if (prof.emailZimbra && prof.emailZimbra.includes('@')) return prof.emailZimbra.trim().toLowerCase();
      if (prof.emailPessoal && prof.emailPessoal.includes('@')) return prof.emailPessoal.trim().toLowerCase();
      const base = normTxtSemAcento(String(p.nomeGuerra || p.nomeCompleto || 'militar')).toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || 'militar';
      return `${base}@ch122.smm`;
    }

    function preencherNovoUsuarioPorMilitar(personId) {
      if (!personId) return;
      const p = (adestData?.people || []).find(x => x.id === personId);
      if (!p) return;
      const nameEl = document.getElementById('secUsrNewName');
      const emailEl = document.getElementById('secUsrNewEmail');
      const roleEl = document.getElementById('secUsrNewRole');
      if (nameEl) nameEl.value = `${p.rank || ''} ${p.nomeGuerra || p.nomeCompleto || ''}`.trim();
      if (emailEl && !emailEl.value.trim()) emailEl.value = sugerirEmailMilitarUsuario(p);
      if (roleEl) roleEl.value = 'operador';
    }

    function montarMensagemCredenciaisUsuario(creds) {
      if (!creds) return '';
      const appUrl = window.location.origin.startsWith('http') && !window.location.hostname.includes('127.0.0.1') && !window.location.hostname.includes('localhost')
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://1hngualberto.github.io/CheckList-SMM/';
      const roleLabel = creds.role === 'supervisor' ? 'Supervisor (Área Comum + Área Exclusiva CH-12.2)' : 'Operador / Serviço (Área Comum)';
      return [
        `⚓ *Acesso ao Sistema de Gestão Operacional — CH12.2 / SMM*`,
        creds.full_name ? `👤 *Militar / Conta:* ${creds.full_name}` : '',
        `🔐 *Perfil:* ${roleLabel}`,
        `🌐 *Link:* ${appUrl}`,
        `📧 *Login (E-mail):* ${creds.email}`,
        `🔑 *Senha:* ${creds.password}`,
        ``,
        `_(Guarde suas credenciais com sigilo. Links do SITREP e Ficha enviados no WhatsApp continuam sem precisar de login.)_`
      ].filter(Boolean).join('\n');
    }

    function copiarCredenciaisUsuario() {
      if (!secUsersState.lastCreds) return;
      copiarTexto(montarMensagemCredenciaisUsuario(secUsersState.lastCreds), '📋 Credenciais copiadas para enviar no WhatsApp!');
    }

    function enviarCredenciaisUsuarioWhatsapp() {
      if (!secUsersState.lastCreds) return;
      const msg = montarMensagemCredenciaisUsuario(secUsersState.lastCreds);
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }

    function copiarCodigoEdgeUsuarios() {
      copiarTexto(SMM_USERS_EDGE_CODE, '📋 Código da Edge Function smm-manage-users copiado! Cole no editor do Supabase.');
    }

    async function criarNovoUsuarioSistema() {
      const fullName = (document.getElementById('secUsrNewName')?.value || '').trim();
      const email = (document.getElementById('secUsrNewEmail')?.value || '').trim().toLowerCase();
      const password = (document.getElementById('secUsrNewPwd')?.value || '').trim();
      const role = (document.getElementById('secUsrNewRole')?.value || 'operador').trim();
      const errEl = document.getElementById('secUsrCreateErr');
      if (errEl) errEl.textContent = '';

      if (!email || !email.includes('@')) {
        if (errEl) errEl.textContent = '⚠️ Informe um e-mail válido para o login (ex.: sardi@ch122.smm ou e-mail pessoal).';
        return;
      }
      if (password.length < 6) {
        if (errEl) errEl.textContent = '⚠️ A senha deve ter pelo menos 6 caracteres (use o botão 🎲 Gerar se preferir).';
        return;
      }

      const btn = document.getElementById('secUsrCreateBtn');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Criando...'; }
      const res = await chamarEdgeGerenciarUsuarios('create', { email, password, full_name: fullName, role });
      if (btn) { btn.disabled = false; btn.textContent = '✅ Criar Usuário no Sistema'; }

      if (!res.ok) {
        if (errEl) errEl.textContent = `❌ ${res.error || 'Não foi possível criar o usuário.'}`;
        if (res.code === 'NOT_DEPLOYED' || res.code === 'LEGACY_JWT' || res.code === 'NETWORK_OR_NOT_DEPLOYED') {
          secUsersState.edgeReady = false;
          secUsersState.errorMsg = res.error;
          renderizarPainelUsuariosSecao();
        }
        return;
      }

      secUsersState.lastCreds = { email, password, full_name: fullName, role, kind: 'criado' };
      mostrarToast(`✅ Usuário ${email} criado e pronto para entrar no sistema!`);
      await carregarListaUsuariosSistema(false);
    }

    function alternarPerfilUsuarioSistema(userId, email, nextRole) {
      const lbl = nextRole === 'supervisor' ? 'PROMOVER para 🛡️ Supervisor (dará acesso à Área Exclusiva CH-12.2)' : 'REBAIXAR para 🟢 Operador (ficará restrito apenas à Área Comum)';
      abrirConfirmacao(
        'Alterar Nível de Acesso',
        `Deseja ${lbl} a conta:\n\n${email}?`,
        async () => {
          const res = await chamarEdgeGerenciarUsuarios('update_role', { user_id: userId, role: nextRole });
          if (!res.ok) { mostrarToast(`⚠️ ${res.error || 'Falha ao alterar perfil.'}`); return; }
          mostrarToast(`✅ Perfil de ${email} atualizado para ${nextRole === 'supervisor' ? 'Supervisor' : 'Operador'}!`);
          await carregarListaUsuariosSistema(false);
        },
        nextRole === 'supervisor' ? '⬆️ Sim, Promover' : '⬇️ Sim, Alterar p/ Operador',
        false
      );
    }

    function abrirModalRedefinirSenhaUsuario(userId, email, fullName) {
      document.getElementById('secUsrPwdTargetId').value = userId;
      document.getElementById('secUsrPwdTargetEmail').value = email;
      document.getElementById('secUsrPwdTargetName').value = fullName || '';
      const info = document.getElementById('secUsrPwdTargetInfo');
      if (info) info.innerHTML = `<b>Conta:</b> ${escapeHtml(fullName || email)} <span class="mono" style="color:var(--text-muted);">(${escapeHtml(email)})</span>`;
      const inp = document.getElementById('secUsrPwdNewInput');
      if (inp) { inp.value = ''; inp.type = 'text'; }
      const err = document.getElementById('secUsrPwdErr');
      if (err) err.textContent = '';
      document.getElementById('secUserPwdBackdrop')?.classList.add('open');
      setTimeout(() => inp?.focus(), 60);
    }

    async function salvarNovaSenhaUsuarioSistema() {
      const userId = document.getElementById('secUsrPwdTargetId')?.value || '';
      const email = document.getElementById('secUsrPwdTargetEmail')?.value || '';
      const fullName = document.getElementById('secUsrPwdTargetName')?.value || '';
      const password = (document.getElementById('secUsrPwdNewInput')?.value || '').trim();
      const err = document.getElementById('secUsrPwdErr');
      if (password.length < 6) {
        if (err) err.textContent = '⚠️ A nova senha precisa ter no mínimo 6 caracteres.';
        return;
      }
      if (err) err.textContent = '⏳ Salvando nova senha...';
      const res = await chamarEdgeGerenciarUsuarios('reset_password', { user_id: userId, password });
      if (!res.ok) {
        if (err) err.textContent = `❌ ${res.error || 'Erro ao redefinir senha.'}`;
        return;
      }
      const existing = secUsersState.users.find(u => u.id === userId);
      secUsersState.lastCreds = { email, password, full_name: fullName, role: existing?.role || 'operador', kind: 'senha' };
      fecharModal('secUserPwdBackdrop');
      mostrarToast(`🔑 Senha de ${email} atualizada! Você pode copiar as novas credenciais abaixo.`);
      renderizarPainelUsuariosSecao();
    }

    function editarNomeUsuarioSistema(userId, email, currentName) {
      abrirInlineInput(
        'Identificação do Usuário',
        `Nome / Posto de exibição para ${email}:`,
        currentName || '',
        'Ex.: 1ºSG-HN SARDI ou Estação SMM',
        async (novoNome) => {
          const res = await chamarEdgeGerenciarUsuarios('update_name', { user_id: userId, full_name: String(novoNome || '').trim() });
          if (!res.ok) { mostrarToast(`⚠️ ${res.error || 'Erro ao renomear usuário.'}`); return; }
          mostrarToast('✅ Nome de identificação atualizado!');
          await carregarListaUsuariosSistema(false);
        }
      );
    }

    function excluirUsuarioSistema(userId, email) {
      abrirConfirmacao(
        'Excluir Usuário Permanentemente',
        `Tem certeza que deseja REVOGAR E EXCLUIR o acesso de:\n\n${email}?\n\nEssa conta perderá o acesso ao sistema imediatamente.`,
        async () => {
          const res = await chamarEdgeGerenciarUsuarios('delete', { user_id: userId });
          if (!res.ok) { mostrarToast(`⚠️ ${res.error || 'Erro ao excluir usuário.'}`); return; }
          mostrarToast(`🗑️ Acesso de ${email} excluído com sucesso!`);
          await carregarListaUsuariosSistema(false);
        },
        '🗑️ Sim, Excluir Acesso',
        true
      );
    }

    function renderizarPainelUsuariosSecao() {
      const setupEl = document.getElementById('secUsersSetupBox');
      const wsEl = document.getElementById('secUsersWorkspace');
      if (!setupEl || !wsEl) return;

      const showGuide = secUsersState.forceShowGuide || (secUsersState.loaded && !secUsersState.edgeReady);
      const fnDashUrl = obterUrlPainelFunctionsSupabase();

      if (showGuide) {
        setupEl.style.display = 'block';
        setupEl.innerHTML = `<div class="gov-card" style="border:1.5px solid rgba(245,158,11,0.65);background:linear-gradient(135deg,rgba(245,158,11,0.10),rgba(15,23,42,0.35));display:flex;flex-direction:column;gap:9px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="color:#fbbf24;font-size:0.90rem;">⚙️ Ativação Única no Supabase (30 segundos — sem instalar nada)</strong>
            ${secUsersState.edgeReady ? `<button type="button" class="btn btn-xs" onclick="alternarGuiaAtivacaoUsuarios()">✕ Ocultar Guia</button>` : ''}
          </div>
          ${secUsersState.errorMsg ? `<div style="font-size:0.78rem;color:#fca5a5;background:rgba(127,29,29,0.35);border:1px solid rgba(248,113,113,0.4);padding:7px 9px;border-radius:7px;">⚠️ <b>Status atual:</b> ${escapeHtml(secUsersState.errorMsg)}</div>` : ''}
          <div style="font-size:0.78rem;line-height:1.55;color:var(--text);">
            Para que o sistema crie/exclua contas com segurança total (sem nunca colocar chaves secretas no site público), publique uma única vez a função <code>smm-manage-users</code> no seu painel do Supabase:
            <ol style="margin:6px 0 4px 18px;padding:0;display:flex;flex-direction:column;gap:4px;">
              <li>Abra o painel de Edge Functions: <a href="${escapeHtml(fnDashUrl)}" target="_blank" rel="noopener" style="color:#38bdf8;font-weight:800;">Abrir Supabase Edge Functions ↗</a></li>
              <li>Clique em <b>Deploy a new function</b> → <b>Via Editor</b>.</li>
              <li>No campo de nome da função, digite exatamente: <code style="background:rgba(0,0,0,0.35);padding:1px 6px;border-radius:4px;font-weight:800;">smm-manage-users</code></li>
              <li>Clique no botão <b>📋 Copiar Código da Função</b> abaixo, apague o código de exemplo do editor do Supabase, cole o código copiado e clique em <b>Deploy function</b>.</li>
              <li><b>Importante:</b> após publicar, abra a aba <b>Details</b> da função no Supabase e <b>desmarque</b> <i>"Verify JWT with legacy secret" / "Enforce JWT Verification"</i> (a própria função já valida o token moderno e exige perfil Supervisor).</li>
            </ol>
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="copiarCodigoEdgeUsuarios()">📋 Copiar Código da Função</button>
            <a class="btn btn-xs btn-info" href="${escapeHtml(fnDashUrl)}" target="_blank" rel="noopener">🌐 Abrir Edge Functions no Supabase ↗</a>
            <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="carregarListaUsuariosSistema(true)">🔄 Testar Conexão Agora</button>
          </div>
        </div>`;
      } else {
        setupEl.style.display = 'none';
        setupEl.innerHTML = '';
      }

      const peopleOpts = (typeof obterPessoasOrdenadasAdest === 'function' ? obterPessoasOrdenadasAdest() : (adestData?.people || []))
        .map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}${p.isSectionMember ? ' (CH-12.2)' : ' (SMM)'}</option>`)
        .join('');

      const q = secUsersState.search.trim().toLowerCase();
      const filtered = secUsersState.users.filter(u => {
        if (secUsersState.roleFilter !== 'ALL' && u.role !== secUsersState.roleFilter) return false;
        if (!q) return true;
        return `${u.full_name || ''} ${u.email || ''} ${u.role || ''}`.toLowerCase().includes(q);
      });
      const supCount = secUsersState.users.filter(u => u.role === 'supervisor').length;
      const opCount = secUsersState.users.filter(u => u.role !== 'supervisor').length;

      const lastCredHtml = secUsersState.lastCreds ? `
        <div style="background:rgba(16,185,129,0.12);border:1.5px solid rgba(16,185,129,0.55);border-radius:9px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong style="color:#34d399;font-size:0.84rem;">✅ ${secUsersState.lastCreds.kind === 'senha' ? 'Nova senha definida!' : 'Usuário criado com sucesso!'} Envie o acesso ao militar:</strong>
            <button type="button" class="btn btn-xs" onclick="secUsersState.lastCreds=null;renderizarPainelUsuariosSecao()">✕</button>
          </div>
          <div class="mono" style="font-size:0.78rem;background:rgba(0,0,0,0.28);padding:7px 9px;border-radius:6px;line-height:1.5;">
            <div><b>Login:</b> ${escapeHtml(secUsersState.lastCreds.email)}</div>
            <div><b>Senha:</b> ${escapeHtml(secUsersState.lastCreds.password)}</div>
            <div><b>Perfil:</b> ${secUsersState.lastCreds.role === 'supervisor' ? '🛡️ Supervisor CH-12.2' : '🟢 Operador (Área Comum)'}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-info" onclick="copiarCredenciaisUsuario()">📋 Copiar Mensagem Pronta</button>
            <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="enviarCredenciaisUsuarioWhatsapp()">📲 Enviar no WhatsApp</button>
          </div>
        </div>` : '';

      const rowsHtml = secUsersState.loading
        ? `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted);">⏳ Consultando usuários no Supabase...</td></tr>`
        : (!secUsersState.edgeReady
          ? `<tr><td colspan="5" style="text-align:center;padding:22px;color:var(--text-muted);">Ative a função <code>smm-manage-users</code> acima e clique em <b>🔄 Testar Conexão Agora</b> para listar e cadastrar usuários aqui.</td></tr>`
          : (filtered.length ? filtered.map(u => {
            const isSup = u.role === 'supervisor';
            const lastLogin = u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleString('pt-BR') : 'Nunca entrou';
            const created = u.created_at ? new Date(u.created_at).toLocaleDateString('pt-BR') : '—';
            return `<tr>
              <td>
                <div style="font-weight:800;font-size:0.84rem;">${escapeHtml(u.full_name || 'Sem nome definido')} ${u.is_self ? '<span class="badge badge-info" style="font-size:0.62rem;">você</span>' : ''}</div>
                <div class="mono" style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(u.email)}</div>
              </td>
              <td>${isSup ? '<span class="badge badge-warn" style="font-weight:800;">🛡️ Supervisor CH-12.2</span>' : '<span class="badge badge-success">🟢 Operador (Área Comum)</span>'}</td>
              <td style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(lastLogin)}</td>
              <td class="mono" style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(created)}</td>
              <td>
                <div style="display:flex;gap:4px;flex-wrap:wrap;">
                  ${u.is_self ? '' : (isSup
                    ? `<button type="button" class="btn btn-xs" title="Remover acesso à Área Exclusiva" onclick="alternarPerfilUsuarioSistema('${escapeHtml(u.id)}','${escapeHtml(u.email)}','operador')">⬇️ Operador</button>`
                    : `<button type="button" class="btn btn-xs btn-warn" title="Conceder acesso à Área Exclusiva CH-12.2" onclick="alternarPerfilUsuarioSistema('${escapeHtml(u.id)}','${escapeHtml(u.email)}','supervisor')">⬆️ Supervisor</button>`)}
                  <button type="button" class="btn btn-xs btn-info" onclick="abrirModalRedefinirSenhaUsuario('${escapeHtml(u.id)}','${escapeHtml(u.email)}','${escapeHtml(u.full_name || '')}')">🔑 Senha</button>
                  <button type="button" class="btn btn-xs" onclick="editarNomeUsuarioSistema('${escapeHtml(u.id)}','${escapeHtml(u.email)}','${escapeHtml(u.full_name || '')}')">✏️ Nome</button>
                  ${u.is_self ? '' : `<button type="button" class="btn btn-xs btn-danger" onclick="excluirUsuarioSistema('${escapeHtml(u.id)}','${escapeHtml(u.email)}')">🗑️</button>`}
                </div>
              </td>
            </tr>`;
          }).join('') : `<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--text-muted);">Nenhum usuário encontrado com esse filtro.</td></tr>`));

      wsEl.innerHTML = `
        <div style="display:grid;grid-template-columns:minmax(310px,420px) 1fr;gap:12px;align-items:start;">
          <!-- FORMULÁRIO: CADASTRAR NOVO USUÁRIO -->
          <div class="gov-card" style="display:flex;flex-direction:column;gap:9px;">
            <strong style="color:var(--accent);font-size:0.90rem;">➕ Cadastrar Novo Usuário</strong>
            <div style="font-size:0.73rem;color:var(--text-muted);line-height:1.4;">
              O acesso é liberado imediatamente (sem precisar confirmar e-mail). Links do WhatsApp (SITREP e Ficha) continuam sem exigir login.
            </div>
            ${peopleOpts ? `<div class="field">
              <label for="secUsrPickMil">👤 Preencher a partir do Efetivo (opcional)</label>
              <select id="secUsrPickMil" onchange="preencherNovoUsuarioPorMilitar(this.value)">
                <option value="">— Selecionar militar cadastrado —</option>
                ${peopleOpts}
              </select>
            </div>` : ''}
            <div class="field">
              <label for="secUsrNewName">Nome / Posto de Identificação</label>
              <input id="secUsrNewName" type="text" placeholder="Ex.: 1ºSG-HN SARDI ou Estação de Serviço SMM" autocomplete="off" />
            </div>
            <div class="field">
              <label for="secUsrNewEmail">E-mail de Login *</label>
              <input id="secUsrNewEmail" type="email" placeholder="Ex.: sardi@ch122.smm ou servico@ch122.smm" autocomplete="off" />
            </div>
            <div class="field">
              <label for="secUsrNewPwd">Senha Inicial * (mín. 6 caracteres)</label>
              <div style="display:flex;gap:5px;">
                <input id="secUsrNewPwd" type="text" placeholder="Digite ou clique em Gerar" autocomplete="new-password" style="flex:1;" />
                <button type="button" class="btn btn-xs btn-info" onclick="gerarSenhaForteUsuario('secUsrNewPwd')">🎲 Gerar</button>
              </div>
            </div>
            <div class="field">
              <label for="secUsrNewRole">Nível de Acesso *</label>
              <select id="secUsrNewRole">
                <option value="operador">🟢 Operador / Serviço — somente Área Comum</option>
                <option value="supervisor">🛡️ Supervisor CH-12.2 — Área Comum + Área Exclusiva</option>
              </select>
            </div>
            <div id="secUsrCreateErr" style="font-size:0.76rem;color:var(--danger);font-weight:700;min-height:14px;"></div>
            <button id="secUsrCreateBtn" type="button" class="btn btn-success" style="font-weight:800;padding:10px;" onclick="criarNovoUsuarioSistema()">✅ Criar Usuário no Sistema</button>
            ${lastCredHtml}
          </div>

          <!-- LISTA DE USUÁRIOS ATIVOS -->
          <div class="gov-card" style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="color:var(--accent);font-size:0.90rem;">📋 Contas Ativas no Sistema (${secUsersState.users.length})</strong>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <span class="badge badge-warn">🛡️ ${supCount} Supervisor(es)</span>
                <span class="badge badge-success">🟢 ${opCount} Operador(es)</span>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <input type="search" class="inline-input" style="flex:1;min-width:180px;" placeholder="🔎 Buscar por nome ou e-mail..." value="${escapeHtml(secUsersState.search)}" oninput="secUsersState.search=this.value;renderizarPainelUsuariosSecao()" />
              <select class="inline-input" style="width:160px;" onchange="secUsersState.roleFilter=this.value;renderizarPainelUsuariosSecao()">
                <option value="ALL" ${secUsersState.roleFilter === 'ALL' ? 'selected' : ''}>Todos os perfis</option>
                <option value="supervisor" ${secUsersState.roleFilter === 'supervisor' ? 'selected' : ''}>🛡️ Supervisores</option>
                <option value="operador" ${secUsersState.roleFilter === 'operador' ? 'selected' : ''}>🟢 Operadores</option>
              </select>
            </div>
            <div style="overflow:auto;max-height:56vh;border:1px solid var(--border);border-radius:8px;">
              <table class="data-table" style="width:100%;">
                <thead>
                  <tr>
                    <th>Usuário / E-mail</th>
                    <th>Nível de Acesso</th>
                    <th>Último Acesso</th>
                    <th>Criado em</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          </div>
        </div>`;
    }

    // =========================================================================
    // MÓDULO 33: BOTÃO VOLTAR (HISTÓRICO DE NAVEGAÇÃO) + REANÁLISE DE AVISOS S/N
    // =========================================================================
    const smmNavHistory = [];
    let smmNavRestoring = false;

    const SMM_NAV_MAIN_LABELS = {
      checklist: 'Checklist',
      transmissoes: 'Transmissões',
      bandeiras: 'Bandeiras',
      passagem: 'Passagem',
      ramais: 'Ramais',
      limpeza: 'Limpeza'
    };
    const SMM_NAV_SEC_LABELS = {
      arquivos: 'Arquivos',
      avisos: 'Avisos',
      meteoro: 'Meteoro.',
      cnpa: 'Alertas CNPA',
      auditoria: 'Auditoria',
      graficos: 'Gráficos SGQ',
      comando: 'Painel Comando',
      atendimento: 'Atendimento',
      historico: 'Histórico',
      tarefas: 'Admin & Sistema',
      secao122: 'Seção CH-12.2',
      adestramento: 'Capacitação & SMM',
      usuarios: 'Usuários'
    };
    const SMM_NAV_INNER_LABELS = {
      efetivo: 'Efetivo', sitrep: 'SITREP', inbox: 'Recebidos', consultas: 'Consultas', config: 'Segurança',
      smm: 'Efetivo SMM', papeletas: 'Capacitação', os: 'OS', modelos: 'Modelos',
      geral: 'Pendências', pastas: 'Pastas PC', regras: 'Regras', backup: 'Backup', audit: 'Audit & Storage',
      executivo: 'Executivo', aprovacoes: 'Aprovações', produtividade: 'Produtividade', licoes: 'Lições',
      busca: 'Busca', stats: 'Estatísticas'
    };

    function capturarEstadoNavegacaoAtual() {
      const wsOpen = Boolean(document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open'));
      const activeMain = (document.querySelector('.view-section.active')?.id || 'viewChecklist').replace(/^view/, '').toLowerCase();
      if (!wsOpen) {
        return {
          scope: 'common',
          mainTab: SMM_NAV_MAIN_LABELS[activeMain] ? activeMain : 'checklist',
          secTab: '',
          secInner: '',
          label: SMM_NAV_MAIN_LABELS[activeMain] || 'Checklist'
        };
      }
      const secMapRev = {
        secSubArquivos: 'arquivos', secSubAvisos: 'avisos', secSubMeteoro: 'meteoro', secSubCnpa: 'cnpa',
        secSubAuditoria: 'auditoria', secSubGraficos: 'graficos', secSubComando: 'comando', secSubAtendimento: 'atendimento',
        secSubHistorico: 'historico', secSubTarefas: 'tarefas', secSubSecao122: 'secao122',
        secSubAdestramento: 'adestramento', secSubUsuarios: 'usuarios'
      };
      const activeSecId = document.querySelector('.section-subview.active')?.id || 'secSubArquivos';
      const secTab = secMapRev[activeSecId] || 'arquivos';
      let secInner = '';
      if (secTab === 'secao122' && typeof sec122ActivePanel !== 'undefined') secInner = sec122ActivePanel || 'efetivo';
      else if (secTab === 'adestramento' && typeof adestInnerTab !== 'undefined') secInner = adestInnerTab || 'smm';
      else if (secTab === 'tarefas' && typeof secTarefasInnerTab !== 'undefined') secInner = secTarefasInnerTab || 'geral';
      else if (secTab === 'comando' && typeof secCmdInnerTab !== 'undefined') secInner = secCmdInnerTab || 'executivo';
      else if (secTab === 'atendimento' && typeof secCliInnerTab !== 'undefined') secInner = secCliInnerTab || 'busca';
      const baseLbl = SMM_NAV_SEC_LABELS[secTab] || 'Área Exclusiva';
      const subLbl = secInner && SMM_NAV_INNER_LABELS[secInner] ? ` › ${SMM_NAV_INNER_LABELS[secInner]}` : '';
      return { scope: 'section', mainTab: activeMain, secTab, secInner, label: `${baseLbl}${subLbl}` };
    }

    function chaveNavegacaoEstado(st) {
      return `${st.scope}|${st.mainTab}|${st.secTab}|${st.secInner}`;
    }

    function registrarPassoNavegacao() {
      if (smmNavRestoring) return;
      const cur = capturarEstadoNavegacaoAtual();
      const prev = smmNavHistory[smmNavHistory.length - 1];
      if (prev && chaveNavegacaoEstado(prev) === chaveNavegacaoEstado(cur)) return;
      smmNavHistory.push(cur);
      if (smmNavHistory.length > 40) smmNavHistory.shift();
      atualizarBotoesVoltarUI();
    }

    function atualizarBotoesVoltarUI() {
      const top = smmNavHistory[smmNavHistory.length - 1];
      const curKey = chaveNavegacaoEstado(capturarEstadoNavegacaoAtual());
      const validTop = (top && chaveNavegacaoEstado(top) !== curKey) ? top : smmNavHistory[smmNavHistory.length - 2];

      const btnSec = document.getElementById('btnSecNavBack');
      if (btnSec) {
        if (validTop) {
          btnSec.disabled = false;
          btnSec.style.opacity = '1';
          btnSec.textContent = 'Retornar';
          btnSec.title = `Retornar (${validTop.label}) — Alt + ←`;
        } else {
          btnSec.disabled = true;
          btnSec.style.opacity = '0.45';
          btnSec.textContent = 'Retornar';
          btnSec.title = 'Sem tela anterior no histórico';
        }
        delete btnSec.dataset.v45SvgApplied;
      }

      const btnMain = document.getElementById('btnMainNavBack');
      if (btnMain) {
        if (validTop) {
          btnMain.style.display = 'inline-flex';
          btnMain.textContent = 'Retornar';
          btnMain.title = `Retornar (${validTop.label}) — Alt + ←`;
          delete btnMain.dataset.v45SvgApplied;
        } else {
          btnMain.style.display = 'none';
        }
      }
    }

    function navegarVoltarHistorico() {
      const curKey = chaveNavegacaoEstado(capturarEstadoNavegacaoAtual());
      let target = null;
      while (smmNavHistory.length) {
        const cand = smmNavHistory.pop();
        if (chaveNavegacaoEstado(cand) !== curKey) {
          target = cand;
          break;
        }
      }
      if (!target) {
        atualizarBotoesVoltarUI();
        mostrarToast('Você já está no início do histórico de navegação.');
        return;
      }
      smmNavRestoring = true;
      try {
        if (target.scope === 'common') {
          if (document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
            fecharModal('sectionWorkspaceBackdrop');
            atualizarBotaoSecaoUI();
          }
          trocarAbaPrincipal(target.mainTab || 'checklist', true);
        } else {
          if (!sectionUnlocked && !smmAuthSession?.isSupervisor) {
            mostrarToast('🔒 A Área Exclusiva está bloqueada. Entre novamente para acessá-la.');
            return;
          }
          if (!document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
            abrirWorkspaceSecao(true);
          }
          trocarSubAbaSecao(target.secTab || 'arquivos', true);
          if (target.secInner) {
            if (target.secTab === 'secao122') trocarSubPainelSecao122(target.secInner, true);
            else if (target.secTab === 'adestramento') trocarSubPainelAdestramento(target.secInner, true);
            else if (target.secTab === 'tarefas') trocarSubPainelTarefas(target.secInner, true);
            else if (target.secTab === 'comando') trocarSubPainelComando(target.secInner, true);
            else if (target.secTab === 'atendimento') trocarSubPainelAtendimento(target.secInner, true);
          }
        }
      } finally {
        smmNavRestoring = false;
        atualizarBotoesVoltarUI();
      }
    }

    let reanalisandoAvisosEmCurso = false;

    async function reanalisarAvisosExistentesSecao() {
      if (reanalisandoAvisosEmCurso) {
        mostrarToast('⏳ Leitura e correção já está em andamento — acompanhe na barra de progresso.');
        return;
      }
      const avisos = (sectionData?.files || []).filter(f => f.category === 'avisos');
      if (!avisos.length) {
        mostrarToast('⚠️ Nenhum arquivo de Aviso de Mau Tempo salvo na Seção.');
        return;
      }
      const candidatos = avisos.filter(f =>
        /^SN_/i.test(String(f.fileName || '')) ||
        !f.numAviso ||
        ehTextoCorrompidoOuSemExtracao(f.text) ||
        !Array.isArray(f.areasDetectadas) || !f.areasDetectadas.length ||
        !f.tipoAviso ||
        !/^(\d+)_(\d{4})_[A-Z0-9_]+_[A-Z0-9_]+\./.test(String(f.fileName || ''))
      );
      if (!candidatos.length) {
        mostrarToast('✅ Todos os avisos salvos já estão lidos, numerados, com tipo e área identificados!');
        return;
      }

      reanalisandoAvisosEmCurso = true;
      mostrarToast(`🔎 Reanalisando ${candidatos.length} aviso(s) — baixando originais e lendo texto interno...`);
      if (typeof iniciarHudProgressoSMM === 'function') {
        iniciarHudProgressoSMM('ler_corrigir', {
          title: '🔎 Lendo e Corrigindo Avisos',
          step: `Preparando ${candidatos.length} arquivo(s)...`,
          current: 0,
          total: candidatos.length
        });
      }
      let corrigidos = 0;
      let templatesMarcados = 0;
      let aindaSemNum = 0;
      const mapaAntigoParaNovo = new Map();
      const idsModelos = new Set();

      try {
        for (let i = 0; i < candidatos.length; i++) {
          const f = candidatos[i];
          const oldFileName = String(f.fileName || '');
          if (typeof atualizarHudProgressoSMM === 'function') {
            atualizarHudProgressoSMM('ler_corrigir', { current: i + 1, total: candidatos.length, step: f.originalName || oldFileName });
          }
          const oldNumKey = oldFileName.replace(/\.[^.]+$/, '');
          let textoAtual = String(f.text || '');

          // Se o texto salvo estiver corrompido (ÿÿÿ) ou sem extração de PDF, baixa o binário original (Storage ou smm_shared_docs)
          if (ehTextoCorrompidoOuSemExtracao(textoAtual) && (f.storagePath || f.docKey) && cloudSyncCfg?.url && cloudSyncCfg?.anonKey) {
            try {
              const dl = typeof baixarArquivoStorageOuLegadoSMM === 'function'
                ? await baixarArquivoStorageOuLegadoSMM(f.docKey, f.storagePath || '', f.storageProvider || '')
                : null;
              if (dl && dl.bytes && dl.bytes.length) {
                const fakeName = f.originalName || f.fileName || 'aviso.pdf';
                const fakeFile = new File([dl.bytes], fakeName, { type: f.mimeType || dl.mimeType || 'application/octet-stream' });
                const novoTxt = await extrairTextoDeArquivoAnexado(fakeFile);
                if (novoTxt && !ehTextoCorrompidoOuSemExtracao(novoTxt)) {
                  textoAtual = novoTxt;
                  f.text = sanitizarTextoJsonb(novoTxt, Number.MAX_SAFE_INTEGER);
                } else if (
                  dl.bytes.length <= 8 * 1024 * 1024 &&
                  typeof extrairAvisoEscaneadoComGemini === 'function' &&
                  typeof iaGeminiDisponivelSMM === 'function' &&
                  iaGeminiDisponivelSMM()
                ) {
                  // Fallback de Visão Multimodal Gemini (gemini-helium) para PDFs/imagens escaneados sem texto selecionável
                  const aiOcr = await extrairAvisoEscaneadoComGemini(dl.bytes, f.mimeType || dl.mimeType || 'application/pdf', fakeName);
                  if (aiOcr?.ok && aiOcr.json) {
                    const oj = aiOcr.json;
                    const cab = oj.eh_modelo_em_branco
                      ? 'AVISO NR XXX/XX'
                      : `AVISO NR ${oj.numero_aviso || 'S/N'}/${oj.ano_aviso || String(f.refDate || '').slice(0, 4)} ${oj.tipo_fenomeno || ''} AREAS ${(oj.areas_metarea_v || []).join(', ')} ${oj.data_referencia_iso || ''}`;
                    const txtIa = `${cab}\n${oj.texto_transcrito || ''}`.trim();
                    if (txtIa && !ehTextoCorrompidoOuSemExtracao(txtIa)) {
                      textoAtual = txtIa;
                      f.text = sanitizarTextoJsonb(txtIa, Number.MAX_SAFE_INTEGER);
                      if (oj.data_referencia_iso && /^\d{4}-\d{2}-\d{2}$/.test(oj.data_referencia_iso)) {
                        f.refDate = oj.data_referencia_iso;
                      }
                    }
                  }
                }
              }
            } catch (e) {}
          }

          const origRef = f.originalName || f.fileName || 'aviso.pdf';
          const fakeMetaFile = { name: origRef, size: f.size || 0, lastModified: f.uploadedAt ? new Date(f.uploadedAt).getTime() : Date.now() };
          const info = classificarERenomearArquivoInteligente(fakeMetaFile, textoAtual, 'avisos', f.refDate || formatDateISO(new Date()), { modoAcervo: true });

          f.fileName = info.fileName;
          f.refDate = info.refDate || f.refDate;
          f.targetFolder = info.targetFolder || f.targetFolder;
          f.detectedMeta = info.detectedMeta;
          f.numAviso = info.numAviso || '';
          f.tipoAviso = info.tipoAviso || '';
          f.areasDetectadas = info.areasDetectadas || [];
          f.isTemplate = Boolean(info.isTemplate);

          if (f.isTemplate) {
            templatesMarcados++;
            idsModelos.add(oldNumKey.toUpperCase());
          } else if (f.numAviso) {
            corrigidos++;
            mapaAntigoParaNovo.set(oldNumKey.toUpperCase(), {
              numAviso: f.numAviso,
              tipo: f.tipoAviso || 'VENTO FORTE',
              area: (f.areasDetectadas || [])[0] || ''
            });
          } else {
            aindaSemNum++;
            if (ehTextoCorrompidoOuSemExtracao(textoAtual)) idsModelos.add(oldNumKey.toUpperCase());
          }

          // Atualiza o nome do arquivo em smm_shared_docs se mudou
          if (f.docKey && f.fileName !== oldFileName && cloudSyncCfg?.url && cloudSyncCfg?.anonKey) {
            fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(f.docKey)}`, {
              method: 'PATCH',
              headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' }),
              body: JSON.stringify({ file_name: f.fileName })
            }).catch(() => {});
          }
          if (i % 4 === 0 && typeof smmYieldMainThread === 'function') await smmYieldMainThread();
        }

        // Atualiza/limpa auditoriaIncorretos e runs com as informações reais extraídas
        if (Array.isArray(sectionData.auditoriaIncorretos)) {
          sectionData.auditoriaIncorretos = sectionData.auditoriaIncorretos.filter(it => {
            if (it.modulo !== 'AVISOS') return true;
            const k = String(it.numAviso || '').toUpperCase();
            if (idsModelos.has(k)) return false;
            if (mapaAntigoParaNovo.has(k)) {
              const nv = mapaAntigoParaNovo.get(k);
              it.numAviso = nv.numAviso;
              if (nv.tipo && nv.tipo !== 'AVISO') it.tipo = nv.tipo;
              if (nv.area) it.area = nv.area;
              it.auditKey = `AV|${it.periodo}|${normNumAvisoCurto(it.numAviso)}|${normTxtSemAcento(it.area)}`;
            }
            return true;
          });
        }
        if (Array.isArray(sectionData.runs)) {
          sectionData.runs.forEach(run => {
            if (run.tipo !== 'AVISOS' || !Array.isArray(run.rows)) return;
            run.rows = run.rows.filter(rw => {
              const k = String(rw.numAviso || '').toUpperCase();
              if (idsModelos.has(k)) return false;
              if (mapaAntigoParaNovo.has(k)) {
                const nv = mapaAntigoParaNovo.get(k);
                rw.numAviso = nv.numAviso;
                if (nv.tipo && nv.tipo !== 'AVISO') rw.tipo = nv.tipo;
                if (nv.area) rw.area = nv.area;
              }
              return true;
            });
          });
        }

        await salvarDadosSecaoNuvem();
        renderizarArquivosSecao();
        if (typeof renderizarAuditoriaIncorretos === 'function') renderizarAuditoriaIncorretos();
        if (typeof atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') atualizarGraficosEFichasSgqPosComparacaoSMM();
        else if (typeof atualizarBadgeAuditoriaIncorretos === 'function') atualizarBadgeAuditoriaIncorretos();
        mostrarToast(`✅ Reanálise concluída! ${corrigidos} aviso(s) identificados/renomeados com nº, tipo e área • ${templatesMarcados} modelo(s) em branco removidos da Auditoria${aindaSemNum ? ` • ${aindaSemNum} ainda S/N (arquivo imagem/sem texto)` : ''}.`);
      } finally {
        if (typeof finalizarHudProgressoSMM === 'function') finalizarHudProgressoSMM('ler_corrigir');
        reanalisandoAvisosEmCurso = false;
      }
    }

    // -------------------------------------------------------------------------
    // BOTÃO CONTEXTUAL "🔎 Ler e Corrigir" (Avisos, Meteoromarinha & Carta Sinótica)
    // -------------------------------------------------------------------------
    async function lerECorrigirAbaAtivaSecao(categoriaForcada = '') {
      let cat = String(categoriaForcada || '').trim().toLowerCase();
      if (!cat) {
        const activeSecId = document.querySelector('.section-subview.active')?.id || '';
        if (activeSecId === 'secSubAvisos') cat = 'avisos';
        else if (activeSecId === 'secSubMeteoro') cat = 'meteoromarinha';
        else if (activeSecId === 'secSubAuditoria') {
          const mod = document.getElementById('secAuditModuleFilter')?.value || 'AVISOS';
          if (mod === 'AVISOS') cat = 'avisos';
          else if (mod === 'METEOROMARINHA') cat = 'meteoromarinha';
          else {
            mostrarToast('⚠️ Na Auditoria, filtre primeiro por "⚠️ Avisos (IAAMT)" ou "🌊 Meteoromarinha" antes de clicar em Ler e Corrigir.');
            return;
          }
        } else if (activeSecId === 'secSubArquivos') {
          const fCat = document.getElementById('secFilterCat')?.value || 'ALL';
          if (fCat === 'avisos' || fCat === 'meteoromarinha' || fCat === 'carta_sinotica') {
            cat = fCat;
          } else {
            mostrarToast('⚠️ Selecione primeiro a pasta ⚠️ Avisos, 🌊 Meteoromarinha ou 🗺️ Cartas Sinóticas acima antes de clicar em 🔎 Ler e Corrigir.');
            return;
          }
        }
      }

      if (cat === 'avisos') return reanalisarAvisosExistentesSecao();
      if (cat === 'meteoromarinha') return reanalisarMeteoromarinhaExistentesSecao();
      if (cat === 'carta_sinotica') return reanalisarCartasSinoticasExistentesSecao();
      mostrarToast('⚠️ Selecione uma pasta compatível (Avisos, Meteoromarinha ou Cartas Sinóticas) para usar Ler e Corrigir.');
    }

    function extrairMetadadosMeteoromarinhaCompleto(txtRaw, origName = '', refDateFallback = '') {
      const raw = String(txtRaw || '');
      const txtNorm = normTxtSemAcento(raw);
      const nameNorm = normTxtSemAcento(origName);
      const ext = (String(origName || '').split('.').pop() || 'odt').toLowerCase();

      let refDate = String(refDateFallback || formatDateISO(new Date())).slice(0, 10);
      let horaTurno = '12';

      // 1) Nome oficial MYYMMDDHH (ex.: M26122212.odt ou M26122200.doc)
      const mCode = nameNorm.match(/\bM(\d{2})(\d{2})(\d{2})(00|12)?\b/);
      if (mCode) {
        const y = 2000 + parseInt(mCode[1], 10);
        const mo = parseInt(mCode[2], 10);
        const d = parseInt(mCode[3], 10);
        if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
          refDate = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        }
        if (mCode[4]) horaTurno = mCode[4];
      }

      // 2) Texto interno do boletim (ex.: "1200Z - 22/DEZ/2026", "EMITIDO AS 0000Z - 22/12/2026", "22 DEZ 2026")
      const mTurnoTxt = txtNorm.match(/\b(00|12)00\s*Z\b/) || txtNorm.match(/\bRODADA\s*(00|12)Z\b/) || nameNorm.match(/\b(00|12)Z\b/);
      if (mTurnoTxt) horaTurno = mTurnoTxt[1];

      const mNav = txtNorm.match(/\b(\d{2})(00|12)(\d{2})\s*Z\s*[\/\-\s]*\s*(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)\s*[\/\-\s]*\s*(\d{2,4})\b/);
      const mTxtMes = txtNorm.match(/\b(\d{1,2})\s*[\/\-\s]+(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)[A-Z]*\s*[\/\-\s]+(\d{2,4})\b/);
      const mBr = txtNorm.match(/\b(\d{2})\/(\d{2})\/(20\d{2})\b/);
      const mIso = (txtNorm + ' ' + nameNorm).match(/\b(20\d{2})[\-_](\d{2})[\-_](\d{2})\b/);

      if (mNav && typeof MESES_NAVAL_MAP !== 'undefined' && MESES_NAVAL_MAP[mNav[4]] !== undefined) {
        let yy = parseInt(mNav[5], 10); if (yy < 100) yy += 2000;
        const mm = String(MESES_NAVAL_MAP[mNav[4]] + 1).padStart(2, '0');
        refDate = `${yy}-${mm}-${mNav[1]}`;
        horaTurno = mNav[2];
      } else if (mTxtMes && typeof MESES_NAVAL_MAP !== 'undefined' && MESES_NAVAL_MAP[mTxtMes[2]] !== undefined) {
        let yy = parseInt(mTxtMes[3], 10); if (yy < 100) yy += 2000;
        const mm = String(MESES_NAVAL_MAP[mTxtMes[2]] + 1).padStart(2, '0');
        const dd = String(parseInt(mTxtMes[1], 10)).padStart(2, '0');
        if (parseInt(dd, 10) >= 1 && parseInt(dd, 10) <= 31) refDate = `${yy}-${mm}-${dd}`;
      } else if (mBr) {
        refDate = `${mBr[3]}-${mBr[2]}-${mBr[1]}`;
      } else if (mIso) {
        refDate = `${mIso[1]}-${mIso[2]}-${mIso[3]}`;
      }

      const ano = refDate.slice(0, 4);
      const yy2 = ano.slice(-2);
      const mesNum = refDate.slice(5, 7);
      const dd = refDate.slice(8, 10);
      const pastaMes = (typeof PASTAS_MESES_OFICIAIS !== 'undefined' && PASTAS_MESES_OFICIAIS[mesNum]) || `${mesNum}_MES`;
      const tem24 = /24\s*H/.test(txtNorm);
      const tem48 = /48\s*H/.test(txtNorm);
      const prazoTag = (tem24 && tem48) ? ' • 24H/48H' : (tem24 ? ' • 24H' : (tem48 ? ' • 48H' : ''));
      const areas = typeof identificarAreasNoTexto === 'function' ? identificarAreasNoTexto(txtNorm) : [];

      return {
        refDate,
        horaTurno,
        fileName: `M${yy2}${mesNum}${dd}${horaTurno}.${ext}`,
        targetFolder: `validacao_chm/METEOROMARINHA/${ano}/${pastaMes}/`,
        detectedMeta: `Boletim ${dd}/${mesNum}/${ano} • ${horaTurno}Z${prazoTag}${areas.length ? ` • ${areas.length} área(s)` : ''}`,
        areasDetectadas: areas
      };
    }

    function extrairMetadadosCartaSinoticaCompleto(txtRaw, origName = '', refDateFallback = '') {
      const nameRaw = String(origName || '');
      const nameNorm = normTxtSemAcento(nameRaw);
      const txtNorm = normTxtSemAcento(String(txtRaw || ''));
      const comb = `${nameNorm} ${txtNorm}`;
      const ext = (nameRaw.split('.').pop() || 'png').toLowerCase();

      let refDate = String(refDateFallback || formatDateISO(new Date())).slice(0, 10);
      let hora = '';

      // Padrão oficial CHM: C26122500.png (C + YYMMDDHH) ou C26011200 .png ou C.2026.12.22.12 ou CS_20261222_12Z
      const mShortC = nameNorm.match(/(?:^|[\s\\\/_\-])C(\d{2})([01]\d)([0-3]\d)(00|06|12|18)(?:\s*\.|[^\d]|$)/);
      const mDotFull = nameNorm.match(/\bC[._\-]?(20\d{2})[._\-](\d{2})[._\-](\d{2})[._\-]?(00|06|12|18)?Z?\b/);
      const mYmdH = comb.match(/\b(?:CS[_\-]?)?(20\d{2})[._\-]?(\d{2})[._\-]?(\d{2})[._\-T]?(00|06|12|18)?Z?\b/);
      const mBrH = comb.match(/\b(\d{2})[./\-](\d{2})[./\-](20\d{2})(?:[\s_\-T]*(00|06|12|18)Z?)?\b/);

      if (mShortC) {
        const y = `20${mShortC[1]}`;
        const mo = parseInt(mShortC[2], 10);
        const d = parseInt(mShortC[3], 10);
        if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
          refDate = `${y}-${mShortC[2]}-${mShortC[3]}`;
        }
        hora = mShortC[4];
      } else if (mDotFull) {
        const y = mDotFull[1];
        const p2 = parseInt(mDotFull[2], 10);
        const p3 = parseInt(mDotFull[3], 10);
        if (p2 >= 1 && p2 <= 12 && p3 >= 1 && p3 <= 31) {
          refDate = `${y}-${String(p2).padStart(2, '0')}-${String(p3).padStart(2, '0')}`;
        } else if (p3 >= 1 && p3 <= 12 && p2 >= 1 && p2 <= 31) {
          refDate = `${y}-${String(p3).padStart(2, '0')}-${String(p2).padStart(2, '0')}`;
        }
        if (mDotFull[4]) hora = mDotFull[4];
      } else if (mYmdH) {
        const mo = parseInt(mYmdH[2], 10);
        const d = parseInt(mYmdH[3], 10);
        if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
          refDate = `${mYmdH[1]}-${mYmdH[2]}-${mYmdH[3]}`;
        }
        if (mYmdH[4]) hora = mYmdH[4];
      } else if (mBrH) {
        refDate = `${mBrH[3]}-${mBrH[2]}-${mBrH[1]}`;
        if (mBrH[4]) hora = mBrH[4];
      }

      if (!hora) {
        const mH = comb.match(/\b(00|06|12|18)\s*Z\b/) || nameNorm.match(/[._\-](00|06|12|18)(?:\.[A-Z0-9]+)?$/);
        if (mH) hora = mH[1];
      }

      const ano = refDate.slice(0, 4);
      const mesNum = refDate.slice(5, 7);
      const dd = refDate.slice(8, 10);
      const pastaMes = (typeof PASTAS_MESES_OFICIAIS !== 'undefined' && PASTAS_MESES_OFICIAIS[mesNum]) || `${mesNum}_MES`;
      const horaTag = hora ? `${hora}Z` : '';
      const baseClean = nameRaw.replace(/\.[^.]+$/, '').replace(/[^\w\-]/g, '_').slice(0, 26);

      return {
        refDate,
        hora: horaTag,
        fileName: horaTag ? `CS_${ano}${mesNum}${dd}_${horaTag}.${ext}` : `CS_${ano}${mesNum}${dd}_${baseClean}.${ext}`,
        targetFolder: `cartas_sinoticas/${ano}/${pastaMes}/`,
        detectedMeta: `Carta Sinótica ${dd}/${mesNum}/${ano}${horaTag ? ` • ${horaTag}` : ''}`
      };
    }

    async function reanalisarMeteoromarinhaExistentesSecao() {
      if (reanalisandoAvisosEmCurso) {
        mostrarToast('⏳ Leitura e correção já está em andamento — acompanhe na barra de progresso.');
        return;
      }
      const lista = (sectionData?.files || []).filter(f => f.category === 'meteoromarinha');
      if (!lista.length) {
        mostrarToast('⚠️ Nenhum boletim Meteoromarinha salvo na Seção.');
        return;
      }
      reanalisandoAvisosEmCurso = true;
      mostrarToast(`🌊 Lendo e corrigindo ${lista.length} boletim(ns) Meteoromarinha...`);
      if (typeof iniciarHudProgressoSMM === 'function') {
        iniciarHudProgressoSMM('ler_corrigir', {
          title: '🌊 Lendo e Corrigindo Meteoromarinha',
          step: `Analisando ${lista.length} boletim(ns)...`,
          current: 0,
          total: lista.length
        });
      }
      let atualizados = 0;
      try {
        for (let i = 0; i < lista.length; i++) {
          const f = lista[i];
          if (typeof atualizarHudProgressoSMM === 'function') {
            atualizarHudProgressoSMM('ler_corrigir', { current: i + 1, total: lista.length, step: f.originalName || f.fileName });
          }
          let txt = String(f.text || '');
          if (ehTextoCorrompidoOuSemExtracao(txt) && (f.storagePath || f.docKey) && typeof baixarArquivoStorageOuLegadoSMM === 'function') {
            try {
              const dl = await baixarArquivoStorageOuLegadoSMM(f.docKey, f.storagePath || '', f.storageProvider || '');
              if (dl?.bytes?.length) {
                const fakeFile = new File([dl.bytes], f.originalName || f.fileName || 'boletim.odt', { type: f.mimeType || dl.mimeType || 'application/octet-stream' });
                const novoTxt = await extrairTextoDeArquivoAnexado(fakeFile);
                if (novoTxt && !ehTextoCorrompidoOuSemExtracao(novoTxt)) {
                  txt = novoTxt;
                  f.text = sanitizarTextoJsonb(novoTxt, Number.MAX_SAFE_INTEGER);
                }
              }
            } catch (e) {}
          }
          const oldName = f.fileName;
          const oldRef = f.refDate;
          const info = extrairMetadadosMeteoromarinhaCompleto(txt, f.originalName || f.fileName, f.refDate);
          f.fileName = info.fileName;
          f.refDate = info.refDate;
          f.targetFolder = info.targetFolder;
          f.detectedMeta = info.detectedMeta;
          if (info.areasDetectadas?.length) f.areasDetectadas = info.areasDetectadas;
          if (f.fileName !== oldName || f.refDate !== oldRef) atualizados++;
          if (i % 4 === 0 && typeof smmYieldMainThread === 'function') await smmYieldMainThread();
        }
        await salvarDadosSecaoNuvem();
        renderizarArquivosSecao();
        if (typeof atualizarResumoEntradaMeteoro === 'function') atualizarResumoEntradaMeteoro();
        if (typeof registrarAuditLogSMM === 'function') registrarAuditLogSMM('ARQUIVOS', 'LER_CORRIGIR_METEORO', 'Meteoromarinha', `Lidos ${lista.length} boletins (${atualizados} corrigido(s))`);
        mostrarToast(`✅ Meteoromarinha verificado! ${lista.length} boletim(ns) analisado(s) • ${atualizados} nome(s)/data(s) corrigido(s).`);
      } finally {
        if (typeof finalizarHudProgressoSMM === 'function') finalizarHudProgressoSMM('ler_corrigir');
        reanalisandoAvisosEmCurso = false;
      }
    }

    async function reanalisarCartasSinoticasExistentesSecao() {
      if (reanalisandoAvisosEmCurso) {
        mostrarToast('⏳ Leitura e correção já está em andamento — acompanhe na barra de progresso.');
        return;
      }
      const lista = (sectionData?.files || []).filter(f => f.category === 'carta_sinotica');
      if (!lista.length) {
        mostrarToast('⚠️ Nenhuma Carta Sinótica salva na Seção.');
        return;
      }
      reanalisandoAvisosEmCurso = true;
      mostrarToast(`🗺️ Lendo e corrigindo ${lista.length} Carta(s) Sinótica(s)...`);
      if (typeof iniciarHudProgressoSMM === 'function') {
        iniciarHudProgressoSMM('ler_corrigir', {
          title: '🗺️ Padronizando Cartas Sinóticas',
          step: `Verificando ${lista.length} carta(s)...`,
          current: 0,
          total: lista.length
        });
      }
      let atualizados = 0;
      try {
        for (let i = 0; i < lista.length; i++) {
          const f = lista[i];
          if (typeof atualizarHudProgressoSMM === 'function') {
            atualizarHudProgressoSMM('ler_corrigir', { current: i + 1, total: lista.length, step: f.originalName || f.fileName });
          }
          const oldName = f.fileName;
          const oldRef = f.refDate;
          const info = extrairMetadadosCartaSinoticaCompleto(f.text || '', f.originalName || f.fileName, f.refDate);
          f.fileName = info.fileName;
          f.refDate = info.refDate;
          f.targetFolder = info.targetFolder;
          f.detectedMeta = info.detectedMeta;
          if (f.fileName !== oldName || f.refDate !== oldRef) atualizados++;
          if (i % 4 === 0 && typeof smmYieldMainThread === 'function') await smmYieldMainThread();
        }
        await salvarDadosSecaoNuvem();
        renderizarArquivosSecao();
        if (typeof registrarAuditLogSMM === 'function') registrarAuditLogSMM('ARQUIVOS', 'LER_CORRIGIR_CARTAS', 'Cartas Sinóticas', `Analisadas ${lista.length} cartas (${atualizados} corrigida(s))`);
        mostrarToast(`✅ Cartas Sinóticas verificadas! ${lista.length} analisada(s) • ${atualizados} nome(s)/data(s)/hora(s) padronizado(s).`);
      } finally {
        if (typeof finalizarHudProgressoSMM === 'function') finalizarHudProgressoSMM('ler_corrigir');
        reanalisandoAvisosEmCurso = false;
      }
    }
