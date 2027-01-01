// =============================================================================
// MÓDULO 34 (v39.0 — FASE 1):
// 1. PWA INSTALÁVEL (Service Worker + Botão Instalar no Celular/PC)
// 2. SUPABASE STORAGE PRIVADO ('smm-arquivos') + MIGRADOR 1-CLIQUE DO LEGADO
// 3. TRILHA DE AUDITORIA IMUTÁVEL ('smm_audit_log' via RPC smm_log_audit)
// =============================================================================

const SMM_STORAGE_BUCKET = 'smm-arquivos';
let smmPwaDeferredPrompt = null;
let smmStorageBucketReady = null; // null = desconhecido, true/false = testado
let smmStorageBucketFailedAt = 0;
function podeUsarSupabaseStorageSMM() {
  if (smmStorageBucketReady !== false) return true;
  if (smmStorageBucketFailedAt > 0 && (Date.now() - smmStorageBucketFailedAt) > 60000) {
    smmStorageBucketReady = null;
    return true;
  }
  return false;
}
let smmAuditState = {
  loaded: false,
  loading: false,
  auditTableReady: null,
  storageReady: null,
  r2Ready: false,
  r2Count: 0,
  r2Bytes: 0,
  r2PendingCount: 0,
  legacyDocsCount: null,
  storageFilesCount: 0,
  migrating: false,
  migrateAbort: false,
  migrateLog: '',
  coldArchiving: false,
  coldAbort: false,
  coldLog: '',
  coldEligibleCount: 0,
  coldEligibleBytes: 0,
  coldMonthsCutoff: 12,
  rows: [],
  filterModule: 'ALL',
  filterActor: 'ALL',
  search: '',
  showSqlGuide: false
};

const SMM_FASE1_SQL_SNIPPET = `-- FASE 1 (v39.0): Bucket privado smm-arquivos + Tabela imutável smm_audit_log
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('smm-arquivos', 'smm-arquivos', false, 20971520)
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 20971520;

DROP POLICY IF EXISTS "smm_storage_comum_select" ON storage.objects;
DROP POLICY IF EXISTS "smm_storage_comum_insert" ON storage.objects;
DROP POLICY IF EXISTS "smm_storage_comum_update" ON storage.objects;
DROP POLICY IF EXISTS "smm_storage_secao_all_supervisor" ON storage.objects;

CREATE POLICY "smm_storage_comum_select" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'smm-arquivos' AND (storage.foldername(name))[1] = 'comum');

CREATE POLICY "smm_storage_comum_insert" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'smm-arquivos' AND (storage.foldername(name))[1] = 'comum');

CREATE POLICY "smm_storage_comum_update" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'smm-arquivos' AND (storage.foldername(name))[1] = 'comum')
WITH CHECK (bucket_id = 'smm-arquivos' AND (storage.foldername(name))[1] = 'comum');

CREATE POLICY "smm_storage_secao_all_supervisor" ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'smm-arquivos' AND public.smm_is_supervisor())
WITH CHECK (bucket_id = 'smm-arquivos' AND public.smm_is_supervisor());

CREATE TABLE IF NOT EXISTS public.smm_audit_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_uid UUID,
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL DEFAULT 'operador',
  module TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_smm_audit_log_created_at ON public.smm_audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_smm_audit_log_module ON public.smm_audit_log (module);
ALTER TABLE public.smm_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "smm_audit_log_select_supervisor" ON public.smm_audit_log;
CREATE POLICY "smm_audit_log_select_supervisor" ON public.smm_audit_log FOR SELECT TO authenticated
USING (public.smm_is_supervisor());

REVOKE INSERT, UPDATE, DELETE ON public.smm_audit_log FROM anon, authenticated;
GRANT SELECT ON public.smm_audit_log TO authenticated;

CREATE OR REPLACE FUNCTION public.smm_log_audit(
  p_module TEXT, p_action TEXT, p_target TEXT DEFAULT '', p_summary TEXT DEFAULT '', p_details JSONB DEFAULT '{}'::jsonb
) RETURNS BIGINT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid UUID; v_email TEXT; v_role TEXT; v_id BIGINT;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Autenticação obrigatória'; END IF;
  v_email := COALESCE(NULLIF(auth.jwt() ->> 'email', ''), v_uid::text);
  v_role  := CASE WHEN public.smm_is_supervisor() THEN 'supervisor' ELSE 'operador' END;
  INSERT INTO public.smm_audit_log (actor_uid, actor_email, actor_role, module, action, target, summary, details)
  VALUES (v_uid, left(v_email,160), v_role, left(COALESCE(NULLIF(trim(p_module),''),'GERAL'),64),
    left(COALESCE(NULLIF(trim(p_action),''),'EVENTO'),64), left(COALESCE(p_target,''),180),
    left(COALESCE(p_summary,''),500), COALESCE(p_details,'{}'::jsonb))
  RETURNING id INTO v_id;
  RETURN v_id;
END; $$;

REVOKE ALL ON FUNCTION public.smm_log_audit(TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.smm_log_audit(TEXT, TEXT, TEXT, TEXT, JSONB) TO authenticated;`;

const SMM_BLINDAGEM_V39_3_SQL = `-- BLINDAGEM DE SEGURANÇA v39.3 — SEÇÃO CH-12.2 / SMM (CHM)
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE OR REPLACE FUNCTION public.smm_get_portal_config()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((
    SELECT (state_json - 'portalCodeHash')
           || jsonb_build_object('hasCode', coalesce(state_json ->> 'portalCodeHash', '') <> '')
    FROM public.smm_sync_rooms WHERE room_id = 'smm-chm-portal-publico' LIMIT 1
  ), '{}'::jsonb);
$$;

CREATE OR REPLACE FUNCTION public.smm_verify_portal_code(p_code text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_expected_hash text; v_input_hash text;
BEGIN
  SELECT coalesce(state_json ->> 'portalCodeHash', '') INTO v_expected_hash
  FROM public.smm_sync_rooms WHERE room_id = 'smm-chm-portal-publico' LIMIT 1;
  IF coalesce(v_expected_hash, '') = '' THEN RETURN true; END IF;
  v_input_hash := encode(extensions.digest(upper(trim(coalesce(p_code, ''))), 'sha256'), 'hex');
  IF v_input_hash = v_expected_hash THEN RETURN true; END IF;
  PERFORM pg_sleep(0.35);
  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.smm_submit_portal_inbox(p_code_hash text, p_room_id text, p_state_json jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_pub jsonb; v_expected_hash text;
BEGIN
  IF p_room_id IS NULL OR p_room_id NOT LIKE 'smm-inbox-%' THEN RAISE EXCEPTION 'Destino inválido'; END IF;
  IF octet_length(coalesce(p_state_json::text, '')) > 524288 THEN RAISE EXCEPTION 'Payload excede o limite permitido (512 KB)'; END IF;
  SELECT state_json INTO v_pub FROM public.smm_sync_rooms WHERE room_id = 'smm-chm-portal-publico' LIMIT 1;
  v_expected_hash := coalesce(v_pub ->> 'portalCodeHash', '');
  IF v_expected_hash <> '' AND coalesce(p_code_hash, '') <> v_expected_hash THEN
    PERFORM pg_sleep(0.35); RAISE EXCEPTION 'Código da Seção inválido';
  END IF;
  INSERT INTO public.smm_sync_rooms (room_id, state_json, cnpa_json, history_json, updated_by, updated_at)
  VALUES (p_room_id, p_state_json, '{}'::jsonb, '{}'::jsonb, 'rpc_portal_inbox', now())
  ON CONFLICT (room_id) DO NOTHING;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.smm_save_public_sheet(p_room_id text, p_state_json jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cur_status text;
BEGIN
  IF p_room_id IS NULL OR (p_room_id NOT LIKE 'smm-adest-%' AND p_room_id NOT LIKE 'smm-ficha-%') THEN RAISE EXCEPTION 'Token inválido'; END IF;
  IF octet_length(coalesce(p_state_json::text, '')) > 524288 THEN RAISE EXCEPTION 'Payload excede o limite permitido (512 KB)'; END IF;
  SELECT coalesce(state_json ->> 'status', '') INTO v_cur_status FROM public.smm_sync_rooms WHERE room_id = p_room_id LIMIT 1;
  IF upper(coalesce(v_cur_status, '')) IN ('APROVADA', 'REVOGADA') THEN RAISE EXCEPTION 'Este link já foi concluído/encerrado pela Seção CH-12.2'; END IF;
  INSERT INTO public.smm_sync_rooms (room_id, state_json, cnpa_json, history_json, updated_by, updated_at)
  VALUES (p_room_id, p_state_json, '{}'::jsonb, '{}'::jsonb, 'rpc_pub_sheet', now())
  ON CONFLICT (room_id) DO UPDATE SET state_json = EXCLUDED.state_json, updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at;
  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.smm_get_portal_config() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.smm_verify_portal_code(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.smm_submit_portal_inbox(text, text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.smm_save_public_sheet(text, text, jsonb) TO anon, authenticated;`;

function copiarSqlBlindagemV393() {
  copiarTexto(SMM_BLINDAGEM_V39_3_SQL, '📋 SQL Blindagem v39.3 (Portal & Links) copiado! Cole no SQL Editor do Supabase e clique em RUN.');
}

const SMM_SQL_BLINDAGEM_V55_5_P0 = `-- BLINDAGEM CRÍTICA P0 (v55.5) — SEÇÃO CH-12.2 / SMM (CHM)
-- 100% IDEMPOTENTE: Tabelas SQL v50 + RLS + RPC Pesquisa Append-Only + Anti-DoS Upload Público
CREATE TABLE IF NOT EXISTS public.smm_comp_runs (
  run_key text PRIMARY KEY, tipo text NOT NULL, periodo text NOT NULL, origem text DEFAULT 'CONSOLIDADA',
  engine_version text, created_at timestamptz DEFAULT now(), executado_em timestamptz, executado_por text DEFAULT '',
  folder_hash text, ship_count integer DEFAULT 0, row_count integer DEFAULT 0,
  rows_json jsonb NOT NULL DEFAULT '[]'::jsonb, receipt_json jsonb, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.smm_auditoria_items (
  id text PRIMARY KEY, modulo text NOT NULL DEFAULT 'AVISOS', periodo text DEFAULT '', run_id text,
  status_atual text DEFAULT 'INCORRETO', payload_json jsonb NOT NULL DEFAULT '{}'::jsonb, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.smm_files_index (
  doc_key text PRIMARY KEY, file_id text, category text DEFAULT 'outros', ref_date text DEFAULT '', ref_ym text DEFAULT '',
  ref_year text DEFAULT '', file_name text NOT NULL, original_name text DEFAULT '', target_folder text DEFAULT '',
  source_subfolder text DEFAULT '', detected_meta text DEFAULT '', num_aviso text DEFAULT '', tipo_aviso text DEFAULT '',
  areas_detectadas jsonb DEFAULT '[]'::jsonb, is_template boolean DEFAULT false, mime_type text DEFAULT 'application/octet-stream',
  size_bytes bigint DEFAULT 0, content_hash text, storage_provider text DEFAULT 'legacy_db', storage_path text DEFAULT '',
  cloud_saved boolean DEFAULT true, text_preview text DEFAULT '', uploaded_by text DEFAULT '',
  uploaded_at timestamptz DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_smm_comp_runs_periodo ON public.smm_comp_runs (periodo DESC);
CREATE INDEX IF NOT EXISTS idx_smm_auditoria_periodo ON public.smm_auditoria_items (modulo, periodo);
CREATE INDEX IF NOT EXISTS idx_smm_files_index_year ON public.smm_files_index (ref_year, category);
CREATE INDEX IF NOT EXISTS idx_smm_files_index_provider ON public.smm_files_index (storage_provider);
ALTER TABLE public.smm_comp_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.smm_auditoria_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.smm_files_index ENABLE ROW LEVEL SECURITY;
DO $$ DECLARE pol record; BEGIN
  FOR pol IN SELECT schemaname, tablename, policyname FROM pg_policies WHERE schemaname = 'public' AND tablename IN ('smm_comp_runs','smm_auditoria_items','smm_files_index') LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I;', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;
CREATE POLICY "smm_comp_runs_auth_select" ON public.smm_comp_runs FOR SELECT TO authenticated USING (public.smm_is_supervisor());
CREATE POLICY "smm_comp_runs_supervisor_write" ON public.smm_comp_runs FOR ALL TO authenticated USING (public.smm_is_supervisor()) WITH CHECK (public.smm_is_supervisor());
CREATE POLICY "smm_auditoria_items_supervisor_all" ON public.smm_auditoria_items FOR ALL TO authenticated USING (public.smm_is_supervisor()) WITH CHECK (public.smm_is_supervisor());
CREATE POLICY "smm_files_index_auth_select" ON public.smm_files_index FOR SELECT TO authenticated USING (true);
CREATE POLICY "smm_files_index_supervisor_all" ON public.smm_files_index FOR ALL TO authenticated USING (public.smm_is_supervisor()) WITH CHECK (public.smm_is_supervisor());
CREATE OR REPLACE FUNCTION public.smm_submit_survey_response(p_resp_id text, p_state_json jsonb) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_clean jsonb; BEGIN
  IF p_resp_id IS NULL OR p_resp_id !~ '^smm-ficha-pesq-r-[a-z0-9_]{6,64}$' THEN RAISE EXCEPTION 'Identificador de pesquisa inválido'; END IF;
  IF p_state_json IS NULL OR jsonb_typeof(p_state_json) <> 'object' THEN RAISE EXCEPTION 'Payload de pesquisa inválido'; END IF;
  IF octet_length(p_state_json::text) > 65536 THEN RAISE EXCEPTION 'Resposta excede o limite permitido (64 KB)'; END IF;
  v_clean := p_state_json || jsonb_build_object('respId', p_resp_id, 'status', 'APROVADA', 'respondedAt', coalesce(nullif(p_state_json ->> 'respondedAt', ''), to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')));
  INSERT INTO public.smm_sync_rooms (room_id, state_json, cnpa_json, history_json, updated_by, updated_at)
  VALUES (p_resp_id, v_clean, '{}'::jsonb, '{}'::jsonb, 'public_survey_v55_5', now()) ON CONFLICT (room_id) DO NOTHING;
  RETURN true;
END; $$;
CREATE OR REPLACE FUNCTION public.smm_get_public_sheet(p_room_id text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_res jsonb; BEGIN
  IF p_room_id IS NULL OR (p_room_id NOT LIKE 'smm-adest-%' AND p_room_id NOT LIKE 'smm-ficha-%') THEN RAISE EXCEPTION 'Token inválido'; END IF;
  IF (p_room_id = 'smm-ficha-pesq-inbox' OR p_room_id LIKE 'smm-ficha-pesq-r-%') AND NOT public.smm_is_supervisor() THEN RAISE EXCEPTION 'Acesso restrito à Seção CH-12.2'; END IF;
  SELECT state_json INTO v_res FROM public.smm_sync_rooms WHERE room_id = p_room_id LIMIT 1;
  RETURN v_res;
END; $$;
CREATE OR REPLACE FUNCTION public.smm_save_public_sheet(p_room_id text, p_state_json jsonb) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cur jsonb; v_cur_status text; v_cur_resp text; v_is_sup boolean := public.smm_is_supervisor(); v_payload jsonb := p_state_json; BEGIN
  IF p_room_id IS NULL OR (p_room_id NOT LIKE 'smm-adest-%' AND p_room_id NOT LIKE 'smm-ficha-%') THEN RAISE EXCEPTION 'Token inválido'; END IF;
  IF p_state_json IS NULL OR jsonb_typeof(p_state_json) <> 'object' THEN RAISE EXCEPTION 'Payload inválido'; END IF;
  IF octet_length(p_state_json::text) > 262144 THEN RAISE EXCEPTION 'Payload excede o limite permitido (256 KB)'; END IF;
  IF p_room_id IN ('smm-ficha-pesq-cfg', 'smm-ficha-pesq-inbox') AND NOT v_is_sup THEN RAISE EXCEPTION 'Alteração restrita à Seção CH-12.2'; END IF;
  SELECT state_json INTO v_cur FROM public.smm_sync_rooms WHERE room_id = p_room_id LIMIT 1;
  IF v_cur IS NOT NULL AND NOT v_is_sup THEN
    v_cur_status := upper(coalesce(v_cur ->> 'status', '')); v_cur_resp := coalesce(v_cur ->> 'respondedAt', '');
    IF v_cur_status IN ('APROVADA', 'REVOGADA') THEN RAISE EXCEPTION 'Este link já foi concluído/encerrado pela Seção CH-12.2'; END IF;
    IF p_room_id LIKE 'smm-ficha-pesq-%' AND v_cur_resp <> '' THEN RAISE EXCEPTION 'Esta pesquisa de satisfação já foi respondida'; END IF;
  END IF;
  IF p_room_id LIKE 'smm-ficha-pesq-%' AND p_room_id <> 'smm-ficha-pesq-cfg' AND coalesce(v_payload ->> 'respondedAt', '') <> '' THEN v_payload := v_payload || jsonb_build_object('status', 'APROVADA'); END IF;
  INSERT INTO public.smm_sync_rooms (room_id, state_json, cnpa_json, history_json, updated_by, updated_at)
  VALUES (p_room_id, v_payload, '{}'::jsonb, '{}'::jsonb, CASE WHEN v_is_sup THEN 'rpc_pub_sheet_sup' ELSE 'rpc_pub_sheet' END, now())
  ON CONFLICT (room_id) DO UPDATE SET state_json = EXCLUDED.state_json, updated_by = EXCLUDED.updated_by, updated_at = EXCLUDED.updated_at;
  RETURN true;
END; $$;
CREATE OR REPLACE FUNCTION public.smm_upload_public_doc(p_doc_key text, p_file_name text, p_mime_type text, p_data_base64 text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_recent_count integer := 0; v_len integer := octet_length(coalesce(p_data_base64, '')); BEGIN
  IF p_doc_key IS NULL OR p_doc_key !~ '^sec122-(pubdoc|fichadoc)-[A-Za-z0-9_-]{6,120}$' THEN RAISE EXCEPTION 'Chave de documento inválida'; END IF;
  IF v_len <= 0 OR v_len > 3600000 THEN RAISE EXCEPTION 'Anexo inválido ou acima do limite permitido (~2,6 MB)'; END IF;
  SELECT count(*)::integer INTO v_recent_count FROM public.smm_shared_docs WHERE uploaded_by = 'rpc_pub_doc' AND uploaded_at >= (now() - interval '15 minutes');
  IF v_recent_count >= 25 AND NOT public.smm_is_supervisor() THEN PERFORM pg_sleep(0.50); RAISE EXCEPTION 'Limite temporário de envio atingido. Aguarde alguns minutos e tente novamente.'; END IF;
  PERFORM pg_sleep(0.20);
  INSERT INTO public.smm_shared_docs (doc_key, room_id, file_name, mime_type, data_base64, uploaded_by, uploaded_at)
  VALUES (p_doc_key, 'smm-chm-adestramento', left(coalesce(nullif(trim(p_file_name), ''), 'anexo'), 180), left(coalesce(nullif(trim(p_mime_type), ''), 'application/octet-stream'), 120), p_data_base64, 'rpc_pub_doc', now())
  ON CONFLICT (doc_key) DO NOTHING;
  RETURN true;
END; $$;
GRANT EXECUTE ON FUNCTION public.smm_submit_survey_response(text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.smm_get_public_sheet(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.smm_save_public_sheet(text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.smm_upload_public_doc(text, text, text, text) TO anon, authenticated;`;

