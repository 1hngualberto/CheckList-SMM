// =============================================================================
// MÓDULO 12 (v43.0): ARQUITETURA TURBO, LAZY-LOAD SEED 2026 & ODT NATIVO UNIVERSAL
// 1. Carregador sob demanda de 10-submoura-seed-2026.js (economia de ~220 KB no boot)
// 2. Telemetria discreta de performance + limpeza segura de cache temporário
// 3. Helpers ODF 1.2 (meta.xml + settings.xml) + Rasterizador Canvas PNG CIS
// 4. Geradores .ODT nativos para Sinais de Bandeira & Controle de Transmissões
// =============================================================================

const smmPerfStats = (typeof window !== 'undefined' && window.smmPerfStats) || {
  bootStartedAt: Date.now(),
  bootReadyMs: null,
  lastClickMs: null,
  maxClickMs: 0,
  clickSamples: [],
  pollsSkipped: 0,
  pollsFull: 0,
  chatPollsSkipped: 0,
  chatPollsDelta: 0,
  postsAvoided: 0,
  hiddenRendersSkipped: 0,
  subMouraSeedLoaded: typeof SMM_SUBMOURA_TX_SEED === 'object',
  subMouraLoadMs: null
};
if (typeof window !== 'undefined') window.smmPerfStats = smmPerfStats;

function registrarMetricaCliqueChecklistSMM(durationMs) {
  const ms = Math.max(0.1, Number(durationMs) || 0);
  smmPerfStats.lastClickMs = Number(ms.toFixed(1));
  if (ms > smmPerfStats.maxClickMs) smmPerfStats.maxClickMs = Number(ms.toFixed(1));
  smmPerfStats.clickSamples.push(smmPerfStats.lastClickMs);
  if (smmPerfStats.clickSamples.length > 25) smmPerfStats.clickSamples.shift();
}

function obterMediaCliqueChecklistSMM() {
  const arr = smmPerfStats.clickSamples || [];
  if (!arr.length) return null;
  return Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1));
}

let _smmSubMouraSeedPromise = null;
function garantirSubMouraSeedCarregadoSMM() {
  if (typeof SMM_SUBMOURA_TX_SEED === 'object' && typeof BRASAO_CHM_SGQ_DATA_URL === 'string') {
    smmPerfStats.subMouraSeedLoaded = true;
    return Promise.resolve(true);
  }
  if (_smmSubMouraSeedPromise) return _smmSubMouraSeedPromise;
  if (typeof document === 'undefined' || !document.head) return Promise.resolve(false);

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  _smmSubMouraSeedPromise = new Promise(resolve => {
    const s = document.createElement('script');
    s.src = 'assets/js/10-submoura-seed-2026.js?v=66.0';
    s.async = true;
    s.onload = () => {
      smmPerfStats.subMouraSeedLoaded = typeof SMM_SUBMOURA_TX_SEED === 'object';
      const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      smmPerfStats.subMouraLoadMs = Number(Math.max(1, t1 - t0).toFixed(1));
      if (typeof _subMouraBookCache === 'object' && _subMouraBookCache) _subMouraBookCache.sig = '';
      resolve(true);
    };
    s.onerror = () => {
      _smmSubMouraSeedPromise = null;
      resolve(false);
    };
    document.head.appendChild(s);
  });
  return _smmSubMouraSeedPromise;
}

function renderizarPainelPerfConfigSMM() {
  if (typeof document === 'undefined') return;
  const box = document.getElementById('cfgPerfMetricsBox');
  if (!box) return;
  const avg = obterMediaCliqueChecklistSMM();
  const lastTxt = smmPerfStats.lastClickMs != null ? `${smmPerfStats.lastClickMs} ms` : 'Clique no checklist para medir';
  const avgTxt = avg != null ? `${avg} ms (máx ${smmPerfStats.maxClickMs} ms)` : 'Sem amostras ainda';
  const histLen = (() => {
    try { return (localStorage.getItem(typeof HISTORY_KEY !== 'undefined' ? HISTORY_KEY : 'smm_history_days_v1') || '').length; }
    catch (e) { return 0; }
  })();
  const histKb = (histLen / 1024).toFixed(1);
  const seedStatus = (typeof SMM_SUBMOURA_TX_SEED === 'object')
    ? `Carregado sob demanda (${smmPerfStats.subMouraLoadMs != null ? smmPerfStats.subMouraLoadMs + ' ms' : 'em memória'})`
    : 'Aguardando uso (220 KB poupados no boot!)';
  const rtTxt = (typeof cloudSyncRealtimeConnected !== 'undefined' && cloudSyncRealtimeConnected)
    ? '🟢 WebSocket ativo (poll leve 20s)'
    : '🟡 Polling leve por timestamp (8s)';

  box.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:7px;">
      <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:7px;padding:7px 9px;">
        <div style="font-size:0.68rem;color:var(--text-muted);">Resposta do Checklist</div>
        <strong style="font-size:0.84rem;color:var(--success);">${lastTxt}</strong>
        <div style="font-size:0.66rem;color:var(--text-dim);">Média: ${avgTxt}</div>
      </div>
      <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:7px;padding:7px 9px;">
        <div style="font-size:0.68rem;color:var(--text-muted);">Economia de Rede (Sync)</div>
        <strong style="font-size:0.84rem;color:var(--accent);">${smmPerfStats.pollsSkipped} polls + ${smmPerfStats.postsAvoided} POSTs poupados</strong>
        <div style="font-size:0.66rem;color:var(--text-dim);">Chat incremental: ${smmPerfStats.chatPollsSkipped} sem tráfego</div>
      </div>
      <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:7px;padding:7px 9px;">
        <div style="font-size:0.68rem;color:var(--text-muted);">Renderização Inteligente</div>
        <strong style="font-size:0.84rem;color:var(--text);">${smmPerfStats.hiddenRendersSkipped} re-renders ocultos evitados</strong>
        <div style="font-size:0.66rem;color:var(--text-dim);">${rtTxt}</div>
      </div>
      <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:7px;padding:7px 9px;">
        <div style="font-size:0.68rem;color:var(--text-muted);">Acervo Seed &amp; Cache Local</div>
        <strong style="font-size:0.80rem;color:var(--text);">${seedStatus}</strong>
        <div style="font-size:0.66rem;color:var(--text-dim);">Histórico local: ${histKb} KB em cache</div>
      </div>
    </div>`;
}

async function limparCacheTemporarioPerfSMM() {
  // Limpa somente caches temporários de leitura/UI — NUNCA apaga estado, histórico, arquivos ou sessão!
  try { if (typeof smmHydratedTextCache !== 'undefined' && smmHydratedTextCache?.clear) smmHydratedTextCache.clear(); } catch (e) {}
  try { if (typeof _subMouraBookCache === 'object' && _subMouraBookCache) _subMouraBookCache = { sig: '', data: null }; } catch (e) {}
  try { if (typeof invalidarCacheHistoricoSMM === 'function') invalidarCacheHistoricoSMM(); } catch (e) {}
  try { if (typeof resetarCachesMotorV44SMM === 'function') resetarCachesMotorV44SMM(); } catch (e) {}
  try { if (typeof smmOpenMeteoCache !== 'undefined' && smmOpenMeteoCache?.clear) smmOpenMeteoCache.clear(); } catch (e) {}
  try {
    if (typeof caches !== 'undefined' && caches.keys) {
      const ks = await caches.keys();
      await Promise.all(ks.filter(k => k !== 'smm-ch122-shell-v66.0').map(k => caches.delete(k)));
    }
  } catch (e) {}
  renderizarPainelPerfConfigSMM();
  if (typeof mostrarToast === 'function') {
    mostrarToast('🧹 Cache temporário limpo com segurança (sessão, checklist e nuvem preservados)!');
  }
}

// -----------------------------------------------------------------------------
// HELPERS ODF 1.2 UNIVERSAIS (meta.xml + settings.xml)
// -----------------------------------------------------------------------------
function escapeXmlOdfV43(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function gerarMetaXmlOdfSMM(titulo = 'Documento SMM', criador = 'CH-12.2 / CHM — Sistema SMM') {
  const isoNow = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  return `<?xml version="1.0" encoding="UTF-8"?>
<office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" office:version="1.2">
  <office:meta>
    <meta:generator>Sistema Gestao Operacional SMM v43.0 (CHM/CH-12.2)</meta:generator>
    <dc:title>${escapeXmlOdfV43(titulo)}</dc:title>
    <meta:initial-creator>${escapeXmlOdfV43(criador)}</meta:initial-creator>
    <meta:creation-date>${isoNow}</meta:creation-date>
    <dc:date>${isoNow}</dc:date>
  </office:meta>
</office:document-meta>`;
}

function gerarSettingsXmlOdfSMM() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<office:document-settings xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:config="urn:oasis:names:tc:opendocument:xmlns:config:1.0" office:version="1.2">
  <office:settings>
    <config:config-item-set config:name="ooo:configuration-settings">
      <config:config-item config:name="PrinterPaperFromSetup" config:type="boolean">false</config:config-item>
      <config:config-item config:name="EmbedFonts" config:type="boolean">false</config:config-item>
    </config:config-item-set>
  </office:settings>
</office:document-settings>`;
}

