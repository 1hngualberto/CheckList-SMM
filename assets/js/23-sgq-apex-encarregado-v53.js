/* ============================================================================
   MÓDULO v53.0 — SGQ PARALAXE + APEXCHARTS ANIMADO + ENCARREGADO(A) +
   ATENDIMENTO (SLA DIAS ÚTEIS & PESQUISA PÚBLICA) + PARECER IA GLOBAL
   Preserva 100% das 6 Fichas Oficiais SGQ (11-submoura-sgq-docs.js).
   ============================================================================ */
(function (global) {
  'use strict';

  const TRI_LABELS = ['1º TRI', '2º TRI', '3º TRI', '4º TRI'];
  const TRI_FULL_DESC = {
    '1º TRI': '1º TRI (DEZ–FEV)',
    '2º TRI': '2º TRI (MAR–MAI)',
    '3º TRI': '3º TRI (JUN–AGO)',
    '4º TRI': '4º TRI (SET–NOV)'
  };
  const MESES_CICLO_INFO = [
    { mm: '12', tri: '1º TRI', label: 'DEZ (12) — 1º Tri' },
    { mm: '01', tri: '1º TRI', label: 'JAN (01) — 1º Tri' },
    { mm: '02', tri: '1º TRI', label: 'FEV (02) — 1º Tri' },
    { mm: '03', tri: '2º TRI', label: 'MAR (03) — 2º Tri' },
    { mm: '04', tri: '2º TRI', label: 'ABR (04) — 2º Tri' },
    { mm: '05', tri: '2º TRI', label: 'MAI (05) — 2º Tri' },
    { mm: '06', tri: '3º TRI', label: 'JUN (06) — 3º Tri' },
    { mm: '07', tri: '3º TRI', label: 'JUL (07) — 3º Tri' },
    { mm: '08', tri: '3º TRI', label: 'AGO (08) — 3º Tri' },
    { mm: '09', tri: '4º TRI', label: 'SET (09) — 4º Tri' },
    { mm: '10', tri: '4º TRI', label: 'OUT (10) — 4º Tri' },
    { mm: '11', tri: '4º TRI', label: 'NOV (11) — 4º Tri' }
  ];

  const PESQ_PREFIX = 'smm-ficha-pesq-';
  const PESQ_CFG_ROOM = 'smm-ficha-pesq-cfg';
  const PESQ_INBOX_ROOM = 'smm-ficha-pesq-inbox';
  const PESQ_CFG_LS_KEY = 'smm_ch122_survey_cfg_v53';
  const DEFAULT_SURVEY_CFG_V53 = {
    slug: 'avaliacao-ch122',
    linkLabel: 'Pesquisa de Satisfação — Atendimento CH-10 / CH-12.2',
    title: 'Questionário de Satisfação do Cliente — CHM',
    subtitle: 'Prezado Cliente, com o objetivo de verificar seu grau de satisfação, solicitamos responder os quesitos abaixo, selecionando o conceito pertinente à solicitação atendida.',
    thankYouTitle: 'Avaliação registrada com sucesso!',
    thankYouMsg: 'O Centro de Hidrografia da Marinha (CH-10 / CH-12.2) agradece sua contribuição para a melhoria contínua dos serviços prestados.',
    accentColor: '#008000',
    askRequesterOnGeneral: true,
    requireRequesterOnGeneral: false,
    askProductsOnGeneral: false,
    askPeriodOnGeneral: false,
    indexQuestionId: 'q4',
    questions: [
      { id: 'q1', label: '1) Tempo de resposta à solicitação', type: 'conceito3', required: true, countsForIndex: false, options: [] },
      { id: 'q2', label: '2) Clareza e objetividade das informações', type: 'conceito3', required: true, countsForIndex: false, options: [] },
      { id: 'q3', label: '3) Adequação às minhas necessidades', type: 'conceito3', required: true, countsForIndex: false, options: [] },
      { id: 'q4', label: '4) Satisfação geral com o produto', type: 'conceito3', required: true, countsForIndex: true, options: [] },
      { id: 'q5', label: '5) Sugestões, críticas ou comentários (opcional)', type: 'texto', required: false, countsForIndex: false, options: [] }
    ]
  };
  let _pesqBuilderDraftQuestionsV53 = null;
  const _apexInstancesV53 = new Map();
  let _apexUidSeq = 0;
  let _parallaxBound = false;
  let _parallaxRaf = 0;
  let _encAlertDismissedKey = '';
  let _iaParecerAtual = null;

  function esc(s) {
    if (typeof global.escapeHtml === 'function') return global.escapeHtml(s);
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
  }
  function toast(msg) {
    if (typeof global.mostrarToast === 'function') global.mostrarToast(msg);
  }
  function getSecData() {
    if (typeof sectionData !== 'undefined' && sectionData) return sectionData;
    return global.sectionData || null;
  }
  function getAuthSessV55() {
    if (typeof smmAuthSession !== 'undefined' && smmAuthSession) return smmAuthSession;
    return global.smmAuthSession || null;
  }
  function getCloudCfgV55() {
    if (typeof cloudSyncCfg !== 'undefined' && cloudSyncCfg) return cloudSyncCfg;
    return global.cloudSyncCfg || null;
  }
  function isSubMouraSeedLoadedV55() {
    if (typeof SMM_SUBMOURA_TX_SEED !== 'undefined' && SMM_SUBMOURA_TX_SEED) return true;
    return Boolean(global.SMM_SUBMOURA_TX_SEED);
  }

  // --------------------------------------------------------------------------
  // 1. TRIMESTRES E MESES SGQ SEM FUTUROS PREMATUROS
  // --------------------------------------------------------------------------

  /** Calcula ciclo SGQ atual (Dezembro inicia 1º TRI do ciclo ano+1) e trimestre corrente (1..4). */
  function obterCicloETriAtualSGQV53(nowInput) {
    const d = (nowInput && typeof nowInput.getFullYear === 'function' && typeof nowInput.getTime === 'function' && !isNaN(nowInput.getTime()))
      ? nowInput
      : new Date(nowInput || Date.now());
    const ano = d.getFullYear();
    const mes = d.getMonth() + 1;
    const cicloAtual = mes === 12 ? ano + 1 : ano;
    const triAtualNum = (mes === 12 || mes === 1 || mes === 2) ? 1
      : (mes >= 3 && mes <= 5) ? 2
        : (mes >= 6 && mes <= 8) ? 3 : 4;
    const ymAtual = `${ano}-${String(mes).padStart(2, '0')}`;
    return { cicloAtual, triAtualNum, ano, mes, ymAtual };
  }

  function triLabelToNum(tri) {
    const idx = TRI_LABELS.indexOf(String(tri || '').trim());
    return idx >= 0 ? idx + 1 : 0;
  }

  /** Retorna apenas os trimestres já iniciados para o ciclo informado (mais extras que já possuam dados). */
  function obterTrimestresDisponiveisCicloSGQV53(cicloAno, extrasComDados = [], nowInput = null) {
    const raw = String(cicloAno || '').trim().toUpperCase();
    if (!raw || raw === 'ALL' || !/^\d{4}$/.test(raw)) {
      return [...TRI_LABELS];
    }
    const yr = Number(raw);
    const { cicloAtual, triAtualNum } = obterCicloETriAtualSGQV53(nowInput);
    const extrasSet = new Set(Array.isArray(extrasComDados) ? extrasComDados.filter(Boolean) : []);
    if (yr < cicloAtual) return [...TRI_LABELS];
    return TRI_LABELS.filter((lbl, idx) => {
      const n = idx + 1;
      if (yr === cicloAtual && n <= triAtualNum) return true;
      return extrasSet.has(lbl);
    });
  }

  /** Retorna meses do ciclo já iniciados (ou presentes em extrasMeses), opcionalmente filtrados por trimestre. */
  function obterMesesDisponiveisCicloSGQV53(cicloAno, triFiltro = 'ALL', extrasMeses = [], nowInput = null) {
    const raw = String(cicloAno || '').trim().toUpperCase();
    const { cicloAtual, ymAtual } = obterCicloETriAtualSGQV53(nowInput);
    const extrasSet = new Set((Array.isArray(extrasMeses) ? extrasMeses : []).map(m => String(m).slice(-2)));
    const trisPermitidos = new Set(obterTrimestresDisponiveisCicloSGQV53(cicloAno, [], nowInput));

    return MESES_CICLO_INFO.filter(item => {
      if (triFiltro && triFiltro !== 'ALL' && item.tri !== triFiltro) return false;
      if (!raw || raw === 'ALL' || !/^\d{4}$/.test(raw)) return true;
      const yr = Number(raw);
      if (yr < cicloAtual) return true;
      if (yr > cicloAtual) return extrasSet.has(item.mm);
      if (!trisPermitidos.has(item.tri)) return extrasSet.has(item.mm);
      const realYr = item.mm === '12' ? yr - 1 : yr;
      const ymItem = `${realYr}-${item.mm}`;
      return ymItem <= ymAtual || extrasSet.has(item.mm);
    });
  }

  function sincronizarSelectTrimestresSGQV53(selectEl, cicloAno, extrasComDados = [], labelTodos = 'Todos trimestres', nowInput = null) {
    if (!selectEl) return 'ALL';
    const prev = selectEl.value || 'ALL';
    const avail = obterTrimestresDisponiveisCicloSGQV53(cicloAno, extrasComDados, nowInput);
    selectEl.innerHTML = `<option value="ALL">${esc(labelTodos)}</option>`
      + avail.map(t => `<option value="${esc(t)}">${esc(TRI_FULL_DESC[t] || t)}</option>`).join('');
    selectEl.value = (prev === 'ALL' || avail.includes(prev)) ? prev : 'ALL';
    return selectEl.value;
  }

  function sincronizarSelectMesesSGQV53(selectEl, cicloAno, triFiltro = 'ALL', extrasMeses = [], nowInput = null) {
    if (!selectEl) return 'ALL';
    const prev = selectEl.value || 'ALL';
    const avail = obterMesesDisponiveisCicloSGQV53(cicloAno, triFiltro, extrasMeses, nowInput);
    selectEl.innerHTML = `<option value="ALL">Todos meses</option>`
      + avail.map(m => `<option value="${m.mm}">${esc(m.label)}</option>`).join('');
    selectEl.value = (prev === 'ALL' || avail.some(m => m.mm === prev)) ? prev : 'ALL';
    return selectEl.value;
  }

  // --------------------------------------------------------------------------
  // 2. MOTOR APEXCHARTS ANIMADO + PARALAXE SGQ
  // --------------------------------------------------------------------------

  // --------------------------------------------------------------------------
  // 2. MOTOR VETORIAL 3D REAL NATIVO + HIDRATAÇÃO LAZY (IntersectionObserver)
  // --------------------------------------------------------------------------

  let _c3dUidSeqV65 = 0;
  let _c3dObserverV65 = null;
  let _c3dQueueV65 = [];
  let _c3dQueueScheduledV65 = false;
  let _c3dTooltipBoundV65 = false;

  function _shadeHexV65(hex, delta) {
    let h = String(hex || '').trim().replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) h = '0284c7';
    const r = Math.max(0, Math.min(255, parseInt(h.slice(0, 2), 16) + delta));
    const g = Math.max(0, Math.min(255, parseInt(h.slice(2, 4), 16) + delta));
    const b = Math.max(0, Math.min(255, parseInt(h.slice(4, 6), 16) + delta));
    return `#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`;
  }

  function _fmtChartValV65(v, isPct) {
    if (v == null || isNaN(v)) return '—';
    const n = Number(v);
    if (isPct) return `${(n % 1 === 0 ? n.toFixed(0) : n.toFixed(1)).replace('.', ',')}%`;
    return String(Math.round(n));
  }

  function _garantirTooltipChart3dV65() {
    if (typeof document === 'undefined' || !document.body) return null;
    let tip = document.getElementById('smmChart3dTooltipV65');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'smmChart3dTooltipV65';
      tip.className = 'smm-c3d-tooltip';
      tip.setAttribute('aria-hidden', 'true');
      document.body.appendChild(tip);
    }
    if (!_c3dTooltipBoundV65) {
      _c3dTooltipBoundV65 = true;
      const moveTip = (ev) => {
        const el = document.getElementById('smmChart3dTooltipV65');
        if (!el || !el.classList.contains('is-visible')) return;
        const pad = 14;
        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 720;
        const rect = el.getBoundingClientRect();
        const x = Math.min(vw - rect.width - 10, Math.max(8, ev.clientX + pad));
        const y = (ev.clientY - rect.height - 12 > 8) ? (ev.clientY - rect.height - 12) : Math.min(vh - rect.height - 8, ev.clientY + 18);
        el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
      };
      document.addEventListener('pointerover', (ev) => {
        const piece = ev.target?.closest?.('.smm-c3d-piece');
        const el = document.getElementById('smmChart3dTooltipV65');
        if (!piece || !el) {
          if (el && !ev.target?.closest?.('.smm-c3d-piece')) el.classList.remove('is-visible');
          return;
        }
        const title = piece.getAttribute('data-c3d-title') || '';
        const ser = piece.getAttribute('data-c3d-series') || '';
        const val = piece.getAttribute('data-c3d-val') || '';
        const col = piece.getAttribute('data-c3d-color') || '#38bdf8';
        const extra = piece.getAttribute('data-c3d-extra') || '';
        el.innerHTML = `<div class="smm-c3d-tt-head">${esc(title)}</div>
          <div class="smm-c3d-tt-row"><span class="smm-c3d-tt-dot" style="background:${esc(col)};"></span><span>${esc(ser)}</span><strong>${esc(val)}</strong></div>
          ${extra ? `<div class="smm-c3d-tt-extra">${esc(extra)}</div>` : ''}`;
        el.classList.add('is-visible');
        moveTip(ev);
      }, { passive: true });
      document.addEventListener('pointermove', moveTip, { passive: true });
      document.addEventListener('pointerout', (ev) => {
        const piece = ev.target?.closest?.('.smm-c3d-piece');
        if (!piece) return;
        const toPiece = ev.relatedTarget?.closest?.('.smm-c3d-piece');
        if (!toPiece) {
          document.getElementById('smmChart3dTooltipV65')?.classList.remove('is-visible');
        }
      }, { passive: true });
    }
    return tip;
  }

  function _renderMetaLine3dV65(metaY, my, padL, W, padR) {
    if (metaY == null || isNaN(metaY)) return '';
    const pillW = 70;
    const pillH = 20;
    const px = Math.min(W - pillW / 2 - 4, W - padR + pillW / 2 + 4);
    const txt = `Meta ${String(metaY).replace('.', ',')}%`;
    return `<g class="smm-c3d-meta-line">
      <line x1="${padL}" y1="${(my + 2).toFixed(1)}" x2="${W - padR}" y2="${(my + 2).toFixed(1)}" stroke="rgba(180,83,9,0.20)" stroke-width="3.2"/>
      <line x1="${padL}" y1="${my.toFixed(1)}" x2="${W - padR}" y2="${my.toFixed(1)}" stroke="#d97706" stroke-width="2.2" stroke-dasharray="6,4"/>
      <g transform="translate(${px.toFixed(1)}, ${my.toFixed(1)})">
        <rect x="${(-pillW / 2).toFixed(1)}" y="${(-pillH / 2).toFixed(1)}" width="${pillW}" height="${pillH}" rx="5" fill="#fffbeb" stroke="#d97706" stroke-width="1.3"/>
        <text x="0" y="3.8" text-anchor="middle" font-size="10.2" font-weight="800" fill="#b45309">${esc(txt)}</text>
      </g>
    </g>`;
  }

  function _renderPie3dSvgV65(spec, uid) {
    const slices = Array.isArray(spec.slices) ? spec.slices : [];
    const total = slices.reduce((a, s) => a + (Number(s.value) || 0), 0);
    if (total <= 0) return '';
    const W = 440;
    const H = Math.max(210, Number(spec.height) || 215, 36 + slices.length * 36 + 18);
    const cx = 128;
    const cy = Math.round(H * 0.46);
    const rx = 88;
    const ry = 52;
    const rInX = Math.round(rx * 0.46);
    const rInY = Math.round(ry * 0.46);
    const depth = 20;

    let defs = `<defs>
      <radialGradient id="${uid}_gloss" cx="34%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34"/>
        <stop offset="60%" stop-color="#ffffff" stop-opacity="0.04"/>
        <stop offset="100%" stop-color="#0f172a" stop-opacity="0.16"/>
      </radialGradient>`;
    slices.forEach((s, si) => {
      const base = s.color || '#0284c7';
      defs += `<linearGradient id="${uid}_top${si}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${_shadeHexV65(base, 26)}"/>
        <stop offset="58%" stop-color="${base}"/>
        <stop offset="100%" stop-color="${_shadeHexV65(base, -18)}"/>
      </linearGradient>
      <linearGradient id="${uid}_side${si}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${_shadeHexV65(base, -30)}"/>
        <stop offset="100%" stop-color="${_shadeHexV65(base, -62)}"/>
      </linearGradient>`;
    });
    defs += '</defs>';

    const nonZero = [];
    let angCursor = -Math.PI / 2;
    slices.forEach((s, si) => {
      const v = Number(s.value) || 0;
      if (v <= 0) return;
      const dAng = (v / total) * Math.PI * 2;
      nonZero.push({ ...s, idx: si, v, a0: angCursor, a1: angCursor + dAng, frac: v / total });
      angCursor += dAng;
    });

    const _arcIntervals = (a0, a1, predFn) => {
      const cuts = [a0];
      const baseK = Math.floor(a0 / Math.PI) - 1;
      for (let k = baseK; k <= Math.ceil(a1 / Math.PI) + 1; k++) {
        const c = k * Math.PI;
        if (c > a0 + 1e-6 && c < a1 - 1e-6) cuts.push(c);
      }
      cuts.push(a1);
      const out = [];
      for (let i = 0; i < cuts.length - 1; i++) {
        const mid = (cuts[i] + cuts[i + 1]) / 2;
        if (predFn(mid)) out.push([cuts[i], cuts[i + 1]]);
      }
      return out;
    };

    const _ptOuter = (a, dy = 0) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a) + dy];
    const _ptInner = (a, dy = 0) => [cx + rInX * Math.cos(a), cy + rInY * Math.sin(a) + dy];

    let body = `<ellipse cx="${cx}" cy="${(cy + depth + 6).toFixed(1)}" rx="${(rx + 6).toFixed(1)}" ry="${(ry + 4).toFixed(1)}" fill="rgba(15,23,42,0.16)"/>`;

    // 1) Parede interna do furo central (arcos na metade superior sin(a) < 0)
    nonZero.forEach(sl => {
      _arcIntervals(sl.a0, sl.a1, (m) => Math.sin(m) < 0).forEach(([s0, s1]) => {
        const [x0, y0] = _ptInner(s0, 0);
        const [x1, y1] = _ptInner(s1, 0);
        const [xb0, yb0] = _ptInner(s0, depth);
        const [xb1, yb1] = _ptInner(s1, depth);
        const lg = (s1 - s0) > Math.PI ? 1 : 0;
        const d = `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${rInX} ${rInY} 0 ${lg} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} L ${xb1.toFixed(2)} ${yb1.toFixed(2)} A ${rInX} ${rInY} 0 ${lg} 0 ${xb0.toFixed(2)} ${yb0.toFixed(2)} Z`;
        body += `<path d="${d}" fill="url(#${uid}_side${sl.idx})" stroke="${_shadeHexV65(sl.color, -68)}" stroke-width="0.6"/>`;
      });
    });

    // 2) Parede externa frontal 3D (arcos onde sin(a) > 0)
    nonZero.forEach(sl => {
      _arcIntervals(sl.a0, sl.a1, (m) => Math.sin(m) >= 0).forEach(([s0, s1]) => {
        const [x0, y0] = _ptOuter(s0, 0);
        const [x1, y1] = _ptOuter(s1, 0);
        const [xb0, yb0] = _ptOuter(s0, depth);
        const [xb1, yb1] = _ptOuter(s1, depth);
        const lg = (s1 - s0) > Math.PI ? 1 : 0;
        const d = `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${rx} ${ry} 0 ${lg} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} L ${xb1.toFixed(2)} ${yb1.toFixed(2)} A ${rx} ${ry} 0 ${lg} 0 ${xb0.toFixed(2)} ${yb0.toFixed(2)} Z`;
        const pctTxt = `${(sl.frac * 100).toFixed(1).replace('.', ',')}%`;
        body += `<path class="smm-c3d-piece" data-c3d-title="${esc(spec.title || '')}" data-c3d-series="${esc(sl.name)}" data-c3d-val="${sl.v} (${pctTxt})" data-c3d-color="${esc(sl.color)}" d="${d}" fill="url(#${uid}_side${sl.idx})" stroke="${_shadeHexV65(sl.color, -68)}" stroke-width="0.7"/>`;
      });
    });

    // 3) Face superior 3D das fatias + rótulos
    let labels = '';
    nonZero.forEach(sl => {
      const pctTxt = `${(sl.frac * 100).toFixed(1).replace('.', ',')}%`;
      let d = '';
      if (nonZero.length === 1) {
        d = `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z M ${cx - rInX} ${cy} A ${rInX} ${rInY} 0 1 1 ${cx + rInX} ${cy} A ${rInX} ${rInY} 0 1 1 ${cx - rInX} ${cy} Z`;
      } else {
        const [ox0, oy0] = _ptOuter(sl.a0, 0);
        const [ox1, oy1] = _ptOuter(sl.a1, 0);
        const [ix0, iy0] = _ptInner(sl.a0, 0);
        const [ix1, iy1] = _ptInner(sl.a1, 0);
        const lg = (sl.a1 - sl.a0) > Math.PI ? 1 : 0;
        d = `M ${ox0.toFixed(2)} ${oy0.toFixed(2)} A ${rx} ${ry} 0 ${lg} 1 ${ox1.toFixed(2)} ${oy1.toFixed(2)} L ${ix1.toFixed(2)} ${iy1.toFixed(2)} A ${rInX} ${rInY} 0 ${lg} 0 ${ix0.toFixed(2)} ${iy0.toFixed(2)} Z`;
      }
      body += `<path class="smm-c3d-piece" data-c3d-title="${esc(spec.title || '')}" data-c3d-series="${esc(sl.name)}" data-c3d-val="${sl.v} (${pctTxt})" data-c3d-color="${esc(sl.color)}" d="${d}" fill="url(#${uid}_top${sl.idx})" stroke="#ffffff" stroke-width="1.4"/>`;
      if (sl.frac >= 0.06) {
        const mid = (sl.a0 + sl.a1) / 2;
        const tx = cx + ((rx + rInX) / 2) * Math.cos(mid);
        const ty = cy + ((ry + rInY) / 2) * Math.sin(mid) + 3.5;
        const fg = String(sl.color || '').toUpperCase() === '#FFD320' ? '#0f172a' : '#ffffff';
        labels += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-size="10.4" font-weight="800" fill="${fg}" pointer-events="none">${pctTxt}</text>`;
      }
    });

    // Brilho especular + Miolo TOTAL
    body += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${uid}_gloss)" pointer-events="none"/>`;
    body += `<ellipse cx="${cx}" cy="${cy}" rx="${rInX}" ry="${rInY}" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.4"/>`;
    body += `<text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="8.6" font-weight="800" fill="#64748b">TOTAL</text>`;
    body += `<text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="14" font-weight="900" fill="#0f172a">${total}</text>`;
    body += labels;

    // Legenda estilizada à direita
    slices.forEach((s, idx) => {
      const ly = 34 + idx * 36;
      const val = Number(s.value) || 0;
      const pct = total > 0 ? ((val / total) * 100).toFixed(1).replace('.', ',') + '%' : '0,0%';
      body += `<rect x="244" y="${ly - 10}" width="13" height="13" rx="3" fill="${esc(s.color || '#0284c7')}" stroke="${_shadeHexV65(s.color, -25)}" stroke-width="0.7"/>`;
      body += `<text x="263" y="${ly + 1}" font-size="11.2" font-weight="800" fill="#0f172a">${esc(s.name)}</text>`;
      body += `<text x="263" y="${ly + 14}" font-size="10" font-weight="600" fill="#475569">${val} (${pct})</text>`;
    });

    return `<div class="smm-c3d-svg-box"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(spec.title || 'Gráfico 3D')}">${defs}${body}</svg></div>`;
  }

  function renderizarGrafico3dInterativoV65(spec, uidInput = '') {
    if (!spec || typeof spec !== 'object') return '';
    const uid = uidInput || ('c3d_' + (++_c3dUidSeqV65));
    if (spec.kind === 'pie') {
      return _renderPie3dSvgV65(spec, uid);
    }

    const cats = Array.isArray(spec.categories) ? spec.categories : [];
    const series = Array.isArray(spec.series) ? spec.series : [];
    const isPct = Boolean(spec.isPercent);
    const metaY = spec.metaLine != null && !isNaN(Number(spec.metaLine)) ? Number(spec.metaLine) : null;
    const full = Boolean(spec.full);
    const W = full ? 1040 : 620;
    const H = Math.max(210, Number(spec.height) || 268);

    const legendHtml = series.length
      ? `<div class="smm-c3d-legend">${series.map(s => `<span class="smm-c3d-leg-item"><span class="smm-c3d-leg-swatch" style="background:linear-gradient(135deg,${esc(_shadeHexV65(s.color, 22))},${esc(_shadeHexV65(s.color, -18))});"></span>${esc(s.name)}</span>`).join('')}${metaY != null ? `<span class="smm-c3d-leg-item"><span class="smm-c3d-leg-line"></span>Meta ≥ ${String(metaY).replace('.', ',')}%</span>` : ''}</div>`
      : '';

    let defs = `<defs>
      <linearGradient id="${uid}_wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f8fafc"/>
        <stop offset="100%" stop-color="#ffffff"/>
      </linearGradient>
      <linearGradient id="${uid}_floor" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e2e8f0"/>
        <stop offset="100%" stop-color="#cbd5e1"/>
      </linearGradient>`;

    series.forEach((s, si) => {
      const col = s.color || '#0284c7';
      defs += `<linearGradient id="${uid}_f${si}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${_shadeHexV65(col, 24)}"/>
        <stop offset="52%" stop-color="${col}"/>
        <stop offset="100%" stop-color="${_shadeHexV65(col, -20)}"/>
      </linearGradient>
      <linearGradient id="${uid}_fh${si}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${_shadeHexV65(col, 28)}"/>
        <stop offset="55%" stop-color="${col}"/>
        <stop offset="100%" stop-color="${_shadeHexV65(col, -22)}"/>
      </linearGradient>
      <linearGradient id="${uid}_area${si}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${col}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${col}" stop-opacity="0.02"/>
      </linearGradient>
      <radialGradient id="${uid}_dot${si}" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="32%" stop-color="${_shadeHexV65(col, 22)}"/>
        <stop offset="100%" stop-color="${_shadeHexV65(col, -36)}"/>
      </radialGradient>`;
    });
    defs += '</defs>';

    // HORIZONTAL BAR 3D
    if (spec.kind === 'horizontalBar') {
      const rowH = 36;
      const padL = 158;
      const padR = 64;
      const padT = 22;
      const padB = 30;
      const hBox = Math.max(210, padT + padB + cats.length * rowH);
      const plotW = W - padL - padR;
      const allV = series.flatMap(s => (s.values || []).map(v => Number(v) || 0));
      const yMax = spec.maxVal != null ? Number(spec.maxVal) : (isPct ? 100 : Math.max(1, ...allV) * 1.15);
      const xToPx = v => padL + (Math.max(0, Math.min(yMax, v)) / (yMax || 1)) * plotW;

      let grid = `<rect x="${padL}" y="${padT}" width="${plotW}" height="${hBox - padT - padB}" rx="4" fill="url(#${uid}_wall)" stroke="#e2e8f0" stroke-width="1"/>`;
      for (let i = 0; i <= 4; i++) {
        const val = (yMax * i) / 4;
        const x = xToPx(val);
        grid += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${hBox - padB}" stroke="#cbd5e1" stroke-dasharray="${i === 0 ? '' : '3,3'}"/>`;
        grid += `<text x="${x.toFixed(1)}" y="${hBox - padB + 16}" text-anchor="middle" font-size="10.2" font-weight="600" fill="#334155">${isPct ? Math.round(val) + '%' : Math.round(val)}</text>`;
      }

      const nSer = Math.max(1, series.length);
      const barH = Math.max(10, (rowH - 12) / nSer - 2);
      const dx = 7;
      const dy = 4.5;
      let rows = '';
      cats.forEach((cat, ci) => {
        const yGrp = padT + ci * rowH + 6;
        const shortCat = String(cat).length > 23 ? String(cat).slice(0, 22) + '…' : String(cat);
        rows += `<text x="${padL - 9}" y="${(yGrp + (rowH - 12) / 2 + 4).toFixed(1)}" text-anchor="end" font-size="10.6" font-weight="700" fill="#0f172a">${esc(shortCat)}</text>`;
        rows += `<rect x="${padL}" y="${yGrp.toFixed(1)}" width="${plotW}" height="${(rowH - 12).toFixed(1)}" rx="3" fill="rgba(226,232,240,0.28)"/>`;
        series.forEach((ser, si) => {
          const v = Number(ser.values?.[ci]) || 0;
          const bw = Math.max(0, xToPx(v) - padL);
          const y = yGrp + si * (barH + 2);
          const lbl = _fmtChartValV65(v, isPct);
          if (bw > 0.6) {
            rows += `<g class="smm-c3d-piece" data-c3d-title="${esc(cat)}" data-c3d-series="${esc(ser.name)}" data-c3d-val="${esc(lbl)}" data-c3d-color="${esc(ser.color || '#0284c7')}">
              <polygon points="${padL},${(y + barH + 1).toFixed(1)} ${(padL + bw + dx + 1).toFixed(1)},${(y + barH + 1).toFixed(1)} ${(padL + bw + dx + 2).toFixed(1)},${(y + barH + 3.5).toFixed(1)} ${(padL + 2).toFixed(1)},${(y + barH + 3.5).toFixed(1)}" fill="rgba(15,23,42,0.12)"/>
              <polygon points="${padL},${y.toFixed(1)} ${(padL + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(padL + bw + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(padL + bw).toFixed(1)},${y.toFixed(1)}" fill="${_shadeHexV65(ser.color, 44)}"/>
              <polygon points="${(padL + bw).toFixed(1)},${y.toFixed(1)} ${(padL + bw + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(padL + bw + dx).toFixed(1)},${(y + barH - dy).toFixed(1)} ${(padL + bw).toFixed(1)},${(y + barH).toFixed(1)}" fill="${_shadeHexV65(ser.color, -44)}"/>
              <rect x="${padL}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${barH.toFixed(1)}" rx="1.5" fill="url(#${uid}_fh${si})"/>
              <line x1="${(padL + 0.8).toFixed(1)}" y1="${(y + 0.8).toFixed(1)}" x2="${(padL + bw - 0.8).toFixed(1)}" y2="${(y + 0.8).toFixed(1)}" stroke="rgba(255,255,255,0.58)" stroke-width="1"/>
            </g>`;
          }
          rows += `<text x="${(padL + bw + (bw > 0.6 ? dx : 0) + 6).toFixed(1)}" y="${(y + barH / 2 + 3.8).toFixed(1)}" font-size="10.2" font-weight="700" fill="#0f172a">${esc(lbl)}</text>`;
        });
      });

      return `<div class="smm-c3d-svg-box"><svg viewBox="0 0 ${W} ${hBox}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(spec.title || 'Gráfico 3D')}">${defs}${grid}${rows}<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${hBox - padB}" stroke="#64748b" stroke-width="1.3"/></svg></div>${legendHtml}`;
    }

    // EIXO COMUM PARA COLUNAS AGRUPADAS, EMPILHADAS & LINHA 3D
    const nSer = Math.max(1, series.length);
    const padL = 54;
    const padR = metaY != null ? 80 : 28;
    const padT = nSer >= 3 ? 38 : 32;
    const hasLongCat = cats.some(c => String(c).length > 9);
    const padB = hasLongCat ? 64 : 44;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    let yMin = spec.minVal != null ? Number(spec.minVal) : 0;
    let yMax = spec.maxVal != null ? Number(spec.maxVal) : 100;
    if (spec.kind === 'stackedBar') {
      const totals = cats.map((_, ci) => series.reduce((a, s) => a + (Number(s.values?.[ci]) || 0), 0));
      yMax = spec.maxVal != null ? Number(spec.maxVal) : (isPct ? 100 : Math.max(4, Math.ceil(Math.max(...totals, 1) * 1.18)));
    } else if (spec.kind === 'groupedBar') {
      const allVals = series.flatMap(s => (s.values || []).map(v => (v == null || isNaN(v)) ? 0 : Number(v)));
      yMax = spec.maxVal != null ? Number(spec.maxVal) : (isPct ? 100 : Math.max(4, Math.ceil(Math.max(...allVals, 1) * 1.18)));
    } else if (spec.kind === 'line') {
      yMin = spec.minVal != null ? Number(spec.minVal) : 0;
      yMax = spec.maxVal != null ? Number(spec.maxVal) : 100;
    }
    const span = (yMax - yMin) || 1;
    const yToPx = v => padT + plotH - ((Math.max(yMin, Math.min(yMax, Number(v))) - yMin) / span) * plotH;

    const dxWall = 8;
    const dyWall = 5.5;
    let stage = `<polygon points="${padL},${padT} ${(padL + dxWall).toFixed(1)},${(padT - dyWall).toFixed(1)} ${(W - padR + dxWall).toFixed(1)},${(padT - dyWall).toFixed(1)} ${(W - padR + dxWall).toFixed(1)},${(padT + plotH - dyWall).toFixed(1)} ${W - padR},${padT + plotH} ${padL},${padT + plotH}" fill="url(#${uid}_wall)" stroke="#e2e8f0" stroke-width="1"/>`;
    stage += `<polygon points="${padL},${(padT + plotH).toFixed(1)} ${(padL + dxWall).toFixed(1)},${(padT + plotH - dyWall).toFixed(1)} ${(W - padR + dxWall).toFixed(1)},${(padT + plotH - dyWall).toFixed(1)} ${W - padR},${(padT + plotH).toFixed(1)}" fill="url(#${uid}_floor)" opacity="0.72"/>`;

    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const val = yMin + (span * i) / ticks;
      const y = yToPx(val);
      stage += `<line x1="${(padL + dxWall).toFixed(1)}" y1="${(y - dyWall).toFixed(1)}" x2="${(W - padR + dxWall).toFixed(1)}" y2="${(y - dyWall).toFixed(1)}" stroke="#cbd5e1" stroke-width="0.9" stroke-dasharray="${i === 0 ? '' : '3,3'}"/>`;
      stage += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${(padL + dxWall).toFixed(1)}" y2="${(y - dyWall).toFixed(1)}" stroke="#cbd5e1" stroke-width="0.9"/>`;
      stage += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.6" font-weight="600" fill="#334155">${isPct ? Math.round(val) + '%' : Math.round(val)}</text>`;
    }

    let content = '';
    let xLabels = '';
    const nCat = Math.max(1, cats.length);

    if (spec.kind === 'line') {
      const xAt = i => nCat === 1 ? padL + plotW / 2 : padL + (i * plotW) / (nCat - 1);
      series.forEach((ser, si) => {
        const pts = [];
        (ser.values || []).forEach((rawV, ci) => {
          if (rawV == null || isNaN(rawV)) return;
          pts.push({ x: xAt(ci), y: yToPx(Number(rawV)), val: Number(rawV), cat: cats[ci] });
        });
        if (pts.length > 1) {
          let pathD = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[Math.max(0, i - 1)];
            const p1 = pts[i];
            const p2 = pts[i + 1];
            const p3 = pts[Math.min(pts.length - 1, i + 2)];
            const cp1x = p1.x + (p2.x - p0.x) / 6;
            const cp1y = Math.max(padT, Math.min(padT + plotH, p1.y + (p2.y - p0.y) / 6));
            const cp2x = p2.x - (p3.x - p1.x) / 6;
            const cp2y = Math.max(padT, Math.min(padT + plotH, p2.y - (p3.y - p1.y) / 6));
            pathD += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
          }
          const areaD = `${pathD} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
          content += `<path d="${areaD}" fill="url(#${uid}_area${si})"/>`;
          content += `<path d="${pathD}" transform="translate(3,3.5)" fill="none" stroke="${_shadeHexV65(ser.color, -48)}" stroke-opacity="0.48" stroke-width="4" stroke-linecap="round"/>`;
          content += `<path d="${pathD}" fill="none" stroke="${esc(ser.color || '#0284c7')}" stroke-width="3.2" stroke-linecap="round"/>`;
        }
        pts.forEach(p => {
          const dyLbl = si % 2 === 0 ? -11 : 17;
          const lbl = _fmtChartValV65(p.val, isPct);
          content += `<g class="smm-c3d-piece" data-c3d-title="${esc(p.cat)}" data-c3d-series="${esc(ser.name)}" data-c3d-val="${esc(lbl)}" data-c3d-color="${esc(ser.color || '#0284c7')}">
            <circle cx="${(p.x + 1.5).toFixed(1)}" cy="${(p.y + 2.5).toFixed(1)}" r="5.6" fill="rgba(15,23,42,0.20)"/>
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5.6" fill="url(#${uid}_dot${si})" stroke="#ffffff" stroke-width="1.5"/>
          </g>`;
          content += `<text x="${p.x.toFixed(1)}" y="${(p.y + dyLbl).toFixed(1)}" text-anchor="middle" font-size="10.2" font-weight="800" fill="${_shadeHexV65(ser.color, -18)}" paint-order="stroke" stroke="#ffffff" stroke-width="2.6">${esc(lbl)}</text>`;
        });
      });
      xLabels = cats.map((c, i) => `<text x="${xAt(i).toFixed(1)}" y="${padT + plotH + 19}" text-anchor="middle" font-size="11" font-weight="700" fill="#1e293b">${esc(c)}</text>`).join('');
    } else if (spec.kind === 'stackedBar') {
      const grpW = plotW / nCat;
      const barW = Math.max(16, Math.min(62, grpW * 0.52));
      const dx = Math.min(10, Math.max(4.5, barW * 0.19));
      const dy = Math.min(7, dx * 0.72);
      cats.forEach((cat, ci) => {
        const x = padL + ci * grpW + (grpW - barW) / 2;
        const baseY = padT + plotH;
        let acc = 0;
        let lastColor = null;
        let lastYTop = baseY;
        let segLabels = '';
        const hasAny = series.some(s => (Number(s.values?.[ci]) || 0) > 0);
        if (hasAny) {
          content += `<polygon points="${(x + 2).toFixed(1)},${baseY.toFixed(1)} ${(x + barW + dx + 3).toFixed(1)},${(baseY - dy).toFixed(1)} ${(x + barW + dx + 5).toFixed(1)},${(baseY + 2.5).toFixed(1)} ${(x + 3).toFixed(1)},${(baseY + 2.5).toFixed(1)}" fill="rgba(15,23,42,0.16)"/>`;
        }
        series.forEach((ser, si) => {
          const v = Number(ser.values?.[ci]) || 0;
          if (v <= 0) return;
          const yTop = yToPx(acc + v);
          const yBot = yToPx(acc);
          const bh = Math.max(1.5, yBot - yTop);
          const valLbl = _fmtChartValV65(v, isPct);
          content += `<g class="smm-c3d-piece" data-c3d-title="${esc(cat)}" data-c3d-series="${esc(ser.name)}" data-c3d-val="${esc(valLbl)}" data-c3d-color="${esc(ser.color || '#0284c7')}">
            <polygon points="${(x + barW).toFixed(1)},${yTop.toFixed(1)} ${(x + barW + dx).toFixed(1)},${(yTop - dy).toFixed(1)} ${(x + barW + dx).toFixed(1)},${(yBot - dy).toFixed(1)} ${(x + barW).toFixed(1)},${yBot.toFixed(1)}" fill="${_shadeHexV65(ser.color, -44)}"/>
            <rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" fill="url(#${uid}_f${si})"/>
          </g>`;
          if (bh >= 14) {
            segLabels += `<text x="${(x + barW / 2).toFixed(1)}" y="${(yTop + bh / 2 + 4).toFixed(1)}" text-anchor="middle" font-size="10.4" font-weight="800" fill="#ffffff" pointer-events="none">${esc(valLbl)}</text>`;
          } else if (bh >= 8.5) {
            segLabels += `<text x="${(x + barW / 2).toFixed(1)}" y="${(yTop + bh / 2 + 3.2).toFixed(1)}" text-anchor="middle" font-size="8.8" font-weight="800" fill="#ffffff" pointer-events="none">${esc(valLbl)}</text>`;
          }
          lastColor = ser.color;
          lastYTop = yTop;
          acc += v;
        });
        if (acc > 0 && lastColor) {
          content += `<polygon points="${x.toFixed(1)},${lastYTop.toFixed(1)} ${(x + dx).toFixed(1)},${(lastYTop - dy).toFixed(1)} ${(x + barW + dx).toFixed(1)},${(lastYTop - dy).toFixed(1)} ${(x + barW).toFixed(1)},${lastYTop.toFixed(1)}" fill="${_shadeHexV65(lastColor, 46)}" pointer-events="none"/>`;
          content += `<line x1="${(x + 0.8).toFixed(1)}" y1="${(lastYTop + 0.8).toFixed(1)}" x2="${(x + barW - 0.8).toFixed(1)}" y2="${(lastYTop + 0.8).toFixed(1)}" stroke="rgba(255,255,255,0.62)" stroke-width="1.1" pointer-events="none"/>`;
          if (!isPct) {
            content += `<text x="${(x + barW / 2 + dx * 0.35).toFixed(1)}" y="${Math.max(13, lastYTop - dy - 5).toFixed(1)}" text-anchor="middle" font-size="11.2" font-weight="800" fill="#0f172a" paint-order="stroke" stroke="#ffffff" stroke-width="2.4">${Math.round(acc)}</text>`;
          }
        }
        content += segLabels;
        const cx = padL + ci * grpW + grpW / 2;
        const shortCat = String(cat).length > 17 ? String(cat).slice(0, 16) + '…' : String(cat);
        if (String(cat).length > 9 && nCat >= 6) {
          xLabels += `<text x="${cx.toFixed(1)}" y="${padT + plotH + 14}" text-anchor="end" font-size="10.2" font-weight="700" fill="#1e293b" transform="rotate(-24 ${cx.toFixed(1)} ${padT + plotH + 14})">${esc(shortCat)}</text>`;
        } else {
          xLabels += `<text x="${cx.toFixed(1)}" y="${padT + plotH + 18}" text-anchor="middle" font-size="10.8" font-weight="700" fill="#1e293b">${esc(shortCat)}</text>`;
        }
      });
    } else {
      // groupedBar 3D
      const grpW = plotW / nCat;
      const barPad = grpW * 0.14;
      const innerW = Math.max(6, grpW - barPad);
      const stepW = innerW / nSer;
      const gap = nSer > 1 ? Math.min(11, Math.max(3, stepW * 0.18)) : 0;
      const barW = Math.max(4, Math.min(62, stepW - gap));
      const dx = nSer > 1 ? Math.min(9, Math.max(2.6, gap * 0.85)) : Math.min(11, Math.max(4, barW * 0.22));
      const dy = Math.min(7, Math.max(2, dx * 0.72));
      const barValFontSize = barW < 18 ? 7.8 : (barW < 25 ? 8.8 : (barW < 34 ? 9.6 : (barW < 44 ? 10.4 : 11.4)));

      cats.forEach((cat, ci) => {
        const xGrp = padL + ci * grpW + barPad / 2;
        const grpLbls = [];
        series.forEach((ser, si) => {
          const rawV = ser.values?.[ci];
          const hasV = rawV != null && !isNaN(rawV);
          const v = hasV ? Number(rawV) : 0;
          const x = xGrp + si * stepW + gap / 2 + (nSer === 1 ? Math.max(0, (innerW - barW) / 2) : 0);
          const y = yToPx(v);
          const bh = Math.max(0, padT + plotH - y);
          const lbl = hasV ? _fmtChartValV65(v, isPct) : '';
          if (bh > 0.5) {
            content += `<g class="smm-c3d-piece" data-c3d-title="${esc(cat)}" data-c3d-series="${esc(ser.name)}" data-c3d-val="${esc(lbl || 'Sem dados')}" data-c3d-color="${esc(ser.color || '#0284c7')}">
              <polygon points="${(x + 2).toFixed(1)},${(y + bh).toFixed(1)} ${(x + barW + dx + 2).toFixed(1)},${(y + bh - dy).toFixed(1)} ${(x + barW + dx + 4).toFixed(1)},${(y + bh + 2.5).toFixed(1)} ${(x + 3).toFixed(1)},${(y + bh + 2.5).toFixed(1)}" fill="rgba(15,23,42,0.16)"/>
              <polygon points="${(x + barW).toFixed(1)},${y.toFixed(1)} ${(x + barW + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(x + barW + dx).toFixed(1)},${(y + bh - dy).toFixed(1)} ${(x + barW).toFixed(1)},${(y + bh).toFixed(1)}" fill="${_shadeHexV65(ser.color, -44)}"/>
              <polygon points="${x.toFixed(1)},${y.toFixed(1)} ${(x + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(x + barW + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(x + barW).toFixed(1)},${y.toFixed(1)}" fill="${_shadeHexV65(ser.color, 46)}"/>
              <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" fill="url(#${uid}_f${si})"/>
              <line x1="${(x + 0.8).toFixed(1)}" y1="${(y + 0.8).toFixed(1)}" x2="${(x + barW - 0.8).toFixed(1)}" y2="${(y + 0.8).toFixed(1)}" stroke="rgba(255,255,255,0.62)" stroke-width="1.1"/>
            </g>`;
          }
          if (hasV && (v > 0 || (isPct && v >= yMin)) && barW >= 8) {
            grpLbls.push({
              tx: x + barW / 2 + dx * 0.35,
              ty: Math.max(12, y - dy - 4),
              lbl
            });
          }
        });
        const placed = [];
        grpLbls.forEach(item => {
          const estW = Math.max(16, item.lbl.length * barValFontSize * 0.7 + 4);
          let curY = item.ty;
          for (let step = 0; step < 3; step++) {
            const hit = placed.some(p => Math.abs(item.tx - p.tx) < ((estW + p.estW) / 2) && Math.abs(curY - p.ty) < (barValFontSize + 2.4));
            if (!hit) break;
            curY = Math.max(11, curY - (barValFontSize + 2.8));
          }
          placed.push({ tx: item.tx, ty: curY, estW });
          content += `<text x="${item.tx.toFixed(1)}" y="${curY.toFixed(1)}" text-anchor="middle" font-size="${barValFontSize}" font-weight="700" fill="#0f172a" paint-order="stroke" stroke="#ffffff" stroke-width="2.4" stroke-linejoin="round" pointer-events="none">${esc(item.lbl)}</text>`;
        });
        const cx = padL + ci * grpW + grpW / 2;
        const shortCat = String(cat).length > 18 ? String(cat).slice(0, 17) + '…' : String(cat);
        if (String(cat).length > 10 && nCat >= 6) {
          xLabels += `<text x="${cx.toFixed(1)}" y="${padT + plotH + 14}" text-anchor="end" font-size="10.2" font-weight="700" fill="#1e293b" transform="rotate(-24 ${cx.toFixed(1)} ${padT + plotH + 14})">${esc(shortCat)}</text>`;
        } else {
          xLabels += `<text x="${cx.toFixed(1)}" y="${padT + plotH + 18}" text-anchor="middle" font-size="10.8" font-weight="700" fill="#1e293b">${esc(shortCat)}</text>`;
        }
      });
    }

    const metaOverlay = metaY != null ? _renderMetaLine3dV65(metaY, yToPx(metaY), padL, W, padR) : '';
    return `<div class="smm-c3d-svg-box"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(spec.title || 'Gráfico 3D')}">${defs}${stage}${content}${metaOverlay}${xLabels}<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.2"/><line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.2"/></svg></div>${legendHtml}`;
  }

  function destruirInstanciasApexForaDoDom() {
    Array.from(_apexInstancesV53.entries()).forEach(([uid, inst]) => {
      const host = document.querySelector(`[data-apex-uid="${uid}"]`);
      if (!host) {
        try { inst.destroy(); } catch (_) {}
        _apexInstancesV53.delete(uid);
      }
    });
    _c3dQueueV65 = _c3dQueueV65.filter(c => c && c.isConnected);
  }

  function garantirApexChartsCarregadoV55() {
    return Promise.resolve(true);
  }

  function _hidratarUmCard3dV65(card) {
    if (!card || !card.isConnected || card.dataset.smm3dHydrated === '1') return false;
    let spec = null;
    try { spec = JSON.parse(card.getAttribute('data-apex-spec') || 'null'); } catch (_) {}
    if (!spec) return false;
    const uid = 'c3d_' + (++_c3dUidSeqV65);
    const html3d = renderizarGrafico3dInterativoV65(spec, uid);
    if (!html3d) return false;

    const oldStage = card.querySelector('.sgq-3d-stage-v65, .sgq-apex-wrap');
    if (oldStage) oldStage.remove();

    const svgWrap = card.querySelector('.sgq-chart-svg-wrap');
    const host = document.createElement('div');
    host.className = 'sgq-apex-wrap sgq-3d-stage-v65 sgq-no-export';
    host.setAttribute('data-apex-uid', uid);
    host.innerHTML = html3d;

    if (svgWrap && svgWrap.parentNode) {
      svgWrap.classList.add('is-apex-hidden');
      svgWrap.parentNode.insertBefore(host, svgWrap);
      const leg = card.querySelector('.sgq-legend');
      if (leg) leg.classList.add('is-apex-hidden');
    } else {
      card.appendChild(host);
    }
    card.dataset.smm3dHydrated = '1';
    card.classList.add('is-3d-ready');
    return true;
  }

  function _processarFilaHidratacao3dV65() {
    _c3dQueueScheduledV65 = false;
    let done = 0;
    const MAX_PER_FRAME = 3;
    while (_c3dQueueV65.length > 0 && done < MAX_PER_FRAME) {
      const card = _c3dQueueV65.shift();
      if (!card || !card.isConnected) continue;
      if (_hidratarUmCard3dV65(card)) done++;
    }
    if (_c3dQueueV65.length > 0) {
      _agendarFilaHidratacao3dV65();
    }
  }

  function _agendarFilaHidratacao3dV65() {
    if (_c3dQueueScheduledV65 || !_c3dQueueV65.length) return;
    _c3dQueueScheduledV65 = true;
    const raf = typeof global.requestAnimationFrame === 'function'
      ? global.requestAnimationFrame.bind(global)
      : (cb) => setTimeout(cb, 16);
    raf(_processarFilaHidratacao3dV65);
  }

  function _enfileirarCard3dV65(card) {
    if (!card || !card.isConnected || card.dataset.smm3dHydrated === '1' || card.dataset.smm3dQueued === '1') return;
    card.dataset.smm3dQueued = '1';
    _c3dQueueV65.push(card);
    _agendarFilaHidratacao3dV65();
  }

  function _garantirObserver3dV65() {
    if (_c3dObserverV65 || typeof IntersectionObserver !== 'function') return _c3dObserverV65;
    _c3dObserverV65 = new IntersectionObserver((entries) => {
      for (let i = 0; i < entries.length; i++) {
        const ent = entries[i];
        if (!ent.isIntersecting && ent.intersectionRatio <= 0) continue;
        const card = ent.target;
        _c3dObserverV65.unobserve(card);
        _enfileirarCard3dV65(card);
      }
    }, { root: null, rootMargin: '280px 0px', threshold: 0.01 });
    return _c3dObserverV65;
  }

  /** Hidrata gráficos de tela marcados com [data-apex-spec] usando motor vetorial 3D real em lotes lazy. */
  function hidratarGraficosApexSgqV53(containerEl) {
    destruirInstanciasApexForaDoDom();
    if (!containerEl) return 0;
    _garantirTooltipChart3dV65();
    const cards = Array.from(containerEl.querySelectorAll('.sgq-chart-card[data-apex-spec]'));
    if (!cards.length) return 0;

    let immediateCount = 0;
    const obs = _garantirObserver3dV65();
    cards.forEach((card, idx) => {
      if (card.dataset.smm3dHydrated === '1') return;
      if (idx < 4 || !obs) {
        if (idx < 2) {
          if (_hidratarUmCard3dV65(card)) immediateCount++;
        } else {
          _enfileirarCard3dV65(card);
        }
      } else {
        obs.observe(card);
      }
    });
    return immediateCount;
  }

  /** Ativa efeito paralaxe suave nas camadas visuais de #secSubGraficos durante a rolagem. */
  function inicializarParalaxeSgqV53() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const atualizar = () => {
      _parallaxRaf = 0;
      const host = document.getElementById('secSubGraficos');
      if (!host || !host.classList.contains('active')) return;
      const layers = host.querySelectorAll('.sgq-parallax-layer');
      layers.forEach(el => {
        const rect = el.parentElement?.getBoundingClientRect?.();
        if (!rect) return;
        const speed = parseFloat(el.getAttribute('data-parallax-speed') || '0.18') || 0.18;
        const offset = Math.max(-42, Math.min(42, -rect.top * speed));
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.08)`;
      });
    };

    const schedule = () => {
      if (_parallaxRaf) return;
      _parallaxRaf = window.requestAnimationFrame(atualizar);
    };

    if (!_parallaxBound) {
      _parallaxBound = true;
      const targets = [window, document.querySelector('.views-host'), document.getElementById('secSubGraficos')].filter(Boolean);
      targets.forEach(t => t.addEventListener('scroll', schedule, { passive: true }));
      window.addEventListener('resize', schedule, { passive: true });
    }
    schedule();
  }

  // --------------------------------------------------------------------------
  // 3. GOVERNANÇA & DELEGAÇÃO DO ENCARREGADO(A)
  // --------------------------------------------------------------------------

  function garantirDelegacaoEncarregadoV53() {
    const sec = getSecData();
    if (!sec) return { delegates: [], allowSupervisorDispatch: false, updatedAt: '' };
    if (!sec.encarregadoDelegation || typeof sec.encarregadoDelegation !== 'object') {
      sec.encarregadoDelegation = { delegates: [], allowSupervisorDispatch: false, updatedAt: '' };
    }
    if (!Array.isArray(sec.encarregadoDelegation.delegates)) sec.encarregadoDelegation.delegates = [];
    sec.encarregadoDelegation.allowSupervisorDispatch = Boolean(sec.encarregadoDelegation.allowSupervisorDispatch);
    return sec.encarregadoDelegation;
  }

  /** Retorna automaticamente o 1º militar no topo da lista hierárquica da Seção CH-12.2 como Encarregado(a). */
  function obterEncarregadoTitularAutomaticoV53(sourceList = null) {
    let ordered = [];
    if (Array.isArray(sourceList)) {
      ordered = typeof global.obterPessoasOrdenadasAdest === 'function'
        ? global.obterPessoasOrdenadasAdest(sourceList)
        : [...sourceList];
    } else {
      ordered = typeof global.obterPessoasOrdenadasAdest === 'function'
        ? global.obterPessoasOrdenadasAdest()
        : [...(global.adestData?.people || [])];
    }
    const secMembers = ordered.filter(p => p && p.isSectionMember !== false && p.isSectionMember === true);
    if (secMembers.length) return secMembers[0];
    return ordered.find(p => p && String(p.circle || '').toLowerCase().includes('ofic')) || ordered[0] || null;
  }

  function ehOficialPostoOuCirculo(p) {
    if (!p) return false;
    const c = String(p.circle || '').toLowerCase();
    if (c.includes('ofic')) return true;
    return /^(GM|2[º°]?TEN|1[º°]?TEN|CT|CC|CF|CMG|C\.?ALT|V\.?ALT|ALT)/i.test(String(p.rank || '').trim());
  }

  function listarOficiaisSecaoV53() {
    const ordered = typeof global.obterPessoasOrdenadasAdest === 'function'
      ? global.obterPessoasOrdenadasAdest()
      : [...(global.adestData?.people || [])];
    const titular = obterEncarregadoTitularAutomaticoV53(ordered);
    return ordered.filter(p => p && p.isSectionMember === true && ehOficialPostoOuCirculo(p) && (!titular || p.id !== titular.id));
  }

  function matchUsuarioComMilitar(sess, m) {
    if (!sess || !m) return false;
    const myEmail = String(sess.email || '').trim().toLowerCase();
    const myName = String(sess.fullName || sess.name || '').trim().toUpperCase();
    const e1 = String(m.secProfile?.emailZimbra || '').trim().toLowerCase();
    const e2 = String(m.secProfile?.emailPessoal || '').trim().toLowerCase();
    const n1 = String(m.nomeGuerra || '').trim().toUpperCase();
    const n2 = String(m.fullName || '').trim().toUpperCase();
    if (myEmail && ((e1 && myEmail === e1) || (e2 && myEmail === e2))) return true;
    if (myName && ((n1 && n1.length >= 3 && myName.includes(n1)) || (n2 && n2.length >= 4 && myName.includes(n2)))) return true;
    return false;
  }

  function obterPermissaoDespachoEncarregadoV53() {
    const sess = getAuthSessV55();
    const titular = obterEncarregadoTitularAutomaticoV53();
    const titularNome = titular ? `${titular.rank || ''} ${titular.nomeGuerra || ''}`.trim() : '1º da lista da Seção';
    const cfg = garantirDelegacaoEncarregadoV53();

    if (titular && matchUsuarioComMilitar(sess, titular)) {
      return { podeDespachar: true, ehTitular: true, papel: 'ENCARREGADO', titularNome, motivo: '' };
    }

    const myEmail = String(sess?.email || '').trim().toLowerCase();
    const myName = String(sess?.fullName || sess?.name || '').trim().toUpperCase();
    const delMatch = cfg.delegates.find(d => {
      if (!d || d.active === false) return false;
      const de = String(d.email || '').trim().toLowerCase();
      const dn = String(d.name || '').trim().toUpperCase();
      return (myEmail && de && myEmail === de) || (myName && dn && dn.length >= 3 && myName.includes(dn));
    });
    if (delMatch) {
      return { podeDespachar: true, ehTitular: false, papel: 'OFICIAL_DELEGADO', titularNome, motivo: '' };
    }

    const ehSup = typeof global.usuarioAtualPodeAprovarComoSupervisorV46 === 'function' && global.usuarioAtualPodeAprovarComoSupervisorV46();
    if (ehSup && cfg.allowSupervisorDispatch) {
      return { podeDespachar: true, ehTitular: false, papel: 'SUPERVISOR_AUTORIZADO', titularNome, motivo: '' };
    }
    if (ehSup && !cfg.allowSupervisorDispatch) {
      return {
        podeDespachar: false,
        ehTitular: false,
        papel: 'SUPERVISOR_SEM_AUTORIZACAO',
        titularNome,
        motivo: `Somente o Encarregado(a) (${titularNome}) ou Oficial delegado pode despachar. O Encarregado(a) pode autorizar o Supervisor na caixa de Delegação acima.`
      };
    }

    return {
      podeDespachar: false,
      ehTitular: false,
      papel: 'LEITURA',
      titularNome,
      motivo: `Despacho restrito ao Encarregado(a) (${titularNome}), Oficial delegado ou Supervisor autorizado.`
    };
  }

  function ehModoAdminAtivoV53() {
    if (typeof global.estaModoAdminAtivoV45 === 'function') return Boolean(global.estaModoAdminAtivoV45());
    if (typeof global.isAdminModeUnlocked === 'function') return Boolean(global.isAdminModeUnlocked());
    if (global.adminModeUnlocked === true) return true;
    try {
      if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('smm_admin_unlocked_v45') === '1') return true;
    } catch (_) {}
    return false;
  }

  function usuarioPodeGerenciarDelegacaoEncarregadoV53() {
    const perm = obterPermissaoDespachoEncarregadoV53();
    if (perm.ehTitular) return true;
    return ehModoAdminAtivoV53();
  }

  async function salvarDelegacaoEncarregadoV53(action, idx = -1) {
    if (!usuarioPodeGerenciarDelegacaoEncarregadoV53()) {
      toast('🔒 Apenas o Encarregado(a) no topo da lista da Seção (ou Modo Admin) pode alterar a delegação.');
      return;
    }
    const cfg = garantirDelegacaoEncarregadoV53();
    if (action === 'add') {
      const sel = document.getElementById('encDelOfficialSelectV53');
      const pid = sel?.value || '';
      const oficiais = listarOficiaisSecaoV53();
      const target = oficiais.find(o => o.id === pid);
      if (!target) {
        toast('⚠️ Selecione um Oficial da Seção para delegar.');
        return;
      }
      const label = `${target.rank || ''} ${target.nomeGuerra || ''}`.trim();
      const email = String(target.secProfile?.emailZimbra || target.secProfile?.emailPessoal || '').trim().toLowerCase();
      if (cfg.delegates.some(d => d.personId === target.id || (email && d.email === email))) {
        toast('ℹ️ Este Oficial já consta na lista de delegados.');
        return;
      }
      cfg.delegates.push({
        id: 'encdel_' + Date.now(),
        personId: target.id,
        name: String(target.nomeGuerra || '').trim().toUpperCase(),
        label,
        email,
        active: true,
        addedAt: new Date().toISOString()
      });
    } else if (action === 'toggle' && idx >= 0 && cfg.delegates[idx]) {
      cfg.delegates[idx].active = !cfg.delegates[idx].active;
    } else if (action === 'remove' && idx >= 0) {
      cfg.delegates.splice(idx, 1);
    }
    cfg.updatedAt = new Date().toISOString();
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem();
    if (typeof global.renderizarAprovacoesComando === 'function') global.renderizarAprovacoesComando();
    renderizarAlertaEncarregadoPendentesV53();
    toast('🎖️ Delegação do Encarregado(a) atualizada!');
  }

  async function alternarAutorizacaoSupervisorEncarregadoV53(checked) {
    if (!usuarioPodeGerenciarDelegacaoEncarregadoV53()) {
      toast('🔒 Apenas o Encarregado(a) titular (ou Modo Admin) pode autorizar o Supervisor.');
      if (typeof global.renderizarAprovacoesComando === 'function') global.renderizarAprovacoesComando();
      return;
    }
    const cfg = garantirDelegacaoEncarregadoV53();
    cfg.allowSupervisorDispatch = Boolean(checked);
    cfg.updatedAt = new Date().toISOString();
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem();
    if (typeof global.renderizarAprovacoesComando === 'function') global.renderizarAprovacoesComando();
    renderizarAlertaEncarregadoPendentesV53();
    toast(cfg.allowSupervisorDispatch
      ? '✅ Supervisor autorizado a registrar despachos em nome do Encarregado(a).'
      : '🔒 Despachos restritos novamente ao Encarregado(a) e Oficiais delegados.');
  }

  /** Exibe alerta na tela para o Encarregado(a) / Oficial delegado / Supervisor autorizado quando houver itens pendentes. */
  function renderizarAlertaEncarregadoPendentesV53() {
    if (typeof document === 'undefined') return;
    let host = document.getElementById('smmEncarregadoAlertBannerV53');
    const sec = getSecData();
    const pendentes = (sec?.aprovacoesComando || []).filter(x => x && x.status === 'PENDENTE');
    const perm = obterPermissaoDespachoEncarregadoV53();
    const key = pendentes.map(p => p.id).join('|');

    if (!pendentes.length || !perm.podeDespachar || (key && key === _encAlertDismissedKey)) {
      if (host) host.style.display = 'none';
      return;
    }
    if (!host) {
      host = document.createElement('div');
      host.id = 'smmEncarregadoAlertBannerV53';
      host.className = 'smm-encarregado-alert-v53';
      document.body.appendChild(host);
    }
    host.style.display = 'flex';
    const roleTag = perm.ehTitular ? 'Encarregado(a)' : (perm.papel === 'OFICIAL_DELEGADO' ? 'Oficial Delegado(a)' : 'Supervisor Autorizado');
    host.innerHTML = `
      <div class="smm-enc-alert-txt">
        <strong>🎖️ ${pendentes.length} documento(s) aguardando despacho (${esc(roleTag)})</strong>
        <span>Último: ${esc(pendentes[0]?.title || 'Demanda SGQ')}</span>
      </div>
      <div class="smm-enc-alert-acts">
        <button type="button" class="btn btn-xs btn-primary" onclick="abrirPainelAprovacoesEncarregadoV53()">📋 Abrir Aprovações</button>
        <button type="button" class="btn btn-xs btn-ghost" onclick="dispensarAlertaEncarregadoV53('${esc(key)}')" title="Ocultar aviso desta sessão">✕</button>
      </div>`;
  }

  function dispensarAlertaEncarregadoV53(key) {
    _encAlertDismissedKey = String(key || '');
    const host = document.getElementById('smmEncarregadoAlertBannerV53');
    if (host) host.style.display = 'none';
  }

  function abrirPainelAprovacoesEncarregadoV53() {
    if (typeof global.abrirAreaSecao === 'function' && !document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
      global.abrirAreaSecao('comando');
    } else if (typeof global.trocarSubAbaSecao === 'function') {
      global.trocarSubAbaSecao('comando');
    }
    if (typeof global.trocarSubAbaComando === 'function') global.trocarSubAbaComando('aprovacoes');
  }

  // --------------------------------------------------------------------------
  // 4. ATENDIMENTO AO CLIENTE: DIAS ÚTEIS + PESQUISA PÚBLICA + FICHA A4
  // --------------------------------------------------------------------------

  function parseIsoDateLocal(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '').trim());
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
  }

  /** Calcula dias úteis (seg-sex) decorridos entre a solicitação e o contato/envio, excluindo Feriados e LIC. */
  function calcularDiasUteisEntreDatasV53(isoStart, isoEnd, feriadosOverride = null) {
    if (typeof global.calcularDiasUteisComFeriadosV58 === 'function') {
      return global.calcularDiasUteisComFeriadosV58(isoStart, isoEnd, feriadosOverride);
    }
    const d1 = parseIsoDateLocal(isoStart);
    const d2 = parseIsoDateLocal(isoEnd || isoStart);
    if (!d1 || !d2) return 0;
    if (d2.getTime() <= d1.getTime()) return 0;
    const sec = getSecData();
    const holSet = new Set(Array.isArray(feriadosOverride) ? feriadosOverride.map(x => (typeof x === 'string' ? x : x?.date)).filter(Boolean) : (Array.isArray(sec?.atendFeriadosLic) ? sec.atendFeriadosLic.map(x => x?.date).filter(Boolean) : []));
    let count = 0;
    const cur = new Date(d1.getTime());
    while (cur.getTime() < d2.getTime()) {
      cur.setDate(cur.getDate() + 1);
      const wd = cur.getDay();
      if (wd !== 0 && wd !== 6) {
        const y = cur.getFullYear(), m = String(cur.getMonth() + 1).padStart(2, '0'), d = String(cur.getDate()).padStart(2, '0');
        if (!holSet.has(`${y}-${m}-${d}`)) count++;
      }
    }
    return count;
  }

  function obterSlaDiasUteisAtendV53() {
    if (typeof global.obterCriteriosFeidAtivosSMM === 'function') {
      const c = global.obterCriteriosFeidAtivosSMM('ITREC');
      if (Number.isFinite(Number(c?.slaDiasUteis)) && Number(c.slaDiasUteis) >= 1) {
        return Math.round(Number(c.slaDiasUteis));
      }
    }
    const sec = getSecData();
    const raw = Number(sec?.atendSlaDiasUteis);
    return Number.isFinite(raw) && raw >= 1 ? Math.round(raw) : 2;
  }

  async function definirSlaDiasUteisAtendV53(diasRaw) {
    const sec = getSecData();
    if (!sec) return 2;
    const n = Math.max(1, Math.min(30, Math.round(Number(diasRaw) || 2)));
    sec.atendSlaDiasUteis = n;
    if (sec.feidCatalogV55?.active?.ITREC?.params) {
      sec.feidCatalogV55.active.ITREC.params.slaDiasUteis = n;
    }
    if (typeof global.recalcularPrazosAtendimentosV58 === 'function') global.recalcularPrazosAtendimentosV58(sec);
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem();
    if (typeof global.renderizarEstatisticasAtendimento === 'function') global.renderizarEstatisticasAtendimento();
    toast(`⏱️ Prazo oficial ITREC atualizado para ${n} dia(s) útil(eis).`);
    return n;
  }

  function classificarPrazoAtendimentoV53(requestDate, sentDate, slaDias = null) {
    const sla = Number.isFinite(Number(slaDias)) && Number(slaDias) >= 1 ? Number(slaDias) : obterSlaDiasUteisAtendV53();
    const diasUteis = calcularDiasUteisEntreDatasV53(requestDate || sentDate, sentDate || requestDate);
    return {
      sla,
      diasUteis,
      status: diasUteis <= sla ? 'NO_PRAZO' : 'ATRASADO'
    };
  }

  function sanitizarSlugPesquisaV53(raw) {
    const clean = String(raw || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
    return clean || 'avaliacao-ch122';
  }

  function normalizarConfigPesquisaV53(raw) {
    const r = (raw && typeof raw === 'object') ? raw : {};
    const validTypes = new Set(['conceito3', 'stars', 'escala', 'simnao', 'opcoes', 'texto']);
    const qsSrc = Array.isArray(r.questions) && r.questions.length ? r.questions : DEFAULT_SURVEY_CFG_V53.questions;
    const questions = qsSrc.map((q, idx) => ({
      id: String(q?.id || `q_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_'),
      label: String(q?.label || `Pergunta ${idx + 1}`).trim(),
      type: validTypes.has(q?.type) ? q.type : 'conceito3',
      required: q?.required !== false && q?.type !== 'texto' ? Boolean(q?.required) : Boolean(q?.required),
      countsForIndex: Boolean(q?.countsForIndex),
      options: Array.isArray(q?.options) ? q.options.map(o => String(o || '').trim()).filter(Boolean) : []
    }));
    let idxQId = String(r.indexQuestionId || '').trim();
    if (!questions.some(q => q.id === idxQId)) {
      const flagged = questions.find(q => q.countsForIndex) || questions.find(q => q.type === 'conceito3' || q.type === 'stars' || q.type === 'escala') || questions[0];
      idxQId = flagged ? flagged.id : 'q4';
    }
    questions.forEach(q => { q.countsForIndex = (q.id === idxQId); });
    return {
      slug: sanitizarSlugPesquisaV53(r.slug || DEFAULT_SURVEY_CFG_V53.slug),
      linkLabel: String(r.linkLabel || DEFAULT_SURVEY_CFG_V53.linkLabel).trim(),
      title: String(r.title || DEFAULT_SURVEY_CFG_V53.title).trim(),
      subtitle: String(r.subtitle || DEFAULT_SURVEY_CFG_V53.subtitle).trim(),
      thankYouTitle: String(r.thankYouTitle || DEFAULT_SURVEY_CFG_V53.thankYouTitle).trim(),
      thankYouMsg: String(r.thankYouMsg || DEFAULT_SURVEY_CFG_V53.thankYouMsg).trim(),
      accentColor: /^#[0-9a-fA-F]{6}$/.test(String(r.accentColor || '')) ? String(r.accentColor) : DEFAULT_SURVEY_CFG_V53.accentColor,
      askRequesterOnGeneral: r.askRequesterOnGeneral !== false,
      requireRequesterOnGeneral: Boolean(r.requireRequesterOnGeneral),
      askProductsOnGeneral: Boolean(r.askProductsOnGeneral),
      askPeriodOnGeneral: Boolean(r.askPeriodOnGeneral),
      indexQuestionId: idxQId,
      questions,
      updatedAt: r.updatedAt || ''
    };
  }

  function obterConfigPesquisaV53() {
    const sec = getSecData();
    let cfg = sec?.surveyConfig && typeof sec.surveyConfig === 'object' ? sec.surveyConfig : null;
    if (!cfg && typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(PESQ_CFG_LS_KEY);
        if (raw) cfg = JSON.parse(raw);
      } catch (_) {}
    }
    return normalizarConfigPesquisaV53(cfg);
  }

  function getCloudCfgV53() {
    if (typeof cloudSyncCfg !== 'undefined' && cloudSyncCfg?.url) return cloudSyncCfg;
    if (global.cloudSyncCfg?.url) return global.cloudSyncCfg;
    if (typeof global.carregarConfigCloudSync === 'function') {
      try {
        const c = global.carregarConfigCloudSync();
        if (c?.url) return c;
      } catch (_) {}
    }
    return null;
  }

  function getAuthSessV53() {
    if (typeof smmAuthSession !== 'undefined' && smmAuthSession) return smmAuthSession;
    return global.smmAuthSession || null;
  }

  async function salvarConfigPesquisaV53(cfgInput) {
    const cfg = normalizarConfigPesquisaV53({ ...(cfgInput || {}), updatedAt: new Date().toISOString() });
    const sec = getSecData();
    if (sec) sec.surveyConfig = cfg;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(PESQ_CFG_LS_KEY, JSON.stringify(cfg)); } catch (_) {}
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem();
    // Nunca envia status APROVADA/REVOGADA para manter smm-ficha-pesq-cfg sempre editável pelo Supervisor
    const pubPayload = { ...cfg, kind: 'PESQUISA_CFG' };
    delete pubPayload.status;
    let savedAuthRest = false;
    const cloudCfg = getCloudCfgV53();
    const authSess = getAuthSessV53();
    if (cloudCfg?.url && cloudCfg?.anonKey && authSess?.access_token && authSess?.isSupervisor !== false) {
      try {
        const postUrl = `${cloudCfg.url.replace(/\/+$/, '')}/rest/v1/smm_sync_rooms?on_conflict=room_id`;
        const postHdrs = { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' };
        const bodyStr = JSON.stringify({
          room_id: PESQ_CFG_ROOM,
          state_json: pubPayload,
          cnpa_json: {},
          history_json: {},
          updated_by: `${(typeof SYNC_CLIENT_ID !== 'undefined' ? SYNC_CLIENT_ID : 'sup')}|${authSess.email || 'supervisor'}`,
          updated_at: cfg.updatedAt
        });
        const r = typeof global.fetchSupabaseComAuthRetrySMM === 'function'
          ? await global.fetchSupabaseComAuthRetrySMM(postUrl, { method: 'POST', body: bodyStr }, postHdrs)
          : await fetch(postUrl, {
              method: 'POST',
              headers: typeof global.montarHeadersSupabase === 'function'
                ? global.montarHeadersSupabase(cloudCfg.anonKey, postHdrs)
                : { apikey: cloudCfg.anonKey, Authorization: `Bearer ${authSess.access_token}`, ...postHdrs },
              body: bodyStr
            });
        if (r?.ok) savedAuthRest = true;
      } catch (_) {}
    }
    if (!savedAuthRest && typeof global.chamarRpcSupabase === 'function') {
      await global.chamarRpcSupabase('smm_save_public_sheet', { p_room_id: PESQ_CFG_ROOM, p_state_json: pubPayload }).catch(() => {});
    }
    return cfg;
  }

  const DOMINIO_DEFAULT_GITHUB_V53 = 'https://1hngualberto.github.io/CheckList-SMM/';

  function obterBasePublicaLinksSMMV53() {
    try {
      const sec = getSecData();
      const customRaw = String(
        sec?.customPublicBaseUrl ||
        global.state?.settings?.customPublicBaseUrl ||
        (typeof localStorage !== 'undefined' ? localStorage.getItem('smm_custom_public_base_url_v53') : '') ||
        ''
      ).trim();
      if (/^https?:\/\//i.test(customRaw)) {
        return customRaw.endsWith('/') ? customRaw : `${customRaw}/`;
      }
      if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(String(window.location.protocol || ''))) {
        const clean = window.location.href.split('?')[0].split('#')[0]
          .replace(/\/index\.html$/i, '/')
          .replace(/\/(pesquisa|ficha|cadastro|sitrep|capacitacao|checklist)\/?$/i, '/');
        return clean.endsWith('/') ? clean : `${clean}/`;
      }
    } catch (_) {}
    return DOMINIO_DEFAULT_GITHUB_V53;
  }

  async function copiarLinkMascaradoHtmlV53(url, labelText, toastMsg = '🔗 Link mascarado copiado!') {
    const cleanUrl = String(url || '').trim();
    const cleanLbl = String(labelText || cleanUrl).trim();
    const plainFallback = `${cleanLbl}\n${cleanUrl}`;
    const htmlPayload = `<a href="${esc(cleanUrl)}" style="color:#0284c7;font-weight:700;text-decoration:underline;">${esc(cleanLbl)}</a>`;
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof ClipboardItem === 'function') {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([htmlPayload], { type: 'text/html' }),
            'text/plain': new Blob([plainFallback], { type: 'text/plain' })
          })
        ]);
        toast(toastMsg);
        return true;
      } catch (_) {}
    }
    if (typeof global.copiarTexto === 'function') {
      global.copiarTexto(plainFallback, toastMsg);
      return true;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(plainFallback);
        toast(toastMsg);
        return true;
      } catch (_) {}
    }
    return false;
  }

  async function copiarEmailComLinksMascaradosV53(plainText, linkUrl, labelText = '📋 Responder Pesquisa de Satisfação (CH-12.2)', toastMsg = '📧 E-mail com link mascarado copiado!') {
    const text = String(plainText || '');
    const url = String(linkUrl || '').trim();
    const lbl = String(labelText || 'Responder Pesquisa de Satisfação').trim();
    if (url && typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof ClipboardItem === 'function') {
      try {
        const escapedText = esc(text);
        const escapedUrl = esc(url);
        const anchorHtml = `<a href="${escapedUrl}" style="color:#0284c7;font-weight:700;text-decoration:underline;">${esc(lbl)}</a>`;
        const htmlBody = escapedText.includes(escapedUrl)
          ? escapedText.split(escapedUrl).join(anchorHtml)
          : `${escapedText}<br><br>${anchorHtml}`;
        const fullHtml = `<div style="font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.45;white-space:pre-wrap;">${htmlBody}</div>`;
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([fullHtml], { type: 'text/html' }),
            'text/plain': new Blob([text], { type: 'text/plain' })
          })
        ]);
        toast(toastMsg);
        return true;
      } catch (_) {}
    }
    if (typeof global.copiarTexto === 'function') {
      global.copiarTexto(text, toastMsg);
      return true;
    }
    return false;
  }

  function abrirGuiaDominioProprioV53() {
    if (typeof document === 'undefined') return;
    let bd = document.getElementById('smmGuiaDominioBackdropV53');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'smmGuiaDominioBackdropV53';
      bd.className = 'modal-backdrop';
      bd.innerHTML = `
        <div class="modal-box" style="max-width:720px;">
          <div class="modal-head">
            <div>
              <div style="font-size:0.72rem;font-weight:800;color:var(--accent);text-transform:uppercase;">CH-12.2 • Domínio Próprio & Links Mascarados</div>
              <h3 style="margin:2px 0 0;">🌐 Guia em 4 Passos para Link Limpo (sem <code>1hngualberto.github.io</code>)</h3>
            </div>
            <button type="button" class="modal-close" onclick="document.getElementById('smmGuiaDominioBackdropV53').style.display='none'">✕</button>
          </div>
          <div class="modal-body" style="font-size:0.86rem;line-height:1.55;">
            <p style="margin-top:0;">Enquanto você usa o domínio padrão do GitHub Pages, o sistema aplica <strong>dois mascaramentos imediatos</strong>: (1) ao copiar para e-mail (Zimbra/Outlook/Gmail) envia <em>hyperlink HTML clicável</em> com texto amigável; e (2) com a opção de código opaco ativada, substitui <code>1sg-hn-gualberto-...</code> por <code>c122-xxxxxx</code>.</p>
            <div style="display:grid;gap:10px;margin:12px 0;">
              <div style="padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg-subtle);">
                <strong>Passo 1 — Registrar ou usar subdomínio oficial</strong><br>
                Ex.: <code>smm-ch122.com.br</code> (Registro.br, Cloudflare Registrar) ou subdomínio institucional <code>smm.chm.marinha.mil.br</code>.
              </div>
              <div style="padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg-subtle);">
                <strong>Passo 2 — Apontar DNS (CNAME) para o GitHub Pages</strong><br>
                No painel DNS do domínio, crie um registro <code>CNAME</code> apontando para <code>1hngualberto.github.io</code> (ou 4 registros <code>A</code> do GitHub Pages caso seja domínio raiz).
              </div>
              <div style="padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg-subtle);">
                <strong>Passo 3 — Ativar Custom Domain e HTTPS no GitHub</strong><br>
                No repositório <code>1hngualberto/CheckList-SMM</code> → <strong>Settings → Pages → Custom domain</strong>, digite o domínio, salve e marque <strong>Enforce HTTPS</strong>.
              </div>
              <div style="padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--bg-subtle);">
                <strong>Passo 4 — Informar a URL base nas Configurações</strong><br>
                Cole a URL com HTTPS no campo <em>URL Base Pública / Domínio Próprio</em> (ex.: <code>https://smm-ch122.com.br/</code>) e clique em <strong>Salvar</strong>. Todos os links novos de Ficha, Pesquisa, SITREP, Cadastro e Capacitação passam a usar o domínio novo na hora.
              </div>
            </div>
          </div>
          <div class="modal-foot">
            <button type="button" class="btn btn-primary" onclick="document.getElementById('smmGuiaDominioBackdropV53').style.display='none'">Entendi</button>
          </div>
        </div>`;
      bd.addEventListener('click', ev => { if (ev.target === bd) bd.style.display = 'none'; });
      document.body.appendChild(bd);
    }
    bd.style.display = 'flex';
  }

  function montarUrlPesquisaPublicaV53(token = '', cfgOpt = null) {
    const cfg = cfgOpt ? normalizarConfigPesquisaV53(cfgOpt) : obterConfigPesquisaV53();
    const slug = sanitizarSlugPesquisaV53(cfg.slug);
    const qs = `link=${encodeURIComponent(slug)}` + (token ? `&t=${encodeURIComponent(token)}` : '');
    if (typeof window === 'undefined') return `./pesquisa/?${qs}`;
    const cleanBase = obterBasePublicaLinksSMMV53();
    return `${cleanBase}pesquisa/?${qs}`;
  }

  function extrairNotaIndiceRespostaPesquisaV53(answers = {}, cfgOpt = null) {
    const cfg = cfgOpt ? normalizarConfigPesquisaV53(cfgOpt) : obterConfigPesquisaV53();
    const q = (cfg.questions || []).find(x => x.id === cfg.indexQuestionId)
      || (cfg.questions || []).find(x => x.countsForIndex)
      || (cfg.questions || []).find(x => x.type === 'conceito3' || x.type === 'stars' || x.type === 'escala');
    if (!q) return null;
    const raw = answers?.[q.id];
    if (raw === undefined || raw === null || raw === '') return null;
    if (q.type === 'stars') {
      const n = Number(raw);
      return Number.isFinite(n) && n >= 1 && n <= 5 ? Math.round(n) : null;
    }
    if (q.type === 'conceito3' || q.type === 'escala') {
      const s = String(raw).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (s.includes('otimo') || s.includes('excelente') || s === '5') return 5;
      if (s.includes('bom') || s === '4') return 4;
      if (s.includes('regular') || s === '3') return 3;
      if (s.includes('ruim') || s.includes('pessimo') || s === '1' || s === '2') return 1;
    }
    if (q.type === 'simnao') {
      const s = String(raw).toUpperCase();
      if (s === 'SIM') return 5;
      if (s === 'NAO' || s === 'NÃO') return 2;
    }
    const num = Number(raw);
    return Number.isFinite(num) && num >= 1 && num <= 5 ? Math.round(num) : null;
  }

  function _extrairIgscRatingsDeRespostasV58(answers = {}, cfgOpt = null) {
    const normConc = (raw) => {
      if (typeof global.normalizarConceitoIgscV58 === 'function') return global.normalizarConceitoIgscV58(raw);
      const s = String(raw || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (s.includes('otimo') || s.includes('bom')) return 'Ótimo';
      if (s.includes('regular')) return 'Regular';
      if (s.includes('ruim')) return 'Ruim';
      return '';
    };
    const cfg = cfgOpt ? normalizarConfigPesquisaV53(cfgOpt) : obterConfigPesquisaV53();
    const out = {};
    let idx = 1;
    (cfg.questions || []).forEach(q => {
      if (q.type === 'texto') return;
      const val = normConc(answers?.[q.id]);
      if (val && idx <= 4) {
        const key = ['q1', 'q2', 'q3', 'q4'].includes(q.id) ? q.id : `q${idx}`;
        out[key] = val;
        idx++;
      }
    });
    if (!Object.keys(out).length && answers && typeof answers === 'object') {
      ['q1', 'q2', 'q3', 'q4'].forEach(k => {
        const val = normConc(answers[k]);
        if (val) out[k] = val;
      });
    }
    return out;
  }

  function copiarLinkGeralPesquisaV53() {
    const cfg = obterConfigPesquisaV53();
    const url = montarUrlPesquisaPublicaV53('', cfg);
    copiarLinkMascaradoHtmlV53(
      url,
      cfg.title || 'Pesquisa de Satisfação — Seção CH-12.2 (CHM)',
      `🔗 Link mascarado "${cfg.slug}" copiado! Cole no Zimbra/E-mail.`
    );
    return url;
  }

  function _sincronizarDraftPerguntasDoModalV53() {
    if (!Array.isArray(_pesqBuilderDraftQuestionsV53)) return [];
    const listEl = document.getElementById('pesqBuilderQListV53');
    if (!listEl) return _pesqBuilderDraftQuestionsV53;
    const rows = Array.from(listEl.querySelectorAll('[data-pq-idx]'));
    rows.forEach(row => {
      const i = Number(row.getAttribute('data-pq-idx'));
      const q = _pesqBuilderDraftQuestionsV53[i];
      if (!q) return;
      q.label = String(row.querySelector('.pq-label')?.value || '').trim() || `Pergunta ${i + 1}`;
      q.type = String(row.querySelector('.pq-type')?.value || 'stars');
      q.required = Boolean(row.querySelector('.pq-req')?.checked);
      const optRaw = String(row.querySelector('.pq-opts')?.value || '');
      q.options = optRaw.split(',').map(s => s.trim()).filter(Boolean);
      q.countsForIndex = Boolean(row.querySelector('.pq-idx-radio')?.checked);
    });
    return _pesqBuilderDraftQuestionsV53;
  }

  function renderizarListaPerguntasBuilderV53() {
    const listEl = document.getElementById('pesqBuilderQListV53');
    if (!listEl || !Array.isArray(_pesqBuilderDraftQuestionsV53)) return;
    listEl.innerHTML = _pesqBuilderDraftQuestionsV53.map((q, idx) => `
      <div data-pq-idx="${idx}" style="border:1px solid var(--border);background:var(--bg-subtle);border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;">
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <span class="badge badge-muted mono">#${idx + 1}</span>
          <input class="inline-input pq-label" type="text" style="flex:1;min-width:220px;" value="${esc(q.label)}" placeholder="Texto da pergunta..." />
          <select class="inline-input pq-type" style="width:178px;" onchange="_sincronizarDraftPerguntasDoModalV53();renderizarListaPerguntasBuilderV53()">
            <option value="conceito3" ${q.type === 'conceito3' ? 'selected' : ''}>🟢 Ótimo / Regular / Ruim (CH-10)</option>
            <option value="stars" ${q.type === 'stars' ? 'selected' : ''}>⭐ Estrelas (1–5)</option>
            <option value="escala" ${q.type === 'escala' ? 'selected' : ''}>📊 Ótimo/Bom/Regular/Ruim</option>
            <option value="simnao" ${q.type === 'simnao' ? 'selected' : ''}>✅ Sim / Não</option>
            <option value="opcoes" ${q.type === 'opcoes' ? 'selected' : ''}>🔘 Múltipla escolha</option>
            <option value="texto" ${q.type === 'texto' ? 'selected' : ''}>📝 Texto livre</option>
          </select>
          <label style="display:inline-flex;align-items:center;gap:4px;font-size:0.74rem;cursor:pointer;" title="Campo obrigatório">
            <input type="checkbox" class="pq-req" ${q.required ? 'checked' : ''} /> Obrig.
          </label>
          <label style="display:inline-flex;align-items:center;gap:4px;font-size:0.74rem;cursor:pointer;color:#fbbf24;font-weight:700;" title="Usa esta pergunta para calcular o Índice de Satisfação SGQ">
            <input type="radio" name="pesqIdxQuestionV53" class="pq-idx-radio" ${q.countsForIndex ? 'checked' : ''} /> ⭐ Índice SGQ
          </label>
          <button type="button" class="btn btn-xs" onclick="moverPerguntaPesquisaBuilderV53(${idx},-1)" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="btn btn-xs" onclick="moverPerguntaPesquisaBuilderV53(${idx},1)" ${idx === _pesqBuilderDraftQuestionsV53.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="btn btn-xs btn-danger" onclick="removerPerguntaPesquisaBuilderV53(${idx})" ${_pesqBuilderDraftQuestionsV53.length <= 1 ? 'disabled' : ''}>🗑️</button>
        </div>
        ${q.type === 'opcoes' ? `<input class="inline-input pq-opts" type="text" value="${esc((q.options || []).join(', '))}" placeholder="Opções separadas por vírgula (ex.: Excelente, Bom, Regular, Ruim)" />` : ''}
      </div>`).join('');
  }

  function atualizarPreviaUrlBuilderV53() {
    const slugEl = document.getElementById('pesqCfgSlugInV53');
    const urlPrev = document.getElementById('pesqCfgUrlPreviewV53');
    if (!urlPrev) return;
    const slug = sanitizarSlugPesquisaV53(slugEl?.value || DEFAULT_SURVEY_CFG_V53.slug);
    urlPrev.textContent = montarUrlPesquisaPublicaV53('', { slug });
  }

  function adicionarPerguntaPesquisaBuilderV53() {
    _sincronizarDraftPerguntasDoModalV53();
    _pesqBuilderDraftQuestionsV53.push({
      id: 'q_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 99),
      label: 'Nova pergunta de avaliação',
      type: 'stars',
      required: false,
      countsForIndex: false,
      options: []
    });
    renderizarListaPerguntasBuilderV53();
  }

  function removerPerguntaPesquisaBuilderV53(idx) {
    _sincronizarDraftPerguntasDoModalV53();
    if (_pesqBuilderDraftQuestionsV53.length <= 1) return;
    const removed = _pesqBuilderDraftQuestionsV53.splice(idx, 1)[0];
    if (removed?.countsForIndex && _pesqBuilderDraftQuestionsV53[0]) {
      _pesqBuilderDraftQuestionsV53[0].countsForIndex = true;
    }
    renderizarListaPerguntasBuilderV53();
  }

  function moverPerguntaPesquisaBuilderV53(idx, dir) {
    _sincronizarDraftPerguntasDoModalV53();
    const target = idx + dir;
    if (target < 0 || target >= _pesqBuilderDraftQuestionsV53.length) return;
    const tmp = _pesqBuilderDraftQuestionsV53[idx];
    _pesqBuilderDraftQuestionsV53[idx] = _pesqBuilderDraftQuestionsV53[target];
    _pesqBuilderDraftQuestionsV53[target] = tmp;
    renderizarListaPerguntasBuilderV53();
  }

  function garantirModalConfigPesquisaDOM() {
    if (typeof document === 'undefined') return null;
    let bd = document.getElementById('smmPesqBuilderBackdropV53');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'smmPesqBuilderBackdropV53';
    bd.className = 'modal-backdrop';
    bd.style.zIndex = '10145';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.addEventListener('click', ev => { if (ev.target === bd && typeof global.fecharModal === 'function') global.fecharModal('smmPesqBuilderBackdropV53'); });
    bd.innerHTML = `
      <div class="std-modal" style="max-width:860px;width:96vw;max-height:92vh;display:flex;flex-direction:column;">
        <div class="std-modal-head">
          <h3>⚙️ Personalizar Link &amp; Formulário da Pesquisa de Satisfação</h3>
          <button type="button" class="btn btn-xs" onclick="fecharModal('smmPesqBuilderBackdropV53')">✕</button>
        </div>
        <div class="std-modal-body" style="display:flex;flex-direction:column;gap:10px;overflow:auto;">
          <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end;">
            <div class="field">
              <label for="pesqCfgSlugInV53">Nome personalizado do link (slug na URL)</label>
              <input id="pesqCfgSlugInV53" class="inline-input mono" type="text" placeholder="Ex.: avaliacao-smm-ch122" oninput="atualizarPreviaUrlBuilderV53()" />
            </div>
            <div class="field">
              <label for="pesqCfgLabelInV53">Texto / Rótulo amigável do link</label>
              <input id="pesqCfgLabelInV53" class="inline-input" type="text" placeholder="Ex.: Pesquisa de Satisfação — Atendimento CH-12.2" />
            </div>
            <div class="field">
              <label for="pesqCfgColorInV53">Cor destaque</label>
              <input id="pesqCfgColorInV53" type="color" value="#0284c7" style="height:34px;width:54px;border-radius:6px;border:1px solid var(--border);background:transparent;cursor:pointer;" />
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;background:var(--bg-subtle);border:1px solid var(--border-strong);border-radius:8px;padding:7px 10px;flex-wrap:wrap;">
            <span style="font-size:0.74rem;font-weight:800;color:var(--accent);">🔗 Link Geral Ativo:</span>
            <code id="pesqCfgUrlPreviewV53" style="font-size:0.76rem;flex:1;word-break:break-all;"></code>
            <button type="button" class="btn btn-xs btn-info" onclick="copiarLinkGeralPesquisaV53()">📋 Copiar Link Geral</button>
            <button type="button" class="btn btn-xs" onclick="window.open(montarUrlPesquisaPublicaV53('', { slug: document.getElementById('pesqCfgSlugInV53')?.value }), '_blank')">🌐 Abrir Prévia</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px;">
            <div class="field"><label for="pesqCfgTitleInV53">Título da Página</label><input id="pesqCfgTitleInV53" class="inline-input" type="text" /></div>
            <div class="field"><label for="pesqCfgSubInV53">Texto de Abertura</label><input id="pesqCfgSubInV53" class="inline-input" type="text" /></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px;">
            <div class="field"><label for="pesqCfgThankTitleInV53">Título após envio</label><input id="pesqCfgThankTitleInV53" class="inline-input" type="text" /></div>
            <div class="field"><label for="pesqCfgThankMsgInV53">Mensagem de agradecimento</label><input id="pesqCfgThankMsgInV53" class="inline-input" type="text" /></div>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:0.77rem;">
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input id="pesqCfgAskReqChkV53" type="checkbox" checked /> Pedir Nome / OM no link geral</label>
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input id="pesqCfgAskProdChkV53" type="checkbox" checked /> Pedir Produto(s) no link geral</label>
            <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input id="pesqCfgAskPerChkV53" type="checkbox" checked /> Pedir Período Solicitado no link geral</label>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:2px;">
            <strong style="font-size:0.82rem;color:var(--accent);">📋 Perguntas da Pesquisa (escolha 1 pergunta ⭐ para compor o Índice SGQ automaticamente)</strong>
            <button type="button" class="btn btn-xs btn-success" onclick="adicionarPerguntaPesquisaBuilderV53()">＋ Adicionar Pergunta</button>
          </div>
          <div id="pesqBuilderQListV53" style="display:flex;flex-direction:column;gap:7px;"></div>
        </div>
        <div class="std-modal-foot" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn-xs btn-warn" onclick="restaurarConfigPesquisaPadraoV53()">↺ Restaurar Padrão</button>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-sm" onclick="fecharModal('smmPesqBuilderBackdropV53')">Fechar</button>
            <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="salvarConfigPesquisaModalV53()">💾 Salvar &amp; Publicar Link</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(bd);
    return bd;
  }

  function abrirModalConfigPesquisaV53() {
    const bd = garantirModalConfigPesquisaDOM();
    if (!bd) return;
    const cfg = obterConfigPesquisaV53();
    _pesqBuilderDraftQuestionsV53 = JSON.parse(JSON.stringify(cfg.questions || []));
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    const setC = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };
    setV('pesqCfgSlugInV53', cfg.slug);
    setV('pesqCfgLabelInV53', cfg.linkLabel);
    setV('pesqCfgColorInV53', cfg.accentColor);
    setV('pesqCfgTitleInV53', cfg.title);
    setV('pesqCfgSubInV53', cfg.subtitle);
    setV('pesqCfgThankTitleInV53', cfg.thankYouTitle);
    setV('pesqCfgThankMsgInV53', cfg.thankYouMsg);
    setC('pesqCfgAskReqChkV53', cfg.askRequesterOnGeneral);
    setC('pesqCfgAskProdChkV53', cfg.askProductsOnGeneral);
    setC('pesqCfgAskPerChkV53', cfg.askPeriodOnGeneral);
    renderizarListaPerguntasBuilderV53();
    atualizarPreviaUrlBuilderV53();
    bd.classList.add('open');
    decorarModaisExpansiveisV53(bd);
  }

  async function salvarConfigPesquisaModalV53() {
    const qs = _sincronizarDraftPerguntasDoModalV53();
    const idxQ = qs.find(q => q.countsForIndex) || qs[0];
    const saved = await salvarConfigPesquisaV53({
      slug: document.getElementById('pesqCfgSlugInV53')?.value || DEFAULT_SURVEY_CFG_V53.slug,
      linkLabel: document.getElementById('pesqCfgLabelInV53')?.value || DEFAULT_SURVEY_CFG_V53.linkLabel,
      accentColor: document.getElementById('pesqCfgColorInV53')?.value || DEFAULT_SURVEY_CFG_V53.accentColor,
      title: document.getElementById('pesqCfgTitleInV53')?.value || DEFAULT_SURVEY_CFG_V53.title,
      subtitle: document.getElementById('pesqCfgSubInV53')?.value || DEFAULT_SURVEY_CFG_V53.subtitle,
      thankYouTitle: document.getElementById('pesqCfgThankTitleInV53')?.value || DEFAULT_SURVEY_CFG_V53.thankYouTitle,
      thankYouMsg: document.getElementById('pesqCfgThankMsgInV53')?.value || DEFAULT_SURVEY_CFG_V53.thankYouMsg,
      askRequesterOnGeneral: Boolean(document.getElementById('pesqCfgAskReqChkV53')?.checked),
      askProductsOnGeneral: Boolean(document.getElementById('pesqCfgAskProdChkV53')?.checked),
      askPeriodOnGeneral: Boolean(document.getElementById('pesqCfgAskPerChkV53')?.checked),
      indexQuestionId: idxQ ? idxQ.id : 'q_geral',
      questions: qs
    });
    if (typeof global.fecharModal === 'function') global.fecharModal('smmPesqBuilderBackdropV53');
    else document.getElementById('smmPesqBuilderBackdropV53')?.classList.remove('open');
    toast(`✅ Pesquisa salva e publicada no link "?link=${saved.slug}"!`);
  }

  function restaurarConfigPesquisaPadraoV53() {
    _pesqBuilderDraftQuestionsV53 = JSON.parse(JSON.stringify(DEFAULT_SURVEY_CFG_V53.questions));
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    const setC = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };
    setV('pesqCfgSlugInV53', DEFAULT_SURVEY_CFG_V53.slug);
    setV('pesqCfgLabelInV53', DEFAULT_SURVEY_CFG_V53.linkLabel);
    setV('pesqCfgColorInV53', DEFAULT_SURVEY_CFG_V53.accentColor);
    setV('pesqCfgTitleInV53', DEFAULT_SURVEY_CFG_V53.title);
    setV('pesqCfgSubInV53', DEFAULT_SURVEY_CFG_V53.subtitle);
    setV('pesqCfgThankTitleInV53', DEFAULT_SURVEY_CFG_V53.thankYouTitle);
    setV('pesqCfgThankMsgInV53', DEFAULT_SURVEY_CFG_V53.thankYouMsg);
    setC('pesqCfgAskReqChkV53', DEFAULT_SURVEY_CFG_V53.askRequesterOnGeneral);
    setC('pesqCfgAskProdChkV53', DEFAULT_SURVEY_CFG_V53.askProductsOnGeneral);
    setC('pesqCfgAskPerChkV53', DEFAULT_SURVEY_CFG_V53.askPeriodOnGeneral);
    renderizarListaPerguntasBuilderV53();
    atualizarPreviaUrlBuilderV53();
    toast('↺ Formulário restaurado ao padrão (clique em Salvar & Publicar Link para aplicar).');
  }

  async function gerarLinkPesquisaAtendimentoV53(attId) {
    const sec = getSecData();
    const it = (sec?.clientStats || []).find(x => x && x.id === attId);
    if (!it) return null;
    if (!it.surveyToken || !String(it.surveyToken).startsWith(PESQ_PREFIX)) {
      it.surveyToken = PESQ_PREFIX + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
    }
    if (!it.surveyStatus || it.surveyStatus === 'NAO_ENVIADA') it.surveyStatus = 'AGUARDANDO';

    const cfg = obterConfigPesquisaV53();
    const envelope = {
      kind: 'PESQUISA_ATENDIMENTO',
      status: 'ABERTA',
      attId: it.id,
      requester: it.requester || 'Solicitante',
      requestDate: it.requestDate || it.date || '',
      sentDate: it.sentDate || it.date || '',
      period: it.period || '',
      products: Object.keys(it.types || {}),
      slaDias: obterSlaDiasUteisAtendV53(),
      surveyConfig: cfg,
      respondedAt: it.surveyRespondedAt || '',
      rating: it.avaliacaoCliente || null,
      prazoOk: it.surveyPrazoPercebido || null,
      comment: it.avaliacaoObs || ''
    };

    if (typeof global.chamarRpcSupabase === 'function') {
      const rpc = await global.chamarRpcSupabase('smm_save_public_sheet', { p_room_id: it.surveyToken, p_state_json: envelope });
      if (!rpc?.ok) {
        toast(`⚠️ Link criado localmente, mas houve erro ao publicar pesquisa: ${rpc?.error || 'sem nuvem'}`);
      }
    }
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem();
    if (typeof global.renderizarEstatisticasAtendimento === 'function') global.renderizarEstatisticasAtendimento();

    const url = montarUrlPesquisaPublicaV53(it.surveyToken, cfg);
    await copiarLinkMascaradoHtmlV53(
      url,
      `Pesquisa de Satisfação — ${it.requester || 'CH-12.2'}`,
      '🔗 Link mascarado da Pesquisa de Satisfação copiado para enviar ao cliente!'
    );
    return url;
  }

  let _smmPesqSyncInFlightV65 = null;
  let _smmLastPesqSyncTsV65 = 0;

  async function sincronizarRespostasPesquisaAtendimentoV53(silencioso = false) {
    if (silencioso && _smmPesqSyncInFlightV65) return _smmPesqSyncInFlightV65;
    const now = Date.now();
    if (silencioso && _smmLastPesqSyncTsV65 && (now - _smmLastPesqSyncTsV65) < 15000) {
      return 0;
    }
    const run = _sincronizarRespostasPesquisaAtendimentoCoreV65(silencioso).finally(() => {
      if (_smmPesqSyncInFlightV65 === run) _smmPesqSyncInFlightV65 = null;
      _smmLastPesqSyncTsV65 = Date.now();
    });
    _smmPesqSyncInFlightV65 = run;
    return run;
  }

  async function _sincronizarRespostasPesquisaAtendimentoCoreV65(silencioso = false) {
    const sec = getSecData();
    if (!sec) return 0;
    const list = Array.isArray(sec.clientStats) ? sec.clientStats : [];
    if (!Array.isArray(sec.surveyImportedIds)) sec.surveyImportedIds = [];
    if (typeof global.chamarRpcSupabase !== 'function') {
      if (!silencioso) toast('ℹ️ Conecte à nuvem para sincronizar respostas das pesquisas.');
      return 0;
    }

    const cfg = obterConfigPesquisaV53();
    let updated = 0;

    // 1. Tokens individuais em AGUARDANDO
    const pendentes = list.filter(x => x && String(x.surveyToken || '').startsWith(PESQ_PREFIX) && x.surveyStatus === 'AGUARDANDO');
    for (const it of pendentes) {
      try {
        const rpc = await global.chamarRpcSupabase('smm_get_public_sheet', { p_room_id: it.surveyToken });
        const st = rpc?.ok && rpc.data ? rpc.data : null;
        if (st && st.respondedAt) {
          const nota = Number.isFinite(Number(st.rating)) ? Number(st.rating) : extrairNotaIndiceRespostaPesquisaV53(st.answers || {}, cfg);
          if (Number.isFinite(nota)) it.avaliacaoCliente = Math.min(5, Math.max(1, Math.round(nota)));
          if (st.comment) it.avaliacaoObs = String(st.comment).trim();
          if (st.answers) it.surveyAnswers = st.answers;
          const igscR = st.igscRatings || _extrairIgscRatingsDeRespostasV58(st.answers || {}, cfg);
          if (igscR && Object.keys(igscR).length) it.igscRatings = igscR;
          it.surveyPrazoPercebido = st.prazoOk || null;
          it.surveyRespondedAt = st.respondedAt;
          it.surveyStatus = 'RESPONDIDA';
          updated++;
          await global.chamarRpcSupabase('smm_save_public_sheet', {
            p_room_id: it.surveyToken,
            p_state_json: { ...st, status: 'APROVADA' }
          }).catch(() => {});
        }
      } catch (_) {}
    }

    // 2. Respostas enviadas pelo Link Geral Personalizável (v55.5 P0-D: leitura direta autenticada de smm-ficha-pesq-r-%)
    try {
      const seenSet = new Set(sec.surveyImportedIds);
      const normKey = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
      const nowMs = Date.now();
      const collectedMap = new Map();
      const cloudCfg = getCloudCfgV53();
      const authSess = getAuthSessV53();
      const canAuthRest = Boolean(cloudCfg?.url && cloudCfg?.anonKey && authSess?.access_token);

      if (canAuthRest) {
        const supaFetch = (url) => (typeof global.fetchSupabaseComAuthRetrySMM === 'function'
          ? global.fetchSupabaseComAuthRetrySMM(url, {}, { Accept: 'application/json' })
          : fetch(url, {
              headers: typeof global.montarHeadersSupabase === 'function'
                ? global.montarHeadersSupabase(cloudCfg.anonKey, { Accept: 'application/json' })
                : { apikey: cloudCfg.anonKey, Authorization: `Bearer ${authSess.access_token}`, Accept: 'application/json' }
            }));
        const baseRest = cloudCfg.url.replace(/\/+$/, '');
        // 2a) Busca direta de todas as respostas individuais atômicas (smm-ficha-pesq-r-%)
        try {
          const rResp = await supaFetch(`${baseRest}/rest/v1/smm_sync_rooms?room_id=like.smm-ficha-pesq-r-%25&select=room_id,state_json,updated_at&order=updated_at.desc&limit=400`);
          if (rResp?.ok) {
            const rows = await rResp.json();
            (Array.isArray(rows) ? rows : []).forEach(rw => {
              const rid = String(rw?.room_id || rw?.state_json?.respId || '').trim();
              if (!rid || !rw?.state_json || typeof rw.state_json !== 'object') return;
              collectedMap.set(rid, { ...rw.state_json, respId: rid, respondedAt: rw.state_json.respondedAt || rw.updated_at });
            });
          }
        } catch (_) {}
        // 2b) Fallback somente-leitura para eventuais respostas legadas no inbox antigo (anteriores à v55.5)
        try {
          const rLeg = await supaFetch(`${baseRest}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(PESQ_INBOX_ROOM)}&select=state_json&limit=1`);
          if (rLeg?.ok) {
            const legRows = await rLeg.json();
            const legItems = Array.isArray(legRows?.[0]?.state_json?.items) ? legRows[0].state_json.items : [];
            legItems.forEach(item => {
              const rid = String(item?.respId || '').trim();
              if (rid && !collectedMap.has(rid)) collectedMap.set(rid, item);
            });
          }
        } catch (_) {}
      } else if (typeof global.chamarRpcSupabase === 'function') {
        const rpcInbox = await global.chamarRpcSupabase('smm_get_public_sheet', { p_room_id: PESQ_INBOX_ROOM });
        const entries = Array.isArray(rpcInbox?.data?.items) ? rpcInbox.data.items : [];
        entries.forEach(entry => {
          const rid = String(entry?.respId || '').trim();
          if (rid && !collectedMap.has(rid)) collectedMap.set(rid, entry);
        });
      }

      for (const [rid, fullRaw] of collectedMap.entries()) {
        if (!rid || seenSet.has(rid)) continue;
        let full = fullRaw;
        if (!full.answers && !canAuthRest && typeof global.chamarRpcSupabase === 'function') {
          try {
            const rFull = await global.chamarRpcSupabase('smm_get_public_sheet', { p_room_id: rid });
            if (rFull?.ok && rFull.data) full = { ...fullRaw, ...rFull.data };
          } catch (_) {}
        }
        const notaRaw = Number.isFinite(Number(full.rating)) ? Number(full.rating) : extrairNotaIndiceRespostaPesquisaV53(full.answers || {}, cfg);
        const nota = Number.isFinite(notaRaw) ? Math.min(5, Math.max(1, Math.round(notaRaw))) : null;
        const igscRatingsFull = full.igscRatings || _extrairIgscRatingsDeRespostasV58(full.answers || {}, cfg);
        const reqNorm = normKey(full.requester);
        const match = reqNorm
          ? list.find(x => {
              if (!x || x.surveyStatus === 'RESPONDIDA' || Number.isFinite(Number(x.avaliacaoCliente))) return false;
              if (normKey(x.requester) !== reqNorm) return false;
              const dtMs = x.sentDate ? new Date(x.sentDate + 'T12:00:00').getTime() : 0;
              return !dtMs || Math.abs(nowMs - dtMs) <= 35 * 86400000;
            })
          : null;

        if (match) {
          if (nota !== null) match.avaliacaoCliente = nota;
          if (full.comment) match.avaliacaoObs = String(full.comment).trim();
          if (full.answers) match.surveyAnswers = full.answers;
          if (igscRatingsFull && Object.keys(igscRatingsFull).length) match.igscRatings = igscRatingsFull;
          match.surveyPrazoPercebido = full.prazoOk || null;
          match.surveyRespondedAt = full.respondedAt || new Date().toISOString();
          match.surveyRespId = rid;
          match.surveyStatus = 'RESPONDIDA';
        } else {
          const dtIso = String(full.respondedAt || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
          const typesMap = {};
          (Array.isArray(full.products) ? full.products : []).forEach(p => { typesMap[p] = (typesMap[p] || 0) + 1; });
          if (!Object.keys(typesMap).length) typesMap.outro = 1;
          const reqFrom = String(full.periodFrom || '').slice(0, 10);
          const reqTo = String(full.periodTo || '').slice(0, 10);
          const perStr = full.period || ((reqFrom || reqTo) ? `${reqFrom || '...'} a ${reqTo || '...'}` : '');
          list.unshift({
            id: 'att_' + Date.now() + '_' + Math.floor(Math.random() * 999),
            date: dtIso,
            requestDate: reqTo || reqFrom || dtIso,
            sentDate: dtIso,
            businessDays: 0,
            slaLimitDays: obterSlaDiasUteisAtendV53(),
            at: full.respondedAt || new Date().toISOString(),
            requester: String(full.requester || 'Cliente (Pesquisa Anônima)').trim(),
            period: perStr,
            periodFrom: reqFrom,
            periodTo: reqTo,
            filesCount: 1,
            sizeKb: 0,
            types: typesMap,
            requestedProducts: Object.keys(typesMap),
            zipName: '',
            mode: 'PESQUISA_LINK',
            notes: `Link: ${full.linkSlug || cfg.slug}`,
            prazoStatus: full.prazoOk === 'NAO' ? 'ATRASADO' : 'NO_PRAZO',
            tempoRespostaHoras: null,
            avaliacaoCliente: nota,
            avaliacaoObs: String(full.comment || '').trim(),
            igscRatings: igscRatingsFull,
            surveyAnswers: full.answers || {},
            surveyPrazoPercebido: full.prazoOk || null,
            surveyRespondedAt: full.respondedAt || new Date().toISOString(),
            surveyRespId: rid,
            surveyToken: rid,
            surveyStatus: 'RESPONDIDA'
          });
        }
        sec.surveyImportedIds.push(rid);
        seenSet.add(rid);
        updated++;
      }
      if (sec.surveyImportedIds.length > 800) sec.surveyImportedIds = sec.surveyImportedIds.slice(-800);
    } catch (_) {}

    if (updated > 0) {
      if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem();
      if (typeof global.renderizarEstatisticasAtendimento === 'function') global.renderizarEstatisticasAtendimento();
      if (typeof global.renderizarPainelComando === 'function' && document.getElementById('secSubComando')?.classList.contains('active')) {
        global.renderizarPainelComando();
      }
      toast(`⭐ ${updated} pesquisa(s) de satisfação recebida(s) e atualizada(s) automaticamente no Índice SGQ!`);
    } else if (!silencioso) {
      toast('ℹ️ Nenhuma nova resposta de cliente registrada ainda.');
    }
    return updated;
  }

  async function iniciarModoPesquisaPublicaV53(tokenRaw, linkSlugRaw = '') {
    const token = String(tokenRaw || '').trim();
    const linkSlug = sanitizarSlugPesquisaV53(linkSlugRaw || '');
    const isIndividual = Boolean(token && token.startsWith(PESQ_PREFIX) && !token.startsWith(PESQ_PREFIX + 'r-'));
    if (typeof global.cloudSyncCfg === 'undefined' || !global.cloudSyncCfg?.url) {
      if (typeof global.carregarConfigCloudSync === 'function') global.cloudSyncCfg = global.carregarConfigCloudSync();
    }
    ['smmIntroOverlay', 'pinLockOverlay', 'pinLockBackdrop', 'btnSectionLogin'].forEach(id => {
      const el = document.getElementById(id); if (el) el.style.display = 'none';
    });
    document.querySelectorAll('header.topbar, .views-host, #smmDesktopSidebar, #smmMobileBottomNav').forEach(el => { el.style.display = 'none'; });
    const host = document.getElementById('adestPublicHost');
    if (!host) return;
    host.classList.add('active');

    let remoteCfg = null;
    if (typeof global.chamarRpcSupabase === 'function') {
      try {
        const rpcCfg = await global.chamarRpcSupabase('smm_get_public_sheet', { p_room_id: PESQ_CFG_ROOM });
        if (rpcCfg?.ok && rpcCfg.data) remoteCfg = rpcCfg.data;
      } catch (_) {}
    }

    let env = null;
    if (isIndividual && typeof global.chamarRpcSupabase === 'function') {
      const rpc = await global.chamarRpcSupabase('smm_get_public_sheet', { p_room_id: token });
      if (rpc?.ok && rpc.data) env = rpc.data;
      if (!env) {
        host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card smm-pesq-card" style="text-align:center;padding:28px 18px;">
          <h2 style="margin:0 0 8px;">Link de Pesquisa Inválido ou Expirado</h2>
          <p class="smm-pesq-sub">Solicite um novo link de avaliação à Seção CH-12.2 (CHM / SMM).</p>
        </div></div>`;
        return;
      }
    }

    const cfg = normalizarConfigPesquisaV53(remoteCfg || env?.surveyConfig || obterConfigPesquisaV53());
    document.title = `${cfg.title} | CHM / SMM`;

    if (env && (env.respondedAt || String(env.status || '').toUpperCase() === 'APROVADA')) {
      host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card smm-pesq-card" style="text-align:center;padding:28px 18px;">
        <div style="font-size:2.2rem;">✅</div>
        <h2 style="margin:8px 0;">Avaliação já registrada — Muito obrigado!</h2>
        <p class="smm-pesq-sub">Sua nota (${esc(env.rating || 5)} ★) foi enviada para o SGQ da Seção CH-12.2.</p>
      </div></div>`;
      return;
    }

    const answers = {};
    (cfg.questions || []).forEach(q => {
      if (q.type === 'stars') answers[q.id] = 5;
      else if (q.type === 'simnao') answers[q.id] = 'SIM';
      else if (q.type === 'conceito3' || q.type === 'escala') answers[q.id] = 'Ótimo';
      else answers[q.id] = '';
    });
    let genRequester = '';
    const genProds = new Set();
    let genPeriodFrom = '';
    let genPeriodTo = '';

    const PROD_OPTS = [
      ['meteoromarinha', '🌊 Meteoromarinha'],
      ['avisos', '⚠️ Avisos de Mau Tempo'],
      ['carta_sinotica', '🗺️ Cartas Sinóticas'],
      ['outro', '📎 Outros']
    ];

    const render = (doneMsg = '') => {
      if (doneMsg) {
        host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card smm-pesq-card" style="text-align:center;padding:28px 18px;border-color:${esc(cfg.accentColor)};">
          <div style="font-size:2.4rem;">⭐</div>
          <h2 style="margin:8px 0;">${esc(cfg.thankYouTitle || doneMsg)}</h2>
          <p class="smm-pesq-sub">${esc(cfg.thankYouMsg)}</p>
        </div></div>`;
        return;
      }

      const infoBlock = isIndividual
        ? `<div class="smm-pesq-info">
            <div><strong>Solicitante / OM:</strong> ${esc(env.requester || '—')}</div>
            <div><strong>Solicitação:</strong> ${esc(env.requestDate || '—')} • <strong>Envio:</strong> ${esc(env.sentDate || '—')}${env.period ? ` • <strong>Período:</strong> ${esc(env.period)}` : ''}</div>
          </div>`
        : `<div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
            ${cfg.askRequesterOnGeneral ? `<div class="field"><label for="pesqGenReqInV53">Cliente (opcional)${cfg.requireRequesterOnGeneral ? ' *' : ''}</label><input id="pesqGenReqInV53" class="adest-pub-input" type="text" value="${esc(genRequester)}" placeholder="Nome / OM / Organização (opcional)..." /></div>` : ''}
            ${cfg.askProductsOnGeneral ? `<div><div class="smm-pesq-qtitle" style="font-size:0.83rem;margin-bottom:6px;">Produto(s) Recebido(s)</div><div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${PROD_OPTS.map(([k, lbl]) => `<button type="button" data-pgen-prod="${k}" class="smm-pesq-choice ${genProds.has(k) ? 'is-active' : ''}" style="min-height:38px;padding:6px 11px;font-size:0.82rem;${genProds.has(k) ? `border-color:${esc(cfg.accentColor)};` : ''}">${lbl}</button>`).join('')}
            </div></div>` : ''}
            ${cfg.askPeriodOnGeneral ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div class="field"><label for="pesqGenPerFromV53">Período Solicitado (De)</label><input id="pesqGenPerFromV53" class="adest-pub-input" type="date" value="${esc(genPeriodFrom)}" /></div>
              <div class="field"><label for="pesqGenPerToV53">Período Solicitado (Até)</label><input id="pesqGenPerToV53" class="adest-pub-input" type="date" value="${esc(genPeriodTo)}" /></div>
            </div>` : ''}
          </div>`;

      const qBlocks = (cfg.questions || []).map((q, idx) => {
        const num = idx + 1;
        const reqMark = q.required ? ' *' : '';
        if (q.type === 'stars') {
          const val = Number(answers[q.id]) || 0;
          return `<div style="margin-bottom:14px;">
            <div class="smm-pesq-qtitle">${num}. ${esc(q.label)}${reqMark}</div>
            <div style="display:flex;gap:8px;justify-content:space-between;">
              ${[1, 2, 3, 4, 5].map(n => `<button type="button" data-pq-ans="${esc(q.id)}" data-pq-val="${n}" class="smm-pesq-choice is-star ${val >= n ? 'is-active' : ''}" style="flex:1;min-height:48px;border-radius:10px;font-size:1.1rem;">${n} ★</button>`).join('')}
            </div>
          </div>`;
        }
        if (q.type === 'simnao') {
          const val = String(answers[q.id] || '');
          return `<div style="margin-bottom:14px;">
            <div class="smm-pesq-qtitle">${num}. ${esc(q.label)}${reqMark}</div>
            <div style="display:flex;gap:8px;">
              <button type="button" data-pq-ans="${esc(q.id)}" data-pq-val="SIM" class="smm-pesq-choice is-sim ${val === 'SIM' ? 'is-active' : ''}" style="flex:1;min-height:44px;border-radius:9px;">✅ Sim</button>
              <button type="button" data-pq-ans="${esc(q.id)}" data-pq-val="NAO" class="smm-pesq-choice is-nao ${val === 'NAO' ? 'is-active' : ''}" style="flex:1;min-height:44px;border-radius:9px;">⏳ Não</button>
            </div>
          </div>`;
        }
        if (q.type === 'conceito3' || q.type === 'escala' || q.type === 'opcoes') {
          const opts = q.type === 'conceito3' ? ['Ótimo', 'Regular', 'Ruim'] : (q.type === 'escala' ? ['Ótimo', 'Bom', 'Regular', 'Ruim'] : (q.options?.length ? q.options : ['Ótimo', 'Regular', 'Ruim']));
          const val = String(answers[q.id] || '');
          return `<div style="margin-bottom:14px;">
            <div class="smm-pesq-qtitle">${num}. ${esc(q.label)}${reqMark}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${opts.map(op => `<button type="button" data-pq-ans="${esc(q.id)}" data-pq-val="${esc(op)}" class="smm-pesq-choice ${val === op ? 'is-active' : ''}" style="flex:1 1 90px;min-height:44px;border-radius:9px;padding:6px 10px;${val === op ? `border-color:${esc(cfg.accentColor)};` : ''}">${esc(op)}</button>`).join('')}
            </div>
          </div>`;
        }
        return `<div class="field" style="margin-bottom:14px;">
          <label for="pqTxt_${esc(q.id)}">${num}. ${esc(q.label)}${reqMark}</label>
          <textarea id="pqTxt_${esc(q.id)}" data-pq-txt="${esc(q.id)}" class="adest-pub-input" rows="3" placeholder="Escreva sua resposta...">${esc(answers[q.id] || '')}</textarea>
        </div>`;
      }).join('');

      host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card smm-pesq-card" style="max-width:560px;margin:0 auto;border-top:4px solid ${esc(cfg.accentColor)};">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
          <img class="crest-ch122-img" style="width:52px;height:52px;" src="assets/icons/icon-192.png" alt="Brasão CH-12.2" />
          <div>
            <div style="font-size:0.74rem;font-weight:800;color:${esc(cfg.accentColor)};">CHM • SERVIÇO METEOROLÓGICO MARINHO</div>
            <h2 style="margin:2px 0 0;font-size:1.1rem;">${esc(cfg.title)}</h2>
          </div>
        </div>
        <p class="smm-pesq-sub">${esc(cfg.subtitle)}</p>
        ${infoBlock}
        ${qBlocks}
        <button type="button" id="btnEnviarPesquisaPubV53" class="adest-pub-btn" style="width:100%;padding:14px;background:#10b981;color:#042f2e;font-weight:900;border-radius:10px;border:0;cursor:pointer;">📤 Enviar Avaliação</button>
      </div></div>`;

      const captureInputs = () => {
        const rq = document.getElementById('pesqGenReqInV53');
        if (rq) genRequester = rq.value;
        const pf = document.getElementById('pesqGenPerFromV53');
        if (pf) genPeriodFrom = pf.value;
        const pt = document.getElementById('pesqGenPerToV53');
        if (pt) genPeriodTo = pt.value;
        host.querySelectorAll('[data-pq-txt]').forEach(t => {
          answers[t.getAttribute('data-pq-txt')] = t.value;
        });
      };

      host.querySelectorAll('[data-pgen-prod]').forEach(b => b.addEventListener('click', () => {
        captureInputs();
        const k = b.getAttribute('data-pgen-prod');
        if (genProds.has(k)) genProds.delete(k); else genProds.add(k);
        render();
      }));
      host.querySelectorAll('[data-pq-ans]').forEach(b => b.addEventListener('click', () => {
        captureInputs();
        const qid = b.getAttribute('data-pq-ans');
        const val = b.getAttribute('data-pq-val');
        answers[qid] = /^\d+$/.test(val) ? Number(val) : val;
        render();
      }));
      host.querySelector('#btnEnviarPesquisaPubV53')?.addEventListener('click', async () => {
        const btnSend = host.querySelector('#btnEnviarPesquisaPubV53');
        if (btnSend && btnSend.disabled) return;
        captureInputs();
        if (!isIndividual && cfg.askRequesterOnGeneral && cfg.requireRequesterOnGeneral && !String(genRequester || '').trim()) {
          toast('⚠️ Informe seu Nome / OM / Organização antes de enviar.');
          document.getElementById('pesqGenReqInV53')?.focus();
          return;
        }
        const missingReq = (cfg.questions || []).find(q => q.required && (answers[q.id] === undefined || answers[q.id] === null || String(answers[q.id]).trim() === ''));
        if (missingReq) {
          toast(`⚠️ Responda a pergunta obrigatória: "${missingReq.label}".`);
          return;
        }
        const rating = extrairNotaIndiceRespostaPesquisaV53(answers, cfg) || 5;
        const igscRatings = _extrairIgscRatingsDeRespostasV58(answers, cfg);
        const prazoQ = (cfg.questions || []).find(q => q.id === 'q_prazo' || q.type === 'simnao');
        const prazoOk = prazoQ && answers[prazoQ.id] ? String(answers[prazoQ.id]) : 'SIM';
        const txtQ = (cfg.questions || []).find(q => q.type === 'texto');
        const obs = txtQ ? String(answers[txtQ.id] || '').trim() : '';
        const respondedAt = new Date().toISOString();

        if (!global.cloudSyncCfg?.url && typeof global.carregarConfigCloudSync === 'function') {
          try { global.cloudSyncCfg = global.carregarConfigCloudSync(); } catch (_) {}
        }

        if (btnSend) { btnSend.disabled = true; btnSend.textContent = '⏳ Registrando avaliação...'; }
        try {
          if (isIndividual) {
            const payload = {
              ...env,
              rating,
              igscRatings,
              prazoOk,
              comment: obs,
              answers,
              respondedAt,
              status: 'APROVADA'
            };
            if (typeof global.chamarRpcSupabase === 'function') {
              const rpc = await global.chamarRpcSupabase('smm_save_public_sheet', { p_room_id: token, p_state_json: payload });
              if (!rpc?.ok) {
                toast(`⚠️ Falha ao registrar resposta: ${rpc?.error || `HTTP ${rpc?.status || 0}`}`);
                return;
              }
            }
            try {
              const bc = new BroadcastChannel('smm_pesq_sync_v53');
              bc.postMessage({ type: 'NEW_RESPONSE', roomId: token, at: respondedAt });
              bc.close();
            } catch (_) {}
            render(cfg.thankYouTitle);
            return;
          }

          const respId = `${PESQ_PREFIX}r-${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
          const perStr = (genPeriodFrom || genPeriodTo) ? `${genPeriodFrom || '...'} a ${genPeriodTo || '...'}` : '';
          const payload = {
            kind: 'PESQUISA_RESPOSTA_GERAL',
            respId,
            linkSlug: linkSlug || cfg.slug,
            requester: String(genRequester || 'Cliente (Pesquisa Pública)').trim(),
            products: Array.from(genProds),
            period: perStr,
            periodFrom: genPeriodFrom,
            periodTo: genPeriodTo,
            rating,
            igscRatings,
            prazoOk,
            comment: obs,
            answers,
            respondedAt,
            status: 'APROVADA'
          };
          if (typeof global.chamarRpcSupabase === 'function') {
            // v55.5 P0-D: RPC append-only isolada (sem ler nem gravar PESQ_INBOX_ROOM no cliente público)
            let rpcR = await global.chamarRpcSupabase('smm_submit_survey_response', { p_resp_id: respId, p_state_json: payload });
            const missingRpc = !rpcR?.ok && (
              Number(rpcR?.status) === 404
              || /PGRST202|could not find the function|does not exist|not found/i.test(String(rpcR?.error || ''))
            );
            if (missingRpc) {
              rpcR = await global.chamarRpcSupabase('smm_save_public_sheet', { p_room_id: respId, p_state_json: payload });
            }
            if (!rpcR?.ok) {
              toast(`⚠️ Falha ao registrar resposta: ${rpcR?.error || `HTTP ${rpcR?.status || 0}`}`);
              return;
            }
          }
          try {
            const bc = new BroadcastChannel('smm_pesq_sync_v53');
            bc.postMessage({ type: 'NEW_RESPONSE', roomId: respId, at: respondedAt });
            bc.close();
          } catch (_) {}
          render(cfg.thankYouTitle);
        } finally {
          if (btnSend && btnSend.isConnected) {
            btnSend.disabled = false;
            btnSend.textContent = '📤 Enviar Avaliação';
          }
        }
      });
    };
    render();
  }

  function resumoTrimestralAtendimentoV53(list, slaDias) {
    const map = {};
    TRI_LABELS.forEach(t => { map[t] = { tri: t, total: 0, noPrazo: 0, atrasado: 0, mesmoDia: 0, ate2Dias: 0, maior2Dias: 0, somaNotas: 0, qtdNotas: 0, satisfeitos: 0 }; });
    (list || []).forEach(x => {
      const refDt = x.requestDate || x.date || '';
      const contatoDt = x.initialContactDate || x.sentDate || x.date || '';
      const mm = Number(String(refDt).slice(5, 7));
      const tri = (typeof global.obterTrimestreMesNumero === 'function')
        ? global.obterTrimestreMesNumero(mm || 1)
        : (mm === 12 || mm <= 2 ? '1º TRI' : mm <= 5 ? '2º TRI' : mm <= 8 ? '3º TRI' : '4º TRI');
      const b = map[tri] || map['1º TRI'];
      b.total++;
      const du = calcularDiasUteisEntreDatasV53(refDt, contatoDt);
      const cls = x.prazoStatus || (du <= slaDias ? 'NO_PRAZO' : 'ATRASADO');
      if (cls === 'ATRASADO') {
        b.atrasado++;
        b.maior2Dias++;
      } else {
        b.noPrazo++;
        if (du === 0) b.mesmoDia++;
        else b.ate2Dias++;
      }
      if (typeof global.extrairContagemIgscItemV58 === 'function') {
        const c = global.extrairContagemIgscItemV58(x);
        if (c.total > 0) {
          b.qtdNotas += c.total;
          b.satisfeitos += (c.otimo + c.regular);
        }
      }
    });
    return map;
  }

  function abrirPreviaFichaOficialAtendimentoV53(cicloAno = 'ALL', triFiltro = 'ALL', indKey = 'ITREC') {
    if (typeof global.abrirPreviaFichaIdOficialSMM === 'function') {
      const cur = obterCicloETriAtualSGQV53();
      const anoNum = (cicloAno && cicloAno !== 'ALL' && Number.isFinite(Number(cicloAno))) ? Number(cicloAno) : cur.cicloAtual;
      const parsedTri = triFiltro && triFiltro !== 'ALL' ? Number(String(triFiltro).replace(/\D/g, '')) : 0;
      const triNum = (parsedTri >= 1 && parsedTri <= 4) ? parsedTri : (cur.triAtualNum || 1);
      const targetInd = indKey === 'IGSC' ? 'IGSC' : 'ITREC';
      return global.abrirPreviaFichaIdOficialSMM(targetInd, anoNum, triNum);
    }
    const sec = getSecData();
    const sla = obterSlaDiasUteisAtendV53();
    const all = Array.isArray(sec?.clientStats) ? sec.clientStats : [];
    const list = all.filter(x => {
      const d = x.requestDate || x.date || '';
      if (cicloAno !== 'ALL' && typeof global.obterCicloSgqDataISO === 'function') {
        if (String(global.obterCicloSgqDataISO(d)) !== String(cicloAno)) return false;
      } else if (cicloAno !== 'ALL' && !String(d).startsWith(String(cicloAno))) {
        return false;
      }
      return true;
    });
    const trisVis = obterTrimestresDisponiveisCicloSGQV53(cicloAno);
    const resumo = resumoTrimestralAtendimentoV53(list, sla);
    const cols = triFiltro !== 'ALL' ? [triFiltro] : trisVis;
    const feidRefsAt = typeof global.obterRefsFeidSMM === 'function' ? global.obterRefsFeidSMM() : {};
    const feidCfg = typeof global.obterMetasFeidSMM === 'function' ? global.obterMetasFeidSMM() : { feidRef: 'FEID 10-02/2016', ITREC: 98, IGSC: 90 };
    const refAtStr = feidRefsAt.ITREC || 'FEID 10-02/2016';
    const metaItrecPct = feidCfg.ITREC ?? 98;
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Ficha Oficial SGQ — Atendimento ao Cliente (ITREC)</title>
      <style>body{font-family:Calibri,Arial,sans-serif;padding:28px;color:#0f172a;background:#fff;max-width:940px;margin:0 auto;}
      h1{font-size:17px;text-align:center;margin:0 0 4px;} .sub{text-align:center;font-size:12px;color:#475569;margin-bottom:14px;}
      table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px;}
      th,td{border:1px solid #94a3b8;padding:7px 9px;text-align:center;} th{background:#1b365d;color:#fff;} td:first-child{text-align:left;font-weight:700;}
      @media print{button{display:none!important;}}</style></head><body>
      <div style="text-align:right;margin-bottom:8px;"><button onclick="window.print()">🖨️ Imprimir / Salvar PDF</button></div>
      <h1>MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA (CH-10 / CH-12.2)</h1>
      <div class="sub">QUADRO OFICIAL SGQ — ATENDIMENTO AO CLIENTE (ITREC ≤ ${sla} DIAS ÚTEIS • META ${esc(refAtStr)}: ≥ ${metaItrecPct}% • CICLO ${esc(cicloAno === 'ALL' ? 'CONSOLIDADO' : cicloAno)})</div>
      <table><thead><tr><th>INDICADOR / MÉTRICA</th>${cols.map(t => `<th>${esc(TRI_FULL_DESC[t] || t)}</th>`).join('')}</tr></thead><tbody>
        <tr><td>Solicitações Recebidas</td>${cols.map(t => `<td>${resumo[t]?.total ?? 0}</td>`).join('')}</tr>
        <tr><td>Atendidas no Prazo (≤ ${sla} d.u.)</td>${cols.map(t => `<td>${resumo[t]?.noPrazo ?? 0}</td>`).join('')}</tr>
        <tr><td>Fora do Prazo (&gt; ${sla} d.u.)</td>${cols.map(t => `<td>${resumo[t]?.atrasado ?? 0}</td>`).join('')}</tr>
        <tr><td>ITREC (% No Prazo)</td>${cols.map(t => {
          const b = resumo[t];
          return `<td>${b && b.total ? ((b.noPrazo / b.total) * 100).toFixed(1) + '%' : '—'}</td>`;
        }).join('')}</tr>
        <tr><td>IGSC — Respostas (Ótimo / Regular)</td>${cols.map(t => {
          const b = resumo[t];
          return `<td>${b && b.qtdNotas ? b.satisfeitos + ' / ' + b.qtdNotas : '—'}</td>`;
        }).join('')}</tr>
        <tr><td>IGSC (% Satisfeitos)</td>${cols.map(t => {
          const b = resumo[t];
          return `<td>${b && b.qtdNotas ? ((b.satisfeitos / b.qtdNotas) * 100).toFixed(1) + '%' : '—'}</td>`;
        }).join('')}</tr>
      </tbody></table>
      <p style="font-size:11px;color:#475569;">Prévia estruturada no padrão SGQ A4 — pronta para receber o modelo oficial definitivo da Seção CH-12.2.</p>
      </body></html>`;
    const w = window.open('', '_blank', 'width=980,height=720');
    if (w) { w.document.write(html); w.document.close(); }
    else if (typeof global.baixarArquivo === 'function') global.baixarArquivo(`FICHA_ATENDIMENTO_SGQ_${cicloAno}.html`, html, 'text/html;charset=utf-8');
  }

  // --------------------------------------------------------------------------
  // 5. POPUP GLOBAL DO PARECER COMPLETO DA IA NA AUDITORIA (ANEXO 6)
  // --------------------------------------------------------------------------

  function garantirModalParecerIaDOM() {
    if (typeof document === 'undefined') return null;
    let bd = document.getElementById('smmIaParecerBackdropV53');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'smmIaParecerBackdropV53';
    bd.className = 'smm-ia-parecer-backdrop';
    bd.innerHTML = `
      <div class="smm-ia-parecer-modal" role="dialog" aria-modal="true" aria-labelledby="smmIaParecerTitleV53">
        <div class="smm-ia-parecer-head">
          <div>
            <div style="font-size:0.72rem;font-weight:800;color:var(--accent);text-transform:uppercase;">✨ Análise Concluída pela IA Gemini</div>
            <h3 id="smmIaParecerTitleV53" style="margin:2px 0 0;font-size:1.0rem;">Parecer Técnico — Auditoria</h3>
          </div>
          <button type="button" class="modal-close" onclick="fecharPopupParecerAuditoriaIAV53()" aria-label="Fechar">✕</button>
        </div>
        <div id="smmIaParecerBodyV53" class="smm-ia-parecer-body"></div>
        <div class="smm-ia-parecer-foot">
          <button type="button" class="btn btn-sm btn-ghost" onclick="fecharPopupParecerAuditoriaIAV53()">Fechar</button>
          <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="aplicarParecerIaNaAuditoriaV53()">✅ Aplicar na Auditoria</button>
        </div>
      </div>`;
    bd.addEventListener('click', e => { if (e.target === bd) fecharPopupParecerAuditoriaIAV53(); });
    document.body.appendChild(bd);
    return bd;
  }

  /** Abre o parecer completo da IA acima de qualquer aba ou modal aberto. */
  function exibirPopupParecerAuditoriaIAV53(ctxSnap, iaObj) {
    _iaParecerAtual = { ctx: ctxSnap || {}, obj: iaObj || {} };
    const bd = garantirModalParecerIaDOM();
    if (!bd) return;
    const titleEl = document.getElementById('smmIaParecerTitleV53');
    const bodyEl = document.getElementById('smmIaParecerBodyV53');
    const cls = String(iaObj?.classificacao_sugerida || 'INCORRETO').toUpperCase();
    const badgeCls = cls.includes('CORRETO') && !cls.includes('INCORRETO') ? 'badge-success'
      : (cls.includes('ACEIT') ? 'badge-info' : (cls.includes('NAO') || cls.includes('NÃO') ? 'badge-muted' : 'badge-danger'));
    if (titleEl) titleEl.textContent = `Parecer IA — ${ctxSnap?.tituloCurto || 'Item Auditado'}`;
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:0.78rem;color:var(--text-muted);font-weight:700;">Classificação recomendada:</span>
          <span class="badge ${badgeCls}" style="font-size:0.80rem;">${esc(cls)}</span>
        </div>
        <div class="smm-ia-parecer-box">
          <div class="smm-ia-parecer-lbl">Parecer / Justificativa Técnica Completa</div>
          <div class="smm-ia-parecer-txt">${esc(iaObj?.justificativa || 'A IA não retornou justificativa detalhada.')}</div>
        </div>
        ${iaObj?.evidencia ? `<div class="smm-ia-parecer-box">
          <div class="smm-ia-parecer-lbl">Evidência / Fonte Comprobatória Sugerida</div>
          <div class="smm-ia-parecer-txt">${esc(iaObj.evidencia)}</div>
        </div>` : ''}`;
    }
    bd.classList.add('open');
  }

  function fecharPopupParecerAuditoriaIAV53() {
    document.getElementById('smmIaParecerBackdropV53')?.classList.remove('open');
  }

  function aplicarParecerIaNaAuditoriaV53() {
    const cur = _iaParecerAtual;
    fecharPopupParecerAuditoriaIAV53();
    if (!cur?.ctx?.itemId) return;
    const isOpen = Boolean(document.getElementById('smmQuickAuditBackdropV50')?.classList.contains('open'));
    if (!isOpen && typeof global.abrirModalAuditoriaErroImediatoV50 === 'function') {
      global.abrirModalAuditoriaErroImediatoV50(cur.ctx.modulo, cur.ctx.runId, cur.ctx.rowIdx, cur.ctx.paramSigla, cur.ctx.itemId);
    }
    if (typeof global._aplicarRascunhoIaQuickAuditDOMV52 === 'function') {
      global._aplicarRascunhoIaQuickAuditDOMV52(cur.obj);
    }
    toast('✨ Parecer da IA aplicado no formulário de Auditoria — clique em Confirmar / Salvar para gravar.');
  }

  // --------------------------------------------------------------------------
  // 6. JANELAS / MODAIS EXPANSÍVEIS EM TODO O SISTEMA (v53.1)
  // --------------------------------------------------------------------------
  const MODAL_SELECTORS_V53 = [
    '.std-modal:not(.section-ws-modal)',
    '.alert-modal',
    '.briefing-modal',
    '.cnpa-archive-modal',
    '.smm-quick-search-modal',
    '.smm-ai-help-modal',
    '.smm-mil-dossier-modal',
    '.smm-quick-audit-modal',
    '.smm-ia-parecer-modal',
    '.smm-lb-modal'
  ].join(', ');

  function encontrarCabecalhoEFecharModalV53(modalEl) {
    if (!modalEl || !modalEl.querySelector) return { head: null, closeBtn: null };
    const head = modalEl.querySelector('.std-modal-head, .smm-quick-audit-head, .smm-ia-parecer-head, .smm-qs-head, .smm-ai-help-head, .smm-mil-dossier-head, .smm-lb-head');
    const searchScope = head || modalEl.firstElementChild || modalEl;
    const btns = Array.from(searchScope.querySelectorAll('button'));
    const closeBtn = btns.find(b => {
      if (b.classList?.contains('smm-modal-expand-btn-v53')) return false;
      const txt = String(b.textContent || '').trim();
      const cls = String(b.className || '');
      const onclk = String(b.getAttribute('onclick') || '');
      const aria = String(b.getAttribute('aria-label') || '');
      return txt === '✕' || txt === '×' || cls.includes('modal-close') || /fechar|close/i.test(onclk + ' ' + aria);
    }) || null;
    return { head: head || (closeBtn ? closeBtn.parentElement : null), closeBtn };
  }

  /** Expande ou restaura qualquer janela/modal do sistema evitando rolagem apertada. */
  function alternarExpandirModalV53(modalEl, btnEl = null) {
    if (!modalEl || !modalEl.classList) return false;
    const expandir = !modalEl.classList.contains('smm-modal-expanded-v53');
    modalEl.style.width = '';
    modalEl.style.height = '';
    modalEl.classList.toggle('smm-modal-expanded-v53', expandir);

    modalEl.querySelectorAll('[style*="max-height"]').forEach(el => {
      if (el === modalEl) return;
      if (expandir) {
        if (el.dataset && !el.dataset.smmOrigMaxH) el.dataset.smmOrigMaxH = el.style.maxHeight || '';
        el.style.maxHeight = 'none';
      } else if (el.dataset && el.dataset.smmOrigMaxH !== undefined) {
        el.style.maxHeight = el.dataset.smmOrigMaxH;
      }
    });

    const btn = btnEl || modalEl.querySelector('.smm-modal-expand-btn-v53');
    if (btn) {
      btn.textContent = expandir ? '🗗' : '⛶';
      btn.title = expandir ? 'Restaurar tamanho padrão da janela' : 'Expandir janela para visualizar tudo sem barra de rolagem';
      btn.setAttribute('aria-expanded', expandir ? 'true' : 'false');
    }
    return expandir;
  }

  /** Injeta botão ⛶ e duplo clique no cabeçalho de todos os modais no escopo. */
  function decorarModaisExpansiveisV53(root = null) {
    const scope = root || (typeof document !== 'undefined' ? document : null);
    if (!scope || typeof scope.querySelectorAll !== 'function') return 0;
    const list = [];
    if (typeof scope.matches === 'function' && scope.matches(MODAL_SELECTORS_V53)) list.push(scope);
    scope.querySelectorAll(MODAL_SELECTORS_V53).forEach(m => list.push(m));

    let added = 0;
    list.forEach(modalEl => {
      if (!modalEl || modalEl.dataset?.smmExpandReady === '1') return;
      const { head, closeBtn } = encontrarCabecalhoEFecharModalV53(modalEl);
      if (!head) return;
      if (modalEl.dataset) modalEl.dataset.smmExpandReady = '1';

      let expBtn = head.querySelector('.smm-modal-expand-btn-v53');
      if (!expBtn && typeof document !== 'undefined' && typeof document.createElement === 'function') {
        expBtn = document.createElement('button');
        expBtn.type = 'button';
        expBtn.className = 'smm-modal-expand-btn-v53';
        expBtn.textContent = '⛶';
        expBtn.title = 'Expandir janela para visualizar tudo sem barra de rolagem';
        expBtn.setAttribute('aria-label', 'Expandir ou restaurar janela');
        expBtn.setAttribute('aria-expanded', 'false');
        expBtn.addEventListener('click', ev => {
          ev.stopPropagation();
          alternarExpandirModalV53(modalEl, expBtn);
        });

        if (closeBtn && closeBtn.parentNode === head && head.children && head.children.length <= 2) {
          const wrap = document.createElement('span');
          wrap.className = 'smm-modal-head-ctrl-v53';
          head.insertBefore(wrap, closeBtn);
          wrap.appendChild(expBtn);
          wrap.appendChild(closeBtn);
        } else if (closeBtn && closeBtn.parentNode) {
          closeBtn.parentNode.insertBefore(expBtn, closeBtn);
        } else {
          head.appendChild(expBtn);
        }
        added++;
      }

      if (head.dataset && head.dataset.smmDblBind !== '1') {
        head.dataset.smmDblBind = '1';
        head.addEventListener('dblclick', ev => {
          if (ev?.target?.closest?.('button, input, select, a, textarea')) return;
          alternarExpandirModalV53(modalEl, expBtn);
        });
      }
    });
    return added;
  }

  let _modalExpandObsInstalled = false;
  function instalarModaisExpansiveisUniversaisV53() {
    if (typeof document === 'undefined' || _modalExpandObsInstalled) return;
    _modalExpandObsInstalled = true;
    const run = () => decorarModaisExpansiveisV53(document);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', run);
    } else {
      run();
    }
    if (typeof MutationObserver === 'function' && document.body) {
      const ignoreSel = '#smmTaskProgressHud, #smmCompLiveMonitorV50, #smmCompLiveLogV50, #secAvisosKpis, #secMeteoroKpis, #secAvisosResultBody, #secMeteoroResultBody, #secAvisosProgress, #secMeteoroProgress, #clockLocal, #clockZulu, #toastWrap, #chatMessages, #smmGuideTooltip, #scheduledList, #mmContent, #eventsList, #secGraficosContainer, #secComandoContainer, #secAtendimentoContainer, #subMouraSheetsBody, #smmManualListV64, #smmManualDetailV64, #viewSinotica, #secFilesTableBody, #smmChart3dTooltipV65';
      const pendingModals = new Set();
      let obsTimer = null;
      const obs = new MutationObserver(mutations => {
        for (let i = 0; i < mutations.length; i++) {
          const mut = mutations[i];
          const tgt = mut.target;
          if (tgt && typeof tgt.closest === 'function' && tgt.closest(ignoreSel)) continue;
          const added = mut.addedNodes;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (!node || node.nodeType !== 1) continue;
            if (typeof node.closest === 'function' && node.closest(ignoreSel)) continue;
            const isBodyModal = node.parentElement === document.body || node.classList?.contains('modal-backdrop') || node.classList?.contains('std-modal');
            if (!isBodyModal && !node.matches?.(MODAL_SELECTORS_V53)) continue;
            if ((typeof node.matches === 'function' && node.matches(MODAL_SELECTORS_V53)) ||
                (typeof node.querySelector === 'function' && node.querySelector(MODAL_SELECTORS_V53))) {
              pendingModals.add(node);
            }
          }
        }
        if (!pendingModals.size || obsTimer) return;
        obsTimer = setTimeout(() => {
          obsTimer = null;
          const batch = Array.from(pendingModals);
          pendingModals.clear();
          batch.forEach(r => {
            if (r && r.isConnected) decorarModaisExpansiveisV53(r);
          });
        }, 180);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }
  instalarModaisExpansiveisUniversaisV53();

  // --------------------------------------------------------------------------
  // 7. MODELO DE E-MAIL PADRÃO DE RESPOSTA NO ATENDIMENTO AO CLIENTE (v53.2)
  // --------------------------------------------------------------------------
  const ATEND_EMAIL_TPL_LS_KEY_V53 = 'smm_atend_email_tpl_v53';
  const ATEND_EMAIL_TAGS_V53 = [
    ['{{SOLICITANTE}}', 'Solicitante / OM'],
    ['{{DATA}}', 'Data de hoje'],
    ['{{PERIODO}}', 'Período solicitado'],
    ['{{PRODUTOS}}', 'Produtos solicitados'],
    ['{{QTD}}', 'Qtd de arquivos'],
    ['{{LISTA_ARQUIVOS}}', 'Lista numerada dos arquivos'],
    ['{{NOME_LINK_PESQUISA}}', 'Nome personalizado do link de pesquisa'],
    ['{{LINK_PESQUISA}}', 'URL do Link de Pesquisa de Satisfação']
  ];
  const DEFAULT_ATEND_EMAIL_TPL_V53 = {
    subject: 'MARINHA DO BRASIL — CHM / Seção CH-12.2 | Atendimento ({{SOLICITANTE}})',
    body: [
      'Prezado(a) {{SOLICITANTE}},',
      '',
      'Em atendimento à solicitação encaminhada ({{PRODUTOS}}), seguem os produtos meteorológicos referentes ao período {{PERIODO}} (total de {{QTD}} arquivo(s)):',
      '',
      '{{LISTA_ARQUIVOS}}',
      '',
      'Solicitamos a gentileza de registrar sua avaliação sobre o atendimento e o prazo através do link abaixo ({{NOME_LINK_PESQUISA}}):',
      '{{LINK_PESQUISA}}',
      '',
      'Atenciosamente,',
      'Seção de Previsão Meteorológica (CH-12.2) — Centro de Hidrografia da Marinha (CHM)'
    ].join('\n'),
    includeSurveyLink: true
  };
  let _atendLastFocusedFieldIdV53 = 'atendEmailBodyInV53';

  function obterModeloEmailAtendimentoV53() {
    const sec = getSecData();
    let tpl = sec?.atendEmailTemplate && typeof sec.atendEmailTemplate === 'object' ? sec.atendEmailTemplate : null;
    if (!tpl && typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(ATEND_EMAIL_TPL_LS_KEY_V53);
        if (raw) tpl = JSON.parse(raw);
      } catch (_) {}
    }
    return {
      subject: String(tpl?.subject || DEFAULT_ATEND_EMAIL_TPL_V53.subject),
      body: String(tpl?.body || DEFAULT_ATEND_EMAIL_TPL_V53.body),
      includeSurveyLink: tpl?.includeSurveyLink !== false
    };
  }

  function montarTextoEmailAtendimentoV53({ solicitante = '', periodo = '', produtos = '', arquivos = [], qtd = null, linkPesquisa = '' } = {}) {
    const tpl = obterModeloEmailAtendimentoV53();
    const pesqCfg = obterConfigPesquisaV53();
    const listaArr = Array.isArray(arquivos) ? arquivos : [];
    const qtdReal = qtd !== null && qtd !== undefined ? Number(qtd) : listaArr.length;
    const hojeStr = new Date().toLocaleDateString('pt-BR');
    const listaTxt = listaArr.length ? listaArr.join('\n') : '(Nenhum arquivo listado)';
    const prodTxt = String(produtos || '').trim() || 'Produtos Meteorológicos';
    const rawLink = linkPesquisa || montarUrlPesquisaPublicaV53('', pesqCfg);
    const linkTxt = tpl.includeSurveyLink ? String(rawLink) : '';
    const linkLabelTxt = String(pesqCfg.linkLabel || DEFAULT_SURVEY_CFG_V53.linkLabel);

    const rep = str => String(str || '')
      .replace(/\{\{SOLICITANTE\}\}/g, String(solicitante || 'Solicitante').trim())
      .replace(/\{\{DATA\}\}/g, hojeStr)
      .replace(/\{\{PERIODO\}\}/g, String(periodo || 'Período solicitado').trim())
      .replace(/\{\{PRODUTOS\}\}/g, prodTxt)
      .replace(/\{\{QTD\}\}/g, String(qtdReal))
      .replace(/\{\{LISTA_ARQUIVOS\}\}/g, listaTxt)
      .replace(/\{\{NOME_LINK_PESQUISA\}\}/g, linkLabelTxt)
      .replace(/\{\{LINK_PESQUISA\}\}/g, linkTxt);

    const subject = rep(tpl.subject);
    let body = rep(tpl.body);
    if (!tpl.includeSurveyLink) {
      body = body.replace(/\n{3,}/g, '\n\n').trim();
    }
    return {
      subject,
      body,
      fullText: `Assunto: ${subject}\n\n${body}`
    };
  }

  function inserirVariavelEmailAtendimentoV53(tag) {
    const el = document.getElementById(_atendLastFocusedFieldIdV53) || document.getElementById('atendEmailBodyInV53');
    if (!el) return;
    const start = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
    const end = typeof el.selectionEnd === 'number' ? el.selectionEnd : el.value.length;
    const v = el.value || '';
    el.value = v.slice(0, start) + tag + v.slice(end);
    el.focus();
    const pos = start + tag.length;
    if (typeof el.setSelectionRange === 'function') el.setSelectionRange(pos, pos);
  }

  function garantirModalConfigEmailAtendimentoDOM() {
    if (typeof document === 'undefined') return null;
    let bd = document.getElementById('smmAtendEmailCfgBackdropV53');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'smmAtendEmailCfgBackdropV53';
    bd.className = 'modal-backdrop';
    bd.style.zIndex = '10140';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.addEventListener('click', ev => { if (ev.target === bd && typeof global.fecharModal === 'function') global.fecharModal('smmAtendEmailCfgBackdropV53'); });

    const tagsHtml = ATEND_EMAIL_TAGS_V53.map(([t, desc]) =>
      `<button type="button" class="btn btn-xs btn-ghost" style="border:1px solid var(--border-strong);" title="Inserir ${esc(desc)}" onclick="inserirVariavelEmailAtendimentoV53('${esc(t)}')">+ ${esc(t)}</button>`
    ).join('');

    bd.innerHTML = `
      <div class="std-modal" style="max-width:780px;width:95vw;max-height:92vh;display:flex;flex-direction:column;">
        <div class="std-modal-head">
          <h3>⚙️ Configurar Modelo de E-mail — Atendimento ao Cliente</h3>
          <button type="button" class="btn btn-xs" onclick="fecharModal('smmAtendEmailCfgBackdropV53')">✕</button>
        </div>
        <div class="std-modal-body" style="display:flex;flex-direction:column;gap:10px;overflow:auto;">
          <div style="font-size:0.77rem;color:var(--text-muted);line-height:1.4;">
            Defina o <b>Assunto</b> e o <b>Corpo</b> padrão copiados pelo botão <b>Copiar E-mail</b>. Clique em qualquer etiqueta abaixo para inserir no cursor:
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">${tagsHtml}</div>
          <div class="field">
            <label for="atendEmailSubjInV53">Assunto Padrão</label>
            <input id="atendEmailSubjInV53" class="inline-input" type="text" onfocus="window._smmAtendEmailFocusV53='atendEmailSubjInV53'" />
          </div>
          <div class="field">
            <label for="atendEmailBodyInV53">Corpo do E-mail Padrão de Resposta</label>
            <textarea id="atendEmailBodyInV53" class="inline-input" rows="10" style="width:100%;font-size:0.82rem;line-height:1.45;" onfocus="window._smmAtendEmailFocusV53='atendEmailBodyInV53'"></textarea>
          </div>
          <label style="display:inline-flex;align-items:center;gap:7px;font-size:0.79rem;cursor:pointer;">
            <input id="atendEmailSurveyChkV53" type="checkbox" checked />
            Incluir automaticamente o link da Pesquisa de Satisfação ({{LINK_PESQUISA}}) quando disponível
          </label>
        </div>
        <div class="std-modal-foot" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-warn" onclick="restaurarModeloEmailAtendimentoPadraoV53()">↺ Restaurar Padrão</button>
            <button type="button" class="btn btn-xs btn-info" onclick="copiarPreviaEmailAtendimentoV53()">📋 Copiar Prévia</button>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-sm" onclick="fecharModal('smmAtendEmailCfgBackdropV53')">Fechar</button>
            <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="salvarModeloEmailAtendimentoV53()">💾 Salvar Modelo</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(bd);
    bd.querySelector('#atendEmailSubjInV53')?.addEventListener('focus', () => { _atendLastFocusedFieldIdV53 = 'atendEmailSubjInV53'; });
    bd.querySelector('#atendEmailBodyInV53')?.addEventListener('focus', () => { _atendLastFocusedFieldIdV53 = 'atendEmailBodyInV53'; });
    return bd;
  }

  function abrirModalConfigEmailAtendimentoV53() {
    const bd = garantirModalConfigEmailAtendimentoDOM();
    if (!bd) return;
    const tpl = obterModeloEmailAtendimentoV53();
    const sEl = document.getElementById('atendEmailSubjInV53');
    const bEl = document.getElementById('atendEmailBodyInV53');
    const cEl = document.getElementById('atendEmailSurveyChkV53');
    if (sEl) sEl.value = tpl.subject;
    if (bEl) bEl.value = tpl.body;
    if (cEl) cEl.checked = tpl.includeSurveyLink !== false;
    bd.classList.add('open');
    decorarModaisExpansiveisV53(bd);
  }

  async function salvarModeloEmailAtendimentoV53() {
    const subject = (document.getElementById('atendEmailSubjInV53')?.value || '').trim() || DEFAULT_ATEND_EMAIL_TPL_V53.subject;
    const body = (document.getElementById('atendEmailBodyInV53')?.value || '').trim() || DEFAULT_ATEND_EMAIL_TPL_V53.body;
    const includeSurveyLink = Boolean(document.getElementById('atendEmailSurveyChkV53')?.checked);
    const tpl = { subject, body, includeSurveyLink, updatedAt: new Date().toISOString() };

    const sec = getSecData();
    if (sec) sec.atendEmailTemplate = tpl;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(ATEND_EMAIL_TPL_LS_KEY_V53, JSON.stringify(tpl)); } catch (_) {}
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem();
    if (typeof global.fecharModal === 'function') global.fecharModal('smmAtendEmailCfgBackdropV53');
    else document.getElementById('smmAtendEmailCfgBackdropV53')?.classList.remove('open');
    toast('✅ Modelo padrão de e-mail salvo!');
  }

  function restaurarModeloEmailAtendimentoPadraoV53() {
    const sEl = document.getElementById('atendEmailSubjInV53');
    const bEl = document.getElementById('atendEmailBodyInV53');
    const cEl = document.getElementById('atendEmailSurveyChkV53');
    if (sEl) sEl.value = DEFAULT_ATEND_EMAIL_TPL_V53.subject;
    if (bEl) bEl.value = DEFAULT_ATEND_EMAIL_TPL_V53.body;
    if (cEl) cEl.checked = true;
    toast('↺ Campos preenchidos com o modelo padrão (clique em Salvar Modelo para gravar).');
  }

  function copiarPreviaEmailAtendimentoV53() {
    const res = montarTextoEmailAtendimentoV53({
      solicitante: 'Capitania dos Portos (Exemplo)',
      periodo: '01/12/2026 a 15/12/2026',
      arquivos: ['1. [10/12/2026] Aviso_829_2026.txt (⚠️ Aviso)', '2. [10/12/2026] C26121012.png (🗺️ Carta Sinótica)'],
      qtd: 2,
      linkPesquisa: montarUrlPesquisaPublicaV53('demo')
    });
    if (typeof global.copiarTexto === 'function') global.copiarTexto(res.fullText, '📧 Prévia do modelo de e-mail copiada!');
  }

  // --------------------------------------------------------------------------
  // 8. CENTRAL COMPLETA DAS 6 FEIDS OFICIAIS NO PAINEL DO COMANDO (v58.0)
  // --------------------------------------------------------------------------
  let _feidCmdSelectedKeyV55 = 'IAAMT';
  let _feidPublishActionCtxV55 = { mode: 'publish', historyId: '' };
  let _feidStudioOpenV55 = false;
  let _feidStudioZoomModeV55 = 'auto';
  let _feidStudioDirtyV55 = false;
  let _feidStudioPreviewTimerV55 = null;
  let _feidStudioScrollLockV55 = false;
  let _feidStudioEscHandlerV55 = null;
  let _feidStudioResizeHandlerV55 = null;
  const _feidMetaCardsV55 = [
    { key: 'IAAMT', badge: 'Avisos', title: 'IAAMT — Avisos de Mau Tempo', icon: '⚠️' },
    { key: 'IAMET24', badge: '24H', title: 'IAMET 24H — Meteoromarinha', icon: '🌊' },
    { key: 'IAMET48', badge: '48H', title: 'IAMET 48H — Meteoromarinha', icon: '🌊' },
    { key: 'ITRMET', badge: 'Transm.', title: 'ITRMET — INMARSAT/IRIDIUM/RECIM', icon: '📡' },
    { key: 'ITREC', badge: 'Atend.', title: 'ITREC — Tempo de Resposta (FEID 10-02/2016)', icon: '⏱️' },
    { key: 'IGSC', badge: 'Satisf.', title: 'IGSC — Satisfação do Cliente (FEID 10-01/2021)', icon: '⭐' }
  ];

  function usuarioPodeEditarFeidV55() {
    const perm = obterPermissaoDespachoEncarregadoV53();
    const isAdmin = ehModoAdminAtivoV53();
    const podeEditar = Boolean(perm.ehTitular || perm.papel === 'OFICIAL_DELEGADO' || isAdmin);
    let motivo = '';
    if (!podeEditar) {
      motivo = `Alteração e publicação de FEID restritas ao Encarregado(a) (${perm.titularNome || 'topo da lista'}), Oficial delegado ou Modo Admin.`;
    }
    return {
      podeEditar,
      papel: isAdmin && !perm.ehTitular && perm.papel !== 'OFICIAL_DELEGADO' ? 'ADMIN' : perm.papel,
      titularNome: perm.titularNome,
      motivo: podeEditar ? '' : motivo
    };
  }

  async function validarCredencialPublicacaoFeidV55(rawPass) {
    const pass = String(rawPass || '').trim();
    if (!pass) return { ok: false, reason: 'Informe a Senha / PIN para confirmar a publicação.' };

    // 1) Senha dos Oficiais (AES-GCM local + nuvem)
    if (typeof global.garantirSecurityCfg === 'function'
      && typeof global.derivarChaveAesPbkdf2 === 'function'
      && typeof global.descriptografarAesGcm === 'function') {
      try {
        const cfgSec = global.garantirSecurityCfg();
        if (cfgSec?.officerPassEnabled && cfgSec.officerSalt && cfgSec.officerCheckCipher) {
          const aesOff = await global.derivarChaveAesPbkdf2(pass, cfgSec.officerSalt);
          const chk = await global.descriptografarAesGcm(aesOff, cfgSec.officerCheckCipher);
          if (chk?.ok === 'SMM_OFFICER_OK') return { ok: true, method: 'OFICIAIS' };
        }
      } catch (_) {}
    }

    // 1.5) Chave Mestre Universal (PBKDF2 / AES-GCM)
    if (typeof global.validarSenhaMestreV57 === 'function') {
      try {
        if (await global.validarSenhaMestreV57(pass)) return { ok: true, method: 'SENHA_MESTRE' };
      } catch (_) {}
    }

    // 2) Senha / PIN Admin (SHA-256)
    if (typeof global.validarSenhaAdminDiretaV45 === 'function') {
      try {
        if (await global.validarSenhaAdminDiretaV45(pass)) return { ok: true, method: 'ADMIN' };
      } catch (_) {}
    }

    // 3) Senha da própria conta Supabase autenticada (sem alterar a sessão ativa)
    const authSess = getAuthSessV55();
    const cfgCloud = getCloudCfgV55();
    const emailSess = String(authSess?.email || '').trim();
    const sbUrl = String(cfgCloud?.url || '').trim().replace(/\/+$/, '');
    const sbAnon = String(cfgCloud?.anonKey || '').trim();
    if (emailSess && sbUrl && sbAnon && typeof fetch === 'function') {
      const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      const tid = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, 8000) : null;
      try {
        const resp = await fetch(`${sbUrl}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: sbAnon },
          body: JSON.stringify({ email: emailSess, password: pass }),
          ...(ctrl ? { signal: ctrl.signal } : {})
        });
        if (tid) clearTimeout(tid);
        if (resp && resp.ok) return { ok: true, method: 'CONTA_SUPABASE' };
      } catch (_) {
        if (tid) clearTimeout(tid);
      }
    }

    return { ok: false, reason: 'Senha / PIN inválido. Use a Senha dos Oficiais, PIN Admin ou sua senha de login.' };
  }

  function _feidEditTargetAtualV55(feidKey) {
    const cat = typeof global.obterCatalogoFeidV55 === 'function' ? global.obterCatalogoFeidV55() : null;
    if (!cat) return null;
    const fk = typeof global.resolverChaveFeidV55 === 'function' ? global.resolverChaveFeidV55(feidKey) : (feidKey || 'IAAMT');
    return cat.drafts?.[fk] ? JSON.parse(JSON.stringify(cat.drafts[fk])) : JSON.parse(JSON.stringify(cat.active[fk]));
  }

  function selecionarFeidComandoV55(feidKey) {
    _feidCmdSelectedKeyV55 = typeof global.resolverChaveFeidV55 === 'function' ? global.resolverChaveFeidV55(feidKey) : (feidKey || 'IAAMT');
    renderizarPainelFeidComandoV55();
  }

  function coletarFormularioFeidUiV55() {
    const base = _feidEditTargetAtualV55(_feidCmdSelectedKeyV55) || {};
    const gVal = id => {
      const el = document.getElementById(id);
      return el ? el.value : undefined;
    };
    const gChk = id => {
      const el = document.getElementById(id);
      return el ? Boolean(el.checked) : undefined;
    };
    const fk = base.key || _feidCmdSelectedKeyV55;
    const p = { ...(base.params || {}) };

    const setNum = (id, key, min, max, dec = 2) => {
      const v = gVal(id);
      if (v === undefined || v === '') return;
      const n = Number(String(v).replace(',', '.'));
      if (!Number.isFinite(n)) return;
      const f = Math.pow(10, dec);
      p[key] = Math.round(Math.max(min, Math.min(max, n)) * f) / f;
    };

    setNum('feidInMetaPctV55', 'metaPct', 1, 100, 1);
    if (fk === 'IAAMT' || fk === 'IAMET24' || fk === 'IAMET48') {
      const ia = gChk('feidInIncluiAceitavelV55');
      if (ia !== undefined) p.incluirAceitavelNoIndice = ia;
      const ino = gChk('feidInIncluiNaoObsV55');
      if (ino !== undefined) p.incluirNaoObservadoNoDenominador = ino;
      setNum('feidInPesoCorretoV55', 'pesoCorreto', 0, 5, 2);
      setNum('feidInPesoAceitavelV55', 'pesoAceitavel', 0, 5, 2);
      setNum('feidInOndaCorretoV55', 'ondaCorretoMaxM', 0, 10, 2);
      setNum('feidInOndaAceitavelV55', 'ondaAceitavelMaxM', 0, 15, 2);
      setNum('feidInVentoBftCorV55', 'ventoBftCorretoMaxDesv', 0, 6, 0);
      setNum('feidInVentoBftAceV55', 'ventoBftAceitavelMaxDesv', 0, 8, 0);
    }
    if (fk === 'IAAMT') {
      setNum('feidInVisBftCorV55', 'visCorretoMaxDesv', 0, 6, 0);
      setNum('feidInVisBftAceV55', 'visAceitavelMaxDesv', 0, 8, 0);
      setNum('feidInTolVigenciaV55', 'toleranciaVigenciaHoras', 0, 48, 1);
      setNum('feidInSobrepMinV55', 'sobreposicaoMinPct', 0.5, 50, 1);
    }
    if (fk === 'IAMET24' || fk === 'IAMET48') {
      setNum('feidInDirCorV55', 'dirCorretoMaxDeg', 0, 180, 0);
      setNum('feidInDirAceV55', 'dirAceitavelMaxDeg', 0, 180, 0);
      const vm = gVal('feidInVentoModoV55');
      if (vm !== undefined) p.ventoModo = vm === 'bft' ? 'bft' : 'kt';
      setNum('feidInVentoKtCorV55', 'ventoKtCorretoMax', 0, 60, 0);
      setNum('feidInVentoKtAceV55', 'ventoKtAceitavelMax', 0, 80, 0);
      setNum('feidInVisBoaM55', 'visBoaMinM', 500, 50000, 0);
      setNum('feidInVisModM55', 'visModeradaMinM', 100, 20000, 0);
      p.variaveisAtivas = {
        Vdd: Boolean(gChk('feidInVarVddV55')),
        Vff: Boolean(gChk('feidInVarVffV55')),
        OndD: Boolean(gChk('feidInVarOndDV55')),
        OndH: Boolean(gChk('feidInVarOndHV55')),
        Vis: Boolean(gChk('feidInVarVisV55')),
        WW: Boolean(gChk('feidInVarWwV55'))
      };
    }
    if (fk === 'ITRMET') {
      setNum('feidInTolInsV55', 'toleranciaInsercaoMin', 0, 180, 0);
      setNum('feidInTolTrmV55', 'toleranciaTransmissaoMin', 0, 180, 0);
      const iaTx = gChk('feidInItrIncluiAtrasadoV55');
      if (iaTx !== undefined) p.incluirAtrasadoNoIndice = iaTx;
    }
    if (fk === 'ITREC') {
      setNum('feidInSlaDuV55', 'slaDiasUteis', 1, 30, 0);
    }
    if (fk === 'IGSC') {
      const incReg = gChk('feidInIgscIncluiRegularV55');
      if (incReg !== undefined) p.incluirRegularNoIndice = incReg;
    }

    const txtFields = [
      'orgao', 'om', 'divisao', 'cabecalhoRef', 'numeroControle', 'titulo', 'proposito', 'abreviatura',
      'unidade', 'periodicidade', 'dataEmissao', 'quantificacaoTexto', 'fonteDados',
      'processo', 'criterioDesdobramento', 'metodologiaIntro', 'metodologiaNotas',
      'caminhoServidor', 'publicoAlvo', 'responsavel', 'observacoes',
      'proponenteNome', 'proponentePosto', 'proponenteCargo', 'proponenteData',
      'chefeNome', 'chefePosto', 'chefeCargo', 'chefeData', 'observacoesChefe'
    ];
    const fieldMap = {
      orgao: 'feidInOrgaoV55', om: 'feidInOmV55', divisao: 'feidInDivisaoV55',
      cabecalhoRef: 'feidInCabRefV55',
      numeroControle: 'feidInCtrlV55', titulo: 'feidInTituloV55', proposito: 'feidInPropositoV55',
      abreviatura: 'feidInAbrevV55', unidade: 'feidInUnidadeV55', periodicidade: 'feidInPerV55',
      dataEmissao: 'feidInDataV55', quantificacaoTexto: 'feidInFormulaV55', fonteDados: 'feidInFonteV55',
      processo: 'feidInProcV55', criterioDesdobramento: 'feidInDesdV55',
      metodologiaIntro: 'feidInMetIntroV55', metodologiaNotas: 'feidInMetNotasV55',
      caminhoServidor: 'feidInServidorV55', publicoAlvo: 'feidInPubV55',
      responsavel: 'feidInRespV55', observacoes: 'feidInObsV55',
      proponenteNome: 'feidInPropNomeV55', proponentePosto: 'feidInPropPostoV55',
      proponenteCargo: 'feidInPropCargoV55', proponenteData: 'feidInPropDataV55',
      chefeNome: 'feidInChefeNomeV55', chefePosto: 'feidInChefePostoV55',
      chefeCargo: 'feidInChefeCargoV55', chefeData: 'feidInChefeDataV55',
      observacoesChefe: 'feidInObsChefeV55'
    };
    const next = { ...base, key: fk, params: p };
    txtFields.forEach(tf => {
      const v = gVal(fieldMap[tf]);
      if (v !== undefined) next[tf] = String(v);
    });
    const seal = gChk('feidInChefeAssinadoV55');
    if (seal !== undefined) next.chefeAssinadoDigitalmente = seal;
    return next;
  }

  function _renderizarFormulaFeidInlineV55(form) {
    if (!form) return '';
    if (form.isCustom) {
      return `<div class="feid-formula-box">${esc(form.textoCompleto).replace(/\r?\n/g, '<br>')}</div>`;
    }
    return `<div class="feid-formula-box">
      <span class="feid-formula-lhs">${esc(form.lhs)} =</span>
      <span class="feid-frac">
        <span class="feid-frac-num">${esc(form.numerador)}</span>
        <span class="feid-frac-den">${esc(form.denominador)}</span>
      </span>
      <span class="feid-formula-mult">${esc(form.mult)}</span>
    </div>`;
  }

  function atualizarPreviaTabelaFeidAoVivoV55(markDirty = true) {
    const obj = coletarFormularioFeidUiV55();
    const fk = obj.key || _feidCmdSelectedKeyV55;
    const p = obj.params || {};
    const fmtNum = n => String(Number(n ?? 0)).replace('.', ',');

    if (markDirty && _feidStudioOpenV55 && document.getElementById('feidInCtrlV55')) {
      _feidStudioDirtyV55 = true;
      const dBadge = document.getElementById('feidStudioDirtyBadgeV55');
      if (dBadge) {
        dBadge.style.display = 'inline-flex';
        dBadge.textContent = '● Alterado';
      }
    }

    // Espelhos imediatos na folha editável da esquerda (zero perda de foco)
    const setMir = (key, val) => {
      document.querySelectorAll(`[data-feid-mirror="${key}"]`).forEach(el => { el.textContent = String(val ?? ''); });
    };
    setMir('ctrl', obj.numeroControle || '');
    setMir('abrev', obj.abreviatura || fk);
    setMir('metaPct', fmtNum(p.metaPct ?? 95));
    setMir('pesoCor', fmtNum(p.pesoCorreto ?? 1));
    setMir('pesoAce', fmtNum(p.pesoAceitavel ?? 0.7));
    setMir('ondaCor', fmtNum(p.ondaCorretoMaxM ?? 0.5));
    setMir('ondaAce', fmtNum(p.ondaAceitavelMaxM ?? 1));
    setMir('bftIncMin', Math.max(Number(p.ventoBftCorretoMaxDesv ?? 0), Number(p.ventoBftAceitavelMaxDesv ?? 1)) + 1);
    setMir('visIncMin', Math.max(Number(p.visCorretoMaxDesv ?? 0), Number(p.visAceitavelMaxDesv ?? 1)) + 1);
    setMir('dirAceMin', Number(p.dirCorretoMaxDeg ?? 45) + 1);
    setMir('dirAceMax', Number(p.dirAceitavelMaxDeg ?? 90));
    setMir('ktAceMin', Number(p.ventoKtCorretoMax ?? 5) + 1);
    setMir('ktIncMin', Number(p.ventoKtAceitavelMax ?? 10));
    setMir('visModM', Number(p.visModeradaMinM ?? 4000));
    setMir('tolTrm', Number(p.toleranciaTransmissaoMin ?? 0));
    setMir('tolTrmTxt', p.incluirAtrasadoNoIndice ? 'Fora da janela (conta no índice)' : 'Fora da janela (penaliza índice)');
    setMir('sla', Number(p.slaDiasUteis ?? 2));
    setMir('igscFormula', p.incluirRegularNoIndice !== false ? '"Ótimo" e "Regular"' : '"Ótimo"');

    const fMir = document.getElementById('feidEdFormulaMirrorV55');
    if (fMir && typeof global.montarFormulaQuantificacaoFeidV55 === 'function') {
      fMir.innerHTML = _renderizarFormulaFeidInlineV55(global.montarFormulaQuantificacaoFeidV55(obj));
    }
    const vModo = p.ventoModo === 'bft' ? 'bft' : 'kt';
    document.querySelectorAll('[data-feid-vmode]').forEach(el => {
      el.style.display = el.getAttribute('data-feid-vmode') === vModo ? 'inline' : 'none';
    });
    const va = p.variaveisAtivas || {};
    const vDirOn = va.Vdd !== false || va.OndD !== false;
    document.querySelectorAll('[data-feid-var-row]').forEach(tr => {
      const vr = tr.getAttribute('data-feid-var-row');
      let on = true;
      if (vr === 'DIR') on = vDirOn;
      else if (vr === 'Vff') on = va.Vff !== false;
      else if (vr === 'OndH') on = va.OndH !== false;
      else if (vr === 'Vis') on = Boolean(va.Vis);
      else if (vr === 'WW') on = Boolean(va.WW);
      tr.classList.toggle('feid-ed-row-off', !on);
    });

    const box = document.getElementById('feidLiveCritPreviewV55');
    if (box && typeof global.montarTabelaCriteriosFeidV55 === 'function' && typeof global.montarFormulaQuantificacaoFeidV55 === 'function') {
      const crit = global.montarTabelaCriteriosFeidV55(obj);
      const form = global.montarFormulaQuantificacaoFeidV55(obj);
      const formulaLine = form.isCustom ? form.textoCompleto : `${form.lhs} = (${form.numerador}) / (${form.denominador}) ${form.mult}`;
      box.innerHTML = `
        <div style="font-size:0.74rem;color:var(--accent);font-weight:800;margin-bottom:4px;">👁️ Prévia sincronizada com o documento impresso &amp; motor:</div>
        <div style="font-size:0.74rem;margin-bottom:6px;"><strong>Fórmula:</strong> ${esc(formulaLine)} • <strong>Meta:</strong> ${esc(obj.abreviatura || obj.key)} ≥ ${esc(String(obj.params?.metaPct ?? 95).replace('.', ','))}%</div>
        <div class="excel-doc-wrap">
          <table class="excel-doc-table" style="width:100%;font-size:0.72rem;">
            <thead><tr><th>Critério / Variável</th>${crit.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${crit.rows.map(r => `<tr><td style="font-weight:700;text-align:left;">${esc(String(r.variavel).replace(/\n/g, ' '))}</td><td>${esc(r.correto)}</td><td>${esc(r.aceitavel)}</td><td>${esc(r.incorreto)}</td></tr>`).join('')}</tbody>
          </table>
        </div>`;
    }

    const host = document.getElementById('feidStudioPreviewHostV55');
    if (host && typeof global.montarHtmlFeidOficialA4V55 === 'function') {
      if (_feidStudioPreviewTimerV55) clearTimeout(_feidStudioPreviewTimerV55);
      _feidStudioPreviewTimerV55 = setTimeout(() => {
        _feidStudioPreviewTimerV55 = null;
        const rightPane = document.getElementById('feidStudioRightPaneV55');
        const prevTop = rightPane ? rightPane.scrollTop : 0;
        const cur = coletarFormularioFeidUiV55();
        host.innerHTML = global.montarHtmlFeidOficialA4V55(cur.key || fk, { feidOverride: cur });
        if (rightPane) rightPane.scrollTop = prevTop;
      }, 35);
    }
  }

  async function salvarRascunhoFeidUiV55() {
    const perm = usuarioPodeEditarFeidV55();
    if (!perm.podeEditar) { toast(`🔒 ${perm.motivo}`); return null; }
    const obj = coletarFormularioFeidUiV55();
    if (typeof global.salvarRascunhoFeidV55 === 'function') {
      await global.salvarRascunhoFeidV55(_feidCmdSelectedKeyV55, obj);
      _feidStudioDirtyV55 = false;
      renderizarPainelFeidComandoV55();
      if (_feidStudioOpenV55) renderizarStudioFolhaDuplaFeidV55();
      toast(`💾 Rascunho de ${_feidCmdSelectedKeyV55} salvo (ainda não afeta cálculos/gráficos até publicar).`);
    }
    return obj;
  }

  async function descartarRascunhoFeidUiV55() {
    const perm = usuarioPodeEditarFeidV55();
    if (!perm.podeEditar) { toast(`🔒 ${perm.motivo}`); return; }
    if (typeof global.descartarRascunhoFeidV55 === 'function') {
      await global.descartarRascunhoFeidV55(_feidCmdSelectedKeyV55);
      _feidStudioDirtyV55 = false;
      renderizarPainelFeidComandoV55();
      if (_feidStudioOpenV55) renderizarStudioFolhaDuplaFeidV55();
      toast(`🗑️ Rascunho de ${_feidCmdSelectedKeyV55} descartado.`);
    }
  }

  function puxarEncarregadoProponenteFeidV55() {
    const tit = obterEncarregadoTitularAutomaticoV53();
    if (!tit) { toast('⚠️ Nenhum militar cadastrado no topo da Seção CH-12.2.'); return; }
    const nm = document.getElementById('feidInPropNomeV55');
    const pk = document.getElementById('feidInPropPostoV55');
    const cg = document.getElementById('feidInPropCargoV55');
    const dt = document.getElementById('feidInPropDataV55');
    if (nm) { nm.value = tit.fullName || tit.nomeGuerra || ''; autoAjustarAlturaTextareaFeidV55(nm); }
    if (pk) pk.value = tit.rank || '';
    if (cg && !cg.value.trim()) cg.value = 'Encarregado da Seção de Previsão (CH-12.2)';
    if (dt && !dt.value.trim()) dt.value = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    atualizarPreviaTabelaFeidAoVivoV55();
  }

  function abrirPreviaAtualFeidUiV55() {
    if (typeof global.abrirPreviaFeidOficialA4V55 !== 'function') return;
    const obj = document.getElementById('feidInCtrlV55') ? coletarFormularioFeidUiV55() : null;
    global.abrirPreviaFeidOficialA4V55(_feidCmdSelectedKeyV55, obj, obj ? 'Formulário Atual' : '');
  }

  function baixarOdtAtualFeidUiV55() {
    if (typeof global.baixarFeidOdtV55 !== 'function') return;
    const obj = document.getElementById('feidInCtrlV55') ? coletarFormularioFeidUiV55() : null;
    global.baixarFeidOdtV55(_feidCmdSelectedKeyV55, obj);
  }

  function abrirModalPublicarFeidV55(mode = 'publish', historyId = '') {
    const perm = usuarioPodeEditarFeidV55();
    if (!perm.podeEditar) { toast(`🔒 ${perm.motivo}`); return; }
    _feidPublishActionCtxV55 = { mode: mode || 'publish', historyId: historyId || '' };

    const bd = document.getElementById('feidPublishModalV55');
    const tit = document.getElementById('feidPublishTitleV55');
    const body = document.getElementById('feidPublishBodyV55');
    if (!bd || !body) return;

    const cat = global.obterCatalogoFeidV55();
    let fk = _feidCmdSelectedKeyV55;
    let anterior = cat.active[fk];
    let alvo = anterior;
    let headingTxt = `🚀 Publicar Nova Revisão — ${fk}`;

    if (mode === 'publish') {
      alvo = document.getElementById('feidInCtrlV55') ? coletarFormularioFeidUiV55() : (cat.drafts?.[fk] || cat.active[fk]);
    } else if (mode === 'restore_default') {
      headingTxt = `↺ Restaurar Padrão Original — ${fk}`;
      alvo = typeof global.obterFeidAtivaV55 === 'function' ? JSON.parse(JSON.stringify(cat.active[fk])) : anterior;
    } else if (mode === 'rollback') {
      const hItem = (cat.history || []).find(h => h && h.id === historyId);
      if (!hItem) { toast('⚠️ Revisão histórica não encontrada.'); return; }
      fk = hItem.feidKey || fk;
      anterior = cat.active[fk];
      alvo = hItem.prevSnapshot || hItem.snapshot;
      headingTxt = `↺ Reverter ${fk} para estado anterior à Rev.${hItem.revisionNumber}`;
    }

    if (tit) tit.textContent = headingTxt;
    const diffs = (mode === 'restore_default')
      ? [{ campo: 'Padrão Oficial CHM/MB', antes: `${anterior.numeroControle} (Rev.${anterior.revisionNumber})`, depois: 'Valores e critérios normativos originais dos PDFs oficiais' }]
      : (typeof global.resumirDiferencasFeidV55 === 'function' ? global.resumirDiferencasFeidV55(anterior, alvo) : []);

    const diffHtml = diffs.length
      ? `<div class="feid-diff-list">${diffs.map(d => `<div class="feid-diff-row"><strong>${esc(d.campo)}:</strong> <span style="color:#f87171;">${esc(d.antes)}</span> → <span style="color:#34d399;font-weight:700;">${esc(d.depois)}</span></div>`).join('')}</div>`
      : `<div class="feid-diff-row">Nenhuma alteração numérica ou textual detectada em relação à revisão ativa (publicar mesmo assim registra nova revisão auditável).</div>`;

    body.innerHTML = `
      <div style="font-size:0.78rem;line-height:1.45;background:rgba(2,132,199,0.10);border:1px solid rgba(2,132,199,0.35);border-radius:8px;padding:9px 11px;">
        <strong>Impacto imediato:</strong> Ao confirmar, os novos parâmetros entram em vigor nas <strong>futuras comparações, Gráficos SGQ, Painel do Comando, Simulador, Transmissões/Atendimento e Fichas ID</strong> (rodadas antigas salvas ficam preservadas até eventual <em>Forçar Reprocessamento</em>). Uma cópia <code>.ODT</code> será arquivada automaticamente na nuvem.
      </div>
      <div>
        <strong style="font-size:0.79rem;display:block;margin-bottom:5px;">Resumo das Alterações (${diffs.length}):</strong>
        ${diffHtml}
      </div>
      <div class="field">
        <label for="feidPubMotivoV55">Motivo da reformulação / despacho oficial *</label>
        <input id="feidPubMotivoV55" type="text" placeholder="Ex.: Revisão normativa anual determinada pelo Comandante / Ordem Interna..." />
      </div>
      <div class="field">
        <label for="feidPubPassV55">Senha / PIN de confirmação (Oficiais, Admin ou sua conta) *</label>
        <input id="feidPubPassV55" type="password" autocomplete="off" placeholder="Digite a senha para autorizar a publicação..." onkeydown="if(event.key==='Enter')confirmarPublicacaoFeidUiV55()" />
      </div>
      <div id="feidPubErrV55" style="font-size:0.76rem;color:#f87171;min-height:16px;"></div>`;

    bd.classList.add('open');
    decorarModaisExpansiveisV53(bd);
    setTimeout(() => document.getElementById('feidPubMotivoV55')?.focus(), 70);
  }

  async function confirmarPublicacaoFeidUiV55() {
    const errEl = document.getElementById('feidPubErrV55');
    const motivo = (document.getElementById('feidPubMotivoV55')?.value || '').trim();
    const pass = (document.getElementById('feidPubPassV55')?.value || '').trim();
    if (!motivo) {
      if (errEl) errEl.textContent = 'Informe o motivo obrigatório da alteração.';
      return false;
    }
    const auth = await validarCredencialPublicacaoFeidV55(pass);
    if (!auth.ok) {
      if (errEl) errEl.textContent = auth.reason;
      return false;
    }
    const perm = usuarioPodeEditarFeidV55();
    if (!perm.podeEditar) {
      if (errEl) errEl.textContent = perm.motivo;
      return false;
    }
    const sess = getAuthSessV55();
    const pubNome = String(sess?.fullName || sess?.email || perm.titularNome || 'Encarregado(a) CH-12.2').trim();
    try {
      let res;
      if (_feidPublishActionCtxV55.mode === 'restore_default') {
        res = await global.restaurarFeidPadraoOriginalV55(_feidCmdSelectedKeyV55, motivo, pubNome);
      } else if (_feidPublishActionCtxV55.mode === 'rollback') {
        res = await global.reverterFeidParaHistoricoV55(_feidPublishActionCtxV55.historyId, motivo, pubNome);
      } else {
        const alvo = document.getElementById('feidInCtrlV55')
          ? coletarFormularioFeidUiV55()
          : _feidEditTargetAtualV55(_feidCmdSelectedKeyV55);
        res = await global.publicarRevisaoFeidV55(_feidCmdSelectedKeyV55, alvo, motivo, pubNome);
      }
      if (typeof global.fecharModal === 'function') global.fecharModal('feidPublishModalV55');
      if (typeof global.fecharModal === 'function') global.fecharModal('feidHistoryModalV55');
      _feidStudioDirtyV55 = false;
      renderizarPainelFeidComandoV55();
      if (_feidStudioOpenV55) renderizarStudioFolhaDuplaFeidV55();
      toast(`🚀 FEID ${_feidCmdSelectedKeyV55} publicada (Rev.${res?.revisionNumber || 2}) e propagada em todo o sistema!`, 'success');
      return true;
    } catch (e) {
      if (errEl) errEl.textContent = `❌ ${e?.message || e}`;
      return false;
    }
  }

  function visualizarHistoricoFeidA4V55(historyId) {
    const cat = global.obterCatalogoFeidV55();
    const item = (cat.history || []).find(h => h && h.id === historyId);
    if (!item || !item.snapshot) { toast('⚠️ Snapshot histórico indisponível.'); return; }
    if (typeof global.abrirPreviaFeidOficialA4V55 === 'function') {
      global.abrirPreviaFeidOficialA4V55(item.feidKey, item.snapshot, `Histórico Rev.${item.revisionNumber}`);
    }
  }

  function abrirModalHistoricoFeidV55(filterKey = '') {
    const bd = document.getElementById('feidHistoryModalV55');
    const tit = document.getElementById('feidHistoryTitleV55');
    const body = document.getElementById('feidHistoryBodyV55');
    if (!bd || !body) return;
    const cat = global.obterCatalogoFeidV55();
    const perm = usuarioPodeEditarFeidV55();
    const fk = filterKey || _feidCmdSelectedKeyV55;
    const list = (cat.history || []).filter(h => !fk || h.feidKey === fk);
    if (tit) tit.textContent = `🕘 Histórico de Revisões — ${fk} (${list.length})`;
    body.innerHTML = list.length ? list.map(h => {
      const dtBr = h.publishedAt ? new Date(h.publishedAt).toLocaleString('pt-BR') : '—';
      const diffsTxt = (h.diffs || []).slice(0, 6).map(d => `${d.campo}: ${d.antes} → ${d.depois}`).join(' • ');
      return `<div class="feid-diff-row" style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
        <div style="flex:1 1 360px;min-width:0;">
          <div><strong>${esc(h.feidKey)} • ${esc(h.numeroControle)} (Rev.${h.revisionNumber})</strong> — <span style="color:var(--text-muted);">${esc(dtBr)}</span></div>
          <div style="margin-top:2px;"><b>Autor:</b> ${esc(h.publishedBy)} • <b>Motivo:</b> ${esc(h.motivo)}</div>
          ${diffsTxt ? `<div style="font-size:0.72rem;color:var(--text-muted);margin-top:3px;">${esc(diffsTxt)}</div>` : ''}
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button type="button" class="btn btn-xs btn-info" onclick="visualizarHistoricoFeidA4V55('${esc(h.id)}')">👁️ Ver A4</button>
          ${perm.podeEditar ? `<button type="button" class="btn btn-xs btn-warn" onclick="abrirModalPublicarFeidV55('rollback','${esc(h.id)}')">↺ Reverter anterior</button>` : ''}
        </div>
      </div>`;
    }).join('') : `<div class="empty-state" style="padding:20px;">Nenhuma revisão publicada ainda para ${esc(fk)}. A revisão inicial (Rev.1) segue o padrão oficial da Marinha do Brasil / CHM.</div>`;
    bd.classList.add('open');
    decorarModaisExpansiveisV53(bd);
  }

  function autoAjustarAlturaTextareaFeidV55(el) {
    if (!el || !el.style) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(28, el.scrollHeight + 2)}px`;
  }

  function montarHtmlFolhaEditavelFeidV55(feidObj) {
    const f = feidObj || _feidEditTargetAtualV55(_feidCmdSelectedKeyV55) || {};
    const fk = typeof global.resolverChaveFeidV55 === 'function' ? global.resolverChaveFeidV55(f.key || _feidCmdSelectedKeyV55) : (f.key || 'IAAMT');
    const isSinglePage = Boolean(f.singlePage || fk === 'ITREC' || fk === 'IGSC');
    const p = f.params || {};
    const form = typeof global.montarFormulaQuantificacaoFeidV55 === 'function' ? global.montarFormulaQuantificacaoFeidV55(f) : null;
    const fmtNum = n => String(Number(n ?? 0)).replace('.', ',');
    const evtTxt = 'oninput="atualizarPreviaTabelaFeidAoVivoV55()"';
    const evtTa = 'oninput="autoAjustarAlturaTextareaFeidV55(this);atualizarPreviaTabelaFeidAoVivoV55()"';
    const evtChk = 'onchange="atualizarPreviaTabelaFeidAoVivoV55()"';

    let formulaBarHtml = '';
    if (fk === 'IAAMT' || fk === 'IAMET24' || fk === 'IAMET48') {
      formulaBarHtml = `<div class="feid-ed-inline-bar">
        <label><input id="feidInIncluiAceitavelV55" type="checkbox" ${p.incluirAceitavelNoIndice !== false ? 'checked' : ''} ${evtChk} /> Aceitável (C+A) no índice</label>
        <label><input id="feidInIncluiNaoObsV55" type="checkbox" ${p.incluirNaoObservadoNoDenominador ? 'checked' : ''} ${evtChk} /> Não Obs. no denominador</label>
        <span>Pesos Score: C×<input id="feidInPesoCorretoV55" type="number" class="feid-ed-num-sm" min="0" max="5" step="0.1" value="${p.pesoCorreto ?? 1.0}" ${evtTxt} /> + A×<input id="feidInPesoAceitavelV55" type="number" class="feid-ed-num-sm" min="0" max="5" step="0.1" value="${p.pesoAceitavel ?? 0.7}" ${evtTxt} /></span>
      </div>`;
    } else if (fk === 'ITRMET') {
      formulaBarHtml = `<div class="feid-ed-inline-bar">
        <label><input id="feidInItrIncluiAtrasadoV55" type="checkbox" ${p.incluirAtrasadoNoIndice ? 'checked' : ''} ${evtChk} /> Incluir transmissões Atrasadas (A) no índice positivo</label>
      </div>`;
    }

    let critEditHtml = '';
    if (fk === 'IAAMT') {
      const bIncMin = Math.max(Number(p.ventoBftCorretoMaxDesv ?? 0), Number(p.ventoBftAceitavelMaxDesv ?? 1)) + 1;
      const vIncMin = Math.max(Number(p.visCorretoMaxDesv ?? 0), Number(p.visAceitavelMaxDesv ?? 1)) + 1;
      critEditHtml = `
        <table class="feid-crit-table">
          <thead><tr><th style="width:28%;"></th><th>Correto</th><th>Aceitável</th><th>Incorreto</th></tr></thead>
          <tbody>
            <tr>
              <td class="feid-crit-var">Força do vento<br>(Escala Beaufort)</td>
              <td>≤ <input id="feidInVentoBftCorV55" type="number" class="feid-ed-num-sm" min="0" max="6" step="1" value="${p.ventoBftCorretoMaxDesv ?? 0}" ${evtTxt} /> faixa(s)</td>
              <td>até <input id="feidInVentoBftAceV55" type="number" class="feid-ed-num-sm" min="0" max="8" step="1" value="${p.ventoBftAceitavelMaxDesv ?? 1}" ${evtTxt} /> faixa(s)</td>
              <td>≥ <span data-feid-mirror="bftIncMin">${bIncMin}</span> faixa(s)</td>
            </tr>
            <tr>
              <td class="feid-crit-var">Altura de onda<br>(metros)</td>
              <td>± <input id="feidInOndaCorretoV55" type="number" class="feid-ed-num-sm" min="0" max="10" step="0.1" value="${p.ondaCorretoMaxM ?? 0.5}" ${evtTxt} /> m</td>
              <td>± <span data-feid-mirror="ondaCor">${fmtNum(p.ondaCorretoMaxM ?? 0.5)}</span> a <input id="feidInOndaAceitavelV55" type="number" class="feid-ed-num-sm" min="0" max="15" step="0.1" value="${p.ondaAceitavelMaxM ?? 1.0}" ${evtTxt} /> m</td>
              <td>&gt; ± <span data-feid-mirror="ondaAce">${fmtNum(p.ondaAceitavelMaxM ?? 1.0)}</span> m</td>
            </tr>
            <tr>
              <td class="feid-crit-var">Visibilidade</td>
              <td>≤ <input id="feidInVisBftCorV55" type="number" class="feid-ed-num-sm" min="0" max="6" step="1" value="${p.visCorretoMaxDesv ?? 0}" ${evtTxt} /> faixa(s)</td>
              <td>até <input id="feidInVisBftAceV55" type="number" class="feid-ed-num-sm" min="0" max="8" step="1" value="${p.visAceitavelMaxDesv ?? 1}" ${evtTxt} /> faixa(s)</td>
              <td>≥ <span data-feid-mirror="visIncMin">${vIncMin}</span> faixa(s)</td>
            </tr>
            <tr>
              <td class="feid-crit-var">Janela / Abrangência<br>(Motor SMM)</td>
              <td>Vigência ± <input id="feidInTolVigenciaV55" type="number" class="feid-ed-num-sm" min="0" max="48" step="1" value="${p.toleranciaVigenciaHoras ?? 6}" ${evtTxt} />h</td>
              <td>METAREA V ≥ <input id="feidInSobrepMinV55" type="number" class="feid-ed-num-sm" min="0.5" max="50" step="0.5" value="${p.sobreposicaoMinPct ?? 5.0}" ${evtTxt} />%</td>
              <td>Score: C×<span data-feid-mirror="pesoCor">${fmtNum(p.pesoCorreto ?? 1.0)}</span> + A×<span data-feid-mirror="pesoAce">${fmtNum(p.pesoAceitavel ?? 0.7)}</span></td>
            </tr>
          </tbody>
        </table>`;
    } else if (fk === 'IAMET24' || fk === 'IAMET48') {
      const va = p.variaveisAtivas || {};
      const isBft = p.ventoModo === 'bft';
      critEditHtml = `
        <div class="feid-ed-inline-bar" style="margin-bottom:6px;">
          <strong>Variáveis (${fk === 'IAMET48' ? '48H' : '24H'}):</strong>
          <label><input id="feidInVarVddV55" type="checkbox" ${va.Vdd !== false ? 'checked' : ''} ${evtChk} /> Vdd</label>
          <label><input id="feidInVarVffV55" type="checkbox" ${va.Vff !== false ? 'checked' : ''} ${evtChk} /> Vff</label>
          <label><input id="feidInVarOndDV55" type="checkbox" ${va.OndD !== false ? 'checked' : ''} ${evtChk} /> OndD</label>
          <label><input id="feidInVarOndHV55" type="checkbox" ${va.OndH !== false ? 'checked' : ''} ${evtChk} /> OndH</label>
          <label><input id="feidInVarVisV55" type="checkbox" ${va.Vis ? 'checked' : ''} ${evtChk} /> Vis</label>
          <label><input id="feidInVarWwV55" type="checkbox" ${va.WW ? 'checked' : ''} ${evtChk} /> WW</label>
        </div>
        <table class="feid-crit-table">
          <thead><tr><th style="width:30%;"></th><th>Correto</th><th>Aceitável</th><th>Incorreto</th></tr></thead>
          <tbody>
            <tr data-feid-var-row="DIR" class="${va.Vdd !== false || va.OndD !== false ? '' : 'feid-ed-row-off'}">
              <td class="feid-crit-var">Direção (Vdd / OndD)</td>
              <td>≤ <input id="feidInDirCorV55" type="number" class="feid-ed-num-sm" min="0" max="180" step="5" value="${p.dirCorretoMaxDeg ?? 45}" ${evtTxt} />°</td>
              <td><span data-feid-mirror="dirAceMin">${Number(p.dirCorretoMaxDeg ?? 45) + 1}</span>° a <input id="feidInDirAceV55" type="number" class="feid-ed-num-sm" min="0" max="180" step="5" value="${p.dirAceitavelMaxDeg ?? 90}" ${evtTxt} />°</td>
              <td>&gt; <span data-feid-mirror="dirAceMax">${p.dirAceitavelMaxDeg ?? 90}</span>°</td>
            </tr>
            <tr data-feid-var-row="Vff" class="${va.Vff !== false ? '' : 'feid-ed-row-off'}">
              <td class="feid-crit-var">Intensidade do Vento (Vff)<br>
                <select id="feidInVentoModoV55" style="margin-top:3px;font-size:8.2pt !important;" onchange="atualizarPreviaTabelaFeidAoVivoV55()">
                  <option value="kt" ${!isBft ? 'selected' : ''}>Por Nós (kt)</option>
                  <option value="bft" ${isBft ? 'selected' : ''}>Por Beaufort (Bft)</option>
                </select>
              </td>
              <td>
                <span data-feid-vmode="kt" style="display:${!isBft ? 'inline' : 'none'};">≤ <input id="feidInVentoKtCorV55" type="number" class="feid-ed-num-sm" min="0" max="60" step="1" value="${p.ventoKtCorretoMax ?? 5}" ${evtTxt} /> kt</span>
                <span data-feid-vmode="bft" style="display:${isBft ? 'inline' : 'none'};">± <input id="feidInVentoBftCorV55" type="number" class="feid-ed-num-sm" min="0" max="6" step="1" value="${p.ventoBftCorretoMaxDesv ?? 0}" ${evtTxt} /> Bft</span>
              </td>
              <td>
                <span data-feid-vmode="kt" style="display:${!isBft ? 'inline' : 'none'};"><span data-feid-mirror="ktAceMin">${Number(p.ventoKtCorretoMax ?? 5) + 1}</span> a <input id="feidInVentoKtAceV55" type="number" class="feid-ed-num-sm" min="0" max="80" step="1" value="${p.ventoKtAceitavelMax ?? 10}" ${evtTxt} /> kt</span>
                <span data-feid-vmode="bft" style="display:${isBft ? 'inline' : 'none'};">± <input id="feidInVentoBftAceV55" type="number" class="feid-ed-num-sm" min="0" max="8" step="1" value="${p.ventoBftAceitavelMaxDesv ?? 1}" ${evtTxt} /> Bft</span>
              </td>
              <td>
                <span data-feid-vmode="kt" style="display:${!isBft ? 'inline' : 'none'};">&gt; <span data-feid-mirror="ktIncMin">${p.ventoKtAceitavelMax ?? 10}</span> kt</span>
                <span data-feid-vmode="bft" style="display:${isBft ? 'inline' : 'none'};">&gt; ± <span data-feid-mirror="bftIncMin">${Math.max(Number(p.ventoBftCorretoMaxDesv ?? 0), Number(p.ventoBftAceitavelMaxDesv ?? 1))}</span> Bft</span>
              </td>
            </tr>
            <tr data-feid-var-row="OndH" class="${va.OndH !== false ? '' : 'feid-ed-row-off'}">
              <td class="feid-crit-var">Altura de Onda (OndH • Hs)</td>
              <td>≤ ± <input id="feidInOndaCorretoV55" type="number" class="feid-ed-num-sm" min="0" max="10" step="0.1" value="${p.ondaCorretoMaxM ?? 0.5}" ${evtTxt} /> m</td>
              <td>± <span data-feid-mirror="ondaCor">${fmtNum(p.ondaCorretoMaxM ?? 0.5)}</span> a <input id="feidInOndaAceitavelV55" type="number" class="feid-ed-num-sm" min="0" max="15" step="0.1" value="${p.ondaAceitavelMaxM ?? 1.0}" ${evtTxt} /> m</td>
              <td>&gt; ± <span data-feid-mirror="ondaAce">${fmtNum(p.ondaAceitavelMaxM ?? 1.0)}</span> m</td>
            </tr>
            <tr data-feid-var-row="Vis" class="${va.Vis ? '' : 'feid-ed-row-off'}">
              <td class="feid-crit-var">Visibilidade (Vis)</td>
              <td>Boa ≥ <input id="feidInVisBoaM55" type="number" style="width:66px !important;text-align:center;font-weight:700;" min="500" max="50000" step="100" value="${p.visBoaMinM ?? 9999}" ${evtTxt} /> m</td>
              <td>Mod. ≥ <input id="feidInVisModM55" type="number" style="width:66px !important;text-align:center;font-weight:700;" min="100" max="20000" step="100" value="${p.visModeradaMinM ?? 4000}" ${evtTxt} /> m</td>
              <td>&lt; <span data-feid-mirror="visModM">${p.visModeradaMinM ?? 4000}</span> m (≥2 fx)</td>
            </tr>
            <tr data-feid-var-row="WW" class="${va.WW ? '' : 'feid-ed-row-off'}">
              <td class="feid-crit-var">Tempo Presente (WW)</td>
              <td>Fenômeno confirmado ou Tempo Bom</td>
              <td>Previsto isolado sem registro</td>
              <td>Fenômeno omitido / divergente</td>
            </tr>
          </tbody>
        </table>`;
    } else if (fk === 'ITRMET') {
      critEditHtml = `
        <table class="feid-crit-table">
          <thead><tr><th style="width:28%;"></th><th>Normal (N)</th><th>Atrasado (A)</th><th>Não Enviado (X)</th></tr></thead>
          <tbody>
            <tr>
              <td class="feid-crit-var">INMARSAT / IRIDIUM<br>(07:30Z e 19:30Z)</td>
              <td>Ins. +<input id="feidInTolInsV55" type="number" class="feid-ed-num-sm" min="0" max="180" step="1" value="${p.toleranciaInsercaoMin ?? 0}" ${evtTxt} /> min • Trm +<input id="feidInTolTrmV55" type="number" class="feid-ed-num-sm" min="0" max="180" step="1" value="${p.toleranciaTransmissaoMin ?? 0}" ${evtTxt} /> min</td>
              <td data-feid-mirror="tolTrmTxt">${p.incluirAtrasadoNoIndice ? 'Fora da janela (conta no índice)' : 'Fora da janela (penaliza índice)'}</td>
              <td>Sem registro no dia</td>
            </tr>
            <tr>
              <td class="feid-crit-var">RECIM (12Z, 18Z, 00Z)</td>
              <td>Prazo + tol. (<span data-feid-mirror="tolTrm">${p.toleranciaTransmissaoMin ?? 0}</span> min)</td>
              <td>Fora da janela ou Rádio em atraso</td>
              <td>Não enviado / sem DHG</td>
            </tr>
          </tbody>
        </table>`;
    } else if (fk === 'ITREC') {
      critEditHtml = `
        <table class="feid-crit-table">
          <thead><tr><th style="width:28%;"></th><th>Dentro do Prazo (ITREC)</th><th>Fora do Prazo</th><th>Meta / Referência</th></tr></thead>
          <tbody>
            <tr>
              <td class="feid-crit-var">Tempo de resposta (e-mails)<br>Contato Inicial − Entrada</td>
              <td>≤ <input id="feidInSlaDuV55" type="number" class="feid-ed-num-sm" min="1" max="30" step="1" value="${p.slaDiasUteis ?? 2}" ${evtTxt} /> dia(s) útil(eis)<br><small>(excl. Feriados e LIC)</small></td>
              <td>&gt; <span data-feid-mirror="sla">${p.slaDiasUteis ?? 2}</span> dia(s) útil(eis)</td>
              <td>Meta ≥ <span data-feid-mirror="metaPct">${fmtNum(p.metaPct ?? 98)}</span>%</td>
            </tr>
          </tbody>
        </table>`;
    } else {
      critEditHtml = `
        <div class="feid-ed-inline-bar" style="margin-bottom:6px;">
          <label><input id="feidInIgscIncluiRegularV55" type="checkbox" ${p.incluirRegularNoIndice !== false ? 'checked' : ''} ${evtChk} /> Incluir &quot;Regular&quot; no numerador do IGSC (&quot;Ótimo&quot; + &quot;Regular&quot;)</label>
        </div>
        <table class="feid-crit-table">
          <thead><tr><th style="width:28%;"></th><th>Contabilizado no IGSC</th><th>Negativo (Ruim)</th><th>Meta / Referência</th></tr></thead>
          <tbody>
            <tr>
              <td class="feid-crit-var">Conceitos do Questionário<br>(Anexo E — CH-10)</td>
              <td><span data-feid-mirror="igscFormula">${p.incluirRegularNoIndice !== false ? '"Ótimo" e "Regular"' : '"Ótimo"'}</span></td>
              <td>&quot;Ruim&quot;</td>
              <td>Meta ≥ <span data-feid-mirror="metaPct">${fmtNum(p.metaPct ?? 90)}</span>% • Anual (dez.)</td>
            </tr>
            <tr>
              <td class="feid-crit-var">Quesitos Avaliados<br>(Questões 1 a 4 + 5 opcional)</td>
              <td>1) Tempo resp. • 2) Clareza<br>3) Adequação • 4) Satisfação</td>
              <td>5) Sugestões/críticas<br>(texto livre opcional)</td>
              <td>Questionário em .ODT ou Link Público</td>
            </tr>
          </tbody>
        </table>`;
    }

    if (isSinglePage) {
      const refTop = f.cabecalhoRef || `(FEID nº ${f.numeroControle}, do CH-10..........................................................................)`;
      const motorParamBar = fk === 'ITREC'
        ? `<div class="feid-ed-inline-bar" style="margin-top:6px;"><span>Parâmetro do sistema (ITREC): prazo ≤ <input id="feidInSlaDuV55" type="number" class="feid-ed-num-sm" min="1" max="30" step="1" value="${p.slaDiasUteis ?? 2}" ${evtTxt} /> dia(s) útil(eis)</span></div>`
        : `<div class="feid-ed-inline-bar" style="margin-top:6px;"><label><input id="feidInIgscIncluiRegularV55" type="checkbox" ${p.incluirRegularNoIndice !== false ? 'checked' : ''} ${evtChk} /> Incluir &quot;Regular&quot;/&quot;Bom&quot; no cálculo do IGSC</label></div>`;
      return `
      <div class="sgq-id-print-page feid-print-page feid-single-page feid-studio-edit-page" data-feid-page="1">
        <div class="feid-top-ref">
          <input id="feidInCabRefV55" type="text" class="feid-ed-line" style="font-size:8.6pt !important;" value="${esc(refTop)}" ${evtTxt} />
        </div>
        <div class="feid-top-dash"></div>
        <div class="feid-doc-header">
          <input id="feidInOrgaoV55" type="text" class="feid-ed-hdr" value="${esc(f.orgao)}" ${evtTxt} />
          <input id="feidInOmV55" type="text" class="feid-ed-hdr" value="${esc(f.om)}" ${evtTxt} />
          <input id="feidInDivisaoV55" type="text" class="feid-ed-hdr" value="${esc(f.divisao)}" ${evtTxt} />
        </div>

        <div class="feid-ctrl-row">
          <div class="feid-ctrl-box">
            <div class="feid-ctrl-lbl">Nº de controle</div>
            <input id="feidInCtrlV55" type="text" class="feid-ed-center" style="font-weight:700;" value="${esc(f.numeroControle)}" ${evtTxt} />
          </div>
        </div>

        <table class="feid-main-table">
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Título (nome do indicador):</div>
              <textarea id="feidInTituloV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.titulo)}</textarea>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Propósito (para que o indicador se destina):</div>
              <textarea id="feidInPropositoV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.proposito)}</textarea>
            </td>
          </tr>
          <tr class="feid-4col-row">
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Abreviatura:</div>
              <input id="feidInAbrevV55" type="text" class="feid-ed-center" value="${esc(f.abreviatura)}" ${evtTxt} />
            </td>
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Unidade de medida:</div>
              <input id="feidInUnidadeV55" type="text" class="feid-ed-center" value="${esc(f.unidade)}" ${evtTxt} />
            </td>
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Periodicidade:</div>
              <input id="feidInPerV55" type="text" class="feid-ed-center" value="${esc(f.periodicidade)}" ${evtTxt} />
            </td>
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Data:</div>
              <input id="feidInDataV55" type="text" class="feid-ed-center" value="${esc(f.dataEmissao)}" ${evtTxt} />
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Quantificação do indicador (cálculo expresso por uma relação matemática):</div>
              <div id="feidEdFormulaMirrorV55">${_renderizarFormulaFeidInlineV55(form)}</div>
              <div style="margin-top:4px;">
                <input id="feidInFormulaV55" type="text" class="feid-ed-line" style="font-size:8.3pt !important;" value="${esc(f.quantificacaoTexto)}" placeholder="Texto customizado da fórmula (opcional — deixe vazio para fração automática)" ${evtTxt} />
              </div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Fonte dos dados (onde foram obtidos os dados):</div>
              <textarea id="feidInFonteV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.fonteDados)}</textarea>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Processo (onde se aplica):</div>
              <input id="feidInProcV55" type="text" class="feid-ed-line" value="${esc(f.processo)}" ${evtTxt} />
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Meta (valor desejável a ser atingido):</div>
              <div class="feid-val" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong data-feid-mirror="abrev">${esc(f.abreviatura || fk)}</strong>
                <span>≥</span>
                <input id="feidInMetaPctV55" type="number" class="feid-ed-num" min="1" max="100" step="0.5" value="${p.metaPct ?? 95}" ${evtTxt} />
                <span>%</span>
              </div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Critério para desdobramento da meta (tabela com subníveis para a meta, se aplicável):</div>
              <textarea id="feidInDesdV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.criterioDesdobramento)}</textarea>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Metodologia de análise (metodologia adotada para a análise dos dados ou resultados):</div>
              <textarea id="feidInMetIntroV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.metodologiaIntro)}</textarea>
              ${motorParamBar}
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Público-alvo (pessoas ou setores que utilizam os resultados):</div>
              <textarea id="feidInPubV55" class="feid-ed-ta" rows="1" ${evtTa}>${esc(f.publicoAlvo)}</textarea>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Responsável pelo indicador:</div>
              <textarea id="feidInRespV55" class="feid-ed-ta" rows="1" ${evtTa}>${esc(f.responsavel)}</textarea>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Observações:</div>
              <textarea id="feidInObsV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.observacoes)}</textarea>
            </td>
          </tr>
          <tr>
            <td colspan="2" style="width:52%;vertical-align:top;">
              <div class="feid-lbl" style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <span>Assinatura do proponente:</span>
                <button type="button" class="btn btn-xs btn-info" style="font-size:0.68rem;padding:2px 7px;" onclick="puxarEncarregadoProponenteFeidV55()">🎖️ Puxar Encarregado(a)</button>
              </div>
              <div class="feid-sign-box" style="margin-top:6px;display:flex;flex-direction:column;gap:3px;">
                <input id="feidInPropNomeV55" type="text" class="feid-ed-center" placeholder="Nome completo" value="${esc(f.proponenteNome)}" ${evtTxt} />
                <input id="feidInPropPostoV55" type="text" class="feid-ed-center" placeholder="Posto / Graduação" value="${esc(f.proponentePosto)}" ${evtTxt} />
                <textarea id="feidInPropCargoV55" class="feid-ed-ta" style="text-align:center;" rows="${String(f.proponenteCargo || '').includes('\n') ? 2 : 1}" placeholder="Cargo / Função" ${evtTa}>${esc(f.proponenteCargo)}</textarea>
              </div>
            </td>
            <td colspan="2" style="width:48%;vertical-align:top;">
              <div class="feid-lbl">Data:</div>
              <input id="feidInPropDataV55" type="text" class="feid-ed-line" placeholder="Ex.: 14/12/2021" value="${esc(f.proponenteData)}" ${evtTxt} />
            </td>
          </tr>
          <tr>
            <td colspan="2" style="width:52%;vertical-align:top;">
              <div class="feid-lbl">Assinatura do Chefe Imediato:</div>
              <div class="feid-sign-box" style="margin-top:6px;display:flex;flex-direction:column;gap:3px;">
                <input id="feidInChefeNomeV55" type="text" class="feid-ed-center" style="font-weight:700;" placeholder="Nome completo" value="${esc(f.chefeNome)}" ${evtTxt} />
                <input id="feidInChefePostoV55" type="text" class="feid-ed-center" placeholder="Posto / Graduação" value="${esc(f.chefePosto)}" ${evtTxt} />
                <input id="feidInChefeCargoV55" type="text" class="feid-ed-center" placeholder="Cargo / Função" value="${esc(f.chefeCargo)}" ${evtTxt} />
                <label style="display:inline-flex;align-items:center;justify-content:center;gap:5px;font-size:8.2pt;margin-top:3px;cursor:pointer;">
                  <input id="feidInChefeAssinadoV55" type="checkbox" ${f.chefeAssinadoDigitalmente ? 'checked' : ''} ${evtChk} />
                  <span>Carimbo ASSINADO DIGITALMENTE</span>
                </label>
              </div>
            </td>
            <td colspan="2" style="width:48%;vertical-align:top;">
              <div class="feid-lbl">Data:</div>
              <input id="feidInChefeDataV55" type="text" class="feid-ed-line" value="${esc(f.chefeData)}" ${evtTxt} />
            </td>
          </tr>
          <tr>
            <td colspan="4" style="vertical-align:top;">
              <div class="feid-lbl">Observações do Chefe Imediato:</div>
              <textarea id="feidInObsChefeV55" class="feid-ed-ta" rows="1" ${evtTa}>${esc(f.observacoesChefe)}</textarea>
            </td>
          </tr>
        </table>

        <div class="feid-page-foot">1 de 1</div>
      </div>`;
    }

    return `
      <div class="sgq-id-print-page feid-print-page feid-studio-edit-page" data-feid-page="1">
        <div class="feid-doc-header">
          <input id="feidInOrgaoV55" type="text" class="feid-ed-hdr" value="${esc(f.orgao)}" ${evtTxt} />
          <input id="feidInOmV55" type="text" class="feid-ed-hdr" value="${esc(f.om)}" ${evtTxt} />
          <input id="feidInDivisaoV55" type="text" class="feid-ed-hdr" value="${esc(f.divisao)}" ${evtTxt} />
        </div>

        <div class="feid-ctrl-row">
          <div class="feid-ctrl-box">
            <div class="feid-ctrl-lbl">Nº de controle</div>
            <input id="feidInCtrlV55" type="text" class="feid-ed-center" style="font-weight:700;" value="${esc(f.numeroControle)}" ${evtTxt} />
          </div>
        </div>

        <table class="feid-main-table">
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Título: (nome do indicador)</div>
              <textarea id="feidInTituloV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.titulo)}</textarea>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Propósito: (para que o indicador se destina)</div>
              <textarea id="feidInPropositoV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.proposito)}</textarea>
            </td>
          </tr>
          <tr class="feid-4col-row">
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Abreviatura:</div>
              <input id="feidInAbrevV55" type="text" class="feid-ed-center" value="${esc(f.abreviatura)}" ${evtTxt} />
            </td>
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Unidade de medida:</div>
              <input id="feidInUnidadeV55" type="text" class="feid-ed-center" value="${esc(f.unidade)}" ${evtTxt} />
            </td>
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Periodicidade:</div>
              <input id="feidInPerV55" type="text" class="feid-ed-center" value="${esc(f.periodicidade)}" ${evtTxt} />
            </td>
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Data:</div>
              <input id="feidInDataV55" type="text" class="feid-ed-center" value="${esc(f.dataEmissao)}" ${evtTxt} />
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Quantificação do indicador: (cálculo expresso por uma relação matemática)</div>
              <div id="feidEdFormulaMirrorV55">${_renderizarFormulaFeidInlineV55(form)}</div>
              ${formulaBarHtml}
              <div style="margin-top:5px;">
                <input id="feidInFormulaV55" type="text" class="feid-ed-line" style="font-size:8.5pt !important;" value="${esc(f.quantificacaoTexto)}" placeholder="Texto customizado da fórmula (opcional — deixe vazio para gerar fração automática acima)" ${evtTxt} />
              </div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Fonte dos dados: (onde foram obtidos os dados):</div>
              <textarea id="feidInFonteV55" class="feid-ed-ta" rows="3" ${evtTa}>${esc(f.fonteDados)}</textarea>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Processo (onde se aplica):</div>
              <input id="feidInProcV55" type="text" class="feid-ed-line" value="${esc(f.processo)}" ${evtTxt} />
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Meta (valor desejável a ser atingido):</div>
              <div class="feid-val" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong data-feid-mirror="abrev">${esc(f.abreviatura || fk)}</strong>
                <span>≥</span>
                <input id="feidInMetaPctV55" type="number" class="feid-ed-num" min="1" max="100" step="0.5" value="${p.metaPct ?? 95}" ${evtTxt} />
                <span>%</span>
              </div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Critério para desdobramento da meta: (tabela com subníveis para a meta, se aplicável):</div>
              <input id="feidInDesdV55" type="text" class="feid-ed-line" value="${esc(f.criterioDesdobramento)}" ${evtTxt} />
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Metodologia de análise (metodologia adotada para a análise dos dados ou resultados):</div>
              <textarea id="feidInMetIntroV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.metodologiaIntro)}</textarea>
              ${critEditHtml}
              <div style="margin-top:6px;">
                <textarea id="feidInMetNotasV55" class="feid-ed-ta" rows="2" placeholder="Notas metodológicas abaixo da tabela (opcional)..." ${evtTa}>${esc(f.metodologiaNotas)}</textarea>
              </div>
              <div style="margin-top:5px;">
                <textarea id="feidInServidorV55" class="feid-ed-ta" rows="2" placeholder="Caminho no servidor de arquivos (opcional)..." ${evtTa}>${esc(f.caminhoServidor)}</textarea>
              </div>
            </td>
          </tr>
        </table>

        <div class="feid-page-foot">1 de 2</div>
      </div>

      <div class="sgq-id-print-page feid-print-page feid-print-page-break feid-studio-edit-page" data-feid-page="2">
        <div class="feid-anexo-top">Anexo a FEID <span data-feid-mirror="ctrl">${esc(f.numeroControle)}</span></div>

        <table class="feid-main-table">
          <tr>
            <td colspan="2">
              <div class="feid-lbl">Público-alvo: (pessoas ou setores que utilizam os resultados)</div>
              <textarea id="feidInPubV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.publicoAlvo)}</textarea>
            </td>
          </tr>
          <tr>
            <td colspan="2">
              <div class="feid-lbl">Responsável pelo indicador:</div>
              <textarea id="feidInRespV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.responsavel)}</textarea>
            </td>
          </tr>
          <tr>
            <td colspan="2">
              <div class="feid-lbl">Observações:</div>
              <textarea id="feidInObsV55" class="feid-ed-ta" rows="3" ${evtTa}>${esc(f.observacoes)}</textarea>
            </td>
          </tr>
          <tr>
            <td style="width:52%;vertical-align:top;">
              <div class="feid-lbl" style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <span>Assinatura do proponente:</span>
                <button type="button" class="btn btn-xs btn-info" style="font-size:0.68rem;padding:2px 7px;" onclick="puxarEncarregadoProponenteFeidV55()">🎖️ Puxar Encarregado(a)</button>
              </div>
              <div class="feid-sign-box" style="margin-top:8px;display:flex;flex-direction:column;gap:4px;">
                <input id="feidInPropNomeV55" type="text" class="feid-ed-center" placeholder="Nome completo" value="${esc(f.proponenteNome)}" ${evtTxt} />
                <input id="feidInPropPostoV55" type="text" class="feid-ed-center" placeholder="Posto / Graduação" value="${esc(f.proponentePosto)}" ${evtTxt} />
                <input id="feidInPropCargoV55" type="text" class="feid-ed-center" placeholder="Cargo / Função" value="${esc(f.proponenteCargo)}" ${evtTxt} />
              </div>
            </td>
            <td style="width:48%;vertical-align:top;">
              <div class="feid-lbl">Data:</div>
              <input id="feidInPropDataV55" type="text" class="feid-ed-line" placeholder="Ex.: 28 de dezembro de 2026" value="${esc(f.proponenteData)}" ${evtTxt} />
            </td>
          </tr>
          <tr>
            <td style="width:52%;vertical-align:top;">
              <div class="feid-lbl">Assinatura do Chefe Imediato:</div>
              <div class="feid-sign-box" style="margin-top:8px;display:flex;flex-direction:column;gap:4px;">
                <input id="feidInChefeNomeV55" type="text" class="feid-ed-center" style="font-weight:700;" placeholder="Nome completo" value="${esc(f.chefeNome)}" ${evtTxt} />
                <input id="feidInChefePostoV55" type="text" class="feid-ed-center" placeholder="Posto / Graduação" value="${esc(f.chefePosto)}" ${evtTxt} />
                <input id="feidInChefeCargoV55" type="text" class="feid-ed-center" placeholder="Cargo / Função" value="${esc(f.chefeCargo)}" ${evtTxt} />
                <label style="display:inline-flex;align-items:center;justify-content:center;gap:5px;font-size:8.4pt;margin-top:4px;cursor:pointer;">
                  <input id="feidInChefeAssinadoV55" type="checkbox" ${f.chefeAssinadoDigitalmente ? 'checked' : ''} ${evtChk} />
                  <span>Carimbo ASSINADO DIGITALMENTE</span>
                </label>
              </div>
            </td>
            <td style="width:48%;vertical-align:top;">
              <div class="feid-lbl">Data:</div>
              <input id="feidInChefeDataV55" type="text" class="feid-ed-line" value="${esc(f.chefeData)}" ${evtTxt} />
            </td>
          </tr>
          <tr>
            <td colspan="2" style="vertical-align:top;">
              <div class="feid-lbl">Observações do Chefe Imediato:</div>
              <textarea id="feidInObsChefeV55" class="feid-ed-ta" rows="2" ${evtTa}>${esc(f.observacoesChefe)}</textarea>
            </td>
          </tr>
        </table>

        <div class="feid-page-foot" style="margin-top:24px;">2 de 2</div>
      </div>`;
  }

  function recalcularZoomStudioFeidV55() {
    const wraps = document.querySelectorAll('.feid-studio-zoom-wrap');
    if (!wraps.length) return;
    wraps.forEach(wrap => {
      const pane = wrap.closest('.feid-studio-pane');
      let z = 1;
      if (_feidStudioZoomModeV55 === 'auto') {
        const availW = pane ? (pane.clientWidth || 640) : 640;
        const maxZ = document.getElementById('feidStudioBodyV55')?.classList.contains('is-readonly') ? 1.06 : 0.98;
        z = Math.max(0.56, Math.min(maxZ, (availW - 28) / 794));
      } else {
        z = Number(_feidStudioZoomModeV55) || 1;
      }
      wrap.style.zoom = String(Number(z.toFixed(3)));
    });
  }

  function definirZoomStudioFeidV55(mode) {
    _feidStudioZoomModeV55 = String(mode || 'auto');
    recalcularZoomStudioFeidV55();
    document.querySelectorAll('[data-feid-zoom]').forEach(b => {
      b.classList.toggle('is-active', b.getAttribute('data-feid-zoom') === _feidStudioZoomModeV55);
    });
  }

  function irParaPaginaStudioFeidV55(pageNum) {
    const idx = pageNum === 2 ? 1 : 0;
    const panes = [document.getElementById('feidStudioLeftPaneV55'), document.getElementById('feidStudioRightPaneV55')].filter(Boolean);
    _feidStudioScrollLockV55 = true;
    panes.forEach(pane => {
      const pages = pane.querySelectorAll('.feid-print-page');
      const target = pages[idx];
      if (target) pane.scrollTo({ top: Math.max(0, target.offsetTop - 8), behavior: 'smooth' });
    });
    setTimeout(() => { _feidStudioScrollLockV55 = false; }, 380);
  }

  function _vincularScrollSincronizadoStudioV55() {
    const left = document.getElementById('feidStudioLeftPaneV55');
    const right = document.getElementById('feidStudioRightPaneV55');
    if (!left || !right) return;
    const syncScroll = (src, dst) => {
      if (_feidStudioScrollLockV55) return;
      const srcMax = Math.max(1, src.scrollHeight - src.clientHeight);
      const dstMax = Math.max(1, dst.scrollHeight - dst.clientHeight);
      _feidStudioScrollLockV55 = true;
      dst.scrollTop = (src.scrollTop / srcMax) * dstMax;
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => { _feidStudioScrollLockV55 = false; });
      else _feidStudioScrollLockV55 = false;
    };
    left.onscroll = () => syncScroll(left, right);
    right.onscroll = () => syncScroll(right, left);
  }

  async function selecionarFeidNoStudioV55(nextKey) {
    const fkNext = typeof global.resolverChaveFeidV55 === 'function' ? global.resolverChaveFeidV55(nextKey) : (nextKey || 'IAAMT');
    if (fkNext === _feidCmdSelectedKeyV55) return;
    const perm = usuarioPodeEditarFeidV55();
    if (perm.podeEditar && _feidStudioDirtyV55 && document.getElementById('feidInCtrlV55') && typeof global.salvarRascunhoFeidV55 === 'function') {
      const prevKey = _feidCmdSelectedKeyV55;
      await global.salvarRascunhoFeidV55(prevKey, coletarFormularioFeidUiV55());
      toast(`📝 Alterações em ${prevKey} guardadas em rascunho.`);
    }
    _feidStudioDirtyV55 = false;
    _feidCmdSelectedKeyV55 = fkNext;
    renderizarStudioFolhaDuplaFeidV55();
  }

  function renderizarStudioFolhaDuplaFeidV55() {
    const bd = document.getElementById('feidStudioBackdropV55');
    const topEl = document.getElementById('feidStudioTopbarV55');
    const bodyEl = document.getElementById('feidStudioBodyV55');
    if (!bd || !topEl || !bodyEl || typeof global.obterCatalogoFeidV55 !== 'function') return;

    const cat = global.obterCatalogoFeidV55();
    const fk = typeof global.resolverChaveFeidV55 === 'function' ? global.resolverChaveFeidV55(_feidCmdSelectedKeyV55) : 'IAAMT';
    _feidCmdSelectedKeyV55 = fk;
    const activeObj = cat.active[fk];
    const hasDraft = Boolean(cat.drafts && cat.drafts[fk]);
    const editObj = hasDraft ? cat.drafts[fk] : activeObj;
    const perm = usuarioPodeEditarFeidV55();
    const histCount = (cat.history || []).filter(h => h.feidKey === fk).length;

    const pillsHtml = _feidMetaCardsV55.map(mc => {
      const isAct = mc.key === fk;
      const isDr = Boolean(cat.drafts?.[mc.key]);
      return `<button type="button" class="feid-studio-pill ${isAct ? 'is-active' : ''}" onclick="selecionarFeidNoStudioV55('${mc.key}')">${mc.icon} ${mc.key}${isDr ? ' •' : ''}</button>`;
    }).join('');

    const zoomBtnsHtml = [
      { m: 'auto', lbl: 'Auto' },
      { m: '0.85', lbl: '85%' },
      { m: '1', lbl: '100%' },
      { m: '1.15', lbl: '115%' }
    ].map(z => `<button type="button" class="feid-studio-pill ${_feidStudioZoomModeV55 === z.m ? 'is-active' : ''}" data-feid-zoom="${z.m}" onclick="definirZoomStudioFeidV55('${z.m}')">${z.lbl}</button>`).join('');

    topEl.innerHTML = `
      <div class="feid-studio-topbar-group">
        <button type="button" class="btn btn-xs" onclick="fecharEditorFolhaDuplaFeidV55()">← Voltar</button>
        ${pillsHtml}
        <span class="badge ${hasDraft ? 'badge-warn' : 'badge-info'}">${hasDraft ? `📝 Rascunho (Rev.${activeObj.revisionNumber})` : `Rev.${activeObj.revisionNumber} Ativa`}</span>
        <span id="feidStudioDirtyBadgeV55" class="badge badge-warn" style="display:${_feidStudioDirtyV55 ? 'inline-flex' : 'none'};">● Alterado</span>
      </div>
      <div class="feid-studio-topbar-group">
        <button type="button" class="feid-studio-pill" onclick="irParaPaginaStudioFeidV55(1)">Pág. 1</button>
        ${(fk === 'ITREC' || fk === 'IGSC') ? '' : `<button type="button" class="feid-studio-pill" onclick="irParaPaginaStudioFeidV55(2)">Pág. 2</button>`}
        ${zoomBtnsHtml}
      </div>
      <div class="feid-studio-topbar-group">
        ${perm.podeEditar ? `
          <button type="button" class="btn btn-xs" onclick="salvarRascunhoFeidUiV55()">💾 Salvar Rascunho</button>
          ${hasDraft ? `<button type="button" class="btn btn-xs btn-danger" onclick="descartarRascunhoFeidUiV55()">🗑️ Descartar</button>` : ''}
          <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="abrirModalPublicarFeidV55('publish')">🚀 Publicar Revisão</button>
          <button type="button" class="btn btn-xs btn-ghost" onclick="abrirModalPublicarFeidV55('restore_default')">↺ Padrão</button>
        ` : `<button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="if(typeof abrirModalAdminV45==='function')abrirModalAdminV45()">🔓 Liberar Edição (Admin)</button>`}
        <button type="button" class="btn btn-xs btn-info" onclick="imprimirCardFeidV55('${fk}', true)">🖨️ Imprimir</button>
        <button type="button" class="btn btn-xs btn-success" onclick="baixarOdtAtualFeidUiV55()">📄 .ODT</button>
        <button type="button" class="btn btn-xs btn-ghost" onclick="abrirModalHistoricoFeidV55('${fk}')">🕘 (${histCount})</button>
      </div>`;

    const a4Html = typeof global.montarHtmlFeidOficialA4V55 === 'function'
      ? global.montarHtmlFeidOficialA4V55(fk, { feidOverride: editObj })
      : '';

    if (perm.podeEditar) {
      bodyEl.classList.remove('is-readonly');
      bodyEl.innerHTML = `
        <div class="feid-studio-col">
          <div class="feid-studio-col-head">
            <span>✏️ FOLHA EDITÁVEL — ${esc(fk)} (preencha direto nos campos na posição oficial)</span>
            <span style="color:#38bdf8;">Editável</span>
          </div>
          <div id="feidStudioLeftPaneV55" class="feid-studio-pane">
            <div class="feid-studio-zoom-wrap">${montarHtmlFolhaEditavelFeidV55(editObj)}</div>
          </div>
        </div>
        <div class="feid-studio-col">
          <div class="feid-studio-col-head">
            <span>👁️ PRÉVIA REAL DE IMPRESSÃO (${(fk === 'ITREC' || fk === 'IGSC') ? 'A4 • 1 Página' : 'A4 • 2 Páginas'})</span>
            <span style="color:#34d399;">Tempo Real</span>
          </div>
          <div id="feidStudioRightPaneV55" class="feid-studio-pane">
            <div id="feidStudioPreviewHostV55" class="feid-studio-zoom-wrap">${a4Html}</div>
          </div>
        </div>`;
      bodyEl.querySelectorAll('.feid-ed-ta').forEach(ta => autoAjustarAlturaTextareaFeidV55(ta));
      _vincularScrollSincronizadoStudioV55();
    } else {
      bodyEl.classList.add('is-readonly');
      bodyEl.innerHTML = `
        <div class="feid-studio-col">
          <div class="feid-studio-col-head">
            <span>🔒 MODO LEITURA &amp; IMPRESSÃO — ${esc(fk)} (${esc(perm.motivo)})</span>
            <span>Folha A4 Oficial</span>
          </div>
          <div id="feidStudioRightPaneV55" class="feid-studio-pane">
            <div id="feidStudioPreviewHostV55" class="feid-studio-zoom-wrap">${a4Html}</div>
          </div>
        </div>`;
    }
    recalcularZoomStudioFeidV55();
  }

  function abrirEditorFolhaDuplaFeidV55(feidKey) {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      toast('💻 O Editor das FEIDs é exclusivo para Desktop.');
      return;
    }
    const bd = document.getElementById('feidStudioBackdropV55');
    if (!bd) return;
    _feidCmdSelectedKeyV55 = typeof global.resolverChaveFeidV55 === 'function' ? global.resolverChaveFeidV55(feidKey) : (feidKey || 'IAAMT');
    _feidStudioOpenV55 = true;
    _feidStudioDirtyV55 = false;
    bd.classList.add('open');
    renderizarStudioFolhaDuplaFeidV55();
    if (typeof window !== 'undefined') {
      if (_feidStudioResizeHandlerV55) window.removeEventListener('resize', _feidStudioResizeHandlerV55);
      _feidStudioResizeHandlerV55 = () => { if (_feidStudioOpenV55) recalcularZoomStudioFeidV55(); };
      window.addEventListener('resize', _feidStudioResizeHandlerV55);

      if (_feidStudioEscHandlerV55) window.removeEventListener('keydown', _feidStudioEscHandlerV55);
      _feidStudioEscHandlerV55 = ev => {
        if (ev.key !== 'Escape' || !_feidStudioOpenV55) return;
        const pubOpen = document.getElementById('feidPublishModalV55')?.classList.contains('open');
        const histOpen = document.getElementById('feidHistoryModalV55')?.classList.contains('open');
        const prevOpen = document.getElementById('sgqIdPreviewBackdrop')?.classList.contains('open');
        const admOpen = document.getElementById('smmAdminModal')?.classList.contains('open');
        if (!pubOpen && !histOpen && !prevOpen && !admOpen) fecharEditorFolhaDuplaFeidV55();
      };
      window.addEventListener('keydown', _feidStudioEscHandlerV55);
    }
  }

  function fecharEditorFolhaDuplaFeidV55() {
    const bd = document.getElementById('feidStudioBackdropV55');
    if (bd) bd.classList.remove('open');
    _feidStudioOpenV55 = false;
    _feidStudioDirtyV55 = false;
    if (typeof window !== 'undefined') {
      if (_feidStudioResizeHandlerV55) { window.removeEventListener('resize', _feidStudioResizeHandlerV55); _feidStudioResizeHandlerV55 = null; }
      if (_feidStudioEscHandlerV55) { window.removeEventListener('keydown', _feidStudioEscHandlerV55); _feidStudioEscHandlerV55 = null; }
    }
    renderizarPainelFeidComandoV55();
  }

  function _obterSnapshotCardFeidV55(feidKey, useFormIfOpen = false) {
    const fk = typeof global.resolverChaveFeidV55 === 'function' ? global.resolverChaveFeidV55(feidKey) : (feidKey || 'IAAMT');
    if (useFormIfOpen && document.getElementById('feidInCtrlV55') && _feidCmdSelectedKeyV55 === fk) {
      return coletarFormularioFeidUiV55();
    }
    const cat = global.obterCatalogoFeidV55();
    return cat.drafts?.[fk] || cat.active?.[fk] || null;
  }

  function visualizarCardFeidV55(feidKey) {
    if (typeof global.abrirPreviaFeidOficialA4V55 !== 'function') return;
    const fk = typeof global.resolverChaveFeidV55 === 'function' ? global.resolverChaveFeidV55(feidKey) : (feidKey || 'IAAMT');
    const obj = _obterSnapshotCardFeidV55(fk, true);
    const isDraft = Boolean(global.obterCatalogoFeidV55()?.drafts?.[fk]);
    global.abrirPreviaFeidOficialA4V55(fk, obj, isDraft ? 'Rascunho' : '');
  }

  function imprimirCardFeidV55(feidKey, useFormIfOpen = false) {
    const fk = typeof global.resolverChaveFeidV55 === 'function' ? global.resolverChaveFeidV55(feidKey) : (feidKey || 'IAAMT');
    const obj = _obterSnapshotCardFeidV55(fk, useFormIfOpen);
    if (typeof global.imprimirFeidOficialA4V55 === 'function') {
      global.imprimirFeidOficialA4V55(fk, obj);
    } else if (typeof global.abrirPreviaFeidOficialA4V55 === 'function') {
      global.abrirPreviaFeidOficialA4V55(fk, obj, '');
    }
  }

  function baixarOdtCardFeidV55(feidKey) {
    if (typeof global.baixarFeidOdtV55 !== 'function') return;
    const fk = typeof global.resolverChaveFeidV55 === 'function' ? global.resolverChaveFeidV55(feidKey) : (feidKey || 'IAAMT');
    const obj = _obterSnapshotCardFeidV55(fk, true);
    global.baixarFeidOdtV55(fk, obj);
  }

  function renderizarPainelFeidComandoV55() {
    const box = document.getElementById('secCmdPanelFeid');
    if (!box || typeof global.obterCatalogoFeidV55 !== 'function') return;
    const cat = global.obterCatalogoFeidV55();
    const fk = typeof global.resolverChaveFeidV55 === 'function' ? global.resolverChaveFeidV55(_feidCmdSelectedKeyV55) : 'IAAMT';
    _feidCmdSelectedKeyV55 = fk;
    const perm = usuarioPodeEditarFeidV55();

    const statusBar = perm.podeEditar
      ? `<div class="gov-card" style="border-color:rgba(16,185,129,0.42);background:rgba(16,185,129,0.09);padding:9px 13px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:0.79rem;">
          <span>🔓 <strong>Edição Liberada (${esc(perm.papel)}):</strong> clique em qualquer FEID abaixo para abrir o <strong>Editor Folha Dupla em Tela Cheia</strong> (folha editável à esquerda + prévia de impressão em tempo real à direita).</span>
        </div>`
      : `<div class="gov-card" style="border-color:rgba(245,158,11,0.45);background:rgba(245,158,11,0.10);padding:9px 13px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:0.79rem;">
          <span>🔒 <strong>Modo Leitura e Impressão:</strong> ${esc(perm.motivo)} Você pode visualizar, imprimir A4 e baixar .ODT livremente.</span>
          <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="if(typeof abrirModalAdminV45==='function')abrirModalAdminV45()">🔓 Liberar Edição (Admin)</button>
        </div>`;

    const cardsHtml = _feidMetaCardsV55.map(mc => {
      const fItem = cat.active[mc.key];
      const dItem = cat.drafts?.[mc.key];
      const cur = dItem || fItem;
      const curMeta = String(cur?.params?.metaPct ?? 95).replace('.', ',');
      const histCount = (cat.history || []).filter(h => h.feidKey === mc.key).length;
      const dtBr = fItem.publishedAt ? new Date(fItem.publishedAt).toLocaleDateString('pt-BR') : (fItem.dataEmissao || 'Padrão');
      return `<div class="feid-showcase-card ${dItem ? 'is-draft' : ''}" role="button" tabindex="0" onclick="abrirEditorFolhaDuplaFeidV55('${mc.key}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();abrirEditorFolhaDuplaFeidV55('${mc.key}');}">
        <div>
          <div class="feid-showcase-card-top">
            <div>
              <div style="font-size:0.96rem;font-weight:800;color:var(--accent);">${mc.icon} ${esc(mc.key)}</div>
              <div style="font-size:0.76rem;color:var(--text-muted);margin-top:2px;">${esc(mc.badge)} • Controle <strong>${esc(cur.numeroControle)}</strong></div>
            </div>
            <span class="badge ${dItem ? 'badge-warn' : 'badge-info'}">${dItem ? '📝 Rascunho' : `Rev.${fItem.revisionNumber}`}</span>
          </div>
          <div style="font-size:0.81rem;font-weight:600;margin-top:8px;line-height:1.35;">${esc(cur.titulo)}</div>
          <div class="feid-showcase-meta-row" style="margin-top:8px;">
            <span class="badge badge-success">Meta ≥ ${esc(curMeta)}%</span>
            <span>Atualização: ${esc(dtBr)}</span>
          </div>
        </div>
        <div class="feid-showcase-actions">
          <button type="button" class="btn btn-xs btn-primary" style="font-weight:700;" onclick="event.stopPropagation();abrirEditorFolhaDuplaFeidV55('${mc.key}')">${perm.podeEditar ? '✏️ Editar Folha Dupla' : '👁️ Abrir Folha A4'}</button>
          <button type="button" class="btn btn-xs btn-info" onclick="event.stopPropagation();visualizarCardFeidV55('${mc.key}')">👁️ Visualizar</button>
          <button type="button" class="btn btn-xs" onclick="event.stopPropagation();imprimirCardFeidV55('${mc.key}')">🖨️ Imprimir A4</button>
          <button type="button" class="btn btn-xs btn-success" onclick="event.stopPropagation();baixarOdtCardFeidV55('${mc.key}')">📄 .ODT</button>
          <button type="button" class="btn btn-xs btn-ghost" onclick="event.stopPropagation();abrirModalHistoricoFeidV55('${mc.key}')">🕘 (${histCount})</button>
        </div>
      </div>`;
    }).join('');

    box.innerHTML = `<div class="feid-cmd-wrap">
      ${statusBar}
      <div class="feid-showcase-grid">${cardsHtml}</div>
    </div>`;
  }

  const exportsMap = {
    obterBasePublicaLinksSMMV53,
    copiarLinkMascaradoHtmlV53,
    copiarEmailComLinksMascaradosV53,
    abrirGuiaDominioProprioV53,
    obterCicloETriAtualSGQV53,
    obterTrimestresDisponiveisCicloSGQV53,
    obterMesesDisponiveisCicloSGQV53,
    sincronizarSelectTrimestresSGQV53,
    sincronizarSelectMesesSGQV53,
    renderizarGrafico3dInterativoV65,
    hidratarGraficosApexSgqV53,
    inicializarParalaxeSgqV53,
    garantirDelegacaoEncarregadoV53,
    obterEncarregadoTitularAutomaticoV53,
    listarOficiaisSecaoV53,
    obterPermissaoDespachoEncarregadoV53,
    usuarioPodeGerenciarDelegacaoEncarregadoV53,
    salvarDelegacaoEncarregadoV53,
    alternarAutorizacaoSupervisorEncarregadoV53,
    renderizarAlertaEncarregadoPendentesV53,
    dispensarAlertaEncarregadoV53,
    abrirPainelAprovacoesEncarregadoV53,
    calcularDiasUteisEntreDatasV53,
    obterSlaDiasUteisAtendV53,
    definirSlaDiasUteisAtendV53,
    classificarPrazoAtendimentoV53,
    montarUrlPesquisaPublicaV53,
    gerarLinkPesquisaAtendimentoV53,
    sincronizarRespostasPesquisaAtendimentoV53,
    iniciarModoPesquisaPublicaV53,
    resumoTrimestralAtendimentoV53,
    abrirPreviaFichaOficialAtendimentoV53,
    exibirPopupParecerAuditoriaIAV53,
    fecharPopupParecerAuditoriaIAV53,
    aplicarParecerIaNaAuditoriaV53,
    alternarExpandirModalV53,
    decorarModaisExpansiveisV53,
    instalarModaisExpansiveisUniversaisV53,
    obterModeloEmailAtendimentoV53,
    montarTextoEmailAtendimentoV53,
    inserirVariavelEmailAtendimentoV53,
    abrirModalConfigEmailAtendimentoV53,
    salvarModeloEmailAtendimentoV53,
    restaurarModeloEmailAtendimentoPadraoV53,
    copiarPreviaEmailAtendimentoV53,
    sanitizarSlugPesquisaV53,
    normalizarConfigPesquisaV53,
    obterConfigPesquisaV53,
    salvarConfigPesquisaV53,
    extrairNotaIndiceRespostaPesquisaV53,
    copiarLinkGeralPesquisaV53,
    abrirModalConfigPesquisaV53,
    salvarConfigPesquisaModalV53,
    restaurarConfigPesquisaPadraoV53,
    adicionarPerguntaPesquisaBuilderV53,
    removerPerguntaPesquisaBuilderV53,
    moverPerguntaPesquisaBuilderV53,
    atualizarPreviaUrlBuilderV53,
    _sincronizarDraftPerguntasDoModalV53,
    renderizarListaPerguntasBuilderV53,
    usuarioPodeEditarFeidV55,
    validarCredencialPublicacaoFeidV55,
    renderizarPainelFeidComandoV55,
    selecionarFeidComandoV55,
    coletarFormularioFeidUiV55,
    atualizarPreviaTabelaFeidAoVivoV55,
    salvarRascunhoFeidUiV55,
    descartarRascunhoFeidUiV55,
    puxarEncarregadoProponenteFeidV55,
    abrirPreviaAtualFeidUiV55,
    baixarOdtAtualFeidUiV55,
    abrirModalPublicarFeidV55,
    confirmarPublicacaoFeidUiV55,
    abrirModalHistoricoFeidV55,
    visualizarHistoricoFeidA4V55,
    abrirEditorFolhaDuplaFeidV55,
    fecharEditorFolhaDuplaFeidV55,
    renderizarStudioFolhaDuplaFeidV55,
    montarHtmlFolhaEditavelFeidV55,
    irParaPaginaStudioFeidV55,
    definirZoomStudioFeidV55,
    recalcularZoomStudioFeidV55,
    autoAjustarAlturaTextareaFeidV55,
    selecionarFeidNoStudioV55,
    visualizarCardFeidV55,
    imprimirCardFeidV55,
    baixarOdtCardFeidV55
  };

  // ==========================================================================
  // 9. STUDIO DE APRESENTAÇÃO TRIMESTRAL AO COMANDANTE (v55.1)
  //    - Isolamento estrito ao trimestre fechado selecionado
  //    - 9 gráficos SVG autossuficientes + Roteiro 10 slides 100% editável
  //    - 3 temas 16:9, imagens próprias, IA Gemini opcional, Player + .HTML offline
  // ==========================================================================
  let _presCicloSelV55 = null;
  let _presTriSelV55 = null;
  let _presSelectedIdxV55 = 0;
  let _presFullscreenV55 = false;
  let _presDragIdxV55 = -1;
  let _presLastSnapshotV55 = null;
  let _presAiPendingV55 = false;
  let _presAiSuggestionV55 = null;
  let _presPlayerIdxV55 = 0;
  let _presPlayerOpenV55 = false;
  let _presPlayerNotesOpenV55 = false;
  let _presPlayerGridOpenV55 = false;
  let _presPlayerStartMsV55 = 0;
  let _presPlayerTimerV55 = null;
  let _presPlayerKeyHandlerV55 = null;
  let _presUnsavedV55 = false;
  let _presSeedTriedV55 = false;
  let _presSeedLoadingV55 = false;

  const PRES_THEMES_V55 = [
    { id: 'naval_dark', label: '⚓ Naval Escuro' },
    { id: 'mb_light', label: '🏛️ Claro Institucional MB' },
    { id: 'exec_modern', label: '✨ Executivo Moderno' }
  ];

  const PRES_LAYOUTS_V55 = [
    { id: 'cover', label: 'Capa Institucional' },
    { id: 'kpi_chart', label: 'Semáforo / KPIs + Gráfico' },
    { id: 'chart_bullets', label: 'Gráfico + Tópicos Executivos' },
    { id: 'dual_charts', label: 'Dois Gráficos SGQ Lado a Lado' },
    { id: 'two_cols', label: 'Duas Colunas (Análise & Ação)' },
    { id: 'image_text', label: 'Imagem / Foto + Tópicos' },
    { id: 'free_text', label: 'Texto / Briefing Livre' },
    { id: 'closing', label: 'Encerramento & Considerações' }
  ];

  const PRES_CHARTS_V55 = [
    { id: 'none', label: '— Nenhum gráfico —' },
    { id: 'semaforo_metas', label: '🚦 Semáforo Geral (8 Indicadores vs Meta)' },
    { id: 'iaamt_evolucao', label: '⚠️ IAAMT — Evolução Trimestral (4 Trim.)' },
    { id: 'iaamt_areas', label: '🗺️ IAAMT — Desempenho por Área METAREA V' },
    { id: 'iaamt_fenomenos', label: '🌪️ IAAMT — Distribuição por Fenômeno' },
    { id: 'iamet_evolucao', label: '🌊 IAMET 24H vs 48H — Evolução (4 Trim.)' },
    { id: 'iamet_params', label: '🧭 IAMET — Parâmetros (Vdd/Vff/Ond/Vis/WW)' },
    { id: 'itrmet_canais', label: '📡 ITRMET — Canais INMARSAT / IRIDIUM / RECIM' },
    { id: 'atend_trimestre', label: '📦 ITREC & IGSC — Atendimento ao Cliente CH-10' },
    { id: 'cnpa_trimestre', label: '🚨 Alertas CNPA — Baía de Guanabara' }
  ];

  function obterMesesDoTrimestreFechadoV55(cicloAno, triNum) {
    const cy = Number(cicloAno) || new Date().getFullYear();
    const tr = Math.max(1, Math.min(4, Number(triNum) || 1));
    if (tr === 1) return [`${cy - 1}-12`, `${cy}-01`, `${cy}-02`];
    if (tr === 2) return [`${cy}-03`, `${cy}-04`, `${cy}-05`];
    if (tr === 3) return [`${cy}-06`, `${cy}-07`, `${cy}-08`];
    return [`${cy}-09`, `${cy}-10`, `${cy}-11`];
  }

  function _mesParaCicloETriV55(ymStr) {
    const m = String(ymStr || '').match(/^(\d{4})-(\d{2})/);
    if (!m) return null;
    const yr = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    if (!yr || mo < 1 || mo > 12) return null;
    if (mo === 12) return { ciclo: yr + 1, tri: 1, idx: (yr + 1) * 4 + 1 };
    const tri = mo <= 2 ? 1 : (mo <= 5 ? 2 : (mo <= 8 ? 3 : 4));
    return { ciclo: yr, tri, idx: yr * 4 + tri };
  }

  function _classificarFenAvisoV55(tipoRaw) {
    if (typeof global.classificarFenomenoAviso === 'function') return global.classificarFenomenoAviso(tipoRaw);
    const up = String(tipoRaw || '').toUpperCase();
    if (/RESSACA|ONDAS/.test(up) && /RESSACA/.test(up)) return 'RESSACA';
    if (/MAR GROSSO|MAR MUITO GROSSO|AGITA|ONDA/.test(up)) return 'MAR / ONDA';
    if (/VISIB|NEVOEIRO/.test(up)) return 'BAIXA VISIB.';
    if (/SUBTROP|CICLONE|TEMPESTADE/.test(up)) return 'SUBTROPICAL';
    return 'VENTO';
  }

  function _resolverPeriodoRowAvisoV55(rw, fbPer) {
    if (typeof global.extrairPeriodoRealLinhaAvisoSMM === 'function') {
      const p = String(global.extrairPeriodoRealLinhaAvisoSMM(rw, fbPer) || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(p)) return p;
    }
    const cand = String(rw?.dtIniISO || rw?.refDate || fbPer || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(cand)) return cand;
    const dtBr = String(rw?.emissao || rw?.data || '').match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if (dtBr) return `${dtBr[3]}-${dtBr[2]}`;
    return '';
  }

  function _resolverPeriodoRowMeteoroV55(rw, fbPer) {
    const dt = String(rw?.data || rw?.dtPrevISO || rw?.refDate || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(dt)) return dt;
    if (/^\d{4}-\d{2}$/.test(String(fbPer || '').slice(0, 7))) return String(fbPer).slice(0, 7);
    return '';
  }

  function _parseParamsMeteoroV55(prevStr) {
    if (typeof global.parsearMapaParametrosMeteoro === 'function') return global.parsearMapaParametrosMeteoro(prevStr);
    const out = {};
    String(prevStr || '').split(/[;|]/).forEach(part => {
      const m = part.match(/([A-Za-z]+)\s*[:=]\s*([CAIN-])/i);
      if (m) out[m[1]] = m[2].toUpperCase();
    });
    return out;
  }

  function _obterPontoHistoricoEstritoV55(indKey, cicloAno, triNum) {
    if (typeof global.obterPontoTrimestreIndicadorSMM === 'function') {
      const pt = global.obterPontoTrimestreIndicadorSMM(indKey, cicloAno, triNum);
      if (pt && pt.main != null) return { val: Number(pt.main), source: pt.source || 'SGQ', isParcial: Boolean(pt.isParcial) };
    }
    return { val: null, source: 'Sem fechamento', isParcial: false };
  }

  function _obterListaUltimos4TrimestresV55(cicloAno, triNum) {
    const out = [];
    let cy = Number(cicloAno) || new Date().getFullYear();
    let ct = Math.max(1, Math.min(4, Number(triNum) || 1));
    for (let k = 0; k < 4; k++) {
      out.unshift({ ciclo: cy, tri: ct, label: `${ct}T/${String(cy).slice(-2)}`, fullLabel: `${ct}TRIM${cy}` });
      ct -= 1;
      if (ct < 1) { ct = 4; cy -= 1; }
    }
    return out;
  }

  function coletarSnapshotTrimestreApresentacaoV55(cicloAno, triNum) {
    const cy = Number(cicloAno) || new Date().getFullYear();
    const tr = Math.max(1, Math.min(4, Number(triNum) || 1));
    const months = obterMesesDoTrimestreFechadoV55(cy, tr);
    const monthSet = new Set(months);
    const metas = typeof global.obterMetasFeidSMM === 'function'
      ? global.obterMetasFeidSMM()
      : { IAAMT: 85, IAMET24: 95, IAMET48: 95, ITRMET: 95, ITREC: 98, IGSC: 90 };
    const refs = typeof global.obterRefsFeidSMM === 'function'
      ? global.obterRefsFeidSMM()
      : { IAAMT: 'FEID 12-01/2024', IAMET24: 'FEID 12-01/2009', IAMET48: 'FEID 12-10/2010', ITRMET: 'FEID 12-02/2024', ITREC: 'FEID 10-02/2016', IGSC: 'FEID 10-01/2021' };

    const sec = getSecData() || {};
    const runs = Array.isArray(sec.runs) ? sec.runs : [];
    const manAv = sec.manualSgq?.avisos || {};
    const manMm = sec.manualSgq?.meteoro || {};

    // 1) Coleta estrita de Avisos do trimestre selecionado (ignora meses/trimestres fora de monthSet)
    const seenAv = new Map();
    runs.filter(r => r && r.tipo === 'AVISOS').forEach(r => {
      const fbPer = String(r.periodo || '');
      (r.rows || []).forEach(rw => {
        const per = _resolverPeriodoRowAvisoV55(rw, fbPer);
        if (!monthSet.has(per)) return;
        const k = typeof global.gerarChaveUnicaLinhaAvisoSMM === 'function'
          ? global.gerarChaveUnicaLinhaAvisoSMM(rw, per)
          : `${per}|${rw.numAviso || ''}|${rw.area || ''}|${rw.tipo || ''}`;
        const prev = seenAv.get(k);
        if (prev && typeof global.linhaFoiRevisadaManualmenteSMM === 'function' && global.linhaFoiRevisadaManualmenteSMM(prev) && !global.linhaFoiRevisadaManualmenteSMM(rw)) return;
        seenAv.set(k, { ...rw, periodo: per, fen: _classificarFenAvisoV55(rw.tipo) });
      });
    });
    const avRows = Array.from(seenAv.values());
    const avC = avRows.filter(r => r.veredito === 'CORRETO').length;
    const avA = avRows.filter(r => r.veredito === 'ACEITÁVEL').length;
    const avI = avRows.filter(r => r.veredito === 'INCORRETO').length;
    const avN = avRows.filter(r => r.veredito === 'NÃO OBSERVADO').length;
    const avCalc = typeof global.calcularIndiceFeidV55 === 'function'
      ? global.calcularIndiceFeidV55('IAAMT', avC, avA, avI, avN)
      : { indicePct: (avC + avA + avI) > 0 ? Number((((avC + avA) / (avC + avA + avI)) * 100).toFixed(1)) : null, taePct: null, scorePct: null };

    // Áreas METAREA V (estrito ao trimestre)
    const areaNames = ['ALFA', 'BRAVO', 'CHARLIE', 'DELTA', 'ECHO', 'FOXTROT', 'GOLF', 'HOTEL', 'SUL OCEÂNICA', 'NORTE OCEÂNICA'];
    const avAreas = areaNames.map(ar => {
      const sub = avRows.filter(r => String(r.area || '').toUpperCase().trim() === ar);
      const c = sub.filter(r => r.veredito === 'CORRETO').length;
      const a = sub.filter(r => r.veredito === 'ACEITÁVEL').length;
      const i = sub.filter(r => r.veredito === 'INCORRETO').length;
      const n = sub.filter(r => r.veredito === 'NÃO OBSERVADO').length;
      const calc = typeof global.calcularIndiceFeidV55 === 'function'
        ? global.calcularIndiceFeidV55('IAAMT', c, a, i, n)
        : { indicePct: (c + a + i) > 0 ? Number((((c + a) / (c + a + i)) * 100).toFixed(1)) : null };
      return { area: ar, shortArea: ar === 'SUL OCEÂNICA' ? 'SUL OC.' : (ar === 'NORTE OCEÂNICA' ? 'NORTE OC.' : ar), total: sub.length, c, a, i, n, pct: calc.indicePct };
    }).filter(x => x.total > 0);

    // Fenômenos (estrito ao trimestre)
    const fenOrder = ['VENTO', 'MAR / ONDA', 'RESSACA', 'BAIXA VISIB.', 'SUBTROPICAL'];
    const avFenomenos = fenOrder.map(fn => {
      const sub = avRows.filter(r => r.fen === fn);
      const c = sub.filter(r => r.veredito === 'CORRETO').length;
      const a = sub.filter(r => r.veredito === 'ACEITÁVEL').length;
      const i = sub.filter(r => r.veredito === 'INCORRETO').length;
      const n = sub.filter(r => r.veredito === 'NÃO OBSERVADO').length;
      const aval = c + a + i;
      return { fen: fn, total: sub.length, c, a, i, n, pct: aval > 0 ? Number((((c + a) / aval) * 100).toFixed(1)) : null };
    }).filter(x => x.total > 0);

    // 2) Coleta estrita de Meteoromarinha 24H e 48H do trimestre selecionado
    const seenMm = new Map();
    runs.filter(r => r && r.tipo === 'METEOROMARINHA').forEach(r => {
      const fbPer = String(r.periodo || '');
      (r.rows || []).forEach(rw => {
        const per = _resolverPeriodoRowMeteoroV55(rw, fbPer);
        if (!monthSet.has(per)) return;
        const k = typeof global.gerarChaveUnicaLinhaMeteoroSMM === 'function'
          ? global.gerarChaveUnicaLinhaMeteoroSMM(rw, fbPer)
          : `${rw.data || per}|${rw.prazo || ''}|${rw.area || ''}`;
        const prev = seenMm.get(k);
        if (prev && typeof global.linhaFoiRevisadaManualmenteSMM === 'function' && global.linhaFoiRevisadaManualmenteSMM(prev) && !global.linhaFoiRevisadaManualmenteSMM(rw)) return;
        seenMm.set(k, { ...rw, periodo: per });
      });
    });
    const mmRows = Array.from(seenMm.values());
    const countMmBucket = (sub, feidK) => {
      let c = 0, a = 0, i = 0, n = 0;
      sub.forEach(r => {
        if (r.sgqC != null || r.sgqA != null || r.sgqI != null) {
          c += r.sgqC || 0; a += r.sgqA || 0; i += r.sgqI || 0; n += r.sgqN || 0;
        } else if (r.veredito === 'CORRETO') c++;
        else if (r.veredito === 'ACEITÁVEL') a++;
        else if (r.veredito === 'INCORRETO') i++;
        else n++;
      });
      const calc = typeof global.calcularIndiceFeidV55 === 'function'
        ? global.calcularIndiceFeidV55(feidK, c, a, i, n)
        : { indicePct: (c + a + i) > 0 ? Number((((c + a) / (c + a + i)) * 100).toFixed(1)) : null };
      return { c, a, i, n, total: sub.length, pct: calc.indicePct };
    };
    const mm24Stats = countMmBucket(mmRows.filter(r => r.prazo === '24H'), 'IAMET24');
    const mm48Stats = countMmBucket(mmRows.filter(r => r.prazo === '48H'), 'IAMET48');

    const paramDefs = [
      { key: 'Vdd', label: 'Dir. Vento (Vdd)' },
      { key: 'Vff', label: 'Força Vento (Vff)' },
      { key: 'OndD', label: 'Dir. Onda (OndD)' },
      { key: 'OndH', label: 'Alt. Onda (OndH)' },
      { key: 'Vis', label: 'Visibilidade (Vis)' },
      { key: 'WW', label: 'Tempo (WW)' }
    ];
    const mmParams = paramDefs.map(pd => {
      const calcParam = (prazo, feidK) => {
        let c = 0, a = 0, i = 0, n = 0;
        mmRows.filter(r => r.prazo === prazo).forEach(r => {
          const v = _parseParamsMeteoroV55(r.previsao)[pd.key];
          if (v === 'C') c++; else if (v === 'A') a++; else if (v === 'I') i++; else if (v === 'N' || v === '-') n++;
        });
        if ((c + a + i) === 0) return null;
        const res = typeof global.calcularIndiceFeidV55 === 'function'
          ? global.calcularIndiceFeidV55(feidK, c, a, i, n)
          : { indicePct: Number((((c + a) / (c + a + i)) * 100).toFixed(1)) };
        return res.indicePct;
      };
      return { key: pd.key, label: pd.label, p24: calcParam('24H', 'IAMET24'), p48: calcParam('48H', 'IAMET48') };
    });

    // 3) Evolução dos últimos 4 trimestres terminando estritamente em (cy, tr)
    const slots = _obterListaUltimos4TrimestresV55(cy, tr);
    const series4T = slots.map(sl => {
      const slMonths = new Set(obterMesesDoTrimestreFechadoV55(sl.ciclo, sl.tri));
      const pAvOff = _obterPontoHistoricoEstritoV55('IAAMT', sl.ciclo, sl.tri);
      let avVal = pAvOff.val;
      if (avVal == null) {
        const manSl = manAv[`${sl.ciclo}|${sl.tri}º TRI`];
        if (manSl && (manSl.c != null || manSl.iaamtManual != null)) {
          if (manSl.c != null) {
            const rF = typeof global.calcularIndiceFeidV55 === 'function' ? global.calcularIndiceFeidV55('IAAMT', manSl.c || 0, manSl.a || 0, manSl.i || 0, manSl.n || 0) : null;
            avVal = rF ? rF.indicePct : null;
          } else avVal = Number(manSl.iaamtManual);
        } else {
          const slAvRows = [];
          runs.filter(r => r && r.tipo === 'AVISOS').forEach(r => (r.rows || []).forEach(rw => {
            const per = _resolverPeriodoRowAvisoV55(rw, r.periodo);
            if (slMonths.has(per)) slAvRows.push(rw);
          }));
          if (slAvRows.length) {
            const sc = slAvRows.filter(x => x.veredito === 'CORRETO').length;
            const sa = slAvRows.filter(x => x.veredito === 'ACEITÁVEL').length;
            const si = slAvRows.filter(x => x.veredito === 'INCORRETO').length;
            const sn = slAvRows.filter(x => x.veredito === 'NÃO OBSERVADO').length;
            const rF = typeof global.calcularIndiceFeidV55 === 'function' ? global.calcularIndiceFeidV55('IAAMT', sc, sa, si, sn) : null;
            avVal = rF ? rF.indicePct : ((sc + sa + si) > 0 ? Number((((sc + sa) / (sc + sa + si)) * 100).toFixed(1)) : null);
          }
        }
      }

      const p24Off = _obterPontoHistoricoEstritoV55('IAMET24', sl.ciclo, sl.tri);
      const p48Off = _obterPontoHistoricoEstritoV55('IAMET48', sl.ciclo, sl.tri);
      let m24Val = p24Off.val;
      let m48Val = p48Off.val;
      if (m24Val == null || m48Val == null) {
        const manMSl = manMm[`${sl.ciclo}|${sl.tri}º TRI`];
        if (m24Val == null && manMSl?.sgq24 != null) m24Val = Number(manMSl.sgq24);
        if (m48Val == null && manMSl?.sgq48 != null) m48Val = Number(manMSl.sgq48);
        const slMmRows = [];
        runs.filter(r => r && r.tipo === 'METEOROMARINHA').forEach(r => (r.rows || []).forEach(rw => {
          const per = _resolverPeriodoRowMeteoroV55(rw, r.periodo);
          if (slMonths.has(per)) slMmRows.push(rw);
        }));
        if (m24Val == null && slMmRows.some(x => x.prazo === '24H')) m24Val = countMmBucket(slMmRows.filter(x => x.prazo === '24H'), 'IAMET24').pct;
        if (m48Val == null && slMmRows.some(x => x.prazo === '48H')) m48Val = countMmBucket(slMmRows.filter(x => x.prazo === '48H'), 'IAMET48').pct;
      }
      return { ...sl, iaamt: avVal, iamet24: m24Val, iamet48: m48Val };
    });

    // 4) Indicadores oficiais do trimestre fechado atual (preferindo ponto oficial/sistema do trimestre)
    const pIaamt = _obterPontoHistoricoEstritoV55('IAAMT', cy, tr);
    const pIamet24 = _obterPontoHistoricoEstritoV55('IAMET24', cy, tr);
    const pIamet48 = _obterPontoHistoricoEstritoV55('IAMET48', cy, tr);
    const pInm = _obterPontoHistoricoEstritoV55('ITRMET_INMARSAT', cy, tr);
    const pIri = _obterPontoHistoricoEstritoV55('ITRMET_IRIDIUM', cy, tr);
    const pRec = _obterPontoHistoricoEstritoV55('ITRMET_RECIM', cy, tr);
    const pItrec = _obterPontoHistoricoEstritoV55('ITREC', cy, tr);
    const pIgsc = _obterPontoHistoricoEstritoV55('IGSC', cy, 4);

    const iaamtVal = pIaamt.val ?? avCalc.indicePct;
    const iamet24Val = pIamet24.val ?? mm24Stats.pct;
    const iamet48Val = pIamet48.val ?? mm48Stats.pct;
    const itrInmVal = pInm.val ?? (typeof global.calcularItrmetTrimestreSMM === 'function' ? global.calcularItrmetTrimestreSMM('INMARSAT', cy, tr)?.pctNormal : null);
    const itrIriVal = pIri.val ?? (typeof global.calcularItrmetTrimestreSMM === 'function' ? global.calcularItrmetTrimestreSMM('IRIDIUM', cy, tr)?.pctNormal : null);
    const itrRecVal = pRec.val ?? (typeof global.calcularItrmetTrimestreSMM === 'function' ? global.calcularItrmetTrimestreSMM('RECIM', cy, tr)?.pctNormal : null);

    // Atendimento CH-10 (ITREC trimestral & IGSC anual)
    const itrecSt = typeof global.calcularItrecTrimestreCH10V58 === 'function' ? global.calcularItrecTrimestreCH10V58(cy, tr) : null;
    const igscSt = typeof global.calcularIgscAnualCH10V58 === 'function' ? global.calcularIgscAnualCH10V58(cy) : null;
    const itrecVal = pItrec.val ?? itrecSt?.itrecPct ?? null;
    const igscVal = pIgsc.val ?? igscSt?.okPct ?? null;

    // 5) Alertas CNPA estritos ao trimestre
    let cnpaItemsAll = [];
    if (typeof global.carregarAcervoCnpa === 'function') {
      try { cnpaItemsAll = global.carregarAcervoCnpa()?.items || []; } catch (_) {}
    } else if (Array.isArray(sec.cnpaArchive)) {
      cnpaItemsAll = sec.cnpaArchive;
    }
    const cnpaTriItems = (Array.isArray(cnpaItemsAll) ? cnpaItemsAll : []).filter(rec => {
      if (!rec) return false;
      let ym = String(rec.emitidoISO || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(ym)) {
        const mb = String(rec.emitidoEm || '').match(/(\d{2})\/(\d{2})\/(\d{4})/);
        if (mb) ym = `${mb[3]}-${mb[2]}`;
      }
      return monthSet.has(ym);
    });
    const cnpaFens = cnpaTriItems.flatMap(r => r.fenomenos || []);
    const cnpaCounts = {
      alertas: cnpaTriItems.length,
      fenomenos: cnpaFens.length,
      SIM: cnpaFens.filter(f => f.ocorreu === 'SIM').length,
      PARCIAL: cnpaFens.filter(f => f.ocorreu === 'PARCIAL').length,
      NAO: cnpaFens.filter(f => f.ocorreu === 'NÃO').length,
      PENDENTE: cnpaFens.filter(f => f.ocorreu === 'PENDENTE').length
    };
    const cnpaAval = cnpaCounts.SIM + cnpaCounts.PARCIAL + cnpaCounts.NAO;
    const cnpaTaxaAcerto = cnpaAval > 0 ? Number((((cnpaCounts.SIM + cnpaCounts.PARCIAL) / cnpaAval) * 100).toFixed(1)) : null;

    // 6) Lições aprendidas relevantes ao ciclo/trimestre
    const licoes = (Array.isArray(sec.licoesAprendidas) ? sec.licoesAprendidas : [])
      .filter(l => l && l.titulo)
      .slice(-6)
      .map(l => `${l.titulo}${l.acao ? ` — ${l.acao}` : ''}`);

    const indicadores = [
      { key: 'IAAMT', label: 'IAAMT (Avisos)', valor: iaamtVal, meta: metas.IAAMT, ref: refs.IAAMT },
      { key: 'IAMET24', label: 'IAMET 24H', valor: iamet24Val, meta: metas.IAMET24, ref: refs.IAMET24 },
      { key: 'IAMET48', label: 'IAMET 48H', valor: iamet48Val, meta: metas.IAMET48, ref: refs.IAMET48 },
      { key: 'ITRMET_INMARSAT', label: 'ITRMET (INMARSAT)', valor: itrInmVal, meta: metas.ITRMET, ref: refs.ITRMET },
      { key: 'ITRMET_IRIDIUM', label: 'ITRMET (IRIDIUM)', valor: itrIriVal, meta: metas.ITRMET, ref: refs.ITRMET },
      { key: 'ITRMET_RECIM', label: 'ITRMET (RECIM)', valor: itrRecVal, meta: metas.ITRMET, ref: refs.ITRMET },
      { key: 'ITREC', label: 'ITREC (Tempo Resp.)', valor: itrecVal, meta: metas.ITREC, ref: refs.ITREC },
      { key: 'IGSC', label: `IGSC (Satisfação ${cy})`, valor: igscVal, meta: metas.IGSC, ref: refs.IGSC }
    ];

    return {
      ciclo: cy,
      tri: tr,
      triLabel: `${tr}º TRIMESTRE (${tr}TRIM${cy})`,
      months,
      generatedAt: new Date().toISOString(),
      metas,
      refs,
      indicadores,
      avisos: {
        total: avRows.length,
        c: avC, a: avA, i: avI, n: avN,
        iaamt: iaamtVal,
        tae: avCalc?.taePct ?? null,
        score: avCalc?.scorePct ?? null,
        areas: avAreas,
        fenomenos: avFenomenos
      },
      meteoro: {
        totalRows: mmRows.length,
        r24: mm24Stats,
        r48: mm48Stats,
        iamet24: iamet24Val,
        iamet48: iamet48Val,
        params: mmParams
      },
      transmissoes: {
        inmarsat: itrInmVal,
        iridium: itrIriVal,
        recim: itrRecVal,
        meta: metas.ITRMET
      },
      atendimento: {
        pctPrazo: itrecVal,
        itrecPct: itrecVal,
        igscPct: igscVal,
        total: itrecSt?.total || 0,
        noPrazo: itrecSt?.noPrazo || 0,
        satPct: igscVal,
        avaliados: igscSt?.totalResp || 0,
        questionarios: igscSt?.questionarios || 0,
        slaDiasUteis: typeof global.obterSlaDiasUteisAtendV53 === 'function' ? global.obterSlaDiasUteisAtendV53() : 2
      },
      cnpa: {
        ...cnpaCounts,
        taxaAcerto: cnpaTaxaAcerto
      },
      series4T,
      licoes
    };
  }

  function _paletaSvgTemaPresV55(themeId) {
    const isLight = themeId === 'mb_light';
    return {
      isLight,
      title: isLight ? '#0b2545' : '#f8fafc',
      sub: isLight ? '#475569' : '#cbd5e1',
      axis: isLight ? '#64748b' : '#94a3b8',
      grid: isLight ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.18)',
      barOk: '#10b981',
      barWarn: '#f59e0b',
      barBad: '#ef4444',
      barPrimary: isLight ? '#0b2545' : '#38bdf8',
      barSecondary: isLight ? '#2563eb' : '#818cf8',
      barAccent: '#a855f7',
      metaLine: '#f59e0b',
      cardBg: isLight ? '#f8fafc' : 'rgba(15,23,42,0.55)'
    };
  }

  function _svgBarraHorizontalV55({ title, subtitle, rows, metaLine, pal }) {
    const escX = s => esc(String(s ?? ''));
    const W = 540, H = Math.max(210, 62 + rows.length * 34);
    const padL = 132, padR = 56, padT = 44, plotW = W - padL - padR;
    const rowH = Math.min(32, Math.max(22, Math.floor((H - padT - 16) / Math.max(1, rows.length))));
    const itemsHtml = rows.map((r, idx) => {
      const y = padT + idx * (rowH + 6);
      const val = r.valor == null ? 0 : Math.max(0, Math.min(100, Number(r.valor)));
      const bw = Math.round((val / 100) * plotW);
      const meta = r.meta != null ? r.meta : metaLine;
      const color = r.color || (r.valor == null ? pal.axis : (meta != null && r.valor < meta ? pal.barBad : pal.barOk));
      const valTxt = r.valor == null ? '—' : `${String(Number(r.valor).toFixed(1)).replace('.', ',')}%`;
      const lbl = r.label.length > 20 ? r.label.slice(0, 19) + '…' : r.label;
      return `<text x="${padL - 8}" y="${y + rowH * 0.66}" text-anchor="end" font-size="11" font-weight="700" fill="${pal.title}">${escX(lbl)}</text>
        <rect x="${padL}" y="${y + 3}" width="${plotW}" height="${rowH - 6}" rx="4" fill="${pal.grid}"/>
        ${bw > 0 ? `<rect x="${padL}" y="${y + 3}" width="${bw}" height="${rowH - 6}" rx="4" fill="${color}"/>` : ''}
        <text x="${padL + plotW + 6}" y="${y + rowH * 0.66}" font-size="11" font-weight="800" fill="${r.valor == null ? pal.sub : color}">${escX(valTxt)}</text>`;
    }).join('');
    const metaX = metaLine != null ? Math.round(padL + (Math.max(0, Math.min(100, metaLine)) / 100) * plotW) : null;
    const metaSvg = metaX != null
      ? `<line x1="${metaX}" y1="${padT - 4}" x2="${metaX}" y2="${padT + rows.length * (rowH + 6)}" stroke="${pal.metaLine}" stroke-width="2" stroke-dasharray="4 3"/>
         <text x="${metaX}" y="${padT - 8}" text-anchor="middle" font-size="10" font-weight="800" fill="${pal.metaLine}">Meta ${metaLine}%</text>`
      : '';
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="font-family:Calibri,Arial,sans-serif;">
      <text x="10" y="18" font-size="13" font-weight="800" fill="${pal.title}">${escX(title)}</text>
      ${subtitle ? `<text x="10" y="33" font-size="10.5" fill="${pal.sub}">${escX(subtitle)}</text>` : ''}
      ${itemsHtml}
      ${metaSvg}
    </svg>`;
  }

  function _svgBarraAgrupadaV55({ title, subtitle, categories, series, metaLine, maxVal = 100, isPercent = true, pal }) {
    const escX = s => esc(String(s ?? ''));
    const W = 540, H = 265, padL = 42, padR = 16, padT = 48, padB = 46;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const nCat = Math.max(1, categories.length);
    const nSer = Math.max(1, series.length);
    const slotW = plotW / nCat;
    const grpW = Math.min(54, slotW * 0.72);
    const barW = Math.max(10, Math.floor((grpW - (nSer - 1) * 4) / nSer));

    const gridSvg = [0, 25, 50, 75, 100].map(pct => {
      const val = (pct / 100) * maxVal;
      const y = Math.round(padT + plotH - (pct / 100) * plotH);
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${pal.grid}" stroke-width="1"/>
        <text x="${padL - 5}" y="${y + 3}" text-anchor="end" font-size="9.5" fill="${pal.axis}">${Math.round(val)}${isPercent ? '%' : ''}</text>`;
    }).join('');

    const barsSvg = categories.map((cat, ci) => {
      const cx = padL + ci * slotW + slotW / 2;
      const startX = cx - (nSer * barW + (nSer - 1) * 4) / 2;
      const bItems = series.map((s, si) => {
        const rawV = s.values[ci];
        if (rawV == null) return '';
        const v = Math.max(0, Math.min(maxVal, Number(rawV)));
        const bh = Math.max(2, Math.round((v / maxVal) * plotH));
        const x = Math.round(startX + si * (barW + 4));
        const y = Math.round(padT + plotH - bh);
        const lblV = isPercent ? `${String(Number(rawV).toFixed(1)).replace('.', ',')}%` : String(rawV);
        return `<rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="3" fill="${s.color}"/>
          <text x="${x + barW / 2}" y="${Math.max(padT + 8, y - 4)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="${pal.title}">${escX(lblV)}</text>`;
      }).join('');
      return `${bItems}<text x="${Math.round(cx)}" y="${padT + plotH + 16}" text-anchor="middle" font-size="10" font-weight="700" fill="${pal.title}">${escX(cat)}</text>`;
    }).join('');

    const metaY = metaLine != null ? Math.round(padT + plotH - (Math.max(0, Math.min(maxVal, metaLine)) / maxVal) * plotH) : null;
    const metaSvg = metaY != null
      ? `<line x1="${padL}" y1="${metaY}" x2="${W - padR}" y2="${metaY}" stroke="${pal.metaLine}" stroke-width="2" stroke-dasharray="5 3"/>
         <text x="${W - padR - 4}" y="${metaY - 4}" text-anchor="end" font-size="9.5" font-weight="800" fill="${pal.metaLine}">Meta ≥ ${metaLine}%</text>`
      : '';

    const legendSvg = series.map((s, idx) => {
      const lx = 14 + idx * 145;
      return `<rect x="${lx}" y="${H - 16}" width="10" height="10" rx="2" fill="${s.color}"/>
        <text x="${lx + 14}" y="${H - 7}" font-size="10" fill="${pal.sub}">${escX(s.name)}</text>`;
    }).join('');

    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="font-family:Calibri,Arial,sans-serif;">
      <text x="10" y="18" font-size="13" font-weight="800" fill="${pal.title}">${escX(title)}</text>
      ${subtitle ? `<text x="10" y="33" font-size="10.5" fill="${pal.sub}">${escX(subtitle)}</text>` : ''}
      ${gridSvg}${barsSvg}${metaSvg}${legendSvg}
    </svg>`;
  }

  function montarSvgGraficoApresentacaoV55(chartKey, snap, themeId = 'naval_dark') {
    const pal = _paletaSvgTemaPresV55(themeId);
    const s = snap || {};
    if (!chartKey || chartKey === 'none') return '';

    if (chartKey === 'semaforo_metas') {
      return _svgBarraHorizontalV55({
        title: `Semáforo Geral — ${s.triLabel || ''}`,
        subtitle: 'Desempenho do trimestre vs. Metas FEID vigentes',
        rows: (s.indicadores || []).map(x => ({ label: x.label, valor: x.valor, meta: x.meta })),
        metaLine: null,
        pal
      });
    }
    if (chartKey === 'iaamt_evolucao') {
      const sl = s.series4T || [];
      return _svgBarraAgrupadaV55({
        title: `Evolução IAAMT — Até ${s.triLabel || ''}`,
        subtitle: `Avisos de Mau Tempo • Meta FEID ≥ ${s.metas?.IAAMT || 85}%`,
        categories: sl.map(x => x.label),
        series: [{ name: 'IAAMT (C+A)', color: pal.barPrimary, values: sl.map(x => x.iaamt) }],
        metaLine: s.metas?.IAAMT || 85,
        pal
      });
    }
    if (chartKey === 'iaamt_areas') {
      const ars = (s.avisos?.areas || []).slice(0, 10);
      if (!ars.length) return _svgBarraHorizontalV55({ title: 'IAAMT por Área METAREA V', subtitle: `Sem avisos comparados em ${s.triLabel || ''}`, rows: [{ label: 'Sem registros', valor: null }], pal });
      return _svgBarraHorizontalV55({
        title: `IAAMT por Área METAREA V — ${s.triLabel || ''}`,
        subtitle: `Meta ≥ ${s.metas?.IAAMT || 85}%`,
        rows: ars.map(a => ({ label: `${a.shortArea} (${a.total})`, valor: a.pct, meta: s.metas?.IAAMT || 85 })),
        metaLine: s.metas?.IAAMT || 85,
        pal
      });
    }
    if (chartKey === 'iaamt_fenomenos') {
      const fens = s.avisos?.fenomenos || [];
      if (!fens.length) return _svgBarraHorizontalV55({ title: 'Avisos por Fenômeno', subtitle: `Sem avisos comparados em ${s.triLabel || ''}`, rows: [{ label: 'Sem registros', valor: null }], pal });
      return _svgBarraAgrupadaV55({
        title: `Avisos por Fenômeno — ${s.triLabel || ''}`,
        subtitle: 'Quantitativo Correto + Aceitável vs. Incorreto',
        categories: fens.map(f => f.fen.replace(' / ', '/').slice(0, 12)),
        series: [
          { name: 'Correto + Aceitável', color: pal.barOk, values: fens.map(f => f.c + f.a) },
          { name: 'Incorreto', color: pal.barBad, values: fens.map(f => f.i) }
        ],
        maxVal: Math.max(4, ...fens.map(f => Math.max(f.c + f.a, f.i))),
        isPercent: false,
        pal
      });
    }
    if (chartKey === 'iamet_evolucao') {
      const sl = s.series4T || [];
      return _svgBarraAgrupadaV55({
        title: `Evolução Meteoromarinha 24H vs 48H`,
        subtitle: `Até ${s.triLabel || ''} • Meta ≥ ${s.metas?.IAMET24 || 95}%`,
        categories: sl.map(x => x.label),
        series: [
          { name: 'IAMET 24H', color: pal.barOk, values: sl.map(x => x.iamet24) },
          { name: 'IAMET 48H', color: pal.barPrimary, values: sl.map(x => x.iamet48) }
        ],
        metaLine: s.metas?.IAMET24 || 95,
        pal
      });
    }
    if (chartKey === 'iamet_params') {
      const prs = s.meteoro?.params || [];
      return _svgBarraAgrupadaV55({
        title: `Conformidade por Parâmetro (24H vs 48H)`,
        subtitle: `${s.triLabel || ''} • Meta ≥ ${s.metas?.IAMET24 || 95}%`,
        categories: prs.map(p => p.key),
        series: [
          { name: '24H (C+A)', color: pal.barOk, values: prs.map(p => p.p24) },
          { name: '48H (C+A)', color: pal.barSecondary, values: prs.map(p => p.p48) }
        ],
        metaLine: s.metas?.IAMET24 || 95,
        pal
      });
    }
    if (chartKey === 'itrmet_canais') {
      const tx = s.transmissoes || {};
      return _svgBarraAgrupadaV55({
        title: `Transmissões Meteoromarinha — ITRMET`,
        subtitle: `${s.triLabel || ''} • Meta ≥ ${tx.meta || 95}%`,
        categories: ['INMARSAT', 'IRIDIUM', 'RECIM'],
        series: [{ name: 'No Prazo (%)', color: pal.barPrimary, values: [tx.inmarsat, tx.iridium, tx.recim] }],
        metaLine: tx.meta || 95,
        pal
      });
    }
    if (chartKey === 'atend_trimestre') {
      const at = s.atendimento || {};
      return _svgBarraHorizontalV55({
        title: `Atendimento ao Cliente CH-10 — ${s.triLabel || ''}`,
        subtitle: `${at.total || 0} e-mail(s) • SLA ITREC ≤ ${at.slaDiasUteis || 2} d.u. (≥ ${s.metas?.ITREC || 98}%) • IGSC Anual (≥ ${s.metas?.IGSC || 90}%)`,
        rows: [
          { label: `ITREC (≤ ${at.slaDiasUteis || 2} d.u.)`, valor: at.itrecPct ?? at.pctPrazo, meta: s.metas?.ITREC || 98 },
          { label: `IGSC (Satisfação ${s.ciclo || ''})`, valor: at.igscPct ?? at.satPct, meta: s.metas?.IGSC || 90 }
        ],
        metaLine: null,
        pal
      });
    }
    if (chartKey === 'cnpa_trimestre') {
      const cn = s.cnpa || {};
      const maxC = Math.max(4, cn.SIM || 0, cn.PARCIAL || 0, cn.NAO || 0, cn.PENDENTE || 0);
      return _svgBarraAgrupadaV55({
        title: `Alertas CNPA (Baía de Guanabara) — ${s.triLabel || ''}`,
        subtitle: `${cn.alertas || 0} alerta(s), ${cn.fenomenos || 0} fenômeno(s) • Taxa acerto: ${cn.taxaAcerto != null ? cn.taxaAcerto + '%' : '—'}`,
        categories: ['SIM', 'PARCIAL', 'NÃO', 'PENDENTE'],
        series: [{ name: 'Ocorrências', color: pal.barAccent, values: [cn.SIM || 0, cn.PARCIAL || 0, cn.NAO || 0, cn.PENDENTE || 0] }],
        maxVal: maxC,
        isPercent: false,
        pal
      });
    }
    return '';
  }

  function gerarDeckAutomaticoTrimestreV55(cicloAno, triNum, themeId = 'naval_dark') {
    const snap = coletarSnapshotTrimestreApresentacaoV55(cicloAno, triNum);
    const fmt = v => (v == null ? '—' : `${String(Number(v).toFixed(1)).replace('.', ',')}%`);
    const encTit = typeof obterEncarregadoTitularAutomaticoV53 === 'function' ? obterEncarregadoTitularAutomaticoV53() : null;
    const apresentador = encTit ? `${encTit.rank || ''} ${encTit.nomeGuerra || encTit.fullName || ''}`.trim() : 'Encarregado(a) Seção CH-12.2';

    const abaixoMeta = (snap.indicadores || []).filter(x => x.valor != null && x.valor < x.meta);
    const dentroMeta = (snap.indicadores || []).filter(x => x.valor != null && x.valor >= x.meta);
    const licoesBullets = snap.licoes.length
      ? snap.licoes
      : [
          'Intensificar validação cruzada com boias PNBOIA/CH-11 e SiMCosta antes de emissão de avisos costeiros.',
          'Revisar desvios recorrentes na Auditoria SGQ logo após fechamento de cada mês do trimestre.'
        ];

    const atencaoBullets = abaixoMeta.length
      ? abaixoMeta.map(x => `${x.label}: ${fmt(x.valor)} (meta ≥ ${x.meta}%) — foco prioritário de revisão no próximo ciclo.`)
      : ['Todos os indicadores avaliados no trimestre atingiram ou superaram a meta FEID vigente.'];

    const slides = [
      {
        id: 'sl_capa',
        layout: 'cover',
        title: `APRESENTAÇÃO TRIMESTRAL DE DESEMPENHO (SGQ)`,
        subtitle: `Centro de Hidrografia da Marinha • Seção de Previsão CH-12.2 • ${snap.triLabel}`,
        bullets: [
          `Período avaliado: ${snap.months.join(' • ')}`,
          `Apresentação: ${apresentador}`,
          `Indicadores monitorados: IAAMT, IAMET 24H/48H, ITRMET, ITREC, IGSC e Alertas CNPA`,
          `Referências FEID vigentes aplicadas automaticamente`
        ].join('\n'),
        bullets2: '',
        callout: `Material elaborado para apresentação ao Comandante • ${snap.triLabel}`,
        chartKey: 'none',
        chartKey2: 'none',
        imageDataUrl: '',
        imageCaption: '',
        speakerNotes: `Boas-vindas ao briefing do ${snap.triLabel}. O foco hoje é apresentar o fechamento dos indicadores SGQ, pontos de destaque e ações previstas.`,
        hidden: false
      },
      {
        id: 'sl_semaforo',
        layout: 'kpi_chart',
        title: 'Semáforo Geral das Metas SGQ',
        subtitle: `Panorama consolidado de ${snap.triLabel}`,
        bullets: [
          `${dentroMeta.length} indicador(es) dentro da meta FEID vigente`,
          `${abaixoMeta.length} indicador(es) abaixo da meta exigindo atenção`,
          `IAAMT: ${fmt(snap.avisos.iaamt)} (Meta ≥ ${snap.metas.IAAMT}%)`,
          `IAMET 24H: ${fmt(snap.meteoro.iamet24)} | 48H: ${fmt(snap.meteoro.iamet48)} (Meta ≥ ${snap.metas.IAMET24}%)`,
          `ITRMET: INM ${fmt(snap.transmissoes.inmarsat)} | IRI ${fmt(snap.transmissoes.iridium)} | REC ${fmt(snap.transmissoes.recim)}`
        ].join('\n'),
        bullets2: '',
        callout: abaixoMeta.length ? `Atenção: ${abaixoMeta.map(x => x.label).join(', ')} abaixo da meta.` : 'Excelente conformidade geral frente às metas FEID!',
        chartKey: 'semaforo_metas',
        chartKey2: 'none',
        imageDataUrl: '',
        imageCaption: '',
        speakerNotes: 'Destacar primeiro os indicadores que cumpriram a meta e em seguida contextualizar os desvios específicos.',
        hidden: false
      },
      {
        id: 'sl_iaamt',
        layout: 'chart_bullets',
        title: 'Avisos de Mau Tempo — Evolução IAAMT',
        subtitle: `${snap.refs.IAAMT || 'FEID 12-01/2024'} • Meta ≥ ${snap.metas.IAAMT}%`,
        bullets: [
          `Total comparado no trimestre: ${snap.avisos.total} aviso(s) (${snap.avisos.c} Corretos, ${snap.avisos.a} Aceitáveis, ${snap.avisos.i} Incorretos)`,
          `IAAMT apurado (C+A): ${fmt(snap.avisos.iaamt)}`,
          `TAE Estrita (somente Correto): ${fmt(snap.avisos.tae)}`,
          `Score Ponderado: ${fmt(snap.avisos.score)}`,
          `Não Observados (fora do denominador): ${snap.avisos.n}`
        ].join('\n'),
        bullets2: '',
        callout: `Critérios aplicados: NAVEMARINST 10-11A, sobreposição ≥ 5% METAREA V e validação CH-11/METAR.`,
        chartKey: 'iaamt_evolucao',
        chartKey2: 'none',
        imageDataUrl: '',
        imageCaption: '',
        speakerNotes: 'Comentar a tendência dos últimos 4 trimestres até o fechamento atual e a relação entre acertos estritos (TAE) e aceitáveis.',
        hidden: false
      },
      {
        id: 'sl_areas_fen',
        layout: 'dual_charts',
        title: 'Avisos por Área METAREA V & Fenômenos',
        subtitle: `Distribuição espacial e por tipo de evento em ${snap.triLabel}`,
        bullets: snap.avisos.areas.length
          ? snap.avisos.areas.slice(0, 4).map(a => `${a.area}: ${a.total} aviso(s) — ${fmt(a.pct)}`).join('\n')
          : 'Nenhum aviso detalhado por área foi comparado neste trimestre.',
        bullets2: '',
        callout: 'Áreas com maior volume ou índice crítico orientam calibração de limiares sinóticos.',
        chartKey: 'iaamt_areas',
        chartKey2: 'iaamt_fenomenos',
        imageDataUrl: '',
        imageCaption: '',
        speakerNotes: 'Apontar quais áreas marítimas concentraram os alertas e qual fenômeno (vento, mar/onda, ressaca) apresentou maior taxa de desvio.',
        hidden: false
      },
      {
        id: 'sl_meteoro',
        layout: 'dual_charts',
        title: 'Boletim Meteoromarinha — IAMET 24H & 48H',
        subtitle: `${snap.refs.IAMET24 || 'FEID'} • Meta ≥ ${snap.metas.IAMET24}%`,
        bullets: [
          `IAMET 24H: ${fmt(snap.meteoro.iamet24)} (${snap.meteoro.r24.total} avaliações no trimestre)`,
          `IAMET 48H: ${fmt(snap.meteoro.iamet48)} (${snap.meteoro.r48.total} avaliações no trimestre)`
        ].join('\n'),
        bullets2: '',
        callout: 'Comparativo direto entre horizonte 24h e 48h por variável meteorológica (Vdd, Vff, OndD, OndH, Vis, WW).',
        chartKey: 'iamet_evolucao',
        chartKey2: 'iamet_params',
        imageDataUrl: '',
        imageCaption: '',
        speakerNotes: 'Explicar o comportamento de cada variável em 24h e 48h e onde as observações SHIP/boias foram decisivas.',
        hidden: false
      },
      {
        id: 'sl_itrmet',
        layout: 'chart_bullets',
        title: 'Transmissões do Meteoromarinha — ITRMET',
        subtitle: `INMARSAT (SafetyNET), IRIDIUM (SafetyCast) e RECIM • Meta ≥ ${snap.metas.ITRMET}%`,
        bullets: [
          `INMARSAT / SafetyNET (07:30Z e 19:30Z): ${fmt(snap.transmissoes.inmarsat)}`,
          `IRIDIUM / SafetyCast (07:30Z e 19:30Z): ${fmt(snap.transmissoes.iridium)}`,
          `RECIM (PORT 12Z, 18Z e 00Z): ${fmt(snap.transmissoes.recim)}`,
          `Pontualidade controlada nas planilhas automáticas do serviço e registros DHG Rádio`
        ].join('\n'),
        bullets2: '',
        callout: 'Conformidade de janelas de inserção e transmissão para navegação segura na METAREA V.',
        chartKey: 'itrmet_canais',
        chartKey2: 'none',
        imageDataUrl: '',
        imageCaption: '',
        speakerNotes: 'Detalhar eventuais atrasos ocorridos na inserção ou na retransmissão pela Estação Rádio.',
        hidden: false
      },
      {
        id: 'sl_atend',
        layout: 'chart_bullets',
        title: 'Atendimento ao Cliente CH-10 — ITREC & IGSC',
        subtitle: `FEID 10-02/2016 (ITREC ≤ ${snap.atendimento.slaDiasUteis} d.u. • Meta ≥ ${snap.metas.ITREC}%) • FEID 10-01/2021 (IGSC Meta ≥ ${snap.metas.IGSC}%)`,
        bullets: [
          `E-mails respondidos no trimestre: ${snap.atendimento.total} (${snap.atendimento.noPrazo} até ${snap.atendimento.slaDiasUteis} dias úteis)`,
          `ITREC apurado no trimestre: ${fmt(snap.atendimento.itrecPct)}`,
          `IGSC anual (${snap.ciclo}): ${fmt(snap.atendimento.igscPct)} (${snap.atendimento.avaliados} respostas avaliadas)`,
          `Cálculo com exclusão automática de fins de semana, Feriados e LIC`
        ].join('\n'),
        bullets2: '',
        callout: 'Política de Relacionamento com o Cliente (CH-10): resposta ágil e monitoramento contínuo de satisfação.',
        chartKey: 'atend_trimestre',
        chartKey2: 'none',
        imageDataUrl: '',
        imageCaption: '',
        speakerNotes: 'Destacar o cumprimento do prazo de 2 dias úteis (ITREC) e os índices anuais de satisfação (IGSC).',
        hidden: false
      },
      {
        id: 'sl_cnpa',
        layout: 'chart_bullets',
        title: 'Alertas CNPA — Baía de Guanabara',
        subtitle: `Monitoramento de chuva intensa, vento, visibilidade e ressaca em ${snap.triLabel}`,
        bullets: [
          `Alertas emitidos no trimestre: ${snap.cnpa.alertas} (${snap.cnpa.fenomenos} fenômeno(s))`,
          `Confirmados (SIM / PARCIAL): ${snap.cnpa.SIM} SIM + ${snap.cnpa.PARCIAL} PARCIAL`,
          `Não confirmados (NÃO): ${snap.cnpa.NAO} | Pendentes: ${snap.cnpa.PENDENTE}`,
          `Taxa de acerto verificada (SBRJ + Boias SiMCosta): ${fmt(snap.cnpa.taxaAcerto)}`
        ].join('\n'),
        bullets2: '',
        callout: 'Acompanhamento contínuo em apoio à segurança da navegação na Baía de Guanabara.',
        chartKey: 'cnpa_trimestre',
        chartKey2: 'none',
        imageDataUrl: '',
        imageCaption: '',
        speakerNotes: 'Mencionar o alinhamento entre METAR SBRJ, boias SiMCosta RJ e satélite GOES durante os eventos.',
        hidden: false
      },
      {
        id: 'sl_acao',
        layout: 'two_cols',
        title: 'Pontos de Atenção, Lições Aprendidas & Plano de Ação',
        subtitle: `Síntese gerencial e medidas para o próximo trimestre`,
        bullets: atencaoBullets.join('\n'),
        bullets2: licoesBullets.join('\n'),
        callout: 'Acompanhamento contínuo na Auditoria SGQ e reuniões operacionais da CH-12.2.',
        chartKey: 'none',
        chartKey2: 'none',
        imageDataUrl: '',
        imageCaption: '',
        speakerNotes: 'Momento principal para alinhar decisões com o Comandante sobre recursos, treinamento e ajustes operacionais.',
        hidden: false
      },
      {
        id: 'sl_fim',
        layout: 'closing',
        title: 'CONSIDERAÇÕES FINAIS & DÚVIDAS',
        subtitle: `${snap.triLabel} • Centro de Hidrografia da Marinha • Seção CH-12.2`,
        bullets: [
          `Apresentado por: ${apresentador}`,
          `Base de dados congelada estritamente até o fechamento de ${snap.triLabel}`,
          `Espaço aberto para orientações do Comandante e deliberações finais`
        ].join('\n'),
        bullets2: '',
        callout: 'Serviço Meteorológico Marinho — "Navegar é preciso; prever é servir."',
        chartKey: 'none',
        chartKey2: 'none',
        imageDataUrl: '',
        imageCaption: '',
        speakerNotes: 'Agradecer a atenção e registrar eventuais diretrizes do Comandante em Notas / Lições Aprendidas.',
        hidden: false
      }
    ];

    return {
      id: `deck_${snap.ciclo}_${snap.tri}`,
      ciclo: snap.ciclo,
      tri: snap.tri,
      title: `Apresentação Trimestral — ${snap.triLabel}`,
      theme: themeId || 'naval_dark',
      snapshotUpdatedAt: snap.generatedAt,
      updatedAt: new Date().toISOString(),
      updatedBy: String(getAuthSessV55()?.fullName || getAuthSessV55()?.email || apresentador),
      slides
    };
  }

  function _obterDeckApresentacaoAtualV55(autoCreate = true) {
    const sec = getSecData();
    if (!sec || typeof sec !== 'object') return null;
    if (!sec.cmdPresentationsV55 || typeof sec.cmdPresentationsV55 !== 'object') {
      sec.cmdPresentationsV55 = {};
    }
    if (!_presCicloSelV55 || !_presTriSelV55) {
      const def = typeof global.detectarCicloTriSgqPadraoSMM === 'function'
        ? global.detectarCicloTriSgqPadraoSMM()
        : { ciclo: new Date().getFullYear(), tri: 1 };
      _presCicloSelV55 = def.ciclo;
      _presTriSelV55 = def.tri;
    }
    const key = `${_presCicloSelV55}|${_presTriSelV55}`;
    let deck = sec.cmdPresentationsV55[key];
    if (!deck && autoCreate) {
      deck = gerarDeckAutomaticoTrimestreV55(_presCicloSelV55, _presTriSelV55, 'naval_dark');
      sec.cmdPresentationsV55[key] = deck;
      _presUnsavedV55 = true;
    }
    return deck || null;
  }

  function _renderizarSlideVisualHtmlV55(sl, deck, snap, opts = {}) {
    const editable = Boolean(opts?.editable);
    const theme = deck?.theme || 'naval_dark';
    const layout = sl?.layout || 'chart_bullets';
    const crestUrl = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
      ? BRASAO_CH122_DATA_URL
      : (typeof global.BRASAO_CH122_DATA_URL === 'string' ? global.BRASAO_CH122_DATA_URL : '');
    const crestHtml = crestUrl
      ? `<img src="${crestUrl}" alt="Brasão CH-12.2" style="width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid rgba(245,158,11,0.75);flex-shrink:0;" />`
      : '';
    const bulletsArr = String(sl?.bullets || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    const bullets2Arr = String(sl?.bullets2 || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);

    const chart1Html = (sl?.chartKey && sl.chartKey !== 'none')
      ? `<div class="pres-panel-box"><div class="pres-chart-slot">${montarSvgGraficoApresentacaoV55(sl.chartKey, snap, theme)}</div></div>`
      : '';
    const chart2Html = (sl?.chartKey2 && sl.chartKey2 !== 'none')
      ? `<div class="pres-panel-box"><div class="pres-chart-slot">${montarSvgGraficoApresentacaoV55(sl.chartKey2, snap, theme)}</div></div>`
      : '';

    const kpiStripHtml = layout === 'kpi_chart'
      ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:6px;margin-bottom:4px;">
          ${(snap?.indicadores || []).map(ind => {
            const vTxt = ind.valor == null ? '—' : `${String(Number(ind.valor).toFixed(1)).replace('.', ',')}%`;
            const ok = ind.valor == null ? null : ind.valor >= ind.meta;
            const c = ok === null ? '#94a3b8' : (ok ? '#10b981' : '#ef4444');
            return `<div style="padding:5px 7px;border-radius:7px;border:1px solid ${c};background:rgba(15,23,42,0.18);">
              <div style="font-size:0.62rem;opacity:0.8;">${esc(ind.key.replace('ITRMET_', ''))}</div>
              <div style="font-size:0.88rem;font-weight:800;color:${c};">${esc(vTxt)}</div>
            </div>`;
          }).join('')}
        </div>`
      : '';

    const listBox = (arr, fieldKey, placeholder) => {
      if (editable) {
        return `<div class="pres-panel-box">
          <textarea class="pres-edit-bullets" placeholder="${esc(placeholder)}" oninput="atualizarCampoSlideApresentacaoV55('${fieldKey}', this.value)">${esc(sl?.[fieldKey] || '')}</textarea>
        </div>`;
      }
      return `<div class="pres-panel-box">
        <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:7px;font-size:0.88rem;line-height:1.45;">
          ${arr.map(li => `<li>${esc(li)}</li>`).join('')}
        </ul>
      </div>`;
    };

    const imgBoxHtml = sl?.imageDataUrl
      ? `<div class="pres-panel-box" style="align-items:center;justify-content:center;">
          <img src="${sl.imageDataUrl}" alt="${esc(sl.imageCaption || 'Imagem do slide')}" style="max-width:100%;max-height:240px;object-fit:contain;border-radius:6px;" />
          ${sl.imageCaption ? `<div style="font-size:0.72rem;opacity:0.82;margin-top:4px;text-align:center;">${esc(sl.imageCaption)}</div>` : ''}
        </div>`
      : `<div class="pres-panel-box" style="align-items:center;justify-content:center;opacity:0.65;font-size:0.8rem;">🖼️ Anexe uma imagem no Inspetor à direita</div>`;

    let bodyHtml = '';
    if (layout === 'cover' || layout === 'closing') {
      bodyHtml = `<div style="display:flex;flex-direction:column;justify-content:center;gap:12px;height:100%;">
        ${kpiStripHtml}
        ${listBox(bulletsArr, 'bullets', 'Digite os tópicos principais (1 por linha)...')}
      </div>`;
    } else if (layout === 'dual_charts') {
      bodyHtml = `${chart1Html || `<div class="pres-panel-box" style="align-items:center;justify-content:center;opacity:0.6;">Selecione Gráfico 1 no Inspetor</div>`}
        ${chart2Html || listBox(bulletsArr, 'bullets', 'Digite a análise executiva...')}`;
    } else if (layout === 'two_cols') {
      bodyHtml = `${listBox(bulletsArr, 'bullets', 'Coluna 1 — Pontos de Atenção / Causas...')}
        ${listBox(bullets2Arr, 'bullets2', 'Coluna 2 — Ações & Encaminhamentos...')}`;
    } else if (layout === 'image_text') {
      bodyHtml = `${imgBoxHtml}${listBox(bulletsArr, 'bullets', 'Comentários sobre a imagem (1 por linha)...')}`;
    } else if (layout === 'free_text') {
      bodyHtml = `${listBox(bulletsArr, 'bullets', 'Texto / tópicos livres do briefing...')}`;
    } else {
      bodyHtml = `<div style="display:flex;flex-direction:column;gap:6px;min-height:0;">
          ${kpiStripHtml}
          ${listBox(bulletsArr, 'bullets', 'Tópicos executivos deste slide (1 por linha)...')}
        </div>
        ${chart1Html || imgBoxHtml}`;
    }

    const headHtml = editable
      ? `<div style="flex:1 1 auto;min-width:0;">
          <input type="text" class="pres-edit-title" value="${esc(sl?.title || '')}" placeholder="Título do slide..." oninput="atualizarCampoSlideApresentacaoV55('title', this.value)" />
          <input type="text" class="pres-edit-sub" value="${esc(sl?.subtitle || '')}" placeholder="Subtítulo / referência..." oninput="atualizarCampoSlideApresentacaoV55('subtitle', this.value)" />
        </div>`
      : `<div style="flex:1 1 auto;min-width:0;">
          <div style="font-size:1.34rem;font-weight:800;line-height:1.18;">${esc(sl?.title || '')}</div>
          ${sl?.subtitle ? `<div style="font-size:0.86rem;opacity:0.84;margin-top:4px;">${esc(sl.subtitle)}</div>` : ''}
        </div>`;

    const calloutHtml = editable
      ? `<div class="pres-callout-box"><input type="text" class="pres-edit-callout" value="${esc(sl?.callout || '')}" placeholder="Frase de destaque / conclusão..." oninput="atualizarCampoSlideApresentacaoV55('callout', this.value)" /></div>`
      : (sl?.callout ? `<div class="pres-callout-box">${esc(sl.callout)}</div>` : '');

    return `<div class="pres-slide-canvas pres-theme-${esc(theme)}">
      <div class="pres-slide-head">
        ${headHtml}
        ${crestHtml}
      </div>
      <div class="pres-slide-body layout-${esc(layout)}">
        ${bodyHtml}
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0;">
        ${calloutHtml}
        <div class="pres-slide-foot">
          <span>CHM • Seção de Previsão CH-12.2 • ${esc(snap?.triLabel || '')}</span>
          <span>Slide ${Number(opts?.slideNum || 1)} / ${Number(opts?.totalSlides || 1)}</span>
        </div>
      </div>
    </div>`;
  }

  function atualizarCampoSlideApresentacaoV55(field, value) {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck || !deck.slides[_presSelectedIdxV55]) return;
    deck.slides[_presSelectedIdxV55][field] = String(value ?? '');
    deck.updatedAt = new Date().toISOString();
    _presUnsavedV55 = true;
    const unsEl = document.getElementById('presUnsavedBadgeV55');
    if (unsEl) unsEl.style.display = 'inline-flex';
    if (field === 'title') {
      const thTitle = document.getElementById(`presThumbTitle_${_presSelectedIdxV55}`);
      if (thTitle) thTitle.textContent = String(value || '').trim() || `Slide ${_presSelectedIdxV55 + 1}`;
    }
  }

  function selecionarSlideApresentacaoV55(idx) {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck) return;
    _presSelectedIdxV55 = Math.max(0, Math.min(deck.slides.length - 1, Number(idx) || 0));
    _presAiSuggestionV55 = null;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function alterarCicloTriApresentacaoV55(ciclo, tri) {
    _presCicloSelV55 = Number(ciclo) || _presCicloSelV55;
    _presTriSelV55 = Number(tri) || _presTriSelV55;
    _presSelectedIdxV55 = 0;
    _presAiSuggestionV55 = null;
    _presLastSnapshotV55 = null;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function alterarTemaApresentacaoV55(themeId) {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck) return;
    deck.theme = themeId || 'naval_dark';
    deck.updatedAt = new Date().toISOString();
    _presUnsavedV55 = true;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function alterarMetaSlideApresentacaoV55(field, value) {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck || !deck.slides[_presSelectedIdxV55]) return;
    deck.slides[_presSelectedIdxV55][field] = String(value ?? '');
    deck.updatedAt = new Date().toISOString();
    _presUnsavedV55 = true;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function adicionarSlideApresentacaoV55() {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck) return;
    const novo = {
      id: `sl_custom_${Date.now()}`,
      layout: 'chart_bullets',
      title: 'Novo Slide Personalizado',
      subtitle: `${_presTriSelV55}TRIM${_presCicloSelV55} • Seção CH-12.2`,
      bullets: 'Insira aqui os pontos principais para apresentar ao Comandante\nDestaque causas, conquistas ou encaminhamentos',
      bullets2: '',
      callout: '',
      chartKey: 'semaforo_metas',
      chartKey2: 'none',
      imageDataUrl: '',
      imageCaption: '',
      speakerNotes: '',
      hidden: false
    };
    const pos = Math.min(deck.slides.length, _presSelectedIdxV55 + 1);
    deck.slides.splice(pos, 0, novo);
    _presSelectedIdxV55 = pos;
    _presUnsavedV55 = true;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function duplicarSlideApresentacaoV55(idx) {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck || !deck.slides[idx]) return;
    const copy = JSON.parse(JSON.stringify(deck.slides[idx]));
    copy.id = `sl_dup_${Date.now()}`;
    copy.title = `${copy.title || 'Slide'} (Cópia)`;
    deck.slides.splice(idx + 1, 0, copy);
    _presSelectedIdxV55 = idx + 1;
    _presUnsavedV55 = true;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function moverSlideApresentacaoV55(fromIdx, toIdx) {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck || fromIdx < 0 || toIdx < 0 || fromIdx >= deck.slides.length || toIdx >= deck.slides.length || fromIdx === toIdx) return;
    const [item] = deck.slides.splice(fromIdx, 1);
    deck.slides.splice(toIdx, 0, item);
    _presSelectedIdxV55 = toIdx;
    _presUnsavedV55 = true;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function alternarOcultarSlideApresentacaoV55(idx) {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck || !deck.slides[idx]) return;
    deck.slides[idx].hidden = !deck.slides[idx].hidden;
    _presUnsavedV55 = true;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function excluirSlideApresentacaoV55(idx) {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck || deck.slides.length <= 1) {
      toast('⚠️ A apresentação precisa manter pelo menos 1 slide.');
      return;
    }
    deck.slides.splice(idx, 1);
    _presSelectedIdxV55 = Math.max(0, Math.min(deck.slides.length - 1, _presSelectedIdxV55));
    _presUnsavedV55 = true;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function regerarDeckPadraoTrimestreV55() {
    const sec = getSecData();
    if (!sec) return;
    if (!sec.cmdPresentationsV55 || typeof sec.cmdPresentationsV55 !== 'object') sec.cmdPresentationsV55 = {};
    const deckAtual = _obterDeckApresentacaoAtualV55(false);
    const tema = deckAtual?.theme || 'naval_dark';
    const novoDeck = gerarDeckAutomaticoTrimestreV55(_presCicloSelV55, _presTriSelV55, tema);
    sec.cmdPresentationsV55[`${_presCicloSelV55}|${_presTriSelV55}`] = novoDeck;
    _presSelectedIdxV55 = 0;
    _presAiSuggestionV55 = null;
    _presUnsavedV55 = true;
    _presLastSnapshotV55 = coletarSnapshotTrimestreApresentacaoV55(_presCicloSelV55, _presTriSelV55);
    renderizarStudioApresentacaoTrimestralV55();
    toast('✨ Roteiro de 10 slides regerado com os gráficos e indicadores do trimestre!');
  }

  function atualizarDadosGraficosDeckV55() {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck) return;
    _presLastSnapshotV55 = coletarSnapshotTrimestreApresentacaoV55(deck.ciclo, deck.tri);
    deck.snapshotUpdatedAt = _presLastSnapshotV55.generatedAt;
    deck.updatedAt = new Date().toISOString();
    _presUnsavedV55 = true;
    renderizarStudioApresentacaoTrimestralV55();
    toast(`🔄 Gráficos e números de ${deck.tri}TRIM${deck.ciclo} atualizados preservando todos os seus textos!`);
  }

  async function salvarDeckApresentacaoNuvemV55() {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck) return false;
    deck.updatedAt = new Date().toISOString();
    deck.updatedBy = String(getAuthSessV55()?.fullName || getAuthSessV55()?.email || 'CH-12.2');
    _presUnsavedV55 = false;
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem();
    else if (typeof global.salvarDadosSecaoLocal === 'function') global.salvarDadosSecaoLocal();
    renderizarStudioApresentacaoTrimestralV55();
    toast(`☁️ Apresentação de ${deck.tri}TRIM${deck.ciclo} salva na nuvem!`);
    return true;
  }

  function alternarFullscreenStudioApresentacaoV55() {
    _presFullscreenV55 = !_presFullscreenV55;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function enviarImagemSlideApresentacaoV55(inputEl) {
    const file = inputEl?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const src = String(ev?.target?.result || '');
      if (!src) return;
      const aplicarDataUrl = finalUrl => {
        const deck = _obterDeckApresentacaoAtualV55(true);
        if (!deck || !deck.slides[_presSelectedIdxV55]) return;
        deck.slides[_presSelectedIdxV55].imageDataUrl = finalUrl;
        if (!deck.slides[_presSelectedIdxV55].layout || deck.slides[_presSelectedIdxV55].layout === 'cover') {
          deck.slides[_presSelectedIdxV55].layout = 'image_text';
        }
        _presUnsavedV55 = true;
        renderizarStudioApresentacaoTrimestralV55();
        toast('🖼️ Imagem anexada e embutida no slide (pronta para offline).');
      };
      if (typeof Image === 'undefined' || typeof document === 'undefined') {
        aplicarDataUrl(src);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxW = 1280;
          const ratio = img.width > maxW ? (maxW / img.width) : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * ratio));
          canvas.height = Math.max(1, Math.round(img.height * ratio));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          aplicarDataUrl(canvas.toDataURL('image/jpeg', 0.82));
        } catch (_) {
          aplicarDataUrl(src);
        }
      };
      img.onerror = () => aplicarDataUrl(src);
      img.src = src;
    };
    reader.readAsDataURL(file);
  }

  function removerImagemSlideApresentacaoV55() {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck || !deck.slides[_presSelectedIdxV55]) return;
    deck.slides[_presSelectedIdxV55].imageDataUrl = '';
    deck.slides[_presSelectedIdxV55].imageCaption = '';
    _presUnsavedV55 = true;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function _sugestaoHeuristicaSlideV55(sl, snap) {
    const abaixos = (snap?.indicadores || []).filter(x => x.valor != null && x.valor < x.meta);
    const fmt = v => (v == null ? '—' : `${String(Number(v).toFixed(1)).replace('.', ',')}%`);
    const bulletsBase = String(sl?.bullets || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    const bulletsRef = bulletsBase.length
      ? bulletsBase.slice(0, 5)
      : [`Consolidar resultados de ${snap?.triLabel || 'trimestre'} com foco em clareza executiva para o Comandante.`];
    if (abaixos.length && !bulletsRef.some(b => /meta|prioridade|ação/i.test(b))) {
      bulletsRef.push(`Ação prioritária: plano de acompanhamento para ${abaixos.map(x => `${x.key} (${fmt(x.valor)})`).join(', ')}.`);
    }
    return {
      titulo: String(sl?.title || '').trim(),
      subtitulo: sl?.subtitle ? `${sl.subtitle}` : `${snap?.triLabel || ''} • Análise Executiva CH-12.2`,
      bullets: bulletsRef.join('\n'),
      destaque: sl?.callout || `Síntese gerencial do ${snap?.triLabel || 'trimestre'} alinhada às FEIDs vigentes.`,
      notas: sl?.speakerNotes || `Explicar ao Comandante o contexto operacional dos números apresentados e os encaminhamentos da Seção CH-12.2.`,
      justificativa: 'Refinamento executivo local aplicado com base nos indicadores reais deste trimestre.'
    };
  }

  async function sugerirMelhoriasSlideApresentacaoIAV55() {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck || !deck.slides[_presSelectedIdxV55]) return;
    const sl = deck.slides[_presSelectedIdxV55];
    const snap = _presLastSnapshotV55 || coletarSnapshotTrimestreApresentacaoV55(deck.ciclo, deck.tri);
    _presAiPendingV55 = true;
    renderizarStudioApresentacaoTrimestralV55();
    try {
      const temGemini = typeof global.iaGeminiDisponivelSMM === 'function' && global.iaGeminiDisponivelSMM()
        && typeof global.executarInteracaoGeminiSMM === 'function';
      if (temGemini) {
        const resumoInd = (snap.indicadores || []).map(x => `${x.label}: ${x.valor ?? 'sem dado'}% (meta >= ${x.meta}%)`).join(' | ');
        const resp = await global.executarInteracaoGeminiSMM({
          action: 'apresentacao_slide',
          supervisorOnly: true,
          systemInstruction: 'Você é assessor militar sênior da Marinha do Brasil (CHM / Seção CH-12.2). Melhore a redação de um slide da Apresentação Trimestral ao Comandante de forma objetiva, clara e fiel aos números fornecidos, sem inventar estatísticas.',
          input: `Trimestre: ${snap.triLabel}\nIndicadores do trimestre: ${resumoInd}\nSlide atual:\n- Título: ${sl.title}\n- Subtítulo: ${sl.subtitle}\n- Tópicos:\n${sl.bullets}\n- Destaque: ${sl.callout}\n- Notas do apresentador: ${sl.speakerNotes}\nDevolva JSON com titulo, subtitulo, bullets (linhas separadas por \\n), destaque, notas e justificativa.`,
          jsonSchema: {
            type: 'object',
            properties: {
              titulo: { type: 'string' },
              subtitulo: { type: 'string' },
              bullets: { type: 'string' },
              destaque: { type: 'string' },
              notas: { type: 'string' },
              justificativa: { type: 'string' }
            },
            required: ['titulo', 'bullets', 'notas']
          }
        });
        const parsed = typeof global.extrairJsonSeguroGemini === 'function' ? global.extrairJsonSeguroGemini(resp?.text || '') : null;
        if (parsed && parsed.bullets) {
          _presAiSuggestionV55 = {
            slideId: sl.id,
            titulo: String(parsed.titulo || sl.title || ''),
            subtitulo: String(parsed.subtitulo || sl.subtitle || ''),
            bullets: Array.isArray(parsed.bullets) ? parsed.bullets.join('\n') : String(parsed.bullets || ''),
            destaque: String(parsed.destaque || sl.callout || ''),
            notas: String(parsed.notas || sl.speakerNotes || ''),
            justificativa: String(parsed.justificativa || 'Sugestão gerada pela IA Gemini com foco executivo.')
          };
          return;
        }
      }
      _presAiSuggestionV55 = { slideId: sl.id, ..._sugestaoHeuristicaSlideV55(sl, snap) };
    } catch (_) {
      _presAiSuggestionV55 = { slideId: sl.id, ..._sugestaoHeuristicaSlideV55(sl, snap) };
    } finally {
      _presAiPendingV55 = false;
      renderizarStudioApresentacaoTrimestralV55();
    }
  }

  function aplicarSugestaoIaSlideV55() {
    const deck = _obterDeckApresentacaoAtualV55(true);
    const sug = _presAiSuggestionV55;
    if (!deck || !sug || !deck.slides[_presSelectedIdxV55]) return;
    const sl = deck.slides[_presSelectedIdxV55];
    if (sug.titulo) sl.title = sug.titulo;
    if (sug.subtitulo) sl.subtitle = sug.subtitulo;
    if (sug.bullets) sl.bullets = sug.bullets;
    if (sug.destaque) sl.callout = sug.destaque;
    if (sug.notas) sl.speakerNotes = sug.notas;
    _presAiSuggestionV55 = null;
    _presUnsavedV55 = true;
    renderizarStudioApresentacaoTrimestralV55();
    toast('✅ Sugestão aplicada ao slide atual!');
  }

  function descartarSugestaoIaSlideV55() {
    _presAiSuggestionV55 = null;
    renderizarStudioApresentacaoTrimestralV55();
  }

  function gerarHtmlAutossuficienteApresentacaoV55(deck, snapOverride = null) {
    const dk = deck || _obterDeckApresentacaoAtualV55(true);
    if (!dk) return '';
    const snap = snapOverride || coletarSnapshotTrimestreApresentacaoV55(dk.ciclo, dk.tri);
    const visSlides = (dk.slides || []).filter(s => s && !s.hidden);
    const slidesParaExport = visSlides.length ? visSlides : (dk.slides || []).slice(0, 1);
    const total = slidesParaExport.length;
    const slideBlocks = slidesParaExport.map((sl, i) => `
      <section class="deck-slide${i === 0 ? ' is-current' : ''}" data-idx="${i}">
        ${_renderizarSlideVisualHtmlV55(sl, dk, snap, { editable: false, slideNum: i + 1, totalSlides: total })}
      </section>`).join('');
    const notesJson = JSON.stringify(slidesParaExport.map(s => String(s.speakerNotes || ''))).replace(/<\/script/gi, '<\\/script');
    const titlesJson = JSON.stringify(slidesParaExport.map((s, i) => `${i + 1}. ${String(s.title || '')}`)).replace(/<\/script/gi, '<\\/script');

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(dk.title || `Apresentação Trimestral — ${snap.triLabel}`)}</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #020617; color: #f8fafc; font-family: Calibri, Arial, sans-serif; overflow: hidden; }
  .stage-shell { width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; padding: 14px 20px 54px; }
  .deck-slide { display: none; width: min(95vw, calc(87vh * 16 / 9)); aspect-ratio: 16 / 9; }
  .deck-slide.is-current { display: flex; }
  .pres-slide-canvas { width: 100%; height: 100%; border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; padding: 26px 34px 16px; box-shadow: 0 18px 46px rgba(0,0,0,0.55); }
  .pres-slide-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; flex-shrink: 0; }
  .pres-slide-body { flex: 1 1 auto; min-height: 0; display: grid; gap: 16px; margin-top: 12px; align-items: stretch; }
  .pres-slide-body.layout-chart_bullets, .pres-slide-body.layout-kpi_chart, .pres-slide-body.layout-image_text { grid-template-columns: 1.15fr 1fr; }
  .pres-slide-body.layout-dual_charts, .pres-slide-body.layout-two_cols { grid-template-columns: 1fr 1fr; }
  .pres-slide-body.layout-cover, .pres-slide-body.layout-closing, .pres-slide-body.layout-free_text { grid-template-columns: 1fr; }
  .pres-panel-box { border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 7px; min-width: 0; min-height: 0; overflow: hidden; }
  .pres-callout-box { border-radius: 8px; padding: 8px 12px; font-size: 0.90rem; font-weight: 700; }
  .pres-slide-foot { display: flex; justify-content: space-between; font-size: 0.78rem; opacity: 0.78; padding-top: 7px; border-top: 1px solid rgba(148,163,184,0.28); }
  .pres-chart-slot { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
  .pres-chart-slot svg { width: 100%; height: 100%; max-height: 100%; display: block; }
  .pres-theme-naval_dark { background: radial-gradient(circle at top right, rgba(56,189,248,0.16), transparent 52%), linear-gradient(145deg, #071626 0%, #0f2744 65%, #091b30 100%); color: #f8fafc; border: 2px solid rgba(245,158,11,0.5); }
  .pres-theme-naval_dark .pres-panel-box { background: rgba(15,23,42,0.64); border: 1px solid rgba(56,189,248,0.24); }
  .pres-theme-naval_dark .pres-callout-box { background: rgba(245,158,11,0.14); border-left: 4px solid #f59e0b; color: #fde68a; }
  .pres-theme-mb_light { background: linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%); color: #0f172a; border: 2px solid #0b2545; }
  .pres-theme-mb_light .pres-panel-box { background: #ffffff; border: 1px solid #cbd5e1; }
  .pres-theme-mb_light .pres-callout-box { background: #eff6ff; border-left: 4px solid #0b2545; color: #0b2545; }
  .pres-theme-exec_modern { background: radial-gradient(circle at 12% 18%, rgba(16,185,129,0.14), transparent 46%), linear-gradient(135deg, #111827 0%, #1e293b 100%); color: #f1f5f9; border: 2px solid rgba(16,185,129,0.45); }
  .pres-theme-exec_modern .pres-panel-box { background: rgba(17,24,39,0.7); border: 1px solid rgba(148,163,184,0.24); }
  .pres-theme-exec_modern .pres-callout-box { background: rgba(16,185,129,0.14); border-left: 4px solid #10b981; color: #a7f3d0; }
  .hud-bar { position: fixed; bottom: 12px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 999px; background: rgba(15,23,42,0.9); border: 1px solid rgba(148,163,184,0.34); font-size: 0.82rem; z-index: 30; transition: opacity 0.25s ease; }
  .hud-bar.is-idle { opacity: 0.18; }
  .hud-bar:hover { opacity: 1; }
  .hud-btn { background: #1e293b; color: #f8fafc; border: 1px solid rgba(148,163,184,0.35); border-radius: 999px; padding: 4px 10px; font-weight: 700; cursor: pointer; font-size: 0.78rem; }
  .hud-btn:hover { background: #0284c7; border-color: #38bdf8; }
  .notes-box { display: none; position: fixed; right: 16px; bottom: 64px; width: min(380px, 90vw); max-height: 45vh; overflow: auto; background: rgba(15,23,42,0.96); border: 1px solid #38bdf8; border-radius: 10px; padding: 12px 14px; font-size: 0.85rem; line-height: 1.5; z-index: 40; }
  .notes-box.open { display: block; }
  .grid-overlay { display: none; position: fixed; inset: 0; background: rgba(2,6,23,0.95); z-index: 50; padding: 24px; overflow: auto; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; align-content: start; }
  .grid-overlay.open { display: grid; }
  .grid-card { background: #0f172a; border: 1.5px solid rgba(148,163,184,0.32); border-radius: 10px; padding: 12px; color: #f8fafc; text-align: left; cursor: pointer; font-weight: 700; }
  .grid-card.is-cur { border-color: #38bdf8; }
  @media print {
    html, body { overflow: visible; background: #fff; color: #000; height: auto; }
    .stage-shell { display: block; padding: 0; height: auto; }
    .deck-slide { display: flex !important; width: 100%; height: auto; page-break-after: always; break-after: page; margin-bottom: 12px; }
    .hud-bar, .notes-box, .grid-overlay { display: none !important; }
  }
</style>
</head>
<body>
  <div class="stage-shell">${slideBlocks}</div>
  <div id="hudBar" class="hud-bar">
    <button type="button" class="hud-btn" id="btnPrev">◀ Anterior</button>
    <span id="hudCounter">1 / ${total}</span>
    <span id="hudTimer" style="opacity:0.78;">00:00</span>
    <button type="button" class="hud-btn" id="btnNext">Próximo ▶</button>
    <button type="button" class="hud-btn" id="btnNotes">📝 Notas (N)</button>
    <button type="button" class="hud-btn" id="btnGrid">🗂️ Grade (G)</button>
    <button type="button" class="hud-btn" id="btnFs">⛶ Tela Cheia (F)</button>
    <button type="button" class="hud-btn" id="btnPrint">🖨️ Imprimir</button>
  </div>
  <div id="notesBox" class="notes-box"></div>
  <div id="gridBox" class="grid-overlay"></div>
<script>
(function(){
  var notes = ${notesJson};
  var titles = ${titlesJson};
  var slides = Array.prototype.slice.call(document.querySelectorAll('.deck-slide'));
  var cur = 0;
  var t0 = Date.now();
  var idleTimer = null;
  function pad(n){ return n < 10 ? '0' + n : String(n); }
  function render(){
    slides.forEach(function(el, i){ el.classList.toggle('is-current', i === cur); });
    document.getElementById('hudCounter').textContent = (cur + 1) + ' / ' + slides.length;
    var nb = document.getElementById('notesBox');
    nb.innerHTML = '<strong>Notas do Apresentador (Slide ' + (cur + 1) + '):</strong><br><br>' + (notes[cur] ? notes[cur].replace(/</g,'&lt;').replace(/\\n/g,'<br>') : '<em>Sem notas neste slide.</em>');
    var gb = document.getElementById('gridBox');
    gb.innerHTML = titles.map(function(t, i){
      return '<button type="button" class="grid-card' + (i === cur ? ' is-cur' : '') + '" data-gidx="' + i + '">' + t.replace(/</g,'&lt;') + '</button>';
    }).join('');
    Array.prototype.forEach.call(gb.querySelectorAll('[data-gidx]'), function(btn){
      btn.addEventListener('click', function(){ cur = Number(btn.getAttribute('data-gidx')) || 0; gb.classList.remove('open'); render(); });
    });
  }
  function go(delta){
    cur = Math.max(0, Math.min(slides.length - 1, cur + delta));
    render();
  }
  function wakeHud(){
    var bar = document.getElementById('hudBar');
    bar.classList.remove('is-idle');
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(function(){ bar.classList.add('is-idle'); }, 2600);
  }
  document.getElementById('btnPrev').addEventListener('click', function(){ go(-1); });
  document.getElementById('btnNext').addEventListener('click', function(){ go(1); });
  document.getElementById('btnNotes').addEventListener('click', function(){ document.getElementById('notesBox').classList.toggle('open'); });
  document.getElementById('btnGrid').addEventListener('click', function(){ document.getElementById('gridBox').classList.toggle('open'); });
  document.getElementById('btnFs').addEventListener('click', function(){
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function(){});
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function(){});
  });
  document.getElementById('btnPrint').addEventListener('click', function(){ window.print(); });
  document.addEventListener('mousemove', wakeHud);
  document.addEventListener('keydown', function(e){
    wakeHud();
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
    else if (e.key === 'Home') { cur = 0; render(); }
    else if (e.key === 'End') { cur = slides.length - 1; render(); }
    else if (e.key === 'n' || e.key === 'N') { document.getElementById('notesBox').classList.toggle('open'); }
    else if (e.key === 'g' || e.key === 'G') { document.getElementById('gridBox').classList.toggle('open'); }
    else if (e.key === 'f' || e.key === 'F') { document.getElementById('btnFs').click(); }
    else if (e.key === 'Escape') { document.getElementById('gridBox').classList.remove('open'); }
  });
  setInterval(function(){
    var s = Math.floor((Date.now() - t0) / 1000);
    document.getElementById('hudTimer').textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  }, 1000);
  render();
  wakeHud();
})();
<\/script>
</body>
</html>`;
  }

  function baixarHtmlApresentacaoAuditV55() {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck) return;
    const snap = _presLastSnapshotV55 || coletarSnapshotTrimestreApresentacaoV55(deck.ciclo, deck.tri);
    const htmlStr = gerarHtmlAutossuficienteApresentacaoV55(deck, snap);
    const fname = `APRESENTACAO_TRIMESTRAL_${deck.tri}TRIM${deck.ciclo}_CH122.html`;
    if (typeof global.baixarArquivo === 'function') {
      global.baixarArquivo(fname, htmlStr, 'text/html;charset=utf-8');
    } else if (typeof Blob !== 'undefined' && typeof document !== 'undefined') {
      const a = document.createElement('a');
      const dlUrl = URL.createObjectURL(new Blob([htmlStr], { type: 'text/html;charset=utf-8' }));
      a.href = dlUrl;
      a.download = fname;
      a.click();
      setTimeout(() => { try { URL.revokeObjectURL(dlUrl); } catch (_) {} }, 15000);
    }
    toast(`⬇️ Arquivo ${fname} gerado (100% autossuficiente para o auditório)!`);
  }

  async function arquivarHtmlApresentacaoV55() {
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck) return null;
    const snap = _presLastSnapshotV55 || coletarSnapshotTrimestreApresentacaoV55(deck.ciclo, deck.tri);
    const htmlStr = gerarHtmlAutossuficienteApresentacaoV55(deck, snap);
    const fname = `APRESENTACAO_TRIMESTRAL_${deck.tri}TRIM${deck.ciclo}_CH122.html`;
    if (typeof global.arquivarPlanilhaGeradaAutomaticamenteSMM === 'function') {
      const res = await global.arquivarPlanilhaGeradaAutomaticamenteSMM(fname, htmlStr, 'text/html;charset=utf-8', {
        allowHtml: true,
        targetFolder: `relatorios/${deck.ciclo}/APRESENTACAO_${deck.tri}TRIM/`
      });
      if (res?.ok) {
        toast(`📁 ${fname} arquivado na aba Arquivos / Nuvem!`);
        return res;
      }
    }
    toast('⚠️ Arquivamento automático indisponível; use ⬇️ Baixar .HTML.');
    return null;
  }

  function _renderizarPlayerFrameV55() {
    const bd = document.getElementById('cmdPresPlayerBackdropV55');
    const st = document.getElementById('cmdPresPlayerStageV55');
    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!bd || !st || !deck) return;
    const vis = (deck.slides || []).filter(s => s && !s.hidden);
    const arr = vis.length ? vis : (deck.slides || []).slice(0, 1);
    _presPlayerIdxV55 = Math.max(0, Math.min(arr.length - 1, _presPlayerIdxV55));
    const sl = arr[_presPlayerIdxV55];
    const snap = _presLastSnapshotV55 || coletarSnapshotTrimestreApresentacaoV55(deck.ciclo, deck.tri);
    const elapsed = Math.max(0, Math.floor((Date.now() - _presPlayerStartMsV55) / 1000));
    const pad = n => (n < 10 ? '0' + n : String(n));

    st.innerHTML = `
      <div class="pres-player-slide-wrap">
        ${_renderizarSlideVisualHtmlV55(sl, deck, snap, { editable: false, slideNum: _presPlayerIdxV55 + 1, totalSlides: arr.length })}
      </div>
      <div class="pres-player-bar">
        <button type="button" class="btn btn-xs" onclick="moverPlayerApresentacaoV55(-1)">◀ Anterior</button>
        <strong>${_presPlayerIdxV55 + 1} / ${arr.length}</strong>
        <span id="presPlayerTimerV55" style="opacity:0.78;">${pad(Math.floor(elapsed / 60))}:${pad(elapsed % 60)}</span>
        <button type="button" class="btn btn-xs" onclick="moverPlayerApresentacaoV55(1)">Próximo ▶</button>
        <button type="button" class="btn btn-xs btn-info" onclick="alternarNotasPlayerV55()">📝 Notas (N)</button>
        <button type="button" class="btn btn-xs btn-info" onclick="alternarGradePlayerV55()">🗂️ Grade (G)</button>
        <button type="button" class="btn btn-xs" onclick="alternarTelaCheiaBrowserPlayerV55()">⛶ Tela Cheia (F)</button>
        <button type="button" class="btn btn-xs btn-danger" onclick="fecharPlayerApresentacaoSistemaV55()">✕ Sair (Esc)</button>
      </div>
      ${_presPlayerNotesOpenV55 ? `<div class="pres-player-notes"><strong>Notas do Apresentador (Slide ${_presPlayerIdxV55 + 1}):</strong><br><br>${sl?.speakerNotes ? esc(sl.speakerNotes).replace(/\r?\n/g, '<br>') : '<em>Sem notas registradas para este slide.</em>'}</div>` : ''}
      ${_presPlayerGridOpenV55 ? `<div class="pres-player-grid">${arr.map((gSl, gi) => `<button type="button" class="pres-player-grid-card ${gi === _presPlayerIdxV55 ? 'is-active' : ''}" onclick="irSlidePlayerApresentacaoV55(${gi})"><div style="font-size:0.70rem;color:#38bdf8;">Slide ${gi + 1}</div><div style="font-weight:800;margin-top:3px;">${esc(gSl.title)}</div></button>`).join('')}</div>` : ''}`;
  }

  function moverPlayerApresentacaoV55(delta) {
    _presPlayerIdxV55 += Number(delta) || 0;
    _renderizarPlayerFrameV55();
  }
  function irSlidePlayerApresentacaoV55(idx) {
    _presPlayerIdxV55 = Number(idx) || 0;
    _presPlayerGridOpenV55 = false;
    _renderizarPlayerFrameV55();
  }
  function alternarNotasPlayerV55() { _presPlayerNotesOpenV55 = !_presPlayerNotesOpenV55; _renderizarPlayerFrameV55(); }
  function alternarGradePlayerV55() { _presPlayerGridOpenV55 = !_presPlayerGridOpenV55; _renderizarPlayerFrameV55(); }
  function alternarTelaCheiaBrowserPlayerV55() {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement && document.documentElement?.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  }

  function iniciarPlayerApresentacaoSistemaV55(startIdx = 0) {
    const bd = document.getElementById('cmdPresPlayerBackdropV55');
    if (!bd) return;
    _presPlayerOpenV55 = true;
    _presPlayerIdxV55 = Number(startIdx) || 0;
    _presPlayerNotesOpenV55 = false;
    _presPlayerGridOpenV55 = false;
    _presPlayerStartMsV55 = Date.now();
    bd.classList.add('open');
    _renderizarPlayerFrameV55();
    if (_presPlayerTimerV55) clearInterval(_presPlayerTimerV55);
    _presPlayerTimerV55 = setInterval(() => {
      const tEl = document.getElementById('presPlayerTimerV55');
      if (!tEl || !_presPlayerOpenV55) return;
      const s = Math.floor((Date.now() - _presPlayerStartMsV55) / 1000);
      const pad = n => (n < 10 ? '0' + n : String(n));
      tEl.textContent = `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
    }, 1000);
    if (typeof window !== 'undefined') {
      if (_presPlayerKeyHandlerV55) window.removeEventListener('keydown', _presPlayerKeyHandlerV55);
      _presPlayerKeyHandlerV55 = ev => {
        if (!_presPlayerOpenV55) return;
        if (ev.key === 'ArrowRight' || ev.key === 'PageDown' || ev.key === ' ') { ev.preventDefault(); moverPlayerApresentacaoV55(1); }
        else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') { ev.preventDefault(); moverPlayerApresentacaoV55(-1); }
        else if (ev.key === 'Home') { _presPlayerIdxV55 = 0; _renderizarPlayerFrameV55(); }
        else if (ev.key === 'End') { _presPlayerIdxV55 = 999; _renderizarPlayerFrameV55(); }
        else if (ev.key === 'n' || ev.key === 'N') { alternarNotasPlayerV55(); }
        else if (ev.key === 'g' || ev.key === 'G') { alternarGradePlayerV55(); }
        else if (ev.key === 'f' || ev.key === 'F') { alternarTelaCheiaBrowserPlayerV55(); }
        else if (ev.key === 'Escape') {
          if (_presPlayerGridOpenV55) { _presPlayerGridOpenV55 = false; _renderizarPlayerFrameV55(); }
          else fecharPlayerApresentacaoSistemaV55();
        }
      };
      window.addEventListener('keydown', _presPlayerKeyHandlerV55);
    }
  }

  function fecharPlayerApresentacaoSistemaV55() {
    _presPlayerOpenV55 = false;
    const bd = document.getElementById('cmdPresPlayerBackdropV55');
    if (bd) bd.classList.remove('open');
    if (_presPlayerTimerV55) { clearInterval(_presPlayerTimerV55); _presPlayerTimerV55 = null; }
    if (typeof window !== 'undefined' && _presPlayerKeyHandlerV55) {
      window.removeEventListener('keydown', _presPlayerKeyHandlerV55);
      _presPlayerKeyHandlerV55 = null;
    }
    if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function _bindThumbDragDropV55(box) {
    box.querySelectorAll('.pres-thumb-item').forEach(el => {
      el.addEventListener('dragstart', ev => {
        _presDragIdxV55 = Number(el.getAttribute('data-sidx'));
        if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'move';
      });
      el.addEventListener('dragover', ev => { ev.preventDefault(); el.classList.add('is-drag-over'); });
      el.addEventListener('dragleave', () => { el.classList.remove('is-drag-over'); });
      el.addEventListener('drop', ev => {
        ev.preventDefault();
        el.classList.remove('is-drag-over');
        const toIdx = Number(el.getAttribute('data-sidx'));
        if (_presDragIdxV55 >= 0 && toIdx >= 0 && _presDragIdxV55 !== toIdx) moverSlideApresentacaoV55(_presDragIdxV55, toIdx);
        _presDragIdxV55 = -1;
      });
    });
  }

  function renderizarStudioApresentacaoTrimestralV55() {
    const box = document.getElementById('secCmdPanelApresentacao');
    if (!box) return;
    if (!isSubMouraSeedLoadedV55() && !_presSeedTriedV55 && typeof global.garantirSubMouraSeedCarregadoSMM === 'function') {
      if (!_presSeedLoadingV55) {
        _presSeedLoadingV55 = true;
        box.innerHTML = `<div class="gov-card"><div class="empty-state" style="padding:24px;">⏳ Carregando dados SGQ para montar os slides do trimestre...</div></div>`;
        global.garantirSubMouraSeedCarregadoSMM()
          .catch(() => {})
          .finally(() => {
            _presSeedTriedV55 = true;
            _presSeedLoadingV55 = false;
            if (document.getElementById('secCmdPanelApresentacao')?.classList.contains('active')) {
              renderizarStudioApresentacaoTrimestralV55();
            }
          });
      }
      return;
    }

    const deck = _obterDeckApresentacaoAtualV55(true);
    if (!deck) return;
    const snap = coletarSnapshotTrimestreApresentacaoV55(deck.ciclo, deck.tri);
    _presLastSnapshotV55 = snap;
    if (!Array.isArray(deck.slides) || !deck.slides.length) {
      deck.slides = gerarDeckAutomaticoTrimestreV55(deck.ciclo, deck.tri, deck.theme).slides;
    }
    _presSelectedIdxV55 = Math.max(0, Math.min(deck.slides.length - 1, _presSelectedIdxV55));
    const sl = deck.slides[_presSelectedIdxV55];
    const years = Array.from(new Set([2025, 2026, 2027, new Date().getFullYear(), new Date().getFullYear() + 1, deck.ciclo])).sort();

    const thumbsHtml = deck.slides.map((sItem, idx) => {
      const chLbl = PRES_CHARTS_V55.find(c => c.id === sItem.chartKey)?.label || '';
      return `<div class="pres-thumb-item ${idx === _presSelectedIdxV55 ? 'is-active' : ''} ${sItem.hidden ? 'is-hidden' : ''}" draggable="true" data-sidx="${idx}" onclick="selecionarSlideApresentacaoV55(${idx})">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
          <span style="font-size:0.68rem;font-weight:800;color:var(--accent);">Slide ${idx + 1}${sItem.hidden ? ' (Oculto)' : ''}</span>
          <span style="font-size:0.64rem;color:var(--text-muted);">${esc(sItem.layout)}</span>
        </div>
        <div id="presThumbTitle_${idx}" style="font-size:0.75rem;font-weight:700;line-height:1.25;">${esc(sItem.title || `Slide ${idx + 1}`)}</div>
        ${sItem.chartKey && sItem.chartKey !== 'none' ? `<div style="font-size:0.64rem;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(chLbl)}</div>` : ''}
        <div class="pres-thumb-actions" onclick="event.stopPropagation();">
          <div>
            <button type="button" class="btn btn-xs btn-ghost" style="padding:1px 5px;" onclick="moverSlideApresentacaoV55(${idx}, ${idx - 1})" ${idx === 0 ? 'disabled' : ''} title="Subir">↑</button>
            <button type="button" class="btn btn-xs btn-ghost" style="padding:1px 5px;" onclick="moverSlideApresentacaoV55(${idx}, ${idx + 1})" ${idx === deck.slides.length - 1 ? 'disabled' : ''} title="Descer">↓</button>
          </div>
          <div>
            <button type="button" class="btn btn-xs btn-ghost" style="padding:1px 5px;" onclick="duplicarSlideApresentacaoV55(${idx})" title="Duplicar">📋</button>
            <button type="button" class="btn btn-xs btn-ghost" style="padding:1px 5px;" onclick="alternarOcultarSlideApresentacaoV55(${idx})" title="Ocultar/Mostrar">${sItem.hidden ? '🙈' : '👁️'}</button>
            <button type="button" class="btn btn-xs btn-ghost" style="padding:1px 5px;color:#f87171;" onclick="excluirSlideApresentacaoV55(${idx})" title="Excluir">🗑️</button>
          </div>
        </div>
      </div>`;
    }).join('');

    const sugBoxHtml = _presAiSuggestionV55 && _presAiSuggestionV55.slideId === sl.id
      ? `<div class="pres-ai-suggestion-box">
          <strong>✨ Sugestão pronta:</strong>
          <div style="color:var(--text-muted);">${esc(_presAiSuggestionV55.justificativa)}</div>
          <div style="background:var(--bg-subtle);padding:6px;border-radius:6px;white-space:pre-line;"><b>Tópicos:</b>\n${esc(_presAiSuggestionV55.bullets)}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-success" onclick="aplicarSugestaoIaSlideV55()">✅ Aplicar neste slide</button>
            <button type="button" class="btn btn-xs btn-ghost" onclick="descartarSugestaoIaSlideV55()">Descartar</button>
          </div>
        </div>`
      : '';

    box.innerHTML = `<div class="pres-studio-root ${_presFullscreenV55 ? 'is-fullscreen' : ''}">
      <div class="pres-toolbar">
        <div class="pres-toolbar-group">
          <strong style="color:var(--accent);font-size:0.88rem;">📽️ Apresentação Trimestral ao Comandante</strong>
          <select class="inline-input" style="width:82px;" aria-label="Ciclo da Apresentação" onchange="alterarCicloTriApresentacaoV55(this.value, ${_presTriSelV55})">
            ${years.map(y => `<option value="${y}" ${y === deck.ciclo ? 'selected' : ''}>${y}</option>`).join('')}
          </select>
          <select class="inline-input" style="width:155px;" aria-label="Trimestre da Apresentação" onchange="alterarCicloTriApresentacaoV55(${_presCicloSelV55}, this.value)">
            ${[1, 2, 3, 4].map(t => `<option value="${t}" ${t === deck.tri ? 'selected' : ''}>${t}º TRIM (${t}TRIM${deck.ciclo})</option>`).join('')}
          </select>
          <select class="inline-input" style="width:175px;" aria-label="Tema visual da Apresentação" onchange="alterarTemaApresentacaoV55(this.value)">
            ${PRES_THEMES_V55.map(tm => `<option value="${tm.id}" ${tm.id === deck.theme ? 'selected' : ''}>${esc(tm.label)}</option>`).join('')}
          </select>
          <span id="presUnsavedBadgeV55" class="badge badge-warn" style="display:${_presUnsavedV55 ? 'inline-flex' : 'none'};">● Não salvo</span>
        </div>
        <div class="pres-toolbar-group">
          <button type="button" class="btn btn-xs" onclick="atualizarDadosGraficosDeckV55()" title="Atualiza gráficos e números do trimestre mantendo todos os seus textos">🔄 Atualizar Dados &amp; Gráficos</button>
          <button type="button" class="btn btn-xs btn-ghost" onclick="regerarDeckPadraoTrimestreV55()" title="Reconstruir os 10 slides iniciais com o roteiro automático">✨ Regerar Roteiro</button>
          <button type="button" class="btn btn-xs btn-success" onclick="salvarDeckApresentacaoNuvemV55()">💾 Salvar na Nuvem</button>
          <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="iniciarPlayerApresentacaoSistemaV55(${_presSelectedIdxV55})">▶ Apresentar Agora</button>
          <button type="button" class="btn btn-xs btn-info" onclick="baixarHtmlApresentacaoAuditV55()">⬇️ Baixar .HTML (Auditório)</button>
          <button type="button" class="btn btn-xs" onclick="arquivarHtmlApresentacaoV55()">📁 Arquivar .HTML</button>
          <button type="button" class="btn btn-xs btn-ghost" onclick="alternarFullscreenStudioApresentacaoV55()">${_presFullscreenV55 ? '🗗 Sair Tela Cheia' : '🖥️ Expandir Studio'}</button>
        </div>
      </div>

      <div class="pres-workspace">
        <div class="pres-thumb-col">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong style="font-size:0.80rem;">Slides (${deck.slides.length})</strong>
            <button type="button" class="btn btn-xs btn-info" onclick="adicionarSlideApresentacaoV55()">➕ Novo Slide</button>
          </div>
          <div class="pres-thumb-list">${thumbsHtml}</div>
        </div>

        <div class="pres-stage-col">
          <div style="width:100%;max-width:960px;display:flex;justify-content:space-between;align-items:center;font-size:0.73rem;color:var(--text-muted);">
            <span>✏️ Edite diretamente no slide 16:9 abaixo • Base restrita a <b>${esc(snap.triLabel)}</b> (${esc(snap.months.join(', '))})</span>
            <span>Visíveis na apresentação: <b>${deck.slides.filter(x => !x.hidden).length}</b>/${deck.slides.length}</span>
          </div>
          ${_renderizarSlideVisualHtmlV55(sl, deck, snap, { editable: true, slideNum: _presSelectedIdxV55 + 1, totalSlides: deck.slides.length })}
        </div>

        <div class="pres-inspector-col">
          <strong style="font-size:0.82rem;color:var(--accent);">🎛️ Inspetor do Slide ${_presSelectedIdxV55 + 1}</strong>
          <div class="field">
            <label for="presInspLayoutV55">Layout do Slide</label>
            <select id="presInspLayoutV55" class="inline-input" onchange="alterarMetaSlideApresentacaoV55('layout', this.value)">
              ${PRES_LAYOUTS_V55.map(lo => `<option value="${lo.id}" ${lo.id === sl.layout ? 'selected' : ''}>${esc(lo.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="presInspChart1V55">Gráfico SGQ Principal</label>
            <select id="presInspChart1V55" class="inline-input" onchange="alterarMetaSlideApresentacaoV55('chartKey', this.value)">
              ${PRES_CHARTS_V55.map(ch => `<option value="${ch.id}" ${ch.id === (sl.chartKey || 'none') ? 'selected' : ''}>${esc(ch.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="presInspChart2V55">Gráfico SGQ Secundário (2 gráficos)</label>
            <select id="presInspChart2V55" class="inline-input" onchange="alterarMetaSlideApresentacaoV55('chartKey2', this.value)">
              ${PRES_CHARTS_V55.map(ch => `<option value="${ch.id}" ${ch.id === (sl.chartKey2 || 'none') ? 'selected' : ''}>${esc(ch.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="presInspImgFileV55">Imagem / Foto Própria no Slide</label>
            <input id="presInspImgFileV55" type="file" accept="image/*" style="font-size:0.74rem;" onchange="enviarImagemSlideApresentacaoV55(this)" />
            ${sl.imageDataUrl ? `<div style="display:flex;gap:5px;align-items:center;margin-top:4px;">
              <input type="text" class="inline-input" value="${esc(sl.imageCaption || '')}" placeholder="Legenda da imagem..." oninput="atualizarCampoSlideApresentacaoV55('imageCaption', this.value)" />
              <button type="button" class="btn btn-xs btn-danger" onclick="removerImagemSlideApresentacaoV55()">🗑️</button>
            </div>` : ''}
          </div>
          <div class="field">
            <label for="presInspNotesV55">Notas do Apresentador (tecla N no auditório)</label>
            <textarea id="presInspNotesV55" class="inline-input" rows="4" placeholder="Pontos de fala exclusivos para o Encarregado..." oninput="atualizarCampoSlideApresentacaoV55('speakerNotes', this.value)">${esc(sl.speakerNotes || '')}</textarea>
          </div>
          <button type="button" class="btn btn-xs btn-purple" style="font-weight:700;" onclick="sugerirMelhoriasSlideApresentacaoIAV55()" ${_presAiPendingV55 ? 'disabled' : ''}>
            ${_presAiPendingV55 ? '⏳ Gerando sugestão com IA...' : '✨ Sugerir melhorias com IA'}
          </button>
          ${sugBoxHtml}
        </div>
      </div>
    </div>`;
    _bindThumbDragDropV55(box);
  }

  const presExportsV55 = {
    obterMesesDoTrimestreFechadoV55,
    coletarSnapshotTrimestreApresentacaoV55,
    montarSvgGraficoApresentacaoV55,
    gerarDeckAutomaticoTrimestreV55,
    renderizarStudioApresentacaoTrimestralV55,
    selecionarSlideApresentacaoV55,
    atualizarCampoSlideApresentacaoV55,
    alterarCicloTriApresentacaoV55,
    alterarTemaApresentacaoV55,
    alterarMetaSlideApresentacaoV55,
    adicionarSlideApresentacaoV55,
    duplicarSlideApresentacaoV55,
    moverSlideApresentacaoV55,
    alternarOcultarSlideApresentacaoV55,
    excluirSlideApresentacaoV55,
    regerarDeckPadraoTrimestreV55,
    atualizarDadosGraficosDeckV55,
    salvarDeckApresentacaoNuvemV55,
    alternarFullscreenStudioApresentacaoV55,
    enviarImagemSlideApresentacaoV55,
    removerImagemSlideApresentacaoV55,
    sugerirMelhoriasSlideApresentacaoIAV55,
    aplicarSugestaoIaSlideV55,
    descartarSugestaoIaSlideV55,
    gerarHtmlAutossuficienteApresentacaoV55,
    baixarHtmlApresentacaoAuditV55,
    arquivarHtmlApresentacaoV55,
    iniciarPlayerApresentacaoSistemaV55,
    fecharPlayerApresentacaoSistemaV55,
    moverPlayerApresentacaoV55,
    irSlidePlayerApresentacaoV55,
    alternarNotasPlayerV55,
    alternarGradePlayerV55,
    alternarTelaCheiaBrowserPlayerV55
  };
  Object.assign(global, presExportsV55);
  if (typeof globalThis !== 'undefined') Object.assign(globalThis, presExportsV55);
  Object.assign(global, exportsMap);
  if (typeof globalThis !== 'undefined') Object.assign(globalThis, exportsMap);
  if (typeof BroadcastChannel === 'function' && typeof window !== 'undefined' && !/[?&]pesquisa=1/i.test(window.location.search || '') && !/\/pesquisa(\/|$)/i.test(window.location.pathname || '')) {
    try {
      const bc = new BroadcastChannel('smm_pesq_sync_v53');
      bc.onmessage = ev => {
        if (ev?.data?.type === 'NEW_RESPONSE') {
          sincronizarRespostasPesquisaAtendimentoV53(true).catch(() => {});
        }
      };
    } catch (_) {}
  }
})(typeof window !== 'undefined' ? window : globalThis);