function copiarSqlBlindagemP0V555() {
  copiarTexto(SMM_SQL_BLINDAGEM_V55_5_P0, '🛡️ SQL Blindagem P0 (v55.5) copiado! Cole no SQL Editor do Supabase e clique em RUN.');
}

// -----------------------------------------------------------------------------
// 1) PWA — SERVICE WORKER & BOTÃO INSTALAR APP
// -----------------------------------------------------------------------------
function iniciarPwaSMM() {
  const isStandalone = window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
        try { reg.update(); } catch (_) {}
      }).catch(() => {});
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    smmPwaDeferredPrompt = e;
    const btn = document.getElementById('btnPwaInstall');
    if (btn && !isStandalone) btn.style.display = 'inline-flex';
  });

  window.addEventListener('appinstalled', () => {
    smmPwaDeferredPrompt = null;
    const btn = document.getElementById('btnPwaInstall');
    if (btn) btn.style.display = 'none';
    mostrarToast('📲 App SMM CH-12.2 instalado com sucesso na tela inicial!');
  });

  // No iPhone/iPad (Safari), mostra o botão se ainda não estiver instalado
  if (isIos && !isStandalone) {
    const btn = document.getElementById('btnPwaInstall');
    if (btn) btn.style.display = 'inline-flex';
  }
}

async function acionarInstalacaoPwaSMM() {
  if (smmPwaDeferredPrompt) {
    try {
      smmPwaDeferredPrompt.prompt();
      const choice = await smmPwaDeferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        mostrarToast('📲 Instalando o App SMM CH-12.2...');
      }
      smmPwaDeferredPrompt = null;
      const btn = document.getElementById('btnPwaInstall');
      if (btn) btn.style.display = 'none';
      return;
    } catch (e) {}
  }
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
  if (isIos) {
    abrirConfirmacao(
      '📲 Instalar App no iPhone / iPad',
      'No Safari do iPhone/iPad:\n\n1. Toque no ícone de Compartilhar (quadrado com seta para cima ⬆️) na barra inferior.\n2. Role e toque em "Adicionar à Tela de Início".\n3. Toque em "Adicionar".\n\nO ícone oficial do Brasão CH-12.2 aparecerá na sua tela inicial como um aplicativo!',
      () => {},
      'Entendi',
      false
    );
  } else {
    mostrarToast('📲 No menu do navegador (⋮), escolha "Instalar aplicativo" ou "Adicionar à tela inicial".');
  }
}

// -----------------------------------------------------------------------------
// 2) SUPABASE STORAGE PRIVADO ('smm-arquivos') + FALLBACK RETROCOMPATÍVEL
// -----------------------------------------------------------------------------
function sanitizarPathStorageSMM(folder, docKey) {
  const safeFolder = String(folder || 'secao').replace(/[^a-z0-9_-]/gi, '') || 'secao';
  const safeKey = String(docKey || ('doc_' + Date.now())).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140);
  return `${safeFolder}/${safeKey}`;
}

function encodeStorageObjectPath(pathStr) {
  return String(pathStr || '').split('/').map(seg => encodeURIComponent(seg)).join('/');
}