// -----------------------------------------------------------------------------
// RASTERIZADOR CANVAS 2D PURO DE BANDEIRAS CIS (PNG EMBUTIDO PARA .ODT)
// -----------------------------------------------------------------------------
const _cisFlagPngCache = new Map();

function gerarPngMinimoFallbackSMM(w = 4, h = 4, r = 200, g = 30, b = 37) {
  // Codificador PNG RGBA sem compressão zlib (stored DEFLATE block) para ambiente headless sem Canvas
  const stride = 1 + w * 4;
  const raw = new Uint8Array(stride * h);
  for (let y = 0; y < h; y++) {
    const rowOff = y * stride;
    raw[rowOff] = 0; // filter None
    for (let x = 0; x < w; x++) {
      const p = rowOff + 1 + x * 4;
      raw[p] = r; raw[p + 1] = g; raw[p + 2] = b; raw[p + 3] = 255;
    }
  }
  const adler = (() => {
    let a = 1, b2 = 0;
    for (let i = 0; i < raw.length; i++) {
      a = (a + raw[i]) % 65521;
      b2 = (b2 + a) % 65521;
    }
    return ((b2 << 16) | a) >>> 0;
  })();
  const zlen = 2 + 5 + raw.length + 4;
  const zlib = new Uint8Array(zlen);
  zlib[0] = 0x78; zlib[1] = 0x01;
  zlib[2] = 0x01;
  zlib[3] = raw.length & 0xff; zlib[4] = (raw.length >>> 8) & 0xff;
  const nlen = (~raw.length) & 0xffff;
  zlib[5] = nlen & 0xff; zlib[6] = (nlen >>> 8) & 0xff;
  zlib.set(raw, 7);
  const av = new DataView(zlib.buffer, 7 + raw.length, 4);
  av.setUint32(0, adler, false);

  const mkChunk = (typeStr, payload) => {
    const out = new Uint8Array(12 + payload.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, payload.length, false);
    for (let i = 0; i < 4; i++) out[4 + i] = typeStr.charCodeAt(i);
    out.set(payload, 8);
    const crc = typeof crc32Uint8 === 'function' ? crc32Uint8(out.subarray(4, 8 + payload.length)) : 0;
    dv.setUint32(8 + payload.length, crc, false);
    return out;
  };
  const ihdr = new Uint8Array(13);
  const idv = new DataView(ihdr.buffer);
  idv.setUint32(0, w, false); idv.setUint32(4, h, false);
  ihdr[8] = 8; ihdr[9] = 6;
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const c1 = mkChunk('IHDR', ihdr), c2 = mkChunk('IDAT', zlib), c3 = mkChunk('IEND', new Uint8Array(0));
  const full = new Uint8Array(sig.length + c1.length + c2.length + c3.length);
  full.set(sig, 0); full.set(c1, sig.length); full.set(c2, sig.length + c1.length); full.set(c3, sig.length + c1.length + c2.length);
  return full;
}

