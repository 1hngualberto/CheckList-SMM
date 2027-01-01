/* ============================================================================
   MODULO 17: AGENDA UNIFICADA (GOOGLE AGENDA + ALERTAS), RH / APROVAÇÕES,
   DELEGAÇÃO DE SUPERVISÃO ("OLHO ATENTO") E POSTO/GRAD + PROFISSÃO v46.0
   ============================================================================ */
(function (global) {
  'use strict';

  const SMM_AGENDA_LOCAL_KEY = 'smm_agenda_events_v46';
  const SMM_G_CLIENT_ID_KEY = 'smm_google_cal_client_id_v46';
  const SMM_AGENDA_DISMISSED_KEY = 'smm_agenda_alert_dismissed_v46';
  const SMM_AGENDA_POPUP_FIRED_KEY = 'smm_agenda_popup_fired_v58';
  const SMM_SUP_PASS_HASH_KEY = 'smm_sup_pin_hash_v46';
  const SMM_SUP_DEFAULT_HASH_V46 = '05a0c54fa4265fba29fec2135056f36945499ce1e88096a9c608860ab9e315d3'; // Hash SHA-256 de fallback local

  const SMM_POSTOS_GRAD_V46 = ['MN', 'CB', '3ºSG', '2ºSG', '1ºSG', 'SO', 'GM', '2ºTEN', '1ºTEN', 'CT', 'CC', 'CF', 'CMG', 'CA', 'VA', 'AE'];
  const SMM_PROFISSOES_V46 = ['', 'HN', 'ME', 'FR', 'CN', 'ET', 'EF', 'ES', 'OS', 'IM', 'CA', 'FN', 'RM2'];
  const SMM_POSTOS_OFICIAIS_V49 = new Set(['GM', '2ºTEN', '1ºTEN', 'CT', 'CC', 'CF', 'CMG', 'CA', 'VA', 'AE']);

  let supAdminUnlockedV46 = false;
  let agendaMonitorTimerV46 = null;
  let googleAccessTokenV46 = '';

  const esc = s => (typeof global.escapeHtml === 'function' ? global.escapeHtml(s) : String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

  function getSecDataV46() {
    if (typeof global.getSectionDataV45 === 'function') return global.getSectionDataV45();
    if (typeof sectionData !== 'undefined' && sectionData) return sectionData;
    return global.sectionData || null;
  }

  function getAdestDataV46() {
    if (typeof global.getAdestDataV46 === 'function') return global.getAdestDataV46();
    if (typeof adestData !== 'undefined' && adestData) return adestData;
    return global.adestData || null;
  }

  function getAuthSessV46() {
    if (typeof smmAuthSession !== 'undefined' && smmAuthSession) return smmAuthSession;
    return global.smmAuthSession || null;
  }

  function isSecUnlockedV46() {
    if (typeof sectionUnlocked !== 'undefined') return Boolean(sectionUnlocked);
    return Boolean(global.sectionUnlocked);
  }

  function toastV46(msg, type = 'info') {
    if (typeof global.mostrarToast === 'function') global.mostrarToast(msg, type);
  }

  async function sha256HexV46(str) {
    const raw = String(str || '');
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    return raw;
  }

  /* --------------------------------------------------------------------------
     1. POSTO / GRADUAÇÃO + PROFISSÃO (2 LISTAS SUSPENSAS EDITÁVEIS)
     -------------------------------------------------------------------------- */
  function normalizarSiglaPostoV49(postoRaw) {
    const u = String(postoRaw || '').trim().toUpperCase().replace(/°/g, 'º').replace(/\s+/g, '');
    if (!u) return '';
    if (/^1[ºO]?SG$/.test(u) || u === '1SGT' || u === '1ºSGT') return '1ºSG';
    if (/^2[ºO]?SG$/.test(u) || u === '2SGT' || u === '2ºSGT') return '2ºSG';
    if (/^3[ºO]?SG$/.test(u) || u === '3SGT' || u === '3ºSGT') return '3ºSG';
    if (/^1[ºO]?T(EN)?$/.test(u)) return '1ºTEN';
    if (/^2[ºO]?T(EN)?$/.test(u)) return '2ºTEN';
    const found = SMM_POSTOS_GRAD_V46.find(p => p.toUpperCase() === u);
    return found || u;
  }

  function separarPostoEProfissaoV46(rankStr) {
    const raw = String(rankStr || '').trim();
    if (!raw) return { posto: '2ºSG', profissao: '' };
    const clean = raw.replace(/\s+/g, ' ');
    let posto = '';
    let profissao = '';
    const mDash = clean.match(/^([^\-\s\/]+)\s*[\-\/]\s*([A-Za-z0-9º°]+)$/);
    if (mDash) {
      posto = mDash[1].trim();
      profissao = mDash[2].trim().toUpperCase();
    } else {
      const parts = clean.split(/\s+/);
      posto = parts[0] || '';
      profissao = (parts[1] || '').toUpperCase();
    }
    posto = normalizarSiglaPostoV49(posto);
    return { posto, profissao };
  }

  function combinarPostoEProfissaoV46(posto, profissao) {
    const p = normalizarSiglaPostoV49(posto);
    const pr = String(profissao || '').trim().toUpperCase();
    if (!p) return pr;
    if (!pr || pr === 'NENHUMA' || pr === '-' || pr === '(SEM ESP.)') return p;
    return `${p}-${pr}`;
  }

  function preencherSelectPostoProfV46(postoId, profId, currentRank) {
    const { posto, profissao } = separarPostoEProfissaoV46(currentRank);
    const elP = typeof document !== 'undefined' ? document.getElementById(postoId) : null;
    const elPr = typeof document !== 'undefined' ? document.getElementById(profId) : null;
    if (elP) {
      elP.disabled = false;
      elP.readOnly = false;
      if (elP.tagName === 'SELECT') {
        const existingVals = Array.from(elP.options || []).map(o => String(o.value || ''));
        if (existingVals.length < SMM_POSTOS_GRAD_V46.length) {
          const extras = existingVals.filter(v => v && !SMM_POSTOS_GRAD_V46.includes(normalizarSiglaPostoV49(v)));
          const fullList = [...SMM_POSTOS_GRAD_V46];
          extras.forEach(ev => {
            const nu = normalizarSiglaPostoV49(ev);
            if (nu && !fullList.includes(nu)) fullList.push(nu);
          });
          if (posto && !fullList.includes(posto)) fullList.push(posto);
          elP.innerHTML = fullList.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
        } else if (posto && !Array.from(elP.options || []).some(o => o.value === posto)) {
          const opt = document.createElement('option');
          opt.value = posto;
          opt.textContent = posto;
          elP.appendChild(opt);
        }
        elP.value = posto || '2ºSG';
      } else {
        elP.value = posto || '2ºSG';
      }
    }
    if (elPr) {
      elPr.disabled = false;
      elPr.readOnly = false;
      if (elPr.tagName === 'SELECT') {
        const existingVals = Array.from(elPr.options || []).map(o => String(o.value || ''));
        if (existingVals.length < SMM_PROFISSOES_V46.length) {
          const extras = existingVals.map(v => v.toUpperCase()).filter(v => v && !SMM_PROFISSOES_V46.includes(v));
          const fullPr = [...SMM_PROFISSOES_V46];
          extras.forEach(ev => { if (!fullPr.includes(ev)) fullPr.push(ev); });
          if (profissao && !fullPr.includes(profissao)) fullPr.push(profissao);
          elPr.innerHTML = fullPr.map(pr => `<option value="${esc(pr)}">${pr ? esc(pr) : '(Sem esp.)'}</option>`).join('');
        } else if (profissao && !Array.from(elPr.options || []).some(o => o.value === profissao)) {
          const opt = document.createElement('option');
          opt.value = profissao;
          opt.textContent = profissao;
          elPr.appendChild(opt);
        }
        elPr.value = profissao;
      } else {
        elPr.value = profissao;
      }
    }
  }

  function sugerirCirculoPorPostoV49(posto) {
    const p = normalizarSiglaPostoV49(posto);
    return SMM_POSTOS_OFICIAIS_V49.has(p) ? 'Oficial' : 'Praça';
  }

  function adicionarPostoOuProfPersonalizadoV46(selectId, label) {
    const val = typeof prompt === 'function' ? prompt(`Digite a sigla personalizada para ${label} (ex.: CMG ou TS):`) : '';
    const clean = String(val || '').trim();
    if (!clean) return;
    const el = document.getElementById(selectId);
    if (!el) return;
    const norm = label.toLowerCase().includes('prof') ? clean.toUpperCase() : normalizarSiglaPostoV49(clean);
    if (!Array.from(el.options).some(o => o.value === norm)) {
      const o = document.createElement('option');
      o.value = norm;
      o.textContent = norm;
      el.appendChild(o);
    }
    el.value = norm;
    if (typeof el.onchange === 'function') {
      try { el.onchange(); } catch (_) {}
    }
  }

  function lerPostoProfCombinadoV46(postoId, profId, fallbackRankInputId = '') {
    const elP = typeof document !== 'undefined' ? document.getElementById(postoId) : null;
    const elPr = typeof document !== 'undefined' ? document.getElementById(profId) : null;
    if (elP) return combinarPostoEProfissaoV46(elP.value, elPr ? elPr.value : '');
    if (fallbackRankInputId) {
      return (document.getElementById(fallbackRankInputId)?.value || '').trim();
    }
    return '';
  }

  function montarSelectPostoGradHtmlV46(postoId, profId, currentRank = '', extraAttrs = '') {
    const { posto, profissao } = separarPostoEProfissaoV46(currentRank);
    const pList = SMM_POSTOS_GRAD_V46.includes(posto) || !posto ? SMM_POSTOS_GRAD_V46 : [...SMM_POSTOS_GRAD_V46, posto];
    const prList = SMM_PROFISSOES_V46.includes(profissao) || !profissao ? SMM_PROFISSOES_V46 : [...SMM_PROFISSOES_V46, profissao];
    return `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
        <div style="display:flex;gap:3px;align-items:center;">
          <select id="${esc(postoId)}" ${extraAttrs} style="flex:1;">
            ${pList.map(p => `<option value="${esc(p)}"${p === posto ? ' selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-xs btn-ghost" title="Adicionar Posto/Grad personalizado" onclick="adicionarPostoOuProfPersonalizadoV46('${esc(postoId)}','Posto/Grad')">+</button>
        </div>
        <div style="display:flex;gap:3px;align-items:center;">
          <select id="${esc(profId)}" ${extraAttrs} style="flex:1;">
            ${prList.map(pr => `<option value="${esc(pr)}"${pr === profissao ? ' selected' : ''}>${pr ? esc(pr) : '(Sem esp.)'}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-xs btn-ghost" title="Adicionar Profissão/Especialidade personalizada" onclick="adicionarPostoOuProfPersonalizadoV46('${esc(profId)}','Profissão')">+</button>
        </div>
      </div>`;
  }

  /* --------------------------------------------------------------------------
     2. AGENDA DE COMPROMISSOS UNIFICADA + GOOGLE AGENDA + ALERTAS
     -------------------------------------------------------------------------- */
  function carregarAgendaLocalV46() {
    const sec = getSecDataV46();
    if (sec && Array.isArray(sec.agendaEvents)) return sec.agendaEvents;
    try {
      const raw = localStorage.getItem(SMM_AGENDA_LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return [];
  }

  function salvarAgendaEventosV46(events) {
    const arr = Array.isArray(events) ? events : [];
    const sec = getSecDataV46();
    if (sec) sec.agendaEvents = arr;
    try { localStorage.setItem(SMM_AGENDA_LOCAL_KEY, JSON.stringify(arr)); } catch (_) {}
    if (sec && typeof global.salvarDadosSecaoNuvem === 'function' && isSecUnlockedV46()) {
      global.salvarDadosSecaoNuvem();
    }
    atualizarBadgeAgendaV46();
  }

  function obterHojeLocalIsoV58(refDate = new Date()) {
    const d = (refDate instanceof Date && !isNaN(refDate.getTime())) ? refDate : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function normalizarDataAgendaIsoV58(raw) {
    const s = String(raw ?? '').trim();
    if (!s) return '';
    let y = 0, m = 0, d = 0;
    let mIso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (mIso) {
      y = Number(mIso[1]); m = Number(mIso[2]); d = Number(mIso[3]);
    } else {
      const mBr = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
      if (mBr) {
        d = Number(mBr[1]); m = Number(mBr[2]); y = Number(mBr[3]);
        if (y < 100) y += 2000;
      } else if (/^\d{8}$/.test(s)) {
        d = Number(s.slice(0, 2)); m = Number(s.slice(2, 4)); y = Number(s.slice(4, 8));
      } else {
        return '';
      }
    }
    if (!Number.isInteger(y) || y < 1900 || y > 2150 || m < 1 || m > 12 || d < 1 || d > 31) return '';
    const dt = new Date(y, m - 1, d, 12, 0, 0, 0);
    if (isNaN(dt.getTime()) || dt.getFullYear() !== y || (dt.getMonth() + 1) !== m || dt.getDate() !== d) return '';
    return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function gerarEventosAutomaticosSistemaV46() {
    const out = [];
    const ad = getAdestDataV46();
    const todayIso = obterHojeLocalIsoV58();
    if (ad && Array.isArray(ad.people)) {
      ad.people.filter(p => p.isSectionMember).forEach(p => {
        const prof = p.secProfile || {};
        if (typeof global.calcularStatusIsMilitar === 'function') {
          const isSt = global.calcularStatusIsMilitar(prof);
          if (isSt && isSt.expiryIso && isSt.daysLeft !== null && isSt.daysLeft <= 125) {
            out.push({
              id: `auto_is_${p.id}`,
              title: `Inspeção de Saúde — ${p.rank || ''} ${p.nomeGuerra || ''}`.trim(),
              date: isSt.expiryIso,
              time: '08:30',
              category: 'IS_CARREIRA',
              leadMinutes: 1440,
              source: 'sistema',
              notes: isSt.shortLabel || 'Prazo de Inspeção de Saúde (IS)',
              readonly: true
            });
          }
        }
        (prof.absences || []).forEach((a, idx) => {
          if (a.endDate && a.endDate >= todayIso) {
            out.push({
              id: `auto_abs_${p.id}_${idx}`,
              title: `Fim de ${a.type || 'Afastamento'} — ${p.rank || ''} ${p.nomeGuerra || ''}`.trim(),
              date: a.endDate,
              time: '08:00',
              category: 'AFASTAMENTO',
              leadMinutes: 720,
              source: 'sistema',
              notes: a.notes || '',
              readonly: true
            });
          }
        });
      });
    }
    const sec = getSecDataV46();
    if (sec && Array.isArray(sec.tasks)) {
      sec.tasks.filter(t => t.dueDate && !t.done).forEach(t => {
        out.push({
          id: `auto_task_${t.id}`,
          title: `Tarefa da Seção: ${t.title || ''}`,
          date: String(t.dueDate).slice(0, 10),
          time: t.dueTime || '09:00',
          category: 'SECAO',
          leadMinutes: 60,
          source: 'sistema',
          notes: t.desc || '',
          readonly: true
        });
      });
    }
    return out;
  }

  function listarCompromissosUnificadosV46() {
    const manual = carregarAgendaLocalV46();
    const autos = gerarEventosAutomaticosSistemaV46();
    return [...manual, ...autos].sort((a, b) => {
      const da = `${a.date || '9999-99-99'} ${a.time || '23:59'}`;
      const db = `${b.date || '9999-99-99'} ${b.time || '23:59'}`;
      return da.localeCompare(db);
    });
  }

  function parsearIcsV46(icsText) {
    const unfolded = String(icsText || '').replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
    const blocks = unfolded.split(/BEGIN:VEVENT/i).slice(1);
    const events = [];
    blocks.forEach((blk, idx) => {
      const endIdx = blk.search(/END:VEVENT/i);
      const body = endIdx >= 0 ? blk.slice(0, endIdx) : blk;
      const getField = name => {
        const m = body.match(new RegExp(`^${name}(?:;[^:]*)?:(.*)$`, 'im'));
        return m ? m[1].trim().replace(/\\n/g, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';') : '';
      };
      const summary = getField('SUMMARY');
      const dtStartRaw = getField('DTSTART');
      const desc = getField('DESCRIPTION');
      const uid = getField('UID');
      if (!summary || !dtStartRaw) return;

      let isoDate = '';
      let hhmm = '09:00';
      const mIso = dtStartRaw.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/);
      if (mIso) {
        if (mIso[7] === 'Z' && mIso[4]) {
          const dUtc = new Date(Date.UTC(Number(mIso[1]), Number(mIso[2]) - 1, Number(mIso[3]), Number(mIso[4]), Number(mIso[5] || '0')));
          isoDate = `${dUtc.getFullYear()}-${String(dUtc.getMonth() + 1).padStart(2, '0')}-${String(dUtc.getDate()).padStart(2, '0')}`;
          hhmm = `${String(dUtc.getHours()).padStart(2, '0')}:${String(dUtc.getMinutes()).padStart(2, '0')}`;
        } else {
          isoDate = `${mIso[1]}-${mIso[2]}-${mIso[3]}`;
          if (mIso[4]) hhmm = `${mIso[4]}:${mIso[5] || '00'}`;
        }
      }
      if (!isoDate) return;
      events.push({
        id: 'ics_' + (uid || `${isoDate}_${idx}_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_'),
        title: summary,
        date: isoDate,
        time: hhmm,
        category: 'GOOGLE',
        leadMinutes: 30,
        source: 'google_ics',
        notes: desc || 'Importado de arquivo .ICS / Google Agenda'
      });
    });
    return events;
  }

  function gerarIcsEventoV46(ev) {
    const dtClean = String(ev.date || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
    const tmClean = String(ev.time || '09:00').replace(/:/g, '') + '00';
    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//SMM CH-12.2//Agenda Operacional//PT-BR',
      'BEGIN:VEVENT',
      `UID:${ev.id || Date.now()}@smm-ch122.local`,
      `DTSTART:${dtClean}T${tmClean}`,
      `SUMMARY:${String(ev.title || 'Compromisso SMM').replace(/\n/g, ' ')}`,
      `DESCRIPTION:${String(ev.notes || '').replace(/\n/g, '\\n')}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
  }

  function importarArquivoIcsAgendaV46(inputEl) {
    const file = inputEl?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parsearIcsV46(reader.result);
      if (!parsed.length) {
        toastV46('⚠️ Nenhum evento VEVENT encontrado neste arquivo .ics.', 'warn');
        return;
      }
      const cur = carregarAgendaLocalV46();
      const map = new Map(cur.map(x => [x.id, x]));
      parsed.forEach(ev => map.set(ev.id, ev));
      salvarAgendaEventosV46(Array.from(map.values()));
      renderizarAgendaV46();
      toastV46(`📅 ${parsed.length} compromisso(s) importado(s) para a Agenda!`, 'success');
      if (inputEl) inputEl.value = '';
    };
    reader.readAsText(file, 'utf-8');
  }

  function baixarCompromissoIcsV46(id) {
    const ev = listarCompromissosUnificadosV46().find(x => x.id === id);
    if (!ev) return;
    const ics = gerarIcsEventoV46(ev);
    if (typeof global.baixarArquivo === 'function') {
      global.baixarArquivo(`Compromisso_${ev.date || 'SMM'}.ics`, ics, 'text/calendar;charset=utf-8');
    }
  }

  function abrirNoGoogleAgendaV46(id) {
    const ev = listarCompromissosUnificadosV46().find(x => x.id === id);
    if (!ev) return;
    const dtClean = String(ev.date || '').replace(/-/g, '');
    const tmClean = String(ev.time || '09:00').replace(/:/g, '') + '00';
    const [hh, mm] = String(ev.time || '09:00').split(':').map(Number);
    const endH = String(Math.min(23, (hh || 9) + 1)).padStart(2, '0');
    const endM = String(mm || 0).padStart(2, '0');
    const datesParam = dtClean ? `${dtClean}T${tmClean}/${dtClean}T${endH}${endM}00` : '';
    const u = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(ev.title || '')}&dates=${encodeURIComponent(datesParam)}&details=${encodeURIComponent(ev.notes || '')}`;
    if (typeof window !== 'undefined') window.open(u, '_blank', 'noopener,noreferrer');
  }

  function salvarGoogleClientIdV46(val) {
    const clean = String(val || '').trim();
    try { localStorage.setItem(SMM_G_CLIENT_ID_KEY, clean); } catch (_) {}
    const sec = getSecDataV46();
    if (sec) sec.googleClientId = clean;
    toastV46('🔑 Google Client ID salvo no navegador.', 'success');
  }

  async function puxarEventosGoogleAgendaComTokenV46(token) {
    const nowIso = new Date().toISOString();
    const futIso = new Date(Date.now() + 30 * 86400000).toISOString();
    const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(nowIso)}&timeMax=${encodeURIComponent(futIso)}&maxResults=40`;
    const doFetch = typeof global.smmFetchComTimeoutIntegral === 'function'
      ? (u, o) => global.smmFetchComTimeoutIntegral(u, o, 12000)
      : (u, o) => fetch(u, o);
    const r = await doFetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = await r.json();
    const items = Array.isArray(data.items) ? data.items : [];
    const cur = carregarAgendaLocalV46().filter(x => x.source !== 'google_oauth');
    items.forEach(it => {
      const start = it.start?.dateTime || it.start?.date || '';
      const isoDate = start.slice(0, 10);
      const hhmm = start.length > 10 ? start.slice(11, 16) : '08:00';
      if (!isoDate) return;
      cur.push({
        id: `gcal_${it.id}`,
        title: it.summary || '(Sem título no Google Agenda)',
        date: isoDate,
        time: hhmm,
        category: 'GOOGLE',
        leadMinutes: 30,
        source: 'google_oauth',
        notes: it.description || 'Sincronizado ao vivo do Google Agenda'
      });
    });
    salvarAgendaEventosV46(cur);
    renderizarAgendaV46();
    toastV46(`📅 ${items.length} evento(s) sincronizado(s) do Google Agenda!`, 'success');
  }

  function conectarGoogleAgendaOAuthV46() {
    const inpId = document.getElementById('smmAgendaGClientId')?.value?.trim();
    if (inpId) salvarGoogleClientIdV46(inpId);
    const clientId = inpId || localStorage.getItem(SMM_G_CLIENT_ID_KEY) || getSecDataV46()?.googleClientId || '';
    if (!clientId) {
      toastV46('ℹ️ Informe seu Google OAuth Client ID (ou use "Importar .ICS" logo abaixo — funciona sem OAuth).', 'warn');
      return;
    }
    if (googleAccessTokenV46) {
      puxarEventosGoogleAgendaComTokenV46(googleAccessTokenV46).catch(err => toastV46('⚠️ Erro Google Agenda: ' + err.message, 'warn'));
      return;
    }
    const loadGsi = () => new Promise((resolve, reject) => {
      if (global.google?.accounts?.oauth2) return resolve();
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error('Falha ao carregar Google Identity Services'));
      document.head.appendChild(s);
    });
    loadGsi().then(() => {
      const tokenClient = global.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'https://www.googleapis.com/auth/calendar.readonly',
        callback: async resp => {
          if (resp?.access_token) {
            googleAccessTokenV46 = resp.access_token;
            try { await puxarEventosGoogleAgendaComTokenV46(googleAccessTokenV46); }
            catch (e) { toastV46('⚠️ Falha ao buscar Google Agenda: ' + e.message, 'warn'); }
          }
        }
      });
      tokenClient.requestAccessToken();
    }).catch(e => toastV46('⚠️ ' + e.message, 'warn'));
  }

  function salvarCompromissoAgendaV46() {
    const titleEl = document.getElementById('agEvTitle') || document.getElementById('smmAgendaTitle');
    const dateEl = document.getElementById('agEvDate') || document.getElementById('smmAgendaDate');
    const timeEl = document.getElementById('agEvTime') || document.getElementById('smmAgendaTime');
    const notesEl = document.getElementById('agEvNotes') || document.getElementById('smmAgendaNotes');

    const title = String(titleEl?.value || '').trim();
    const rawDate = String(dateEl?.value || '').trim();
    const date = normalizarDataAgendaIsoV58(rawDate);
    let time = String(timeEl?.value || '09:00').trim();
    if (typeof global.formatarValorHorarioAutoSMM === 'function') {
      const fmtT = global.formatarValorHorarioAutoSMM(time, { isDeleting: true });
      if (/^\d{2}:\d{2}$/.test(fmtT)) time = fmtT;
    }
    if (!/^\d{2}:\d{2}$/.test(time)) time = '09:00';
    const category = document.getElementById('agEvCat')?.value || 'PESSOAL';
    const leadMinutes = Number(document.getElementById('agEvLead')?.value || 15);
    const notes = String(notesEl?.value || '').trim();
    if (!title) {
      toastV46('⚠️ Informe o título do compromisso.', 'warn');
      try { titleEl?.focus(); } catch (_) {}
      return;
    }
    if (!date) {
      toastV46(dateEl?.validity?.badInput
        ? '⚠️ Complete a data inteira (dia, mês e ano) antes de salvar.'
        : '⚠️ Informe uma data válida para o compromisso.', 'warn');
      try { dateEl?.focus(); } catch (_) {}
      return;
    }
    const arr = carregarAgendaLocalV46();
    arr.push({
      id: 'ag_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      title,
      date,
      time,
      category,
      leadMinutes,
      source: 'manual',
      notes
    });
    salvarAgendaEventosV46(arr);
    if (titleEl) titleEl.value = '';
    if (notesEl) notesEl.value = '';
    renderizarAgendaV46();
    toastV46('✅ Compromisso salvo na Agenda com alerta ativado!', 'success');
  }

  function excluirCompromissoAgendaV46(id) {
    const arr = carregarAgendaLocalV46().filter(x => x.id !== id);
    salvarAgendaEventosV46(arr);
    renderizarAgendaV46();
    toastV46('🗑️ Compromisso removido.', 'info');
  }

  function obterCompromissosEmAlertaV46(now = new Date()) {
    let dismissed = {};
    try { dismissed = JSON.parse(localStorage.getItem(SMM_AGENDA_DISMISSED_KEY) || '{}') || {}; } catch (_) {}
    const nowMs = now.getTime();
    const list = listarCompromissosUnificadosV46();
    return list.filter(ev => {
      if (!ev.date) return false;
      const disUntil = Number(dismissed[ev.id] || 0);
      if (disUntil === -1 || (disUntil > 0 && nowMs < disUntil)) return false;
      const [y, m, d] = ev.date.split('-').map(Number);
      const [hh, mm] = String(ev.time || '09:00').split(':').map(Number);
      const evMs = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0).getTime();
      const rawLead = (ev.leadMinutes === undefined || ev.leadMinutes === null || ev.leadMinutes === '') ? 15 : Number(ev.leadMinutes);
      const leadMin = Number.isFinite(rawLead) ? Math.max(0, rawLead) : 15;
      const leadMs = leadMin === 0 ? 60000 : leadMin * 60000;
      const diff = evMs - nowMs;
      return diff <= leadMs && diff >= -3600000; // até 1h após início ou dentro da antecedência (inclui 0 min = hora exata)
    });
  }

  function obterCompromissoAgendaPorIdV46(id) {
    if (!id) return null;
    return listarCompromissosUnificadosV46().find(x => x.id === id) || null;
  }

  function dispensarAlertaAgendaV46(id, snoozeMin = 0) {
    let dismissed = {};
    try { dismissed = JSON.parse(localStorage.getItem(SMM_AGENDA_DISMISSED_KEY) || '{}') || {}; } catch (_) {}
    dismissed[id] = snoozeMin > 0 ? (Date.now() + snoozeMin * 60000) : -1;
    try { localStorage.setItem(SMM_AGENDA_DISMISSED_KEY, JSON.stringify(dismissed)); } catch (_) {}
    if (snoozeMin > 0) {
      let fired = {};
      try { fired = JSON.parse(localStorage.getItem(SMM_AGENDA_POPUP_FIRED_KEY) || '{}') || {}; } catch (_) {}
      delete fired[id];
      try { localStorage.setItem(SMM_AGENDA_POPUP_FIRED_KEY, JSON.stringify(fired)); } catch (_) {}
    }
    const bar = document.getElementById('secAgendaAlertBannerV47');
    if (bar) bar.style.display = 'none';
    atualizarBadgeAgendaV46();
  }

  function atualizarBadgeAgendaV46() {
    const due = obterCompromissosEmAlertaV46(new Date());
    if (due.length && typeof global.enfileirarAlerta === 'function') {
      let fired = {};
      try { fired = JSON.parse(localStorage.getItem(SMM_AGENDA_POPUP_FIRED_KEY) || '{}') || {}; } catch (_) {}
      let firedChanged = false;
      due.forEach(ev => {
        const fireSig = `${ev.date}|${ev.time || ''}`;
        if (fired[ev.id] !== fireSig) {
          fired[ev.id] = fireSig;
          firedChanged = true;
          global.enfileirarAlerta(`__AGENDA__:${ev.id}`);
        }
      });
      if (firedChanged) {
        try { localStorage.setItem(SMM_AGENDA_POPUP_FIRED_KEY, JSON.stringify(fired)); } catch (_) {}
      }
    }
    const todayIso = obterHojeLocalIsoV58();
    const allToday = listarCompromissosUnificadosV46().filter(x => x.date === todayIso);
    const bSec = document.getElementById('secAgendaBadgeV47');
    if (bSec) {
      const cnt = due.length || allToday.length;
      bSec.style.display = cnt > 0 ? 'inline-flex' : 'none';
      bSec.textContent = String(cnt);
      bSec.className = due.length > 0 ? 'badge badge-danger' : 'badge badge-info';
    }
    const bar = document.getElementById('secAgendaAlertBannerV47');
    if (bar) {
      if (due.length) {
        const top = due[0];
        bar.style.display = 'flex';
        bar.innerHTML = `
          <div><strong>📅 Alerta de Compromisso (Seção):</strong> ${esc(top.title)} <span class="badge badge-warn">${esc(top.date)} ${esc(top.time || '')}</span></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-info" onclick="abrirModalAgendaV46()">Ver Agenda</button>
            <button type="button" class="btn btn-xs btn-ghost" onclick="dispensarAlertaAgendaV46('${esc(top.id)}', 0)">Dispensar</button>
          </div>`;
      } else {
        bar.style.display = 'none';
      }
    }
  }

  function renderizarAgendaV46() {
    const body = document.getElementById('smmAgendaModalBody');
    if (!body) return;
    const all = listarCompromissosUnificadosV46();
    const gId = localStorage.getItem(SMM_G_CLIENT_ID_KEY) || getSecDataV46()?.googleClientId || '';
    const todayIso = obterHojeLocalIsoV58();

    body.innerHTML = `
      <div style="display:grid;grid-template-columns:1.4fr 1fr;gap:10px;align-items:start;">
        <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
          <strong style="color:var(--accent);font-size:0.84rem;">➕ Novo Compromisso / Tarefa com Alerta</strong>
          <div style="display:grid;grid-template-columns:2fr 1fr 110px;gap:6px;">
            <div class="field"><label>Título *</label><input id="agEvTitle" type="text" placeholder="Ex.: Reunião CH-12, Enviar mapa, Inspeção..." /></div>
            <div class="field"><label>Data *</label><input id="agEvDate" type="date" value="${todayIso}" /></div>
            <div class="field"><label>Hora</label><input id="agEvTime" class="mono" type="text" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="09:00" placeholder="09:00" /></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1.6fr auto;gap:6px;align-items:end;">
            <div class="field"><label>Categoria</label><select id="agEvCat"><option value="PESSOAL">Pessoal / Serviço</option><option value="SECAO">Seção CH-12.2</option><option value="CARREIRA">Carreira / IS</option><option value="REUNIAO">Reunião</option></select></div>
            <div class="field"><label>Avisar antes</label><select id="agEvLead"><option value="0">Na hora exata (0 min)</option><option value="15" selected>15 min antes</option><option value="30">30 min antes</option><option value="60">1 hora antes</option><option value="1440">1 dia antes</option></select></div>
            <div class="field"><label>Observação (opc.)</label><input id="agEvNotes" type="text" placeholder="Detalhes..." /></div>
            <button type="button" class="btn btn-sm btn-success" onclick="salvarCompromissoAgendaV46()">Salvar</button>
          </div>
        </div>
        <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
          <strong style="color:#7dd3fc;font-size:0.84rem;">🔄 Sincronizar com Google Agenda</strong>
          <div style="display:flex;gap:5px;align-items:center;">
            <input id="smmAgendaGClientId" class="inline-input mono" style="flex:1;font-size:0.72rem;" type="text" value="${esc(gId)}" placeholder="Google OAuth Client ID (opcional)" onchange="salvarGoogleClientIdV46(this.value)" />
            <button type="button" class="btn btn-xs btn-primary" onclick="conectarGoogleAgendaOAuthV46()">Conectar Google</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-xs btn-info" onclick="document.getElementById('smmAgendaIcsInput').click()">📥 Importar Arquivo .ICS (Google/Celular)</button>
            <input id="smmAgendaIcsInput" type="file" accept=".ics" style="display:none;" onchange="importarArquivoIcsAgendaV46(this)" />
          </div>
          <small style="color:var(--text-muted);font-size:0.70rem;">Você pode conectar via OAuth (com Client ID) ou importar eventos exportados do Google Agenda (.ics) direto nesta tela.</small>
        </div>
      </div>
      <div style="max-height:46vh;overflow:auto;border:1px solid var(--border);border-radius:8px;margin-top:8px;">
        <table class="sec-table">
          <thead><tr><th>Data / Hora</th><th>Compromisso</th><th>Origem</th><th>Alerta</th><th>Ações</th></tr></thead>
          <tbody>
            ${all.length ? all.map(ev => `<tr>
              <td class="mono" style="white-space:nowrap;"><b>${esc(ev.date)}</b><br/><small>${esc(ev.time || '—')}</small></td>
              <td><strong>${esc(ev.title)}</strong>${ev.notes ? `<div style="font-size:0.71rem;color:var(--text-muted);">${esc(ev.notes)}</div>` : ''}</td>
              <td><span class="badge ${ev.source === 'sistema' ? 'badge-warn' : ev.source?.startsWith('google') ? 'badge-info' : 'badge-success'}">${ev.source === 'sistema' ? 'Sistema (Auto)' : ev.source?.startsWith('google') ? 'Google Agenda' : 'Manual'}</span></td>
              <td class="mono" style="font-size:0.72rem;">${ev.leadMinutes === 0 ? 'Na hora exata' : (ev.leadMinutes ? `${ev.leadMinutes}m antes` : '—')}</td>
              <td style="white-space:nowrap;">
                <button type="button" class="btn btn-xs" onclick="abrirNoGoogleAgendaV46('${esc(ev.id)}')" title="Adicionar ao Google Agenda">G+</button>
                <button type="button" class="btn btn-xs" onclick="baixarCompromissoIcsV46('${esc(ev.id)}')" title="Baixar .ICS">.ics</button>
                ${!ev.readonly ? `<button type="button" class="btn btn-xs btn-danger" onclick="excluirCompromissoAgendaV46('${esc(ev.id)}')">✕</button>` : ''}
              </td>
            </tr>`).join('') : `<tr><td colspan="5"><div class="empty-state" style="padding:18px;">Nenhum compromisso cadastrado ainda.</div></td></tr>`}
          </tbody>
        </table>
      </div>`;
  }

  function abrirModalAgendaV46() {
    renderizarAgendaV46();
    document.getElementById('smmAgendaModal')?.classList.add('open');
  }

  function iniciarMonitorAgendaAlertasV46() {
    atualizarBadgeAgendaV46();
    if (agendaMonitorTimerV46) clearInterval(agendaMonitorTimerV46);
    agendaMonitorTimerV46 = setInterval(atualizarBadgeAgendaV46, 30000);
  }

  /* --------------------------------------------------------------------------
     3. SUPERVISOR TITULAR, DELEGAÇÃO ("OLHO ATENTO"), APROVAÇÕES RH E ALERTAS
     -------------------------------------------------------------------------- */
  function garantirDelegacaoConfigV46() {
    const ad = getAdestDataV46();
    if (!ad) return { titularId: '', delegates: [], passHash: SMM_SUP_DEFAULT_HASH_V46 };
    if (!ad.supervisorDelegation || typeof ad.supervisorDelegation !== 'object') {
      ad.supervisorDelegation = { titularId: '', delegates: [], passHash: SMM_SUP_DEFAULT_HASH_V46 };
    }
    if (!Array.isArray(ad.supervisorDelegation.delegates)) ad.supervisorDelegation.delegates = [];
    if (!Array.isArray(ad.pendingApprovals)) ad.pendingApprovals = [];
    return ad.supervisorDelegation;
  }

  function obterSupervisorTitularAutomaticoV46() {
    const ad = getAdestDataV46();
    if (!ad || !Array.isArray(ad.people)) return null;
    const ordered = typeof global.obterPessoasOrdenadasAdest === 'function'
      ? global.obterPessoasOrdenadasAdest()
      : [...ad.people];
    const secPracas = ordered.filter(p => p.isSectionMember && String(p.circle || '').toLowerCase().includes('pra'));
    if (secPracas.length) return secPracas[0];
    return ordered.find(p => String(p.circle || '').toLowerCase().includes('pra')) || null;
  }

  function usuarioAtualPodeAprovarComoSupervisorV46() {
    const sess = getAuthSessV46();
    if (sess?.isSupervisor === true || String(sess?.role || '').toLowerCase() === 'supervisor') return true;
    const cfg = garantirDelegacaoConfigV46();
    const myEmail = String(sess?.email || '').trim().toLowerCase();
    const myName = String(sess?.fullName || '').trim().toUpperCase();
    const titular = obterSupervisorTitularAutomaticoV46();
    if (titular) {
      const te = String(titular.secProfile?.emailZimbra || titular.secProfile?.emailPessoal || '').trim().toLowerCase();
      const tn = String(titular.nomeGuerra || '').trim().toUpperCase();
      if ((myEmail && te && myEmail === te) || (myName && tn && myName.includes(tn))) return true;
    }
    return cfg.delegates.some(d => {
      if (!d || d.active === false) return false;
      const de = String(d.email || '').trim().toLowerCase();
      const dn = String(d.name || '').trim().toUpperCase();
      return (myEmail && de && myEmail === de) || (myName && dn && myName.includes(dn));
    });
  }

  async function validarSenhaSupervisorV46(passOverride = null) {
    const pass = (passOverride !== null && passOverride !== undefined
      ? String(passOverride)
      : (document.getElementById('smmSupPassInput')?.value || '')
    ).trim();
    const errEl = document.getElementById('smmSupErr');
    if (!pass) {
      if (errEl) errEl.textContent = 'Informe a senha exclusiva de Supervisor.';
      return false;
    }
    const cfg = garantirDelegacaoConfigV46();
    const targetHash = (localStorage.getItem(SMM_SUP_PASS_HASH_KEY) || cfg.passHash || SMM_SUP_DEFAULT_HASH_V46).toLowerCase();
    const hex = (await sha256HexV46(pass)).toLowerCase();
    const viaMaster = (hex !== targetHash && typeof global.validarSenhaMestreV57 === 'function')
      ? await global.validarSenhaMestreV57(pass).catch(() => false)
      : false;
    if (hex !== targetHash && !viaMaster) {
      if (errEl) errEl.textContent = 'Senha de Supervisor incorreta.';
      return false;
    }
    supAdminUnlockedV46 = true;
    renderizarModalDelegacaoSupervisorV46();
    toastV46(viaMaster ? '🔐 Gestão de delegação liberada via Chave Mestre.' : '🔓 Acesso à gestão de delegação de Supervisor liberado.', 'success');
    return true;
  }

  async function alterarSenhaSupervisorV46() {
    if (!supAdminUnlockedV46) return;
    const p1 = (document.getElementById('smmSupNewPass')?.value || '').trim();
    const p2 = (document.getElementById('smmSupConfirmPass')?.value || '').trim();
    const errEl = document.getElementById('smmSupErr');
    if (p1.length < 4 || p1 !== p2) {
      if (errEl) errEl.textContent = 'A nova senha precisa ter ao menos 4 dígitos e coincidir com a confirmação.';
      return;
    }
    const hex = await sha256HexV46(p1);
    const cfg = garantirDelegacaoConfigV46();
    cfg.passHash = hex;
    try { localStorage.setItem(SMM_SUP_PASS_HASH_KEY, hex); } catch (_) {}
    if (typeof global.salvarAdestNuvem === 'function') await global.salvarAdestNuvem();
    toastV46('🔑 Senha exclusiva de Supervisor atualizada!', 'success');
  }

  global.ativarDelegacaoSupPorMestreV57 = () => {
    supAdminUnlockedV46 = true;
    return true;
  };
  global.bloquearDelegacaoSupV57 = () => {
    supAdminUnlockedV46 = false;
    return true;
  };
  global.estaSupDelegacaoDesbloqueadoV57 = () => Boolean(supAdminUnlockedV46);
  global.definirHashSupDiretoV57 = async (hex) => {
    const cleanHex = String(hex || '').trim().toLowerCase();
    if (!cleanHex) return false;
    const cfg = garantirDelegacaoConfigV46();
    cfg.passHash = cleanHex;
    try { localStorage.setItem(SMM_SUP_PASS_HASH_KEY, cleanHex); } catch (_) {}
    if (typeof global.salvarAdestNuvem === 'function') await global.salvarAdestNuvem();
    return true;
  };

  async function salvarDelegacaoSupervisorV46(action, idx = -1) {
    if (!supAdminUnlockedV46) {
      toastV46('🔒 Desbloqueie a Senha de Supervisor acima para delegar.', 'warn');
      return;
    }
    const cfg = garantirDelegacaoConfigV46();
    if (action === 'add') {
      const name = (document.getElementById('smmSupDelName')?.value || '').trim().toUpperCase();
      const email = (document.getElementById('smmSupDelEmail')?.value || '').trim().toLowerCase();
      const role = document.getElementById('smmSupDelRole')?.value || 'OLHO_ATENTO';
      if (!name && !email) { toastV46('Informe nome ou e-mail do delegado.', 'warn'); return; }
      cfg.delegates.push({ id: 'del_' + Date.now(), name, email, role, active: true, addedAt: new Date().toISOString() });
    } else if (action === 'remove' && idx >= 0) {
      cfg.delegates.splice(idx, 1);
    } else if (action === 'toggle' && idx >= 0 && cfg.delegates[idx]) {
      cfg.delegates[idx].active = !cfg.delegates[idx].active;
    }
    if (typeof global.salvarAdestNuvem === 'function') await global.salvarAdestNuvem();
    renderizarModalDelegacaoSupervisorV46();
    renderizarBannerAprovacoesSupervisorV46();
  }

  function renderizarModalDelegacaoSupervisorV46() {
    const body = document.getElementById('smmSupDelegationBody');
    if (!body) return;
    const titular = obterSupervisorTitularAutomaticoV46();
    const cfg = garantirDelegacaoConfigV46();
    const titularLbl = titular ? `${titular.rank || ''} ${titular.nomeGuerra || ''}`.trim() : 'Cadastre as Praças em ordem hierárquica';

    body.innerHTML = `
      <div class="gov-card" style="background:rgba(16,185,129,0.10);border-color:rgba(16,185,129,0.45);">
        <div style="font-size:0.74rem;color:#6ee7b7;font-weight:700;">Supervisor Titular Automático (Praça mais antiga da Seção)</div>
        <strong style="font-size:0.96rem;color:#fff;">🎖️ ${esc(titularLbl)}</strong>
      </div>
      <div id="smmSupErr" style="color:#f87171;font-size:0.76rem;font-weight:700;"></div>
      ${!supAdminUnlockedV46 ? `
        <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:0.80rem;">Digite a <b>Senha Exclusiva de Supervisor</b> para passar a função (férias) ou adicionar um co-supervisor ("Olho Atento"):</div>
          <div style="display:flex;gap:6px;">
            <input id="smmSupPassInput" class="inline-input" style="flex:1;" type="password" placeholder="Senha exclusiva de Supervisor..." onkeydown="if(event.key==='Enter')validarSenhaSupervisorV46()" />
            <button type="button" class="btn btn-sm btn-primary" onclick="validarSenhaSupervisorV46()">🔓 Desbloquear</button>
          </div>
        </div>
      ` : `
        <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
          <strong style="color:var(--accent);font-size:0.82rem;">👥 Delegar Supervisão / Adicionar "Olho Atento"</strong>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:6px;align-items:end;">
            <div class="field"><label>Militar</label><input id="smmSupDelName" data-uppercase="1" type="text" placeholder="EX.: 1ºSG SILVA" /></div>
            <div class="field"><label>E-mail do Login</label><input id="smmSupDelEmail" type="email" placeholder="email@dominio.com" /></div>
            <div class="field"><label>Papel</label><select id="smmSupDelRole"><option value="OLHO_ATENTO">Olho Atento (Co-Supervisor)</option><option value="SUBSTITUTO_FERIAS">Substituto (Férias/Delegado)</option></select></div>
            <button type="button" class="btn btn-sm btn-success" onclick="salvarDelegacaoSupervisorV46('add')">+ Delegar</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px;margin-top:4px;">
            ${cfg.delegates.length ? cfg.delegates.map((d, i) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;border-radius:6px;background:var(--bg-subtle);border:1px solid var(--border);font-size:0.78rem;">
                <div><strong>${esc(d.name || d.email)}</strong> <small style="color:var(--text-muted);">${esc(d.email || '')}</small> <span class="badge ${d.role === 'SUBSTITUTO_FERIAS' ? 'badge-warn' : 'badge-info'}">${d.role === 'SUBSTITUTO_FERIAS' ? 'Substituto' : 'Olho Atento'}</span></div>
                <div style="display:flex;gap:5px;">
                  <button type="button" class="btn btn-xs ${d.active !== false ? 'btn-success' : 'btn-ghost'}" onclick="salvarDelegacaoSupervisorV46('toggle', ${i})">${d.active !== false ? 'Ativo' : 'Pausado'}</button>
                  <button type="button" class="btn btn-xs btn-danger" onclick="salvarDelegacaoSupervisorV46('remove', ${i})">Remover</button>
                </div>
              </div>
            `).join('') : `<div style="font-size:0.75rem;color:var(--text-muted);">Nenhum delegado ou Olho Atento configurado ainda. Contas marcadas como Supervisor no login já recebem os alertas automaticamente.</div>`}
          </div>
        </div>
        <div class="gov-card" style="display:flex;gap:6px;align-items:end;flex-wrap:wrap;">
          <div class="field" style="flex:1;"><label>Alterar Senha Exclusiva de Supervisor</label><input id="smmSupNewPass" type="password" placeholder="Nova senha..." /></div>
          <div class="field" style="flex:1;"><label>Confirmar</label><input id="smmSupConfirmPass" type="password" placeholder="Repetir senha..." /></div>
          <button type="button" class="btn btn-sm btn-info" onclick="alterarSenhaSupervisorV46()">🔑 Salvar Senha</button>
        </div>
      `}`;
  }

  function abrirModalDelegacaoSupervisorV46() {
    renderizarModalDelegacaoSupervisorV46();
    document.getElementById('smmSupDelegationModal')?.classList.add('open');
  }

  function registrarSolicitacaoRhV46(payload) {
    const ad = getAdestDataV46();
    if (!ad) return null;
    garantirDelegacaoConfigV46();
    const myEmail = String(getAuthSessV46()?.email || '').trim().toLowerCase();
    const req = {
      id: 'req_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      kind: payload.kind || 'SOLICITACAO_RH', // 'CADASTRO_FICHA' | 'SOLICITACAO_RH'
      subType: payload.subType || 'Solicitação',
      personId: payload.personId || '',
      personName: String(payload.personName || '').toUpperCase(),
      startDate: payload.startDate || '',
      endDate: payload.endDate || '',
      notes: payload.notes || '',
      attachmentName: payload.attachmentName || '',
      attachmentDataUrl: payload.attachmentDataUrl || '',
      profilePatch: payload.profilePatch || null,
      createdByEmail: String(payload.createdByEmail || myEmail || '').toLowerCase(),
      createdOrigin: payload.createdOrigin || 'pc',
      status: 'PENDENTE',
      createdAt: new Date().toISOString()
    };
    ad.pendingApprovals.unshift(req);
    if (typeof global.salvarAdestNuvem === 'function') global.salvarAdestNuvem();
    renderizarBannerAprovacoesSupervisorV46();
    return req;
  }

  async function aprovarPendenciaSupervisorV46(reqId) {
    if (!usuarioAtualPodeAprovarComoSupervisorV46()) {
      toastV46('🔒 Apenas contas Supervisor ou Olho Atento autorizado podem aprovar.', 'warn');
      return false;
    }
    const ad = getAdestDataV46();
    if (!ad || !Array.isArray(ad.pendingApprovals)) return false;
    const req = ad.pendingApprovals.find(x => x.id === reqId);
    if (!req) return false;
    const p = (ad.people || []).find(x => x.id === req.personId);
    if (p) {
      if (typeof global.garantirPerfilSecaoMilitar === 'function') global.garantirPerfilSecaoMilitar(p);
      if (!p.secProfile) p.secProfile = {};
      if (req.kind === 'CADASTRO_FICHA') {
        p.status = p.status === 'AGUARDANDO_CADASTRO' ? 'ADESTRAMENTO' : (p.status || 'HABILITADO');
        if (req.profilePatch && typeof req.profilePatch === 'object') {
          Object.assign(p.secProfile, req.profilePatch);
        }
        p.secProfile.profileStatus = 'APROVADA';
      } else {
        if (!Array.isArray(p.secProfile.absences)) p.secProfile.absences = [];
        p.secProfile.absences.unshift({
          id: 'abs_rh_' + Date.now(),
          type: req.subType || 'Dispensa / Férias',
          startDate: req.startDate || new Date().toISOString().slice(0, 10),
          endDate: req.endDate || req.startDate || new Date().toISOString().slice(0, 10),
          notes: req.notes || '',
          docName: req.attachmentName || '',
          docDataUrl: req.attachmentDataUrl || '',
          approvedBy: getAuthSessV46()?.fullName || getAuthSessV46()?.email || 'Supervisor',
          approvedAt: new Date().toISOString()
        });
      }
      p.updatedAt = new Date().toISOString();
    }
    req.status = 'APROVADA';
    req.resolvedAt = new Date().toISOString();
    req.resolvedBy = getAuthSessV46()?.fullName || getAuthSessV46()?.email || 'Supervisor';
    if (typeof global.salvarAdestNuvem === 'function') await global.salvarAdestNuvem();
    renderizarBannerAprovacoesSupervisorV46();
    renderizarModalAprovacoesSupervisorV46();
    if (typeof global.renderizarPainelSecaoCH122 === 'function') global.renderizarPainelSecaoCH122();
    toastV46(`✅ ${req.subType || 'Solicitação'} de ${req.personName} aprovada!`, 'success');
    return true;
  }

  async function reprovarPendenciaSupervisorV46(reqId, motivo = '') {
    if (!usuarioAtualPodeAprovarComoSupervisorV46()) {
      toastV46('🔒 Apenas Supervisor ou Olho Atento pode reprovar.', 'warn');
      return false;
    }
    const ad = getAdestDataV46();
    const req = (ad?.pendingApprovals || []).find(x => x.id === reqId);
    if (!req) return false;
    req.status = 'REPROVADA';
    req.rejectReason = motivo || 'Revisar informações e reenviar.';
    req.resolvedAt = new Date().toISOString();
    req.resolvedBy = getAuthSessV46()?.fullName || getAuthSessV46()?.email || 'Supervisor';
    if (typeof global.salvarAdestNuvem === 'function') await global.salvarAdestNuvem();
    renderizarBannerAprovacoesSupervisorV46();
    renderizarModalAprovacoesSupervisorV46();
    toastV46(`↩️ Solicitação devolvida para ${req.personName}.`, 'info');
    return true;
  }

  function renderizarBannerAprovacoesSupervisorV46() {
    const ad = getAdestDataV46();
    const isVerifFn = typeof global.alertaFoiVerificadoV48 === 'function' ? global.alertaFoiVerificadoV48 : () => false;
    const isSelfFn = typeof global.ehAcaoDaPropriaContaLogadaV48 === 'function' ? global.ehAcaoDaPropriaContaLogadaV48 : () => false;
    const pend = (ad?.pendingApprovals || []).filter(x => x.status === 'PENDENTE' && !isVerifFn('rh_' + x.id) && !isSelfFn(x));
    const canApprove = usuarioAtualPodeAprovarComoSupervisorV46();
    const btn = document.getElementById('btnSupPendingApprovals');
    if (btn) {
      btn.style.display = (canApprove && pend.length > 0) ? 'inline-flex' : 'none';
      btn.textContent = `🔔 Aprovações (${pend.length})`;
    }
    const bar = document.getElementById('smmSupApprovalsBanner');
    if (bar) {
      if (canApprove && pend.length > 0) {
        bar.style.display = 'flex';
        bar.innerHTML = `
          <div><strong>🔔 ${pend.length} pendência(s) aguardando aprovação do Supervisor:</strong> ${esc(pend[0].personName)} — ${esc(pend[0].subType)}</div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-xs btn-success" onclick="aprovarPendenciaSupervisorV46('${esc(pend[0].id)}')">✅ Aprovar</button>
            <button type="button" class="btn btn-xs" onclick="if(typeof marcarAlertaVerificadoV48==='function')marcarAlertaVerificadoV48('rh_${esc(pend[0].id)}');renderizarBannerAprovacoesSupervisorV46();" title="Remover aviso após conferência">✓ Verificado</button>
            <button type="button" class="btn btn-xs btn-primary" onclick="abrirModalAprovacoesSupervisorV46()">Ver Todas (${pend.length})</button>
          </div>`;
      } else {
        bar.style.display = 'none';
      }
    }
  }

  function renderizarModalAprovacoesSupervisorV46() {
    const body = document.getElementById('smmSupApprovalsBody');
    if (!body) return;
    const list = getAdestDataV46()?.pendingApprovals || [];
    body.innerHTML = list.length ? list.map(req => `
      <div class="gov-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;border-left:4px solid ${req.status === 'PENDENTE' ? '#f59e0b' : req.status === 'APROVADA' ? '#10b981' : '#ef4444'};">
        <div style="flex:1;min-width:220px;">
          <div><strong>${esc(req.personName)}</strong> · <span class="badge badge-info">${esc(req.subType)}</span> <span class="badge ${req.status === 'PENDENTE' ? 'badge-warn' : req.status === 'APROVADA' ? 'badge-success' : 'badge-danger'}">${esc(req.status)}</span></div>
          <div style="font-size:0.74rem;color:var(--text-muted);margin-top:3px;">
            ${req.startDate ? `Período: ${esc(req.startDate)} → ${esc(req.endDate || req.startDate)} · ` : ''}
            ${esc(req.notes || '')}
            ${req.attachmentName ? ` · 📎 ${esc(req.attachmentName)}` : ''}
          </div>
        </div>
        ${req.status === 'PENDENTE' ? `
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-xs btn-success" onclick="aprovarPendenciaSupervisorV46('${esc(req.id)}')">✅ Aprovar</button>
            <button type="button" class="btn btn-xs btn-danger" onclick="reprovarPendenciaSupervisorV46('${esc(req.id)}')">↩️ Devolver</button>
          </div>` : `<small style="color:var(--text-muted);">${esc(req.resolvedBy || '')}</small>`}
      </div>
    `).join('') : '<div class="empty-state" style="padding:20px;">Nenhuma solicitação ou ficha pendente de aprovação.</div>';
  }

  function abrirModalAprovacoesSupervisorV46() {
    renderizarModalAprovacoesSupervisorV46();
    document.getElementById('smmSupApprovalsModal')?.classList.add('open');
  }

  function obterAlertasPessoaisMilitarV46(personObj = null) {
    const ad = getAdestDataV46();
    let p = personObj;
    if (!p && ad && Array.isArray(ad.people)) {
      const sess = getAuthSessV46();
      const myEmail = String(sess?.email || '').trim().toLowerCase();
      const myName = String(sess?.fullName || '').trim().toUpperCase();
      p = ad.people.find(x => {
        const pr = x.secProfile || {};
        const pe = String(pr.emailZimbra || '').toLowerCase();
        const pp = String(pr.emailPessoal || '').toLowerCase();
        const pn = String(x.nomeGuerra || '').toUpperCase();
        const pfull = String(x.nomeCompleto || '').toUpperCase();
        return (myEmail && (pe === myEmail || pp === myEmail)) || (myName && ((pn && myName.includes(pn)) || (pfull && myName === pfull)));
      });
    }
    if (!p) return [];
    const alerts = [];
    const prof = p.secProfile || {};
    if (typeof global.calcularStatusIsMilitar === 'function') {
      const isSt = global.calcularStatusIsMilitar(prof);
      if (isSt && isSt.daysLeft !== null && isSt.daysLeft <= 125) {
        alerts.push({ level: isSt.daysLeft <= 30 ? 'danger' : 'warn', text: `🩺 Sua Inspeção de Saúde (IS): ${isSt.shortLabel}${isSt.subLabel ? ' — ' + isSt.subLabel : ''}` });
      }
    }
    if (p.status === 'ADESTRAMENTO') {
      alerts.push({ level: 'info', text: '🎓 Você possui Ficha de Capacitação em andamento para concluir.' });
    }
    const todayIso = obterHojeLocalIsoV58();
    listarCompromissosUnificadosV46().filter(ev => ev.date === todayIso).forEach(ev => {
      alerts.push({ level: 'info', text: `📅 Compromisso hoje ${ev.time || ''}: ${ev.title}` });
    });
    return alerts;
  }

  function renderizarAlertasPessoaisMilitarV46() {
    const bar = document.getElementById('smmMilitaryPersonalAlertsBar');
    if (!bar) return;
    const alerts = obterAlertasPessoaisMilitarV46();
    if (!alerts.length) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    bar.innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;"><strong>📌 Seus Avisos / Fainas:</strong> ${alerts.map(a => `<span class="badge badge-${a.level}">${esc(a.text)}</span>`).join('')}</div>`;
  }

  /* --------------------------------------------------------------------------
     EXPOSIÇÃO GLOBAL & INICIALIZAÇÃO
     -------------------------------------------------------------------------- */
  global.SMM_POSTOS_GRAD_V46 = SMM_POSTOS_GRAD_V46;
  global.SMM_PROFISSOES_V46 = SMM_PROFISSOES_V46;
  global.normalizarSiglaPostoV49 = normalizarSiglaPostoV49;
  global.sugerirCirculoPorPostoV49 = sugerirCirculoPorPostoV49;
  global.separarPostoEProfissaoV46 = separarPostoEProfissaoV46;
  global.combinarPostoEProfissaoV46 = combinarPostoEProfissaoV46;
  global.preencherSelectPostoProfV46 = preencherSelectPostoProfV46;
  global.adicionarPostoOuProfPersonalizadoV46 = adicionarPostoOuProfPersonalizadoV46;
  global.lerPostoProfCombinadoV46 = lerPostoProfCombinadoV46;
  global.montarSelectPostoGradHtmlV46 = montarSelectPostoGradHtmlV46;

  global.listarCompromissosUnificadosV46 = listarCompromissosUnificadosV46;
  global.parsearIcsV46 = parsearIcsV46;
  global.gerarIcsEventoV46 = gerarIcsEventoV46;
  global.importarArquivoIcsAgendaV46 = importarArquivoIcsAgendaV46;
  global.baixarCompromissoIcsV46 = baixarCompromissoIcsV46;
  global.abrirNoGoogleAgendaV46 = abrirNoGoogleAgendaV46;
  global.salvarGoogleClientIdV46 = salvarGoogleClientIdV46;
  global.conectarGoogleAgendaOAuthV46 = conectarGoogleAgendaOAuthV46;
  global.salvarCompromissoAgendaV46 = salvarCompromissoAgendaV46;
  global.normalizarDataAgendaIsoV58 = normalizarDataAgendaIsoV58;
  global.obterHojeLocalIsoV58 = obterHojeLocalIsoV58;
  global.excluirCompromissoAgendaV46 = excluirCompromissoAgendaV46;
  global.obterCompromissosEmAlertaV46 = obterCompromissosEmAlertaV46;
  global.obterCompromissoAgendaPorIdV46 = obterCompromissoAgendaPorIdV46;
  global.verificarAlertasAgendaPopupV58 = atualizarBadgeAgendaV46;
  global.dispensarAlertaAgendaV46 = dispensarAlertaAgendaV46;
  global.renderizarAgendaV46 = renderizarAgendaV46;
  global.abrirModalAgendaV46 = abrirModalAgendaV46;

  global.obterSupervisorTitularAutomaticoV46 = obterSupervisorTitularAutomaticoV46;
  global.usuarioAtualPodeAprovarComoSupervisorV46 = usuarioAtualPodeAprovarComoSupervisorV46;
  global.validarSenhaSupervisorV46 = validarSenhaSupervisorV46;
  global.alterarSenhaSupervisorV46 = alterarSenhaSupervisorV46;
  global.salvarDelegacaoSupervisorV46 = salvarDelegacaoSupervisorV46;
  global.abrirModalDelegacaoSupervisorV46 = abrirModalDelegacaoSupervisorV46;
  global.registrarSolicitacaoRhV46 = registrarSolicitacaoRhV46;
  global.aprovarPendenciaSupervisorV46 = aprovarPendenciaSupervisorV46;
  global.reprovarPendenciaSupervisorV46 = reprovarPendenciaSupervisorV46;
  global.renderizarBannerAprovacoesSupervisorV46 = renderizarBannerAprovacoesSupervisorV46;
  global.abrirModalAprovacoesSupervisorV46 = abrirModalAprovacoesSupervisorV46;
  global.obterAlertasPessoaisMilitarV46 = obterAlertasPessoaisMilitarV46;
  global.renderizarAlertasPessoaisMilitarV46 = renderizarAlertasPessoaisMilitarV46;

  if (typeof document !== 'undefined') {
    const boot = () => {
      iniciarMonitorAgendaAlertasV46();
      renderizarBannerAprovacoesSupervisorV46();
      renderizarAlertasPessoaisMilitarV46();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