async function uploadArquivoStorageOuLegadoSMM(folder, docKey, abOrBytes, fileName, mimeType, roomId, uploadedBy) {
  if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) {
    return { ok: false, storagePath: '', storageMode: 'none', error: 'Supabase não configurado' };
  }
  await renovarTokenSupabaseAuthSePreciso();
  const bytes = abOrBytes instanceof Uint8Array ? abOrBytes : new Uint8Array(abOrBytes);
  const mime = mimeType || 'application/octet-stream';
  const storagePath = sanitizarPathStorageSMM(folder, docKey);

  // 0.1) Se configurado para offload de arquivos grandes para o Google Drive 5 TB
  const driveCfg = typeof obterConfigDriveBridgeSMM === 'function' ? obterConfigDriveBridgeSMM() : null;
  if (
    driveCfg && driveCfg.enabled && (driveCfg.webAppUrl || driveCfg.driveUrlConfigured) &&
    ((driveCfg.useWorkerProxy && smmAuthSession?.access_token) || driveCfg.token) &&
    driveCfg.offloadLargeMb > 0 && bytes.length >= (driveCfg.offloadLargeMb * 1024 * 1024) &&
    typeof enviarArquivoParaGoogleDriveBridgeSMM === 'function'
  ) {
    try {
      const drRes = await enviarArquivoParaGoogleDriveBridgeSMM({
        docKey,
        fileName: fileName || docKey,
        mimeType: mime,
        bytes,
        category: folder,
        refDate: ''
      });
      if (drRes?.ok && drRes.fileId) {
        return {
          ok: true,
          storagePath: `gdrive:${drRes.fileId}`,
          storageMode: 'gdrive',
          driveFileId: drRes.fileId,
          driveWebUrl: drRes.webUrl || ''
        };
      }
    } catch (_) {}
  }

  // 1) Tenta gravar diretamente no Cloudflare R2 Gateway (10 GB grátis, egress zero)
  if (smmAuthSession?.access_token && typeof verificarR2GatewayV50 === 'function') {
    try {
      const r2UpOk = await verificarR2GatewayV50();
      if (r2UpOk) {
        const r2Url = `${SMM_R2_GATEWAY_URL_V50}/objects/${encodeStorageObjectPath(storagePath)}`;
        const fetchR2 = typeof smmFetchComTimeoutIntegral === 'function'
          ? (u, o) => smmFetchComTimeoutIntegral(u, o, 35000)
          : (u, o) => fetch(u, o);
        const rUpR2 = await fetchR2(r2Url, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${smmAuthSession.access_token}`,
            'Content-Type': mime,
            'X-File-Name': encodeURIComponent(String(fileName || docKey).slice(0, 180)),
            'X-Uploaded-By': encodeURIComponent(String(uploadedBy || smmAuthSession?.email || 'SMM').slice(0, 120))
          },
          body: bytes
        });
        if (rUpR2.ok) {
          return { ok: true, storagePath, storageMode: 'r2' };
        }
      }
    } catch (_) {}
  }

  // 2) Tenta gravar diretamente no Supabase Storage privado (evita Base64 no Postgres)
  if (smmAuthSession?.access_token && podeUsarSupabaseStorageSMM()) {
    try {
      const storageUrl = `${cloudSyncCfg.url.replace(/\/+$/, '')}/storage/v1/object/${SMM_STORAGE_BUCKET}/${encodeStorageObjectPath(storagePath)}`;
      const storageHdrs = { 'Content-Type': mime, 'x-upsert': 'true' };
      const rUp = typeof fetchSupabaseComAuthRetrySMM === 'function'
        ? await fetchSupabaseComAuthRetrySMM(storageUrl, { method: 'POST', body: bytes }, storageHdrs)
        : await fetch(storageUrl, {
          method: 'POST',
          headers: {
            'apikey': cloudSyncCfg.anonKey,
            'Authorization': `Bearer ${smmAuthSession.access_token}`,
            ...storageHdrs
          },
          body: bytes
        });
      if (rUp.ok) {
        smmStorageBucketReady = true;
        smmStorageBucketFailedAt = 0;
        return { ok: true, storagePath, storageMode: 'storage' };
      }
      if (rUp.status === 400 || rUp.status === 404) {
        const errTxt = await rUp.text().catch(() => '');
        if (/bucket\s+not\s+found/i.test(errTxt)) {
          smmStorageBucketReady = false;
          smmStorageBucketFailedAt = Date.now();
        }
      }
    } catch (e) {}
  }

  // 2) Fallback transparente para smm_shared_docs (garante zero quebra antes do SQL ser executado)
  try {
    const b64 = arrayBufferParaBase64(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const docUrl = `${cloudSyncCfg.url}/rest/v1/smm_shared_docs?on_conflict=doc_key`;
    const docHdrs = { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' };
    const docBody = JSON.stringify({
      doc_key: docKey,
      room_id: roomId || SECTION_ROOM_ID,
      file_name: fileName || docKey,
      mime_type: mime,
      data_base64: b64,
      uploaded_by: uploadedBy || smmAuthSession?.email || 'SMM',
      uploaded_at: new Date().toISOString()
    });
    const rDoc = typeof fetchSupabaseComAuthRetrySMM === 'function'
      ? await fetchSupabaseComAuthRetrySMM(docUrl, { method: 'POST', body: docBody }, docHdrs)
      : await fetch(docUrl, { method: 'POST', headers: montarHeadersSupabase(cloudSyncCfg.anonKey, docHdrs), body: docBody });
    return {
      ok: rDoc.ok,
      storagePath: '',
      storageMode: 'legacy_db',
      error: rDoc.ok ? '' : `HTTP ${rDoc.status}`
    };
  } catch (e) {
    return { ok: false, storagePath: '', storageMode: 'none', error: String(e?.message || e) };
  }
}

async function baixarArquivoStorageOuLegadoSMM(docKey, storagePath = '', storageProvider = '', opts = {}) {
  const _hasTimer = typeof setTimeout === 'function' && typeof clearTimeout === 'function';
  const _lerRespTimeoutLocal = async (resp, mode = 'arrayBuffer', ms = 15000, sig = null) => {
    if (!resp || typeof resp[mode] !== 'function') return null;
    if (sig?.aborted) {
      const ae = new Error('SMM_STORAGE_ABORTED');
      ae.name = 'AbortError';
      throw ae;
    }
    let tm = null;
    let onAb = null;
    try {
      const ps = [resp[mode]()];
      if (ms > 0 && _hasTimer) {
        ps.push(new Promise((_, reject) => {
          tm = setTimeout(() => {
            const te = new Error('SMM_STORAGE_BODY_TIMEOUT');
            te.name = 'AbortError';
            reject(te);
          }, ms);
          if (typeof tm.unref === 'function') tm.unref();
        }));
      }
      if (sig && typeof sig.addEventListener === 'function') {
        ps.push(new Promise((_, reject) => {
          onAb = () => {
            const ae = new Error('SMM_STORAGE_ABORTED');
            ae.name = 'AbortError';
            reject(ae);
          };
          sig.addEventListener('abort', onAb, { once: true });
        }));
      }
      return ps.length === 1 ? await ps[0] : await Promise.race(ps);
    } finally {
      if (tm && _hasTimer) clearTimeout(tm);
      if (sig && onAb && typeof sig.removeEventListener === 'function') {
        sig.removeEventListener('abort', onAb);
      }
    }
  };
  const _fetchSinalTimeoutLocal = async (url, init = {}, ms = 15000, sig = null) => {
    if (sig?.aborted) {
      const ae = new Error('SMM_STORAGE_ABORTED');
      ae.name = 'AbortError';
      throw ae;
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let onAb = null;
    if (ctrl && sig && typeof sig.addEventListener === 'function') {
      onAb = () => { try { ctrl.abort(sig.reason || new Error('SMM_STORAGE_ABORTED')); } catch (_) {} };
      sig.addEventListener('abort', onAb, { once: true });
    }
    const tm = (ctrl && _hasTimer) ? setTimeout(() => {
      try { ctrl.abort(new Error('SMM_STORAGE_TIMEOUT')); } catch (_) {}
    }, ms) : null;
    if (tm && typeof tm.unref === 'function') tm.unref();
    try {
      const fOpts = { ...(init || {}) };
      if (ctrl) fOpts.signal = ctrl.signal;
      return await fetch(url, fOpts);
    } finally {
      if (tm && _hasTimer) clearTimeout(tm);
      if (sig && onAb && typeof sig.removeEventListener === 'function') {
        sig.removeEventListener('abort', onAb);
      }
    }
  };

  const extSignal = opts?.signal || (typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null);
  const timeoutMs = Math.max(2000, Number(opts?.timeoutMs || 15000));
  if (extSignal?.aborted) return null;
  if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return null;
  await renovarTokenSupabaseAuthSePreciso();
  if (extSignal?.aborted) return null;

  // Resolve storageProvider e metadados pelo índice em memória se disponíveis
  let effectiveProvider = String(storageProvider || '').trim();
  let foundFileName = '';
  if (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.files)) {
    const found = sectionData.files.find(x => x && ((docKey && x.docKey === docKey) || (storagePath && x.storagePath === storagePath)));
    if (found) {
      if (!effectiveProvider && found.storageProvider) effectiveProvider = String(found.storageProvider).trim();
      if (found.fileName) foundFileName = String(found.fileName).trim();
    }
  }

  const cleanGivenPath = String(storagePath || '').replace(/^r2:/, '').replace(/^gdrive:/, '').trim();
  const fallbackSecPath = docKey ? sanitizarPathStorageSMM('secao', docKey) : '';
  const candidatePaths = Array.from(new Set([cleanGivenPath, fallbackSecPath].filter(Boolean)));
  const diag = { docKey: docKey || '', storagePath: storagePath || '', provider: effectiveProvider || 'auto', tries: [] };
  const recordDiag = (step, status) => { diag.tries.push({ step, status }); };

  const tryGdrive = async () => {
    if (extSignal?.aborted) return null;
    if (!(effectiveProvider === 'gdrive' || String(storagePath || '').startsWith('gdrive:'))) return null;
    const fid = String(storagePath || '').replace(/^gdrive:/, '').trim();
    if (!fid || typeof baixarArquivoDoGoogleDriveBridgeSMM !== 'function') {
      recordDiag('gdrive', 'indisponível');
      return null;
    }
    try {
      const gdRes = await baixarArquivoDoGoogleDriveBridgeSMM(fid);
      if (gdRes && gdRes.bytes) {
        recordDiag('gdrive', '200 OK');
        return gdRes;
      }
      recordDiag('gdrive', 'vazio');
    } catch (e) {
      recordDiag('gdrive', String(e?.message || 'erro'));
    }
    return null;
  };

  const tryR2 = async () => {
    if (extSignal?.aborted) return null;
    const r2UrlBase = typeof SMM_R2_GATEWAY_URL_V50 === 'string' ? SMM_R2_GATEWAY_URL_V50 : '';
    if (!r2UrlBase || !candidatePaths.length || !smmAuthSession?.access_token) {
      recordDiag('r2', !smmAuthSession?.access_token ? 'sem sessão' : 'sem path');
      return null;
    }
    for (const p of candidatePaths) {
      if (extSignal?.aborted) break;
      try {
        const dlR2 = await _fetchSinalTimeoutLocal(
          `${r2UrlBase}/objects/${encodeStorageObjectPath(p)}`,
          { headers: { 'Authorization': `Bearer ${smmAuthSession.access_token}` } },
          timeoutMs,
          extSignal
        );
        if (dlR2 && dlR2.ok) {
          const ab = await _lerRespTimeoutLocal(dlR2, 'arrayBuffer', timeoutMs, extSignal);
          if (!ab) continue;
          recordDiag(`r2:${p}`, '200 OK');
          return {
            bytes: new Uint8Array(ab),
            mimeType: dlR2.headers?.get?.('content-type') || 'application/octet-stream',
            fileName: foundFileName || p.split('/').pop() || docKey,
            source: 'r2'
          };
        }
        recordDiag(`r2:${p}`, `HTTP ${dlR2?.status || 0}`);
      } catch (e) {
        if (extSignal?.aborted) { recordDiag(`r2:${p}`, 'cancelado'); break; }
        recordDiag(`r2:${p}`, e?.name === 'AbortError' ? 'timeout' : 'erro rede/CORS');
      }
    }
    return null;
  };

  const trySupaStorage = async () => {
    if (extSignal?.aborted) return null;
    if (!candidatePaths.length || !podeUsarSupabaseStorageSMM() || !smmAuthSession?.access_token) {
      recordDiag('storage', !podeUsarSupabaseStorageSMM() ? 'bucket ausente' : (!smmAuthSession?.access_token ? 'sem sessão' : 'sem path'));
      return null;
    }
    for (const p of candidatePaths) {
      if (extSignal?.aborted) break;
      try {
        const dlUrl = `${cloudSyncCfg.url.replace(/\/+$/, '')}/storage/v1/object/authenticated/${SMM_STORAGE_BUCKET}/${encodeStorageObjectPath(p)}`;
        const r = typeof fetchSupabaseComAuthRetrySMM === 'function'
          ? await fetchSupabaseComAuthRetrySMM(dlUrl, { signal: extSignal, timeoutMs }, {})
          : await _fetchSinalTimeoutLocal(dlUrl, {
            headers: {
              'apikey': cloudSyncCfg.anonKey,
              'Authorization': `Bearer ${smmAuthSession.access_token}`
            }
          }, timeoutMs, extSignal);
        if (r && r.ok) {
          smmStorageBucketReady = true;
          smmStorageBucketFailedAt = 0;
          const ab = await _lerRespTimeoutLocal(r, 'arrayBuffer', timeoutMs, extSignal);
          if (!ab) continue;
          recordDiag(`storage:${p}`, '200 OK');
          return {
            bytes: new Uint8Array(ab),
            mimeType: r.headers?.get?.('content-type') || 'application/octet-stream',
            fileName: foundFileName || p.split('/').pop() || docKey,
            source: 'storage'
          };
        }
        recordDiag(`storage:${p}`, `HTTP ${r?.status || 0}`);
        if (r && (r.status === 400 || r.status === 404)) {
          const errTxt = await _lerRespTimeoutLocal(r, 'text', 4000, extSignal).catch(() => '');
          if (/bucket\s+not\s+found/i.test(errTxt || '')) {
            smmStorageBucketReady = false;
            smmStorageBucketFailedAt = Date.now();
            break;
          }
        }
      } catch (e) {
        if (extSignal?.aborted) { recordDiag(`storage:${p}`, 'cancelado'); break; }
        recordDiag(`storage:${p}`, e?.name === 'AbortError' ? 'timeout' : 'erro rede');
      }
    }
    return null;
  };

  const tryLegacyDb = async () => {
    if (extSignal?.aborted) return null;
    const queries = [];
    if (docKey) {
      queries.push({
        lbl: 'legacy_doc_key',
        url: `${cloudSyncCfg.url}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(docKey)}&select=file_name,mime_type,data_base64`
      });
    }
    if (foundFileName) {
      const rid = typeof SECTION_ROOM_ID === 'string' ? SECTION_ROOM_ID : 'smm-chm-secao-comparacoes';
      queries.push({
        lbl: 'legacy_file_name',
        url: `${cloudSyncCfg.url}/rest/v1/smm_shared_docs?room_id=eq.${encodeURIComponent(rid)}&file_name=eq.${encodeURIComponent(foundFileName)}&select=file_name,mime_type,data_base64&order=uploaded_at.desc&limit=1`
      });
    }
    for (const q of queries) {
      if (extSignal?.aborted) break;
      try {
        const r = typeof fetchSupabaseComAuthRetrySMM === 'function'
          ? await fetchSupabaseComAuthRetrySMM(q.url, { signal: extSignal, timeoutMs }, { 'Accept': 'application/json' })
          : await _fetchSinalTimeoutLocal(q.url, { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) }, timeoutMs, extSignal);
        if (r && r.ok) {
          const rows = await _lerRespTimeoutLocal(r, 'json', timeoutMs, extSignal);
          const b64 = rows?.[0]?.data_base64;
          if (b64) {
            const bin = atob(b64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            recordDiag(q.lbl, '200 OK');
            return {
              bytes,
              mimeType: rows[0].mime_type || 'application/octet-stream',
              fileName: rows[0].file_name || foundFileName || docKey,
              source: 'legacy_db'
            };
          }
          recordDiag(q.lbl, 'vazio (sem registro)');
        } else {
          recordDiag(q.lbl, `HTTP ${r?.status || 0}`);
        }
      } catch (e) {
        if (extSignal?.aborted) { recordDiag(q.lbl, 'cancelado'); break; }
        recordDiag(q.lbl, e?.name === 'AbortError' ? 'timeout' : 'erro rede');
      }
    }
    return null;
  };

  // Cascata adaptativa: respeita o provedor provável primeiro, mas sempre tenta todos os restantes se falhar!
  const runners = effectiveProvider === 'gdrive' || String(storagePath || '').startsWith('gdrive:')
    ? [tryGdrive, tryR2, trySupaStorage, tryLegacyDb]
    : (effectiveProvider === 'storage' || effectiveProvider === 'supabase_storage')
      ? [trySupaStorage, tryR2, tryLegacyDb]
      : (effectiveProvider === 'legacy_db')
        ? [tryLegacyDb, tryR2, trySupaStorage]
        : [tryR2, trySupaStorage, tryLegacyDb];

  try {
    for (const fn of runners) {
      if (extSignal?.aborted) break;
      const hit = await fn();
      if (hit && hit.bytes) {
        globalThis.__smmLastDownloadDiag = diag;
        return hit;
      }
    }
  } finally {
    globalThis.__smmLastDownloadDiag = diag;
  }
  return null;
}

async function excluirArquivoStorageOuLegadoSMM(docKey, storagePath = '', storageProvider = '') {
  if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
  await renovarTokenSupabaseAuthSePreciso();
  const r2UrlBase = typeof SMM_R2_GATEWAY_URL_V50 === 'string' ? SMM_R2_GATEWAY_URL_V50 : '';
  if (r2UrlBase && storagePath && smmAuthSession?.access_token && (storageProvider === 'r2' || storageProvider === '' || String(storagePath).startsWith('r2:'))) {
    const cleanR2Path = String(storagePath).replace(/^r2:/, '');
    const r2Ok = typeof verificarR2GatewayV50 === 'function' ? await verificarR2GatewayV50() : false;
    if (r2Ok || storageProvider === 'r2') {
      fetch(`${r2UrlBase}/objects/${encodeStorageObjectPath(cleanR2Path)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${smmAuthSession.access_token}` }
      }).catch(() => {});
    }
  }
  if (storagePath && smmAuthSession?.access_token) {
    fetch(`${cloudSyncCfg.url.replace(/\/+$/, '')}/storage/v1/object/${SMM_STORAGE_BUCKET}`, {
      method: 'DELETE',
      headers: {
        'apikey': cloudSyncCfg.anonKey,
        'Authorization': `Bearer ${smmAuthSession.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ prefixes: [storagePath] })
    }).catch(() => {});
  }
  if (docKey) {
    fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(docKey)}`, {
      method: 'DELETE',
      headers: montarHeadersSupabase(cloudSyncCfg.anonKey)
    }).catch(() => {});
  }
}

// -----------------------------------------------------------------------------
// 3) TRILHA DE AUDITORIA IMUTÁVEL (smm_audit_log)
// -----------------------------------------------------------------------------
function registrarAuditLogSMM(moduleName, actionName, target = '', summary = '', details = {}) {
  if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey || !smmAuthSession?.access_token) return;
  try {
    chamarRpcSupabase('smm_log_audit', {
      p_module: String(moduleName || 'GERAL').slice(0, 64),
      p_action: String(actionName || 'EVENTO').slice(0, 64),
      p_target: String(target || '').slice(0, 180),
      p_summary: String(summary || '').slice(0, 500),
      p_details: (details && typeof details === 'object') ? details : {}
    }).catch(() => {});
  } catch (e) {}
}

function instalarHooksAuditLogSMM() {
  const wrap = (fnName, onCall) => {
    const orig = window[fnName];
    if (typeof orig !== 'function' || orig.__smmAuditWrapped) return;
    const wrapped = function (...args) {
      try { onCall(args); } catch (e) {}
      return orig.apply(this, args);
    };
    wrapped.__smmAuditWrapped = true;
    window[fnName] = wrapped;
  };

  wrap('abrirWorkspaceSecao', (args) => {
    if (!args?.[0]) registrarAuditLogSMM('SECAO', 'ACESSO_AREA_EXCLUSIVA', 'Área Exclusiva CH-12.2', 'Supervisor acessou a Área Exclusiva da Seção');
  });
  wrap('salvarBpmeModal', () => {
    const nome = document.getElementById('bpmeName')?.value || '';
    registrarAuditLogSMM('BPME', 'SALVAR', nome, `Salvou BPME ${nome}`);
  });
  wrap('excluirBpme', (args) => {
    registrarAuditLogSMM('BPME', 'EXCLUIR', String(args?.[0] || ''), `Excluiu BPME id=${args?.[0] || ''}`);
  });
  wrap('criarNovoUsuarioSistema', () => {
    const em = document.getElementById('secUsrNewEmail')?.value || '';
    const rl = document.getElementById('secUsrNewRole')?.value || 'operador';
    if (em) registrarAuditLogSMM('USUARIOS', 'CRIAR', em, `Criou conta ${em} (${rl})`);
  });
  wrap('alternarPerfilUsuarioSistema', (args) => {
    registrarAuditLogSMM('USUARIOS', 'SOLICITAR_PERFIL', String(args?.[1] || ''), `Alteração de perfil para ${args?.[2] || ''}`);
  });
  wrap('salvarNovaSenhaUsuarioSistema', () => {
    const em = document.getElementById('secUsrPwdTargetEmail')?.value || '';
    if (em) registrarAuditLogSMM('USUARIOS', 'REDEFINIR_SENHA', em, `Redefiniu senha da conta ${em}`);
  });
  wrap('excluirUsuarioSistema', (args) => {
    registrarAuditLogSMM('USUARIOS', 'SOLICITAR_EXCLUSAO', String(args?.[1] || ''), `Solicitou exclusão do usuário ${args?.[1] || ''}`);
  });
  wrap('aplicarRevisaoAuditoriaIncorreto', (args) => {
    registrarAuditLogSMM('AUDITORIA_SGQ', 'APLICAR_REVISAO', String(args?.[0] || ''), `Aplicou revisão técnica na Auditoria (${auditReviewerSession?.nome || ''})`);
  });
  wrap('reanalisarAvisosExistentesSecao', () => {
    registrarAuditLogSMM('ARQUIVOS', 'REANALISAR_AVISOS_SN', 'Avisos S/N', 'Iniciou reanálise de textos internos dos Avisos S/N');
  });
  wrap('salvarPessoaAdest', () => {
    const g = document.getElementById('adestPersonNomeGuerra')?.value || '';
    registrarAuditLogSMM('EFETIVO', 'SALVAR_MILITAR', g, `Salvou cadastro de militar (${g})`);
  });
  wrap('salvarFichaSecaoModal', () => {
    registrarAuditLogSMM('SECAO_CH122', 'SALVAR_FICHA', String(secFichaCurrentPersonId || ''), 'Atualizou ficha individual na Seção CH-12.2');
  });
}

// -----------------------------------------------------------------------------
// 4) PAINEL UNIFICADO: AUDIT LOG IMUTÁVEL & MIGRAÇÃO PARA SUPABASE STORAGE
// -----------------------------------------------------------------------------
function extrairTotalContentRangeSMM(headerVal) {
  const m = String(headerVal || '').match(/\/(\d+)$/);
  return m ? Number(m[1]) : null;
}

async function contarObjetosBucketPaginadoSMM(baseUrl) {
  const prefixes = ['secao', 'comum', 'adest'];
  let ready = false;
  let total = 0;
  for (let p = 0; p < prefixes.length; p++) {
    const prefix = prefixes[p];
    let offset = 0;
    while (offset < 20000) {
      const rSt = await fetch(`${baseUrl}/storage/v1/object/list/${SMM_STORAGE_BUCKET}`, {
        method: 'POST',
        headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ prefix, limit: 500, offset })
      });
      if (!rSt.ok) {
        if (prefix === 'secao') return { ready: false, count: 0 };
        break;
      }
      if (prefix === 'secao') ready = true;
      const list = await rSt.json();
      if (!Array.isArray(list) || !list.length) break;
      total += list.filter(x => x && x.name && !x.name.endsWith('.emptyFolderPlaceholder')).length;
      if (list.length < 500) break;
      offset += 500;
    }
  }
  return { ready, count: total };
}

function abrirPainelAuditLogStorage() {
  if (!document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
    abrirWorkspaceSecao();
  }
  trocarSubAbaSecao('tarefas');
  trocarSubPainelTarefas('audit');
}

async function abrirPainelAuditStorageConteudo() {
  renderizarPainelAuditStorage();
  await carregarDiagnosticoAuditStorage(false);
}

async function carregarDiagnosticoAuditStorage(showToastFeedback = false) {
  if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
  await renovarTokenSupabaseAuthSePreciso();
  smmAuditState.loading = true;
  renderizarPainelAuditStorage();

  const baseUrl = cloudSyncCfg.url.replace(/\/+$/, '');
  const hdrs = montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' });

  // 1) Testar tabela smm_audit_log
  try {
    const rLog = await fetch(`${baseUrl}/rest/v1/smm_audit_log?select=id,created_at,actor_email,actor_role,module,action,target,summary&order=created_at.desc&limit=200`, { headers: hdrs });
    if (rLog.ok) {
      smmAuditState.auditTableReady = true;
      smmAuditState.rows = await rLog.json();
    } else {
      smmAuditState.auditTableReady = false;
      smmAuditState.rows = [];
    }
  } catch (e) {
    smmAuditState.auditTableReady = false;
  }

  // 2) Testar Cloudflare R2 Gateway + bucket privado Supabase Storage
  let r2Online = false;
  if (typeof verificarR2GatewayV50 === 'function') {
    try {
      r2Online = await verificarR2GatewayV50(true);
    } catch (_) { r2Online = false; }
  }
  smmAuditState.r2Ready = Boolean(r2Online);
  smmAuditState.r2Count = 0;
  smmAuditState.r2Bytes = 0;
  smmAuditState.r2PendingCount = 0;

  if (r2Online && smmAuthSession?.access_token && typeof SMM_R2_GATEWAY_URL_V50 === 'string') {
    try {
      const rStats = await fetch(`${SMM_R2_GATEWAY_URL_V50}/stats`, {
        headers: { Authorization: `Bearer ${smmAuthSession.access_token}` }
      });
      if (rStats.ok) {
        const sj = await rStats.json().catch(() => ({}));
        smmAuditState.r2Count = Number(sj?.totalCount ?? sj?.sampleCount ?? 0) || 0;
        smmAuditState.r2Bytes = Number(sj?.totalBytes ?? sj?.sampleBytes ?? 0) || 0;
      }
    } catch (_) {}
  }

  try {
    const rPend = await fetch(`${baseUrl}/rest/v1/smm_files_index?storage_provider=neq.r2&select=doc_key&limit=1`, {
      headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
        'Accept': 'application/json',
        'Prefer': 'count=exact'
      })
    });
    if (rPend.ok) {
      const exactPend = extrairTotalContentRangeSMM(rPend.headers?.get?.('content-range'));
      if (exactPend !== null) smmAuditState.r2PendingCount = exactPend;
    }
  } catch (_) {}

  try {
    const stInfo = await contarObjetosBucketPaginadoSMM(baseUrl);
    smmAuditState.storageReady = Boolean(r2Online || stInfo.ready);
    smmStorageBucketReady = stInfo.ready;
    smmAuditState.storageFilesCount = stInfo.count;
  } catch (e) {
    smmAuditState.storageReady = Boolean(r2Online);
  }

  // 3) Contar arquivos reais no legado smm_shared_docs via Content-Range (sem teto de 1000)
  try {
    const rLeg = await fetch(`${baseUrl}/rest/v1/smm_shared_docs?select=doc_key&limit=1`, {
      headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
        'Accept': 'application/json',
        'Prefer': 'count=exact'
      })
    });
    if (rLeg.ok) {
      const exactTotal = extrairTotalContentRangeSMM(rLeg.headers?.get?.('content-range'));
      if (exactTotal !== null) {
        smmAuditState.legacyDocsCount = exactTotal;
      } else {
        const rowsLeg = await rLeg.json();
        smmAuditState.legacyDocsCount = Array.isArray(rowsLeg) ? rowsLeg.length : 0;
      }
    }
  } catch (e) {}

  smmAuditState.indexInfo = typeof estimarTamanhoIndiceSecaoMB === 'function'
    ? estimarTamanhoIndiceSecaoMB()
    : { bytes: 0, mb: 0, totalFiles: 0, deferredCount: 0, compactableCount: 0 };

  smmAuditState.loading = false;
  smmAuditState.loaded = true;
  if (showToastFeedback) {
    if (smmAuditState.r2Ready) {
      const mbR2 = (smmAuditState.r2Bytes / 1048576).toFixed(1);
      mostrarToast(`☁️ Cloudflare R2 ativo (${smmAuditState.r2Count} arq. / ${mbR2} MB de 10 GB) • Pendentes: ${smmAuditState.r2PendingCount}`);
    } else if (smmAuditState.storageReady && smmAuditState.auditTableReady) {
      mostrarToast(`✅ Storage ativo (${smmAuditState.storageFilesCount} arq.) e Audit Log ativo (${smmAuditState.rows.length} registros)!`);
    } else {
      mostrarToast('⚠️ Rode o SQL da Fase 1 no Supabase para ativar o Storage privado e o Audit Log.');
    }
  }
  renderizarPainelAuditStorage();
}

function copiarSqlFase1Supabase() {
  copiarTexto(SMM_FASE1_SQL_SNIPPET, '📋 SQL da Fase 1 (Storage + Audit Log) copiado! Cole no SQL Editor do Supabase e clique em RUN.');
}

function pausarMigracaoR2SMM() {
  if (!smmAuditState.migrating) return;
  smmAuditState.migrateAbort = true;
  smmAuditState.migrateLog = '⏸️ Solicitada pausa segura... aguardando lote atual concluir.';
  renderizarPainelAuditStorage();
}

function listarArquivosElegiveisArquivamentoFrioSMM(filesArr, mesesLimite = 12, refNow = new Date()) {
  const list = Array.isArray(filesArr) ? filesArr : [];
  const months = Math.max(1, Number(mesesLimite || 12));
  const baseDate = refNow instanceof Date && !isNaN(refNow.getTime()) ? new Date(refNow.getTime()) : new Date();
  baseDate.setUTCMonth(baseDate.getUTCMonth() - months);
  const cutoffIso = baseDate.toISOString().slice(0, 10);

  return list.filter(f => {
    if (!f || typeof f !== 'object') return false;
    const sp = String(f.storagePath || '').trim();
    const prov = String(f.storageProvider || '').trim().toLowerCase();
    if (prov === 'gdrive' || sp.startsWith('gdrive:')) return false;
    if (prov === 'legacy_db' || prov === 'local') return false;
    const inR2 = prov === 'r2' || (f.cloudSaved !== false && Boolean(sp));
    if (!inR2) return false;
    const rd = String(f.refDate || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rd)) return false;
    return rd < cutoffIso;
  });
}

function pausarArquivamentoFrioSMM() {
  if (!smmAuditState.coldArchiving) return;
  smmAuditState.coldAbort = true;
  smmAuditState.coldLog = '⏸️ Pausa solicitada para o Arquivamento Frio... aguardando arquivo atual concluir.';
  renderizarPainelAuditStorage();
}

async function arquivarFrioR2ParaDriveSMM(mesesLimite = 12) {
  if (smmAuditState.coldArchiving || smmAuditState.migrating) {
    mostrarToast('⏳ Já existe uma operação de armazenamento em andamento.');
    return;
  }
  if (!smmAuthSession?.access_token || !smmAuthSession?.isSupervisor) {
    mostrarToast('🔒 Somente Supervisores autenticados podem executar o Arquivamento Frio.');
    return;
  }
  let caps = null;
  if (typeof obterCapabilitiesR2GatewayV55 === 'function') {
    caps = await obterCapabilitiesR2GatewayV55(true).catch(() => null);
  }
  const dCfg = typeof obterConfigDriveBridgeSMM === 'function' ? obterConfigDriveBridgeSMM() : null;
  const driveOk = Boolean(dCfg && (dCfg.webAppUrl || caps?.driveUrlConfigured) && (caps?.driveProxyConfigured || dCfg.token));
  if (!driveOk || typeof enviarArquivoParaGoogleDriveBridgeSMM !== 'function') {
    mostrarToast('⚠️ Configure e teste a Ponte Google Drive (5 TB) nas Configurações antes de arquivar.');
    return;
  }
  const eligible = listarArquivosElegiveisArquivamentoFrioSMM(sectionData?.files, mesesLimite);
  if (!eligible.length) {
    mostrarToast(`ℹ️ Nenhum arquivo no R2 com mais de ${mesesLimite} mês(es) para arquivamento frio.`);
    return;
  }
  const totalMb = (eligible.reduce((s, f) => s + Number(f?.size || 0), 0) / 1048576).toFixed(2);
  abrirConfirmacao(
    '🧊 Arquivamento Frio: Cloudflare R2 → Google Drive (5 TB)',
    `Serão movidos até ${eligible.length} arquivo(s) antigo(s) (> ${mesesLimite} meses • ~${totalMb} MB) do Cloudflare R2 para o seu Google Drive de 5 TB.\n\nSegurança anti-perda em 3 etapas:\n1. Baixa do R2 e envia para SMM_CH122_ACERVO no Drive;\n2. Atualiza e confirma o novo ponteiro (gdrive:) no Supabase;\n3. Somente após confirmação grava DELETE no R2.\n\nDeseja iniciar agora?`,
    () => executarArquivamentoFrioR2ParaDriveSMM(mesesLimite),
    '🧊 Iniciar Arquivamento Frio',
    false
  );
}

async function executarArquivamentoFrioR2ParaDriveSMM(mesesLimite = 12) {
  if (smmAuditState.coldArchiving) return;
  const eligible = listarArquivosElegiveisArquivamentoFrioSMM(sectionData?.files, mesesLimite);
  if (!eligible.length) return;

  smmAuditState.coldArchiving = true;
  smmAuditState.coldAbort = false;
  smmAuditState.coldLog = `⏳ Preparando Arquivamento Frio de ${eligible.length} arquivo(s)...`;
  renderizarPainelAuditStorage();

  const r2UrlBase = typeof SMM_R2_GATEWAY_URL_V50 === 'string' ? SMM_R2_GATEWAY_URL_V50 : '';
  let movidos = 0;
  let falhas = 0;
  let bytesLiberados = 0;
  let abortMsg = '';

  try {
    const batchSize = 10;
    for (let start = 0; start < eligible.length; start += batchSize) {
      if (smmAuditState.coldAbort) {
        abortMsg = 'Arquivamento pausado com segurança pelo usuário.';
        break;
      }
      const chunk = eligible.slice(start, start + batchSize);
      const pendingDeleteR2 = [];
      const revertSnapshot = [];

      for (let i = 0; i < chunk.length; i++) {
        if (smmAuditState.coldAbort) break;
        const f = chunk[i];
        const idxGlobal = start + i + 1;
        smmAuditState.coldLog = `🧊 (${idxGlobal}/${eligible.length}) Movendo ${f.fileName || f.docKey} p/ Drive 5 TB...`;
        if (i % 3 === 0) renderizarPainelAuditStorage();

        try {
          const dl = await baixarArquivoStorageOuLegadoSMM(f.docKey, f.storagePath || '', 'r2');
          if (!dl?.bytes?.length) {
            falhas++;
            continue;
          }
          const drRes = await enviarArquivoParaGoogleDriveBridgeSMM({
            docKey: f.docKey,
            fileName: f.fileName || f.originalName || f.docKey,
            mimeType: f.mimeType || dl.mimeType || 'application/octet-stream',
            bytes: dl.bytes,
            category: f.category || 'outros',
            refDate: f.refDate || '',
            contentHash: f.contentHash || ''
          });
          if (!drRes?.ok || !drRes.fileId) {
            falhas++;
            continue;
          }

          const oldPath = String(f.storagePath || '').replace(/^r2:/, '').trim();
          revertSnapshot.push({
            file: f,
            storagePath: f.storagePath,
            storageProvider: f.storageProvider,
            driveFileId: f.driveFileId,
            driveWebUrl: f.driveWebUrl,
            detectedMeta: f.detectedMeta
          });

          f.storagePath = `gdrive:${drRes.fileId}`;
          f.storageProvider = 'gdrive';
          f.driveFileId = drRes.fileId;
          f.driveWebUrl = drRes.webUrl || '';
          if (oldPath) {
            pendingDeleteR2.push({ path: oldPath, size: Number(f.size || dl.bytes.length || 0) });
          } else {
            movidos++;
            bytesLiberados += Number(f.size || dl.bytes.length || 0);
          }
        } catch (_) {
          falhas++;
        }
      }

      if (revertSnapshot.length > 0) {
        let savedIdx = false;
        if (typeof salvarDadosSecaoNuvem === 'function') {
          savedIdx = Boolean(await salvarDadosSecaoNuvem({ silent: true, skipConsolidate: true }).catch(() => false));
        }
        if (!savedIdx) {
          revertSnapshot.forEach(snap => {
            snap.file.storagePath = snap.storagePath;
            snap.file.storageProvider = snap.storageProvider;
            if (snap.driveFileId === undefined) delete snap.file.driveFileId;
            else snap.file.driveFileId = snap.driveFileId;
            if (snap.driveWebUrl === undefined) delete snap.file.driveWebUrl;
            else snap.file.driveWebUrl = snap.driveWebUrl;
          });
          abortMsg = 'Falha ao confirmar ponteiros gdrive: no Supabase. Exclusão no R2 abortada — nenhum arquivo removido do R2.';
          break;
        }

        if (typeof renovarTokenSupabaseAuthSePreciso === 'function') {
          await renovarTokenSupabaseAuthSePreciso().catch(() => {});
        }
        for (const delItem of pendingDeleteR2) {
          try {
            if (r2UrlBase && smmAuthSession?.access_token) {
              const rDel = await fetch(`${r2UrlBase}/objects/${encodeStorageObjectPath(delItem.path)}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${smmAuthSession.access_token}` }
              });
              if (rDel.ok || rDel.status === 404) {
                movidos++;
                bytesLiberados += delItem.size;
              } else {
                falhas++;
              }
            }
          } catch (_) {
            falhas++;
          }
        }
      }

      if (typeof smmYieldMainThread === 'function') await smmYieldMainThread();
    }

    if (abortMsg) {
      smmAuditState.coldLog = `⚠️ ${abortMsg} (${movidos} arquivado(s) antes da parada).`;
      mostrarToast(smmAuditState.coldLog);
    } else {
      registrarAuditLogSMM('STORAGE', 'ARQUIVAMENTO_FRIO_DRIVE', 'Cloudflare R2 -> Google Drive 5 TB', `Movidos ${movidos} arquivo(s) (${(bytesLiberados / 1048576).toFixed(2)} MB liberados do R2)`);
      smmAuditState.coldLog = `✅ Arquivamento Frio concluído! ${movidos} arquivo(s) movido(s) para o Drive 5 TB (${(bytesLiberados / 1048576).toFixed(2)} MB liberados do R2)${falhas ? ` • ${falhas} falha(s)` : ''}.`;
      mostrarToast(smmAuditState.coldLog);
    }
  } finally {
    smmAuditState.coldArchiving = false;
    smmAuditState.coldAbort = false;
    await carregarDiagnosticoAuditStorage(false).catch(() => {});
    renderizarPainelAuditStorage();
  }
}

async function migrarAnexosLegadosParaStorageSMM() {
  if (smmAuditState.migrating) return;
  if (smmAuditState.r2Ready) {
    abrirConfirmacao(
      '🚀 Migrar Acervo para Cloudflare R2 (10 GB grátis)',
      `Serão movidos ${smmAuditState.r2PendingCount ?? 0} arquivo(s) da Seção (smm_files_index) de smm_shared_docs para o bucket privado smm-arquivos no Cloudflare R2.\n\nCada arquivo só é removido do Postgres após confirmação dupla (PUT 200 no R2 + PATCH 200 no índice).\nOutros anexos não indexados (CNPA, OS, Escala, Chat e Ficha) permanecem intactos no Postgres.\n\nVocê pode acompanhar e pausar com segurança a qualquer momento. Iniciar agora?`,
      executarMigracaoStorageSMM,
      '🚀 Iniciar Migração para R2',
      false
    );
    return;
  }
  if (!smmAuditState.storageReady) {
    mostrarToast('⚠️ Ative primeiro o bucket smm-arquivos rodando o SQL da Fase 1 no Supabase.');
    return;
  }
  abrirConfirmacao(
    '📦 Migrar Anexos Antigos para Supabase Storage',
    'O sistema vai copiar cada arquivo de smm_shared_docs para o bucket privado smm-arquivos, vincular o novo caminho e só remover o Base64 antigo do banco após confirmar sucesso.\n\nNenhum arquivo será perdido. Deseja iniciar agora?',
    executarMigracaoStorageSMM,
    '📦 Iniciar Migração Segura',
    false
  );
}

async function otimizarIndiceMultiAnoSMM() {
  if (typeof aplicarCompactacaoMultiAnoEmSectionDataSMM !== 'function') return;
  const antes = typeof estimarTamanhoIndiceSecaoMB === 'function' ? estimarTamanhoIndiceSecaoMB() : null;
  const res = aplicarCompactacaoMultiAnoEmSectionDataSMM(true);
  if (!res.compactedCount) {
    mostrarToast('ℹ️ Índice já otimizado ou há itens pendentes de cópia confirmada na nuvem.');
    return;
  }
  if (typeof salvarDadosSecaoNuvem === 'function') {
    const ok = await salvarDadosSecaoNuvem();
    if (!ok) {
      mostrarToast('⚠️ Compactação aplicada localmente, mas a gravação na nuvem falhou. Tente atualizar.');
      return;
    }
  }
  const depois = typeof estimarTamanhoIndiceSecaoMB === 'function' ? estimarTamanhoIndiceSecaoMB() : null;
  smmAuditState.indexInfo = depois;
  registrarAuditLogSMM('STORAGE', 'OTIMIZAR_INDICE_MULTIANO', `${res.compactedCount} arq.`, `Reduzido de ${antes ? antes.mb.toFixed(2) : '?'} MB para ${depois ? depois.mb.toFixed(2) : '?'} MB sem perda de arquivos`);
  mostrarToast(`🗜️ ${res.compactedCount} registro(s) enxugado(s) sem perda (${(res.savedChars / 1024).toFixed(0)} KB economizados).`);
  if (typeof renderizarArquivosSecao === 'function') renderizarArquivosSecao();
  renderizarPainelAuditStorage();
}

function resolverPastaStorageParaDocSMM(roomId) {
  const s = String(roomId || '');
  if (s.includes('principal')) return 'comum';
  if (s.includes('adest')) return 'adest';
  return 'secao';
}

function vincularStoragePathEmEstadoLocalSMM(docKey, storagePath, storageProvider = '') {
  let secMod = false;
  let adestMod = false;
  (sectionData?.files || []).forEach(f => {
    if (f && f.docKey === docKey && (f.storagePath !== storagePath || (storageProvider && f.storageProvider !== storageProvider))) {
      f.storagePath = storagePath;
      if (storageProvider) f.storageProvider = storageProvider;
      secMod = true;
    }
  });
  (adestData?.people || []).forEach(p => {
    (p?.sectionProfile?.docs || []).forEach(d => {
      if (d && d.docKey === docKey && d.storagePath !== storagePath) {
        d.storagePath = storagePath;
        adestMod = true;
      }
    });
    (p?.secProfile?.attachments || []).forEach(a => {
      if (a && a.docKey === docKey && a.storagePath !== storagePath) {
        a.storagePath = storagePath;
        adestMod = true;
      }
    });
    (p?.secProfile?.absences || []).forEach(ab => {
      if (ab && ab.docKey === docKey && ab.storagePath !== storagePath) {
        ab.storagePath = storagePath;
        adestMod = true;
      }
    });
  });
  (adestData?.orders || []).forEach(o => {
    if (!o) return;
    if (o.docKey === docKey && o.storagePath !== storagePath) {
      o.storagePath = storagePath;
      adestMod = true;
    }
    if (o.pdfDocKey === docKey && o.pdfStoragePath !== storagePath) {
      o.pdfStoragePath = storagePath;
      adestMod = true;
    }
  });
  return { secMod, adestMod };
}

async function executarMigracaoR2NoBrowserSMM() {
  if (smmAuditState.migrating) return;
  smmAuditState.migrating = true;
  smmAuditState.migrateAbort = false;
  smmAuditState.migrateLog = '🔎 Listando arquivos pendentes em smm_files_index...';
  renderizarPainelAuditStorage();

  const baseUrl = cloudSyncCfg.url.replace(/\/+$/, '');
  const r2Base = typeof SMM_R2_GATEWAY_URL_V50 === 'string' ? SMM_R2_GATEWAY_URL_V50 : '';
  let ok = 0, miss = 0, err = 0, bytesLiberados = 0, done = 0;

  try {
    await renovarTokenSupabaseAuthSePreciso();
    const pending = [];
    for (let page = 0; page < 20; page++) {
      const from = page * 1000;
      const to = from + 999;
      const rList = await fetch(`${baseUrl}/rest/v1/smm_files_index?storage_provider=neq.r2&select=doc_key,file_name,mime_type&order=uploaded_at.asc`, {
        headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { Accept: 'application/json', Range: `${from}-${to}` })
      });
      if (!rList.ok) throw new Error(`HTTP ${rList.status} ao listar smm_files_index`);
      const rows = await rList.json();
      if (!Array.isArray(rows) || !rows.length) break;
      pending.push(...rows);
      if (rows.length < 1000) break;
    }

    if (!pending.length) {
      smmAuditState.migrateLog = '✅ Todos os arquivos de smm_files_index já estão no Cloudflare R2!';
      mostrarToast('✅ Acervo da Seção já está 100% no Cloudflare R2!');
      return;
    }

    let cursorIdx = 0;
    const total = pending.length;
    const concurrency = 4;

    async function r2WorkerLoop() {
      while (!smmAuditState.migrateAbort) {
        const myIdx = cursorIdx++;
        if (myIdx >= total) break;
        const it = pending[myIdx];
        const dk = it.doc_key;
        try {
          if (myIdx > 0 && myIdx % 200 === 0) {
            await renovarTokenSupabaseAuthSePreciso();
          }
          const hdrs = montarHeadersSupabase(cloudSyncCfg.anonKey, { Accept: 'application/json' });
          const dr = await fetch(`${baseUrl}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(dk)}&select=data_base64,mime_type,file_name`, { headers: hdrs });
          if (!dr.ok) { err++; continue; }
          const drows = await dr.json();
          const b64 = drows?.[0]?.data_base64;
          if (!b64) { miss++; continue; }

          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);

          const mime = drows[0].mime_type || it.mime_type || 'application/octet-stream';
          const storagePath = sanitizarPathStorageSMM('secao', dk);
          const putRes = await fetch(`${r2Base}/objects/${encodeStorageObjectPath(storagePath)}`, {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${smmAuthSession.access_token}`,
              'Content-Type': mime,
              'X-File-Name': encodeURIComponent(String(it.file_name || dk).slice(0, 180)),
              'X-Uploaded-By': encodeURIComponent(String(smmAuthSession?.email || 'SMM').slice(0, 120))
            },
            body: bytes
          });
          if (!putRes.ok) { err++; continue; }

          const patchRes = await fetch(`${baseUrl}/rest/v1/smm_files_index?doc_key=eq.${encodeURIComponent(dk)}`, {
            method: 'PATCH',
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
              'Content-Type': 'application/json',
              Prefer: 'return=minimal'
            }),
            body: JSON.stringify({
              storage_provider: 'r2',
              storage_path: storagePath,
              updated_at: new Date().toISOString()
            })
          });
          if (!patchRes.ok) { err++; continue; }

          vincularStoragePathEmEstadoLocalSMM(dk, storagePath, 'r2');

          const delRes = await fetch(`${baseUrl}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(dk)}`, {
            method: 'DELETE',
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey)
          });
          if (delRes.ok) {
            ok++;
            bytesLiberados += b64.length;
          } else {
            err++;
          }
        } catch (_) {
          err++;
        } finally {
          done++;
          if (done % 5 === 0 || done === total || smmAuditState.migrateAbort) {
            const pct = Math.round((done / total) * 100);
            smmAuditState.migrateLog = `🚀 Cloudflare R2: ${done}/${total} (${pct}%) • ✅ ${ok} migrados (${(bytesLiberados / 1048576).toFixed(1)} MB liberados)${miss ? ` • ⚪ ${miss} sem blob` : ''}${err ? ` • ⚠️ ${err} falha(s)` : ''}`;
            renderizarPainelAuditStorage();
            if (typeof smmYieldMainThread === 'function') await smmYieldMainThread();
          }
        }
      }
    }

    await Promise.all(Array.from({ length: concurrency }, () => r2WorkerLoop()));
    if (typeof salvarDadosSecaoLocal === 'function') salvarDadosSecaoLocal();

    const pausado = smmAuditState.migrateAbort;
    registrarAuditLogSMM(
      'STORAGE',
      pausado ? 'MIGRACAO_R2_PAUSADA' : 'MIGRACAO_R2',
      'smm-arquivos',
      `${pausado ? 'Pausado em ' : 'Concluído: '}${ok} arquivo(s) movidos p/ R2 (${(bytesLiberados / 1048576).toFixed(1)} MB liberados)${miss ? `, ${miss} sem blob` : ''}${err ? `, ${err} falha(s)` : ''}`
    );
    smmAuditState.migrateLog = `${pausado ? '⏸️ Migração pausada' : '✅ Migração para Cloudflare R2 concluída'}: ${ok} arquivo(s) no R2 (${(bytesLiberados / 1048576).toFixed(1)} MB liberados do Postgres)${miss ? ` • ${miss} sem blob` : ''}${err ? ` • ${err} falha(s)` : ''}.`;
    mostrarToast(smmAuditState.migrateLog);
  } catch (e) {
    smmAuditState.migrateLog = `⚠️ Erro na migração R2: ${e?.message || e}`;
    mostrarToast(smmAuditState.migrateLog);
  } finally {
    smmAuditState.migrating = false;
    smmAuditState.migrateAbort = false;
    await carregarDiagnosticoAuditStorage(false);
  }
}

