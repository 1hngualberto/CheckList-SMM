/* ============================================================================
   MÓDULO 33 (v60.0): CODIFICADOR, DECODIFICADOR E MESCLADOR NAWIPS VGF 7.5.1
   Formato binário Big-Endian nativo do GEMPAK / NMAP2 (PGEN CHM):
   - FILEHEAD_ELM (cls=0,  type=22,    recsz=424)
   - FRONT_ELM    (cls=1,  type=2,     fcode 20..839, frtlbl="STJ\0")
   - LINE_ELM     (cls=3,  type=1,     lintyp 1..10, isóbaras grptyp=8 maj_col=31)
   - SPLN_ELM     (cls=3,  type=20,    ZCIT spltyp=26 cor=17, especiais 1..26)
   - SYM_ELM      (cls=4,  type=5..15, WX/Special/Marker símbolos PGEN)
   - SPTX_ELM     (cls=5,  type=21,    textos multilinhas, fontes 1..23, A/B/hPa)
   - WIND_ELM     (cls=6,  type=8..9,  Barbelas 132 & Setas 114)
   - CIRCLE_ELM   (cls=11, type=4,     Círculos centro-raio)
   ============================================================================ */
(function (global) {
  'use strict';

  const VGF_MAX_LINE_PTS = 450; // GEMPAK MAXPTS = 500

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function toLatin1Bytes(str) {
    const s = String(str || '');
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      out[i] = code <= 255 ? code : 63; // '?'
    }
    return out;
  }

  function readCStringLatin1(u8, start, maxEnd) {
    let s = '';
    const lim = Math.min(u8.length, maxEnd);
    for (let i = start; i < lim; i++) {
      const b = u8[i];
      if (b === 0) break;
      s += String.fromCharCode(b);
    }
    return s;
  }

  function calcBounds(lats, lons) {
    let minLat = Infinity, maxLat = -Infinity;
    let minLon = Infinity, maxLon = -Infinity;
    for (let i = 0; i < lats.length; i++) {
      const la = lats[i], lo = lons[i];
      if (!Number.isFinite(la) || !Number.isFinite(lo)) continue;
      if (la < minLat) minLat = la;
      if (la > maxLat) maxLat = la;
      if (lo < minLon) minLon = lo;
      if (lo > maxLon) maxLon = lo;
    }
    if (!Number.isFinite(minLat)) return [0, 0, 0, 0];
    return [minLat, minLon, maxLat, maxLon];
  }

  function writeHeader(dv, off, opts) {
    dv.setUint8(off + 0, opts.del || 0);
    dv.setUint8(off + 1, opts.vg_type || 0);
    dv.setUint8(off + 2, opts.vg_class || 0);
    dv.setUint8(off + 3, opts.filled || 0);
    dv.setUint8(off + 4, opts.closed || 0);
    dv.setUint8(off + 5, opts.smooth || 0);
    dv.setUint8(off + 6, opts.version || 0);
    dv.setUint8(off + 7, opts.grptyp || 0);
    dv.setInt32(off + 8, opts.grpnum || 0, false);
    dv.setInt32(off + 12, opts.maj_col != null ? opts.maj_col : 31, false);
    dv.setInt32(off + 16, opts.min_col != null ? opts.min_col : 31, false);
    dv.setInt32(off + 20, opts.recsz, false);
    const rng = opts.range || [0, 0, 0, 0];
    dv.setFloat32(off + 24, rng[0], false);
    dv.setFloat32(off + 28, rng[1], false);
    dv.setFloat32(off + 32, rng[2], false);
    dv.setFloat32(off + 36, rng[3], false);
  }

  const FRONT_CODE_SPECS = {
    20:  { fcode: 20,  type: 'stationary',    label: 'Estacionária',           maj_col: 2,  min_col: 4,  fwidth: 2, defaultAdv: [0.45, 0.89] },
    25:  { fcode: 25,  type: 'stationary',    label: 'Estac. (Frontogênese)',  maj_col: 2,  min_col: 4,  fwidth: 2, defaultAdv: [0.45, 0.89] },
    28:  { fcode: 28,  type: 'stationary',    label: 'Estac. (Frontólise)',    maj_col: 2,  min_col: 4,  fwidth: 2, defaultAdv: [0.45, 0.89] },
    30:  { fcode: 30,  type: 'stationary',    label: 'Estacionária (Larg. 3)', maj_col: 2,  min_col: 4,  fwidth: 3, defaultAdv: [0.45, 0.89] },
    220: { fcode: 220, type: 'warm',          label: 'Frente Quente',          maj_col: 2,  min_col: 2,  fwidth: 2, defaultAdv: [0.45, -0.89] },
    225: { fcode: 225, type: 'warm',          label: 'Quente (Frontogênese)',  maj_col: 2,  min_col: 2,  fwidth: 2, defaultAdv: [0.45, -0.89] },
    228: { fcode: 228, type: 'warm',          label: 'Quente (Frontólise)',    maj_col: 2,  min_col: 2,  fwidth: 2, defaultAdv: [0.45, -0.89] },
    420: { fcode: 420, type: 'cold',          label: 'Frente Fria',            maj_col: 4,  min_col: 4,  fwidth: 2, defaultAdv: [0.85, 0.52] },
    425: { fcode: 425, type: 'cold',          label: 'Fria (Frontogênese)',    maj_col: 4,  min_col: 4,  fwidth: 2, defaultAdv: [0.85, 0.52] },
    428: { fcode: 428, type: 'cold',          label: 'Fria (Frontólise)',      maj_col: 4,  min_col: 4,  fwidth: 2, defaultAdv: [0.85, 0.52] },
    620: { fcode: 620, type: 'occluded',      label: 'Frente Oclusa',          maj_col: 29, min_col: 29, fwidth: 2, defaultAdv: [1.0, 0.4] },
    628: { fcode: 628, type: 'occluded',      label: 'Oclusa (Frontólise)',    maj_col: 29, min_col: 29, fwidth: 2, defaultAdv: [1.0, 0.4] },
    720: { fcode: 720, type: 'dryline',       label: 'Linha Seca (Dryline)',   maj_col: 8,  min_col: 8,  fwidth: 2, defaultAdv: [1.0, 0.0] },
    820: { fcode: 820, type: 'trough',        label: 'Cavado (Tracejado 2)',   maj_col: 31, min_col: 9,  fwidth: 2, defaultAdv: [1.0, 1.0], fixedPipDr: 1 },
    830: { fcode: 830, type: 'trough',        label: 'Cavado (Sinótico)',      maj_col: 31, min_col: 9,  fwidth: 3, defaultAdv: [1.0, 1.0], fixedPipDr: 1 },
    831: { fcode: 831, type: 'squall',        label: 'Linha de Instabilidade', maj_col: 2,  min_col: 2,  fwidth: 2, defaultAdv: [1.0, 0.0], fixedPipDr: 1 },
    829: { fcode: 829, type: 'tropical_wave', label: 'Onda Tropical (Larg. 2)', maj_col: 31, min_col: 9,  fwidth: 2, defaultAdv: [1.0, 0.0], fixedPipDr: 1 },
    839: { fcode: 839, type: 'tropical_wave', label: 'Onda Tropical (OT)',     maj_col: 31, min_col: 9,  fwidth: 3, defaultAdv: [1.0, 0.0], fixedPipDr: 1 }
  };

  function frontSpecByFcode(fcode) {
    const fc = Number(fcode);
    if (FRONT_CODE_SPECS[fc]) return FRONT_CODE_SPECS[fc];
    const fam = Math.floor(fc / 100);
    if (fam === 0) return FRONT_CODE_SPECS[20];
    if (fam === 2) return FRONT_CODE_SPECS[220];
    if (fam === 4) return FRONT_CODE_SPECS[420];
    if (fam === 6) return FRONT_CODE_SPECS[620];
    if (fam === 7) return FRONT_CODE_SPECS[720];
    if (fam === 8) return FRONT_CODE_SPECS[830];
    return FRONT_CODE_SPECS[420];
  }

  function frontSpecByType(typeRaw, fcodeRaw) {
    if (fcodeRaw != null && FRONT_CODE_SPECS[Number(fcodeRaw)]) {
      return FRONT_CODE_SPECS[Number(fcodeRaw)];
    }
    const t = String(typeRaw || '').toLowerCase();
    if (t === 'warm' || t === 'quente') return FRONT_CODE_SPECS[220];
    if (t === 'stationary' || t === 'estacionaria') return FRONT_CODE_SPECS[20];
    if (t === 'occluded' || t === 'oclusa') return FRONT_CODE_SPECS[620];
    if (t === 'dryline' || t === 'linha_seca') return FRONT_CODE_SPECS[720];
    if (t === 'squall' || t === 'instabilidade') return FRONT_CODE_SPECS[831];
    if (t === 'trough' || t === 'cavado') return FRONT_CODE_SPECS[830];
    if (t === 'tropical_wave' || t === 'onda_tropical' || t === 'ot') return FRONT_CODE_SPECS[839];
    if (fcodeRaw != null && Number.isFinite(Number(fcodeRaw))) return frontSpecByFcode(fcodeRaw);
    return FRONT_CODE_SPECS[420];
  }

  function buildFileHeadRecord(notesText) {
    const recsz = 424;
    const buf = new ArrayBuffer(recsz);
    const u8 = new Uint8Array(buf);
    const dv = new DataView(buf);
    writeHeader(dv, 0, {
      vg_type: 22,
      vg_class: 0,
      maj_col: 0,
      min_col: 0,
      recsz,
      range: [0, 0, 0, 0]
    });
    const verBytes = toLatin1Bytes('Version 7.5.1');
    u8.set(verBytes.subarray(0, 127), 40);
    const notesBytes = toLatin1Bytes(notesText || 'NAWIPS Vector Graphic Format ');
    u8.set(notesBytes.subarray(0, 255), 168);
    return u8;
  }

  function buildLineRecord(ptsLatLon, opts = {}) {
    const n = ptsLatLon.length;
    const recsz = 60 + 8 * n;
    const buf = new ArrayBuffer(recsz);
    const dv = new DataView(buf);
    const lats = new Array(n);
    const lons = new Array(n);
    for (let i = 0; i < n; i++) {
      lats[i] = Number(ptsLatLon[i][0]);
      lons[i] = Number(ptsLatLon[i][1]);
    }
    writeHeader(dv, 0, {
      vg_type: 1,
      vg_class: 3,
      filled: opts.filled ? Number(opts.filled) : 0,
      closed: opts.closed ? 1 : 0,
      smooth: opts.smooth != null ? opts.smooth : 2,
      grptyp: opts.grptyp != null ? opts.grptyp : 8,
      grpnum: opts.grpnum || 0,
      maj_col: opts.maj_col != null ? opts.maj_col : 31,
      min_col: opts.min_col != null ? opts.min_col : 31,
      recsz,
      range: calcBounds(lats, lons)
    });
    dv.setInt32(40, n, false);
    dv.setInt32(44, opts.lintyp != null ? opts.lintyp : 1, false);
    dv.setInt32(48, opts.lthw != null ? opts.lthw : 1, false);
    dv.setInt32(52, opts.width != null ? opts.width : 1, false);
    dv.setInt32(56, opts.lwhw != null ? opts.lwhw : 2, false);
    let pOff = 60;
    for (let i = 0; i < n; i++) { dv.setFloat32(pOff, lats[i], false); pOff += 4; }
    for (let i = 0; i < n; i++) { dv.setFloat32(pOff, lons[i], false); pOff += 4; }
    return new Uint8Array(buf);
  }

  function computeFrontPipDir(coordsLatLon, prevCoordsLatLon, spec, explicitPipDir) {
    if (explicitPipDir === 1 || explicitPipDir === -1) return explicitPipDir;
    if (spec.fixedPipDr) return spec.fixedPipDr;
    if (!Array.isArray(coordsLatLon) || coordsLatLon.length < 2) return 1;

    const midIdx = Math.floor((coordsLatLon.length - 1) / 2);
    const pA = coordsLatLon[0];
    const pB = coordsLatLon[coordsLatLon.length - 1];
    const dlon = Number(pB[1]) - Number(pA[1]);
    const dlat = Number(pB[0]) - Number(pA[0]);
    const leftNormLon = -dlat;
    const leftNormLat = dlon;

    let advLon = spec.defaultAdv[0];
    let advLat = spec.defaultAdv[1];
    if (Array.isArray(prevCoordsLatLon) && prevCoordsLatLon.length >= 2) {
      const pm = prevCoordsLatLon[Math.floor(prevCoordsLatLon.length / 2)];
      const cm = coordsLatLon[midIdx];
      const mvLon = Number(cm[1]) - Number(pm[1]);
      const mvLat = Number(cm[0]) - Number(pm[0]);
      if (Math.hypot(mvLon, mvLat) > 0.35) {
        advLon = mvLon;
        advLat = mvLat;
      }
    }
    const dot = leftNormLon * advLon + leftNormLat * advLat;
    return dot >= 0 ? 1 : -1;
  }

  function buildFrontRecord(coordsLatLon, opts = {}) {
    const spec = frontSpecByType(opts.type, opts.fcode);
    const n = coordsLatLon.length;
    const recsz = 68 + 8 * n;
    const buf = new ArrayBuffer(recsz);
    const u8 = new Uint8Array(buf);
    const dv = new DataView(buf);
    const lats = new Array(n);
    const lons = new Array(n);
    for (let i = 0; i < n; i++) {
      lats[i] = Number(coordsLatLon[i][0]);
      lons[i] = Number(coordsLatLon[i][1]);
    }
    const fcode = opts.fcode != null ? Number(opts.fcode) : spec.fcode;
    writeHeader(dv, 0, {
      vg_type: 2,
      vg_class: 1,
      smooth: opts.smooth != null ? opts.smooth : 2,
      grptyp: opts.grptyp || 0,
      grpnum: opts.grpnum || 0,
      maj_col: opts.maj_col != null ? Number(opts.maj_col) : spec.maj_col,
      min_col: opts.min_col != null ? Number(opts.min_col) : spec.min_col,
      recsz,
      range: calcBounds(lats, lons)
    });
    const fpipdr = computeFrontPipDir(coordsLatLon, opts.prevCoords, spec, opts.fpipdr);
    dv.setInt32(40, n, false);
    dv.setInt32(44, fcode, false);
    dv.setInt32(48, opts.fpipsz != null ? Number(opts.fpipsz) : 100, false);
    dv.setInt32(52, opts.fpipst != null ? Number(opts.fpipst) : 1, false);
    dv.setInt32(56, fpipdr, false);
    dv.setInt32(60, opts.fwidth != null ? Number(opts.fwidth) : spec.fwidth, false);
    // frtlbl[4] = "STJ\0" conforme arquivos VGF reais do CHM
    u8[64] = 0x53; u8[65] = 0x54; u8[66] = 0x4A; u8[67] = 0x00;
    let pOff = 68;
    for (let i = 0; i < n; i++) { dv.setFloat32(pOff, lats[i], false); pOff += 4; }
    for (let i = 0; i < n; i++) { dv.setFloat32(pOff, lons[i], false); pOff += 4; }
    return u8;
  }

  function buildSplnRecord(coordsLatLon, opts = {}) {
    const isZcit = String(opts.type || '').toLowerCase() === 'zcit' || Number(opts.spltyp) === 26;
    const n = coordsLatLon.length;
    const recsz = 64 + 8 * n;
    const buf = new ArrayBuffer(recsz);
    const dv = new DataView(buf);
    const lats = new Array(n);
    const lons = new Array(n);
    for (let i = 0; i < n; i++) {
      lats[i] = Number(coordsLatLon[i][0]);
      lons[i] = Number(coordsLatLon[i][1]);
    }
    writeHeader(dv, 0, {
      vg_type: 20,
      vg_class: 3,
      filled: opts.filled ? Number(opts.filled) : 0,
      closed: opts.closed ? 1 : 0,
      smooth: opts.smooth != null ? opts.smooth : 2,
      grptyp: opts.grptyp || 0,
      grpnum: opts.grpnum || 0,
      maj_col: opts.maj_col != null ? Number(opts.maj_col) : (isZcit ? 17 : 31),
      min_col: opts.min_col != null ? Number(opts.min_col) : (isZcit ? 2 : 31),
      recsz,
      range: calcBounds(lats, lons)
    });
    dv.setInt32(40, n, false);
    dv.setInt32(44, opts.spltyp != null ? Number(opts.spltyp) : (isZcit ? 26 : 6), false);
    dv.setInt32(48, opts.splstr != null ? Number(opts.splstr) : 1, false);
    dv.setInt32(52, opts.spldir != null ? Number(opts.spldir) : 1, false);
    dv.setFloat32(56, opts.splsiz != null ? Number(opts.splsiz) : (isZcit ? 2.0 : 0.5), false);
    dv.setInt32(60, opts.splwid != null ? Number(opts.splwid) : 2, false);
    let pOff = 64;
    for (let i = 0; i < n; i++) { dv.setFloat32(pOff, lats[i], false); pOff += 4; }
    for (let i = 0; i < n; i++) { dv.setFloat32(pOff, lons[i], false); pOff += 4; }
    return new Uint8Array(buf);
  }

  function buildSptxRecord(text, lat, lon, opts = {}) {
    const txtBytes = toLatin1Bytes(text);
    const recsz = 100 + txtBytes.length + 1;
    const buf = new ArrayBuffer(recsz);
    const u8 = new Uint8Array(buf);
    const dv = new DataView(buf);
    const la = Number(lat);
    const lo = Number(lon);
    const col = opts.maj_col != null ? Number(opts.maj_col) : 31;
    writeHeader(dv, 0, {
      vg_type: 21,
      vg_class: 5,
      smooth: 0,
      grptyp: opts.grptyp != null ? Number(opts.grptyp) : 0,
      grpnum: opts.grpnum || 0,
      maj_col: col,
      min_col: opts.min_col != null ? Number(opts.min_col) : col,
      recsz,
      range: [la, lo, la, lo]
    });
    dv.setFloat32(40, opts.rotn != null ? Number(opts.rotn) : 0.0, false);
    dv.setFloat32(44, opts.sztext != null ? Number(opts.sztext) : 1.0, false);
    dv.setInt32(48, opts.sptxtyp != null ? Number(opts.sptxtyp) : 0, false);
    dv.setInt32(52, opts.turbsym != null ? Number(opts.turbsym) : 0, false);
    dv.setInt32(56, opts.itxfn != null ? Number(opts.itxfn) : 22, false);
    dv.setInt32(60, opts.ithw != null ? Number(opts.ithw) : 2, false);
    dv.setInt32(64, opts.iwidth != null ? Number(opts.iwidth) : 1, false);
    dv.setInt32(68, opts.txtcol != null ? Number(opts.txtcol) : col, false);
    dv.setInt32(72, opts.linecol != null ? Number(opts.linecol) : col, false);
    dv.setInt32(76, opts.filcol != null ? Number(opts.filcol) : col, false);
    dv.setInt32(80, opts.ialign != null ? Number(opts.ialign) : 0, false);
    dv.setFloat32(84, la, false);
    dv.setFloat32(88, lo, false);
    dv.setInt32(92, opts.offset_x != null ? Number(opts.offset_x) : 0, false);
    dv.setInt32(96, opts.offset_y != null ? Number(opts.offset_y) : 0, false);
    u8.set(txtBytes, 100);
    u8[100 + txtBytes.length] = 0;
    return u8;
  }

  function buildSymRecord(lat, lon, opts = {}) {
    const recsz = 76;
    const buf = new ArrayBuffer(recsz);
    const dv = new DataView(buf);
    const la = Number(lat);
    const lo = Number(lon);
    const vt = opts.vg_type != null ? Number(opts.vg_type) : 13; // SPSYM_ELM default
    const col = opts.maj_col != null ? Number(opts.maj_col) : 31;
    writeHeader(dv, 0, {
      vg_type: vt,
      vg_class: 4,
      smooth: 0,
      grptyp: opts.grptyp || 0,
      grpnum: opts.grpnum || 0,
      maj_col: col,
      min_col: opts.min_col != null ? Number(opts.min_col) : col,
      recsz,
      range: [la, lo, la, lo]
    });
    dv.setInt32(40, 1, false); // numsym
    dv.setInt32(44, opts.width != null ? Number(opts.width) : 2, false);
    dv.setFloat32(48, opts.size != null ? Number(opts.size) : 1.0, false);
    dv.setInt32(52, opts.ityp != null ? Number(opts.ityp) : (vt === 5 ? 0 : 1), false);
    dv.setFloat32(56, opts.code != null ? Number(opts.code) : 1.0, false);
    dv.setFloat32(60, la, false);
    dv.setFloat32(64, lo, false);
    dv.setInt32(68, opts.offset_x != null ? Number(opts.offset_x) : 0, false);
    dv.setInt32(72, opts.offset_y != null ? Number(opts.offset_y) : 0, false);
    return new Uint8Array(buf);
  }

  function buildWindRecord(lat, lon, opts = {}) {
    const recsz = 76;
    const buf = new ArrayBuffer(recsz);
    const dv = new DataView(buf);
    const la = Number(lat);
    const lo = Number(lon);
    const vt = opts.vg_type != null ? Number(opts.vg_type) : 8; // BARB_ELM = 8, ARROW_ELM = 9
    const col = opts.maj_col != null ? Number(opts.maj_col) : 31;
    writeHeader(dv, 0, {
      vg_type: vt,
      vg_class: 6,
      smooth: 0,
      grptyp: opts.grptyp || 0,
      grpnum: opts.grpnum || 0,
      maj_col: col,
      min_col: opts.min_col != null ? Number(opts.min_col) : col,
      recsz,
      range: [la, lo, la, lo]
    });
    dv.setInt32(40, 1, false); // numwnd
    dv.setInt32(44, opts.width != null ? Number(opts.width) : 2, false);
    dv.setFloat32(48, opts.size != null ? Number(opts.size) : 1.0, false);
    dv.setInt32(52, opts.wndtyp != null ? Number(opts.wndtyp) : (vt === 9 ? 114 : 132), false);
    dv.setFloat32(56, opts.hdsiz != null ? Number(opts.hdsiz) : 1.0, false);
    dv.setFloat32(60, opts.spd != null ? Number(opts.spd) : 20.0, false);
    dv.setFloat32(64, opts.dir != null ? Number(opts.dir) : 225.0, false);
    dv.setFloat32(68, la, false);
    dv.setFloat32(72, lo, false);
    return new Uint8Array(buf);
  }

  function buildCircleRecord(latCenter, lonCenter, latEdge, lonEdge, opts = {}) {
    const recsz = 76;
    const buf = new ArrayBuffer(recsz);
    const dv = new DataView(buf);
    const lc = Number(latCenter);
    const oc = Number(lonCenter);
    const le = Number(latEdge);
    const oe = Number(lonEdge);
    const rad = Math.hypot(le - lc, oe - oc);
    const col = opts.maj_col != null ? Number(opts.maj_col) : 31;
    writeHeader(dv, 0, {
      vg_type: 4, // CIRCLE_ELM
      vg_class: 11,
      filled: opts.filled ? Number(opts.filled) : 0,
      closed: 1,
      smooth: 0,
      grptyp: opts.grptyp || 0,
      grpnum: opts.grpnum || 0,
      maj_col: col,
      min_col: opts.min_col != null ? Number(opts.min_col) : col,
      recsz,
      range: [lc - rad, oc - rad, lc + rad, oc + rad]
    });
    dv.setInt32(40, 2, false); // numpts = 2 (center, edge)
    dv.setInt32(44, opts.lintyp != null ? Number(opts.lintyp) : 1, false);
    dv.setInt32(48, opts.lthw != null ? Number(opts.lthw) : 1, false);
    dv.setInt32(52, opts.width != null ? Number(opts.width) : 2, false);
    dv.setInt32(56, opts.lwhw != null ? Number(opts.lwhw) : 1, false);
    dv.setFloat32(60, lc, false);
    dv.setFloat32(64, le, false);
    dv.setFloat32(68, oc, false);
    dv.setFloat32(72, oe, false);
    return new Uint8Array(buf);
  }

  function splitPolylineByMaxPts(pts, maxPts = VGF_MAX_LINE_PTS) {
    if (!Array.isArray(pts) || pts.length < 2) return [];
    if (pts.length <= maxPts) return [pts];
    const chunks = [];
    let i = 0;
    while (i < pts.length - 1) {
      const end = Math.min(pts.length, i + maxPts);
      chunks.push(pts.slice(i, end));
      if (end >= pts.length) break;
      i = end - 1;
    }
    return chunks;
  }

  function concatUint8Arrays(chunks) {
    let total = 0;
    for (const c of chunks) total += c.byteLength;
    const out = new Uint8Array(total);
    let pos = 0;
    for (const c of chunks) {
      out.set(c, pos);
      pos += c.byteLength;
    }
    return out;
  }

  function sanitizeCoords(coords) {
    if (!Array.isArray(coords)) return [];
    const out = [];
    for (const p of coords) {
      if (!Array.isArray(p) || p.length < 2) continue;
      const la = clamp(Number(p[0]), -82, 82);
      const lo = clamp(Number(p[1]), -179.9, 179.9);
      if (Number.isFinite(la) && Number.isFinite(lo)) out.push([la, lo]);
    }
    return out;
  }

  function buildSystemChunks(spec, opts = {}) {
    const mode = opts.mode === 'systems_only' ? 'systems_only' : 'full';
    const grpStart = Number(opts.grpStart || 1);
    let nextGrp = grpStart;
    const chunks = [];

    if (mode === 'full' && Array.isArray(spec?.isobars)) {
      for (const iso of spec.isobars) {
        const pts = sanitizeCoords(iso?.coords || iso?.pts);
        if (pts.length < 2) continue;
        const grp = nextGrp++;
        const subSegs = splitPolylineByMaxPts(pts, VGF_MAX_LINE_PTS);
        for (const seg of subSegs) {
          chunks.push(buildLineRecord(seg, {
            closed: Boolean(iso.closed && subSegs.length === 1),
            smooth: 2,
            grptyp: 8,
            grpnum: grp,
            maj_col: 31,
            min_col: 31,
            lintyp: 1,
            width: 1
          }));
        }
        if (iso.pressure != null) {
          const pTxt = String(Math.round(Number(iso.pressure)));
          const idxs = pts.length >= 40
            ? [Math.floor(pts.length * 0.30), Math.floor(pts.length * 0.70)]
            : [Math.floor(pts.length * 0.5)];
          for (const lblIdx of idxs) {
            const ptLbl = pts[clamp(lblIdx, 0, pts.length - 1)];
            chunks.push(buildSptxRecord(pTxt, ptLbl[0], ptLbl[1], {
              maj_col: 31,
              itxfn: 21,
              ithw: 2,
              ialign: -1,
              grptyp: 8,
              grpnum: grp,
              offset_x: -2,
              offset_y: 0
            }));
          }
        }
      }
    }

    if (Array.isArray(spec?.centers)) {
      for (const c of spec.centers) {
        const la = Number(c?.lat), lo = Number(c?.lon);
        if (!Number.isFinite(la) || !Number.isFinite(lo)) continue;
        const isHigh = String(c?.type || '').toUpperCase().startsWith('A') || String(c?.type || '').toLowerCase() === 'high';
        const col = isHigh ? 4 : 2;
        const letra = isHigh ? 'A' : 'B';
        const txt = c?.pressure != null ? `${letra}\n${Math.round(Number(c.pressure))}` : letra;
        chunks.push(buildSptxRecord(txt, la, lo, {
          maj_col: col,
          sztext: 1.0,
          itxfn: 22,
          ithw: 2,
          ialign: 0,
          grptyp: 0,
          grpnum: 0
        }));
      }
    }

    if (Array.isArray(spec?.systems)) {
      for (const sys of spec.systems) {
        const tipo = String(sys?.type || '').toLowerCase();
        const coords = sanitizeCoords(sys?.vgfCoords || sys?.coords);
        if (coords.length < 2) continue;

        if (tipo === 'zcit') {
          for (const seg of splitPolylineByMaxPts(coords, VGF_MAX_LINE_PTS)) {
            chunks.push(buildSplnRecord(seg, { type: 'zcit', spltyp: 26, maj_col: 17, min_col: 2, splsiz: 2.0, splwid: 2 }));
          }
          const mid = coords[Math.floor(coords.length / 2)];
          chunks.push(buildSptxRecord('ZCIT', mid[0] - 1.2, mid[1], {
            maj_col: 17, sztext: 1.0, itxfn: 22, ithw: 2, ialign: 0
          }));
        } else if (tipo === 'tropical_wave' || tipo === 'onda_tropical' || tipo === 'ot') {
          for (const seg of splitPolylineByMaxPts(coords, VGF_MAX_LINE_PTS)) {
            chunks.push(buildFrontRecord(seg, { type: 'tropical_wave', fpipdr: 1, smooth: 2 }));
          }
          const mid = coords[Math.floor(coords.length / 2)];
          chunks.push(buildSptxRecord('OT', mid[0] + 1.0, mid[1], {
            maj_col: 17, sztext: 0.85, itxfn: 22, ithw: 2, ialign: 0
          }));
        } else if (['cold', 'fria', 'warm', 'quente', 'stationary', 'estacionaria', 'occluded', 'oclusa', 'trough', 'cavado', 'dryline', 'squall'].includes(tipo)) {
          const prevCoords = sanitizeCoords(sys?.prevCoords);
          for (const seg of splitPolylineByMaxPts(coords, VGF_MAX_LINE_PTS)) {
            chunks.push(buildFrontRecord(seg, { type: tipo, prevCoords, fpipdr: sys?.fpipdr, smooth: 2 }));
          }
        }
      }
    }

    return chunks;
  }

  function buildPgenObjectChunks(objects, opts = {}) {
    const grpOffset = Number(opts.grpOffset || 0);
    const chunks = [];
    for (const obj of (Array.isArray(objects) ? objects : [])) {
      if (!obj || typeof obj !== 'object') continue;
      const grpnum = obj.grpnum ? Number(obj.grpnum) + grpOffset : 0;
      const grptyp = obj.grptyp != null ? Number(obj.grptyp) : 0;
      const kind = String(obj.kind || '').toLowerCase();

      if (kind === 'front') {
        const coords = sanitizeCoords(obj.coords);
        if (coords.length < 2) continue;
        for (const seg of splitPolylineByMaxPts(coords, VGF_MAX_LINE_PTS)) {
          chunks.push(buildFrontRecord(seg, {
            fcode: obj.fcode,
            type: obj.type,
            maj_col: obj.maj_col,
            min_col: obj.min_col,
            fwidth: obj.fwidth,
            fpipsz: obj.fpipsz,
            fpipst: obj.fpipst,
            fpipdr: obj.fpipdr,
            smooth: obj.smooth,
            grptyp,
            grpnum
          }));
        }
      } else if (kind === 'line') {
        const coords = sanitizeCoords(obj.coords);
        if (coords.length < 2) continue;
        const subSegs = splitPolylineByMaxPts(coords, VGF_MAX_LINE_PTS);
        for (const seg of subSegs) {
          chunks.push(buildLineRecord(seg, {
            filled: obj.filled ? 1 : 0,
            closed: Boolean(obj.closed && subSegs.length === 1),
            smooth: obj.smooth != null ? obj.smooth : 2,
            grptyp,
            grpnum,
            maj_col: obj.maj_col != null ? obj.maj_col : 31,
            min_col: obj.min_col != null ? obj.min_col : 31,
            lintyp: obj.lintyp != null ? obj.lintyp : 1,
            lthw: obj.lthw != null ? obj.lthw : 1,
            width: obj.width != null ? obj.width : 1,
            lwhw: obj.lwhw != null ? obj.lwhw : 2
          }));
        }
      } else if (kind === 'spln') {
        const coords = sanitizeCoords(obj.coords);
        if (coords.length < 2) continue;
        const subSegs = splitPolylineByMaxPts(coords, VGF_MAX_LINE_PTS);
        for (const seg of subSegs) {
          chunks.push(buildSplnRecord(seg, {
            filled: obj.filled ? 1 : 0,
            closed: Boolean(obj.closed && subSegs.length === 1),
            smooth: obj.smooth != null ? obj.smooth : 2,
            grptyp,
            grpnum,
            maj_col: obj.maj_col != null ? obj.maj_col : 17,
            min_col: obj.min_col != null ? obj.min_col : 2,
            spltyp: obj.spltyp != null ? obj.spltyp : 26,
            splstr: obj.splstr != null ? obj.splstr : 1,
            spldir: obj.spldir != null ? obj.spldir : 1,
            splsiz: obj.splsiz != null ? obj.splsiz : 2.0,
            splwid: obj.splwid != null ? obj.splwid : 2
          }));
        }
      } else if (kind === 'text') {
        const la = Number(obj.lat), lo = Number(obj.lon);
        if (!Number.isFinite(la) || !Number.isFinite(lo)) continue;
        const txt = String(obj.text != null ? obj.text : '');
        if (!txt.length) continue;
        chunks.push(buildSptxRecord(txt, la, lo, {
          grptyp,
          grpnum,
          maj_col: obj.maj_col != null ? obj.maj_col : 31,
          min_col: obj.min_col != null ? obj.min_col : (obj.maj_col != null ? obj.maj_col : 31),
          rotn: obj.rotn,
          sztext: obj.sztext,
          sptxtyp: obj.sptxtyp,
          turbsym: obj.turbsym,
          itxfn: obj.itxfn,
          ithw: obj.ithw,
          iwidth: obj.iwidth,
          txtcol: obj.txtcol,
          linecol: obj.linecol,
          filcol: obj.filcol,
          ialign: obj.ialign,
          offset_x: obj.offset_x,
          offset_y: obj.offset_y
        }));
      } else if (kind === 'sym') {
        const la = Number(obj.lat), lo = Number(obj.lon);
        if (!Number.isFinite(la) || !Number.isFinite(lo)) continue;
        chunks.push(buildSymRecord(la, lo, {
          vg_type: obj.vg_type != null ? obj.vg_type : 13,
          grptyp,
          grpnum,
          maj_col: obj.maj_col != null ? obj.maj_col : 31,
          min_col: obj.min_col != null ? obj.min_col : (obj.maj_col != null ? obj.maj_col : 31),
          width: obj.width,
          size: obj.size,
          ityp: obj.ityp,
          code: obj.code,
          offset_x: obj.offset_x,
          offset_y: obj.offset_y
        }));
      } else if (kind === 'wind') {
        const la = Number(obj.lat), lo = Number(obj.lon);
        if (!Number.isFinite(la) || !Number.isFinite(lo)) continue;
        chunks.push(buildWindRecord(la, lo, {
          vg_type: obj.vg_type != null ? obj.vg_type : 8,
          grptyp,
          grpnum,
          maj_col: obj.maj_col != null ? obj.maj_col : 31,
          min_col: obj.min_col != null ? obj.min_col : (obj.maj_col != null ? obj.maj_col : 31),
          width: obj.width,
          size: obj.size,
          wndtyp: obj.wndtyp,
          hdsiz: obj.hdsiz,
          spd: obj.spd,
          dir: obj.dir
        }));
      } else if (kind === 'circle') {
        const cLa = Number(obj.center?.[0]), cLo = Number(obj.center?.[1]);
        const eLa = Number(obj.edge?.[0]), eLo = Number(obj.edge?.[1]);
        if (!Number.isFinite(cLa) || !Number.isFinite(cLo) || !Number.isFinite(eLa) || !Number.isFinite(eLo)) continue;
        chunks.push(buildCircleRecord(cLa, cLo, eLa, eLo, {
          filled: obj.filled ? 1 : 0,
          grptyp,
          grpnum,
          maj_col: obj.maj_col != null ? obj.maj_col : 31,
          min_col: obj.min_col != null ? obj.min_col : (obj.maj_col != null ? obj.maj_col : 31),
          lintyp: obj.lintyp,
          lthw: obj.lthw,
          width: obj.width,
          lwhw: obj.lwhw
        }));
      }
    }
    return chunks;
  }

  function encodePgenObjectsToVgf751(objects, opts = {}) {
    const notes = opts.notes || 'NAWIPS Vector Graphic Format (Prancheta PGEN SMM CH-12.2)';
    const chunks = [buildFileHeadRecord(notes), ...buildPgenObjectChunks(objects, opts)];
    return concatUint8Arrays(chunks);
  }

  function encodeVgf751(spec, opts = {}) {
    if (Array.isArray(spec)) {
      return encodePgenObjectsToVgf751(spec, opts);
    }
    if (spec && Array.isArray(spec.pgenObjects)) {
      return encodePgenObjectsToVgf751(spec.pgenObjects, opts);
    }
    const mode = opts.mode === 'systems_only' ? 'systems_only' : 'full';
    const notes = opts.notes || 'NAWIPS Vector Graphic Format (Minuta SMM CH-12.2)';
    const chunks = [buildFileHeadRecord(notes)];
    const sysChunks = buildSystemChunks(spec, { mode, grpStart: 1 });
    for (const c of sysChunks) chunks.push(c);
    return concatUint8Arrays(chunks);
  }

  function parseVgf751(inputBuf) {
    const u8 = inputBuf instanceof Uint8Array
      ? inputBuf
      : (inputBuf instanceof ArrayBuffer ? new Uint8Array(inputBuf) : new Uint8Array(0));
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let off = 0;
    let totalRecords = 0;
    let activeRecords = 0;
    let version = '';
    let notes = '';
    let maxGrpNum = 0;
    const counts = { filehead: 0, lines: 0, fronts: 0, splines: 0, texts: 0, symbols: 0, winds: 0, circles: 0, other: 0 };
    const errors = [];
    const recordsMeta = [];

    while (off + 40 <= u8.length) {
      const del = u8[off];
      const vg_type = u8[off + 1];
      const vg_class = u8[off + 2];
      const grptyp = u8[off + 7];
      const grpnum = dv.getInt32(off + 8, false);
      const recsz = dv.getInt32(off + 20, false);
      if (recsz < 40 || off + recsz > u8.length) {
        errors.push(`Registro invalido em offset=${off}: recsz=${recsz} (byteLength=${u8.length})`);
        break;
      }
      totalRecords++;
      if (!del) {
        activeRecords++;
        if (grpnum > maxGrpNum) maxGrpNum = grpnum;
        if (vg_type === 22) {
          counts.filehead++;
          const vStr = readCStringLatin1(u8, off + 40, off + Math.min(168, recsz));
          const nStr = readCStringLatin1(u8, off + 168, off + Math.min(424, recsz));
          if (!version) version = vStr.trim();
          if (!notes) notes = nStr.trim();
        } else if (vg_type === 1) counts.lines++;
        else if (vg_type === 2) counts.fronts++;
        else if (vg_type === 20) counts.splines++;
        else if (vg_type === 21) counts.texts++;
        else if (vg_class === 4) counts.symbols++;
        else if (vg_class === 6) { counts.winds++; counts.symbols++; }
        else if (vg_type === 4 || vg_class === 11) counts.circles++;
        else counts.other++;
        recordsMeta.push({ off, recsz, vg_type, vg_class, grptyp, grpnum });
      }
      off += recsz;
    }

    if (off !== u8.length) {
      errors.push(`Fim de parse em ${off} != byteLength ${u8.length}`);
    }
    if (counts.filehead === 0) {
      errors.push('Cabecalho FILEHEAD_ELM (vg_type=22) ausente');
    }

    return {
      ok: errors.length === 0 && off === u8.length && counts.filehead >= 1,
      byteLength: u8.length,
      endOffset: off,
      version,
      notes,
      totalRecords,
      activeRecords,
      maxGrpNum,
      counts,
      errors,
      recordsMeta
    };
  }

  function validateVgf751(inputBuf) {
    const p = parseVgf751(inputBuf);
    return {
      ok: p.ok,
      byteLength: p.byteLength,
      endOffset: p.endOffset,
      version: p.version,
      activeRecords: p.activeRecords,
      counts: p.counts,
      errors: p.errors
    };
  }

  function decodeVgf751ToPgenObjects(inputBuf) {
    const u8 = inputBuf instanceof Uint8Array
      ? inputBuf
      : (inputBuf instanceof ArrayBuffer ? new Uint8Array(inputBuf) : new Uint8Array(0));
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const parsed = parseVgf751(u8);
    const objects = [];
    let seqId = 1;

    for (const meta of parsed.recordsMeta) {
      const off = meta.off;
      const recsz = meta.recsz;
      const end = off + recsz;
      const vg_type = u8[off + 1];
      const vg_class = u8[off + 2];
      const filled = u8[off + 3];
      const closed = u8[off + 4];
      const smooth = u8[off + 5];
      const grptyp = u8[off + 7];
      const grpnum = dv.getInt32(off + 8, false);
      const maj_col = dv.getInt32(off + 12, false);
      const min_col = dv.getInt32(off + 16, false);

      if (vg_type === 22) continue; // FILEHEAD

      if (vg_class === 1 && vg_type === 2 && off + 68 <= end) {
        const n = dv.getInt32(off + 40, false);
        const fcode = dv.getInt32(off + 44, false);
        const fpipsz = dv.getInt32(off + 48, false);
        const fpipst = dv.getInt32(off + 52, false);
        const fpipdr = dv.getInt32(off + 56, false);
        const fwidth = dv.getInt32(off + 60, false);
        if (n >= 2 && off + 68 + 8 * n <= end) {
          const coords = [];
          let latOff = off + 68;
          let lonOff = off + 68 + 4 * n;
          for (let i = 0; i < n; i++) {
            coords.push([
              Number(dv.getFloat32(latOff + 4 * i, false).toFixed(4)),
              Number(dv.getFloat32(lonOff + 4 * i, false).toFixed(4))
            ]);
          }
          const spec = frontSpecByFcode(fcode);
          objects.push({
            id: `vgf_${seqId++}`,
            kind: 'front',
            vg_type,
            vg_class,
            type: spec.type,
            fcode,
            fpipsz,
            fpipst,
            fpipdr: fpipdr >= 0 ? 1 : -1,
            fwidth,
            smooth,
            maj_col,
            min_col,
            grptyp,
            grpnum,
            coords
          });
        }
      } else if (vg_class === 3 && vg_type === 1 && off + 60 <= end) {
        const n = dv.getInt32(off + 40, false);
        const lintyp = dv.getInt32(off + 44, false);
        const lthw = dv.getInt32(off + 48, false);
        const width = dv.getInt32(off + 52, false);
        const lwhw = dv.getInt32(off + 56, false);
        if (n >= 2 && off + 60 + 8 * n <= end) {
          const coords = [];
          let latOff = off + 60;
          let lonOff = off + 60 + 4 * n;
          for (let i = 0; i < n; i++) {
            coords.push([
              Number(dv.getFloat32(latOff + 4 * i, false).toFixed(4)),
              Number(dv.getFloat32(lonOff + 4 * i, false).toFixed(4))
            ]);
          }
          objects.push({
            id: `vgf_${seqId++}`,
            kind: 'line',
            vg_type,
            vg_class,
            lintyp,
            lthw,
            width,
            lwhw,
            filled: Boolean(filled),
            closed: Boolean(closed),
            smooth,
            maj_col,
            min_col,
            grptyp,
            grpnum,
            coords
          });
        }
      } else if (vg_class === 3 && vg_type === 20 && off + 64 <= end) {
        const n = dv.getInt32(off + 40, false);
        const spltyp = dv.getInt32(off + 44, false);
        const splstr = dv.getInt32(off + 48, false);
        const spldir = dv.getInt32(off + 52, false);
        const splsiz = Number(dv.getFloat32(off + 56, false).toFixed(3));
        const splwid = dv.getInt32(off + 60, false);
        if (n >= 2 && off + 64 + 8 * n <= end) {
          const coords = [];
          let latOff = off + 64;
          let lonOff = off + 64 + 4 * n;
          for (let i = 0; i < n; i++) {
            coords.push([
              Number(dv.getFloat32(latOff + 4 * i, false).toFixed(4)),
              Number(dv.getFloat32(lonOff + 4 * i, false).toFixed(4))
            ]);
          }
          objects.push({
            id: `vgf_${seqId++}`,
            kind: 'spln',
            vg_type,
            vg_class,
            spltyp,
            splstr,
            spldir,
            splsiz,
            splwid,
            filled: Boolean(filled),
            closed: Boolean(closed),
            smooth,
            maj_col,
            min_col,
            grptyp,
            grpnum,
            coords
          });
        }
      } else if (vg_class === 5 && vg_type === 21 && off + 101 <= end) {
        const rotn = Number(dv.getFloat32(off + 40, false).toFixed(2));
        const sztext = Number(dv.getFloat32(off + 44, false).toFixed(3));
        const sptxtyp = dv.getInt32(off + 48, false);
        const turbsym = dv.getInt32(off + 52, false);
        const itxfn = dv.getInt32(off + 56, false);
        const ithw = dv.getInt32(off + 60, false);
        const iwidth = dv.getInt32(off + 64, false);
        const txtcol = dv.getInt32(off + 68, false);
        const linecol = dv.getInt32(off + 72, false);
        const filcol = dv.getInt32(off + 76, false);
        const ialign = dv.getInt32(off + 80, false);
        const lat = Number(dv.getFloat32(off + 84, false).toFixed(4));
        const lon = Number(dv.getFloat32(off + 88, false).toFixed(4));
        const offset_x = dv.getInt32(off + 92, false);
        const offset_y = dv.getInt32(off + 96, false);
        const text = readCStringLatin1(u8, off + 100, end);
        objects.push({
          id: `vgf_${seqId++}`,
          kind: 'text',
          vg_type,
          vg_class,
          text,
          lat,
          lon,
          rotn,
          sztext,
          sptxtyp,
          turbsym,
          itxfn,
          ithw,
          iwidth,
          txtcol,
          linecol,
          filcol,
          ialign,
          offset_x,
          offset_y,
          maj_col,
          min_col,
          grptyp,
          grpnum
        });
      } else if (vg_class === 4 && off + 76 <= end) {
        const numsym = dv.getInt32(off + 40, false);
        const width = dv.getInt32(off + 44, false);
        const size = Number(dv.getFloat32(off + 48, false).toFixed(3));
        const ityp = dv.getInt32(off + 52, false);
        const nSafe = Math.max(0, Math.min(numsym, Math.floor((end - (off + 56)) / 20)));
        const codeBase = off + 56;
        const latBase = codeBase + 4 * nSafe;
        const lonBase = latBase + 4 * nSafe;
        const offxBase = lonBase + 4 * nSafe;
        const offyBase = offxBase + 4 * nSafe;
        for (let k = 0; k < nSafe; k++) {
          const code = Number(dv.getFloat32(codeBase + 4 * k, false).toFixed(2));
          const lat = Number(dv.getFloat32(latBase + 4 * k, false).toFixed(4));
          const lon = Number(dv.getFloat32(lonBase + 4 * k, false).toFixed(4));
          const offset_x = offyBase + 4 * k + 4 <= end ? dv.getInt32(offxBase + 4 * k, false) : 0;
          const offset_y = offyBase + 4 * k + 4 <= end ? dv.getInt32(offyBase + 4 * k, false) : 0;
          objects.push({
            id: `vgf_${seqId++}`,
            kind: 'sym',
            vg_type,
            vg_class,
            width,
            size,
            ityp,
            code,
            lat,
            lon,
            offset_x,
            offset_y,
            maj_col,
            min_col,
            grptyp,
            grpnum
          });
        }
      } else if (vg_class === 6 && off + 76 <= end) {
        const numwnd = dv.getInt32(off + 40, false);
        const width = dv.getInt32(off + 44, false);
        const size = Number(dv.getFloat32(off + 48, false).toFixed(3));
        const wndtyp = dv.getInt32(off + 52, false);
        const hdsiz = Number(dv.getFloat32(off + 56, false).toFixed(3));
        const nSafe = Math.max(0, Math.min(numwnd, Math.floor((end - (off + 60)) / 16)));
        const spdBase = off + 60;
        const dirBase = spdBase + 4 * nSafe;
        const latBase = dirBase + 4 * nSafe;
        const lonBase = latBase + 4 * nSafe;
        for (let k = 0; k < nSafe; k++) {
          const spd = Number(dv.getFloat32(spdBase + 4 * k, false).toFixed(2));
          const dir = Number(dv.getFloat32(dirBase + 4 * k, false).toFixed(2));
          const lat = Number(dv.getFloat32(latBase + 4 * k, false).toFixed(4));
          const lon = Number(dv.getFloat32(lonBase + 4 * k, false).toFixed(4));
          objects.push({
            id: `vgf_${seqId++}`,
            kind: 'wind',
            vg_type,
            vg_class,
            width,
            size,
            wndtyp,
            hdsiz,
            spd,
            dir,
            lat,
            lon,
            maj_col,
            min_col,
            grptyp,
            grpnum
          });
        }
      } else if ((vg_class === 11 || vg_type === 4) && off + 76 <= end) {
        const lintyp = dv.getInt32(off + 44, false);
        const lthw = dv.getInt32(off + 48, false);
        const width = dv.getInt32(off + 52, false);
        const lwhw = dv.getInt32(off + 56, false);
        const latC = Number(dv.getFloat32(off + 60, false).toFixed(4));
        const latE = Number(dv.getFloat32(off + 64, false).toFixed(4));
        const lonC = Number(dv.getFloat32(off + 68, false).toFixed(4));
        const lonE = Number(dv.getFloat32(off + 72, false).toFixed(4));
        objects.push({
          id: `vgf_${seqId++}`,
          kind: 'circle',
          vg_type: 4,
          vg_class: 11,
          center: [latC, lonC],
          edge: [latE, lonE],
          lintyp,
          lthw,
          width,
          lwhw,
          filled: Boolean(filled),
          closed: true,
          maj_col,
          min_col,
          grptyp,
          grpnum
        });
      }
    }

    return {
      ok: parsed.ok,
      version: parsed.version,
      notes: parsed.notes,
      counts: parsed.counts,
      maxGrpNum: parsed.maxGrpNum,
      errors: parsed.errors,
      objects
    };
  }

  function mergePgenObjectsIntoVgf751(baseBuf, objects) {
    const u8Base = baseBuf instanceof Uint8Array
      ? baseBuf
      : (baseBuf instanceof ArrayBuffer ? new Uint8Array(baseBuf) : new Uint8Array(0));
    const parsed = parseVgf751(u8Base);
    if (!parsed.ok) {
      throw new Error(`VGF base invalido: ${parsed.errors.join('; ')}`);
    }
    const extraChunks = buildPgenObjectChunks(objects, { grpOffset: parsed.maxGrpNum });
    const mergedBytes = concatUint8Arrays([u8Base, ...extraChunks]);
    const check = validateVgf751(mergedBytes);
    return {
      bytes: mergedBytes,
      baseStats: parsed.counts,
      mergedStats: check.counts,
      validation: check
    };
  }

  function mergeIntoExistingVgf751(baseBuf, systemsSpecOrObjects) {
    if (Array.isArray(systemsSpecOrObjects)) {
      return mergePgenObjectsIntoVgf751(baseBuf, systemsSpecOrObjects);
    }
    if (systemsSpecOrObjects && Array.isArray(systemsSpecOrObjects.pgenObjects)) {
      return mergePgenObjectsIntoVgf751(baseBuf, systemsSpecOrObjects.pgenObjects);
    }
    const u8Base = baseBuf instanceof Uint8Array
      ? baseBuf
      : (baseBuf instanceof ArrayBuffer ? new Uint8Array(baseBuf) : new Uint8Array(0));
    const parsed = parseVgf751(u8Base);
    if (!parsed.ok) {
      throw new Error(`VGF base invalido: ${parsed.errors.join('; ')}`);
    }
    const sysOnlySpec = {
      isobars: [],
      centers: Array.isArray(systemsSpecOrObjects?.centers) ? systemsSpecOrObjects.centers : [],
      systems: Array.isArray(systemsSpecOrObjects?.systems) ? systemsSpecOrObjects.systems : []
    };
    const extraChunks = buildSystemChunks(sysOnlySpec, {
      mode: 'systems_only',
      grpStart: parsed.maxGrpNum + 1
    });
    const mergedBytes = concatUint8Arrays([u8Base, ...extraChunks]);
    const check = validateVgf751(mergedBytes);
    return {
      bytes: mergedBytes,
      baseStats: parsed.counts,
      mergedStats: check.counts,
      validation: check
    };
  }

  const api = {
    FRONT_CODE_SPECS,
    frontSpecByFcode,
    frontSpecByType,
    buildFileHeadRecord,
    buildLineRecord,
    buildFrontRecord,
    buildSplnRecord,
    buildSptxRecord,
    buildSymRecord,
    buildWindRecord,
    buildCircleRecord,
    buildPgenObjectChunks,
    encodePgenObjectsToVgf751,
    encodeVgf751,
    parseVgf751,
    validateVgf751,
    decodeVgf751ToPgenObjects,
    mergePgenObjectsIntoVgf751,
    mergeIntoExistingVgf751
  };

  if (typeof global !== 'undefined') global.SmmVgf751 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
