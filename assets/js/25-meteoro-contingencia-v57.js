/* ============================================================================
   MÓDULO 25 (v57.0): CENTRAL DE CONTINGÊNCIA DO METEOROMARINHA (ÁREA COMUM)
   - Ingestão universal do e-mail de contingência do portal (.txt, .odt ou texto)
   - Edição da Parte 2 (Carta Sinótica) com tradução automática PT -> EN ao vivo
   - Geração fiel dos 9 produtos operacionais + pacote .ZIP na pasta DDMMAA.MET:
     1. MIKE (M{AA}{MM}{DD}{HH}.odt)
     2. SISGEODEF (M{AAAA}{MM}{DD}{HH}Z.odt e M{AAAA}{MM}{DD}{HH}Z_en.odt)
     3. PORT 12 / PORT 00 (PORT{HH}.txt — EN+ST em cima, PT+BT embaixo, 56 col)
     4. IRIDIUM (24h EN + Ref ID + Schedule + Bytes + Copiar sem NNNN)
     5. SAFETYNET (SAFETYNET{HH}.txt — 24h EN + NNNN)
     6. DATAMETE (SAFETYNE{HH}.txt — somente EN, FQST02 SBBR + NNNN)
     7. RIORADIO / EMBRATEL (Rio_Radio_email{HH}.txt — somente PT SEM BT)
     8. MINUTA PRÓXIMO (+12h) (METEORO12.odt / METEORO00.odt)
     9. SITE (figuraMeteoroSite.php — mapa interativo METAREA V lazy-load)
   - Compatível com CSP estrita (zero eval / zero new Function)
   ============================================================================ */
