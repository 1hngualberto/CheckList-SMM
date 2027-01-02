/* ============================================================================
   24-bpme-central-v56.js — Central de Gestão de BPME (v56.1)
   - Barra fixa Pasta de Rede (File System Access API + IndexedDB + Config)
   - Sub-aba 1: Em Vigor, Fila & Pasta (Alterar, Excluir, Expiração Automática UTC)
   - Sub-aba 2: Digitalizador Híbrido (Drag-and-Drop, Parser Naval Local + IA Gemini
                multimodal sob demanda) + Mapa Náutico Leaflet (Esri Ocean Base,
                METAREA V, Subáreas, Régua MN, Tela Cheia, somente visualização)
                -> Planilha .XLSX do Portal do Comandante + Papeleta .ODT
   - Sub-aba 3: Painel Estatístico & Histórico de BPMEs + Exportação .XLS
   100% CSP-safe (zero eval/new Function), zero dados reais embutidos.
   ============================================================================ */

(function (global) {
  'use strict';

  const BPME_V56_DB_NAME = 'smm_bpme_dir_v56';
  const BPME_V56_STORE = 'handles';
  const BPME_V56_DIR_KEY = 'papeletas_dir';
  const LEAFLET_CSS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  const LEAFLET_JS_URL = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  const ESRI_OCEAN_TILE_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}';

  // Schema exato da aba SOLICITACAO (A1:D29) do modelo oficial do Portal do Comandante
  const BPME_PORTAL_SOLIC_FIELDS = [
    { key: 'solicitante', label: 'Solicitante *', orientacao: '' },
    { key: 'documento_origem', label: 'Documento de origem *', orientacao: '' },
    { key: 'texto_documento_origem', label: 'Texto do documento de origem', orientacao: '' },
    { key: 'inicio_previsao_utc', label: 'Início da previsão (UTC) *', orientacao: '', isExcelDate: true },
    { key: 'fim_previsao_utc', label: 'Término da previsão (UTC) *', orientacao: '', isExcelDate: true },
    { key: 'validade_asd', label: 'ASD — sem data de término', orientacao: '' },
    { key: 'nome_comissao', label: 'Nome da comissão', orientacao: '' },
    { key: 'referencia_msg', label: 'Referência p/ MSG', orientacao: '' },
    { key: 'area_abrangida', label: 'Área abrangida', orientacao: '' },
    { key: 'acesso_restrito', label: 'Acesso restrito', orientacao: '' },
    { key: 'canal_recim', label: 'Canal RECIM', orientacao: '' },
    { key: 'recim_para', label: 'RECIM — PARA', orientacao: '' },
    { key: 'recim_info', label: 'RECIM — INFO', orientacao: '' },
    { key: 'canal_email', label: 'Canal E-mail', orientacao: '' },
    { key: 'email_para', label: 'E-mail — PARA', orientacao: '' },
    { key: 'email_copia', label: 'E-mail — Cópia', orientacao: '' },
    { key: 'outros_produtos', label: 'Descrição de Outros produtos', orientacao: '' },
    { key: 'horizonte_24_48', label: 'Horizonte 24 e 48 h', orientacao: '' },
    { key: 'horizonte_72', label: 'Estender até 72 h', orientacao: '' },
    { key: 'horizonte_96', label: 'Estender até 96 h', orientacao: '' },
    { key: 'horario_limite_transmissao', label: 'Horário limite de transmissão', orientacao: '' },
    { key: 'decision_wind_min', label: 'Auxílio wind min', orientacao: '' },
    { key: 'decision_wind_max', label: 'Auxílio wind max', orientacao: '' },
    { key: 'decision_waves_min', label: 'Auxílio waves min', orientacao: '' },
    { key: 'decision_waves_max', label: 'Auxílio waves max', orientacao: '' },
    { key: 'decision_visibility_min', label: 'Auxílio visibility min', orientacao: '' },
    { key: 'decision_visibility_max', label: 'Auxílio visibility max', orientacao: '' },
    { key: 'observacoes', label: 'Observações', orientacao: '' }
  ];

  // Schema exato da aba PARAMETROS (A1:D16) do modelo oficial do Portal do Comandante
  const BPME_PORTAL_PARAMS = [
    { key: 'bpme.standard', label: 'BPME padrão', letter: 'a', re: /\bbpme\s+padr[aã]o\b/i },
    { key: 'pressure.atmospheric', label: 'Pressão atmosférica', letter: 'b', re: /press[aã]o\s+atmosf[eé]rica/i },
    { key: 'humidity.relative_air', label: 'Umidade relativa do ar', letter: 'c', re: /umidade\s+relativa/i },
    { key: 'clouds.lowest_base_height', label: 'Altura da base da nuvem mais baixa', letter: 'd', re: /altura\s+da\s+base\s+da\s+nuvem|base\s+das?\s+nuven/i },
    { key: 'temperature.sea_surface', label: 'Temperatura da superfície do mar', letter: 'e', re: /temperatura\s+da\s+superf[ií]cie\s+do\s+mar|\btsm\b/i },
    { key: 'currents.maritime', label: 'Corrente marítima', letter: 'f', re: /corrente\s+mar[ií]tima|correntes?\s+superficiais?/i },
    { key: 'waves.period', label: 'Período da onda', letter: 'g', re: /per[ií]odo\s+da\s+onda/i },
    { key: 'products.numerical', label: 'Produtos numéricos', letter: 'h', re: /produtos?\s+num[eé]ricos?/i },
    { key: 'decision_support', label: 'Auxílio à decisão', letter: 'i', re: /aux[ií]lio\s+[aà]\s+decis[aã]o/i },
    { key: 'turbulence.level', label: 'Nível de turbulência', letter: 'j', re: /n[ií]vel\s+de\s+turbul[eê]ncia|turbul[eê]ncia/i },
    { key: 'vertical_section', label: 'Corte vertical', letter: 'k', re: /corte\s+vertical/i },
    { key: 'chart.synoptic', label: 'Carta sinótica', letter: 'l', re: /carta\s+sin[oó]tica/i },
    { key: 'surf.characteristics', label: 'Características da arrebentação', letter: 'm', re: /arrebenta[cç][aã]o/i },
    { key: 'image.satellite', label: 'Imagem de satélite', letter: 'n', re: /imagem\s+de\s+sat[eé]lite/i },
    { key: 'other', label: 'Outros', letter: 'o', re: /\boutros?\b/i }
  ];

  // Schema exato da aba POSICOES (A1:L1)
  const BPME_POSICOES_COLS = [
    'DATA_HORA_UTC',
    'LATITUDE_1_NORTE',
    'LONGITUDE_1_OESTE',
    'LATITUDE_2_SUL',
    'LONGITUDE_2_LESTE',
    'LATITUDE_3',
    'LONGITUDE_3',
    'LATITUDE_4',
    'LONGITUDE_4',
    'VELOCIDADE_NOS',
    'RAIO_DE_INCERTEZA_MN',
    'FIM_PONTO_UTC'
  ];

  // Limites oficiais METAREA V e Subáreas (importados de APP_SOL_BPME.html)
  const METAREA_V_OUTER = [
    [7.0, -51.5], [7.0, -20.0], [-35.8333, -20.0], [-35.8333, -50.0], [-33.75, -53.37]
  ];

  const METAREA_SUBAREA_LINES = [
    [[-33.75, -53.37], [-35.8333, -50.0]],
    [[-28.6, -48.82], [-28.6, -43.5]],
    [[-28.6, -47.2], [-25.8, -45.2], [-23.0, -40.8]],
    [[-23.0, -42.0], [-23.0, -37.5]],
    [[-28.6, -43.5], [-26.0, -40.5], [-23.0, -37.5]],
    [[-17.75, -39.25], [-17.75, -35.5]],
    [[-8.0, -34.85], [-8.0, -31.5]],
    [[-2.5, -44.25], [1.5, -42.5]],
    [[4.33, -51.5], [7.0, -50.0]],
    [[-35.8333, -50.0], [-28.6, -43.5], [-23.0, -37.5], [-17.75, -35.5], [-12.0, -33.5], [-8.0, -31.5], [-3.0, -33.0], [1.5, -42.5], [7.0, -50.0]]
  ];

  const METAREA_V_LIMITS = { latMin: -35.8333, latMax: 7.0, lonMin: -54.0, lonMax: -20.0 };

  // Polígonos marítimos oficiais NORMAM-701 (mesma geometria de 15-comp-motor-colab-v44.js)
  // Usados para detecção de troca de Subárea METAREA V e proteção anti-terra na Derrota Meteorológica
  const SMM_BPME_SUBAREAS_POLY = {
    ALFA: [[-53.37, -33.73], [-48.00, -35.83], [-43.00, -31.00], [-48.82, -28.60], [-49.72, -29.33], [-50.20, -30.18], [-52.10, -32.03]],
    CHARLIE: [[-48.82, -28.60], [-42.00, -23.01], [-43.17, -22.95], [-44.71, -23.22], [-46.33, -23.96], [-47.92, -25.01], [-48.50, -25.52], [-48.66, -26.90], [-48.55, -27.60]],
    BRAVO: [[-48.82, -28.60], [-43.00, -31.00], [-38.00, -26.00], [-42.00, -23.01]],
    DELTA: [[-42.00, -23.01], [-38.00, -26.00], [-33.00, -21.00], [-39.20, -17.77], [-39.75, -18.71], [-40.29, -20.31], [-41.05, -22.04]],
    ECHO: [[-39.20, -17.77], [-33.00, -21.00], [-33.00, -15.00], [-38.53, -13.02], [-39.03, -14.79], [-39.06, -16.45]],
    FOXTROT: [[-38.53, -13.02], [-33.00, -15.00], [-29.00, -3.00], [-35.20, -5.75], [-34.87, -8.05], [-35.73, -9.66], [-37.05, -10.95]],
    GOLF: [[-35.20, -5.75], [-29.00, -3.00], [-38.00, 2.00], [-44.30, -2.48], [-41.77, -2.90], [-38.52, -3.72], [-35.48, -5.16]],
    HOTEL: [[-44.30, -2.48], [-38.00, 2.00], [-49.00, 7.00], [-51.55, 4.43], [-49.92, 1.68], [-48.50, -1.45], [-46.10, -1.20]],
    'SUL OCEÂNICA': [[-33.00, -15.00], [-20.00, -15.00], [-20.00, -35.83], [-48.00, -35.83], [-43.00, -31.00], [-38.00, -26.00], [-33.00, -21.00]],
    'NORTE OCEÂNICA': [[-33.00, -15.00], [-20.00, -15.00], [-20.00, 7.00], [-49.00, 7.00], [-38.00, 2.00], [-29.00, -3.00]]
  };

  const BPME_METEO_CFG_LS_KEY = 'smm_bpme_meteo_cfg_v56';

  function carregarPrefsDerrotaMeteoBpmeV56() {
    const def = { enabled: true, radiusNm: 60, respectSubarea: true, exportRadiusCol: false };
    try {
      if (typeof localStorage === 'undefined') return def;
      const raw = localStorage.getItem(BPME_METEO_CFG_LS_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        enabled: p.enabled !== false,
        radiusNm: Math.max(5, Math.min(300, Number(p.radiusNm) || 60)),
        respectSubarea: p.respectSubarea !== false,
        exportRadiusCol: Boolean(p.exportRadiusCol)
      };
    } catch (_) {
      return def;
    }
  }

  function salvarPrefsDerrotaMeteoBpmeV56() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(BPME_METEO_CFG_LS_KEY, JSON.stringify({
        enabled: bpmeUiStateV56.meteoEnabled,
        radiusNm: bpmeUiStateV56.meteoRadiusNm,
        respectSubarea: bpmeUiStateV56.meteoRespectSubarea,
        exportRadiusCol: bpmeUiStateV56.meteoExportRadiusCol
      }));
    } catch (_) {}
  }

  const _initMeteoPrefs = carregarPrefsDerrotaMeteoBpmeV56();

  const MESES_PT = {
    JAN: 1, JANEIRO: 1, FEV: 2, FEVEREIRO: 2, FEB: 2, MAR: 3, MARCO: 3, 'MARÇO': 3,
    ABR: 4, ABRIL: 4, APR: 4, MAI: 5, MAIO: 5, MAY: 5, JUN: 6, JUNHO: 6,
    JUL: 7, JULHO: 7, AGO: 8, AGOSTO: 8, AUG: 8, SET: 9, SETEMBRO: 9, SEP: 9,
    OUT: 10, OUTUBRO: 10, OCT: 10, NOV: 11, NOVEMBRO: 11, DEZ: 12, DEZEMBRO: 12, DEC: 12
  };

  let _leafletLoadPromise = null;

  // Estado local de UI da Central BPME
  const bpmeUiStateV56 = {
    subtab: 'vigor', // 'vigor' | 'digitalizador' | 'stats'
    search: '',
    statusFilter: 'TODOS',
    statsYear: 'ALL',
    statsQuarter: 'ALL',
    statsMonth: 'ALL',
    statsOm: 'ALL',
    statsStatus: 'ALL',
    draft: criarRascunhoBpmeVazioV56(),
    rawInputText: '',
    attachedMedia: null, // { name, mimeType, base64, isImage }
    aiDiag: null,        // { type: 'ok' | 'err' | 'info', msg: '' }
    optimize12kt: true,
    // v56.2: Derrota Meteorológica
    meteoEnabled: _initMeteoPrefs.enabled,
    meteoRadiusNm: _initMeteoPrefs.radiusNm,
    meteoRespectSubarea: _initMeteoPrefs.respectSubarea,
    meteoExportRadiusCol: _initMeteoPrefs.exportRadiusCol,
    posTableView: 'meteo',     // 'meteo' | 'original'
    mapCompareMode: 'both',    // 'both' | 'before' | 'after'
    mapChkHalos: true,
    dirHandle: null,
    dirPermission: 'none', // 'none' | 'granted' | 'prompt'
    autoTimerId: null,
    expiryTimerId: null,
    aiLoading: false,
    lastSourceFile: '',
    // Mapa Náutico (somente visualização)
    mapChkRuler: true,
    mapChkMetarea: true,
    mapChkSubareas: true,
    mapChkPlanned: true,
    leafletReady: false,
    leafletMap: null,
    layerMetarea: null,
    layerSubareas: null,
    layerPlanned: null,
    layerHalos: null,
    layerActive: null,
    layerRuler: null,
    rulerLine: null,
    rulerMarker: null,
    offlineHover: null
  };

  function criarRascunhoBpmeVazioV56() {
    const params = {};
    BPME_PORTAL_PARAMS.forEach((p) => { params[p.key] = p.key === 'bpme.standard' ? 'SIM' : 'NÃO'; });
    return {
      id: '',
      fileKey: '',
      fileName: '',
      solicitante: '',
      documento_origem: '',
      texto_documento_origem: '',
      inicio_previsao_utc: '',
      fim_previsao_utc: '',
      validade_asd: 'NÃO',
      nome_comissao: '',
      referencia_msg: '',
      area_abrangida: '',
      acesso_restrito: 'NÃO',
      canal_recim: 'NÃO',
      recim_para: '',
      recim_info: '',
      canal_email: 'NÃO',
      email_para: '',
      email_copia: '',
      email_assunto: '',
      canal_whatsapp: 'NÃO',
      outros_produtos: '',
      horizonte_24_48: 'SIM',
      horizonte_72: 'NÃO',
      horizonte_96: 'NÃO',
      horario_limite_transmissao: 'PADRÃO',
      decision_wind_min: '',
      decision_wind_max: '',
      decision_waves_min: '',
      decision_waves_max: '',
      decision_visibility_min: '',
      decision_visibility_max: '',
      observacoes: '',
      parametros: params,
      posicoesPlanejadas: [],
      posicoes: [],
      status: 'AGUARDANDO',
      cancelada: false,
      diasPrevisao: 0,
      dentroMetareaV: true,
      updatedAt: ''
    };
  }

  function escHtmlBpme(s) {
    if (typeof global.escapeHtml === 'function') return global.escapeHtml(String(s == null ? '' : s));
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function escXmlBpme(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function normalizarTextoBuscaBpme(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  }

  function garantirEstadoBpmeAcervoV56() {
    if (typeof global.state !== 'object' || !global.state) {
      return { items: [], folderMeta: { name: '', networkPathHint: '', lastSyncIso: '', autoIntervalMin: 0, lastSummary: '' }, updatedAt: '' };
    }
    if (!global.state.bpmeAcervoV56 || typeof global.state.bpmeAcervoV56 !== 'object') {
      global.state.bpmeAcervoV56 = {
        items: [],
        folderMeta: { name: '', networkPathHint: '', lastSyncIso: '', autoIntervalMin: 0, lastSummary: '' },
        updatedAt: ''
      };
    }
    if (!Array.isArray(global.state.bpmeAcervoV56.items)) global.state.bpmeAcervoV56.items = [];
    if (!global.state.bpmeAcervoV56.folderMeta || typeof global.state.bpmeAcervoV56.folderMeta !== 'object') {
      global.state.bpmeAcervoV56.folderMeta = { name: '', networkPathHint: '', lastSyncIso: '', autoIntervalMin: 0, lastSummary: '' };
    }
    return global.state.bpmeAcervoV56;
  }

  /* ==========================================================================
     1. DATAS UTC, EXPIRAÇÃO AUTOMÁTICA & CONVERSÃO EXCEL SERIAL
     ========================================================================== */
  function corrigirAnoTypoBpme(anoStr, fallbackYear) {
    const dig = String(anoStr || '').replace(/\D/g, '');
    if (!dig) return fallbackYear || new Date().getUTCFullYear();
    if (dig.length === 2) return 2000 + parseInt(dig, 10);
    if (dig.length === 5 && /^202\d{2}$/.test(dig)) return parseInt('20' + dig.slice(-2), 10);
    const n = parseInt(dig.slice(0, 4), 10);
    if (n >= 2015 && n <= 2099) return n;
    return fallbackYear || new Date().getUTCFullYear();
  }

  function formatarDataHoraUtcBpme(dt) {
    if (!(dt instanceof Date) || isNaN(dt.getTime())) return '';
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const yy = dt.getUTCFullYear();
    const hh = String(dt.getUTCHours()).padStart(2, '0');
    const mi = String(dt.getUTCMinutes()).padStart(2, '0');
    return `${dd}/${mm}/${yy} ${hh}:${mi}`;
  }

  function parsearDataHoraUtcBpme(str, fallbackYear) {
    const raw = String(str || '').trim();
    if (!raw || /^(ASD|A\s*SER\s*DEFINID|SEM\s*DATA|-)$/i.test(raw)) return null;
    let m = raw.match(/(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2}))?/);
    if (m) {
      const dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)));
      return isNaN(dt.getTime()) ? null : dt;
    }
    m = raw.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,5})(?:[^\d]{0,12}(\d{1,2})(?::|h|H)(\d{2})?)?/);
    if (m) {
      const ano = corrigirAnoTypoBpme(m[3], fallbackYear);
      const hh = m[4] != null ? Math.min(23, +m[4]) : 0;
      const mi = m[5] != null ? Math.min(59, +m[5]) : 0;
      const dt = new Date(Date.UTC(ano, +m[2] - 1, +m[1], hh, mi));
      return isNaN(dt.getTime()) ? null : dt;
    }
    m = raw.match(/(\d{2})(\d{2})(\d{2})Z?\s*[\/\s\-]?\s*([A-ZÇ]{3,9})\s*[\/\s\-]?\s*(\d{2,5})/i);
    if (m) {
      const mes = MESES_PT[normalizarTextoBuscaBpme(m[4]).slice(0, 3)] || MESES_PT[normalizarTextoBuscaBpme(m[4])];
      if (mes) {
        const ano = corrigirAnoTypoBpme(m[5], fallbackYear);
        const dt = new Date(Date.UTC(ano, mes - 1, +m[1], Math.min(23, +m[2]), Math.min(59, +m[3])));
        return isNaN(dt.getTime()) ? null : dt;
      }
    }
    m = raw.match(/(\d{1,2})\s*(?:de\s+)?([A-ZÇ]{3,9})\s*(?:de\s+)?(\d{2,5})(?:[^\d]{0,10}(\d{1,2})(?::|h)(\d{2}))?/i);
    if (m) {
      const mes = MESES_PT[normalizarTextoBuscaBpme(m[2]).slice(0, 3)] || MESES_PT[normalizarTextoBuscaBpme(m[2])];
      if (mes) {
        const ano = corrigirAnoTypoBpme(m[3], fallbackYear);
        const dt = new Date(Date.UTC(ano, mes - 1, +m[1], +(m[4] || 0), +(m[5] || 0)));
        return isNaN(dt.getTime()) ? null : dt;
      }
    }
    m = raw.match(/(\d{1,2})\/(\d{1,2})(?:\s+(\d{1,2})(?::|h)(\d{2}))?/);
    if (m && fallbackYear) {
      const dt = new Date(Date.UTC(fallbackYear, +m[2] - 1, +m[1], +(m[3] || 0), +(m[4] || 0)));
      return isNaN(dt.getTime()) ? null : dt;
    }
    return null;
  }

  function dataUtcParaExcelSerialBpme(dtOrStr) {
    const dt = dtOrStr instanceof Date ? dtOrStr : parsearDataHoraUtcBpme(dtOrStr);
    if (!dt || isNaN(dt.getTime())) return null;
    const excelEpochMs = Date.UTC(1899, 11, 30, 0, 0, 0);
    return (dt.getTime() - excelEpochMs) / 86400000;
  }

  function excelSerialParaDataUtcBpme(serial) {
    const n = Number(serial);
    if (!Number.isFinite(n) || n < 20000 || n > 90000) return null;
    const excelEpochMs = Date.UTC(1899, 11, 30, 0, 0, 0);
    return new Date(Math.round(excelEpochMs + n * 86400000));
  }

  function dayUtcMsBpme(dt) {
    return Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
  }

  function formatarDiaBrUtcBpme(ms) {
    if (!Number.isFinite(ms)) return '';
    const dt = new Date(ms);
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${dt.getUTCFullYear()}`;
  }

  function formatarDiaCurtoUtcBpme(ms) {
    if (!Number.isFinite(ms)) return '';
    const dt = new Date(ms);
    return `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
  }

  function formatarDiaHoraUtcMsBpme(dayMs, hh, mm) {
    const dt = new Date(dayMs);
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    const mo = String(dt.getUTCMonth() + 1).padStart(2, '0');
    return `${dd}/${mo}/${dt.getUTCFullYear()} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  // Regra operacional SMM (v56.4): envios iniciam 48h antes do início da previsão
  // e encerram 24h antes do término (último envio = somente 24h; encerra na data de término).
  function calcularJanelaEnvioBpmeV56(reg, refNow) {
    const now = refNow instanceof Date ? refNow : new Date();
    const dtIni = parsearDataHoraUtcBpme(reg && reg.inicio_previsao_utc);
    const dtFim = parsearDataHoraUtcBpme(reg && reg.fim_previsao_utc);
    const isAsd = String((reg && reg.validade_asd) || '').toUpperCase() === 'SIM' || /\bASD\b/i.test(String((reg && reg.fim_previsao_utc) || ''));
    const isFixa = String((reg && reg.cat) || '').toUpperCase() === 'FIXA' || /\bFIXA\b/i.test(String((reg && reg.fim_previsao_utc) || ''));

    const iniDayMs = dtIni ? dayUtcMsBpme(dtIni) : null;
    const fimDayMs = (!isAsd && !isFixa && dtFim) ? dayUtcMsBpme(dtFim) : null;
    const envioInicioMs = iniDayMs != null ? (iniDayMs - 2 * 86400000) : null;
    const ultimoEnvioMs = fimDayMs != null ? (fimDayMs - 1 * 86400000) : null;
    const todayMs = dayUtcMsBpme(now);

    return {
      dtIni,
      dtFim,
      isAsd,
      isFixa,
      iniDayMs,
      fimDayMs,
      envioInicioMs,
      ultimoEnvioMs,
      todayMs,
      envioInicioStr: envioInicioMs != null ? formatarDiaBrUtcBpme(envioInicioMs) : '',
      ultimoEnvioStr: ultimoEnvioMs != null ? formatarDiaBrUtcBpme(ultimoEnvioMs) : '',
      fimDiaStr: fimDayMs != null ? formatarDiaBrUtcBpme(fimDayMs) : '',
      envioInicioCurto: envioInicioMs != null ? formatarDiaCurtoUtcBpme(envioInicioMs) : '',
      ultimoEnvioCurto: ultimoEnvioMs != null ? formatarDiaCurtoUtcBpme(ultimoEnvioMs) : ''
    };
  }

  function calcularStatusEDiasBpmeV56(reg, refNow) {
    const now = refNow instanceof Date ? refNow : new Date();
    const j = calcularJanelaEnvioBpmeV56(reg, now);
    const { dtIni, dtFim, isAsd, iniDayMs, fimDayMs, envioInicioMs, ultimoEnvioMs, todayMs } = j;

    let dias = 0;
    if (dtIni && dtFim && dtFim.getTime() >= dtIni.getTime()) {
      dias = Math.max(1, Math.round(((dtFim.getTime() - dtIni.getTime()) / 86400000) * 10) / 10);
    } else if (dtIni && isAsd) {
      dias = Math.max(1, Math.round(((Math.max(now.getTime(), dtIni.getTime()) - dtIni.getTime()) / 86400000) * 10) / 10);
    }

    let status = 'AGUARDANDO';
    if (reg.cancelada || /\bCANCELAD[OA]\b/i.test(String(reg.fileName || '') + ' ' + String(reg.observacoes || ''))) {
      status = 'CANCELADA';
    } else if (reg.status === 'ENCERRADA' && reg._forcadoEncerrada) {
      status = 'ENCERRADA';
    } else if (envioInicioMs != null && fimDayMs != null) {
      if (todayMs < envioInicioMs) status = 'AGUARDANDO';
      else if (todayMs >= fimDayMs) status = 'ENCERRADA';
      else status = 'EM_VIGOR';
    } else if (envioInicioMs != null) {
      status = todayMs < envioInicioMs ? 'AGUARDANDO' : 'EM_VIGOR';
    } else if (fimDayMs != null) {
      status = todayMs >= fimDayMs ? 'ENCERRADA' : 'EM_VIGOR';
    }

    const ultimoEnvio24h = status === 'EM_VIGOR' && ultimoEnvioMs != null && todayMs === ultimoEnvioMs;
    const envioAntecipado48h = status === 'EM_VIGOR' && iniDayMs != null && todayMs < iniDayMs;

    return {
      status,
      diasPrevisao: dias,
      ultimoEnvio24h,
      envioAntecipado48h,
      envioInicioStr: j.envioInicioStr,
      ultimoEnvioStr: j.ultimoEnvioStr,
      envioInicioCurto: j.envioInicioCurto,
      ultimoEnvioCurto: j.ultimoEnvioCurto,
      envioInicioMs,
      ultimoEnvioMs,
      fimDayMs
    };
  }

  // Reavalia prazos em tempo real (v56.4):
  // - Promove AGUARDANDO -> EM_VIGOR 48h antes do início da previsão
  // - Sinaliza Término - 24h como ÚLTIMO ENVIO (SÓ 24h)
  // - Encerra automaticamente na data de Término (sai de Em Vigor / Checklist preservando Histórico)
  function reavaliarPrazosBpmeV56(nowRef) {
    const now = nowRef instanceof Date ? nowRef : new Date();
    const todayMs = dayUtcMsBpme(now);
    const acervo = garantirEstadoBpmeAcervoV56();
    let changed = false;
    const keysToRemoveFromPlantao = new Set();

    acervo.items.forEach((it) => {
      if (it.status === 'CANCELADA') {
        it.ultimoEnvio24h = false;
        it.envioAntecipado48h = false;
        keysToRemoveFromPlantao.add(chaveCanonicaBpmeV56(it));
        return;
      }
      const prevStatus = it.status;
      const prevUlt = Boolean(it.ultimoEnvio24h);
      const prevAnt = Boolean(it.envioAntecipado48h);
      const calc = calcularStatusEDiasBpmeV56(it, now);
      it.diasPrevisao = calc.diasPrevisao;
      it.ultimoEnvio24h = calc.ultimoEnvio24h;
      it.envioAntecipado48h = calc.envioAntecipado48h;
      it.envioInicioStr = calc.envioInicioStr;
      it.ultimoEnvioStr = calc.ultimoEnvioStr;
      if (calc.status !== prevStatus || calc.ultimoEnvio24h !== prevUlt || calc.envioAntecipado48h !== prevAnt) {
        it.status = calc.status;
        it.updatedAt = now.toISOString();
        changed = true;
      }
      if (it.status === 'ENCERRADA') {
        keysToRemoveFromPlantao.add(chaveCanonicaBpmeV56(it));
      }
    });

    if (typeof global.state === 'object' && global.state && Array.isArray(global.state.bpmes)) {
      if (!Array.isArray(global.state.bpmesExpiredLog)) global.state.bpmesExpiredLog = [];
      const expMap = new Map();
      const expLogKey = (x) => String(x?.bpmeV56Key || `${String(x?.sol || '').trim().toUpperCase()}|${String(x?.termino || '').trim()}`);
      global.state.bpmesExpiredLog.forEach((x) => {
        if (!x || !x.sol) return;
        expMap.set(expLogKey(x), x);
      });
      const registrarExpirada = (b) => {
        if (!b || !b.sol) return;
        const k = expLogKey(b);
        expMap.set(k, {
          ...JSON.parse(JSON.stringify(b)),
          expiredAt: now.toISOString(),
          source: b.bpmeV56Key ? 'acervo' : 'manual'
        });
      };

      const beforeLen = global.state.bpmes.length;
      global.state.bpmes = global.state.bpmes.filter((b) => {
        if (b.bpmeV56Key && keysToRemoveFromPlantao.has(b.bpmeV56Key)) {
          registrarExpirada(b);
          return false;
        }
        // Remove BPMEs vinculadas cuja data de término chegou (nunca remove FIXA ou ASD)
        if (b.bpmeV56Key && b.cat !== 'FIXA' && !/\bASD\b/i.test(String(b.termino || ''))) {
          const dtF = parsearDataHoraUtcBpme(b.termino);
          if (dtF && todayMs >= dayUtcMsBpme(dtF)) {
            registrarExpirada(b);
            return false;
          }
        }
        return true;
      });
      // Poda registro de vencidas mantendo janela ampla (15 dias) para consulta "Vencidas (3d)"
      global.state.bpmesExpiredLog = Array.from(expMap.values()).filter((x) => {
        const dtF = parsearDataHoraUtcBpme(x.termino);
        if (!dtF) {
          const exMs = Date.parse(x.expiredAt || '');
          return !isNaN(exMs) && (todayMs - exMs) <= 15 * 86400000;
        }
        const diffDays = Math.floor((todayMs - dayUtcMsBpme(dtF)) / 86400000);
        return diffDays >= 0 && diffDays <= 15;
      });
      if (global.state.bpmes.length !== beforeLen) changed = true;

      // Normaliza categoria legada 'AGUARDANDO' e atualiza sinalizador de entrada automática (-48h)
      global.state.bpmes.forEach((b) => {
        if (b.cat === 'AGUARDANDO') {
          b.cat = b.targetCat || 'ESPECIAL';
          b.inControl = b.inControl !== false;
          changed = true;
        }
        const dtI = parsearDataHoraUtcBpme(b.inicio);
        if (dtI) {
          const waiting = todayMs < (dayUtcMsBpme(dtI) - 2 * 86400000);
          if (b.pendingAutoStart && !waiting) {
            b.pendingAutoStart = false;
            b.inControl = true;
            changed = true;
          } else if (waiting && !b.pendingAutoStart) {
            b.pendingAutoStart = true;
            changed = true;
          }
        }
      });

      // Garante sincronia de entrada em vigor no quadro do plantão a partir do acervo
      acervo.items.forEach((it) => {
        if (it.status !== 'EM_VIGOR') return;
        const k = chaveCanonicaBpmeV56(it);
        const match = global.state.bpmes.find((b) => b.bpmeV56Key === k);
        if (match && (match.cat === 'AGUARDANDO' || match.pendingAutoStart)) {
          match.cat = match.targetCat || 'ESPECIAL';
          match.pendingAutoStart = false;
          changed = true;
        } else if (!match) {
          sincronizarAcervoComQuadroPlantaoBpmeV56([it]);
          changed = true;
        }
      });
    }

    if (changed) {
      atualizarBadgesBpmeV56();
      if (typeof global.salvarEstado === 'function') {
        try { global.salvarEstado(); } catch (_) {}
      }
    }
    return changed;
  }

  /* ==========================================================================
     2. MOTOR DE COORDENADAS NÁUTICAS, DERROTAS & OTIMIZADOR >= 12 KT
     ========================================================================== */
  function dmsParaDecimalBpme(deg, min, sec, hemi) {
    const d = Math.abs(parseFloat(deg) || 0);
    const m = Math.abs(parseFloat(String(min || '0').replace(',', '.')) || 0);
    const s = Math.abs(parseFloat(String(sec || '0').replace(',', '.')) || 0);
    let val = d + m / 60 + s / 3600;
    const h = String(hemi || '').toUpperCase();
    if (h === 'S' || h === 'W' || h === 'O') val = -val;
    return Math.round(val * 100000) / 100000;
  }

  function decimalParaDmsBpme(val, isLat) {
    const n = Number(val);
    if (!Number.isFinite(n)) return '';
    const hemi = isLat ? (n < 0 ? 'S' : 'N') : (n < 0 ? 'W' : 'E');
    const abs = Math.abs(n);
    let d = Math.floor(abs);
    const mFloat = (abs - d) * 60;
    let m = Math.floor(mFloat);
    let s = Math.round((mFloat - m) * 60);
    if (s >= 60) { s = 0; m += 1; }
    if (m >= 60) { m = 0; d += 1; }
    const padD = String(d).padStart(isLat ? 2 : 3, '0');
    const padM = String(m).padStart(2, '0');
    const padS = String(s).padStart(2, '0');
    return `${padD}°${padM}'${padS}"${hemi}`;
  }

  function haversineNmBpme(lat1, lon1, lat2, lon2) {
    const R = 3440.065;
    const toRad = (v) => (v * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  function bearingDegBpme(lat1, lon1, lat2, lon2) {
    const toRad = (v) => (v * Math.PI) / 180;
    const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
    const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  }

  function parsearCoordenadaUnicaBpme(raw, isLat) {
    const s = String(raw || '').trim()
      .replace(/[º˚]/g, '°')
      .replace(/[’′`´]/g, "'")
      .replace(/[”″]/g, '"')
      .replace(/''/g, '"');
    if (!s) return null;
    if (/^[+-]?\d{1,3}(?:[.,]\d+)?$/.test(s)) {
      const n = parseFloat(s.replace(',', '.'));
      if (isLat && Math.abs(n) <= 90) return n;
      if (!isLat && Math.abs(n) <= 180) return n;
    }
    let m = s.match(/(\d{1,3})\s*°\s*(\d{1,2}(?:[.,]\d+)?)\s*[']\s*(\d{1,2}(?:[.,]\d+)?)?\s*["]?\s*([NSWEOnwseo])?/);
    if (m) {
      const hemi = m[4] || (isLat ? 'S' : 'W');
      return dmsParaDecimalBpme(m[1], m[2], m[3] || 0, hemi);
    }
    m = s.match(/(\d{1,3})\s*°\s*(\d{1,2}(?:[.,]\d+)?)\s*[']?\s*([NSWEOnwseo])/);
    if (m) return dmsParaDecimalBpme(m[1], m[2], 0, m[3]);
    m = s.match(/(\d{1,3}(?:[.,]\d+)?)\s*°?\s*([NSWEOnwseo])/);
    if (m) {
      const v = parseFloat(m[1].replace(',', '.'));
      const h = m[2].toUpperCase();
      return (h === 'S' || h === 'W' || h === 'O') ? -v : v;
    }
    m = s.match(/^(\d{2,3})(\d{2})(\d{2})?([NSWEOnwseo])$/);
    if (m) return dmsParaDecimalBpme(m[1], m[2], m[3] || 0, m[4]);
    return null;
  }

  function estaDentroMetareaVBpme(posicoes) {
    if (!Array.isArray(posicoes) || !posicoes.length) return true;
    let validos = 0;
    let dentro = 0;
    posicoes.forEach((p) => {
      const lat = parsearCoordenadaUnicaBpme(p.LATITUDE_1_NORTE, true);
      const lon = parsearCoordenadaUnicaBpme(p.LONGITUDE_1_OESTE, false);
      if (lat == null || lon == null) return;
      validos++;
      if (lat >= METAREA_V_LIMITS.latMin && lat <= METAREA_V_LIMITS.latMax &&
          lon >= METAREA_V_LIMITS.lonMin && lon <= METAREA_V_LIMITS.lonMax) {
        dentro++;
      }
    });
    if (!validos) return true;
    return dentro > 0;
  }

  function extrairCoordenadasDeTextoBpme(texto, opcoes = {}) {
    const src = String(texto || '')
      .replace(/[º˚]/g, '°')
      .replace(/[’′`´]/g, "'")
      .replace(/[”″]/g, '"')
      .replace(/''/g, '"');
    const fallbackYear = opcoes.fallbackYear || new Date().getUTCFullYear();
    const defaultDtStr = opcoes.defaultDtStr || '';
    const posicoes = [];

    const reBox = /paralelos?\s*(?:de\s*)?(\d{1,2}(?:[.,]\d+)?\s*°?(?:\s*\d{1,2}(?:[.,]\d+)?'?)?\s*[NS])\s*(?:e|a|ao)\s*(\d{1,2}(?:[.,]\d+)?\s*°?(?:\s*\d{1,2}(?:[.,]\d+)?'?)?\s*[NS])[\s\S]{0,60}?meridianos?\s*(?:de\s*)?(\d{1,3}(?:[.,]\d+)?\s*°?(?:\s*\d{1,2}(?:[.,]\d+)?'?)?\s*[WEO])\s*(?:e|a|ao)\s*(\d{1,3}(?:[.,]\d+)?\s*°?(?:\s*\d{1,2}(?:[.,]\d+)?'?)?\s*[WEO])/gi;
    let mb;
    while ((mb = reBox.exec(src))) {
      const latA = parsearCoordenadaUnicaBpme(mb[1], true);
      const latB = parsearCoordenadaUnicaBpme(mb[2], true);
      const lonA = parsearCoordenadaUnicaBpme(mb[3], false);
      const lonB = parsearCoordenadaUnicaBpme(mb[4], false);
      if (latA != null && latB != null && lonA != null && lonB != null) {
        posicoes.push({
          DATA_HORA_UTC: defaultDtStr,
          LATITUDE_1_NORTE: decimalParaDmsBpme(Math.max(latA, latB), true),
          LONGITUDE_1_OESTE: decimalParaDmsBpme(Math.min(lonA, lonB), false),
          LATITUDE_2_SUL: decimalParaDmsBpme(Math.min(latA, latB), true),
          LONGITUDE_2_LESTE: decimalParaDmsBpme(Math.max(lonA, lonB), false),
          LATITUDE_3: '', LONGITUDE_3: '', LATITUDE_4: '', LONGITUDE_4: '',
          VELOCIDADE_NOS: '0',
          RAIO_DE_INCERTEZA_MN: '',
          FIM_PONTO_UTC: opcoes.defaultFimStr || ''
        });
      }
    }

    let raioGlobal = '';
    const mRaio = src.match(/raio\s*(?:de\s*)?(\d+(?:[.,]\d+)?)\s*(?:mn|nm|milhas?)/i);
    if (mRaio) raioGlobal = mRaio[1].replace(',', '.');

    let velGlobal = '0';
    const mVel = src.match(/(?:velocidade|vel\.?|speed|sog)\s*(?:de\s*|:|=)?\s*(\d+(?:[.,]\d+)?)\s*(?:n[oó]s?|kts?|kn)/i)
      || src.match(/\b(\d{1,2}(?:[.,]\d+)?)\s*(?:n[oó]s|kts?)\b/i);
    if (mVel) velGlobal = mVel[1].replace(',', '.');

    const lines = src.split(/\r?\n/);
    const rePairGms = /(?:LAT(?:ITUDE)?\.?\s*[:=]?\s*)?(\d{1,2}\s*°\s*\d{1,2}(?:[.,]\d+)?(?:\s*'\s*\d{1,2}(?:[.,]\d+)?\s*"?)?\s*['"]?\s*[NS])\s*[,;\/\-\s|]+(?:LON(?:G|GITUDE)?\.?\s*[:=]?\s*)?(\d{1,3}\s*°\s*\d{1,2}(?:[.,]\d+)?(?:\s*'\s*\d{1,2}(?:[.,]\d+)?\s*"?)?\s*['"]?\s*[WEO])/gi;
    const rePairCompact = /\b(\d{4}(?:\d{2})?[NS])\s*[,;\/\-\s|]+(\d{5}(?:\d{2})?[WEO])\b/gi;
    const rePairDec = /(?:LAT(?:ITUDE)?\.?\s*[:=]?\s*)(-?\d{1,2}[.,]\d{2,6})\s*[,;\/\s|]+(?:LON(?:G|GITUDE)?\.?\s*[:=]?\s*)(-?\d{1,3}[.,]\d{2,6})/gi;
    const rePairNoHemi = /LAT(?:ITUDE)?\.?\s*[:=]?\s*(\d{1,2}\s*°\s*\d{1,2}(?:[.,]\d+)?\s*'?\s*(?:\d{1,2}(?:[.,]\d+)?\s*"?)?)\s*[,;\/\-\s|]+LON(?:G|GITUDE)?\.?\s*[:=]?\s*(\d{1,3}\s*°\s*\d{1,2}(?:[.,]\d+)?\s*'?\s*(?:\d{1,2}(?:[.,]\d+)?\s*"?)?)/gi;

    const seenKeys = new Set();
    let lastLineDate = defaultDtStr;

    lines.forEach((line) => {
      const ln = line.trim();
      if (!ln) return;
      const dtLinha = parsearDataHoraUtcBpme(ln, fallbackYear);
      if (dtLinha) lastLineDate = formatarDataHoraUtcBpme(dtLinha);
      const mLineVel = ln.match(/\b(\d{1,2}(?:[.,]\d+)?)\s*(?:n[oó]s?|kts?|kn)\b/i);
      const velLinha = mLineVel ? mLineVel[1].replace(',', '.') : velGlobal;

      const addPair = (latRaw, lonRaw) => {
        const lat = parsearCoordenadaUnicaBpme(latRaw, true);
        const lon = parsearCoordenadaUnicaBpme(lonRaw, false);
        if (lat == null || lon == null || Math.abs(lat) > 85 || Math.abs(lon) > 180) return;
        const latDms = decimalParaDmsBpme(lat, true);
        const lonDms = decimalParaDmsBpme(lon, false);
        const k = `${lastLineDate}|${latDms}|${lonDms}`;
        if (seenKeys.has(k)) return;
        seenKeys.add(k);
        posicoes.push({
          DATA_HORA_UTC: lastLineDate || defaultDtStr,
          LATITUDE_1_NORTE: latDms,
          LONGITUDE_1_OESTE: lonDms,
          LATITUDE_2_SUL: '', LONGITUDE_2_LESTE: '',
          LATITUDE_3: '', LONGITUDE_3: '', LATITUDE_4: '', LONGITUDE_4: '',
          VELOCIDADE_NOS: velLinha,
          RAIO_DE_INCERTEZA_MN: raioGlobal,
          FIM_PONTO_UTC: ''
        });
      };

      let m;
      rePairGms.lastIndex = 0;
      let matched = false;
      while ((m = rePairGms.exec(ln))) { addPair(m[1], m[2]); matched = true; }
      if (!matched) { rePairCompact.lastIndex = 0; while ((m = rePairCompact.exec(ln))) { addPair(m[1], m[2]); matched = true; } }
      if (!matched) { rePairDec.lastIndex = 0; while ((m = rePairDec.exec(ln))) { addPair(m[1], m[2]); matched = true; } }
      if (!matched) { rePairNoHemi.lastIndex = 0; while ((m = rePairNoHemi.exec(ln))) { addPair(m[1] + 'S', m[2] + 'W'); matched = true; } }
    });

    return posicoes;
  }

  function otimizarDerrotaAltaVelocidadeBpmeV56(posicoes, limiarNos = 12) {
    if (!Array.isArray(posicoes) || posicoes.length <= 4) return posicoes ? posicoes.slice() : [];
    const vels = posicoes.map((p) => parseFloat(String(p.VELOCIDADE_NOS || '0').replace(',', '.')) || 0).filter((v) => v > 0);
    const maxVel = vels.length ? Math.max(...vels) : 0;
    if (maxVel < limiarNos) return posicoes.slice();

    const buckets = new Map();
    const result = [];
    posicoes.forEach((p, idx) => {
      if (idx === 0 || idx === posicoes.length - 1) { result.push(p); return; }
      const dt = parsearDataHoraUtcBpme(p.DATA_HORA_UTC);
      if (!dt) {
        if (idx % Math.max(2, Math.floor(posicoes.length / 10)) === 0) result.push(p);
        return;
      }
      const bk = `${dt.getUTCFullYear()}-${dt.getUTCMonth() + 1}-${dt.getUTCDate()}_${dt.getUTCHours() < 12 ? '00Z' : '12Z'}`;
      if (!buckets.has(bk)) { buckets.set(bk, p); result.push(p); }
    });
    return result;
  }

  /* ==========================================================================
     2B. DERROTA METEOROLÓGICA (v56.2 — AGRUPAMENTO POR RAIO MN + ANTI-TERRA)
     ========================================================================== */
  function pontoEmPoligonoBpme(lon, lat, poly) {
    if (!Array.isArray(poly) || poly.length < 3) return false;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const intersect = ((yi > lat) !== (yj > lat)) &&
        (lon < ((xj - xi) * (lat - yi)) / ((yj - yi) || 1e-12) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function identificarSubareaMetareaVBpmeV56(lat, lon) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '';
    const keys = Object.keys(SMM_BPME_SUBAREAS_POLY);
    for (let i = 0; i < keys.length; i++) {
      if (pontoEmPoligonoBpme(lon, lat, SMM_BPME_SUBAREAS_POLY[keys[i]])) return keys[i];
    }
    return '';
  }

  function gerarDerrotaMeteorologicaBpmeV56(posicoesOriginais, cfg = {}) {
    const src = Array.isArray(posicoesOriginais) ? posicoesOriginais : [];
    const radiusNm = Math.max(5, Math.min(300, Number(cfg.radiusNm != null ? cfg.radiusNm : bpmeUiStateV56.meteoRadiusNm) || 60));
    const respectSubarea = cfg.respectSubarea !== undefined ? Boolean(cfg.respectSubarea) : Boolean(bpmeUiStateV56.meteoRespectSubarea);
    const exportRadiusCol = cfg.exportRadiusCol !== undefined ? Boolean(cfg.exportRadiusCol) : Boolean(bpmeUiStateV56.meteoExportRadiusCol);
    const ensureDaily = cfg.ensureDaily !== false;
    const dtPrevIni = cfg.inicioPrevisaoUtc instanceof Date ? cfg.inicioPrevisaoUtc : parsearDataHoraUtcBpme(cfg.inicioPrevisaoUtc);
    const dtPrevFim = cfg.fimPrevisaoUtc instanceof Date ? cfg.fimPrevisaoUtc : parsearDataHoraUtcBpme(cfg.fimPrevisaoUtc);

    if (!src.length) {
      return {
        pontos: [],
        stats: { originais: 0, meteorologicos: 0, reducaoPct: 0, raioNm: radiusNm, areasUnicas: 0, diasCobertos: 0, pontosCompletados: 0, coberturaDiariaOk: true }
      };
    }

    // Separa geometrias explícitas (polígonos e círculos declarados sem expansão multi-dia) dos pontos de derrota
    const especiais = [];
    const pontosRota = [];
    const hasMultiDayPeriod = Boolean(dtPrevIni && dtPrevFim && dayUtcMsBpme(dtPrevFim) > dayUtcMsBpme(dtPrevIni));

    src.forEach((pt, idx) => {
      const isPoly = Boolean((pt.LATITUDE_2_SUL && pt.LONGITUDE_2_LESTE) || (pt.LATITUDE_3 && pt.LONGITUDE_3));
      const raioDecl = parseFloat(String(pt.RAIO_DE_INCERTEZA_MN || '0').replace(',', '.')) || 0;
      const isExplicitCircle = !isPoly && raioDecl > 0 && src.length <= 3 && !hasMultiDayPeriod;
      const lat = parsearCoordenadaUnicaBpme(pt.LATITUDE_1_NORTE, true);
      const lon = parsearCoordenadaUnicaBpme(pt.LONGITUDE_1_OESTE, false);
      const dt = parsearDataHoraUtcBpme(pt.DATA_HORA_UTC);
      if (isPoly || isExplicitCircle || lat == null || lon == null) {
        especiais.push({ ts: dt ? dt.getTime() : idx, item: Object.assign({}, pt) });
      } else {
        pontosRota.push({
          orig: pt,
          idx,
          lat,
          lon,
          ts: dt ? dt.getTime() : null,
          vel: parseFloat(String(pt.VELOCIDADE_NOS || '0').replace(',', '.')) || 0,
          subarea: identificarSubareaMetareaVBpmeV56(lat, lon),
          clusterIdx: -1
        });
      }
    });

    // Ordena cronologicamente quando todos possuem timestamp
    if (pontosRota.length > 1 && pontosRota.every((p) => p.ts != null)) {
      pontosRota.sort((a, b) => a.ts - b.ts);
    }

    // 1) Agrupamento espacial por raio MN + Subárea METAREA V
    const clusters = [];
    let current = null;

    const podeEntrarNoCluster = (cluster, cand) => {
      if (respectSubarea) {
        const subA = cluster.subarea || '';
        const subB = cand.subarea || '';
        if (subA && subB && subA !== subB) return false;
      }
      const n = cluster.members.length + 1;
      const newLat = (cluster.sumLat + cand.lat) / n;
      const newLon = (cluster.sumLon + cand.lon) / n;
      if (haversineNmBpme(newLat, newLon, cand.lat, cand.lon) > radiusNm) return false;
      for (let i = 0; i < cluster.members.length; i++) {
        if (haversineNmBpme(newLat, newLon, cluster.members[i].lat, cluster.members[i].lon) > radiusNm) return false;
      }
      return true;
    };

    pontosRota.forEach((p) => {
      if (!current) {
        current = { id: clusters.length, members: [p], sumLat: p.lat, sumLon: p.lon, subarea: p.subarea };
        return;
      }
      if (podeEntrarNoCluster(current, p)) {
        current.members.push(p);
        current.sumLat += p.lat;
        current.sumLon += p.lon;
        if (!current.subarea && p.subarea) current.subarea = p.subarea;
      } else {
        clusters.push(current);
        current = { id: clusters.length, members: [p], sumLat: p.lat, sumLon: p.lon, subarea: p.subarea };
      }
    });
    if (current) clusters.push(current);

    // 2) Calcula coordenada comum + proteção anti-terra de cada cluster
    const clusterInfos = clusters.map((cl, cIdx) => {
      const m = cl.members;
      m.forEach((x) => { x.clusterIdx = cIdx; });
      const avgLat = cl.sumLat / m.length;
      const avgLon = cl.sumLon / m.length;

      let nearest = m[0];
      let minDist = haversineNmBpme(avgLat, avgLon, m[0].lat, m[0].lon);
      for (let i = 1; i < m.length; i++) {
        const d = haversineNmBpme(avgLat, avgLon, m[i].lat, m[i].lon);
        if (d < minDist) { minDist = d; nearest = m[i]; }
      }

      const anyInMetareaSea = m.some((x) => Boolean(x.subarea));
      const centroidSubarea = identificarSubareaMetareaVBpmeV56(avgLat, avgLon);
      const fellOnLand = anyInMetareaSea && !centroidSubarea;
      const tooFarFromTrack = m.length > 1 && minDist > radiusNm * 0.35;
      const useFallback = m.length === 1 ? false : (fellOnLand || tooFarFromTrack);

      const chosenLat = useFallback ? nearest.lat : avgLat;
      const chosenLon = useFallback ? nearest.lon : avgLon;
      const chosenSubarea = useFallback ? (nearest.subarea || cl.subarea || '') : (centroidSubarea || cl.subarea || '');

      let maxDistNm = 0;
      m.forEach((x) => {
        const d = haversineNmBpme(chosenLat, chosenLon, x.lat, x.lon);
        if (d > maxDistNm) maxDistNm = d;
      });
      const raioRealNm = Math.ceil(maxDistNm);
      const vels = m.map((x) => x.vel).filter((v) => v > 0);
      const velRep = vels.length ? String(Math.round((vels.reduce((s, v) => s + v, 0) / vels.length) * 10) / 10) : '0';

      return {
        id: cIdx,
        members: m,
        chosenLat,
        chosenLon,
        chosenSubarea,
        raioRealNm,
        useFallback,
        velRep,
        anyInMetareaSea
      };
    });

    const montarItemMeteo = (dtStr, lat, lon, info, extras = {}) => ({
      DATA_HORA_UTC: dtStr,
      LATITUDE_1_NORTE: decimalParaDmsBpme(lat, true),
      LONGITUDE_1_OESTE: decimalParaDmsBpme(lon, false),
      LATITUDE_2_SUL: '',
      LONGITUDE_2_LESTE: '',
      LATITUDE_3: '',
      LONGITUDE_3: '',
      LATITUDE_4: '',
      LONGITUDE_4: '',
      VELOCIDADE_NOS: extras.velRep != null ? extras.velRep : (info ? info.velRep : '0'),
      RAIO_DE_INCERTEZA_MN: exportRadiusCol ? String(Math.max(1, (info && info.raioRealNm) || Math.round(radiusNm))) : '',
      FIM_PONTO_UTC: extras.fimStr || '',
      _qtdOriginais: info ? info.members.length : 1,
      _qtdNoDia: extras.qtdNoDia != null ? extras.qtdNoDia : 1,
      _raioRealNm: info ? info.raioRealNm : 0,
      _raioCfgNm: radiusNm,
      _subarea: extras.subarea !== undefined ? extras.subarea : (info ? info.chosenSubarea : ''),
      _usouFallbackPontoReal: extras.useFallback !== undefined ? extras.useFallback : Boolean(info && info.useFallback),
      _clusterId: info ? info.id : -1,
      _origemDiaria: extras.origemDiaria || 'original',
      _completadoAuto: Boolean(extras.completadoAuto),
      _diaUtc: extras.diaUtc || ''
    });

    // 3) Cobertura Diária Obrigatória (>= 1 ponto por dia para Hoje / +24h / +48h)
    const timedPts = pontosRota.filter((p) => p.ts != null);
    const untimedPts = pontosRota.filter((p) => p.ts == null);
    const meteorologicos = [];
    let diasCobertos = 0;
    let pontosCompletados = 0;

    if (ensureDaily && timedPts.length > 0) {
      const byDay = new Map();
      let minDayMs = Infinity;
      let maxDayMs = -Infinity;

      timedPts.forEach((p) => {
        const dMs = dayUtcMsBpme(new Date(p.ts));
        if (dMs < minDayMs) minDayMs = dMs;
        if (dMs > maxDayMs) maxDayMs = dMs;
        if (!byDay.has(dMs)) byDay.set(dMs, []);
        byDay.get(dMs).push(p);
      });

      // Estende para o período completo de previsão se solicitado (com limite seguro de 180 dias)
      if (dtPrevIni) {
        const iniMs = dayUtcMsBpme(dtPrevIni);
        if (iniMs < minDayMs && Math.round((maxDayMs - iniMs) / 86400000) <= 180) minDayMs = iniMs;
      }
      if (dtPrevFim) {
        const fimMs = dayUtcMsBpme(dtPrevFim);
        if (fimMs > maxDayMs && Math.round((fimMs - minDayMs) / 86400000) <= 180) maxDayMs = fimMs;
      }

      for (let dMs = minDayMs; dMs <= maxDayMs; dMs += 86400000) {
        diasCobertos++;
        const isoDay = new Date(dMs).toISOString().slice(0, 10);
        const dayPts = byDay.get(dMs) || [];

        if (dayPts.length > 0) {
          // Lista clusters distintos visitados nesse dia em ordem cronológica
          const dayClusterIds = [];
          dayPts.forEach((p) => {
            if (!dayClusterIds.length || dayClusterIds[dayClusterIds.length - 1] !== p.clusterIdx) {
              dayClusterIds.push(p.clusterIdx);
            }
          });

          if (dayClusterIds.length === 1) {
            const clInfo = clusterInfos[dayClusterIds[0]];
            const dtStr = (dayPts.length === 1 && dayPts[0].orig.DATA_HORA_UTC)
              ? dayPts[0].orig.DATA_HORA_UTC
              : formatarDiaHoraUtcMsBpme(dMs, 12, 0);
            const origem = dayPts.length === 1
              ? (clInfo.members.length > 1 ? 'mesma_area' : 'original')
              : 'consolidado';
            meteorologicos.push({
              ts: dayPts.length === 1 ? dayPts[0].ts : (dMs + 12 * 3600000),
              item: montarItemMeteo(dtStr, clInfo.chosenLat, clInfo.chosenLon, clInfo, {
                qtdNoDia: dayPts.length,
                origemDiaria: origem,
                diaUtc: isoDay
              })
            });
          } else {
            // Saiu do raio ou trocou de subárea no mesmo dia -> 00:00Z (1º cluster) e 12:00Z (último cluster)
            const clFirst = clusterInfos[dayClusterIds[0]];
            const clLast = clusterInfos[dayClusterIds[dayClusterIds.length - 1]];
            meteorologicos.push({
              ts: dMs,
              item: montarItemMeteo(formatarDiaHoraUtcMsBpme(dMs, 0, 0), clFirst.chosenLat, clFirst.chosenLon, clFirst, {
                qtdNoDia: dayPts.filter((x) => x.clusterIdx === clFirst.id).length,
                origemDiaria: 'transito_00z',
                diaUtc: isoDay
              })
            });
            meteorologicos.push({
              ts: dMs + 12 * 3600000,
              item: montarItemMeteo(formatarDiaHoraUtcMsBpme(dMs, 12, 0), clLast.chosenLat, clLast.chosenLon, clLast, {
                qtdNoDia: dayPts.filter((x) => x.clusterIdx === clLast.id).length,
                origemDiaria: 'transito_12z',
                diaUtc: isoDay
              })
            });
          }
        } else {
          // Dia sem ponto informado (lacuna ou extensão de período) -> garante 1 ponto às 12:00Z
          const targetTs = dMs + 12 * 3600000;
          let prevPt = null;
          let nextPt = null;
          for (let i = 0; i < timedPts.length; i++) {
            if (timedPts[i].ts <= targetTs) prevPt = timedPts[i];
            else if (!nextPt) { nextPt = timedPts[i]; break; }
          }
          pontosCompletados++;

          if (prevPt && nextPt) {
            const clPrev = clusterInfos[prevPt.clusterIdx];
            const clNext = clusterInfos[nextPt.clusterIdx];
            const distClusters = haversineNmBpme(clPrev.chosenLat, clPrev.chosenLon, clNext.chosenLat, clNext.chosenLon);
            if (prevPt.clusterIdx === nextPt.clusterIdx || distClusters <= radiusNm) {
              meteorologicos.push({
                ts: targetTs,
                item: montarItemMeteo(formatarDiaHoraUtcMsBpme(dMs, 12, 0), clPrev.chosenLat, clPrev.chosenLon, clPrev, {
                  qtdNoDia: 0,
                  origemDiaria: 'mesma_area',
                  completadoAuto: true,
                  diaUtc: isoDay
                })
              });
            } else {
              const frac = Math.max(0, Math.min(1, (targetTs - prevPt.ts) / Math.max(1, nextPt.ts - prevPt.ts)));
              let latInt = prevPt.lat + (nextPt.lat - prevPt.lat) * frac;
              let lonInt = prevPt.lon + (nextPt.lon - prevPt.lon) * frac;
              let subInt = identificarSubareaMetareaVBpmeV56(latInt, lonInt);
              let fallbackSea = false;
              if ((prevPt.subarea || nextPt.subarea) && !subInt) {
                const refCl = frac < 0.5 ? clPrev : clNext;
                latInt = refCl.chosenLat;
                lonInt = refCl.chosenLon;
                subInt = refCl.chosenSubarea;
                fallbackSea = true;
              }
              const avgVel = Math.round(((prevPt.vel + nextPt.vel) / 2) * 10) / 10;
              meteorologicos.push({
                ts: targetTs,
                item: montarItemMeteo(formatarDiaHoraUtcMsBpme(dMs, 12, 0), latInt, lonInt, null, {
                  velRep: String(avgVel || 0),
                  subarea: subInt,
                  useFallback: fallbackSea,
                  qtdNoDia: 0,
                  origemDiaria: 'interpolado',
                  completadoAuto: true,
                  diaUtc: isoDay
                })
              });
            }
          } else {
            const refPt = prevPt || nextPt;
            const refCl = clusterInfos[refPt.clusterIdx];
            meteorologicos.push({
              ts: targetTs,
              item: montarItemMeteo(formatarDiaHoraUtcMsBpme(dMs, 12, 0), refCl.chosenLat, refCl.chosenLon, refCl, {
                qtdNoDia: 0,
                origemDiaria: 'extrapolado',
                completadoAuto: true,
                diaUtc: isoDay
              })
            });
          }
        }
      }

      // Se houver pontos sem timestamp misturados, preserva 1 por cluster não coberto
      if (untimedPts.length > 0) {
        const coveredClusters = new Set(timedPts.map((p) => p.clusterIdx));
        clusterInfos.forEach((clInfo) => {
          if (coveredClusters.has(clInfo.id)) return;
          const first = clInfo.members[0];
          meteorologicos.push({
            ts: first.idx,
            item: montarItemMeteo(first.orig.DATA_HORA_UTC || '', clInfo.chosenLat, clInfo.chosenLon, clInfo, {
              origemDiaria: clInfo.members.length > 1 ? 'consolidado' : 'original'
            })
          });
        });
      }
    } else {
      // Sem timestamps (ex.: .RTZ/.KML) ou ensureDaily=false -> 1 ponto por cluster espacial
      clusterInfos.forEach((clInfo) => {
        const first = clInfo.members[0];
        const last = clInfo.members[clInfo.members.length - 1];
        const startStr = first.orig.DATA_HORA_UTC || '';
        const endStr = (clInfo.members.length > 1 && last.orig.DATA_HORA_UTC && last.orig.DATA_HORA_UTC !== startStr)
          ? last.orig.DATA_HORA_UTC
          : (last.orig.FIM_PONTO_UTC || '');
        meteorologicos.push({
          ts: first.ts != null ? first.ts : first.idx,
          item: montarItemMeteo(startStr, clInfo.chosenLat, clInfo.chosenLon, clInfo, {
            fimStr: endStr,
            origemDiaria: clInfo.members.length > 1 ? 'consolidado' : 'original'
          })
        });
      });
    }

    const merged = [...meteorologicos, ...especiais]
      .sort((a, b) => (a.ts || 0) - (b.ts || 0))
      .map((x) => x.item);

    const origCount = src.length;
    const metCount = merged.length;
    const reducaoPct = origCount > 0 ? Math.max(0, Math.round(((origCount - metCount) / origCount) * 100)) : 0;

    return {
      pontos: merged,
      stats: {
        originais: origCount,
        meteorologicos: metCount,
        reducaoPct,
        raioNm: radiusNm,
        areasUnicas: clusterInfos.length,
        diasCobertos,
        pontosCompletados,
        coberturaDiariaOk: true
      }
    };
  }

  function aplicarDerrotaMeteorologicaEmDraftBpmeV56(draft) {
    if (!draft) return;
    const base = Array.isArray(draft.posicoesPlanejadas) && draft.posicoesPlanejadas.length
      ? draft.posicoesPlanejadas
      : (Array.isArray(draft.posicoes) ? draft.posicoes.slice() : []);
    if (!Array.isArray(draft.posicoesPlanejadas) || !draft.posicoesPlanejadas.length) {
      draft.posicoesPlanejadas = base.slice();
    }
    if (bpmeUiStateV56.meteoEnabled && base.length) {
      const res = gerarDerrotaMeteorologicaBpmeV56(base, {
        radiusNm: bpmeUiStateV56.meteoRadiusNm,
        respectSubarea: bpmeUiStateV56.meteoRespectSubarea,
        exportRadiusCol: bpmeUiStateV56.meteoExportRadiusCol,
        inicioPrevisaoUtc: draft.inicio_previsao_utc,
        fimPrevisaoUtc: draft.validade_asd === 'SIM' ? '' : draft.fim_previsao_utc
      });
      draft.posicoes = res.pontos;
      draft.meteoStats = res.stats;
    } else {
      draft.posicoes = base.map((p) => Object.assign({}, p));
      draft.meteoStats = {
        originais: base.length,
        meteorologicos: base.length,
        reducaoPct: 0,
        raioNm: bpmeUiStateV56.meteoRadiusNm,
        areasUnicas: base.length,
        diasCobertos: 0,
        pontosCompletados: 0,
        coberturaDiariaOk: true
      };
    }
    draft.dentroMetareaV = estaDentroMetareaVBpme(draft.posicoes);
  }

  function parsearRotaNauticaBpmeV56(text, fileName) {
    const ext = String(fileName || '').toLowerCase().split('.').pop();
    const src = String(text || '');
    const pts = [];

    if (ext === 'rtz' || /<waypoint\b/i.test(src)) {
      const reWp = /<waypoint[^>]*>[\s\S]*?<position[^>]*lat="([^"]+)"[^>]*lon="([^"]+)"[^>]*\/?>[\s\S]*?<\/waypoint>/gi;
      let m;
      while ((m = reWp.exec(src))) {
        pts.push({
          DATA_HORA_UTC: '', LATITUDE_1_NORTE: decimalParaDmsBpme(parseFloat(m[1]), true),
          LONGITUDE_1_OESTE: decimalParaDmsBpme(parseFloat(m[2]), false),
          LATITUDE_2_SUL: '', LONGITUDE_2_LESTE: '', LATITUDE_3: '', LONGITUDE_3: '', LATITUDE_4: '', LONGITUDE_4: '',
          VELOCIDADE_NOS: '0', RAIO_DE_INCERTEZA_MN: '', FIM_PONTO_UTC: ''
        });
      }
    }
    if (!pts.length && (ext === 'gpx' || /<(?:wpt|rtept|trkpt)\b/i.test(src))) {
      const reGpx = /<(?:wpt|rtept|trkpt)[^>]*lat="([^"]+)"[^>]*lon="([^"]+)"[^>]*>([\s\S]*?)<\/(?:wpt|rtept|trkpt)>/gi;
      let m;
      while ((m = reGpx.exec(src))) {
        const tm = m[3].match(/<time>([^<]+)<\/time>/i);
        const dt = tm ? parsearDataHoraUtcBpme(tm[1]) : null;
        pts.push({
          DATA_HORA_UTC: dt ? formatarDataHoraUtcBpme(dt) : '',
          LATITUDE_1_NORTE: decimalParaDmsBpme(parseFloat(m[1]), true),
          LONGITUDE_1_OESTE: decimalParaDmsBpme(parseFloat(m[2]), false),
          LATITUDE_2_SUL: '', LONGITUDE_2_LESTE: '', LATITUDE_3: '', LONGITUDE_3: '', LATITUDE_4: '', LONGITUDE_4: '',
          VELOCIDADE_NOS: '0', RAIO_DE_INCERTEZA_MN: '', FIM_PONTO_UTC: ''
        });
      }
    }
    if (!pts.length && (ext === 'kml' || /<coordinates>/i.test(src))) {
      const reKml = /<coordinates>([\s\S]*?)<\/coordinates>/gi;
      let m;
      while ((m = reKml.exec(src))) {
        m[1].trim().split(/\s+/).forEach((tok) => {
          const parts = tok.split(',');
          if (parts.length >= 2) {
            const lon = parseFloat(parts[0]), lat = parseFloat(parts[1]);
            if (Number.isFinite(lat) && Number.isFinite(lon)) {
              pts.push({
                DATA_HORA_UTC: '', LATITUDE_1_NORTE: decimalParaDmsBpme(lat, true),
                LONGITUDE_1_OESTE: decimalParaDmsBpme(lon, false),
                LATITUDE_2_SUL: '', LONGITUDE_2_LESTE: '', LATITUDE_3: '', LONGITUDE_3: '', LATITUDE_4: '', LONGITUDE_4: '',
                VELOCIDADE_NOS: '0', RAIO_DE_INCERTEZA_MN: '', FIM_PONTO_UTC: ''
              });
            }
          }
        });
      }
    }
    if (!pts.length && /\$[A-Z]{2}(?:GGA|RMC|WPL|GLL),/.test(src)) {
      src.split(/\r?\n/).forEach((ln) => {
        const p = ln.trim().split(',');
        if (p.length < 6) return;
        let latRaw = '', latH = '', lonRaw = '', lonH = '', sog = '0';
        if (/^\$[A-Z]{2}RMC$/.test(p[0]) && p.length >= 8) { latRaw = p[3]; latH = p[4]; lonRaw = p[5]; lonH = p[6]; sog = p[7] || '0'; }
        else if (/^\$[A-Z]{2}GGA$/.test(p[0]) && p.length >= 6) { latRaw = p[2]; latH = p[3]; lonRaw = p[4]; lonH = p[5]; }
        else if (/^\$[A-Z]{2}WPL$/.test(p[0]) && p.length >= 5) { latRaw = p[1]; latH = p[2]; lonRaw = p[3]; lonH = p[4]; }
        if (latRaw && lonRaw) {
          const latD = parseFloat(latRaw.slice(0, 2)) + parseFloat(latRaw.slice(2)) / 60;
          const lonD = parseFloat(lonRaw.slice(0, 3)) + parseFloat(lonRaw.slice(3)) / 60;
          const lat = latH === 'S' ? -latD : latD;
          const lon = lonH === 'W' ? -lonD : lonD;
          if (Number.isFinite(lat) && Number.isFinite(lon)) {
            pts.push({
              DATA_HORA_UTC: '', LATITUDE_1_NORTE: decimalParaDmsBpme(lat, true),
              LONGITUDE_1_OESTE: decimalParaDmsBpme(lon, false),
              LATITUDE_2_SUL: '', LONGITUDE_2_LESTE: '', LATITUDE_3: '', LONGITUDE_3: '', LATITUDE_4: '', LONGITUDE_4: '',
              VELOCIDADE_NOS: String(Math.round((parseFloat(sog) || 0) * 10) / 10), RAIO_DE_INCERTEZA_MN: '', FIM_PONTO_UTC: ''
            });
          }
        }
      });
    }
    return pts;
  }

  /* ==========================================================================
     3. MINI-ZIP NATIVO (LEITURA + ESCRITA OFFLINE, ZERO CDN)
     ========================================================================== */
  const CRC32_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32BytesBpme(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = CRC32_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function encodeUtf8Bpme(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(str));
    return Uint8Array.from(Buffer.from(String(str), 'utf8'));
  }

  function decodeUtf8Bpme(u8) {
    if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(u8);
    return Buffer.from(u8).toString('utf8');
  }

  function bytesParaBase64BpmeV56(bytes) {
    if (typeof global.bytesParaBase64SeguroIA === 'function') return global.bytesParaBase64SeguroIA(bytes);
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (typeof btoa === 'function') {
      let bin = '';
      for (let i = 0; i < u8.length; i += 0x8000) {
        bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      }
      return btoa(bin);
    }
    return Buffer.from(u8).toString('base64');
  }

  function criarZipStoreBytesBpme(entries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    entries.forEach((entry) => {
      const nameBytes = encodeUtf8Bpme(entry.name);
      const dataBytes = entry.data instanceof Uint8Array ? entry.data : encodeUtf8Bpme(entry.data);
      const crc = crc32BytesBpme(dataBytes);
      const size = dataBytes.length;

      const lh = new Uint8Array(30 + nameBytes.length);
      const lhv = new DataView(lh.buffer);
      lhv.setUint32(0, 0x04034b50, true);
      lhv.setUint16(4, 20, true);
      lhv.setUint16(6, 0x0800, true);
      lhv.setUint16(8, 0, true);
      lhv.setUint16(10, 0, true);
      lhv.setUint16(12, 0x5421, true);
      lhv.setUint32(14, crc, true);
      lhv.setUint32(18, size, true);
      lhv.setUint32(22, size, true);
      lhv.setUint16(26, nameBytes.length, true);
      lhv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);
      localParts.push(lh, dataBytes);

      const ch = new Uint8Array(46 + nameBytes.length);
      const chv = new DataView(ch.buffer);
      chv.setUint32(0, 0x02014b50, true);
      chv.setUint16(4, 20, true);
      chv.setUint16(6, 20, true);
      chv.setUint16(8, 0x0800, true);
      chv.setUint16(10, 0, true);
      chv.setUint16(12, 0, true);
      chv.setUint16(14, 0x5421, true);
      chv.setUint32(16, crc, true);
      chv.setUint32(20, size, true);
      chv.setUint32(24, size, true);
      chv.setUint16(28, nameBytes.length, true);
      chv.setUint16(30, 0, true);
      chv.setUint16(32, 0, true);
      chv.setUint16(34, 0, true);
      chv.setUint16(36, 0, true);
      chv.setUint32(38, 0, true);
      chv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centralParts.push(ch);

      offset += lh.length + size;
    });

    const centralSize = centralParts.reduce((s, a) => s + a.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const out = new Uint8Array(offset + centralSize + 22);
    let pos = 0;
    localParts.forEach((p) => { out.set(p, pos); pos += p.length; });
    centralParts.forEach((p) => { out.set(p, pos); pos += p.length; });
    out.set(eocd, pos);
    return out;
  }

  async function inflarDeflateRawBpme(u8) {
    if (typeof DecompressionStream === 'function') {
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(u8);
      writer.close();
      const resp = new Response(ds.readable);
      return new Uint8Array(await resp.arrayBuffer());
    }
    if (typeof require === 'function') {
      const zlib = require('zlib');
      return new Uint8Array(zlib.inflateRawSync(Buffer.from(u8)));
    }
    throw new Error('DecompressionStream indisponível neste ambiente');
  }

  async function descompactarZipBpmeV56(arrayBuffer) {
    const u8 = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const files = {};
    let eocdPos = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocdPos = i; break; }
    }
    if (eocdPos >= 0) {
      const cdOffset = dv.getUint32(eocdPos + 16, true);
      const totalEntries = dv.getUint16(eocdPos + 10, true);
      let pos = cdOffset;
      for (let e = 0; e < totalEntries && pos + 46 <= u8.length; e++) {
        if (dv.getUint32(pos, true) !== 0x02014b50) break;
        const comp = dv.getUint16(pos + 10, true);
        const csize = dv.getUint32(pos + 20, true);
        const nlen = dv.getUint16(pos + 28, true);
        const elen = dv.getUint16(pos + 30, true);
        const clen = dv.getUint16(pos + 32, true);
        const lhOff = dv.getUint32(pos + 42, true);
        const name = decodeUtf8Bpme(u8.subarray(pos + 46, pos + 46 + nlen));
        pos += 46 + nlen + elen + clen;

        if (lhOff + 30 > u8.length || dv.getUint32(lhOff, true) !== 0x04034b50) continue;
        const lhNlen = dv.getUint16(lhOff + 26, true);
        const lhElen = dv.getUint16(lhOff + 28, true);
        const dataStart = lhOff + 30 + lhNlen + lhElen;
        const rawSlice = u8.subarray(dataStart, dataStart + csize);
        if (comp === 0) files[name] = rawSlice;
        else if (comp === 8) {
          try { files[name] = await inflarDeflateRawBpme(rawSlice); } catch (_) {}
        }
      }
    }
    return files;
  }

  function decodificarEntidadesXmlBpme(str) {
    return String(str || '')
      .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
      .replace(/&nbsp;/g, ' ')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&');
  }

  function extrairEstruturaOdtBpme(xmlStr) {
    const xml = String(xmlStr || '');
    const tableRows = [];
    const reRow = /<table:table-row\b[^>]*>([\s\S]*?)<\/table:table-row>/gi;
    let rm;
    while ((rm = reRow.exec(xml))) {
      const cells = [];
      const reCell = /<table:table-cell\b[^>]*>([\s\S]*?)<\/table:table-cell>/gi;
      let cm;
      while ((cm = reCell.exec(rm[1]))) {
        const txt = decodificarEntidadesXmlBpme(
          cm[1]
            .replace(/<text:line-break\s*\/>/gi, '\n')
            .replace(/<text:tab\s*\/>/gi, ' ')
            .replace(/<text:s(?:\s+text:c="(\d+)")?\s*\/>/gi, (_, c) => ' '.repeat(Math.min(8, +(c || 1))))
            .replace(/<\/text:p>/gi, '\n')
            .replace(/<[^>]+>/g, '')
        ).replace(/\n{3,}/g, '\n\n').trim();
        cells.push(txt);
      }
      if (cells.some((c) => c)) tableRows.push(cells);
    }

    const fullText = decodificarEntidadesXmlBpme(
      xml
        .replace(/<text:line-break\s*\/>/gi, '\n')
        .replace(/<text:tab\s*\/>/gi, ' ')
        .replace(/<text:s(?:\s+text:c="(\d+)")?\s*\/>/gi, (_, c) => ' '.repeat(Math.min(8, +(c || 1))))
        .replace(/<\/(?:text:p|text:h|table:table-row)>/gi, '\n')
        .replace(/<\/table:table-cell>/gi, ' | ')
        .replace(/<[^>]+>/g, '')
    ).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

    return { fullText, tableRows };
  }

  function extrairEstruturaDocxBpme(xmlStr) {
    const xml = String(xmlStr || '');
    const tableRows = [];
    const reRow = /<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/gi;
    let rm;
    while ((rm = reRow.exec(xml))) {
      const cells = [];
      const reCell = /<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/gi;
      let cm;
      while ((cm = reCell.exec(rm[1]))) {
        const txt = decodificarEntidadesXmlBpme(
          cm[1]
            .replace(/<w:br\s*\/>/gi, '\n')
            .replace(/<w:tab\s*\/>/gi, ' ')
            .replace(/<\/w:p>/gi, '\n')
            .replace(/<[^>]+>/g, '')
        ).replace(/\n{3,}/g, '\n\n').trim();
        cells.push(txt);
      }
      if (cells.some((c) => c)) tableRows.push(cells);
    }

    const fullText = decodificarEntidadesXmlBpme(
      xml
        .replace(/<w:br\s*\/>/gi, '\n')
        .replace(/<w:tab\s*\/>/gi, ' ')
        .replace(/<\/(?:w:p|w:tr)>/gi, '\n')
        .replace(/<\/w:tc>/gi, ' | ')
        .replace(/<[^>]+>/g, '')
    ).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

    return { fullText, tableRows };
  }

  async function lerArquivoParaTextoETabelaBpmeV56(fileOrBuf, fileName) {
    const name = String(fileName || (fileOrBuf && fileOrBuf.name) || 'arquivo.txt');
    const ext = name.toLowerCase().split('.').pop();
    const isBlob = typeof Blob !== 'undefined' && fileOrBuf instanceof Blob;
    const buf = isBlob ? await fileOrBuf.arrayBuffer() : (fileOrBuf instanceof ArrayBuffer ? fileOrBuf : (fileOrBuf && fileOrBuf.buffer ? fileOrBuf.buffer.slice(fileOrBuf.byteOffset, fileOrBuf.byteOffset + fileOrBuf.byteLength) : null));

    if (/^(png|jpe?g|webp|gif)$/i.test(ext)) {
      const mimeType = (fileOrBuf && fileOrBuf.type) || (ext === 'png' ? 'image/png' : (ext === 'webp' ? 'image/webp' : 'image/jpeg'));
      return {
        fullText: '',
        tableRows: [],
        media: buf ? { name, mimeType, base64: bytesParaBase64BpmeV56(new Uint8Array(buf)), isImage: true } : null
      };
    }
    if ((ext === 'odt' || ext === 'ods') && buf) {
      const zip = await descompactarZipBpmeV56(buf);
      const xml = zip['content.xml'] ? decodeUtf8Bpme(zip['content.xml']) : '';
      return extrairEstruturaOdtBpme(xml);
    }
    if (ext === 'docx' && buf) {
      const zip = await descompactarZipBpmeV56(buf);
      const xml = zip['word/document.xml'] ? decodeUtf8Bpme(zip['word/document.xml']) : '';
      return extrairEstruturaDocxBpme(xml);
    }
    if (ext === 'xlsx' && buf) {
      const zip = await descompactarZipBpmeV56(buf);
      const ss = [];
      if (zip['xl/sharedStrings.xml']) {
        const sm = decodeUtf8Bpme(zip['xl/sharedStrings.xml']);
        const reSi = /<si>([\s\S]*?)<\/si>/g;
        let m;
        while ((m = reSi.exec(sm))) ss.push(decodificarEntidadesXmlBpme(m[1].replace(/<[^>]+>/g, '')));
      }
      const lines = [];
      const tableRows = [];
      Object.keys(zip).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k)).sort().forEach((sk) => {
        const xml = decodeUtf8Bpme(zip[sk]);
        const rre = /<row[^>]*>([\s\S]*?)<\/row>/g;
        let rm;
        while ((rm = rre.exec(xml))) {
          const rowVals = [];
          const cre = /<c([^>]*)>([\s\S]*?)<\/c>/g;
          let cm;
          while ((cm = cre.exec(rm[1]))) {
            const isS = /t="s"/.test(cm[1]);
            const vm = cm[2].match(/<v>([\s\S]*?)<\/v>/);
            const im = cm[2].match(/<t[^>]*>([\s\S]*?)<\/t>/);
            const val = vm ? (isS ? (ss[+vm[1]] || '') : vm[1]) : (im ? decodificarEntidadesXmlBpme(im[1]) : '');
            rowVals.push(val);
          }
          if (rowVals.some((v) => String(v).trim())) {
            tableRows.push(rowVals);
            lines.push(rowVals.join(' | '));
          }
        }
      });
      return { fullText: lines.join('\n'), tableRows };
    }
    if (ext === 'pdf') {
      let extracted = '';
      if (isBlob && typeof global.extrairTextoDeArquivoAnexado === 'function') {
        extracted = String(await global.extrairTextoDeArquivoAnexado(fileOrBuf) || '');
      }
      const media = (buf && extracted.trim().length < 80)
        ? { name, mimeType: 'application/pdf', base64: bytesParaBase64BpmeV56(new Uint8Array(buf)), isImage: false }
        : null;
      return { fullText: extracted, tableRows: [], media };
    }
    if (buf) return { fullText: decodeUtf8Bpme(new Uint8Array(buf)), tableRows: [] };
    return { fullText: String(fileOrBuf || ''), tableRows: [] };
  }

  /* ==========================================================================
     4. PARSER DETERMINÍSTICO DE PAPELETAS DO SUBOFICIAL + SOLICITAÇÕES LIVRES
     ========================================================================== */
  function detectarMarcacaoSimBpme(str) {
    const s = String(str || '').trim();
    if (!s) return false;
    if (/^\s*[\(\[]?\s*[xX✓✔■●]\s*[\)\]]?/.test(s)) return true;
    if (/\(\s*[xX✓✔]\s*\)|\[\s*[xX✓✔]\s*\]|☑|☒|■|✔|✓/.test(s)) return true;
    return false;
  }

  function extrairAnoFallbackDeNomeArquivoBpme(fileName) {
    const m = String(fileName || '').match(/\b(20[2-3]\d)\b/);
    return m ? parseInt(m[1], 10) : new Date().getUTCFullYear();
  }

  function parsePapeletaBpmeV56(fullText, fileName = '', tableRows = []) {
    const reg = criarRascunhoBpmeVazioV56();
    reg.fileName = String(fileName || '').trim();
    reg.fileKey = normalizarTextoBuscaBpme(reg.fileName).replace(/\.(ODT|DOCX|DOC|PDF|TXT)$/i, '');
    const text = String(fullText || '');
    const fallbackYear = extrairAnoFallbackDeNomeArquivoBpme(fileName);

    if (/CANCELAD[OA]/i.test(reg.fileName) || /PER[IÍ]ODO\s+DE\s+PREVIS[AÃ]O[\s\S]{0,120}CANCELAD[OA]/i.test(text)) {
      reg.cancelada = true;
    }

    const periodCells = [];
    let prodTextChunk = '';
    if (Array.isArray(tableRows) && tableRows.length) {
      tableRows.forEach((row) => {
        const joined = row.join(' | ');
        const c0 = normalizarTextoBuscaBpme(row[0] || '');
        const val = row.slice(1).filter(Boolean).join(' ').trim();

        if (/^SOLICITANTE\b/.test(c0)) reg.solicitante = val || reg.solicitante;
        else if (/DOCUMENTO\s+DE\s+ORIGEM/.test(c0)) reg.documento_origem = val || reg.documento_origem;
        else if (/PER[IÍ]ODO\s+DE\s+PREVIS[AÃ]O/.test(c0) || (/^IN[IÍ]CIO\b/.test(c0) && row.length >= 2)) periodCells.push(joined);
        else if (/NOME\s+DA\s+COMISS[AÃ]O/.test(c0)) reg.nome_comissao = val || reg.nome_comissao;
        else if (/REFER[EÊ]NCIA\s+P\/?\s*MSG/.test(c0)) reg.referencia_msg = val || reg.referencia_msg;
        else if (/^[AÁ]REA\s+ABRANGIDA/.test(c0)) reg.area_abrangida = val || reg.area_abrangida;
        else if (/CANAL\s+DE\s+TRANSMISS|ERMRJ|RECIM|INTERNET\s*\(E-?MAIL\)|WHATSAPP/.test(c0) || /ERMRJ|RECIM|E-?MAIL|WHATSAPP/.test(normalizarTextoBuscaBpme(joined))) {
          if (/ERMRJ|RECIM/i.test(joined)) {
            const mPara = joined.match(/PARA\s*:\s*([^\n|]+)/i);
            const mInfo = joined.match(/INFO\s*:\s*([^\n|]+)/i);
            if (mPara && mPara[1].trim() && !/^-+$/.test(mPara[1].trim())) { reg.canal_recim = 'SIM'; reg.recim_para = mPara[1].trim(); }
            if (mInfo && mInfo[1].trim() && !/^-+$/.test(mInfo[1].trim())) reg.recim_info = mInfo[1].trim();
            if (detectarMarcacaoSimBpme(joined)) reg.canal_recim = 'SIM';
          }
          if (/E-?MAIL|@/i.test(joined)) {
            const emails = joined.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g) || [];
            if (emails.length) {
              reg.canal_email = 'SIM';
              const mPara = joined.match(/PARA\s*:\s*([^\n|]+)/i);
              const mCc = joined.match(/C[OÓ]PIA\s*:\s*([^\n|]+)/i);
              const mAss = joined.match(/ASSUNTO\s*:\s*([^\n|]+)/i);
              reg.email_para = (mPara ? (mPara[1].match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g) || []).join('; ') : '') || emails[0];
              if (mCc) reg.email_copia = (mCc[1].match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g) || []).join('; ');
              if (mAss) reg.email_assunto = mAss[1].trim();
            }
          }
          if (/WHATSAPP/i.test(joined) && (detectarMarcacaoSimBpme(joined) || /\(\d{2}\)\s*\d{4,5}/.test(joined))) reg.canal_whatsapp = 'SIM';
        } else if (/^ENVIAR\b/.test(c0) || /\([xX\s]?\)\s*[a-o]\)/i.test(joined)) {
          prodTextChunk += '\n' + joined;
        } else if (/HORIZONTE\s+DE\s+PREVIS/.test(c0)) {
          const j = joined;
          reg.horizonte_24_48 = /(\(\s*[xX✓✔]\s*\)|[xX]\s*\))\s*(?:24|24\/48|24\s*e\s*48)/i.test(j) || /24\/48h?\s*\(\s*[xX]\s*\)/i.test(j) ? 'SIM' : 'NÃO';
          reg.horizonte_72 = /(\(\s*[xX✓✔]\s*\)|[xX]\s*\))\s*72/i.test(j) || /72h?\s*\(\s*[xX]\s*\)/i.test(j) ? 'SIM' : 'NÃO';
          reg.horizonte_96 = /(\(\s*[xX✓✔]\s*\)|[xX]\s*\))\s*96/i.test(j) || /96h?\s*\(\s*[xX]\s*\)/i.test(j) ? 'SIM' : 'NÃO';
          if (reg.horizonte_24_48 === 'NÃO' && reg.horizonte_72 === 'NÃO' && reg.horizonte_96 === 'NÃO') reg.horizonte_24_48 = 'SIM';
        } else if (/HOR[AÁ]RIO\s+LIMITE/.test(c0)) reg.horario_limite_transmissao = val || 'PADRÃO';
        else if (/^OBSERVA[CÇ][OÕ]ES\b/.test(c0)) reg.observacoes = val || reg.observacoes;
      });
    }

    const grabLine = (re) => {
      const m = text.match(re);
      return m && m[1] ? m[1].replace(/\s*\|\s*/g, ' ').trim() : '';
    };
    if (!reg.solicitante) reg.solicitante = grabLine(/SOLICITANTE\s*[:|]\s*([^\n]+)/i);
    if (!reg.documento_origem) reg.documento_origem = grabLine(/DOCUMENTO\s+DE\s+ORIGEM\s*[:|]\s*([^\n]+)/i);
    if (!reg.nome_comissao) reg.nome_comissao = grabLine(/NOME\s+DA\s+COMISS[AÃ]O\s*[:|]\s*([^\n]+)/i);
    if (!reg.referencia_msg) reg.referencia_msg = grabLine(/REFER[EÊ]NCIA\s+P\/?\s*MSG\s*[:|]\s*([^\n]+)/i);
    if (!reg.area_abrangida) reg.area_abrangida = grabLine(/[AÁ]REA\s+ABRANGIDA\s*[:|]\s*([^\n]+)/i);
    if (!reg.observacoes) reg.observacoes = grabLine(/OBSERVA[CÇ][OÕ]ES\s*[:|]\s*([^\n]+)/i);

    if (!reg.solicitante && reg.fileName) {
      const fnClean = reg.fileName.replace(/\.(odt|docx|pdf|txt|png|jpe?g|webp)$/i, '').replace(/^\s*BPME[\s_\-]*/i, '').trim();
      const parts = fnClean.split(/\s*[\-–—]\s*/);
      if (parts[0] && parts[0].length >= 2) reg.solicitante = parts[0].trim();
    }

    const periodBlock = periodCells.join('\n') || (text.match(/PER[IÍ]ODO\s+DE\s+PREVIS[AÃ]O[\s\S]{0,260}/i) || [''])[0];
    if (/\bASD\b/i.test(periodBlock)) reg.validade_asd = 'SIM';

    const mIni = periodBlock.match(/IN[IÍ]CIO\s*[:|\s]*([^\n|]{4,40})/i);
    const mFim = periodBlock.match(/T[EÉ]RMINO\s*[:|\s]*([^\n|]{4,40})/i);
    const dtIniParsed = mIni ? parsearDataHoraUtcBpme(mIni[1], fallbackYear) : null;
    const dtFimParsed = mFim ? parsearDataHoraUtcBpme(mFim[1], fallbackYear) : null;
    if (dtIniParsed) reg.inicio_previsao_utc = formatarDataHoraUtcBpme(dtIniParsed);
    if (dtFimParsed) reg.fim_previsao_utc = formatarDataHoraUtcBpme(dtFimParsed);

    if (!reg.inicio_previsao_utc || (!reg.fim_previsao_utc && reg.validade_asd !== 'SIM')) {
      const matchesDt = periodBlock.match(/\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,5}(?:\s*(?:[aà]s)?\s*\d{1,2}[:h]\d{2}Z?)?/g) || [];
      if (matchesDt.length >= 1 && !reg.inicio_previsao_utc) {
        const d1 = parsearDataHoraUtcBpme(matchesDt[0], fallbackYear);
        if (d1) reg.inicio_previsao_utc = formatarDataHoraUtcBpme(d1);
      }
      if (matchesDt.length >= 2 && !reg.fim_previsao_utc) {
        const d2 = parsearDataHoraUtcBpme(matchesDt[matchesDt.length - 1], fallbackYear);
        if (d2) reg.fim_previsao_utc = formatarDataHoraUtcBpme(d2);
      }
    }

    const prodSrc = prodTextChunk || text;
    BPME_PORTAL_PARAMS.forEach((p) => {
      const reCheckedBefore = new RegExp(`(?:\\(\\s*[xX✓✔]\\s*\\)|\\[\\s*[xX✓✔]\\s*\\]|[☑☒✓✔])\\s*(?:${p.letter}\\s*\\)\\s*)?[^\\n]{0,18}${p.re.source}`, 'i');
      const reCheckedAfter = new RegExp(`${p.re.source}[^\\n]{0,20}(?:\\(\\s*[xX✓✔]\\s*\\)|\\[\\s*[xX✓✔]\\s*\\])`, 'i');
      if (reCheckedBefore.test(prodSrc) || reCheckedAfter.test(prodSrc)) reg.parametros[p.key] = 'SIM';
    });
    if (Object.values(reg.parametros).every((v) => v !== 'SIM')) reg.parametros['bpme.standard'] = 'SIM';

    if (/\b(?:RESERVADO|SECRETO|RESTRITO|CONFIDENCIAL)\b/i.test(text.slice(0, 1200))) reg.acesso_restrito = 'SIM';

    if (reg.canal_email === 'NÃO') {
      const emails = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g) || [];
      if (emails.length) {
        reg.canal_email = 'SIM';
        reg.email_para = [...new Set(emails)].slice(0, 3).join('; ');
      }
    }
    if (reg.canal_recim === 'NÃO' && /\b(?:R\d{6}Z|ERMRJ|RECIM|DE\s+[A-Z0-9]+\s+PARA\s+CHM)\b/i.test(text)) {
      reg.canal_recim = 'SIM';
      if (!reg.recim_para && reg.solicitante) reg.recim_para = reg.solicitante;
    }

    const idxMsg = text.search(/(?:MENSAGEM\s+DE\s+ORIGEM|TEXTO\s+DA\s+MENSAGEM|R\d{6}Z\/[A-Z]{3}\/\d{4}|^DE:\s|^FM\s)/im);
    if (idxMsg >= 0) reg.texto_documento_origem = text.slice(idxMsg).trim();

    const ptsRaw = extrairCoordenadasDeTextoBpme(text, {
      fallbackYear,
      defaultDtStr: reg.inicio_previsao_utc,
      defaultFimStr: reg.fim_previsao_utc
    });
    reg.posicoesPlanejadas = ptsRaw.slice();
    reg.posicoes = ptsRaw.slice();
    reg.dentroMetareaV = estaDentroMetareaVBpme(reg.posicoes);

    const calc = calcularStatusEDiasBpmeV56(reg);
    reg.status = calc.status;
    reg.diasPrevisao = calc.diasPrevisao;
    reg.ultimoEnvio24h = calc.ultimoEnvio24h;
    reg.envioAntecipado48h = calc.envioAntecipado48h;
    reg.envioInicioStr = calc.envioInicioStr;
    reg.ultimoEnvioStr = calc.ultimoEnvioStr;
    reg.updatedAt = new Date().toISOString();
    return reg;
  }

  function parseSolicitacaoLivreBpmeV56(rawText, opcoes = {}) {
    const text = String(rawText || '').trim();
    const reg = parsePapeletaBpmeV56(text, opcoes.fileName || '', opcoes.tableRows || []);

    if (!reg.documento_origem) {
      const mDoc = text.match(/\b(R\d{6}Z\/[A-Z]{3}\/\d{2,4}|OF[IÍ]CIO\s*N?[º°.]?\s*[\d\/\-A-Z]+|MSG\s*[\d\/\-A-Z]+|SIGAD\s*[\d\/\-A-Z]+)\b/i);
      if (mDoc) reg.documento_origem = mDoc[1].trim().toUpperCase();
    }
    if (!reg.solicitante) {
      const mDe = text.match(/(?:^|\n)\s*(?:DE|FM|SOLICITANTE|OM)\s*[:\/\-]?\s*([A-Z0-9À-Ú\s\-\/\.]{2,50})/i);
      if (mDe) reg.solicitante = mDe[1].split(/\n|PARA|INFO/i)[0].replace(/[\s\/\-:]+$/g, '').trim();
    }
    if (!reg.nome_comissao) {
      const mCom = text.match(/(?:COMISS[AÃ]O|OPERA[CÇ][AÃ]O|EVENTO|EXERC[IÍ]CIO)\s*[:\-]?\s*["“]?([^\n"”\/]{3,80})/i);
      if (mCom) reg.nome_comissao = mCom[1].replace(/[\s\/\-:]+$/g, '').trim();
    }

    const fbYear = opcoes.fallbackYear || new Date().getUTCFullYear();
    if (!reg.inicio_previsao_utc) {
      const mIniLiv = text.match(/IN[IÍ]CIO(?:\s+DA\s+PREVIS[AÃ]O)?\s*[:\-]\s*([^\n\/]{6,32})/i);
      const dtIniLiv = mIniLiv ? parsearDataHoraUtcBpme(mIniLiv[1], fbYear) : null;
      if (dtIniLiv) reg.inicio_previsao_utc = formatarDataHoraUtcBpme(dtIniLiv);
    }
    if (!reg.fim_previsao_utc && reg.validade_asd !== 'SIM') {
      const mFimLiv = text.match(/T[EÉ]RMINO(?:\s+DA\s+PREVIS[AÃ]O)?\s*[:\-]\s*([^\n\/]{6,32})/i);
      const dtFimLiv = mFimLiv ? parsearDataHoraUtcBpme(mFimLiv[1], fbYear) : null;
      if (dtFimLiv) reg.fim_previsao_utc = formatarDataHoraUtcBpme(dtFimLiv);
    }
    if (!reg.inicio_previsao_utc || !reg.fim_previsao_utc) {
      const allDates = [];
      const reDt = /(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,5}(?:\s*(?:[aà]s)?\s*\d{1,2}[:h]\d{2}Z?)?)/gi;
      let m;
      while ((m = reDt.exec(text))) {
        const dt = parsearDataHoraUtcBpme(m[1], fbYear);
        if (dt) allDates.push(dt);
      }
      allDates.sort((a, b) => a.getTime() - b.getTime());
      if (allDates.length >= 1 && !reg.inicio_previsao_utc) reg.inicio_previsao_utc = formatarDataHoraUtcBpme(allDates[0]);
      if (allDates.length >= 2 && !reg.fim_previsao_utc) reg.fim_previsao_utc = formatarDataHoraUtcBpme(allDates[allDates.length - 1]);
    }
    if (!reg.texto_documento_origem) reg.texto_documento_origem = text;

    if (opcoes.fileName && /\.(rtz|gpx|kml|nmea|log)$/i.test(opcoes.fileName)) {
      const rotaPts = parsearRotaNauticaBpmeV56(text, opcoes.fileName);
      if (rotaPts.length) reg.posicoesPlanejadas = rotaPts.slice();
    }

    if (opcoes.useMeteoRoute || (opcoes.useMeteoRoute === undefined && bpmeUiStateV56.meteoEnabled)) {
      const resMet = gerarDerrotaMeteorologicaBpmeV56(reg.posicoesPlanejadas, {
        radiusNm: opcoes.meteoRadiusNm || bpmeUiStateV56.meteoRadiusNm,
        respectSubarea: opcoes.meteoRespectSubarea !== undefined ? opcoes.meteoRespectSubarea : bpmeUiStateV56.meteoRespectSubarea,
        exportRadiusCol: opcoes.meteoExportRadiusCol !== undefined ? opcoes.meteoExportRadiusCol : bpmeUiStateV56.meteoExportRadiusCol,
        inicioPrevisaoUtc: reg.inicio_previsao_utc,
        fimPrevisaoUtc: reg.validade_asd === 'SIM' ? '' : reg.fim_previsao_utc
      });
      reg.posicoes = resMet.pontos;
      reg.meteoStats = resMet.stats;
    } else if (opcoes.optimize12kt) {
      reg.posicoes = otimizarDerrotaAltaVelocidadeBpmeV56(reg.posicoesPlanejadas, 12);
    } else {
      reg.posicoes = reg.posicoesPlanejadas.slice();
    }
    reg.dentroMetareaV = estaDentroMetareaVBpme(reg.posicoes);
    const calc = calcularStatusEDiasBpmeV56(reg);
    reg.status = calc.status;
    reg.diasPrevisao = calc.diasPrevisao;
    reg.ultimoEnvio24h = calc.ultimoEnvio24h;
    reg.envioAntecipado48h = calc.envioAntecipado48h;
    reg.envioInicioStr = calc.envioInicioStr;
    reg.ultimoEnvioStr = calc.ultimoEnvioStr;
    return reg;
  }

  /* ==========================================================================
     5. GERADORES NATIVOS 1-CLIQUE (.XLSX DO PORTAL + .ODT PAPELETA SUBOFICIAL)
     ========================================================================== */
  function gerarColLetraExcel(idx0) {
    let n = idx0 + 1, s = '';
    while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }

  function gerarWorksheetXmlBpme(rows) {
    const rowXml = rows.map((row, rIdx) => {
      const rNum = rIdx + 1;
      const cellsXml = row.map((cell, cIdx) => {
        const ref = `${gerarColLetraExcel(cIdx)}${rNum}`;
        if (cell && typeof cell === 'object' && cell.type === 'excelDate' && Number.isFinite(cell.value)) {
          return `<c r="${ref}" s="1"><v>${cell.value}</v></c>`;
        }
        if (cell && typeof cell === 'object' && cell.type === 'number' && Number.isFinite(cell.value)) {
          return `<c r="${ref}"><v>${cell.value}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escXmlBpme(cell == null ? '' : String(cell))}</t></is></c>`;
      }).join('');
      return `<row r="${rNum}">${cellsXml}</row>`;
    }).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rowXml}</sheetData></worksheet>`;
  }

  function gerarBytesXlsxPortalBpmeV56(reg) {
    const r = reg || criarRascunhoBpmeVazioV56();
    const rowsSolic = [['CAMPO', 'VALOR', 'ORIENTAÇÃO', 'CHAVE']];
    BPME_PORTAL_SOLIC_FIELDS.forEach((f) => {
      let val = r[f.key] != null ? r[f.key] : '';
      if (f.isExcelDate && val) {
        const serial = dataUtcParaExcelSerialBpme(val);
        if (serial != null) val = { type: 'excelDate', value: serial };
      }
      rowsSolic.push([f.label, val, f.orientacao || '', f.key]);
    });

    const rowsParams = [['PRODUTO', 'SELECIONAR', 'ORIENTAÇÃO', 'CHAVE']];
    const pMap = r.parametros || {};
    BPME_PORTAL_PARAMS.forEach((p) => {
      const sel = String(pMap[p.key] || (p.key === 'bpme.standard' ? 'SIM' : 'NÃO')).toUpperCase() === 'SIM' ? 'SIM' : 'NÃO';
      rowsParams.push([p.label, sel, '', p.key]);
    });

    const rowsPos = [BPME_POSICOES_COLS.slice()];
    (Array.isArray(r.posicoes) ? r.posicoes : []).forEach((pt) => {
      rowsPos.push(BPME_POSICOES_COLS.map((col) => (pt && pt[col] != null ? String(pt[col]) : '')));
    });

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="SOLICITACAO" sheetId="1" r:id="rId1"/>
    <sheet name="PARAMETROS" sheetId="2" r:id="rId2"/>
    <sheet name="POSICOES" sheetId="3" r:id="rId3"/>
  </sheets>
</workbook>`;

    const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy hh:mm"/></numFmts>
  <fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>
  <fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`;

    return criarZipStoreBytesBpme([
      { name: '[Content_Types].xml', data: contentTypes },
      { name: '_rels/.rels', data: rootRels },
      { name: 'xl/workbook.xml', data: workbook },
      { name: 'xl/_rels/workbook.xml.rels', data: wbRels },
      { name: 'xl/styles.xml', data: styles },
      { name: 'xl/worksheets/sheet1.xml', data: gerarWorksheetXmlBpme(rowsSolic) },
      { name: 'xl/worksheets/sheet2.xml', data: gerarWorksheetXmlBpme(rowsParams) },
      { name: 'xl/worksheets/sheet3.xml', data: gerarWorksheetXmlBpme(rowsPos) }
    ]);
  }

  function gerarBlobXlsxPortalBpmeV56(reg) {
    return new Blob([gerarBytesXlsxPortalBpmeV56(reg)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  function gerarBytesOdtPapeletaBpmeV56(reg) {
    const r = reg || criarRascunhoBpmeVazioV56();
    const pMap = r.parametros || {};
    const prodLinhas = BPME_PORTAL_PARAMS.map((p) => `(${String(pMap[p.key] || '').toUpperCase() === 'SIM' ? 'X' : ' '}) ${p.letter}) ${p.label}`);
    const horTxt = `(${r.horizonte_24_48 === 'SIM' ? 'X' : ' '}) 24/48h   (${r.horizonte_72 === 'SIM' ? 'X' : ' '}) 72h   (${r.horizonte_96 === 'SIM' ? 'X' : ' '}) 96h`;
    const canalTxt = [
      `(${r.canal_recim === 'SIM' ? 'X' : ' '}) ERMRJ (RECIM) — PARA: ${r.recim_para || '-'} | INFO: ${r.recim_info || '-'}`,
      `(${r.canal_email === 'SIM' ? 'X' : ' '}) INTERNET (E-MAIL) — PARA: ${r.email_para || '-'} | CÓPIA: ${r.email_copia || '-'}`,
      `(${r.canal_whatsapp === 'SIM' ? 'X' : ' '}) WHATSAPP`
    ].join('\n');

    const tr = (k, v) =>
      `<table:table-row><table:table-cell><text:p text:style-name="Bold">${escXmlBpme(k)}</text:p></table:table-cell>` +
      `<table:table-cell>${String(v || '-').split('\n').map((l) => `<text:p>${escXmlBpme(l)}</text:p>`).join('')}</table:table-cell></table:table-row>`;

    const posResumo = (r.posicoes || []).map((pt, i) =>
      `${i + 1}. ${pt.DATA_HORA_UTC || '-'} | ${pt.LATITUDE_1_NORTE || ''} ${pt.LONGITUDE_1_OESTE || ''}` +
      (pt.LATITUDE_2_SUL ? ` até ${pt.LATITUDE_2_SUL} ${pt.LONGITUDE_2_LESTE}` : '') +
      (pt.VELOCIDADE_NOS && pt.VELOCIDADE_NOS !== '0' ? ` (${pt.VELOCIDADE_NOS} kt)` : '')
    ).join('\n');

    const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
  xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"
  xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"
  xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"
  xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2">
  <office:automatic-styles>
    <style:style style:name="Title" style:family="paragraph"><style:text-properties fo:font-weight="bold" fo:font-size="12pt"/></style:style>
    <style:style style:name="Bold" style:family="paragraph"><style:text-properties fo:font-weight="bold" fo:font-size="10pt"/></style:style>
  </office:automatic-styles>
  <office:body><office:text>
    <text:p text:style-name="Title">SERVIÇO METEOROLÓGICO MARINHO — BOLETIM DE PREVISÃO METEOROLÓGICA ESPECIAL (BPME)</text:p>
    <table:table table:name="PapeletaBPME">
      <table:table-column/><table:table-column/>
      ${tr('SOLICITANTE', r.solicitante)}
      ${tr('DOCUMENTO DE ORIGEM', r.documento_origem)}
      ${tr('PERÍODO DE PREVISÃO', `INÍCIO: ${r.inicio_previsao_utc || '-'} | TÉRMINO: ${r.validade_asd === 'SIM' ? 'ASD' : (r.fim_previsao_utc || '-')}`)}
      ${tr('NOME DA COMISSÃO', r.nome_comissao)}
      ${tr('REFERÊNCIA P/ MSG', r.referencia_msg)}
      ${tr('ÁREA ABRANGIDA', r.area_abrangida)}
      ${tr('CANAL DE TRANSMISSÃO', canalTxt)}
      ${tr('ENVIAR', prodLinhas.join('\n'))}
      ${tr('HORIZONTE DE PREVISÃO', horTxt)}
      ${tr('HORÁRIO LIMITE DE TRANSMISSÃO', r.horario_limite_transmissao || 'PADRÃO')}
      ${tr('OBSERVAÇÕES', r.observacoes)}
    </table:table>
    ${posResumo ? `<text:p text:style-name="Bold">POSIÇÕES / DERROTA (${r.posicoes.length} ponto(s))</text:p>${posResumo.split('\n').map((l) => `<text:p>${escXmlBpme(l)}</text:p>`).join('')}` : ''}
    ${r.texto_documento_origem ? `<text:p text:style-name="Bold">MENSAGEM DE ORIGEM</text:p>${r.texto_documento_origem.split('\n').map((l) => `<text:p>${escXmlBpme(l)}</text:p>`).join('')}` : ''}
  </office:text></office:body>
</office:document-content>`;

    const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`;

    return criarZipStoreBytesBpme([
      { name: 'mimetype', data: 'application/vnd.oasis.opendocument.text' },
      { name: 'content.xml', data: contentXml },
      { name: 'META-INF/manifest.xml', data: manifestXml }
    ]);
  }

  function gerarBlobOdtPapeletaBpmeV56(reg) {
    return new Blob([gerarBytesOdtPapeletaBpmeV56(reg)], { type: 'application/vnd.oasis.opendocument.text' });
  }

  /* ==========================================================================
     6. SINCRONIZAÇÃO DE PASTA DE REDE, RECONCILIAÇÃO & EXCLUSÃO
     ========================================================================== */
  function chaveCanonicaBpmeV56(reg) {
    if (reg.fileKey) return 'FILE::' + reg.fileKey;
    const sol = normalizarTextoBuscaBpme(reg.solicitante || '');
    const doc = normalizarTextoBuscaBpme(reg.documento_origem || '');
    const ini = normalizarTextoBuscaBpme(reg.inicio_previsao_utc || '');
    return `KEY::${sol}|${doc}|${ini}`;
  }

  function sincronizarAcervoComQuadroPlantaoBpmeV56(acervoItems) {
    if (typeof global.state !== 'object' || !global.state) return;
    if (!Array.isArray(global.state.bpmes)) global.state.bpmes = [];

    acervoItems.forEach((item) => {
      if (item.status !== 'EM_VIGOR' && item.status !== 'AGUARDANDO') return;
      const key = chaveCanonicaBpmeV56(item);
      const solNorm = normalizarTextoBuscaBpme(item.solicitante || '');
      const existing = global.state.bpmes.find((b) =>
        (b.bpmeV56Key && b.bpmeV56Key === key) ||
        (solNorm && normalizarTextoBuscaBpme(b.sol || '') === solNorm && String(b.inicio || '').trim() === String(item.inicio_previsao_utc || '').trim())
      );

      const canalParts = [];
      if (item.canal_recim === 'SIM') canalParts.push('RECIM');
      if (item.canal_email === 'SIM') canalParts.push('E-MAIL');
      if (item.canal_whatsapp === 'SIM') canalParts.push('WHATSAPP');
      const canalStr = canalParts.join(' / ') || 'RECIM';
      const catPlantao = (existing && existing.cat && existing.cat !== 'AGUARDANDO') ? existing.cat : 'ESPECIAL';

      if (existing) {
        existing.bpmeV56Key = key;
        existing.sol = item.solicitante || existing.sol;
        existing.cat = catPlantao;
        existing.targetCat = catPlantao;
        existing.pendingAutoStart = item.status === 'AGUARDANDO';
        existing.sigilo = item.acesso_restrito === 'SIM' ? 'RESTRITO' : (existing.sigilo || 'OSTENSIVO');
        existing.canal = canalStr;
        existing.inicio = item.inicio_previsao_utc || existing.inicio;
        existing.termino = item.validade_asd === 'SIM' ? 'ASD' : (item.fim_previsao_utc || existing.termino);
        existing.obs = item.observacoes || item.nome_comissao || existing.obs;
      } else {
        global.state.bpmes.push({
          id: 'bpme_v56_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          bpmeV56Key: key,
          sol: item.solicitante || item.fileName || 'BPME',
          cat: catPlantao,
          targetCat: catPlantao,
          pendingAutoStart: item.status === 'AGUARDANDO',
          sigilo: item.acesso_restrito === 'SIM' ? 'RESTRITO' : 'OSTENSIVO',
          canal: canalStr,
          inicio: item.inicio_previsao_utc || '',
          termino: item.validade_asd === 'SIM' ? 'ASD' : (item.fim_previsao_utc || ''),
          obs: item.observacoes || item.nome_comissao || '',
          addPortal: 'NÃO',
          inControl: true,
          emailTimeZ: '',
          recimTimeZ: '',
          secomDateTime: ''
        });
      }
    });
  }

  function reconciliarListaPapeletasBpmeV56(parsedList, opts = {}) {
    const acervo = garantirEstadoBpmeAcervoV56();
    const byId = new Map();
    const byKey = new Map();
    acervo.items.forEach((it) => {
      if (it.id) byId.set(it.id, it);
      byKey.set(chaveCanonicaBpmeV56(it), it);
    });

    let inseridos = 0, atualizados = 0, encerradosPorRemocao = 0;
    const seenKeys = new Set();

    (parsedList || []).forEach((novo) => {
      const k = chaveCanonicaBpmeV56(novo);
      seenKeys.add(k);
      const prev = (novo.id && byId.get(novo.id)) || byKey.get(k);
      if (prev) {
        const prevKey = chaveCanonicaBpmeV56(prev);
        Object.assign(prev, novo, {
          id: prev.id || ('bpme_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
          _forcadoEncerrada: false,
          updatedAt: new Date().toISOString()
        });
        // Atualiza chave no quadro do plantão caso o solicitante/data tenha mudado durante edição
        if (prevKey !== k && typeof global.state === 'object' && Array.isArray(global.state.bpmes)) {
          global.state.bpmes.forEach((b) => { if (b.bpmeV56Key === prevKey) b.bpmeV56Key = k; });
        }
        atualizados++;
      } else {
        const rec = Object.assign({}, novo, {
          id: novo.id || ('bpme_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
          updatedAt: new Date().toISOString()
        });
        acervo.items.push(rec);
        byId.set(rec.id, rec);
        byKey.set(k, rec);
        inseridos++;
      }
    });

    if (opts.markMissingAsClosed && opts.folderName) {
      acervo.items.forEach((it) => {
        if (it.sourceFolder === opts.folderName && !seenKeys.has(chaveCanonicaBpmeV56(it))) {
          if (it.status !== 'CANCELADA' && it.status !== 'ENCERRADA') {
            it.status = 'ENCERRADA';
            it._forcadoEncerrada = true;
            it.updatedAt = new Date().toISOString();
            encerradosPorRemocao++;
          }
        }
      });
    }

    acervo.updatedAt = new Date().toISOString();
    if (opts.folderName) acervo.folderMeta.name = opts.folderName;
    acervo.folderMeta.lastSyncIso = acervo.updatedAt;
    acervo.folderMeta.lastSummary = `${inseridos} novas • ${atualizados} atualizadas • ${encerradosPorRemocao} encerradas`;

    sincronizarAcervoComQuadroPlantaoBpmeV56(acervo.items);
    reavaliarPrazosBpmeV56();
    return { inseridos, atualizados, encerradosPorRemocao, total: acervo.items.length };
  }

  function executarExclusaoItemBpmeV56(id) {
    const acervo = garantirEstadoBpmeAcervoV56();
    const idx = acervo.items.findIndex((x) => x.id === id);
    if (idx < 0) return false;
    const item = acervo.items[idx];
    const key = chaveCanonicaBpmeV56(item);
    const solNorm = normalizarTextoBuscaBpme(item.solicitante || '');
    acervo.items.splice(idx, 1);
    acervo.updatedAt = new Date().toISOString();

    if (typeof global.state === 'object' && global.state && Array.isArray(global.state.bpmes)) {
      global.state.bpmes = global.state.bpmes.filter((b) => {
        if (b.bpmeV56Key && b.bpmeV56Key === key) return false;
        if (solNorm && normalizarTextoBuscaBpme(b.sol || '') === solNorm && String(b.inicio || '').trim() === String(item.inicio_previsao_utc || '').trim()) return false;
        return true;
      });
    }
    if (bpmeUiStateV56.draft && bpmeUiStateV56.draft.id === id) {
      bpmeUiStateV56.draft = criarRascunhoBpmeVazioV56();
      bpmeUiStateV56.rawInputText = '';
      bpmeUiStateV56.attachedMedia = null;
      bpmeUiStateV56.aiDiag = null;
    }
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    atualizarBadgesBpmeV56();
    if (typeof global.renderizarTudo === 'function') {
      try { global.renderizarTudo(); } catch (_) {}
    }
    renderizarCentralBpmeV56();
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(`BPME "${item.solicitante || item.fileName || id}" excluída da Central e do Plantão.`, 'success');
    }
    return true;
  }

  function excluirItemBpmeV56(id, skipConfirm = false) {
    const acervo = garantirEstadoBpmeAcervoV56();
    const item = acervo.items.find((x) => x.id === id);
    if (!item) return false;
    if (skipConfirm) return executarExclusaoItemBpmeV56(id);
    const titulo = '🗑️ Excluir BPME';
    const msg = `Deseja excluir permanentemente a BPME "${item.solicitante || item.fileName || id}" da Central e do quadro de controle do Plantão?`;
    if (typeof global.abrirConfirmacao === 'function') {
      global.abrirConfirmacao(titulo, msg, () => executarExclusaoItemBpmeV56(id), 'Excluir BPME', true);
      return true;
    }
    if (typeof global.confirm === 'function' && !global.confirm(msg)) return false;
    return executarExclusaoItemBpmeV56(id);
  }

  // IndexedDB para persistir FileSystemDirectoryHandle
  function abrirIdbDirBpmeV56() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB indisponível'));
      const req = indexedDB.open(BPME_V56_DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(BPME_V56_STORE)) req.result.createObjectStore(BPME_V56_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function salvarDirHandleBpmeV56(handle) {
    try {
      const db = await abrirIdbDirBpmeV56();
      const tx = db.transaction(BPME_V56_STORE, 'readwrite');
      tx.objectStore(BPME_V56_STORE).put(handle, BPME_V56_DIR_KEY);
    } catch (_) {}
  }

  async function carregarDirHandleBpmeV56() {
    try {
      const db = await abrirIdbDirBpmeV56();
      return await new Promise((resolve) => {
        const tx = db.transaction(BPME_V56_STORE, 'readonly');
        const req = tx.objectStore(BPME_V56_STORE).get(BPME_V56_DIR_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  }

  async function verificarStatusPermissaoPastaBpmeV56() {
    let handle = bpmeUiStateV56.dirHandle;
    if (!handle) {
      handle = await carregarDirHandleBpmeV56();
      bpmeUiStateV56.dirHandle = handle;
    }
    if (!handle) {
      bpmeUiStateV56.dirPermission = 'none';
      return 'none';
    }
    try {
      const perm = typeof handle.queryPermission === 'function' ? await handle.queryPermission({ mode: 'read' }) : 'granted';
      bpmeUiStateV56.dirPermission = perm === 'granted' ? 'granted' : 'prompt';
      return bpmeUiStateV56.dirPermission;
    } catch (_) {
      bpmeUiStateV56.dirPermission = 'prompt';
      return 'prompt';
    }
  }

  async function vincularPastaRedeBpmeV56() {
    if (typeof global.showDirectoryPicker === 'function') {
      try {
        const handle = await global.showDirectoryPicker({ mode: 'read' });
        bpmeUiStateV56.dirHandle = handle;
        bpmeUiStateV56.dirPermission = 'granted';
        await salvarDirHandleBpmeV56(handle);
        const acervo = garantirEstadoBpmeAcervoV56();
        acervo.folderMeta.name = handle.name || 'Pasta BPME';
        atualizarPainelConfigPastaBpmeV56();
        await sincronizarPastaBpmeV56({ silent: false });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    const inp = document.getElementById('bpmeV56FallbackDirInput');
    if (inp) inp.click();
    else if (typeof global.mostrarToast === 'function') {
      global.mostrarToast('Abra a aba Gestão BPME ou use Chrome/Edge para vincular a pasta de rede.', 'warn');
    }
  }

  async function sincronizarPastaBpmeV56(opts = {}) {
    let handle = bpmeUiStateV56.dirHandle;
    if (!handle) {
      handle = await carregarDirHandleBpmeV56();
      bpmeUiStateV56.dirHandle = handle;
    }
    if (!handle) {
      bpmeUiStateV56.dirPermission = 'none';
      if (!opts.silent && typeof global.mostrarToast === 'function') {
        global.mostrarToast('Vincule primeiro a pasta de rede das papeletas BPME.', 'warn');
      }
      atualizarPainelConfigPastaBpmeV56();
      return null;
    }

    try {
      if (typeof handle.queryPermission === 'function') {
        let perm = await handle.queryPermission({ mode: 'read' });
        if (perm !== 'granted' && !opts.silent && typeof handle.requestPermission === 'function') {
          perm = await handle.requestPermission({ mode: 'read' });
        }
        bpmeUiStateV56.dirPermission = perm === 'granted' ? 'granted' : 'prompt';
        if (perm !== 'granted') {
          atualizarPainelConfigPastaBpmeV56();
          renderizarCentralBpmeV56();
          return null;
        }
      }
      const files = [];
      for await (const [, entry] of handle.entries()) {
        if (entry.kind === 'file' && /\.(odt|docx)$/i.test(entry.name) && !entry.name.startsWith('~$') && !entry.name.startsWith('.~')) {
          files.push(await entry.getFile());
        }
      }
      return await processarArquivosPapeletaBpmeV56(files, handle.name || 'Pasta BPME', true);
    } catch (err) {
      if (!opts.silent && typeof global.mostrarToast === 'function') {
        global.mostrarToast('Erro ao ler pasta BPME: ' + (err && err.message ? err.message : err), 'error');
      }
      return null;
    }
  }

  async function processarArquivosPapeletaBpmeV56(fileList, folderName = '', markMissing = false) {
    const arr = Array.from(fileList || []).filter((f) => /\.(odt|docx)$/i.test(f.name) && !f.name.startsWith('~$') && !f.name.startsWith('.~'));
    if (!arr.length) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('Nenhuma papeleta .ODT ou .DOCX encontrada.', 'warn');
      return null;
    }
    const parsed = [];
    for (const f of arr) {
      try {
        const { fullText, tableRows } = await lerArquivoParaTextoETabelaBpmeV56(f, f.name);
        const rec = parsePapeletaBpmeV56(fullText, f.name, tableRows);
        rec.sourceFolder = folderName || 'Upload Manual';
        parsed.push(rec);
      } catch (_) {}
    }
    const res = reconciliarListaPapeletasBpmeV56(parsed, { folderName: folderName || 'Upload Manual', markMissingAsClosed: markMissing });
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    atualizarBadgesBpmeV56();
    atualizarPainelConfigPastaBpmeV56();
    renderizarCentralBpmeV56();
    if (typeof global.renderizarTudo === 'function') {
      try { global.renderizarTudo(); } catch (_) {}
    }
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(`BPME sincronizado: ${res.inseridos} novas, ${res.atualizados} atualizadas, ${res.encerradosPorRemocao} encerradas.`, 'success');
    }
    return res;
  }

  function configurarIntervaloAutoSyncBpmeV56(minVal, silentRender = false) {
    const mins = Math.max(0, Math.min(240, parseInt(minVal, 10) || 0));
    const acervo = garantirEstadoBpmeAcervoV56();
    acervo.folderMeta.autoIntervalMin = mins;
    if (bpmeUiStateV56.autoTimerId) {
      clearInterval(bpmeUiStateV56.autoTimerId);
      bpmeUiStateV56.autoTimerId = null;
    }
    if (mins > 0) {
      bpmeUiStateV56.autoTimerId = setInterval(() => {
        sincronizarPastaBpmeV56({ silent: true });
      }, mins * 60000);
    }
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    atualizarPainelConfigPastaBpmeV56();
    if (!silentRender) renderizarCentralBpmeV56();
  }

  function definirPresetIntervaloPastaBpmeV56(prefix, mins) {
    const inp = document.getElementById(`cfgBpmeNetMin_${prefix}`);
    if (inp) inp.value = String(mins);
    salvarConfigPastaBpmeV56(prefix);
  }

  function salvarConfigPastaBpmeV56(prefix) {
    const acervo = garantirEstadoBpmeAcervoV56();
    const pathEl = document.getElementById(`cfgBpmeNetPath_${prefix}`);
    const minEl = document.getElementById(`cfgBpmeNetMin_${prefix}`);
    if (pathEl) acervo.folderMeta.networkPathHint = String(pathEl.value || '').trim();
    const mins = minEl ? Math.max(0, Math.min(240, parseInt(minEl.value, 10) || 0)) : (acervo.folderMeta.autoIntervalMin || 0);
    configurarIntervaloAutoSyncBpmeV56(mins, false);
    if (typeof global.mostrarToast === 'function') {
      global.mostrarToast(mins > 0
        ? `Pasta BPME configurada: busca automática a cada ${mins} min.`
        : 'Pasta BPME configurada (busca automática desligada).', 'success');
    }
  }

  function atualizarPainelConfigPastaBpmeV56() {
    if (typeof document === 'undefined') return;
    const acervo = garantirEstadoBpmeAcervoV56();
    const fm = acervo.folderMeta || {};
    const perm = bpmeUiStateV56.dirPermission;
    let badgeTxt = '⚪ Nenhuma pasta';
    let badgeCls = 'badge badge-muted';
    if (perm === 'granted' && fm.name) {
      badgeTxt = `🟢 ${fm.name} (${fm.autoIntervalMin > 0 ? fm.autoIntervalMin + 'm' : 'manual'})`;
      badgeCls = 'badge badge-success';
    } else if (perm === 'prompt' || fm.name) {
      badgeTxt = `🔒 Reautorizar: ${fm.name || 'Pasta BPME'}`;
      badgeCls = 'badge badge-warn';
    }
    ['common', 'sec'].forEach((pfx) => {
      const b = document.getElementById(`cfgBpmeNetStatusBadge_${pfx}`);
      if (b) { b.textContent = badgeTxt; b.className = badgeCls; }
      const pEl = document.getElementById(`cfgBpmeNetPath_${pfx}`);
      if (pEl && document.activeElement !== pEl) pEl.value = fm.networkPathHint || '';
      const mEl = document.getElementById(`cfgBpmeNetMin_${pfx}`);
      if (mEl && document.activeElement !== mEl) mEl.value = String(fm.autoIntervalMin || 0);
      const sEl = document.getElementById(`cfgBpmeNetSummary_${pfx}`);
      if (sEl) {
        const last = fm.lastSyncIso ? new Date(fm.lastSyncIso).toLocaleString('pt-BR') : 'Nunca sincronizada';
        sEl.textContent = `Última sincronia: ${last}${fm.lastSummary ? ' • ' + fm.lastSummary : ''}`;
      }
    });
  }

  function abrirConfigPastaRedeBpmeV56() {
    if (typeof global.sectionUnlocked !== 'undefined' && global.sectionUnlocked && typeof global.abrirModalConfigSecaoV47 === 'function') {
      global.abrirModalConfigSecaoV47();
    } else if (typeof global.abrirModalConfig === 'function') {
      global.abrirModalConfig();
    }
    setTimeout(atualizarPainelConfigPastaBpmeV56, 40);
  }

  /* ==========================================================================
     7. IA GEMINI MULTIMODAL SOB DEMANDA (MODO HÍBRIDO — BUG CORRIGIDO)
     ========================================================================== */
  function bpmeUiStateV56OnRawInput(val) {
    bpmeUiStateV56.rawInputText = String(val || '');
    bpmeUiStateV56.draft.texto_documento_origem = bpmeUiStateV56.rawInputText;
  }

  async function decifrarSolicitacaoComGeminiBpmeV56() {
    // SEMPRE lê primeiro o conteúdo vivo do textarea (corrige o bug "manda colar")
    const rawEl = typeof document !== 'undefined' ? document.getElementById('bpmeRawInputArea') : null;
    if (rawEl) bpmeUiStateV56.rawInputText = String(rawEl.value || '');
    const txt = String(bpmeUiStateV56.rawInputText || '').trim();
    const media = bpmeUiStateV56.attachedMedia;

    if (!txt && !media) {
      bpmeUiStateV56.aiDiag = { type: 'err', msg: 'Cole a mensagem na caixa de texto ou arraste um anexo/imagem antes de clicar em Decifrar com IA.' };
      if (typeof global.mostrarToast === 'function') global.mostrarToast(bpmeUiStateV56.aiDiag.msg, 'warn');
      renderizarCentralBpmeV56();
      return { ok: false, error: bpmeUiStateV56.aiDiag.msg };
    }
    if (typeof global.executarInteracaoGeminiSMM !== 'function') {
      bpmeUiStateV56.aiDiag = { type: 'err', msg: 'Módulo IA Gemini indisponível neste ambiente.' };
      if (typeof global.mostrarToast === 'function') global.mostrarToast(bpmeUiStateV56.aiDiag.msg, 'warn');
      renderizarCentralBpmeV56();
      return { ok: false, error: bpmeUiStateV56.aiDiag.msg };
    }

    bpmeUiStateV56.aiLoading = true;
    bpmeUiStateV56.aiDiag = { type: 'info', msg: 'Consultando Google Gemini (gemini-helium)...' };
    renderizarCentralBpmeV56();

    try {
      const sys = [
        'Você é um especialista do Serviço Meteorológico Marinho (SMM/CHM - Marinha do Brasil).',
        'Extraia os dados da solicitação de BPME (SIGAD, RECIM, e-mail, WhatsApp, PDF ou imagem) em JSON estrito.',
        'Datas em DD/MM/YYYY HH:MM (UTC). Coordenadas em GMS (ex.: 22°49\'25"S e 043°16\'03"W).',
        'Retorne APENAS JSON válido com as chaves: solicitante, documento_origem, inicio_previsao_utc, fim_previsao_utc, validade_asd (SIM/NÃO), nome_comissao, referencia_msg, area_abrangida, acesso_restrito (SIM/NÃO), canal_recim (SIM/NÃO), recim_para, recim_info, canal_email (SIM/NÃO), email_para, email_copia, canal_whatsapp (SIM/NÃO), horizonte_24_48 (SIM/NÃO), horizonte_72 (SIM/NÃO), horizonte_96 (SIM/NÃO), horario_limite_transmissao, observacoes, parametros (objeto com chaves do portal e SIM/NÃO), posicoes (array de objetos com DATA_HORA_UTC, LATITUDE_1_NORTE, LONGITUDE_1_OESTE, LATITUDE_2_SUL, LONGITUDE_2_LESTE, VELOCIDADE_NOS, RAIO_DE_INCERTEZA_MN, FIM_PONTO_UTC).'
      ].join(' ');

      let inputPayload = txt;
      if (media && media.base64) {
        inputPayload = [
          { type: 'text', text: txt || `Extraia todos os dados de solicitação de BPME presentes no anexo "${media.name}".` },
          { type: media.isImage ? 'image' : 'document', data: media.base64, mime_type: media.mimeType }
        ];
      }

      const resp = await global.executarInteracaoGeminiSMM({
        action: 'bpme_parse',
        systemInstruction: sys,
        input: inputPayload,
        supervisorOnly: false
      });

      if (!resp || resp.ok === false) {
        throw new Error((resp && resp.error) || 'Falha na resposta da IA Gemini.');
      }

      let data = resp.json && typeof resp.json === 'object' ? resp.json : null;
      if (!data) {
        const rawOut = typeof resp === 'string' ? resp : (resp.text || resp.output || '');
        const clean = String(rawOut).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
        const jsonMatch = clean.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('A IA não retornou um JSON estruturado válido.');
        data = JSON.parse(jsonMatch[0]);
      }

      const d = bpmeUiStateV56.draft;
      Object.keys(data).forEach((k) => {
        if (k === 'parametros' && data.parametros && typeof data.parametros === 'object') {
          Object.assign(d.parametros, data.parametros);
        } else if (k === 'posicoes' && Array.isArray(data.posicoes) && data.posicoes.length) {
          d.posicoesPlanejadas = data.posicoes.slice();
          aplicarDerrotaMeteorologicaEmDraftBpmeV56(d);
        } else if (data[k] != null && String(data[k]).trim() !== '' && k in d) {
          d[k] = data[k];
        }
      });

      d.texto_documento_origem = txt || d.texto_documento_origem;
      d.dentroMetareaV = estaDentroMetareaVBpme(d.posicoes);
      const calc = calcularStatusEDiasBpmeV56(d);
      d.status = calc.status;
      d.diasPrevisao = calc.diasPrevisao;
      const provLabel = resp.label || (resp.provider === 'openai' ? 'OpenAI / ChatGPT' : 'Google Gemini');
      const fallbackCount = Array.isArray(resp.attempts) ? Math.max(0, resp.attempts.length - 1) : 0;
      const fbNote = fallbackCount > 0 ? ` — ${fallbackCount} fallback automático` : '';
      bpmeUiStateV56.aiDiag = {
        type: 'ok',
        msg: `✅ Decifrado via ${provLabel} (${resp.model || 'IA'} • ${resp.via || 'API'}${fbNote}): ${(d.posicoes || []).length} posição(ões) carregada(s). Confira e exporte.`
      };
      if (typeof global.mostrarToast === 'function') global.mostrarToast(bpmeUiStateV56.aiDiag.msg, 'success');
      return { ok: true, data };
    } catch (err) {
      const errMsg = (err && err.message) ? err.message : String(err);
      bpmeUiStateV56.aiDiag = { type: 'err', msg: `⚠️ IA: ${errMsg}`, showConfigBtn: true };
      if (typeof global.mostrarToast === 'function') global.mostrarToast(bpmeUiStateV56.aiDiag.msg, 'warn');
      return { ok: false, error: errMsg };
    } finally {
      bpmeUiStateV56.aiLoading = false;
      renderizarCentralBpmeV56();
    }
  }

  /* ==========================================================================
     8. MAPA NÁUTICO LEAFLET (APP_SOL_BPME.html — SOMENTE VISUALIZAÇÃO)
     ========================================================================== */
  function carregarLeafletLazyBpmeV56() {
    if (typeof global.L !== 'undefined') return Promise.resolve(true);
    if (typeof document === 'undefined') return Promise.resolve(false);
    if (_leafletLoadPromise) return _leafletLoadPromise;

    _leafletLoadPromise = new Promise((resolve) => {
      if (!document.querySelector(`link[href="${LEAFLET_CSS_URL}"]`)) {
        const lnk = document.createElement('link');
        lnk.rel = 'stylesheet';
        lnk.href = LEAFLET_CSS_URL;
        document.head.appendChild(lnk);
      }
      const timer = setTimeout(() => resolve(typeof global.L !== 'undefined'), 6000);
      const sc = document.createElement('script');
      sc.src = LEAFLET_JS_URL;
      sc.async = true;
      sc.onload = () => { clearTimeout(timer); resolve(typeof global.L !== 'undefined'); };
      sc.onerror = () => { clearTimeout(timer); resolve(false); };
      document.head.appendChild(sc);
    });
    return _leafletLoadPromise;
  }

  function extrairGeometriasParaMapaBpmeV56(draft) {
    const parseList = (arr) => (arr || []).map((p, idx) => {
      const lat1 = parsearCoordenadaUnicaBpme(p.LATITUDE_1_NORTE, true);
      const lon1 = parsearCoordenadaUnicaBpme(p.LONGITUDE_1_OESTE, false);
      const lat2 = parsearCoordenadaUnicaBpme(p.LATITUDE_2_SUL, true);
      const lon2 = parsearCoordenadaUnicaBpme(p.LONGITUDE_2_LESTE, false);
      const lat3 = parsearCoordenadaUnicaBpme(p.LATITUDE_3, true);
      const lon3 = parsearCoordenadaUnicaBpme(p.LONGITUDE_3, false);
      const lat4 = parsearCoordenadaUnicaBpme(p.LATITUDE_4, true);
      const lon4 = parsearCoordenadaUnicaBpme(p.LONGITUDE_4, false);
      const raio = parseFloat(String(p.RAIO_DE_INCERTEZA_MN || '0').replace(',', '.')) || 0;
      const vel = parseFloat(String(p.VELOCIDADE_NOS || '0').replace(',', '.')) || 0;
      return { idx: idx + 1, dt: p.DATA_HORA_UTC || '', fim: p.FIM_PONTO_UTC || '', lat1, lon1, lat2, lon2, lat3, lon3, lat4, lon4, raio, vel };
    }).filter((g) => g.lat1 != null && g.lon1 != null);

    const activeRaw = parseList(draft && draft.posicoes);
    const plannedRaw = parseList(draft && draft.posicoesPlanejadas && draft.posicoesPlanejadas.length ? draft.posicoesPlanejadas : draft && draft.posicoes);

    const routeActive = [];
    const polygons = [];
    const circles = [];

    activeRaw.forEach((g) => {
      if (g.lat3 != null && g.lon3 != null) {
        const verts = [[g.lat1, g.lon1], [g.lat2, g.lon2], [g.lat3, g.lon3]];
        if (g.lat4 != null && g.lon4 != null) verts.push([g.lat4, g.lon4]);
        polygons.push({ name: `Polígono #${g.idx}`, dt: g.dt, fim: g.fim, vertices: verts });
      } else if (g.lat2 != null && g.lon2 != null) {
        polygons.push({
          name: `Área #${g.idx}`, dt: g.dt, fim: g.fim,
          vertices: [[g.lat1, g.lon1], [g.lat1, g.lon2], [g.lat2, g.lon2], [g.lat2, g.lon1]]
        });
      } else if (g.raio > 0) {
        circles.push({ name: `Círculo #${g.idx}`, dt: g.dt, fim: g.fim, lat: g.lat1, lon: g.lon1, raio: g.raio });
      } else {
        routeActive.push(g);
      }
    });

    const routePlanned = plannedRaw.filter((g) => g.lat2 == null && g.lat3 == null && g.raio <= 0);
    return { routePlanned, routeActive, polygons, circles };
  }

  function obterUltimoPontoAncoraMapaBpmeV56() {
    const geoms = extrairGeometriasParaMapaBpmeV56(bpmeUiStateV56.draft);
    if (geoms.routeActive.length) {
      const p = geoms.routeActive[geoms.routeActive.length - 1];
      return { lat: p.lat1, lon: p.lon1 };
    }
    if (geoms.circles.length) {
      const c = geoms.circles[geoms.circles.length - 1];
      return { lat: c.lat, lon: c.lon };
    }
    if (geoms.polygons.length && geoms.polygons[0].vertices.length) {
      const v = geoms.polygons[0].vertices[0];
      return { lat: v[0], lon: v[1] };
    }
    return null;
  }

  function limparReguaMapaBpmeV56() {
    if (bpmeUiStateV56.layerRuler) bpmeUiStateV56.layerRuler.clearLayers();
    bpmeUiStateV56.rulerLine = null;
    bpmeUiStateV56.rulerMarker = null;
  }

  function atualizarReguaCursorMapaBpmeV56(lat, lon) {
    let readout = `Cursor: ${decimalParaDmsBpme(lat, true)} / ${decimalParaDmsBpme(lon, false)}`;
    const anchor = obterUltimoPontoAncoraMapaBpmeV56();
    if (bpmeUiStateV56.mapChkRuler && anchor) {
      const distNm = haversineNmBpme(anchor.lat, anchor.lon, lat, lon);
      const brg = Math.round(bearingDegBpme(anchor.lat, anchor.lon, lat, lon));
      readout += ` | Dist: ${distNm.toFixed(1)} MN (${String(brg).padStart(3, '0')}°)`;

      if (bpmeUiStateV56.leafletReady && typeof global.L !== 'undefined' && bpmeUiStateV56.layerRuler) {
        const latlngs = [[anchor.lat, anchor.lon], [lat, lon]];
        if (!bpmeUiStateV56.rulerLine) {
          bpmeUiStateV56.rulerLine = global.L.polyline(latlngs, { color: '#00e5ff', weight: 1.8, dashArray: '5 5', interactive: false }).addTo(bpmeUiStateV56.layerRuler);
        } else {
          bpmeUiStateV56.rulerLine.setLatLngs(latlngs);
        }
        const html = `<div class="nm-ruler-tooltip">${distNm.toFixed(1)} MN • ${String(brg).padStart(3, '0')}°</div>`;
        const icon = global.L.divIcon({ className: '', html, iconSize: [0, 0], iconAnchor: [0, 0] });
        if (!bpmeUiStateV56.rulerMarker) {
          bpmeUiStateV56.rulerMarker = global.L.marker([lat, lon], { interactive: false, icon }).addTo(bpmeUiStateV56.layerRuler);
        } else {
          bpmeUiStateV56.rulerMarker.setLatLng([lat, lon]);
          bpmeUiStateV56.rulerMarker.setIcon(icon);
        }
      }
    } else {
      limparReguaMapaBpmeV56();
    }
    const el = document.getElementById('bpmeV56MapCoordsReadout');
    if (el) el.textContent = readout;
  }

  function destruirMapaLeafletAnteriorBpmeV56() {
    if (bpmeUiStateV56.leafletMap) {
      try { bpmeUiStateV56.leafletMap.remove(); } catch (_) {}
    }
    bpmeUiStateV56.leafletMap = null;
    bpmeUiStateV56.leafletReady = false;
    bpmeUiStateV56.layerMetarea = null;
    bpmeUiStateV56.layerSubareas = null;
    bpmeUiStateV56.layerPlanned = null;
    bpmeUiStateV56.layerHalos = null;
    bpmeUiStateV56.layerActive = null;
    bpmeUiStateV56.layerRuler = null;
    bpmeUiStateV56.rulerLine = null;
    bpmeUiStateV56.rulerMarker = null;
  }

  function ativarCanvasOfflineMapaBpmeV56() {
    bpmeUiStateV56.leafletReady = false;
    const mapDiv = document.getElementById('bpmeV56LeafletMap');
    const canvas = document.getElementById('bpmeV56OfflineCanvas');
    if (mapDiv) mapDiv.style.display = 'none';
    if (!canvas) return;
    canvas.style.display = 'block';
    canvas.onmousemove = (e) => {
      const r = canvas.getBoundingClientRect();
      const lon = -56 + ((e.clientX - r.left) / Math.max(1, r.width)) * 40;
      const lat = 9 - ((e.clientY - r.top) / Math.max(1, r.height)) * 48;
      bpmeUiStateV56.offlineHover = { lat, lon };
      atualizarReguaCursorMapaBpmeV56(lat, lon);
      desenharCanvasOfflineBpmeV56();
    };
    canvas.onmouseleave = () => {
      bpmeUiStateV56.offlineHover = null;
      desenharCanvasOfflineBpmeV56();
    };
    desenharCanvasOfflineBpmeV56();
  }

  function desenharCanvasOfflineBpmeV56() {
    const canvas = document.getElementById('bpmeV56OfflineCanvas');
    if (!canvas || canvas.style.display === 'none' || typeof canvas.getContext !== 'function') return;
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.clientWidth || 720;
    canvas.height = canvas.clientHeight || 420;
    const W = canvas.width, H = canvas.height;
    const proj = (lat, lon) => [((lon + 56) / 40) * W, ((9 - lat) / 48) * H];

    ctx.fillStyle = '#071b33';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(180,210,240,0.16)';
    ctx.lineWidth = 1;
    for (let lon = -55; lon <= -20; lon += 5) { const [x] = proj(0, lon); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let lat = 5; lat >= -35; lat -= 5) { const [, y] = proj(lat, -55); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    if (bpmeUiStateV56.mapChkMetarea) {
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5; ctx.beginPath();
      METAREA_V_OUTER.forEach(([lat, lon], i) => { const [x, y] = proj(lat, lon); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
    }
    if (bpmeUiStateV56.mapChkSubareas) {
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      METAREA_SUBAREA_LINES.forEach((line) => {
        ctx.beginPath();
        line.forEach(([lat, lon], i) => { const [x, y] = proj(lat, lon); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.stroke();
      });
      ctx.setLineDash([]);
    }

    const geoms = extrairGeometriasParaMapaBpmeV56(bpmeUiStateV56.draft);
    const mode = bpmeUiStateV56.mapCompareMode || 'both';
    const showBefore = (mode === 'both' || mode === 'before') && bpmeUiStateV56.mapChkPlanned;
    const showAfter = (mode === 'both' || mode === 'after');

    if (showBefore && geoms.routePlanned.length) {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.8; ctx.setLineDash([4, 4]); ctx.beginPath();
      geoms.routePlanned.forEach((p, i) => { const [x, y] = proj(p.lat1, p.lon1); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke(); ctx.setLineDash([]);
      geoms.routePlanned.forEach((p) => {
        const [x, y] = proj(p.lat1, p.lon1);
        ctx.beginPath(); ctx.arc(x, y, 2.8, 0, Math.PI * 2); ctx.fillStyle = '#38bdf8'; ctx.fill();
      });
    }
    if (showAfter && geoms.routeActive.length) {
      if (bpmeUiStateV56.mapChkHalos && bpmeUiStateV56.meteoEnabled) {
        const haloPx = Math.max(10, Math.min(48, (bpmeUiStateV56.meteoRadiusNm / 60) * (W / 40)));
        geoms.routeActive.forEach((p) => {
          const [x, y] = proj(p.lat1, p.lon1);
          ctx.beginPath(); ctx.arc(x, y, haloPx, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(245, 158, 11, 0.14)'; ctx.fill();
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
        });
      }
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.6; ctx.beginPath();
      geoms.routeActive.forEach((p, i) => { const [x, y] = proj(p.lat1, p.lon1); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
      geoms.routeActive.forEach((p) => {
        const [x, y] = proj(p.lat1, p.lon1);
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#facc15'; ctx.fill();
      });
    }
    geoms.polygons.forEach((poly) => {
      ctx.strokeStyle = '#10b981'; ctx.fillStyle = 'rgba(16,185,129,0.18)'; ctx.lineWidth = 2; ctx.beginPath();
      poly.vertices.forEach(([lat, lon], i) => { const [x, y] = proj(lat, lon); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    geoms.circles.forEach((c) => {
      const [x, y] = proj(c.lat, c.lon);
      ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.arc(x, y, Math.max(8, c.raio * 0.35), 0, Math.PI * 2); ctx.stroke();
    });

    const anchor = obterUltimoPontoAncoraMapaBpmeV56();
    if (anchor && bpmeUiStateV56.offlineHover && bpmeUiStateV56.mapChkRuler) {
      const [x1, y1] = proj(anchor.lat, anchor.lon), [x2, y2] = proj(bpmeUiStateV56.offlineHover.lat, bpmeUiStateV56.offlineHover.lon);
      ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
    }
  }

  function renderizarCamadasMapaBpmeV56() {
    if (!bpmeUiStateV56.leafletReady || typeof global.L === 'undefined') {
      desenharCanvasOfflineBpmeV56();
      return;
    }
    const L = global.L;
    bpmeUiStateV56.layerMetarea.clearLayers();
    bpmeUiStateV56.layerSubareas.clearLayers();
    bpmeUiStateV56.layerPlanned.clearLayers();
    if (bpmeUiStateV56.layerHalos) bpmeUiStateV56.layerHalos.clearLayers();
    bpmeUiStateV56.layerActive.clearLayers();

    if (bpmeUiStateV56.mapChkMetarea) {
      L.polyline(METAREA_V_OUTER, { color: '#facc15', weight: 3, opacity: 0.95 }).addTo(bpmeUiStateV56.layerMetarea);
    }
    if (bpmeUiStateV56.mapChkSubareas) {
      METAREA_SUBAREA_LINES.forEach((line) => {
        L.polyline(line, { color: '#ef4444', weight: 1.7, opacity: 0.88, dashArray: '6 4' }).addTo(bpmeUiStateV56.layerSubareas);
      });
    }

    const geoms = extrairGeometriasParaMapaBpmeV56(bpmeUiStateV56.draft);
    const mode = bpmeUiStateV56.mapCompareMode || 'both';
    const showBefore = (mode === 'both' || mode === 'before') && bpmeUiStateV56.mapChkPlanned;
    const showAfter = (mode === 'both' || mode === 'after');

    if (showBefore && geoms.routePlanned.length) {
      L.polyline(geoms.routePlanned.map((p) => [p.lat1, p.lon1]), { color: '#38bdf8', weight: 2, dashArray: '5 5', opacity: 0.85 }).addTo(bpmeUiStateV56.layerPlanned);
      geoms.routePlanned.forEach((p, i) => {
        L.circleMarker([p.lat1, p.lon1], { radius: 4, color: '#38bdf8', fillColor: '#003865', fillOpacity: 0.9 })
          .bindPopup(`<strong>Original do Navio #${i + 1}</strong><br>${escHtmlBpme(p.dt)}<br>${decimalParaDmsBpme(p.lat1, true)} / ${decimalParaDmsBpme(p.lon1, false)}<br>Vel: ${p.vel} kt`)
          .addTo(bpmeUiStateV56.layerPlanned);
      });
    }

    if (showAfter && geoms.routeActive.length) {
      const activeOrigArr = bpmeUiStateV56.draft.posicoes || [];
      // Agrupa pontos meteorológicos que compartilham a mesma coordenada comum (vários dias na mesma área)
      const uniqueCoordMap = new Map();
      geoms.routeActive.forEach((p, i) => {
        const meta = activeOrigArr[i] || {};
        const key = `${p.lat1.toFixed(3)},${p.lon1.toFixed(3)}`;
        if (!uniqueCoordMap.has(key)) {
          uniqueCoordMap.set(key, { p, meta, dias: [], indices: [] });
        }
        const entry = uniqueCoordMap.get(key);
        entry.indices.push(i + 1);
        if (p.dt) entry.dias.push(p.dt);
      });

      if (bpmeUiStateV56.mapChkHalos && bpmeUiStateV56.meteoEnabled && bpmeUiStateV56.layerHalos) {
        uniqueCoordMap.forEach(({ p, meta }) => {
          const rNm = Number(meta._raioCfgNm) || bpmeUiStateV56.meteoRadiusNm || 60;
          L.circle([p.lat1, p.lon1], {
            radius: rNm * 1852,
            color: '#f59e0b',
            weight: 1.2,
            dashArray: '4 4',
            fillColor: '#f59e0b',
            fillOpacity: 0.11,
            interactive: false
          }).addTo(bpmeUiStateV56.layerHalos);
        });
      }
      L.polyline(geoms.routeActive.map((p) => [p.lat1, p.lon1]), { color: '#f59e0b', weight: 3.2, opacity: 0.96 }).addTo(bpmeUiStateV56.layerActive);
      let grpIdx = 0;
      uniqueCoordMap.forEach(({ p, meta, dias }) => {
        grpIdx++;
        const extra = meta._qtdOriginais > 1 ? `<br>Área comum: <strong>${meta._qtdOriginais} pts originais</strong> (raio real ~${meta._raioRealNm || 0} MN)` : '';
        const sub = meta._subarea ? `<br>Subárea: <strong>${escHtmlBpme(meta._subarea)}</strong>` : '';
        const diasStr = dias.length > 1
          ? `<br>Dias cobertos (${dias.length}): <strong>${escHtmlBpme(dias.map((d) => d.slice(0, 5)).join(', '))}</strong>`
          : (p.dt ? `<br>${escHtmlBpme(p.dt)}${p.fim ? ' até ' + escHtmlBpme(p.fim) : ''}` : '');
        L.circleMarker([p.lat1, p.lon1], { radius: 6.5, color: '#00274c', fillColor: '#facc15', fillOpacity: 1, weight: 2 })
          .bindPopup(`<strong>Área Meteorológica #${grpIdx}</strong>${diasStr}<br>${decimalParaDmsBpme(p.lat1, true)} / ${decimalParaDmsBpme(p.lon1, false)}${extra}${sub}`)
          .addTo(bpmeUiStateV56.layerActive);
      });
    }

    geoms.polygons.forEach((poly) => {
      L.polygon(poly.vertices, { color: '#10b981', weight: 2.5, fillColor: '#10b981', fillOpacity: 0.16 })
        .bindPopup(`<strong>${escHtmlBpme(poly.name)}</strong><br>${escHtmlBpme(poly.dt)}${poly.fim ? ' até ' + escHtmlBpme(poly.fim) : ''}`)
        .addTo(bpmeUiStateV56.layerActive);
    });

    geoms.circles.forEach((c) => {
      L.circle([c.lat, c.lon], { radius: c.raio * 1852, color: '#a855f7', weight: 2.5, fillColor: '#a855f7', fillOpacity: 0.15 })
        .bindPopup(`<strong>${escHtmlBpme(c.name)}</strong><br>${escHtmlBpme(c.dt)}<br>Raio: ${c.raio} MN`)
        .addTo(bpmeUiStateV56.layerActive);
      L.circleMarker([c.lat, c.lon], { radius: 5.5, color: '#3b0764', fillColor: '#c084fc', fillOpacity: 1, weight: 2 }).addTo(bpmeUiStateV56.layerActive);
    });
  }

  async function iniciarOuAtualizarMapaBpmeV56() {
    if (typeof document === 'undefined') return;
    const mapDiv = document.getElementById('bpmeV56LeafletMap');
    if (!mapDiv) return;

    destruirMapaLeafletAnteriorBpmeV56();
    const ok = await carregarLeafletLazyBpmeV56();
    const stillThere = document.getElementById('bpmeV56LeafletMap');
    if (!stillThere) return;

    if (ok && typeof global.L !== 'undefined') {
      try {
        const L = global.L;
        bpmeUiStateV56.leafletMap = L.map(stillThere, { center: [-17.5, -38.0], zoom: 4, zoomControl: true });
        L.tileLayer(ESRI_OCEAN_TILE_URL, { attribution: 'Esri Ocean • DHN/CHM', maxZoom: 13 }).addTo(bpmeUiStateV56.leafletMap);
        bpmeUiStateV56.layerMetarea = L.layerGroup().addTo(bpmeUiStateV56.leafletMap);
        bpmeUiStateV56.layerSubareas = L.layerGroup().addTo(bpmeUiStateV56.leafletMap);
        bpmeUiStateV56.layerPlanned = L.layerGroup().addTo(bpmeUiStateV56.leafletMap);
        bpmeUiStateV56.layerHalos = L.layerGroup().addTo(bpmeUiStateV56.leafletMap);
        bpmeUiStateV56.layerActive = L.layerGroup().addTo(bpmeUiStateV56.leafletMap);
        bpmeUiStateV56.layerRuler = L.layerGroup().addTo(bpmeUiStateV56.leafletMap);

        // SOMENTE VISUALIZAÇÃO: apenas mousemove/mouseout para Régua MN (NENHUM listener de click para inserir pontos)
        bpmeUiStateV56.leafletMap.on('mousemove', (e) => atualizarReguaCursorMapaBpmeV56(e.latlng.lat, e.latlng.lng));
        bpmeUiStateV56.leafletMap.on('mouseout', () => limparReguaMapaBpmeV56());

        bpmeUiStateV56.leafletReady = true;
        renderizarCamadasMapaBpmeV56();
        enquadrarGeometriaMapaBpmeV56();
        setTimeout(() => { if (bpmeUiStateV56.leafletMap) bpmeUiStateV56.leafletMap.invalidateSize(); }, 120);
        return;
      } catch (_) {}
    }
    ativarCanvasOfflineMapaBpmeV56();
  }

  function focarMetareaVMapaBpmeV56() {
    if (bpmeUiStateV56.leafletReady && bpmeUiStateV56.leafletMap) bpmeUiStateV56.leafletMap.setView([-16.0, -37.0], 4);
  }

  function enquadrarGeometriaMapaBpmeV56() {
    if (!bpmeUiStateV56.leafletReady || !bpmeUiStateV56.leafletMap) return;
    const geoms = extrairGeometriasParaMapaBpmeV56(bpmeUiStateV56.draft);
    const pts = [
      ...geoms.routeActive.map((p) => [p.lat1, p.lon1]),
      ...geoms.polygons.flatMap((p) => p.vertices),
      ...geoms.circles.map((c) => [c.lat, c.lon])
    ];
    if (pts.length >= 2) bpmeUiStateV56.leafletMap.fitBounds(pts, { padding: [36, 36] });
    else if (pts.length === 1) bpmeUiStateV56.leafletMap.setView(pts[0], 7);
    else focarMetareaVMapaBpmeV56();
  }

  function alternarTelaCheiaMapaBpmeV56() {
    const wrap = document.getElementById('bpmeV56MapWrapper');
    if (!wrap) return;
    wrap.classList.toggle('fullscreen');
    setTimeout(() => {
      if (bpmeUiStateV56.leafletReady && bpmeUiStateV56.leafletMap) bpmeUiStateV56.leafletMap.invalidateSize();
      else desenharCanvasOfflineBpmeV56();
    }, 100);
  }

  function alternarCamadaMapaBpmeV56(key, checked) {
    bpmeUiStateV56[key] = !!checked;
    if (key === 'mapChkRuler' && !checked) limparReguaMapaBpmeV56();
    renderizarCamadasMapaBpmeV56();
  }

  /* ==========================================================================
     9. ESTATÍSTICAS DE BPME & EXPORTAÇÃO .XLS
     ========================================================================== */
  function obterTrimestreSmmBpme(mes1a12) {
    if (mes1a12 === 12 || mes1a12 === 1 || mes1a12 === 2) return 1;
    if (mes1a12 >= 3 && mes1a12 <= 5) return 2;
    if (mes1a12 >= 6 && mes1a12 <= 8) return 3;
    return 4;
  }

  function calcularEstatisticasBpmeV56(items, filtros = {}) {
    const list = (items || []).filter((it) => {
      const dt = parsearDataHoraUtcBpme(it.inicio_previsao_utc) || parsearDataHoraUtcBpme(it.updatedAt);
      const yr = dt ? String(dt.getUTCFullYear()) : '';
      const mo = dt ? String(dt.getUTCMonth() + 1).padStart(2, '0') : '';
      const tri = dt ? String(obterTrimestreSmmBpme(dt.getUTCMonth() + 1)) : '';
      if (filtros.year && filtros.year !== 'ALL' && yr !== String(filtros.year)) return false;
      if (filtros.quarter && filtros.quarter !== 'ALL' && tri !== String(filtros.quarter)) return false;
      if (filtros.month && filtros.month !== 'ALL' && mo !== String(filtros.month).padStart(2, '0')) return false;
      if (filtros.om && filtros.om !== 'ALL' && normalizarTextoBuscaBpme(it.solicitante) !== normalizarTextoBuscaBpme(filtros.om)) return false;
      if (filtros.status && filtros.status !== 'ALL' && it.status !== filtros.status) return false;
      return true;
    });

    const stats = {
      total: list.length, emVigor: 0, aguardando: 0, encerradas: 0, canceladas: 0, asd: 0,
      totalDias: 0, mediaDias: 0, maiorBpme: null, porMes: {}, picoMes: { key: '-', qtd: 0 },
      rankingOms: [], rankingProdutos: [], horizontes: { '24/48h': 0, '72h': 0, '96h': 0 },
      canais: { RECIM: 0, EMAIL: 0, WHATSAPP: 0 }, dentroMetareaV: 0, foraMetareaV: 0, filtrados: list
    };
    const omMap = {}, prodMap = {};

    list.forEach((it) => {
      if (it.status === 'EM_VIGOR') stats.emVigor++;
      else if (it.status === 'AGUARDANDO') stats.aguardando++;
      else if (it.status === 'ENCERRADA') stats.encerradas++;
      else if (it.status === 'CANCELADA') stats.canceladas++;
      if (it.validade_asd === 'SIM') stats.asd++;

      const dias = Number(it.diasPrevisao) || 0;
      stats.totalDias += dias;
      if (!stats.maiorBpme || dias > (stats.maiorBpme.dias || 0)) {
        stats.maiorBpme = { solicitante: it.solicitante || it.fileName || '-', dias, inicio: it.inicio_previsao_utc, fim: it.fim_previsao_utc };
      }
      const dt = parsearDataHoraUtcBpme(it.inicio_previsao_utc);
      if (dt) {
        const mk = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
        stats.porMes[mk] = (stats.porMes[mk] || 0) + 1;
      }
      const om = (it.solicitante || 'Não informado').trim();
      omMap[om] = (omMap[om] || 0) + 1;

      const pMap = it.parametros || {};
      BPME_PORTAL_PARAMS.forEach((p) => {
        if (String(pMap[p.key] || '').toUpperCase() === 'SIM') prodMap[p.label] = (prodMap[p.label] || 0) + 1;
      });
      if (it.horizonte_24_48 === 'SIM') stats.horizontes['24/48h']++;
      if (it.horizonte_72 === 'SIM') stats.horizontes['72h']++;
      if (it.horizonte_96 === 'SIM') stats.horizontes['96h']++;
      if (it.canal_recim === 'SIM') stats.canais.RECIM++;
      if (it.canal_email === 'SIM') stats.canais.EMAIL++;
      if (it.canal_whatsapp === 'SIM') stats.canais.WHATSAPP++;
      if (it.dentroMetareaV === false) stats.foraMetareaV++;
      else stats.dentroMetareaV++;
    });

    stats.totalDias = Math.round(stats.totalDias * 10) / 10;
    stats.mediaDias = list.length ? Math.round((stats.totalDias / list.length) * 10) / 10 : 0;
    Object.entries(stats.porMes).forEach(([k, v]) => { if (v > stats.picoMes.qtd) stats.picoMes = { key: k, qtd: v }; });
    stats.rankingOms = Object.entries(omMap).sort((a, b) => b[1] - a[1]).slice(0, 10);
    stats.rankingProdutos = Object.entries(prodMap).sort((a, b) => b[1] - a[1]).slice(0, 10);
    return stats;
  }

  function exportarEstatisticasBpmeXlsV56() {
    const acervo = garantirEstadoBpmeAcervoV56();
    const st = calcularEstatisticasBpmeV56(acervo.items, {
      year: bpmeUiStateV56.statsYear, quarter: bpmeUiStateV56.statsQuarter,
      month: bpmeUiStateV56.statsMonth, om: bpmeUiStateV56.statsOm, status: bpmeUiStateV56.statsStatus
    });
    const rows = st.filtrados.map((it) => `<tr>
      <td>${escHtmlBpme(it.solicitante)}</td><td>${escHtmlBpme(it.documento_origem)}</td><td>${escHtmlBpme(it.nome_comissao)}</td>
      <td>${escHtmlBpme(it.status)}</td><td>${escHtmlBpme(it.inicio_previsao_utc)}</td>
      <td>${escHtmlBpme(it.validade_asd === 'SIM' ? 'ASD' : it.fim_previsao_utc)}</td>
      <td>${it.diasPrevisao || 0}</td><td>${it.dentroMetareaV === false ? 'FORA' : 'DENTRO'}</td><td>${escHtmlBpme(it.area_abrangida)}</td>
    </tr>`).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/></head><body>
      <h3>Estatísticas de BPME — SMM / CH-12.2</h3>
      <p>Total: ${st.total} | Em Vigor: ${st.emVigor} | Aguardando: ${st.aguardando} | Encerradas: ${st.encerradas} | Canceladas: ${st.canceladas} | Total Dias: ${st.totalDias} | Média: ${st.mediaDias} dias</p>
      <table border="1"><thead><tr><th>Solicitante</th><th>Doc. Origem</th><th>Comissão</th><th>Status</th><th>Início UTC</th><th>Término UTC</th><th>Dias</th><th>METAREA V</th><th>Área</th></tr></thead><tbody>${rows}</tbody></table>
    </body></html>`;
    baixarBlobBpmeV56(new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' }), `Estatisticas_BPME_${new Date().toISOString().slice(0, 10)}.xls`);
  }

  function baixarBlobBpmeV56(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
  }

  /* ==========================================================================
     10. AÇÕES DO DIGITALIZADOR, DRAG-AND-DROP & EXPORTAÇÕES
     ========================================================================== */
  function lerFormularioDigitalizadorParaDraftBpmeV56() {
    const d = bpmeUiStateV56.draft;
    const getV = (id) => { const el = document.getElementById(id); return el ? el.value : undefined; };
    const fields = [
      'solicitante', 'documento_origem', 'inicio_previsao_utc', 'fim_previsao_utc',
      'validade_asd', 'nome_comissao', 'referencia_msg', 'area_abrangida',
      'acesso_restrito', 'canal_recim', 'recim_para', 'recim_info',
      'canal_email', 'email_para', 'email_copia', 'canal_whatsapp',
      'outros_produtos', 'horizonte_24_48', 'horizonte_72', 'horizonte_96',
      'horario_limite_transmissao', 'observacoes'
    ];
    fields.forEach((f) => { const v = getV('bpmeFld_' + f); if (v !== undefined) d[f] = v; });
    BPME_PORTAL_PARAMS.forEach((p) => {
      const chk = document.getElementById('bpmeProd_' + p.key.replace(/\./g, '_'));
      if (chk) d.parametros[p.key] = chk.checked ? 'SIM' : 'NÃO';
    });
    const rawEl = document.getElementById('bpmeRawInputArea');
    if (rawEl) {
      bpmeUiStateV56.rawInputText = rawEl.value;
      d.texto_documento_origem = rawEl.value;
    }
    const calc = calcularStatusEDiasBpmeV56(d);
    d.status = calc.status;
    d.diasPrevisao = calc.diasPrevisao;
    d.ultimoEnvio24h = calc.ultimoEnvio24h;
    d.envioAntecipado48h = calc.envioAntecipado48h;
    d.envioInicioStr = calc.envioInicioStr;
    d.ultimoEnvioStr = calc.ultimoEnvioStr;
    d.dentroMetareaV = estaDentroMetareaVBpme(d.posicoes);
    return d;
  }

  function gerarTextoBannerJanelaEnvioBpmeV56(reg) {
    const j = calcularJanelaEnvioBpmeV56(reg);
    if (!j.envioInicioStr) return '';
    if (j.isAsd || !j.ultimoEnvioStr) {
      return `📅 Janela de Envio SMM: inicia em ${j.envioInicioStr} (48h antes) • término ASD. A planilha .XLSX preserva o Período de Previsão oficial.`;
    }
    return `📅 Janela de Envio SMM: ${j.envioInicioStr} → ${j.ultimoEnvioStr} (início 48h antes • último envio só 24h em ${j.ultimoEnvioStr} • encerra em ${j.fimDiaStr}). A planilha .XLSX preserva o Período de Previsão oficial.`;
  }

  function atualizarPreviewJanelaEnvioBpmeV56() {
    if (typeof document === 'undefined') return;
    const ini = document.getElementById('bpmeFld_inicio_previsao_utc')?.value || '';
    const fim = document.getElementById('bpmeFld_fim_previsao_utc')?.value || '';
    const asd = document.getElementById('bpmeFld_validade_asd')?.value || 'NÃO';
    const d = bpmeUiStateV56.draft;
    d.inicio_previsao_utc = ini;
    d.fim_previsao_utc = fim;
    d.validade_asd = asd;
    const el = document.getElementById('bpmeV56EnvioBanner');
    if (!el) return;
    const txt = gerarTextoBannerJanelaEnvioBpmeV56(d);
    el.textContent = txt;
    el.style.display = txt ? 'block' : 'none';
  }

  function definirModoMapaComparacaoBpmeV56(mode) {
    bpmeUiStateV56.mapCompareMode = ['both', 'before', 'after'].includes(mode) ? mode : 'both';
    if (bpmeUiStateV56.mapCompareMode === 'before') bpmeUiStateV56.mapChkPlanned = true;
    renderizarCamadasMapaBpmeV56();
    document.querySelectorAll('.bpme-v56-map-mode-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-map-mode') === bpmeUiStateV56.mapCompareMode);
    });
  }

  function alternarDerrotaMeteoBpmeV56(enabled) {
    lerFormularioDigitalizadorParaDraftBpmeV56();
    bpmeUiStateV56.meteoEnabled = Boolean(enabled);
    salvarPrefsDerrotaMeteoBpmeV56();
    aplicarDerrotaMeteorologicaEmDraftBpmeV56(bpmeUiStateV56.draft);
    renderizarCentralBpmeV56();
  }

  function definirRaioDerrotaMeteoBpmeV56(radiusVal) {
    lerFormularioDigitalizadorParaDraftBpmeV56();
    bpmeUiStateV56.meteoRadiusNm = Math.max(5, Math.min(300, Number(radiusVal) || 60));
    salvarPrefsDerrotaMeteoBpmeV56();
    aplicarDerrotaMeteorologicaEmDraftBpmeV56(bpmeUiStateV56.draft);
    renderizarCentralBpmeV56();
  }

  function alternarSubareaDerrotaMeteoBpmeV56(checked) {
    lerFormularioDigitalizadorParaDraftBpmeV56();
    bpmeUiStateV56.meteoRespectSubarea = Boolean(checked);
    salvarPrefsDerrotaMeteoBpmeV56();
    aplicarDerrotaMeteorologicaEmDraftBpmeV56(bpmeUiStateV56.draft);
    renderizarCentralBpmeV56();
  }

  function alternarExportarRaioDerrotaMeteoBpmeV56(checked) {
    lerFormularioDigitalizadorParaDraftBpmeV56();
    bpmeUiStateV56.meteoExportRadiusCol = Boolean(checked);
    salvarPrefsDerrotaMeteoBpmeV56();
    aplicarDerrotaMeteorologicaEmDraftBpmeV56(bpmeUiStateV56.draft);
    renderizarCentralBpmeV56();
  }

  function recalcularDerrotaMeteoAtualBpmeV56() {
    lerFormularioDigitalizadorParaDraftBpmeV56();
    const rInp = document.getElementById('bpmeMeteoRadiusInput');
    if (rInp) bpmeUiStateV56.meteoRadiusNm = Math.max(5, Math.min(300, Number(rInp.value) || 60));
    salvarPrefsDerrotaMeteoBpmeV56();
    aplicarDerrotaMeteorologicaEmDraftBpmeV56(bpmeUiStateV56.draft);
    renderizarCentralBpmeV56();
    const st = bpmeUiStateV56.draft.meteoStats;
    if (st && typeof global.mostrarToast === 'function') {
      global.mostrarToast(`🧭 Derrota Meteorológica recalculada: ${st.originais} → ${st.meteorologicos} ponto(s) (raio ${st.raioNm} MN).`, 'success');
    }
  }

  function alternarVisaoTabelaPosBpmeV56(viewMode) {
    lerFormularioDigitalizadorParaDraftBpmeV56();
    bpmeUiStateV56.posTableView = viewMode === 'original' ? 'original' : 'meteo';
    renderizarCentralBpmeV56();
  }

  function analisarTextoDigitalizadorBpmeV56() {
    const rawEl = document.getElementById('bpmeRawInputArea');
    if (rawEl) bpmeUiStateV56.rawInputText = rawEl.value;
    const rInp = document.getElementById('bpmeMeteoRadiusInput');
    if (rInp) bpmeUiStateV56.meteoRadiusNm = Math.max(5, Math.min(300, Number(rInp.value) || 60));
    const prevId = bpmeUiStateV56.draft.id;
    const prevFileKey = bpmeUiStateV56.draft.fileKey;
    bpmeUiStateV56.draft = parseSolicitacaoLivreBpmeV56(bpmeUiStateV56.rawInputText, {
      fileName: bpmeUiStateV56.lastSourceFile,
      useMeteoRoute: bpmeUiStateV56.meteoEnabled,
      meteoRadiusNm: bpmeUiStateV56.meteoRadiusNm,
      meteoRespectSubarea: bpmeUiStateV56.meteoRespectSubarea,
      meteoExportRadiusCol: bpmeUiStateV56.meteoExportRadiusCol
    });
    if (prevId) bpmeUiStateV56.draft.id = prevId;
    if (prevFileKey && !bpmeUiStateV56.draft.fileKey) bpmeUiStateV56.draft.fileKey = prevFileKey;
    const origN = (bpmeUiStateV56.draft.posicoesPlanejadas || []).length;
    const metN = (bpmeUiStateV56.draft.posicoes || []).length;
    bpmeUiStateV56.aiDiag = {
      type: 'ok',
      msg: bpmeUiStateV56.meteoEnabled && origN > metN
        ? `⚡ Extração local concluída: ${origN} ponto(s) originais adaptados para ${metN} ponto(s) meteorológico(s) (raio ${bpmeUiStateV56.meteoRadiusNm} MN).`
        : `⚡ Extração local concluída: ${metN} posição(ões) detectada(s).`
    };
    renderizarCentralBpmeV56();
    if (typeof global.mostrarToast === 'function') global.mostrarToast(bpmeUiStateV56.aiDiag.msg, 'success');
  }

  function bpmeV56HandleDragOver(ev) {
    if (ev && typeof ev.preventDefault === 'function') { ev.preventDefault(); ev.stopPropagation(); }
    const dz = document.getElementById('bpmeV56Dropzone');
    if (dz) dz.classList.add('is-over');
  }

  function bpmeV56HandleDragLeave(ev) {
    if (ev && typeof ev.preventDefault === 'function') { ev.preventDefault(); ev.stopPropagation(); }
    const dz = document.getElementById('bpmeV56Dropzone');
    if (dz) dz.classList.remove('is-over');
  }

  function bpmeV56HandleDrop(ev) {
    if (ev && typeof ev.preventDefault === 'function') { ev.preventDefault(); ev.stopPropagation(); }
    const dz = document.getElementById('bpmeV56Dropzone');
    if (dz) dz.classList.remove('is-over');
    const files = ev && ev.dataTransfer && ev.dataTransfer.files;
    if (files && files.length) importarArquivoDigitalizadorBpmeV56(files);
  }

  async function importarArquivoDigitalizadorBpmeV56(fileList) {
    const f = fileList && fileList[0];
    if (!f) return;
    bpmeUiStateV56.lastSourceFile = f.name;
    bpmeUiStateV56.attachedMedia = null;
    try {
      const { fullText, tableRows, media } = await lerArquivoParaTextoETabelaBpmeV56(f, f.name);
      bpmeUiStateV56.rawInputText = fullText || '';
      if (media) bpmeUiStateV56.attachedMedia = media;

      if (media && media.isImage) {
        bpmeUiStateV56.aiDiag = {
          type: 'info',
          msg: `🖼️ Imagem "${f.name}" anexada! Clique em "✨ Decifrar com IA Gemini" para ler a imagem automaticamente.`
        };
      } else {
        const prevId = bpmeUiStateV56.draft.id;
        bpmeUiStateV56.draft = parseSolicitacaoLivreBpmeV56(fullText, {
          fileName: f.name,
          tableRows,
          optimize12kt: bpmeUiStateV56.optimize12kt
        });
        if (prevId) bpmeUiStateV56.draft.id = prevId;
        bpmeUiStateV56.aiDiag = {
          type: media ? 'info' : 'ok',
          msg: media
            ? `📄 PDF escaneado "${f.name}" anexado (${bpmeUiStateV56.draft.posicoes.length} pts). Clique em "✨ Decifrar com IA Gemini" para OCR multimodal.`
            : `📎 Arquivo "${f.name}" lido (${bpmeUiStateV56.draft.posicoes.length} posição(ões) extraída(s)).`
        };
      }
      renderizarCentralBpmeV56();
      if (typeof global.mostrarToast === 'function') global.mostrarToast(bpmeUiStateV56.aiDiag.msg, 'success');
    } catch (err) {
      bpmeUiStateV56.aiDiag = { type: 'err', msg: 'Falha ao ler arquivo: ' + (err && err.message ? err.message : err) };
      renderizarCentralBpmeV56();
      if (typeof global.mostrarToast === 'function') global.mostrarToast(bpmeUiStateV56.aiDiag.msg, 'error');
    }
  }

  function baixarXlsxPortalAtualBpmeV56(idOpcional) {
    let reg;
    if (idOpcional) {
      reg = garantirEstadoBpmeAcervoV56().items.find((x) => x.id === idOpcional);
    } else {
      reg = lerFormularioDigitalizadorParaDraftBpmeV56();
    }
    if (!reg) return;
    const slug = normalizarTextoBuscaBpme(reg.solicitante || 'BPME').replace(/[^A-Z0-9]+/g, '_').slice(0, 28) || 'SOLIC';
    const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 10) + 'Z';
    baixarBlobBpmeV56(gerarBlobXlsxPortalBpmeV56(reg), `BPME_${slug}_${stamp}.xlsx`);
  }

  function baixarOdtPapeletaAtualBpmeV56(idOpcional) {
    let reg;
    if (idOpcional) {
      reg = garantirEstadoBpmeAcervoV56().items.find((x) => x.id === idOpcional);
    } else {
      reg = lerFormularioDigitalizadorParaDraftBpmeV56();
    }
    if (!reg) return;
    const slug = normalizarTextoBuscaBpme(reg.solicitante || 'BPME').replace(/[^A-Z0-9]+/g, '_').slice(0, 32) || 'PAPELETA';
    baixarBlobBpmeV56(gerarBlobOdtPapeletaBpmeV56(reg), `BPME_${slug}.odt`);
  }

  function lancarDraftNoControleBpmeV56() {
    const d = lerFormularioDigitalizadorParaDraftBpmeV56();
    if (!d.solicitante) {
      if (typeof global.mostrarToast === 'function') global.mostrarToast('Informe o Solicitante antes de lançar no controle.', 'warn');
      return;
    }
    const clone = JSON.parse(JSON.stringify(d));
    clone.sourceFolder = clone.sourceFolder || 'Digitalizador SMM';
    reconciliarListaPapeletasBpmeV56([clone], { folderName: clone.sourceFolder, markMissingAsClosed: false });
    if (typeof global.salvarEstado === 'function') global.salvarEstado();
    atualizarBadgesBpmeV56();
    if (typeof global.renderizarTudo === 'function') {
      try { global.renderizarTudo(); } catch (_) {}
    }
    bpmeUiStateV56.subtab = 'vigor';
    renderizarCentralBpmeV56();
    if (typeof global.mostrarToast === 'function') global.mostrarToast(`BPME "${d.solicitante}" salva/atualizada no controle!`, 'success');
  }

  function abrirItemNoDigitalizadorBpmeV56(id) {
    const it = garantirEstadoBpmeAcervoV56().items.find((x) => x.id === id);
    if (!it) return;
    bpmeUiStateV56.draft = JSON.parse(JSON.stringify(it));
    if (!Array.isArray(bpmeUiStateV56.draft.posicoesPlanejadas)) bpmeUiStateV56.draft.posicoesPlanejadas = (bpmeUiStateV56.draft.posicoes || []).slice();
    bpmeUiStateV56.rawInputText = it.texto_documento_origem || '';
    bpmeUiStateV56.attachedMedia = null;
    bpmeUiStateV56.aiDiag = { type: 'info', msg: `✏️ Editando BPME "${it.solicitante || it.fileName}". Ao clicar em "Salvar / Atualizar no Controle", o registro será atualizado sem duplicar.` };
    bpmeUiStateV56.subtab = 'digitalizador';
    renderizarCentralBpmeV56();
  }

  function adicionarPosicaoManualBpmeV56() {
    lerFormularioDigitalizadorParaDraftBpmeV56();
    bpmeUiStateV56.draft.posicoes.push({
      DATA_HORA_UTC: bpmeUiStateV56.draft.inicio_previsao_utc || '',
      LATITUDE_1_NORTE: '', LONGITUDE_1_OESTE: '',
      LATITUDE_2_SUL: '', LONGITUDE_2_LESTE: '',
      LATITUDE_3: '', LONGITUDE_3: '', LATITUDE_4: '', LONGITUDE_4: '',
      VELOCIDADE_NOS: '0', RAIO_DE_INCERTEZA_MN: '', FIM_PONTO_UTC: ''
    });
    renderizarCentralBpmeV56();
  }

  function removerPosicaoManualBpmeV56(idx) {
    lerFormularioDigitalizadorParaDraftBpmeV56();
    bpmeUiStateV56.draft.posicoes.splice(idx, 1);
    renderizarCentralBpmeV56();
  }

  function atualizarCelulaPosicaoBpmeV56(idx, col, val) {
    if (!bpmeUiStateV56.draft.posicoes[idx]) return;
    bpmeUiStateV56.draft.posicoes[idx][col] = val;
    renderizarCamadasMapaBpmeV56();
  }

  /* ==========================================================================
     11. RENDERIZAÇÃO DA CENTRAL (BARRA FIXA REDE + 3 SUB-ABAS)
     ========================================================================== */
  function atualizarBadgesBpmeV56() {
    if (typeof document === 'undefined') return;
    const acervo = garantirEstadoBpmeAcervoV56();
    const ativos = acervo.items.filter((i) => i.status === 'EM_VIGOR' || i.status === 'AGUARDANDO').length;
    const count = ativos || acervo.items.length;
    ['badgeTabBpme', 'secBpmeCountBadge'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(count);
    });
  }

  function renderizarBarraPastaRedeBpmeV56(acervo) {
    const fm = acervo.folderMeta || {};
    const perm = bpmeUiStateV56.dirPermission;
    let statusBadge = `<span class="badge badge-muted">⚪ Sem pasta vinculada</span>`;
    if (perm === 'granted' && fm.name) {
      statusBadge = `<span class="badge badge-success">🟢 Conectada: ${escHtmlBpme(fm.name)}</span>`;
    } else if (perm === 'prompt' || fm.name) {
      statusBadge = `<button type="button" class="badge badge-warn" style="cursor:pointer;border:1px solid rgba(245,158,11,0.5);" onclick="sincronizarPastaBpmeV56({silent:false})" title="Após reiniciar o navegador, clique aqui para reautorizar em 1 clique">🔒 Reautorizar Pasta (${escHtmlBpme(fm.name || 'BPME')})</button>`;
    }
    const hintTxt = fm.networkPathHint ? `<span style="color:var(--text-muted);" title="Caminho de referência na rede">📍 ${escHtmlBpme(fm.networkPathHint)}</span>` : '';
    const autoTxt = fm.autoIntervalMin > 0 ? `⏱️ Auto-sync: <strong>${fm.autoIntervalMin} min</strong>` : '⏱️ Auto-sync: <strong>Desligado</strong>';
    const lastTxt = fm.lastSyncIso ? `Última: ${new Date(fm.lastSyncIso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Nunca sincronizada';

    return `
      <div class="bpme-v56-netbar">
        <div class="bpme-v56-netbar-info">
          <strong>📁 Pasta de Rede (Suboficial):</strong>
          ${statusBadge}
          ${hintTxt}
          <span>${autoTxt}</span>
          <span style="color:var(--text-muted);">• ${escHtmlBpme(lastTxt)}</span>
        </div>
        <div class="bpme-v56-netbar-actions">
          <button type="button" class="btn btn-xs btn-primary" onclick="vincularPastaRedeBpmeV56()">📂 Vincular / Trocar Pasta</button>
          <button type="button" class="btn btn-xs btn-info" onclick="sincronizarPastaBpmeV56({silent:false})">🔄 Puxar Agora</button>
          <button type="button" class="btn btn-xs btn-ghost" onclick="abrirConfigPastaRedeBpmeV56()" title="Configurar caminho da pasta de rede e tempo de busca automática">⚙️ Tempo / Rede</button>
          <input id="bpmeV56FallbackDirInput" type="file" webkitdirectory multiple style="display:none" onchange="processarArquivosPapeletaBpmeV56(this.files, 'Pasta Selecionada', true);this.value=''" />
        </div>
      </div>
    `;
  }

  function renderizarSubAbaVigorHtmlBpmeV56(acervo) {
    const q = normalizarTextoBuscaBpme(bpmeUiStateV56.search);
    const stFilter = bpmeUiStateV56.statusFilter;
    const items = acervo.items.filter((it) => {
      if (stFilter !== 'TODOS' && it.status !== stFilter) return false;
      if (q) {
        const hay = normalizarTextoBuscaBpme(`${it.solicitante} ${it.documento_origem} ${it.nome_comissao} ${it.area_abrangida} ${it.fileName}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const cntVigor = acervo.items.filter((i) => i.status === 'EM_VIGOR').length;
    const cntAguard = acervo.items.filter((i) => i.status === 'AGUARDANDO').length;
    const cntEnc = acervo.items.filter((i) => i.status === 'ENCERRADA').length;
    const cntCanc = acervo.items.filter((i) => i.status === 'CANCELADA').length;

    const rowsHtml = items.length ? items.map((it) => {
      const cls = it.status === 'EM_VIGOR' ? 'is-vigor' : (it.status === 'AGUARDANDO' ? 'is-aguardando' : (it.status === 'CANCELADA' ? 'is-cancelada' : 'is-encerrada'));
      const lbl = it.status === 'EM_VIGOR' ? 'Em Vigor' : (it.status === 'AGUARDANDO' ? 'Aguardando' : (it.status === 'CANCELADA' ? 'Cancelada' : 'Encerrada'));
      const jEnv = calcularJanelaEnvioBpmeV56(it);
      const badgeUlt24 = it.ultimoEnvio24h
        ? `<div style="margin-top:3px;"><span class="bpme-v56-status-pill is-ultimo24h" title="Último dia de envio (24h antes do término): enviar previsão SOMENTE para 24h">⚠️ ÚLTIMO ENVIO (SÓ 24h)</span></div>`
        : '';
      const badgeAnt48 = (!it.ultimoEnvio24h && it.envioAntecipado48h)
        ? `<div style="margin-top:3px;"><span class="bpme-v56-status-pill is-antecipado48h" title="Envio iniciado automaticamente 48h antes do período de previsão">🚀 48h antes</span></div>`
        : '';
      const janelaHtml = jEnv.envioInicioCurto
        ? `<div style="font-size:0.67rem;color:var(--accent);margin-top:2px;">Envio: ${escHtmlBpme(jEnv.envioInicioCurto)}${jEnv.ultimoEnvioCurto ? ' → ' + escHtmlBpme(jEnv.ultimoEnvioCurto) : ' (ASD)'}</div>`
        : '';
      const canais = [it.canal_recim === 'SIM' ? 'RECIM' : '', it.canal_email === 'SIM' ? 'E-mail' : '', it.canal_whatsapp === 'SIM' ? 'WhatsApp' : ''].filter(Boolean).join(' • ') || '-';
      return `<tr>
        <td><strong>${escHtmlBpme(it.solicitante || '-')}</strong><div style="font-size:0.69rem;color:var(--text-muted);">${escHtmlBpme(it.nome_comissao || it.fileName || '')}</div></td>
        <td><span class="bpme-v56-status-pill ${cls}">${lbl}</span>${badgeUlt24}${badgeAnt48}</td>
        <td style="white-space:nowrap;">${escHtmlBpme(it.inicio_previsao_utc || '-')}<br><span style="color:var(--text-muted);">${escHtmlBpme(it.validade_asd === 'SIM' ? 'ASD' : (it.fim_previsao_utc || '-'))}</span>${janelaHtml}</td>
        <td>${it.diasPrevisao || 0} d</td>
        <td>${escHtmlBpme(canais)}</td>
        <td>${(it.posicoes || []).length} pt(s)</td>
        <td style="white-space:nowrap;">
          <button type="button" class="btn btn-xs" onclick="abrirItemNoDigitalizadorBpmeV56('${escHtmlBpme(it.id)}')" title="Alterar / Editar BPME">✏️ Alterar</button>
          <button type="button" class="btn btn-xs btn-info" onclick="baixarXlsxPortalAtualBpmeV56('${escHtmlBpme(it.id)}')" title="Baixar Planilha .XLSX do Portal">📊 XLSX</button>
          <button type="button" class="btn btn-xs" onclick="baixarOdtPapeletaAtualBpmeV56('${escHtmlBpme(it.id)}')" title="Baixar Papeleta .ODT">📄 ODT</button>
          <button type="button" class="btn btn-xs btn-danger" onclick="excluirItemBpmeV56('${escHtmlBpme(it.id)}')" title="Excluir BPME">🗑️</button>
        </td>
      </tr>`;
    }).join('') : `<tr><td colspan="7" style="text-align:center;padding:18px;color:var(--text-muted);">Nenhuma papeleta BPME carregada neste filtro. Vincule a pasta de rede acima ou clique em "📥 Anexar Papeletas".</td></tr>`;

    return `
      <div class="bpme-v56-kpi-grid">
        <div class="bpme-v56-kpi"><span class="bpme-v56-kpi-lbl">Em Vigor</span><span class="bpme-v56-kpi-val" style="color:#10b981;">${cntVigor}</span></div>
        <div class="bpme-v56-kpi"><span class="bpme-v56-kpi-lbl">Aguardando</span><span class="bpme-v56-kpi-val" style="color:#f59e0b;">${cntAguard}</span></div>
        <div class="bpme-v56-kpi"><span class="bpme-v56-kpi-lbl">Encerradas</span><span class="bpme-v56-kpi-val">${cntEnc}</span></div>
        <div class="bpme-v56-kpi"><span class="bpme-v56-kpi-lbl">Canceladas</span><span class="bpme-v56-kpi-val" style="color:#ef4444;">${cntCanc}</span></div>
        <div class="bpme-v56-kpi"><span class="bpme-v56-kpi-lbl">Acervo Total</span><span class="bpme-v56-kpi-val">${acervo.items.length}</span></div>
      </div>

      <div class="bpme-v56-card">
        <div class="bpme-v56-card-head">
          <div class="bpme-v56-toolbar">
            <input type="text" class="inline-input" style="width:220px;" placeholder="🔍 Buscar OM, comissão, doc, área..." value="${escHtmlBpme(bpmeUiStateV56.search)}" oninput="bpmeUiStateV56SetSearch(this.value)" />
            <div class="pill-group">
              ${['TODOS', 'EM_VIGOR', 'AGUARDANDO', 'ENCERRADA', 'CANCELADA'].map((st) =>
                `<button type="button" class="pill-btn ${stFilter === st ? 'active' : ''}" onclick="bpmeUiStateV56SetStatus('${st}')">${st === 'TODOS' ? 'Todas' : st.replace('_', ' ')}</button>`
              ).join('')}
            </div>
          </div>
          <div class="bpme-v56-toolbar">
            <button type="button" class="btn btn-xs" onclick="document.getElementById('bpmeV56ManualFilesInput').click()">📥 Anexar Papeletas (.ODT/.DOCX)</button>
            <button type="button" class="btn btn-xs btn-primary" onclick="bpmeUiStateV56NovaSolicitacao()">➕ Nova Solicitação / Digitalizar</button>
            <input id="bpmeV56ManualFilesInput" type="file" accept=".odt,.docx" multiple style="display:none" onchange="processarArquivosPapeletaBpmeV56(this.files, 'Upload Manual', false);this.value=''" />
          </div>
        </div>
        <div class="bpme-v56-table-wrap">
          <table class="bpme-v56-table">
            <thead><tr><th>Solicitante / Comissão</th><th>Status</th><th>Período (UTC)</th><th>Dias</th><th>Canais</th><th>Posições</th><th>Ações</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderizarSubAbaDigitalizadorHtmlBpmeV56() {
    const d = bpmeUiStateV56.draft;
    const pMap = d.parametros || {};
    const origList = Array.isArray(d.posicoesPlanejadas) && d.posicoesPlanejadas.length ? d.posicoesPlanejadas : (d.posicoes || []);
    const metList = Array.isArray(d.posicoes) ? d.posicoes : [];
    const origCount = origList.length;
    const metCount = metList.length;
    const reducaoPct = origCount > 0 ? Math.max(0, Math.round(((origCount - metCount) / origCount) * 100)) : 0;
    const viewingOriginal = bpmeUiStateV56.posTableView === 'original';

    const posRows = viewingOriginal
      ? origList.map((pt, idx) => `<tr>
          <td>${idx + 1}</td>
          <td style="white-space:nowrap;">${escHtmlBpme(pt.DATA_HORA_UTC || '-')}</td>
          <td style="white-space:nowrap;">${escHtmlBpme(pt.FIM_PONTO_UTC || '-')}</td>
          <td class="mono">${escHtmlBpme(pt.LATITUDE_1_NORTE || '-')}</td>
          <td class="mono">${escHtmlBpme(pt.LONGITUDE_1_OESTE || '-')}</td>
          <td><span class="badge badge-info">Original</span></td>
          <td>${escHtmlBpme(pt.VELOCIDADE_NOS || '0')} kt</td>
          <td>${escHtmlBpme(pt.RAIO_DE_INCERTEZA_MN || '-')}</td>
          <td>—</td>
        </tr>`).join('')
      : metList.map((pt, idx) => {
          const infoTags = [];
          if (pt._origemDiaria === 'interpolado') infoTags.push('Auto 12Z (trânsito)');
          else if (pt._origemDiaria === 'extrapolado' || pt._origemDiaria === 'mesma_area') infoTags.push('Mesma área');
          else if (pt._origemDiaria === 'transito_00z') infoTags.push('Trânsito 00Z');
          else if (pt._origemDiaria === 'transito_12z') infoTags.push('Trânsito 12Z');
          else if (pt._origemDiaria === 'consolidado') infoTags.push('Consolidado 12Z');
          if (pt._qtdOriginais > 1 && pt._origemDiaria !== 'interpolado') infoTags.push(`${pt._qtdOriginais} pts`);
          if (pt._raioRealNm > 0) infoTags.push(`~${pt._raioRealNm} MN`);
          if (pt._subarea) infoTags.push(pt._subarea);
          if (pt._usouFallbackPontoReal) infoTags.push('mar');
          const infoTxt = infoTags.length ? infoTags.join(' • ') : 'Direto';
          return `<tr>
            <td>${idx + 1}</td>
            <td><input class="inline-input mono" style="width:128px;" data-smm-time="dmyhm" inputmode="numeric" maxlength="16" placeholder="DD/MM/YYYY HH:MM" value="${escHtmlBpme(pt.DATA_HORA_UTC || '')}" onchange="atualizarCelulaPosicaoBpmeV56(${idx},'DATA_HORA_UTC',this.value)" /></td>
            <td><input class="inline-input mono" style="width:128px;" data-smm-time="dmyhm" inputmode="numeric" maxlength="16" placeholder="DD/MM/YYYY HH:MM" value="${escHtmlBpme(pt.FIM_PONTO_UTC || '')}" onchange="atualizarCelulaPosicaoBpmeV56(${idx},'FIM_PONTO_UTC',this.value)" /></td>
            <td><input class="inline-input" style="width:94px;" value="${escHtmlBpme(pt.LATITUDE_1_NORTE || '')}" onchange="atualizarCelulaPosicaoBpmeV56(${idx},'LATITUDE_1_NORTE',this.value)" /></td>
            <td><input class="inline-input" style="width:100px;" value="${escHtmlBpme(pt.LONGITUDE_1_OESTE || '')}" onchange="atualizarCelulaPosicaoBpmeV56(${idx},'LONGITUDE_1_OESTE',this.value)" /></td>
            <td style="font-size:0.70rem;color:var(--text-muted);white-space:nowrap;">${escHtmlBpme(infoTxt)}</td>
            <td><input class="inline-input" style="width:46px;" value="${escHtmlBpme(pt.VELOCIDADE_NOS || '0')}" onchange="atualizarCelulaPosicaoBpmeV56(${idx},'VELOCIDADE_NOS',this.value)" /></td>
            <td><input class="inline-input" style="width:46px;" value="${escHtmlBpme(pt.RAIO_DE_INCERTEZA_MN || '')}" onchange="atualizarCelulaPosicaoBpmeV56(${idx},'RAIO_DE_INCERTEZA_MN',this.value)" /></td>
            <td><button type="button" class="btn btn-xs btn-danger" onclick="removerPosicaoManualBpmeV56(${idx})">✕</button></td>
          </tr>`;
        }).join('');

    const diagHtml = bpmeUiStateV56.aiDiag && bpmeUiStateV56.aiDiag.msg
      ? `<div id="bpmeV56AiDiag" class="bpme-v56-ai-diag ${bpmeUiStateV56.aiDiag.type === 'err' ? 'is-err' : (bpmeUiStateV56.aiDiag.type === 'ok' ? 'is-ok' : '')}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span>${escHtmlBpme(bpmeUiStateV56.aiDiag.msg)}</span>
          ${bpmeUiStateV56.aiDiag.showConfigBtn ? `<button type="button" class="btn btn-xs btn-primary" onclick="if(typeof abrirModalConfigAiProvidersV56==='function')abrirModalConfigAiProvidersV56()">⚙️ Configurar APIs de IA</button>` : ''}
        </div>`
      : '';

    const mediaBadge = bpmeUiStateV56.attachedMedia
      ? `<span class="badge badge-info">📎 Anexo pronto p/ IA: ${escHtmlBpme(bpmeUiStateV56.attachedMedia.name)}</span>`
      : '';

    const mapMode = bpmeUiStateV56.mapCompareMode || 'both';
    const mapBadgeTxt = origCount > 0 && bpmeUiStateV56.meteoEnabled
      ? `${origCount} → ${metCount} pts${reducaoPct > 0 ? ' (-' + reducaoPct + '%)' : ''}`
      : `${metCount} pt(s)`;

    return `
      <div class="bpme-v56-split">
        <div class="bpme-v56-card">
          <div class="bpme-v56-card-head">
            <div class="bpme-v56-card-title">📥 Entrada da Solicitação (Arraste o Anexo ou Cole o Texto)</div>
            ${mediaBadge}
          </div>
          <div id="bpmeV56Dropzone" class="bpme-v56-dropzone"
            onclick="document.getElementById('bpmeV56DigitFileInput').click()"
            ondragenter="bpmeV56HandleDragOver(event)"
            ondragover="bpmeV56HandleDragOver(event)"
            ondragleave="bpmeV56HandleDragLeave(event)"
            ondrop="bpmeV56HandleDrop(event)">
            📎 <strong>Arraste e solte aqui</strong> ou clique para anexar:<br>
            <span style="font-size:0.72rem;">.ODT, .DOCX, .PDF, .XLSX, .ODS, .CSV, .TXT, .RTZ, .GPX, .KML, NMEA ou <strong>Prints/Fotos (.PNG, .JPG, .WebP)</strong></span>
            <input id="bpmeV56DigitFileInput" type="file" accept=".odt,.docx,.pdf,.xlsx,.ods,.csv,.txt,.rtz,.gpx,.kml,.nmea,.log,.png,.jpg,.jpeg,.webp" style="display:none" onchange="importarArquivoDigitalizadorBpmeV56(this.files);this.value=''" />
          </div>
          <div class="bpme-v56-field">
            <label for="bpmeRawInputArea">Texto bruto da solicitação / mensagem</label>
            <textarea id="bpmeRawInputArea" rows="6" oninput="bpmeUiStateV56OnRawInput(this.value)" placeholder="Cole aqui a mensagem SIGAD, RECIM, e-mail, WhatsApp ou lista de 30–40 coordenadas...">${escHtmlBpme(bpmeUiStateV56.rawInputText)}</textarea>
          </div>

          <!-- BLOCO v56.2: CONTROLES DA DERROTA METEOROLÓGICA -->
          <div class="bpme-v56-meteo-box">
            <div class="bpme-v56-meteo-head">
              <label style="font-size:0.78rem;font-weight:800;display:inline-flex;align-items:center;gap:6px;cursor:pointer;color:var(--accent);">
                <input id="bpmeMeteoEnabledChk" type="checkbox" ${bpmeUiStateV56.meteoEnabled ? 'checked' : ''} onchange="alternarDerrotaMeteoBpmeV56(this.checked)" />
                🧭 Derrota Meteorológica (agrupar pontos próximos)
              </label>
              <button type="button" class="btn btn-xs btn-info" onclick="recalcularDerrotaMeteoAtualBpmeV56()">⚡ Recalcular</button>
            </div>
            <div class="bpme-v56-toolbar" style="gap:6px;">
              <label style="font-size:0.72rem;display:inline-flex;align-items:center;gap:5px;color:var(--text-muted);">
                Raio da área (MN):
                <input id="bpmeMeteoRadiusInput" class="inline-input mono" type="number" min="5" max="300" step="5" style="width:64px;text-align:center;" value="${bpmeUiStateV56.meteoRadiusNm}" onchange="definirRaioDerrotaMeteoBpmeV56(this.value)" />
              </label>
              <div class="bpme-v56-meteo-chips">
                ${[30, 45, 60, 90, 120].map((r) => `<button type="button" class="bpme-v56-chip-btn ${bpmeUiStateV56.meteoRadiusNm === r ? 'active' : ''}" onclick="definirRaioDerrotaMeteoBpmeV56(${r})">${r} MN</button>`).join('')}
              </div>
            </div>
            <div class="bpme-v56-toolbar" style="gap:10px;font-size:0.72rem;">
              <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
                <input id="bpmeMeteoSubareaChk" type="checkbox" ${bpmeUiStateV56.meteoRespectSubarea ? 'checked' : ''} onchange="alternarSubareaDerrotaMeteoBpmeV56(this.checked)" />
                Respeitar troca de Subárea METAREA V
              </label>
              <label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
                <input id="bpmeMeteoExportRadiusChk" type="checkbox" ${bpmeUiStateV56.meteoExportRadiusCol ? 'checked' : ''} onchange="alternarExportarRaioDerrotaMeteoBpmeV56(this.checked)" />
                Preencher RAIO_DE_INCERTEZA_MN no .XLSX
              </label>
            </div>
            ${origCount > 0 ? `<div id="bpmeV56MeteoSummary" class="bpme-v56-meteo-summary">
              <span>🧭 <strong>${origCount}</strong> pts originais → <strong>${metCount}</strong> pts meteorológicos${d.meteoStats && d.meteoStats.areasUnicas ? ` (<strong>${d.meteoStats.areasUnicas}</strong> área(s) comum(ns)` : ''}${d.meteoStats && d.meteoStats.diasCobertos ? ` • <strong>${d.meteoStats.diasCobertos}</strong> dia(s) • ≥1 pt/dia p/ +24h/+48h)` : (d.meteoStats && d.meteoStats.areasUnicas ? ')' : '')}</span>
              <span style="color:var(--text-muted);">Raio: ${bpmeUiStateV56.meteoRadiusNm} MN</span>
            </div>` : ''}
          </div>

          <div class="bpme-v56-toolbar">
            <button type="button" class="btn btn-sm btn-primary" onclick="analisarTextoDigitalizadorBpmeV56()">⚡ Extrair Localmente</button>
            <button type="button" class="btn btn-sm btn-info" ${bpmeUiStateV56.aiLoading ? 'disabled' : ''} onclick="decifrarSolicitacaoComGeminiBpmeV56()" title="Usa fila Multi-IA (Google Gemini + OpenAI/ChatGPT) com rodízio automático">${bpmeUiStateV56.aiLoading ? '⏳ Decifrando...' : '✨ Decifrar com IA'}</button>
            <button type="button" class="btn btn-sm btn-ghost" onclick="if(typeof abrirModalConfigAiProvidersV56==='function')abrirModalConfigAiProvidersV56()" title="Configurar várias chaves Google Gemini e ChatGPT (rodízio automático)">⚙️ APIs IA</button>
            <button type="button" class="btn btn-sm" onclick="bpmeUiStateV56LimparRascunho()">🧹 Limpar</button>
          </div>
          ${diagHtml}

          <!-- MAPA NÁUTICO LEAFLET (APP_SOL_BPME.html — SOMENTE VISUALIZAÇÃO + ANTES × DEPOIS) -->
          <div id="bpmeV56MapWrapper" class="bpme-v56-map-pane">
            <div class="bpme-v56-map-bar">
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;">
                <strong style="color:#f3d778;">🗺️ Carta Náutica • METAREA V</strong>
                <span class="badge badge-info" style="font-size:0.66rem;">${escHtmlBpme(mapBadgeTxt)}</span>
                <div class="bpme-v56-map-mode-group" role="group" aria-label="Comparação Antes e Depois no Mapa">
                  <button type="button" class="bpme-v56-map-mode-btn ${mapMode === 'both' ? 'active' : ''}" data-map-mode="both" onclick="definirModoMapaComparacaoBpmeV56('both')">👁️ Antes × Depois</button>
                  <button type="button" class="bpme-v56-map-mode-btn ${mapMode === 'before' ? 'active' : ''}" data-map-mode="before" onclick="definirModoMapaComparacaoBpmeV56('before')">🚢 Só Antes</button>
                  <button type="button" class="bpme-v56-map-mode-btn ${mapMode === 'after' ? 'active' : ''}" data-map-mode="after" onclick="definirModoMapaComparacaoBpmeV56('after')">🧭 Só Depois</button>
                </div>
              </div>
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:7px;">
                <label><input id="bpmeMapChkRuler" type="checkbox" ${bpmeUiStateV56.mapChkRuler ? 'checked' : ''} onchange="alternarCamadaMapaBpmeV56('mapChkRuler',this.checked)" /> Régua MN</label>
                <label><input id="bpmeMapChkHalos" type="checkbox" ${bpmeUiStateV56.mapChkHalos ? 'checked' : ''} onchange="alternarCamadaMapaBpmeV56('mapChkHalos',this.checked)" /> Halos (MN)</label>
                <label><input id="bpmeMapChkMetarea" type="checkbox" ${bpmeUiStateV56.mapChkMetarea ? 'checked' : ''} onchange="alternarCamadaMapaBpmeV56('mapChkMetarea',this.checked)" /> METAREA V</label>
                <label><input id="bpmeMapChkSubareas" type="checkbox" ${bpmeUiStateV56.mapChkSubareas ? 'checked' : ''} onchange="alternarCamadaMapaBpmeV56('mapChkSubareas',this.checked)" /> Subáreas</label>
                <button type="button" class="btn btn-xs" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.25);" onclick="enquadrarGeometriaMapaBpmeV56()">Enquadrar</button>
                <button type="button" class="btn btn-xs" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.25);" onclick="focarMetareaVMapaBpmeV56()">METAREA V</button>
                <button type="button" class="btn btn-xs" style="background:#c8a232;color:#001a35;font-weight:800;" onclick="alternarTelaCheiaMapaBpmeV56()">⛶ Tela Cheia</button>
              </div>
            </div>
            <div class="bpme-v56-map-stage">
              <div id="bpmeV56LeafletMap"></div>
              <canvas id="bpmeV56OfflineCanvas"></canvas>
            </div>
            <div class="bpme-v56-map-footer">
              <div>
                <span><i class="bpme-v56-leg-line" style="background:#facc15;"></i>METAREA V</span> •
                <span><i class="bpme-v56-leg-line" style="background:#ef4444;"></i>Subáreas</span> •
                <span><i class="bpme-v56-leg-line" style="background:#38bdf8;"></i>Antes (Original)</span> •
                <span><i class="bpme-v56-leg-line" style="background:#f59e0b;"></i>Depois (Meteorológica)</span> •
                <span><i class="bpme-v56-leg-line" style="background:#10b981;"></i>Polígonos</span> •
                <span><i class="bpme-v56-leg-line" style="background:#a855f7;"></i>Círculos</span>
              </div>
              <div id="bpmeV56MapCoordsReadout" class="mono">Cursor: --°--'--"-- / ---°--'--"--</div>
            </div>
          </div>
        </div>

        <div class="bpme-v56-card">
          <div class="bpme-v56-card-head">
            <div class="bpme-v56-card-title">📝 Conferência &amp; Exportação (Planilha do Portal + Papeleta .ODT)</div>
            <div class="bpme-v56-toolbar">
              <button type="button" class="btn btn-xs btn-primary" onclick="baixarXlsxPortalAtualBpmeV56()">📊 Baixar .XLSX do Portal</button>
              <button type="button" class="btn btn-xs btn-info" onclick="baixarOdtPapeletaAtualBpmeV56()">📄 Baixar Papeleta .ODT</button>
              <button type="button" class="btn btn-xs btn-success" onclick="lancarDraftNoControleBpmeV56()">${d.id ? '💾 Salvar Alterações' : '🚀 Lançar no Controle'}</button>
            </div>
          </div>

          <div class="bpme-v56-form-grid">
            <div class="bpme-v56-field"><label>Solicitante *</label><input id="bpmeFld_solicitante" value="${escHtmlBpme(d.solicitante)}" /></div>
            <div class="bpme-v56-field"><label>Documento de Origem *</label><input id="bpmeFld_documento_origem" value="${escHtmlBpme(d.documento_origem)}" /></div>
            <div class="bpme-v56-field"><label>Início Previsão (UTC) *</label><input id="bpmeFld_inicio_previsao_utc" class="mono" data-smm-time="dmyhm" inputmode="numeric" maxlength="16" placeholder="DD/MM/YYYY HH:MM" value="${escHtmlBpme(d.inicio_previsao_utc)}" oninput="atualizarPreviewJanelaEnvioBpmeV56()" /></div>
            <div class="bpme-v56-field"><label>Término Previsão (UTC)</label><input id="bpmeFld_fim_previsao_utc" class="mono" data-smm-time="dmyhm" inputmode="numeric" maxlength="16" placeholder="DD/MM/YYYY HH:MM" value="${escHtmlBpme(d.fim_previsao_utc)}" oninput="atualizarPreviewJanelaEnvioBpmeV56()" /></div>
            <div class="bpme-v56-field"><label>Validade ASD?</label><select id="bpmeFld_validade_asd" onchange="atualizarPreviewJanelaEnvioBpmeV56()"><option value="NÃO" ${d.validade_asd !== 'SIM' ? 'selected' : ''}>NÃO</option><option value="SIM" ${d.validade_asd === 'SIM' ? 'selected' : ''}>SIM (ASD)</option></select></div>
            <div class="bpme-v56-field"><label>Acesso Restrito?</label><select id="bpmeFld_acesso_restrito"><option value="NÃO" ${d.acesso_restrito !== 'SIM' ? 'selected' : ''}>NÃO</option><option value="SIM" ${d.acesso_restrito === 'SIM' ? 'selected' : ''}>SIM</option></select></div>
            ${(() => { const bTxt = gerarTextoBannerJanelaEnvioBpmeV56(d); return `<div id="bpmeV56EnvioBanner" class="bpme-v56-envio-banner span-2" style="display:${bTxt ? 'block' : 'none'};">${escHtmlBpme(bTxt)}</div>`; })()}
            <div class="bpme-v56-field span-2"><label>Nome da Comissão</label><input id="bpmeFld_nome_comissao" value="${escHtmlBpme(d.nome_comissao)}" /></div>
            <div class="bpme-v56-field"><label>Referência p/ MSG</label><input id="bpmeFld_referencia_msg" value="${escHtmlBpme(d.referencia_msg)}" /></div>
            <div class="bpme-v56-field"><label>Horário Limite Transmissão</label><input id="bpmeFld_horario_limite_transmissao" value="${escHtmlBpme(d.horario_limite_transmissao || 'PADRÃO')}" /></div>
            <div class="bpme-v56-field span-2"><label>Área Abrangida</label><input id="bpmeFld_area_abrangida" value="${escHtmlBpme(d.area_abrangida)}" /></div>
            <div class="bpme-v56-field"><label>Canal RECIM</label><select id="bpmeFld_canal_recim"><option value="NÃO" ${d.canal_recim !== 'SIM' ? 'selected' : ''}>NÃO</option><option value="SIM" ${d.canal_recim === 'SIM' ? 'selected' : ''}>SIM</option></select></div>
            <div class="bpme-v56-field"><label>RECIM — PARA</label><input id="bpmeFld_recim_para" value="${escHtmlBpme(d.recim_para)}" /></div>
            <div class="bpme-v56-field span-2"><label>RECIM — INFO</label><input id="bpmeFld_recim_info" value="${escHtmlBpme(d.recim_info)}" /></div>
            <div class="bpme-v56-field"><label>Canal E-mail</label><select id="bpmeFld_canal_email"><option value="NÃO" ${d.canal_email !== 'SIM' ? 'selected' : ''}>NÃO</option><option value="SIM" ${d.canal_email === 'SIM' ? 'selected' : ''}>SIM</option></select></div>
            <div class="bpme-v56-field"><label>E-mail — PARA</label><input id="bpmeFld_email_para" value="${escHtmlBpme(d.email_para)}" /></div>
            <div class="bpme-v56-field"><label>E-mail — Cópia</label><input id="bpmeFld_email_copia" value="${escHtmlBpme(d.email_copia)}" /></div>
            <div class="bpme-v56-field"><label>WhatsApp</label><select id="bpmeFld_canal_whatsapp"><option value="NÃO" ${d.canal_whatsapp !== 'SIM' ? 'selected' : ''}>NÃO</option><option value="SIM" ${d.canal_whatsapp === 'SIM' ? 'selected' : ''}>SIM</option></select></div>
            <div class="bpme-v56-field"><label>Horizonte 24/48h</label><select id="bpmeFld_horizonte_24_48"><option value="SIM" ${d.horizonte_24_48 === 'SIM' ? 'selected' : ''}>SIM</option><option value="NÃO" ${d.horizonte_24_48 !== 'SIM' ? 'selected' : ''}>NÃO</option></select></div>
            <div class="bpme-v56-field"><label>Estender 72h / 96h</label><div style="display:flex;gap:6px;"><select id="bpmeFld_horizonte_72"><option value="NÃO" ${d.horizonte_72 !== 'SIM' ? 'selected' : ''}>72h: NÃO</option><option value="SIM" ${d.horizonte_72 === 'SIM' ? 'selected' : ''}>72h: SIM</option></select><select id="bpmeFld_horizonte_96"><option value="NÃO" ${d.horizonte_96 !== 'SIM' ? 'selected' : ''}>96h: NÃO</option><option value="SIM" ${d.horizonte_96 === 'SIM' ? 'selected' : ''}>96h: SIM</option></select></div></div>
            <div class="bpme-v56-field span-2"><label>Observações / Outros Produtos</label><input id="bpmeFld_observacoes" value="${escHtmlBpme(d.observacoes)}" /></div>
          </div>

          <div>
            <div style="font-size:0.74rem;font-weight:800;margin-bottom:6px;color:var(--text-muted);">PARAMETROS DO PORTAL (15 itens)</div>
            <div class="bpme-v56-prod-grid">
              ${BPME_PORTAL_PARAMS.map((p) => {
                const checked = String(pMap[p.key] || '').toUpperCase() === 'SIM';
                return `<label class="bpme-v56-prod-chk"><input id="bpmeProd_${p.key.replace(/\./g, '_')}" type="checkbox" ${checked ? 'checked' : ''} /><span>${escHtmlBpme(p.label)}</span></label>`;
              }).join('')}
            </div>
          </div>

          <div>
            <div class="bpme-v56-card-head" style="margin-bottom:6px;">
              <div class="bpme-v56-pos-tabs">
                <button type="button" class="bpme-v56-pos-tab ${!viewingOriginal ? 'active' : ''}" onclick="alternarVisaoTabelaPosBpmeV56('meteo')">🧭 Derrota Meteorológica (${metCount})</button>
                <button type="button" class="bpme-v56-pos-tab ${viewingOriginal ? 'active' : ''}" onclick="alternarVisaoTabelaPosBpmeV56('original')">🚢 Derrota Original do Navio (${origCount})</button>
              </div>
              ${viewingOriginal
                ? `<button type="button" class="btn btn-xs btn-info" onclick="recalcularDerrotaMeteoAtualBpmeV56()">⚡ Recalcular Meteorológica</button>`
                : `<button type="button" class="btn btn-xs" onclick="adicionarPosicaoManualBpmeV56()">➕ Adicionar Posição</button>`}
            </div>
            <div class="bpme-v56-table-wrap" style="max-height:240px;overflow:auto;">
              <table class="bpme-v56-table">
                <thead><tr><th>#</th><th>Início UTC</th><th>Fim UTC</th><th>Lat 1 (N)</th><th>Lon 1 (W)</th><th>Cobertura / Subárea</th><th>Vel</th><th>Raio</th><th></th></tr></thead>
                <tbody>${posRows || '<tr><td colspan="9" style="text-align:center;color:var(--text-muted);">Nenhuma posição extraída.</td></tr>'}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderizarSubAbaStatsHtmlBpmeV56(acervo) {
    const anos = [...new Set(acervo.items.map((it) => {
      const dt = parsearDataHoraUtcBpme(it.inicio_previsao_utc);
      return dt ? String(dt.getUTCFullYear()) : '';
    }).filter(Boolean))].sort().reverse();
    const oms = [...new Set(acervo.items.map((it) => (it.solicitante || '').trim()).filter(Boolean))].sort();

    const st = calcularEstatisticasBpmeV56(acervo.items, {
      year: bpmeUiStateV56.statsYear, quarter: bpmeUiStateV56.statsQuarter,
      month: bpmeUiStateV56.statsMonth, om: bpmeUiStateV56.statsOm, status: bpmeUiStateV56.statsStatus
    });

    const barList = (entries) => {
      const max = entries.length ? Math.max(...entries.map((e) => e[1])) : 1;
      if (!entries.length) return '<div style="font-size:0.75rem;color:var(--text-muted);">Sem dados para o filtro atual.</div>';
      return `<div class="bpme-v56-bar-list">${entries.map(([lbl, val]) => `
        <div class="bpme-v56-bar-row">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escHtmlBpme(lbl)}">${escHtmlBpme(lbl)}</span>
          <div class="bpme-v56-bar-track"><div class="bpme-v56-bar-fill" style="width:${Math.max(4, Math.round((val / max) * 100))}%;"></div></div>
          <strong style="text-align:right;">${val}</strong>
        </div>`).join('')}</div>`;
    };

    return `
      <div class="bpme-v56-card">
        <div class="bpme-v56-card-head">
          <div class="bpme-v56-toolbar">
            <select class="inline-input" style="width:110px;" onchange="bpmeUiStateV56SetStatFilter('statsYear',this.value)">
              <option value="ALL">Ano: Todos</option>
              ${anos.map((a) => `<option value="${a}" ${bpmeUiStateV56.statsYear === a ? 'selected' : ''}>${a}</option>`).join('')}
            </select>
            <select class="inline-input" style="width:135px;" onchange="bpmeUiStateV56SetStatFilter('statsQuarter',this.value)">
              <option value="ALL">Trimestre: Todos</option>
              <option value="1" ${bpmeUiStateV56.statsQuarter === '1' ? 'selected' : ''}>1º Trim (Dez-Jan-Fev)</option>
              <option value="2" ${bpmeUiStateV56.statsQuarter === '2' ? 'selected' : ''}>2º Trim (Mar-Abr-Mai)</option>
              <option value="3" ${bpmeUiStateV56.statsQuarter === '3' ? 'selected' : ''}>3º Trim (Jun-Jul-Ago)</option>
              <option value="4" ${bpmeUiStateV56.statsQuarter === '4' ? 'selected' : ''}>4º Trim (Set-Out-Nov)</option>
            </select>
            <select class="inline-input" style="width:120px;" onchange="bpmeUiStateV56SetStatFilter('statsMonth',this.value)">
              <option value="ALL">Mês: Todos</option>
              ${Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((m) => `<option value="${m}" ${bpmeUiStateV56.statsMonth === m ? 'selected' : ''}>Mês ${m}</option>`).join('')}
            </select>
            <select class="inline-input" style="width:170px;" onchange="bpmeUiStateV56SetStatFilter('statsOm',this.value)">
              <option value="ALL">OM: Todas</option>
              ${oms.map((o) => `<option value="${escHtmlBpme(o)}" ${bpmeUiStateV56.statsOm === o ? 'selected' : ''}>${escHtmlBpme(o)}</option>`).join('')}
            </select>
            <select class="inline-input" style="width:135px;" onchange="bpmeUiStateV56SetStatFilter('statsStatus',this.value)">
              <option value="ALL">Status: Todos</option>
              <option value="EM_VIGOR" ${bpmeUiStateV56.statsStatus === 'EM_VIGOR' ? 'selected' : ''}>Em Vigor</option>
              <option value="AGUARDANDO" ${bpmeUiStateV56.statsStatus === 'AGUARDANDO' ? 'selected' : ''}>Aguardando</option>
              <option value="ENCERRADA" ${bpmeUiStateV56.statsStatus === 'ENCERRADA' ? 'selected' : ''}>Encerrada</option>
              <option value="CANCELADA" ${bpmeUiStateV56.statsStatus === 'CANCELADA' ? 'selected' : ''}>Cancelada</option>
            </select>
          </div>
          <button type="button" class="btn btn-xs btn-primary" onclick="exportarEstatisticasBpmeXlsV56()">📥 Exportar Estatísticas (.XLS)</button>
        </div>
      </div>

      <div class="bpme-v56-kpi-grid">
        <div class="bpme-v56-kpi"><span class="bpme-v56-kpi-lbl">Total BPMEs</span><span class="bpme-v56-kpi-val">${st.total}</span><span class="bpme-v56-kpi-sub">${st.emVigor} vigor • ${st.aguardando} fila • ${st.asd} ASD</span></div>
        <div class="bpme-v56-kpi"><span class="bpme-v56-kpi-lbl">Dias de Previsão</span><span class="bpme-v56-kpi-val">${st.totalDias}</span><span class="bpme-v56-kpi-sub">Média: ${st.mediaDias} dias / BPME</span></div>
        <div class="bpme-v56-kpi"><span class="bpme-v56-kpi-lbl">Maior Período</span><span class="bpme-v56-kpi-val">${st.maiorBpme ? st.maiorBpme.dias + ' d' : '-'}</span><span class="bpme-v56-kpi-sub">${escHtmlBpme(st.maiorBpme ? st.maiorBpme.solicitante : '-')}</span></div>
        <div class="bpme-v56-kpi"><span class="bpme-v56-kpi-lbl">Mês de Pico</span><span class="bpme-v56-kpi-val">${escHtmlBpme(st.picoMes.key)}</span><span class="bpme-v56-kpi-sub">${st.picoMes.qtd} solicitações</span></div>
        <div class="bpme-v56-kpi"><span class="bpme-v56-kpi-lbl">Área METAREA V</span><span class="bpme-v56-kpi-val">${st.dentroMetareaV} / ${st.foraMetareaV}</span><span class="bpme-v56-kpi-sub">Dentro / Fora METAREA V</span></div>
      </div>

      <div class="bpme-v56-stats-grid">
        <div class="bpme-v56-card"><div class="bpme-v56-card-title">🏛️ Top OMs / Navios Solicitantes</div>${barList(st.rankingOms)}</div>
        <div class="bpme-v56-card"><div class="bpme-v56-card-title">📊 Produtos Mais Solicitados</div>${barList(st.rankingProdutos)}</div>
        <div class="bpme-v56-card"><div class="bpme-v56-card-title">⏱️ Horizontes &amp; Canais</div>${barList([
          ['Horizonte 24/48h', st.horizontes['24/48h']],
          ['Horizonte 72h', st.horizontes['72h']],
          ['Horizonte 96h', st.horizontes['96h']],
          ['Canal RECIM', st.canais.RECIM],
          ['Canal E-mail', st.canais.EMAIL],
          ['Canal WhatsApp', st.canais.WHATSAPP]
        ])}</div>
      </div>
    `;
  }

  function renderizarCentralBpmeV56(hostMode) {
    reavaliarPrazosBpmeV56();
    const acervo = garantirEstadoBpmeAcervoV56();
    atualizarBadgesBpmeV56();
    if (typeof document === 'undefined') return;

    const hCommon = document.getElementById('bpmeCentralHostCommon');
    const hSec = document.getElementById('bpmeCentralHostSec');
    const hosts = [hCommon, hSec].filter(Boolean);
    if (!hosts.length) return;

    destruirMapaLeafletAnteriorBpmeV56();

    const st = bpmeUiStateV56.subtab;
    let bodyHtml = '';
    if (st === 'digitalizador') bodyHtml = renderizarSubAbaDigitalizadorHtmlBpmeV56();
    else if (st === 'stats') bodyHtml = renderizarSubAbaStatsHtmlBpmeV56(acervo);
    else bodyHtml = renderizarSubAbaVigorHtmlBpmeV56(acervo);

    const fullHtml = `
      <div class="bpme-v56-topbar">
        <div class="bpme-v56-title-wrap">
          <h2>🚢 Central de Gestão de BPME</h2>
          <span class="badge badge-info">${acervo.items.length} no acervo</span>
        </div>
        <div class="bpme-v56-subtabs">
          <button type="button" class="bpme-v56-subtab ${st === 'vigor' ? 'active' : ''}" onclick="trocarSubAbaBpmeV56('vigor')">📋 Em Vigor, Fila &amp; Pasta</button>
          <button type="button" class="bpme-v56-subtab ${st === 'digitalizador' ? 'active' : ''}" onclick="trocarSubAbaBpmeV56('digitalizador')">⚡ Digitalizador → Portal .XLSX</button>
          <button type="button" class="bpme-v56-subtab ${st === 'stats' ? 'active' : ''}" onclick="trocarSubAbaBpmeV56('stats')">📈 Estatísticas &amp; Histórico</button>
        </div>
      </div>
      ${renderizarBarraPastaRedeBpmeV56(acervo)}
      <div class="bpme-v56-body">${bodyHtml}</div>
    `;

    const secBackdrop = document.getElementById('sectionWorkspaceBackdrop');
    const secOpen = !!(secBackdrop && secBackdrop.classList.contains('open'));
    const secBpmeActive = secOpen && !!document.getElementById('secSubBpme')?.classList.contains('active');
    const targetHost = hostMode === 'sec' ? hSec
      : (hostMode === 'common' ? (secBpmeActive ? hSec : hCommon) : (secBpmeActive ? hSec : hCommon));

    hosts.forEach((h) => { h.innerHTML = (h === targetHost) ? fullHtml : ''; });

    if (st === 'digitalizador') iniciarOuAtualizarMapaBpmeV56();
  }

  function trocarSubAbaBpmeV56(tab) {
    if (bpmeUiStateV56.subtab === 'digitalizador') lerFormularioDigitalizadorParaDraftBpmeV56();
    bpmeUiStateV56.subtab = tab;
    renderizarCentralBpmeV56();
  }
  function bpmeUiStateV56SetSearch(v) { bpmeUiStateV56.search = v; renderizarCentralBpmeV56(); }
  function bpmeUiStateV56SetStatus(v) { bpmeUiStateV56.statusFilter = v; renderizarCentralBpmeV56(); }
  function bpmeUiStateV56SetStatFilter(k, v) { bpmeUiStateV56[k] = v; renderizarCentralBpmeV56(); }
  function bpmeUiStateV56NovaSolicitacao() {
    bpmeUiStateV56.draft = criarRascunhoBpmeVazioV56();
    bpmeUiStateV56.rawInputText = '';
    bpmeUiStateV56.attachedMedia = null;
    bpmeUiStateV56.aiDiag = null;
    bpmeUiStateV56.subtab = 'digitalizador';
    renderizarCentralBpmeV56();
  }
  function bpmeUiStateV56LimparRascunho() {
    bpmeUiStateV56.draft = criarRascunhoBpmeVazioV56();
    bpmeUiStateV56.rawInputText = '';
    bpmeUiStateV56.attachedMedia = null;
    bpmeUiStateV56.aiDiag = null;
    renderizarCentralBpmeV56();
  }

  // Inicializa monitor de expiração (60s) e restaura permissão/auto-sync no navegador
  function iniciarMonitorPrazosEAutoSyncBpmeV56() {
    if (typeof window === 'undefined' || bpmeUiStateV56.expiryTimerId) return;
    bpmeUiStateV56.expiryTimerId = setInterval(() => {
      const mudou = reavaliarPrazosBpmeV56();
      if (mudou && typeof global.renderizarTudo === 'function') {
        try { global.renderizarTudo(); } catch (_) {}
      }
    }, 60000);
    verificarStatusPermissaoPastaBpmeV56().then(() => {
      const acervo = garantirEstadoBpmeAcervoV56();
      if (acervo.folderMeta && acervo.folderMeta.autoIntervalMin > 0) {
        configurarIntervaloAutoSyncBpmeV56(acervo.folderMeta.autoIntervalMin, true);
      }
      atualizarPainelConfigPastaBpmeV56();
    });
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarMonitorPrazosEAutoSyncBpmeV56);
    else setTimeout(iniciarMonitorPrazosEAutoSyncBpmeV56, 300);
  }

  const api = {
    BPME_PORTAL_SOLIC_FIELDS,
    BPME_PORTAL_PARAMS,
    BPME_POSICOES_COLS,
    METAREA_V_OUTER,
    METAREA_SUBAREA_LINES,
    bpmeUiStateV56,
    criarRascunhoBpmeVazioV56,
    garantirEstadoBpmeAcervoV56,
    parsearDataHoraUtcBpme,
    formatarDataHoraUtcBpme,
    dataUtcParaExcelSerialBpme,
    excelSerialParaDataUtcBpme,
    calcularJanelaEnvioBpmeV56,
    calcularStatusEDiasBpmeV56,
    atualizarPreviewJanelaEnvioBpmeV56,
    reavaliarPrazosBpmeV56,
    parsearCoordenadaUnicaBpme,
    decimalParaDmsBpme,
    haversineNmBpme,
    bearingDegBpme,
    extrairCoordenadasDeTextoBpme,
    otimizarDerrotaAltaVelocidadeBpmeV56,
    identificarSubareaMetareaVBpmeV56,
    gerarDerrotaMeteorologicaBpmeV56,
    recalcularDerrotaMeteoAtualBpmeV56,
    definirRaioDerrotaMeteoBpmeV56,
    alternarDerrotaMeteoBpmeV56,
    alternarSubareaDerrotaMeteoBpmeV56,
    alternarExportarRaioDerrotaMeteoBpmeV56,
    alternarVisaoTabelaPosBpmeV56,
    definirModoMapaComparacaoBpmeV56,
    parsearRotaNauticaBpmeV56,
    estaDentroMetareaVBpme,
    descompactarZipBpmeV56,
    extrairEstruturaOdtBpme,
    extrairEstruturaDocxBpme,
    lerArquivoParaTextoETabelaBpmeV56,
    parsePapeletaBpmeV56,
    parseSolicitacaoLivreBpmeV56,
    gerarBytesXlsxPortalBpmeV56,
    gerarBlobXlsxPortalBpmeV56,
    gerarBytesOdtPapeletaBpmeV56,
    gerarBlobOdtPapeletaBpmeV56,
    reconciliarListaPapeletasBpmeV56,
    excluirItemBpmeV56,
    calcularEstatisticasBpmeV56,
    vincularPastaRedeBpmeV56,
    sincronizarPastaBpmeV56,
    processarArquivosPapeletaBpmeV56,
    configurarIntervaloAutoSyncBpmeV56,
    definirPresetIntervaloPastaBpmeV56,
    salvarConfigPastaBpmeV56,
    atualizarPainelConfigPastaBpmeV56,
    abrirConfigPastaRedeBpmeV56,
    verificarStatusPermissaoPastaBpmeV56,
    bpmeUiStateV56OnRawInput,
    decifrarSolicitacaoComGeminiBpmeV56,
    iniciarOuAtualizarMapaBpmeV56,
    renderizarCamadasMapaBpmeV56,
    desenharCanvasOfflineBpmeV56,
    focarMetareaVMapaBpmeV56,
    enquadrarGeometriaMapaBpmeV56,
    alternarTelaCheiaMapaBpmeV56,
    alternarCamadaMapaBpmeV56,
    bpmeV56HandleDragOver,
    bpmeV56HandleDragLeave,
    bpmeV56HandleDrop,
    analisarTextoDigitalizadorBpmeV56,
    importarArquivoDigitalizadorBpmeV56,
    baixarXlsxPortalAtualBpmeV56,
    baixarOdtPapeletaAtualBpmeV56,
    lancarDraftNoControleBpmeV56,
    abrirItemNoDigitalizadorBpmeV56,
    adicionarPosicaoManualBpmeV56,
    removerPosicaoManualBpmeV56,
    atualizarCelulaPosicaoBpmeV56,
    exportarEstatisticasBpmeXlsV56,
    atualizarBadgesBpmeV56,
    renderizarCentralBpmeV56,
    trocarSubAbaBpmeV56,
    bpmeUiStateV56SetSearch,
    bpmeUiStateV56SetStatus,
    bpmeUiStateV56SetStatFilter,
    bpmeUiStateV56NovaSolicitacao,
    bpmeUiStateV56LimparRascunho
  };

  Object.keys(api).forEach((k) => { global[k] = api[k]; });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