function renderizarBandeiraCisPngBytesSMM(key, w = 240, h = 168) {
  const cacheKey = `${key}:${w}x${h}`;
  if (_cisFlagPngCache.has(cacheKey)) return _cisFlagPngCache.get(cacheKey);
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    const fb = gerarPngMinimoFallbackSMM();
    _cisFlagPngCache.set(cacheKey, fb);
    return fb;
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) {
    const fb = gerarPngMinimoFallbackSMM();
    _cisFlagPngCache.set(cacheKey, fb);
    return fb;
  }

  const sx = w / 60;
  const sy = h / 42;
  const strokeW = Math.max(1.5, 1.5 * sx);
  const pad = strokeW / 2;
  ctx.clearRect(0, 0, w, h);

  const tracePennant = () => {
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(w - pad, 12 * sy);
    ctx.lineTo(w - pad, 30 * sy);
    ctx.lineTo(pad, h - pad);
    ctx.closePath();
  };
  const strokePennant = () => {
    ctx.save();
    tracePennant();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = strokeW;
    ctx.stroke();
    ctx.restore();
  };
  const strokeRectBorder = () => {
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = strokeW;
    ctx.strokeRect(pad, pad, w - strokeW, h - strokeW);
    ctx.restore();
  };
  const fillStripe = (x0, y0, rw, rh, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x0 * sx, y0 * sy, rw * sx, rh * sy);
  };
  const drawPoly = (pts, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px * sx, py * sy);
      else ctx.lineTo(px * sx, py * sy);
    });
    ctx.closePath();
    ctx.fill();
  };

  const k = String(key || '').toUpperCase();
  const isPennant = k === 'RECON' || /^[0-9]$/.test(k);
  if (isPennant) {
    ctx.save();
    tracePennant();
    ctx.clip();
  }

  switch (k) {
    case 'RECON':
      fillStripe(0, 0, 12, 42, '#e11d25');
      fillStripe(12, 0, 12, 42, '#ffffff');
      fillStripe(24, 0, 12, 42, '#e11d25');
      fillStripe(36, 0, 12, 42, '#ffffff');
      fillStripe(48, 0, 12, 42, '#e11d25');
      break;
    case 'X':
      fillStripe(0, 0, 60, 42, '#ffffff');
      fillStripe(23, 0, 14, 42, '#0038a8');
      fillStripe(0, 15, 60, 12, '#0038a8');
      break;
    case 'T':
      fillStripe(0, 0, 20, 42, '#e11d25');
      fillStripe(20, 0, 20, 42, '#ffffff');
      fillStripe(40, 0, 20, 42, '#0038a8');
      break;
    case 'Y':
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      fillStripe(0, 0, 60, 42, '#ffd400');
      drawPoly([[-10, 12], [12, -10], [22, -10], [-10, 22]], '#e11d25');
      drawPoly([[-10, 32], [32, -10], [42, -10], [-10, 42]], '#e11d25');
      drawPoly([[0, 42], [52, -10], [62, -10], [10, 42]], '#e11d25');
      drawPoly([[20, 42], [70, -8], [70, 2], [30, 42]], '#e11d25');
      drawPoly([[40, 42], [70, 12], [70, 22], [50, 42]], '#e11d25');
      ctx.restore();
      break;
    case 'B':
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pad, pad);
      ctx.lineTo(w - pad, pad);
      ctx.lineTo(46 * sx, h / 2);
      ctx.lineTo(w - pad, h - pad);
      ctx.lineTo(pad, h - pad);
      ctx.closePath();
      ctx.fillStyle = '#e11d25';
      ctx.fill();
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = strokeW;
      ctx.stroke();
      ctx.restore();
      break;
    case 'C':
      fillStripe(0, 0, 60, 8.4, '#0038a8');
      fillStripe(0, 8.4, 60, 8.4, '#ffffff');
      fillStripe(0, 16.8, 60, 8.4, '#e11d25');
      fillStripe(0, 25.2, 60, 8.4, '#ffffff');
      fillStripe(0, 33.6, 60, 8.4, '#0038a8');
      break;
    case '0':
      fillStripe(0, 0, 20, 42, '#ffd400');
      fillStripe(20, 0, 20, 42, '#e11d25');
      fillStripe(40, 0, 20, 42, '#ffd400');
      break;
    case '1':
      fillStripe(0, 0, 60, 42, '#ffffff');
      ctx.fillStyle = '#e11d25';
      ctx.beginPath();
      ctx.arc(22 * sx, 21 * sy, 10 * sy, 0, Math.PI * 2);
      ctx.fill();
      break;
    case '2':
      fillStripe(0, 0, 60, 42, '#002b7f');
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(22 * sx, 21 * sy, 10 * sy, 0, Math.PI * 2);
      ctx.fill();
      break;
    case '3':
      fillStripe(0, 0, 20, 42, '#e11d25');
      fillStripe(20, 0, 20, 42, '#ffffff');
      fillStripe(40, 0, 20, 42, '#002b7f');
      break;
    case '4':
      fillStripe(0, 0, 60, 42, '#e11d25');
      fillStripe(17, 0, 10, 42, '#ffffff');
      fillStripe(0, 16, 60, 10, '#ffffff');
      break;
    case '5':
      fillStripe(0, 0, 30, 42, '#ffd400');
      fillStripe(30, 0, 30, 42, '#0038a8');
      break;
    case '6':
      fillStripe(0, 0, 60, 21, '#111111');
      fillStripe(0, 21, 60, 21, '#ffffff');
      break;
    case '7':
      fillStripe(0, 0, 60, 21, '#ffd400');
      fillStripe(0, 21, 60, 21, '#e11d25');
      break;
    case '8':
      fillStripe(0, 0, 60, 42, '#ffffff');
      fillStripe(17, 0, 10, 42, '#e11d25');
      fillStripe(0, 16, 60, 10, '#e11d25');
      break;
    case '9':
      fillStripe(0, 0, 30, 21, '#ffffff');
      fillStripe(30, 0, 30, 21, '#111111');
      fillStripe(0, 21, 30, 21, '#e11d25');
      fillStripe(30, 21, 30, 21, '#ffd400');
      break;
    default:
      fillStripe(0, 0, 60, 42, '#eeeeee');
      break;
  }

  if (isPennant) {
    ctx.restore();
    strokePennant();
  } else if (k !== 'B') {
    strokeRectBorder();
  }

  const dataUrl = canvas.toDataURL('image/png');
  const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
  let bytes;
  if (typeof atob === 'function') {
    const bin = atob(b64);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } else if (typeof Buffer !== 'undefined') {
    bytes = new Uint8Array(Buffer.from(b64, 'base64'));
  } else {
    bytes = gerarPngMinimoFallbackSMM();
  }
  _cisFlagPngCache.set(cacheKey, bytes);
  return bytes;
}