async function executarMigracaoStorageSMM() {
  if (smmAuditState.r2Ready) {
    return executarMigracaoR2NoBrowserSMM();
  }
  smmAuditState.migrating = true;
  smmAuditState.migrateLog = '🔎 Listando anexos legados em smm_shared_docs...';
  renderizarPainelAuditStorage();

  const baseUrl = cloudSyncCfg.url.replace(/\/+$/, '');
  const hdrs = montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' });
  let migrados = 0, falhas = 0, bytesLiberados = 0;
  const maxPorExecucao = 2000;
  const batchSize = 25;
  const skipFailedKeys = new Set();
  let abortReason = '';

  try {
    while (migrados + falhas < maxPorExecucao && !abortReason) {
      const fetchLimit = Math.min(250, batchSize + skipFailedKeys.size);
      const rList = await fetch(`${baseUrl}/rest/v1/smm_shared_docs?select=doc_key,room_id,file_name,mime_type&order=uploaded_at.desc&limit=${fetchLimit}`, { headers: hdrs });
      if (!rList.ok) throw new Error(`HTTP ${rList.status} ao listar smm_shared_docs`);
      const rawList = await rList.json();
      const list = (Array.isArray(rawList) ? rawList : []).filter(x => x && x.doc_key && !skipFailedKeys.has(x.doc_key)).slice(0, batchSize);
      if (!list.length) {
        if (migrados === 0 && falhas === 0) {
          smmAuditState.migrateLog = '✅ Nenhum arquivo legado restante em smm_shared_docs — banco 100% enxuto!';
          mostrarToast('✅ Banco já está 100% migrado para o Storage!');
          return;
        }
        break;
      }

      const batchSuccess = [];
      let secBatchMod = false;
      let adBatchMod = false;

      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        const totalDone = migrados + falhas;
        smmAuditState.migrateLog = `⏳ Lote Storage (${totalDone + i + 1}): ${it.file_name || it.doc_key} (${(bytesLiberados / 1048576).toFixed(1)} MB liberados)...`;
        if (i % 5 === 0 || i === list.length - 1) renderizarPainelAuditStorage();

        try {
          const rOne = await fetch(`${baseUrl}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(it.doc_key)}&select=data_base64,mime_type,file_name`, { headers: hdrs });
          if (!rOne.ok) { falhas++; skipFailedKeys.add(it.doc_key); continue; }
          const rowsOne = await rOne.json();
          const b64 = rowsOne?.[0]?.data_base64;
          if (!b64) { falhas++; skipFailedKeys.add(it.doc_key); continue; }

          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);

          const folder = resolverPastaStorageParaDocSMM(it.room_id);
          const storagePath = sanitizarPathStorageSMM(folder, it.doc_key);
          const rUp = await fetch(`${baseUrl}/storage/v1/object/${SMM_STORAGE_BUCKET}/${encodeStorageObjectPath(storagePath)}`, {
            method: 'POST',
            headers: {
              'apikey': cloudSyncCfg.anonKey,
              'Authorization': `Bearer ${smmAuthSession.access_token}`,
              'Content-Type': it.mime_type || 'application/octet-stream',
              'x-upsert': 'true'
            },
            body: bytes
          });
          if (rUp.status === 401 || rUp.status === 403) {
            abortReason = 'Permissão RLS do Storage ainda pendente (HTTP ' + rUp.status + '). Execute o SQL da Fase 1 no Supabase antes de migrar. Nenhum arquivo foi apagado.';
            smmAuditState.showSqlGuide = true;
            break;
          }
          if (!rUp.ok) { falhas++; skipFailedKeys.add(it.doc_key); continue; }

          const links = vincularStoragePathEmEstadoLocalSMM(it.doc_key, storagePath);
          if (links.secMod) secBatchMod = true;
          if (links.adestMod) adBatchMod = true;
          batchSuccess.push({ docKey: it.doc_key, bytesLen: b64.length });
        } catch (e) {
          falhas++;
          skipFailedKeys.add(it.doc_key);
        }
      }

      if (abortReason) break;

      if (batchSuccess.length > 0) {
        // REGRA ANTI-PERDA: só remove Base64 legado após salvar e confirmar os ponteiros no índice da nuvem!
        let okSec = true;
        let okAd = true;
        if (secBatchMod && typeof salvarDadosSecaoNuvem === 'function') {
          okSec = Boolean(await salvarDadosSecaoNuvem());
        }
        if (adBatchMod && typeof salvarAdestNuvem === 'function') {
          okAd = Boolean(await salvarAdestNuvem());
        }
        if (!okSec || !okAd) {
          abortReason = 'Falha ao salvar ponteiros storagePath no índice na nuvem. Exclusão do Base64 abortada com segurança — 0 arquivos apagados.';
          break;
        }

        for (let j = 0; j < batchSuccess.length; j++) {
          const s = batchSuccess[j];
          try {
            const rDel = await fetch(`${baseUrl}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(s.docKey)}`, {
              method: 'DELETE',
              headers: montarHeadersSupabase(cloudSyncCfg.anonKey)
            });
            if (rDel.ok) {
              migrados++;
              bytesLiberados += s.bytesLen;
            } else {
              falhas++;
              skipFailedKeys.add(s.docKey);
            }
          } catch (eDel) {
            falhas++;
            skipFailedKeys.add(s.docKey);
          }
        }
      }

      if (typeof smmYieldMainThread === 'function') await smmYieldMainThread();
    }

    if (abortReason) {
      smmAuditState.migrateLog = `⚠️ ${abortReason} (${migrados} migrados antes da pausa).`;
      mostrarToast(`⚠️ ${abortReason}`);
      return;
    }
    registrarAuditLogSMM('STORAGE', 'MIGRACAO_LEGADO', SMM_STORAGE_BUCKET, `Migrados ${migrados} arquivo(s) (${(bytesLiberados / 1048576).toFixed(1)} MB liberados do Postgres)`);
    smmAuditState.migrateLog = `✅ Migração concluída! ${migrados} arquivo(s) movidos para o Storage (${(bytesLiberados / 1048576).toFixed(1)} MB liberados do Postgres)${falhas ? ` • ${falhas} falha(s)` : ''}.`;
    mostrarToast(smmAuditState.migrateLog);
  } catch (e) {
    smmAuditState.migrateLog = `⚠️ Erro durante a migração: ${e?.message || e}`;
    mostrarToast(smmAuditState.migrateLog);
  } finally {
    smmAuditState.migrating = false;
    await carregarDiagnosticoAuditStorage(false);
  }
}

