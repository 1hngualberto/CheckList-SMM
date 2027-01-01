/* ============================================================================
   MÓDULO 34 (v60.0): PRANCHETA INTERATIVA PGEN & PALETA ESTILO GEMPAK / NMAP2
   - Carta em branco oficial CHM (Mercator 20°N..70°S, 90°W..0°W, 1500x2219)
   - Paleta PGEN completa (ACTIONS, 7 CLASSES, OBJECTS, ATTRIBUTES 32 cores coltbl.xwp)
   - Controles idênticos ao nmap2: LMB vértice/seleção, MMB finaliza, RMB cancela
   - Atalhos modernos: Duplo-clique/Enter finaliza, Esc cancela, Ctrl+Z/Y, Del, Zoom/Pan
   - Auto-salvamento por Data/Horário no localStorage + Import/Export VGF 7.5.1
   ============================================================================ */
(function (global) {
  'use strict';

  const DOMAIN = { latMax: 20, latMin: -70, lonMin: -90, lonMax: 0 };
  const CANVAS_W = 1500;
  const CANVAS_H = 1984;
  const PLOT = { x0: 23, y0: 24, x1: 1477, y1: 1960 };
  const PLOT_W = PLOT.x1 - PLOT.x0;
  const PLOT_H = PLOT.y1 - PLOT.y0;
  const MAX_UNDO = 60;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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

  // Tabela oficial GEMPAK coltbl.xwp (índices 1..32 adaptados ao fundo branco CHM)
  const GEMPAK_COLORS_32 = [
    { idx: 1,  name: 'Vanilla/Grafite (1)', hex: '#1e293b' },
    { idx: 2,  name: 'Vermelho (2)',        hex: '#ef4444' },
    { idx: 3,  name: 'Verde Vivo (3)',      hex: '#16a34a' },
    { idx: 4,  name: 'Azul (4)',            hex: '#1d4ed8' },
    { idx: 5,  name: 'Amarelo (5)',         hex: '#eab308' },
    { idx: 6,  name: 'Ciano (6)',           hex: '#06b6d4' },
    { idx: 7,  name: 'Magenta (7)',         hex: '#d946ef' },
    { idx: 8,  name: 'Marrom (8)',          hex: '#92400e' },
    { idx: 9,  name: 'Coral (9)',           hex: '#f97316' },
    { idx: 10, name: 'Laranja Vivo (10)',   hex: '#fb923c' },
    { idx: 11, name: 'Salmão (11)',         hex: '#f87171' },
    { idx: 12, name: 'Carmesim (12)',       hex: '#dc2626' },
    { idx: 13, name: 'Vermelho Esc. (13)',  hex: '#991b1b' },
    { idx: 14, name: 'Âmbar (14)',          hex: '#f59e0b' },
    { idx: 15, name: 'Ouro (15)',           hex: '#ca8a04' },
    { idx: 16, name: 'Lima (16)',           hex: '#65a30d' },
    { idx: 17, name: 'Laranja ZCIT (17)',   hex: '#ea580c' },
    { idx: 18, name: 'Verde Claro (18)',    hex: '#4ade80' },
    { idx: 19, name: 'Verde Musgo (19)',    hex: '#4d7c0f' },
    { idx: 20, name: 'Verde Mar (20)',      hex: '#10b981' },
    { idx: 21, name: 'Verde Médio (21)',    hex: '#22c55e' },
    { idx: 22, name: 'Verde ZCAS (22)',     hex: '#16c60c' },
    { idx: 23, name: 'Verde Esmeralda (23)',hex: '#059669' },
    { idx: 24, name: 'Azul Céu (24)',       hex: '#0ea5e9' },
    { idx: 25, name: 'Azul Médio (25)',     hex: '#2563eb' },
    { idx: 26, name: 'Índigo (26)',         hex: '#4f46e5' },
    { idx: 27, name: 'Orquídea (27)',       hex: '#a855f7' },
    { idx: 28, name: 'Fúcsia (28)',         hex: '#c026d3' },
    { idx: 29, name: 'Roxo Oclusa (29)',    hex: '#9333ea' },
    { idx: 30, name: 'Cinza Médio (30)',    hex: '#6b7280' },
    { idx: 31, name: 'Preto CHM (31)',      hex: '#0f172a' },
    { idx: 32, name: 'Ardósia (32)',        hex: '#475569' }
  ];

  // 8 cores operacionais principais usadas nas cartas sinóticas CHM
  const CHM_CORE_COLORS = [31, 4, 2, 29, 17, 22, 3, 8];

  // Limites marítimos oficiais METAREA V e Subáreas A..H, N, S ([lat, lon])
  const METAREA_V_SEGMENTS = [
    // Contorno externo METAREA V
    [[4.43, -51.55], [7.0, -49.0], [7.0, -20.0], [-35.8333, -20.0], [-35.8333, -48.0], [-33.73, -53.37]],
    // Contorno interno (Subáreas costeiras A..H vs Oceânicas N/S)
    [[-35.8333, -48.0], [-31.0, -43.0], [-26.0, -38.0], [-21.0, -33.0], [-15.0, -33.0], [-3.0, -29.0], [2.0, -38.0], [7.0, -49.0]],
    // Divisória Norte Oceânica (N) / Sul Oceânica (S) em 15°S
    [[-15.0, -33.0], [-15.0, -20.0]],
    // Divisórias das subáreas costeiras A..H
    [[-28.60, -48.82], [-31.00, -43.00]],
    [[-28.60, -48.82], [-23.01, -42.00]],
    [[-23.01, -42.00], [-26.00, -38.00]],
    [[-17.77, -39.20], [-21.00, -33.00]],
    [[-13.02, -38.53], [-15.00, -33.00]],
    [[-5.75, -35.20],  [-3.00, -29.00]],
    [[-2.48, -44.30],  [2.00, -38.00]]
  ];

  // Moldura e rótulos base idênticos aos .vgf reais da CHM
  const CHM_VGF_FRAME_COORDS = [[-70, -90], [-70, 0], [20, 0], [20, -90]];
  const CHM_VGF_METAREA_LABELS = [
    { text: 'A',         lat: -32.5, lon: -48.8, rotn: 1 },
    { text: 'B',         lat: -27.3, lon: -43.1, rotn: 1 },
    { text: 'C',         lat: -25.4, lon: -46.6, rotn: 1 },
    { text: 'D',         lat: -22.1, lon: -38.1, rotn: 1 },
    { text: 'E',         lat: -16.6, lon: -36.3, rotn: 1 },
    { text: 'F',         lat: -9.4,  lon: -32.6, rotn: 1 },
    { text: 'G',         lat: -2.3,  lon: -36.6, rotn: 1 },
    { text: 'H',         lat: 2.3,   lon: -46.1, rotn: 1 },
    { text: 'S',         lat: -16.6, lon: -22.1, rotn: 1 },
    { text: 'N',         lat: -13.4, lon: -22.1, rotn: 1 },
    { text: 'METAREA V', lat: 8.4,   lon: -32.0, rotn: 0 }
  ];

  function buildChmVgfBaseElements() {
    const base = [{
      id: 'chm_vgf_frame',
      kind: 'line',
      vg_type: 1,
      vg_class: 3,
      lintyp: 1,
      lthw: 1,
      width: 2,
      lwhw: 2,
      filled: false,
      closed: true,
      smooth: 0,
      maj_col: 31,
      min_col: 31,
      grptyp: 0,
      grpnum: 0,
      isChmBaseElement: true,
      coords: CHM_VGF_FRAME_COORDS.map(p => [p[0], p[1]])
    }];
    CHM_VGF_METAREA_LABELS.forEach((lbl, idx) => {
      base.push({
        id: `chm_vgf_metarea_${idx + 1}`,
        kind: 'text',
        vg_type: 21,
        vg_class: 5,
        text: lbl.text,
        lat: lbl.lat,
        lon: lbl.lon,
        rotn: lbl.rotn,
        sztext: 1.0,
        sptxtyp: 0,
        ithw: 2,
        iwidth: 1,
        ialign: -1,
        offset_x: 0,
        offset_y: 0,
        maj_col: 31,
        min_col: 31,
        txtcol: 31,
        linecol: 31,
        filcol: 31,
        grptyp: 0,
        grpnum: 0,
        isChmBaseElement: true
      });
    });
    return base;
  }

  function isChmVgfBaseObject(obj) {
    if (!obj || typeof obj !== 'object') return false;
    if (obj.isChmBaseElement) return true;
    if (obj.kind === 'line' && obj.grptyp === 0 && obj.closed && Array.isArray(obj.coords) && obj.coords.length === 4) {
      const lats = obj.coords.map(c => Number(c[0]));
      const lons = obj.coords.map(c => Number(c[1]));
      const minLa = Math.min(...lats), maxLa = Math.max(...lats);
      const minLo = Math.min(...lons), maxLo = Math.max(...lons);
      if (Math.abs(minLa - (-70)) < 0.1 && Math.abs(maxLa - 20) < 0.1 && Math.abs(minLo - (-90)) < 0.1 && Math.abs(maxLo) < 0.1) {
        return true;
      }
      if (minLa <= -70 && maxLa >= 19.9 && minLo <= -100 && maxLo >= 10) return true;
    }
    if (obj.kind === 'text' && obj.grptyp === 0 && Number(obj.itxfn) === 21 && Number(obj.maj_col) === 31) {
      const txt = String(obj.text || '').trim();
      const match = CHM_VGF_METAREA_LABELS.find(m => m.text === txt && Math.abs(m.lat - Number(obj.lat)) < 0.25 && Math.abs(m.lon - Number(obj.lon)) < 0.25);
      if (match) return true;
    }
    return false;
  }

  const DARK_CANVAS_OVERRIDES = {
    1: '#f8fafc',
    2: '#ff4d4f',
    3: '#4ade80',
    4: '#3b82f6',
    8: '#d97706',
    12: '#f87171',
    13: '#fb7185',
    17: '#fb923c',
    19: '#84cc16',
    22: '#22c55e',
    25: '#60a5fa',
    26: '#818cf8',
    29: '#c084fc',
    31: '#f1f5f9',
    32: '#cbd5e1'
  };

  const COLOR_MAP = new Map(GEMPAK_COLORS_32.map(c => [c.idx, c.hex]));
  function colorHex(idx) {
    return COLOR_MAP.get(Number(idx)) || '#0f172a';
  }
  function colorHexForCanvas(idx, darkCanvas = false) {
    const n = Number(idx);
    if (darkCanvas && DARK_CANVAS_OVERRIDES[n]) return DARK_CANVAS_OVERRIDES[n];
    return colorHex(n);
  }

  const TEXT_SIZE_PRESETS = [
    { label: 'Tiny (0.71)',    val: 0.71 },
    { label: 'Small (0.85)',   val: 0.85 },
    { label: 'Medium (1.00)',  val: 1.00 },
    { label: 'Large (1.29)',   val: 1.29 },
    { label: 'X-Large (1.71)', val: 1.71 },
    { label: 'Giant (2.43)',   val: 2.43 }
  ];

  const FONT_PRESETS = [
    { val: 21, label: 'Courier Bold (21)' },
    { val: 22, label: 'Helvetica Bold (22)' },
    { val: 23, label: 'Times Bold (23)' },
    { val: 1,  label: 'Courier Reg (1)' },
    { val: 2,  label: 'Helvetica Reg (2)' },
    { val: 3,  label: 'Times Reg (3)' },
    { val: 11, label: 'Courier Ital (11)' },
    { val: 12, label: 'Helvetica Ital (12)' },
    { val: 13, label: 'Times Ital (13)' }
  ];

  const PGEN_ACTIONS = [
    { id: 'select',      label: 'Select',     pt: 'Selecionar',      icon: '↖' },
    { id: 'multi_select',label: 'Multi-Sel',  pt: 'Sel. Múltipla',   icon: '⊞' },
    { id: 'move',        label: 'Move',       pt: 'Mover',           icon: '✥' },
    { id: 'copy',        label: 'Copy',       pt: 'Copiar',          icon: '⧉' },
    { id: 'modify',      label: 'Modify',     pt: 'Modificar Nós',   icon: '✎' },
    { id: 'delete',      label: 'Delete',     pt: 'Excluir Objeto',  icon: '✕' },
    { id: 'partial_del', label: 'Part Del',   pt: 'Apagar Trecho',   icon: '✂' },
    { id: 'del_all',     label: 'Del All',    pt: 'Limpar Prancheta',icon: '🗑' },
    { id: 'flip',        label: 'Flip',       pt: 'Inverter Pips',   icon: '⇄' },
    { id: 'connect',     label: 'Connect',    pt: 'Conectar Pontas', icon: '🔗' },
    { id: 'rotate',      label: 'Rotate',     pt: 'Girar Texto',     icon: '↻' },
    { id: 'group',       label: 'Group',      pt: 'Agrupar',         icon: '▣' },
    { id: 'ungroup',     label: 'Ungroup',    pt: 'Desagrupar',      icon: '▢' },
    { id: 'inc_dec',     label: 'Inc/Dec',    pt: 'LMB + / RMB - hPa',icon: '±' },
    { id: 'undo',        label: 'Undo',       pt: 'Desfazer (Ctrl+Z)',icon: '↶' },
    { id: 'redo',        label: 'Redo',       pt: 'Refazer (Ctrl+Y)',icon: '↷' }
  ];

  const PGEN_CLASSES = [
    { id: 'FRONTS',  label: 'SISTEMAS', pt: 'Frentes, Cavados, ZCIT, ZCAS e OT', iconSvg: '<svg viewBox="0 0 24 14"><line x1="1" y1="10" x2="23" y2="10" stroke="#1d4ed8" stroke-width="2"/><polygon points="4,10 8,3 12,10" fill="#1d4ed8"/><polygon points="14,10 18,3 22,10" fill="#1d4ed8"/></svg>' },
    { id: 'LINES',   label: 'LINES',    pt: 'Linhas, Isóbaras e Setas',          iconSvg: '<svg viewBox="0 0 24 14"><path d="M2,10 Q8,2 14,9 T22,4" fill="none" stroke="currentColor" stroke-width="2"/></svg>' },
    { id: 'TEXT',    label: 'TEXT',     pt: 'Textos A/B, Pressão, ZCIT e ZCAS',  iconSvg: '<svg viewBox="0 0 24 14"><text x="12" y="11" text-anchor="middle" font-size="10" font-weight="800" fill="currentColor">A/B</text></svg>' },
    { id: 'SYMBOLS', label: 'SYMBOLS',  pt: 'Símbolos Sinóticos e Tempo',        iconSvg: '<svg viewBox="0 0 24 14"><circle cx="12" cy="7" r="4.2" fill="none" stroke="#ea580c" stroke-width="1.8"/><circle cx="12" cy="7" r="1.5" fill="#ea580c"/></svg>' },
    { id: 'WINDS',   label: 'WINDS',    pt: 'Barbelas e Setas de Vento',         iconSvg: '<svg viewBox="0 0 24 14"><circle cx="5" cy="10" r="2" fill="currentColor"/><line x1="5" y1="10" x2="20" y2="4" stroke="currentColor" stroke-width="1.8"/><line x1="16" y1="5.5" x2="18.5" y2="1" stroke="currentColor" stroke-width="1.6"/></svg>' },
    { id: 'MARKERS', label: 'MARKERS',  pt: 'Marcadores Pontuais',               iconSvg: '<svg viewBox="0 0 24 14"><path d="M12,2 L12,12 M7,7 L17,7 M8.5,3.5 L15.5,10.5 M15.5,3.5 L8.5,10.5" stroke="currentColor" stroke-width="1.6"/></svg>' },
    { id: 'CIRCLE',  label: 'CIRCLE',   pt: 'Círculos e Áreas',                  iconSvg: '<svg viewBox="0 0 24 14"><circle cx="12" cy="7" r="5" fill="none" stroke="#1d4ed8" stroke-width="1.8"/></svg>' }
  ];

  const PGEN_OBJECTS = {
    FRONTS: [
      { id: 'front_cold',    label: 'Frente Fria (420)',        kind: 'front', fcode: 420, maj_col: 4,  min_col: 4,  fwidth: 2, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'front_warm',    label: 'Frente Quente (220)',      kind: 'front', fcode: 220, maj_col: 2,  min_col: 2,  fwidth: 2, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'front_stat',    label: 'Estacionária (20)',        kind: 'front', fcode: 20,  maj_col: 2,  min_col: 4,  fwidth: 2, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'front_occ',     label: 'Frente Oclusa (620)',      kind: 'front', fcode: 620, maj_col: 29, min_col: 29, fwidth: 2, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'front_trough',  label: 'Cavado Sinótico (830)',    kind: 'front', fcode: 830, maj_col: 31, min_col: 9,  fwidth: 3, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'sys_zcit',      label: 'ZCIT Hachurada (SP26)',    kind: 'spln',  spltyp: 26, splwid: 2, splsiz: 2.0, splstr: 1, spldir: 1, maj_col: 17, min_col: 2, closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'sys_zcas',      label: 'ZCAS Verde (SP26)',        kind: 'spln',  spltyp: 26, splwid: 2, splsiz: 2.0, splstr: 1, spldir: 1, maj_col: 22, min_col: 2, closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'front_ot',      label: 'Onda Tropical Preta (839)',kind: 'front', fcode: 839, maj_col: 31, min_col: 9,  fwidth: 3, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'spln_ot_arrow', label: 'Seta Desloc. OT (SP6)',    kind: 'spln',  spltyp: 6,  splwid: 2, splsiz: 0.5, splstr: 1, spldir: 1, maj_col: 31, min_col: 2, closed: false, filled: false, smooth: 0, grptyp: 0 },
      { id: 'front_dry',     label: 'Linha Seca (720)',         kind: 'front', fcode: 720, maj_col: 8,  min_col: 8,  fwidth: 2, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'front_squall',  label: 'Linha Instab. (831)',      kind: 'front', fcode: 831, maj_col: 2,  min_col: 2,  fwidth: 2, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'front_cgen',    label: 'Fria Frontogênese (425)',  kind: 'front', fcode: 425, maj_col: 4,  min_col: 4,  fwidth: 2, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'front_clys',    label: 'Fria Frontólise (428)',    kind: 'front', fcode: 428, maj_col: 4,  min_col: 4,  fwidth: 2, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'front_wgen',    label: 'Quente Frontogênese (225)',kind: 'front', fcode: 225, maj_col: 2,  min_col: 2,  fwidth: 2, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'front_wlys',    label: 'Quente Frontólise (228)',  kind: 'front', fcode: 228, maj_col: 2,  min_col: 2,  fwidth: 2, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 },
      { id: 'front_olys',    label: 'Oclusa Frontólise (628)',  kind: 'front', fcode: 628, maj_col: 29, min_col: 29, fwidth: 2, fpipsz: 100, fpipst: 1, fpipdr: 1, smooth: 2 }
    ],
    LINES: [
      { id: 'line_isobar',   label: 'Isóbara Sólida (L1)',kind: 'line', lintyp: 1,  width: 2, maj_col: 31, min_col: 31, closed: false, filled: false, smooth: 2, grptyp: 8 },
      { id: 'line_closed',   label: 'Isóbara Fechada',    kind: 'line', lintyp: 1,  width: 2, maj_col: 31, min_col: 31, closed: true,  filled: false, smooth: 2, grptyp: 8 },
      { id: 'spln_zcit',     label: 'ZCIT Hach. (SP26)',  kind: 'spln', spltyp: 26, splwid: 2, splsiz: 2.0, splstr: 1, spldir: 1, maj_col: 17, min_col: 2, closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'spln_zcas',     label: 'ZCAS Verde (SP26)',  kind: 'spln', spltyp: 26, splwid: 2, splsiz: 2.0, splstr: 1, spldir: 1, maj_col: 22, min_col: 2, closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'line_dash2',    label: 'Tracejada Curta (2)',kind: 'line', lintyp: 2,  width: 2, maj_col: 31, min_col: 31, closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'line_dash3',    label: 'Tracejada Média (3)',kind: 'line', lintyp: 3,  width: 2, maj_col: 31, min_col: 31, closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'line_dash4',    label: 'Traço-Ponto (4)',    kind: 'line', lintyp: 4,  width: 2, maj_col: 31, min_col: 31, closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'line_dash5',    label: 'Tracejada Longa (5)',kind: 'line', lintyp: 5,  width: 2, maj_col: 31, min_col: 31, closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'line_dot10',    label: 'Pontilhada (10)',    kind: 'line', lintyp: 10, width: 2, maj_col: 31, min_col: 31, closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'spln_double',   label: 'Linha Dupla (SP2)',  kind: 'spln', spltyp: 2,  splwid: 2, splsiz: 1.0, splstr: 1, spldir: 1, maj_col: 17, min_col: 17, closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'spln_arrow',    label: 'Seta (SP4)',         kind: 'spln', spltyp: 4,  splwid: 2, splsiz: 1.0, splstr: 1, spldir: 1, maj_col: 4,  min_col: 4,  closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'spln_darrow',   label: 'Seta Tracej. (SP20)',kind: 'spln', spltyp: 20, splwid: 2, splsiz: 1.0, splstr: 1, spldir: 1, maj_col: 2,  min_col: 2,  closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'spln_scallop',  label: 'Scalloped (SP3)',    kind: 'spln', spltyp: 3,  splwid: 2, splsiz: 0.7, splstr: 1, spldir: 1, maj_col: 3,  min_col: 3,  closed: false, filled: false, smooth: 2, grptyp: 0 },
      { id: 'spln_wave',     label: 'Seta Cheia (SP6)',   kind: 'spln', spltyp: 6,  splwid: 2, splsiz: 0.5, splstr: 1, spldir: 1, maj_col: 31, min_col: 2,  closed: false, filled: false, smooth: 0, grptyp: 0 },
      { id: 'spln_tick',     label: 'Com Traços (SP5)',   kind: 'spln', spltyp: 5,  splwid: 2, splsiz: 0.8, splstr: 1, spldir: 1, maj_col: 31, min_col: 31, closed: false, filled: false, smooth: 2, grptyp: 0 }
    ],
    TEXT: [
      { id: 'txt_high',    label: 'Alta A + hPa',        kind: 'text', text: 'A\n1022',        maj_col: 4,  itxfn: 22, sztext: 1.00,  sptxtyp: 0, ialign: 0,  rotn: 0, grptyp: 0 },
      { id: 'txt_low',     label: 'Baixa B + hPa',       kind: 'text', text: 'B\n1006',        maj_col: 2,  itxfn: 22, sztext: 1.00,  sptxtyp: 0, ialign: 0,  rotn: 0, grptyp: 0 },
      { id: 'txt_isobar',  label: 'Pressão Isóbara',     kind: 'text', text: '1016',           maj_col: 31, itxfn: 21, sztext: 1.00,  sptxtyp: 0, ialign: -1, rotn: 0, grptyp: 8 },
      { id: 'txt_zcit',    label: 'Rótulo ZCIT',         kind: 'text', text: 'ZCIT',           maj_col: 17, itxfn: 22, sztext: 1.00,  sptxtyp: 0, ialign: 0,  rotn: 0, grptyp: 0 },
      { id: 'txt_zcas',    label: 'Rótulo ZCAS',         kind: 'text', text: 'ZCAS',           maj_col: 22, itxfn: 22, sztext: 1.00,  sptxtyp: 0, ialign: 0,  rotn: 0, grptyp: 0 },
      { id: 'txt_ot',      label: 'ONDA TROPICAL',       kind: 'text', text: 'ONDA\nTROPICAL', maj_col: 31, itxfn: 22, sztext: 0.857, sptxtyp: 0, ialign: 0,  rotn: 0, grptyp: 0 },
      { id: 'txt_ot_vel',  label: 'Vel. OT (W 15 NOS)',  kind: 'text', text: 'W\n\n15 NOS',     maj_col: 31, itxfn: 22, sztext: 0.857, sptxtyp: 0, ialign: 0,  rotn: 0, grptyp: 0 },
      { id: 'txt_free',    label: 'Texto Livre',         kind: 'text', text: 'SISTEMA',        maj_col: 31, itxfn: 22, sztext: 1.00,  sptxtyp: 0, ialign: 0,  rotn: 0, grptyp: 0 }
    ],
    SYMBOLS: [
      { id: 'sym_high',    label: 'Alta (H/A)',      kind: 'sym', vg_type: 13, code: 12, ityp: 1, size: 1.3, width: 2, maj_col: 4  },
      { id: 'sym_low',     label: 'Baixa (L/B)',     kind: 'sym', vg_type: 13, code: 13, ityp: 1, size: 1.3, width: 2, maj_col: 2  },
      { id: 'sym_cyc_sh',  label: 'Ciclone HS',      kind: 'sym', vg_type: 13, code: 27, ityp: 1, size: 1.2, width: 2, maj_col: 2  },
      { id: 'sym_cyc_nh',  label: 'Ciclone HN',      kind: 'sym', vg_type: 13, code: 25, ityp: 1, size: 1.2, width: 2, maj_col: 2  },
      { id: 'sym_ts_sh',   label: 'Temp. Trop. HS',  kind: 'sym', vg_type: 13, code: 28, ityp: 1, size: 1.2, width: 2, maj_col: 17 },
      { id: 'sym_tstorm',  label: 'Trovoada (WX17)', kind: 'sym', vg_type: 5,  code: 17, ityp: 0, size: 1.1, width: 2, maj_col: 2  },
      { id: 'sym_rain',    label: 'Chuva (WX63)',    kind: 'sym', vg_type: 5,  code: 63, ityp: 0, size: 1.1, width: 2, maj_col: 3  },
      { id: 'sym_shower',  label: 'Pancada (WX80)',  kind: 'sym', vg_type: 5,  code: 80, ityp: 0, size: 1.1, width: 2, maj_col: 3  },
      { id: 'sym_drizzle', label: 'Chuvisco (WX51)', kind: 'sym', vg_type: 5,  code: 51, ityp: 0, size: 1.1, width: 2, maj_col: 3  },
      { id: 'sym_fog',     label: 'Nevoeiro (WX45)', kind: 'sym', vg_type: 5,  code: 45, ityp: 0, size: 1.1, width: 2, maj_col: 5  },
      { id: 'sym_snow',    label: 'Neve (WX73)',     kind: 'sym', vg_type: 5,  code: 73, ityp: 0, size: 1.1, width: 2, maj_col: 6  },
      { id: 'sym_gale',    label: 'Vento Forte (32)',kind: 'sym', vg_type: 13, code: 32, ityp: 1, size: 1.1, width: 2, maj_col: 2  }
    ],
    WINDS: [
      { id: 'wind_barb',   label: 'Barbela (BARB)',  kind: 'wind', vg_type: 8, wndtyp: 132, spd: 25, dir: 225, size: 1.1, width: 2, hdsiz: 1.0, maj_col: 31 },
      { id: 'wind_arrow',  label: 'Seta Vento (ARR)',kind: 'wind', vg_type: 9, wndtyp: 114, spd: 25, dir: 225, size: 1.1, width: 2, hdsiz: 1.0, maj_col: 4  }
    ],
    MARKERS: [
      { id: 'mk_plus',     label: 'Cruz (+)',       kind: 'sym', vg_type: 15, code: 1,  ityp: 1, size: 1.1, width: 2, maj_col: 31 },
      { id: 'mk_cross',    label: 'Xis (×)',        kind: 'sym', vg_type: 15, code: 2,  ityp: 1, size: 1.1, width: 2, maj_col: 2  },
      { id: 'mk_star',     label: 'Asterisco (*)',  kind: 'sym', vg_type: 15, code: 3,  ityp: 1, size: 1.1, width: 2, maj_col: 31 },
      { id: 'mk_box',      label: 'Quadrado (□)',   kind: 'sym', vg_type: 15, code: 4,  ityp: 1, size: 1.1, width: 2, maj_col: 4  },
      { id: 'mk_tri',      label: 'Triângulo (△)',  kind: 'sym', vg_type: 15, code: 5,  ityp: 1, size: 1.1, width: 2, maj_col: 4  },
      { id: 'mk_diamond',  label: 'Losango (◇)',    kind: 'sym', vg_type: 15, code: 6,  ityp: 1, size: 1.1, width: 2, maj_col: 29 },
      { id: 'mk_fdot',     label: 'Ponto (●)',      kind: 'sym', vg_type: 15, code: 17, ityp: 1, size: 1.1, width: 2, maj_col: 31 },
      { id: 'mk_ftri',     label: 'Tri. Cheio (▲)', kind: 'sym', vg_type: 15, code: 18, ityp: 1, size: 1.1, width: 2, maj_col: 4  },
      { id: 'mk_fbox',     label: 'Quad. Cheio (■)',kind: 'sym', vg_type: 15, code: 19, ityp: 1, size: 1.1, width: 2, maj_col: 2  },
      { id: 'mk_fdia',     label: 'Los. Cheio (◆)', kind: 'sym', vg_type: 15, code: 20, ityp: 1, size: 1.1, width: 2, maj_col: 17 }
    ],
    CIRCLE: [
      { id: 'circ_solid',  label: 'Círculo Contorno',kind: 'circle', vg_type: 4, lintyp: 1, width: 2, maj_col: 31, min_col: 31, filled: false },
      { id: 'circ_dash',   label: 'Círculo Tracej.', kind: 'circle', vg_type: 4, lintyp: 3, width: 2, maj_col: 2,  min_col: 2,  filled: false },
      { id: 'circ_fill',   label: 'Círculo Preench.',kind: 'circle', vg_type: 4, lintyp: 1, width: 2, maj_col: 4,  min_col: 4,  filled: true  }
    ]
  };

  function cloneObj(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function findObjectTemplate(objId) {
    for (const list of Object.values(PGEN_OBJECTS)) {
      const hit = list.find(x => x.id === objId);
      if (hit) return hit;
    }
    return PGEN_OBJECTS.FRONTS[0];
  }

  // --------------------------------------------------------------------------
  // GEOMETRIA, SPLINES E OPERAÇÕES PURAS DE EDIÇÃO (PGEN NMAP2)
  // --------------------------------------------------------------------------
  function catmullRomSpline2D(pts, samplesPerSeg = 12) {
    if (!Array.isArray(pts) || pts.length < 3) return pts ? pts.map(p => [p[0], p[1]]) : [];
    const n = pts.length;
    const ext = [
      [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]],
      ...pts.map(p => [p[0], p[1]]),
      [2 * pts[n - 1][0] - pts[n - 2][0], 2 * pts[n - 1][1] - pts[n - 2][1]]
    ];
    const tj = (ti, p0, p1) => ti + Math.pow(Math.max(1e-5, Math.hypot(p1[0] - p0[0], p1[1] - p0[1])), 0.5);
    const lerpPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const out = [[pts[0][0], pts[0][1]]];
    const segSteps = Math.max(2, samplesPerSeg);

    for (let i = 1; i <= n - 1; i++) {
      const p0 = ext[i - 1], p1 = ext[i], p2 = ext[i + 1], p3 = ext[i + 2];
      const t0 = 0, t1 = tj(t0, p0, p1), t2 = tj(t1, p1, p2), t3 = tj(t2, p2, p3);
      for (let s = 1; s <= segSteps; s++) {
        if (i === n - 1 && s === segSteps) { out.push([pts[n - 1][0], pts[n - 1][1]]); break; }
        const t = t1 + (s / segSteps) * (t2 - t1);
        const A1 = lerpPt(p0, p1, (t - t0) / ((t1 - t0) || 1));
        const A2 = lerpPt(p1, p2, (t - t1) / ((t2 - t1) || 1));
        const A3 = lerpPt(p2, p3, (t - t2) / ((t3 - t2) || 1));
        const B1 = lerpPt(A1, A2, (t - t0) / ((t2 - t0) || 1));
        const B2 = lerpPt(A2, A3, (t - t1) / ((t3 - t1) || 1));
        out.push(lerpPt(B1, B2, (t - t1) / ((t2 - t1) || 1)));
      }
    }
    return out;
  }

  function computeSplineNormalsAndArcPx(pxPts) {
    const n = pxPts.length;
    const out = new Array(n);
    let arc = 0;
    for (let i = 0; i < n; i++) {
      if (i > 0) arc += Math.hypot(pxPts[i][0] - pxPts[i - 1][0], pxPts[i][1] - pxPts[i - 1][1]);
      const pPrev = pxPts[Math.max(0, i - 1)];
      const pNext = pxPts[Math.min(n - 1, i + 1)];
      const dx = pNext[0] - pPrev[0], dy = pNext[1] - pPrev[1];
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      out[i] = { x: pxPts[i][0], y: pxPts[i][1], arc, ux, uy, nx: uy, ny: -ux };
    }
    return out;
  }

  function resampleSplineArcPx(denseMeta, stepPx, startMargin = 16, endMargin = 14) {
    if (!denseMeta.length) return [];
    const totalLen = denseMeta[denseMeta.length - 1].arc;
    if (totalLen <= startMargin + endMargin + 4) {
      const mid = denseMeta[Math.floor(denseMeta.length / 2)];
      return [{ ...mid }];
    }
    const samples = [];
    let targetArc = startMargin;
    let cursor = 1;
    while (targetArc <= totalLen - endMargin) {
      while (cursor < denseMeta.length - 1 && denseMeta[cursor].arc < targetArc) cursor++;
      const a = denseMeta[cursor - 1], b = denseMeta[cursor];
      const span = (b.arc - a.arc) || 1;
      const t = clamp((targetArc - a.arc) / span, 0, 1);
      const ux = a.ux + (b.ux - a.ux) * t;
      const uy = a.uy + (b.uy - a.uy) * t;
      const ul = Math.hypot(ux, uy) || 1;
      const nux = ux / ul, nuy = uy / ul;
      samples.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, arc: targetArc, ux: nux, uy: nuy, nx: nuy, ny: -nux });
      targetArc += stepPx;
    }
    return samples;
  }

  function distPointToSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const l2 = dx * dx + dy * dy;
    if (l2 < 1e-8) return { d: Math.hypot(px - ax, py - ay), t: 0, x: ax, y: ay };
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
    const qx = ax + t * dx, qy = ay + t * dy;
    return { d: Math.hypot(px - qx, py - qy), t, x: qx, y: qy };
  }

  function splitCoordsAtAntimeridian(coords, thresholdDeg = 170) {
    if (!Array.isArray(coords) || coords.length < 2) return [];
    const thr = Number(thresholdDeg) > 0 ? Number(thresholdDeg) : 170;
    const chunks = [];
    let cur = [];
    for (let i = 0; i < coords.length; i++) {
      const pt = coords[i];
      const la = Number(pt?.[0]);
      const lo = Number(pt?.[1]);
      if (!Number.isFinite(la) || !Number.isFinite(lo)) continue;
      if (cur.length > 0 && Math.abs(lo - cur[cur.length - 1][1]) > thr) {
        if (cur.length >= 2) chunks.push(cur);
        cur = [[la, lo]];
      } else {
        cur.push([la, lo]);
      }
    }
    if (cur.length >= 2) chunks.push(cur);
    return chunks;
  }

  function getPolylineRunsPxForObj(obj) {
    if (!Array.isArray(obj?.coords) || obj.coords.length < 2) return [];
    const chunks = splitCoordsAtAntimeridian(obj.coords, 170);
    const smoothLvl = Number(obj.smooth || 0);
    return chunks.map((seg) => {
      const raw = seg.map(([la, lo]) => latLonToPx(la, lo));
      if (smoothLvl >= 1 && raw.length >= 3) {
        return catmullRomSpline2D(raw, smoothLvl >= 2 ? 10 : 5);
      }
      return raw;
    }).filter(r => r.length >= 2);
  }

  function getPolylinePxForObj(obj) {
    const runs = getPolylineRunsPxForObj(obj);
    return runs.length ? runs[0] : [];
  }

  function hitTestObject(obj, xPx, yPx, tolPx = 14) {
    if (!obj) return false;
    const kind = String(obj.kind || '').toLowerCase();
    if (kind === 'front' || kind === 'line' || kind === 'spln') {
      const runs = getPolylineRunsPxForObj(obj);
      if (!runs.length) return false;
      for (const pts of runs) {
        for (let i = 0; i < pts.length - 1; i++) {
          if (distPointToSeg(xPx, yPx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]).d <= tolPx) return true;
        }
      }
      if (obj.closed && runs.length === 1 && runs[0].length >= 3) {
        const pts = runs[0];
        if (Math.abs(Number(obj.coords[0][1]) - Number(obj.coords[obj.coords.length - 1][1])) <= 170) {
          const last = pts[pts.length - 1];
          if (distPointToSeg(xPx, yPx, last[0], last[1], pts[0][0], pts[0][1]).d <= tolPx) return true;
        }
      }
      return false;
    }
    if (kind === 'text') {
      const [cx, cy] = latLonToPx(obj.lat, obj.lon);
      const sz = Math.max(14, (obj.sztext || 1.0) * 26);
      const lines = String(obj.text || '').split('\n');
      const maxChars = Math.max(1, ...lines.map(l => l.length));
      const hw = Math.max(22, maxChars * sz * 0.36 + 10);
      const hh = Math.max(18, lines.length * sz * 0.62 + 8);
      return Math.abs(xPx - cx) <= hw + tolPx * 0.5 && Math.abs(yPx - cy) <= hh + tolPx * 0.5;
    }
    if (kind === 'sym' || kind === 'wind') {
      const [cx, cy] = latLonToPx(obj.lat, obj.lon);
      return Math.hypot(xPx - cx, yPx - cy) <= Math.max(18, (obj.size || 1.0) * 20) + tolPx * 0.5;
    }
    if (kind === 'circle' && obj.center && obj.edge) {
      const [cx, cy] = latLonToPx(obj.center[0], obj.center[1]);
      const [ex, ey] = latLonToPx(obj.edge[0], obj.edge[1]);
      const rad = Math.hypot(ex - cx, ey - cy);
      const d = Math.hypot(xPx - cx, yPx - cy);
      return obj.filled ? (d <= rad + tolPx) : (Math.abs(d - rad) <= tolPx);
    }
    return false;
  }

  function flipObject(obj) {
    if (!obj) return null;
    const copy = cloneObj(obj);
    if (copy.kind === 'front') {
      copy.fpipdr = copy.fpipdr === -1 ? 1 : -1;
      return copy;
    }
    if (copy.kind === 'spln') {
      copy.spldir = copy.spldir === -1 ? 1 : -1;
      return copy;
    }
    if ((copy.kind === 'line' || copy.kind === 'front' || copy.kind === 'spln') && Array.isArray(copy.coords)) {
      copy.coords.reverse();
      return copy;
    }
    return copy;
  }

  function incDecTextValue(obj, stepDelta) {
    if (!obj || obj.kind !== 'text') return null;
    const copy = cloneObj(obj);
    const txt = String(copy.text || '');
    const m = txt.match(/(-?\d+(?:\.\d+)?)/);
    if (!m) return copy;
    const curVal = Number(m[1]);
    if (!Number.isFinite(curVal)) return copy;
    const isCenter = /(?:^|\s)[AB](?:\n|\s|$)/i.test(txt);
    const defaultMag = isCenter ? 2 : 4;
    const delta = Math.abs(stepDelta) > 1 ? stepDelta : (stepDelta >= 0 ? defaultMag : -defaultMag);
    const nxt = Math.round((curVal + delta) * 10) / 10;
    copy.text = txt.replace(m[1], String(nxt));
    return copy;
  }

  function connectTwoObjects(objA, objB, endAHint = null, endBHint = null) {
    if (!objA || !objB || !Array.isArray(objA.coords) || !Array.isArray(objB.coords)) return null;
    if (objA.coords.length < 2 || objB.coords.length < 2) return null;
    const aCopy = cloneObj(objA);
    const bCopy = cloneObj(objB);

    const aEnds = [aCopy.coords[0], aCopy.coords[aCopy.coords.length - 1]];
    const bEnds = [bCopy.coords[0], bCopy.coords[bCopy.coords.length - 1]];
    let bestIa = 1, bestIb = 0, bestD = Infinity;
    if ((endAHint === 0 || endAHint === 1) && (endBHint === 0 || endBHint === 1)) {
      bestIa = endAHint;
      bestIb = endBHint;
    } else {
      for (let ia = 0; ia < 2; ia++) {
        for (let ib = 0; ib < 2; ib++) {
          const d = Math.hypot(aEnds[ia][0] - bEnds[ib][0], aEnds[ia][1] - bEnds[ib][1]);
          if (d < bestD) { bestD = d; bestIa = ia; bestIb = ib; }
        }
      }
    }
    const pA = aEnds[bestIa], pB = bEnds[bestIb];
    const anchor = [Number(((pA[0] + pB[0]) / 2).toFixed(4)), Number(((pA[1] + pB[1]) / 2).toFixed(4))];
    aCopy.coords[bestIa === 0 ? 0 : aCopy.coords.length - 1] = [anchor[0], anchor[1]];
    bCopy.coords[bestIb === 0 ? 0 : bCopy.coords.length - 1] = [anchor[0], anchor[1]];
    return { objA: aCopy, objB: bCopy, anchor };
  }

  function partialDeleteObject(obj, ptLatLonA, ptLatLonB) {
    if (!obj || !Array.isArray(obj.coords) || obj.coords.length < 2) return [];
    const pts = obj.coords;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    const projectPt = (pt) => {
      let best = { d: Infinity, s: 0, coord: pts[0] };
      for (let i = 0; i < pts.length - 1; i++) {
        const res = distPointToSeg(pt[0], pt[1], pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        if (res.d < best.d) {
          const s = cum[i] + res.t * (cum[i + 1] - cum[i]);
          best = { d: res.d, s, coord: [Number(res.x.toFixed(4)), Number(res.y.toFixed(4))] };
        }
      }
      return best;
    };

    let pA = projectPt(ptLatLonA);
    let pB = projectPt(ptLatLonB);
    if (pA.s > pB.s) { const tmp = pA; pA = pB; pB = tmp; }
    const total = cum[cum.length - 1];
    if (pB.s - pA.s < 1e-4) return [cloneObj(obj)];

    const out = [];
    // Trecho inicial: 0 .. pA.s
    if (pA.s > Math.max(0.25, total * 0.04)) {
      const part1Coords = [];
      for (let i = 0; i < pts.length; i++) {
        if (cum[i] < pA.s - 1e-4) part1Coords.push([pts[i][0], pts[i][1]]);
      }
      part1Coords.push(pA.coord);
      if (part1Coords.length >= 2) {
        const c1 = cloneObj(obj);
        c1.closed = false;
        c1.coords = part1Coords;
        out.push(c1);
      }
    }
    // Trecho final: pB.s .. total
    if (total - pB.s > Math.max(0.25, total * 0.04)) {
      const part2Coords = [pB.coord];
      for (let i = 0; i < pts.length; i++) {
        if (cum[i] > pB.s + 1e-4) part2Coords.push([pts[i][0], pts[i][1]]);
      }
      if (part2Coords.length >= 2) {
        const c2 = cloneObj(obj);
        c2.id = `${obj.id}_p2_${Date.now().toString(36).slice(-4)}`;
        c2.closed = false;
        c2.coords = part2Coords;
        out.push(c2);
      }
    }
    return out;
  }

  // --------------------------------------------------------------------------
  // RENDERIZADOR DA CARTA BASE BRANCA CHM & OBJETOS PGEN (1500x1984)
  // --------------------------------------------------------------------------
  function renderBaseChartCanvas(ctx, { targetLabel, traceImg, traceOpacity = 0, forExport = false, darkCanvas = false } = {}) {
    const isDark = Boolean(darkCanvas);
    const bgHex = isDark ? '#060a10' : '#ffffff';
    ctx.save();
    try {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.save();
      try {
        ctx.beginPath();
        ctx.rect(PLOT.x0, PLOT.y0, PLOT_W, PLOT_H);
        ctx.clip();

        // Sombra opcional (-12h) alinhada por recorte ao mapa limpo (nunca vai para PNG/PDF)
        if (!forExport && traceImg && traceOpacity > 0.005) {
          try {
            ctx.save();
            const nw = traceImg.naturalWidth || traceImg.width || 1500;
            const nh = traceImg.naturalHeight || traceImg.height || 2219;
            const ratio = nh / Math.max(1, nw);
            const sx = nw * (23 / 1500);
            const sy = ratio > 1.40 ? (nh * (220 / 2219)) : (nh * (24 / 1984));
            const sw = nw * (1454 / 1500);
            const sh = ratio > 1.40 ? (nh * (1936 / 2219)) : (nh * (1936 / 1984));
            if (isDark) {
              ctx.filter = 'invert(1) contrast(1.15)';
              ctx.globalCompositeOperation = 'screen';
              ctx.globalAlpha = clamp(Number(traceOpacity) * 1.15, 0, 0.9);
            } else {
              ctx.globalAlpha = clamp(Number(traceOpacity), 0, 0.9);
            }
            ctx.drawImage(traceImg, sx, sy, sw, sh, PLOT.x0, PLOT.y0, PLOT_W, PLOT_H);
            ctx.restore();
          } catch (_) {}
        }

        // Grade lat/lon 5°
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.24)' : '#94a3b8';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 5]);
        for (let la = -65; la <= 15; la += 5) {
          const [, y] = latLonToPx(la, 0);
          ctx.beginPath(); ctx.moveTo(PLOT.x0, y); ctx.lineTo(PLOT.x1, y); ctx.stroke();
        }
        for (let lo = -85; lo <= -5; lo += 5) {
          const [x] = latLonToPx(0, lo);
          ctx.beginPath(); ctx.moveTo(x, PLOT.y0); ctx.lineTo(x, PLOT.y1); ctx.stroke();
        }
        ctx.setLineDash([]);

        // Costa e fronteiras offline CHM
        const mapBase = global.SMM_CARTA_SINOTICA_MAPA_BASE;
        if (mapBase) {
          ctx.strokeStyle = isDark ? '#c28149' : '#7c3f1d';
          ctx.lineWidth = 1.65;
          for (const poly of (mapBase.landPolygons || [])) {
            if (poly.length < 3) continue;
            ctx.beginPath();
            poly.forEach(([lo, la], i) => {
              const [x, y] = latLonToPx(la, lo);
              if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            });
            ctx.closePath();
            ctx.stroke();
          }
          ctx.strokeStyle = isDark ? 'rgba(194, 129, 73, 0.50)' : 'rgba(124, 63, 29, 0.58)';
          ctx.lineWidth = 1.1;
          for (const brd of (mapBase.countryBorders || [])) {
            if (brd.length < 2) continue;
            ctx.beginPath();
            brd.forEach(([lo, la], i) => {
              const [x, y] = latLonToPx(la, lo);
              if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            });
            ctx.stroke();
          }
        }

        // Limites marítimos oficiais METAREA V e Subáreas A..H, N, S
        ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.78)' : '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 5]);
        for (const seg of METAREA_V_SEGMENTS) {
          if (!seg || seg.length < 2) continue;
          ctx.beginPath();
          seg.forEach(([la, lo], i) => {
            const [x, y] = latLonToPx(la, lo);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          });
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.font = fontCssFromItxfn(21, 1.0, 1).font;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        CHM_VGF_METAREA_LABELS.forEach((lbl) => {
          const [x, y] = latLonToPx(lbl.lat, lbl.lon);
          ctx.strokeStyle = bgHex;
          ctx.lineWidth = 4;
          ctx.strokeText(lbl.text, x, y);
          ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
          ctx.fillText(lbl.text, x, y);
        });
      } finally {
        ctx.restore(); // Fim clip PLOT para moldura
      }

      ctx.strokeStyle = isDark ? '#94a3b8' : '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(PLOT.x0, PLOT.y0, PLOT_W, PLOT_H);

      ctx.font = '500 16px "Courier New", monospace';
      ctx.lineJoin = 'round';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let la = -65; la <= 15; la += 5) {
        const [, y] = latLonToPx(la, 0);
        ctx.strokeStyle = bgHex;
        ctx.lineWidth = 3;
        ctx.strokeText(String(la), PLOT.x0 + 8, y);
        ctx.fillStyle = isDark ? '#cbd5e1' : '#0f172a';
        ctx.fillText(String(la), PLOT.x0 + 8, y);
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (let lo = -85; lo <= -5; lo += 5) {
        const [x] = latLonToPx(0, lo);
        ctx.strokeStyle = bgHex;
        ctx.lineWidth = 3;
        ctx.strokeText(String(lo), x, PLOT.y1 - 6);
        ctx.fillStyle = isDark ? '#cbd5e1' : '#0f172a';
        ctx.fillText(String(lo), x, PLOT.y1 - 6);
      }
    } finally {
      ctx.restore();
    }
  }

  function dashForLinTyp(lintyp) {
    const t = Number(lintyp || 1);
    if (t === 2) return [7, 6];
    if (t === 3) return [13, 8];
    if (t === 4) return [18, 6, 4, 6];
    if (t === 5) return [24, 10];
    if (t === 6) return [16, 6, 4, 6, 4, 6];
    if (t === 7) return [16, 8, 8, 8];
    if (t === 8) return [20, 6, 2, 6];
    if (t === 9) return [26, 8, 4, 8];
    if (t === 10) return [3, 6];
    return [];
  }

  function fontCssFromItxfn(itxfn, sztext, iwidth = 1) {
    const code = Number(itxfn || 22);
    const px = Math.max(12, Math.round((Number(sztext) || 1.0) * 25));
    const base = code % 10;
    const fam = base === 1 ? '"Courier New", "Liberation Mono", monospace' : (base === 3 ? 'Georgia, "Times New Roman", serif' : 'Arial, Helvetica, sans-serif');
    const weight = Number(iwidth) >= 2 ? '700' : (base === 1 ? '500' : '400');
    const isItal = code >= 10 && code < 20;
    return { font: `${isItal ? 'italic ' : ''}${weight} ${px}px ${fam}`, px };
  }

  function drawPipTriangle(ctx, sp, nx, ny, scale, filled, col) {
    const hw = 8.5 * scale, len = 16.0 * scale;
    ctx.beginPath();
    ctx.moveTo(sp.x - sp.ux * hw, sp.y - sp.uy * hw);
    ctx.lineTo(sp.x + sp.ux * hw, sp.y + sp.uy * hw);
    ctx.lineTo(sp.x + nx * len, sp.y + ny * len);
    ctx.closePath();
    if (filled) {
      ctx.fillStyle = col;
      ctx.fill();
    } else {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.6, 1.8 * scale);
      ctx.stroke();
    }
  }

  function drawPipSemi(ctx, sp, nx, ny, scale, filled, col) {
    const r = 8.5 * scale;
    const ang = Math.atan2(ny, nx);
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, r, ang - Math.PI / 2, ang + Math.PI / 2);
    ctx.closePath();
    if (filled) {
      ctx.fillStyle = col;
      ctx.fill();
    } else {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.6, 1.8 * scale);
      ctx.stroke();
    }
  }

  function drawWindBarbOnCanvas(ctx, x, y, lat, spdKt, dirDeg, scale = 1.0, col = '#0f172a', lw = 2, isArrow = false) {
    const len = 34 * scale;
    // Direção meteorológica: de onde o vento vem (0° = Norte -> cima, 90° = Leste -> direita)
    const rad = ((Number(dirDeg) || 0) * Math.PI) / 180;
    const ux = Math.sin(rad);
    const uy = -Math.cos(rad);
    // Hemisfério Sul: penas apontam para esquerda do vetor observando da estação para a cauda (ou sentido anti-horário interno)
    const side = (lat < 0 ? 1 : -1);
    const bx = -uy * side;
    const by = ux * side;

    ctx.save();
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = Math.max(1.6, lw * 1.15);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (isArrow) {
      const tipX = x + ux * len * 0.65, tipY = y + uy * len * 0.65;
      const tailX = x - ux * len * 0.65, tailY = y - uy * len * 0.65;
      ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(tipX, tipY); ctx.stroke();
      const ang = Math.atan2(tipY - tailY, tipX - tailX);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - 10 * scale * Math.cos(ang - 0.45), tipY - 10 * scale * Math.sin(ang - 0.45));
      ctx.lineTo(tipX - 10 * scale * Math.cos(ang + 0.45), tipY - 10 * scale * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    // Estação ponto central
    ctx.beginPath();
    ctx.arc(x, y, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();

    const endX = x + ux * len;
    const endY = y + uy * len;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    let rem = Math.max(0, Math.round((Number(spdKt) || 0) / 5) * 5);
    let pos = len;
    const step = 5.5 * scale;
    const barbLen = 11 * scale;

    while (rem >= 50 && pos > 8 * scale) {
      const p1x = x + ux * pos, p1y = y + uy * pos;
      const p2x = x + ux * (pos - step * 1.4), p2y = y + uy * (pos - step * 1.4);
      const tipX = p1x + bx * barbLen + ux * 2 * scale, tipY = p1y + by * barbLen + uy * 2 * scale;
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(p2x, p2y);
      ctx.closePath();
      ctx.fill();
      pos -= step * 1.8;
      rem -= 50;
    }
    while (rem >= 10 && pos > 6 * scale) {
      const sx = x + ux * pos, sy = y + uy * pos;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + bx * barbLen + ux * 2.5 * scale, sy + by * barbLen + uy * 2.5 * scale);
      ctx.stroke();
      pos -= step;
      rem -= 10;
    }
    if (rem >= 5) {
      const sx = x + ux * Math.max(6 * scale, pos), sy = y + uy * Math.max(6 * scale, pos);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + bx * (barbLen * 0.55) + ux * 1.5 * scale, sy + by * (barbLen * 0.55) + uy * 1.5 * scale);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSymOnCanvas(ctx, obj, x, y, darkCanvas = false) {
    const scale = Math.max(0.6, Number(obj.size) || 1.0);
    const col = colorHexForCanvas(obj.maj_col, darkCanvas);
    const haloHex = darkCanvas ? '#060a10' : '#ffffff';
    const vt = Number(obj.vg_type || 13);
    const code = Math.round(Number(obj.code || 1));
    ctx.save();
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = Math.max(1.8, (Number(obj.width) || 2) * 1.15);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (vt === 15) {
      // MARKERS 1..20
      const r = 7 * scale;
      if (code === 1) {
        ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
      } else if (code === 2) {
        ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x - r, y + r); ctx.lineTo(x + r, y - r); ctx.stroke();
      } else if (code === 3) {
        ctx.beginPath();
        ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
        ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
        ctx.moveTo(x - r * 0.7, y - r * 0.7); ctx.lineTo(x + r * 0.7, y + r * 0.7);
        ctx.moveTo(x - r * 0.7, y + r * 0.7); ctx.lineTo(x + r * 0.7, y - r * 0.7);
        ctx.stroke();
      } else if (code === 4 || code === 19) {
        if (code === 19) ctx.fillRect(x - r, y - r, r * 2, r * 2);
        else ctx.strokeRect(x - r, y - r, r * 2, r * 2);
      } else if (code === 5 || code === 18) {
        ctx.beginPath(); ctx.moveTo(x, y - r * 1.15); ctx.lineTo(x + r, y + r * 0.9); ctx.lineTo(x - r, y + r * 0.9); ctx.closePath();
        if (code === 18) ctx.fill(); else ctx.stroke();
      } else if (code === 6 || code === 20) {
        ctx.beginPath(); ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.2); ctx.lineTo(x - r, y); ctx.closePath();
        if (code === 20) ctx.fill(); else ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(x, y, r * 0.75, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (vt === 13 && (code === 12 || code === 13)) {
      const ch = code === 12 ? 'A' : 'B';
      ctx.font = `bold ${Math.round(28 * scale)}px Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = haloHex;
      ctx.lineWidth = 4;
      ctx.strokeText(ch, x, y);
      ctx.fillStyle = col;
      ctx.fillText(ch, x, y);
      ctx.restore();
      return;
    }

    if (vt === 13 && (code === 25 || code === 27 || code === 28)) {
      // Ciclone espiral / Tempestade tropical
      const r = 10 * scale;
      ctx.beginPath();
      if (code === 28) ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
      else ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
      if (code === 28) ctx.fill(); else ctx.stroke();
      const sgn = code === 25 ? -1 : 1;
      ctx.beginPath();
      ctx.arc(x + sgn * r * 0.4, y - r * 0.75, r * 1.0, Math.PI * 0.5, Math.PI * 1.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x - sgn * r * 0.4, y + r * 0.75, r * 1.0, -Math.PI * 0.5, Math.PI * 0.35);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Símbolos meteorológicos WXSYM (vt=5) e demais glifos especiais
    const r = 10 * scale;
    if (vt === 5 && code === 17) {
      // Trovoada (R + seta)
      ctx.beginPath();
      ctx.moveTo(x - r, y - r); ctx.lineTo(x + r * 0.4, y - r);
      ctx.lineTo(x - r * 0.2, y + r * 0.1); ctx.lineTo(x + r, y + r);
      ctx.moveTo(x - r * 0.5, y - r); ctx.lineTo(x - r * 0.5, y + r);
      ctx.stroke();
    } else if (vt === 5 && code === 45) {
      // Nevoeiro (3 linhas horizontais)
      for (const dy of [-5, 0, 5]) {
        ctx.beginPath(); ctx.moveTo(x - r, y + dy * scale); ctx.lineTo(x + r, y + dy * scale); ctx.stroke();
      }
    } else if (vt === 5 && (code === 63 || code === 51)) {
      // Chuva / Chuvisco
      ctx.beginPath(); ctx.arc(x - 4 * scale, y - 3 * scale, 3 * scale, 0, Math.PI * 2); ctx.fill();
      if (code === 63) { ctx.beginPath(); ctx.arc(x + 4 * scale, y + 3 * scale, 3 * scale, 0, Math.PI * 2); ctx.fill(); }
    } else if (vt === 5 && code === 80) {
      // Pancada (triângulo invertido)
      ctx.beginPath(); ctx.moveTo(x - r * 0.8, y - r); ctx.lineTo(x + r * 0.8, y - r); ctx.lineTo(x, y + r); ctx.closePath(); ctx.stroke();
    } else if (vt === 5 && code === 73) {
      // Neve (*)
      ctx.beginPath();
      ctx.moveTo(x - r * 0.8, y); ctx.lineTo(x + r * 0.8, y);
      ctx.moveTo(x - r * 0.5, y - r * 0.7); ctx.lineTo(x + r * 0.5, y + r * 0.7);
      ctx.moveTo(x - r * 0.5, y + r * 0.7); ctx.lineTo(x + r * 0.5, y - r * 0.7);
      ctx.stroke();
    } else if (vt === 14) {
      // Céu SYNOP plot (círculo fino)
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(x, y, 4.5 * scale, 0, Math.PI * 2); ctx.stroke();
    } else {
      // Fallback compacto para qualquer código externo de VGF
      ctx.font = `bold ${Math.round(14 * scale)}px Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(code === 32 ? '▲!' : `S${code}`, x, y);
    }
    ctx.restore();
  }

  function renderPgenObject(ctx, obj, opts = {}) {
    if (!obj) return;
    const selected = Boolean(opts.selected);
    const showVertices = Boolean(opts.showVertices);
    const isDark = Boolean(opts.darkCanvas);
    const haloHex = isDark ? '#060a10' : '#ffffff';
    const kind = String(obj.kind || '').toLowerCase();

    ctx.save();
    try {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (kind === 'front') {
        const runs = getPolylineRunsPxForObj(obj);
        if (!runs.length) return;
        const fcode = Number(obj.fcode || 420);
        const fam = Math.floor(fcode / 100);
        const sub = fcode % 10;
        const majCol = colorHexForCanvas(obj.maj_col, isDark);
        const minCol = colorHexForCanvas(obj.min_col != null ? obj.min_col : obj.maj_col, isDark);
        const lw = Math.max(1.8, Number(obj.fwidth || 2) * 1.25);
        const fpipdr = Number(obj.fpipdr) === -1 ? -1 : 1;
        const scale = clamp((Number(obj.fpipsz) || 100) / 100, 0.5, 2.5);

        for (const pts of runs) {
          const meta = computeSplineNormalsAndArcPx(pts);
          if (fcode === 820 || fcode === 830) {
            ctx.strokeStyle = majCol;
            ctx.lineWidth = lw;
            ctx.setLineDash([15, 9]);
            ctx.beginPath(); pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
          } else if (fcode === 831) {
            ctx.strokeStyle = majCol;
            ctx.lineWidth = lw;
            ctx.setLineDash([14, 5, 3, 5, 3, 5]);
            ctx.beginPath(); pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
          } else if (fcode === 839 || fcode === 829) {
            ctx.strokeStyle = majCol;
            ctx.lineWidth = Math.max(2.6, Number(obj.fwidth || 3) * 1.25);
            ctx.setLineDash([]);
            ctx.beginPath(); pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
          } else if (fam === 0) {
            // Estacionária (20/25/28/30): alterna segmentos maj/min
            const segLen = 58 * scale;
            let sIdx = 0, cIdx = 0;
            if (sub === 5 || sub === 8) ctx.setLineDash([10, 6]);
            for (let i = 1; i < meta.length; i++) {
              if (meta[i].arc - meta[sIdx].arc >= segLen || i === meta.length - 1) {
                ctx.strokeStyle = cIdx % 2 === 0 ? minCol : majCol;
                ctx.lineWidth = lw;
                ctx.beginPath();
                ctx.moveTo(meta[sIdx].x, meta[sIdx].y);
                for (let j = sIdx + 1; j <= i; j++) ctx.lineTo(meta[j].x, meta[j].y);
                ctx.stroke();
                sIdx = i; cIdx++;
              }
            }
            ctx.setLineDash([]);
            const pips = resampleSplineArcPx(meta, 68 * scale, 24, 20);
            const isHollow = sub === 8;
            pips.forEach((sp, k) => {
              const sSide = k % 2 === 0 ? fpipdr : -fpipdr;
              const nx = sp.nx * sSide, ny = sp.ny * sSide;
              if (k % 2 === 0) drawPipTriangle(ctx, sp, nx, ny, scale, !isHollow, minCol);
              else drawPipSemi(ctx, sp, nx, ny, scale, !isHollow, majCol);
            });
          } else {
            ctx.strokeStyle = majCol;
            ctx.lineWidth = lw;
            if (sub === 5 || sub === 8) ctx.setLineDash([12, 7]);
            ctx.beginPath(); pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
            ctx.setLineDash([]);

            const stepPx = (sub === 5 ? 92 : 76) * scale;
            const pips = resampleSplineArcPx(meta, stepPx, 26, 22);
            const isFilled = sub !== 8 && fam !== 7;
            pips.forEach((sp, k) => {
              const nx = sp.nx * fpipdr, ny = sp.ny * fpipdr;
              if (fam === 4) drawPipTriangle(ctx, sp, nx, ny, scale, isFilled, majCol);
              else if (fam === 2 || fam === 7) drawPipSemi(ctx, sp, nx, ny, scale, isFilled, majCol);
              else if (fam === 6) {
                if (k % 2 === 0) drawPipTriangle(ctx, sp, nx, ny, scale, isFilled, majCol);
                else drawPipSemi(ctx, sp, nx, ny, scale, isFilled, majCol);
              }
            });
          }
        }
        if (selected) drawPolylineSelectionOverlay(ctx, obj, runs, showVertices);
        return;
      }

      if (kind === 'line') {
        const runs = getPolylineRunsPxForObj(obj);
        if (!runs.length) return;
        const canClose = Boolean(obj.closed) && runs.length === 1 && Math.abs(Number(obj.coords[0][1]) - Number(obj.coords[obj.coords.length - 1][1])) <= 170;
        const col = colorHexForCanvas(obj.maj_col, isDark);
        ctx.strokeStyle = col;
        ctx.lineWidth = Number(obj.width || 1) <= 1 ? 1.65 : Math.max(1.8, Number(obj.width) * 1.35);
        ctx.setLineDash(dashForLinTyp(obj.lintyp));
        for (const pts of runs) {
          ctx.beginPath();
          pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
          if (canClose) ctx.closePath();
          if (obj.filled && canClose) {
            ctx.save();
            ctx.globalAlpha = 0.20;
            ctx.fillStyle = col;
            ctx.fill();
            ctx.restore();
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
        if (selected) drawPolylineSelectionOverlay(ctx, obj, runs, showVertices);
        return;
      }

      if (kind === 'spln') {
        const runs = getPolylineRunsPxForObj(obj);
        if (!runs.length) return;
        const spltyp = Number(obj.spltyp || 26);
        const col = colorHexForCanvas(obj.maj_col, isDark);
        const lw = Math.max(1.4, Number(obj.splwid || 2) * 1.2);
        const sDir = Number(obj.spldir) === -1 ? -1 : 1;
        const sz = clamp(Number(obj.splsiz || 1.0), 0.4, 3.0);
        const canClose = Boolean(obj.closed) && runs.length === 1 && Math.abs(Number(obj.coords[0][1]) - Number(obj.coords[obj.coords.length - 1][1])) <= 170;

        for (const pts of runs) {
          const meta = computeSplineNormalsAndArcPx(pts);
          if (spltyp === 26) {
            // ZCIT / ZCAS hachurada dupla padrão CHM
            const offPx = clamp(6.5 * sz, 9, 18);
            ctx.strokeStyle = col;
            ctx.lineWidth = lw;
            const smoothMeta = meta.map((m, idx) => {
              let sx = 0, sy = 0;
              for (let j = Math.max(0, idx - 4); j <= Math.min(meta.length - 1, idx + 4); j++) { sx += meta[j].nx; sy += meta[j].ny; }
              const sl = Math.hypot(sx, sy) || 1;
              return { ...m, nx: sx / sl, ny: sy / sl };
            });
            for (const side of [-1, 1]) {
              ctx.beginPath();
              smoothMeta.forEach((m, i) => {
                const xx = m.x + side * offPx * m.nx, yy = m.y + side * offPx * m.ny;
                if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
              });
              ctx.stroke();
            }
            const hatchPts = resampleSplineArcPx(smoothMeta, 28, 12, 12);
            ctx.lineWidth = Math.max(1.4, lw * 0.85);
            for (const sp of hatchPts) {
              ctx.beginPath();
              ctx.moveTo(sp.x - sp.nx * offPx, sp.y - sp.ny * offPx);
              ctx.lineTo(sp.x + sp.nx * offPx + sp.ux * 10, sp.y + sp.ny * offPx + sp.uy * 10);
              ctx.stroke();
            }
          } else if (spltyp === 2) {
            // Double line
            ctx.strokeStyle = col;
            ctx.lineWidth = lw;
            for (const side of [-4, 4]) {
              ctx.beginPath();
              meta.forEach((m, i) => {
                const xx = m.x + side * m.nx, yy = m.y + side * m.ny;
                if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
              });
              ctx.stroke();
            }
          } else {
            ctx.strokeStyle = col;
            ctx.lineWidth = lw;
            if (spltyp === 20) ctx.setLineDash([14, 8]);
            ctx.beginPath();
            pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
            if (canClose) ctx.closePath();
            ctx.stroke();
            ctx.setLineDash([]);

            if (spltyp === 4 || spltyp === 6 || spltyp === 20 || spltyp === 21) {
              const end = meta[meta.length - 1];
              const ang = Math.atan2(end.uy, end.ux);
              const aLen = spltyp === 6 ? clamp(22 * sz, 11, 24) : (14 * sz);
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.moveTo(end.x, end.y);
              ctx.lineTo(end.x - aLen * Math.cos(ang - 0.45), end.y - aLen * Math.sin(ang - 0.45));
              ctx.lineTo(end.x - aLen * Math.cos(ang + 0.45), end.y - aLen * Math.sin(ang + 0.45));
              ctx.closePath();
              ctx.fill();
            } else if (spltyp === 3) {
              const pips = resampleSplineArcPx(meta, 22, 10, 10);
              for (const sp of pips) drawPipSemi(ctx, sp, sp.nx * sDir, sp.ny * sDir, 0.8 * sz, false, col);
            } else if (spltyp === 5) {
              const pips = resampleSplineArcPx(meta, 24, 12, 12);
              for (const sp of pips) {
                ctx.beginPath();
                ctx.moveTo(sp.x, sp.y);
                ctx.lineTo(sp.x + sp.nx * sDir * 10 * sz, sp.y + sp.ny * sDir * 10 * sz);
                ctx.stroke();
              }
            } else if (spltyp === 22) {
              const pips = resampleSplineArcPx(meta, 26, 12, 12);
              for (const sp of pips) {
                ctx.beginPath();
                ctx.arc(sp.x + sp.nx * sDir * 4 * sz, sp.y + sp.ny * sDir * 4 * sz, 5 * sz, 0, Math.PI, sDir > 0);
                ctx.stroke();
              }
            }
          }
        }
        if (selected) drawPolylineSelectionOverlay(ctx, obj, runs, showVertices);
        return;
      }

    if (kind === 'text') {
      const [x, y] = latLonToPx(obj.lat, obj.lon);
      const { font, px } = fontCssFromItxfn(obj.itxfn, obj.sztext, obj.iwidth);
      const col = colorHexForCanvas(obj.maj_col, isDark);
      const lines = String(obj.text || '').split('\n');
      const alignStr = obj.ialign < 0 ? 'left' : (obj.ialign > 0 ? 'right' : 'center');
      const lineH = Math.round(px * 1.12);
      const totalH = lines.length * lineH;

      const halfCharPx = px * 0.43;
      ctx.translate(x + (obj.offset_x || 0) * halfCharPx, y - (obj.offset_y || 0) * halfCharPx);
      if (obj.rotn) ctx.rotate((-Number(obj.rotn) * Math.PI) / 180);
      ctx.font = font;
      ctx.textAlign = alignStr;
      ctx.textBaseline = 'middle';

      let maxW = 0;
      for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l).width);
      const pad = 6;
      const boxX = alignStr === 'left' ? -pad : (alignStr === 'right' ? -maxW - pad : -maxW / 2 - pad);
      const boxY = -totalH / 2 - pad * 0.5;
      if (obj.sptxtyp === 4 || obj.sptxtyp === 5) {
        ctx.fillStyle = obj.sptxtyp === 5 ? col : haloHex;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.fillRect(boxX, boxY, maxW + pad * 2, totalH + pad);
        ctx.strokeRect(boxX, boxY, maxW + pad * 2, totalH + pad);
      }

      lines.forEach((line, idx) => {
        const yy = (idx - (lines.length - 1) / 2) * lineH;
        if (obj.sptxtyp !== 5) {
          ctx.strokeStyle = haloHex;
          ctx.lineWidth = 4.5;
          ctx.strokeText(line, 0, yy);
        }
        ctx.fillStyle = obj.sptxtyp === 5 ? haloHex : col;
        ctx.fillText(line, 0, yy);
      });

      if (selected) {
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(boxX - 4, boxY - 4, maxW + pad * 2 + 8, totalH + pad + 8);
      }
      return;
    }

    if (kind === 'sym') {
      const [x, y] = latLonToPx(obj.lat, obj.lon);
      drawSymOnCanvas(ctx, obj, x, y, isDark);
      if (selected) {
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.stroke();
      }
      return;
    }

    if (kind === 'wind') {
      const [x, y] = latLonToPx(obj.lat, obj.lon);
      drawWindBarbOnCanvas(ctx, x, y, obj.lat, obj.spd, obj.dir, obj.size || 1.0, colorHexForCanvas(obj.maj_col, isDark), obj.width || 2, obj.vg_type === 9);
      if (selected) {
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.stroke();
      }
      return;
    }

    if (kind === 'circle' && obj.center && obj.edge) {
      const [cx, cy] = latLonToPx(obj.center[0], obj.center[1]);
      const [ex, ey] = latLonToPx(obj.edge[0], obj.edge[1]);
      const r = Math.max(4, Math.hypot(ex - cx, ey - cy));
      const col = colorHexForCanvas(obj.maj_col, isDark);
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.5, (obj.width || 2) * 1.35);
      ctx.setLineDash(dashForLinTyp(obj.lintyp));
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (obj.filled) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = col;
        ctx.fill();
        ctx.restore();
      }
      ctx.stroke();
      ctx.setLineDash([]);
      if (selected) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.2;
        for (const [hx, hy] of [[cx, cy], [ex, ey]]) {
          ctx.fillRect(hx - 6, hy - 6, 12, 12);
          ctx.strokeRect(hx - 6, hy - 6, 12, 12);
        }
      }
    }
    } finally {
      ctx.restore();
    }
  }

  function drawPolylineSelectionOverlay(ctx, obj, renderedRunsOrPts, showVertices) {
    ctx.save();
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.72)';
    ctx.lineWidth = 7;
    ctx.setLineDash([]);
    const runs = Array.isArray(renderedRunsOrPts?.[0]?.[0])
      ? renderedRunsOrPts
      : (Array.isArray(renderedRunsOrPts) && renderedRunsOrPts.length ? [renderedRunsOrPts] : []);
    for (const pts of runs) {
      if (!Array.isArray(pts) || pts.length < 2) continue;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
    }

    if (showVertices && Array.isArray(obj.coords)) {
      obj.coords.forEach(([la, lo]) => {
        const [vx, vy] = latLonToPx(la, lo);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 2.5;
        ctx.fillRect(vx - 6, vy - 6, 12, 12);
        ctx.strokeRect(vx - 6, vy - 6, 12, 12);
      });
    }
    ctx.restore();
  }

  function exportSnapshotCanvas(objects, { targetLabel, includeTrace = false, traceImg = null, traceOpacity = 0 } = {}) {
    const cv = document.createElement('canvas');
    cv.width = CANVAS_W;
    cv.height = CANVAS_H;
    const ctx = cv.getContext('2d');
    renderBaseChartCanvas(ctx, { targetLabel, traceImg, traceOpacity, forExport: !includeTrace, darkCanvas: false });
    ctx.save();
    try {
      ctx.beginPath();
      ctx.rect(PLOT.x0, PLOT.y0, PLOT_W, PLOT_H);
      ctx.clip();
      for (const obj of (objects || [])) {
        renderPgenObject(ctx, obj, { selected: false, showVertices: false, darkCanvas: false });
      }
    } finally {
      ctx.restore();
    }
    return cv;
  }

  // --------------------------------------------------------------------------
  // ÍCONES SVG COMPACTOS DOS OBJETOS NA PALETA (FIÉIS AO NMAP2 PGEN)
  // --------------------------------------------------------------------------
  function objectIconSvg(objTpl) {
    const col = colorHex(objTpl.maj_col);
    const minCol = colorHex(objTpl.min_col != null ? objTpl.min_col : objTpl.maj_col);
    if (objTpl.kind === 'front') {
      const fc = Number(objTpl.fcode);
      if (fc === 820 || fc === 830) {
        return `<svg viewBox="0 0 36 18"><line x1="2" y1="9" x2="34" y2="9" stroke="${col}" stroke-width="2.5" stroke-dasharray="6,4"/></svg>`;
      }
      if (fc === 831) {
        return `<svg viewBox="0 0 36 18"><line x1="2" y1="9" x2="34" y2="9" stroke="${col}" stroke-width="2.2" stroke-dasharray="7,3,2,3,2,3"/></svg>`;
      }
      if (fc === 839 || fc === 829) {
        return `<svg viewBox="0 0 36 18"><path d="M4,15 C12,11 16,6 24,3" fill="none" stroke="${col}" stroke-width="3.0" stroke-linecap="round"/><text x="29" y="15" text-anchor="middle" font-size="8" font-weight="bold" fill="${col}">OT</text></svg>`;
      }
      const fam = Math.floor(fc / 100);
      const sub = fc % 10;
      const dash = (sub === 5 || sub === 8) ? 'stroke-dasharray="5,3"' : '';
      const fillAttr = sub === 8 || fam === 7 ? 'none' : col;
      if (fam === 4) {
        return `<svg viewBox="0 0 36 18"><line x1="2" y1="12" x2="34" y2="12" stroke="${col}" stroke-width="2" ${dash}/><polygon points="8,12 13,4 18,12" fill="${fillAttr}" stroke="${col}" stroke-width="1.3"/><polygon points="22,12 27,4 32,12" fill="${fillAttr}" stroke="${col}" stroke-width="1.3"/></svg>`;
      }
      if (fam === 2 || fam === 7) {
        return `<svg viewBox="0 0 36 18"><line x1="2" y1="12" x2="34" y2="12" stroke="${col}" stroke-width="2" ${dash}/><path d="M8,12 A4.5,4.5 0 0,1 17,12 Z" fill="${fillAttr}" stroke="${col}" stroke-width="1.3"/><path d="M21,12 A4.5,4.5 0 0,1 30,12 Z" fill="${fillAttr}" stroke="${col}" stroke-width="1.3"/></svg>`;
      }
      if (fam === 6) {
        return `<svg viewBox="0 0 36 18"><line x1="2" y1="12" x2="34" y2="12" stroke="${col}" stroke-width="2" ${dash}/><polygon points="6,12 11,4 16,12" fill="${fillAttr}" stroke="${col}" stroke-width="1.3"/><path d="M21,12 A4.5,4.5 0 0,1 30,12 Z" fill="${fillAttr}" stroke="${col}" stroke-width="1.3"/></svg>`;
      }
      // Stationary
      return `<svg viewBox="0 0 36 18"><line x1="2" y1="9" x2="18" y2="9" stroke="${minCol}" stroke-width="2"/><line x1="18" y1="9" x2="34" y2="9" stroke="${col}" stroke-width="2"/><polygon points="6,9 10,3 14,9" fill="${minCol}"/><path d="M22,9 A4,4 0 0,0 30,9 Z" fill="${col}"/></svg>`;
    }
    if (objTpl.kind === 'line') {
      const dash = dashForLinTyp(objTpl.lintyp).join(',');
      if (objTpl.closed) {
        return `<svg viewBox="0 0 36 18"><ellipse cx="18" cy="9" rx="13" ry="6" fill="none" stroke="${col}" stroke-width="2"/></svg>`;
      }
      return `<svg viewBox="0 0 36 18"><line x1="2" y1="9" x2="34" y2="9" stroke="${col}" stroke-width="2" ${dash ? `stroke-dasharray="${dash}"` : ''}/></svg>`;
    }
    if (objTpl.kind === 'spln') {
      if (objTpl.spltyp === 26) {
        return `<svg viewBox="0 0 36 18"><line x1="2" y1="5" x2="34" y2="5" stroke="${col}" stroke-width="1.7"/><line x1="2" y1="13" x2="34" y2="13" stroke="${col}" stroke-width="1.7"/><line x1="6" y1="13" x2="11" y2="5" stroke="${col}" stroke-width="1.3"/><line x1="15" y1="13" x2="20" y2="5" stroke="${col}" stroke-width="1.3"/><line x1="24" y1="13" x2="29" y2="5" stroke="${col}" stroke-width="1.3"/></svg>`;
      }
      if (objTpl.spltyp === 2) {
        return `<svg viewBox="0 0 36 18"><line x1="2" y1="6" x2="34" y2="6" stroke="${col}" stroke-width="1.7"/><line x1="2" y1="12" x2="34" y2="12" stroke="${col}" stroke-width="1.7"/></svg>`;
      }
      if (objTpl.spltyp === 4 || objTpl.spltyp === 6 || objTpl.spltyp === 20) {
        const dash = objTpl.spltyp === 20 ? 'stroke-dasharray="5,3"' : '';
        return `<svg viewBox="0 0 36 18"><line x1="2" y1="9" x2="27" y2="9" stroke="${col}" stroke-width="2.2" ${dash}/><polygon points="25,4.5 34,9 25,13.5" fill="${col}"/></svg>`;
      }
      return `<svg viewBox="0 0 36 18"><path d="M2,10 Q9,3 17,10 T34,10" fill="none" stroke="${col}" stroke-width="2"/></svg>`;
    }
    if (objTpl.kind === 'text') {
      const id = String(objTpl.id || '');
      let badge = String(objTpl.text || 'TXT').split('\n')[0].slice(0, 4);
      if (id === 'txt_ot') badge = 'OT';
      else if (id === 'txt_ot_vel') badge = '15kt';
      else if (id === 'txt_free') badge = 'TXT';
      return `<svg viewBox="0 0 36 18"><text x="18" y="13" text-anchor="middle" font-size="10.5" font-weight="bold" fill="${col}">${escHtml(badge)}</text></svg>`;
    }
    if (objTpl.kind === 'sym') {
      const id = String(objTpl.id || '');
      const mapSym = {
        sym_high: 'A', sym_low: 'B', sym_cyc_sh: '🌀', sym_cyc_nh: '◎',
        sym_ts_sh: '●', sym_tstorm: '⚡', sym_rain: '••', sym_shower: '▽',
        sym_drizzle: ',,', sym_fog: '≡', sym_snow: '✻', sym_gale: '▲!',
        mk_plus: '+', mk_cross: '×', mk_star: '*', mk_box: '□',
        mk_tri: '△', mk_diamond: '◇', mk_fdot: '●', mk_ftri: '▲',
        mk_fbox: '■', mk_fdia: '◆'
      };
      const lbl = mapSym[id] || (objTpl.code === 12 ? 'A' : (objTpl.code === 13 ? 'B' : '☼'));
      return `<svg viewBox="0 0 36 18"><text x="18" y="13" text-anchor="middle" font-size="11.5" font-weight="bold" fill="${col}">${escHtml(lbl)}</text></svg>`;
    }
    if (objTpl.kind === 'wind') {
      return `<svg viewBox="0 0 36 18"><circle cx="8" cy="12" r="2.2" fill="${col}"/><line x1="8" y1="12" x2="30" y2="6" stroke="${col}" stroke-width="2"/><line x1="26" y1="7" x2="28" y2="2" stroke="${col}" stroke-width="1.8"/><line x1="21" y1="8" x2="23" y2="3" stroke="${col}" stroke-width="1.8"/></svg>`;
    }
    return `<svg viewBox="0 0 36 18"><circle cx="18" cy="9" r="6" fill="${objTpl.filled ? col : 'none'}" stroke="${col}" stroke-width="2"/></svg>`;
  }

  // --------------------------------------------------------------------------
  // CONTROLADOR COMPLETO DA PRANCHETA + PALETA PGEN NMAP2
  // --------------------------------------------------------------------------
  function createController(opts = {}) {
    let seq = 1;
    const state = {
      draftKey: opts.draftKey || '2027-01-01|12',
      targetLabel: opts.targetLabel || '',
      objects: [],
      selectedIds: [],
      action: 'place', // 'place' ou qualquer id de PGEN_ACTIONS
      activeClass: 'FRONTS',
      activeObjId: 'front_cold',
      attrs: {
        maj_col: 4,
        min_col: 4,
        fwidth: 2,
        width: 2,
        fpipsz: 100,
        fpipst: 1,
        fpipdr: 1,
        smooth: 2,
        closed: false,
        filled: false,
        lintyp: 1,
        spltyp: 26,
        splsiz: 2.0,
        splwid: 2,
        spldir: 1,
        itxfn: 22,
        sztext: 1.0,
        sptxtyp: 0,
        ialign: 0,
        rotn: 0,
        text: 'A\n1022',
        spd: 25,
        dir: 225,
        size: 1.2,
        grptyp: 0,
        incStep: 4
      },
      colorTarget: 'maj', // 'maj' | 'min'
      drawingPts: [],     // coordenadas [lat, lon] do elemento em desenho
      circleCenter: null, // [lat, lon]
      windAnchor: null,   // [lat, lon]
      hoverLatLon: null,  // [lat, lon]
      dragOp: null,       // { mode: 'move'|'modify_vtx'|'pan'|'rotate'|'copy', startLatLon, startScreen, vtxIdx, origCoords, snapshotPushed }
      partialStartPt: null,
      connectFirstId: null,
      undoStack: [],
      redoStack: [],
      traceImg: null,
      traceOpacity: 0.25,
      lockIsobars: true,
      showColorPicker: false,
      showAllColors32: false,
      showAttrDetails: false,
      zoom: 1,
      panX: 0,
      panY: 0,
      panMode: false,
      paletteCollapsed: false,
      floatingPos: { right: 20, top: 58 },
      isBoardActive: true
    };

    const listeners = {
      onChange: typeof opts.onChange === 'function' ? opts.onChange : null,
      onCoord: typeof opts.onCoord === 'function' ? opts.onCoord : null
    };

    let canvasEl = null;
    let wrapEl = null;
    let paletteHostEl = null;
    let floatingDockEl = null;
    let paletteCardEl = null;
    let coordEl = null;
    let nextGrpAuto = 1;

    function isIsobarObject(obj) {
      return Boolean(obj && (obj.isAutoIsobar || obj.grptyp === 8));
    }

    function storageKey(key = state.draftKey) {
      return `smm_sin_pgen_v60_${key}`;
    }

    function saveDraftToStorage() {
      try {
        if (typeof localStorage === 'undefined') return;
        const userObjs = state.objects.filter(o => !o.isAutoIsobar || o.userEdited);
        localStorage.setItem(storageKey(), JSON.stringify({
          v: 61,
          savedAt: new Date().toISOString(),
          objects: userObjs
        }));
      } catch (_) {}
    }

    function loadDraftFromStorage(newKey, newLabel) {
      const prevKey = state.draftKey;
      if (newKey) state.draftKey = newKey;
      if (newLabel) state.targetLabel = String(newLabel);
      state.undoStack = [];
      state.redoStack = [];
      state.drawingPts = [];
      state.circleCenter = null;
      state.windAnchor = null;
      state.selectedIds = [];
      state.partialStartPt = null;
      state.connectFirstId = null;
      const keepAuto = (!newKey || newKey === prevKey)
        ? state.objects.filter(o => o.isAutoIsobar && !o.userEdited)
        : [];
      let loaded = [];
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem(storageKey());
          if (raw) {
            const j = JSON.parse(raw);
            if (Array.isArray(j?.objects)) loaded = j.objects;
          }
        }
      } catch (_) {}
      state.objects = [...keepAuto, ...loaded];
      renderCanvas();
      renderPalette();
      notifyChange(false);
    }

    function pushUndoSnapshot() {
      state.undoStack.push(cloneObj(state.objects));
      if (state.undoStack.length > MAX_UNDO) state.undoStack.shift();
      state.redoStack = [];
    }

    function undo() {
      if (state.drawingPts.length > 0) {
        state.drawingPts.pop();
        if (!state.drawingPts.length) state.hoverLatLon = null;
        renderCanvas();
        return true;
      }
      if (!state.undoStack.length) return false;
      state.redoStack.push(cloneObj(state.objects));
      state.objects = state.undoStack.pop();
      state.selectedIds = state.selectedIds.filter(id => state.objects.some(o => o.id === id));
      saveDraftToStorage();
      renderCanvas();
      renderPalette();
      notifyChange(true);
      return true;
    }

    function redo() {
      if (!state.redoStack.length) return false;
      state.undoStack.push(cloneObj(state.objects));
      state.objects = state.redoStack.pop();
      state.selectedIds = state.selectedIds.filter(id => state.objects.some(o => o.id === id));
      saveDraftToStorage();
      renderCanvas();
      renderPalette();
      notifyChange(true);
      return true;
    }

    function notifyChange(dirty = true) {
      if (dirty) saveDraftToStorage();
      if (listeners.onChange) {
        listeners.onChange({
          count: state.objects.length,
          selectedCount: state.selectedIds.length,
          action: state.action,
          activeClass: state.activeClass,
          dirty
        });
      }
    }

    function selectObjectTool(objId, switchToPlace = true) {
      const tpl = findObjectTemplate(objId);
      state.activeObjId = tpl.id;
      if (switchToPlace) {
        state.action = 'place';
        state.selectedIds = [];
      }
      state.drawingPts = [];
      state.circleCenter = null;
      state.windAnchor = null;

      // Sincroniza atributos da ferramenta ativa
      const a = state.attrs;
      if (tpl.maj_col != null) a.maj_col = tpl.maj_col;
      if (tpl.min_col != null) a.min_col = tpl.min_col;
      else a.min_col = tpl.maj_col != null ? tpl.maj_col : a.maj_col;
      if (tpl.fwidth != null) a.fwidth = tpl.fwidth;
      if (tpl.width != null) a.width = tpl.width;
      if (tpl.fpipsz != null) a.fpipsz = tpl.fpipsz;
      if (tpl.fpipst != null) a.fpipst = tpl.fpipst;
      if (tpl.fpipdr != null) a.fpipdr = tpl.fpipdr;
      if (tpl.smooth != null) a.smooth = tpl.smooth;
      if (tpl.closed != null) a.closed = Boolean(tpl.closed);
      if (tpl.filled != null) a.filled = Boolean(tpl.filled);
      if (tpl.lintyp != null) a.lintyp = tpl.lintyp;
      if (tpl.spltyp != null) a.spltyp = tpl.spltyp;
      if (tpl.splsiz != null) a.splsiz = tpl.splsiz;
      if (tpl.splwid != null) a.splwid = tpl.splwid;
      if (tpl.itxfn != null) a.itxfn = tpl.itxfn;
      if (tpl.sztext != null) a.sztext = tpl.sztext;
      if (tpl.sptxtyp != null) a.sptxtyp = tpl.sptxtyp;
      if (tpl.ialign != null) a.ialign = tpl.ialign;
      if (tpl.rotn != null) a.rotn = tpl.rotn;
      if (tpl.text != null) a.text = tpl.text;
      if (tpl.spd != null) a.spd = tpl.spd;
      if (tpl.dir != null) a.dir = tpl.dir;
      if (tpl.size != null) a.size = tpl.size;
      if (tpl.grptyp != null) a.grptyp = tpl.grptyp;

      renderPalette();
      renderCanvas();
    }

    function applyAttrChangeToSelected(patchFn) {
      if (!state.selectedIds.length) return;
      pushUndoSnapshot();
      for (const obj of state.objects) {
        if (state.selectedIds.includes(obj.id)) {
          patchFn(obj);
          if (obj.isAutoIsobar) obj.userEdited = true;
        }
      }
      saveDraftToStorage();
      renderCanvas();
      notifyChange(true);
    }

    function buildNewObjectFromTool() {
      const tpl = cloneObj(findObjectTemplate(state.activeObjId));
      const a = state.attrs;
      tpl.id = `pgen_${Date.now().toString(36)}_${seq++}`;
      tpl.maj_col = a.maj_col;
      tpl.min_col = a.min_col;
      tpl.grptyp = a.grptyp || 0;
      if (tpl.kind === 'front') {
        tpl.fwidth = a.fwidth;
        tpl.fpipsz = a.fpipsz;
        tpl.fpipst = a.fpipst;
        tpl.fpipdr = a.fpipdr;
        tpl.smooth = a.smooth;
      } else if (tpl.kind === 'line') {
        tpl.width = a.width;
        tpl.lintyp = a.lintyp;
        tpl.closed = Boolean(a.closed);
        tpl.filled = Boolean(a.filled);
        tpl.smooth = a.smooth;
        if (tpl.grptyp === 8 && !tpl.grpnum) tpl.grpnum = nextGrpAuto++;
      } else if (tpl.kind === 'spln') {
        tpl.spltyp = a.spltyp;
        tpl.splwid = a.splwid;
        tpl.splsiz = a.splsiz;
        tpl.spldir = a.spldir;
        tpl.closed = Boolean(a.closed);
        tpl.filled = Boolean(a.filled);
        tpl.smooth = a.smooth;
      } else if (tpl.kind === 'text') {
        tpl.text = String(a.text || 'TEXTO');
        tpl.itxfn = a.itxfn;
        tpl.sztext = a.sztext;
        tpl.sptxtyp = a.sptxtyp;
        tpl.ialign = a.ialign;
        tpl.rotn = a.rotn;
      } else if (tpl.kind === 'sym') {
        tpl.size = a.size;
        tpl.width = a.width;
      } else if (tpl.kind === 'wind') {
        tpl.spd = a.spd;
        tpl.dir = a.dir;
        tpl.size = a.size;
        tpl.width = a.width;
      } else if (tpl.kind === 'circle') {
        tpl.lintyp = a.lintyp;
        tpl.width = a.width;
        tpl.filled = Boolean(a.filled);
        tpl.closed = true;
      }
      return tpl;
    }

    function finalizeDrawing() {
      const tpl = findObjectTemplate(state.activeObjId);
      if (state.drawingPts.length >= 2 && (tpl.kind === 'front' || tpl.kind === 'line' || tpl.kind === 'spln')) {
        pushUndoSnapshot();
        const obj = buildNewObjectFromTool();
        obj.coords = state.drawingPts.map(p => [Number(p[0].toFixed(3)), Number(p[1].toFixed(3))]);
        state.objects.push(obj);
        state.selectedIds = [obj.id];
        state.drawingPts = [];
        saveDraftToStorage();
        renderCanvas();
        renderPalette();
        notifyChange(true);
        return true;
      }
      if (state.circleCenter && state.hoverLatLon && tpl.kind === 'circle') {
        pushUndoSnapshot();
        const obj = buildNewObjectFromTool();
        obj.center = [Number(state.circleCenter[0].toFixed(3)), Number(state.circleCenter[1].toFixed(3))];
        obj.edge = [Number(state.hoverLatLon[0].toFixed(3)), Number(state.hoverLatLon[1].toFixed(3))];
        state.objects.push(obj);
        state.selectedIds = [obj.id];
        state.circleCenter = null;
        saveDraftToStorage();
        renderCanvas();
        renderPalette();
        notifyChange(true);
        return true;
      }
      state.drawingPts = [];
      state.circleCenter = null;
      state.windAnchor = null;
      renderCanvas();
      return false;
    }

    function cancelCurrentActionOrDrawing() {
      if (state.drawingPts.length || state.circleCenter || state.windAnchor) {
        state.drawingPts = [];
        state.circleCenter = null;
        state.windAnchor = null;
        renderCanvas();
        return;
      }
      if (state.partialStartPt || state.connectFirstId) {
        state.partialStartPt = null;
        state.connectFirstId = null;
        renderCanvas();
        return;
      }
      if (state.action !== 'select') {
        state.action = 'select';
        renderPalette();
        renderCanvas();
        return;
      }
      if (state.selectedIds.length) {
        state.selectedIds = [];
        renderPalette();
        renderCanvas();
      }
    }

    function deleteSelectedObjects() {
      if (!state.selectedIds.length) return;
      pushUndoSnapshot();
      const rm = new Set(state.selectedIds);
      state.objects = state.objects.filter(o => !rm.has(o.id));
      state.selectedIds = [];
      saveDraftToStorage();
      renderCanvas();
      renderPalette();
      notifyChange(true);
    }

    function triggerPaletteAction(actId) {
      if (actId === 'undo') { undo(); return; }
      if (actId === 'redo') { redo(); return; }
      if (actId === 'del_all') {
        const toKeep = state.lockIsobars ? state.objects.filter(o => isIsobarObject(o)) : [];
        if (toKeep.length === state.objects.length) return;
        pushUndoSnapshot();
        state.objects = toKeep;
        state.selectedIds = [];
        state.drawingPts = [];
        saveDraftToStorage();
        renderCanvas();
        renderPalette();
        notifyChange(true);
        return;
      }
      if (actId === 'flip' && state.selectedIds.length) {
        pushUndoSnapshot();
        state.objects = state.objects.map(o => (state.selectedIds.includes(o.id) ? flipObject(o) : o));
        saveDraftToStorage();
        renderCanvas();
        renderPalette();
        notifyChange(true);
        return;
      }
      if (actId === 'delete' && state.selectedIds.length) {
        deleteSelectedObjects();
        return;
      }
      if (actId === 'group' && state.selectedIds.length >= 2) {
        pushUndoSnapshot();
        const grpId = nextGrpAuto++;
        for (const o of state.objects) {
          if (state.selectedIds.includes(o.id)) {
            o.grptyp = o.grptyp || 8;
            o.grpnum = grpId;
          }
        }
        saveDraftToStorage();
        renderPalette();
        notifyChange(true);
        return;
      }
      if (actId === 'ungroup' && state.selectedIds.length) {
        pushUndoSnapshot();
        for (const o of state.objects) {
          if (state.selectedIds.includes(o.id)) { o.grpnum = 0; o.grptyp = 0; }
        }
        saveDraftToStorage();
        renderPalette();
        notifyChange(true);
        return;
      }

      state.action = actId;
      state.drawingPts = [];
      state.circleCenter = null;
      state.windAnchor = null;
      state.partialStartPt = null;
      state.connectFirstId = null;
      renderPalette();
      renderCanvas();
    }

    function applyZoomTransformDom() {
      if (!canvasEl) return;
      canvasEl.style.transformOrigin = 'center center';
      canvasEl.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
      const zLbl = document.getElementById('sinPgenZoomLbl');
      if (zLbl) zLbl.textContent = `${Math.round(state.zoom * 100)}%`;
    }

    function setZoom(newZoom, resetPan = false) {
      state.zoom = clamp(Number(newZoom) || 1, 0.75, 4.0);
      if (resetPan || state.zoom === 1) { state.panX = 0; state.panY = 0; }
      applyZoomTransformDom();
    }

    function clientToCanvasPx(ev) {
      if (!canvasEl) return [750, 1100];
      const rect = canvasEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return [750, 1100];
      const cx = clamp(((ev.clientX - rect.left) / rect.width) * CANVAS_W, 0, CANVAS_W);
      const cy = clamp(((ev.clientY - rect.top) / rect.height) * CANVAS_H, 0, CANVAS_H);
      return [cx, cy];
    }

    function findTopObjectAt(xPx, yPx) {
      const tol = 15 / Math.max(0.8, Math.min(2, state.zoom));
      for (let i = state.objects.length - 1; i >= 0; i--) {
        const obj = state.objects[i];
        if (state.lockIsobars && isIsobarObject(obj)) continue;
        if (hitTestObject(obj, xPx, yPx, tol)) {
          return obj;
        }
      }
      return null;
    }

    function findClosestVertex(obj, xPx, yPx, maxDistPx = 18) {
      if (!obj || !Array.isArray(obj.coords)) return -1;
      let bestIdx = -1, bestD = maxDistPx;
      obj.coords.forEach(([la, lo], i) => {
        const [vx, vy] = latLonToPx(la, lo);
        const d = Math.hypot(xPx - vx, yPx - vy);
        if (d < bestD) { bestD = d; bestIdx = i; }
      });
      return bestIdx;
    }

    function findClosestEdgeToInsert(obj, xPx, yPx, maxDistPx = 14) {
      if (!obj || !Array.isArray(obj.coords) || obj.coords.length < 2) return -1;
      let bestIdx = -1, bestD = maxDistPx;
      for (let i = 0; i < obj.coords.length - 1; i++) {
        const a = latLonToPx(obj.coords[i][0], obj.coords[i][1]);
        const b = latLonToPx(obj.coords[i + 1][0], obj.coords[i + 1][1]);
        const d = distPointToSeg(xPx, yPx, a[0], a[1], b[0], b[1]).d;
        if (d < bestD) { bestD = d; bestIdx = i + 1; }
      }
      return bestIdx;
    }

    function syncAttrsFromObject(obj) {
      if (!obj) return;
      const a = state.attrs;
      if (obj.maj_col != null) a.maj_col = obj.maj_col;
      if (obj.min_col != null) a.min_col = obj.min_col;
      if (obj.smooth != null) a.smooth = obj.smooth;
      if (obj.closed != null) a.closed = Boolean(obj.closed);
      if (obj.filled != null) a.filled = Boolean(obj.filled);
      if (obj.fwidth != null) a.fwidth = obj.fwidth;
      if (obj.fpipsz != null) a.fpipsz = obj.fpipsz;
      if (obj.fpipdr != null) a.fpipdr = obj.fpipdr;
      if (obj.width != null) a.width = obj.width;
      if (obj.lintyp != null) a.lintyp = obj.lintyp;
      if (obj.spltyp != null) a.spltyp = obj.spltyp;
      if (obj.splsiz != null) a.splsiz = obj.splsiz;
      if (obj.splwid != null) a.splwid = obj.splwid;
      if (obj.text != null) a.text = obj.text;
      if (obj.itxfn != null) a.itxfn = obj.itxfn;
      if (obj.sztext != null) a.sztext = obj.sztext;
      if (obj.sptxtyp != null) a.sptxtyp = obj.sptxtyp;
      if (obj.ialign != null) a.ialign = obj.ialign;
      if (obj.rotn != null) a.rotn = obj.rotn;
      if (obj.spd != null) a.spd = obj.spd;
      if (obj.dir != null) a.dir = obj.dir;
    }

    function moveObjectByDeltaLatLon(obj, dLat, dLon) {
      if (obj.isAutoIsobar) obj.userEdited = true;
      if (Array.isArray(obj.coords)) {
        obj.coords = obj.coords.map(([la, lo]) => [Number((la + dLat).toFixed(3)), Number((lo + dLon).toFixed(3))]);
      } else if (obj.center && obj.edge) {
        obj.center = [Number((obj.center[0] + dLat).toFixed(3)), Number((obj.center[1] + dLon).toFixed(3))];
        obj.edge = [Number((obj.edge[0] + dLat).toFixed(3)), Number((obj.edge[1] + dLon).toFixed(3))];
      } else if (obj.lat != null && obj.lon != null) {
        obj.lat = Number((obj.lat + dLat).toFixed(3));
        obj.lon = Number((obj.lon + dLon).toFixed(3));
      }
    }

    function onCanvasMouseDown(ev) {
      if (!state.isBoardActive) return;
      // NMAP2: Botão do Meio (1) finaliza sem abrir auto-scroll; Botão Direito (2) cancela/decrementa
      if (ev.button === 1) {
        ev.preventDefault();
        ev.stopPropagation();
        if (state.drawingPts.length || state.circleCenter) {
          finalizeDrawing();
        } else if (state.action === 'modify' || state.action === 'move' || state.action === 'rotate') {
          state.dragOp = null;
          state.selectedIds = [];
          renderCanvas();
          renderPalette();
        }
        return;
      }

      if (ev.button === 2) {
        ev.preventDefault();
        ev.stopPropagation();
        if (state.action === 'inc_dec') {
          const [cx, cy] = clientToCanvasPx(ev);
          const hit = findTopObjectAt(cx, cy);
          if (hit && hit.kind === 'text') {
            pushUndoSnapshot();
            const step = -(Math.abs(state.attrs.incStep) || 4);
            const idx = state.objects.findIndex(o => o.id === hit.id);
            if (idx >= 0) state.objects[idx] = incDecTextValue(hit, step);
            state.selectedIds = [hit.id];
            saveDraftToStorage();
            renderCanvas();
            renderPalette();
            notifyChange(true);
            return;
          }
        }
        cancelCurrentActionOrDrawing();
        return;
      }

      if (ev.button !== 0) return;
      ev.preventDefault();
      if (typeof global.getSelection === 'function') {
        try { global.getSelection().removeAllRanges(); } catch (_) {}
      }

      const [xPx, yPx] = clientToCanvasPx(ev);
      const [lat, lon] = pxToLatLon(xPx, yPx);

      if (state.panMode || ev.shiftKey && state.action === 'pan') {
        state.dragOp = { mode: 'pan', startX: ev.clientX, startY: ev.clientY, origPanX: state.panX, origPanY: state.panY };
        return;
      }

      const act = state.action;
      if (act === 'place') {
        const tpl = findObjectTemplate(state.activeObjId);
        if (tpl.kind === 'front' || tpl.kind === 'line' || tpl.kind === 'spln') {
          state.drawingPts.push([lat, lon]);
          state.hoverLatLon = [lat, lon];
          renderCanvas();
          if (state.drawingPts.length === 1) renderPalette();
          return;
        }
        if (tpl.kind === 'circle') {
          if (!state.circleCenter) {
            state.circleCenter = [lat, lon];
            state.hoverLatLon = [lat, lon];
            renderCanvas();
            renderPalette();
          } else {
            state.hoverLatLon = [lat, lon];
            finalizeDrawing();
          }
          return;
        }
        if (tpl.kind === 'wind') {
          pushUndoSnapshot();
          const obj = buildNewObjectFromTool();
          obj.lat = Number(lat.toFixed(3));
          obj.lon = Number(lon.toFixed(3));
          state.objects.push(obj);
          state.selectedIds = [obj.id];
          state.dragOp = { mode: 'wind_aim', targetId: obj.id, anchorPx: [xPx, yPx], snapshotPushed: true };
          saveDraftToStorage();
          renderCanvas();
          renderPalette();
          notifyChange(true);
          return;
        }
        // TEXT ou SYM
        pushUndoSnapshot();
        const obj = buildNewObjectFromTool();
        obj.lat = Number(lat.toFixed(3));
        obj.lon = Number(lon.toFixed(3));
        state.objects.push(obj);
        state.selectedIds = [obj.id];
        saveDraftToStorage();
        renderCanvas();
        renderPalette();
        notifyChange(true);
        return;
      }

      const hit = findTopObjectAt(xPx, yPx);

      if (act === 'select') {
        state.selectedIds = hit ? [hit.id] : [];
        if (hit) {
          syncAttrsFromObject(hit);
          if (ev.altKey || !Array.isArray(hit.coords)) {
            state.dragOp = { mode: 'move', ids: [hit.id], lastLatLon: [lat, lon], snapshotPushed: false };
          }
        }
        renderPalette();
        renderCanvas();
        return;
      }

      if (act === 'multi_select') {
        if (hit) {
          if (state.selectedIds.includes(hit.id)) state.selectedIds = state.selectedIds.filter(id => id !== hit.id);
          else state.selectedIds.push(hit.id);
        } else {
          state.selectedIds = [];
        }
        renderPalette();
        renderCanvas();
        return;
      }

      if (act === 'move') {
        const target = hit || state.objects.find(o => state.selectedIds.includes(o.id));
        if (!target) return;
        const ids = state.selectedIds.includes(target.id) ? [...state.selectedIds] : [target.id];
        state.selectedIds = ids;
        state.dragOp = { mode: 'move', ids, lastLatLon: [lat, lon], snapshotPushed: false };
        renderPalette();
        renderCanvas();
        return;
      }

      if (act === 'copy') {
        const target = hit || state.objects.find(o => state.selectedIds.includes(o.id));
        if (!target) return;
        pushUndoSnapshot();
        const clone = cloneObj(target);
        clone.id = `pgen_${Date.now().toString(36)}_${seq++}`;
        moveObjectByDeltaLatLon(clone, 1.2, 1.2);
        state.objects.push(clone);
        state.selectedIds = [clone.id];
        state.dragOp = { mode: 'move', ids: [clone.id], lastLatLon: [lat, lon], snapshotPushed: true };
        saveDraftToStorage();
        renderPalette();
        renderCanvas();
        notifyChange(true);
        return;
      }

      if (act === 'modify') {
        // Se já existe um polilinha selecionado, tenta arrastar vértice ou inserir novo vértice na aresta!
        const selPoly = state.objects.find(o => state.selectedIds.includes(o.id) && (Array.isArray(o.coords) || o.kind === 'circle'));
        if (selPoly) {
          if (selPoly.kind === 'circle') {
            const [cx, cy] = latLonToPx(selPoly.center[0], selPoly.center[1]);
            const [ex, ey] = latLonToPx(selPoly.edge[0], selPoly.edge[1]);
            if (Math.hypot(xPx - ex, yPx - ey) < 22) {
              state.dragOp = { mode: 'circle_edge', targetId: selPoly.id, snapshotPushed: false };
              return;
            }
            if (Math.hypot(xPx - cx, yPx - cy) < 22) {
              state.dragOp = { mode: 'move', ids: [selPoly.id], lastLatLon: [lat, lon], snapshotPushed: false };
              return;
            }
          } else {
            const vIdx = findClosestVertex(selPoly, xPx, yPx, 18);
            if (vIdx >= 0) {
              state.dragOp = { mode: 'modify_vtx', targetId: selPoly.id, vIdx, snapshotPushed: false };
              return;
            }
            const insIdx = findClosestEdgeToInsert(selPoly, xPx, yPx, 14);
            if (insIdx > 0) {
              pushUndoSnapshot();
              selPoly.coords.splice(insIdx, 0, [Number(lat.toFixed(3)), Number(lon.toFixed(3))]);
              state.dragOp = { mode: 'modify_vtx', targetId: selPoly.id, vIdx: insIdx, snapshotPushed: true };
              saveDraftToStorage();
              renderCanvas();
              return;
            }
          }
        }
        if (hit) {
          state.selectedIds = [hit.id];
          syncAttrsFromObject(hit);
          if (Array.isArray(hit.coords)) {
            const vIdx = findClosestVertex(hit, xPx, yPx, 18);
            if (vIdx >= 0) state.dragOp = { mode: 'modify_vtx', targetId: hit.id, vIdx, snapshotPushed: false };
          } else {
            state.dragOp = { mode: 'move', ids: [hit.id], lastLatLon: [lat, lon], snapshotPushed: false };
          }
          renderPalette();
          renderCanvas();
        }
        return;
      }

      if (act === 'delete') {
        if (!hit) return;
        pushUndoSnapshot();
        state.objects = state.objects.filter(o => o.id !== hit.id);
        state.selectedIds = state.selectedIds.filter(id => id !== hit.id);
        saveDraftToStorage();
        renderPalette();
        renderCanvas();
        notifyChange(true);
        return;
      }

      if (act === 'partial_del') {
        const tgt = hit || state.objects.find(o => state.selectedIds.includes(o.id));
        if (!tgt || !Array.isArray(tgt.coords)) return;
        if (!state.partialStartPt || !state.selectedIds.includes(tgt.id)) {
          state.selectedIds = [tgt.id];
          state.partialStartPt = [lat, lon];
          renderCanvas();
        } else {
          pushUndoSnapshot();
          const replacements = partialDeleteObject(tgt, state.partialStartPt, [lat, lon]);
          const idx = state.objects.findIndex(o => o.id === tgt.id);
          if (idx >= 0) state.objects.splice(idx, 1, ...replacements);
          state.partialStartPt = null;
          state.selectedIds = replacements.map(r => r.id);
          saveDraftToStorage();
          renderPalette();
          renderCanvas();
          notifyChange(true);
        }
        return;
      }

      if (act === 'flip') {
        if (!hit) return;
        const idx = state.objects.findIndex(o => o.id === hit.id);
        if (idx >= 0) {
          pushUndoSnapshot();
          state.objects[idx] = flipObject(hit);
          state.selectedIds = [hit.id];
          saveDraftToStorage();
          renderPalette();
          renderCanvas();
          notifyChange(true);
        }
        return;
      }

      if (act === 'connect') {
        if (!hit || !Array.isArray(hit.coords)) return;
        if (!state.connectFirstId || state.connectFirstId === hit.id) {
          state.connectFirstId = hit.id;
          state.selectedIds = [hit.id];
          renderCanvas();
        } else {
          const iA = state.objects.findIndex(o => o.id === state.connectFirstId);
          const iB = state.objects.findIndex(o => o.id === hit.id);
          if (iA >= 0 && iB >= 0) {
            const res = connectTwoObjects(state.objects[iA], state.objects[iB]);
            if (res) {
              pushUndoSnapshot();
              state.objects[iA] = res.objA;
              state.objects[iB] = res.objB;
              state.selectedIds = [res.objA.id, res.objB.id];
              saveDraftToStorage();
              notifyChange(true);
            }
          }
          state.connectFirstId = null;
          renderPalette();
          renderCanvas();
        }
        return;
      }

      if (act === 'rotate') {
        if (!hit || hit.kind !== 'text') return;
        state.selectedIds = [hit.id];
        const [cx, cy] = latLonToPx(hit.lat, hit.lon);
        state.dragOp = { mode: 'rotate', targetId: hit.id, centerPx: [cx, cy], snapshotPushed: false };
        renderPalette();
        renderCanvas();
        return;
      }

      if (act === 'inc_dec') {
        if (!hit || hit.kind !== 'text') return;
        pushUndoSnapshot();
        const step = Math.abs(state.attrs.incStep) || 4;
        const idx = state.objects.findIndex(o => o.id === hit.id);
        if (idx >= 0) state.objects[idx] = incDecTextValue(hit, step);
        state.selectedIds = [hit.id];
        syncAttrsFromObject(state.objects[idx]);
        saveDraftToStorage();
        renderPalette();
        renderCanvas();
        notifyChange(true);
      }
    }

    function onCanvasMouseMove(ev) {
      if (!state.isBoardActive) return;
      const [xPx, yPx] = clientToCanvasPx(ev);
      const [lat, lon] = pxToLatLon(xPx, yPx);
      state.hoverLatLon = [lat, lon];

      if (coordEl) {
        coordEl.textContent = `Lat ${lat.toFixed(1)}° • Lon ${lon.toFixed(1)}°`;
      }
      if (listeners.onCoord) listeners.onCoord(lat, lon);

      if (state.dragOp) {
        const op = state.dragOp;
        if (op.mode === 'pan') {
          state.panX = op.origPanX + (ev.clientX - op.startX);
          state.panY = op.origPanY + (ev.clientY - op.startY);
          applyZoomTransformDom();
          return;
        }
        if (op.mode === 'move') {
          const dLat = lat - op.lastLatLon[0];
          const dLon = lon - op.lastLatLon[1];
          if (!op.snapshotPushed && Math.hypot(dLat, dLon) > 0.01) {
            pushUndoSnapshot();
            op.snapshotPushed = true;
          }
          for (const obj of state.objects) {
            if (op.ids.includes(obj.id)) moveObjectByDeltaLatLon(obj, dLat, dLon);
          }
          op.lastLatLon = [lat, lon];
          renderCanvas();
          return;
        }
        if (op.mode === 'modify_vtx') {
          const obj = state.objects.find(o => o.id === op.targetId);
          if (obj && Array.isArray(obj.coords) && obj.coords[op.vIdx]) {
            if (!op.snapshotPushed) { pushUndoSnapshot(); op.snapshotPushed = true; }
            if (obj.isAutoIsobar) obj.userEdited = true;
            obj.coords[op.vIdx] = [Number(lat.toFixed(3)), Number(lon.toFixed(3))];
            renderCanvas();
          }
          return;
        }
        if (op.mode === 'circle_edge') {
          const obj = state.objects.find(o => o.id === op.targetId);
          if (obj && obj.kind === 'circle') {
            if (!op.snapshotPushed) { pushUndoSnapshot(); op.snapshotPushed = true; }
            obj.edge = [Number(lat.toFixed(3)), Number(lon.toFixed(3))];
            renderCanvas();
          }
          return;
        }
        if (op.mode === 'wind_aim') {
          const obj = state.objects.find(o => o.id === op.targetId);
          const dx = xPx - op.anchorPx[0], dy = yPx - op.anchorPx[1];
          if (obj && Math.hypot(dx, dy) > 8) {
            const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
            obj.dir = Math.round(deg / 5) * 5;
            state.attrs.dir = obj.dir;
            renderCanvas();
          }
          return;
        }
        if (op.mode === 'rotate') {
          const obj = state.objects.find(o => o.id === op.targetId);
          if (obj) {
            if (!op.snapshotPushed) { pushUndoSnapshot(); op.snapshotPushed = true; }
            const deg = ((-Math.atan2(yPx - op.centerPx[1], xPx - op.centerPx[0]) * 180) / Math.PI + 360) % 360;
            obj.rotn = Math.round(deg);
            state.attrs.rotn = obj.rotn;
            renderCanvas();
          }
          return;
        }
      }

      if (state.drawingPts.length || state.circleCenter || state.partialStartPt) {
        renderCanvas();
      }
    }

    function onCanvasMouseUp() {
      if (!state.dragOp) return;
      const hadSnap = Boolean(state.dragOp.snapshotPushed);
      state.dragOp = null;
      if (hadSnap) {
        saveDraftToStorage();
        renderPalette();
        notifyChange(true);
      }
    }

    function onKeyDown(ev) {
      const view = typeof document !== 'undefined' ? document.getElementById('viewSinotica') : null;
      if (!view || !view.classList.contains('active') || !state.isBoardActive) return;
      const tag = String(ev.target?.tagName || '').toLowerCase();
      const isTextInput = tag === 'input' || tag === 'textarea' || tag === 'select';

      if ((ev.ctrlKey || ev.metaKey) && !isTextInput) {
        if (ev.key.toLowerCase() === 'z' && !ev.shiftKey) {
          ev.preventDefault();
          undo();
          return;
        }
        if (ev.key.toLowerCase() === 'y' || (ev.key.toLowerCase() === 'z' && ev.shiftKey)) {
          ev.preventDefault();
          redo();
          return;
        }
      }
      if (isTextInput) return;

      if (ev.key === 'Enter' && (state.drawingPts.length >= 2 || state.circleCenter)) {
        ev.preventDefault();
        finalizeDrawing();
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        cancelCurrentActionOrDrawing();
      } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
        if (state.drawingPts.length > 0) {
          ev.preventDefault();
          state.drawingPts.pop();
          renderCanvas();
        } else if (state.selectedIds.length > 0) {
          ev.preventDefault();
          deleteSelectedObjects();
        }
      }
    }

    // --------------------------------------------------------------------------
    // RENDERIZAÇÃO VIVA DO CANVAS DA PRANCHETA
    // --------------------------------------------------------------------------
    function renderCanvas() {
      if (!canvasEl) return;
      if (canvasEl.dataset) {
        canvasEl.dataset.targetLabel = state.targetLabel || '';
        canvasEl.dataset.draftKey = state.draftKey || '';
      }
      const ctx = canvasEl.getContext('2d');
      renderBaseChartCanvas(ctx, {
        targetLabel: state.targetLabel,
        traceImg: state.traceImg,
        traceOpacity: state.traceOpacity,
        forExport: false,
        darkCanvas: false
      });

      ctx.save();
      try {
        ctx.beginPath();
        ctx.rect(PLOT.x0, PLOT.y0, PLOT_W, PLOT_H);
        ctx.clip();

        const selSet = new Set(state.selectedIds);
        const showVertices = state.action === 'modify';
        for (const obj of state.objects) {
          renderPgenObject(ctx, obj, { selected: selSet.has(obj.id), showVertices, darkCanvas: false });
        }

        // Preview elástico ao vivo durante desenho
        if (state.action === 'place' && state.drawingPts.length >= 1) {
          const previewCoords = state.hoverLatLon ? [...state.drawingPts, state.hoverLatLon] : [...state.drawingPts];
          if (previewCoords.length >= 2) {
            const ghostObj = buildNewObjectFromTool();
            ghostObj.coords = previewCoords;
            ctx.save();
            ctx.globalAlpha = 0.78;
            renderPgenObject(ctx, ghostObj, { selected: false, showVertices: false, darkCanvas: false });
            ctx.restore();
          }
        } else if (state.action === 'place' && state.circleCenter && state.hoverLatLon) {
          const ghostCirc = buildNewObjectFromTool();
          ghostCirc.center = state.circleCenter;
          ghostCirc.edge = state.hoverLatLon;
          ctx.save();
          ctx.globalAlpha = 0.75;
          renderPgenObject(ctx, ghostCirc, { selected: false, showVertices: false, darkCanvas: false });
          ctx.restore();
        } else if (state.action === 'partial_del' && state.partialStartPt) {
          const [px, py] = latLonToPx(state.partialStartPt[0], state.partialStartPt[1]);
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      } finally {
        ctx.restore();
      }
    }

    // --------------------------------------------------------------------------
    // RENDERIZAÇÃO DA PALETA PGEN NMAP2 (ESTREITA SÓ COM ÍCONES)
    // --------------------------------------------------------------------------
    function renderPalette() {
      if (!paletteCardEl) return;
      const a = state.attrs;
      const activeList = PGEN_OBJECTS[state.activeClass] || PGEN_OBJECTS.FRONTS;
      const isDrawing = state.drawingPts.length > 0 || Boolean(state.circleCenter);

      const actionsHtml = PGEN_ACTIONS.map(act => {
        const isActive = state.action === act.id;
        const disabled = (act.id === 'undo' && !state.undoStack.length && !state.drawingPts.length)
          || (act.id === 'redo' && !state.redoStack.length);
        return `<button type="button" class="smm-pgen-act-btn ${isActive ? 'is-active' : ''}" data-pgen-act="${act.id}" title="${escHtml(act.pt)} (${escHtml(act.label)})" aria-label="${escHtml(act.pt)}" ${disabled ? 'disabled' : ''}>
          <span class="smm-pgen-act-ico">${act.icon}</span>
        </button>`;
      }).join('');

      const classesHtml = PGEN_CLASSES.map(cl => `
        <button type="button" class="smm-pgen-cls-btn ${state.activeClass === cl.id ? 'is-active' : ''}" data-pgen-cls="${cl.id}" title="${escHtml(cl.label)} — ${escHtml(cl.pt)}" aria-label="${escHtml(cl.label)}">${cl.iconSvg}</button>`).join('');

      const objsHtml = activeList.map(o => `
        <button type="button" class="smm-pgen-obj-btn ${state.action === 'place' && state.activeObjId === o.id ? 'is-active' : ''}" data-pgen-obj="${o.id}" title="${escHtml(o.label)}" aria-label="${escHtml(o.label)}">
          <span class="smm-pgen-obj-svg">${objectIconSvg(o)}</span>
        </button>`).join('');

      const activeColorIdx = state.colorTarget === 'min' ? a.min_col : a.maj_col;
      const colorListToShow = state.showAllColors32
        ? GEMPAK_COLORS_32
        : GEMPAK_COLORS_32.filter(c => CHM_CORE_COLORS.includes(c.idx));
      const colorsHtml = state.showColorPicker
        ? colorListToShow.map(c => {
            const isSel = Number(activeColorIdx) === c.idx;
            const txtLight = [1, 4, 8, 12, 13, 19, 21, 22, 23, 24, 25, 26, 28, 29, 30, 31, 32].includes(c.idx);
            return `<button type="button" class="smm-pgen-col-btn ${isSel ? 'is-active' : ''}" data-pgen-col="${c.idx}" title="${escHtml(c.name)}" style="background:${c.hex};color:${txtLight ? '#fff' : '#0f172a'};">${c.idx}</button>`;
          }).join('')
        : '';

      const isoCnt = state.objects.filter(o => isIsobarObject(o)).length;
      const sysCnt = state.objects.filter(o => !isIsobarObject(o) && !isChmVgfBaseObject(o)).length;
      const activeColorObj = GEMPAK_COLORS_32.find(c => c.idx === Number(activeColorIdx));
      const activeColorHex = colorHex(activeColorIdx);
      const badgeStr = `${isoCnt}/${sysCnt}${state.selectedIds.length ? ` • ${state.selectedIds.length}s` : ''}`;

      const selObj = state.selectedIds.length === 1 ? state.objects.find(o => o.id === state.selectedIds[0]) : null;
      const ctxKind = (state.action !== 'place' && selObj) ? selObj.kind : findObjectTemplate(state.activeObjId).kind;

      let quickTxtHtml = '';
      if (ctxKind === 'text') {
        quickTxtHtml = `
          <div class="smm-pgen-presets-row">
            <button type="button" class="btn btn-xs" data-pgen-txtpreset="high_a" title="Alta A 1022">A</button>
            <button type="button" class="btn btn-xs" data-pgen-txtpreset="low_b" title="Baixa B 1006">B</button>
            <button type="button" class="btn btn-xs" data-pgen-txtpreset="isobar" title="Valor 1016">1016</button>
            <button type="button" class="btn btn-xs" data-pgen-txtpreset="zcit" title="Rótulo ZCIT">ZCIT</button>
            <button type="button" class="btn btn-xs" data-pgen-txtpreset="zcas" title="Rótulo ZCAS">ZCAS</button>
            <button type="button" class="btn btn-xs" data-pgen-txtpreset="ot" title="ONDA TROPICAL">OT</button>
            <button type="button" class="btn btn-xs" data-pgen-txtpreset="ot_vel" title="W 15 NOS">15kt</button>
          </div>
          <div class="smm-pgen-attr-row">
            <textarea id="pgenTextInput" rows="2" placeholder="Texto / pressão..." style="width:100%;font-size:0.72rem;padding:3px 5px;border-radius:5px;border:1px solid var(--border-subtle);background:var(--surface-1);color:var(--text-primary);">${escHtml(a.text)}</textarea>
          </div>`;
      }

      let extraAttrHtml = '';
      if (ctxKind === 'front') {
        extraAttrHtml = `
          <div class="smm-pgen-attr-row">
            <label>Larg <input type="range" min="1" max="8" step="1" data-pgen-attr="fwidth" value="${a.fwidth}" /></label>
            <span class="smm-pgen-val">${a.fwidth}</span>
          </div>
          <div class="smm-pgen-attr-row">
            <label>Pip <input type="range" min="60" max="200" step="20" data-pgen-attr="fpipsz" value="${a.fpipsz}" /></label>
            <span class="smm-pgen-val">${a.fpipsz}</span>
          </div>
          <div class="smm-pgen-attr-row">
            <select data-pgen-attr="smooth" title="Suavização">
              <option value="0" ${a.smooth === 0 ? 'selected' : ''}>0 Reto</option>
              <option value="1" ${a.smooth === 1 ? 'selected' : ''}>1 Suave</option>
              <option value="2" ${a.smooth === 2 ? 'selected' : ''}>2 Spline</option>
            </select>
            <button type="button" id="pgenBtnFlipPip" class="btn btn-xs" title="Inverter lado dos pips">⇄ ${a.fpipdr > 0 ? '+1' : '-1'}</button>
          </div>`;
      } else if (ctxKind === 'line' || ctxKind === 'spln') {
        const curW = ctxKind === 'spln' ? a.splwid : a.width;
        const wKey = ctxKind === 'spln' ? 'splwid' : 'width';
        extraAttrHtml = `
          <div class="smm-pgen-attr-row">
            <label>Larg <input type="range" min="1" max="8" step="1" data-pgen-attr="${wKey}" value="${curW}" /></label>
            <span class="smm-pgen-val">${curW}</span>
          </div>
          ${ctxKind === 'spln' ? `<div class="smm-pgen-attr-row"><label>Tam <input type="range" min="0.5" max="3.0" step="0.25" data-pgen-attr="splsiz" value="${a.splsiz}" /></label><span class="smm-pgen-val">${a.splsiz}</span></div>` : ''}
          <div class="smm-pgen-attr-row">
            <select data-pgen-attr="smooth" title="Suavização">
              <option value="0" ${a.smooth === 0 ? 'selected' : ''}>0 Reto</option>
              <option value="1" ${a.smooth === 1 ? 'selected' : ''}>1 Suave</option>
              <option value="2" ${a.smooth === 2 ? 'selected' : ''}>2 Spline</option>
            </select>
          </div>
          <div class="smm-pgen-attr-row">
            <label class="smm-pgen-chk"><input type="checkbox" data-pgen-attr="closed" ${a.closed ? 'checked' : ''} /> Fech.</label>
            <label class="smm-pgen-chk"><input type="checkbox" data-pgen-attr="filled" ${a.filled ? 'checked' : ''} /> Preenc.</label>
            <label class="smm-pgen-chk"><input type="checkbox" data-pgen-attr="isobarGrp" ${a.grptyp === 8 ? 'checked' : ''} /> Isób.</label>
          </div>`;
      } else if (ctxKind === 'text') {
        extraAttrHtml = `
          <div class="smm-pgen-attr-row">
            <select data-pgen-attr="itxfn" title="Fonte GEMPAK" style="width:100%;">
              ${FONT_PRESETS.map(f => `<option value="${f.val}" ${Number(a.itxfn) === f.val ? 'selected' : ''}>${escHtml(f.label)}</option>`).join('')}
            </select>
          </div>
          <div class="smm-pgen-attr-row">
            <select data-pgen-attr="sztext" title="Tamanho" style="width:100%;">
              ${TEXT_SIZE_PRESETS.map(s => `<option value="${s.val}" ${Math.abs(Number(a.sztext) - s.val) < 0.08 ? 'selected' : ''}>${escHtml(s.label)}</option>`).join('')}
            </select>
          </div>
          <div class="smm-pgen-attr-row">
            <select data-pgen-attr="sptxtyp" title="Estilo">
              <option value="0" ${a.sptxtyp === 0 ? 'selected' : ''}>Normal</option>
              <option value="4" ${a.sptxtyp === 4 ? 'selected' : ''}>Caixa</option>
              <option value="5" ${a.sptxtyp === 5 ? 'selected' : ''}>Cheia</option>
            </select>
            <select data-pgen-attr="ialign" title="Alinhamento">
              <option value="-1" ${a.ialign === -1 ? 'selected' : ''}>Esq</option>
              <option value="0" ${a.ialign === 0 ? 'selected' : ''}>Cen</option>
              <option value="1" ${a.ialign === 1 ? 'selected' : ''}>Dir</option>
            </select>
            <input type="number" min="-180" max="360" step="15" data-pgen-attr="rotn" value="${a.rotn}" title="Rotação (°)" style="width:44px;" />
          </div>`;
      } else if (ctxKind === 'wind') {
        extraAttrHtml = `
          <div class="smm-pgen-attr-row">
            <label>kt <input type="number" min="5" max="150" step="5" data-pgen-attr="spd" value="${a.spd}" style="width:46px;" /></label>
            <label>° <input type="number" min="0" max="355" step="5" data-pgen-attr="dir" value="${a.dir}" style="width:46px;" /></label>
          </div>
          <div class="smm-pgen-attr-row">
            <label>Tam <input type="range" min="0.6" max="2.2" step="0.1" data-pgen-attr="size" value="${a.size}" /></label>
            <span class="smm-pgen-val">${a.size}</span>
          </div>`;
      } else {
        extraAttrHtml = `
          <div class="smm-pgen-attr-row">
            <label>Tam <input type="range" min="0.6" max="2.5" step="0.1" data-pgen-attr="size" value="${a.size}" /></label>
            <span class="smm-pgen-val">${a.size}</span>
          </div>
          <div class="smm-pgen-attr-row">
            <label>Larg <input type="range" min="1" max="6" step="1" data-pgen-attr="width" value="${a.width}" /></label>
            <span class="smm-pgen-val">${a.width}</span>
          </div>`;
      }

      const incDecHtml = state.action === 'inc_dec'
        ? `<div class="smm-pgen-attr-row">
            <select data-pgen-attr="incStep" title="Passo Inc/Dec" style="width:100%;">
              <option value="2" ${a.incStep === 2 ? 'selected' : ''}>±2 hPa (A/B)</option>
              <option value="4" ${a.incStep === 4 ? 'selected' : ''}>±4 hPa (Isób.)</option>
            </select>
          </div>`
        : '';

      paletteCardEl.className = `smm-pgen-card ${state.paletteCollapsed ? 'is-collapsed' : ''}`;
      paletteCardEl.innerHTML = `
        <div id="pgenDragHandle" class="smm-pgen-head" title="Em Tela Inteira, arraste a paleta para onde preferir">
          <div style="display:flex;align-items:center;gap:3px;min-width:0;">
            <strong style="white-space:nowrap;">⠿</strong>
            <span class="smm-pgen-badge" title="Isóbaras / Sistemas desenhados">${badgeStr}</span>
          </div>
          <div style="display:flex;align-items:center;gap:2px;">
            ${isDrawing ? '<button type="button" id="pgenBtnFinish" class="btn btn-xs btn-success" title="Finalizar elemento">✔</button>' : ''}
            <button type="button" id="pgenBtnCollapse" class="btn btn-xs" title="Minimizar / Expandir Paleta">${state.paletteCollapsed ? '＋' : '−'}</button>
          </div>
        </div>
        <div class="smm-pgen-body">
          <div class="smm-pgen-sec">
            <div class="smm-pgen-actions-grid">${actionsHtml}</div>
          </div>
          <div class="smm-pgen-sec">
            <div class="smm-pgen-classes-bar">${classesHtml}</div>
            <div class="smm-pgen-objects-grid">${objsHtml}</div>
          </div>
          <div class="smm-pgen-sec">
            <div class="smm-pgen-color-bar">
              <div style="display:flex;align-items:center;gap:4px;">
                <span class="smm-pgen-color-swatch" style="background:${activeColorHex};" title="${escHtml(activeColorObj?.name || '')}"></span>
                <button type="button" id="pgenToggleColors" class="btn btn-xs ${state.showColorPicker ? 'btn-primary' : ''}" title="Cores GEMPAK (coltbl.xwp)">🎨</button>
                <button type="button" id="pgenToggleAttrs" class="btn btn-xs ${state.showAttrDetails ? 'btn-primary' : ''}" title="Ajustar espessura, tamanho, fonte e suavização">⚙</button>
              </div>
              ${ctxKind === 'front' ? `<button type="button" id="pgenBtnFlipQuick" class="btn btn-xs" title="Inverter lado dos pips (${a.fpipdr > 0 ? '+1' : '-1'})">⇄</button>` : ''}
            </div>
            ${quickTxtHtml}
            ${incDecHtml}
            ${state.showColorPicker ? `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:3px;">
                <button type="button" class="btn btn-xs ${state.colorTarget === 'maj' ? 'btn-primary' : ''}" data-pgen-ctgt="maj" title="Cor principal">M${a.maj_col}</button>
                <button type="button" class="btn btn-xs ${state.colorTarget === 'min' ? 'btn-primary' : ''}" data-pgen-ctgt="min" title="Cor secundária">m${a.min_col}</button>
                <button type="button" id="pgenToggleAll32" class="btn btn-xs" title="Alternar 8 / 32 cores">${state.showAllColors32 ? '8' : '32'}</button>
              </div>
              <div class="smm-pgen-color-grid ${state.showAllColors32 ? '' : 'is-core8'}">${colorsHtml}</div>
            ` : ''}
            ${state.showAttrDetails ? `<div class="smm-pgen-attr-box">${extraAttrHtml}</div>` : ''}
          </div>
        </div>`;

      bindPaletteDomEvents();
    }

    function bindPaletteDomEvents() {
      if (!paletteCardEl) return;

      paletteCardEl.querySelector('#pgenBtnFinish')?.addEventListener('click', finalizeDrawing);
      paletteCardEl.querySelector('#pgenBtnCollapse')?.addEventListener('click', () => {
        state.paletteCollapsed = !state.paletteCollapsed;
        renderPalette();
      });
      paletteCardEl.querySelector('#pgenToggleColors')?.addEventListener('click', () => {
        state.showColorPicker = !state.showColorPicker;
        renderPalette();
      });
      paletteCardEl.querySelector('#pgenToggleAttrs')?.addEventListener('click', () => {
        state.showAttrDetails = !state.showAttrDetails;
        renderPalette();
      });
      paletteCardEl.querySelector('#pgenToggleAll32')?.addEventListener('click', () => {
        state.showAllColors32 = !state.showAllColors32;
        renderPalette();
      });

      paletteCardEl.querySelectorAll('[data-pgen-act]').forEach(btn => {
        btn.addEventListener('click', () => triggerPaletteAction(btn.getAttribute('data-pgen-act')));
      });
      paletteCardEl.querySelectorAll('[data-pgen-cls]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.activeClass = btn.getAttribute('data-pgen-cls') || 'FRONTS';
          const first = PGEN_OBJECTS[state.activeClass]?.[0];
          if (first) selectObjectTool(first.id, true);
          else renderPalette();
        });
      });
      paletteCardEl.querySelectorAll('[data-pgen-obj]').forEach(btn => {
        btn.addEventListener('click', () => selectObjectTool(btn.getAttribute('data-pgen-obj'), true));
      });
      paletteCardEl.querySelectorAll('[data-pgen-ctgt]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.colorTarget = btn.getAttribute('data-pgen-ctgt') === 'min' ? 'min' : 'maj';
          renderPalette();
        });
      });
      paletteCardEl.querySelectorAll('[data-pgen-col]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-pgen-col')) || 31;
          if (state.colorTarget === 'min') {
            state.attrs.min_col = idx;
            applyAttrChangeToSelected(o => { o.min_col = idx; });
          } else {
            state.attrs.maj_col = idx;
            if (state.attrs.fcode !== 20 && state.attrs.fcode !== 25 && state.attrs.fcode !== 28) {
              state.attrs.min_col = idx;
            }
            applyAttrChangeToSelected(o => {
              o.maj_col = idx;
              if (o.kind === 'text') o.txtcol = idx;
            });
          }
          renderPalette();
        });
      });

      const flipPipHandler = () => {
        state.attrs.fpipdr = state.attrs.fpipdr === -1 ? 1 : -1;
        applyAttrChangeToSelected(o => {
          if (o.kind === 'front') o.fpipdr = o.fpipdr === -1 ? 1 : -1;
        });
        renderPalette();
      };
      paletteCardEl.querySelector('#pgenBtnFlipPip')?.addEventListener('click', flipPipHandler);
      paletteCardEl.querySelector('#pgenBtnFlipQuick')?.addEventListener('click', flipPipHandler);

      const TEXT_QUICK_MAP = {
        high_a: { text: 'A\n1022',        maj_col: 4,  itxfn: 22, sztext: 1.0,   grptyp: 0 },
        low_b:  { text: 'B\n1006',        maj_col: 2,  itxfn: 22, sztext: 1.0,   grptyp: 0 },
        isobar: { text: '1016',           maj_col: 31, itxfn: 21, sztext: 1.0,   grptyp: 8 },
        zcit:   { text: 'ZCIT',           maj_col: 17, itxfn: 22, sztext: 1.0,   grptyp: 0 },
        zcas:   { text: 'ZCAS',           maj_col: 22, itxfn: 22, sztext: 1.0,   grptyp: 0 },
        ot:     { text: 'ONDA\nTROPICAL', maj_col: 31, itxfn: 22, sztext: 0.857, grptyp: 0 },
        ot_vel: { text: 'W\n\n15 NOS',     maj_col: 31, itxfn: 22, sztext: 0.857, grptyp: 0 }
      };
      paletteCardEl.querySelectorAll('[data-pgen-txtpreset]').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = TEXT_QUICK_MAP[btn.getAttribute('data-pgen-txtpreset')] || TEXT_QUICK_MAP.high_a;
          state.attrs.text = p.text;
          state.attrs.maj_col = p.maj_col;
          state.attrs.min_col = p.maj_col;
          state.attrs.itxfn = p.itxfn;
          state.attrs.sztext = p.sztext;
          state.attrs.grptyp = p.grptyp;
          state.action = 'place';
          applyAttrChangeToSelected(o => {
            if (o.kind === 'text') {
              o.text = state.attrs.text;
              o.maj_col = state.attrs.maj_col;
              o.itxfn = state.attrs.itxfn;
              o.sztext = state.attrs.sztext;
            }
          });
          renderPalette();
        });
      });

      const txtInp = paletteCardEl.querySelector('#pgenTextInput');
      if (txtInp) {
        txtInp.addEventListener('input', () => {
          state.attrs.text = txtInp.value;
          applyAttrChangeToSelected(o => { if (o.kind === 'text') o.text = txtInp.value; });
        });
      }

      paletteCardEl.querySelectorAll('[data-pgen-attr]').forEach(el => {
        const key = el.getAttribute('data-pgen-attr');
        const handler = () => {
          if (key === 'closed' || key === 'filled') {
            state.attrs[key] = Boolean(el.checked);
            applyAttrChangeToSelected(o => { o[key] = Boolean(el.checked); });
          } else if (key === 'isobarGrp') {
            state.attrs.grptyp = el.checked ? 8 : 0;
            applyAttrChangeToSelected(o => { o.grptyp = el.checked ? 8 : 0; });
          } else {
            const num = Number(el.value);
            state.attrs[key] = num;
            applyAttrChangeToSelected(o => { o[key] = num; });
          }
          renderPalette();
        };
        el.addEventListener(el.type === 'range' ? 'input' : 'change', handler);
      });

      // Drag da paleta quando estiver em dock flutuante (Tela Inteira)
      const handle = paletteCardEl.querySelector('#pgenDragHandle');
      if (handle) {
        handle.addEventListener('mousedown', (ev) => {
          if (!floatingDockEl || !floatingDockEl.contains(paletteCardEl) || ev.target.closest('button')) return;
          ev.preventDefault();
          const rect = floatingDockEl.getBoundingClientRect();
          const startX = ev.clientX, startY = ev.clientY;
          const origLeft = rect.left, origTop = rect.top;
          if (typeof global.getSelection === 'function') {
            try { global.getSelection().removeAllRanges(); } catch (_) {}
          }
          const onMove = (mv) => {
            const vw = global.innerWidth || 1280;
            const vh = global.innerHeight || 800;
            const nx = clamp(origLeft + (mv.clientX - startX), 8, Math.max(8, vw - rect.width - 8));
            const ny = clamp(origTop + (mv.clientY - startY), 8, Math.max(8, vh - 52));
            floatingDockEl.dataset.userDragged = '1';
            floatingDockEl.style.left = `${nx}px`;
            floatingDockEl.style.top = `${ny}px`;
            floatingDockEl.style.right = 'auto';
            floatingDockEl.style.maxHeight = `${Math.max(220, vh - ny - 12)}px`;
          };
          const onUp = () => {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
          };
          document.addEventListener('mousemove', onMove);
          document.addEventListener('mouseup', onUp);
        });
      }
    }

    // --------------------------------------------------------------------------
    // MONTAGEM NO DOM
    // --------------------------------------------------------------------------
    function mount({ canvas, wrap, paletteHost, floatingDock, coordDisplay } = {}) {
      if (canvasEl && canvasEl !== canvas) detachCanvasEvents();
      canvasEl = canvas || null;
      wrapEl = wrap || null;
      paletteHostEl = paletteHost || null;
      floatingDockEl = floatingDock || null;
      coordEl = coordDisplay || null;

      if (!paletteCardEl && typeof document !== 'undefined') {
        paletteCardEl = document.createElement('div');
        paletteCardEl.id = 'sinPgenPaletteCard';
      }
      if (paletteHostEl && paletteCardEl) {
        paletteHostEl.innerHTML = '';
        paletteHostEl.appendChild(paletteCardEl);
      }

      attachCanvasEvents();
      if (!global.__smmPgenKeyBoundV60 && typeof document !== 'undefined') {
        global.__smmPgenKeyBoundV60 = true;
        document.addEventListener('keydown', (e) => {
          if (global.__smmActivePgenCtrlV60) global.__smmActivePgenCtrlV60._handleKeyDown(e);
        });
      }
      global.__smmActivePgenCtrlV60 = api;
      renderCanvas();
      renderPalette();
      applyZoomTransformDom();
    }

    function setFloatingMode(isFullscreen) {
      if (!paletteCardEl) return;
      if (isFullscreen && floatingDockEl) {
        floatingDockEl.style.display = 'block';
        const vw = global.innerWidth || 1280;
        const vh = global.innerHeight || 800;
        const curLeft = parseFloat(floatingDockEl.style.left);
        const curTop = parseFloat(floatingDockEl.style.top);
        const hasCustomPos = floatingDockEl.dataset.userDragged === '1'
          && Number.isFinite(curLeft) && Number.isFinite(curTop)
          && curLeft >= 0 && curLeft < vw - 80 && curTop >= 0 && curTop < vh - 44;
        if (!hasCustomPos) {
          floatingDockEl.dataset.userDragged = '';
          floatingDockEl.style.top = '48px';
          floatingDockEl.style.right = '12px';
          floatingDockEl.style.left = 'auto';
          floatingDockEl.style.maxHeight = `${Math.max(240, vh - 60)}px`;
        } else {
          floatingDockEl.style.maxHeight = `${Math.max(220, vh - curTop - 12)}px`;
        }
        if (!floatingDockEl.contains(paletteCardEl)) floatingDockEl.appendChild(paletteCardEl);
      } else {
        if (floatingDockEl) floatingDockEl.style.display = 'none';
        if (paletteHostEl && !paletteHostEl.contains(paletteCardEl)) paletteHostEl.appendChild(paletteCardEl);
      }
      renderPalette();
    }

    function attachCanvasEvents() {
      if (!canvasEl || canvasEl.__pgenBoundV60) return;
      canvasEl.__pgenBoundV60 = true;
      canvasEl.addEventListener('mousedown', onCanvasMouseDown);
      canvasEl.addEventListener('mousemove', onCanvasMouseMove);
      canvasEl.addEventListener('auxclick', (ev) => {
        if (ev.button === 1) { ev.preventDefault(); ev.stopPropagation(); }
      });
      canvasEl.addEventListener('dblclick', (ev) => {
        if (!state.isBoardActive) return;
        if (state.drawingPts.length >= 2 || state.circleCenter) {
          ev.preventDefault();
          finalizeDrawing();
        }
      });
      canvasEl.addEventListener('contextmenu', (ev) => {
        if (!state.isBoardActive) return;
        ev.preventDefault();
      });
      canvasEl.addEventListener('wheel', (ev) => {
        if (!state.isBoardActive || !(ev.ctrlKey || ev.metaKey)) return;
        ev.preventDefault();
        setZoom(state.zoom + (ev.deltaY < 0 ? 0.18 : -0.18));
      }, { passive: false });

      if (!global.__smmPgenMouseUpV60 && typeof window !== 'undefined') {
        global.__smmPgenMouseUpV60 = true;
        window.addEventListener('mouseup', () => {
          if (global.__smmActivePgenCtrlV60) global.__smmActivePgenCtrlV60._handleMouseUp();
        });
      }
    }

    function detachCanvasEvents() {
      // Listeners ligados ao elemento anterior são coletados com o DOM antigo
    }

    function setLockIsobars(flag) {
      state.lockIsobars = Boolean(flag);
      if (state.lockIsobars && state.selectedIds.length) {
        const keep = new Set(state.objects.filter(o => !isIsobarObject(o)).map(o => o.id));
        state.selectedIds = state.selectedIds.filter(id => keep.has(id));
      }
      renderCanvas();
      renderPalette();
    }

    function setAutoIsobars(isobarObjs) {
      const incoming = Array.isArray(isobarObjs) ? cloneObj(isobarObjs) : [];
      const userSide = state.objects.filter(o => !o.isAutoIsobar || o.userEdited);
      // Isóbaras ficam no início do array para renderizar abaixo das frentes, ZCIT, ZCAS e A/B
      state.objects = [...incoming, ...userSide];
      state.selectedIds = state.selectedIds.filter(id => state.objects.some(o => o.id === id));
      renderCanvas();
      renderPalette();
      notifyChange(false);
    }

    function setObjects(newObjs, replace = true) {
      pushUndoSnapshot();
      const incoming = Array.isArray(newObjs) ? cloneObj(newObjs) : [];
      state.objects = replace ? incoming : [...state.objects, ...incoming];
      state.selectedIds = [];
      state.drawingPts = [];
      saveDraftToStorage();
      renderCanvas();
      renderPalette();
      notifyChange(true);
    }

    function setTraceLayer(img, opacity) {
      if (img !== undefined) state.traceImg = img;
      if (opacity !== undefined) state.traceOpacity = clamp(Number(opacity) || 0, 0, 0.85);
      renderCanvas();
    }

    function setTargetLabel(newLabel) {
      if (newLabel) state.targetLabel = String(newLabel);
      renderCanvas();
    }

    const api = {
      state,
      mount,
      setFloatingMode,
      loadDraftFromStorage,
      setTargetLabel,
      setObjects,
      setAutoIsobars,
      setLockIsobars,
      setTraceLayer,
      setBoardActive: (flag) => { state.isBoardActive = Boolean(flag); },
      setPanMode: (flag) => {
        state.panMode = Boolean(flag);
        if (canvasEl) canvasEl.style.cursor = state.panMode ? 'grab' : 'crosshair';
      },
      setZoom,
      isIsobarObject,
      getObjects: () => cloneObj(state.objects),
      getSystemObjects: () => cloneObj(state.objects.filter(o => !isIsobarObject(o) && !isChmVgfBaseObject(o))),
      getIsobarCount: () => state.objects.filter(o => isIsobarObject(o)).length,
      getSystemCount: () => state.objects.filter(o => !isIsobarObject(o) && !isChmVgfBaseObject(o)).length,
      exportCleanCanvas: () => exportSnapshotCanvas(state.objects, { targetLabel: state.targetLabel, includeTrace: false }),
      exportThumbnailDataUrl: () => {
        const cv = exportSnapshotCanvas(state.objects, { targetLabel: state.targetLabel, includeTrace: false });
        return cv.toDataURL('image/png');
      },
      undo,
      redo,
      finalizeDrawing,
      renderCanvas,
      renderPalette,
      _handleKeyDown: onKeyDown,
      _handleMouseUp: onCanvasMouseUp
    };

    return api;
  }

  const exposed = {
    DOMAIN,
    CANVAS_W,
    CANVAS_H,
    PLOT,
    GEMPAK_COLORS_32,
    CHM_CORE_COLORS,
    METAREA_V_SEGMENTS,
    CHM_VGF_FRAME_COORDS,
    CHM_VGF_METAREA_LABELS,
    buildChmVgfBaseElements,
    isChmVgfBaseObject,
    PGEN_ACTIONS,
    PGEN_CLASSES,
    PGEN_OBJECTS,
    FONT_PRESETS,
    TEXT_SIZE_PRESETS,
    colorHex,
    colorHexForCanvas,
    latLonToPx,
    pxToLatLon,
    catmullRomSpline2D,
    splitCoordsAtAntimeridian,
    getPolylineRunsPxForObj,
    hitTestObject,
    flipObject,
    incDecTextValue,
    connectTwoObjects,
    partialDeleteObject,
    renderBaseChartCanvas,
    renderPgenObject,
    exportSnapshotCanvas,
    createController
  };

  if (typeof global !== 'undefined') global.SmmPgenV60 = exposed;
  if (typeof module !== 'undefined' && module.exports) module.exports = exposed;
})(typeof window !== 'undefined' ? window : globalThis);
