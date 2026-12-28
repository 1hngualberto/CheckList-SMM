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
    linkLabel: 'Pesquisa de Satisfação — Atendimento CH-12.2',
    title: 'Pesquisa de Satisfação — Seção CH-12.2',
    subtitle: 'Avalie a qualidade e o prazo dos produtos meteorológicos fornecidos pelo Serviço Meteorológico Marinho (CHM).',
    thankYouTitle: 'Avaliação registrada com sucesso!',
    thankYouMsg: 'A Seção de Previsão CH-12.2 (CHM) agradece sua contribuição para a melhoria contínua do SMM.',
    accentColor: '#0284c7',
    askRequesterOnGeneral: true,
    askProductsOnGeneral: true,
    askPeriodOnGeneral: true,
    indexQuestionId: 'q_geral',
    questions: [
      { id: 'q_geral', label: 'Como você avalia o atendimento prestado pela Seção CH-12.2?', type: 'stars', required: true, countsForIndex: true, options: [] },
      { id: 'q_prazo', label: 'O atendimento ocorreu dentro do prazo esperado?', type: 'simnao', required: true, countsForIndex: false, options: [] },
      { id: 'q_qualidade', label: 'Como você avalia a clareza e qualidade técnica dos produtos enviados?', type: 'escala', required: false, countsForIndex: false, options: [] },
      { id: 'q_obs', label: 'Comentário, elogio ou sugestão de melhoria (opcional)', type: 'texto', required: false, countsForIndex: false, options: [] }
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

  function destruirInstanciasApexForaDoDom() {
    Array.from(_apexInstancesV53.entries()).forEach(([uid, inst]) => {
      const host = document.querySelector(`[data-apex-uid="${uid}"]`);
      if (!host) {
        try { inst.destroy(); } catch (_) {}
        _apexInstancesV53.delete(uid);
      }
    });
  }

  function montarOpcoesApexV53(spec, themeMode) {
    const isLight = true; // Cards analíticos SGQ mantêm fundo branco nítido para leitura imediata
    const labelCol = '#0f172a';
    const subCol = '#475569';
    const gridCol = '#e2e8f0';
    const anim = {
      enabled: true,
      easing: 'easeinout',
      speed: 780,
      animateGradually: { enabled: true, delay: 95 },
      dynamicAnimation: { enabled: true, speed: 360 }
    };
    const commonFont = { fontFamily: 'Segoe UI, system-ui, sans-serif' };
    const h = Math.max(210, Number(spec.height) || 265);

    if (spec.kind === 'pie') {
      const slices = Array.isArray(spec.slices) ? spec.slices : [];
      const total = slices.reduce((a, s) => a + (Number(s.value) || 0), 0);
      if (total <= 0) return null;
      return {
        chart: { type: 'donut', height: Math.max(195, h), animations: anim, toolbar: { show: false }, ...commonFont },
        series: slices.map(s => Number(s.value) || 0),
        labels: slices.map(s => String(s.name || '')),
        colors: slices.map(s => s.color || '#0284c7'),
        stroke: { width: 2, colors: ['#ffffff'] },
        plotOptions: {
          pie: {
            donut: {
              size: '54%',
              labels: {
                show: true,
                total: {
                  show: true,
                  label: 'TOTAL',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: subCol,
                  formatter: () => String(total)
                }
              }
            }
          }
        },
        dataLabels: {
          enabled: true,
          style: { fontSize: '11px', fontWeight: 700 },
          formatter: (val, opts) => {
            const raw = slices[opts.seriesIndex]?.value ?? 0;
            return raw > 0 ? `${val.toFixed(1)}%` : '';
          }
        },
        legend: {
          position: 'bottom',
          fontSize: '11px',
          fontWeight: 600,
          labels: { colors: labelCol },
          formatter: (name, opts) => `${name}: ${slices[opts.seriesIndex]?.value ?? 0}`
        },
        tooltip: {
          theme: isLight ? 'light' : 'dark',
          y: { formatter: (val) => `${val} (${total > 0 ? ((val / total) * 100).toFixed(1) : '0.0'}%)` }
        }
      };
    }

    const cats = Array.isArray(spec.categories) ? spec.categories : [];
    const sers = Array.isArray(spec.series) ? spec.series : [];
    const colors = sers.map(s => s.color || '#0284c7');
    const isPct = Boolean(spec.isPercent);
    const metaY = spec.metaLine != null && !isNaN(Number(spec.metaLine)) ? Number(spec.metaLine) : null;
    const fmtVal = v => {
      if (v == null || isNaN(v)) return '';
      const n = Number(v);
      return isPct ? `${n % 1 === 0 ? n.toFixed(0) : n.toFixed(1)}%` : `${Math.round(n)}`;
    };

    if (spec.kind === 'line') {
      return {
        chart: { type: 'line', height: h, animations: anim, toolbar: { show: false }, zoom: { enabled: false }, ...commonFont },
        series: sers.map(s => ({ name: s.name, data: (s.values || []).map(v => (v == null || isNaN(v)) ? null : Number(Number(v).toFixed(1))) })),
        colors,
        stroke: { curve: 'smooth', width: 3 },
        markers: { size: 5, strokeColors: '#ffffff', strokeWidth: 2, hover: { size: 7 } },
        xaxis: { categories: cats, labels: { style: { colors: labelCol, fontSize: '11px', fontWeight: 700 } } },
        yaxis: {
          min: spec.minVal != null ? Number(spec.minVal) : 0,
          max: spec.maxVal != null ? Number(spec.maxVal) : (isPct ? 100 : undefined),
          labels: { style: { colors: subCol, fontSize: '11px' }, formatter: v => (isPct ? `${Math.round(v)}%` : `${Math.round(v)}`) }
        },
        grid: { borderColor: gridCol, strokeDashArray: 3 },
        dataLabels: { enabled: true, formatter: fmtVal, style: { fontSize: '10px', fontWeight: 700 } },
        legend: { position: 'bottom', fontSize: '11px', fontWeight: 600, labels: { colors: labelCol } },
        annotations: metaY != null ? {
          yaxis: [{
            y: metaY,
            borderColor: '#d97706',
            strokeDashArray: 5,
            borderWidth: 2,
            label: {
              text: `Meta ${metaY}%`,
              borderColor: '#d97706',
              style: { color: '#92400e', background: '#fffbeb', fontSize: '10px', fontWeight: 800 }
            }
          }]
        } : undefined,
        tooltip: { theme: 'light', y: { formatter: fmtVal } }
      };
    }

    const isStacked = spec.kind === 'stackedBar';
    const isHoriz = spec.kind === 'horizontalBar';
    const rowH = isHoriz ? Math.max(220, cats.length * 36 + 70) : h;

    return {
      chart: {
        type: 'bar',
        height: rowH,
        stacked: isStacked,
        animations: anim,
        toolbar: { show: false },
        ...commonFont
      },
      series: sers.map(s => ({ name: s.name, data: (s.values || []).map(v => (v == null || isNaN(v)) ? 0 : Number(Number(v).toFixed(isPct ? 1 : 0))) })),
      colors,
      plotOptions: {
        bar: {
          horizontal: isHoriz,
          borderRadius: 4,
          columnWidth: cats.length <= 4 ? '46%' : '62%',
          barHeight: '64%',
          dataLabels: { position: isStacked ? 'center' : (isHoriz ? 'top' : 'top') }
        }
      },
      dataLabels: {
        enabled: true,
        formatter: v => (v > 0 ? fmtVal(v) : ''),
        offsetY: isStacked || isHoriz ? 0 : -16,
        offsetX: isHoriz ? 14 : 0,
        style: { fontSize: '10px', fontWeight: 700, colors: [isStacked ? '#ffffff' : labelCol] }
      },
      xaxis: {
        categories: cats,
        max: isHoriz && isPct ? 100 : undefined,
        labels: {
          rotate: (!isHoriz && cats.length >= 6) ? -25 : 0,
          trim: true,
          style: { colors: labelCol, fontSize: '11px', fontWeight: 700 }
        }
      },
      yaxis: isHoriz
        ? { labels: { style: { colors: labelCol, fontSize: '11px', fontWeight: 700 } } }
        : {
          min: 0,
          max: spec.maxVal != null ? Number(spec.maxVal) : (isPct ? 100 : undefined),
          labels: { style: { colors: subCol, fontSize: '11px' }, formatter: v => (isPct ? `${Math.round(v)}%` : `${Math.round(v)}`) }
        },
      grid: { borderColor: gridCol, strokeDashArray: 3 },
      legend: { position: 'bottom', fontSize: '11px', fontWeight: 600, labels: { colors: labelCol } },
      annotations: (!isHoriz && metaY != null) ? {
        yaxis: [{
          y: metaY,
          borderColor: '#d97706',
          strokeDashArray: 5,
          borderWidth: 2,
          label: {
            text: `Meta ${metaY}%`,
            borderColor: '#d97706',
            style: { color: '#92400e', background: '#fffbeb', fontSize: '10px', fontWeight: 800 }
          }
        }]
      } : undefined,
      tooltip: { theme: 'light', y: { formatter: fmtVal } }
    };
  }

  /** Hidrata gráficos de tela marcados com [data-apex-spec] usando ApexCharts com fallback ao SVG 2D plano. */
  function hidratarGraficosApexSgqV53(containerEl) {
    destruirInstanciasApexForaDoDom();
    if (!containerEl || typeof global.ApexCharts !== 'function') return 0;

    const cards = containerEl.querySelectorAll('.sgq-chart-card[data-apex-spec]');
    let count = 0;
    cards.forEach(card => {
      let spec = null;
      try { spec = JSON.parse(card.getAttribute('data-apex-spec') || 'null'); } catch (_) {}
      if (!spec) return;
      const opts = montarOpcoesApexV53(spec);
      if (!opts) return;

      const svgWrap = card.querySelector('.sgq-chart-svg-wrap');
      const oldApex = card.querySelector('.sgq-apex-wrap');
      if (oldApex) {
        const oldUid = oldApex.getAttribute('data-apex-uid');
        if (oldUid && _apexInstancesV53.has(oldUid)) {
          try { _apexInstancesV53.get(oldUid).destroy(); } catch (_) {}
          _apexInstancesV53.delete(oldUid);
        }
        oldApex.remove();
      }

      const apexHost = document.createElement('div');
      const uid = 'apx_' + (++_apexUidSeq);
      apexHost.className = 'sgq-apex-wrap sgq-no-export';
      apexHost.setAttribute('data-apex-uid', uid);
      if (svgWrap && svgWrap.parentNode) {
        svgWrap.classList.add('is-apex-hidden');
        svgWrap.parentNode.insertBefore(apexHost, svgWrap);
        const leg = card.querySelector('.sgq-legend');
        if (leg) leg.classList.add('is-apex-hidden');
      } else {
        card.appendChild(apexHost);
      }

      try {
        const chart = new global.ApexCharts(apexHost, opts);
        _apexInstancesV53.set(uid, chart);
        chart.render();
        count++;
      } catch (_) {
        apexHost.remove();
        if (svgWrap) svgWrap.classList.remove('is-apex-hidden');
        const leg = card.querySelector('.sgq-legend');
        if (leg) leg.classList.remove('is-apex-hidden');
      }
    });
    return count;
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
    const sess = global.smmAuthSession;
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

  function usuarioPodeGerenciarDelegacaoEncarregadoV53() {
    const perm = obterPermissaoDespachoEncarregadoV53();
    if (perm.ehTitular) return true;
    const isAdmin = typeof global.isAdminModeUnlocked === 'function' ? global.isAdminModeUnlocked() : (global.adminModeUnlocked === true);
    return Boolean(isAdmin);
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

  /** Calcula dias úteis (seg-sex) decorridos entre a solicitação e o envio. */
  function calcularDiasUteisEntreDatasV53(isoStart, isoEnd) {
    const d1 = parseIsoDateLocal(isoStart);
    const d2 = parseIsoDateLocal(isoEnd || isoStart);
    if (!d1 || !d2) return 0;
    if (d2.getTime() <= d1.getTime()) return 0;
    let count = 0;
    const cur = new Date(d1.getTime());
    while (cur.getTime() < d2.getTime()) {
      cur.setDate(cur.getDate() + 1);
      const wd = cur.getDay();
      if (wd !== 0 && wd !== 6) count++;
    }
    return count;
  }

  function obterSlaDiasUteisAtendV53() {
    const sec = getSecData();
    const raw = Number(sec?.atendSlaDiasUteis);
    return Number.isFinite(raw) && raw >= 1 ? Math.round(raw) : 2;
  }

  async function definirSlaDiasUteisAtendV53(diasRaw) {
    const sec = getSecData();
    if (!sec) return 2;
    const n = Math.max(1, Math.min(30, Math.round(Number(diasRaw) || 2)));
    sec.atendSlaDiasUteis = n;
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem();
    if (typeof global.renderizarEstatisticasAtendimento === 'function') global.renderizarEstatisticasAtendimento();
    toast(`⏱️ Prazo padrão SGQ atualizado para ${n} dia(s) útil(eis).`);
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
    const validTypes = new Set(['stars', 'escala', 'simnao', 'opcoes', 'texto']);
    const qsSrc = Array.isArray(r.questions) && r.questions.length ? r.questions : DEFAULT_SURVEY_CFG_V53.questions;
    const questions = qsSrc.map((q, idx) => ({
      id: String(q?.id || `q_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_'),
      label: String(q?.label || `Pergunta ${idx + 1}`).trim(),
      type: validTypes.has(q?.type) ? q.type : 'stars',
      required: q?.required !== false && q?.type !== 'texto' ? Boolean(q?.required) : Boolean(q?.required),
      countsForIndex: Boolean(q?.countsForIndex),
      options: Array.isArray(q?.options) ? q.options.map(o => String(o || '').trim()).filter(Boolean) : []
    }));
    let idxQId = String(r.indexQuestionId || '').trim();
    if (!questions.some(q => q.id === idxQId)) {
      const flagged = questions.find(q => q.countsForIndex) || questions.find(q => q.type === 'stars' || q.type === 'escala') || questions[0];
      idxQId = flagged ? flagged.id : 'q_geral';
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
      askProductsOnGeneral: r.askProductsOnGeneral !== false,
      askPeriodOnGeneral: r.askPeriodOnGeneral !== false,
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

  async function salvarConfigPesquisaV53(cfgInput) {
    const cfg = normalizarConfigPesquisaV53({ ...(cfgInput || {}), updatedAt: new Date().toISOString() });
    const sec = getSecData();
    if (sec) sec.surveyConfig = cfg;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(PESQ_CFG_LS_KEY, JSON.stringify(cfg)); } catch (_) {}
    if (typeof global.salvarDadosSecaoNuvem === 'function') await global.salvarDadosSecaoNuvem();
    if (typeof global.chamarRpcSupabase === 'function') {
      // Nunca envia status APROVADA/REVOGADA para manter smm-ficha-pesq-cfg sempre editável
      const pubPayload = { ...cfg, kind: 'PESQUISA_CFG' };
      delete pubPayload.status;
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
      || (cfg.questions || []).find(x => x.type === 'stars' || x.type === 'escala');
    if (!q) return null;
    const raw = answers?.[q.id];
    if (raw === undefined || raw === null || raw === '') return null;
    if (q.type === 'stars') {
      const n = Number(raw);
      return Number.isFinite(n) && n >= 1 && n <= 5 ? Math.round(n) : null;
    }
    if (q.type === 'escala') {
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
          <select class="inline-input pq-type" style="width:155px;" onchange="_sincronizarDraftPerguntasDoModalV53();renderizarListaPerguntasBuilderV53()">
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
    setC('pesqCfgAskReqChkV53', true);
    setC('pesqCfgAskProdChkV53', true);
    setC('pesqCfgAskPerChkV53', true);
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

  async function sincronizarRespostasPesquisaAtendimentoV53(silencioso = false) {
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

    // 2. Respostas enviadas pelo Link Geral Personalizável (smm-ficha-pesq-inbox)
    try {
      const rpcInbox = await global.chamarRpcSupabase('smm_get_public_sheet', { p_room_id: PESQ_INBOX_ROOM });
      const inboxData = rpcInbox?.ok && rpcInbox.data ? rpcInbox.data : null;
      const entries = Array.isArray(inboxData?.items) ? inboxData.items : [];
      const seenSet = new Set(sec.surveyImportedIds);
      const normKey = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
      const nowMs = Date.now();

      for (const entry of entries) {
        const rid = String(entry?.respId || '').trim();
        if (!rid || seenSet.has(rid)) continue;
        let full = entry;
        try {
          const rFull = await global.chamarRpcSupabase('smm_get_public_sheet', { p_room_id: rid });
          if (rFull?.ok && rFull.data) full = { ...entry, ...rFull.data };
        } catch (_) {}
        const notaRaw = Number.isFinite(Number(full.rating)) ? Number(full.rating) : extrairNotaIndiceRespostaPesquisaV53(full.answers || {}, cfg);
        const nota = Number.isFinite(notaRaw) ? Math.min(5, Math.max(1, Math.round(notaRaw))) : null;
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
            requester: String(full.requester || 'Cliente via Link Pesquisa').trim(),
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
      else if (q.type === 'escala') answers[q.id] = 'Ótimo';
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
            ${cfg.askRequesterOnGeneral ? `<div class="field"><label for="pesqGenReqInV53">Nome / OM / Organização Solicitante *</label><input id="pesqGenReqInV53" class="adest-pub-input" type="text" value="${esc(genRequester)}" placeholder="Ex.: Capitania dos Portos / Navio..." /></div>` : ''}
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
        if (q.type === 'escala' || q.type === 'opcoes') {
          const opts = q.type === 'escala' ? ['Ótimo', 'Bom', 'Regular', 'Ruim'] : (q.options?.length ? q.options : ['Ótimo', 'Bom', 'Regular']);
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
        if (!isIndividual && cfg.askRequesterOnGeneral && !String(genRequester || '').trim()) {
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
              prazoOk,
              comment: obs,
              answers,
              respondedAt
            };
            if (typeof global.chamarRpcSupabase === 'function') {
              const rpc = await global.chamarRpcSupabase('smm_save_public_sheet', { p_room_id: token, p_state_json: payload });
              if (!rpc?.ok) {
                toast(`⚠️ Falha ao registrar resposta: ${rpc?.error || `HTTP ${rpc?.status || 0}`}`);
                return;
              }
            }
            try { new BroadcastChannel('smm_pesq_sync_v53').postMessage({ type: 'NEW_RESPONSE', roomId: token, at: respondedAt }); } catch (_) {}
            render(cfg.thankYouTitle);
            return;
          }

          const respId = `${PESQ_PREFIX}r-${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
          const perStr = (genPeriodFrom || genPeriodTo) ? `${genPeriodFrom || '...'} a ${genPeriodTo || '...'}` : '';
          const payload = {
            kind: 'PESQUISA_RESPOSTA_GERAL',
            respId,
            linkSlug: linkSlug || cfg.slug,
            requester: String(genRequester || 'Cliente SMM').trim(),
            products: Array.from(genProds),
            period: perStr,
            periodFrom: genPeriodFrom,
            periodTo: genPeriodTo,
            rating,
            prazoOk,
            comment: obs,
            answers,
            respondedAt
          };
          if (typeof global.chamarRpcSupabase === 'function') {
            const rpcR = await global.chamarRpcSupabase('smm_save_public_sheet', { p_room_id: respId, p_state_json: payload });
            if (!rpcR?.ok) {
              toast(`⚠️ Falha ao registrar resposta: ${rpcR?.error || `HTTP ${rpcR?.status || 0}`}`);
              return;
            }
            try {
              const rInb = await global.chamarRpcSupabase('smm_get_public_sheet', { p_room_id: PESQ_INBOX_ROOM });
              const prevItems = Array.isArray(rInb?.data?.items) ? rInb.data.items : [];
              const nextItems = prevItems.filter(x => x && x.respId !== respId);
              nextItems.unshift({
                respId,
                linkSlug: payload.linkSlug,
                requester: payload.requester,
                products: payload.products,
                period: payload.period,
                periodFrom: payload.periodFrom,
                periodTo: payload.periodTo,
                rating: payload.rating,
                prazoOk: payload.prazoOk,
                comment: payload.comment,
                respondedAt
              });
              await global.chamarRpcSupabase('smm_save_public_sheet', {
                p_room_id: PESQ_INBOX_ROOM,
                p_state_json: { kind: 'PESQUISA_INBOX', updatedAt: respondedAt, items: nextItems.slice(0, 500) }
              });
            } catch (_) {}
          }
          try { new BroadcastChannel('smm_pesq_sync_v53').postMessage({ type: 'NEW_RESPONSE', roomId: respId, at: respondedAt }); } catch (_) {}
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
    TRI_LABELS.forEach(t => { map[t] = { tri: t, total: 0, noPrazo: 0, atrasado: 0, somaNotas: 0, qtdNotas: 0, satisfeitos: 0 }; });
    (list || []).forEach(x => {
      const refDt = x.requestDate || x.date || '';
      const mm = Number(String(refDt).slice(5, 7));
      const tri = (typeof global.obterTrimestreMesNumero === 'function')
        ? global.obterTrimestreMesNumero(mm || 1)
        : (mm === 12 || mm <= 2 ? '1º TRI' : mm <= 5 ? '2º TRI' : mm <= 8 ? '3º TRI' : '4º TRI');
      const b = map[tri] || map['1º TRI'];
      b.total++;
      const cls = x.prazoStatus || classificarPrazoAtendimentoV53(refDt, x.sentDate || x.date, slaDias).status;
      if (cls === 'ATRASADO') b.atrasado++;
      else b.noPrazo++;
      const nota = Number(x.avaliacaoCliente);
      if (Number.isFinite(nota) && nota >= 1 && nota <= 5) {
        b.somaNotas += nota;
        b.qtdNotas++;
        if (nota >= 4) b.satisfeitos++;
      }
    });
    return map;
  }

  function abrirPreviaFichaOficialAtendimentoV53(cicloAno = 'ALL', triFiltro = 'ALL') {
    if (typeof global.abrirPreviaFichaIdOficialSMM === 'function') {
      const cur = obterCicloETriAtualSGQV53();
      const anoNum = (cicloAno && cicloAno !== 'ALL' && Number.isFinite(Number(cicloAno))) ? Number(cicloAno) : cur.cicloAtual;
      const parsedTri = triFiltro && triFiltro !== 'ALL' ? Number(String(triFiltro).replace(/\D/g, '')) : 0;
      const triNum = (parsedTri >= 1 && parsedTri <= 4) ? parsedTri : (cur.triAtualNum || 1);
      return global.abrirPreviaFichaIdOficialSMM('IATEND', anoNum, triNum);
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
    const feidCfg = typeof global.obterMetasFeidSMM === 'function' ? global.obterMetasFeidSMM() : { feidRef: 'FEID 12-01/2024', IATEND: 95 };
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Ficha Oficial SGQ — Atendimento ao Cliente</title>
      <style>body{font-family:Calibri,Arial,sans-serif;padding:28px;color:#0f172a;background:#fff;max-width:940px;margin:0 auto;}
      h1{font-size:17px;text-align:center;margin:0 0 4px;} .sub{text-align:center;font-size:12px;color:#475569;margin-bottom:14px;}
      table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px;}
      th,td{border:1px solid #94a3b8;padding:7px 9px;text-align:center;} th{background:#1b365d;color:#fff;} td:first-child{text-align:left;font-weight:700;}
      @media print{button{display:none!important;}}</style></head><body>
      <div style="text-align:right;margin-bottom:8px;"><button onclick="window.print()">🖨️ Imprimir / Salvar PDF</button></div>
      <h1>MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA (CH-12.2)</h1>
      <div class="sub">QUADRO OFICIAL SGQ — ATENDIMENTO AO CLIENTE (PRAZO META: ≤ ${sla} DIAS ÚTEIS • META ${esc(feidCfg.feidRef)}: ≥ ${feidCfg.IATEND}% • CICLO ${esc(cicloAno === 'ALL' ? 'CONSOLIDADO' : cicloAno)})</div>
      <table><thead><tr><th>INDICADOR / MÉTRICA</th>${cols.map(t => `<th>${esc(TRI_FULL_DESC[t] || t)}</th>`).join('')}</tr></thead><tbody>
        <tr><td>Solicitações Recebidas</td>${cols.map(t => `<td>${resumo[t]?.total ?? 0}</td>`).join('')}</tr>
        <tr><td>Atendidas no Prazo (≤ ${sla} d.u.)</td>${cols.map(t => `<td>${resumo[t]?.noPrazo ?? 0}</td>`).join('')}</tr>
        <tr><td>Fora do Prazo (&gt; ${sla} d.u.)</td>${cols.map(t => `<td>${resumo[t]?.atrasado ?? 0}</td>`).join('')}</tr>
        <tr><td>Índice de Atendimento no Prazo (%)</td>${cols.map(t => {
          const b = resumo[t];
          return `<td>${b && b.total ? ((b.noPrazo / b.total) * 100).toFixed(1) + '%' : '—'}</td>`;
        }).join('')}</tr>
        <tr><td>Índice de Satisfação Média (1–5 ★)</td>${cols.map(t => {
          const b = resumo[t];
          return `<td>${b && b.qtdNotas ? (b.somaNotas / b.qtdNotas).toFixed(2) + ' ★ (' + b.qtdNotas + ')' : '—'}</td>`;
        }).join('')}</tr>
        <tr><td>% Satisfeitos (≥ 4 ★)</td>${cols.map(t => {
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
      const ignoreSel = '#smmTaskProgressHud, #smmCompLiveMonitorV50, #smmCompLiveLogV50, #secAvisosKpis, #secMeteoroKpis, #secAvisosResultBody, #secMeteoroResultBody, #secAvisosProgress, #secMeteoroProgress, #clockLocal, #clockZulu, #toastWrap, #chatMessages, #smmGuideTooltip, #scheduledList, #mmContent, #eventsList';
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
    renderizarListaPerguntasBuilderV53
  };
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