// -----------------------------------------------------------------------------
// GERADOR .ODT NATIVO: SINAIS DE BANDEIRA (CIS) — 1 PÁGINA A4 FIEL AO OFICIAL
// -----------------------------------------------------------------------------
function gerarBlobOdtBandeirasNativoSMM(flagsState) {
  if (typeof gerarBlobZip !== 'function') throw new Error('gerarBlobZip indisponível');
  const enc = new TextEncoder();
  const now = new Date();
  const fState = flagsState || (typeof state !== 'undefined' ? state?.flags : null) || {};
  const dtIso = fState.date || (typeof formatDateISO === 'function' ? formatDateISO(new Date(Date.now() + 86400000)) : '2026-12-25');
  const dStr = typeof formatDateMilBarra === 'function' ? formatDateMilBarra(dtIso) : dtIso;

  const usedFlags = new Set();
  const makeCisItem = (arr, code) => (typeof findCis === 'function' ? findCis(arr, code) : { code: code || '', flags: ['RECON'], desc: String(code || '') });

  const blk08 = {
    t: makeCisItem(typeof CIS_TEMPO !== 'undefined' ? CIS_TEMPO : [], fState.h0800?.tempo),
    d: makeCisItem(typeof CIS_VENTO_DIR !== 'undefined' ? CIS_VENTO_DIR : [], fState.h0800?.dir),
    i: makeCisItem(typeof CIS_VENTO_INT !== 'undefined' ? CIS_VENTO_INT : [], fState.h0800?.int)
  };
  const blk13 = {
    t: makeCisItem(typeof CIS_TEMPO !== 'undefined' ? CIS_TEMPO : [], fState.h1300?.tempo),
    d: makeCisItem(typeof CIS_VENTO_DIR !== 'undefined' ? CIS_VENTO_DIR : [], fState.h1300?.dir),
    i: makeCisItem(typeof CIS_VENTO_INT !== 'undefined' ? CIS_VENTO_INT : [], fState.h1300?.int)
  };

  [blk08, blk13].forEach(b => {
    [...(b.t.flags || []), ...(b.d.flags || []), ...(b.i.flags || [])].forEach(k => usedFlags.add(String(k).toUpperCase()));
  });

  const stripSubTableXml = (keys, subIdx) => {
    const ks = Array.isArray(keys) && keys.length ? keys : ['RECON'];
    const colStyle = ks.length >= 5 ? 'CF5' : 'CF4';
    const colsXml = ks.map(() => `<table:table-column table:style-name="${colStyle}"/>`).join('');
    const imgCells = ks.map((k, j) => {
      const uk = String(k).toUpperCase();
      return `<table:table-cell table:style-name="CeNoBdr"><text:p text:style-name="PFlagImg"><draw:frame draw:style-name="FrFlag" draw:name="Flag_${subIdx}_${j}_${escapeXmlOdfV43(uk)}" text:anchor-type="as-char" svg:width="1.65cm" svg:height="1.155cm"><draw:image xlink:href="Pictures/flag_${escapeXmlOdfV43(uk)}.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/></draw:frame></text:p></table:table-cell>`;
    }).join('');
    const lblCells = ks.map(k => `<table:table-cell table:style-name="CeNoBdr"><text:p text:style-name="PFlagLbl">${escapeXmlOdfV43(k)}</text:p></table:table-cell>`).join('');
    return `<table:table table:name="SubFlags_${subIdx}" table:style-name="TblSub">${colsXml}<table:table-row>${imgCells}</table:table-row><table:table-row>${lblCells}</table:table-row></table:table>`;
  };

  let subSeq = 0;
  const buildBlockXml = (horaLbl, b) => {
    const makeSection = (secName, item) => `
      <table:table-row>
        <table:table-cell table:style-name="CeSec" table:number-columns-spanned="2"><text:p text:style-name="PSecHdr">${escapeXmlOdfV43(secName)}</text:p></table:table-cell>
        <table:covered-table-cell/>
      </table:table-row>
      <table:table-row>
        <table:table-cell table:style-name="CeBox">${stripSubTableXml(item.flags, ++subSeq)}</table:table-cell>
        <table:table-cell table:style-name="CeBox"><text:p text:style-name="PDesc">${escapeXmlOdfV43(item.desc)}</text:p></table:table-cell>
      </table:table-row>`;
    return `
      <text:p text:style-name="PTitBand">SINAIS DE BANDEIRA PARA O DIA ${escapeXmlOdfV43(dStr)} – ${escapeXmlOdfV43(horaLbl)} &quot;P&quot;</text:p>
      <table:table table:name="Bandeiras_${horaLbl}" table:style-name="TblMain">
        <table:table-column table:style-name="CMainL"/><table:table-column table:style-name="CMainR"/>
        ${makeSection('TEMPO', b.t)}
        ${makeSection('VENTO – DIREÇÃO', b.d)}
        ${makeSection('VENTO – INTENSIDADE', b.i)}
      </table:table>
      <text:p text:style-name="PRef">Referência: Código Internacional de Sinais.</text:p>`;
  };

  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Times New Roman" svg:font-family="&apos;Times New Roman&apos;" style:font-family-generic="roman" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:styles>
    <style:style style:name="Standard" style:family="paragraph" style:class="text">
      <style:text-properties style:font-name="Times New Roman" fo:font-size="11pt" fo:color="#000000"/>
    </style:style>
  </office:styles>
  <office:automatic-styles>
    <style:page-layout style:name="PmBand">
      <style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="1.35cm" fo:margin-bottom="1.25cm" fo:margin-left="1.7cm" fo:margin-right="1.7cm"/>
    </style:page-layout>
  </office:automatic-styles>
  <office:master-styles>
    <style:master-page style:name="Standard" style:page-layout-name="PmBand"/>
  </office:master-styles>
</office:document-styles>`;

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Times New Roman" svg:font-family="&apos;Times New Roman&apos;" style:font-family-generic="roman" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:automatic-styles>
    <style:style style:name="TblMain" style:family="table"><style:table-properties style:width="17.6cm" table:align="center" table:border-model="collapsing"/></style:style>
    <style:style style:name="TblSub" style:family="table"><style:table-properties table:align="left" table:border-model="collapsing"/></style:style>
    <style:style style:name="CMainL" style:family="table-column"><style:table-column-properties style:column-width="11.44cm"/></style:style>
    <style:style style:name="CMainR" style:family="table-column"><style:table-column-properties style:column-width="6.16cm"/></style:style>
    <style:style style:name="CF4" style:family="table-column"><style:table-column-properties style:column-width="2.00cm"/></style:style>
    <style:style style:name="CF5" style:family="table-column"><style:table-column-properties style:column-width="1.95cm"/></style:style>
    <style:style style:name="CeSec" style:family="table-cell"><style:table-cell-properties fo:background-color="#FFFFFF" fo:border="0.75pt solid #000000" fo:padding="0.10cm" style:vertical-align="middle"/></style:style>
    <style:style style:name="CeBox" style:family="table-cell"><style:table-cell-properties fo:background-color="#FFFFFF" fo:border="0.75pt solid #000000" fo:padding-top="0.14cm" fo:padding-bottom="0.14cm" fo:padding-left="0.18cm" fo:padding-right="0.18cm" style:vertical-align="middle"/></style:style>
    <style:style style:name="CeNoBdr" style:family="table-cell"><style:table-cell-properties fo:border="none" fo:padding-left="0.06cm" fo:padding-right="0.10cm" fo:padding-top="0.02cm" fo:padding-bottom="0.02cm"/></style:style>
    <style:style style:name="PTitBand" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-top="0.22cm" fo:margin-bottom="0.22cm"/><style:text-properties style:font-name="Times New Roman" fo:font-size="12pt" fo:font-weight="bold" fo:color="#000000"/></style:style>
    <style:style style:name="PSecHdr" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Times New Roman" fo:font-size="11pt" fo:font-weight="bold" fo:color="#000000"/></style:style>
    <style:style style:name="PDesc" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Times New Roman" fo:font-size="11pt" fo:font-weight="bold" fo:color="#000000"/></style:style>
    <style:style style:name="PRef" style:family="paragraph"><style:paragraph-properties fo:margin-top="0.12cm" fo:margin-bottom="0.34cm"/><style:text-properties style:font-name="Times New Roman" fo:font-size="9.5pt" fo:color="#000000"/></style:style>
    <style:style style:name="PFlagImg" style:family="paragraph"><style:paragraph-properties fo:text-align="left"/></style:style>
    <style:style style:name="PFlagLbl" style:family="paragraph"><style:paragraph-properties fo:text-align="left" fo:margin-top="0.04cm"/><style:text-properties style:font-name="Times New Roman" fo:font-size="9pt" fo:font-weight="bold" fo:color="#000000"/></style:style>
    <style:style style:name="FrFlag" style:family="graphic"><style:graphic-properties style:vertical-pos="middle"/></style:style>
  </office:automatic-styles>
  <office:body>
    <office:text>
      ${buildBlockXml('0800', blk08)}
      <text:p text:style-name="PRef"/>
      ${buildBlockXml('1300', blk13)}
    </office:text>
  </office:body>
</office:document-content>`;

  const manifestEntries = [
    `<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>`,
    `<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="settings.xml" manifest:media-type="text/xml"/>`
  ];
  const entries = [
    { path: 'mimetype', bytes: enc.encode('application/vnd.oasis.opendocument.text'), date: now },
    { path: 'content.xml', bytes: enc.encode(contentXml), date: now },
    { path: 'styles.xml', bytes: enc.encode(stylesXml), date: now },
    { path: 'meta.xml', bytes: enc.encode(gerarMetaXmlOdfSMM(`Sinais de Bandeira ${dStr}`)), date: now },
    { path: 'settings.xml', bytes: enc.encode(gerarSettingsXmlOdfSMM()), date: now }
  ];

  Array.from(usedFlags).forEach(fk => {
    const picPath = `Pictures/flag_${fk}.png`;
    const pngBytes = renderizarBandeiraCisPngBytesSMM(fk, 240, 168);
    entries.push({ path: picPath, bytes: pngBytes, date: now });
    manifestEntries.push(`<manifest:file-entry manifest:full-path="${escapeXmlOdfV43(picPath)}" manifest:media-type="image/png"/>`);
  });

  const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  ${manifestEntries.join('\n  ')}
</manifest:manifest>`;
  entries.push({ path: 'META-INF/manifest.xml', bytes: enc.encode(manifestXml), date: now });

  const zipBlob = gerarBlobZip(entries);
  return new Blob([zipBlob], { type: 'application/vnd.oasis.opendocument.text' });
}

// -----------------------------------------------------------------------------
// GERADOR .ODT NATIVO: CONTROLE DE TRANSMISSÕES (FIEL A 20dez2026.odt — SEM OF)
// -----------------------------------------------------------------------------
function gerarBlobOdtTransmissoesNativoSMM(emBranco = false, dateOverrideIso = '') {
  if (typeof gerarBlobZip !== 'function') throw new Error('gerarBlobZip indisponível');
  const enc = new TextEncoder();
  const now = new Date();
  const txDateIso = (dateOverrideIso && /^\d{4}-\d{2}-\d{2}$/.test(dateOverrideIso))
    ? dateOverrideIso
    : ((typeof state !== 'undefined' && state?.txDate) ? state.txDate : '');
  const lista = (typeof state !== 'undefined' && Array.isArray(state?.bpmes))
    ? state.bpmes.filter(b => b && b.inControl && (typeof bpmeAtivaNoDiaSMM === 'function' ? bpmeAtivaNoDiaSMM(b, txDateIso) : true))
    : [];
  const m = (typeof state !== 'undefined' && state?.txMeta) ? state.txMeta : {};
  const dtBr = typeof formatDateBR === 'function' ? formatDateBR(txDateIso) : txDateIso;
  const usaEmail = typeof canalUsaEmailOuSite === 'function' ? canalUsaEmailOuSite : c => /e-mail|site/i.test(String(c || ''));
  const usaRecim = typeof canalUsaRecim === 'function' ? canalUsaRecim : c => /recim/i.test(String(c || ''));

  const bpmeRowsXml = lista.map((b, i) => {
    const isRes = String(b.sigilo || 'OST').toUpperCase() === 'RES';
    const pLeft = isRes ? 'PResLeft' : 'PCellLeft';
    const pCtr = isRes ? 'PResCtr' : 'PCellCtr';
    const emTxt = usaEmail(b.canal) ? (emBranco ? '' : (b.emailTimeZ || '')) : '-';
    const recTxt = usaRecim(b.canal) ? (emBranco ? '' : (b.recimTimeZ || '')) : '-';
    const secTxt = usaRecim(b.canal) ? (emBranco ? '' : (b.secomDateTime || '')) : '-';
    return `<table:table-row>
      <table:table-cell table:style-name="CeData"><text:p text:style-name="PCellCtr">${i + 1}</text:p></table:table-cell>
      <table:table-cell table:style-name="CeData"><text:p text:style-name="${pLeft}">${escapeXmlOdfV43(b.sol || '')}</text:p></table:table-cell>
      <table:table-cell table:style-name="CeData"><text:p text:style-name="${pCtr}">${escapeXmlOdfV43(b.sigilo || 'OST')}</text:p></table:table-cell>
      <table:table-cell table:style-name="CeData"><text:p text:style-name="${pCtr}">PME</text:p></table:table-cell>
      <table:table-cell table:style-name="CeData"><text:p text:style-name="${pLeft}">${escapeXmlOdfV43(b.canal || '')}</text:p></table:table-cell>
      <table:table-cell table:style-name="CeData"><text:p text:style-name="PCellCtr">${escapeXmlOdfV43(emTxt)}</text:p></table:table-cell>
      <table:table-cell table:style-name="CeData"><text:p text:style-name="PCellCtr">${escapeXmlOdfV43(recTxt)}</text:p></table:table-cell>
      <table:table-cell table:style-name="CeData"><text:p text:style-name="PCellCtr">${escapeXmlOdfV43(secTxt)}</text:p></table:table-cell>
    </table:table-row>`;
  }).join('');

  const pMultilineXml = (rawTxt, styleName = 'PFoot') => {
    const lines = String(rawTxt || '').split(/\r?\n/);
    return lines.map(ln => `<text:p text:style-name="${styleName}">${escapeXmlOdfV43(ln)}</text:p>`).join('');
  };

  const cMet12 = emBranco ? '12 –' : (m.met12 || '12 –');
  const cMet18 = emBranco ? '18 –' : (m.met18 || '18 –');
  const cMet00 = emBranco ? '00 –' : (m.met00 || '00 –');
  const cS1930 = emBranco ? '19:30 –\nIRIDIUM –' : (m.safety1930 || '19:30 –\nIRIDIUM –');
  const cS0730 = emBranco ? '07:30 –\nIRIDIUM –' : (m.safety0730 || '07:30 –\nIRIDIUM –');
  const cAvisos = emBranco ? '' : (m.avisos || 'NIL.');

  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Arial" svg:font-family="Arial" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:styles>
    <style:style style:name="Standard" style:family="paragraph" style:class="text">
      <style:text-properties style:font-name="Arial" fo:font-size="8pt" fo:color="#000000"/>
    </style:style>
  </office:styles>
  <office:automatic-styles>
    <style:page-layout style:name="PmTx">
      <style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="1.0cm" fo:margin-bottom="1.0cm" fo:margin-left="1.45cm" fo:margin-right="1.45cm"/>
    </style:page-layout>
  </office:automatic-styles>
  <office:master-styles>
    <style:master-page style:name="Standard" style:page-layout-name="PmTx"/>
  </office:master-styles>
</office:document-styles>`;

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Arial" svg:font-family="Arial" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:automatic-styles>
    <style:style style:name="TblTx" style:family="table"><style:table-properties style:width="18.00cm" table:align="center" table:border-model="collapsing"/></style:style>
    <style:style style:name="T1C1" style:family="table-column"><style:table-column-properties style:column-width="0.85cm"/></style:style>
    <style:style style:name="T1C2" style:family="table-column"><style:table-column-properties style:column-width="3.55cm"/></style:style>
    <style:style style:name="T1C3" style:family="table-column"><style:table-column-properties style:column-width="1.25cm"/></style:style>
    <style:style style:name="T1C4" style:family="table-column"><style:table-column-properties style:column-width="1.55cm"/></style:style>
    <style:style style:name="T1C5" style:family="table-column"><style:table-column-properties style:column-width="3.75cm"/></style:style>
    <style:style style:name="T1C6" style:family="table-column"><style:table-column-properties style:column-width="1.75cm"/></style:style>
    <style:style style:name="T1C7" style:family="table-column"><style:table-column-properties style:column-width="1.75cm"/></style:style>
    <style:style style:name="T1C8" style:family="table-column"><style:table-column-properties style:column-width="3.55cm"/></style:style>
    <style:style style:name="T2C1" style:family="table-column"><style:table-column-properties style:column-width="2.15cm"/></style:style>
    <style:style style:name="T2C2" style:family="table-column"><style:table-column-properties style:column-width="2.15cm"/></style:style>
    <style:style style:name="T2C3" style:family="table-column"><style:table-column-properties style:column-width="2.15cm"/></style:style>
    <style:style style:name="T2C4" style:family="table-column"><style:table-column-properties style:column-width="4.65cm"/></style:style>
    <style:style style:name="T2C5" style:family="table-column"><style:table-column-properties style:column-width="4.65cm"/></style:style>
    <style:style style:name="T2C6" style:family="table-column"><style:table-column-properties style:column-width="2.25cm"/></style:style>
    <style:style style:name="CeDark" style:family="table-cell"><style:table-cell-properties fo:background-color="#595959" fo:border="0.75pt solid #000000" fo:padding="0.09cm" style:vertical-align="middle"/></style:style>
    <style:style style:name="CeGray" style:family="table-cell"><style:table-cell-properties fo:background-color="#B7B7B7" fo:border="0.75pt solid #000000" fo:padding="0.07cm" style:vertical-align="middle"/></style:style>
    <style:style style:name="CeData" style:family="table-cell"><style:table-cell-properties fo:background-color="#FFFFFF" fo:border="0.75pt solid #000000" fo:padding-top="0.06cm" fo:padding-bottom="0.06cm" fo:padding-left="0.09cm" fo:padding-right="0.09cm" style:vertical-align="middle"/></style:style>
    <style:style style:name="CeFoot" style:family="table-cell"><style:table-cell-properties fo:background-color="#FFFFFF" fo:border="0.75pt solid #000000" fo:padding="0.09cm" style:vertical-align="top"/></style:style>
    <style:style style:name="CeFootMid" style:family="table-cell"><style:table-cell-properties fo:background-color="#FFFFFF" fo:border="0.75pt solid #000000" fo:padding="0.09cm" style:vertical-align="middle"/></style:style>
    <style:style style:name="PHdrW" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Arial" fo:font-size="8.2pt" fo:font-weight="bold" fo:color="#FFFFFF"/></style:style>
    <style:style style:name="PHdrG" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Arial" fo:font-size="7.6pt" fo:font-weight="bold" fo:color="#000000"/></style:style>
    <style:style style:name="PCellLeft" style:family="paragraph"><style:paragraph-properties fo:text-align="left"/><style:text-properties style:font-name="Arial" fo:font-size="8pt" fo:color="#000000"/></style:style>
    <style:style style:name="PCellCtr" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Arial" fo:font-size="8pt" fo:color="#000000"/></style:style>
    <style:style style:name="PResLeft" style:family="paragraph"><style:paragraph-properties fo:text-align="left"/><style:text-properties style:font-name="Arial" fo:font-size="8pt" fo:font-weight="bold" fo:color="#C00000"/></style:style>
    <style:style style:name="PResCtr" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Arial" fo:font-size="8pt" fo:font-weight="bold" fo:color="#C00000"/></style:style>
    <style:style style:name="PFoot" style:family="paragraph"><style:paragraph-properties fo:text-align="left"/><style:text-properties style:font-name="Arial" fo:font-size="7.6pt" fo:color="#000000"/></style:style>
    <style:style style:name="PFootCtrB" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Arial" fo:font-size="8pt" fo:font-weight="bold" fo:color="#000000"/></style:style>
  </office:automatic-styles>
  <office:body>
    <office:text>
      <table:table table:name="TabelaTransmissoes" table:style-name="TblTx">
        <table:table-column table:style-name="T1C1"/><table:table-column table:style-name="T1C2"/>
        <table:table-column table:style-name="T1C3"/><table:table-column table:style-name="T1C4"/>
        <table:table-column table:style-name="T1C5"/><table:table-column table:style-name="T1C6"/>
        <table:table-column table:style-name="T1C7"/><table:table-column table:style-name="T1C8"/>
        <table:table-row>
          <table:table-cell table:style-name="CeDark" table:number-columns-spanned="6"><text:p text:style-name="PHdrW">CONTROLE DE TRANSMISSÃO DO METEOROMARINHA E PREVISÕES ESPECIAIS (HORÁRIO HMG)</text:p></table:table-cell>
          <table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/>
          <table:table-cell table:style-name="CeDark" table:number-columns-spanned="2"><text:p text:style-name="PHdrW">DATA: ${escapeXmlOdfV43(dtBr)}</text:p></table:table-cell>
          <table:covered-table-cell/>
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeGray" table:number-rows-spanned="2"><text:p text:style-name="PHdrG">NR</text:p></table:table-cell>
          <table:table-cell table:style-name="CeGray" table:number-rows-spanned="2"><text:p text:style-name="PHdrG">PME</text:p></table:table-cell>
          <table:table-cell table:style-name="CeGray" table:number-rows-spanned="2"><text:p text:style-name="PHdrG">SIGILO</text:p></table:table-cell>
          <table:table-cell table:style-name="CeGray" table:number-rows-spanned="2"><text:p text:style-name="PHdrG">PRODUTO</text:p></table:table-cell>
          <table:table-cell table:style-name="CeGray" table:number-rows-spanned="2"><text:p text:style-name="PHdrG">CANAL DE TRANSMISSÃO</text:p></table:table-cell>
          <table:table-cell table:style-name="CeGray" table:number-columns-spanned="2"><text:p text:style-name="PHdrG">HORÁRIOS</text:p></table:table-cell>
          <table:covered-table-cell/>
          <table:table-cell table:style-name="CeGray"><text:p text:style-name="PHdrG">DATA-HORA</text:p></table:table-cell>
        </table:table-row>
        <table:table-row>
          <table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/>
          <table:table-cell table:style-name="CeGray"><text:p text:style-name="PHdrG">E-MAIL</text:p></table:table-cell>
          <table:table-cell table:style-name="CeGray"><text:p text:style-name="PHdrG">RECIM</text:p></table:table-cell>
          <table:table-cell table:style-name="CeGray"><text:p text:style-name="PHdrG">RECIBO RECIM</text:p></table:table-cell>
        </table:table-row>
        ${bpmeRowsXml}
      </table:table>
      <table:table table:name="TabelaRodapeTx" table:style-name="TblTx">
        <table:table-column table:style-name="T2C1"/><table:table-column table:style-name="T2C2"/>
        <table:table-column table:style-name="T2C3"/><table:table-column table:style-name="T2C4"/>
        <table:table-column table:style-name="T2C5"/><table:table-column table:style-name="T2C6"/>
        <table:table-row>
          <table:table-cell table:style-name="CeDark"><text:p text:style-name="PHdrW">ATÉ 17:30Z</text:p></table:table-cell>
          <table:table-cell table:style-name="CeDark"><text:p text:style-name="PHdrW">ATÉ 23:30Z</text:p></table:table-cell>
          <table:table-cell table:style-name="CeDark"><text:p text:style-name="PHdrW">ATÉ 05:30Z</text:p></table:table-cell>
          <table:table-cell table:style-name="CeDark"><text:p text:style-name="PHdrW">SAFETYNET–ENTRE 19:25Z E 19:30Z</text:p></table:table-cell>
          <table:table-cell table:style-name="CeDark"><text:p text:style-name="PHdrW">SAFETYNET–ENTRE 07:25 E 07:30Z</text:p></table:table-cell>
          <table:table-cell table:style-name="CeDark"><text:p text:style-name="PHdrW">AVISOS</text:p></table:table-cell>
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeFoot">${pMultilineXml(cMet12)}</table:table-cell>
          <table:table-cell table:style-name="CeFoot">${pMultilineXml(cMet18)}</table:table-cell>
          <table:table-cell table:style-name="CeFoot">${pMultilineXml(cMet00)}</table:table-cell>
          <table:table-cell table:style-name="CeFoot">${pMultilineXml(cS1930)}</table:table-cell>
          <table:table-cell table:style-name="CeFoot">${pMultilineXml(cS0730)}</table:table-cell>
          <table:table-cell table:style-name="CeFootMid"><text:p text:style-name="PFootCtrB">${escapeXmlOdfV43(cAvisos)}</text:p></table:table-cell>
        </table:table-row>
      </table:table>
    </office:text>
  </office:body>
</office:document-content>`;

  const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="settings.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`;

  const entries = [
    { path: 'mimetype', bytes: enc.encode('application/vnd.oasis.opendocument.text'), date: now },
    { path: 'content.xml', bytes: enc.encode(contentXml), date: now },
    { path: 'styles.xml', bytes: enc.encode(stylesXml), date: now },
    { path: 'meta.xml', bytes: enc.encode(gerarMetaXmlOdfSMM(`Controle de Transmissoes ${dtBr}`)), date: now },
    { path: 'settings.xml', bytes: enc.encode(gerarSettingsXmlOdfSMM()), date: now },
    { path: 'META-INF/manifest.xml', bytes: enc.encode(manifestXml), date: now }
  ];
  const zipBlob = gerarBlobZip(entries);
  return new Blob([zipBlob], { type: 'application/vnd.oasis.opendocument.text' });
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('load', () => {
    const t0 = typeof smmPerfStats.bootStartedAt === 'number' ? smmPerfStats.bootStartedAt : Date.now();
    smmPerfStats.bootReadyMs = Math.max(1, Date.now() - t0);
  });
}

