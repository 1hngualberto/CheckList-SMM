/* ============================================================================
   MÓDULO 30 (v60.1): CARTA SINÓTICA — ISÓBARAS PP 12-218-D, CROSSFADE & PGEN
   Atua na Área Comum (Plantão 24h) auxiliando supervisores na confecção das
   cartas 00Z / 12Z com:
   - Preenchimento automático das isóbaras (4 em 4 hPa + rótulos numéricos) a
     partir da rodada GFS do PP 12-218-D (06Z f006 -> 12Z / 18Z f006 -> 00Z)
   - Última carta (-12h) sombreada no fundo ativada por padrão em 25% +
     Crossfade contínuo das últimas 3..10 cartas do acervo R2 até a Prancheta
   - Paleta PGEN idêntica ao GEMPAK / NMAP2 (com ZCAS, ZCIT, frentes e trava
     de isóbaras) — sem geração por IA nem centros A/B automáticos
   - Referências Externas (WPC FRAM, NOAA TAFB, ASCAT, GOES-19, Chile, OPC)
   - Exportação / Importação NAWIPS .VGF 7.5.1 (Completo, Somente Sistemas e Merge)
   ============================================================================ */
(function (global) {
  'use strict';

  const DOMAIN = { latMax: 20, latMin: -70, lonMin: -90, lonMax: 0 };
  const CANVAS_W = 1500;
  const CANVAS_H = 1984;
  const PLOT = { x0: 23, y0: 24, x1: 1477, y1: 1960 };
  const PLOT_W = PLOT.x1 - PLOT.x0;
  const PLOT_H = PLOT.y1 - PLOT.y0;
  const MESES_PT = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const ISO_GRID_CACHE_TTL_MS = 20 * 60 * 1000;
  const GFS_META_CACHE_TTL_MS = 5 * 60 * 1000;
  const numGridCache = new Map();
  let gfsMetaCache = { ts: 0, data: null };
  let framesReqSeq = 0;
  let isoReqSeq = 0;

  const sinState = {
    initialized: false,
    domBuilt: false,
    loadingFrames: false,
    loadingIsobars: false,
    targetDate: '',
    targetHour: '12',
    userSelectedSlot: false,
    latestR2Slot: null,
    autoSlotSource: 'clock',
    gridSourcePref: 'auto',
    lastGridMeta: null,
    lastGfsMeta: null,
    lastRunAlignment: null,
    framLead: '012',
    historyCount: 5,
    frames: [],
    manualFrames: [],
    officialTargetRecord: null,
    officialRevealed: false,
    officialFrame: null,
    traceEnabled: true,
    traceOpacity: 0.25,
    lockIsobars: true,
    lastRunInfo: null,
    boardThumbUrl: null,
    activeSideTab: 'pgen',
    playerPos: 0,
    playing: false,
    speedMs: 2400,
    rafId: null,
    lastTickMs: 0,
    fullscreen: false,
    blinkTimer: null,
    pgenCtrl: null,
    extRefs: {
      wpc_fram_analise: { id: 'wpc_fram_analise', label: 'NOAA WPC FRAM 12Z — Análise (f000)', org: 'NOAA WPC', src: 'wpc_fram_12_000', url: null, status: 'idle', externalUrl: 'https://www.wpc.ncep.noaa.gov/international/wng/12/front_tsa.html' },
      wpc_fram_prog: { id: 'wpc_fram_prog', label: 'NOAA WPC FRAM 12Z — Prognóstico (f012)', org: 'NOAA WPC', src: 'wpc_fram_12_012', url: null, status: 'idle', externalUrl: 'https://www.wpc.ncep.noaa.gov/international/wng/12/front_tsa.html' },
      noaa_tafb_usa: { id: 'noaa_tafb_usa', label: 'NOAA NHC/TAFB — USA (Ciclo 00Z/06Z/12Z/18Z)', org: 'NOAA TAFB', src: 'noaa_tafb_usa_06z', url: null, status: 'idle', externalUrl: 'https://www.nhc.noaa.gov/tafb/USA_18Z.gif' },
      noaa_tafb_watl: { id: 'noaa_tafb_watl', label: 'NOAA NHC/TAFB — Atlântico W / ZCIT / OT', org: 'NOAA TAFB', src: 'noaa_tafb_watl', url: null, status: 'idle', externalUrl: 'https://www.nhc.noaa.gov/tafb_latest/WATL_latest.gif' },
      ascat_knmi_multi: { id: 'ascat_knmi_multi', label: 'ASCAT (KNMI OSI SAF) — Ventos Oceânicos / ZCIT', org: 'KNMI/EUMETSAT', src: 'ascat_knmi_multi', url: null, status: 'idle', externalUrl: 'https://scatterometer.knmi.nl/tile_prod/' },
      ascat_metopb_asc: { id: 'ascat_metopb_asc', label: 'ASCAT Metop-B — Passagem Ascendente', org: 'KNMI/EUMETSAT', src: 'ascat_metopb_asc', url: null, status: 'idle', externalUrl: 'https://scatterometer.knmi.nl/ascat_b_osi_25_prod/' },
      goes19_ssa_ir: { id: 'goes19_ssa_ir', label: 'Satélite GOES-19 IR (América do Sul / ZCIT)', org: 'NOAA/NESDIS', src: 'goes19_ssa_ir', url: null, status: 'idle', externalUrl: 'https://www.star.nesdis.noaa.gov/GOES/sector_band.php?sat=G19&sector=ssa&band=13' },
      goes19_ssa_wv: { id: 'goes19_ssa_wv', label: 'Satélite GOES-19 Vapor d\'Água (08)', org: 'NOAA/NESDIS', src: 'goes19_ssa_wv', url: null, status: 'idle', externalUrl: 'https://www.star.nesdis.noaa.gov/GOES/sector_band.php?sat=G19&sector=ssa&band=08' },
      chile_color: { id: 'chile_color', label: 'Chile — Directemar (Superfície)', org: 'Chile', src: 'chile_color', url: null, status: 'idle', externalUrl: 'https://web.directemar.cl/met/jturno/cartas/imagen.jpg' },
      noaa_opc_ua: { id: 'noaa_opc_ua', label: 'NOAA OPC — Unified Surface Analysis', org: 'NOAA OPC', src: 'noaa_opc_ua', url: null, status: 'idle', externalUrl: 'https://ocean.weather.gov/unified_analysis.php' }
    },
    manualRefs: {
      saws: { id: 'saws', label: 'África do Sul (SAWS)', portalUrl: 'https://www.weathersa.co.za/observations/synopticcharts', url: null, hint: 'Portal bloqueia leitura automática; abra o link oficial e cole (Ctrl+V) ou anexe o print aqui.' },
      argentina: { id: 'argentina', label: 'Argentina (SMN / SHN)', portalUrl: 'https://www.smn.gob.ar/', url: null, hint: 'Consulte Cone Sul / Área Alfa e cole (Ctrl+V) ou anexe a carta aqui para consulta rápida.' },
      fsu_hart: { id: 'fsu_hart', label: 'FSU Cyclone Phase (Hart)', portalUrl: 'https://moe.met.fsu.edu/cyclonephase/', url: null, hint: 'Diagrama de fases de ciclones (Hart) para consultar simetria/núcleo térmico no Atlântico Sul.' },
      chm_site: { id: 'chm_site', label: 'Portal CHM (Carta Recente)', portalUrl: 'https://www.marinha.mil.br/chm/servico-meteorologico-marinho/cartas-sinoticas', url: null, hint: 'Se faltar a carta mais recente no acervo R2, baixe do CHM e arraste/cole na barra do player.' }
    },
    statusText: 'Iniciando Prancheta PGEN: carregando últimas cartas e isóbaras GFS (PP 12-218-D)...',
    basesLoadingPromise: null,
    objectUrls: []
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function escHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function mercY(latDeg) {
    const rad = clamp(latDeg, -82, 82) * Math.PI / 180;
    return Math.log(Math.tan(Math.PI / 4 + rad / 2));
  }

  const MERC_TOP = mercY(DOMAIN.latMax);
  const MERC_BOT = mercY(DOMAIN.latMin);

  function latLonToPx(lat, lon) {
    const x = PLOT.x0 + ((lon - DOMAIN.lonMin) / (DOMAIN.lonMax - DOMAIN.lonMin)) * PLOT_W;
    const my = mercY(lat);
    const y = PLOT.y0 + ((MERC_TOP - my) / (MERC_TOP - MERC_BOT)) * PLOT_H;
    return [x, y];
  }

  function pxToLatLon(x, y) {
    const lon = DOMAIN.lonMin + ((x - PLOT.x0) / PLOT_W) * (DOMAIN.lonMax - DOMAIN.lonMin);
    const my = MERC_TOP - ((y - PLOT.y0) / PLOT_H) * (MERC_TOP - MERC_BOT);
    const lat = (2 * Math.atan(Math.exp(my)) - Math.PI / 2) * 180 / Math.PI;
    return [lat, lon];
  }

  function slotToUtcMs(dateIso, hourStr) {
    const dt = String(dateIso || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return NaN;
    const h = String(hourStr) === '12' ? 12 : 0;
    return Date.UTC(Number(dt.slice(0, 4)), Number(dt.slice(5, 7)) - 1, Number(dt.slice(8, 10)), h, 0, 0);
  }

  function shiftSynopticSlot(dateIso, hourStr, deltaHours = 12) {
    const baseMs = slotToUtcMs(dateIso, hourStr);
    const ms = (Number.isFinite(baseMs) ? baseMs : Date.now()) + Number(deltaHours || 0) * 3600000;
    const d = new Date(ms);
    return {
      dateIso: `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`,
      hour: d.getUTCHours() >= 12 ? '12' : '00'
    };
  }

  function formatSlotShortPt(dateIso, hourStr) {
    const dt = String(dateIso || '');
    const hh = String(hourStr) === '12' ? '12Z' : '00Z';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return hh;
    return `${dt.slice(8, 10)}/${dt.slice(5, 7)} ${hh}`;
  }

  function getSuggestedTargetSlot(nowInput) {
    const now = nowInput instanceof Date ? nowInput : new Date();
    const utcH = now.getUTCHours();
    let d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    let hh = '00';
    if (utcH >= 9 && utcH < 21) {
      hh = '12';
    } else if (utcH >= 21) {
      d = new Date(d.getTime() + 86400000);
      hh = '00';
    } else {
      hh = '00';
    }
    return {
      dateIso: `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`,
      hour: hh
    };
  }

  function resolveAutoTargetSlotFromR2(latestR2Slot, nowInput, maxStaleHours = 36) {
    if (latestR2Slot?.dateIso && (latestR2Slot.hour === '00' || latestR2Slot.hour === '12')) {
      const nowMs = (nowInput instanceof Date ? nowInput : new Date()).getTime();
      const latestMs = slotToUtcMs(latestR2Slot.dateIso, latestR2Slot.hour);
      const ageHours = (nowMs - latestMs) / 3600000;
      if (Number.isFinite(ageHours) && ageHours <= maxStaleHours && ageHours >= -12) {
        const next = shiftSynopticSlot(latestR2Slot.dateIso, latestR2Slot.hour, 12);
        return {
          dateIso: next.dateIso,
          hour: next.hour,
          source: 'r2_next',
          ageHours: Number(ageHours.toFixed(1)),
          latestR2Slot
        };
      }
      const fbStale = getSuggestedTargetSlot(nowInput);
      return {
        dateIso: fbStale.dateIso,
        hour: fbStale.hour,
        source: 'clock_stale_r2',
        ageHours: Number(ageHours.toFixed(1)),
        latestR2Slot
      };
    }
    const fb = getSuggestedTargetSlot(nowInput);
    return {
      dateIso: fb.dateIso,
      hour: fb.hour,
      source: 'clock',
      ageHours: null,
      latestR2Slot: null
    };
  }

  function getTargetLabel() {
    const dt = sinState.targetDate || getSuggestedTargetSlot().dateIso;
    const mIdx = Math.max(0, Math.min(11, Number(dt.slice(5, 7)) - 1));
    return `${dt.slice(8, 10)}/${MESES_PT[mIdx]}/${dt.slice(0, 4)}-${sinState.targetHour}Z`;
  }

  function getPp12218dRunInfo(targetDateIso, targetHourStr) {
    const dt = /^\d{4}-\d{2}-\d{2}$/.test(String(targetDateIso || '')) ? targetDateIso : getSuggestedTargetSlot().dateIso;
    const is12 = String(targetHourStr) === '12';
    let runDate = dt;
    let runHour = '06';
    if (!is12) {
      const d = new Date(Date.UTC(Number(dt.slice(0, 4)), Number(dt.slice(5, 7)) - 1, Number(dt.slice(8, 10)) - 1));
      runDate = `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
      runHour = '18';
    }
    const targetHour = is12 ? '12' : '00';
    const lead = 'f006';
    const ddmmRun = `${runDate.slice(8, 10)}/${runDate.slice(5, 7)}`;
    const ymd = runDate.replace(/-/g, '');
    return {
      targetDate: dt,
      targetHour,
      runDate,
      runHour,
      lead,
      gfsFileName: `gfs.t${runHour}z.pgrb2full.0p50.${lead}`,
      ymd,
      label: `Rodada GFS ${ddmmRun} ${runHour}Z (${lead}) → Carta ${targetHour}Z`
    };
  }

  function parseSlotFromCartaFile(rec) {
    const name = `${rec?.file_name || ''} ${rec?.original_name || ''}`;
    let m = name.match(/CS_(\d{4})(\d{2})(\d{2})_?(00|06|12|18)Z?/i);
    if (m) return { y: m[1], m: m[2], d: m[3], h: m[4], slotKey: `${m[1]}-${m[2]}-${m[3]} ${m[4]}Z` };
    m = name.match(/\bC(\d{2})(\d{2})(\d{2})(00|06|12|18)\b/i);
    if (m) {
      const yr = `20${m[1]}`;
      return { y: yr, m: m[2], d: m[3], h: m[4], slotKey: `${yr}-${m[2]}-${m[3]} ${m[4]}Z` };
    }
    m = name.match(/carta_(\d{4})(\d{2})(\d{2})(00|06|12|18)/i);
    if (m) return { y: m[1], m: m[2], d: m[3], h: m[4], slotKey: `${m[1]}-${m[2]}-${m[3]} ${m[4]}Z` };
    const rd = String(rec?.ref_date || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(rd)) {
      return { y: rd.slice(0, 4), m: rd.slice(5, 7), d: rd.slice(8, 10), h: '00', slotKey: `${rd} 00Z` };
    }
    return null;
  }

  async function fetchComTimeoutReal(url, opts = {}, timeoutMs = 20000) {
    if (typeof global.smmFetchComTimeoutIntegral === 'function') {
      return global.smmFetchComTimeoutIntegral(url, opts, timeoutMs);
    }
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ac ? setTimeout(() => { try { ac.abort(new Error(`TIMEOUT_${timeoutMs}MS`)); } catch (_) {} }, timeoutMs) : null;
    try {
      const merged = ac && !opts.signal ? { ...opts, signal: ac.signal } : opts;
      return await fetch(url, merged);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      const existing = Array.from(document.querySelectorAll('script')).find(s => (s.getAttribute('src') || '').includes(src.split('?')[0]));
      if (existing) { resolve(); return; }
      const el = document.createElement('script');
      el.src = src;
      el.onload = () => resolve();
      el.onerror = () => reject(new Error(`Falha ao carregar ${src}`));
      document.head.appendChild(el);
    });
  }

  async function garantirBasesSinoticasV59() {
    if (global.SMM_CARTA_SINOTICA_MAPA_BASE) return;
    if (!sinState.basesLoadingPromise) {
      sinState.basesLoadingPromise = loadScriptOnce('assets/js/31-carta-sinotica-mapa-base.js?v=60.1');
    }
    return sinState.basesLoadingPromise;
  }

  function getAuthCtx() {
    const cfg = typeof global.getSmmCloudConfig === 'function'
      ? global.getSmmCloudConfig()
      : (global.CLOUD_SYNC_DEFAULTS || {});
    const sess = global.smmAuthSession || null;
    const workerBase = String(global.SMM_R2_GATEWAY_URL_V50 || '').replace(/\/+$/, '');
    return {
      supaUrl: String(cfg?.url || '').replace(/\/+$/, ''),
      anonKey: String(cfg?.anonKey || ''),
      token: String(sess?.access_token || ''),
      workerBase
    };
  }

  function registerObjectUrl(url) {
    if (url && String(url).startsWith('blob:')) sinState.objectUrls.push(url);
    return url;
  }

  function loadImageEl(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Falha ao decodificar imagem'));
      img.src = url;
    });
  }

  // --------------------------------------------------------------------------
  // 1. DETECÇÃO DO ÚLTIMO SLOT NO ACERVO R2 & CARREGADOR DAS ÚLTIMAS N CARTAS
  // --------------------------------------------------------------------------
  async function detectarUltimaCartaAcervoR2V60() {
    let latestR2Slot = null;
    try {
      if (typeof global.renovarTokenSupabaseAuthSePreciso === 'function') {
        await global.renovarTokenSupabaseAuthSePreciso().catch(() => {});
      }
      const ctx = getAuthCtx();
      if (ctx.supaUrl && ctx.anonKey && ctx.token) {
        const q = `smm_files_index?select=doc_key,ref_date,file_name,original_name,storage_path`
          + `&category=eq.carta_sinotica&storage_provider=eq.r2`
          + `&order=ref_date.desc,file_name.desc&limit=32`;
        const resp = await fetchComTimeoutReal(`${ctx.supaUrl}/rest/v1/${q}`, {
          headers: {
            apikey: ctx.anonKey,
            Authorization: `Bearer ${ctx.token}`,
            Accept: 'application/json'
          }
        }, 12000);
        if (resp.ok) {
          const rows = await resp.json().catch(() => []);
          const maxAllowedMs = Date.now() + 12 * 3600000;
          let bestMs = -Infinity;
          for (const row of (Array.isArray(rows) ? rows : [])) {
            const slot = parseSlotFromCartaFile(row);
            if (!slot || (slot.h !== '00' && slot.h !== '12')) continue;
            const dateIso = `${slot.y}-${slot.m}-${slot.d}`;
            const ms = slotToUtcMs(dateIso, slot.h);
            if (!Number.isFinite(ms) || ms > maxAllowedMs) continue;
            if (ms > bestMs) {
              bestMs = ms;
              latestR2Slot = {
                dateIso,
                hour: slot.h,
                slotKey: slot.slotKey,
                label: `${slot.d}/${slot.m} ${slot.h}Z`
              };
            }
          }
        }
      }
    } catch (_) {}

    sinState.latestR2Slot = latestR2Slot;
    if (!sinState.userSelectedSlot) {
      const resolved = resolveAutoTargetSlotFromR2(latestR2Slot, new Date(), 36);
      sinState.targetDate = resolved.dateIso;
      sinState.targetHour = resolved.hour;
      sinState.autoSlotSource = resolved.source;

      const dtEl = typeof document !== 'undefined' ? document.getElementById('sinTargetDate') : null;
      const hrEl = typeof document !== 'undefined' ? document.getElementById('sinTargetHour') : null;
      if (dtEl) dtEl.value = sinState.targetDate;
      if (hrEl) hrEl.value = sinState.targetHour;
      if (sinState.pgenCtrl) {
        const lbl = getTargetLabel();
        sinState.pgenCtrl.loadDraftFromStorage(`${sinState.targetDate}|${sinState.targetHour}`, lbl);
        if (typeof sinState.pgenCtrl.setTargetLabel === 'function') sinState.pgenCtrl.setTargetLabel(lbl);
      }
      atualizarFaixaCicloDomV60();
    }
    return latestR2Slot;
  }

  async function carregarUltimasCartasR2V59() {
    const reqSeq = ++framesReqSeq;
    sinState.loadingFrames = true;
    sinState.officialRevealed = false;
    sinState.officialFrame = null;
    sinState.officialTargetRecord = null;
    sinState.statusText = '⏳ Buscando últimas cartas sinóticas no acervo R2 e isóbaras GFS (PP 12-218-D)...';
    atualizarStatusDomV59();

    try {
      await garantirBasesSinoticasV59().catch(() => {});
      if (typeof global.renovarTokenSupabaseAuthSePreciso === 'function') {
        await global.renovarTokenSupabaseAuthSePreciso().catch(() => {});
      }
      const ctx = getAuthCtx();
      const targetSlot = `${sinState.targetDate} ${sinState.targetHour}Z`;
      let cloudFrames = [];

      if (ctx.supaUrl && ctx.anonKey && ctx.token && ctx.workerBase) {
        const q = `smm_files_index?select=doc_key,ref_date,file_name,original_name,storage_path,size_bytes`
          + `&category=eq.carta_sinotica&storage_provider=eq.r2&ref_date=lte.${encodeURIComponent(sinState.targetDate)}`
          + `&order=ref_date.desc,file_name.desc&limit=64`;
        const ac = new AbortController();
        const tm = setTimeout(() => ac.abort(new Error('SUPA_TIMEOUT_15S')), 15000);
        let rows = [];
        try {
          const r = await fetch(`${ctx.supaUrl}/rest/v1/${q}`, {
            headers: {
              apikey: ctx.anonKey,
              Authorization: `Bearer ${ctx.token}`,
              Accept: 'application/json'
            },
            signal: ac.signal
          });
          if (r.ok) rows = await r.json();
        } finally {
          clearTimeout(tm);
        }

        const parsed = [];
        for (const row of (Array.isArray(rows) ? rows : [])) {
          const slot = parseSlotFromCartaFile(row);
          if (!slot || (slot.h !== '00' && slot.h !== '12')) continue;
          if (slot.slotKey === targetSlot) {
            if (!sinState.officialTargetRecord) sinState.officialTargetRecord = { row, slot };
            continue;
          }
          if (slot.slotKey < targetSlot && row.storage_path) {
            parsed.push({ row, slot });
          }
        }
        const bySlot = new Map();
        for (const p of parsed) {
          const prev = bySlot.get(p.slot.slotKey);
          if (!prev || (!prev.row.file_name.toLowerCase().endsWith('.png') && p.row.file_name.toLowerCase().endsWith('.png'))) {
            bySlot.set(p.slot.slotKey, p);
          }
        }
        const picked = Array.from(bySlot.values())
          .sort((a, b) => b.slot.slotKey.localeCompare(a.slot.slotKey))
          .slice(0, sinState.historyCount)
          .reverse();

        const loaded = new Array(picked.length);
        let cursor = 0;
        const workerN = Math.min(4, Math.max(1, picked.length));
        await Promise.all(Array.from({ length: workerN }, async () => {
          while (true) {
            const idx = cursor++;
            if (idx >= picked.length) break;
            const item = picked[idx];
            const encPath = String(item.row.storage_path).split('/').map(encodeURIComponent).join('/');
            const acObj = new AbortController();
            const tmObj = setTimeout(() => acObj.abort(new Error('R2_TIMEOUT_20S')), 20000);
            try {
              const resp = await fetch(`${ctx.workerBase}/objects/${encPath}`, {
                headers: { Authorization: `Bearer ${ctx.token}` },
                signal: acObj.signal
              });
              if (!resp.ok) continue;
              const blob = await resp.blob();
              const objUrl = registerObjectUrl(URL.createObjectURL(blob));
              const img = await loadImageEl(objUrl);
              loaded[idx] = {
                key: item.row.doc_key || item.slot.slotKey,
                label: `${item.slot.d}/${item.slot.m}/${item.slot.y.slice(-2)} ${item.slot.h}Z`,
                slotKey: item.slot.slotKey,
                source: 'Acervo R2 CHM',
                url: objUrl,
                blob,
                sizeBytes: blob.size,
                img
              };
            } catch (_) {
              // Ignora carta individual com erro sem derrubar sequência
            } finally {
              clearTimeout(tmObj);
            }
          }
        }));
        cloudFrames = loaded.filter(Boolean);
      }

      if (reqSeq !== framesReqSeq) return;
      const combined = [...cloudFrames, ...sinState.manualFrames];
      combined.sort((a, b) => String(a.slotKey || '9').localeCompare(String(b.slotKey || '9')));
      sinState.frames = combined;

      const lastFrame = sinState.frames[sinState.frames.length - 1] || null;
      if (sinState.pgenCtrl) {
        if (typeof sinState.pgenCtrl.setTargetLabel === 'function') sinState.pgenCtrl.setTargetLabel(getTargetLabel());
        sinState.pgenCtrl.setTraceLayer(lastFrame?.img || null, sinState.traceEnabled ? sinState.traceOpacity : 0);
        sinState.pgenCtrl.renderCanvas();
      }
      refreshBoardThumbnail();
      sinState.playerPos = getBoardSlideIndex();
      atualizarStatusIntegradoV60();
    } catch (e) {
      if (reqSeq !== framesReqSeq) return;
      sinState.statusText = `⚠️ Erro ao carregar cartas anteriores: ${e?.message || e}`;
    } finally {
      if (reqSeq === framesReqSeq) {
        sinState.loadingFrames = false;
        atualizarStatusDomV59();
        atualizarBarraOficialDom();
        atualizarThumbsDom();
        applyCrossfadeToDom();
      }
    }
  }

  async function adicionarCartasManuaisV59(fileList) {
    const files = Array.from(fileList || []).filter(f => /\.(png|jpe?g|gif|webp)$/i.test(f.name) || String(f.type || '').startsWith('image/'));
    if (!files.length) return;
    for (const f of files) {
      const slot = parseSlotFromCartaFile({ file_name: f.name, original_name: f.name });
      const url = registerObjectUrl(URL.createObjectURL(f));
      try {
        const img = await loadImageEl(url);
        sinState.manualFrames.push({
          key: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          label: slot ? `${slot.d}/${slot.m} ${slot.h}Z (Local)` : `${(f.name || 'Carta').slice(0, 14)} (Local)`,
          slotKey: slot ? slot.slotKey : `9999_${sinState.manualFrames.length}`,
          source: 'Anexo Local / Ctrl+V',
          url,
          blob: f,
          sizeBytes: f.size,
          img
        });
      } catch (_) {}
    }
    const merged = [...sinState.frames.filter(x => x.source !== 'Anexo Local / Ctrl+V'), ...sinState.manualFrames];
    merged.sort((a, b) => String(a.slotKey || '9').localeCompare(String(b.slotKey || '9')));
    sinState.frames = merged;
    if (sinState.pgenCtrl) {
      const lastFrame = sinState.frames[sinState.frames.length - 1] || null;
      sinState.pgenCtrl.setTraceLayer(lastFrame?.img || null, sinState.traceEnabled ? sinState.traceOpacity : 0);
    }
    sinState.playerPos = getBoardSlideIndex();
    sinState.statusText = `📎 ${files.length} carta(s) local(is) adicionada(s) ao player Crossfade.`;
    atualizarStatusDomV59();
    atualizarThumbsDom();
    applyCrossfadeToDom();
  }

  async function alternarCartaOficialEstudoV59() {
    if (!sinState.officialTargetRecord) return;
    if (sinState.officialRevealed) {
      sinState.officialRevealed = false;
      sinState.playerPos = getBoardSlideIndex();
      atualizarBarraOficialDom();
      atualizarThumbsDom();
      applyCrossfadeToDom();
      return;
    }
    if (!sinState.officialFrame) {
      const ctx = getAuthCtx();
      const item = sinState.officialTargetRecord;
      const encPath = String(item.row.storage_path).split('/').map(encodeURIComponent).join('/');
      const resp = await fetchComTimeoutReal(`${ctx.workerBase}/objects/${encPath}`, {
        headers: { Authorization: `Bearer ${ctx.token}` }
      }, 20000);
      if (resp.ok) {
        const blob = await resp.blob();
        const url = registerObjectUrl(URL.createObjectURL(blob));
        const img = await loadImageEl(url);
        sinState.officialFrame = {
          key: `official_${item.slot.slotKey}`,
          label: `OFICIAL ${item.slot.d}/${item.slot.m} ${item.slot.h}Z`,
          slotKey: item.slot.slotKey,
          source: 'Oficial CHM (Gabarito)',
          url,
          img
        };
      }
    }
    if (sinState.officialFrame) {
      sinState.officialRevealed = true;
      sinState.playerPos = Math.max(0, getTotalSlideCount() - 1);
      atualizarBarraOficialDom();
      atualizarThumbsDom();
      applyCrossfadeToDom();
    }
  }

  // --------------------------------------------------------------------------
  // 2. MOTOR ISOBÁRICO GFS (PP 12-218-D) — APENAS ISÓBARAS 4 hPa + RÓTULOS
  //    Zero IA, zero centros A/B automáticos, zero frentes automáticas.
  // --------------------------------------------------------------------------
  function buildCoarseGridCoords(stepDeg = 4.5) {
    const lats = [];
    for (let la = -70; la < 20 - 1e-6; la += stepDeg) lats.push(Number(la.toFixed(2)));
    lats.push(20);
    const lons = [];
    for (let lo = -90; lo < 0 - 1e-6; lo += stepDeg) lons.push(Number(lo.toFixed(2)));
    lons.push(0);
    return { lats, lons, stepDeg };
  }

  function deserializePressureGrid(obj) {
    if (!obj || !Array.isArray(obj.p0) || !Array.isArray(obj.coarseLats) || !Array.isArray(obj.coarseLons)) return null;
    return {
      ...obj,
      p0: obj.p0.map(r => Float64Array.from(r.map(v => (v == null ? NaN : Number(v)))))
    };
  }

  function serializePressureGrid(obj) {
    return {
      source: obj.source || null,
      sourceLabel: obj.sourceLabel || null,
      fallbackReason: obj.fallbackReason || null,
      isArchive: Boolean(obj.isArchive),
      stepDeg: obj.stepDeg,
      runDate: obj.runDate || null,
      runHour: obj.runHour || null,
      runInitMs: Number.isFinite(obj.runInitMs) ? obj.runInitMs : null,
      lead: obj.lead || null,
      isOfficialPp12218d: typeof obj.isOfficialPp12218d === 'boolean' ? obj.isOfficialPp12218d : null,
      modelLabel: obj.modelLabel,
      targetIso: obj.targetIso,
      coarseLats: obj.coarseLats,
      coarseLons: obj.coarseLons,
      p0: Array.isArray(obj.p0) ? obj.p0.map(r => Array.from(r)) : null
    };
  }

  async function fetchOpenMeteoPressureChunks(chunks, allPtsLen, buildUrl, concurrency = 2, pauseMs = 150) {
    const results = new Array(allPtsLen);
    let offset = 0;
    const jobs = chunks.map(ch => {
      const o = offset;
      offset += ch.length;
      return { o, ch };
    });
    let cursor = 0;

    async function worker() {
      while (cursor < jobs.length) {
        const job = jobs[cursor++];
        const url = buildUrl(job.ch);
        let ok = false;
        let lastErr = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const resp = await fetchComTimeoutReal(url, { method: 'GET' }, 25000);
            if (resp.status === 429) {
              const ra = Number(resp.headers.get('retry-after') || 0);
              if (ra > 30) {
                const qe = new Error(`Open-Meteo quota excedida (Retry-After ${ra}s)`);
                qe.fatalQuota = true;
                throw qe;
              }
              await new Promise(res => setTimeout(res, [1200, 2500, 4000][attempt] || 4000));
              continue;
            }
            if (!resp.ok) {
              const txt = await resp.text().catch(() => '');
              throw new Error(`Open-Meteo HTTP ${resp.status}: ${txt.slice(0, 120)}`);
            }
            const arr = await resp.json();
            if (!Array.isArray(arr) || arr.length !== job.ch.length) {
              throw new Error('Resposta inesperada da grade Open-Meteo');
            }
            for (let k = 0; k < job.ch.length; k++) results[job.o + k] = arr[k];
            ok = true;
            break;
          } catch (e) {
            lastErr = e;
            if (!e?.fatalQuota && String(e?.message || '').includes('429')) {
              await new Promise(res => setTimeout(res, [1200, 2500, 4000][attempt] || 4000));
              continue;
            }
            break;
          }
        }
        if (!ok) throw lastErr || new Error('Open-Meteo indisponível');
        if (pauseMs > 0 && cursor < jobs.length) {
          await new Promise(res => setTimeout(res, pauseMs));
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(Math.max(1, concurrency), jobs.length) }, () => worker()));
    return results;
  }

  async function fetchGradePressaoGfsV60(targetDateIso, targetHourStr, forceRefresh = false, sourcePrefOpt) {
    const hourStr = String(targetHourStr) === '00' ? '00' : '12';
    const rawPref = sourcePrefOpt || sinState.gridSourcePref || 'auto';
    const sourcePref = ['auto', 'nomads', 'openmeteo'].includes(rawPref) ? rawPref : 'auto';
    const cacheKey = `${targetDateIso}|${hourStr}|gfs_seamless|${sourcePref}`;
    const cacheTtlForData = (d) => (!d?.isOfficialPp12218d && !d?.isArchive ? 10 * 60 * 1000 : ISO_GRID_CACHE_TTL_MS);

    if (!forceRefresh) {
      const cached = numGridCache.get(cacheKey);
      if (cached && (Date.now() - cached.ts) < cacheTtlForData(cached.data)) {
        return cached.data;
      }
      try {
        if (typeof sessionStorage !== 'undefined') {
          const rawSS = sessionStorage.getItem(`smm_sin_iso_grid_v63_${cacheKey}`);
          if (rawSS) {
            const parsedSS = JSON.parse(rawSS);
            if (parsedSS?.data && (Date.now() - parsedSS.ts) < cacheTtlForData(parsedSS.data)) {
              const restored = deserializePressureGrid(parsedSS.data);
              if (restored) {
                numGridCache.set(cacheKey, { ts: parsedSS.ts, data: restored });
                return restored;
              }
            }
          }
        }
      } catch (_) {}
    }

    // 1) Sempre consulta o Worker primeiro (NOMADS primário + Open-Meteo enxuto + cache R2; força bypass com force=1)
    const authCtx = getAuthCtx();
    if (authCtx.workerBase && authCtx.token) {
      let proxyErrMsg = '';
      try {
        const proxyUrl = `${authCtx.workerBase}/proxy/synoptic-grid?date=${encodeURIComponent(targetDateIso)}&hour=${encodeURIComponent(hourStr)}&model=gfs_seamless&source=${encodeURIComponent(sourcePref)}${forceRefresh ? '&force=1' : ''}`;
        const pResp = await fetchComTimeoutReal(proxyUrl, {
          method: 'GET',
          headers: { Authorization: `Bearer ${authCtx.token}` }
        }, 45000);
        const pJson = await pResp.json().catch(() => null);
        if (pResp.ok && pJson?.ok && pJson?.data?.p0) {
          const restoredProxy = deserializePressureGrid({ ...pJson.data, cacheStatus: pJson.cache || 'MISS' });
          if (restoredProxy) {
            const tsProxy = Date.now();
            numGridCache.set(cacheKey, { ts: tsProxy, data: restoredProxy });
            try {
              if (typeof sessionStorage !== 'undefined') {
                sessionStorage.setItem(`smm_sin_iso_grid_v63_${cacheKey}`, JSON.stringify({
                  ts: tsProxy,
                  data: serializePressureGrid(restoredProxy)
                }));
              }
            } catch (_) {}
            return restoredProxy;
          }
        }
        proxyErrMsg = pJson?.error || `Worker HTTP ${pResp.status}`;
      } catch (eProxy) {
        proxyErrMsg = String(eProxy?.message || eProxy);
      }
      if (sourcePref === 'nomads') {
        throw new Error(proxyErrMsg || 'NOAA NOMADS indisponível no Worker');
      }
    } else if (sourcePref === 'nomads') {
      throw new Error('NOAA NOMADS requer sessão autenticada no Worker SMM');
    }

    // 2) Fallback direto leve: apenas pressure_msl no horário alvo
    const targetMs = Date.UTC(
      Number(targetDateIso.slice(0, 4)),
      Number(targetDateIso.slice(5, 7)) - 1,
      Number(targetDateIso.slice(8, 10)),
      Number(hourStr), 0, 0
    );
    const nowMs = Date.now();
    const isArchive = (nowMs - targetMs) > (4 * 86400000);
    const targetHourIso = `${targetDateIso}T${hourStr}:00`;

    const tryFetch = async (stepDeg, chunkSize, conc, pauseMs, hostUrl) => {
      const { lats, lons } = buildCoarseGridCoords(stepDeg);
      const pts = [];
      for (let i = 0; i < lats.length; i++) {
        for (let j = 0; j < lons.length; j++) pts.push([lats[i], lons[j]]);
      }
      const chunks = [];
      for (let i = 0; i < pts.length; i += chunkSize) chunks.push(pts.slice(i, i + chunkSize));
      const results = await fetchOpenMeteoPressureChunks(
        chunks,
        pts.length,
        (ch) => {
          const latP = ch.map(p => p[0]).join(',');
          const lonP = ch.map(p => p[1]).join(',');
          return isArchive
            ? `https://archive-api.open-meteo.com/v1/archive?latitude=${latP}&longitude=${lonP}&start_date=${targetDateIso}&end_date=${targetDateIso}&hourly=pressure_msl&timezone=GMT`
            : `${hostUrl}?latitude=${latP}&longitude=${lonP}&start_date=${targetDateIso}&end_date=${targetDateIso}&hourly=pressure_msl&models=gfs_seamless&timezone=GMT`;
        },
        conc,
        pauseMs
      );
      return { lats, lons, results, stepDeg };
    };

    const attempts = isArchive
      ? [
          { step: 4.5, chunk: 150, conc: 2, pause: 150, host: 'https://archive-api.open-meteo.com/v1/archive' },
          { step: 5.0, chunk: 130, conc: 1, pause: 250, host: 'https://archive-api.open-meteo.com/v1/archive' }
        ]
      : [
          { step: 4.5, chunk: 150, conc: 2, pause: 150, host: 'https://api.open-meteo.com/v1/forecast' },
          ...(targetMs <= nowMs + 86400000
            ? [
                { step: 4.5, chunk: 150, conc: 2, pause: 150, host: 'https://historical-forecast-api.open-meteo.com/v1/forecast' },
                { step: 5.0, chunk: 130, conc: 1, pause: 250, host: 'https://historical-forecast-api.open-meteo.com/v1/forecast' }
              ]
            : [{ step: 5.0, chunk: 130, conc: 1, pause: 250, host: 'https://api.open-meteo.com/v1/forecast' }])
        ];

    let gridRes = null;
    let lastErr = null;
    for (const att of attempts) {
      try {
        gridRes = await tryFetch(att.step, att.chunk, att.conc, att.pause, att.host);
        break;
      } catch (eAtt) {
        lastErr = eAtt;
      }
    }
    if (!gridRes) throw lastErr || new Error('Open-Meteo GFS indisponível');

    const { lats, lons, results, stepDeg } = gridRes;
    const tArr = results[0]?.hourly?.time || [];
    const idxT0 = tArr.indexOf(targetHourIso);
    if (idxT0 < 0) throw new Error(`Horário ${targetHourIso} não encontrado na grade GFS`);

    const nLat = lats.length, nLon = lons.length;
    const p0 = Array.from({ length: nLat }, () => new Float64Array(nLon));
    let validCount = 0;
    for (let r = 0; r < nLat; r++) {
      for (let c = 0; c < nLon; c++) {
        const v = results[r * nLon + c]?.hourly?.pressure_msl?.[idxT0];
        if (Number.isFinite(v)) {
          p0[r][c] = v;
          validCount++;
        } else {
          p0[r][c] = NaN;
        }
      }
    }
    if (!validCount) throw new Error('Grade sem valores de pressão válidos');

    const outData = {
      source: isArchive ? 'openmeteo_archive' : 'openmeteo',
      sourceLabel: isArchive ? 'Open-Meteo ERA5 (direto)' : 'Open-Meteo (direto)',
      isArchive,
      stepDeg,
      modelLabel: isArchive ? 'Open-Meteo • ERA5 Reanálise' : 'Open-Meteo • GFS Seamless',
      targetIso: targetHourIso,
      coarseLats: lats,
      coarseLons: lons,
      p0
    };
    const nowTs = Date.now();
    numGridCache.set(cacheKey, { ts: nowTs, data: outData });
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(`smm_sin_iso_grid_v63_${cacheKey}`, JSON.stringify({
          ts: nowTs,
          data: serializePressureGrid(outData)
        }));
      }
    } catch (_) {}
    return outData;
  }

  function catmullRomScalar(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }

  function interpolateBicubicTo1Deg(coarseLats, coarseLons, coarseMat) {
    if (!coarseMat) return null;
    const fineLats = [];
    for (let la = -70; la <= 20; la += 1) fineLats.push(la);
    const fineLons = [];
    for (let lo = -90; lo <= 0; lo += 1) fineLons.push(lo);
    const R = fineLats.length, C = fineLons.length;
    const out = Array.from({ length: R }, () => new Float64Array(C));

    if (
      coarseLats.length === 91
      && coarseLons.length === 91
      && Math.abs(coarseLats[0] + 70) < 1e-3
      && Math.abs(coarseLats[90] - 20) < 1e-3
      && Math.abs(coarseLons[0] + 90) < 1e-3
      && Math.abs(coarseLons[90]) < 1e-3
    ) {
      for (let r = 0; r < R; r++) {
        for (let c = 0; c < C; c++) {
          const v = coarseMat[r]?.[c];
          out[r][c] = Number.isFinite(v) ? v : 1013.25;
        }
      }
      return { lats: fineLats, lons: fineLons, data: out };
    }

    const findBracket = (arr, v) => {
      if (v <= arr[0]) return [0, 0];
      if (v >= arr[arr.length - 1]) return [arr.length - 1, 0];
      for (let i = 0; i < arr.length - 1; i++) {
        if (v >= arr[i] && v <= arr[i + 1]) return [i, (v - arr[i]) / (arr[i + 1] - arr[i])];
      }
      return [0, 0];
    };

    const getC = (r, c) => {
      const rr = clamp(r, 0, coarseLats.length - 1);
      const cc = clamp(c, 0, coarseLons.length - 1);
      const v = coarseMat[rr][cc];
      return Number.isFinite(v) ? v : 1013.25;
    };

    for (let r = 0; r < R; r++) {
      const [ri, rt] = findBracket(coarseLats, fineLats[r]);
      for (let c = 0; c < C; c++) {
        const [ci, ct] = findBracket(coarseLons, fineLons[c]);
        const colVals = [0, 0, 0, 0];
        for (let dr = -1; dr <= 2; dr++) {
          colVals[dr + 1] = catmullRomScalar(
            getC(ri + dr, ci - 1),
            getC(ri + dr, ci),
            getC(ri + dr, ci + 1),
            getC(ri + dr, ci + 2),
            ct
          );
        }
        out[r][c] = catmullRomScalar(colVals[0], colVals[1], colVals[2], colVals[3], rt);
      }
    }
    return { lats: fineLats, lons: fineLons, data: out };
  }

  function smoothFinePressure(fine, passes = 1) {
    if (!fine) return null;
    const R = fine.lats.length, C = fine.lons.length;
    let cur = fine.data.map(row => Float64Array.from(row));
    const genPasses = Math.max(0, passes);
    for (let pass = 0; pass < genPasses + 2; pass++) {
      const nxt = cur.map(row => Float64Array.from(row));
      const isAndesPass = pass >= genPasses;
      for (let r = 1; r < R - 1; r++) {
        const la = fine.lats[r];
        for (let c = 1; c < C - 1; c++) {
          const lo = fine.lons[c];
          const isAndes = la >= -50 && la <= -14 && lo >= -74 && lo <= -68.5;
          if (isAndesPass && !isAndes) continue;
          const vSmooth = (
            cur[r - 1][c - 1] + 2 * cur[r - 1][c] + cur[r - 1][c + 1]
            + 2 * cur[r][c - 1] + 4 * cur[r][c] + 2 * cur[r][c + 1]
            + cur[r + 1][c - 1] + 2 * cur[r + 1][c] + cur[r + 1][c + 1]
          ) / 16;
          nxt[r][c] = isAndesPass ? vSmooth : (0.65 * vSmooth + 0.35 * cur[r][c]);
        }
      }
      cur = nxt;
    }
    return { lats: fine.lats, lons: fine.lons, data: cur };
  }

  function chaikinSmooth(pts, closed = false) {
    if (!Array.isArray(pts) || pts.length < 3) return pts || [];
    const out = [];
    if (!closed) out.push([pts[0][0], pts[0][1]]);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      out.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    if (closed) {
      const a = pts[pts.length - 1], b = pts[0];
      out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      out.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    } else {
      out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
    }
    return out;
  }

  function decimateOpenForChaikin(pts, closed) {
    if (!Array.isArray(pts) || pts.length <= 6) return pts;
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      if (i % 2 === 0) out.push(pts[i]);
    }
    if (!closed || Math.hypot(out[out.length - 1][0] - pts[pts.length - 1][0], out[out.length - 1][1] - pts[pts.length - 1][1]) > 0.05) {
      out.push(pts[pts.length - 1]);
    }
    return out;
  }

  function extractRawIsobarPolylines(fine, stepHpa = 4) {
    const lats = fine.lats, lons = fine.lons, mat = fine.data;
    const R = lats.length, C = lons.length;
    let pMin = Infinity, pMax = -Infinity;
    for (let r = 0; r < R; r++) {
      for (let c = 0; c < C; c++) {
        const v = mat[r][c];
        if (v < pMin) pMin = v;
        if (v > pMax) pMax = v;
      }
    }
    const startLvl = Math.floor(pMin / stepHpa) * stepHpa;
    const endLvl = Math.ceil(pMax / stepHpa) * stepHpa;
    const allIsobars = [];

    const TABLE = {
      1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 6: [[0, 2]], 7: [[3, 2]],
      8: [[2, 3]], 9: [[2, 0]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]]
    };

    const edgeKey = (r, c, e) => {
      if (e === 0) return `H:${r}:${c}`;
      if (e === 1) return `V:${r}:${c + 1}`;
      if (e === 2) return `H:${r + 1}:${c}`;
      return `V:${r}:${c}`;
    };

    const edgeCoord = (r, c, e, level, adjMat) => {
      const v00 = adjMat[r][c], v10 = adjMat[r][c + 1], v11 = adjMat[r + 1][c + 1], v01 = adjMat[r + 1][c];
      const la0 = lats[r], la1 = lats[r + 1], lo0 = lons[c], lo1 = lons[c + 1];
      const interp = (va, vb) => Math.abs(vb - va) < 1e-7 ? 0.5 : clamp((level - va) / (vb - va), 0, 1);
      if (e === 0) { const t = interp(v00, v10); return [la0, lo0 + t * (lo1 - lo0)]; }
      if (e === 1) { const t = interp(v10, v11); return [la0 + t * (la1 - la0), lo1]; }
      if (e === 2) { const t = interp(v01, v11); return [la1, lo0 + t * (lo1 - lo0)]; }
      const t = interp(v00, v01);
      return [la0 + t * (la1 - la0), lo0];
    };

    for (let lvl = startLvl; lvl <= endLvl; lvl += stepHpa) {
      if (lvl < 936 || lvl > 1044) continue;
      const adjMat = Array.from({ length: R }, (_, r) => {
        const row = new Float64Array(C);
        for (let c = 0; c < C; c++) {
          const v = mat[r][c];
          row[c] = Math.abs(v - lvl) < 1e-4 ? (v >= lvl ? lvl + 1e-4 : lvl - 1e-4) : v;
        }
        return row;
      });

      const segs = [];
      for (let r = 0; r < R - 1; r++) {
        for (let c = 0; c < C - 1; c++) {
          const v0 = adjMat[r][c], v1 = adjMat[r][c + 1], v2 = adjMat[r + 1][c + 1], v3 = adjMat[r + 1][c];
          const mask = (v0 >= lvl ? 1 : 0) | (v1 >= lvl ? 2 : 0) | (v2 >= lvl ? 4 : 0) | (v3 >= lvl ? 8 : 0);
          if (mask === 0 || mask === 15) continue;
          let pairs = TABLE[mask];
          if (mask === 5) {
            const avg = (v0 + v1 + v2 + v3) / 4;
            pairs = avg >= lvl ? [[3, 0], [1, 2]] : [[0, 1], [2, 3]];
          } else if (mask === 10) {
            const avg = (v0 + v1 + v2 + v3) / 4;
            pairs = avg >= lvl ? [[0, 1], [2, 3]] : [[3, 0], [1, 2]];
          }
          if (!pairs) continue;
          for (const [eA, eB] of pairs) {
            segs.push({
              ka: edgeKey(r, c, eA),
              kb: edgeKey(r, c, eB),
              pa: edgeCoord(r, c, eA, lvl, adjMat),
              pb: edgeCoord(r, c, eB, lvl, adjMat)
            });
          }
        }
      }
      if (!segs.length) continue;

      const adj = new Map();
      const used = new Uint8Array(segs.length);
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (!adj.has(s.ka)) adj.set(s.ka, []);
        if (!adj.has(s.kb)) adj.set(s.kb, []);
        adj.get(s.ka).push({ i, end: 0 });
        adj.get(s.kb).push({ i, end: 1 });
      }

      for (let i = 0; i < segs.length; i++) {
        if (used[i]) continue;
        used[i] = 1;
        const pts = [segs[i].pa, segs[i].pb];
        let headKey = segs[i].ka;
        let tailKey = segs[i].kb;

        while (true) {
          if (tailKey === headKey && pts.length >= 4) break;
          const next = (adj.get(tailKey) || []).find(n => !used[n.i]);
          if (!next) break;
          used[next.i] = 1;
          const ns = segs[next.i];
          if (next.end === 0) { pts.push(ns.pb); tailKey = ns.kb; }
          else { pts.push(ns.pa); tailKey = ns.ka; }
        }
        while (headKey !== tailKey) {
          const prev = (adj.get(headKey) || []).find(n => !used[n.i]);
          if (!prev) break;
          used[prev.i] = 1;
          const ps = segs[prev.i];
          if (prev.end === 0) { pts.unshift(ps.pb); headKey = ps.kb; }
          else { pts.unshift(ps.pa); headKey = ps.ka; }
        }

        const isLoop = headKey === tailKey || (pts.length >= 6 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.08);
        if (isLoop && pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.05) {
          pts.pop();
        }
        if (pts.length < 4) continue;
        if (isLoop) {
          let laLo = Infinity, laHi = -Infinity, loLo = Infinity, loHi = -Infinity;
          for (const [la, lo] of pts) {
            if (la < laLo) laLo = la; if (la > laHi) laHi = la;
            if (lo < loLo) loLo = lo; if (lo > loHi) loHi = lo;
          }
          if (pts.length < 5 && Math.max(laHi - laLo, loHi - loLo) < 1.1) continue;
        }
        allIsobars.push({ pressure: lvl, closed: isLoop, coords: pts });
      }
    }
    return allIsobars;
  }

  function applyPhysicalEquatorialTroughModulation(fine, zcitLatRef = 2.0) {
    if (!fine) return fine;
    const R = fine.lats.length, C = fine.lons.length;
    const modData = fine.data.map(row => Float64Array.from(row));
    const modFine = { lats: fine.lats, lons: fine.lons, data: modData };

    const hasLongEquatorialCrossing = (isos) => {
      for (const iso of isos) {
        if (iso.pressure < 1008 || iso.pressure > 1020) continue;
        let minLa = Infinity, maxLa = -Infinity, maxLon = -Infinity;
        for (const [la, lo] of iso.coords) {
          if (la < minLa) minLa = la;
          if (la > maxLa) maxLa = la;
          if (lo > maxLon) maxLon = lo;
        }
        if (maxLa > 6.5 && minLa < -6.5 && (maxLa - minLa) > 14 && maxLon > -78) return true;
      }
      return false;
    };

    const sigma = 2.8;
    for (let iter = 0; iter < 7; iter++) {
      const testIso = extractRawIsobarPolylines(modFine, 4);
      if (!hasLongEquatorialCrossing(testIso)) break;
      for (let r = 0; r < R; r++) {
        const la = fine.lats[r];
        if (la < -6.5 || la > 11.5) continue;
        for (let c = 0; c < C; c++) {
          const lo = fine.lons[c];
          if (lo < -82 || lo > 0) continue;
          const p = modData[r][c];
          if (p < 1011.0 || p > 1017.0) continue;
          const latCenter = lo >= -55 ? zcitLatRef : (2.5 + (zcitLatRef - 2.5) * ((lo + 82) / 27));
          const wLat = Math.exp(-0.5 * ((la - latCenter) / sigma) ** 2);
          const taperWest = lo < -70 ? clamp((lo + 82) / 12, 0.35, 1) : 1;
          modData[r][c] = p - 0.55 * wLat * taperWest;
        }
      }
    }
    return modFine;
  }

  function computeIsobarsMarchingSquares(fine, stepHpa = 4, zcitLatRef = 2.0) {
    const cleanField = applyPhysicalEquatorialTroughModulation(fine, zcitLatRef);
    const rawIsobars = extractRawIsobarPolylines(cleanField, stepHpa);
    const out = [];
    for (const iso of rawIsobars) {
      let pts = decimateOpenForChaikin(iso.coords, iso.closed);
      pts = chaikinSmooth(pts, iso.closed);
      pts = chaikinSmooth(pts, iso.closed);
      if (!iso.closed && pts.length >= 2) {
        pts[0] = [iso.coords[0][0], iso.coords[0][1]];
        pts[pts.length - 1] = [iso.coords[iso.coords.length - 1][0], iso.coords[iso.coords.length - 1][1]];
      }
      out.push({
        pressure: iso.pressure,
        closed: iso.closed,
        coords: pts.map(p => [Number(p[0].toFixed(2)), Number(p[1].toFixed(2))])
      });
    }
    return out;
  }

  function clipSegmentInsideBoxPx(ax, ay, bx, by, box) {
    const dx = bx - ax;
    const dy = by - ay;
    let t0 = 0;
    let t1 = 1;
    const checks = [
      [-dx, ax - box.x0],
      [dx, box.x1 - ax],
      [-dy, ay - box.y0],
      [dy, box.y1 - ay]
    ];
    for (const [p, q] of checks) {
      if (Math.abs(p) < 1e-9) {
        if (q < 0) return null;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return null;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return null;
          if (r < t1) t1 = r;
        }
      }
    }
    return t0 <= t1 + 1e-9 ? [clamp(t0, 0, 1), clamp(t1, 0, 1)] : null;
  }

  function splitIsobarAroundLabels(coords, closed, labelPxList, txtLen = 4) {
    if (!Array.isArray(coords) || coords.length < 2) return [];
    const rawPx = coords.map(([la, lo]) => latLonToPx(la, lo));
    if (!Array.isArray(labelPxList) || labelPxList.length === 0) {
      return [coords.map(([la, lo]) => [Number(la.toFixed(3)), Number(lo.toFixed(3))])];
    }

    const halfW = txtLen >= 4 ? 34 : 27;
    const halfH = 16;
    const boxes = labelPxList.map(([lx, ly]) => ({
      x0: lx - halfW,
      x1: lx + halfW,
      y0: ly - halfH,
      y1: ly + halfH,
      cx: lx,
      cy: ly
    }));

    let workPts = rawPx;
    if (closed && rawPx.length >= 3) {
      const basePts = Math.hypot(rawPx[0][0] - rawPx[rawPx.length - 1][0], rawPx[0][1] - rawPx[rawPx.length - 1][1]) < 0.25
        ? rawPx.slice(0, -1)
        : rawPx.slice();
      let kFar = 0;
      let maxMinDist = -1;
      for (let i = 0; i < basePts.length; i++) {
        let minD = Infinity;
        for (const b of boxes) {
          const d = Math.hypot(basePts[i][0] - b.cx, basePts[i][1] - b.cy);
          if (d < minD) minD = d;
        }
        if (minD > maxMinDist) {
          maxMinDist = minD;
          kFar = i;
        }
      }
      workPts = [...basePts.slice(kFar), ...basePts.slice(0, kFar + 1)];
    }

    const runsPx = [];
    let currentRun = null;
    for (let i = 0; i < workPts.length - 1; i++) {
      const [ax, ay] = workPts[i];
      const [bx, by] = workPts[i + 1];
      if (Math.hypot(bx - ax, by - ay) < 1e-6) continue;

      const blocked = [];
      for (const box of boxes) {
        const hit = clipSegmentInsideBoxPx(ax, ay, bx, by, box);
        if (hit && hit[1] - hit[0] > 1e-5) blocked.push(hit);
      }
      blocked.sort((u, v) => u[0] - v[0]);

      const merged = [];
      for (const [b0, b1] of blocked) {
        if (!merged.length || b0 > merged[merged.length - 1][1] + 1e-5) {
          merged.push([b0, b1]);
        } else {
          merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], b1);
        }
      }

      const free = [];
      let cur = 0;
      for (const [b0, b1] of merged) {
        if (b0 > cur + 1e-5) free.push([cur, b0]);
        cur = Math.max(cur, b1);
      }
      if (1 > cur + 1e-5) free.push([cur, 1]);

      for (const [u0, u1] of free) {
        const sx = ax + u0 * (bx - ax);
        const sy = ay + u0 * (by - ay);
        const ex = ax + u1 * (bx - ax);
        const ey = ay + u1 * (by - ay);
        if (currentRun) {
          const last = currentRun[currentRun.length - 1];
          if (Math.hypot(last[0] - sx, last[1] - sy) < 0.75) {
            if (Math.hypot(last[0] - ex, last[1] - ey) > 1e-4) currentRun.push([ex, ey]);
          } else {
            if (currentRun.length >= 2) runsPx.push(currentRun);
            currentRun = [[sx, sy], [ex, ey]];
          }
        } else {
          currentRun = [[sx, sy], [ex, ey]];
        }
      }
    }
    if (currentRun && currentRun.length >= 2) runsPx.push(currentRun);

    if (closed && runsPx.length >= 2) {
      const firstRun = runsPx[0];
      const lastRun = runsPx[runsPx.length - 1];
      const firstPt = firstRun[0];
      const lastPt = lastRun[lastRun.length - 1];
      if (Math.hypot(lastPt[0] - firstPt[0], lastPt[1] - firstPt[1]) < 1.5) {
        runsPx[0] = [...lastRun, ...firstRun.slice(1)];
        runsPx.pop();
      }
    }

    const outCoords = [];
    for (const run of runsPx) {
      let pxLen = 0;
      for (let i = 1; i < run.length; i++) {
        pxLen += Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]);
      }
      if (run.length < 2 || pxLen < 10) continue;
      outCoords.push(run.map(([x, y]) => {
        const [la, lo] = pxToLatLon(x, y);
        return [Number(la.toFixed(3)), Number(lo.toFixed(3))];
      }));
    }
    return outCoords;
  }

  function detectIsobarBorderEdge(ptLatLon) {
    if (!Array.isArray(ptLatLon)) return null;
    const [la, lo] = ptLatLon;
    const tol = 0.9;
    const cands = [
      { edge: 'W', d: Math.abs(lo - DOMAIN.lonMin) },
      { edge: 'E', d: Math.abs(DOMAIN.lonMax - lo) },
      { edge: 'N', d: Math.abs(DOMAIN.latMax - la) },
      { edge: 'S', d: Math.abs(la - DOMAIN.latMin) }
    ].filter(c => c.d <= tol).sort((a, b) => a.d - b.d);
    return cands.length ? cands[0].edge : null;
  }

  function buildAutoIsobarPgenObjects(isobars) {
    const objs = [];
    const placedLabelsPx = [];
    let grpSeq = 1;

    const reqXMin = PLOT.x0 + 72; // Evita rótulos de latitude (-65..15) à esquerda
    const reqXMax = PLOT.x1 - 44;
    const reqYMin = PLOT.y0 + 24;
    const reqYMax = PLOT.y1 - 42; // Evita rótulos de longitude (-85..-5) embaixo

    const canUseLabelPx = (lx, ly, isoLocalPlaced, txtLen) => {
      if (lx < reqXMin || lx > reqXMax || ly < reqYMin || ly > reqYMax) return false;
      if (isoLocalPlaced.some(p => Math.hypot(p.lx - lx, p.ly - ly) < 120)) return false;
      const minDx = txtLen >= 4 ? 58 : 50;
      if (placedLabelsPx.some(([ox, oy]) => Math.abs(ox - lx) < minDx && Math.abs(oy - ly) < 24)) return false;
      return true;
    };

    for (const iso of (Array.isArray(isobars) ? isobars : [])) {
      if (!Array.isArray(iso?.coords) || iso.coords.length < 2) continue;
      const grpnum = grpSeq++;
      const pxPts = iso.coords.map(([la, lo]) => latLonToPx(la, lo));
      const cumArc = [0];
      for (let i = 1; i < pxPts.length; i++) {
        cumArc.push(cumArc[i - 1] + Math.hypot(pxPts[i][0] - pxPts[i - 1][0], pxPts[i][1] - pxPts[i - 1][1]));
      }
      const totalLen = cumArc[cumArc.length - 1];

      const sampleAtArc = (sTarget) => {
        const s = clamp(sTarget, 0, totalLen);
        let idx = 1;
        while (idx < cumArc.length - 1 && cumArc[idx] < s) idx++;
        const a0 = cumArc[idx - 1];
        const a1 = cumArc[idx];
        const span = (a1 - a0) || 1;
        const t = clamp((s - a0) / span, 0, 1);
        const lx = pxPts[idx - 1][0] + t * (pxPts[idx][0] - pxPts[idx - 1][0]);
        const ly = pxPts[idx - 1][1] + t * (pxPts[idx][1] - pxPts[idx - 1][1]);
        const [lat, lon] = pxToLatLon(lx, ly);
        return { lx, ly, lat, lon };
      };

      const isoLocalPlaced = [];
      const txtStr = iso.pressure != null ? String(Math.round(Number(iso.pressure))) : '';
      const txtLen = txtStr.length;

      if (txtStr && totalLen >= 42) {
        const tryArcCandidate = (sAbs) => {
          const p = sampleAtArc(sAbs);
          if (!canUseLabelPx(p.lx, p.ly, isoLocalPlaced, txtLen)) return false;
          isoLocalPlaced.push(p);
          placedLabelsPx.push([p.lx, p.ly]);
          return true;
        };

        if (!iso.closed) {
          const edgeA = detectIsobarBorderEdge(iso.coords[0]);
          const edgeB = detectIsobarBorderEdge(iso.coords[iso.coords.length - 1]);

          const findBorderBaseArc = (fromStart, edge, maxDist) => {
            const matchesBand = (p) => {
              if (edge === 'W') return p.lx >= PLOT.x0 + 74;
              if (edge === 'E') return p.lx <= PLOT.x1 - 74;
              if (edge === 'N') return p.ly >= PLOT.y0 + 46;
              if (edge === 'S') return p.ly <= PLOT.y1 - 52;
              return true;
            };
            const lim = Math.min(185, maxDist);
            for (let d = 24; d <= lim; d += 8) {
              const sAbs = fromStart ? d : (totalLen - d);
              const p = sampleAtArc(sAbs);
              if (matchesBand(p) && p.lx >= reqXMin && p.lx <= reqXMax && p.ly >= reqYMin && p.ly <= reqYMax) {
                return d;
              }
            }
            return Math.min(74, maxDist * 0.6);
          };

          const tryBorderEnd = (fromStart, edge, maxDist) => {
            const baseD = findBorderBaseArc(fromStart, edge, maxDist);
            const offsets = [0, 26, -16, 52, 78, -28, 104, 130];
            for (const off of offsets) {
              const d = clamp(baseD + off, 20, maxDist);
              const sAbs = fromStart ? d : (totalLen - d);
              if (tryArcCandidate(sAbs)) return true;
            }
            return false;
          };

          if (edgeA && edgeB) {
            if (totalLen < 160) {
              for (const frac of [0.5, 0.35, 0.65]) {
                if (tryArcCandidate(totalLen * frac)) break;
              }
            } else {
              const halfMax = totalLen * 0.46;
              tryBorderEnd(true, edgeA, halfMax);
              tryBorderEnd(false, edgeB, halfMax);
            }
          } else if (edgeA || edgeB) {
            tryBorderEnd(Boolean(edgeA), edgeA || edgeB, Math.max(24, totalLen - 22));
          } else if (totalLen >= 85) {
            for (const frac of [0.5, 0.35, 0.65, 0.25, 0.75]) {
              if (tryArcCandidate(totalLen * frac)) break;
            }
          }
        } else if (totalLen >= 95) {
          let topIdx = 0, botIdx = 0, eastIdx = 0, westIdx = 0;
          for (let i = 1; i < iso.coords.length; i++) {
            if (iso.coords[i][0] > iso.coords[topIdx][0]) topIdx = i;
            if (iso.coords[i][0] < iso.coords[botIdx][0]) botIdx = i;
            if (iso.coords[i][1] > iso.coords[eastIdx][1]) eastIdx = i;
            if (iso.coords[i][1] < iso.coords[westIdx][1]) westIdx = i;
          }
          const candIndices = [topIdx, botIdx, eastIdx, westIdx];
          for (let k = 0; k < 8; k++) {
            candIndices.push(Math.floor((k * iso.coords.length) / 8));
          }
          for (const idx of candIndices) {
            const [cLa, cLo] = iso.coords[idx];
            const [lx, ly] = latLonToPx(cLa, cLo);
            if (canUseLabelPx(lx, ly, isoLocalPlaced, txtLen)) {
              isoLocalPlaced.push({ lx, ly, lat: cLa, lon: cLo });
              placedLabelsPx.push([lx, ly]);
              break;
            }
          }
        }
      }

      const cutCoordsList = isoLocalPlaced.length > 0
        ? splitIsobarAroundLabels(iso.coords, Boolean(iso.closed), isoLocalPlaced.map(p => [p.lx, p.ly]), txtLen)
        : [iso.coords];
      const finalSegments = cutCoordsList.length > 0 ? cutCoordsList : [iso.coords];
      const remainClosed = Boolean(iso.closed && isoLocalPlaced.length === 0 && cutCoordsList.length <= 1);

      finalSegments.forEach((segCoords, segIdx) => {
        objs.push({
          id: `auto_iso_line_${grpnum}_${segIdx + 1}`,
          kind: 'line',
          vg_type: 1,
          vg_class: 3,
          lintyp: 1,
          lthw: 1,
          width: 1,
          lwhw: 2,
          maj_col: 31,
          min_col: 31,
          closed: remainClosed && segIdx === 0,
          filled: false,
          smooth: 0,
          grptyp: 8,
          grpnum,
          isAutoIsobar: true,
          coords: segCoords
        });
      });

      const offX = txtLen >= 4 ? -3 : -2;
      isoLocalPlaced.forEach((p, lIdx) => {
        objs.push({
          id: `auto_iso_txt_${grpnum}_${lIdx + 1}`,
          kind: 'text',
          vg_type: 21,
          vg_class: 5,
          text: txtStr,
          lat: Number(p.lat.toFixed(3)),
          lon: Number(p.lon.toFixed(3)),
          itxfn: 21,
          sztext: 1.00,
          sptxtyp: 0,
          ithw: 2,
          iwidth: 1,
          ialign: -1,
          offset_x: offX,
          offset_y: 0,
          rotn: 0,
          maj_col: 31,
          min_col: 31,
          txtcol: 31,
          linecol: 31,
          filcol: 31,
          grptyp: 8,
          grpnum,
          isAutoIsobar: true
        });
      });
    }
    return objs;
  }

  async function fetchGfsLatestRunMetaV60(forceRefresh = false) {
    if (!forceRefresh && gfsMetaCache.data && (Date.now() - gfsMetaCache.ts) < GFS_META_CACHE_TTL_MS) {
      return gfsMetaCache.data;
    }
    try {
      const resp = await fetchComTimeoutReal('https://api.open-meteo.com/data/ncep_gfs025/static/meta.json', { method: 'GET' }, 5000);
      if (!resp.ok) return null;
      const j = await resp.json().catch(() => null);
      const initSec = Number(j?.last_run_initialisation_time);
      if (!Number.isFinite(initSec) || initSec <= 0) return null;
      const lastRunInitMs = initSec * 1000;
      const availSec = Number(j?.last_run_availability_time);
      const lastRunAvailMs = Number.isFinite(availSec) && availSec > 0 ? availSec * 1000 : 0;
      const d = new Date(lastRunInitMs);
      const meta = {
        lastRunInitMs,
        lastRunAvailMs,
        runDate: `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`,
        runHour: pad2(d.getUTCHours()),
        labelShort: `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)} ${pad2(d.getUTCHours())}Z`
      };
      gfsMetaCache = { ts: Date.now(), data: meta };
      return meta;
    } catch (_) {
      return null;
    }
  }

  function evaluateGfsRunAlignmentV60(runInfo, meta, gridMeta = null) {
    const ri = runInfo || getPp12218dRunInfo(sinState.targetDate, sinState.targetHour);
    const expectedRunMs = Date.UTC(
      Number(ri.runDate.slice(0, 4)),
      Number(ri.runDate.slice(5, 7)) - 1,
      Number(ri.runDate.slice(8, 10)),
      Number(ri.runHour), 0, 0
    );
    const targetMs = slotToUtcMs(ri.targetDate, ri.targetHour);
    const expShort = `${ri.runDate.slice(8, 10)}/${ri.runDate.slice(5, 7)} ${ri.runHour}Z`;

    if (gridMeta && gridMeta.source) {
      const srcTag = gridMeta.source === 'nomads'
        ? 'NOMADS'
        : (gridMeta.source === 'openmeteo_archive' ? 'Open-Meteo ERA5' : 'Open-Meteo');
      const srcFull = gridMeta.sourceLabel || srcTag;
      const fbNote = gridMeta.fallbackReason ? ' (fallback NOMADS)' : '';

      if (gridMeta.source === 'openmeteo_archive') {
        return {
          status: 'superseded',
          expectedShort: expShort,
          actualShort: null,
          actualLead: null,
          source: gridMeta.source,
          badgeText: '🌐 Open-Meteo ERA5 (Arquivo)',
          detailText: `Open-Meteo ERA5 (reanálise histórica)${fbNote}`
        };
      }

      let actualInitMs = Number.isFinite(gridMeta.runInitMs) ? gridMeta.runInitMs : NaN;
      if (!Number.isFinite(actualInitMs) && gridMeta.runDate && gridMeta.runHour) {
        actualInitMs = Date.UTC(
          Number(gridMeta.runDate.slice(0, 4)),
          Number(gridMeta.runDate.slice(5, 7)) - 1,
          Number(gridMeta.runDate.slice(8, 10)),
          Number(gridMeta.runHour), 0, 0
        );
      }
      if (!Number.isFinite(actualInitMs) && Number.isFinite(meta?.lastRunInitMs)) {
        actualInitMs = meta.lastRunInitMs;
      }

      let actualShort = (gridMeta.runDate && gridMeta.runHour)
        ? `${gridMeta.runDate.slice(8, 10)}/${gridMeta.runDate.slice(5, 7)} ${gridMeta.runHour}Z`
        : null;
      if (!actualShort && Number.isFinite(actualInitMs)) {
        const actD = new Date(actualInitMs);
        actualShort = `${pad2(actD.getUTCDate())}/${pad2(actD.getUTCMonth() + 1)} ${pad2(actD.getUTCHours())}Z`;
      }

      let leadTag = gridMeta.lead || null;
      if (!leadTag && Number.isFinite(actualInitMs)) {
        const leadH = Math.round((targetMs - actualInitMs) / 3600000);
        leadTag = leadH >= 0 ? `f${String(leadH).padStart(3, '0')}` : 'análise';
      }

      if (actualShort && leadTag) {
        const isExact = gridMeta.isOfficialPp12218d === true || (Number.isFinite(actualInitMs) && Math.abs(actualInitMs - expectedRunMs) < 60000);
        if (isExact) {
          return {
            status: 'exact',
            expectedShort: expShort,
            actualShort,
            actualLead: leadTag,
            source: gridMeta.source,
            badgeText: `✅ ${srcTag} • GFS ${actualShort} (${leadTag})`,
            detailText: `${srcFull} • Rodada oficial PP 12-218-D: GFS ${actualShort} (${leadTag}) → Carta ${ri.targetHour}Z${fbNote}`
          };
        }
        if (Number.isFinite(actualInitMs) && actualInitMs < expectedRunMs) {
          return {
            status: 'pending',
            expectedShort: expShort,
            actualShort,
            actualLead: leadTag,
            source: gridMeta.source,
            badgeText: `⏳ ${srcTag} Prévia • GFS ${actualShort} (${leadTag}) • ag. ${expShort}`,
            detailText: `⏳ ${srcFull} usando prévia GFS ${actualShort} (${leadTag}) — rodada oficial ${expShort} (f006) ainda não publicada${fbNote}`
          };
        }
        if (Number.isFinite(actualInitMs) && targetMs <= actualInitMs) {
          return {
            status: 'superseded',
            expectedShort: expShort,
            actualShort,
            actualLead: leadTag,
            source: gridMeta.source,
            badgeText: `ℹ️ ${srcTag} • GFS ${actualShort} (${leadTag}) • PP: ${expShort}`,
            detailText: `ℹ️ ${srcFull} em carta passada — GFS ${actualShort} (${leadTag}); PP 12-218-D prevê ${expShort} (f006)${fbNote}`
          };
        }
        return {
          status: 'newer',
          expectedShort: expShort,
          actualShort,
          actualLead: leadTag,
          source: gridMeta.source,
          badgeText: `ℹ️ ${srcTag} • GFS ${actualShort} (${leadTag}) • PP: ${expShort}`,
          detailText: `ℹ️ ${srcFull} usando GFS ${actualShort} (${leadTag}); PP 12-218-D prevê ${expShort} (f006)${fbNote}`
        };
      }

      return {
        status: 'info',
        expectedShort: expShort,
        actualShort: null,
        actualLead: null,
        source: gridMeta.source,
        badgeText: `🌐 ${srcTag} • PP: ${expShort}`,
        detailText: `${srcFull} • Rodada prevista PP 12-218-D: GFS ${expShort} (f006)${fbNote}`
      };
    }

    if (!meta || !Number.isFinite(meta.lastRunInitMs)) {
      return {
        status: 'unknown',
        expectedShort: expShort,
        actualShort: null,
        actualLead: null,
        badgeText: `PP 12-218-D: GFS ${expShort} (f006)`,
        detailText: `Rodada prevista PP 12-218-D: GFS ${expShort} (f006) → Carta ${ri.targetHour}Z`
      };
    }

    const actualInitMs = meta.lastRunInitMs;
    const actD = new Date(actualInitMs);
    const actualShort = `${pad2(actD.getUTCDate())}/${pad2(actD.getUTCMonth() + 1)} ${pad2(actD.getUTCHours())}Z`;
    const leadH = Math.round((targetMs - actualInitMs) / 3600000);
    const leadTag = leadH >= 0 ? `f${String(leadH).padStart(3, '0')}` : 'análise';

    if (Math.abs(actualInitMs - expectedRunMs) < 60000) {
      return {
        status: 'exact',
        expectedShort: expShort,
        actualShort,
        actualLead: leadTag,
        badgeText: `✅ Oficial GFS ${actualShort} (f006)`,
        detailText: `Rodada oficial PP 12-218-D ativa: GFS ${actualShort} (f006) → Carta ${ri.targetHour}Z`
      };
    }

    if (actualInitMs < expectedRunMs) {
      return {
        status: 'pending',
        expectedShort: expShort,
        actualShort,
        actualLead: leadTag,
        badgeText: `⏳ Aguardando ${expShort} • Prévia ${actualShort} (${leadTag})`,
        detailText: `⏳ Rodada ${expShort} ainda não liberada — prévia com GFS ${actualShort} (${leadTag}); clique em Recarregar quando sair a ${ri.runHour}Z`
      };
    }

    if (targetMs <= actualInitMs) {
      return {
        status: 'superseded',
        expectedShort: expShort,
        actualShort,
        actualLead: leadTag,
        badgeText: `ℹ️ Carta passada • GFS ${actualShort} (PP: ${expShort})`,
        detailText: `ℹ️ Carta de ciclo anterior (PP 12-218-D usou ${expShort} f006); grade GFS atualizada até ${actualShort}`
      };
    }

    return {
      status: 'newer',
      expectedShort: expShort,
      actualShort,
      actualLead: leadTag,
      badgeText: `ℹ️ GFS já em ${actualShort} (${leadTag}) • PP: ${expShort}`,
      detailText: `ℹ️ PP 12-218-D prevê ${expShort} (f006); grade carregada com GFS mais recente ${actualShort} (${leadTag})`
    };
  }

  async function carregarIsobarasGfsV60(forceRefresh = false) {
    const reqSeq = ++isoReqSeq;
    sinState.loadingIsobars = true;
    const runInfo = getPp12218dRunInfo(sinState.targetDate, sinState.targetHour);
    sinState.lastRunInfo = runInfo;
    sinState.lastGridMeta = null;
    sinState.lastRunAlignment = evaluateGfsRunAlignmentV60(runInfo, sinState.lastGfsMeta, null);
    atualizarFaixaCicloDomV60();
    sinState.statusText = `⏳ Preenchendo isóbaras GFS (${runInfo.label})...`;
    atualizarStatusDomV59();

    const metaPromise = fetchGfsLatestRunMetaV60(forceRefresh).catch(() => null);
    try {
      const [grid, meta] = await Promise.all([
        fetchGradePressaoGfsV60(runInfo.targetDate, runInfo.targetHour, forceRefresh, sinState.gridSourcePref),
        metaPromise
      ]);
      if (reqSeq !== isoReqSeq) return;
      if (meta) sinState.lastGfsMeta = meta;
      sinState.lastGridMeta = {
        source: grid.source || null,
        sourceLabel: grid.sourceLabel || null,
        runDate: grid.runDate || null,
        runHour: grid.runHour || null,
        runInitMs: grid.runInitMs ?? null,
        lead: grid.lead || null,
        isOfficialPp12218d: grid.isOfficialPp12218d ?? null,
        modelLabel: grid.modelLabel || null,
        fallbackReason: grid.fallbackReason || null
      };
      sinState.lastRunAlignment = evaluateGfsRunAlignmentV60(runInfo, sinState.lastGfsMeta, sinState.lastGridMeta);

      const fine = smoothFinePressure(interpolateBicubicTo1Deg(grid.coarseLats, grid.coarseLons, grid.p0), 1);
      const isobars = computeIsobarsMarchingSquares(fine, 4, 2.0);
      const isoObjs = buildAutoIsobarPgenObjects(isobars);
      if (sinState.pgenCtrl) {
        if (typeof sinState.pgenCtrl.setTargetLabel === 'function') sinState.pgenCtrl.setTargetLabel(getTargetLabel());
        sinState.pgenCtrl.setAutoIsobars(isoObjs);
        refreshBoardThumbnail();
        atualizarThumbsDom();
        applyCrossfadeToDom();
      }
      atualizarFaixaCicloDomV60();
      atualizarStatusIntegradoV60(isobars.length);
    } catch (err) {
      if (reqSeq !== isoReqSeq) return;
      sinState.lastGridMeta = null;
      const meta = await metaPromise.catch(() => null);
      if (reqSeq !== isoReqSeq) return;
      if (meta) sinState.lastGfsMeta = meta;
      sinState.lastRunAlignment = evaluateGfsRunAlignmentV60(runInfo, sinState.lastGfsMeta, null);
      atualizarFaixaCicloDomV60();
      sinState.statusText = `⚠️ Falha ao preencher isóbaras GFS (${runInfo.label}): ${err?.message || err}`;
      atualizarStatusDomV59();
    } finally {
      if (reqSeq === isoReqSeq) {
        sinState.loadingIsobars = false;
      }
    }
  }

  function atualizarStatusIntegradoV60(isoCountOpt) {
    const runInfo = sinState.lastRunInfo || getPp12218dRunInfo(sinState.targetDate, sinState.targetHour);
    const align = sinState.lastRunAlignment || evaluateGfsRunAlignmentV60(runInfo, sinState.lastGfsMeta, sinState.lastGridMeta);
    const isoLines = Number.isFinite(isoCountOpt)
      ? isoCountOpt
      : (sinState.pgenCtrl ? sinState.pgenCtrl.getObjects().filter(o => o.isAutoIsobar && o.kind === 'line').length : 0);
    const prevTxt = sinState.frames.length
      ? `${sinState.frames.length} carta(s) anteriores`
      : 'Sem cartas anteriores R2';
    const lockTxt = sinState.lockIsobars ? 'Trava de isóbaras ativa 🔒' : 'Isóbaras destravadas 🔓';
    const runTxt = align?.detailText || runInfo.label;
    sinState.statusText = isoLines > 0
      ? `✅ ${isoLines} isóbaras GFS preenchidas (${runTxt}) • ${prevTxt} • ${lockTxt}.`
      : `ℹ️ ${prevTxt} carregadas (${runTxt}) • ${lockTxt}.`;
    atualizarStatusDomV59();
  }

  // --------------------------------------------------------------------------
  // 3. FONTES EXTERNAS VIA WORKER (/proxy/synoptic-ref) + COLAR PRINT
  // --------------------------------------------------------------------------
  function getActiveFramRun() {
    return sinState.targetHour === '00' ? '00' : '12';
  }

  function getLatestTafbUsaSrc() {
    return sinState.targetHour === '00' ? 'noaa_tafb_usa_18z' : 'noaa_tafb_usa_06z';
  }

  function sincronizarSrcFontesDinamicasV59() {
    const run = getActiveFramRun();
    const lead = ['000', '006', '012', '018', '024'].includes(sinState.framLead) ? sinState.framLead : '012';
    sinState.framLead = lead;
    if (sinState.extRefs.wpc_fram_analise) {
      const nSrc = `wpc_fram_${run}_000`;
      if (sinState.extRefs.wpc_fram_analise.src !== nSrc) {
        sinState.extRefs.wpc_fram_analise.src = nSrc;
        sinState.extRefs.wpc_fram_analise.status = 'idle';
      }
      sinState.extRefs.wpc_fram_analise.label = `NOAA WPC FRAM ${run}Z — Análise (f000)`;
      sinState.extRefs.wpc_fram_analise.externalUrl = `https://www.wpc.ncep.noaa.gov/international/wng/${run}/front_tsa.html`;
    }
    if (sinState.extRefs.wpc_fram_prog) {
      const nSrc = `wpc_fram_${run}_${lead}`;
      if (sinState.extRefs.wpc_fram_prog.src !== nSrc) {
        sinState.extRefs.wpc_fram_prog.src = nSrc;
        sinState.extRefs.wpc_fram_prog.status = 'idle';
      }
      sinState.extRefs.wpc_fram_prog.label = `NOAA WPC FRAM ${run}Z — Prognóstico (f${lead})`;
      sinState.extRefs.wpc_fram_prog.externalUrl = `https://www.wpc.ncep.noaa.gov/international/wng/${run}/front_tsa.html`;
    }
    if (sinState.extRefs.noaa_tafb_usa) {
      const nSrc = getLatestTafbUsaSrc();
      if (sinState.extRefs.noaa_tafb_usa.src !== nSrc) {
        sinState.extRefs.noaa_tafb_usa.src = nSrc;
        sinState.extRefs.noaa_tafb_usa.status = 'idle';
      }
    }
  }

  async function fetchSingleExtRefV59(ref, ctx, timeoutMs = 15000) {
    if (!ref || !ctx?.workerBase || !ctx?.token) return;
    ref.status = 'loading';
    try {
      let resp = await fetchComTimeoutReal(`${ctx.workerBase}/proxy/synoptic-ref?src=${encodeURIComponent(ref.src)}`, {
        headers: { Authorization: `Bearer ${ctx.token}` }
      }, timeoutMs);
      if (!resp.ok && ref.id === 'noaa_tafb_usa' && ref.src !== 'noaa_tafb_usa') {
        resp = await fetchComTimeoutReal(`${ctx.workerBase}/proxy/synoptic-ref?src=noaa_tafb_usa`, {
          headers: { Authorization: `Bearer ${ctx.token}` }
        }, timeoutMs);
      }
      if (!resp.ok) {
        ref.status = `HTTP ${resp.status}`;
        return;
      }
      const blob = await resp.blob();
      const objUrl = registerObjectUrl(URL.createObjectURL(blob));
      ref.url = objUrl;
      ref.blob = blob;
      ref.loadedSrc = ref.src;
      ref.status = 'ok';
    } catch (_) {
      ref.status = 'falha/timeout';
    }
  }

  async function carregarFontesExternasV59() {
    const ctx = getAuthCtx();
    if (!ctx.workerBase || !ctx.token) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('⚠️ Faça login no portal para buscar as fontes externas via proxy seguro.');
      return;
    }
    sincronizarSrcFontesDinamicasV59();
    const refs = Object.values(sinState.extRefs);
    refs.forEach(r => { r.status = 'loading'; });
    renderizarPainelLateralV59();

    await Promise.all(refs.map(ref => fetchSingleExtRefV59(ref, ctx, 15000)));
    renderizarPainelLateralV59();
  }

  // --------------------------------------------------------------------------
  // 4. EXPORTAÇÕES & IMPORTAÇÕES (.VGF 7.5.1, MERGE, PNG, PDF)
  // --------------------------------------------------------------------------
  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 15000);
  }

  function decodeBase64ToBytes(b64) {
    if (typeof atob === 'function') {
      const binStr = atob(b64);
      const len = binStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
      return bytes;
    }
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(b64, 'base64'));
    }
    throw new Error('Base64 decoder indisponivel');
  }

  function buildPdfBytesFromJpegBytes(jpegBytes, imgW = CANVAS_W, imgH = CANVAS_H) {
    const u8Img = jpegBytes instanceof Uint8Array ? jpegBytes : new Uint8Array(jpegBytes);
    const pageW = 595;
    const pageH = Math.round((pageW * imgH) / imgW);
    const contentStr = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
    const encStr = (str) => {
      const arr = new Uint8Array(str.length);
      for (let i = 0; i < str.length; i++) arr[i] = str.charCodeAt(i) & 0xff;
      return arr;
    };

    const chunks = [];
    let byteLen = 0;
    const pushBytes = (arr) => { chunks.push(arr); byteLen += arr.byteLength; };
    const pushText = (txt) => pushBytes(encStr(txt));

    pushText('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');
    const offsets = [0];

    offsets.push(byteLen);
    pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    offsets.push(byteLen);
    pushText('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

    offsets.push(byteLen);
    pushText(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);

    offsets.push(byteLen);
    pushText(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${u8Img.byteLength} >>\nstream\n`);
    pushBytes(u8Img);
    pushText('\nendstream\nendobj\n');

    offsets.push(byteLen);
    pushText(`5 0 obj\n<< /Length ${contentStr.length} >>\nstream\n${contentStr}endstream\nendobj\n`);

    const xrefOffset = byteLen;
    let xref = 'xref\n0 6\n0000000000 65535 f \n';
    for (let i = 1; i <= 5; i++) {
      xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    xref += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    pushText(xref);

    const out = new Uint8Array(byteLen);
    let pos = 0;
    for (const c of chunks) { out.set(c, pos); pos += c.byteLength; }
    return out;
  }

  function buildPdfBytesFromCanvas(canvas) {
    if (!canvas || typeof canvas.toDataURL !== 'function') {
      throw new Error('Canvas invalido para exportacao PDF');
    }
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const b64 = dataUrl.split(',')[1] || '';
    const jpegBytes = decodeBase64ToBytes(b64);
    return buildPdfBytesFromJpegBytes(jpegBytes, canvas.width || CANVAS_W, canvas.height || CANVAS_H);
  }

  async function exportarPngV60() {
    if (!sinState.pgenCtrl) return;
    const cv = sinState.pgenCtrl.exportCleanCanvas();
    const blob = await new Promise(resolve => cv.toBlob(resolve, 'image/png'));
    const stamp = `${sinState.targetDate.replace(/-/g, '')}_${sinState.targetHour}Z`;
    const fname = `CARTA_PGEN_${stamp}.png`;
    triggerBlobDownload(blob, fname);
    if (typeof global.mostrarToast === 'function') global.mostrarToast(`💾 Imagem PNG (${fname}) exportada!`);
  }

  function exportarPdfV60() {
    if (!sinState.pgenCtrl) return;
    const cv = sinState.pgenCtrl.exportCleanCanvas();
    const pdfBytes = buildPdfBytesFromCanvas(cv);
    const stamp = `${sinState.targetDate.replace(/-/g, '')}_${sinState.targetHour}Z`;
    const fname = `CARTA_PGEN_${stamp}.pdf`;
    triggerBlobDownload(new Blob([pdfBytes], { type: 'application/pdf' }), fname);
    if (typeof global.mostrarToast === 'function') global.mostrarToast(`📄 PDF alta resolução (${fname}) exportado!`);
  }

  function exportarVgfV60(systemsOnly = false) {
    if (!sinState.pgenCtrl || !global.SmmVgf751) return;
    let objs = systemsOnly ? sinState.pgenCtrl.getSystemObjects() : sinState.pgenCtrl.getObjects();
    if (!systemsOnly && global.SmmPgenV60 && typeof global.SmmPgenV60.buildChmVgfBaseElements === 'function') {
      const hasMetarea = objs.some(o => o.kind === 'text' && String(o.text || '').trim() === 'METAREA V');
      if (!hasMetarea) {
        objs = [...global.SmmPgenV60.buildChmVgfBaseElements(), ...objs];
      }
    }
    const label = getTargetLabel();
    const bytes = global.SmmVgf751.encodePgenObjectsToVgf751(objs, {
      notes: `Prancheta PGEN ${label} (SMM CH-12.2 / GEMPAK 7.5.1)`
    });
    const check = global.SmmVgf751.validateVgf751(bytes);
    if (!check.ok) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast(`❌ Erro na auto-checagem VGF: ${check.errors.join('; ')}`);
      return;
    }
    const stamp = `${sinState.targetDate.replace(/-/g, '')}${sinState.targetHour}`;
    const fname = systemsOnly ? `carta_sistemas_${stamp}.vgf` : `carta_completa_${stamp}.vgf`;
    triggerBlobDownload(new Blob([bytes], { type: 'application/octet-stream' }), fname);
    sinState.statusText = `✅ VGF 7.5.1 exportado (${fname}): ${check.activeRecords} reg. (${check.counts.fronts} frentes, ${check.counts.lines} linhas, ${check.counts.splines} splines, ${check.counts.texts} textos).`;
    atualizarStatusDomV59();
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(`📐 VGF 7.5.1 válido (${check.activeRecords} registros) baixado: ${fname}`);
    }
  }

  async function abrirVgfNaPranchetaV60(file) {
    if (!file || !sinState.pgenCtrl || !global.SmmVgf751) return;
    try {
      const ab = await file.arrayBuffer();
      const dec = global.SmmVgf751.decodeVgf751ToPgenObjects(ab);
      if (!dec.ok) {
        if (typeof global.mostrarToast === 'function') global.mostrarToast(`❌ VGF inválido: ${dec.errors.join('; ')}`);
        return;
      }
      sinState.pgenCtrl.setObjects(dec.objects, true);
      stopPlayback();
      sinState.playerPos = getBoardSlideIndex();
      applyCrossfadeToDom();
      sinState.statusText = `📂 Aberto "${file.name}" na Prancheta PGEN: ${dec.objects.length} objetos editáveis (use Ctrl+Z para desfazer).`;
      atualizarStatusDomV59();
      if (typeof global.mostrarToast === 'function') {
        global.mostrarToast(`📂 ${dec.objects.length} objetos carregados de ${file.name}!`);
      }
    } catch (e) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast(`❌ Falha ao abrir VGF: ${e?.message || e}`);
    }
  }

  async function mesclarComVgfGempakV60(file) {
    if (!file || !sinState.pgenCtrl || !global.SmmVgf751) return;
    try {
      const ab = await file.arrayBuffer();
      const objs = sinState.pgenCtrl.getSystemObjects();
      const res = global.SmmVgf751.mergePgenObjectsIntoVgf751(ab, objs);
      const outName = file.name.replace(/\.vgf$/i, '') + '_com_sistemas.vgf';
      triggerBlobDownload(new Blob([res.bytes], { type: 'application/octet-stream' }), outName);
      if (typeof global.mostrarToast === 'function') {
        global.mostrarToast(`✅ Mesclados ${objs.length} sistemas preservando ${res.baseStats.symbols} plotagens e ${res.baseStats.lines} linhas originais! Baixado: ${outName}`);
      }
    } catch (e) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast(`❌ Falha ao mesclar VGF: ${e?.message || e}`);
    }
  }

  // --------------------------------------------------------------------------
  // 5. PLAYER CROSSFADE CONTÍNUO -> ÚLTIMO QUADRO É A PRANCHETA PGEN
  // --------------------------------------------------------------------------
  function refreshBoardThumbnail() {
    if (!sinState.pgenCtrl) return;
    try {
      sinState.boardThumbUrl = sinState.pgenCtrl.exportThumbnailDataUrl();
    } catch (_) {}
  }

  function getBoardSlideIndex() {
    return sinState.frames.length;
  }

  function getSequenceSlides() {
    const slides = sinState.frames.map(f => ({ ...f, isBoard: false, isOfficial: false }));
    slides.push({
      key: 'prancheta_pgen',
      label: `✏️ MINUTA ${sinState.targetHour}Z`,
      url: sinState.boardThumbUrl || '',
      source: 'Isóbaras GFS + Prancheta PGEN',
      isBoard: true,
      isOfficial: false
    });
    if (sinState.officialRevealed && sinState.officialFrame) {
      slides.push({ ...sinState.officialFrame, isBoard: false, isOfficial: true });
    }
    return slides;
  }

  function getTotalSlideCount() {
    return getSequenceSlides().length;
  }

  function applyCrossfadeToDom() {
    const slides = getSequenceSlides();
    const imgA = document.getElementById('sinLayerA');
    const imgB = document.getElementById('sinLayerB');
    const pgenWrap = document.getElementById('sinPgenStageWrap');
    const hudMain = document.getElementById('sinHudMain');
    const hudSub = document.getElementById('sinHudSub');
    const slider = document.getElementById('sinPlayerSlider');
    const emptyEl = document.getElementById('sinEmptyStage');
    if (!slides.length) {
      if (emptyEl) emptyEl.style.display = 'flex';
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    const maxIdx = slides.length - 1;
    const pos = clamp(sinState.playerPos, 0, maxIdx);
    const i0 = Math.floor(pos);
    const i1 = Math.min(maxIdx, i0 + 1);
    const frac = pos - i0;
    const boardIdx = getBoardSlideIndex();
    const isStoppedOnBoard = !sinState.playing && !sinState.blinkTimer && Math.abs(pos - boardIdx) < 0.025;

    if (pgenWrap) pgenWrap.style.display = isStoppedOnBoard ? 'block' : 'none';
    if (sinState.pgenCtrl) sinState.pgenCtrl.setBoardActive(isStoppedOnBoard);

    const s0 = slides[i0], s1 = slides[i1];
    if (imgA && s0 && s0.url) {
      if (imgA.getAttribute('data-k') !== s0.key || imgA.src !== s0.url) {
        imgA.src = s0.url;
        imgA.setAttribute('data-k', s0.key);
      }
      imgA.style.opacity = isStoppedOnBoard ? '0' : '1';
    }
    if (imgB && s1) {
      if (!isStoppedOnBoard && i1 !== i0 && frac > 0.005 && s1.url) {
        if (imgB.getAttribute('data-k') !== s1.key || imgB.src !== s1.url) {
          imgB.src = s1.url;
          imgB.setAttribute('data-k', s1.key);
        }
        imgB.style.opacity = frac.toFixed(3);
      } else {
        imgB.style.opacity = '0';
      }
    }

    const activeIdx = Math.round(pos);
    const activeSlide = slides[activeIdx] || s0;
    if (hudMain && activeSlide) {
      hudMain.textContent = frac > 0.05 && frac < 0.95 && i0 !== i1
        ? `Transição: ${s0.label} (${Math.round((1 - frac) * 100)}%) → ${s1.label} (${Math.round(frac * 100)}%)`
        : `${activeSlide.label} • ${activeSlide.source || ''}`;
      hudMain.className = `smm-sin-hud-pill ${activeSlide.isBoard ? 'is-draft' : ''}`;
    }
    if (hudSub) hudSub.textContent = `Quadro ${activeIdx + 1} / ${slides.length}`;
    if (slider) {
      slider.max = String(maxIdx);
      slider.value = pos.toFixed(2);
    }

    document.querySelectorAll('.smm-sin-thumb-btn').forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === activeIdx);
    });
  }

  function stopPlayback() {
    sinState.playing = false;
    if (sinState.rafId) { cancelAnimationFrame(sinState.rafId); sinState.rafId = null; }
    if (sinState.blinkTimer) { clearInterval(sinState.blinkTimer); sinState.blinkTimer = null; }
    const playBtn = document.getElementById('sinBtnPlay');
    if (playBtn) playBtn.textContent = '▶ Reproduzir Crossfade';
    const blinkBtn = document.getElementById('sinBtnBlink');
    if (blinkBtn) blinkBtn.textContent = '👁️ Piscar (-12h ↔ Minuta)';
  }

  function togglePlayback() {
    if (sinState.playing) { stopPlayback(); applyCrossfadeToDom(); return; }
    const maxIdx = Math.max(0, getTotalSlideCount() - 1);
    if (maxIdx <= 0) return;
    refreshBoardThumbnail();
    if (sinState.playerPos >= maxIdx - 0.02) sinState.playerPos = 0;
    sinState.playing = true;
    sinState.lastTickMs = performance.now();
    const playBtn = document.getElementById('sinBtnPlay');
    if (playBtn) playBtn.textContent = '⏸ Pausar';

    const step = (now) => {
      if (!sinState.playing) return;
      const dt = Math.min(120, Math.max(0, now - sinState.lastTickMs));
      sinState.lastTickMs = now;
      sinState.playerPos += dt / sinState.speedMs;
      if (sinState.playerPos >= maxIdx) {
        sinState.playerPos = maxIdx;
        stopPlayback();
        applyCrossfadeToDom();
        return;
      }
      applyCrossfadeToDom();
      sinState.rafId = requestAnimationFrame(step);
    };
    sinState.rafId = requestAnimationFrame(step);
  }

  function toggleBlinkLastVsBoard() {
    if (sinState.blinkTimer) {
      clearInterval(sinState.blinkTimer);
      sinState.blinkTimer = null;
      const btn = document.getElementById('sinBtnBlink');
      if (btn) btn.textContent = '👁️ Piscar (-12h ↔ Minuta)';
      sinState.playerPos = getBoardSlideIndex();
      applyCrossfadeToDom();
      return;
    }
    if (!sinState.frames.length) return;
    refreshBoardThumbnail();
    stopPlayback();
    const boardIdx = getBoardSlideIndex();
    let onBoard = true;
    const btn = document.getElementById('sinBtnBlink');
    if (btn) btn.textContent = '⏹ Parar Pisca';
    sinState.playerPos = boardIdx - 1;
    applyCrossfadeToDom();
    sinState.blinkTimer = setInterval(() => {
      onBoard = !onBoard;
      sinState.playerPos = onBoard ? boardIdx : boardIdx - 1;
      applyCrossfadeToDom();
    }, 900);
  }

  // --------------------------------------------------------------------------
  // 6. INTERFACE DO MÓDULO
  // --------------------------------------------------------------------------
  function atualizarStatusDomV59() {
    const el = document.getElementById('sinStatusText');
    if (el) el.textContent = sinState.statusText;
  }

  function atualizarBarraOficialDom() {
    const host = document.getElementById('sinOficialBtnHost');
    if (!host) return;
    if (!sinState.officialTargetRecord) { host.innerHTML = ''; return; }
    host.innerHTML = `<button type="button" id="sinBtnOficial" class="btn btn-xs btn-warn">${sinState.officialRevealed ? '🙈 Ocultar Oficial' : '🔍 Revelar Carta Oficial Real (Estudo)'}</button>`;
    document.getElementById('sinBtnOficial')?.addEventListener('click', alternarCartaOficialEstudoV59);
  }

  function atualizarThumbsDom() {
    const host = document.getElementById('sinThumbsHost');
    if (!host) return;
    refreshBoardThumbnail();
    const slides = getSequenceSlides();
    host.innerHTML = slides.map((s, idx) => `
      <button type="button" class="smm-sin-thumb-btn ${s.isBoard ? 'is-draft' : ''}" data-sin-thumb="${idx}" title="${escHtml(s.label)}">
        ${s.url ? `<img src="${s.url}" alt="${escHtml(s.label)}" />` : '<div style="width:54px;height:76px;background:#fff;border:1px solid var(--border-subtle);border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:1.1rem;">✏️</div>'}
        <span>${escHtml(s.label.slice(0, 14))}</span>
      </button>`).join('');

    host.querySelectorAll('.smm-sin-thumb-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        stopPlayback();
        sinState.playerPos = Number(btn.getAttribute('data-sin-thumb')) || 0;
        applyCrossfadeToDom();
      });
    });

    const blinkBtn = document.getElementById('sinBtnBlink');
    if (blinkBtn) blinkBtn.disabled = sinState.frames.length === 0;
    const clearBtn = document.getElementById('sinClearManual');
    if (clearBtn) clearBtn.style.display = sinState.manualFrames.length ? 'inline-flex' : 'none';
  }

  function buildNomadsUrls() {
    const info = getPp12218dRunInfo(sinState.targetDate, sinState.targetHour);
    const baseDir = `https://nomads.ncep.noaa.gov/pub/data/nccf/com/gfs/prod/gfs.${info.ymd}/${info.runHour}/atmos/`;
    const steps = ['f000', 'f003', 'f006', 'f009', 'f012', 'f015', 'f018'];
    return { runLabel: info.label, baseDir, files: steps.map(f => ({ f, name: `gfs.t${info.runHour}z.pgrb2full.0p50.${f}`, url: `${baseDir}gfs.t${info.runHour}z.pgrb2full.0p50.${f}` })) };
  }

  function renderizarPainelLateralV59() {
    const pgenMount = document.getElementById('sinPgenPaletteMount');
    const otherBody = document.getElementById('sinSideOtherBody');
    if (!pgenMount || !otherBody) return;

    const gridEl = document.querySelector('#smmCartaSinoticaRootV59 .smm-sin-grid');
    if (gridEl) gridEl.classList.toggle('is-pgen-narrow', sinState.activeSideTab === 'pgen');

    document.querySelectorAll('.smm-sin-tab-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-sin-tab') === sinState.activeSideTab);
    });

    if (sinState.activeSideTab === 'pgen') {
      pgenMount.style.display = 'block';
      otherBody.style.display = 'none';
      return;
    }

    pgenMount.style.display = 'none';
    otherBody.style.display = 'flex';

    if (sinState.activeSideTab === 'fontes') {
      sincronizarSrcFontesDinamicasV59();
      const autoCards = Object.values(sinState.extRefs).map(r => {
        const leadCtrl = r.id === 'wpc_fram_prog'
          ? `<select id="sinFramLeadSel" style="height:22px;font-size:0.68rem;border-radius:4px;padding:0 4px;">
               ${['000', '006', '012', '018', '024'].map(h => `<option value="${h}" ${sinState.framLead === h ? 'selected' : ''}>f${h}</option>`).join('')}
             </select>`
          : '';
        return `
        <div class="smm-sin-ref-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
            <strong>${escHtml(r.org)}</strong>
            <span style="font-size:0.68rem;color:var(--text-dim);">${escHtml(r.status)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
            <div style="font-size:0.72rem;font-weight:700;">${escHtml(r.label)}</div>
            ${leadCtrl}
          </div>
          ${r.url ? `<img src="${r.url}" alt="${escHtml(r.label)}" data-sin-zoom="${r.url}" />` : '<div style="height:82px;display:flex;align-items:center;justify-content:center;background:var(--surface-2);border-radius:6px;color:var(--text-dim);">Clique em "Atualizar Fontes"</div>'}
          <div style="display:flex;justify-content:flex-end;align-items:center;gap:4px;">
            <a href="${escHtml(r.externalUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-xs">Abrir ↗</a>
          </div>
        </div>`;
      }).join('');

      const manualCards = Object.values(sinState.manualRefs).map(r => `
        <div class="smm-sin-ref-card" data-sin-paste-ref="${escHtml(r.id)}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
            <strong>${escHtml(r.label)}</strong>
            <a href="${escHtml(r.portalUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-xs">Portal ↗</a>
          </div>
          <div style="font-size:0.70rem;color:var(--text-secondary);">${escHtml(r.hint)}</div>
          ${r.url ? `<img src="${r.url}" alt="${escHtml(r.label)}" data-sin-zoom="${r.url}" />` : ''}
          <div style="display:flex;justify-content:flex-end;align-items:center;gap:6px;">
            <label class="btn btn-xs" style="cursor:pointer;">📎 Anexar<input type="file" accept="image/*" style="display:none;" data-sin-mref-file="${escHtml(r.id)}" /></label>
          </div>
        </div>`).join('');

      otherBody.innerHTML = `
        <div class="smm-sin-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <h3>🌐 Fontes Sinóticas Externas (FRAM, TAFB, ASCAT, GOES-19, Chile)</h3>
            <button type="button" id="sinBtnFetchExt" class="btn btn-xs btn-primary">🔄 Atualizar Fontes Agora</button>
          </div>
          <div style="font-size:0.71rem;color:var(--text-secondary);">Dica: copie o print de SAWS (África do Sul), Argentina ou FSU em outra aba e aperte <strong>Ctrl+V</strong> aqui para consulta imediata.</div>
          <div class="smm-sin-ref-grid">${autoCards}${manualCards}</div>
        </div>`;

      document.getElementById('sinBtnFetchExt')?.addEventListener('click', carregarFontesExternasV59);
      document.getElementById('sinFramLeadSel')?.addEventListener('change', async (ev) => {
        sinState.framLead = ev.target.value || '012';
        sincronizarSrcFontesDinamicasV59();
        const ctx = getAuthCtx();
        if (ctx.workerBase && ctx.token) {
          await fetchSingleExtRefV59(sinState.extRefs.wpc_fram_prog, ctx, 15000);
        }
        renderizarPainelLateralV59();
      });
      otherBody.querySelectorAll('input[data-sin-mref-file]').forEach(inp => {
        inp.onchange = () => {
          const f = inp.files?.[0];
          if (!f) return;
          const id = inp.getAttribute('data-sin-mref-file');
          sinState.manualRefs[id].url = registerObjectUrl(URL.createObjectURL(f));
          sinState.manualRefs[id].blob = f;
          renderizarPainelLateralV59();
        };
      });
      otherBody.querySelectorAll('img[data-sin-zoom]').forEach(im => {
        im.onclick = () => window.open(im.getAttribute('data-sin-zoom'), '_blank', 'noopener,noreferrer');
      });
      return;
    }

    const nom = buildNomadsUrls();
    const linksHtml = nom.files.map(x => `
      <a class="smm-sin-nomads-link" href="${escHtml(x.url)}" target="_blank" rel="noopener noreferrer">
        <span>${escHtml(x.f)} ${x.f === 'f006' ? '(Alvo)' : ''}</span>
        <span>⬇ NOMADS</span>
      </a>`).join('');

    otherBody.innerHTML = `
      <div class="smm-sin-box">
        <h3>📡 Contingência GFS (NOAA NOMADS Público — PP 12-218-D)</h3>
        <div style="font-size:0.74rem;color:var(--text-secondary);">
          <strong>${escHtml(nom.runLabel)}</strong><br/>
          Arquivo principal da análise: <code>f006</code>. Demais prazos (<code>f000..f018</code>) exibem a evolução prognóstica em apoio à confecção.
        </div>
        <div><a href="${escHtml(nom.baseDir)}" target="_blank" rel="noopener noreferrer" class="btn btn-xs btn-primary">📂 Abrir Diretório Oficial NOMADS ↗</a></div>
        <div class="smm-sin-nomads-list">${linksHtml}</div>
      </div>`;
  }

  function renderizarTudoCartaSinoticaV59() {
    const root = document.getElementById('smmCartaSinoticaRootV59');
    if (!root) return;
    if (!sinState.targetDate) {
      const sug = getSuggestedTargetSlot();
      sinState.targetDate = sug.dateIso;
      sinState.targetHour = sug.hour;
    }

    if (!sinState.domBuilt || !document.getElementById('sinPgenCanvas')) {
      root.innerHTML = `
        <div class="smm-sin-wrap">
          <div class="smm-sin-toolbar">
            <div class="smm-sin-title-blk">
              <h2>🗺️ Carta Sinótica — Isóbaras GFS (PP 12-218-D), Crossfade &amp; PGEN</h2>
              <p>Isóbaras de 4 em 4 hPa preenchidas automaticamente (06Z→12Z / 18Z→00Z), sombra -12h no fundo, METAREA V + subáreas e paleta GEMPAK / nmap2.</p>
            </div>
            <div class="smm-sin-controls">
              <div class="smm-sin-ctrl-grp">
                <label for="sinTargetDate">Data da Carta</label>
                <input id="sinTargetDate" type="date" value="${escHtml(sinState.targetDate)}" />
              </div>
              <div class="smm-sin-ctrl-grp">
                <label for="sinTargetHour">Horário</label>
                <select id="sinTargetHour">
                  <option value="00" ${sinState.targetHour === '00' ? 'selected' : ''}>00Z (00 HMG)</option>
                  <option value="12" ${sinState.targetHour === '12' ? 'selected' : ''}>12Z (12 HMG)</option>
                </select>
              </div>
              <div class="smm-sin-slot-nav" role="group" aria-label="Sequência operacional 00Z / 12Z">
                <button type="button" id="sinBtnSlotPrev" class="btn btn-sm" title="Voltar 12 horas na sequência (00Z ← 12Z ← 00Z)">◀ -12h</button>
                <button type="button" id="sinBtnSlotNext" class="btn btn-sm" title="Avançar 12 horas na sequência (00Z → 12Z → 00Z)">+12h ▶</button>
              </div>
              <div class="smm-sin-ctrl-grp">
                <label for="sinHistCount">Cartas Ant.</label>
                <select id="sinHistCount">
                  ${[3, 4, 5, 6, 8, 10].map(n => `<option value="${n}" ${sinState.historyCount === n ? 'selected' : ''}>${n} cartas</option>`).join('')}
                </select>
              </div>
              <div class="smm-sin-ctrl-grp">
                <label for="sinGridSourceSel">Fonte GFS</label>
                <select id="sinGridSourceSel" title="Escolha a origem numérica das isóbaras (PP 12-218-D)">
                  <option value="auto" ${sinState.gridSourcePref === 'auto' ? 'selected' : ''}>Auto (NOMADS → Open-Meteo)</option>
                  <option value="nomads" ${sinState.gridSourcePref === 'nomads' ? 'selected' : ''}>NOAA NOMADS (Oficial)</option>
                  <option value="openmeteo" ${sinState.gridSourcePref === 'openmeteo' ? 'selected' : ''}>Open-Meteo (Fallback)</option>
                </select>
              </div>
              <button type="button" id="sinBtnCarregar" class="btn btn-sm">📂 Carregar Anteriores</button>
              <button type="button" id="sinBtnReloadIsobars" class="btn btn-sm btn-primary">🌐 Recarregar Isóbaras GFS</button>
              <button type="button" id="sinBtnIrPrancheta" class="btn btn-sm">✏️ Prancheta</button>
            </div>
          </div>

          <div id="sinCycleStrip" class="smm-sin-cycle-strip">
            <span id="sinCyclePrevTxt" class="smm-sin-cycle-item">—</span>
            <span class="smm-sin-cycle-sep">→</span>
            <strong id="sinCycleCurrTxt" class="smm-sin-cycle-item">—</strong>
            <span class="smm-sin-cycle-sep">→</span>
            <span id="sinCycleNextTxt" class="smm-sin-cycle-item">—</span>
            <span id="sinCycleRunBadge" class="smm-sin-cycle-badge is-info">PP 12-218-D</span>
          </div>

          <div class="smm-sin-status-bar">
            <span id="sinStatusText">${escHtml(sinState.statusText)}</span>
            <div id="sinOficialBtnHost" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;"></div>
          </div>

          <div class="smm-sin-grid is-pgen-narrow">
            <div id="sinStageCard" class="smm-sin-stage-card ${sinState.fullscreen ? 'is-fullscreen' : ''}">
              <div class="smm-sin-stage-head">
                <div class="smm-sin-stage-head-left">
                  <div class="smm-sin-fs-only">
                    <span id="sinFsSlotBadge" class="smm-sin-fs-slot-pill">—</span>
                    <span id="sinFsRunBadge" class="smm-sin-fs-run-pill is-info">—</span>
                    <button type="button" id="sinFsBtnPrev" class="btn btn-xs" title="Voltar 12h">◀</button>
                    <button type="button" id="sinFsBtnNext" class="btn btn-xs" title="Avançar 12h">▶</button>
                  </div>
                  <div class="smm-sin-trace-ctrl" title="Sobrepõe a última carta (-12h) sombreada no fundo para referência">
                    <button type="button" id="sinBtnTraceToggle" class="btn btn-xs ${sinState.traceEnabled ? 'btn-primary' : ''}">👁️ Sombra -12h: ${sinState.traceEnabled ? 'ON' : 'OFF'}</button>
                    <input type="range" id="sinTraceRange" min="0" max="80" step="5" value="${Math.round(sinState.traceOpacity * 100)}" />
                    <strong id="sinTraceVal">${Math.round(sinState.traceOpacity * 100)}%</strong>
                  </div>
                  <label class="smm-sin-lock-ctrl" title="Impede selecionar ou arrastar isóbaras acidentalmente ao desenhar sistemas">
                    <input type="checkbox" id="sinChkLockIsobars" ${sinState.lockIsobars ? 'checked' : ''} />
                    <span>🔒 Bloquear isóbaras</span>
                  </label>
                </div>
                <div class="smm-sin-stage-head-right">
                  <div class="smm-sin-zoom-grp">
                    <button type="button" id="sinPgenZoomOut" class="btn btn-xs" title="Diminuir Zoom">➖</button>
                    <button type="button" id="sinPgenZoomReset" class="btn btn-xs" title="Resetar Zoom 100%"><span id="sinPgenZoomLbl">100%</span></button>
                    <button type="button" id="sinPgenZoomIn" class="btn btn-xs" title="Aumentar Zoom">➕</button>
                    <button type="button" id="sinPgenPanBtn" class="btn btn-xs" title="Arrastar Mapa (Pan)">✋ Pan</button>
                  </div>
                  <label class="btn btn-xs smm-sin-fs-only" style="cursor:pointer;" title="Abrir arquivo .VGF existente na Prancheta para conferência/edição">
                    📂 .VGF
                    <input type="file" id="sinFsOpenVgfInput" accept=".vgf" style="display:none;" />
                  </label>
                  <button type="button" id="sinFsExpVgf" class="btn btn-xs btn-primary smm-sin-fs-only" title="Exportar .VGF Completo (7.5.1)">📐 .VGF</button>
                  <button type="button" id="sinBtnFullscreen" class="btn btn-xs">${sinState.fullscreen ? '🗗 Sair Tela Inteira' : '⛶ Tela Inteira'}</button>
                </div>
              </div>

              <div class="smm-sin-hud-strip">
                <span id="sinHudMain" class="smm-sin-hud-pill">—</span>
                <span id="sinHudSub" class="smm-sin-hud-pill">1 / 1</span>
              </div>

              <div id="sinViewport" class="smm-sin-viewport">
                <img id="sinLayerA" class="smm-sin-layer" alt="Carta Sinótica base" />
                <img id="sinLayerB" class="smm-sin-layer" alt="Carta Sinótica transição" style="opacity:0;" />
                <div id="sinPgenStageWrap" class="smm-sin-pgen-wrap">
                  <canvas id="sinPgenCanvas" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
                </div>
                <div id="sinEmptyStage" class="smm-sin-empty-stage" style="display:none;">
                  <strong>Pronto para desenhar</strong>
                </div>
              </div>

              <div id="sinPgenFloatingDock" class="smm-pgen-floating-dock" style="display:none;"></div>

              <div class="smm-sin-coord-bar">
                <span id="sinPgenCoordText">Lat — • Lon —</span>
                <span style="color:var(--text-dim);">Mouse nmap2: <strong>Esq</strong> ponto/sel • <strong>Meio / 2xClique / Enter</strong> finalizar • <strong>Dir / Esc</strong> cancelar</span>
              </div>

              <div class="smm-sin-player-bar">
                <div class="smm-sin-player-row">
                  <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                    <button type="button" id="sinBtnPrev" class="btn btn-xs">◀</button>
                    <button type="button" id="sinBtnPlay" class="btn btn-xs btn-primary">▶ Reproduzir Crossfade</button>
                    <button type="button" id="sinBtnNext" class="btn btn-xs">▶</button>
                    <button type="button" id="sinBtnBlink" class="btn btn-xs" disabled>👁️ Piscar (-12h ↔ Minuta)</button>
                  </div>
                  <select id="sinSpeedSel" style="height:26px;font-size:0.72rem;border-radius:6px;">
                    <option value="3800" ${sinState.speedMs === 3800 ? 'selected' : ''}>Transição Muito Lenta (3.8s)</option>
                    <option value="2400" ${sinState.speedMs === 2400 ? 'selected' : ''}>Transição Lenta (2.4s)</option>
                    <option value="1400" ${sinState.speedMs === 1400 ? 'selected' : ''}>Transição Normal (1.4s)</option>
                  </select>
                </div>
                <div class="smm-sin-slider-wrap">
                  <span style="font-size:0.68rem;font-weight:700;">Dissolver:</span>
                  <input id="sinPlayerSlider" type="range" min="0" max="0" step="0.01" value="0" />
                </div>
                <div id="sinThumbsHost" class="smm-sin-thumbs"></div>
              </div>

              <div class="smm-sin-export-bar">
                <label class="btn btn-xs" style="cursor:pointer;">
                  📂 Abrir .VGF na Prancheta
                  <input type="file" id="sinOpenVgfInput" accept=".vgf" style="display:none;" />
                </label>
                <button type="button" id="sinExpVgfV60" class="btn btn-xs btn-primary">📐 Exportar .VGF Completo</button>
                <button type="button" id="sinExpVgfSysV60" class="btn btn-xs btn-primary">📐 Exportar .VGF Somente Sistemas</button>
                <label class="btn btn-xs btn-warn" style="cursor:pointer;">
                  📐 Mesclar com .VGF do GEMPAK
                  <input type="file" id="sinMergeVgfInput" accept=".vgf" style="display:none;" />
                </label>
                <button type="button" id="sinExpPng" class="btn btn-xs btn-success">💾 Exportar PNG (1500×1984)</button>
                <button type="button" id="sinExpPdf" class="btn btn-xs btn-success">📄 Exportar PDF</button>
              </div>

              <div id="sinDropZone" class="smm-sin-dropzone">
                <span>📎 Arraste cartas recentes (PNG/JPG/GIF), um arquivo <strong>.VGF</strong> para conferir na Prancheta, ou cole um print com <strong>Ctrl+V</strong>.</span>
                <div style="display:flex;gap:6px;">
                  <label class="btn btn-xs" style="cursor:pointer;">+ Selecionar Imagens<input type="file" id="sinFileInput" accept="image/*" multiple style="display:none;" /></label>
                  <button type="button" id="sinClearManual" class="btn btn-xs" style="display:none;">Limpar Locais</button>
                </div>
              </div>
            </div>

            <div class="smm-sin-side-card">
              <div class="smm-sin-tabs">
                <button type="button" class="smm-sin-tab-btn" data-sin-tab="pgen" title="Paleta PGEN (GEMPAK / nmap2)">🎨 PGEN</button>
                <button type="button" class="smm-sin-tab-btn" data-sin-tab="fontes" title="Fontes Sinóticas Externas">🌐 Fontes</button>
                <button type="button" class="smm-sin-tab-btn" data-sin-tab="nomads" title="Contingência NOAA NOMADS">📡 GFS</button>
              </div>
              <div id="sinPgenPaletteMount" class="smm-sin-side-body"></div>
              <div id="sinSideOtherBody" class="smm-sin-side-body" style="display:none;"></div>
            </div>
          </div>
        </div>`;

      sinState.domBuilt = true;
      initPgenController();
      bindEventsCartaSinoticaV59();
    }

    atualizarFaixaCicloDomV60();
    atualizarStatusDomV59();
    atualizarBarraOficialDom();
    atualizarThumbsDom();
    applyCrossfadeToDom();
    renderizarPainelLateralV59();
  }

  function atualizarFaixaCicloDomV60() {
    if (typeof document === 'undefined') return;
    const prevEl = document.getElementById('sinCyclePrevTxt');
    const currEl = document.getElementById('sinCycleCurrTxt');
    const nextEl = document.getElementById('sinCycleNextTxt');
    const badgeEl = document.getElementById('sinCycleRunBadge');
    if (!prevEl || !currEl || !nextEl || !badgeEl) return;

    const runInfo = getPp12218dRunInfo(sinState.targetDate, sinState.targetHour);
    sinState.lastRunInfo = runInfo;
    const align = sinState.lastRunAlignment || evaluateGfsRunAlignmentV60(runInfo, sinState.lastGfsMeta, sinState.lastGridMeta);
    sinState.lastRunAlignment = align;

    if (sinState.latestR2Slot && sinState.autoSlotSource === 'clock_stale_r2') {
      prevEl.textContent = `Acervo R2 defasado (>36h • últ.: ${sinState.latestR2Slot.label}) — ciclo PP 12-218-D`;
    } else if (sinState.latestR2Slot) {
      prevEl.textContent = `Última no acervo R2: ${sinState.latestR2Slot.label}`;
    } else {
      prevEl.textContent = 'Acervo R2 sem carta recente (<36h) — usando horário PP 12-218-D';
    }

    const currRunShort = `${runInfo.runDate.slice(8, 10)}/${runInfo.runDate.slice(5, 7)} ${runInfo.runHour}Z ${runInfo.lead}`;
    currEl.textContent = `Confeccionar: ${formatSlotShortPt(runInfo.targetDate, runInfo.targetHour)} (PP 12-218-D: GFS ${currRunShort})`;

    const nxtSlot = shiftSynopticSlot(runInfo.targetDate, runInfo.targetHour, 12);
    const nxtRun = getPp12218dRunInfo(nxtSlot.dateIso, nxtSlot.hour);
    const nxtRunShort = `${nxtRun.runDate.slice(8, 10)}/${nxtRun.runDate.slice(5, 7)} ${nxtRun.runHour}Z ${nxtRun.lead}`;
    nextEl.textContent = `Próxima: ${formatSlotShortPt(nxtSlot.dateIso, nxtSlot.hour)} (GFS ${nxtRunShort})`;

    const cls = align.status === 'exact' ? 'is-exact' : (align.status === 'pending' ? 'is-pending' : 'is-info');
    badgeEl.textContent = align.badgeText;
    badgeEl.className = `smm-sin-cycle-badge ${cls}`;

    const fsSlotEl = document.getElementById('sinFsSlotBadge');
    if (fsSlotEl) fsSlotEl.textContent = getTargetLabel();
    const fsRunEl = document.getElementById('sinFsRunBadge');
    if (fsRunEl) {
      fsRunEl.textContent = align.badgeText;
      fsRunEl.className = `smm-sin-fs-run-pill ${cls}`;
    }
  }

  function initPgenController() {
    if (!global.SmmPgenV60) return;
    const draftKey = `${sinState.targetDate}|${sinState.targetHour}`;
    const targetLabel = getTargetLabel();
    if (!sinState.pgenCtrl) {
      sinState.pgenCtrl = global.SmmPgenV60.createController({
        draftKey,
        targetLabel,
        onChange: () => {
          refreshBoardThumbnail();
          const thumbs = document.querySelectorAll('.smm-sin-thumb-btn img');
          const bIdx = getBoardSlideIndex();
          if (thumbs[bIdx] && sinState.boardThumbUrl) thumbs[bIdx].src = sinState.boardThumbUrl;
        }
      });
    }
    sinState.pgenCtrl.mount({
      canvas: document.getElementById('sinPgenCanvas'),
      wrap: document.getElementById('sinPgenStageWrap'),
      paletteHost: document.getElementById('sinPgenPaletteMount'),
      floatingDock: document.getElementById('sinPgenFloatingDock'),
      coordDisplay: document.getElementById('sinPgenCoordText')
    });
    sinState.pgenCtrl.setLockIsobars(sinState.lockIsobars);
    sinState.pgenCtrl.loadDraftFromStorage(draftKey, targetLabel);
    refreshBoardThumbnail();
  }

  function avancarSlotSinoticoV60(deltaHours) {
    const curDate = sinState.targetDate || getSuggestedTargetSlot().dateIso;
    const curHour = sinState.targetHour === '00' ? '00' : '12';
    const nxt = shiftSynopticSlot(curDate, curHour, deltaHours);
    sinState.targetDate = nxt.dateIso;
    sinState.targetHour = nxt.hour;
    sinState.userSelectedSlot = true;
    sinState.autoSlotSource = 'manual';
    const dtEl = document.getElementById('sinTargetDate');
    const hrEl = document.getElementById('sinTargetHour');
    if (dtEl) dtEl.value = nxt.dateIso;
    if (hrEl) hrEl.value = nxt.hour;
    onDateHourChange();
  }

  function onDateHourChange() {
    sinState.lastRunInfo = getPp12218dRunInfo(sinState.targetDate, sinState.targetHour);
    sinState.lastGridMeta = null;
    sinState.lastRunAlignment = evaluateGfsRunAlignmentV60(sinState.lastRunInfo, sinState.lastGfsMeta, null);
    atualizarFaixaCicloDomV60();
    if (sinState.pgenCtrl) {
      const draftKey = `${sinState.targetDate}|${sinState.targetHour}`;
      const lbl = getTargetLabel();
      sinState.pgenCtrl.loadDraftFromStorage(draftKey, lbl);
      if (typeof sinState.pgenCtrl.setTargetLabel === 'function') sinState.pgenCtrl.setTargetLabel(lbl);
    }
    if (sinState.activeSideTab === 'nomads' || sinState.activeSideTab === 'fontes') {
      renderizarPainelLateralV59();
    }
    carregarUltimasCartasR2V59();
    carregarIsobarasGfsV60();
  }

  function applyTraceToCtrl() {
    const lastImg = sinState.frames[sinState.frames.length - 1]?.img || null;
    if (sinState.pgenCtrl) {
      sinState.pgenCtrl.setTraceLayer(lastImg, sinState.traceEnabled ? sinState.traceOpacity : 0);
    }
  }

  function bindEventsCartaSinoticaV59() {
    document.getElementById('sinTargetDate')?.addEventListener('change', (ev) => {
      sinState.targetDate = ev.target.value;
      sinState.userSelectedSlot = true;
      sinState.autoSlotSource = 'manual';
      onDateHourChange();
    });
    document.getElementById('sinTargetHour')?.addEventListener('change', (ev) => {
      sinState.targetHour = ev.target.value;
      sinState.userSelectedSlot = true;
      sinState.autoSlotSource = 'manual';
      onDateHourChange();
    });
    document.getElementById('sinBtnSlotPrev')?.addEventListener('click', () => avancarSlotSinoticoV60(-12));
    document.getElementById('sinBtnSlotNext')?.addEventListener('click', () => avancarSlotSinoticoV60(12));
    document.getElementById('sinFsBtnPrev')?.addEventListener('click', () => avancarSlotSinoticoV60(-12));
    document.getElementById('sinFsBtnNext')?.addEventListener('click', () => avancarSlotSinoticoV60(12));
    document.getElementById('sinFsExpVgf')?.addEventListener('click', () => exportarVgfV60(false));
    document.getElementById('sinHistCount')?.addEventListener('change', (ev) => {
      sinState.historyCount = Number(ev.target.value) || 5;
    });
    document.getElementById('sinGridSourceSel')?.addEventListener('change', (ev) => {
      const val = String(ev.target.value || 'auto');
      sinState.gridSourcePref = ['auto', 'nomads', 'openmeteo'].includes(val) ? val : 'auto';
      carregarIsobarasGfsV60(false);
    });
    document.getElementById('sinBtnCarregar')?.addEventListener('click', carregarUltimasCartasR2V59);
    document.getElementById('sinBtnReloadIsobars')?.addEventListener('click', () => carregarIsobarasGfsV60(true));
    document.getElementById('sinBtnIrPrancheta')?.addEventListener('click', () => {
      stopPlayback();
      sinState.playerPos = getBoardSlideIndex();
      applyCrossfadeToDom();
    });

    document.getElementById('sinBtnTraceToggle')?.addEventListener('click', (ev) => {
      sinState.traceEnabled = !sinState.traceEnabled;
      ev.currentTarget.textContent = `👁️ Sombra -12h: ${sinState.traceEnabled ? 'ON' : 'OFF'}`;
      ev.currentTarget.classList.toggle('btn-primary', sinState.traceEnabled);
      applyTraceToCtrl();
    });

    document.getElementById('sinTraceRange')?.addEventListener('input', (ev) => {
      const pct = Number(ev.target.value) || 0;
      sinState.traceOpacity = pct / 100;
      sinState.traceEnabled = pct > 0;
      const lbl = document.getElementById('sinTraceVal');
      if (lbl) lbl.textContent = `${pct}%`;
      const tgl = document.getElementById('sinBtnTraceToggle');
      if (tgl) {
        tgl.textContent = `👁️ Sombra -12h: ${sinState.traceEnabled ? 'ON' : 'OFF'}`;
        tgl.classList.toggle('btn-primary', sinState.traceEnabled);
      }
      applyTraceToCtrl();
    });

    document.getElementById('sinChkLockIsobars')?.addEventListener('change', (ev) => {
      sinState.lockIsobars = Boolean(ev.target.checked);
      if (sinState.pgenCtrl) sinState.pgenCtrl.setLockIsobars(sinState.lockIsobars);
      atualizarStatusIntegradoV60();
    });

    document.getElementById('sinPgenZoomOut')?.addEventListener('click', () => {
      if (sinState.pgenCtrl) sinState.pgenCtrl.setZoom(sinState.pgenCtrl.state.zoom - 0.25);
    });
    document.getElementById('sinPgenZoomIn')?.addEventListener('click', () => {
      if (sinState.pgenCtrl) sinState.pgenCtrl.setZoom(sinState.pgenCtrl.state.zoom + 0.25);
    });
    document.getElementById('sinPgenZoomReset')?.addEventListener('click', () => {
      if (sinState.pgenCtrl) sinState.pgenCtrl.setZoom(1, true);
    });
    document.getElementById('sinPgenPanBtn')?.addEventListener('click', (ev) => {
      if (!sinState.pgenCtrl) return;
      const nxt = !sinState.pgenCtrl.state.panMode;
      sinState.pgenCtrl.setPanMode(nxt);
      ev.currentTarget.classList.toggle('btn-primary', nxt);
    });

    document.getElementById('sinBtnFullscreen')?.addEventListener('click', (ev) => {
      sinState.fullscreen = !sinState.fullscreen;
      document.getElementById('sinStageCard')?.classList.toggle('is-fullscreen', sinState.fullscreen);
      ev.currentTarget.textContent = sinState.fullscreen ? '🗗 Sair Tela Inteira' : '⛶ Tela Inteira';
      if (sinState.pgenCtrl) sinState.pgenCtrl.setFloatingMode(sinState.fullscreen);
    });

    document.getElementById('sinBtnPlay')?.addEventListener('click', togglePlayback);
    document.getElementById('sinBtnBlink')?.addEventListener('click', toggleBlinkLastVsBoard);
    document.getElementById('sinBtnPrev')?.addEventListener('click', () => {
      stopPlayback();
      sinState.playerPos = Math.max(0, Math.round(sinState.playerPos) - 1);
      applyCrossfadeToDom();
    });
    document.getElementById('sinBtnNext')?.addEventListener('click', () => {
      stopPlayback();
      sinState.playerPos = Math.min(Math.max(0, getTotalSlideCount() - 1), Math.round(sinState.playerPos) + 1);
      applyCrossfadeToDom();
    });
    document.getElementById('sinSpeedSel')?.addEventListener('change', (ev) => {
      sinState.speedMs = Number(ev.target.value) || 2400;
    });
    document.getElementById('sinPlayerSlider')?.addEventListener('input', (ev) => {
      stopPlayback();
      sinState.playerPos = Number(ev.target.value) || 0;
      applyCrossfadeToDom();
    });

    document.getElementById('sinExpPng')?.addEventListener('click', exportarPngV60);
    document.getElementById('sinExpPdf')?.addEventListener('click', exportarPdfV60);
    document.getElementById('sinExpVgfV60')?.addEventListener('click', () => exportarVgfV60(false));
    document.getElementById('sinExpVgfSysV60')?.addEventListener('click', () => exportarVgfV60(true));
    document.getElementById('sinOpenVgfInput')?.addEventListener('change', (ev) => {
      const f = ev.target.files?.[0];
      if (f) abrirVgfNaPranchetaV60(f);
      ev.target.value = '';
    });
    document.getElementById('sinFsOpenVgfInput')?.addEventListener('change', (ev) => {
      const f = ev.target.files?.[0];
      if (f) abrirVgfNaPranchetaV60(f);
      ev.target.value = '';
    });
    document.getElementById('sinMergeVgfInput')?.addEventListener('change', (ev) => {
      const f = ev.target.files?.[0];
      if (f) mesclarComVgfGempakV60(f);
      ev.target.value = '';
    });

    document.getElementById('sinFileInput')?.addEventListener('change', (ev) => {
      adicionarCartasManuaisV59(ev.target.files);
      ev.target.value = '';
    });
    document.getElementById('sinClearManual')?.addEventListener('click', () => {
      sinState.manualFrames = [];
      sinState.frames = sinState.frames.filter(x => x.source !== 'Anexo Local / Ctrl+V');
      sinState.playerPos = getBoardSlideIndex();
      atualizarThumbsDom();
      applyCrossfadeToDom();
    });

    const dz = document.getElementById('sinDropZone');
    if (dz) {
      dz.addEventListener('dragover', (ev) => { ev.preventDefault(); dz.classList.add('is-over'); });
      dz.addEventListener('dragleave', () => dz.classList.remove('is-over'));
      dz.addEventListener('drop', (ev) => {
        ev.preventDefault();
        dz.classList.remove('is-over');
        const files = Array.from(ev.dataTransfer?.files || []);
        if (!files.length) return;
        const vgfFile = files.find(f => /\.vgf$/i.test(f.name || ''));
        if (vgfFile) abrirVgfNaPranchetaV60(vgfFile);
        const imgFiles = files.filter(f => !/\.vgf$/i.test(f.name || ''));
        if (imgFiles.length) adicionarCartasManuaisV59(imgFiles);
      });
    }

    document.querySelectorAll('.smm-sin-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        sinState.activeSideTab = btn.getAttribute('data-sin-tab') || 'pgen';
        renderizarPainelLateralV59();
      });
    });
  }

  function initPasteListener() {
    if (typeof document === 'undefined' || global.__smmSinPasteBoundV59) return;
    global.__smmSinPasteBoundV59 = true;
    document.addEventListener('paste', (ev) => {
      const view = document.getElementById('viewSinotica');
      if (!view || !view.classList.contains('active')) return;
      const items = ev.clipboardData?.items || [];
      const files = [];
      for (const it of items) {
        if (it.kind === 'file' && String(it.type || '').startsWith('image/')) {
          const f = it.getAsFile();
          if (f) files.push(f);
        }
      }
      if (!files.length) return;
      if (sinState.activeSideTab === 'fontes') {
        const tgt = !sinState.manualRefs.saws.url ? sinState.manualRefs.saws : (!sinState.manualRefs.argentina.url ? sinState.manualRefs.argentina : null);
        if (tgt) {
          tgt.url = registerObjectUrl(URL.createObjectURL(files[0]));
          tgt.blob = files[0];
          renderizarPainelLateralV59();
          if (typeof global.mostrarToast === 'function') global.mostrarToast(`📎 Print colado em "${tgt.label}"!`);
          return;
        }
      }
      adicionarCartasManuaisV59(files);
    });
  }

  function renderizarModuloCartaSinoticaV59() {
    initPasteListener();
    renderizarTudoCartaSinoticaV59();
    if (!sinState.initialized) {
      sinState.initialized = true;
      garantirBasesSinoticasV59().then(() => {
        if (sinState.pgenCtrl) {
          sinState.pgenCtrl.renderCanvas();
          refreshBoardThumbnail();
          atualizarThumbsDom();
          applyCrossfadeToDom();
        }
      }).catch(() => {});
      detectarUltimaCartaAcervoR2V60().catch(() => {}).finally(() => {
        atualizarFaixaCicloDomV60();
        carregarUltimasCartasR2V59();
        carregarIsobarasGfsV60();
      });
    }
  }

  global.renderizarModuloCartaSinoticaV59 = renderizarModuloCartaSinoticaV59;
  global.SmmCartaSinoticaV59 = {
    DOMAIN,
    CANVAS_W,
    CANVAS_H,
    PLOT,
    latLonToPx,
    pxToLatLon,
    slotToUtcMs,
    shiftSynopticSlot,
    getSuggestedTargetSlot,
    resolveAutoTargetSlotFromR2,
    getPp12218dRunInfo,
    fetchGfsLatestRunMetaV60,
    evaluateGfsRunAlignmentV60,
    detectarUltimaCartaAcervoR2V60,
    parseSlotFromCartaFile,
    fetchGradePressaoGfsV60,
    interpolateBicubicTo1Deg,
    smoothFinePressure,
    applyPhysicalEquatorialTroughModulation,
    computeIsobarsMarchingSquares,
    splitIsobarAroundLabels,
    buildAutoIsobarPgenObjects,
    buildPdfBytesFromJpegBytes,
    buildPdfBytesFromCanvas,
    sincronizarSrcFontesDinamicasV59,
    carregarUltimasCartasR2V59,
    carregarIsobarasGfsV60,
    carregarFontesExternasV59
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = global.SmmCartaSinoticaV59;
  }
})(typeof window !== 'undefined' ? window : globalThis);