function exportarAuditLogRelatorioA4() {
  const rows = filtrarLinhasAuditLog();
  const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
    ? `<img src="${BRASAO_CH122_DATA_URL}" style="width:46px;height:46px;border-radius:50%;object-fit:cover;" />` : '';
  const trs = rows.map(r => `<tr>
    <td style="white-space:nowrap;">${escapeHtml(new Date(r.created_at).toLocaleString('pt-BR'))}</td>
    <td><b>${escapeHtml(r.actor_email)}</b> (${escapeHtml(r.actor_role)})</td>
    <td>${escapeHtml(r.module)}</td>
    <td>${escapeHtml(r.action)}</td>
    <td>${escapeHtml(r.target || '—')}</td>
    <td>${escapeHtml(r.summary || '—')}</td>
  </tr>`).join('');
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Trilha de Auditoria — CH12.2 SEÇÃO DE SERVIÇO</title>
    <style>body{font-family:Arial,sans-serif;color:#0f172a;font-size:11px;padding:16px;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #cbd5e1;padding:5px 6px;text-align:left;}th{background:#e2e8f0;}</style>
    </head><body>
    <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:10px;">
      ${crest}
      <div>
        <div style="font-weight:800;font-size:12px;">MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA</div>
        <div style="font-weight:900;font-size:14px;color:#0369a1;">CH12.2 SEÇÃO DE SERVIÇO</div>
        <div style="color:#475569;font-size:11px;">Trilha de Auditoria Imutável (Audit Log) • Gerado em ${new Date().toLocaleString('pt-BR')} • ${rows.length} evento(s)</div>
      </div>
    </div>
    <table><thead><tr><th>Data / Hora</th><th>Usuário</th><th>Módulo</th><th>Ação</th><th>Alvo</th><th>Resumo</th></tr></thead><tbody>${trs || '<tr><td colspan="6" style="text-align:center;">Nenhum registro encontrado.</td></tr>'}</tbody></table>
    </body></html>`;
  const w = window.open('', '_blank', 'width=1020,height=740');
  if (w) { w.document.write(html); w.document.close(); setTimeout(() => w.print(), 300); }
  else baixarArquivo(`AUDIT_LOG_CH122_${formatDateISO(new Date())}.html`, html, 'text/html;charset=utf-8');
}

function filtrarLinhasAuditLog() {
  const q = smmAuditState.search.trim().toLowerCase();
  return (smmAuditState.rows || []).filter(r => {
    if (smmAuditState.filterModule !== 'ALL' && r.module !== smmAuditState.filterModule) return false;
    if (smmAuditState.filterActor !== 'ALL' && r.actor_email !== smmAuditState.filterActor) return false;
    if (!q) return true;
    return `${r.actor_email} ${r.module} ${r.action} ${r.target} ${r.summary}`.toLowerCase().includes(q);
  });
}

function renderizarPainelAuditStorage() {
  const box = document.getElementById('secTarefasPanelAudit');
  if (!box) return;

  const refMatch = String(cloudSyncCfg?.url || '').match(/https?:\/\/([a-z0-9-]+)\.supabase\.co/i);
  const sqlUrl = `https://supabase.com/dashboard/project/${refMatch ? refMatch[1] : 'koqwzipurkcxznxximfr'}/sql/new`;
  const needsSql = smmAuditState.loaded && ((!smmAuditState.storageReady && !smmAuditState.r2Ready) || !smmAuditState.auditTableReady);
  const showSql = smmAuditState.showSqlGuide || needsSql;

  const mods = Array.from(new Set((smmAuditState.rows || []).map(r => r.module).filter(Boolean))).sort();
  const actors = Array.from(new Set((smmAuditState.rows || []).map(r => r.actor_email).filter(Boolean))).sort();
  const filtered = filtrarLinhasAuditLog();

  const sqlCard = showSql ? `<div class="gov-card" style="border:1.5px solid rgba(245,158,11,0.65);background:linear-gradient(135deg,rgba(245,158,11,0.10),rgba(15,23,42,0.35));margin-bottom:10px;display:flex;flex-direction:column;gap:8px;">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
      <strong style="color:#fbbf24;font-size:0.88rem;">⚙️ Ativação Única no Supabase (Fase 1: Storage Privado + Audit Log Imutável)</strong>
      ${!needsSql ? `<button type="button" class="btn btn-xs" onclick="smmAuditState.showSqlGuide=false;renderizarPainelAuditStorage()">✕ Ocultar</button>` : ''}
    </div>
    <div style="font-size:0.77rem;line-height:1.5;">
      Para ativar o bucket privado <code>smm-arquivos</code> (reduz em ~80% o uso do banco Postgres) e a tabela imutável <code>smm_audit_log</code>:
      <ol style="margin:5px 0 3px 18px;padding:0;">
        <li>Clique em <b>📋 Copiar SQL da Fase 1</b> abaixo.</li>
        <li>Abra o <a href="${escapeHtml(sqlUrl)}" target="_blank" rel="noopener" style="color:#38bdf8;font-weight:800;">SQL Editor do Supabase ↗</a>, cole e clique em <b>RUN</b>.</li>
        <li>Volte aqui e clique em <b>🔄 Verificar Status</b>.</li>
      </ol>
    </div>
    <div style="display:flex;gap:7px;flex-wrap:wrap;">
      <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="copiarSqlFase1Supabase()">📋 Copiar SQL da Fase 1</button>
      <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="copiarSqlBlindagemV393()">🛡️ Copiar SQL Blindagem v39.3 (Portal &amp; Links)</button>
      <button type="button" class="btn btn-xs btn-danger" style="font-weight:800;" onclick="copiarSqlBlindagemP0V555()">🛡️ Copiar SQL Blindagem P0 (v55.5)</button>
      <a class="btn btn-xs btn-info" href="${escapeHtml(sqlUrl)}" target="_blank" rel="noopener">🌐 Abrir SQL Editor ↗</a>
      <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="carregarDiagnosticoAuditStorage(true)">🔄 Verificar Status</button>
    </div>
  </div>` : '';

  const trs = smmAuditState.loading
    ? `<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--text-muted);">⏳ Consultando Supabase...</td></tr>`
    : (filtered.length ? filtered.map(r => `<tr>
        <td class="mono" style="white-space:nowrap;font-size:0.73rem;">${escapeHtml(new Date(r.created_at).toLocaleString('pt-BR'))}</td>
        <td>
          <div style="font-weight:700;font-size:0.76rem;">${escapeHtml(r.actor_email)}</div>
          <span class="badge ${r.actor_role === 'supervisor' ? 'badge-warn' : 'badge-success'}" style="font-size:0.62rem;">${escapeHtml(r.actor_role)}</span>
        </td>
        <td><span class="badge badge-info" style="font-size:0.66rem;">${escapeHtml(r.module)}</span></td>
        <td style="font-weight:800;font-size:0.75rem;">${escapeHtml(r.action)}</td>
        <td style="font-size:0.75rem;"><b>${escapeHtml(r.target || '')}</b>${r.target && r.summary ? ' — ' : ''}${escapeHtml(r.summary || '')}</td>
      </tr>`).join('')
      : `<tr><td colspan="5" style="text-align:center;padding:18px;color:var(--text-muted);">${smmAuditState.auditTableReady ? 'Nenhum evento encontrado para este filtro.' : 'Ative o SQL da Fase 1 acima para começar a registrar a Trilha de Auditoria imutável.'}</td></tr>`);

  box.innerHTML = `
    ${sqlCard}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:10px;margin-bottom:10px;">
      <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="color:var(--accent);font-size:0.86rem;">${smmAuditState.r2Ready ? '☁️ Saúde do Banco &amp; Cloudflare R2 (10 GB grátis)' : '📦 Saúde do Banco &amp; Supabase Storage'}</strong>
          <span class="badge ${(smmAuditState.r2Ready || smmAuditState.storageReady) ? 'badge-success' : 'badge-warn'}">${smmAuditState.r2Ready ? '✅ Cloudflare R2 Ativo' : (smmAuditState.storageReady ? '✅ Bucket Ativo' : '⏳ Pendente SQL')}</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:0.76rem;">
          ${(() => {
            const coldList = listarArquivosElegiveisArquivamentoFrioSMM(typeof sectionData !== 'undefined' ? sectionData?.files : [], smmAuditState.coldMonthsCutoff || 12);
            const coldMb = (coldList.reduce((s, f) => s + Number(f?.size || 0), 0) / 1048576).toFixed(1);
            smmAuditState.coldEligibleCount = coldList.length;
            smmAuditState.coldEligibleBytes = coldList.reduce((s, f) => s + Number(f?.size || 0), 0);
            return smmAuditState.r2Ready
              ? `<span class="badge badge-success">☁️ No R2: <b>${smmAuditState.r2Count} arq. (${(smmAuditState.r2Bytes / 1048576).toFixed(1)} MB / 10 GB)</b></span>
                 <span class="badge ${(smmAuditState.r2PendingCount || 0) > 0 ? 'badge-warn' : 'badge-success'}">⏳ Pendentes p/ R2: <b>${smmAuditState.r2PendingCount ?? '—'}</b></span>
                 <span class="badge ${coldList.length > 0 ? 'badge-info' : 'badge-success'}">🧊 Frio p/ Drive (&gt;12m): <b>${coldList.length} arq. (${coldMb} MB)</b></span>`
              : `<span class="badge badge-info">☁️ No Storage: <b>${smmAuditState.storageFilesCount}</b></span>`;
          })()}
          <span class="badge ${(smmAuditState.legacyDocsCount || 0) > 0 ? 'badge-warn' : 'badge-success'}">🗄️ Legado Base64 (DB): <b>${smmAuditState.legacyDocsCount ?? '—'}</b></span>
          ${(() => {
            const idxInfo = smmAuditState.indexInfo || (typeof estimarTamanhoIndiceSecaoMB === 'function' ? estimarTamanhoIndiceSecaoMB() : null);
            if (!idxInfo) return '';
            const cls = idxInfo.mb > 4.5 ? 'badge-warn' : 'badge-info';
            return `<span class="badge ${cls}">📦 Índice: <b>${idxInfo.mb.toFixed(2)} MB</b> • ${idxInfo.totalFiles} arq. (${idxInfo.deferredCount} leves)</span>`;
          })()}
        </div>
        <div style="font-size:0.73rem;color:var(--text-muted);line-height:1.4;">
          ${smmAuditState.r2Ready
            ? 'Novos uploads já vão direto para o bucket privado <code>smm-arquivos</code> no Cloudflare R2 (10 GB grátis, egress zero). Use o Arquivamento Frio para mover ciclos fechados (&gt; 12 meses) do R2 para o Google Drive de 5 TB com confirmação dupla.'
            : 'Novos anexos já vão automaticamente para o bucket privado <code>smm-arquivos</code> quando o SQL da Fase 1 está ativo. A migração salva os ponteiros na nuvem antes de apagar qualquer Base64 legado.'}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" ${smmAuditState.migrating || smmAuditState.coldArchiving || (!smmAuditState.storageReady && !smmAuditState.r2Ready) ? 'disabled' : ''} onclick="migrarAnexosLegadosParaStorageSMM()">${smmAuditState.migrating ? '⏳ Migrando para R2...' : (smmAuditState.r2Ready ? '🚀 Migrar Acervo para Cloudflare R2' : '📦 Migrar Anexos Antigos p/ Storage')}</button>
          ${smmAuditState.migrating && smmAuditState.r2Ready ? `<button type="button" class="btn btn-xs btn-danger" style="font-weight:800;" onclick="pausarMigracaoR2SMM()">⏹️ Pausar</button>` : ''}
          ${smmAuditState.r2Ready ? `<button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" ${smmAuditState.coldArchiving || smmAuditState.migrating || !smmAuditState.coldEligibleCount ? 'disabled' : ''} onclick="arquivarFrioR2ParaDriveSMM(12)">${smmAuditState.coldArchiving ? '🧊 Arquivando p/ Drive...' : '🧊 Arquivar Frio → Drive 5 TB (>12m)'}</button>` : ''}
          ${smmAuditState.coldArchiving ? `<button type="button" class="btn btn-xs btn-danger" style="font-weight:800;" onclick="pausarArquivamentoFrioSMM()">⏹️ Pausar Frio</button>` : ''}
          <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" ${smmAuditState.migrating || smmAuditState.coldArchiving ? 'disabled' : ''} onclick="otimizarIndiceMultiAnoSMM()">🗜️ Otimizar Índice Multi-Ano</button>
          <button type="button" class="btn btn-xs btn-info" onclick="carregarDiagnosticoAuditStorage(true)">🔄 Atualizar</button>
          <button type="button" class="btn btn-xs" onclick="smmAuditState.showSqlGuide=!smmAuditState.showSqlGuide;renderizarPainelAuditStorage()">📄 Ver SQL</button>
        </div>
        ${smmAuditState.migrateLog ? `<div style="font-size:0.74rem;padding:6px 8px;border-radius:6px;background:rgba(15,23,42,0.55);border:1px solid var(--border);">${escapeHtml(smmAuditState.migrateLog)}</div>` : ''}
        ${smmAuditState.coldLog ? `<div style="font-size:0.74rem;padding:6px 8px;border-radius:6px;background:rgba(2,132,199,0.14);border:1px solid rgba(56,189,248,0.35);">${escapeHtml(smmAuditState.coldLog)}</div>` : ''}
      </div>

      <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="color:var(--accent);font-size:0.86rem;">📲 App Instalável (PWA) &amp; Blindagem v39.3</strong>
          <span class="badge badge-success">✅ Ativo</span>
        </div>
        <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.45;">
          • Código modularizado em <code>assets/css/</code> e <code>assets/js/</code> + Service Worker ativo.<br/>
          • CSP ativa, cache volátil para Área Exclusiva, tokens de 16 chars e auto-bloqueio em <b>${obterTempoAutoBloqueioSecao() ? `${obterTempoAutoBloqueioSecao()} min` : 'Desativado'}</b>.<br/>
          • Auditoria SGQ travada exclusivamente para contas autenticadas da Seção CH-12.2.
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="acionarInstalacaoPwaSMM()">📲 Instalar App neste Dispositivo</button>
          <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="copiarSqlBlindagemV393()">🛡️ Copiar SQL Blindagem v39.3</button>
          <button type="button" class="btn btn-xs btn-danger" style="font-weight:800;" onclick="copiarSqlBlindagemP0V555()">🛡️ Copiar SQL Blindagem P0 (v55.5)</button>
        </div>
      </div>
    </div>

    <div class="gov-card" style="display:flex;flex-direction:column;gap:9px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <strong style="color:var(--accent);font-size:0.88rem;">📜 Trilha de Auditoria Imutável (Audit Log — ${filtered.length} eventos)</strong>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <span class="badge ${smmAuditState.auditTableReady ? 'badge-success' : 'badge-warn'}">${smmAuditState.auditTableReady ? '🔒 Append-Only Ativo' : '⏳ Pendente SQL'}</span>
          <button type="button" class="btn btn-xs btn-info" onclick="carregarDiagnosticoAuditStorage(true)">🔄 Atualizar</button>
          <button type="button" class="btn btn-xs btn-primary" onclick="exportarAuditLogRelatorioA4()">🖨️ Relatório A4</button>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <input type="search" class="inline-input" style="flex:1;min-width:180px;" placeholder="🔎 Buscar por usuário, ação, alvo..." value="${escapeHtml(smmAuditState.search)}" oninput="smmAuditState.search=this.value;renderizarPainelAuditStorage()" />
        <select class="inline-input" style="width:155px;" onchange="smmAuditState.filterModule=this.value;renderizarPainelAuditStorage()">
          <option value="ALL">Todos módulos</option>
          ${mods.map(m => `<option value="${escapeHtml(m)}" ${smmAuditState.filterModule === m ? 'selected' : ''}>${escapeHtml(m)}</option>`).join('')}
        </select>
        <select class="inline-input" style="width:200px;" onchange="smmAuditState.filterActor=this.value;renderizarPainelAuditStorage()">
          <option value="ALL">Todos usuários</option>
          ${actors.map(a => `<option value="${escapeHtml(a)}" ${smmAuditState.filterActor === a ? 'selected' : ''}>${escapeHtml(a)}</option>`).join('')}
        </select>
      </div>
      <div style="overflow:auto;max-height:46vh;border:1px solid var(--border);border-radius:8px;">
        <table class="data-table" style="width:100%;">
          <thead><tr><th>Data / Hora</th><th>Usuário</th><th>Módulo</th><th>Ação</th><th>Detalhe</th></tr></thead>
          <tbody>${trs}</tbody>
        </table>
      </div>
    </div>`;
}

// -----------------------------------------------------------------------------
// 5) SIDEBAR RECOLHÍVEL DA ÁREA EXCLUSIVA (CONFORTO VISUAL v39.1)
// -----------------------------------------------------------------------------
const SMM_SIDEBAR_COLLAPSED_KEY = 'smm_sec_sidebar_collapsed_v1';

function aplicarEstadoSidebarSecaoSMM(collapsed) {
  const shell = document.getElementById('secWsShell');
  const btn = document.getElementById('btnToggleSecSidebar');
  if (shell) shell.classList.toggle('is-sidebar-collapsed', Boolean(collapsed));
  if (btn) {
    btn.title = collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral para ganhar largura';
    btn.textContent = collapsed ? '☰' : '✕';
  }
}

function alternarSidebarSecaoSMM() {
  const shell = document.getElementById('secWsShell');
  const next = !shell?.classList.contains('is-sidebar-collapsed');
  aplicarEstadoSidebarSecaoSMM(next);
  try { localStorage.setItem(SMM_SIDEBAR_COLLAPSED_KEY, next ? '1' : '0'); } catch (e) {}
}

function restaurarEstadoSidebarSecaoSMM() {
  try {
    const saved = localStorage.getItem(SMM_SIDEBAR_COLLAPSED_KEY);
    if (saved === '1') aplicarEstadoSidebarSecaoSMM(true);
  } catch (e) {}
}

// -----------------------------------------------------------------------------
// 6) AUTO-BLOQUEIO POR INATIVIDADE (ÁREA EXCLUSIVA & SENHA DOS OFICIAIS — v39.3)
// -----------------------------------------------------------------------------
const SMM_IDLE_LOCK_MINUTES_KEY = 'smm_idle_lock_minutes_v1';
let smmLastUserActivityAt = Date.now();
let smmIdleLockTimerId = null;

function obterTempoAutoBloqueioSecao() {
  try {
    const raw = localStorage.getItem(SMM_IDLE_LOCK_MINUTES_KEY);
    if (raw === null || raw === '') return 60; // Padrão: 60 minutos
    const n = parseInt(raw, 10);
    if (!Number.isFinite(n) || n < 0 || n > 240) return 60;
    return n;
  } catch (e) {
    return 60;
  }
}

function sincronizarSelectAutoBloqueioUI() {
  const sel = document.getElementById('secIdleLockSelect');
  if (!sel) return;
  const mins = obterTempoAutoBloqueioSecao();
  const str = String(mins);
  if ([...sel.options].some(o => o.value === str)) sel.value = str;
  else sel.value = '60';
}

function salvarTempoAutoBloqueioSecao(val) {
  const n = parseInt(val, 10);
  const mins = (!Number.isFinite(n) || n < 0 || n > 240) ? 60 : n;
  try { localStorage.setItem(SMM_IDLE_LOCK_MINUTES_KEY, String(mins)); } catch (e) {}
  smmLastUserActivityAt = Date.now();
  sincronizarSelectAutoBloqueioUI();
  registrarAuditLogSMM(
    'SEGURANCA',
    'CONFIG_AUTO_BLOQUEIO',
    mins > 0 ? `${mins} min` : 'DESATIVADO',
    mins > 0 ? `Auto-bloqueio da Área Exclusiva ajustado para ${mins} min` : 'Auto-bloqueio por inatividade desativado'
  );
  mostrarToast(mins > 0
    ? `⏱️ Auto-bloqueio configurado para ${mins} minutos de inatividade.`
    : '⏱️ Auto-bloqueio por inatividade desativado.');
}

function registrarAtividadeUsuarioSMM() {
  const now = Date.now();
  if (now - smmLastUserActivityAt >= 5000) {
    smmLastUserActivityAt = now;
  }
}

function iniciarMonitorInatividadeSecao() {
  if (smmIdleLockTimerId) return;
  ['pointerdown', 'keydown', 'mousemove', 'touchstart', 'scroll'].forEach(ev => {
    window.addEventListener(ev, registrarAtividadeUsuarioSMM, { passive: true });
  });
  smmIdleLockTimerId = setInterval(() => {
    const mins = obterTempoAutoBloqueioSecao();
    if (mins <= 0) return;
    const areaAberta = Boolean(typeof sectionUnlocked !== 'undefined' && sectionUnlocked);
    const oficiaisAbertos = Boolean(typeof secOfficerAesObj !== 'undefined' && secOfficerAesObj);
    if (!areaAberta && !oficiaisAbertos) return;
    if (Date.now() - smmLastUserActivityAt >= mins * 60000) {
      smmLastUserActivityAt = Date.now();
      registrarAuditLogSMM(
        'SEGURANCA',
        'AUTO_BLOQUEIO_INATIVIDADE',
        'Área Exclusiva CH-12.2',
        `Bloqueio automático acionado após ${mins} min sem atividade`
      );
      if (typeof fecharAreaSecao === 'function') {
        fecharAreaSecao(`⏱️ Área Exclusiva e fichas dos Oficiais bloqueadas automaticamente após ${mins} min de inatividade.`);
      } else if (typeof bloquearSenhaOficiaisSecao === 'function') {
        bloquearSenhaOficiaisSecao(true);
      }
    }
  }, 30000);
}

// -----------------------------------------------------------------------------
// 3) PONTE HIBRIDA GOOGLE DRIVE (5 TB) + AUTO-ARQUIVO DE PLANILHAS GERADAS
// -----------------------------------------------------------------------------
const SMM_DRIVE_BRIDGE_LOCAL_KEY = 'smm_drive_bridge_cfg_v51';
const _smmAutoSheetSeenHashes = new Map();

function obterConfigDriveBridgeSMM() {
  const def = {
    enabled: false,
    webAppUrl: '',
    token: '',
    autoArchiveSheets: true,
    offloadLargeMb: 0
  };
  let localObj = null;
  try { localObj = JSON.parse(localStorage.getItem(SMM_DRIVE_BRIDGE_LOCAL_KEY) || 'null'); } catch (_) {}
  const secObj = (typeof sectionData !== 'undefined' && sectionData?.driveBridgeCfg && typeof sectionData.driveBridgeCfg === 'object')
    ? sectionData.driveBridgeCfg
    : null;
  const caps = (typeof window !== 'undefined' && window.smmR2GatewayCapabilitiesV55) || (typeof globalThis !== 'undefined' && globalThis.smmR2GatewayCapabilitiesV55) || null;
  const merged = { ...def, ...(localObj || {}), ...(secObj || {}) };
  merged.enabled = Boolean(merged.enabled);
  merged.webAppUrl = String(merged.webAppUrl || '').trim();
  merged.token = String(merged.token || '').trim();
  merged.autoArchiveSheets = merged.autoArchiveSheets !== false;
  merged.offloadLargeMb = Math.max(0, Number(merged.offloadLargeMb || 0));
  merged.useWorkerProxy = Boolean(caps?.driveProxyConfigured);
  merged.driveUrlConfigured = Boolean(caps?.driveUrlConfigured);
  return merged;
}

async function salvarConfigDriveBridgeSMM(patch = {}) {
  const cur = obterConfigDriveBridgeSMM();
  const next = { ...cur, ...(patch || {}) };
  delete next.useWorkerProxy;
  delete next.driveUrlConfigured;
  const caps = (typeof obterCapabilitiesR2GatewayV55 === 'function')
    ? await obterCapabilitiesR2GatewayV55().catch(() => null)
    : ((typeof window !== 'undefined' && window.smmR2GatewayCapabilitiesV55) || null);
  const proxyReady = Boolean(caps?.driveProxyConfigured);
  const urlReady = Boolean(next.webAppUrl || caps?.driveUrlConfigured);
  if (proxyReady || patch?.purgeLegacyToken) {
    next.token = '';
  }
  next.enabled = Boolean(next.enabled && urlReady && (proxyReady || next.token));
  try { localStorage.setItem(SMM_DRIVE_BRIDGE_LOCAL_KEY, JSON.stringify(next)); } catch (_) {}
  if (typeof sectionData !== 'undefined' && sectionData && typeof sectionData === 'object') {
    sectionData.driveBridgeCfg = next;
    if (typeof window !== 'undefined' && window.__smmSectionCloudLoaded && typeof salvarDadosSecaoNuvem === 'function') {
      await salvarDadosSecaoNuvem({ silent: true, skipConsolidate: true, metadataOnly: true }).catch(() => {});
    }
  }
  return {
    ...next,
    useWorkerProxy: proxyReady,
    driveUrlConfigured: Boolean(caps?.driveUrlConfigured)
  };
}

async function chamarGoogleDriveBridgeSMM(payloadObj, opts = {}) {
  const cfg = obterConfigDriveBridgeSMM();
  let caps = (typeof window !== 'undefined' && window.smmR2GatewayCapabilitiesV55) || (typeof globalThis !== 'undefined' && globalThis.smmR2GatewayCapabilitiesV55) || null;
  if ((opts?.forceHealthCheck || !caps || !caps.ok) && typeof obterCapabilitiesR2GatewayV55 === 'function') {
    caps = await obterCapabilitiesR2GatewayV55(Boolean(opts?.forceHealthCheck)).catch(() => caps);
  }
  const hasJwt = Boolean(typeof smmAuthSession !== 'undefined' && smmAuthSession?.access_token);
  const r2Base = typeof SMM_R2_GATEWAY_URL_V50 === 'string' ? SMM_R2_GATEWAY_URL_V50 : '';

  if (r2Base && hasJwt && (caps?.driveProxyConfigured || !cfg.token)) {
    try {
      if (typeof renovarTokenSupabaseAuthSePreciso === 'function') {
        await renovarTokenSupabaseAuthSePreciso().catch(() => {});
      }
      const sendBody = { ...(payloadObj || {}) };
      delete sendBody.token;
      if (cfg.webAppUrl) sendBody.webAppUrl = cfg.webAppUrl;
      const fetchDrive = typeof smmFetchComTimeoutIntegral === 'function'
        ? (u, o) => smmFetchComTimeoutIntegral(u, o, 35000)
        : (u, o) => fetch(u, o);
      const postDriveProxy = async () => {
        const tok = smmAuthSession?.access_token || '';
        return await fetchDrive(`${r2Base}/proxy/drive`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${tok}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(sendBody)
        });
      };
      let resp = await postDriveProxy();
      if (resp.status === 401 && typeof renovarTokenSupabaseAuthSePreciso === 'function') {
        const renewed = await renovarTokenSupabaseAuthSePreciso(true).catch(() => false);
        if (renewed && smmAuthSession?.access_token) {
          resp = await postDriveProxy();
        }
      }
      const data = await resp.json().catch(() => null);
      if (resp.status === 503 && data?.notConfigured && cfg.token && cfg.webAppUrl) {
        // Fallback legado controlado abaixo se o Secret ainda não estiver no Worker
      } else {
        if (!resp.ok) {
          if (resp.status === 401) {
            return {
              ok: false,
              via: 'worker_proxy',
              authExpired: true,
              error: 'Sessão expirada (Unauthorized) — faça login novamente (botão Sair / Trocar Conta) para reconectar o Google Drive.'
            };
          }
          return { ok: false, via: 'worker_proxy', error: data?.error || `HTTP ${resp.status}` };
        }
        if (data && typeof data === 'object' && data.ok && cfg.token) {
          salvarConfigDriveBridgeSMM({ token: '', purgeLegacyToken: true, enabled: true }).catch(() => {});
        }
        return data && typeof data === 'object'
          ? { ...data, via: 'worker_proxy' }
          : { ok: false, via: 'worker_proxy', error: 'Resposta inválida da Ponte Drive' };
      }
    } catch (e) {
      if (caps?.driveProxyConfigured || !cfg.token || !cfg.webAppUrl) {
        return { ok: false, via: 'worker_proxy', error: String(e?.message || e) };
      }
    }
  }

  if (caps?.driveProxyConfigured) {
    return {
      ok: false,
      via: 'worker_proxy',
      error: 'Ponte Drive via Cloudflare Worker ativa — faça login como Supervisor para autenticar.'
    };
  }
  if (!cfg.webAppUrl || !cfg.token) {
    return {
      ok: false,
      via: 'direct_legacy',
      error: 'URL da Ponte Drive ou autenticação (Secret SMM_BRIDGE_TOKEN no Worker) não configurados.'
    };
  }
  try {
    const fetchDriveLeg = typeof smmFetchComTimeoutIntegral === 'function'
      ? (u, o) => smmFetchComTimeoutIntegral(u, o, 35000)
      : (u, o) => fetch(u, o);
    const resp = await fetchDriveLeg(cfg.webAppUrl, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payloadObj, token: cfg.token })
    });
    if (!resp.ok) return { ok: false, via: 'direct_legacy', error: `HTTP ${resp.status}` };
    const data = await resp.json().catch(() => null);
    return data && typeof data === 'object'
      ? { ...data, via: 'direct_legacy' }
      : { ok: false, via: 'direct_legacy', error: 'Resposta inválida da Ponte Drive' };
  } catch (e) {
    return { ok: false, via: 'direct_legacy', error: String(e?.message || e) };
  }
}

async function testarConexaoDriveBridgeSMM() {
  const res = await chamarGoogleDriveBridgeSMM({ action: 'health' }, { forceHealthCheck: true });
  return res;
}

async function enviarArquivoParaGoogleDriveBridgeSMM({ docKey = '', fileName = '', mimeType = 'application/octet-stream', bytes, category = 'planilhas', refDate = '', contentHash = '' }) {
  const cfg = obterConfigDriveBridgeSMM();
  const canUseProxy = Boolean(cfg.useWorkerProxy && typeof smmAuthSession !== 'undefined' && smmAuthSession?.access_token);
  if (!cfg.enabled || (!cfg.webAppUrl && !cfg.driveUrlConfigured) || (!canUseProxy && !cfg.token)) {
    return { ok: false, skipped: true };
  }
  if (!(bytes instanceof Uint8Array) || !bytes.length) return { ok: false, error: 'EMPTY_BYTES' };
  let b64 = '';
  if (typeof arrayBufferParaBase64 === 'function') {
    b64 = arrayBufferParaBase64(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  } else {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    b64 = btoa(bin);
  }
  return await chamarGoogleDriveBridgeSMM({
    action: 'upload',
    docKey,
    fileName,
    mimeType,
    category,
    refDate,
    contentHash,
    dataBase64: b64
  });
}

async function baixarArquivoDoGoogleDriveBridgeSMM(fileId) {
  const cfg = obterConfigDriveBridgeSMM();
  const canUseProxy = Boolean(cfg.useWorkerProxy && typeof smmAuthSession !== 'undefined' && smmAuthSession?.access_token);
  if ((!cfg.webAppUrl && !cfg.driveUrlConfigured) || (!canUseProxy && !cfg.token) || !fileId) return null;
  const res = await chamarGoogleDriveBridgeSMM({ action: 'download', fileId });
  if (!res?.ok || !res.dataBase64) return null;
  const bin = atob(res.dataBase64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return {
    bytes,
    mimeType: res.mimeType || 'application/octet-stream',
    fileName: res.fileName || 'arquivo_drive',
    source: 'gdrive'
  };
}

function ehNomePlanilhaArquivavelSMM(fileName, opts = {}) {
  const s = String(fileName || '').trim();
  if (/\.(xlsx|ods|xls)$/i.test(s)) return true;
  if (opts?.allowOdt && /\.odt$/i.test(s)) return true;
  if (opts?.allowHtml && /\.(html|htm)$/i.test(s)) return true;
  return false;
}

async function arquivarPlanilhaGeradaAutomaticamenteSMM(fileName, blobOrContent, mimeType = '', opts = {}) {
  try {
    const safeName = String(fileName || '').trim();
    const isOdtMime = /^application\/vnd\.oasis\.opendocument\.text/i.test(String(mimeType || '').trim());
    const isHtmlMime = /^text\/html/i.test(String(mimeType || '').trim());
    if (!ehNomePlanilhaArquivavelSMM(safeName, { allowOdt: Boolean(opts?.allowOdt || isOdtMime), allowHtml: Boolean(opts?.allowHtml || isHtmlMime) })) return null;

    let bytes;
    if (blobOrContent instanceof Blob) {
      bytes = new Uint8Array(await blobOrContent.arrayBuffer());
    } else if (blobOrContent instanceof Uint8Array) {
      bytes = blobOrContent;
    } else if (blobOrContent instanceof ArrayBuffer) {
      bytes = new Uint8Array(blobOrContent);
    } else {
      bytes = new TextEncoder().encode(String(blobOrContent || ''));
    }
    if (!bytes.length) return null;

    // Hash rápido FNV-1a para deduplicar downloads repetidos idênticos na mesma sessão
    let h = 2166136261;
    for (let i = 0; i < bytes.length; i++) {
      h ^= bytes[i];
      h = Math.imul(h, 16777619);
    }
    const contentHash = `${(h >>> 0).toString(16).padStart(8, '0')}_${bytes.length}`;
    if (_smmAutoSheetSeenHashes.get(safeName) === contentHash) {
      return { ok: true, deduplicated: true, contentHash };
    }
    _smmAutoSheetSeenHashes.set(safeName, contentHash);

    const now = new Date();
    const mDate = safeName.match(/(\d{4})-(\d{2})-(\d{2})/);
    const mYear = safeName.match(/(20\d{2})/);
    const refDate = mDate
      ? `${mDate[1]}-${mDate[2]}-${mDate[3]}`
      : (mYear ? `${mYear[1]}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}` : now.toISOString().slice(0, 10));
    const yy = refDate.slice(0, 4);
    const mm = refDate.slice(5, 7);
    const mesesMap = { '01': '01_JANEIRO', '02': '02_FEVEREIRO', '03': '03_MARÇO', '04': '04_ABRIL', '05': '05_MAIO', '06': '06_JUNHO', '07': '07_JULHO', '08': '08_AGOSTO', '09': '09_SETEMBRO', '10': '10_OUTUBRO', '11': '11_NOVEMBRO', '12': '12_DEZEMBRO' };
    const targetFolder = String(opts?.targetFolder || `planilhas/${yy}/${mesesMap[mm] || mm}/`);
    const docKey = `planilha_${refDate}_${safeName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 90)}`;
    const mime = mimeType || (safeName.endsWith('.xlsx')
      ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : (safeName.endsWith('.ods') ? 'application/vnd.oasis.opendocument.spreadsheet' : (safeName.endsWith('.odt') ? 'application/vnd.oasis.opendocument.text' : 'application/vnd.ms-excel')));

    // 1) Atualiza sectionData.files (Arquivos) se disponível
    let driveInfo = null;
    const driveCfg = obterConfigDriveBridgeSMM();
    if (driveCfg.enabled && driveCfg.autoArchiveSheets) {
      const drRes = await enviarArquivoParaGoogleDriveBridgeSMM({
        docKey, fileName: safeName, mimeType: mime, bytes, category: 'planilhas', refDate, contentHash
      });
      if (drRes?.ok) driveInfo = drRes;
    }

    let upRes = { ok: false, storagePath: '', storageMode: 'local' };
    if (typeof cloudSyncCfg !== 'undefined' && cloudSyncCfg?.url && cloudSyncCfg?.anonKey) {
      upRes = await uploadArquivoStorageOuLegadoSMM('planilhas', docKey, bytes, safeName, mime, typeof SECTION_ROOM_ID !== 'undefined' ? SECTION_ROOM_ID : 'smm-ch122-secao', typeof smmAuthSession !== 'undefined' ? (smmAuthSession?.email || 'SMM') : 'SMM');
    }

    if (typeof sectionData !== 'undefined' && sectionData && typeof sectionData === 'object') {
      if (!Array.isArray(sectionData.files)) sectionData.files = [];
      const existingIdx = sectionData.files.findIndex(f => f && (f.docKey === docKey || (f.category === 'planilhas' && f.fileName === safeName && f.refDate === refDate)));
      const rec = {
        id: existingIdx >= 0 ? sectionData.files[existingIdx].id : ('sf_xls_' + Date.now() + '_' + Math.floor(Math.random() * 999)),
        docKey,
        category: 'planilhas',
        refDate,
        fileName: safeName,
        originalName: safeName,
        targetFolder,
        detectedMeta: driveInfo?.fileId ? 'Auto-arquivada (R2 + Drive 5 TB)' : 'Planilha gerada automaticamente pelo sistema',
        mimeType: mime,
        size: bytes.length,
        contentHash,
        storagePath: upRes.storagePath || (driveInfo?.fileId ? `gdrive:${driveInfo.fileId}` : ''),
        storageProvider: upRes.storageMode && upRes.storageMode !== 'none' ? upRes.storageMode : (driveInfo?.fileId ? 'gdrive' : 'local'),
        ...(driveInfo?.fileId ? { driveFileId: driveInfo.fileId, driveWebUrl: driveInfo.webUrl || '' } : {}),
        cloudSaved: Boolean(upRes.ok || driveInfo?.ok),
        uploadedBy: (typeof smmAuthSession !== 'undefined' && smmAuthSession?.email) ? smmAuthSession.email : 'Sistema SMM',
        uploadedAt: new Date().toISOString()
      };
      if (existingIdx >= 0) sectionData.files[existingIdx] = { ...sectionData.files[existingIdx], ...rec };
      else sectionData.files.unshift(rec);
      if (typeof agendarSalvarDadosSecaoNuvemV50 === 'function') agendarSalvarDadosSecaoNuvemV50({ silent: true, skipConsolidate: true });
      else if (typeof salvarDadosSecaoNuvem === 'function') salvarDadosSecaoNuvem({ silent: true, skipConsolidate: true }).catch(() => {});
    }

    return { ok: true, docKey, contentHash, driveInfo, storage: upRes };
  } catch (_) {
    return null;
  }
}

if (typeof window !== 'undefined') {
  window.listarArquivosElegiveisArquivamentoFrioSMM = listarArquivosElegiveisArquivamentoFrioSMM;
  window.pausarArquivamentoFrioSMM = pausarArquivamentoFrioSMM;
  window.arquivarFrioR2ParaDriveSMM = arquivarFrioR2ParaDriveSMM;
  window.executarArquivamentoFrioR2ParaDriveSMM = executarArquivamentoFrioR2ParaDriveSMM;
  window.obterConfigDriveBridgeSMM = obterConfigDriveBridgeSMM;
  window.salvarConfigDriveBridgeSMM = salvarConfigDriveBridgeSMM;
  window.testarConexaoDriveBridgeSMM = testarConexaoDriveBridgeSMM;
  window.enviarArquivoParaGoogleDriveBridgeSMM = enviarArquivoParaGoogleDriveBridgeSMM;
  window.baixarArquivoDoGoogleDriveBridgeSMM = baixarArquivoDoGoogleDriveBridgeSMM;
  window.arquivarPlanilhaGeradaAutomaticamenteSMM = arquivarPlanilhaGeradaAutomaticamenteSMM;
}

// Inicialização da Fase 1 + UI v39.1 + Blindagem v39.3 (boot principal disparado ao final de 07-collab-merge.js)
restaurarEstadoSidebarSecaoSMM();
sincronizarSelectAutoBloqueioUI();
instalarHooksAuditLogSMM();
iniciarMonitorInatividadeSecao();
iniciarPwaSMM();