// =============================================================================
// LAZY-LOAD MODULAR SOB DEMANDA (v65.0): CARTA SINÓTICA, CONTINGÊNCIA MM & MANUAL
// Economiza ~510 KB de parse/CSS no boot mantendo 100% do SW offline intacto
// =============================================================================
(function (global) {
  'use strict';
  if (typeof document === 'undefined') return;

  const _cssLoadedV65 = new Map();
  const _scriptLoadedV65 = new Map();
  const _groupLoadedV65 = new Map();

  function garantirCssCarregadoSMM(href) {
    if (!href) return Promise.resolve(false);
    if (_cssLoadedV65.has(href)) return _cssLoadedV65.get(href);
    const existing = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find(l => (l.getAttribute('href') || '').includes(href.split('?')[0]));
    if (existing) {
      const p = Promise.resolve(true);
      _cssLoadedV65.set(href, p);
      return p;
    }
    const p = new Promise(resolve => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      l.onload = () => resolve(true);
      l.onerror = () => resolve(false);
      (document.head || document.documentElement).appendChild(l);
    });
    _cssLoadedV65.set(href, p);
    return p;
  }

  function garantirScriptCarregadoSMM(src) {
    if (!src) return Promise.resolve(false);
    if (_scriptLoadedV65.has(src)) return _scriptLoadedV65.get(src);
    const base = src.split('?')[0];
    const existing = Array.from(document.querySelectorAll('script[src]')).find(s => (s.getAttribute('src') || '').includes(base));
    if (existing && existing.dataset.loaded === '1') {
      const p = Promise.resolve(true);
      _scriptLoadedV65.set(src, p);
      return p;
    }
    const p = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = () => {
        s.dataset.loaded = '1';
        resolve(true);
      };
      s.onerror = () => {
        _scriptLoadedV65.delete(src);
        reject(new Error(`Falha ao carregar módulo ${src}`));
      };
      (document.body || document.head || document.documentElement).appendChild(s);
    });
    _scriptLoadedV65.set(src, p);
    return p;
  }

  const LAZY_GROUPS_V65 = {
    sinotica: {
      css: ['assets/css/smm-carta-sinotica.css?v=65.0'],
      scripts: [
        'assets/js/33-carta-sinotica-vgf-v59.js?v=65.0',
        'assets/js/34-carta-sinotica-pgen-v60.js?v=65.0',
        'assets/js/30-carta-sinotica-v59.js?v=65.0'
      ]
    },
    contingencia: {
      css: [],
      scripts: ['assets/js/25-meteoro-contingencia-v57.js?v=65.0']
    },
    manual: {
      css: [],
      scripts: ['assets/js/35-manual-sistema-v64.js?v=65.0']
    }
  };

  function garantirModuloLazyCarregadoSMM(key) {
    const cfg = LAZY_GROUPS_V65[key];
    if (!cfg) return Promise.resolve(false);
    if (_groupLoadedV65.has(key)) return _groupLoadedV65.get(key);
    const p = (async () => {
      await Promise.all((cfg.css || []).map(garantirCssCarregadoSMM));
      for (let i = 0; i < (cfg.scripts || []).length; i++) {
        await garantirScriptCarregadoSMM(cfg.scripts[i]);
      }
      return true;
    })().catch(err => {
      _groupLoadedV65.delete(key);
      throw err;
    });
    _groupLoadedV65.set(key, p);
    return p;
  }

  // Stub 1: Carta Sinótica
  if (typeof global.renderizarModuloCartaSinoticaV59 !== 'function') {
    const stubSinotica = function _stubRenderCartaSinoticaV65(...args) {
      const root = document.getElementById('smmCartaSinoticaRootV59');
      if (root && !root.dataset.smmSinLoading) {
        root.dataset.smmSinLoading = '1';
        root.innerHTML = `<div class="panel" style="padding:26px;text-align:center;"><div style="font-size:1rem;font-weight:800;color:var(--accent);">🗺️ Carregando módulo Carta Sinótica (PGEN / Isóbaras / .VGF)...</div><div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">Carregado sob demanda para manter a abertura do sistema instantânea.</div></div>`;
      }
      return garantirModuloLazyCarregadoSMM('sinotica')
        .then(() => {
          if (typeof global.renderizarModuloCartaSinoticaV59 === 'function' && global.renderizarModuloCartaSinoticaV59 !== stubSinotica && !global.renderizarModuloCartaSinoticaV59.__smmLazyStub) {
            return global.renderizarModuloCartaSinoticaV59(...args);
          }
          return null;
        })
        .catch(() => {
          if (typeof global.mostrarToast === 'function') global.mostrarToast('❌ Falha ao carregar módulo Carta Sinótica.');
        });
    };
    stubSinotica.__smmLazyStub = true;
    global.renderizarModuloCartaSinoticaV59 = stubSinotica;
  }

  // Stub 2: Central de Contingência do Meteoromarinha
  if (typeof global.atualizarBadgesContingenciaSMM !== 'function') {
    const stubBadgesCont = function _stubBadgesContV65() {
      try {
        const st = typeof global.getSmmStateV45 === 'function' ? global.getSmmStateV45() : global.state;
        const c = st?.mmContingencia;
        const ativo = Boolean(c && c.active && c.parsed);
        const label = ativo ? `${c.roundHoraZ || '00'}Z` : '';
        const setB = (id, txt, show) => {
          const el = document.getElementById(id);
          if (!el) return;
          el.textContent = txt;
          el.style.display = show ? '' : 'none';
        };
        setB('badgeNavMmContingencia', label ? `${label} PRONTO` : 'OFF', ativo);
        setB('dsbBadgeMmContingencia', label, ativo);
        setB('badgeChkMmContingencia', label ? `Contingência ${label}` : '', ativo);
      } catch (_) {}
    };
    stubBadgesCont.__smmLazyStub = true;
    global.atualizarBadgesContingenciaSMM = stubBadgesCont;
  }

  function _envolverSyncPosContingenciaV65() {
    ['abrirModalContingenciaMeteoroSMM', 'fecharModalContingenciaMeteoroSMM'].forEach(fnName => {
      const real = global[fnName];
      if (typeof real !== 'function' || real.__smmLazyStub || real.__smmNavWrappedV65) return;
      const w = function (...args) {
        const res = real.apply(this, args);
        if (typeof global.sincronizarEstadoNavV51 === 'function') {
          setTimeout(global.sincronizarEstadoNavV51, 25);
        }
        return res;
      };
      w.__smmNavWrappedV65 = true;
      global[fnName] = w;
    });
  }

  if (typeof global.abrirModalContingenciaMeteoroSMM !== 'function') {
    const stubAbrirCont = function _stubAbrirContV65(...args) {
      return garantirModuloLazyCarregadoSMM('contingencia')
        .then(() => {
          _envolverSyncPosContingenciaV65();
          const fn = global.abrirModalContingenciaMeteoroSMM;
          if (typeof fn === 'function' && fn !== stubAbrirCont && !fn.__smmLazyStub) {
            return fn(...args);
          }
          return null;
        })
        .catch(() => {
          if (typeof global.mostrarToast === 'function') global.mostrarToast('❌ Falha ao carregar Central de Contingência MM.');
        });
    };
    stubAbrirCont.__smmLazyStub = true;
    global.abrirModalContingenciaMeteoroSMM = stubAbrirCont;
  }

  if (typeof global.fecharModalContingenciaMeteoroSMM !== 'function') {
    const stubFecharCont = function _stubFecharContV65() {
      document.getElementById('mmContingenciaBackdrop')?.classList.remove('open');
      if (typeof global.sincronizarEstadoNavV51 === 'function') setTimeout(global.sincronizarEstadoNavV51, 25);
    };
    stubFecharCont.__smmLazyStub = true;
    global.fecharModalContingenciaMeteoroSMM = stubFecharCont;
  }

  // Stub 3: Manual Interativo do Sistema
  if (typeof global.abrirManualSistemaSMM !== 'function') {
    const stubAbrirManual = function _stubAbrirManualV65(...args) {
      return garantirModuloLazyCarregadoSMM('manual')
        .then(() => {
          const fn = global.abrirManualSistemaSMM;
          if (typeof fn === 'function' && fn !== stubAbrirManual && !fn.__smmLazyStub) {
            const res = fn(...args);
            if (typeof global.sincronizarEstadoNavV51 === 'function') setTimeout(global.sincronizarEstadoNavV51, 25);
            return res;
          }
          return null;
        })
        .catch(() => {
          if (typeof global.mostrarToast === 'function') global.mostrarToast('❌ Falha ao carregar Manual do Sistema.');
        });
    };
    stubAbrirManual.__smmLazyStub = true;
    global.abrirManualSistemaSMM = stubAbrirManual;
  }
  if (typeof global.fecharManualSistemaSMM !== 'function') {
    const stubFecharManual = function _stubFecharManualV65() {
      document.getElementById('smmManualBackdropV64')?.classList.remove('open');
      if (typeof global.sincronizarEstadoNavV51 === 'function') setTimeout(global.sincronizarEstadoNavV51, 25);
    };
    stubFecharManual.__smmLazyStub = true;
    global.fecharManualSistemaSMM = stubFecharManual;
  }
  if (typeof global.filtrarManualSistemaSMM !== 'function') {
    const stubFiltrarManual = function _stubFiltrarManualV65(q) {
      return garantirModuloLazyCarregadoSMM('manual').then(() => {
        if (typeof global.filtrarManualSistemaSMM === 'function' && !global.filtrarManualSistemaSMM.__smmLazyStub) {
          return global.filtrarManualSistemaSMM(q);
        }
        return null;
      });
    };
    stubFiltrarManual.__smmLazyStub = true;
    global.filtrarManualSistemaSMM = stubFiltrarManual;
  }

  global.garantirCssCarregadoSMM = garantirCssCarregadoSMM;
  global.garantirScriptCarregadoSMM = garantirScriptCarregadoSMM;
  global.garantirModuloLazyCarregadoSMM = garantirModuloLazyCarregadoSMM;
})(typeof window !== 'undefined' ? window : globalThis);