(function (global) {
  'use strict';

  const MESES_PT = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const MESES_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const MAPA_MES_NUM = {
    JAN: '01', FEV: '02', FEB: '02', MAR: '03', ABR: '04', APR: '04',
    MAI: '05', MAY: '05', JUN: '06', JUL: '07', AGO: '08', AUG: '08',
    SET: '09', SEP: '09', OUT: '10', OCT: '10', NOV: '11', DEZ: '12', DEC: '12'
  };
  const DIAS_SEMANA_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const SITE_AREAS = [
    ['A', 'ALFA', 'ÁREA ALFA'],
    ['B', 'BRAVO', 'ÁREA BRAVO'],
    ['C', 'CHARLIE', 'ÁREA CHARLIE'],
    ['D', 'DELTA', 'ÁREA DELTA'],
    ['E', 'ECHO', 'ÁREA ECHO'],
    ['F', 'FOXTROT', 'ÁREA FOXTROT'],
    ['G', 'GOLF', 'ÁREA GOLF'],
    ['H', 'HOTEL', 'ÁREA HOTEL'],
    ['S', 'SUL OCEÂNICA', 'ÁREA SUL OCEÂNICA'],
    ['N', 'NORTE OCEÂNICA', 'ÁREA NORTE OCEÂNICA']
  ];
  const SITE_SETORES_SUL_PT = [
    'SUL DE 30S - OESTE DE 030W',
    'SUL DE 30S - LESTE DE 030W',
    'ENTRE 30S E 25S',
    'NORTE DE 25S'
  ];
  const SITE_SETORES_SUL_EN = [
    'S OF 30S - W OF 030W',
    'S OF 30S - E OF 030W',
    'BETWEEN 30S AND 25S',
    'N OF 25S'
  ];
  const SITE_CODIGOS_INTERATIVOS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'S1', 'S2', 'S3', 'S4', 'N'];
  const SITE_URL_AVISOS = 'https://www.marinha.mil.br/chm/dados-do-smm-avisos-de-mau-tempo/avisos-de-mau-tempo';
  const SITE_URL_PREVISAO_LOCAL = 'https://www.marinha.mil.br/chm/dados-do-smm-previsao-local/previsao-local';

  let uiSelectedProduct = 'port';
  let uiSisgeodefTab = 'pt';
  let uiShowFullEditor = false;
  let uiDatameteOffsetMin = 15;
  let uiDatameteStampOverride = '';
  let _siteTemplatePromise = null;
  let _lastRenderedProducts = null;

  /* --------------------------------------------------------------------------
     1. UTILITÁRIOS DE TEXTO, ENCODING ISO-8859-1, ZIP E ODT
     -------------------------------------------------------------------------- */
  function escHtml(s) {
    if (typeof global.escapeHtml === 'function') return global.escapeHtml(s);
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escXml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function decodeXmlEntities(s) {
    return String(s || '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/&amp;/g, '&');
  }

  function removerAcentos(str) {
    if (!str) return '';
    return String(str).normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  }

  function normalizaChaveSite(texto) {
    return removerAcentos(String(texto || ''))
      .toUpperCase()
      .replace(/[–—−]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Macro fiel aos scripts Python da pasta src/ (mantém vírgulas, remove acentos, ç->c, °->' ', **->' ', WAVES FM->WAVES, '- '->' ')
  function aplicarSubstituicoesMacroPython(inputStr) {
    const normalizado = removerAcentos(inputStr);
    return normalizado
      .replace(/ç/g, 'c')
      .replace(/Ç/g, 'C')
      .replace(/°/g, ' ')
      .replace(/\*\*/g, ' ')
      .replace(/WAVES FM/g, 'WAVES')
      .replace(/- /g, ' ');
  }

  // Equivalente a .encode("ascii", "ignore").decode("latin-1") dos scripts Python
  function filtrarAsciiLatin1(str) {
    let out = '';
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      if (code <= 127) out += s[i];
    }
    return out;
  }

  function encodeIso88591Bytes(str) {
    const filtered = filtrarAsciiLatin1(str);
    const bytes = new Uint8Array(filtered.length);
    for (let i = 0; i < filtered.length; i++) {
      bytes[i] = filtered.charCodeAt(i) & 0xff;
    }
    return bytes;
  }

  // Quebra em linhas com limite exato de 56 caracteres (algoritmo fiel a formatar_texto_em_linhas do Python)
  function formatarTextoEmLinhas(texto, limite = 56) {
    const resultado = [];
    const palavras = String(texto || '').trim().split(/\s+/).filter(Boolean);
    let linha = [];

    for (const palavra of palavras) {
      let tamanhoLinhaAtual = linha.length;
      for (let i = 0; i < linha.length; i++) tamanhoLinhaAtual += linha[i].length;
      if (tamanhoLinhaAtual + palavra.length + (linha.length ? 1 : 0) <= limite) {
        linha.push(palavra);
      } else {
        if (linha.length) resultado.push(linha.join(' ') + '\n');
        linha = [palavra];
      }
    }
    if (linha.length) resultado.push(linha.join(' ') + '\n');
    return resultado.join('');
  }

  // CRC32 + ZIP Store local (compatível com Windows, Linux, LibreOffice e Node)
  const _LOCAL_CRC32_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32BytesLocal(u8) {
    if (typeof global.crc32Uint8 === 'function') return global.crc32Uint8(u8);
    let c = 0xffffffff;
    for (let i = 0; i < u8.length; i++) c = _LOCAL_CRC32_TABLE[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function gerarZipBytesLocal(entries) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    const now = new Date();
    const yr = Math.max(1980, Math.min(2107, now.getFullYear()));
    const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
    const dosDate = (((yr - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);
    const usedPaths = new Map();

    for (const entry of entries) {
      let cleanPath = String(entry.path || 'arquivo.txt').replace(/\\+/g, '/').replace(/^\/+/, '');
      const key = cleanPath.toLowerCase();
      if (usedPaths.has(key)) {
        const cnt = usedPaths.get(key) + 1;
        usedPaths.set(key, cnt);
        const dot = cleanPath.lastIndexOf('.');
        cleanPath = dot > cleanPath.lastIndexOf('/') ? `${cleanPath.slice(0, dot)}_${cnt}${cleanPath.slice(dot)}` : `${cleanPath}_${cnt}`;
      } else {
        usedPaths.set(key, 1);
      }

      const nameBytes = enc.encode(cleanPath);
      const dataBytes = entry.bytes instanceof Uint8Array ? entry.bytes : enc.encode(String(entry.bytes || ''));
      const crc = crc32BytesLocal(dataBytes);
      let hasNonAscii = false;
      for (let i = 0; i < cleanPath.length; i++) {
        if (cleanPath.charCodeAt(i) > 127) { hasNonAscii = true; break; }
      }
      // ODF 1.2 (seção 3.3) e Microsoft Word exigem flag 0x0000 para mimetype e entradas ASCII puras
      const zipFlags = hasNonAscii ? 0x0800 : 0x0000;

      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, zipFlags, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, dataBytes.length, true);
      lv.setUint32(22, dataBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, zipFlags, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, dataBytes.length, true);
      cv.setUint32(24, dataBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);

      localParts.push(lh, dataBytes);
      centralParts.push(ch);
      offset += lh.length + dataBytes.length;
    }

    let centralSize = 0;
    for (const c of centralParts) centralSize += c.length;
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, centralParts.length, true);
    ev.setUint16(10, centralParts.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const totalSize = offset + centralSize + eocd.length;
    const out = new Uint8Array(totalSize);
    let pos = 0;
    for (const part of localParts) { out.set(part, pos); pos += part.length; }
    for (const part of centralParts) { out.set(part, pos); pos += part.length; }
    out.set(eocd, pos);
    return out;
  }

  function gerarBlobZipSegura(entries) {
    if (typeof global.gerarBlobZip === 'function') {
      const res = global.gerarBlobZip(entries);
      if (res instanceof Blob) return res;
    }
    const bytes = gerarZipBytesLocal(entries);
    return new Blob([bytes], { type: 'application/zip' });
  }

  // Leitor de .ODT no navegador (suporta STORED e DEFLATE via DecompressionStream)
  async function extrairContentXmlDeOdtArrayBuffer(arrayBuffer) {
    const u8 = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);

    // Localiza EOCD (0x06054b50) nos últimos 65KB
    let eocdPos = -1;
    const minPos = Math.max(0, u8.length - 65560);
    for (let i = u8.length - 22; i >= minPos; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) {
        eocdPos = i;
        break;
      }
    }

    const entries = [];
    if (eocdPos >= 0) {
      const cdOffset = dv.getUint32(eocdPos + 16, true);
      const totalEntries = dv.getUint16(eocdPos + 10, true);
      let ptr = cdOffset;
      const dec = new TextDecoder('utf-8');
      for (let idx = 0; idx < totalEntries && ptr + 46 <= u8.length; idx++) {
        if (dv.getUint32(ptr, true) !== 0x02014b50) break;
        const method = dv.getUint16(ptr + 10, true);
        const compSize = dv.getUint32(ptr + 20, true);
        const nameLen = dv.getUint16(ptr + 28, true);
        const extraLen = dv.getUint16(ptr + 30, true);
        const commentLen = dv.getUint16(ptr + 32, true);
        const localOff = dv.getUint32(ptr + 42, true);
        const name = dec.decode(u8.subarray(ptr + 46, ptr + 46 + nameLen));
        entries.push({ name, method, compSize, localOff });
        ptr += 46 + nameLen + extraLen + commentLen;
      }
    }

    const target = entries.find(e => e.name === 'content.xml');
    if (!target) throw new Error('content.xml não encontrado dentro do arquivo .odt.');

    const lo = target.localOff;
    if (dv.getUint32(lo, true) !== 0x04034b50) throw new Error('Cabeçalho ZIP inválido no arquivo .odt.');
    const lNameLen = dv.getUint16(lo + 26, true);
    const lExtraLen = dv.getUint16(lo + 28, true);
    const dataStart = lo + 30 + lNameLen + lExtraLen;
    const compressedSlice = u8.subarray(dataStart, dataStart + target.compSize);

    if (target.method === 0) {
      return new TextDecoder('utf-8').decode(compressedSlice);
    }
    if (target.method === 8) {
      if (typeof DecompressionStream !== 'function') {
        throw new Error('Navegador sem suporte a DecompressionStream para descompactar .odt.');
      }
      const ds = new DecompressionStream('deflate-raw');
      const stream = new Response(compressedSlice).body.pipeThrough(ds);
      const ab = await new Response(stream).arrayBuffer();
      return new TextDecoder('utf-8').decode(ab);
    }
    throw new Error(`Método de compressão ZIP não suportado no .odt (${target.method}).`);
  }

  function extrairParagrafosDeContentXml(xml) {
    const paragrafos = [];
    const regex = /<text:(p|h)\b[^>]*>([\s\S]*?)<\/text:\1>/g;
    let match;
    while ((match = regex.exec(String(xml || ''))) !== null) {
      let inner = match[2];
      inner = inner.replace(/<text:s\s+text:c="(\d+)"\s*\/>/g, (_, n) => ' '.repeat(parseInt(n, 10) || 1));
      inner = inner.replace(/<text:s\s*\/>/g, ' ');
      inner = inner.replace(/<text:tab\s*\/>/g, ' ');
      inner = inner.replace(/<text:line-break\s*\/>/g, '\n');
      inner = inner.replace(/<[^>]+>/g, '');
      inner = decodeXmlEntities(inner);
      const subLines = inner.split(/\r?\n/);
      for (const sl of subLines) {
        const cleaned = sl.replace(/[\t \u00a0]+/g, ' ').trim();
        if (cleaned) paragrafos.push(cleaned);
      }
    }
    return paragrafos;
  }

  function decodificarTextoDeBuffer(arrayBuffer) {
    const u8 = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
    const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(u8);
    if (utf8.includes('\uFFFD')) {
      return new TextDecoder('iso-8859-1').decode(u8);
    }
    return utf8;
  }

  /* --------------------------------------------------------------------------
     2. PARSER UNIVERSAL & NORMALIZAÇÃO DO BOLETIM (PORTAL .TXT / .ODT LEGADO)
     -------------------------------------------------------------------------- */
  function converterMesParaInt(mesStr) {
    const up = String(mesStr || '').trim().toUpperCase();
    const num = MAPA_MES_NUM[up];
    return num ? parseInt(num, 10) : (new Date().getUTCMonth() + 1);
  }

  function obterMesAbreviado(mesNum1a12, emIngles) {
    const idx = Math.max(0, Math.min(11, (parseInt(mesNum1a12, 10) || 1) - 1));
    return emIngles ? MESES_EN[idx] : MESES_PT[idx];
  }

  function normalizarLinhaTituloDataZ(linha, fallbackHoraZ = '') {
    let txt = String(linha || '').trim();
    if (!txt) return txt;
    // METEOROMARINHA DE 30/DEZ/2026 - 0000  --> METEOROMARINHA DE 30/DEZ/2026 - 0000Z
    const mPt = txt.match(/^(METEOROMARINHA DE\s+\d{2}\/[A-ZÇ]{3}\/\d{4})\s*[-–—]?\s*(\d{4})(Z?)(.*)$/i);
    if (mPt) {
      return `${mPt[1].toUpperCase()} - ${mPt[2]}Z${mPt[4] || ''}`.trim();
    }
    const mEn = txt.match(/^(WEATHER AND SEA BULLETIN ISSUED\s+\d{2}\/[A-Z]{3}\/\d{4})\s*[-–—]?\s*(\d{4})(Z?)(.*)$/i);
    if (mEn) {
      return `${mEn[1].toUpperCase()} - ${mEn[2]}Z${mEn[4] || ''}`.trim();
    }
    if (fallbackHoraZ && /(METEOROMARINHA DE|WEATHER AND SEA BULLETIN)/i.test(txt) && !/\d{4}Z\b/i.test(txt)) {
      return `${txt} - ${fallbackHoraZ}00Z`;
    }
    return txt;
  }

  function extrairMetadadosDataHoraBoletim(linhas) {
    for (const ln of linhas) {
      const m = String(ln || '').toUpperCase().match(/(\d{2})\s*\/\s*([A-ZÇ]{3})\s*\/\s*(\d{4})\s*[-–—]?\s*(\d{4})Z?/);
      if (m) {
        const dia = m[1];
        const mesAbrev = m[2];
        const ano = m[3];
        const horaRaw = m[4];
        const horaZ = horaRaw.startsWith('12') ? '12' : '00';
        const mesNum = MAPA_MES_NUM[mesAbrev] || '01';
        const anoYY = ano.slice(-2);
        const dtUtc = new Date(Date.UTC(parseInt(ano, 10), parseInt(mesNum, 10) - 1, parseInt(dia, 10), parseInt(horaZ, 10), 0, 0));
        const inicioAno = new Date(Date.UTC(parseInt(ano, 10), 0, 1, 0, 0, 0));
        const diaDoAno = Math.floor((dtUtc.getTime() - inicioAno.getTime()) / 86400000) + 1;
        const seq = (diaDoAno - 1) * 2 + (horaZ === '12' ? 2 : 1);
        const nrSatelite = `${String(seq).padStart(3, '0')}/${ano}`;
        return {
          dia,
          mesAbrev,
          mesNum,
          ano,
          anoYY,
          horaZ,
          pastaPremet: `${dia}${mesNum}${anoYY}.MET`,
          nrSatelite,
          diaSemanaEn: DIAS_SEMANA_EN[dtUtc.getUTCDay()],
          dateIso: `${ano}-${mesNum}-${dia}`
        };
      }
    }
    const now = new Date();
    const ano = String(now.getUTCFullYear());
    const mesNum = String(now.getUTCMonth() + 1).padStart(2, '0');
    const dia = String(now.getUTCDate()).padStart(2, '0');
    const horaZ = now.getUTCHours() >= 12 ? '12' : '00';
    return {
      dia,
      mesAbrev: MESES_PT[now.getUTCMonth()],
      mesNum,
      ano,
      anoYY: ano.slice(-2),
      horaZ,
      pastaPremet: `${dia}${mesNum}${ano.slice(-2)}.MET`,
      nrSatelite: `001/${ano}`,
      diaSemanaEn: DIAS_SEMANA_EN[now.getUTCDay()],
      dateIso: `${ano}-${mesNum}-${dia}`
    };
  }

  function deveCortarFimBoletim(linha) {
    const up = normalizaChaveSite(linha);
    return (
      up.startsWith('PARTE CINCO') ||
      up.startsWith('PART FIVE') ||
      up.startsWith('PARTE SEIS') ||
      up.startsWith('PART SIX') ||
      up.startsWith('BBXX') ||
      up.startsWith('AAXX') ||
      /^\d{5}\s+/.test(up)
    );
  }

  function limparLinhasTextoBruto(rawText) {
    const lines = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const out = [];
    for (const ln of lines) {
      const cleaned = ln.replace(/[\t \u00a0]+/g, ' ').trim();
      if (!cleaned) continue;
      if (deveCortarFimBoletim(cleaned)) break;
      out.push(cleaned);
    }
    return out;
  }

  function parsearBoletimMeteoroSMM(rawTextOrLines) {
    const linhasBrutas = Array.isArray(rawTextOrLines)
      ? rawTextOrLines.map(x => String(x || '').replace(/[\t \u00a0]+/g, ' ').trim()).filter(Boolean)
      : limparLinhasTextoBruto(rawTextOrLines);

    const linhas = [];
    for (const l of linhasBrutas) {
      if (deveCortarFimBoletim(l)) break;
      linhas.push(l);
    }

    const meta = extrairMetadadosDataHoraBoletim(linhas);
    const idxWeather = linhas.findIndex(l => l.toUpperCase().startsWith('WEATHER AND SEA BULLETIN') || l.toUpperCase().startsWith('WEATHER AND '));

    const blocoPt = idxWeather >= 0 ? linhas.slice(0, idxWeather) : linhas.slice();
    const blocoEn = idxWeather >= 0 ? linhas.slice(idxWeather) : [];

    // Normaliza 1ª linha PT e 1ª linha EN para incluir Z
    if (blocoPt.length > 0) blocoPt[0] = normalizarLinhaTituloDataZ(blocoPt[0], meta.horaZ);
    if (blocoEn.length > 0) blocoEn[0] = normalizarLinhaTituloDataZ(blocoEn[0], meta.horaZ);

    const dividirBloco = (arr, isEn) => {
      const keyFn = s => normalizaChaveSite(s);
      const p1Prefix = isEn ? 'PART ONE' : 'PARTE UM';
      const p2Prefix = isEn ? 'PART TWO' : 'PARTE DOIS';
      const p3Prefix = isEn ? 'PART THREE' : 'PARTE TRES';

      const iP1 = arr.findIndex(l => keyFn(l).startsWith(p1Prefix));
      const iP2 = arr.findIndex(l => keyFn(l).startsWith(p2Prefix));
      const iP3 = arr.findIndex(l => keyFn(l).startsWith(p3Prefix));

      const header = iP1 >= 0 ? arr.slice(0, iP1) : (iP2 >= 0 ? arr.slice(0, iP2) : arr.slice());
      const parte1 = (iP1 >= 0 && iP2 > iP1) ? arr.slice(iP1, iP2) : (iP1 >= 0 && iP3 > iP1 ? arr.slice(iP1, iP3) : []);
      const parte2Slice = (iP2 >= 0) ? arr.slice(iP2, iP3 > iP2 ? iP3 : arr.length) : [];
      const parte3 = (iP3 >= 0) ? arr.slice(iP3) : [];

      const parte2Header = parte2Slice.length
        ? parte2Slice[0]
        : (isEn ? `PART TWO - WEATHER ANALYSIS AT ${meta.dia}${meta.horaZ}00` : `PARTE DOIS - ANÁLISE DO TEMPO EM ${meta.dia}${meta.horaZ}00`);
      const parte2Body = parte2Slice.length > 1 ? parte2Slice.slice(1).join('\n') : '';

      return {
        headerText: header.join('\n'),
        parte1Text: parte1.join('\n'),
        parte2Header,
        parte2Body,
        parte3Text: parte3.join('\n')
      };
    };

    const pt = dividirBloco(blocoPt, false);
    const en = dividirBloco(blocoEn, true);

    return {
      meta,
      pt,
      en
    };
  }

  function montarParagrafosCompletosDeParsed(parsed) {
    const splitLines = txt => String(txt || '').replace(/\r\n/g, '\n').split('\n').map(s => s.trim()).filter(Boolean);
    const ptLines = [
      ...splitLines(parsed?.pt?.headerText),
      ...splitLines(parsed?.pt?.parte1Text),
      ...(parsed?.pt?.parte2Header ? [String(parsed.pt.parte2Header).trim()] : []),
      ...splitLines(parsed?.pt?.parte2Body),
      ...splitLines(parsed?.pt?.parte3Text)
    ];
    const enLines = [
      ...splitLines(parsed?.en?.headerText),
      ...splitLines(parsed?.en?.parte1Text),
      ...(parsed?.en?.parte2Header ? [String(parsed.en.parte2Header).trim()] : []),
      ...splitLines(parsed?.en?.parte2Body),
      ...splitLines(parsed?.en?.parte3Text)
    ];
    return {
      ptLines,
      enLines,
      allLines: [...ptLines, ...enLines]
    };
  }

  /* --------------------------------------------------------------------------
     3. TRADUTOR AUTOMÁTICO EM TEMPO REAL DA PARTE 2 (PT -> EN PADRÃO CHM)
     -------------------------------------------------------------------------- */
  function traduzirCabecalhoParte2PtParaEnSMM(headerPt) {
    const clean = String(headerPt || '').trim();
    const m = clean.match(/(\d{6})/);
    const ddhhmm = m ? m[1] : '000000';
    return `PART TWO - WEATHER ANALYSIS AT ${ddhhmm}`;
  }

  function substituirTermoDelimitado(texto, regexBody, replacement) {
    // Não trata '/' nem '-' como separador para não traduzir 'E' dentro de direções como 'E/NE' ou 'SE/E'
    const re = new RegExp(`(^|[^A-ZÀ-Ú0-9/\\-])(${regexBody})(?=$|[^A-ZÀ-Ú0-9/\\-])`, 'g');
    return texto.replace(re, (full, prefix, matched, ...args) => {
      if (typeof replacement === 'function') {
        return prefix + replacement(matched, ...args);
      }
      return prefix + replacement;
    });
  }

  function traduzirParte2SinoticaPtParaEnSMM(textoPt) {
    const raw = String(textoPt || '');
    if (!raw.trim()) return '';

    const linhas = raw.replace(/\r\n/g, '\n').split('\n');
    const traduzidas = linhas.map(linha => {
      let s = linha.trim().toUpperCase();
      if (!s) return '';

      // Se houver cabeçalho colado dentro da caixa, traduz também
      s = s.replace(/^PARTE DOIS\s*[-–—]?\s*AN[ÁA]LISE DO TEMPO EM\s+(\d{6})/i, 'PART TWO - WEATHER ANALYSIS AT $1');

      // Coordenadas com O (Oeste) -> W
      s = s.replace(/\b(\d{1,2}(?:\.\d+)?[NS])(\d{3}(?:\.\d+)?)O\b/g, '$1$2W');
      s = s.replace(/\b(\d{3}(?:\.\d+)?)O\b/g, '$1W');

      // Sistemas e fenômenos compostos (dos mais longos aos mais curtos)
      const frasesCompostas = [
        ['ZONA DE CONVERG[ÊE]NCIA INTERTROPICAL\\s*\\(ZCIT\\)', 'INTERTROPICAL CONVERGENCE ZONE (ITCZ)'],
        ['ZONA DE CONVERG[ÊE]NCIA INTERTROPICAL', 'INTERTROPICAL CONVERGENCE ZONE (ITCZ)'],
        ['ZONA DE CONVERG[ÊE]NCIA DO ATL[ÂA]NTICO SUL\\s*\\(ZCAS\\)', 'SOUTH ATLANTIC CONVERGENCE ZONE (SACZ)'],
        ['ZONA DE CONVERG[ÊE]NCIA DO ATL[ÂA]NTICO SUL', 'SOUTH ATLANTIC CONVERGENCE ZONE (SACZ)'],
        ['ZONA DE CONVERG[ÊE]NCIA DE UMIDADE\\s*\\(ZCOU\\)', 'MOISTURE CONVERGENCE ZONE'],
        ['ZONA DE CONVERG[ÊE]NCIA DE UMIDADE', 'MOISTURE CONVERGENCE ZONE'],
        ['SISTEMA DE ALTA PRESS[ÃA]O', 'HIGH PRESSURE SYSTEM'],
        ['SISTEMA DE BAIXA PRESS[ÃA]O', 'LOW PRESSURE SYSTEM'],
        ['CENTRO DE ALTA PRESS[ÃA]O', 'HIGH PRESSURE CENTER'],
        ['CENTRO DE BAIXA PRESS[ÃA]O', 'LOW PRESSURE CENTER'],
        ['ALTA PRESS[ÃA]O', 'HIGH PRESSURE'],
        ['BAIXA PRESS[ÃA]O', 'LOW PRESSURE'],
        ['FRENTE QUASE[-\\s]+ESTACION[ÁA]RIA', 'QUASI-STNR FRONT'],
        ['FRENTE ESTACION[ÁA]RIA', 'STNR FRONT'],
        ['FRENTE FRIA', 'C-FRONT'],
        ['FRENTE QUENTE', 'W-FRONT'],
        ['FRENTE OCLUSA', 'O-FRONT'],
        ['CICLONE EXTRATROPICAL', 'EXTRATROPICAL CYCLONE'],
        ['CICLONE SUBTROPICAL', 'SUBTROPICAL CYCLONE'],
        ['CICLONE TROPICAL', 'TROPICAL CYCLONE'],
        ['DEPRESS[ÃA]O SUBTROPICAL', 'SUBTROPICAL DEPRESSION'],
        ['DEPRESS[ÃA]O TROPICAL', 'TROPICAL DEPRESSION'],
        ['TEMPESTADE SUBTROPICAL', 'SUBTROPICAL STORM'],
        ['TEMPESTADE TROPICAL', 'TROPICAL STORM'],
        ['ONDA TROPICAL', 'TROPICAL WAVE'],
        ['LINHA DE INSTABILIDADE', 'SQUALL LINE'],
        ['NÚCLEO DE BAIXA|NUCLEO DE BAIXA', 'LOW CENTER'],
        ['NÚCLEO DE ALTA|NUCLEO DE ALTA', 'HIGH CENTER'],
        ['DESLOCANDO-SE PARA', 'MOVING TO'],
        ['DESLOCA-SE PARA', 'MOVING TO'],
        ['MOVENDO-SE PARA', 'MOVING TO'],
        ['INTENSIFICANDO-SE', 'INTENSIFYING'],
        ['ENFRAQUECENDO-SE', 'WEAKENING'],
        ['QUASE[-\\s]+ESTACION[ÁA]RI[OA]', 'QUASI-STNR'],
        ['AO SUL DE', 'S OF'],
        ['AO NORTE DE', 'N OF'],
        ['A LESTE DE', 'E OF'],
        ['A OESTE DE', 'W OF'],
        ['AO LONGO DE', 'ALONG'],
        ['PR[ÓO]XIMO A', 'NEAR'],
        ['PROXIMO DE', 'NEAR']
      ];

      for (const [pat, rep] of frasesCompostas) {
        s = substituirTermoDelimitado(s, pat, rep);
      }

      // Velocidade com nós: COM 5 NÓS / A 10 NÓS -> AT 5 KT / AT 10 KT
      s = s.replace(/(^|[^A-ZÀ-Ú0-9])(?:COM|A)\s+(\d+(?:[.,]\d+)?)\s*N[ÓO]S(?=$|[^A-ZÀ-Ú0-9])/g, '$1AT $2 KT');
      s = substituirTermoDelimitado(s, 'N[ÓO]S', 'KT');

      // Termos unitários
      const unitarios = [
        ['ZCIT', 'ITCZ'],
        ['ZCAS', 'SACZ'],
        ['CAVADO', 'TROUGH'],
        ['CAVADOS', 'TROUGHS'],
        ['CRISTA', 'RIDGE'],
        ['ALTA', 'HIGH'],
        ['BAIXA', 'LOW'],
        ['ESTACION[ÁA]RI[OA]', 'STNR'],
        ['INTENSIFICANDO', 'INTENSIFYING'],
        ['ENFRAQUECENDO', 'WEAKENING'],
        ['SEMI-ESTACION[ÁA]RI[OA]', 'QUASI-STNR'],
        ['ENTRE', 'BETWEEN'],
        ['AT[ÉE]', 'TO'],
        ['SOBRE', 'OVER'],
        ['COM', 'WITH'],
        ['SEM', 'WITHOUT'],
        ['NORDESTE', 'NE'],
        ['NOROESTE', 'NW'],
        ['SUDESTE', 'SE'],
        ['SUDOESTE', 'SW'],
        ['NORTE', 'N'],
        ['SUL', 'S'],
        ['LESTE', 'E'],
        ['OESTE', 'W'],
        ['PARA', 'TO'],
        ['EM', 'AT'],
        ['E', 'AND'],
        ['OU', 'OR']
      ];

      for (const [pat, rep] of unitarios) {
        s = substituirTermoDelimitado(s, pat, rep);
      }

      // Limpa espaços múltiplos mantendo pontuação
      s = s.replace(/\s{2,}/g, ' ').replace(/\s+([.,;:])/g, '$1').trim();
      return s;
    });

    return traduzidas.join('\n');
  }

  /* --------------------------------------------------------------------------
     4. FORMATADORES PYTHON PORTADOS (PORT, RIORADIO, SAFETYNET, IRIDIUM, DATAMETE)
     -------------------------------------------------------------------------- */
  function montarTextoComFormatacaoPython(paragrafos, idioma) {
    const resultado = [];
    let previsaoCount = 0;
    let fcstCount = 0;
    let weatherAndCount = 0;

    for (const p of paragrafos) {
      const pSemFormatacao = removerAcentos(p).trim().toUpperCase();
      let adicionarLinhaEmBrancoAntes = false;

      if (idioma === 'pt' || idioma === 'both') {
        if (pSemFormatacao.includes('PREVISAO DO TEMPO')) {
          previsaoCount += 1;
          if (previsaoCount === 2) adicionarLinhaEmBrancoAntes = true;
        }
      }

      if (idioma === 'en' || idioma === 'both') {
        if (pSemFormatacao.includes('WEATHER FCST') || pSemFormatacao.includes('WEATHER FORECAST')) {
          fcstCount += 1;
          if (fcstCount === 2) adicionarLinhaEmBrancoAntes = true;
        }
        if (pSemFormatacao.includes('WEATHER AND')) {
          weatherAndCount += 1;
          if (weatherAndCount <= 2) adicionarLinhaEmBrancoAntes = true;
        }
      }

      if (adicionarLinhaEmBrancoAntes && resultado.length > 0) {
        resultado.push('\n');
      }

      const pFormatado = aplicarSubstituicoesMacroPython(p);
      resultado.push(formatarTextoEmLinhas(pFormatado, 56));
    }

    return resultado.join('');
  }

  function gerarTxtPort(parsed) {
    const { ptLines, enLines } = montarParagrafosCompletosDeParsed(parsed);
    const blocoEn = montarTextoComFormatacaoPython(enLines, 'en');
    const blocoPt = montarTextoComFormatacaoPython(ptLines, 'pt');
    const textoFinal = [blocoEn, 'ST\n\n', blocoPt, 'BT\n'];
    return filtrarAsciiLatin1(textoFinal.join('\n') + '\n');
  }

  function gerarTxtRioRadio(parsed) {
    // Regra confirmada pelo usuário e pelo áudio: Rio Rádio/Embratel recebe somente PT e SEM o "BT" no final
    const { ptLines } = montarParagrafosCompletosDeParsed(parsed);
    const blocoPt = montarTextoComFormatacaoPython(ptLines, 'pt');
    return filtrarAsciiLatin1(blocoPt + '\n');
  }

  function gerarTxtSatelite24h(parsed, incluirNnnn = true) {
    const { enLines } = montarParagrafosCompletosDeParsed(parsed);
    const meta = parsed.meta || extrairMetadadosDataHoraBoletim(enLines);
    const textoFormatadoEn = montarTextoComFormatacaoPython(enLines, 'en');
    const todasLinhas = textoFormatadoEn.split('\n');

    const linhas24h = [];
    let copiar = false;
    for (const linha of todasLinhas) {
      const upper = linha.toUpperCase();
      if (upper.includes('PART ONE')) copiar = true;
      // Para estritamente no início do 2º período (24–48h), aceitando WEATHER FCST ou WEATHER FORECAST
      if (upper.startsWith('WEATHER FCST') || upper.startsWith('WEATHER FORECAST')) break;
      if (copiar) {
        if (upper.startsWith('ST ') && linhas24h.length > 0) linhas24h.push('');
        linhas24h.push(linha);
      }
    }
    while (linhas24h.length && !linhas24h[linhas24h.length - 1].trim()) {
      linhas24h.pop();
    }

    const saida = [
      'WEATHER AND SEA BULLETIN REFERENCE',
      `ANALYSIS ${meta.dia}${meta.horaZ}00 NR ${meta.nrSatelite}`,
      'METAREA V BRAZILIAN NAVY MARINE',
      'METEOROLOGICAL SERVICE',
      'NAVY HYDROGRAPHY CENTRE',
      `ISSUED AT ${meta.diaSemanaEn} ${meta.dia}/${meta.mesNum}/${meta.ano}`,
      '',
      'DATE AND TIME UTC',
      'PRESSURE HPA',
      'WINDS BEAUFORT SCALE',
      'WAVES HEIGHT METER',
      '',
      ...linhas24h
    ];

    if (incluirNnnn) saida.push('NNNN');
    return filtrarAsciiLatin1(saida.join('\n') + '\n');
  }

  function calcularStampUtcMaisMinutos(offsetMin = 15) {
    const dt = new Date(Date.now() + offsetMin * 60000);
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    const hh = String(dt.getUTCHours()).padStart(2, '0');
    const mm = String(dt.getUTCMinutes()).padStart(2, '0');
    return `${dd}${hh}${mm}`;
  }

  function gerarTxtDatamete(parsed, ddhhmmOverride = '') {
    const { enLines } = montarParagrafosCompletosDeParsed(parsed);
    const textoFormatadoEn = montarTextoComFormatacaoPython(enLines, 'en');
    const todasLinhas = textoFormatadoEn.split('\n');

    const linhasEn = [];
    for (const linha of todasLinhas) {
      if (linha.toUpperCase().includes('METEOROMARINHA DE')) break;
      linhasEn.push(linha);
    }
    while (linhasEn.length && !linhasEn[linhasEn.length - 1].trim()) {
      linhasEn.pop();
    }

    const ddhhmm = (ddhhmmOverride && /^\d{6}$/.test(ddhhmmOverride))
      ? ddhhmmOverride
      : calcularStampUtcMaisMinutos(uiDatameteOffsetMin);

    const saida = [
      `FQST02 SBBR ${ddhhmm}`,
      '1 31 05 02 12 20',
      '',
      'SECURITE',
      '',
      ...linhasEn
    ];

    for (let i = 0; i < 3; i++) {
      if (!saida.length) break;
      const ult = saida[saida.length - 1].trim().toUpperCase();
      if (ult === 'ST' || ult === 'BT' || ult === 'BT ST') saida.pop();
      else break;
    }

    saida.push('NNNN');
    return filtrarAsciiLatin1(saida.join('\n') + '\n');
  }

  /* --------------------------------------------------------------------------
     5. GERADOR DE .ODT NATIVO ODF 1.2 (MIKE, SISGEODEF PT/EN E MINUTA +12H)
     -------------------------------------------------------------------------- */
  function classificarEstiloParagrafoOdt(linha) {
    const up = normalizaChaveSite(linha);
    if (up.startsWith('METEOROMARINHA DE') || up.startsWith('WEATHER AND SEA BULLETIN')) return 'estilotitulo';
    if (
      up.startsWith('PARTE UM') ||
      up.startsWith('PARTE DOIS') ||
      up.startsWith('PARTE TRES') ||
      up.startsWith('PREVISAO DO TEMPO VALIDA') ||
      up.startsWith('PART ONE') ||
      up.startsWith('PART TWO') ||
      up.startsWith('PART THREE') ||
      up.startsWith('WEATHER FCST VALID') ||
      up.startsWith('WEATHER FORECAST VALID')
    ) return 'estiloprevisao';
    return 'PBody';
  }

  function gerarBlobOdtDeLinhas(linhas, tituloMeta) {
    const enc = new TextEncoder();
    const bodyXml = linhas.map(ln => {
      const style = classificarEstiloParagrafoOdt(ln);
      return `<text:p text:style-name="${style}">${escXml(ln)}</text:p>`;
    }).join('\n      ');

    const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Trebuchet MS" svg:font-family="&apos;Trebuchet MS&apos;" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:styles>
    <style:default-style style:family="paragraph">
      <style:paragraph-properties fo:line-height="115%"/>
      <style:text-properties style:font-name="Trebuchet MS" fo:font-size="12pt" fo:color="#000000"/>
    </style:default-style>
    <style:style style:name="Standard" style:family="paragraph" style:class="text">
      <style:text-properties style:font-name="Trebuchet MS" fo:font-size="12pt" fo:color="#000000"/>
    </style:style>
    <style:style style:name="estilotitulo" style:family="paragraph">
      <style:paragraph-properties fo:text-align="center" style:justify-single-word="false" fo:margin-top="0.10cm" fo:margin-bottom="0.15cm"/>
      <style:text-properties style:font-name="Trebuchet MS" fo:font-size="14pt" fo:font-weight="bold" style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color" fo:color="#000000"/>
    </style:style>
    <style:style style:name="estiloprevisao" style:family="paragraph">
      <style:paragraph-properties fo:text-align="start" style:justify-single-word="false" fo:margin-top="0.18cm" fo:margin-bottom="0.08cm"/>
      <style:text-properties style:font-name="Trebuchet MS" fo:font-size="12pt" fo:font-weight="bold" style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color" fo:color="#000000"/>
    </style:style>
  </office:styles>
  <office:automatic-styles>
    <style:page-layout style:name="PmMeteoro">
      <style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="1.5cm" fo:margin-bottom="1.5cm" fo:margin-left="1.8cm" fo:margin-right="1.8cm"/>
    </style:page-layout>
  </office:automatic-styles>
  <office:master-styles>
    <style:master-page style:name="Standard" style:page-layout-name="PmMeteoro"/>
  </office:master-styles>
</office:document-styles>`;

    const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Trebuchet MS" svg:font-family="&apos;Trebuchet MS&apos;" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:automatic-styles>
    <style:style style:name="PBody" style:family="paragraph" style:parent-style-name="Standard">
      <style:paragraph-properties fo:text-align="justify" fo:margin-top="0.04cm" fo:margin-bottom="0.06cm"/>
      <style:text-properties style:font-name="Trebuchet MS" fo:font-size="12pt" fo:color="#000000"/>
    </style:style>
  </office:automatic-styles>
  <office:body>
    <office:text>
      ${bodyXml}
    </office:text>
  </office:body>
</office:document-content>`;

    const isoNow = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    const metaXml = typeof global.gerarMetaXmlOdfSMM === 'function'
      ? global.gerarMetaXmlOdfSMM(tituloMeta)
      : `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" office:version="1.2">\n  <office:meta>\n    <meta:generator>Sistema Gestao Operacional SMM v57.1</meta:generator>\n    <dc:title>${escXml(tituloMeta)}</dc:title>\n    <meta:creation-date>${isoNow}</meta:creation-date>\n    <dc:date>${isoNow}</dc:date>\n  </office:meta>\n</office:document-meta>`;

    const settingsXml = typeof global.gerarSettingsXmlOdfSMM === 'function'
      ? global.gerarSettingsXmlOdfSMM()
      : `<?xml version="1.0" encoding="UTF-8"?>\n<office:document-settings xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:config="urn:oasis:names:tc:opendocument:xmlns:config:1.0" office:version="1.2">\n  <office:settings/>\n</office:document-settings>`;

    const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:version="1.2" manifest:media-type="application/vnd.oasis.opendocument.text"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="settings.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`;

    const entries = [
      { path: 'mimetype', bytes: enc.encode('application/vnd.oasis.opendocument.text') },
      { path: 'content.xml', bytes: enc.encode(contentXml) },
      { path: 'styles.xml', bytes: enc.encode(stylesXml) },
      { path: 'meta.xml', bytes: enc.encode(metaXml) },
      { path: 'settings.xml', bytes: enc.encode(settingsXml) },
      { path: 'META-INF/manifest.xml', bytes: enc.encode(manifestXml) }
    ];

    const bytes = gerarZipBytesLocal(entries);
    return { bytes, blob: new Blob([bytes], { type: 'application/vnd.oasis.opendocument.text' }) };
  }

  function resolverTokenDdhhmmMaisHoras(ddhhmmStr, refUtcDate, deltaHoras = 12) {
    const dia = parseInt(ddhhmmStr.slice(0, 2), 10);
    const hora = parseInt(ddhhmmStr.slice(2, 4), 10);
    const min = parseInt(ddhhmmStr.slice(4, 6), 10);
    if (isNaN(dia) || isNaN(hora) || isNaN(min)) return ddhhmmStr;

    const candidatos = [];
    for (const deltaMes of [-1, 0, 1, 2]) {
      const baseMes = new Date(Date.UTC(refUtcDate.getUTCFullYear(), refUtcDate.getUTCMonth() + deltaMes, 1));
      const d = new Date(Date.UTC(baseMes.getUTCFullYear(), baseMes.getUTCMonth(), dia, hora, min, 0));
      if (d.getUTCDate() === dia) candidatos.push(d);
    }
    if (!candidatos.length) return ddhhmmStr;
    let melhor = candidatos[0];
    let menorDist = Math.abs(melhor.getTime() - refUtcDate.getTime());
    for (const c of candidatos) {
      const dist = Math.abs(c.getTime() - refUtcDate.getTime());
      if (dist < menorDist) {
        melhor = c;
        menorDist = dist;
      }
    }
    const somado = new Date(melhor.getTime() + Number(deltaHoras || 12) * 3600000);
    return (
      String(somado.getUTCDate()).padStart(2, '0') +
      String(somado.getUTCHours()).padStart(2, '0') +
      String(somado.getUTCMinutes()).padStart(2, '0')
    );
  }

  function resolverTokenDdhhmmMais12h(ddhhmmStr, refUtcDate) {
    return resolverTokenDdhhmmMaisHoras(ddhhmmStr, refUtcDate, 12);
  }

  function gerarLinhasMinutaMais12h(parsed) {
    const { allLines } = montarParagrafosCompletosDeParsed(parsed);
    const meta = parsed.meta || extrairMetadadosDataHoraBoletim(allLines);
    const deltaHoras = String(meta.horaZ || '').padStart(2, '0') === '00' ? 36 : 12;
    const refUtc = new Date(Date.UTC(
      parseInt(meta.ano, 10),
      parseInt(meta.mesNum, 10) - 1,
      parseInt(meta.dia, 10),
      parseInt(meta.horaZ, 10),
      0,
      0
    ));

    return allLines.map(linha => {
      const up = linha.toUpperCase();
      if (up.startsWith('METEOROMARINHA DE') || up.startsWith('WEATHER AND SEA BULLETIN ISSUED')) {
        const isEn = up.startsWith('WEATHER');
        const m = up.match(/(\d{2})\/([A-ZÇ]{3})\/(\d{4})\s*[-–—]?\s*(\d{2})(\d{2})Z?/);
        if (m) {
          const dt = new Date(Date.UTC(parseInt(m[3], 10), converterMesParaInt(m[2]) - 1, parseInt(m[1], 10), parseInt(m[4], 10), parseInt(m[5], 10), 0));
          const dtAlvo = new Date(dt.getTime() + deltaHoras * 3600000);
          const mesStr = obterMesAbreviado(dtAlvo.getUTCMonth() + 1, isEn);
          const dStr = `${String(dtAlvo.getUTCDate()).padStart(2, '0')}/${mesStr}/${dtAlvo.getUTCFullYear()}`;
          const hStr = `${String(dtAlvo.getUTCHours()).padStart(2, '0')}${String(dtAlvo.getUTCMinutes()).padStart(2, '0')}Z`;
          return isEn
            ? `WEATHER AND SEA BULLETIN ISSUED ${dStr} – ${hStr}`
            : `METEOROMARINHA DE ${dStr} - ${hStr}`;
        }
      }

      if (
        up.includes('PARTE DOIS') ||
        up.includes('PART TWO') ||
        up.includes('PREVISÃO DO TEMPO VÁLIDA DE') ||
        up.includes('PREVISAO DO TEMPO VALIDA DE') ||
        up.includes('WEATHER FCST VALID FM') ||
        up.includes('WEATHER FORECAST VALID FROM')
      ) {
        return linha.replace(/\b(\d{6})\b/g, tok => resolverTokenDdhhmmMaisHoras(tok, refUtc, deltaHoras));
      }

      return linha;
    });
  }

  /* --------------------------------------------------------------------------
     6. GERADOR DO SITE (figuraMeteoroSite.php) — PORT DO meteoromarinha.py
     -------------------------------------------------------------------------- */
  function garantirTemplateSiteCarregadoSMM() {
    if (global.SMM_METEORO_SITE_TEMPLATE) return Promise.resolve(global.SMM_METEORO_SITE_TEMPLATE);
    if (_siteTemplatePromise) return _siteTemplatePromise;
    if (typeof document === 'undefined' || !document.head) return Promise.resolve(null);

    _siteTemplatePromise = new Promise(resolve => {
      const sc = document.createElement('script');
      sc.src = 'assets/js/26-meteoro-site-map-template.js?v=57.0';
      sc.async = true;
      sc.onload = () => resolve(global.SMM_METEORO_SITE_TEMPLATE || null);
      sc.onerror = () => {
        _siteTemplatePromise = null;
        resolve(null);
      };
      document.head.appendChild(sc);
    });
    return _siteTemplatePromise;
  }

  function siteCodigoArea(linha, idioma) {
    const chave = normalizaChaveSite(linha);
    if (idioma === 'en') {
      if (chave.startsWith('SOUTH OCEANIC AREA')) return 'S';
      if (chave.startsWith('NORTH OCEANIC AREA')) return 'N';
      for (let i = 0; i < 8; i++) {
        const [cod, nome] = SITE_AREAS[i];
        if (chave.startsWith(`AREA ${normalizaChaveSite(nome)}`)) return cod;
      }
      return null;
    }
    for (const [cod, , titulo] of SITE_AREAS) {
      const tNorm = normalizaChaveSite(titulo);
      if (chave === tNorm || chave.startsWith(tNorm + ' ')) return cod;
    }
    return null;
  }

  function siteEhCabecalhoPeriodo(linha, idioma) {
    const chave = normalizaChaveSite(linha);
    if (idioma === 'en') {
      return (
        chave.startsWith('PART THREE - WEATHER FCST VALID FM ') ||
        chave.startsWith('WEATHER FCST VALID FM ') ||
        chave.startsWith('PART THREE - WEATHER FORECAST VALID FROM ') ||
        chave.startsWith('WEATHER FORECAST VALID FROM ')
      );
    }
    return (
      chave.startsWith('PARTE TRES - PREVISAO DO TEMPO VALIDA DE ') ||
      chave.startsWith('PREVISAO DO TEMPO VALIDA DE ')
    );
  }

  function siteSentencas(paragrafos) {
    const texto = paragrafos.join(' ').trim();
    if (!texto) return [];
    return texto
      .split(/(?<=\.)\s+(?=[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ\[])/)
      .map(x => x.trim())
      .filter(Boolean);
  }

  function siteSemPrefixo(texto, prefixo) {
    return texto.replace(new RegExp(`^${prefixo}\\s+`), '').trim();
  }

  function siteCamposSimples(paragrafos, idioma) {
    const sentencas = siteSentencas(paragrafos);
    if (idioma === 'en') {
      const vento = sentencas.filter(it => normalizaChaveSite(it).startsWith('WIND ')).join(' ');
      const ondas = sentencas.filter(it => normalizaChaveSite(it).startsWith('WAVES ')).join(' ');
      const vis = sentencas.filter(it => normalizaChaveSite(it).startsWith('VIS ')).join(' ');
      const chuva = sentencas.filter(it => {
        const k = normalizaChaveSite(it);
        return (k.includes('SHWR') || k.includes('RAIN') || k.includes('THUNDERSTORM') || k.includes('PRECIP')) &&
          !(k.startsWith('WIND ') || k.startsWith('WAVES ') || k.startsWith('VIS '));
      }).join(' ');
      const ausente = 'NOT MENTIONED IN THE BULLETIN.';
      const o1 = ondas ? siteSemPrefixo(ondas, 'WAVES') : '';
      const o2 = o1 ? siteSemPrefixo(o1, 'FM') : '';
      return {
        chuva: chuva || 'NIL.',
        vento: vento ? siteSemPrefixo(vento, 'WIND') : ausente,
        ondas: o2 || ausente,
        visibilidade: vis ? siteSemPrefixo(vis, 'VIS') : ausente
      };
    }

    const vento = sentencas.filter(it => normalizaChaveSite(it).startsWith('VENTO ')).join(' ');
    const ondas = sentencas.filter(it => normalizaChaveSite(it).startsWith('ONDAS ')).join(' ');
    const vis = sentencas.filter(it => normalizaChaveSite(it).startsWith('VISIBILIDADE ')).join(' ');
    const chuva = sentencas.filter(it => {
      const k = normalizaChaveSite(it);
      return (k.includes('CHUVA') || k.includes('PANCADA') || k.includes('PRECIPITACAO') || k.includes('TROVOADA')) &&
        !(k.startsWith('VENTO ') || k.startsWith('ONDAS ') || k.startsWith('VISIBILIDADE '));
    }).join(' ');
    const ausente = 'NÃO MENCIONADA NO BOLETIM.';
    const o1 = ondas ? siteSemPrefixo(ondas, 'ONDAS') : '';
    const o2 = o1 ? siteSemPrefixo(o1, 'DE') : '';
    return {
      chuva: chuva || 'NIL.',
      vento: vento ? siteSemPrefixo(vento, 'VENTO') : ausente,
      ondas: o2 || ausente,
      visibilidade: vis ? siteSemPrefixo(vis, 'VISIBILIDADE') : ausente
    };
  }

  function siteNivelCorParametro(tipo, valor) {
    const texto = normalizaChaveSite(valor);
    if (tipo === 'chuva') {
      if (/\bMUITO\s+FORTES?\b|\bVERY\s+HVY\b/.test(texto)) return 'vermelho';
      if (/\bFORTES?\b|\bHVY\b/.test(texto)) return 'laranja';
      if (/\bMODERAD[AO]S?\b|\bMOD\b/.test(texto)) return 'amarelo';
      return '';
    }
    if (tipo === 'visibilidade') {
      if (/\bMUITO\s+RESTRIT[AO]S?\b|\bVERY\s+POOR\b/.test(texto)) return 'vermelho';
      if (/\bRESTRIT[AO]S?\b|\bPOOR\b/.test(texto)) return 'laranja';
      if (/\bMODERAD[AO]S?\b|\bMOD\b/.test(texto)) return 'amarelo';
      return '';
    }
    const semCoords = texto.replace(/(?<!\d)\d{1,4}\s*[NSWE]\b/g, '');
    if (tipo === 'ondas') {
      const nums = [...semCoords.matchAll(/(?<![\d.,])(\d{1,2}(?:[.,]\d+)?)(?!\d)/g)].map(m => parseFloat(m[1].replace(',', '.')));
      const maior = nums.length ? Math.max(...nums) : 0;
      if (maior >= 5) return 'vermelho';
      if (maior >= 4) return 'laranja';
      if (maior >= 2.5) return 'amarelo';
      return '';
    }
    if (tipo === 'vento') {
      const vels = [...semCoords.matchAll(/(?<!\d)(\d{1,3}(?:[.,]\d+)?)\s*(?:NOS|KTS?)\b/g)].map(m => parseFloat(m[1].replace(',', '.')));
      if (vels.length) {
        const maior = Math.max(...vels);
        if (maior >= 64) return 'roxo';
        if (maior >= 48) return 'marrom';
        if (maior >= 41) return 'vermelho';
        if (maior >= 34) return 'laranja';
        if (maior >= 28) return 'amarelo';
        return '';
      }
      const forcas = [...semCoords.matchAll(/(?<![\d.,])(\d{1,2})(?!\d)/g)].map(m => parseInt(m[1], 10)).filter(n => n <= 12);
      const maior = forcas.length ? Math.max(...forcas) : 0;
      if (maior >= 12) return 'roxo';
      if (maior >= 10) return 'marrom';
      if (maior >= 9) return 'vermelho';
      if (maior >= 8) return 'laranja';
      if (maior >= 7) return 'amarelo';
    }
    return '';
  }

  function siteExtrairPeriodos(parteTresLinhas, idioma) {
    const inicios = [];
    parteTresLinhas.forEach((ln, idx) => {
      if (siteEhCabecalhoPeriodo(ln, idioma)) inicios.push(idx);
    });
    return inicios.map((ini, pos) => {
      const fim = pos + 1 < inicios.length ? inicios[pos + 1] : parteTresLinhas.length;
      const bloco = parteTresLinhas.slice(ini, fim);
      const cabecalho = bloco[0] || '';
      const grupos = [];
      let atual = null;
      for (const ln of bloco.slice(1)) {
        const cod = siteCodigoArea(ln, idioma);
        if (cod) {
          atual = { codigo: cod, titulo: ln, linhas: [] };
          grupos.push(atual);
        } else if (atual) {
          atual.linhas.push(ln);
        }
      }
      const mapa = {};
      const setoresAlvo = idioma === 'en' ? SITE_SETORES_SUL_EN : SITE_SETORES_SUL_PT;
      const chavesSetores = new Map(setoresAlvo.map((s, idx) => [normalizaChaveSite(s), { idx: idx + 1, titulo: s }]));

      for (const g of grupos) {
        if (g.codigo === 'S') {
          let setorAtual = null;
          for (const ln of g.linhas) {
            const matchSetor = chavesSetores.get(normalizaChaveSite(ln));
            if (matchSetor) {
              const sCod = `S${matchSetor.idx}`;
              setorAtual = { codigo: sCod, titulo: idioma === 'en' ? 'SOUTH OCEANIC AREA' : 'ÁREA SUL OCEÂNICA', trecho: matchSetor.titulo, nome: matchSetor.titulo, linhas: [] };
              mapa[sCod] = setorAtual;
            } else if (setorAtual) {
              setorAtual.linhas.push(ln);
            }
          }
          for (const key of Object.keys(mapa)) {
            if (key.startsWith('S')) {
              const campos = siteCamposSimples(mapa[key].linhas, idioma);
              mapa[key] = { ...mapa[key], ...campos };
            }
          }
        } else {
          const mTit = g.titulo.match(/^(.*?)\s*\(([^()]*)\)\s*$/);
          const tituloLimpo = mTit ? mTit[1].trim() : g.titulo.trim();
          const trecho = mTit ? mTit[2].trim() : '';
          const campos = siteCamposSimples(g.linhas, idioma);
          mapa[g.codigo] = {
            codigo: g.codigo,
            titulo: tituloLimpo,
            trecho,
            nome: SITE_AREAS.find(a => a[0] === g.codigo)?.[1] || g.codigo,
            ...campos
          };
        }
      }
      return { cabecalho, areas: mapa };
    });
  }

  function siteMontarDadosPrevisao(periodos, idioma) {
    if (!periodos || !periodos.length) return {};
    const p24 = periodos[0];
    const p48 = periodos.length > 1 ? periodos[1] : null;
    const out = {};
    for (const cod of SITE_CODIGOS_INTERATIVOS) {
      const a24 = p24.areas[cod];
      if (!a24) continue;
      const cores = {};
      for (const campo of ['chuva', 'vento', 'ondas', 'visibilidade']) {
        const niv = siteNivelCorParametro(campo, a24[campo]);
        if (niv) cores[campo] = niv;
      }
      if (normalizaChaveSite(a24.chuva).replace(/\.+$/, '') !== 'NIL' && !cores.chuva) {
        cores.chuva = 'amarelo';
      }
      const item = {
        titulo: a24.titulo,
        trecho: a24.trecho,
        nome: a24.nome,
        chuva: a24.chuva,
        vento: a24.vento,
        ondas: a24.ondas,
        visibilidade: a24.visibilidade,
        cores
      };
      if (p48 && p48.areas[cod]) {
        item.h48 = {
          vento: p48.areas[cod].vento,
          ondas: p48.areas[cod].ondas
        };
      }
      out[cod] = item;
    }
    return out;
  }

  function gerarSiteFragmentoEPhp(parsed, tpl) {
    if (!tpl || !tpl.paths) return null;
    const splitLines = txt => String(txt || '').replace(/\r\n/g, '\n').split('\n').map(s => s.trim()).filter(Boolean);

    const p2Pt = [String(parsed.pt.parte2Header || '').trim(), ...splitLines(parsed.pt.parte2Body)].filter(Boolean);
    const p3Pt = splitLines(parsed.pt.parte3Text);
    const p2En = [String(parsed.en.parte2Header || '').trim(), ...splitLines(parsed.en.parte2Body)].filter(Boolean);
    const p3En = splitLines(parsed.en.parte3Text);

    const periodosPt = siteExtrairPeriodos(p3Pt, 'pt');
    const periodosEn = p3En.length ? siteExtrairPeriodos(p3En, 'en') : [];
    const inglesDisp = Boolean(periodosEn.length && p2En.length);

    const dadosIdiomas = { pt: siteMontarDadosPrevisao(periodosPt, 'pt') };
    if (inglesDisp) dadosIdiomas.en = siteMontarDadosPrevisao(periodosEn, 'en');
    const dadosJson = JSON.stringify(dadosIdiomas).replace(/</g, '\\u003c');

    const p24Pt = periodosPt[0];
    const p48Pt = periodosPt[1] || null;
    const p24En = inglesDisp ? periodosEn[0] : null;
    const p48En = inglesDisp && periodosEn[1] ? periodosEn[1] : null;

    const validadePt = (p24Pt?.cabecalho || '').replace('PARTE TRÊS - ', '').replace('PARTE TRES - ', '');
    const intervalo48Pt = p48Pt ? p48Pt.cabecalho.replace(/^(?:PARTE TR[ÊE]S - )?PREVIS[ÃA]O DO TEMPO V[ÁA]LIDA DE\s+/i, '') : '';
    const validade48Html = intervalo48Pt ? `<span class="meteoro-periodo-48"> / ${escHtml(intervalo48Pt)}</span>` : '';

    const validadeEn = p24En ? p24En.cabecalho.replace('PART THREE - ', '') : '';
    const intervalo48En = p48En ? p48En.cabecalho.replace(/^(?:PART THREE - )?(?:WEATHER FCST VALID FM|WEATHER FORECAST VALID FROM)\s+/i, '') : '';

    const iconesSvg = {
      chuva: '<path d="M3 9h8a3 3 0 0 0-.7-5.9A4 4 0 0 0 3 5.2 2 2 0 0 0 3 9Zm2 2-1 2m4-2-1 2m4-2-1 2"/>',
      vento: '<path d="M2 5h8c3 0 3-4 0-4-1.4 0-2.2.8-2.3 1.8M2 8h11c3 0 3 4 0 4-1.5 0-2.3-.8-2.5-1.8M2 11h5"/>',
      ondas: '<path d="M1 6c2.2 0 2.2-2 4.4-2s2.2 2 4.4 2S12 4 14 4M1 10c2.2 0 2.2-2 4.4-2s2.2 2 4.4 2S12 8 14 8"/>',
      visibilidade: '<path d="M1 7.5s2.5-4 6.5-4 6.5 4 6.5 4-2.5 4-6.5 4S1 7.5 1 7.5Zm6.5-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"/>'
    };
    const icone = tipo => `<svg class="icone-linha" data-icone="${tipo}" aria-hidden="true" viewBox="0 0 15 15" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${iconesSvg[tipo]}</svg>`;

    const elementosPaths = SITE_CODIGOS_INTERATIVOS.map(cod => {
      const d = tpl.paths[cod] || '';
      const nomeArea = cod.startsWith('S')
        ? `Subdivisão da área Sul Oceânica, ${SITE_SETORES_SUL_PT[parseInt(cod.slice(1), 10) - 1] || cod}`
        : `Área ${SITE_AREAS.find(a => a[0] === cod)?.[1] || cod}`;
      return `<path id="subarea-${cod}" class="subarea-botao" data-area="${cod}" d="${escHtml(d)}" role="button" tabindex="0" aria-label="${escHtml(nomeArea)}: exibir previsão para 24 e 48 horas" aria-expanded="false"/>`;
    }).join('');

    const htmlParteUm = lang => {
      const enMode = lang === 'en';
      const oculto = enMode ? ' hidden' : '';
      const tit = enMode ? 'PART ONE - WARNINGS' : 'PARTE UM - AVISOS DE MAU TEMPO';
      const ac = enMode ? 'ACCESS HERE' : 'ACESSE AQUI';
      return `<section class="parte-um idioma-conteudo" data-lang="${lang}" aria-labelledby="titulo-parte-um-${lang}"${oculto}>\n<h2 id="titulo-parte-um-${lang}">${tit}</h2>\n<p><a href="${SITE_URL_AVISOS}" target="_blank" rel="noopener noreferrer">${ac}</a></p>\n</section>`;
    };

    const htmlParteDois = (linhas, lang) => {
      const oculto = lang === 'en' ? ' hidden' : '';
      const body = linhas.map((ln, idx) => idx === 0
        ? `<h2 id="titulo-parte-dois-${lang}">${escHtml(ln)}</h2>`
        : `<p>${escHtml(ln)}</p>`).join('\n');
      return `<section class="parte-dois idioma-conteudo" data-lang="${lang}" aria-labelledby="titulo-parte-dois-${lang}"${oculto}>\n${body}\n</section>`;
    };

    const htmlParteTres = (linhas, lang) => {
      const oculto = lang === 'en' ? ' hidden' : '';
      const setores = lang === 'en' ? SITE_SETORES_SUL_EN : SITE_SETORES_SUL_PT;
      const setoresSet = new Set(setores.map(normalizaChaveSite));
      let primeiro = true;
      const body = linhas.map(ln => {
        const ehCab = siteEhCabecalhoPeriodo(ln, lang);
        const cod = siteCodigoArea(ln, lang);
        if (ehCab) {
          if (primeiro) { primeiro = false; return `<h2 id="titulo-parte-tres-${lang}">${escHtml(ln)}</h2>`; }
          return `<h3>${escHtml(ln)}</h3>`;
        }
        if (cod) return `<h4>${escHtml(ln)}</h4>`;
        if (setoresSet.has(normalizaChaveSite(ln))) return `<h5>${escHtml(ln)}</h5>`;
        return `<p>${escHtml(ln)}</p>`;
      }).join('\n');
      return `<section class="parte-tres idioma-conteudo" data-lang="${lang}" aria-labelledby="titulo-parte-tres-${lang}"${oculto}>\n${body}\n</section>`;
    };

    const btnEn = inglesDisp
      ? '<button type="button" class="idioma-botao" data-idioma="en" aria-pressed="false" title="English">🇺🇸</button>'
      : '';
    const secoesEn = inglesDisp
      ? [htmlParteUm('en'), htmlParteDois(p2En, 'en'), htmlParteTres(p3En, 'en')].join('\n')
      : '';

    const fragmento = `<div class="publicacao-meteoromarinha">
<style>
${tpl.stylesCss}
</style>
<div class="meteoro-interativo tema-claro">
  <div class="meteoro-barra"><span class="meteoro-titulo" data-i18n data-pt="METAREA V — previsão meteorológica" data-en="METAREA V — weather forecast">METAREA V — previsão meteorológica</span><span class="meteoro-periodo" data-pt="${escHtml(validadePt)}" data-pt-48="${escHtml(intervalo48Pt)}" data-en="${escHtml(validadeEn)}" data-en-48="${escHtml(intervalo48En)}">${escHtml(validadePt)}${validade48Html}</span></div>
  <div class="previsao-local"><a href="${SITE_URL_PREVISAO_LOCAL}" target="_blank" rel="noopener noreferrer" data-i18n data-pt="Acesse aqui a Previsão Local." data-en="Access the Local Forecast here.">Acesse aqui a Previsão Local.</a><span class="idiomas" aria-label="Idioma / Language"><button type="button" class="idioma-botao ativo" data-idioma="pt" aria-pressed="true" title="Português">🇧🇷</button>${btnEn}</span></div>
  <div class="meteoro-canvas">
    <img class="mapa-claro" src="${escHtml(tpl.claroSrc)}" alt="Mapa da METAREA V com as subáreas A a H, N e quatro subdivisões da área S">
    <img class="mapa-escuro" src="${escHtml(tpl.escuroSrc)}" alt="" aria-hidden="true">
    <svg class="meteoro-overlay" xmlns="http://www.w3.org/2000/svg" viewBox="${escHtml(tpl.viewBox)}" aria-label="Subáreas interativas da METAREA V">
      <g>${elementosPaths}</g>
    </svg>
    <div class="previsao-popup" role="status" aria-live="polite" hidden>
      <div class="popup-topo"><span class="popup-identificacao"><span class="popup-titulo"></span><span class="popup-trecho" hidden></span></span><span class="popup-validade"><span data-i18n data-pt="PREVISÃO 24H" data-en="FORECAST 24H">PREVISÃO 24H</span><span class="popup-validade-48"> / 48H</span></span></div>
      <div class="previsao-24h">
        <div class="previsao-linha">${icone('chuva')}<span class="previsao-rotulo" data-i18n data-pt="Chuva" data-en="Rain">Chuva</span><span class="previsao-valor" data-valor="chuva"></span></div>
        <div class="previsao-linha">${icone('vento')}<span class="previsao-rotulo" data-i18n data-pt="Vento" data-en="Wind">Vento</span><span class="previsao-valor" data-valor="vento"></span></div>
        <div class="previsao-linha">${icone('ondas')}<span class="previsao-rotulo" data-i18n data-pt="Ondas" data-en="Waves">Ondas</span><span class="previsao-valor" data-valor="ondas"></span></div>
        <div class="previsao-linha">${icone('visibilidade')}<span class="previsao-rotulo" data-i18n data-pt="Visibilidade" data-en="Visibility">Visibilidade</span><span class="previsao-valor" data-valor="visibilidade"></span></div>
      </div>
      <div class="previsao-48h">
        <div class="previsao-linha">${icone('vento')}<span class="previsao-rotulo" data-i18n data-pt="Vento" data-en="Wind">Vento</span><span class="previsao-valor" data-valor-48="vento"></span></div>
        <div class="previsao-linha">${icone('ondas')}<span class="previsao-rotulo" data-i18n data-pt="Ondas" data-en="Waves">Ondas</span><span class="previsao-valor" data-valor-48="ondas"></span></div>
      </div>
    </div>
  </div>
  <p class="meteoro-instrucao" data-i18n data-pt="Passe o mouse, use Tab ou toque em uma subárea para ver as previsões de 24 e 48 horas. Clique ou toque novamente para fechar." data-en="Hover, use Tab, or tap a subarea to view the 24 and 48-hour forecasts. Click or tap again to close.">Passe o mouse, use Tab ou toque em uma subárea para ver as previsões de 24 e 48 horas. Clique ou toque novamente para fechar.</p>
  <script type="application/json" class="dados-previsao">${dadosJson}</script>
</div>
${htmlParteUm('pt')}
${htmlParteDois(p2Pt, 'pt')}
${htmlParteTres(p3Pt, 'pt')}
${secoesEn}
<script>
${tpl.interactionJs}
</script>
</div>
`;

    const php = `<?php
declare(strict_types=1);
header('Content-Type: text/html; charset=UTF-8');
?>
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>METEOROMARINHA — METAREA V</title>
</head>
<body>
${fragmento}</body>
</html>
`;
    return { fragmento, php, dadosIdiomas };
  }

  /* --------------------------------------------------------------------------
     7. COMPILADOR CENTRAL DOS 9 PRODUTOS + VALIDAÇÃO OPERACIONAL
     -------------------------------------------------------------------------- */
  function validarBoletimContingencia(parsed) {
    const alertas = [];
    if (!parsed?.pt?.headerText) alertas.push('Cabeçalho em Português não detectado.');
    if (!parsed?.en?.headerText) alertas.push('Parte em Inglês ("WEATHER AND SEA BULLETIN") não detectada.');

    const meta = parsed?.meta || {};
    const expectedDdHh = `${meta.dia || ''}${meta.horaZ || ''}00`;
    const p2HeaderPt = String(parsed?.pt?.parte2Header || '');
    const mP2 = p2HeaderPt.match(/(\d{6})/);
    if (mP2 && expectedDdHh.length === 6 && mP2[1] !== expectedDdHh) {
      alertas.push(`Cabeçalho da Parte 2 está com "${mP2[1]}" enquanto a rodada do boletim é "${expectedDdHh}".`);
    }

    const p2EnUp = String(parsed?.en?.parte2Body || '').toUpperCase();
    const termosPtSobras = ['FRENTE', 'ALTA ', 'BAIXA ', 'CAVADO', 'CRISTA', 'MOVENDO-SE', 'NÓS', 'ZCIT', 'ZCAS'];
    const achadosPt = termosPtSobras.filter(t => p2EnUp.includes(t));
    if (achadosPt.length) {
      alertas.push(`Atenção: possível termo em português na Parte 2 em Inglês (${achadosPt.join(', ')}). Revise ou clique em "Reaplicar PT → EN".`);
    }
    return alertas;
  }

  function gerarTodosProdutosTextoECatalogo(parsed) {
    if (!parsed || !parsed.meta) return null;
    const { ptLines, enLines } = montarParagrafosCompletosDeParsed(parsed);
    const meta = parsed.meta;
    const hh = meta.horaZ; // "00" ou "12"
    const nextHh = hh === '12' ? '00' : '12';

    const portTxt = gerarTxtPort(parsed);
    const rioRadioTxt = gerarTxtRioRadio(parsed);
    const safetynetTxt = gerarTxtSatelite24h(parsed, true);
    const iridiumGmdssTxt = gerarTxtSatelite24h(parsed, false);
    const datameteTxt = gerarTxtDatamete(parsed, uiDatameteStampOverride);

    const mikeName = `M${meta.anoYY}${meta.mesNum}${meta.dia}${hh}.odt`;
    const sisPtName = `M${meta.ano}${meta.mesNum}${meta.dia}${hh}Z.odt`;
    const sisEnName = `M${meta.ano}${meta.mesNum}${meta.dia}${hh}Z_en.odt`;
    const minutaName = `METEORO${nextHh}.odt`;

    const mikeOdt = gerarBlobOdtDeLinhas(ptLines, `${mikeName} (${meta.dia}/${meta.mesNum}/${meta.ano} ${hh}Z)`);
    const sisPtOdt = gerarBlobOdtDeLinhas(ptLines, `SISGEODEF PT ${meta.dia}/${meta.mesNum}/${meta.ano} ${hh}Z`);
    const sisEnOdt = gerarBlobOdtDeLinhas(enLines, `SISGEODEF EN ${meta.dia}/${meta.mesNum}/${meta.ano} ${hh}Z`);
    const minutaLines = gerarLinhasMinutaMais12h(parsed);
    const minutaOdt = gerarBlobOdtDeLinhas(minutaLines, `MINUTA METEORO${nextHh}`);

    // Metadados do Iridium GMDSS
    const refId = `${meta.ano}${meta.mesNum}${meta.dia}${hh}`;
    let scheduleInfo = '';
    if (hh === '12') {
      const dtBase = new Date(Date.UTC(parseInt(meta.ano, 10), parseInt(meta.mesNum, 10) - 1, parseInt(meta.dia, 10), 12, 0, 0));
      const dtNext = new Date(dtBase.getTime() + 86400000);
      const nextIso = `${dtNext.getUTCFullYear()}-${String(dtNext.getUTCMonth() + 1).padStart(2, '0')}-${String(dtNext.getUTCDate()).padStart(2, '0')}`;
      scheduleInfo = `Start: ${meta.dateIso} 19:30 UTC • End: ${nextIso} 07:30 UTC`;
    } else {
      scheduleInfo = `Start: ${meta.dateIso} 07:30 UTC • End: ${meta.dateIso} 19:30 UTC`;
    }
    const iridiumBytes = encodeIso88591Bytes(iridiumGmdssTxt).length;

    const produtos = {
      mike: {
        id: 'mike',
        btnLabel: 'MIKE',
        subLabel: mikeName,
        fileName: mikeName,
        kind: 'odt',
        destHint: `Pasta do dia (${meta.pastaPremet}) e Arquivos / Meteoromarinha (baixado e arquivado sempre como ${mikeName} — somente Português).`,
        previewText: ptLines.join('\n'),
        bytes: mikeOdt.bytes,
        blob: mikeOdt.blob
      },
      sisgeodef: {
        id: 'sisgeodef',
        btnLabel: 'SISGEODEF',
        subLabel: '2 arqs (.odt PT e EN)',
        fileName: sisPtName,
        fileNameEn: sisEnName,
        kind: 'odt_dual',
        destHint: 'Arquivamento interno (Sistema de Defesa + PAM / Previsão Ambiental Marinha) — 1 arquivo em Português e 1 em Inglês.',
        previewTextPt: ptLines.join('\n'),
        previewTextEn: enLines.join('\n'),
        bytesPt: sisPtOdt.bytes,
        blobPt: sisPtOdt.blob,
        bytesEn: sisEnOdt.bytes,
        blobEn: sisEnOdt.blob
      },
      port: {
        id: 'port',
        btnLabel: `PORT ${hh}`,
        subLabel: `PORT${hh}.txt`,
        fileName: `PORT${hh}.txt`,
        altFileName: hh === '12' ? 'PORT18.txt' : '',
        kind: 'txt',
        destHint: `SIGAD → Para: ERMRIO | Assunto: PORT${hh} | Precedência: Imediata | Trâmite: CHM-COMUNICAÇÕES (EN+ST em cima, PT+BT embaixo, 56 col).`,
        previewText: portTxt,
        bytes: encodeIso88591Bytes(portTxt)
      },
      iridium: {
        id: 'iridium',
        btnLabel: 'IRIDIUM',
        subLabel: '24h EN (GMDSS)',
        fileName: `IRIDIUM${hh}_GMDSS.txt`,
        kind: 'iridium',
        destHint: `GMDSS Iridium (https://gmdss.iridium.com) → Ref ID: ${refId} | ${scheduleInfo} | Tamanho: ${iridiumBytes} bytes (colar SEM NNNN).`,
        refId,
        scheduleInfo,
        bytesLen: iridiumBytes,
        previewText: iridiumGmdssTxt,
        bytes: encodeIso88591Bytes(iridiumGmdssTxt)
      },
      safetynet: {
        id: 'safetynet',
        btnLabel: 'SAFETYNET',
        subLabel: `SAFETYNET${hh}.txt`,
        fileName: `SAFETYNET${hh}.txt`,
        kind: 'txt',
        destHint: `MSDS → Meteorological > 61 Metarea > Safety > Start Date (UTC): ${hh === '12' ? '19:30' : '07:30'} (24h Inglês + NNNN).`,
        previewText: safetynetTxt,
        bytes: encodeIso88591Bytes(safetynetTxt)
      },
      datamete: {
        id: 'datamete',
        btnLabel: 'DATAMETE',
        subLabel: `SAFETYNE${hh}.txt`,
        fileName: `SAFETYNE${hh}.txt`,
        kind: 'datamete',
        destHint: 'Zimbra → Para: DATAMET (INMET) | Assunto: Dados Meteorológicos (Somente Inglês conforme acordo com INMET).',
        previewText: datameteTxt,
        bytes: encodeIso88591Bytes(datameteTxt)
      },
      rioradio: {
        id: 'rioradio',
        btnLabel: 'RIORADIO / EMBRATEL',
        subLabel: `Rio_Radio_email${hh}.txt`,
        fileName: `Rio_Radio_email${hh}.txt`,
        kind: 'txt',
        destHint: 'Zimbra → Para: Rio Rádio Embratel | Assunto: METEOROMARINHA (Somente Português, 56 col, SEM o BT final).',
        previewText: rioRadioTxt,
        bytes: encodeIso88591Bytes(rioRadioTxt)
      },
      minuta: {
        id: 'minuta',
        btnLabel: 'MINUTA PRÓXIMO (+12h)',
        subLabel: minutaName,
        fileName: minutaName,
        kind: 'odt',
        destHint: `Minuta base (+12h) para o próximo previsor atualizar (${minutaName} — datas da Parte 2 e validades da Parte 3 avançadas em +12h).`,
        previewText: minutaLines.join('\n'),
        bytes: minutaOdt.bytes,
        blob: minutaOdt.blob
      },
      site: {
        id: 'site',
        btnLabel: 'SITE (METAREA V)',
        subLabel: 'figuraMeteoroSite.php',
        fileName: 'figuraMeteoroSite.php',
        kind: 'site',
        destHint: 'Página PHP interativa completa com mapa da METAREA V (24h/48h, PT/EN) para publicação no site do CHM.',
        previewText: '',
        php: '',
        fragmento: ''
      }
    };

    if (global.SMM_METEORO_SITE_TEMPLATE) {
      const siteOut = gerarSiteFragmentoEPhp(parsed, global.SMM_METEORO_SITE_TEMPLATE);
      if (siteOut) {
        produtos.site.php = siteOut.php;
        produtos.site.fragmento = siteOut.fragmento;
        produtos.site.previewText = JSON.stringify(siteOut.dadosIdiomas, null, 2);
      }
    }

    _lastRenderedProducts = produtos;
    return produtos;
  }

  /* --------------------------------------------------------------------------
     8. ESTADO & SINCRONIZAÇÃO COM O PLANTÃO (SUPABASE)
     -------------------------------------------------------------------------- */
  function getSmmStateObj() {
    if (typeof global.getSmmStateV45 === 'function') {
      const s = global.getSmmStateV45();
      if (s && typeof s === 'object') return s;
    }
    try { if (typeof state === 'object' && state) return state; } catch (_) {}
    return (typeof global.state === 'object' && global.state) ? global.state : null;
  }

  function getSmmSectionDataObj() {
    if (typeof global._smmSecPinOpsV57?.getSectionData === 'function') {
      const sd = global._smmSecPinOpsV57.getSectionData();
      if (sd && typeof sd === 'object') return sd;
    }
    try { if (typeof sectionData === 'object' && sectionData) return sectionData; } catch (_) {}
    return (typeof global.sectionData === 'object' && global.sectionData) ? global.sectionData : null;
  }

  function getSmmAuthSessionObj() {
    try { if (typeof smmAuthSession === 'object' && smmAuthSession) return smmAuthSession; } catch (_) {}
    return (typeof global.smmAuthSession === 'object' && global.smmAuthSession) ? global.smmAuthSession : null;
  }

  function getSmmSectionRoomId() {
    try { if (typeof SECTION_ROOM_ID === 'string' && SECTION_ROOM_ID) return SECTION_ROOM_ID; } catch (_) {}
    if (typeof global.SECTION_ROOM_ID === 'string' && global.SECTION_ROOM_ID) return global.SECTION_ROOM_ID;
    return 'smm-chm-secao-comparacoes';
  }

  function garantirEstadoContingenciaSMM() {
    const st = getSmmStateObj();
    if (!st || typeof st !== 'object') return null;
    if (!st.mmContingencia || typeof st.mmContingencia !== 'object') {
      st.mmContingencia = {
        active: false,
        fileName: '',
        updatedAt: '',
        updatedBy: '',
        roundHoraZ: '00',
        dateStr: '',
        pastaPremet: '',
        autoTranslateP2: true,
        parsed: null
      };
    }
    return st.mmContingencia;
  }

  function salvarContingenciaNoEstado() {
    const c = garantirEstadoContingenciaSMM();
    if (!c) return;
    c.updatedAt = new Date().toISOString();
    const sess = getSmmAuthSessionObj();
    const who = (typeof global.obterNomeOperadorAtual === 'function' ? global.obterNomeOperadorAtual() : '') ||
      (sess ? (sess.email || '').split('@')[0] : '') ||
      'Plantão';
    c.updatedBy = who;
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    atualizarBadgesContingenciaSMM();
  }

  function atualizarBadgesContingenciaSMM() {
    if (typeof document === 'undefined') return;
    const c = garantirEstadoContingenciaSMM();
    const ativo = Boolean(c && c.active && c.parsed);
    const label = ativo ? `${c.roundHoraZ || '00'}Z` : '';

    const setBadge = (id, txt, show) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = txt;
      el.style.display = show ? '' : 'none';
    };

    setBadge('badgeNavMmContingencia', label ? `${label} PRONTO` : 'OFF', ativo);
    setBadge('dsbBadgeMmContingencia', label, ativo);
    setBadge('badgeChkMmContingencia', label ? `Contingência ${label}` : '', ativo);
  }

  /* --------------------------------------------------------------------------
     9. INTERFACE DO MODAL & INTERAÇÃO DO USUÁRIO
     -------------------------------------------------------------------------- */
  function abrirModalContingenciaMeteoroSMM() {
    if (typeof document === 'undefined') return;
    const bd = document.getElementById('mmContingenciaBackdrop');
    if (!bd) return;
    bd.classList.add('open');
    renderizarModalContingenciaSMM();
  }

  function fecharModalContingenciaMeteoroSMM() {
    if (typeof document === 'undefined') return;
    document.getElementById('mmContingenciaBackdrop')?.classList.remove('open');
  }

  async function processarArquivoContingenciaSMM(file) {
    if (!file) return;
    try {
      const name = String(file.name || 'boletim.txt');
      const ab = await file.arrayBuffer();
      let parsed;
      if (/\.odt$/i.test(name)) {
        const xml = await extrairContentXmlDeOdtArrayBuffer(ab);
        const paras = extrairParagrafosDeContentXml(xml);
        parsed = parsearBoletimMeteoroSMM(paras);
      } else {
        const raw = decodificarTextoDeBuffer(ab);
        parsed = parsearBoletimMeteoroSMM(raw);
      }

      const c = garantirEstadoContingenciaSMM();
      if (c) {
        c.active = true;
        c.fileName = name;
        c.roundHoraZ = parsed.meta.horaZ;
        c.dateStr = `${parsed.meta.dia}/${parsed.meta.mesNum}/${parsed.meta.ano}`;
        c.pastaPremet = parsed.meta.pastaPremet;
        c.parsed = parsed;
        if (c.autoTranslateP2 !== false && parsed.pt.parte2Body && !parsed.en.parte2Body) {
          parsed.en.parte2Body = traduzirParte2SinoticaPtParaEnSMM(parsed.pt.parte2Body);
        }
        salvarContingenciaNoEstado();
      }
      uiSelectedProduct = 'port';
      renderizarModalContingenciaSMM();
      if (typeof global.mostrarToast === 'function') {
        global.mostrarToast(`🌊 Boletim ${parsed.meta.dia}/${parsed.meta.mesNum}/${parsed.meta.ano} (${parsed.meta.horaZ}Z) carregado! Pasta ${parsed.meta.pastaPremet}`);
      }
    } catch (err) {
      if (typeof global.mostrarToast === 'function') {
        global.mostrarToast('❌ Erro ao ler arquivo de contingência: ' + (err?.message || err));
      }
    }
  }

  function importarTextoColadoContingenciaSMM() {
    const inp = document.getElementById('mmContPasteInput');
    const raw = inp ? inp.value.trim() : '';
    if (!raw) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('⚠️ Cole o texto do e-mail de contingência primeiro.');
      return;
    }
    const parsed = parsearBoletimMeteoroSMM(raw);
    const c = garantirEstadoContingenciaSMM();
    if (c) {
      c.active = true;
      c.fileName = `Colado_${parsed.meta.dia}${parsed.meta.mesNum}${parsed.meta.anoYY}_${parsed.meta.horaZ}Z.txt`;
      c.roundHoraZ = parsed.meta.horaZ;
      c.dateStr = `${parsed.meta.dia}/${parsed.meta.mesNum}/${parsed.meta.ano}`;
      c.pastaPremet = parsed.meta.pastaPremet;
      c.parsed = parsed;
      salvarContingenciaNoEstado();
    }
    renderizarModalContingenciaSMM();
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(`✅ Texto importado (${parsed.meta.dia}/${parsed.meta.mesNum}/${parsed.meta.ano} • ${parsed.meta.horaZ}Z)!`);
    }
  }

  function atualizarParte2PtContingenciaSMM(novoTexto) {
    const c = garantirEstadoContingenciaSMM();
    if (!c?.parsed) return;
    c.parsed.pt.parte2Body = novoTexto;
    if (c.autoTranslateP2 !== false) {
      const traduzido = traduzirParte2SinoticaPtParaEnSMM(novoTexto);
      c.parsed.en.parte2Body = traduzido;
      const elEn = document.getElementById('mmContP2En');
      if (elEn && document.activeElement !== elEn) elEn.value = traduzido;
    }
    salvarContingenciaNoEstado();
    renderizarGradeEPreviewProdutosSMM();
  }

  function atualizarParte2HeaderPtContingenciaSMM(novoHeader) {
    const c = garantirEstadoContingenciaSMM();
    if (!c?.parsed) return;
    c.parsed.pt.parte2Header = novoHeader;
    if (c.autoTranslateP2 !== false) {
      const trH = traduzirCabecalhoParte2PtParaEnSMM(novoHeader);
      c.parsed.en.parte2Header = trH;
      const elEn = document.getElementById('mmContP2HeaderEn');
      if (elEn && document.activeElement !== elEn) elEn.value = trH;
    }
    salvarContingenciaNoEstado();
    renderizarGradeEPreviewProdutosSMM();
  }

  function atualizarParte2EnContingenciaSMM(novoTexto) {
    const c = garantirEstadoContingenciaSMM();
    if (!c?.parsed) return;
    c.parsed.en.parte2Body = novoTexto;
    salvarContingenciaNoEstado();
    renderizarGradeEPreviewProdutosSMM();
  }

  function atualizarParte2HeaderEnContingenciaSMM(novoHeader) {
    const c = garantirEstadoContingenciaSMM();
    if (!c?.parsed) return;
    c.parsed.en.parte2Header = novoHeader;
    salvarContingenciaNoEstado();
    renderizarGradeEPreviewProdutosSMM();
  }

  function reaplicarTraducaoParte2PtParaEnSMM() {
    const c = garantirEstadoContingenciaSMM();
    if (!c?.parsed) return;
    c.parsed.en.parte2Header = traduzirCabecalhoParte2PtParaEnSMM(c.parsed.pt.parte2Header);
    c.parsed.en.parte2Body = traduzirParte2SinoticaPtParaEnSMM(c.parsed.pt.parte2Body);
    salvarContingenciaNoEstado();
    renderizarModalContingenciaSMM();
    if (typeof global.mostrarToast === 'function') global.mostrarToast('🔄 Parte 2 em Inglês atualizada a partir do Português!');
  }

  function alternarAutoTraducaoParte2SMM(checked) {
    const c = garantirEstadoContingenciaSMM();
    if (!c) return;
    c.autoTranslateP2 = Boolean(checked);
    if (c.autoTranslateP2 && c.parsed) {
      c.parsed.en.parte2Body = traduzirParte2SinoticaPtParaEnSMM(c.parsed.pt.parte2Body);
      c.parsed.en.parte2Header = traduzirCabecalhoParte2PtParaEnSMM(c.parsed.pt.parte2Header);
    }
    salvarContingenciaNoEstado();
    renderizarModalContingenciaSMM();
  }

  function atualizarCampoCompletoContingenciaSMM(lang, campo, valor) {
    const c = garantirEstadoContingenciaSMM();
    if (!c?.parsed?.[lang]) return;
    c.parsed[lang][campo] = valor;
    c.parsed.meta = extrairMetadadosDataHoraBoletim(montarParagrafosCompletosDeParsed(c.parsed).allLines);
    c.roundHoraZ = c.parsed.meta.horaZ;
    c.dateStr = `${c.parsed.meta.dia}/${c.parsed.meta.mesNum}/${c.parsed.meta.ano}`;
    c.pastaPremet = c.parsed.meta.pastaPremet;
    salvarContingenciaNoEstado();
    renderizarGradeEPreviewProdutosSMM();
  }

  function limparContingenciaMeteoroSMM() {
    const c = garantirEstadoContingenciaSMM();
    if (!c) return;
    c.active = false;
    c.fileName = '';
    c.parsed = null;
    uiDatameteStampOverride = '';
    salvarContingenciaNoEstado();
    renderizarModalContingenciaSMM();
    if (typeof global.mostrarToast === 'function') global.mostrarToast('🧹 Contingência do Meteoromarinha limpa.');
  }

  async function selecionarProdutoContingenciaSMM(prodId) {
    uiSelectedProduct = prodId;
    if (prodId === 'site' && !global.SMM_METEORO_SITE_TEMPLATE) {
      renderizarGradeEPreviewProdutosSMM(true);
      await garantirTemplateSiteCarregadoSMM();
    }
    renderizarGradeEPreviewProdutosSMM(false);
  }

  function baixarBytesComoArquivo(fileName, dataOrBlob, mime = 'application/octet-stream') {
    const blob = dataOrBlob instanceof Blob ? dataOrBlob : new Blob([dataOrBlob], { type: mime });
    if (typeof global.baixarBlobGenerico === 'function') {
      global.baixarBlobGenerico(fileName, blob);
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function copiarTextoContingenciaSMM(txt, msgOk) {
    if (typeof global.copiarTexto === 'function') {
      global.copiarTexto(txt, msgOk);
      return;
    }
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        if (typeof global.mostrarToast === 'function') global.mostrarToast(msgOk || '📋 Copiado!');
      });
    }
  }

  /* --------------------------------------------------------------------------
     8B. ARQUIVAMENTO AUTOMÁTICO DO MIKE (M{AA}{MM}{DD}{HH}.odt) EM ARQUIVOS/METEOROMARINHA
     -------------------------------------------------------------------------- */
  const PASTAS_MESES_MAP = {
    '01': '01_JANEIRO', '02': '02_FEVEREIRO', '03': '03_MARCO', '04': '04_ABRIL',
    '05': '05_MAIO', '06': '06_JUNHO', '07': '07_JULHO', '08': '08_AGOSTO',
    '09': '09_SETEMBRO', '10': '10_OUTUBRO', '11': '11_NOVEMBRO', '12': '12_DEZEMBRO'
  };
  let _mikeArchiveInFlightHash = '';

  function hashFnv1aFallback(bytes, textStr) {
    let h = 0x811c9dc5;
    if (bytes && bytes.length) {
      for (let i = 0; i < bytes.length; i++) {
        h ^= bytes[i];
        h = Math.imul(h, 0x01000193);
      }
    }
    const s = String(textStr || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return 'fnv_' + (h >>> 0).toString(16).padStart(8, '0') + '_' + (bytes?.length || 0);
  }

  function montarRegistroArquivoMikeMeteoromarinha(parsed) {
    if (!parsed?.meta) return null;
    const { ptLines } = montarParagrafosCompletosDeParsed(parsed);
    const meta = parsed.meta;
    const hh = meta.horaZ === '12' ? '12' : '00';
    const fileName = `M${meta.anoYY}${meta.mesNum}${meta.dia}${hh}.odt`;
    const refDate = `${meta.ano}-${meta.mesNum}-${meta.dia}`;
    let pastasMapOfic = null;
    try { if (typeof PASTAS_MESES_OFICIAIS === 'object' && PASTAS_MESES_OFICIAIS) pastasMapOfic = PASTAS_MESES_OFICIAIS; } catch (_) {}
    if (!pastasMapOfic && typeof global.PASTAS_MESES_OFICIAIS === 'object' && global.PASTAS_MESES_OFICIAIS) {
      pastasMapOfic = global.PASTAS_MESES_OFICIAIS;
    }
    const pastaMes = (pastasMapOfic && pastasMapOfic[meta.mesNum])
      || PASTAS_MESES_MAP[meta.mesNum]
      || `${meta.mesNum}_MES`;
    const targetFolder = `validacao_chm/METEOROMARINHA/${meta.ano}/${pastaMes}/`;
    const textIntegral = ptLines.join('\n');
    const odt = gerarBlobOdtDeLinhas(ptLines, `${fileName} (${meta.dia}/${meta.mesNum}/${meta.ano} ${hh}Z)`);
    const ab = odt.bytes.buffer.slice(odt.bytes.byteOffset, odt.bytes.byteOffset + odt.bytes.byteLength);
    const textNorm = typeof global.sanitizarTextoJsonb === 'function'
      ? global.sanitizarTextoJsonb(textIntegral, Number.MAX_SAFE_INTEGER)
      : textIntegral;
    const contentHash = typeof global.calcularHashConteudoArquivoSMM === 'function'
      ? global.calcularHashConteudoArquivoSMM(ab, textNorm)
      : hashFnv1aFallback(odt.bytes, textNorm);
    const detectedMeta = `Boletim ${meta.dia}/${meta.mesNum}/${meta.ano} • ${hh}00Z • 24H/48H (Contingência)`;
    return {
      fileName,
      refDate,
      pastaMes,
      targetFolder,
      detectedMeta,
      text: textNorm,
      bytes: odt.bytes,
      ab,
      size: odt.bytes.length,
      mimeType: 'application/vnd.oasis.opendocument.text',
      contentHash
    };
  }

  async function arquivarMikeEmArquivosMeteoromarinhaSMM(parsedInput, opts = {}) {
    const parsed = parsedInput || garantirEstadoContingenciaSMM()?.parsed;
    if (!parsed?.meta) return { ok: false, reason: 'sem_boletim' };
    const reg = montarRegistroArquivoMikeMeteoromarinha(parsed);
    if (!reg) return { ok: false, reason: 'registro_invalido' };

    const c = garantirEstadoContingenciaSMM();
    if (opts.onlyIfChanged && c?.archivedMeta?.contentHash === reg.contentHash && c?.archivedMeta?.fileName === reg.fileName) {
      return { ok: true, alreadySynced: true, fileName: reg.fileName, targetFolder: reg.targetFolder };
    }
    if (_mikeArchiveInFlightHash === reg.contentHash) {
      return { ok: true, inFlight: true, fileName: reg.fileName, targetFolder: reg.targetFolder };
    }

    const sess = getSmmAuthSessionObj();
    if (sess && sess.isSupervisor === false) {
      if (c) {
        c.archivedMeta = {
          fileName: reg.fileName,
          targetFolder: reg.targetFolder,
          contentHash: '',
          pendingSupervisor: true,
          note: 'Gerado pelo plantão — aguardando Supervisor salvar na nuvem da Seção.'
        };
      }
      if (!opts.silent && typeof global.mostrarToast === 'function') {
        global.mostrarToast(`ℹ️ ${reg.fileName} baixado! Para gravar na pasta Arquivos/Meteoromarinha da nuvem, um Supervisor deve salvar/sincronizar.`);
      }
      atualizarIndicadorArquivamentoMikeUI();
      return { ok: false, reason: 'operator_readonly', fileName: reg.fileName };
    }

    const secData = getSmmSectionDataObj();
    if (!secData) {
      return { ok: false, reason: 'sem_sectionData', fileName: reg.fileName };
    }
    if (!Array.isArray(secData.files)) secData.files = [];

    _mikeArchiveInFlightHash = reg.contentHash;
    try {
      const autor = (typeof global.obterNomeOperadorAtual === 'function' ? global.obterNomeOperadorAtual() : '')
        || (sess?.email ? sess.email.split('@')[0] : '')
        || 'Contingência SMM';
      const roomId = getSmmSectionRoomId();

      const dupIdx = secData.files.findIndex(ex =>
        ex && ex.category === 'meteoromarinha' && (
          ex.fileName === reg.fileName ||
          (ex.refDate === reg.refDate && /^M\d{6}(?:00|12)\b/i.test(ex.fileName || '') && ex.fileName.toUpperCase() === reg.fileName.toUpperCase())
        )
      );

      if (dupIdx >= 0 && secData.files[dupIdx]?.contentHash === reg.contentHash && secData.files[dupIdx]?.cloudSaved) {
        if (c) {
          c.archivedMeta = {
            fileName: reg.fileName,
            targetFolder: reg.targetFolder,
            contentHash: reg.contentHash,
            archivedAt: secData.files[dupIdx].uploadedAt || new Date().toISOString(),
            by: autor
          };
          if (typeof global.salvarEstado === 'function') global.salvarEstado();
        }
        atualizarIndicadorArquivamentoMikeUI();
        return { ok: true, alreadySynced: true, fileName: reg.fileName, targetFolder: reg.targetFolder };
      }

      const ts = Date.now();
      const docKey = `sec-meteoromarinha-${reg.refDate}-${reg.fileName.replace(/[^\w.\-]/g, '_')}-${ts}`;
      const oldDocKey = dupIdx >= 0 ? secData.files[dupIdx]?.docKey : '';
      const oldStoragePath = dupIdx >= 0 ? secData.files[dupIdx]?.storagePath : '';
      const oldProvider = dupIdx >= 0 ? secData.files[dupIdx]?.storageProvider : '';

      let cloudSaved = false;
      let storagePath = '';
      let storageProvider = 'legacy_db';

      if (typeof global.uploadArquivoStorageOuLegadoSMM === 'function') {
        const up = await global.uploadArquivoStorageOuLegadoSMM('secao', docKey, reg.ab, reg.fileName, reg.mimeType, roomId, autor);
        cloudSaved = Boolean(up?.ok);
        storagePath = up?.storagePath || '';
        storageProvider = up?.storageMode || (storagePath ? 'supabase_storage' : 'legacy_db');
        if (cloudSaved && oldDocKey && oldDocKey !== docKey && typeof global.excluirArquivoStorageOuLegadoSMM === 'function') {
          global.excluirArquivoStorageOuLegadoSMM(oldDocKey, oldStoragePath, oldProvider).catch(() => {});
        }
      }

      const novoObj = {
        id: 'sf_' + ts,
        docKey,
        storagePath,
        storageProvider,
        contentHash: reg.contentHash,
        refDate: reg.refDate,
        category: 'meteoromarinha',
        fileName: reg.fileName,
        originalName: reg.fileName,
        targetFolder: reg.targetFolder,
        sourceSubfolder: 'contingencia',
        detectedMeta: reg.detectedMeta,
        numAviso: '',
        tipoAviso: '',
        areasDetectadas: [],
        isTemplate: false,
        mimeType: reg.mimeType,
        size: reg.size,
        text: reg.text,
        cloudSaved,
        uploadedBy: autor,
        uploadedAt: new Date().toISOString()
      };

      if (dupIdx >= 0) {
        secData.files.splice(dupIdx, 1, novoObj);
      } else {
        secData.files.unshift(novoObj);
      }

      const ym = reg.refDate.slice(0, 7);
      if (typeof global.invalidarHashPastaCompV49 === 'function') {
        global.invalidarHashPastaCompV49('meteoromarinha', ym);
      }

      let syncedOk = true;
      if (typeof global.salvarDadosSecaoNuvem === 'function') {
        syncedOk = await global.salvarDadosSecaoNuvem({ silent: Boolean(opts.silent) });
      }
      if (typeof global.propagarAlteracaoSistemaSMM === 'function') {
        global.propagarAlteracaoSistemaSMM('arquivos');
      }

      if (c) {
        c.archivedMeta = {
          fileName: reg.fileName,
          targetFolder: reg.targetFolder,
          contentHash: syncedOk ? reg.contentHash : '',
          archivedAt: new Date().toISOString(),
          by: autor,
          cloudSaved: Boolean(cloudSaved && syncedOk)
        };
        if (typeof global.salvarEstado === 'function') global.salvarEstado();
      }
      atualizarIndicadorArquivamentoMikeUI();

      if (!opts.silent && typeof global.mostrarToast === 'function') {
        global.mostrarToast(
          cloudSaved && syncedOk
            ? `☁️ ${reg.fileName} salvo automaticamente em Arquivos / Meteoromarinha (${reg.targetFolder})!`
            : `💾 ${reg.fileName} adicionado à lista local de Arquivos/Meteoromarinha.`
        );
      }
      return { ok: true, fileName: reg.fileName, targetFolder: reg.targetFolder, cloudSaved, syncedOk };
    } catch (err) {
      if (!opts.silent && typeof global.mostrarToast === 'function') {
        global.mostrarToast('⚠️ Não foi possível arquivar automaticamente na Seção: ' + (err?.message || err));
      }
      return { ok: false, error: err?.message || String(err) };
    } finally {
      _mikeArchiveInFlightHash = '';
    }
  }

  function obterStatusArquivamentoMike() {
    const c = garantirEstadoContingenciaSMM();
    if (!c?.parsed) return { state: 'none', text: '' };
    const reg = montarRegistroArquivoMikeMeteoromarinha(c.parsed);
    if (!reg) return { state: 'none', text: '' };
    const am = c.archivedMeta;
    if (am?.contentHash === reg.contentHash && am?.fileName === reg.fileName) {
      return { state: 'synced', fileName: reg.fileName, folder: reg.targetFolder, text: `✅ ${reg.fileName} salvo em Arquivos/Meteoromarinha` };
    }
    if (am?.pendingSupervisor) {
      return { state: 'pending_sup', fileName: reg.fileName, folder: reg.targetFolder, text: `⏳ ${reg.fileName} pronto (Supervisor salva na nuvem)` };
    }
    return { state: 'pending', fileName: reg.fileName, folder: reg.targetFolder, text: `☁️ ${reg.fileName} pendente salvar em Arquivos` };
  }

  function atualizarIndicadorArquivamentoMikeUI() {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('mmContMikeArchiveBadge');
    if (!el) return;
    const st = obterStatusArquivamentoMike();
    if (st.state === 'none') { el.style.display = 'none'; return; }
    el.style.display = '';
    el.textContent = st.text;
    el.className = st.state === 'synced' ? 'badge badge-success' : 'badge badge-warn';
    el.title = st.folder ? `Destino: ${st.folder}` : '';
  }

  function baixarProdutoSelecionadoSMM(prodId, variant = '') {
    const c = garantirEstadoContingenciaSMM();
    if (!c?.parsed) return;
    const prods = _lastRenderedProducts || gerarTodosProdutosTextoECatalogo(c.parsed);
    const p = prods?.[prodId];
    if (!p) return;

    if (prodId === 'sisgeodef') {
      if (variant === 'pt' || variant === 'both') baixarBytesComoArquivo(p.fileName, p.blobPt);
      if (variant === 'en' || variant === 'both') {
        setTimeout(() => baixarBytesComoArquivo(p.fileNameEn, p.blobEn), variant === 'both' ? 220 : 0);
      }
      arquivarMikeEmArquivosMeteoromarinhaSMM(c.parsed, { onlyIfChanged: true, silent: false }).catch(() => {});
      if (typeof global.mostrarToast === 'function') global.mostrarToast('⬇️ Arquivo(s) SISGEODEF baixado(s)!');
      return;
    }
    if (prodId === 'port' && variant === 'port18' && p.altFileName) {
      baixarBytesComoArquivo(p.altFileName, p.bytes, 'text/plain;charset=iso-8859-1');
      arquivarMikeEmArquivosMeteoromarinhaSMM(c.parsed, { onlyIfChanged: true, silent: false }).catch(() => {});
      if (typeof global.mostrarToast === 'function') global.mostrarToast(`⬇️ ${p.altFileName} baixado!`);
      return;
    }
    if (prodId === 'site') {
      if (!p.php) {
        if (typeof global.mostrarToast === 'function') global.mostrarToast('⏳ Carregando mapa METAREA V...');
        return;
      }
      const enc = new TextEncoder();
      if (variant === 'html') {
        const htmlDoc = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>METEOROMARINHA — METAREA V</title></head><body>${p.fragmento}</body></html>`;
        baixarBytesComoArquivo('figuraMeteoroSite.html', enc.encode(htmlDoc), 'text/html;charset=utf-8');
      } else {
        baixarBytesComoArquivo('figuraMeteoroSite.php', enc.encode(p.php), 'application/x-httpd-php;charset=utf-8');
      }
      arquivarMikeEmArquivosMeteoromarinhaSMM(c.parsed, { onlyIfChanged: true, silent: false }).catch(() => {});
      if (typeof global.mostrarToast === 'function') global.mostrarToast('⬇️ Arquivo do Site baixado!');
      return;
    }
    if (p.blob) {
      baixarBytesComoArquivo(p.fileName, p.blob);
    } else if (p.bytes) {
      baixarBytesComoArquivo(p.fileName, p.bytes, 'text/plain;charset=iso-8859-1');
    }
    arquivarMikeEmArquivosMeteoromarinhaSMM(c.parsed, { onlyIfChanged: true, silent: false }).catch(() => {});
    if (typeof global.mostrarToast === 'function') global.mostrarToast(`⬇️ ${p.fileName} baixado!`);
  }

  async function baixarTodosProdutosZipSMM() {
    const c = garantirEstadoContingenciaSMM();
    if (!c?.parsed) return;
    if (!global.SMM_METEORO_SITE_TEMPLATE) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('⏳ Preparando mapa do site e empacotando produtos...');
      await garantirTemplateSiteCarregadoSMM();
    }
    const prods = gerarTodosProdutosTextoECatalogo(c.parsed);
    const pasta = c.parsed.meta.pastaPremet || 'METEORO.MET';
    const enc = new TextEncoder();

    const entries = [
      { path: `${pasta}/${prods.mike.fileName}`, bytes: prods.mike.bytes },
      { path: `${pasta}/${prods.sisgeodef.fileName}`, bytes: prods.sisgeodef.bytesPt },
      { path: `${pasta}/${prods.sisgeodef.fileNameEn}`, bytes: prods.sisgeodef.bytesEn },
      { path: `${pasta}/${prods.port.fileName}`, bytes: prods.port.bytes },
      { path: `${pasta}/${prods.safetynet.fileName}`, bytes: prods.safetynet.bytes },
      { path: `${pasta}/${prods.iridium.fileName}`, bytes: prods.iridium.bytes },
      { path: `${pasta}/${prods.datamete.fileName}`, bytes: prods.datamete.bytes },
      { path: `${pasta}/${prods.rioradio.fileName}`, bytes: prods.rioradio.bytes },
      { path: `${pasta}/${prods.minuta.fileName}`, bytes: prods.minuta.bytes }
    ];
    if (prods.site.php) {
      entries.push({ path: `${pasta}/figuraMeteoroSite.php`, bytes: enc.encode(prods.site.php) });
    }

    const zipBlob = gerarBlobZipSegura(entries);
    const zipName = `${pasta}_Produtos_Meteoromarinha.zip`;
    baixarBytesComoArquivo(zipName, zipBlob, 'application/zip');
    arquivarMikeEmArquivosMeteoromarinhaSMM(c.parsed, { onlyIfChanged: true, silent: false }).catch(() => {});
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(`📦 Pacote ${zipName} com ${entries.length} arquivos baixado!`);
    }
  }

  function atualizarCarimboDatameteAgoraSMM() {
    uiDatameteStampOverride = calcularStampUtcMaisMinutos(15);
    renderizarGradeEPreviewProdutosSMM(false);
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(`⏱️ Cabeçalho FQST02 atualizado para ${uiDatameteStampOverride}Z (UTC+15m)`);
    }
  }

  function abrirPreviewMapaSiteAoVivoSMM() {
    const p = _lastRenderedProducts?.site;
    if (!p?.fragmento) return;
    const htmlDoc = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Preview METAREA V — Contingência</title><style>body{margin:16px;display:flex;justify-content:center;background:#f1f5f9;font-family:Arial,sans-serif;}</style></head><body>${p.fragmento}</body></html>`;
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }

  function renderizarGradeEPreviewProdutosSMM(siteLoading = false) {
    const c = garantirEstadoContingenciaSMM();
    const gridEl = document.getElementById('mmContProdButtons');
    const viewEl = document.getElementById('mmContProdViewer');
    const alertsEl = document.getElementById('mmContAlertsBox');
    if (!gridEl || !viewEl) return;

    if (!c?.parsed) {
      gridEl.innerHTML = '';
      viewEl.innerHTML = '<div style="padding:24px;text-align:center;color:var(--text-muted);font-size:0.84rem;">Anexe o arquivo do e-mail de contingência ou cole o texto do Meteoromarinha para gerar os 9 produtos operacionais.</div>';
      if (alertsEl) alertsEl.innerHTML = '';
      return;
    }

    const prods = gerarTodosProdutosTextoECatalogo(c.parsed);
    atualizarIndicadorArquivamentoMikeUI();
    const alertas = validarBoletimContingencia(c.parsed);
    if (alertsEl) {
      alertsEl.innerHTML = alertas.length
        ? `<div style="background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.45);border-radius:8px;padding:8px 10px;font-size:0.76rem;color:var(--warn);"><strong>⚠️ Conferência rápida:</strong><ul style="margin:4px 0 0 16px;padding:0;">${alertas.map(a => `<li>${escHtml(a)}</li>`).join('')}</ul></div>`
        : `<div style="background:rgba(16,185,129,0.10);border:1px solid rgba(16,185,129,0.35);border-radius:8px;padding:6px 10px;font-size:0.75rem;color:var(--success);">✅ Boletim estruturado (${escHtml(c.parsed.meta.dia)}/${escHtml(c.parsed.meta.mesNum)}/${escHtml(c.parsed.meta.ano)} • ${escHtml(c.parsed.meta.horaZ)}Z • Pasta ${escHtml(c.parsed.meta.pastaPremet)}) — todos os 9 produtos prontos.</div>`;
    }

    const ordem = ['mike', 'sisgeodef', 'port', 'iridium', 'safetynet', 'datamete', 'rioradio', 'minuta', 'site'];
    gridEl.innerHTML = ordem.map(id => {
      const p = prods[id];
      const active = uiSelectedProduct === id;
      return `<button type="button" class="btn btn-sm ${active ? 'btn-primary' : ''}" data-mm-prod="${id}" style="display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:8px 10px;text-align:left;min-height:52px;border:1px solid ${active ? 'var(--accent)' : 'var(--border)'};" onclick="selecionarProdutoContingenciaSMM('${id}')">
        <span style="font-weight:800;font-size:0.78rem;">${escHtml(p.btnLabel)}</span>
        <span class="mono" style="font-size:0.67rem;opacity:0.85;">${escHtml(p.subLabel)}</span>
      </button>`;
    }).join('');

    const cur = prods[uiSelectedProduct] || prods.port;
    let actionBarHtml = '';
    let bodyHtml = '';

    if (cur.id === 'sisgeodef') {
      const txtShow = uiSisgeodefTab === 'en' ? cur.previewTextEn : cur.previewTextPt;
      const nomeShow = uiSisgeodefTab === 'en' ? cur.fileNameEn : cur.fileName;
      actionBarHtml = `
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <div class="pill-group">
            <button type="button" class="pill-btn ${uiSisgeodefTab === 'pt' ? 'active' : ''}" onclick="alternarAbaSisgeodefContSMM('pt')">🇧🇷 Português (${escHtml(cur.fileName)})</button>
            <button type="button" class="pill-btn ${uiSisgeodefTab === 'en' ? 'active' : ''}" onclick="alternarAbaSisgeodefContSMM('en')">🇺🇸 Inglês (${escHtml(cur.fileNameEn)})</button>
          </div>
          <button type="button" class="btn btn-xs" onclick="copiarTextoProdutoAtivoContSMM('${uiSisgeodefTab}')">📋 Copiar ${uiSisgeodefTab.toUpperCase()}</button>
          <button type="button" class="btn btn-xs btn-info" onclick="baixarProdutoSelecionadoSMM('sisgeodef','pt')">⬇️ ${escHtml(cur.fileName)}</button>
          <button type="button" class="btn btn-xs btn-info" onclick="baixarProdutoSelecionadoSMM('sisgeodef','en')">⬇️ ${escHtml(cur.fileNameEn)}</button>
          <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="baixarProdutoSelecionadoSMM('sisgeodef','both')">⬇️ Baixar os 2 (.ODT)</button>
        </div>`;
      bodyHtml = `<div class="mono" style="font-size:0.71rem;color:var(--text-muted);margin-bottom:4px;">Visualizando: <strong>${escHtml(nomeShow)}</strong></div>
        <textarea id="mmContPreviewTextarea" class="mono" readonly style="width:100%;height:315px;padding:10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.76rem;line-height:1.42;resize:vertical;">${escHtml(txtShow)}</textarea>`;
    } else if (cur.id === 'iridium') {
      actionBarHtml = `
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="copiarTextoProdutoAtivoContSMM('iridium')">📋 Copiar p/ GMDSS (sem NNNN)</button>
          <button type="button" class="btn btn-xs btn-success" onclick="baixarProdutoSelecionadoSMM('iridium')">⬇️ Baixar ${escHtml(cur.fileName)}</button>
        </div>`;
      bodyHtml = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;font-size:0.74rem;">
          <span class="badge badge-info">Ref ID: <strong class="mono">${escHtml(cur.refId)}</strong></span>
          <span class="badge badge-warn">${escHtml(cur.scheduleInfo)}</span>
          <span class="badge badge-success">Tamanho: <strong>${cur.bytesLen} bytes</strong></span>
        </div>
        <textarea id="mmContPreviewTextarea" class="mono" readonly style="width:100%;height:290px;padding:10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.76rem;line-height:1.42;resize:vertical;">${escHtml(cur.previewText)}</textarea>`;
    } else if (cur.id === 'site') {
      if (siteLoading || !global.SMM_METEORO_SITE_TEMPLATE) {
        actionBarHtml = '<span class="badge badge-info">⏳ Carregando mapa METAREA V...</span>';
        bodyHtml = '<div style="padding:28px;text-align:center;color:var(--text-muted);">Carregando SVG oficial da METAREA V sob demanda...</div>';
      } else {
        actionBarHtml = `
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-xs btn-info" onclick="abrirPreviewMapaSiteAoVivoSMM()">🗺️ Abrir Mapa Interativo</button>
            <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="baixarProdutoSelecionadoSMM('site','php')">⬇️ Baixar figuraMeteoroSite.php</button>
            <button type="button" class="btn btn-xs" onclick="baixarProdutoSelecionadoSMM('site','html')">⬇️ Baixar .HTML</button>
          </div>`;
        bodyHtml = `<div style="font-size:0.73rem;color:var(--text-muted);margin-bottom:6px;">Dados extraídos para o mapa interativo (24h/48h, PT/EN) — clique em <strong>🗺️ Abrir Mapa Interativo</strong> para conferir o SVG ao vivo:</div>
          <textarea id="mmContPreviewTextarea" class="mono" readonly style="width:100%;height:295px;padding:10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.74rem;line-height:1.38;resize:vertical;">${escHtml(cur.previewText)}</textarea>`;
      }
    } else {
      const extraBtns = [];
      if (cur.id === 'mike') {
        extraBtns.push('<button type="button" class="btn btn-xs btn-info" onclick="arquivarMikeEmArquivosMeteoromarinhaSMM(null,{silent:false})">☁️ Salvar em Arquivos/Meteoromarinha</button>');
      }
      if (cur.id === 'datamete') {
        extraBtns.push('<button type="button" class="btn btn-xs btn-warn" onclick="atualizarCarimboDatameteAgoraSMM()" title="Recalcular DDHHMM para UTC atual + 15 min">↻ Atualizar Hora (+15m)</button>');
      }
      if (cur.id === 'port' && cur.altFileName) {
        extraBtns.push(`<button type="button" class="btn btn-xs btn-info" onclick="baixarProdutoSelecionadoSMM('port','port18')">⬇️ Baixar ${escHtml(cur.altFileName)}</button>`);
      }
      actionBarHtml = `
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${extraBtns.join('')}
          <button type="button" class="btn btn-xs btn-primary" onclick="copiarTextoProdutoAtivoContSMM()">📋 Copiar Texto</button>
          <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="baixarProdutoSelecionadoSMM('${cur.id}')">⬇️ Baixar ${escHtml(cur.fileName)}</button>
        </div>`;
      bodyHtml = `<textarea id="mmContPreviewTextarea" class="mono" readonly style="width:100%;height:315px;padding:10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.76rem;line-height:1.42;resize:vertical;">${escHtml(cur.previewText)}</textarea>`;
    }

    viewEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;padding-bottom:8px;border-bottom:1px solid var(--border);margin-bottom:8px;">
        <div>
          <div style="font-weight:800;font-size:0.9rem;color:var(--accent);">${escHtml(cur.btnLabel)} — <span class="mono">${escHtml(cur.fileName)}</span></div>
          <div style="font-size:0.74rem;color:var(--text-muted);margin-top:2px;">${escHtml(cur.destHint)}</div>
        </div>
        ${actionBarHtml}
      </div>
      ${bodyHtml}`;
  }

  function alternarAbaSisgeodefContSMM(tab) {
    uiSisgeodefTab = tab === 'en' ? 'en' : 'pt';
    renderizarGradeEPreviewProdutosSMM(false);
  }

  function copiarTextoProdutoAtivoContSMM(sub) {
    const c = garantirEstadoContingenciaSMM();
    const p = _lastRenderedProducts?.[uiSelectedProduct];
    if (!p) return;
    let txt = p.previewText || '';
    if (p.id === 'sisgeodef') txt = sub === 'en' ? p.previewTextEn : p.previewTextPt;
    copiarTextoContingenciaSMM(txt, `📋 Texto de ${p.btnLabel} copiado para a área de transferência!`);
    if (c?.parsed) arquivarMikeEmArquivosMeteoromarinhaSMM(c.parsed, { onlyIfChanged: true, silent: false }).catch(() => {});
  }

  function alternarEditorCompletoContingenciaSMM() {
    uiShowFullEditor = !uiShowFullEditor;
    const box = document.getElementById('mmContFullEditorBox');
    const btn = document.getElementById('btnMmContToggleFull');
    if (box) box.style.display = uiShowFullEditor ? '' : 'none';
    if (btn) btn.textContent = uiShowFullEditor ? '▲ Ocultar Partes 1 e 3' : '✏️ Editar Partes 1 e 3 (Texto Completo)';
  }

  function renderizarModalContingenciaSMM() {
    const body = document.getElementById('mmContingenciaModalBody');
    if (!body) return;
    const c = garantirEstadoContingenciaSMM();
    const hasData = Boolean(c?.active && c?.parsed);
    const p = c?.parsed;

    const stArch = hasData ? obterStatusArquivamentoMike() : { state: 'none', text: '' };
    const mikeFileNameBtn = hasData ? `M${p.meta.anoYY}${p.meta.mesNum}${p.meta.dia}${p.meta.horaZ}.odt` : '';
    const statusLine = hasData
      ? `<span class="badge badge-success">Ativo: ${escHtml(c.fileName || 'Contingência')}</span>
         <span class="badge badge-info">Rodada: ${escHtml(p.meta.dia)}/${escHtml(p.meta.mesNum)}/${escHtml(p.meta.ano)} (${escHtml(p.meta.horaZ)}Z)</span>
         <span class="badge badge-muted">Pasta: ${escHtml(p.meta.pastaPremet)}</span>
         <span id="mmContMikeArchiveBadge" class="badge ${stArch.state === 'synced' ? 'badge-success' : 'badge-warn'}" style="${stArch.state === 'none' ? 'display:none;' : ''}" title="${escHtml(stArch.folder || '')}">${escHtml(stArch.text || '')}</span>
         ${c.updatedBy ? `<span style="font-size:0.72rem;color:var(--text-muted);">Atualizado por ${escHtml(c.updatedBy)}</span>` : ''}`
      : '<span class="badge badge-muted">Nenhum boletim anexado nesta rodada</span>';

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <!-- BLOCO 1: ENTRADA DE ARQUIVO OU TEXTO -->
        <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:10px 12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong style="font-size:0.84rem;">1. E-mail de Contingência do Portal (.txt ou .odt)</strong>
              ${statusLine}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <label class="btn btn-sm btn-primary" style="cursor:pointer;font-weight:800;">
                📂 Anexar Arquivo (.txt / .odt)
                <input id="mmContFileInput" type="file" accept=".txt,.odt,text/plain,application/vnd.oasis.opendocument.text" style="display:none;" onchange="if(this.files&&this.files[0])processarArquivoContingenciaSMM(this.files[0]);this.value='';" />
              </label>
              ${hasData ? `<button type="button" class="btn btn-sm btn-info" style="font-weight:800;" onclick="arquivarMikeEmArquivosMeteoromarinhaSMM(null,{silent:false})">☁️ Salvar ${escHtml(mikeFileNameBtn)} em Arquivos</button>` : ''}
              ${hasData ? '<button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="baixarTodosProdutosZipSMM()">📦 Baixar Todos (.ZIP)</button>' : ''}
              ${hasData ? '<button type="button" class="btn btn-sm btn-danger" onclick="limparContingenciaMeteoroSMM()">🗑️ Limpar</button>' : ''}
            </div>
          </div>

          <div id="mmContDropZone" style="border:1.5px dashed var(--border);border-radius:8px;padding:8px 10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--bg);">
            <textarea id="mmContPasteInput" rows="2" placeholder="Arraste e solte aqui o METEOROMARINHA-AAAAMMDDHH-PT-EN.txt / METEORO_OK.odt ou cole o texto do e-mail de contingência..." style="flex:1;min-width:240px;padding:6px 8px;border-radius:6px;border:1px solid var(--border);background:var(--bg-card);color:var(--text);font-size:0.75rem;"></textarea>
            <button type="button" class="btn btn-xs btn-info" onclick="importarTextoColadoContingenciaSMM()">📥 Carregar Texto Colado</button>
          </div>
        </div>

        ${hasData ? `
        <!-- BLOCO 2: PARTE 2 (CARTA SINÓTICA) COM TRADUÇÃO AUTOMÁTICA PT -> EN -->
        <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:10px 12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <strong style="font-size:0.84rem;">2. Parte Dois — Análise do Tempo / Carta Sinótica (PT → EN automático ao digitar)</strong>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <label style="display:inline-flex;align-items:center;gap:5px;font-size:0.75rem;cursor:pointer;">
                <input type="checkbox" ${c.autoTranslateP2 !== false ? 'checked' : ''} onchange="alternarAutoTraducaoParte2SMM(this.checked)" />
                <span>⚡ Tradução automática PT → EN</span>
              </label>
              <button type="button" class="btn btn-xs btn-info" onclick="reaplicarTraducaoParte2PtParaEnSMM()">🔄 Reaplicar PT → EN</button>
              <button id="btnMmContToggleFull" type="button" class="btn btn-xs" onclick="alternarEditorCompletoContingenciaSMM()">${uiShowFullEditor ? '▲ Ocultar Partes 1 e 3' : '✏️ Editar Partes 1 e 3 (Texto Completo)'}</button>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:10px;">
            <div style="display:flex;flex-direction:column;gap:5px;">
              <label for="mmContP2HeaderPt" style="font-size:0.74rem;font-weight:700;color:var(--accent);">🇧🇷 Parte Dois — Português (digite ou cole aqui):</label>
              <input id="mmContP2HeaderPt" type="text" class="mono" value="${escHtml(p.pt.parte2Header)}" oninput="atualizarParte2HeaderPtContingenciaSMM(this.value)" style="padding:5px 8px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.75rem;font-weight:700;" />
              <textarea id="mmContP2Pt" rows="4" class="mono" oninput="atualizarParte2PtContingenciaSMM(this.value)" style="width:100%;padding:8px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.76rem;line-height:1.4;">${escHtml(p.pt.parte2Body)}</textarea>
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              <label for="mmContP2HeaderEn" style="font-size:0.74rem;font-weight:700;color:var(--accent);">🇺🇸 Part Two — Inglês (atualizada automaticamente):</label>
              <input id="mmContP2HeaderEn" type="text" class="mono" value="${escHtml(p.en.parte2Header)}" oninput="atualizarParte2HeaderEnContingenciaSMM(this.value)" style="padding:5px 8px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.75rem;font-weight:700;" />
              <textarea id="mmContP2En" rows="4" class="mono" oninput="atualizarParte2EnContingenciaSMM(this.value)" style="width:100%;padding:8px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.76rem;line-height:1.4;">${escHtml(p.en.parte2Body)}</textarea>
            </div>
          </div>

          <div id="mmContFullEditorBox" style="display:${uiShowFullEditor ? '' : 'none'};margin-top:10px;padding-top:10px;border-top:1px dashed var(--border);">
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:10px;">
              <div style="display:flex;flex-direction:column;gap:4px;">
                <label style="font-size:0.72rem;font-weight:700;">Cabeçalho + Parte 1 (PT)</label>
                <textarea rows="5" class="mono" oninput="atualizarCampoCompletoContingenciaSMM('pt','parte1Text',this.value)" style="padding:6px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.72rem;">${escHtml(p.pt.parte1Text)}</textarea>
                <label style="font-size:0.72rem;font-weight:700;">Parte 3 — Previsão 24h e 48h (PT)</label>
                <textarea rows="7" class="mono" oninput="atualizarCampoCompletoContingenciaSMM('pt','parte3Text',this.value)" style="padding:6px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.72rem;">${escHtml(p.pt.parte3Text)}</textarea>
              </div>
              <div style="display:flex;flex-direction:column;gap:4px;">
                <label style="font-size:0.72rem;font-weight:700;">Header + Part 1 (EN)</label>
                <textarea rows="5" class="mono" oninput="atualizarCampoCompletoContingenciaSMM('en','parte1Text',this.value)" style="padding:6px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.72rem;">${escHtml(p.en.parte1Text)}</textarea>
                <label style="font-size:0.72rem;font-weight:700;">Part 3 — Weather Fcst 24h and 48h (EN)</label>
                <textarea rows="7" class="mono" oninput="atualizarCampoCompletoContingenciaSMM('en','parte3Text',this.value)" style="padding:6px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:0.72rem;">${escHtml(p.en.parte3Text)}</textarea>
              </div>
            </div>
          </div>
        </div>

        <div id="mmContAlertsBox"></div>

        <!-- BLOCO 3: OS 9 BOTÕES OFICIAIS + VISUALIZADOR DO PRODUTO -->
        <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:10px 12px;">
          <strong style="display:block;font-size:0.84rem;margin-bottom:8px;">3. Produtos Gerados (clique no local/produto para abrir, copiar ou baixar)</strong>
          <div id="mmContProdButtons" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px;margin-bottom:10px;"></div>
          <div id="mmContProdViewer" style="background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:10px 12px;"></div>
        </div>
        ` : `
        <div id="mmContAlertsBox"></div>
        <div id="mmContProdButtons" style="display:none;"></div>
        <div id="mmContProdViewer"></div>
        `}
      </div>`;

    // Drag & drop na zona de entrada
    const dz = document.getElementById('mmContDropZone');
    if (dz) {
      dz.addEventListener('dragover', ev => { ev.preventDefault(); dz.style.borderColor = 'var(--accent)'; });
      dz.addEventListener('dragleave', () => { dz.style.borderColor = 'var(--border)'; });
      dz.addEventListener('drop', ev => {
        ev.preventDefault();
        dz.style.borderColor = 'var(--border)';
        const f = ev.dataTransfer?.files?.[0];
        if (f) processarArquivoContingenciaSMM(f);
      });
    }

    renderizarGradeEPreviewProdutosSMM(false);
  }

  function sincronizarUiContingenciaMeteoroRemotaSMM() {
    atualizarBadgesContingenciaSMM();
    const bd = document.getElementById('mmContingenciaBackdrop');
    if (!bd || !bd.classList.contains('open')) return;
    const ae = document.activeElement;
    if (ae && bd.contains(ae) && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT') && !ae.readOnly) {
      // Usuário está digitando no momento: atualiza apenas os produtos sem destruir o foco do campo
      renderizarGradeEPreviewProdutosSMM(false);
      return;
    }
    renderizarModalContingenciaSMM();
  }

  /* --------------------------------------------------------------------------
     10. EXPORTAÇÃO GLOBAL (SEM EVAL / COMPATÍVEL COM CSP E NODE TESTES)
     -------------------------------------------------------------------------- */
  const api = {
    abrirModalContingenciaMeteoroSMM,
    fecharModalContingenciaMeteoroSMM,
    processarArquivoContingenciaSMM,
    importarTextoColadoContingenciaSMM,
    atualizarParte2PtContingenciaSMM,
    atualizarParte2HeaderPtContingenciaSMM,
    atualizarParte2EnContingenciaSMM,
    atualizarParte2HeaderEnContingenciaSMM,
    reaplicarTraducaoParte2PtParaEnSMM,
    alternarAutoTraducaoParte2SMM,
    atualizarCampoCompletoContingenciaSMM,
    limparContingenciaMeteoroSMM,
    selecionarProdutoContingenciaSMM,
    baixarProdutoSelecionadoSMM,
    baixarTodosProdutosZipSMM,
    alternarAbaSisgeodefContSMM,
    copiarTextoProdutoAtivoContSMM,
    alternarEditorCompletoContingenciaSMM,
    atualizarCarimboDatameteAgoraSMM,
    abrirPreviewMapaSiteAoVivoSMM,
    sincronizarUiContingenciaMeteoroRemotaSMM,
    atualizarBadgesContingenciaSMM,
    arquivarMikeEmArquivosMeteoromarinhaSMM,
    // Helpers puros testáveis em Node.js
    _engine: {
      removerAcentos,
      aplicarSubstituicoesMacroPython,
      filtrarAsciiLatin1,
      encodeIso88591Bytes,
      formatarTextoEmLinhas,
      extrairContentXmlDeOdtArrayBuffer,
      extrairParagrafosDeContentXml,
      decodificarTextoDeBuffer,
      parsearBoletimMeteoroSMM,
      montarParagrafosCompletosDeParsed,
      traduzirCabecalhoParte2PtParaEnSMM,
      traduzirParte2SinoticaPtParaEnSMM,
      gerarTxtPort,
      gerarTxtRioRadio,
      gerarTxtSatelite24h,
      gerarTxtDatamete,
      gerarBlobOdtDeLinhas,
      resolverTokenDdhhmmMaisHoras,
      gerarLinhasMinutaMais12h,
      gerarSiteFragmentoEPhp,
      gerarTodosProdutosTextoECatalogo,
      validarBoletimContingencia,
      gerarZipBytesLocal,
      montarRegistroArquivoMikeMeteoromarinha,
      arquivarMikeEmArquivosMeteoromarinhaSMM
    }
  };

  Object.keys(api).forEach(k => {
    if (k !== '_engine') global[k] = api[k];
  });
  global.SMM_METEORO_CONTINGENCIA = api;

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
      atualizarBadgesContingenciaSMM();
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
