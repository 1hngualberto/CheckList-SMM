/**
 * ============================================================================
 * PONTE HIBRIDA GOOGLE DRIVE (5 TB) — SISTEMA SMM / CH-12.2 (CHM)
 * ============================================================================
 * Como implantar em 2 minutos (100% gratuito, sem token expirando a cada 1h):
 * 1. Acesse https://script.google.com conectado na sua conta Google de 5 TB.
 * 2. Clique em "Novo projeto", cole TODO este código e salve.
 * 3. Em Configurações do Projeto -> Propriedades do script (ou altere a
 *    constante FALLBACK_TOKEN abaixo), defina um token secreto forte, ex.:
 *    SMM_BRIDGE_TOKEN = "SEU_TOKEN_SECRETO_AQUI"
 * 4. Clique em "Implantar" -> "Nova implantação" -> Tipo: "App da Web":
 *    - Executar como: "Eu" (seu e-mail Google 5 TB)
 *    - Quem pode acessar: "Qualquer pessoa" (protegido pelo Token Secreto)
 * 5. Copie a URL gerada (.../exec) e o mesmo Token para Configurações ->
 *    Google Drive (5 TB) na Área Exclusiva do Sistema SMM.
 * ============================================================================
 */

const SMM_DRIVE_ROOT_FOLDER = 'SMM_CH122_ACERVO';
const FALLBACK_TOKEN = ''; // Opcional: se não usar Script Properties, preencha aqui

function getBridgeToken_() {
  try {
    const p = PropertiesService.getScriptProperties().getProperty('SMM_BRIDGE_TOKEN');
    if (p && String(p).trim()) return String(p).trim();
  } catch (e) {}
  return String(FALLBACK_TOKEN || '').trim();
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateFolderPath_(segments) {
  let parent = DriveApp.getRootFolder();
  for (var i = 0; i < segments.length; i++) {
    var seg = String(segments[i] || '').replace(/[\\/:*?"<>|]/g, '_').trim();
    if (!seg) continue;
    var it = parent.getFoldersByName(seg);
    parent = it.hasNext() ? it.next() : parent.createFolder(seg);
  }
  return parent;
}

function buildFolderSegments_(category, refDate) {
  var catLabels = {
    planilhas: 'Planilhas_Geradas',
    avisos: 'Avisos_Mau_Tempo',
    meteoromarinha: 'Meteoromarinha',
    ship: 'Navios_SHIP',
    detalhe: 'Detalhes_Servico',
    carta_sinotica: 'Cartas_Sinoticas',
    cnpa: 'Alertas_CNPA',
    drive_lote: 'Rodadas_Consolidadas'
  };
  var months = {
    '01': '01_JANEIRO', '02': '02_FEVEREIRO', '03': '03_MARCO', '04': '04_ABRIL',
    '05': '05_MAIO', '06': '06_JUNHO', '07': '07_JULHO', '08': '08_AGOSTO',
    '09': '09_SETEMBRO', '10': '10_OUTUBRO', '11': '11_NOVEMBRO', '12': '12_DEZEMBRO'
  };
  var catDir = catLabels[category] || 'Outros';
  var dStr = String(refDate || '');
  var ym = dStr.match(/^(\d{4})-(\d{2})/);
  if (ym) {
    return [SMM_DRIVE_ROOT_FOLDER, catDir, ym[1], months[ym[2]] || ym[2]];
  }
  var yr = String(new Date().getFullYear());
  var mm = ('0' + (new Date().getMonth() + 1)).slice(-2);
  return [SMM_DRIVE_ROOT_FOLDER, catDir, yr, months[mm] || mm];
}

function doGet(e) {
  return jsonOut_({
    ok: true,
    service: 'SMM_Drive_Bridge',
    rootFolder: SMM_DRIVE_ROOT_FOLDER,
    tokenConfigured: Boolean(getBridgeToken_())
  });
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var payload = JSON.parse(raw);
    var expected = getBridgeToken_();
    if (!expected || String(payload.token || '').trim() !== expected) {
      return jsonOut_({ ok: false, error: 'UNAUTHORIZED_TOKEN' });
    }

    var action = String(payload.action || 'health');

    if (action === 'health') {
      var root = getOrCreateFolderPath_([SMM_DRIVE_ROOT_FOLDER]);
      return jsonOut_({
        ok: true,
        rootId: root.getId(),
        rootUrl: root.getUrl(),
        rootName: root.getName()
      });
    }

    if (action === 'upload') {
      var fileName = String(payload.fileName || ('arquivo_' + Date.now())).slice(0, 240);
      var mimeType = String(payload.mimeType || 'application/octet-stream');
      var b64 = String(payload.dataBase64 || '');
      if (!b64) return jsonOut_({ ok: false, error: 'EMPTY_DATA' });
      var bytes = Utilities.base64Decode(b64);
      var blob = Utilities.newBlob(bytes, mimeType, fileName);
      var folder = getOrCreateFolderPath_(buildFolderSegments_(payload.category, payload.refDate));

      var existing = folder.getFilesByName(fileName);
      while (existing.hasNext()) {
        try { existing.next().setTrashed(true); } catch (err) {}
      }
      var created = folder.createFile(blob);
      created.setDescription('SMM CH-12.2 | docKey=' + (payload.docKey || '') + ' | hash=' + (payload.contentHash || ''));
      return jsonOut_({
        ok: true,
        fileId: created.getId(),
        webUrl: created.getUrl(),
        folderName: folder.getName(),
        size: created.getSize()
      });
    }

    if (action === 'download') {
      var fid = String(payload.fileId || '').trim();
      if (!fid) return jsonOut_({ ok: false, error: 'MISSING_FILE_ID' });
      var f = DriveApp.getFileById(fid);
      var fBlob = f.getBlob();
      return jsonOut_({
        ok: true,
        fileName: f.getName(),
        mimeType: fBlob.getContentType() || 'application/octet-stream',
        dataBase64: Utilities.base64Encode(fBlob.getBytes())
      });
    }

    return jsonOut_({ ok: false, error: 'UNKNOWN_ACTION' });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}
