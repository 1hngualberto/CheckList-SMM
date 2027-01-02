    // =========================================================================
    // MÓDULO: AUDITORIA DE INCORRETOS (REVISOES_TECNICAS_AUDITORIA.xlsx)
    // =========================================================================
    const AUDIT_LAST_REVIEWER_KEY = 'smm_last_audit_reviewer_v1';
    let auditReviewerSession = { ativo: false, nome: '', email: '', drafts: {} };
    let secAuditDiagFilter = 'ALL';
    let secAuditShowAll = false;
    if (typeof window !== 'undefined' && typeof window._smmBridgeLexicalGlobal === 'function') {
      window._smmBridgeLexicalGlobal('auditReviewerSession', () => auditReviewerSession, (v) => { auditReviewerSession = v; });
      window._smmBridgeLexicalGlobal('secAuditShowAll', () => secAuditShowAll, (v) => { secAuditShowAll = Boolean(v); });
    }
    let secGrafModo = 'AVISOS';
    let secMeteoroShowAllTris = false;

    function obterRevisorAutenticadoCH122() {
      const temSessao = Boolean(typeof smmAuthSession !== 'undefined' && smmAuthSession?.access_token);
      const ehSup = Boolean(temSessao && smmAuthSession?.isSupervisor);
      const areaAberta = Boolean(typeof sectionUnlocked !== 'undefined' && sectionUnlocked);
      if (!temSessao || !ehSup || !areaAberta) {
        return {
          autorizado: false,
          nome: '',
          email: String(typeof smmAuthSession !== 'undefined' ? (smmAuthSession?.email || '') : '').trim().toLowerCase(),
          motivo: 'A Auditoria SGQ é exclusiva para contas autenticadas da Seção CH-12.2 (perfil Supervisor).'
        };
      }
      const email = String(smmAuthSession.email || '').trim().toLowerCase();
      const localPart = email.split('@')[0] || '';
      const normEmail = (v) => String(v || '').trim().toLowerCase();
      const people = (typeof adestData !== 'undefined' && Array.isArray(adestData?.people))
        ? adestData.people.filter(p => p && p.isSectionMember)
        : [];

      let nomeResolvido = '';
      if (email && people.length) {
        const match = people.find(p => {
          const sp = p.secProfile || p.sectionProfile || {};
          const zRaw = normEmail(sp.emailZimbra);
          const zFull = zRaw && !zRaw.includes('@') ? `${zRaw}@marinha.mil.br` : zRaw;
          const pMail = normEmail(sp.emailPessoal);
          const dMail = normEmail(p.email);
          if (zFull === email || pMail === email || dMail === email) return true;
          if (localPart.length >= 4) {
            const zLocal = zFull.split('@')[0] || '';
            const pLocal = pMail.split('@')[0] || '';
            if (zLocal === localPart || pLocal === localPart) return true;
          }
          return false;
        });
        if (match) {
          nomeResolvido = [match.rank, match.nomeGuerra || match.fullName].filter(Boolean).join(' ').trim();
        }
      }
      if (!nomeResolvido) {
        nomeResolvido = String(smmAuthSession.fullName || '').trim();
      }
      if (!nomeResolvido) {
        nomeResolvido = localPart ? `${localPart.toUpperCase()} (CH-12.2)` : 'Membro CH-12.2';
      }
      return { autorizado: true, nome: nomeResolvido, email, motivo: '' };
    }

    function abrirVerificarIncorretos(modulo) {
      const modSel = document.getElementById('secAuditModuleFilter');
      const targetMod = modulo || 'AVISOS';
      if (modSel) modSel.value = targetMod;
      secAuditDiagFilter = 'ALL';
      secAuditShowAll = false;
      if ((targetMod === 'AVISOS' || targetMod === 'METEOROMARINHA') && typeof trocarSubAbaResultadoCompV48 === 'function') {
        trocarSubAbaSecao(targetMod === 'METEOROMARINHA' ? 'meteoro' : 'avisos');
        trocarSubAbaResultadoCompV48(targetMod, 'auditoria');
      } else {
        trocarSubAbaSecao('auditoria');
      }
    }

    function obterTrimestreItemAuditoria(it) {
      const per = String(it?.periodo || '');
      let mesNum = parseInt(per.slice(5, 7), 10);
      if (!mesNum && it?.data) mesNum = parseInt(String(it.data).slice(5, 7), 10);
      if (!mesNum && it?.mes && MESES_NAVAL_MAP[String(it.mes).toUpperCase()] !== undefined) {
        mesNum = MESES_NAVAL_MAP[String(it.mes).toUpperCase()] + 1;
      }
      return obterTrimestreSgq(mesNum || 1);
    }

    function contarRascunhosAuditoria() {
      return Object.values(auditReviewerSession.drafts || {}).filter(d => d && d.cls).length;
    }

    function renderizarBarraRevisorAuditoria() {
      const bar = document.getElementById('secAuditReviewerBar');
      if (!bar) return;
      try { localStorage.removeItem(AUDIT_LAST_REVIEWER_KEY); } catch (e) {}
      const revAuth = obterRevisorAutenticadoCH122();
      if (!revAuth.autorizado) {
        auditReviewerSession = { ativo: false, nome: '', email: '', drafts: {} };
        bar.className = 'audit-reviewer-bar is-locked';
        bar.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:0.80rem;font-weight:800;color:#f87171;">🔒 Auditoria restrita à Seção CH-12.2</span>
            <span class="badge badge-danger">Somente conta Supervisor CH-12.2</span>
          </div>
          <span style="font-size:0.72rem;color:var(--text-muted);">${escapeHtml(revAuth.motivo)}</span>`;
        return;
      }
      const iaSt = typeof obterEstadoLoteIAAuditoria === 'function' ? obterEstadoLoteIAAuditoria() : { active: false, done: 0, total: 0 };
      const iaBatchBtnHtml = iaSt.active
        ? `<button id="btnStopAiAuditBatch" type="button" class="btn btn-sm btn-danger" style="font-weight:800;" onclick="pararAnaliseIAAuditoria()" title="Interromper a análise com IA imediatamente mantendo os rascunhos já gerados">⏹️ Parar IA (${iaSt.done}/${iaSt.total})</button>`
        : `<button type="button" class="btn btn-sm btn-warn" style="font-weight:800;" onclick="sugerirLoteAuditoriaComIA()" title="Usa a IA Google Gemini para sugerir rascunhos técnicos nas primeiras linhas pendentes visíveis">✨ Sugerir Lote c/ IA</button>`;
      if (!auditReviewerSession.ativo) {
        bar.className = 'audit-reviewer-bar is-locked';
        bar.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:0.80rem;font-weight:800;color:#fbbf24;">🛡️ Modo Consulta — Revisor CH-12.2 autenticado: <u style="color:var(--text);">${escapeHtml(revAuth.nome)}</u></span>
            <span class="badge badge-info">${escapeHtml(revAuth.email)}</span>
            <button class="btn btn-sm btn-primary" onclick="iniciarSessaoRevisaoAuditoria()">✍️ Iniciar Revisão Técnica</button>
            ${iaBatchBtnHtml}
          </div>
          <span style="font-size:0.72rem;color:var(--text-muted);">Identificação vinculada automaticamente à sua conta CH-12.2: a coluna <b>Revisor</b> ficará preenchida e travada com seu nome oficial e registrada na Trilha de Auditoria.</span>`;
      } else {
        auditReviewerSession.nome = revAuth.nome;
        auditReviewerSession.email = revAuth.email;
        const nDrafts = contarRascunhosAuditoria();
        bar.className = 'audit-reviewer-bar is-active';
        bar.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:0.82rem;font-weight:800;color:var(--success);">✍️ Revisando como: <u style="color:var(--text);">${escapeHtml(revAuth.nome)}</u></span>
            <span class="badge badge-success">🔒 Conta CH-12.2 travada</span>
            <span class="badge badge-info">${escapeHtml(revAuth.email)}</span>
            <span class="badge ${nDrafts > 0 ? 'badge-warn' : 'badge-muted'}">${nDrafts} alteração(ões) pronta(s)</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${iaBatchBtnHtml}
            <button class="btn btn-sm btn-primary" onclick="aplicarLoteAuditoriaIncorretos(false)">✅ Aplicar e Verificar Incorretos${nDrafts > 0 ? ` (${nDrafts})` : ''}</button>
            <button class="btn btn-sm btn-success" onclick="aplicarLoteAuditoriaIncorretos(true)">✅ Aplicar e Fechar Sessão</button>
            <button class="btn btn-sm btn-danger" onclick="encerrarSessaoRevisaoAuditoria()">🔒 Fechar Sessão</button>
          </div>`;
      }
    }

    function iniciarSessaoRevisaoAuditoria() {
      const revAuth = obterRevisorAutenticadoCH122();
      if (!revAuth.autorizado) {
        mostrarToast(`🔒 ${revAuth.motivo}`);
        renderizarBarraRevisorAuditoria();
        return;
      }
      try { localStorage.removeItem(AUDIT_LAST_REVIEWER_KEY); } catch (e) {}
      auditReviewerSession = { ativo: true, nome: revAuth.nome, email: revAuth.email, drafts: {} };
      renderizarAuditoriaIncorretos();
      mostrarToast(`✍️ Sessão iniciada para ${revAuth.nome} (${revAuth.email})! A coluna Revisor está preenchida e travada com sua conta CH-12.2.`);
    }

    function registrarRascunhoAuditoria(itemId) {
      if (!auditReviewerSession.ativo) return;
      const cls = (document.getElementById(`aud_cls_${itemId}`)?.value || '').trim().toUpperCase();
      const jus = (document.getElementById(`aud_jus_${itemId}`)?.value || '').trim();
      const evi = (document.getElementById(`aud_evi_${itemId}`)?.value || '').trim();
      const it = (sectionData.auditoriaIncorretos || []).find(x => x.id === itemId);
      const isRev = it && String(it.statusAtual || '').startsWith('REVISADO');
      const tr = document.getElementById(`aud_row_${itemId}`);
      if (!cls && !jus && !evi && !isRev) {
        delete auditReviewerSession.drafts[itemId];
        if (tr) tr.classList.remove('audit-row-draft');
      } else {
        auditReviewerSession.drafts[itemId] = { cls, jus, evi };
        if (tr) {
          if (cls) tr.classList.add('audit-row-draft');
          else tr.classList.remove('audit-row-draft');
        }
      }
      renderizarBarraRevisorAuditoria();
    }

    function encerrarSessaoRevisaoAuditoria() {
      const nDrafts = contarRascunhosAuditoria();
      const concluir = () => {
        auditReviewerSession = { ativo: false, nome: '', drafts: {} };
        renderizarAuditoriaIncorretos();
        mostrarToast('🔒 Sessão de revisão encerrada. Outro revisor já pode entrar com seu nome.');
      };
      if (nDrafts > 0) {
        abrirConfirmacao(
          '🔒 Fechar Sessão de Revisão',
          `Você tem ${nDrafts} alteração(ões) preenchida(s) ainda não aplicada(s). Deseja descartar os rascunhos e fechar a sessão? (Ou cancele e clique em "✅ Aplicar e Fechar Sessão".)`,
          concluir,
          'Descartar e Fechar',
          true
        );
      } else {
        concluir();
      }
    }

    const MAPA_PARAM_METEORO_SIGLA = {
      'TEMPO PRESENTE': 'WW',
      'WW': 'WW',
      'DIRECAO DO VENTO': 'Vdd',
      'V DD': 'Vdd',
      'VDD': 'Vdd',
      'VENTO': 'Vff',
      'V FF': 'Vff',
      'VFF': 'Vff',
      'DIRECAO DA ONDA': 'OndD',
      'ONDAS DD': 'OndD',
      'ONDD': 'OndD',
      'ALTURA DE ONDA (HS)': 'OndH',
      'ALTURA DE ONDA': 'OndH',
      'ONDAS HH': 'OndH',
      'ONDH': 'OndH',
      'VISIBILIDADE': 'Vis',
      'VIS': 'Vis'
    };
    if (typeof window !== 'undefined' && typeof window._smmBridgeLexicalGlobal === 'function') {
      window._smmBridgeLexicalGlobal('MAPA_PARAM_METEORO_SIGLA', () => MAPA_PARAM_METEORO_SIGLA);
    }

    const MAPA_CLS_CONCEITO = {
      'CORRETO': 'C',
      'ACEITÁVEL': 'A',
      'ACEITAVEL': 'A',
      'INCORRETO': 'I',
      'NÃO OBSERVADO': 'N',
      'NAO OBSERVADO': 'N'
    };

    function normNumAvisoCurto(n) {
      const s = String(n || '').trim().toUpperCase();
      const m = s.match(/^0*(\d+)/);
      return m ? m[1] : s;
    }

    function diagnosticarCausaIncorretoAvisoWeb(row) {
      const obs = normTxtSemAcento(row?.obsTexto || '');
      const tipo = normTxtSemAcento(row?.tipo || '');
      if (/REANALISE|CONTINGENCIA|OPEN-METEO|ERA5/.test(obs)) {
        return 'SEM DADO IN SITU (apenas modelo/contingência — conferir com ASCAT/carta/boia)';
      }
      if (/SIMCOSTA/.test(obs)) {
        return 'BOIA COSTEIRA SIMCOSTA (verificar se posição da boia representa toda a área/trecho do aviso)';
      }
      if (/METAR|SPECI/.test(obs) && !/PLATAFORMA/.test(obs)) {
        return 'APENAS METAR/SPECI EM TERRA (sem boia/navio/ASCAT no mar — verificar intensidade/fenômeno ao largo)';
      }
      if (/SYNOP/.test(obs)) {
        return 'ESTAÇÃO TERRESTRE SYNOP (verificar representatividade costeira vs. área marítima do aviso)';
      }
      if (/ASCAT|ESCATEROMETRO|RADIOMETRO/.test(obs)) {
        return 'DIVERGÊNCIA SATELITAL (conferir passagem orbital, horário de pico e cobertura espacial no aviso)';
      }
      if (/NEVOEIRO|VISIBILIDADE/.test(tipo)) {
        return 'DIVERGÊNCIA DE VISIBILIDADE/NEVOEIRO (conferir imagem GOES canal visível e METAR/SYNOP costeiro)';
      }
      if (/MAR|ONDA|RESSACA/.test(tipo)) {
        return 'DIVERGÊNCIA DE ALTURA DE ONDA > ±1,0 m (conferir pico de altímetro/boia vs. faixa prevista no aviso)';
      }
      if (/VENTO|TEMPESTADE/.test(tipo)) {
        return 'DIVERGÊNCIA DE FORÇA DO VENTO >= 2 FAIXAS BEAUFORT (conferir pico/rajada vs. força prevista no aviso)';
      }
      return 'REVISAR INDIVIDUALMENTE (conferir arquivo original do aviso e observações na janela ±6h)';
    }

    function diagnosticarCausaIncorretoMeteoroWeb(row, paramDet = null) {
      const obs = normTxtSemAcento(paramDet?.observado || row?.obsTexto || '');
      const prev = normTxtSemAcento(paramDet?.previsto || row?.previsao || '');
      const param = normTxtSemAcento(paramDet?.parametro || '');
      const fonte = normTxtSemAcento(paramDet?.fonte || '');
      if (/CONTINGENCIA|OPEN-METEO|ERA5|WAVERYS/.test(obs + ' ' + fonte) && !/SHIP|PNBOIA|SIMCOSTA/.test(obs + ' ' + fonte)) {
        return 'SEM DADO IN SITU (apenas modelo/contingência — conferir com ASCAT/carta/boia)';
      }
      if (/SIMCOSTA/.test(obs + ' ' + fonte)) {
        return 'BOIA COSTEIRA SIMCOSTA (verificar se posição da boia representa toda a área)';
      }
      if (/METAR/.test(obs + ' ' + fonte) && !/PLATAFORMA/.test(obs + ' ' + fonte)) {
        return 'APENAS METAR EM TERRA (verificar representatividade costeira vs. área marítima)';
      }
      if (/TEMPO PRESENTE/.test(param)) {
        return /OMITIDO/.test(prev)
          ? 'OMISSÃO DE TEMPO PRESENTE NO 24H (conferir se fenômeno no METAR/satélite foi isolado)'
          : 'DIVERGÊNCIA DE TEMPO PRESENTE (conferir precipitação/fenômeno real na área)';
      }
      if (/VISIBILIDADE/.test(param)) {
        return 'DIVERGÊNCIA DE VISIBILIDADE (conferir METAR/SHIP e restrição por chuva/nevoeiro)';
      }
      if (/DIRECAO DA ONDA/.test(param)) {
        return 'DIVERGÊNCIA DE DIREÇÃO DA ONDA > 90° (conferir swell/vaga em boia/SHIP/modelo)';
      }
      if (/DIRECAO DO VENTO/.test(param)) {
        return 'DIVERGÊNCIA DE DIREÇÃO DO VENTO > 90° (conferir rondagem/horário sinótico na carta)';
      }
      if (/ALTURA DE ONDA/.test(param)) {
        return 'DIVERGÊNCIA DE ALTURA DE ONDA > ±1,0 m (conferir pico Hs vs. faixa prevista)';
      }
      if (/VENTO/.test(param)) {
        return 'DIVERGÊNCIA DE FORÇA DO VENTO > 10 kt (conferir pico/rajada vs. força Beaufort prevista)';
      }
      if (/OMITIDO/.test(prev)) {
        return 'OMISSÃO DE TEMPO PRESENTE NO 24H (conferir se fenômeno no METAR/JAXA foi isolado)';
      }
      return 'DIVERGÊNCIA DE INTENSIDADE (conferir pico vs. faixa prevista no boletim)';
    }

    function garantirListaAuditoriaIncorretos() {
      if (!Array.isArray(sectionData.auditoriaIncorretos)) sectionData.auditoriaIncorretos = [];
      const seen = new Set();
      const validActiveKeys = new Set();
      const MESES_SIG = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
      const reTemplateNum = /^SN_\d{8}_(?:CANCELAMENTO|AVISO|TEMPESTADE|RESSACA|NEVOEIRO|VENTO_FORTE|MAR_)/i;
      const reCancel = /CANCELAMENTO/i;
      const isItemRevisado = x => Boolean(x && (x.revisadoEm || String(x.statusAtual || '').startsWith('REVISADO')));

      // 1) Calcula todas as chaves atualmente válidas das rodadas web (não-drive_)
      (sectionData.runs || []).forEach(run => {
        if (!run || String(run.id || '').startsWith('drive_') || run.origem === 'DRIVE_COLAB') return;
        (run.rows || []).forEach(rw => {
          if (!rw) return;
          if (run.tipo === 'AVISOS') {
            if (rw.isTemplate || reCancel.test(String(rw.tipo || ''))) return;
            if (reTemplateNum.test(String(rw.numAviso || ''))) return;
            if (String(rw.veredito || '').toUpperCase() !== 'INCORRETO') return;
            const per = typeof extrairPeriodoRealLinhaAvisoSMM === 'function'
              ? extrairPeriodoRealLinhaAvisoSMM(rw, run.periodo)
              : String(run.periodo && run.periodo !== 'TODOS' ? run.periodo : (rw.dtIniISO || '').slice(0, 7));
            validActiveKeys.add(`AV|${per}|${normNumAvisoCurto(rw.numAviso)}|${normTxtSemAcento(rw.area)}`);
          } else {
            const dtIso = String(rw.data || '').slice(0, 10);
            const prazoUp = String(rw.prazo || '24H').toUpperCase();
            const areaNorm = normTxtSemAcento(rw.area);
            if (Array.isArray(rw.paramDetalhes) && rw.paramDetalhes.length) {
              rw.paramDetalhes.forEach(pd => {
                if (String(pd?.classificacao || '').toUpperCase() === 'INCORRETO') {
                  const sigla = pd.sigla || MAPA_PARAM_METEORO_SIGLA[normTxtSemAcento(pd.parametro)] || 'GERAL';
                  validActiveKeys.add(`MM|${dtIso}|${prazoUp}|${areaNorm}|${String(sigla).toUpperCase()}`);
                }
              });
            } else if (String(rw.veredito || '').toUpperCase() === 'INCORRETO') {
              validActiveKeys.add(`MM|${dtIso}|${prazoUp}|${areaNorm}|GERAL`);
            }
          }
        });
      });

      // 2) Poda segura: remove órfãos não revisados de rodadas web antigas/excluídas e modelos em branco SN_*
      //    Preserva 100% dos itens DRIVE_COLAB e 100% dos itens já revisados manualmente!
      const beforeLen = sectionData.auditoriaIncorretos.length;
      sectionData.auditoriaIncorretos = sectionData.auditoriaIncorretos.filter(x => {
        if (!x) return false;
        if (isItemRevisado(x)) return true;
        const isDrive = String(x.runId || '').startsWith('drive_') || String(x.id || '').startsWith('aud_av_drv') || String(x.id || '').startsWith('aud_mm_drv') || x.origem === 'DRIVE_COLAB';
        if (isDrive) return true;
        if (x.modulo === 'AVISOS' && reTemplateNum.test(String(x.numAviso || ''))) return false;
        if (x.auditKey && !validActiveKeys.has(x.auditKey)) return false;
        return true;
      });
      sectionData.auditoriaIncorretos.forEach(x => { if (x?.auditKey) seen.add(x.auditKey); });

      let added = 0;
      (sectionData.runs || []).forEach(run => {
        if (!run || String(run.id || '').startsWith('drive_') || run.origem === 'DRIVE_COLAB') return;
        (run.rows || []).forEach((rw, idx) => {
          if (!rw) return;
          if (run.tipo === 'AVISOS') {
            if (rw.isTemplate || reCancel.test(String(rw.tipo || ''))) return;
            if (reTemplateNum.test(String(rw.numAviso || ''))) return;
            if (String(rw.veredito || '').toUpperCase() !== 'INCORRETO') return;
            const per = typeof extrairPeriodoRealLinhaAvisoSMM === 'function'
              ? extrairPeriodoRealLinhaAvisoSMM(rw, run.periodo)
              : String(run.periodo && run.periodo !== 'TODOS' ? run.periodo : (rw.dtIniISO || '').slice(0, 7));
            const mmIdx = parseInt(per.slice(5, 7), 10) - 1;
            const akey = `AV|${per}|${normNumAvisoCurto(rw.numAviso)}|${normTxtSemAcento(rw.area)}`;
            if (seen.has(akey)) return;
            seen.add(akey);
            const vig = rw.janela || `${(rw.dtIniISO || '').slice(0, 16).replace('T', ' ')}Z até ${(rw.dtFimISO || '').slice(0, 16).replace('T', ' ')}Z`;
            const prev = rw.previsto || `${rw.bftMin != null ? `Bft ${rw.bftMin}/${rw.bftMax}` : ''}${rw.ondaMin != null ? ` Hs ${rw.ondaMin}-${rw.ondaMax}m` : ''}`.trim();
            sectionData.auditoriaIncorretos.push({
              id: `aud_av_web_${Date.now()}_${idx}_${added}`,
              auditKey: akey,
              modulo: 'AVISOS',
              runId: run.id,
              periodo: per,
              mes: MESES_SIG[mmIdx] || per.slice(5, 7),
              numAviso: rw.numAviso || 'S/N',
              area: rw.area || '',
              tipo: rw.tipo || '',
              vigencia: vig,
              previsto: prev || '—',
              observado: rw.obsTexto || '—',
              desvio: rw.desvio || rw.nota || '—',
              fonte: rw.fonte || String(rw.obsTexto || '').split(':')[0] || 'Web',
              diagnostico: rw.diagnostico || diagnosticarCausaIncorretoAvisoWeb(rw),
              statusAtual: 'INCORRETO',
              vereditoOriginal: 'INCORRETO',
              classificacaoRevisada: '',
              justificativa: '',
              evidencia: '',
              revisor: '',
              revisadoEm: ''
            });
            added++;
          } else {
            const dtIso = String(rw.data || '').slice(0, 10);
            const per = dtIso.slice(0, 7);
            const prazoUp = String(rw.prazo || '24H').toUpperCase();
            const areaNorm = normTxtSemAcento(rw.area);
            if (Array.isArray(rw.paramDetalhes) && rw.paramDetalhes.length) {
              rw.paramDetalhes.forEach((pd, pIdx) => {
                if (String(pd?.classificacao || '').toUpperCase() !== 'INCORRETO') return;
                const sigla = pd.sigla || MAPA_PARAM_METEORO_SIGLA[normTxtSemAcento(pd.parametro)] || 'GERAL';
                const akey = `MM|${dtIso}|${prazoUp}|${areaNorm}|${String(sigla).toUpperCase()}`;
                if (seen.has(akey)) return;
                seen.add(akey);
                sectionData.auditoriaIncorretos.push({
                  id: `aud_mm_web_${Date.now()}_${idx}_${pIdx}_${added}`,
                  auditKey: akey,
                  modulo: 'METEOROMARINHA',
                  runId: run.id,
                  periodo: per,
                  data: dtIso,
                  dataBR: formatDateBR(dtIso),
                  prazo: prazoUp,
                  area: rw.area || '',
                  parametro: pd.parametro || sigla,
                  previsto: pd.previsto || pd.prevRef || '—',
                  observado: pd.observado || '—',
                  desvio: pd.desvio || '—',
                  fonte: pd.fonte || 'Motor v44.0',
                  diagnostico: diagnosticarCausaIncorretoMeteoroWeb(rw, pd),
                  statusAtual: 'INCORRETO',
                  vereditoOriginal: 'INCORRETO',
                  classificacaoRevisada: '',
                  justificativa: '',
                  evidencia: '',
                  revisor: '',
                  revisadoEm: ''
                });
                added++;
              });
            } else {
              if (String(rw.veredito || '').toUpperCase() !== 'INCORRETO') return;
              const akey = `MM|${dtIso}|${prazoUp}|${areaNorm}|GERAL`;
              if (seen.has(akey)) return;
              seen.add(akey);
              sectionData.auditoriaIncorretos.push({
                id: `aud_mm_web_${Date.now()}_${idx}_${added}`,
                auditKey: akey,
                modulo: 'METEOROMARINHA',
                runId: run.id,
                periodo: per,
                data: dtIso,
                dataBR: formatDateBR(dtIso),
                prazo: prazoUp,
                area: rw.area || '',
                parametro: 'Geral',
                previsto: rw.previsao || '—',
                observado: rw.obsTexto || '—',
                desvio: '—',
                fonte: String(rw.obsTexto || '').split(':')[0] || 'Web',
                diagnostico: diagnosticarCausaIncorretoMeteoroWeb(rw),
                statusAtual: 'INCORRETO',
                vereditoOriginal: 'INCORRETO',
                classificacaoRevisada: '',
                justificativa: '',
                evidencia: '',
                revisor: '',
                revisadoEm: ''
              });
              added++;
            }
          }
        });
      });
      return added + (beforeLen !== sectionData.auditoriaIncorretos.length ? 0 : 0);
    }

    function atualizarBadgeAuditoriaIncorretos() {
      const list = Array.isArray(sectionData?.auditoriaIncorretos) ? sectionData.auditoriaIncorretos : [];
      const pendAll = list.filter(x => !String(x.statusAtual || '').startsWith('REVISADO'));
      const pendAv = pendAll.filter(x => x.modulo === 'AVISOS').length;
      const pendMm = pendAll.filter(x => x.modulo === 'METEOROMARINHA').length;
      const setB = (id, val) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = String(val);
        el.className = val > 0 ? 'badge badge-danger' : 'badge badge-success';
      };
      setB('secAuditCountBadge', pendAll.length);
      setB('badgeIncAvisos', pendAv);
      setB('badgeIncMeteoro', pendMm);
    }

    function parsearMapaParametrosMeteoro(prevStr) {
      const map = {};
      String(prevStr || '').split('|').forEach(seg => {
        const m = seg.trim().match(/^([A-Za-z]+)\s*:\s*([CAIN\-])/i);
        if (m) map[m[1]] = m[2].toUpperCase();
      });
      return map;
    }

    function serializarMapaParametrosMeteoro(map) {
      const keys = ['WW', 'Vdd', 'Vff', 'OndD', 'OndH', 'Vis'];
      return keys.filter(k => k in map).map(k => `${k}:${map[k]}`).join(' | ');
    }

    function recalcularResumoLinhaMeteoro(rw) {
      const map = parsearMapaParametrosMeteoro(rw.previsao);
      const vals = Object.values(map);
      if (!vals.length) return;
      const c = vals.filter(v => v === 'C').length;
      const a = vals.filter(v => v === 'A').length;
      const i = vals.filter(v => v === 'I').length;
      const n = vals.filter(v => v === 'N' || v === '-').length;
      const aval = c + a + i;
      rw.sgqC = c; rw.sgqA = a; rw.sgqI = i; rw.sgqN = n;
      const pctC = aval ? c / aval : 0;
      const pctA = aval ? a / aval : 0;
      const pctI = aval ? i / aval : 0;
      rw.obsTexto = `C:${Math.round(pctC * 100)}% • A:${Math.round(pctA * 100)}% • I:${Math.round(pctI * 100)}%`;
      if (aval === 0) rw.veredito = 'NÃO OBSERVADO';
      else if ((pctC + pctA) >= 0.75 && pctC >= 0.5) rw.veredito = 'CORRETO';
      else if ((pctC + pctA) >= 0.5) rw.veredito = 'ACEITÁVEL';
      else rw.veredito = 'INCORRETO';
    }

    function renderizarAuditoriaIncorretos() {
      garantirListaAuditoriaIncorretos();
      atualizarBadgeAuditoriaIncorretos();
      renderizarBarraRevisorAuditoria();
      if (typeof renderizarBannersRodadasLegadasSMM === 'function') renderizarBannersRodadasLegadasSMM();
      const all = sectionData.auditoriaIncorretos || [];
      const fMod = document.getElementById('secAuditModuleFilter')?.value || 'AVISOS';
      const auditTriSel = document.getElementById('secAuditTriFilter');
      if (auditTriSel && typeof sincronizarSelectTrimestresSGQV53 === 'function') {
        const anosAudit = Array.from(new Set(all.map(x => {
          const pStr = String(x.periodo || '').trim();
          const mP = pStr.match(/^(\d{4})-(\d{2})/);
          if (mP) return Number(obterAnoCicloSgq(parseInt(mP[1], 10), parseInt(mP[2], 10)));
          const dIso = String(x.data || '').trim();
          const mD = dIso.match(/^(\d{4})-(\d{2})/);
          if (mD) return Number(obterAnoCicloSgq(parseInt(mD[1], 10), parseInt(mD[2], 10)));
          return Number(pStr.slice(0, 4)) || 0;
        }).filter(Boolean)));
        const refAuditAno = anosAudit.length === 1 ? String(anosAudit[0]) : String(typeof obterCicloETriAtualSGQV53 === 'function' ? obterCicloETriAtualSGQV53().cicloAtual : new Date().getFullYear());
        const trisComItens = all.map(x => obterTrimestreItemAuditoria(x)).filter(Boolean);
        sincronizarSelectTrimestresSGQV53(auditTriSel, refAuditAno, trisComItens, 'Todos trimestres');
      }
      const fTri = auditTriSel?.value || 'ALL';
      const fSt = document.getElementById('secAuditStatusFilter')?.value || 'ALL';
      const perSel = document.getElementById('secAuditPeriodFilter');
      const areaSel = document.getElementById('secAuditAreaFilter');
      const q = (document.getElementById('secAuditSearch')?.value || '').trim().toLowerCase();

      const modBase = all.filter(x => (fMod === 'ALL' || x.modulo === fMod) && (fTri === 'ALL' || obterTrimestreItemAuditoria(x) === fTri));
      if (perSel) {
        const prevP = perSel.value || 'ALL';
        const pers = Array.from(new Set(modBase.map(x => x.periodo).filter(Boolean))).sort().reverse();
        perSel.innerHTML = `<option value="ALL">Todos meses (${pers.length})</option>` + pers.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
        if (pers.includes(prevP)) perSel.value = prevP;
      }
      if (areaSel) {
        const prevA = areaSel.value || 'ALL';
        const areas = Array.from(new Set(modBase.map(x => x.area).filter(Boolean))).sort();
        areaSel.innerHTML = `<option value="ALL">Todas áreas</option>` + areas.map(a => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('');
        if (areas.includes(prevA)) areaSel.value = prevA;
      }

      const fPer = perSel?.value || 'ALL';
      const fArea = areaSel?.value || 'ALL';

      const preDiag = modBase.filter(x => {
        const isRev = String(x.statusAtual || '').startsWith('REVISADO');
        if (fSt === 'PENDENTE' && isRev) return false;
        if (fSt === 'REVISADO' && !isRev) return false;
        if (fPer !== 'ALL' && x.periodo !== fPer) return false;
        if (fArea !== 'ALL' && x.area !== fArea) return false;
        if (q && !`${x.numAviso || ''} ${x.dataBR || ''} ${x.area || ''} ${x.tipo || ''} ${x.parametro || ''} ${x.previsto || ''} ${x.observado || ''} ${x.fonte || ''} ${x.diagnostico || ''} ${x.justificativa || ''} ${x.revisor || ''}`.toLowerCase().includes(q)) return false;
        return true;
      });

      // Chips clicáveis de Diagnóstico Automático
      const diagBox = document.getElementById('secAuditDiagChips');
      if (diagBox) {
        const counts = {};
        preDiag.forEach(x => {
          const shortD = String(x.diagnostico || 'OUTROS').split('(')[0].trim();
          counts[shortD] = (counts[shortD] || 0) + 1;
        });
        const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
        diagBox.innerHTML = `<button class="audit-diag-chip ${secAuditDiagFilter === 'ALL' ? 'active' : ''}" onclick="secAuditDiagFilter='ALL';secAuditShowAll=false;renderizarAuditoriaIncorretos()">Todos (${preDiag.length})</button>`
          + entries.map(([lbl, cnt]) => {
            const safeLbl = lbl.replace(/'/g, "\\'");
            return `<button class="audit-diag-chip ${secAuditDiagFilter === lbl ? 'active' : ''}" onclick="secAuditDiagFilter='${safeLbl}';secAuditShowAll=false;renderizarAuditoriaIncorretos()">${escapeHtml(lbl)} <b>(${cnt})</b></button>`;
          }).join('');
      }

      const filtered = preDiag.filter(x => {
        if (secAuditDiagFilter === 'ALL') return true;
        return String(x.diagnostico || 'OUTROS').split('(')[0].trim() === secAuditDiagFilter;
      });

      // Ordenação numérica real para Avisos (por ano e nº inteiro) e cronológica para Meteoromarinha
      if (typeof compararAvisosNumerico === 'function') {
        const dir = typeof secAvisosSortDir !== 'undefined' ? secAvisosSortDir : 'desc';
        const mult = dir === 'asc' ? 1 : -1;
        filtered.sort((a, b) => {
          if (a.modulo === 'AVISOS' && b.modulo === 'AVISOS') {
            return compararAvisosNumerico(a, b, dir);
          }
          const da = String(a.data || a.periodo || '');
          const db = String(b.data || b.periodo || '');
          if (da !== db) return da.localeCompare(db) * mult;
          return String(a.area || '').localeCompare(String(b.area || ''), 'pt-BR');
        });
      }

      // KPIs
      const kpiEl = document.getElementById('secAuditKpis');
      const totPend = filtered.filter(x => !String(x.statusAtual || '').startsWith('REVISADO')).length;
      const totRev = filtered.filter(x => String(x.statusAtual || '').startsWith('REVISADO')).length;
      const totAprov = filtered.filter(x => String(x.statusAtual || '').startsWith('REVISADO') && (x.classificacaoRevisada === 'CORRETO' || x.classificacaoRevisada === 'ACEITÁVEL')).length;
      const allPendTotal = all.filter(x => !String(x.statusAtual || '').startsWith('REVISADO')).length;
      if (kpiEl) {
        kpiEl.innerHTML = `
          <div class="sec-kpi-card"><div class="k-lbl">Total no Filtro</div><div class="k-val" style="color:var(--accent);">${filtered.length}</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">❌ Pendentes</div><div class="k-val" style="color:var(--danger);">${totPend}</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">✅ Revisados</div><div class="k-val" style="color:var(--success);">${totRev}</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">Reclass. C/A</div><div class="k-val" style="color:var(--info,#38bdf8);">${totAprov}</div></div>
          <div class="sec-kpi-card"><div class="k-lbl">Geral Pend. (AV+MM)</div><div class="k-val">${allPendTotal}</div></div>`;
      }

      const thead = document.getElementById('secAuditTableHead');
      const tbody = document.getElementById('secAuditTableBody');
      const rowInfo = document.getElementById('secAuditRowInfo');
      if (!thead || !tbody) return;

      const isAv = fMod === 'AVISOS';
      const isMm = fMod === 'METEOROMARINHA';
      if (isAv) {
        thead.innerHTML = `
          <tr><th colspan="11" class="audit-th-sys">DADOS AUTOMÁTICOS DO SISTEMA — AVISOS INCORRETOS (A..K)</th><th colspan="4" class="audit-th-edit">PREENCHA APENAS SE FOR REVISAR ESTA LINHA</th></tr>
          <tr><th>Mês</th><th>Nº Aviso</th><th>Área</th><th>Tipo</th><th>Vigência</th><th>Previsto</th><th>Observado</th><th>Desvio</th><th>Fonte</th><th>Diagnóstico</th><th>Status</th><th>Classificação</th><th>Justificativa Técnica</th><th>Evidência / Fonte</th><th>Ação</th></tr>`;
      } else if (isMm) {
        thead.innerHTML = `
          <tr><th colspan="10" class="audit-th-sys">DADOS AUTOMÁTICOS DO SISTEMA — METEOROMARINHA INCORRETO (A..J)</th><th colspan="4" class="audit-th-edit">PREENCHA APENAS SE FOR REVISAR ESTA LINHA</th></tr>
          <tr><th>Data</th><th>Prazo</th><th>Área</th><th>Parâmetro</th><th>Previsão Emitida</th><th>Observado Real</th><th>Desvio</th><th>Fonte Atual</th><th>Diagnóstico</th><th>Status</th><th>Classificação</th><th>Justificativa Obrig.</th><th>Evidência Comprob.</th><th>Ação</th></tr>`;
      } else {
        thead.innerHTML = `
          <tr><th colspan="8" class="audit-th-sys">DADOS AUTOMÁTICOS DO SISTEMA (AVISOS + METEOROMARINHA)</th><th colspan="4" class="audit-th-edit">REVISÃO TÉCNICA AUDITÁVEL</th></tr>
          <tr><th>Módulo</th><th>Ref./Data</th><th>Área</th><th>Tipo / Parâm.</th><th>Previsto</th><th>Observado</th><th>Diagnóstico</th><th>Status</th><th>Classificação</th><th>Justificativa</th><th>Evidência</th><th>Ação</th></tr>`;
      }

      const cap = secAuditShowAll ? filtered.length : 120;
      const visible = filtered.slice(0, cap);
      if (rowInfo) rowInfo.textContent = filtered.length > visible.length ? `Mostrando ${visible.length} de ${filtered.length}` : `${filtered.length} linha(s)`;

      const clsOpts = ['', 'CORRETO', 'ACEITÁVEL', 'NÃO OBSERVADO', 'INCORRETO'];
      const colCount = isAv ? 15 : isMm ? 14 : 12;

      if (!visible.length) {
        tbody.innerHTML = `<tr><td colspan="${colCount}"><div class="empty-state" style="padding:20px;">Nenhum registro de auditoria encontrado neste filtro.</div></td></tr>`;
        return;
      }

      const sessOn = !!auditReviewerSession.ativo;
      const disAttr = sessOn ? '' : 'disabled';

      tbody.innerHTML = visible.map(it => {
        const isRev = String(it.statusAtual || '').startsWith('REVISADO');
        const draft = auditReviewerSession.drafts[it.id] || null;
        const clsVal = draft ? draft.cls : (it.classificacaoRevisada || '');
        const jusVal = draft ? draft.jus : (it.justificativa || '');
        const eviVal = draft ? draft.evi : (it.evidencia || '');
        // Preserva o nome do revisor original em linhas já revisadas (sem rascunho); nas pendentes/editadas trava com o nome da sessão!
        const revDisplay = (isRev && !draft) ? (it.revisor || '') : (sessOn ? auditReviewerSession.nome : (it.revisor || ''));
        const rowCls = (draft && draft.cls) ? 'audit-row-draft' : (isRev ? 'audit-row-revised' : '');
        const stBadge = isRev
          ? `<span class="badge badge-success">${escapeHtml(it.statusAtual)}</span>`
          : `<span class="badge badge-danger">INCORRETO</span>`;
        const editCells = `
          <td class="audit-cell-edit">
            <select id="aud_cls_${it.id}" class="inline-input" style="width:120px;font-weight:700;" ${disAttr} onchange="registrarRascunhoAuditoria('${it.id}')">
              ${clsOpts.map(o => `<option value="${o}" ${clsVal === o ? 'selected' : ''}>${o || '— Manter —'}</option>`).join('')}
            </select>
          </td>
          <td class="audit-cell-edit"><input id="aud_jus_${it.id}" class="inline-input" style="width:170px;" ${disAttr} value="${escapeHtml(jusVal)}" placeholder="${it.modulo === 'METEOROMARINHA' ? 'Obrigatória (mín 5 chars)' : 'Motivo técnico...'}" oninput="registrarRascunhoAuditoria('${it.id}')" /></td>
          <td class="audit-cell-edit"><input id="aud_evi_${it.id}" class="inline-input" list="auditEvidenciaList" style="width:145px;" ${disAttr} value="${escapeHtml(eviVal)}" placeholder="ASCAT, Carta, Boia..." oninput="registrarRascunhoAuditoria('${it.id}')" /></td>
          <td class="audit-cell-edit" style="white-space:nowrap;">
            <button id="aud_ai_btn_${it.id}" type="button" class="btn btn-xs btn-warn" onclick="sugerirLinhaAuditoriaComIA('${it.id}')" title="Sugerir classificação, justificativa técnica CHM e evidência com IA Gemini">✨</button>
            <button class="btn btn-xs btn-primary" ${disAttr} onclick="aplicarRevisaoAuditoriaIncorreto('${it.id}')" title="Aplicar esta linha imediatamente e recalcular IAAMT/SGQ">💾</button>
            ${isRev ? `<button class="btn btn-xs btn-danger" ${disAttr} onclick="reverterRevisaoAuditoriaIncorreto('${it.id}')" title="Reverter para INCORRETO original">↩️</button>` : ''}
          </td>`;

        if (isAv) {
          return `<tr id="aud_row_${it.id}" class="${rowCls}">
            <td class="mono">${escapeHtml(it.mes || '')}<div style="font-size:0.62rem;color:var(--text-muted);">${escapeHtml(obterTrimestreItemAuditoria(it))}</div></td>
            <td class="mono"><strong>${escapeHtml(it.numAviso || '')}</strong></td>
            <td><span class="badge badge-info">${escapeHtml(it.area || '')}</span></td>
            <td style="font-size:0.70rem;">${escapeHtml(it.tipo || '')}</td>
            <td class="mono" style="font-size:0.68rem;min-width:130px;">${escapeHtml(it.vigencia || '')}</td>
            <td class="mono" style="font-size:0.69rem;max-width:140px;">${escapeHtml(it.previsto || '')}</td>
            <td style="font-size:0.69rem;max-width:170px;">${escapeHtml(it.observado || '')}</td>
            <td class="mono" style="font-size:0.69rem;">${escapeHtml(it.desvio || '')}</td>
            <td style="font-size:0.68rem;max-width:130px;">${escapeHtml(it.fonte || '')}</td>
            <td style="font-size:0.68rem;max-width:190px;color:var(--text-muted);">${escapeHtml(it.diagnostico || '')}</td>
            <td>${stBadge}</td>
            ${editCells}
          </tr>`;
        }
        if (isMm) {
          return `<tr id="aud_row_${it.id}" class="${rowCls}">
            <td class="mono">${escapeHtml(it.dataBR || formatDateBR(it.data || ''))}<div style="font-size:0.62rem;color:var(--text-muted);">${escapeHtml(obterTrimestreItemAuditoria(it))}</div></td>
            <td><span class="badge badge-info">${escapeHtml(it.prazo || '')}</span></td>
            <td><strong>${escapeHtml(it.area || '')}</strong></td>
            <td style="font-size:0.70rem;font-weight:700;">${escapeHtml(it.parametro || '')}</td>
            <td style="font-size:0.68rem;max-width:185px;">${escapeHtml(it.previsto || '')}</td>
            <td style="font-size:0.68rem;max-width:185px;">${escapeHtml(it.observado || '')}</td>
            <td class="mono" style="font-size:0.68rem;">${escapeHtml(it.desvio || '')}</td>
            <td style="font-size:0.68rem;max-width:140px;">${escapeHtml(it.fonte || '')}</td>
            <td style="font-size:0.68rem;max-width:185px;color:var(--text-muted);">${escapeHtml(it.diagnostico || '')}</td>
            <td>${stBadge}</td>
            ${editCells}
          </tr>`;
        }
        return `<tr id="aud_row_${it.id}" class="${rowCls}">
          <td><span class="badge ${it.modulo === 'AVISOS' ? 'badge-warn' : 'badge-info'}">${escapeHtml(it.modulo === 'AVISOS' ? 'AVISO' : 'METEORO')}</span></td>
          <td class="mono">${escapeHtml(it.modulo === 'AVISOS' ? `${it.mes || ''} ${it.numAviso || ''}` : `${it.dataBR || ''} ${it.prazo || ''}`)}<div style="font-size:0.62rem;color:var(--text-muted);">${escapeHtml(obterTrimestreItemAuditoria(it))}</div></td>
          <td><strong>${escapeHtml(it.area || '')}</strong></td>
          <td style="font-size:0.69rem;">${escapeHtml(it.modulo === 'AVISOS' ? (it.tipo || '') : (it.parametro || ''))}</td>
          <td style="font-size:0.68rem;max-width:155px;">${escapeHtml(it.previsto || '')}</td>
          <td style="font-size:0.68rem;max-width:155px;">${escapeHtml(it.observado || '')}</td>
          <td style="font-size:0.67rem;max-width:170px;color:var(--text-muted);">${escapeHtml(it.diagnostico || '')}</td>
          <td>${stBadge}</td>
          ${editCells}
        </tr>`;
      }).join('') + (filtered.length > visible.length
        ? `<tr><td colspan="${colCount}" style="text-align:center;padding:8px;"><button class="btn btn-xs btn-primary" onclick="secAuditShowAll=true;renderizarAuditoriaIncorretos()">Mostrar todos os ${filtered.length} registros</button></td></tr>`
        : '');
    }

    function aplicarRevisaoEmMemoria(it, cls, jusIn, eviIn, revIn, revEmailIn = '') {
      let jus = String(jusIn || '').trim();
      let evi = String(eviIn || '').trim();
      const rev = String(revIn || '').trim() || auditReviewerSession.nome || 'CH-12.2';
      const revEmail = String(revEmailIn || auditReviewerSession.email || (typeof smmAuthSession !== 'undefined' ? smmAuthSession?.email : '') || '').trim().toLowerCase();
      if (!cls) return { ok: false, erro: 'Selecione uma Classificação Revisada.' };
      if (it.modulo === 'METEOROMARINHA' && cls !== 'INCORRETO') {
        if (jus.length < 5 || evi.length < 3) {
          return { ok: false, erro: `${it.dataBR || it.data} (${it.area}): informe Justificativa (mín. 5 chars) e Evidência (mín. 3 chars).` };
        }
      }
      if (!jus) jus = 'Revisão manual aprovada pelo analista';
      if (!evi) evi = 'Conferência técnica manual';

      it.classificacaoRevisada = cls;
      it.justificativa = jus;
      it.evidencia = evi;
      it.revisor = rev;
      it.revisorEmail = revEmail;
      it.statusAtual = cls === 'INCORRETO' ? 'INCORRETO' : `REVISADO (${cls})`;
      it.revisadoEm = new Date().toISOString();

      let runAtualizada = false;
      const run = (sectionData.runs || []).find(r =>
        (it.runId && r.id === it.runId) || (r.tipo === it.modulo && r.periodo === it.periodo)
      );
      if (run && Array.isArray(run.rows)) {
        if (it.modulo === 'AVISOS') {
          const rw = run.rows.find(x =>
            normNumAvisoCurto(x.numAviso) === normNumAvisoCurto(it.numAviso) &&
            normTxtSemAcento(x.area) === normTxtSemAcento(it.area)
          );
          if (rw) {
            if (!rw.origVeredito) rw.origVeredito = rw.veredito;
            if (rw.origNota === undefined) rw.origNota = rw.nota || '';
            rw.veredito = cls;
            rw.nota = `REVISÃO TÉCNICA (${rev}): ${jus} [${evi}]`;
            rw.revisadoPor = rev;
            runAtualizada = true;
            if (currentAvisosRun?.id === run.id) renderizarResultadoAvisos(run);
          }
        } else {
          const rw = run.rows.find(x =>
            String(x.data || '').slice(0, 10) === String(it.data || '').slice(0, 10) &&
            String(x.prazo || '').toUpperCase() === String(it.prazo || '').toUpperCase() &&
            normTxtSemAcento(x.area) === normTxtSemAcento(it.area)
          );
          if (rw) {
            if (!rw.origPrevisao) rw.origPrevisao = rw.previsao;
            if (!rw.origVeredito) rw.origVeredito = rw.veredito;
            if (!rw.origObsTexto) rw.origObsTexto = rw.obsTexto;
            if (rw.origSgq === undefined) rw.origSgq = { c: rw.sgqC, a: rw.sgqA, i: rw.sgqI, n: rw.sgqN };
            const siglaParam = MAPA_PARAM_METEORO_SIGLA[normTxtSemAcento(it.parametro)];
            const conc = MAPA_CLS_CONCEITO[cls] || 'C';
            if (siglaParam) {
              if (Array.isArray(rw.paramDetalhes)) {
                const pd = rw.paramDetalhes.find(x => String(x?.sigla || '').toUpperCase() === String(siglaParam).toUpperCase());
                if (pd) {
                  if (!pd.origClassificacao) pd.origClassificacao = pd.classificacao;
                  pd.classificacao = cls;
                  pd.revisadoManual = cls !== 'INCORRETO';
                  pd.confirmadoManual = cls === 'INCORRETO';
                  pd.revisaoResumo = `${rev}: ${jus} [${evi}]`;
                }
              }
              const pMap = parsearMapaParametrosMeteoro(rw.previsao);
              if (siglaParam in pMap) {
                pMap[siglaParam] = conc;
                rw.previsao = serializarMapaParametrosMeteoro(pMap);
                recalcularResumoLinhaMeteoro(rw);
              } else {
                rw.veredito = cls;
              }
            } else {
              rw.veredito = cls;
            }
            rw.notaRevisao = `REVISÃO TÉCNICA (${rev}): ${jus} [${evi}]`;
            runAtualizada = true;
            if (currentMeteoroRun?.id === run.id) renderizarResultadoMeteoro(run);
          }
        }
      }
      return { ok: true, runAtualizada };
    }

    async function aplicarRevisaoAuditoriaIncorreto(id) {
      const revAuth = obterRevisorAutenticadoCH122();
      if (!revAuth.autorizado) {
        mostrarToast(`🔒 ${revAuth.motivo}`);
        return;
      }
      if (!auditReviewerSession.ativo) {
        mostrarToast('🔒 Clique em "✍️ Iniciar Revisão Técnica" primeiro.');
        return;
      }
      const it = (sectionData.auditoriaIncorretos || []).find(x => x.id === id);
      if (!it) return;
      const cls = (document.getElementById(`aud_cls_${id}`)?.value || '').trim().toUpperCase();
      const jus = (document.getElementById(`aud_jus_${id}`)?.value || '').trim();
      const evi = (document.getElementById(`aud_evi_${id}`)?.value || '').trim();
      const res = aplicarRevisaoEmMemoria(it, cls, jus, evi, revAuth.nome, revAuth.email);
      if (!res.ok) {
        mostrarToast(`⚠️ ${res.erro}`);
        return;
      }
      delete auditReviewerSession.drafts[id];
      await salvarDadosSecaoNuvem();
      renderizarAuditoriaIncorretos();
      if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('auditoria', { tipo: it.modulo, skipAuditRender: true, skipAuditRebuild: true });
      else if (typeof atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') atualizarGraficosEFichasSgqPosComparacaoSMM();
      else {
        renderizarHistoricoRodadasSecao();
        if (document.getElementById('secSubGraficos')?.classList.contains('active')) renderizarGraficosSgq();
      }
      mostrarToast(`✅ Revisão de ${revAuth.nome} aplicada (${cls})${res.runAtualizada ? ' e IAAMT/SGQ recalculados!' : '!'}`);
    }

    async function aplicarLoteAuditoriaIncorretos(fecharApos = false) {
      const revAuth = obterRevisorAutenticadoCH122();
      if (!revAuth.autorizado) {
        mostrarToast(`🔒 ${revAuth.motivo}`);
        return;
      }
      if (!auditReviewerSession.ativo) {
        mostrarToast('🔒 Clique em "✍️ Iniciar Revisão Técnica" primeiro.');
        return;
      }
      const entradas = Object.entries(auditReviewerSession.drafts || {}).filter(([, d]) => d && d.cls);
      if (!entradas.length) {
        garantirListaAuditoriaIncorretos();
        if (fecharApos) auditReviewerSession = { ativo: false, nome: '', email: '', drafts: {} };
        renderizarAuditoriaIncorretos();
        renderizarHistoricoRodadasSecao();
        if (document.getElementById('secSubGraficos')?.classList.contains('active')) renderizarGraficosSgq();
        mostrarToast(fecharApos ? '🔒 Sessão encerrada. Nenhuma alteração pendente.' : '🔎 Verificação concluída — nenhuma alteração pendente no rascunho.');
        return;
      }
      let aplicados = 0;
      const erros = [];
      entradas.forEach(([itemId, d]) => {
        const it = (sectionData.auditoriaIncorretos || []).find(x => x.id === itemId);
        if (!it) { delete auditReviewerSession.drafts[itemId]; return; }
        const res = aplicarRevisaoEmMemoria(it, d.cls, d.jus, d.evi, revAuth.nome, revAuth.email);
        if (res.ok) {
          aplicados++;
          delete auditReviewerSession.drafts[itemId];
        } else {
          erros.push(res.erro);
        }
      });
      if (aplicados > 0) {
        await salvarDadosSecaoNuvem();
        if (typeof registrarAuditLogSMM === 'function') {
          registrarAuditLogSMM('AUDITORIA_SGQ', 'APLICAR_LOTE', `${aplicados} item(ns)`, `Aplicou ${aplicados} revisão(ões) em lote por ${revAuth.nome} (${revAuth.email})`);
        }
        if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('auditoria', { skipAuditRender: true, skipAuditRebuild: true });
        else if (typeof atualizarGraficosEFichasSgqPosComparacaoSMM === 'function') atualizarGraficosEFichasSgqPosComparacaoSMM();
        else {
          renderizarHistoricoRodadasSecao();
          if (document.getElementById('secSubGraficos')?.classList.contains('active')) renderizarGraficosSgq();
        }
      }
      const nomeSalvo = revAuth.nome;
      if (fecharApos && erros.length === 0) {
        auditReviewerSession = { ativo: false, nome: '', email: '', drafts: {} };
      }
      renderizarAuditoriaIncorretos();
      if (erros.length) {
        mostrarToast(`⚠️ ${aplicados} aplicada(s); ${erros.length} pendente(s) por validação: ${erros[0]}`);
      } else {
        mostrarToast(`✅ ${aplicados} revisão(ões) aplicada(s) por ${nomeSalvo} e índices IAAMT/SGQ recalculados!${fecharApos ? ' Sessão encerrada.' : ''}`);
      }
    }

    async function reverterRevisaoAuditoriaIncorreto(id) {
      const revAuth = obterRevisorAutenticadoCH122();
      if (!revAuth.autorizado) {
        mostrarToast(`🔒 ${revAuth.motivo}`);
        return;
      }
      if (!auditReviewerSession.ativo) {
        mostrarToast('🔒 Clique em "✍️ Iniciar Revisão Técnica" primeiro.');
        return;
      }
      const it = (sectionData.auditoriaIncorretos || []).find(x => x.id === id);
      if (!it) return;
      it.statusAtual = 'INCORRETO';
      it.classificacaoRevisada = '';
      it.justificativa = '';
      it.evidencia = '';
      it.revisor = '';
      it.revisorEmail = '';
      it.revisadoEm = '';

      const run = (sectionData.runs || []).find(r =>
        (it.runId && r.id === it.runId) || (r.tipo === it.modulo && r.periodo === it.periodo)
      );
      if (run && Array.isArray(run.rows)) {
        if (it.modulo === 'AVISOS') {
          const rw = run.rows.find(x =>
            normNumAvisoCurto(x.numAviso) === normNumAvisoCurto(it.numAviso) &&
            normTxtSemAcento(x.area) === normTxtSemAcento(it.area)
          );
          if (rw && rw.origVeredito) {
            rw.veredito = rw.origVeredito;
            rw.nota = rw.origNota || '';
            delete rw.revisadoPor;
            if (currentAvisosRun?.id === run.id) renderizarResultadoAvisos(run);
          }
        } else {
          const rw = run.rows.find(x =>
            String(x.data || '').slice(0, 10) === String(it.data || '').slice(0, 10) &&
            String(x.prazo || '').toUpperCase() === String(it.prazo || '').toUpperCase() &&
            normTxtSemAcento(x.area) === normTxtSemAcento(it.area)
          );
          if (rw) {
            const siglaParam = MAPA_PARAM_METEORO_SIGLA[normTxtSemAcento(it.parametro)];
            let restoredFromParam = false;
            if (siglaParam && Array.isArray(rw.paramDetalhes)) {
              const pd = rw.paramDetalhes.find(x => String(x?.sigla || '').toUpperCase() === String(siglaParam).toUpperCase());
              if (pd) {
                pd.classificacao = pd.origClassificacao || 'INCORRETO';
                delete pd.origClassificacao;
                delete pd.revisadoManual;
                delete pd.confirmadoManual;
                delete pd.revisaoResumo;
                const pMap = parsearMapaParametrosMeteoro(rw.previsao);
                if (siglaParam in pMap) {
                  pMap[siglaParam] = MAPA_CLS_CONCEITO[String(pd.classificacao || '').toUpperCase()] || 'I';
                  rw.previsao = serializarMapaParametrosMeteoro(pMap);
                  recalcularResumoLinhaMeteoro(rw);
                  restoredFromParam = true;
                }
              }
            }
            if (!restoredFromParam && rw.origVeredito) {
              if (rw.origPrevisao) rw.previsao = rw.origPrevisao;
              if (rw.origObsTexto) rw.obsTexto = rw.origObsTexto;
              if (rw.origSgq) { rw.sgqC = rw.origSgq.c; rw.sgqA = rw.origSgq.a; rw.sgqI = rw.origSgq.i; rw.sgqN = rw.origSgq.n; }
              rw.veredito = rw.origVeredito;
            }
            if (!Array.isArray(rw.paramDetalhes) || !rw.paramDetalhes.some(x => x?.revisadoManual || x?.confirmadoManual)) {
              delete rw.notaRevisao;
            }
            if (currentMeteoroRun?.id === run.id) renderizarResultadoMeteoro(run);
          }
        }
      }

      await salvarDadosSecaoNuvem();
      if (typeof registrarAuditLogSMM === 'function') {
        registrarAuditLogSMM('AUDITORIA_SGQ', 'REVERTER_REVISAO', String(it.numAviso || it.data || id), `Reverteu revisão para INCORRETO original por ${revAuth.nome} (${revAuth.email})`);
      }
      if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('auditoria', { tipo: it.modulo, skipAuditRender: true, skipAuditRebuild: true });
      else {
        renderizarAuditoriaIncorretos();
        if (typeof renderizarSubAbaAuditoriaCompV50 === 'function') renderizarSubAbaAuditoriaCompV50(it.modulo);
        renderizarHistoricoRodadasSecao();
        if (document.getElementById('secSubGraficos')?.classList.contains('active')) renderizarGraficosSgq();
        if (typeof sincronizarQuadroTrimestralDestacadoV50 === 'function') sincronizarQuadroTrimestralDestacadoV50();
      }
      mostrarToast(`↩️ Revisão revertida para INCORRETO original por ${revAuth.nome}.`);
    }

    function exportarRevisoesTecnicasXLS(modulo) {
      garantirListaAuditoriaIncorretos();
      const itens = (sectionData.auditoriaIncorretos || []).filter(x => x.modulo === modulo);
      if (!itens.length) { mostrarToast('⚠️ Não há registros de auditoria para este módulo.'); return; }
      const isAv = modulo === 'AVISOS';
      const superHead = isAv
        ? '<tr><th colspan="11" style="background:#0A192F;color:#FFFFFF;font-size:12px;">DADOS AUTOMÁTICOS DO SISTEMA — AVISOS INCORRETOS (NÃO PRECISA DIGITAR — APENAS CONSULTE)</th><th colspan="4" style="background:#B45309;color:#FFFFFF;font-size:11px;">PREENCHA AQUI APENAS SE FOR REVISAR ESTA LINHA (DEIXE EM BRANCO PARA MANTER INCORRETO)</th></tr>'
        : '<tr><th colspan="10" style="background:#0A192F;color:#FFFFFF;font-size:12px;">DADOS AUTOMÁTICOS DO SISTEMA (NÃO PRECISA DIGITAR — APENAS CONSULTE)</th><th colspan="4" style="background:#B45309;color:#FFFFFF;font-size:11px;">PREENCHA AQUI APENAS SE FOR REVISAR ESTA LINHA (DEIXE EM BRANCO PARA MANTER INCORRETO)</th></tr>';
      const cols = isAv
        ? ['Mes','Numero_Aviso','Area_Avaliada','Tipo_Aviso','Vigencia_Inicio_Validade','Valor_Previsto','Valor_Observado','Desvio','Fonte_Atual','Diagnostico_Automatico','Status_Atual','Classificacao_Revisada','Justificativa_Tecnica','Evidencia_Fonte_Comprobatoria','Revisor_Responsavel']
        : ['Data_Validacao','Prazo','Area_Maritima','Parametro','Previsao_Emitida','Observado_Real','Desvio','Fonte_Atual','Diagnostico_Automatico','Status_Atual','Classificacao_Revisada','Justificativa_Tecnica_Obrigatoria','Evidencia_Fonte_Comprobatoria','Revisor_Responsavel'];
      const sysCols = isAv ? 11 : 10;
      const headRow = '<tr>' + cols.map((c, idx) => `<th style="background:${idx < sysCols - 1 ? '#1B365D' : idx === sysCols - 1 ? '#990000' : '#D97706'};color:#FFFFFF;padding:5px;border:1px solid #cbd5e1;">${c}</th>`).join('') + '</tr>';
      const bodyRows = itens.map(it => {
        const isRev = String(it.statusAtual || '').startsWith('REVISADO');
        const vals = isAv
          ? [it.mes, it.numAviso, it.area, it.tipo, it.vigencia, it.previsto, it.observado, it.desvio, it.fonte, it.diagnostico, it.statusAtual, it.classificacaoRevisada, it.justificativa, it.evidencia, it.revisor]
          : [it.dataBR || formatDateBR(it.data), it.prazo, it.area, it.parametro, it.previsto, it.observado, it.desvio, it.fonte, it.diagnostico, it.statusAtual, it.classificacaoRevisada, it.justificativa, it.evidencia, it.revisor];
        return '<tr>' + vals.map((v, idx) => {
          let bg = '#F1F5F9', fg = '#0F172A', fw = 'normal';
          if (idx === sysCols - 1) { bg = isRev ? '#E2EFDA' : '#FCE4D6'; fg = isRev ? '#274E13' : '#990000'; fw = 'bold'; }
          else if (idx >= sysCols) { bg = isRev ? '#E2EFDA' : '#FFFBEB'; }
          return `<td style="background:${bg};color:${fg};font-weight:${fw};border:1px solid #cbd5e1;padding:4px;">${escapeHtml(v || '')}</td>`;
        }).join('') + '</tr>';
      }).join('');
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>REVISOES_TECNICAS_AUDITORIA</title></head><body><table border="1" cellspacing="0" cellpadding="3" style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:11px;">${superHead}${headRow}${bodyRows}</table></body></html>`;
      baixarArquivo(`REVISOES_TECNICAS_AUDITORIA_${modulo}.xls`, html, 'application/vnd.ms-excel;charset=utf-8');
    }

    function exportarRelatorioGeralIncorretosHTML() {
      garantirListaAuditoriaIncorretos();
      const itens = sectionData.auditoriaIncorretos || [];
      const pend = itens.filter(x => !String(x.statusAtual || '').startsWith('REVISADO')).length;
      const rev = itens.length - pend;
      const byDiag = {};
      itens.forEach(x => { const k = String(x.diagnostico || 'OUTROS').split('(')[0].trim(); byDiag[k] = (byDiag[k] || 0) + 1; });
      const diagRows = Object.entries(byDiag).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td style="text-align:center;font-weight:bold;">${v}</td></tr>`).join('');
      const allRows = itens.map(x => `<tr><td>${escapeHtml(x.modulo)}</td><td>${escapeHtml(x.modulo === 'AVISOS' ? `${x.mes} ${x.numAviso}` : `${x.dataBR} ${x.prazo}`)}</td><td>${escapeHtml(x.area)}</td><td>${escapeHtml(x.modulo === 'AVISOS' ? x.tipo : x.parametro)}</td><td>${escapeHtml(x.previsto)}</td><td>${escapeHtml(x.observado)}</td><td>${escapeHtml(x.diagnostico)}</td><td style="font-weight:bold;">${escapeHtml(x.statusAtual)}</td><td>${escapeHtml(x.justificativa || '')}</td><td>${escapeHtml(x.revisor || '')}</td></tr>`).join('');
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>SMM/CHM — Relatório Geral de Incorretos</title><style>body{font-family:Arial,sans-serif;padding:18px;background:#f8fafc;color:#0f172a;}h1,h2{color:#0a192f;}table{width:100%;border-collapse:collapse;font-size:11px;margin:10px 0 20px;}th{background:#1b365d;color:#fff;padding:6px;border:1px solid #cbd5e1;}td{padding:5px;border:1px solid #cbd5e1;}</style></head><body><h1>SMM/CHM — Relatório Geral de Auditoria de Incorretos</h1><p>Gerado em ${new Date().toLocaleString('pt-BR')} • Total: <b>${itens.length}</b> • Pendentes: <b>${pend}</b> • Revisados: <b>${rev}</b></p><h2>Resumo por Diagnóstico</h2><table style="max-width:680px;"><thead><tr><th>Diagnóstico</th><th>Qtd.</th></tr></thead><tbody>${diagRows}</tbody></table><h2>Lista Completa (Avisos + Meteoromarinha)</h2><table><thead><tr><th>Módulo</th><th>Ref.</th><th>Área</th><th>Tipo/Parâm.</th><th>Previsto</th><th>Observado</th><th>Diagnóstico</th><th>Status</th><th>Justificativa</th><th>Revisor</th></tr></thead><tbody>${allRows}</tbody></table></body></html>`;
      baixarArquivo(`RELATORIO_GERAL_INCORRETOS_SMM_${formatDateISO(new Date())}.html`, html, 'text/html;charset=utf-8');
    }

    // =========================================================================
    // MÓDULO: GRÁFICOS & RELATÓRIOS SGQ (TRIMESTRAIS, POR ÁREA, PREVISORES, PLURIANUAL)
    // =========================================================================
    const HIST_FIXO_METEORO_SGQ = [
      { ano: 2020, sgq24: 0.962, sgq48: 0.916, c24: 0.941, c48: 0.895, a24: 0.021, a48: 0.021, i24: 0.038, i48: 0.084 },
      { ano: 2021, sgq24: 0.971, sgq48: 0.958, c24: 0.948, c48: 0.932, a24: 0.023, a48: 0.026, i24: 0.029, i48: 0.042 },
      { ano: 2022, sgq24: 0.975, sgq48: 0.980, c24: 0.952, c48: 0.955, a24: 0.023, a48: 0.025, i24: 0.025, i48: 0.020 },
      { ano: 2023, sgq24: 0.978, sgq48: 0.985, c24: 0.954, c48: 0.958, a24: 0.024, a48: 0.027, i24: 0.022, i48: 0.015 },
      { ano: 2024, sgq24: 0.979, sgq48: 0.988, c24: 0.955, c48: 0.960, a24: 0.024, a48: 0.028, i24: 0.021, i48: 0.012 }
    ];

    function obterTrimestreSgq(mesNum) {
      const m = parseInt(mesNum, 10);
      if (m === 12 || m === 1 || m === 2) return '1º TRI';
      if (m === 3 || m === 4 || m === 5) return '2º TRI';
      if (m === 6 || m === 7 || m === 8) return '3º TRI';
      return '4º TRI';
    }

    function obterAnoCicloSgq(anoNum, mesNum) {
      const a = parseInt(anoNum, 10) || 2026;
      const m = parseInt(mesNum, 10) || 1;
      return m === 12 ? a + 1 : a;
    }

    function classificarFenomenoAviso(tipo) {
      const t = normTxtSemAcento(tipo);
      if (/SUBTROPICAL|CICLONE/.test(t)) return 'SUBTROPICAL';
      if (/VISIBILIDADE|NEVOEIRO/.test(t)) return 'BAIXA VISIBILIDADE';
      if (/RESSACA/.test(t)) return 'RESSACA';
      if (/MAR|ONDA/.test(t)) return 'MAR / ONDA';
      return 'VENTO';
    }

    function obterSignificadoSiglaSgq(texto = '') {
      const norm = (typeof normTxtSemAcento === 'function'
        ? normTxtSemAcento(texto)
        : String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      ).toUpperCase().trim();
      if (!norm) return null;

      const feidMeta = typeof obterMetasFeidSMM === 'function'
        ? obterMetasFeidSMM()
        : { feidRef: 'FEID 12-01/2024', IAAMT: 85, IAMET24: 95, IAMET48: 95, ITRMET: 95, ITREC: 98, IGSC: 90 };
      const feidRefs = typeof obterRefsFeidSMM === 'function'
        ? obterRefsFeidSMM()
        : { IAAMT: feidMeta.feidRef, IAMET24: 'FEID 12-01/2009', IAMET48: 'FEID 12-10/2010', ITRMET: 'FEID 12-02/2024', ITREC: 'FEID 10-02/2016', IGSC: 'FEID 10-01/2021' };
      const cAvSig = typeof obterCriteriosFeidAtivosSMM === 'function' ? obterCriteriosFeidAtivosSMM('IAAMT') : {};
      const wCSig = Number.isFinite(Number(cAvSig.pesoCorreto)) ? Number(cAvSig.pesoCorreto) : 1.0;
      const wASig = Number.isFinite(Number(cAvSig.pesoAceitavel)) ? Number(cAvSig.pesoAceitavel) : 0.7;
      const avNumTxt = cAvSig.incluirAceitavelNoIndice === false ? 'Correto' : 'Correto + Aceitável';
      const avDenTxt = cAvSig.incluirNaoObservadoNoDenominador ? 'Total (incl. N/O)' : 'Avaliados';

      if (/\bIAAMT\b/.test(norm)) {
        return {
          sigla: 'IAAMT',
          titulo: 'IAAMT — Índice de Assertividade dos Avisos de Mau Tempo',
          texto: `Fórmula: (${avNumTxt}) / ${avDenTxt} × 100%.\nMeta oficial ${feidRefs.IAAMT}: ≥ ${feidMeta.IAAMT}%.`
        };
      }
      if (/SCORE\s*PONDERADO|MEDIA\s*PONDERADA/.test(norm)) {
        return {
          sigla: 'SCORE PONDERADO',
          titulo: 'Score Ponderado (Média Ponderada)',
          texto: `Fórmula: (Correto × ${wCSig.toFixed(1).replace('.', ',')} + Aceitável × ${wASig.toFixed(1).replace('.', ',')}) / ${avDenTxt} × 100%.\nAtribui peso ${wCSig.toFixed(1).replace('.', ',')} para acerto exato (Correto) e peso ${wASig.toFixed(1).replace('.', ',')} para acerto na faixa de tolerância (Aceitável).`
        };
      }
      if (/\bTAE\b/.test(norm)) {
        return {
          sigla: 'TAE',
          titulo: 'TAE — Taxa de Acerto Estrito',
          texto: `Fórmula: Correto / ${avDenTxt} × 100%.\nMede somente acertos exatos (sem contar a faixa Aceitável de tolerância).`
        };
      }
      if (/\bIDT\b/.test(norm)) {
        return {
          sigla: 'IDT',
          titulo: 'IDT — Índice de Dependência de Tolerância',
          texto: 'Fórmula: Aceitável / (Correto + Aceitável) × 100%.\nIndica o quanto da assertividade do previsor depende de margem de tolerância (quanto menor, maior a precisão estrita).'
        };
      }
      if (/INDICE\s*SGQ|\bSGQ\b/.test(norm)) {
        return {
          sigla: 'SGQ',
          titulo: 'Índice SGQ — Sistema de Gestão da Qualidade',
          texto: `Fórmula definida nas FEIDs ${feidRefs.IAMET24} (24H) e ${feidRefs.IAMET48} (48H).\nMeta oficial SGQ: ≥ ${feidMeta.IAMET24}% (24H) / ≥ ${feidMeta.IAMET48}% (48H).`
        };
      }
      if (/\bFEID\b/.test(norm)) {
        return {
          sigla: 'FEID',
          titulo: 'FEID — Ficha de Especificação de Indicador de Desempenho',
          texto: `Documentos normativos oficiais (${feidRefs.IAAMT}, ${feidRefs.IAMET24}, ${feidRefs.IAMET48}, ${feidRefs.ITRMET}, ${feidRefs.ITREC}, ${feidRefs.IGSC}) editáveis no Painel do Comando.`
        };
      }
      return null;
    }
    if (typeof globalThis !== 'undefined') globalThis.obterSignificadoSiglaSgq = obterSignificadoSiglaSgq;
    if (typeof window !== 'undefined') window.obterSignificadoSiglaSgq = obterSignificadoSiglaSgq;

    function renderSvgLegend(series) {
      return `<div class="sgq-legend">${series.map(s => {
        const sig = obterSignificadoSiglaSgq(s.name);
        if (sig) {
          return `<span class="sgq-legend-item has-sigla-help" tabindex="0" data-sigla-title="${escapeHtml(sig.titulo)}" data-sigla-body="${escapeHtml(sig.texto)}"><span class="sgq-dot" style="background:${s.color};"></span>${escapeHtml(s.name)}</span>`;
        }
        return `<span class="sgq-legend-item"><span class="sgq-dot" style="background:${s.color};"></span>${escapeHtml(s.name)}</span>`;
      }).join('')}</div>`;
    }

    function obterExplicacaoGraficoSgq(origKey = '', title = '', subtitle = '') {
      const raw = `${origKey || ''} ${title || ''}`.trim();
      const norm = (typeof normTxtSemAcento === 'function'
        ? normTxtSemAcento(raw)
        : raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      ).toUpperCase();
      const tit = String(title || origKey || 'Gráfico SGQ').trim();

      const feidExp = typeof obterMetasFeidSMM === 'function'
        ? obterMetasFeidSMM()
        : { feidRef: 'FEID 12-01/2024', IAAMT: 85, IAMET24: 95, IAMET48: 95 };
      const feidExpRefs = typeof obterRefsFeidSMM === 'function'
        ? obterRefsFeidSMM()
        : { IAAMT: feidExp.feidRef, IAMET24: 'FEID 12-01/2009', IAMET48: 'FEID 12-10/2010' };
      const cAvExp = typeof obterCriteriosFeidAtivosSMM === 'function' ? obterCriteriosFeidAtivosSMM('IAAMT') : {};
      const wCExp = (Number.isFinite(Number(cAvExp.pesoCorreto)) ? Number(cAvExp.pesoCorreto) : 1.0).toFixed(1).replace('.', ',');
      const wAExp = (Number.isFinite(Number(cAvExp.pesoAceitavel)) ? Number(cAvExp.pesoAceitavel) : 0.7).toFixed(1).replace('.', ',');

      if (norm.includes('EVOLUCAO PLURIANUAL') && norm.includes('IAAMT ANUAL')) {
        return {
          titulo: 'Evolução Plurianual — IAAMT vs TAE vs Score',
          texto: `• Ciclos SGQ: Dezembro pertence ao 1º Trimestre do ciclo seguinte (ex.: Dez/2026 entra no Ciclo 2027).\n• IAAMT Anual (azul): meta ${feidExpRefs.IAAMT} ≥ ${feidExp.IAAMT}% (conforme fórmula ativa da FEID).\n• TAE Estrito (verde): acerto cravado (Correto), sem tolerância.\n• Score Ponderado (roxo): (Correto × ${wCExp} + Aceitável × ${wAExp}) / base × 100%.`
        };
      }
      if (norm.includes('COMPARATIVO TRIMESTRAL DO IAAMT POR ANO')) {
        return {
          titulo: 'Comparativo Trimestral do IAAMT por Ciclo',
          texto: `Compara lado a lado o IAAMT (Correto + Aceitável) dos 4 trimestres (1TRIM DEZ–FEV, 2TRIM MAR–MAI, 3TRIM JUN–AGO, 4TRIM SET–NOV) ao longo dos ciclos frente à meta de ${feidExp.IAAMT}%.`
        };
      }
      if (norm.includes('AVALIACAO QUANTITATIVA TRIMESTRAL')) {
        return {
          titulo: 'Avaliação Quantitativa Trimestral (FEID)',
          texto: 'Quantidade absoluta de Avisos de Mau Tempo classificados como Correto, Aceitável, Incorreto e Não Observado em cada trimestre da janela.'
        };
      }
      if (norm.includes('CORRETO + ACEITAVEL') && norm.includes('IAAMT')) {
        return {
          titulo: 'Conformidade Trimestral — IAAMT (%)',
          texto: `Percentual oficial de assertividade trimestral: Correto + Aceitável (%) comparado ao percentual de Incorreto (%) frente à meta ${feidExp.feidRef} ≥ ${feidExp.IAAMT}%.`
        };
      }
      if (norm.includes('INDICES SGQ POR AREA')) {
        return {
          titulo: 'Índices SGQ por Área (METAREA V)',
          texto: 'Compara IAAMT (C+A), TAE Estrito (somente Correto) e Score Ponderado (C×1,0 + A×0,7) por área marítima no período filtrado.'
        };
      }
      if (norm.includes('DISTRIBUICAO DE AVISOS POR FENOMENO E AREA')) {
        return {
          titulo: 'Avisos por Fenômeno e Área',
          texto: 'Distribuição empilhada dos avisos emitidos por tipo de fenômeno (Vento, Mar/Onda, Ressaca, Baixa Visibilidade e Subtropical) em cada área.'
        };
      }
      if (norm.includes('AVALIACOES FEID POR AREA')) {
        return {
          titulo: 'Avaliações FEID por Área',
          texto: 'Totais absolutos de Avisos Correto, Aceitável, Incorreto e Não Observado agrupados por área marítima.'
        };
      }
      if (norm.startsWith('AVALIACAO -') || norm.includes('AVALIACAO - ')) {
        return {
          titulo: tit,
          texto: `Proporção percentual entre Correto, Aceitável, Incorreto e Não Observado neste recorte. Meta FEID para (Correto + Aceitável): ≥ ${feidExp.IAAMT}%.`
        };
      }
      if (norm.includes('INDICE DE ASSERTIVIDADE TRIMESTRAL SGQ')) {
        return {
          titulo: 'Assertividade Trimestral — Meteoromarinha (24H vs 48H)',
          texto: `Soma os parâmetros individuais avaliados (WW, Vdd, Vff, OndD, OndH, Vis) em 24H e 48H. Meta oficial SGQ: ≥ ${feidExp.IAMET24}% (24H) / ≥ ${feidExp.IAMET48}% (48H) de (C+A). Em 48H, Tempo Presente e Visibilidade são Não Observados (N).`
        };
      }
      if (norm.includes('BOLETIM 24H POR TRIMESTRE') || norm.includes('BOLETIM 48H POR TRIMESTRE')) {
        const prz = norm.includes('48H') ? '48H' : '24H';
        const mPrz = prz === '48H' ? feidExp.IAMET48 : feidExp.IAMET24;
        return {
          titulo: `Boletim ${prz} por Trimestre`,
          texto: `Conformidade trimestral do prazo ${prz} no Meteoromarinha: (Correto + Aceitável) vs Incorreto sobre parâmetros observados. Meta oficial: ≥ ${mPrz}%.`
        };
      }
      if (norm.includes('INDICE SGQ LIQUIDO') && norm.includes('AREA MARITIMA')) {
        return {
          titulo: 'Índice SGQ Líquido por Área Marítima (24H vs 48H)',
          texto: `Desempenho (C+A) por área METAREA V (Alfa a Sul Oceânica) comparando boletins de 24H e 48H frente à meta de ${feidExp.IAMET24}%.`
        };
      }
      if (norm.includes('CONFORMIDADE (C+A) POR PARAMETRO METEOROLOGICO')) {
        return {
          titulo: 'Conformidade por Parâmetro Meteorológico',
          texto: 'Mostra o percentual (C+A) em 24H e 48H de cada parâmetro: Tempo Presente (WW), Direção/Força do Vento (Vdd/Vff), Direção/Altura da Onda (OndD/OndH) e Visibilidade (Vis).'
        };
      }
      if (norm.includes('COMPARATIVO DE PRECISAO POR PREVISOR')) {
        return {
          titulo: 'Precisão por Previsor — TAE vs Tolerância',
          texto: 'Compara para cada previsor o Acerto Estrito (%C) versus Tolerância (%A), cuja soma forma o Índice SGQ (C+A), evidenciando quem mais depende da faixa de tolerância.'
        };
      }
      if (norm.includes('EVOLUCAO HISTORICA PLURIANUAL DO INDICE SGQ')) {
        return {
          titulo: 'Evolução Histórica Plurianual — Meteoromarinha',
          texto: 'Série anual comparando o Índice SGQ (C+A) de 24H e 48H ao longo dos anos frente à meta oficial de 95%.'
        };
      }
      if (norm.includes('ESTATISTICA MENSAL') && norm.includes('ATENDIMENTO')) {
        return {
          titulo: 'Estatística Mensal — Central de Atendimento',
          texto: 'Volume mensal de atendimentos realizados pela CH-12.2 e cumprimento do prazo de resposta aos solicitantes.'
        };
      }
      if (norm.includes('ARQUIVOS FORNECIDOS POR PRODUTO')) {
        return {
          titulo: 'Arquivos Fornecidos por Produto',
          texto: 'Quantitativo de documentos entregues ao público/navios por categoria (Avisos, Meteoromarinha, SHIP, Detalhes, Cartas e CNPA).'
        };
      }
      if (norm.includes('ALERTAS CNPA')) {
        return {
          titulo: tit,
          texto: 'Avalia os Alertas CNPA emitidos quanto ao desfecho observado (SIM, PARCIAL ou NÃO) por trimestre do SGQ ou por fenômeno.'
        };
      }
      if (norm.includes('CONTROLE DE PESSOAL') || norm.includes('PRESENCA VS AUSENCIAS')) {
        return {
          titulo: tit,
          texto: 'Consolidação anual em Homem-Dia a partir do SITREP diário da Seção CH-12.2, separando presença efetiva (A Bordo / Svc SMM) de férias, recesso e afastamentos.'
        };
      }
      return {
        titulo: tit,
        texto: subtitle ? `${subtitle}. Compara os indicadores consolidados do período selecionado sem alterar os valores reais da tabela.` : 'Visualização consolidada dos indicadores calculados a partir dos registros do período selecionado.'
      };
    }

    function garantirSmartPopoverDOMV49() {
      if (typeof document === 'undefined' || !document.body) return null;
      let pop = document.getElementById('smmSmartPopoverV49');
      if (!pop) {
        pop = document.createElement('div');
        pop.id = 'smmSmartPopoverV49';
        pop.setAttribute('role', 'tooltip');
        pop.setAttribute('aria-hidden', 'true');
        document.body.appendChild(pop);
      }
      return pop;
    }

    function mostrarSmartPopoverV49(title, bodyText, anchorEl, opts = {}) {
      if (!bodyText || !anchorEl || typeof document === 'undefined') return;
      const pop = garantirSmartPopoverDOMV49();
      if (!pop) return;
      const icon = opts.icon || 'ⓘ';
      pop.innerHTML = `<strong>${escapeHtml(icon)} ${escapeHtml(title || 'Informação')}</strong><div class="smm-spop-body">${escapeHtml(bodyText)}</div>`;
      pop.classList.add('visible');
      pop.setAttribute('aria-hidden', 'false');
      const rect = anchorEl.getBoundingClientRect();
      const pw = pop.offsetWidth || 340;
      const ph = pop.offsetHeight || 96;
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
      let left = Math.min(vw - pw - 12, Math.max(10, rect.right - pw));
      if (opts.align === 'left' || rect.width > 120) {
        left = Math.min(vw - pw - 12, Math.max(10, rect.left));
      }
      const preferAbove = opts.preferAbove !== false;
      let top = preferAbove ? (rect.top - ph - 8) : (rect.bottom + 8);
      if (preferAbove && top < 10) top = Math.min(vh - ph - 10, rect.bottom + 8);
      if (!preferAbove && top + ph > vh - 10) top = Math.max(10, rect.top - ph - 8);
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(Math.max(10, top))}px`;
    }

    function esconderSmartPopoverV49() {
      if (typeof document === 'undefined') return;
      const pop = document.getElementById('smmSmartPopoverV49');
      if (!pop) return;
      pop.classList.remove('visible');
      pop.setAttribute('aria-hidden', 'true');
    }

    let smmSmartPopoverBoundV49 = false;
    function instalarSmartPopoverListenersV49() {
      if (smmSmartPopoverBoundV49 || typeof document === 'undefined') return;
      smmSmartPopoverBoundV49 = true;

      const handleOver = (ev) => {
        const tgt = ev?.target;
        if (!tgt) return;
        const infoBtn = tgt.closest?.('.sgq-chart-info-btn');
        if (infoBtn) {
          if (typeof esconderTooltipGuiaSMM === 'function') esconderTooltipGuiaSMM();
          mostrarSmartPopoverV49(
            infoBtn.getAttribute('data-chart-info-title') || 'Sobre este gráfico',
            infoBtn.getAttribute('data-chart-info-body') || '',
            infoBtn,
            { preferAbove: true, icon: 'ⓘ', align: 'right' }
          );
          return;
        }
        const legSigla = tgt.closest?.('.sgq-legend-item[data-sigla-body]');
        if (legSigla) {
          if (typeof esconderTooltipGuiaSMM === 'function') esconderTooltipGuiaSMM();
          mostrarSmartPopoverV49(
            legSigla.getAttribute('data-sigla-title') || 'Legenda SGQ',
            legSigla.getAttribute('data-sigla-body') || '',
            legSigla,
            { preferAbove: true, icon: '📖', align: 'left' }
          );
          return;
        }
        const thEl = tgt.closest?.('table.excel-doc-table th, .sec-table th');
        if (thEl && Number(thEl.getAttribute('colspan') || 1) === 1) {
          const sigTh = obterSignificadoSiglaSgq(thEl.textContent || '');
          if (sigTh) {
            if (typeof esconderTooltipGuiaSMM === 'function') esconderTooltipGuiaSMM();
            mostrarSmartPopoverV49(sigTh.titulo, sigTh.texto, thEl, { preferAbove: true, icon: '📖', align: 'left' });
            return;
          }
        }
        const audInp = tgt.closest?.('input[id^="aud_jus_"], input[id^="aud_evi_"]');
        if (audInp) {
          const val = String(audInp.value || '').trim();
          if (val) {
            if (typeof esconderTooltipGuiaSMM === 'function') esconderTooltipGuiaSMM();
            const isJus = String(audInp.id || '').startsWith('aud_jus_');
            mostrarSmartPopoverV49(
              isJus ? 'Justificativa Técnica (conteúdo completo)' : 'Evidência / Fonte (conteúdo completo)',
              val,
              audInp,
              { preferAbove: true, icon: '📝', align: 'left' }
            );
          }
        }
      };

      const handleOut = (ev) => {
        if (ev?.target?.closest?.('.sgq-chart-info-btn, .sgq-legend-item[data-sigla-body], table.excel-doc-table th, .sec-table th, input[id^="aud_jus_"], input[id^="aud_evi_"]')) {
          esconderSmartPopoverV49();
        }
      };

      document.addEventListener('mouseover', handleOver);
      document.addEventListener('focusin', handleOver);
      document.addEventListener('mouseout', handleOut);
      document.addEventListener('focusout', handleOut);
      document.addEventListener('scroll', esconderSmartPopoverV49, true);
      document.addEventListener('keydown', ev => { if (ev?.key === 'Escape') esconderSmartPopoverV49(); }, true);
    }

    let smmMetaDragInitDoneV496 = false;
    function instalarDragMetaGraficosSgqV496() {
      if (smmMetaDragInitDoneV496 || typeof document === 'undefined') return;
      smmMetaDragInitDoneV496 = true;

      let dragCtx = null;

      const calcSvgViewBoxX = (svg, clientX) => {
        const vb = String(svg.getAttribute('viewBox') || '0 0 620 270').trim().split(/\s+/).map(Number);
        const vbX = Number.isFinite(vb[0]) ? vb[0] : 0;
        const vbW = Number.isFinite(vb[2]) && vb[2] > 0 ? vb[2] : 620;
        const rect = svg.getBoundingClientRect();
        const rw = rect.width || 1;
        return vbX + ((clientX - rect.left) / rw) * vbW;
      };

      document.addEventListener('pointerdown', ev => {
        const lbl = ev?.target?.closest?.('.sgq-meta-drag-lbl');
        if (!lbl) return;
        const svg = lbl.closest?.('svg');
        if (!svg) return;
        ev.preventDefault();
        const chartKey = lbl.getAttribute('data-chart-key') || '';
        const my = parseFloat(lbl.getAttribute('data-meta-y') || '0') || 0;
        const minX = parseFloat(lbl.getAttribute('data-min-x') || '50') || 50;
        const maxX = parseFloat(lbl.getAttribute('data-max-x') || '580') || 580;
        const curM = String(lbl.getAttribute('transform') || '').match(/translate\(\s*([-\d.]+)/);
        const startPosX = curM ? parseFloat(curM[1]) : parseFloat(lbl.getAttribute('data-default-x') || String(maxX));
        const pointerStartX = calcSvgViewBoxX(svg, ev.clientX);
        lbl.classList.add('is-dragging');
        if (typeof esconderSmartPopoverV49 === 'function') esconderSmartPopoverV49();
        dragCtx = {
          g: lbl,
          svg,
          chartKey,
          my,
          minX,
          maxX,
          startPosX,
          pointerStartX,
          curX: startPosX,
          moved: false
        };
      });

      document.addEventListener('pointermove', ev => {
        if (!dragCtx) return;
        const pointerNowX = calcSvgViewBoxX(dragCtx.svg, ev.clientX);
        const nextX = Math.max(dragCtx.minX, Math.min(dragCtx.maxX, dragCtx.startPosX + (pointerNowX - dragCtx.pointerStartX)));
        if (Math.abs(nextX - dragCtx.startPosX) > 1.2) dragCtx.moved = true;
        dragCtx.curX = nextX;
        dragCtx.g.setAttribute('transform', `translate(${nextX.toFixed(1)}, ${dragCtx.my.toFixed(1)})`);
      });

      const endDrag = () => {
        if (!dragCtx) return;
        const ctx = dragCtx;
        dragCtx = null;
        ctx.g.classList.remove('is-dragging');
        if (!ctx.moved || !ctx.chartKey || typeof sectionData === 'undefined' || !sectionData) return;
        if (!sectionData.sgqLabelOverrides || typeof sectionData.sgqLabelOverrides !== 'object') {
          sectionData.sgqLabelOverrides = {};
        }
        const prevOv = sectionData.sgqLabelOverrides[ctx.chartKey] && typeof sectionData.sgqLabelOverrides[ctx.chartKey] === 'object'
          ? { ...sectionData.sgqLabelOverrides[ctx.chartKey] }
          : {};
        prevOv.metaLabelX = Number(ctx.curX.toFixed(1));
        sectionData.sgqLabelOverrides[ctx.chartKey] = prevOv;
        if (typeof salvarDadosSecaoNuvem === 'function') {
          salvarDadosSecaoNuvem({ silent: true }).catch(() => {});
        }
      };

      document.addEventListener('pointerup', endDrag);
      document.addEventListener('pointercancel', endDrag);

      document.addEventListener('dblclick', ev => {
        const lbl = ev?.target?.closest?.('.sgq-meta-drag-lbl');
        if (!lbl) return;
        ev.preventDefault();
        const chartKey = lbl.getAttribute('data-chart-key') || '';
        const my = parseFloat(lbl.getAttribute('data-meta-y') || '0') || 0;
        const defX = parseFloat(lbl.getAttribute('data-default-x') || '580') || 580;
        lbl.setAttribute('transform', `translate(${defX.toFixed(1)}, ${my.toFixed(1)})`);
        if (chartKey && typeof sectionData !== 'undefined' && sectionData?.sgqLabelOverrides?.[chartKey]) {
          delete sectionData.sgqLabelOverrides[chartKey].metaLabelX;
          if (!Object.keys(sectionData.sgqLabelOverrides[chartKey]).length) {
            delete sectionData.sgqLabelOverrides[chartKey];
          }
          if (typeof salvarDadosSecaoNuvem === 'function') {
            salvarDadosSecaoNuvem({ silent: true }).catch(() => {});
          }
        }
        if (typeof mostrarToast === 'function') mostrarToast('↺ Posição da etiqueta da meta restaurada.');
      });
    }
    if (typeof globalThis !== 'undefined') globalThis.instalarDragMetaGraficosSgqV496 = instalarDragMetaGraficosSgqV496;
    if (typeof window !== 'undefined') window.instalarDragMetaGraficosSgqV496 = instalarDragMetaGraficosSgqV496;

    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          instalarSmartPopoverListenersV49();
          instalarDragMetaGraficosSgqV496();
        });
      } else {
        instalarSmartPopoverListenersV49();
        instalarDragMetaGraficosSgqV496();
      }
    }

    function renderSvgChartCardHeader(title, subtitle = '', origTitleKey = '') {
      const safeTitle = escapeHtml(title);
      const keyAttr = escapeHtml(origTitleKey || title);
      const exp = obterExplicacaoGraficoSgq(origTitleKey || title, title, subtitle);
      return `<div class="sgq-chart-head" data-sgq-orig-key="${keyAttr}">
        <div class="sgq-chart-head-titles">
          <div class="sgq-chart-title">${safeTitle}</div>
          ${subtitle ? `<div class="sgq-chart-sub">${escapeHtml(subtitle)}</div>` : ''}
        </div>
        <div class="sgq-chart-actions sgq-no-export">
          <button type="button" class="sgq-chart-btn sgq-chart-info-btn" aria-label="Explicação do gráfico" data-chart-info-title="${escapeHtml(exp.titulo)}" data-chart-info-body="${escapeHtml(exp.texto)}">ⓘ</button>
          <button type="button" class="sgq-chart-btn" onclick="abrirEditorRotulosGraficoSgq(this)" title="Editar título, subtítulo, legendas e rótulos deste gráfico">✏️ Rótulos</button>
          <button type="button" class="sgq-chart-btn" onclick="copiarGraficoPng(this)" title="Copiar gráfico em formato plano 2D (PNG alta resolução) pronto para colar no Word/documento">📋 Copiar</button>
          <button type="button" class="sgq-chart-btn" onclick="baixarGraficoPng(this)" title="Baixar gráfico em formato plano 2D (PNG alta resolução)">🖼️ PNG</button>
        </div>
      </div>`;
    }

    function obterOverridesRotuloSgq(origTitle) {
      const map = sectionData?.sgqLabelOverrides || {};
      return map[String(origTitle || '').trim()] || null;
    }

    function clonarTabelaLimpaParaExport(node) {
      const clone = node.cloneNode(true);
      clone.querySelectorAll('.sgq-no-export, .sgq-apex-wrap, .sgq-parallax-hero, .sgq-parallax-sep').forEach(el => el.remove());
      clone.querySelectorAll('.is-apex-hidden').forEach(el => el.classList.remove('is-apex-hidden'));
      clone.querySelectorAll('svg').forEach(svg => {
        svg.replaceWith(achatarSvgParaExportacao(svg));
      });
      clone.querySelectorAll('input.sgq-cell-input').forEach(inp => {
        const val = String(inp.value || '').trim();
        const unit = inp.getAttribute('data-unit') || '';
        const emptyTxt = inp.getAttribute('data-empty-text') || '';
        const txt = val !== '' ? (unit && !val.endsWith(unit) ? val + unit : val) : emptyTxt;
        inp.replaceWith(document.createTextNode(txt));
      });
      return clone;
    }

    async function copiarTabelaOficial(btn) {
      const targetId = btn?.getAttribute?.('data-copy-target');
      const tbl = targetId
        ? document.getElementById(targetId)
        : btn?.closest?.('.sgq-section-card')?.querySelector?.('table.excel-doc-table');
      if (!tbl) {
        mostrarToast('⚠️ Tabela não encontrada para cópia.');
        return;
      }
      const cleanTbl = clonarTabelaLimpaParaExport(tbl);
      const htmlContent = `<html><head><meta charset="utf-8"></head><body>${cleanTbl.outerHTML}</body></html>`;
      const plainText = Array.from(cleanTbl.querySelectorAll('tr'))
        .map(tr => Array.from(tr.querySelectorAll('th,td')).map(c => c.textContent.replace(/\s+/g, ' ').trim()).join('\t'))
        .join('\n');
      try {
        if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
          await navigator.clipboard.write([
            new ClipboardItem({
              'text/html': new Blob([htmlContent], { type: 'text/html' }),
              'text/plain': new Blob([plainText], { type: 'text/plain' })
            })
          ]);
          mostrarToast('📋 Tabela copiada no formato oficial! Cole (Ctrl+V) direto no Word/Documento.');
          return;
        }
      } catch (e) {}
      try {
        const tmp = document.createElement('div');
        tmp.style.position = 'fixed';
        tmp.style.left = '-99999px';
        tmp.style.top = '0';
        tmp.innerHTML = cleanTbl.outerHTML;
        document.body.appendChild(tmp);
        const range = document.createRange();
        range.selectNodeContents(tmp);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        document.execCommand('copy');
        sel.removeAllRanges();
        tmp.remove();
        mostrarToast('📋 Tabela copiada no formato oficial! Cole (Ctrl+V) direto no Word/Documento.');
      } catch (e2) {
        mostrarToast('⚠️ Não foi possível copiar automaticamente. Selecione a tabela ou exporte em .XLS.');
      }
    }

    function escapeXmlText(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    let svgChartUid = 0;
    function ajustarCorHex(hex, delta) {
      let clean = String(hex || '#004586').trim().replace(/^#/, '');
      if (clean.length === 3) clean = clean.split('').map(ch => ch + ch).join('');
      if (!/^[0-9a-fA-F]{6}$/.test(clean)) return String(hex || '#004586');
      const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
      const r = clamp(parseInt(clean.slice(0, 2), 16) + delta);
      const g = clamp(parseInt(clean.slice(2, 4), 16) + delta);
      const b = clamp(parseInt(clean.slice(4, 6), 16) + delta);
      return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
    }

    function achatarSvgParaExportacao(svgEl) {
      const clone = svgEl.cloneNode(true);
      clone.querySelectorAll('.svg-3d-only').forEach(el => el.remove());
      clone.querySelectorAll('[data-flat-fill]').forEach(el => {
        el.setAttribute('fill', el.getAttribute('data-flat-fill'));
        el.removeAttribute('data-flat-fill');
      });
      clone.querySelectorAll('[data-flat-rx]').forEach(el => {
        el.setAttribute('rx', el.getAttribute('data-flat-rx'));
        el.removeAttribute('data-flat-rx');
      });
      clone.querySelectorAll('[data-flat-x]').forEach(el => {
        el.setAttribute('x', el.getAttribute('data-flat-x'));
        el.removeAttribute('data-flat-x');
      });
      clone.querySelectorAll('[data-flat-y]').forEach(el => {
        el.setAttribute('y', el.getAttribute('data-flat-y'));
        el.removeAttribute('data-flat-y');
      });
      ['x1', 'x2', 'y1', 'y2'].forEach(attr => {
        const dAttr = 'data-flat-' + attr;
        clone.querySelectorAll(`[${dAttr}]`).forEach(el => {
          el.setAttribute(attr, el.getAttribute(dAttr));
          el.removeAttribute(dAttr);
        });
      });
      return clone;
    }

    function svgCardParaPngBlob(cardEl) {
      return new Promise((resolve, reject) => {
        const svgEl = cardEl?.querySelector('.sgq-chart-svg-wrap svg') || cardEl?.querySelector('svg');
        if (!svgEl) { reject(new Error('SVG não encontrado')); return; }
        const vb = (svgEl.getAttribute('viewBox') || '0 0 620 270').split(/\s+/).map(Number);
        const innerW = vb[2] || 620;
        const innerH = vb[3] || 270;
        const title = cardEl.querySelector('.sgq-chart-title')?.textContent?.trim() || '';
        const subtitle = cardEl.querySelector('.sgq-chart-sub')?.textContent?.trim() || '';
        const legendItems = Array.from(cardEl.querySelectorAll('.sgq-legend-item')).map(el => ({
          color: el.querySelector('.sgq-dot')?.style?.backgroundColor || '#004586',
          label: el.textContent.trim()
        }));
        const topPad = subtitle ? 58 : (title ? 38 : 12);
        const botPad = legendItems.length ? 38 : 14;
        const totalW = innerW + 28;
        const totalH = topPad + innerH + botPad;

        // Converte automaticamente para formato plano 2D antes de rasterizar (mantém o 3D intacto na tela)
        const flatSvg = achatarSvgParaExportacao(svgEl);
        const rawInner = flatSvg.innerHTML.replace(/currentColor/g, '#0f172a');
        let legendSvg = '';
        if (legendItems.length) {
          const itemW = Math.min(200, Math.max(100, (totalW - 30) / Math.min(legendItems.length, 6)));
          const totalLegW = legendItems.length * itemW;
          const startX = Math.max(14, (totalW - totalLegW) / 2);
          const ly = topPad + innerH + 18;
          legendItems.forEach((it, idx) => {
            const lx = startX + idx * itemW;
            if (lx + 10 < totalW) {
              legendSvg += `<rect x="${lx.toFixed(1)}" y="${(ly - 9).toFixed(1)}" width="11" height="11" rx="2" fill="${escapeXmlText(it.color)}"/>`;
              legendSvg += `<text x="${(lx + 15).toFixed(1)}" y="${ly.toFixed(1)}" font-family="Calibri,Arial,sans-serif" font-size="11.5" font-weight="700" fill="#1e293b">${escapeXmlText(it.label.slice(0, 26))}</text>`;
            }
          });
        }
        const wrappedSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}" style="font-family:Calibri,Arial,sans-serif;">
          <rect x="0" y="0" width="${totalW}" height="${totalH}" fill="#ffffff"/>
          <rect x="1" y="1" width="${totalW - 2}" height="${totalH - 2}" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
          ${title ? `<text x="${totalW / 2}" y="24" text-anchor="middle" font-size="15" font-weight="800" fill="#0a192f">${escapeXmlText(title)}</text>` : ''}
          ${subtitle ? `<text x="${totalW / 2}" y="43" text-anchor="middle" font-size="11.5" fill="#475569">${escapeXmlText(subtitle)}</text>` : ''}
          <g transform="translate(14,${topPad})">${rawInner}</g>
          ${legendSvg}
        </svg>`;

        const svgBlob = new Blob([wrappedSvg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);
        const img = new Image();
        img.onload = () => {
          const scale = 2.5;
          const canvas = document.createElement('canvas');
          canvas.width = totalW * scale;
          canvas.height = totalH * scale;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0);
          URL.revokeObjectURL(url);
          canvas.toBlob(b => b ? resolve(b) : reject(new Error('Falha ao gerar PNG')), 'image/png');
        };
        img.onerror = err => { URL.revokeObjectURL(url); reject(err); };
        img.src = url;
      });
    }

    async function baixarGraficoPng(btn) {
      const card = btn?.closest?.('.sgq-chart-card');
      if (!card) return;
      try {
        const blob = await svgCardParaPngBlob(card);
        const rawTitle = card.querySelector('.sgq-chart-title')?.textContent?.trim() || 'grafico-sgq';
        const slug = normTxtSemAcento(rawTitle).replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 56).toLowerCase();
        const u = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = u;
        a.download = `${slug || 'grafico_sgq'}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 5000);
        mostrarToast('🖼️ Gráfico baixado em formato plano 2D (PNG) pronto para colar no Word!', 2700);
      } catch (e) {
        mostrarToast('⚠️ Falha ao exportar PNG deste gráfico.');
      }
    }

    async function copiarGraficoPng(btn) {
      const card = btn?.closest?.('.sgq-chart-card');
      if (!card) return;
      try {
        const blob = await svgCardParaPngBlob(card);
        if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          mostrarToast('📋 Gráfico copiado em formato plano 2D (PNG) pronto para colar no Word!');
        } else {
          await baixarGraficoPng(btn);
        }
      } catch (e) {
        mostrarToast('⚠️ Navegador bloqueou cópia direta de imagem — baixando PNG...', 2500);
        await baixarGraficoPng(btn);
      }
    }

    function renderSvgPieChart({ title, slices, height = 185 }) {
      const origTitle = title;
      const ov = obterOverridesRotuloSgq(origTitle);
      if (ov) {
        if (ov.title) title = ov.title;
        if (Array.isArray(ov.seriesNames)) {
          slices = slices.map((s, i) => ({ ...s, name: ov.seriesNames[i] || s.name }));
        }
      }
      const uid = 'sgq3d_' + (++svgChartUid);
      const W = 330, H = height;
      const cx = 92, cy = H / 2 - 2, r = 68;
      const total = slices.reduce((a, s) => a + (Number(s.value) || 0), 0);
      let defs = `<defs class="svg-3d-only"><radialGradient id="${uid}_piegloss" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/><stop offset="65%" stop-color="#ffffff" stop-opacity="0.03"/><stop offset="100%" stop-color="#000000" stop-opacity="0.14"/></radialGradient></defs>`;
      let body = '';
      if (total <= 0) {
        body += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1.5"/>`;
        body += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b">Sem dados</text>`;
      } else {
        const nonZero = slices.filter(s => s.value > 0);
        body += `<ellipse class="svg-3d-only" cx="${cx}" cy="${(cy + r * 0.92 + 7).toFixed(1)}" rx="${(r * 0.86).toFixed(1)}" ry="10" fill="rgba(15,23,42,0.16)"/>`;
        if (nonZero.length === 1) {
          const s = nonZero[0];
          body += `<g class="svg-3d-only" transform="translate(0,7)"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${ajustarCorHex(s.color, -45)}" stroke="${ajustarCorHex(s.color, -55)}" stroke-width="1"/></g>`;
          body += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${s.color}" stroke="#ffffff" stroke-width="1.5"><title>${escapeHtml(s.name)}: ${s.value} (100.0%)</title></circle>`;
          body += `<circle class="svg-3d-only" cx="${cx}" cy="${cy}" r="${r}" fill="url(#${uid}_piegloss)" pointer-events="none"/>`;
          body += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff">100.0%</text>`;
        } else {
          let ang = -Math.PI / 2;
          let depthLayer = '';
          let flatSlices = '';
          let labelLayer = '';
          nonZero.forEach(s => {
            const frac = s.value / total;
            const dAng = frac * Math.PI * 2;
            const x1 = cx + r * Math.cos(ang), y1 = cy + r * Math.sin(ang);
            const x2 = cx + r * Math.cos(ang + dAng), y2 = cy + r * Math.sin(ang + dAng);
            const large = dAng > Math.PI ? 1 : 0;
            const pathD = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
            const pctStr = (frac * 100).toFixed(1) + '%';
            depthLayer += `<path d="${pathD}" fill="${ajustarCorHex(s.color, -45)}" stroke="${ajustarCorHex(s.color, -58)}" stroke-width="0.7"/>`;
            flatSlices += `<path d="${pathD}" fill="${s.color}" stroke="#ffffff" stroke-width="1.5"><title>${escapeHtml(s.name)}: ${s.value} (${pctStr})</title></path>`;
            if (frac >= 0.07) {
              const mid = ang + dAng / 2;
              const tx = cx + r * 0.62 * Math.cos(mid);
              const ty = cy + r * 0.62 * Math.sin(mid) + 4;
              const txtCol = s.color.toUpperCase() === '#FFD320' ? '#0f172a' : '#ffffff';
              labelLayer += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-size="10.8" font-weight="800" fill="${txtCol}">${pctStr}</text>`;
            }
            ang += dAng;
          });
          body += `<g class="svg-3d-only" transform="translate(0,7)">${depthLayer}</g>`;
          body += flatSlices;
          body += `<circle class="svg-3d-only" cx="${cx}" cy="${cy}" r="${r}" fill="url(#${uid}_piegloss)" pointer-events="none"/>`;
          body += labelLayer;
        }
      }
      // Legenda à direita (padrão oficial pie.legend.position = "r")
      slices.forEach((s, idx) => {
        const ly = 44 + idx * 30;
        const pct = total > 0 ? ((s.value / total) * 100).toFixed(1) + '%' : '0.0%';
        body += `<rect x="176" y="${ly - 10}" width="12" height="12" rx="2" fill="${s.color}"/>`;
        body += `<text x="193" y="${ly}" font-size="10.8" font-weight="800" fill="#0f172a">${escapeHtml(s.name)}</text>`;
        body += `<text x="193" y="${ly + 12}" font-size="9.8" font-weight="600" fill="#475569">${s.value} (${pct})</text>`;
      });
      const apexSpecPie = escapeHtml(JSON.stringify({ kind: 'pie', title, slices, height }));
      return `<div class="sgq-chart-card" data-apex-spec="${apexSpecPie}" data-sgq-meta="${escapeHtml(JSON.stringify({ origKey: origTitle, title, subtitle: '', seriesNames: slices.map(s => s.name), categories: [] }))}">
        ${renderSvgChartCardHeader(title, '', origTitle)}
        <div class="sgq-chart-svg-wrap"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(title)}">${defs}${body}</svg></div>
      </div>`;
    }

    function renderSvgMetaLineOverlay({ origTitle, metaLine, my, padL, W, padR }) {
      if (metaLine == null) return '';
      const pillW = 66;
      const pillH = 19;
      const minX = padL + pillW / 2 + 2;
      const maxX = W - pillW / 2 - 2;
      const defX = Math.min(maxX, W - padR + pillW / 2 + 6);
      const ov = obterOverridesRotuloSgq(origTitle);
      const savedX = ov && ov.metaLabelX != null && !isNaN(Number(ov.metaLabelX)) ? Number(ov.metaLabelX) : null;
      const curX = savedX != null ? Math.max(minX, Math.min(maxX, savedX)) : defX;
      return `<g class="sgq-meta-overlay">
        <line x1="${padL}" y1="${my.toFixed(1)}" x2="${W - padR}" y2="${my.toFixed(1)}" stroke="rgba(255,255,255,0.88)" stroke-width="3.8"/>
        <line x1="${padL}" y1="${my.toFixed(1)}" x2="${W - padR}" y2="${my.toFixed(1)}" stroke="#d97706" stroke-width="2.2" stroke-dasharray="6,4"/>
        <g class="sgq-meta-drag-lbl" data-chart-key="${escapeHtml(origTitle)}" data-meta-y="${my.toFixed(1)}" data-min-x="${minX.toFixed(1)}" data-max-x="${maxX.toFixed(1)}" data-default-x="${defX.toFixed(1)}" transform="translate(${curX.toFixed(1)}, ${my.toFixed(1)})" style="cursor:ew-resize;">
          <rect x="${(-pillW / 2).toFixed(1)}" y="${(-pillH / 2).toFixed(1)}" width="${pillW}" height="${pillH}" rx="4" fill="#fffbeb" fill-opacity="0.96" stroke="#d97706" stroke-width="1.3"/>
          <text x="0" y="3.8" text-anchor="middle" font-size="10.5" font-weight="700" fill="#b45309">Meta ${metaLine}%</text>
          <title>Meta ${metaLine}% — arraste horizontalmente ao longo da linha (duplo clique restaura posição padrão)</title>
        </g>
      </g>`;
    }

    function renderSvgGroupedBarChart({ title, subtitle = '', categories, series, maxVal = null, isPercent = false, metaLine = null, height = 270, full = false }) {
      const origTitle = title;
      const ov = obterOverridesRotuloSgq(origTitle);
      if (ov) {
        if (ov.title) title = ov.title;
        if (ov.subtitle !== undefined && ov.subtitle !== null) subtitle = ov.subtitle;
        if (Array.isArray(ov.seriesNames)) series = series.map((s, i) => ({ ...s, name: ov.seriesNames[i] || s.name }));
        if (Array.isArray(ov.categories)) categories = categories.map((c, i) => ov.categories[i] || c);
      }
      const uid = 'sgq3d_' + (++svgChartUid);
      const W = full ? 1060 : 620;
      const H = height;
      const nSerCfg = Math.max(1, series.length);
      const padL = 52, padR = metaLine != null ? 78 : 24, padT = nSerCfg >= 3 ? 40 : 34, padB = categories.some(c => String(c).length > 9) ? 66 : 44;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const allVals = series.flatMap(s => s.values.map(v => (v == null || isNaN(v)) ? 0 : Number(v)));
      const yMax = maxVal != null ? maxVal : (isPercent ? 100 : Math.max(4, Math.ceil(Math.max(...allVals, 1) * 1.18)));
      const yToPx = v => padT + plotH - (Math.max(0, Math.min(yMax, v)) / (yMax || 1)) * plotH;

      const defs = `<defs class="svg-3d-only">${series.map((s, si) => `<linearGradient id="${uid}_g${si}" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="${ajustarCorHex(s.color, 26)}"/><stop offset="50%" stop-color="${s.color}"/><stop offset="100%" stop-color="${ajustarCorHex(s.color, -20)}"/></linearGradient>`).join('')}</defs>`;

      let grid = '';
      const ticks = 4;
      for (let i = 0; i <= ticks; i++) {
        const val = (yMax * i) / ticks;
        const y = yToPx(val);
        grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#cbd5e1" stroke-width="1"/>`;
        grid += `<text x="${padL - 7}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="600" fill="#334155">${isPercent ? Math.round(val) + '%' : Math.round(val)}</text>`;
      }
      const metaOverlay = metaLine != null
        ? renderSvgMetaLineOverlay({ origTitle, metaLine, my: yToPx(metaLine), padL, W, padR })
        : '';

      const nCat = Math.max(1, categories.length);
      const nSer = Math.max(1, series.length);
      const grpW = plotW / nCat;
      const barPad = grpW * 0.14;
      const innerW = Math.max(4, grpW - barPad);
      const stepW = innerW / nSer;
      const gap = nSer > 1 ? Math.min(11, Math.max(3, stepW * 0.18)) : 0;
      const barW = Math.max(3, stepW - gap);
      const dx = nSer > 1 ? Math.min(8, Math.max(2.2, gap * 0.82)) : Math.min(9, Math.max(3.5, barW * 0.18));
      const dy = Math.min(6, Math.max(1.8, dx * 0.72));
      const barValFontSize = barW < 18 ? 7.6
        : (barW < 25 ? 8.4
          : (barW < 33 ? 9.2
            : (barW < 42 ? 10.0 : (nSer <= 2 ? 12.0 : 10.4))));

      const floor3d = `<polygon class="svg-3d-only" points="${padL},${(padT + plotH).toFixed(1)} ${(padL + dx).toFixed(1)},${(padT + plotH - dy).toFixed(1)} ${(W - padR + dx).toFixed(1)},${(padT + plotH - dy).toFixed(1)} ${(W - padR).toFixed(1)},${(padT + plotH).toFixed(1)}" fill="#e2e8f0" opacity="0.65"/>`;

      let bars = '';
      let xLabels = '';
      categories.forEach((cat, ci) => {
        const xGrp = padL + ci * grpW + barPad / 2;
        const grpValLabels = [];
        series.forEach((ser, si) => {
          const rawV = ser.values[ci];
          const hasV = rawV != null && !isNaN(rawV);
          const v = hasV ? Number(rawV) : 0;
          const x = xGrp + si * stepW + gap / 2;
          const y = yToPx(v);
          const bh = Math.max(0, padT + plotH - y);
          const lbl = hasV ? (isPercent ? `${v.toFixed(v % 1 === 0 ? 0 : 1)}%` : `${Math.round(v)}`) : '';
          if (bh > 0.5) {
            bars += `<polygon class="svg-3d-only" points="${(x + 2).toFixed(1)},${(y + bh).toFixed(1)} ${(x + barW + dx + 2).toFixed(1)},${(y + bh - dy).toFixed(1)} ${(x + barW + dx + 4).toFixed(1)},${(y + bh + 2).toFixed(1)} ${(x + 3).toFixed(1)},${(y + bh + 2).toFixed(1)}" fill="rgba(15,23,42,0.14)"/>`;
            bars += `<polygon class="svg-3d-only" points="${(x + barW).toFixed(1)},${y.toFixed(1)} ${(x + barW + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(x + barW + dx).toFixed(1)},${(y + bh - dy).toFixed(1)} ${(x + barW).toFixed(1)},${(y + bh).toFixed(1)}" fill="${ajustarCorHex(ser.color, -42)}"/>`;
            bars += `<polygon class="svg-3d-only" points="${x.toFixed(1)},${y.toFixed(1)} ${(x + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(x + barW + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(x + barW).toFixed(1)},${y.toFixed(1)}" fill="${ajustarCorHex(ser.color, 44)}"/>`;
          }
          bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5" data-flat-rx="2" fill="url(#${uid}_g${si})" data-flat-fill="${ser.color}"><title>${escapeHtml(cat)} • ${escapeHtml(ser.name)}: ${lbl || 'Sem dados'}</title></rect>`;
          if (bh > 0.5) {
            bars += `<line class="svg-3d-only" x1="${(x + 0.8).toFixed(1)}" y1="${(y + 0.8).toFixed(1)}" x2="${(x + barW - 0.8).toFixed(1)}" y2="${(y + 0.8).toFixed(1)}" stroke="rgba(255,255,255,0.55)" stroke-width="1.1"/>`;
          }
          if (hasV && v > 0 && barW >= 8.5) {
            const tx3d = x + barW / 2 + dx * 0.35;
            const ty3d = Math.max(12, y - dy - 4);
            const txFlat = x + barW / 2;
            const tyFlat = Math.max(12, y - 5);
            grpValLabels.push({ tx3d, ty3d, txFlat, tyFlat, lbl });
          }
        });
        const placedLbls = [];
        grpValLabels.forEach(item => {
          const estW = Math.max(16, item.lbl.length * barValFontSize * 0.72 + 4);
          let curY3d = item.ty3d;
          let curYFlat = item.tyFlat;
          for (let step = 0; step < 3; step++) {
            const hit = placedLbls.some(p =>
              Math.abs(item.tx3d - p.tx3d) < ((estW + p.estW) / 2) &&
              Math.abs(curY3d - p.ty3d) < (barValFontSize + 2.2)
            );
            if (!hit) break;
            curY3d = Math.max(10.5, curY3d - (barValFontSize + 2.6));
            curYFlat = Math.max(10.5, curYFlat - (barValFontSize + 2.6));
          }
          placedLbls.push({ tx3d: item.tx3d, ty3d: curY3d, estW });
          bars += `<text x="${item.tx3d.toFixed(1)}" y="${curY3d.toFixed(1)}" data-flat-x="${item.txFlat.toFixed(1)}" data-flat-y="${curYFlat.toFixed(1)}" text-anchor="middle" font-size="${barValFontSize}" font-weight="500" fill="#0f172a" paint-order="stroke" stroke="#ffffff" stroke-width="2.2" stroke-linejoin="round">${item.lbl}</text>`;
        });
        const cx = padL + ci * grpW + grpW / 2;
        const longLbl = String(cat).length > 10;
        const shortCat = String(cat).length > 18 ? String(cat).slice(0, 17) + '…' : String(cat);
        if (longLbl && nCat >= 6) {
          xLabels += `<text x="${cx.toFixed(1)}" y="${padT + plotH + 14}" text-anchor="end" font-size="10.5" font-weight="700" fill="#1e293b" transform="rotate(-24 ${cx.toFixed(1)} ${padT + plotH + 14})">${escapeHtml(shortCat)}</text>`;
        } else {
          xLabels += `<text x="${cx.toFixed(1)}" y="${padT + plotH + 18}" text-anchor="middle" font-size="11" font-weight="700" fill="#1e293b">${escapeHtml(shortCat)}</text>`;
        }
      });

      const apexSpecGrouped = escapeHtml(JSON.stringify({ kind: 'groupedBar', title, subtitle, categories, series, maxVal, isPercent, metaLine, height, full }));
      return `<div class="sgq-chart-card${full ? ' full' : ''}" data-apex-spec="${apexSpecGrouped}" data-sgq-meta="${escapeHtml(JSON.stringify({ origKey: origTitle, title, subtitle, seriesNames: series.map(s => s.name), categories }))}">
        ${renderSvgChartCardHeader(title, subtitle, origTitle)}
        <div class="sgq-chart-svg-wrap"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(title)}">${defs}${floor3d}${grid}${bars}${metaOverlay}${xLabels}<line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.2"/></svg></div>
        ${renderSvgLegend(series)}
      </div>`;
    }

    function renderSvgStackedBarChart({ title, subtitle = '', categories, series, height = 270, full = false }) {
      const origTitle = title;
      const ov = obterOverridesRotuloSgq(origTitle);
      if (ov) {
        if (ov.title) title = ov.title;
        if (ov.subtitle !== undefined && ov.subtitle !== null) subtitle = ov.subtitle;
        if (Array.isArray(ov.seriesNames)) series = series.map((s, i) => ({ ...s, name: ov.seriesNames[i] || s.name }));
        if (Array.isArray(ov.categories)) categories = categories.map((c, i) => ov.categories[i] || c);
      }
      const uid = 'sgq3d_' + (++svgChartUid);
      const W = full ? 1060 : 620;
      const H = height;
      const padL = 48, padR = 34, padT = 32, padB = categories.some(c => String(c).length > 9) ? 66 : 44;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const totals = categories.map((_, ci) => series.reduce((a, s) => a + (Number(s.values[ci]) || 0), 0));
      const yMax = Math.max(4, Math.ceil(Math.max(...totals, 1) * 1.18));
      const yToPx = v => padT + plotH - (v / yMax) * plotH;

      const defs = `<defs class="svg-3d-only">${series.map((s, si) => `<linearGradient id="${uid}_sg${si}" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="${ajustarCorHex(s.color, 26)}"/><stop offset="50%" stop-color="${s.color}"/><stop offset="100%" stop-color="${ajustarCorHex(s.color, -20)}"/></linearGradient>`).join('')}</defs>`;

      let grid = '';
      for (let i = 0; i <= 4; i++) {
        const val = (yMax * i) / 4;
        const y = yToPx(val);
        grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#cbd5e1"/>`;
        grid += `<text x="${padL - 7}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="600" fill="#334155">${Math.round(val)}</text>`;
      }
      const nCat = Math.max(1, categories.length);
      const grpW = plotW / nCat;
      const barW = Math.max(14, grpW * 0.50);
      const dx = Math.min(9, Math.max(4, barW * 0.16));
      const dy = Math.min(6.5, dx * 0.72);
      const floor3d = `<polygon class="svg-3d-only" points="${padL},${(padT + plotH).toFixed(1)} ${(padL + dx).toFixed(1)},${(padT + plotH - dy).toFixed(1)} ${(W - padR + dx).toFixed(1)},${(padT + plotH - dy).toFixed(1)} ${(W - padR).toFixed(1)},${(padT + plotH).toFixed(1)}" fill="#e2e8f0" opacity="0.65"/>`;

      let bars = '', xLabels = '';
      categories.forEach((cat, ci) => {
        const x = padL + ci * grpW + (grpW - barW) / 2;
        let acc = 0;
        let lastColor = null;
        let lastYTop = padT + plotH;
        let lastCalloutY = Infinity;
        const baseY = padT + plotH;
        const hasAny = totals[ci] > 0;
        if (hasAny) {
          bars += `<polygon class="svg-3d-only" points="${(x + 2).toFixed(1)},${baseY.toFixed(1)} ${(x + barW + dx + 2).toFixed(1)},${(baseY - dy).toFixed(1)} ${(x + barW + dx + 4).toFixed(1)},${(baseY + 2).toFixed(1)} ${(x + 3).toFixed(1)},${(baseY + 2).toFixed(1)}" fill="rgba(15,23,42,0.14)"/>`;
        }
        let segLabels = '';
        series.forEach((ser, si) => {
          const v = Number(ser.values[ci]) || 0;
          if (v <= 0) return;
          const yTop = yToPx(acc + v);
          const yBot = yToPx(acc);
          const bh = Math.max(1, yBot - yTop);
          bars += `<polygon class="svg-3d-only" points="${(x + barW).toFixed(1)},${yTop.toFixed(1)} ${(x + barW + dx).toFixed(1)},${(yTop - dy).toFixed(1)} ${(x + barW + dx).toFixed(1)},${(yBot - dy).toFixed(1)} ${(x + barW).toFixed(1)},${yBot.toFixed(1)}" fill="${ajustarCorHex(ser.color, -42)}"/>`;
          bars += `<rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" fill="url(#${uid}_sg${si})" data-flat-fill="${ser.color}"><title>${escapeHtml(cat)} • ${escapeHtml(ser.name)}: ${v}</title></rect>`;
          if (bh >= 13.5) {
            segLabels += `<text x="${(x + barW / 2).toFixed(1)}" y="${(yTop + bh / 2 + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff">${v}</text>`;
          } else if (bh >= 8.5) {
            segLabels += `<text x="${(x + barW / 2).toFixed(1)}" y="${(yTop + bh / 2 + 3.1).toFixed(1)}" text-anchor="middle" font-size="9.2" font-weight="800" fill="#ffffff">${v}</text>`;
          } else {
            const yMid = yTop + bh / 2;
            const yLbl = Math.min(yMid, lastCalloutY - 11);
            lastCalloutY = yLbl;
            const x1_3d = (x + barW + dx + 1).toFixed(1);
            const x2_3d = (x + barW + dx + 7).toFixed(1);
            const x1_fl = (x + barW + 1).toFixed(1);
            const x2_fl = (x + barW + 7).toFixed(1);
            const tx_3d = (x + barW + dx + 9).toFixed(1);
            const tx_fl = (x + barW + 9).toFixed(1);
            segLabels += `<line x1="${x1_3d}" y1="${yMid.toFixed(1)}" x2="${x2_3d}" y2="${yLbl.toFixed(1)}" data-flat-x1="${x1_fl}" data-flat-x2="${x2_fl}" stroke="${ser.color}" stroke-width="1.3"/>`;
            segLabels += `<text x="${tx_3d}" data-flat-x="${tx_fl}" y="${(yLbl + 3.4).toFixed(1)}" text-anchor="start" font-size="10" font-weight="800" fill="${ser.color}"><title>${escapeHtml(cat)} • ${escapeHtml(ser.name)}: ${v}</title>${v}</text>`;
          }
          lastColor = ser.color;
          lastYTop = yTop;
          acc += v;
        });
        bars += segLabels;
        if (acc > 0 && lastColor) {
          bars += `<polygon class="svg-3d-only" points="${x.toFixed(1)},${lastYTop.toFixed(1)} ${(x + dx).toFixed(1)},${(lastYTop - dy).toFixed(1)} ${(x + barW + dx).toFixed(1)},${(lastYTop - dy).toFixed(1)} ${(x + barW).toFixed(1)},${lastYTop.toFixed(1)}" fill="${ajustarCorHex(lastColor, 44)}"/>`;
          bars += `<line class="svg-3d-only" x1="${(x + 0.8).toFixed(1)}" y1="${(lastYTop + 0.8).toFixed(1)}" x2="${(x + barW - 0.8).toFixed(1)}" y2="${(lastYTop + 0.8).toFixed(1)}" stroke="rgba(255,255,255,0.55)" stroke-width="1.1"/>`;
          const tx3d = (x + barW / 2 + dx * 0.35).toFixed(1);
          const ty3d = Math.max(13, lastYTop - dy - 4).toFixed(1);
          const txFlat = (x + barW / 2).toFixed(1);
          const tyFlat = Math.max(13, lastYTop - 5).toFixed(1);
          bars += `<text x="${tx3d}" y="${ty3d}" data-flat-x="${txFlat}" data-flat-y="${tyFlat}" text-anchor="middle" font-size="12" font-weight="500" fill="#0f172a">${acc}</text>`;
        }
        const cx = padL + ci * grpW + grpW / 2;
        const shortCat = String(cat).length > 16 ? String(cat).slice(0, 15) + '…' : String(cat);
        if (String(cat).length > 9 && nCat >= 6) {
          xLabels += `<text x="${cx.toFixed(1)}" y="${padT + plotH + 14}" text-anchor="end" font-size="10.5" font-weight="700" fill="#1e293b" transform="rotate(-24 ${cx.toFixed(1)} ${padT + plotH + 14})">${escapeHtml(shortCat)}</text>`;
        } else {
          xLabels += `<text x="${cx.toFixed(1)}" y="${padT + plotH + 18}" text-anchor="middle" font-size="10.8" font-weight="700" fill="#1e293b">${escapeHtml(shortCat)}</text>`;
        }
      });
      const apexSpecStacked = escapeHtml(JSON.stringify({ kind: 'stackedBar', title, subtitle, categories, series, height, full }));
      return `<div class="sgq-chart-card${full ? ' full' : ''}" data-apex-spec="${apexSpecStacked}" data-sgq-meta="${escapeHtml(JSON.stringify({ origKey: origTitle, title, subtitle, seriesNames: series.map(s => s.name), categories }))}">
        ${renderSvgChartCardHeader(title, subtitle, origTitle)}
        <div class="sgq-chart-svg-wrap"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(title)}">${defs}${floor3d}${grid}${bars}${xLabels}<line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.2"/></svg></div>
        ${renderSvgLegend(series)}
      </div>`;
    }

    function renderSvgHorizontalBarChart({ title, subtitle = '', categories, series, isPercent = true, full = false }) {
      const origTitle = title;
      const uid = 'sgq3d_' + (++svgChartUid);
      const W = full ? 1040 : 620;
      const rowH = 34;
      const padL = 152, padR = 58, padT = 18, padB = 26;
      const H = Math.max(195, padT + padB + categories.length * rowH);
      const plotW = W - padL - padR;
      const yMax = isPercent ? 100 : Math.max(1, ...series.flatMap(s => s.values));
      const xToPx = v => padL + (Math.max(0, Math.min(yMax, v)) / yMax) * plotW;

      const defs = `<defs class="svg-3d-only">${series.map((s, si) => `<linearGradient id="${uid}_hg${si}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${ajustarCorHex(s.color, 26)}"/><stop offset="55%" stop-color="${s.color}"/><stop offset="100%" stop-color="${ajustarCorHex(s.color, -22)}"/></linearGradient>`).join('')}</defs>`;

      let grid = '';
      for (let i = 0; i <= 4; i++) {
        const val = (yMax * i) / 4;
        const x = xToPx(val);
        grid += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${H - padB}" stroke="#cbd5e1"/>`;
        grid += `<text x="${x.toFixed(1)}" y="${H - padB + 15}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#334155">${isPercent ? Math.round(val) + '%' : Math.round(val)}</text>`;
      }

      const nSer = Math.max(1, series.length);
      const barH = Math.max(8, (rowH - 10) / nSer - 2);
      const dx = 6, dy = 4;
      let rows = '';
      categories.forEach((cat, ci) => {
        const yGrp = padT + ci * rowH + 6;
        const shortCat = String(cat).length > 22 ? String(cat).slice(0, 21) + '…' : String(cat);
        rows += `<text x="${padL - 8}" y="${(yGrp + (rowH - 10) / 2 + 3.5).toFixed(1)}" text-anchor="end" font-size="10.8" font-weight="700" fill="#0f172a">${escapeHtml(shortCat)}</text>`;
        series.forEach((ser, si) => {
          const v = Number(ser.values[ci]) || 0;
          const bw = Math.max(0, xToPx(v) - padL);
          const y = yGrp + si * (barH + 2);
          const lbl = isPercent ? `${v.toFixed(1)}%` : `${Math.round(v)}`;
          if (bw > 0.5) {
            rows += `<polygon class="svg-3d-only" points="${padL},${y.toFixed(1)} ${(padL + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(padL + bw + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(padL + bw).toFixed(1)},${y.toFixed(1)}" fill="${ajustarCorHex(ser.color, 42)}"/>`;
            rows += `<polygon class="svg-3d-only" points="${(padL + bw).toFixed(1)},${y.toFixed(1)} ${(padL + bw + dx).toFixed(1)},${(y - dy).toFixed(1)} ${(padL + bw + dx).toFixed(1)},${(y + barH - dy).toFixed(1)} ${(padL + bw).toFixed(1)},${(y + barH).toFixed(1)}" fill="${ajustarCorHex(ser.color, -42)}"/>`;
          }
          rows += `<rect x="${padL}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${barH.toFixed(1)}" rx="1.5" data-flat-rx="2" fill="url(#${uid}_hg${si})" data-flat-fill="${ser.color}"><title>${escapeHtml(cat)} • ${escapeHtml(ser.name)}: ${lbl}</title></rect>`;
          if (bw > 0.5) {
            rows += `<line class="svg-3d-only" x1="${(padL + 0.8).toFixed(1)}" y1="${(y + 0.8).toFixed(1)}" x2="${(padL + bw - 0.8).toFixed(1)}" y2="${(y + 0.8).toFixed(1)}" stroke="rgba(255,255,255,0.52)" stroke-width="1"/>`;
          }
          const lx3d = (padL + bw + (bw > 0.5 ? dx : 0) + 5).toFixed(1);
          const lxFlat = (padL + bw + 5).toFixed(1);
          rows += `<text x="${lx3d}" data-flat-x="${lxFlat}" y="${(y + barH / 2 + 3.8).toFixed(1)}" font-size="10.2" font-weight="500" fill="#0f172a">${lbl}</text>`;
        });
      });

      const apexSpecHoriz = escapeHtml(JSON.stringify({ kind: 'horizontalBar', title, subtitle, categories, series, isPercent, height: H, full }));
      return `<div class="sgq-chart-card${full ? ' full' : ''}" data-apex-spec="${apexSpecHoriz}" data-sgq-meta="${escapeHtml(JSON.stringify({ origKey: origTitle, title, subtitle, seriesNames: series.map(s => s.name), categories }))}">
        ${renderSvgChartCardHeader(title, subtitle, origTitle)}
        <div class="sgq-chart-svg-wrap"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(title)}">${defs}${grid}${rows}<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="#64748b" stroke-width="1.2"/></svg></div>
        ${renderSvgLegend(series)}
      </div>`;
    }

    function renderSvgLineChart({ title, subtitle = '', categories, series, minVal = 0, maxVal = 100, metaLine = null, height = 270, full = false }) {
      const origTitle = title;
      const W = full ? 1040 : 620;
      const H = height;
      const padL = 48, padR = metaLine != null ? 78 : 26, padT = 20, padB = 38;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const span = (maxVal - minVal) || 1;
      const nCat = Math.max(1, categories.length);
      const xAt = i => nCat === 1 ? padL + plotW / 2 : padL + (i * plotW) / (nCat - 1);
      const yAt = v => padT + plotH - ((Math.max(minVal, Math.min(maxVal, v)) - minVal) / span) * plotH;

      let grid = '';
      for (let i = 0; i <= 4; i++) {
        const val = minVal + (span * i) / 4;
        const y = yAt(val);
        grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#cbd5e1"/>`;
        grid += `<text x="${padL - 7}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="600" fill="#334155">${Math.round(val)}%</text>`;
      }
      const metaOverlay = metaLine != null
        ? renderSvgMetaLineOverlay({ origTitle, metaLine, my: yAt(metaLine), padL, W, padR })
        : '';
      let lines = '';
      series.forEach((ser, si) => {
        const pts = [];
        ser.values.forEach((val, ci) => {
          if (val == null || isNaN(val)) return;
          pts.push({ x: xAt(ci), y: yAt(val), val: Number(val), cat: categories[ci] });
        });
        if (pts.length > 1) {
          lines += `<polyline fill="none" stroke="${ser.color}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" points="${pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}"/>`;
        }
        pts.forEach(p => {
          const dyLbl = si % 2 === 0 ? -10 : 16;
          lines += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.6" fill="${ser.color}" stroke="#ffffff" stroke-width="1.5"><title>${escapeHtml(p.cat)} • ${escapeHtml(ser.name)}: ${p.val.toFixed(1)}%</title></circle>`;
          lines += `<text x="${p.x.toFixed(1)}" y="${(p.y + dyLbl).toFixed(1)}" text-anchor="middle" font-size="10.4" font-weight="800" fill="${ser.color}">${p.val.toFixed(1)}%</text>`;
        });
      });
      const xLabels = categories.map((c, i) => `<text x="${xAt(i).toFixed(1)}" y="${padT + plotH + 19}" text-anchor="middle" font-size="11.2" font-weight="700" fill="#1e293b">${escapeHtml(c)}</text>`).join('');

      const apexSpecLine = escapeHtml(JSON.stringify({ kind: 'line', title, subtitle, categories, series, minVal, maxVal, isPercent: true, metaLine, height, full }));
      return `<div class="sgq-chart-card${full ? ' full' : ''}" data-apex-spec="${apexSpecLine}" data-sgq-meta="${escapeHtml(JSON.stringify({ origKey: origTitle, title, subtitle, seriesNames: series.map(s => s.name), categories }))}">
        ${renderSvgChartCardHeader(title, subtitle, origTitle)}
        <div class="sgq-chart-svg-wrap"><svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(title)}">${grid}${lines}${metaOverlay}${xLabels}<line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.2"/></svg></div>
        ${renderSvgLegend(series)}
      </div>`;
    }

    function trocarModoGraficosSgq(modo) {
      secGrafModo = modo;
      document.getElementById('secGrafModeAvisos')?.classList.toggle('active', modo === 'AVISOS');
      document.getElementById('secGrafModeMeteoro')?.classList.toggle('active', modo === 'METEOROMARINHA');
      document.getElementById('secGrafModeAtendimento')?.classList.toggle('active', modo === 'ATENDIMENTO');
      renderizarGraficosSgq();
    }

    function coletarLinhasAvisosConsolidadas() {
      const seen = new Map();
      const liveAv = typeof globalThis !== 'undefined' ? globalThis.smmLiveCompRun?.AVISOS : null;
      const runsAv = [...(sectionData.runs || []).filter(r => r.tipo === 'AVISOS'), ...(liveAv ? [liveAv] : [])];
      runsAv.forEach(r => {
        const fbPer = String(r.periodo || '');
        (r.rows || []).forEach(rw => {
          const per = typeof extrairPeriodoRealLinhaAvisoSMM === 'function'
            ? extrairPeriodoRealLinhaAvisoSMM(rw, fbPer)
            : (/^\d{4}-\d{2}$/.test(fbPer) ? fbPer : String(rw.dtIniISO || rw.refDate || '2026-01').slice(0, 7));
          const anoCal = parseInt(per.slice(0, 4), 10) || 2026;
          const mesNum = parseInt(per.slice(5, 7), 10) || 1;
          const ciclo = obterAnoCicloSgq(anoCal, mesNum);
          const tri = obterTrimestreSgq(mesNum);
          const enriched = { ...rw, periodo: per, anoCal, mesNum, ciclo, tri, fen: classificarFenomenoAviso(rw.tipo) };
          const key = typeof gerarChaveUnicaLinhaAvisoSMM === 'function'
            ? gerarChaveUnicaLinhaAvisoSMM(rw, per)
            : `${per}|${rw.numAviso || ''}|${rw.area || ''}`;
          const prev = seen.get(key);
          if (!prev) { seen.set(key, enriched); return; }
          const prevMan = typeof linhaFoiRevisadaManualmenteSMM === 'function' && linhaFoiRevisadaManualmenteSMM(prev);
          const curMan = typeof linhaFoiRevisadaManualmenteSMM === 'function' && linhaFoiRevisadaManualmenteSMM(rw);
          if (prevMan && !curMan) return;
          seen.set(key, enriched);
        });
      });
      return Array.from(seen.values());
    }

    function coletarLinhasMeteoroConsolidadas() {
      const seen = new Map();
      const liveMm = typeof globalThis !== 'undefined' ? globalThis.smmLiveCompRun?.METEOROMARINHA : null;
      const runsMm = [...(sectionData.runs || []).filter(r => r.tipo === 'METEOROMARINHA'), ...(liveMm ? [liveMm] : [])];
      runsMm.forEach(r => {
        const per = String(r.periodo || '');
        (r.rows || []).forEach(rw => {
          const dt = String(rw.data || (/^\d{4}-\d{2}$/.test(per) ? per + '-01' : '2026-01-01'));
          const anoCal = parseInt(dt.slice(0, 4), 10) || 2026;
          const mesNum = parseInt(dt.slice(5, 7), 10) || 1;
          const ciclo = obterAnoCicloSgq(anoCal, mesNum);
          const tri = obterTrimestreSgq(mesNum);
          const enriched = { ...rw, periodo: dt.slice(0, 7), anoCal, mesNum, ciclo, tri };
          const key = typeof gerarChaveUnicaLinhaMeteoroSMM === 'function'
            ? gerarChaveUnicaLinhaMeteoroSMM(rw, per)
            : `${dt.slice(0, 10)}|${rw.prazo || ''}|${rw.area || ''}`;
          const prev = seen.get(key);
          if (!prev) { seen.set(key, enriched); return; }
          const prevMan = typeof linhaFoiRevisadaManualmenteSMM === 'function' && linhaFoiRevisadaManualmenteSMM(prev);
          const curMan = typeof linhaFoiRevisadaManualmenteSMM === 'function' && linhaFoiRevisadaManualmenteSMM(rw);
          if (prevMan && !curMan) return;
          if (prev.sgqC != null && rw.sgqC == null && String(rw.veredito || '') === 'NÃO OBSERVADO') return;
          seen.set(key, enriched);
        });
      });
      return Array.from(seen.values());
    }

    function obterCicloAlvoEdicaoSgq(fYear, allRows) {
      if (fYear && fYear !== 'ALL') return String(fYear);
      const anoAtual = String(new Date().getFullYear());
      const ciclos = Array.from(new Set((allRows || []).map(x => String(x.ciclo)))).sort();
      if (ciclos.includes(anoAtual)) return anoAtual;
      return ciclos[0] || anoAtual;
    }

    function parseNumeroManualSgq(raw, isInt = false) {
      const s = String(raw ?? '').trim().replace('%', '').replace(',', '.');
      if (s === '' || s === '—' || s === '-') return null;
      const v = Number(s);
      if (!isFinite(v) || v < 0) return null;
      if (isInt) return Math.max(0, Math.round(v));
      return Number(Math.max(0, Math.min(100, v)).toFixed(1));
    }

    function rerenderSgqPreservandoScroll() {
      const wsBody = document.querySelector('#sectionWorkspaceBackdrop .section-ws-body');
      const st = wsBody ? wsBody.scrollTop : 0;
      renderizarGraficosSgq();
      if (wsBody) wsBody.scrollTop = st;
    }

    function obterContagensBaseAvisosTri(ciclo, tri) {
      const sub = coletarLinhasAvisosConsolidadas().filter(r => String(r.ciclo) === String(ciclo) && r.tri === tri);
      if (!sub.length) return { c: null, a: null, i: null, n: null, iaamtManual: null };
      return {
        c: sub.filter(r => r.veredito === 'CORRETO').length,
        a: sub.filter(r => r.veredito === 'ACEITÁVEL').length,
        i: sub.filter(r => r.veredito === 'INCORRETO').length,
        n: sub.filter(r => r.veredito === 'NÃO OBSERVADO').length,
        iaamtManual: null
      };
    }

    function editarCelulaSgqAvisos(ciclo, tri, campo, rawVal) {
      sectionData.manualSgq = normalizarManualSgqObj(sectionData.manualSgq);
      const k = `${ciclo}|${tri}`;
      const base = sectionData.manualSgq.avisos[k] ? { ...sectionData.manualSgq.avisos[k] } : obterContagensBaseAvisosTri(ciclo, tri);
      if (campo === 'iaamtManual') {
        base.iaamtManual = parseNumeroManualSgq(rawVal, false);
      } else {
        base[campo] = parseNumeroManualSgq(rawVal, true);
        base.iaamtManual = null;
      }
      const tudoVazio = ['c', 'a', 'i', 'n', 'iaamtManual'].every(f => base[f] == null);
      if (tudoVazio) delete sectionData.manualSgq.avisos[k];
      else sectionData.manualSgq.avisos[k] = base;
      if (typeof registrarMudancaRegraAuto === 'function') {
        registrarMudancaRegraAuto('SGQ / Metas', `Ajuste manual em Avisos (${tri} / ${ciclo})`, `Campo "${campo}" definido como "${rawVal || 'limpo'}".`, '', { save: false });
      }
      salvarDadosSecaoNuvem();
      rerenderSgqPreservandoScroll();
      if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('comp_sgq', { skipAuditRebuild: true, tipo: 'AVISOS' });
      mostrarToast(`✏️ ${tri} (${ciclo}) atualizado e salvo na nuvem.`, 2200);
    }

    function obterBaseMeteoroTri(ciclo, tri) {
      const sub = coletarLinhasMeteoroConsolidadas().filter(r => String(r.ciclo) === String(ciclo) && r.tri === tri);
      const s24 = somarContadoresSgq(sub.filter(r => r.prazo === '24H'), 'IAMET24');
      const s48 = somarContadoresSgq(sub.filter(r => r.prazo === '48H'), 'IAMET48');
      return {
        sgq24: s24.sgq, sgq48: s48.sgq,
        pc24: s24.pc, pc48: s48.pc,
        pa24: s24.pa, pa48: s48.pa,
        pi24: s24.pi, pi48: s48.pi
      };
    }

    function editarCelulaSgqMeteoro(ciclo, tri, campo, rawVal) {
      sectionData.manualSgq = normalizarManualSgqObj(sectionData.manualSgq);
      const k = `${ciclo}|${tri}`;
      const entry = sectionData.manualSgq.meteoro[k] ? { ...sectionData.manualSgq.meteoro[k] } : obterBaseMeteoroTri(ciclo, tri);
      const val = parseNumeroManualSgq(rawVal, false);
      entry[campo] = val;

      const p = campo.endsWith('48') ? '48' : '24';
      const kSgq = 'sgq' + p, kPc = 'pc' + p, kPa = 'pa' + p, kPi = 'pi' + p;
      const r1 = v => Number(Math.max(0, Math.min(100, v)).toFixed(1));
      if (campo === kPc || campo === kPa) {
        if (entry[kPc] != null || entry[kPa] != null) {
          entry[kSgq] = r1((entry[kPc] || 0) + (entry[kPa] || 0));
          entry[kPi] = r1(100 - entry[kSgq]);
        }
      } else if (campo === kSgq) {
        if (val != null) {
          entry[kPi] = r1(100 - val);
          if (entry[kPc] != null && val >= entry[kPc]) entry[kPa] = r1(val - entry[kPc]);
        }
      } else if (campo === kPi) {
        if (val != null) entry[kSgq] = r1(100 - val);
      }

      const keys = ['sgq24', 'sgq48', 'pc24', 'pc48', 'pa24', 'pa48', 'pi24', 'pi48'];
      const tudoVazio = keys.every(f => entry[f] == null);
      if (tudoVazio) delete sectionData.manualSgq.meteoro[k];
      else sectionData.manualSgq.meteoro[k] = entry;
      if (typeof registrarMudancaRegraAuto === 'function') {
        registrarMudancaRegraAuto('SGQ / Metas', `Ajuste manual em Meteoromarinha (${tri} / ${ciclo})`, `Campo "${campo}" definido como "${rawVal || 'limpo'}".`, '', { save: false });
      }
      salvarDadosSecaoNuvem();
      rerenderSgqPreservandoScroll();
      if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('comp_sgq', { skipAuditRebuild: true, tipo: 'METEOROMARINHA' });
      mostrarToast(`✏️ ${tri} (${ciclo}) atualizado — barras recalculadas e salvas na nuvem.`, 2400);
    }

    function limparManualSgqTrimestre(modoKey, ciclo, tri) {
      sectionData.manualSgq = normalizarManualSgqObj(sectionData.manualSgq);
      const k = `${ciclo}|${tri}`;
      delete sectionData.manualSgq[modoKey][k];
      if (typeof registrarMudancaRegraAuto === 'function') {
        registrarMudancaRegraAuto('SGQ / Metas', `Retorno ao cálculo automático (${modoKey} • ${tri}/${ciclo})`, 'Valores manuais do trimestre foram limpos.', '', { save: false });
      }
      salvarDadosSecaoNuvem();
      rerenderSgqPreservandoScroll();
      if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('comp_sgq', { skipAuditRebuild: true });
      mostrarToast(`↺ ${tri} (${ciclo}) voltou ao cálculo automático do script.`, 2300);
    }

    function limparTodosManuaisSgqCiclo(modoKey, ciclo) {
      sectionData.manualSgq = normalizarManualSgqObj(sectionData.manualSgq);
      const pref = `${ciclo}|`;
      Object.keys(sectionData.manualSgq[modoKey]).forEach(k => {
        if (k.startsWith(pref)) delete sectionData.manualSgq[modoKey][k];
      });
      salvarDadosSecaoNuvem();
      rerenderSgqPreservandoScroll();
      if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('comp_sgq', { skipAuditRebuild: true });
      mostrarToast(`↺ Valores manuais do ciclo ${ciclo} removidos.`, 2300);
    }

    let secGrafSelectedYear = null;
    let secGrafWindowMode = 'ROLLING4';

    function trocarModoJanelaSgq(mode) {
      secGrafWindowMode = mode === 'FIXED_YEAR' ? 'FIXED_YEAR' : 'ROLLING4';
      rerenderSgqPreservandoScroll();
    }

    function resolverJanela4TrimestresSgqUI(modo, cicloAlvo, allRows, manMap = {}) {
      const trisOrd = ['1º TRI', '2º TRI', '3º TRI', '4º TRI'];
      const hasSeedFor = (cNum, tNum) => {
        if (typeof SMM_SGQ_ID_OFFICIAL_SEED !== 'object' || !SMM_SGQ_ID_OFFICIAL_SEED) return false;
        const k = `${cNum}|${tNum}`;
        if (modo === 'AVISOS') return Boolean(SMM_SGQ_ID_OFFICIAL_SEED.IAAMT?.[k]);
        return Boolean(SMM_SGQ_ID_OFFICIAL_SEED.IAMET24?.[k] || SMM_SGQ_ID_OFFICIAL_SEED.IAMET48?.[k]);
      };
      const hasDataFor = (cNum, tNum) => {
        const triCod = `${tNum}º TRI`;
        if ((allRows || []).some(r => String(r.ciclo) === String(cNum) && r.tri === triCod)) return true;
        const mObj = manMap?.[`${cNum}|${triCod}`];
        if (mObj && Object.values(mObj).some(v => v != null)) return true;
        if (hasSeedFor(cNum, tNum)) return true;
        return false;
      };
      const isParcial = (cNum, tNum) => (typeof trimestreEstaEmAndamentoSgqSMM === 'function'
        ? trimestreEstaEmAndamentoSgqSMM(cNum, tNum)
        : false);

      let endCiclo = Number(cicloAlvo) || new Date().getFullYear();
      let endTriNum = 4;
      if (secGrafWindowMode === 'FIXED_YEAR') {
        return [1, 2, 3, 4].map(tNum => ({
          ciclo: endCiclo,
          triNum: tNum,
          tri: trisOrd[tNum - 1],
          isParcial: isParcial(endCiclo, tNum)
        }));
      }

      let found = false;
      let y = endCiclo;
      let t = 4;
      for (let steps = 0; steps < 8; steps++) {
        if (hasDataFor(y, t)) {
          endCiclo = y;
          endTriNum = t;
          found = true;
          break;
        }
        t -= 1;
        if (t < 1) { t = 4; y -= 1; }
      }
      if (!found) {
        endCiclo = Number(cicloAlvo) || new Date().getFullYear();
        endTriNum = 4;
      }

      const slots = [];
      let cy = endCiclo;
      let ct = endTriNum;
      for (let k = 0; k < 4; k++) {
        slots.unshift({
          ciclo: cy,
          triNum: ct,
          tri: trisOrd[ct - 1],
          isParcial: isParcial(cy, ct)
        });
        ct -= 1;
        if (ct < 1) { ct = 4; cy -= 1; }
      }
      return slots;
    }

    function selecionarAnoGraficosSgq(yr) {
      secGrafSelectedYear = yr || 'ALL';
      const yrSel = document.getElementById('secGrafYearFilter');
      if (yrSel) yrSel.value = secGrafSelectedYear;
      const triSel = document.getElementById('secGrafTriFilter');
      if (triSel) triSel.value = 'ALL';
      const mSel = document.getElementById('secGrafMonthFilter');
      if (mSel) mSel.value = 'ALL';
      renderizarGraficosSgq();
    }

    function renderizarGraficosSgq() {
      const yrSel = document.getElementById('secGrafYearFilter');
      const triSel = document.getElementById('secGrafTriFilter');
      const mSel = document.getElementById('secGrafMonthFilter');
      const tabsEl = document.getElementById('secGrafYearTabs');
      const cont = document.getElementById('secGraficosContainer');
      if (!cont) return;

      if (typeof SMM_SGQ_ID_OFFICIAL_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function' && !renderizarGraficosSgq._seedLoading) {
        renderizarGraficosSgq._seedLoading = true;
        garantirSubMouraSeedCarregadoSMM().then(() => {
          renderizarGraficosSgq._seedLoading = false;
          if (document.getElementById('secSubGraficos')?.classList.contains('active')) renderizarGraficosSgq();
        }).catch(() => { renderizarGraficosSgq._seedLoading = false; });
      }

      const isAtendMode = secGrafModo === 'ATENDIMENTO';
      if (triSel) triSel.style.display = isAtendMode ? 'none' : '';
      if (mSel) mSel.style.display = isAtendMode ? 'none' : '';
      if (isAtendMode) {
        if (tabsEl) tabsEl.innerHTML = '';
        if (typeof renderizarPainelGraficosAtendimentoCH10SMM === 'function') {
          renderizarPainelGraficosAtendimentoCH10SMM('secGraficosContainer', { context: 'SGQ_GRAFICOS' });
        }
        return;
      }

      sectionData.manualSgq = normalizarManualSgqObj(sectionData.manualSgq);
      const modoKey = secGrafModo === 'AVISOS' ? 'avisos' : 'meteoro';
      const allBase = secGrafModo === 'AVISOS' ? coletarLinhasAvisosConsolidadas() : coletarLinhasMeteoroConsolidadas();
      const anoAtual = String(new Date().getFullYear());
      const ciclosSet = new Set(allBase.map(x => String(x.ciclo)));
      Object.keys(sectionData.manualSgq[modoKey] || {}).forEach(k => {
        const cy = k.split('|')[0];
        if (cy) ciclosSet.add(cy);
      });
      ciclosSet.add(anoAtual);
      const ciclos = Array.from(ciclosSet).sort();

      if (secGrafSelectedYear === null || (secGrafSelectedYear !== 'ALL' && !ciclos.includes(secGrafSelectedYear))) {
        const latestWithData = ciclos.slice().reverse().find(c =>
          allBase.some(x => String(x.ciclo) === c)
          || Object.entries(sectionData.manualSgq[modoKey] || {}).some(([k, v]) => k.startsWith(`${c}|`) && v && Object.values(v).some(val => val != null))
        );
        secGrafSelectedYear = latestWithData || (ciclos.includes(anoAtual) ? anoAtual : ciclos[ciclos.length - 1]);
      }
      if (yrSel) {
        yrSel.innerHTML = `<option value="ALL">Todos os ciclos (${ciclos.length})</option>` + ciclos.map(c => `<option value="${c}">Ciclo SGQ ${c}</option>`).join('');
        yrSel.value = secGrafSelectedYear;
      }
      if (tabsEl) {
        const countByCiclo = {};
        allBase.forEach(x => { const cy = String(x.ciclo); countByCiclo[cy] = (countByCiclo[cy] || 0) + 1; });
        const infoTxt = secGrafSelectedYear === 'ALL'
          ? 'Exibindo todos os ciclos consolidados'
          : `Exibindo somente o Ciclo SGQ ${secGrafSelectedYear} (Dez/${Number(secGrafSelectedYear) - 1} a Nov/${secGrafSelectedYear})`;
        tabsEl.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;flex:1 1 auto;">`
          + `<span style="font-size:0.72rem;font-weight:800;color:var(--text-muted);margin-right:2px;">📅 ANO (Ciclo SGQ):</span>`
          + ciclos.map(c => `<button type="button" class="files-year-btn ${secGrafSelectedYear === c ? 'active' : ''}" onclick="selecionarAnoGraficosSgq('${c}')">📅 ${escapeHtml(c)} <span class="badge ${secGrafSelectedYear === c ? 'badge-info' : 'badge-muted'}" style="font-size:0.65rem;">${countByCiclo[c] || 0}</span></button>`).join('')
          + `<button type="button" class="files-year-btn ${secGrafSelectedYear === 'ALL' ? 'active' : ''}" onclick="selecionarAnoGraficosSgq('ALL')">Todos os anos <span class="badge ${secGrafSelectedYear === 'ALL' ? 'badge-info' : 'badge-muted'}" style="font-size:0.65rem;">${allBase.length}</span></button>`
          + `</div>`
          + `<span class="badge badge-info" style="font-size:0.72rem;font-weight:700;">${escapeHtml(infoTxt)}</span>`;
      }
      const fYear = secGrafSelectedYear;
      const trisComDados = Array.from(new Set([
        ...allBase.filter(x => fYear === 'ALL' || String(x.ciclo) === String(fYear)).map(x => x.tri).filter(Boolean),
        ...Object.keys(sectionData.manualSgq[modoKey] || {}).filter(k => fYear === 'ALL' || k.startsWith(`${fYear}|`)).map(k => k.split('|')[1]).filter(Boolean)
      ]));
      const mesesComDados = Array.from(new Set(
        allBase.filter(x => fYear === 'ALL' || String(x.ciclo) === String(fYear)).map(x => String(x.mesNum || '').padStart(2, '0')).filter(Boolean)
      ));
      const fTri = typeof sincronizarSelectTrimestresSGQV53 === 'function'
        ? sincronizarSelectTrimestresSGQV53(triSel, fYear, trisComDados, 'Todos trimestres')
        : (triSel?.value || 'ALL');
      const fMonth = typeof sincronizarSelectMesesSGQV53 === 'function'
        ? sincronizarSelectMesesSGQV53(mSel, fYear, fTri, mesesComDados)
        : (mSel?.value || 'ALL');
      const heroBannerHtml = `<div class="sgq-parallax-hero sgq-no-export" aria-hidden="false">
        <img class="sgq-parallax-layer" data-parallax-speed="0.16" src="assets/img/sgq-parallax-hero.svg" alt="" />
        <div class="sgq-parallax-hero-overlay">
          <div class="sgq-parallax-hero-kicker">DHN • CHM • SEÇÃO CH-12.2 • PAINEL INTERATIVO SGQ</div>
          <div class="sgq-parallax-hero-title">${secGrafModo === 'AVISOS' ? 'Indicadores de Desempenho — Avisos de Mau Tempo (IAAMT)' : 'Indicadores de Desempenho — Boletim Meteoromarinha (IAMET)'}</div>
          <div class="sgq-parallax-hero-sub">${fYear === 'ALL' ? 'Visão consolidada de todos os ciclos' : `Ciclo SGQ ${escapeHtml(fYear)}`} ${fTri !== 'ALL' ? `• ${escapeHtml(fTri)}` : ''} • Gráficos animados em tela (Fichas Oficiais A4/ODT preservadas)</div>
        </div>
      </div>`;
      if (secGrafModo === 'AVISOS') cont.innerHTML = heroBannerHtml + montarHtmlGraficosAvisos(allBase, fYear, fTri, fMonth);
      else cont.innerHTML = heroBannerHtml + montarHtmlGraficosMeteoro(allBase, fYear, fTri, fMonth);
      if (typeof hidratarGraficosApexSgqV53 === 'function') hidratarGraficosApexSgqV53(cont);
      if (typeof inicializarParalaxeSgqV53 === 'function') inicializarParalaxeSgqV53();
      if (typeof sincronizarQuadroTrimestralDestacadoV50 === 'function') sincronizarQuadroTrimestralDestacadoV50();
    }

    function gerarHtmlQuadroTrimestralSgqV50(modo) {
      const m = modo === 'METEOROMARINHA' ? 'METEOROMARINHA' : 'AVISOS';
      sectionData.manualSgq = normalizarManualSgqObj(sectionData.manualSgq);
      const allBase = m === 'AVISOS' ? coletarLinhasAvisosConsolidadas() : coletarLinhasMeteoroConsolidadas();
      const anoAtual = String(new Date().getFullYear());
      const fYear = document.getElementById('secGrafYearFilter')?.value || secGrafSelectedYear || anoAtual;
      const fTri = document.getElementById('secGrafTriFilter')?.value || 'ALL';
      const fMonth = document.getElementById('secGrafMonthFilter')?.value || 'ALL';
      const fullHtml = m === 'AVISOS'
        ? montarHtmlGraficosAvisos(allBase, fYear, fTri, fMonth)
        : montarHtmlGraficosMeteoro(allBase, fYear, fTri, fMonth);
      const tblId = m === 'AVISOS' ? 'tblExcelIaamt' : 'tblExcelGrafSgq';
      if (typeof document !== 'undefined') {
        const tmp = document.createElement('div');
        tmp.innerHTML = fullHtml;
        const tbl = tmp.querySelector(`#${tblId}`);
        if (tbl) return tbl.outerHTML;
      }
      const re = new RegExp(`<table[^>]*id=["']${tblId}["'][\\s\\S]*?<\\/table>`, 'i');
      const match = fullHtml.match(re);
      return match ? match[0] : '';
    }

    function pct1(num, den) {
      return den > 0 ? Number(((num / den) * 100).toFixed(1)) : null;
    }

    function montarHtmlGraficosAvisos(allRows, fYear, fTri, fMonth = 'ALL') {
      const manAv = normalizarManualSgqObj(sectionData.manualSgq).avisos;
      const cicloAlvo = obterCicloAlvoEdicaoSgq(fYear, allRows);
      const rows = allRows.filter(r =>
        (fYear === 'ALL' || String(r.ciclo) === fYear)
        && (fTri === 'ALL' || r.tri === fTri)
        && (fMonth === 'ALL' || String(r.mesNum).padStart(2, '0') === fMonth)
      );
      if (!rows.length && !Object.keys(manAv).length && fYear === 'ALL' && fMonth === 'ALL') {
        return `<div class="empty-state" style="padding:28px;">Nenhum dado de Avisos de Mau Tempo encontrado para o filtro selecionado.</div>`;
      }
      const fMonthTag = fMonth === 'ALL' ? '' : ` • Mês ${fMonth}`;
      const feidCfgAv = typeof obterMetasFeidSMM === 'function' ? obterMetasFeidSMM() : { feidRef: 'FEID 12-01/2024', IAAMT: 85 };
      const feidRefsAv = typeof obterRefsFeidSMM === 'function' ? obterRefsFeidSMM() : { IAAMT: feidCfgAv.feidRef };
      const FEID_REF = feidRefsAv.IAAMT || feidCfgAv.feidRef || 'FEID 12-01/2024';
      const META_IAAMT = feidCfgAv.IAAMT;
      const feidObjAv = typeof obterFeidAtivaV55 === 'function' ? obterFeidAtivaV55('IAAMT') : null;
      const cAvObj = feidObjAv?.params || {};
      const PESO_SCORE_CORRETO = Number.isFinite(Number(cAvObj.pesoCorreto)) ? Number(cAvObj.pesoCorreto) : 1.0;
      const PESO_SCORE_ACEITAVEL = Number.isFinite(Number(cAvObj.pesoAceitavel)) ? Number(cAvObj.pesoAceitavel) : 0.7;
      const calcAvFeid = (cc, aa, ii, nn = 0) => (typeof calcularIndiceFeidV55 === 'function')
        ? calcularIndiceFeidV55('IAAMT', cc, aa, ii, nn)
        : (() => {
            const dv = cc + aa + ii;
            return { indicePct: pct1(cc + aa, dv), taePct: pct1(cc, dv), incPct: pct1(ii, dv), scorePct: pct1(cc * PESO_SCORE_CORRETO + aa * PESO_SCORE_ACEITAVEL, dv), denom: dv };
          })();
      const tris = ['1º TRI', '2º TRI', '3º TRI', '4º TRI'];
      const triShort = ['1TRIM', '2TRIM', '3TRIM', '4TRIM'];
      const triLabels = ['1º TRI (DEZ–FEV)', '2º TRI (MAR–MAI)', '3º TRI (JUN–AGO)', '4º TRI (SET–NOV)'];
      const TD_BASE = 'border:1px solid #BFBFBF;padding:4px 8px;color:#000000;font-family:Calibri,Arial,sans-serif;font-size:11.5px;text-align:center;';

      const calcTriAviso = (listRows, cicloRef, t, triNumOpt = null) => {
        const sub = listRows.filter(r => r.tri === t && String(r.ciclo) === String(cicloRef));
        let c = sub.filter(r => r.veredito === 'CORRETO').length;
        let a = sub.filter(r => r.veredito === 'ACEITÁVEL').length;
        let i = sub.filter(r => r.veredito === 'INCORRETO').length;
        let n = sub.filter(r => r.veredito === 'NÃO OBSERVADO').length;
        let isManual = false;
        let fromSeed = false;
        let iaamt = null, tae = null, incPct = null, score = null;
        const mObj = manAv[`${cicloRef}|${t}`];
        const hasManual = mObj && ['c', 'a', 'i', 'n', 'iaamtManual'].some(f => mObj[f] != null);
        if (hasManual) {
          isManual = true;
          c = mObj.c ?? 0; a = mObj.a ?? 0; i = mObj.i ?? 0; n = mObj.n ?? 0;
          const rF = calcAvFeid(c, a, i, n);
          if (rF.denom > 0) {
            iaamt = rF.indicePct;
            tae = rF.taePct;
            incPct = rF.incPct;
            score = rF.scorePct;
          } else if (mObj.iaamtManual != null) {
            iaamt = Number(mObj.iaamtManual);
            incPct = Number((100 - iaamt).toFixed(1));
            tae = null; score = null;
          }
          return { cicloRef: String(cicloRef), tri: t, c, a, i, n, aval: c + a + i, iaamt, tae, incPct, score, isManual, fromSeed };
        }
        const aval = c + a + i;
        if (aval === 0 && n === 0 && typeof SMM_SGQ_ID_OFFICIAL_SEED === 'object' && SMM_SGQ_ID_OFFICIAL_SEED?.IAAMT) {
          const tn = triNumOpt || parseInt(String(t), 10) || 1;
          const cyNum = Number(cicloRef);
          const isAssinado = (cyNum < 2026) || (cyNum === 2026 && tn <= 3);
          const off = isAssinado ? SMM_SGQ_ID_OFFICIAL_SEED.IAAMT[`${cyNum}|${tn}`] : null;
          if (off) {
            fromSeed = true;
            iaamt = Number(off.c);
            incPct = Number(off.i);
            return { cicloRef: String(cicloRef), tri: t, c: 0, a: 0, i: 0, n: 0, aval: 0, iaamt, tae: null, incPct, score: null, isManual: false, fromSeed: true };
          }
        }
        const rF = calcAvFeid(c, a, i, n);
        iaamt = rF.indicePct;
        tae = rF.taePct;
        incPct = rF.incPct;
        score = rF.scorePct;
        return { cicloRef: String(cicloRef), tri: t, c, a, i, n, aval, iaamt, tae, incPct, score, isManual, fromSeed };
      };

      // Bloco 1: IAAMT Trimestral (Janela Móvel 4 Trimestres ou Ano Fixo + edição manual + auto-atualiza gráficos abaixo)
      const rowsForWindowAv = fMonth === 'ALL' ? allRows : allRows.filter(r => String(r.mesNum).padStart(2, '0') === fMonth);
      const winSlotsAv = resolverJanela4TrimestresSgqUI('AVISOS', cicloAlvo, rowsForWindowAv, manAv);
      const triStats = winSlotsAv.map(sl => ({
        ...calcTriAviso(rowsForWindowAv, sl.ciclo, sl.tri, sl.triNum),
        slotCiclo: String(sl.ciclo),
        triNum: sl.triNum,
        isParcial: sl.isParcial,
        colHeader: `${sl.triNum}TRIM${sl.ciclo}`,
        barLabel: `${sl.triNum}TRIM${sl.ciclo}${sl.isParcial ? ' (PARC.)' : ''}`
      }));
      const qtdManuaisAv = triStats.filter(s => s.isManual).length;
      const cellInpAv = (s, campo, val) => {
        const isEmpty = !s.isManual && s.aval === 0 && s.n === 0;
        const cls = isEmpty ? 'sgq-cell-input is-empty' : (s.isManual ? 'sgq-cell-input is-manual' : 'sgq-cell-input');
        return `<input class="${cls}" type="text" inputmode="numeric" data-unit="" data-empty-text="0" value="${isEmpty ? '' : (val ?? '')}" placeholder="—" aria-label="${escapeHtml(s.colHeader)} ${campo}" onchange="editarCelulaSgqAvisos('${s.slotCiclo}','${s.tri}','${campo}',this.value)" onkeydown="if(event.key==='Enter')this.blur()" />`;
      };
      const iaamtTblHtml = `<table id="tblExcelIaamt" class="excel-doc-table" border="1" cellspacing="0" cellpadding="4">
        <tr><th colspan="5" style="background:#1B365D;color:#FFFFFF;font-size:12.5px;font-weight:bold;text-align:center;border:1px solid #BFBFBF;padding:6px;">IAAMT ${secGrafWindowMode === 'ROLLING4' ? escapeHtml(triStats.map(s => s.colHeader).join(' • ')) : escapeHtml(fYear === 'ALL' ? 'CONSOLIDADO (edição: ciclo ' + cicloAlvo + ')' : fYear)} — ${escapeHtml(FEID_REF)} (META &gt;= ${META_IAAMT}% | PERIODICIDADE: TRIMESTRAL)</th></tr>
        <tr><th style="background:#2A6099;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:5px;">AVALIAÇÃO</th>${triStats.map(s => `<th style="background:#00A933;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:5px;">${escapeHtml(s.colHeader)}${s.isParcial ? ' <span style="font-size:9px;background:#fef08a;color:#713f12;padding:1px 4px;border-radius:3px;">PARC.</span>' : ''}${s.isManual ? ` <button type="button" class="sgq-reset-tri-btn sgq-no-export" title="Voltar ao valor automático do script" onclick="limparManualSgqTrimestre('avisos','${s.slotCiclo}','${s.tri}')">↺</button>` : ''}</th>`).join('')}</tr>
        <tr><td style="${TD_BASE}background:#FFFFFF;">CORRETO</td>${triStats.map(s => `<td style="${TD_BASE}background:#FFFFFF;">${cellInpAv(s, 'c', s.c)}</td>`).join('')}</tr>
        <tr><td style="${TD_BASE}background:#FFFFFF;">ACEITÁVEL</td>${triStats.map(s => `<td style="${TD_BASE}background:#FFFFFF;">${cellInpAv(s, 'a', s.a)}</td>`).join('')}</tr>
        <tr><td style="${TD_BASE}background:#FFFFFF;">INCORRETO</td>${triStats.map(s => `<td style="${TD_BASE}background:#FFFFFF;">${cellInpAv(s, 'i', s.i)}</td>`).join('')}</tr>
        <tr><td style="${TD_BASE}background:#FFFFFF;">NÃO OBSERVADO</td>${triStats.map(s => `<td style="${TD_BASE}background:#FFFFFF;">${cellInpAv(s, 'n', s.n)}</td>`).join('')}</tr>
        <tr><td colspan="5" style="background:#FFFFFF;height:8px;border:none;"></td></tr>
        <tr><th style="background:#2A6099;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:5px;">AVALIAÇÃO</th>${triStats.map(s => `<th style="background:#00A933;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:5px;">${escapeHtml(s.colHeader)}</th>`).join('')}</tr>
        <tr><td style="${TD_BASE}background:#FFFFFF;">CORRETO + ACEITÁVEL</td>${triStats.map(s => `<td style="${TD_BASE}background:#FFFFFF;"><input class="sgq-cell-input ${s.iaamt == null ? 'is-empty' : (s.isManual && s.aval === 0 ? 'is-manual' : '')}" type="text" inputmode="decimal" data-unit="%" data-empty-text="" value="${s.iaamt != null ? s.iaamt.toFixed(1) : ''}" placeholder="—" aria-label="${escapeHtml(s.colHeader)} IAAMT %" onchange="editarCelulaSgqAvisos('${s.slotCiclo}','${s.tri}','iaamtManual',this.value)" onkeydown="if(event.key==='Enter')this.blur()" /></td>`).join('')}</tr>
        <tr><td style="${TD_BASE}background:#FFFFFF;">INCORRETO</td>${triStats.map(s => `<td style="${TD_BASE}background:#FFFFFF;">${s.incPct != null ? s.incPct.toFixed(1) + '%' : ''}</td>`).join('')}</tr>
        <tr><td style="${TD_BASE}background:#800080;color:#FFFFFF;font-weight:bold;">IAAMT</td>${triStats.map(s => `<td style="${TD_BASE}background:#FFFFFF;font-weight:bold;">${s.iaamt != null ? s.iaamt.toFixed(1) + '%' : ''}</td>`).join('')}</tr>
        <tr><td style="${TD_BASE}background:#E8EEF5;font-weight:bold;">META ${escapeHtml(FEID_REF)} (&gt;= ${META_IAAMT}%)</td>${triStats.map(() => `<td style="${TD_BASE}background:#E8EEF5;">${META_IAAMT.toFixed(1)}%</td>`).join('')}</tr>
        <tr><td style="${TD_BASE}background:#FFFFFF;font-weight:bold;">STATUS META</td>${triStats.map(s => {
          if (s.iaamt == null) return `<td style="${TD_BASE}background:#FFFFFF;font-weight:bold;">-</td>`;
          return s.iaamt >= META_IAAMT
            ? `<td style="${TD_BASE}background:#E2EFDA;color:#274E13;font-weight:bold;">ATINGIDA</td>`
            : `<td style="${TD_BASE}background:#FCE4D6;color:#990000;font-weight:bold;">ABAIXO</td>`;
        }).join('')}</tr>
      </table>`;
      const hintBarAv = `<div class="sgq-edit-hint sgq-no-export" style="justify-content:space-between;flex-wrap:wrap;gap:6px;">
        <span>✏️ <strong>${secGrafWindowMode === 'ROLLING4' ? 'Janela Móvel (4 últimos trimestres)' : `Ano Fixo (${escapeHtml(cicloAlvo)})`}:</strong> atualiza automaticamente a cada comparação e preenche os trimestres anteriores (inclusive do ano passado).</span>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button type="button" class="pill-btn ${secGrafWindowMode === 'ROLLING4' ? 'active' : ''}" onclick="trocarModoJanelaSgq('ROLLING4')">📊 Últimos 4 Trimestres</button>
          <button type="button" class="pill-btn ${secGrafWindowMode === 'FIXED_YEAR' ? 'active' : ''}" onclick="trocarModoJanelaSgq('FIXED_YEAR')">📅 Ano Fixo (${escapeHtml(cicloAlvo)})</button>
          ${qtdManuaisAv ? `<button type="button" class="btn btn-xs" onclick="limparTodosManuaisSgqCiclo('avisos','${cicloAlvo}')">↺ Limpar Manuais (${escapeHtml(cicloAlvo)})</button>` : ''}
        </div>
      </div>`;

      // Cores EXATAS do Colab (comparacao_avisos.py: CORES_FATIAS_HEX + ["004586", "FF420E"])
      const chTriVol = renderSvgGroupedBarChart({
        title: `AVALIAÇÃO QUANTITATIVA TRIMESTRAL (FEID)`,
        categories: triStats.map(s => s.barLabel),
        series: [
          { name: 'CORRETO', color: '#004586', values: triStats.map(s => s.c) },
          { name: 'ACEITÁVEL', color: '#FF420E', values: triStats.map(s => s.a) },
          { name: 'INCORRETO', color: '#FFD320', values: triStats.map(s => s.i) },
          { name: 'NÃO OBSERVADO', color: '#579D1C', values: triStats.map(s => s.n) }
        ],
        isPercent: false, height: 255
      });
      const chTriPct = renderSvgGroupedBarChart({
        title: `CORRETO + ACEITÁVEL vs INCORRETO — IAAMT (%)`,
        subtitle: `Meta oficial ${FEID_REF}: ≥ ${META_IAAMT}%`,
        categories: triStats.map(s => s.barLabel),
        series: [
          { name: 'CORRETO + ACEITÁVEL', color: '#004586', values: triStats.map(s => s.iaamt) },
          { name: 'INCORRETO', color: '#FF420E', values: triStats.map(s => s.incPct) }
        ],
        maxVal: 100, isPercent: true, metaLine: META_IAAMT, height: 255
      });

      // Bloco 2: Gráfico & Estatística por Área (10 áreas METAREA V)
      const areaStats = METAREA_V_ORDEM.map(area => {
        const sub = rows.filter(r => normTxtSemAcento(r.area) === normTxtSemAcento(area));
        const vnt = sub.filter(r => r.fen === 'VENTO').length;
        const mar = sub.filter(r => r.fen === 'MAR / ONDA').length;
        const res = sub.filter(r => r.fen === 'RESSACA').length;
        const vis = sub.filter(r => r.fen === 'BAIXA VISIBILIDADE').length;
        const stp = sub.filter(r => r.fen === 'SUBTROPICAL').length;
        const c = sub.filter(r => r.veredito === 'CORRETO').length;
        const a = sub.filter(r => r.veredito === 'ACEITÁVEL').length;
        const i = sub.filter(r => r.veredito === 'INCORRETO').length;
        const n = sub.filter(r => r.veredito === 'NÃO OBSERVADO').length;
        const aval = c + a + i;
        const rArea = calcAvFeid(c, a, i, n);
        return { area, tot: sub.length, vnt, mar, res, vis, stp, c, a, i, n, aval, iaamt: rArea.indicePct, tae: rArea.taePct, score: rArea.scorePct };
      });
      const totAv = {
        tot: areaStats.reduce((s, x) => s + x.tot, 0),
        vnt: areaStats.reduce((s, x) => s + x.vnt, 0),
        mar: areaStats.reduce((s, x) => s + x.mar, 0),
        res: areaStats.reduce((s, x) => s + x.res, 0),
        vis: areaStats.reduce((s, x) => s + x.vis, 0),
        stp: areaStats.reduce((s, x) => s + x.stp, 0),
        c: areaStats.reduce((s, x) => s + x.c, 0),
        a: areaStats.reduce((s, x) => s + x.a, 0),
        i: areaStats.reduce((s, x) => s + x.i, 0),
        n: areaStats.reduce((s, x) => s + x.n, 0),
        aval: areaStats.reduce((s, x) => s + x.aval, 0)
      };
      const rTotAv = calcAvFeid(totAv.c, totAv.a, totAv.i, totAv.n);
      totAv.iaamt = rTotAv.indicePct;
      totAv.tae = rTotAv.taePct;
      totAv.score = rTotAv.scorePct;

      const chAreaSgq = renderSvgGroupedBarChart({
        title: `ÍNDICES SGQ POR ÁREA (${fYear === 'ALL' ? 'CONSOLIDADO' : fYear}) — IAAMT (C+A), TAE E SCORE PONDERADO`,
        categories: areaStats.map(s => s.area),
        series: [
          { name: 'IAAMT (C+A)', color: '#004586', values: areaStats.map(s => s.iaamt) },
          { name: 'TAE (Estrito)', color: '#00A933', values: areaStats.map(s => s.tae) },
          { name: 'SCORE PONDERADO', color: '#800080', values: areaStats.map(s => s.score) }
        ],
        maxVal: 100, isPercent: true, metaLine: META_IAAMT, height: 280, full: true
      });
      const chAreaFen = renderSvgStackedBarChart({
        title: `DISTRIBUIÇÃO DE AVISOS POR FENÔMENO E ÁREA${fMonthTag}`,
        categories: areaStats.map(s => s.area),
        series: [
          { name: 'VENTO', color: '#1F4E78', values: areaStats.map(s => s.vnt) },
          { name: 'MAR / ONDA', color: '#2E75B6', values: areaStats.map(s => s.mar) },
          { name: 'RESSACA', color: '#ED7D31', values: areaStats.map(s => s.res) },
          { name: 'BAIXA VISIB.', color: '#70AD47', values: areaStats.map(s => s.vis) },
          { name: 'SUBTROPICAL', color: '#800080', values: areaStats.map(s => s.stp) }
        ],
        height: 350, full: true
      });
      const chAreaFeid = renderSvgGroupedBarChart({
        title: `AVALIAÇÕES FEID POR ÁREA — CORRETO / ACEITÁVEL / INCORRETO / NÃO OBS.${fMonthTag}`,
        categories: areaStats.map(s => s.area),
        series: [
          { name: 'CORRETO', color: '#004586', values: areaStats.map(s => s.c) },
          { name: 'ACEITÁVEL', color: '#FF420E', values: areaStats.map(s => s.a) },
          { name: 'INCORRETO', color: '#FFD320', values: areaStats.map(s => s.i) },
          { name: 'NÃO OBSERVADO', color: '#579D1C', values: areaStats.map(s => s.n) }
        ],
        isPercent: false, height: 295, full: true
      });

      const tblAreaExcel = `<table id="tblExcelAreaAvisos" class="excel-doc-table" border="1" cellspacing="0" cellpadding="4">
        <tr><th colspan="15" style="background:#1B365D;color:#FFFFFF;font-size:12px;font-weight:bold;text-align:center;border:1px solid #BFBFBF;padding:6px;">ESTATÍSTICA CONSOLIDADA POR ÁREA — AVISOS DE MAU TEMPO (${escapeHtml(fYear === 'ALL' ? 'CONSOLIDADO' : 'CICLO ' + fYear)})</th></tr>
        <tr>${['ÁREA METAREA V','TOTAL AVISOS','VENTO','MAR / ONDA','RESSACA','BAIXA VISIB.','SUBTROPICAL','CORRETO','ACEITÁVEL','INCORRETO','NÃO OBSERVADO','AVALIADOS','IAAMT (C+A)','TAE (ESTRITO)','SCORE PONDERADO'].map(h => `<th style="background:#2A6099;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:4px 5px;font-size:10.5px;">${h}</th>`).join('')}</tr>
        ${areaStats.map((s, idx) => {
          const zBg = idx % 2 === 1 ? '#F5F8FC' : '#FFFFFF';
          const iaBg = s.iaamt == null ? zBg : (s.iaamt >= META_IAAMT ? '#E2EFDA' : '#FCE4D6');
          const iaFg = s.iaamt == null ? '#000000' : (s.iaamt >= META_IAAMT ? '#274E13' : '#990000');
          return `<tr>
            <td style="${TD_BASE}background:${zBg};text-align:left;font-weight:bold;">${escapeHtml(s.area)}</td>
            <td style="${TD_BASE}background:${zBg};">${s.tot}</td>
            <td style="${TD_BASE}background:${zBg};">${s.vnt}</td>
            <td style="${TD_BASE}background:${zBg};">${s.mar}</td>
            <td style="${TD_BASE}background:${zBg};">${s.res}</td>
            <td style="${TD_BASE}background:${zBg};">${s.vis}</td>
            <td style="${TD_BASE}background:${zBg};">${s.stp}</td>
            <td style="${TD_BASE}background:${zBg};">${s.c}</td>
            <td style="${TD_BASE}background:${zBg};">${s.a}</td>
            <td style="${TD_BASE}background:${zBg};">${s.i}</td>
            <td style="${TD_BASE}background:${zBg};">${s.n}</td>
            <td style="${TD_BASE}background:${zBg};">${s.aval}</td>
            <td style="${TD_BASE}background:${iaBg};color:${iaFg};font-weight:bold;">${s.iaamt != null ? s.iaamt.toFixed(1) + '%' : '0.0%'}</td>
            <td style="${TD_BASE}background:${zBg};">${s.tae != null ? s.tae.toFixed(1) + '%' : '0.0%'}</td>
            <td style="${TD_BASE}background:${zBg};">${s.score != null ? s.score.toFixed(1) + '%' : '0.0%'}</td>
          </tr>`;
        }).join('')}
        <tr>
          <td style="${TD_BASE}background:#E8EEF5;text-align:left;font-weight:bold;">TOTAL METAREA V</td>
          ${[totAv.tot,totAv.vnt,totAv.mar,totAv.res,totAv.vis,totAv.stp,totAv.c,totAv.a,totAv.i,totAv.n,totAv.aval].map(v => `<td style="${TD_BASE}background:#E8EEF5;font-weight:bold;">${v}</td>`).join('')}
          <td style="${TD_BASE}background:${totAv.iaamt >= META_IAAMT ? '#E2EFDA' : '#FCE4D6'};color:${totAv.iaamt >= META_IAAMT ? '#274E13' : '#990000'};font-weight:bold;">${totAv.iaamt != null ? totAv.iaamt.toFixed(1) + '%' : '0.0%'}</td>
          <td style="${TD_BASE}background:#E8EEF5;font-weight:bold;">${totAv.tae != null ? totAv.tae.toFixed(1) + '%' : '0.0%'}</td>
          <td style="${TD_BASE}background:#E8EEF5;font-weight:bold;">${totAv.score != null ? totAv.score.toFixed(1) + '%' : '0.0%'}</td>
        </tr>
      </table>`;

      // Bloco 3: 5 Quadros Oficiais por Fenômeno com Mini-Tabela (#81D41A + #2A6099) + Gráfico de Pizza SVG (CORES_FATIAS_HEX)
      const fens = [
        ['RESSACA', 'RESSACA'],
        ['MAR / ONDA', 'MAR'],
        ['VENTO', 'VENTO'],
        ['BAIXA VISIBILIDADE', 'BAIXA VISIBILIDADE'],
        ['SUBTROPICAL', 'SISTEMAS SUBTROPICAIS']
      ];
      const fenPiesHtml = fens.map(([key, tit]) => {
        const sub = rows.filter(r => r.fen === key);
        const c = sub.filter(r => r.veredito === 'CORRETO').length;
        const a = sub.filter(r => r.veredito === 'ACEITÁVEL').length;
        const i = sub.filter(r => r.veredito === 'INCORRETO').length;
        const n = sub.filter(r => r.veredito === 'NÃO OBSERVADO').length;
        const tot = c + a + i + n;
        const miniTbl = `<table class="excel-doc-table" border="1" cellspacing="0" cellpadding="3" style="font-size:10.5px;">
          <tr><th colspan="2" style="background:#81D41A;color:#000000;font-weight:bold;text-align:center;border:1px solid #BFBFBF;">${escapeHtml(tit)}</th></tr>
          <tr><th style="background:#2A6099;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;">AVALIAÇÃO</th><th style="background:#2A6099;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;">QTD.</th></tr>
          <tr><td style="${TD_BASE}background:#FFFFFF;font-size:10.5px;">CORRETO</td><td style="${TD_BASE}background:#FFFFFF;font-size:10.5px;">${c}</td></tr>
          <tr><td style="${TD_BASE}background:#FFFFFF;font-size:10.5px;">ACEITÁVEL</td><td style="${TD_BASE}background:#FFFFFF;font-size:10.5px;">${a}</td></tr>
          <tr><td style="${TD_BASE}background:#FFFFFF;font-size:10.5px;">INCORRETO</td><td style="${TD_BASE}background:#FFFFFF;font-size:10.5px;">${i}</td></tr>
          <tr><td style="${TD_BASE}background:#FFFFFF;font-size:10.5px;">NÃO OBSERVADO</td><td style="${TD_BASE}background:#FFFFFF;font-size:10.5px;">${n}</td></tr>
          <tr><td style="${TD_BASE}background:#E8EEF5;font-weight:bold;font-size:10.5px;">TOTAL</td><td style="${TD_BASE}background:#E8EEF5;font-weight:bold;font-size:10.5px;">${tot}</td></tr>
        </table>`;
        const pie = renderSvgPieChart({
          title: `AVALIAÇÃO - ${tit}`,
          slices: [
            { name: 'CORRETO', value: c, color: '#004586' },
            { name: 'ACEITÁVEL', value: a, color: '#FF420E' },
            { name: 'INCORRETO', value: i, color: '#FFD320' },
            { name: 'NÃO OBSERVADO', value: n, color: '#579D1C' }
          ]
        });
        return `<div class="sgq-pie-wrap">${miniTbl}${pie}</div>`;
      }).join('');

      // Bloco 4: Histórico Plurianual (mescla automático + manual por ciclo)
      const ciclosAvSet = new Set(allRows.map(r => r.ciclo));
      Object.keys(manAv).forEach(k => {
        const cy = parseInt(k.split('|')[0], 10);
        if (!isNaN(cy)) ciclosAvSet.add(cy);
      });
      const ciclos = Array.from(ciclosAvSet).sort((a, b) => a - b);
      const pluriStats = ciclos.map(cic => {
        const sub = allRows.filter(r => r.ciclo === cic);
        const ts = tris.map(t => calcTriAviso(sub, String(cic), t));
        const c = ts.reduce((s, x) => s + x.c, 0);
        const a = ts.reduce((s, x) => s + x.a, 0);
        const i = ts.reduce((s, x) => s + x.i, 0);
        const n = ts.reduce((s, x) => s + x.n, 0);
        const aval = c + a + i;
        const rCic = calcAvFeid(c, a, i, n);
        const tComIaamt = ts.filter(x => x.iaamt != null);
        const iaamtAnual = rCic.denom > 0 ? rCic.indicePct : (tComIaamt.length ? Number((tComIaamt.reduce((s, x) => s + x.iaamt, 0) / tComIaamt.length).toFixed(1)) : null);
        return {
          ciclo: String(cic),
          t1: ts[0].iaamt,
          t2: ts[1].iaamt,
          t3: ts[2].iaamt,
          t4: ts[3].iaamt,
          tot: aval + n, c, a, i, n,
          iaamt: iaamtAnual, tae: rCic.taePct, score: rCic.scorePct
        };
      });
      const chPluriAnual = renderSvgGroupedBarChart({
        title: `EVOLUÇÃO PLURIANUAL — IAAMT ANUAL vs TAE ESTRITO vs SCORE PONDERADO`,
        categories: pluriStats.map(p => `Ciclo ${p.ciclo}`),
        series: [
          { name: 'IAAMT ANUAL', color: '#004586', values: pluriStats.map(p => p.iaamt) },
          { name: 'TAE ESTRITO', color: '#00A933', values: pluriStats.map(p => p.tae) },
          { name: 'SCORE PONDERADO', color: '#800080', values: pluriStats.map(p => p.score) }
        ],
        maxVal: 100, isPercent: true, metaLine: META_IAAMT, height: 245
      });
      const chPluriTri = renderSvgGroupedBarChart({
        title: `COMPARATIVO TRIMESTRAL DO IAAMT POR ANO`,
        categories: pluriStats.map(p => `Ciclo ${p.ciclo}`),
        series: [
          { name: '1TRIM (DEZ–FEV)', color: '#2A6099', values: pluriStats.map(p => p.t1) },
          { name: '2TRIM (MAR–MAI)', color: '#00A933', values: pluriStats.map(p => p.t2) },
          { name: '3TRIM (JUN–AGO)', color: '#ED7D31', values: pluriStats.map(p => p.t3) },
          { name: '4TRIM (SET–NOV)', color: '#800080', values: pluriStats.map(p => p.t4) }
        ],
        maxVal: 100, isPercent: true, metaLine: META_IAAMT, height: 245
      });
      const tblPluriAv = `<table id="tblExcelPluriAvisos" class="excel-doc-table" border="1" cellspacing="0" cellpadding="4">
        <tr><th colspan="13" style="background:#1B365D;color:#FFFFFF;font-size:12px;font-weight:bold;text-align:center;border:1px solid #BFBFBF;padding:6px;">HISTÓRICO PLURIANUAL DE DESEMPENHO — AVISOS DE MAU TEMPO (META IAAMT &gt;= ${META_IAAMT}%)</th></tr>
        <tr>${['ANO','1TRIM IAAMT','2TRIM IAAMT','3TRIM IAAMT','4TRIM IAAMT','TOTAL AVISOS','CORRETO','ACEITÁVEL','INCORRETO','NÃO OBSERVADO','IAAMT ANUAL','TAE ESTRITO','SCORE PONDERADO'].map(h => `<th style="background:#2A6099;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:4px 5px;font-size:10.5px;">${h}</th>`).join('')}</tr>
        ${pluriStats.map((p, idx) => {
          const zBg = idx % 2 === 1 ? '#F5F8FC' : '#FFFFFF';
          const iaBg = p.iaamt >= META_IAAMT ? '#E2EFDA' : '#FCE4D6';
          const iaFg = p.iaamt >= META_IAAMT ? '#274E13' : '#990000';
          return `<tr>
            <td style="${TD_BASE}background:${zBg};font-weight:bold;">${p.ciclo}</td>
            <td style="${TD_BASE}background:${zBg};">${p.t1 != null ? p.t1.toFixed(1) + '%' : ''}</td>
            <td style="${TD_BASE}background:${zBg};">${p.t2 != null ? p.t2.toFixed(1) + '%' : ''}</td>
            <td style="${TD_BASE}background:${zBg};">${p.t3 != null ? p.t3.toFixed(1) + '%' : ''}</td>
            <td style="${TD_BASE}background:${zBg};">${p.t4 != null ? p.t4.toFixed(1) + '%' : ''}</td>
            <td style="${TD_BASE}background:${zBg};">${p.tot}</td>
            <td style="${TD_BASE}background:${zBg};">${p.c}</td>
            <td style="${TD_BASE}background:${zBg};">${p.a}</td>
            <td style="${TD_BASE}background:${zBg};">${p.i}</td>
            <td style="${TD_BASE}background:${zBg};">${p.n}</td>
            <td style="${TD_BASE}background:${iaBg};color:${iaFg};font-weight:bold;">${p.iaamt != null ? p.iaamt.toFixed(1) + '%' : ''}</td>
            <td style="${TD_BASE}background:${zBg};">${p.tae != null ? p.tae.toFixed(1) + '%' : ''}</td>
            <td style="${TD_BASE}background:${zBg};">${p.score != null ? p.score.toFixed(1) + '%' : ''}</td>
          </tr>`;
        }).join('')}
      </table>`;

      const triComAval = triStats.filter(s => s.iaamt != null);
      const sumTriC = triStats.reduce((s, x) => s + x.c, 0);
      const sumTriA = triStats.reduce((s, x) => s + x.a, 0);
      const sumTriI = triStats.reduce((s, x) => s + x.i, 0);
      const sumTriN = triStats.reduce((s, x) => s + x.n, 0);
      const sumTriAval = sumTriC + sumTriA + sumTriI;
      const rSumTri = calcAvFeid(sumTriC, sumTriA, sumTriI, sumTriN);
      const iaamtBadgeVal = qtdManuaisAv
        ? (rSumTri.denom > 0 ? rSumTri.indicePct : (triComAval.length ? Number((triComAval.reduce((s, x) => s + x.iaamt, 0) / triComAval.length).toFixed(1)) : null))
        : totAv.iaamt;
      const badgeCountTxt = qtdManuaisAv ? `${sumTriAval + triStats.reduce((s, x) => s + x.n, 0)} avaliação(ões) (+manual)` : `${rows.length} avaliação(ões)`;

      return `
        <div class="sgq-section-card">
          <div class="sgq-section-head">
            <h4>1. Quadro Oficial IAAMT — Periodicidade Trimestral (${escapeHtml(FEID_REF)} • Meta ≥ ${META_IAAMT}%)</h4>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <span class="badge badge-info">${badgeCountTxt} • ${iaamtBadgeVal != null ? 'IAAMT Geral: ' + iaamtBadgeVal.toFixed(1) + '%' : '—'}</span>
              <button type="button" class="btn btn-xs btn-info" onclick="abrirQuadroTrimestralFlutuanteV50('AVISOS')">📌 Flutuante na Tela</button>
              <button type="button" class="btn btn-xs btn-primary" onclick="abrirQuadroTrimestralNovaJanelaV50('AVISOS')">↗ Nova Janela</button>
              <button type="button" class="btn btn-xs btn-success" data-copy-target="tblExcelIaamt" onclick="copiarTabelaOficial(this)">📋 Copiar Tabela IAAMT (p/ Word)</button>
            </div>
          </div>
          ${hintBarAv}
          <div class="excel-doc-wrap">${iaamtTblHtml}</div>
          <div class="sgq-charts-grid">${chTriVol}${chTriPct}</div>
        </div>
        <div class="sgq-section-card">
          <div class="sgq-section-head">
            <h4>2. Painel Gráfico &amp; Estatística Consolidada por Área (METAREA V)</h4>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <span class="badge badge-muted">10 áreas oficiais NORMAM-701/DHN</span>
              <button type="button" class="btn btn-xs btn-success" data-copy-target="tblExcelAreaAvisos" onclick="copiarTabelaOficial(this)">📋 Copiar Tabela por Área (p/ Word)</button>
            </div>
          </div>
          <div class="sgq-charts-grid">${chAreaSgq}${chAreaFen}${chAreaFeid}</div>
          <div class="excel-doc-wrap">${tblAreaExcel}</div>
          <div style="font-size:0.74rem;line-height:1.45;color:var(--text);background:var(--bg-subtle);border:1px solid var(--border);border-radius:7px;padding:8px 12px;">
            <strong>Definições ${escapeHtml(FEID_REF)} / SGQ:</strong><br/>
            • <strong>IAAMT${cAvObj.incluirAceitavelNoIndice === false ? ' (C)' : ' (C+A)'}:</strong> ${cAvObj.incluirAceitavelNoIndice === false ? 'Correto' : '(Correto + Aceitável)'} / ${cAvObj.incluirNaoObservadoNoDenominador ? 'Total (incl. Não Observado)' : 'Avaliados (exclui Não Observado e Cancelamento)'}. Meta oficial ${escapeHtml(FEID_REF)}: <strong>≥ ${META_IAAMT}%</strong>.<br/>
            • <strong>TAE (Taxa de Acerto Estrito):</strong> Correto / ${cAvObj.incluirNaoObservadoNoDenominador ? 'Total' : 'Avaliados'} (mede acerto exato sem margem de tolerância).<br/>
            • <strong>Score Ponderado:</strong> (Correto × ${PESO_SCORE_CORRETO.toFixed(1).replace('.', ',')} + Aceitável × ${PESO_SCORE_ACEITAVEL.toFixed(1).replace('.', ',')}) / ${cAvObj.incluirNaoObservadoNoDenominador ? 'Total' : 'Avaliados'}.
          </div>
        </div>
        <div class="sgq-section-card">
          <div class="sgq-section-head"><h4>3. Avaliação por Tipo de Fenômeno — 5 Quadros &amp; Gráficos de Pizza Oficiais${fMonthTag}</h4></div>
          <div class="sgq-pie-grid">${fenPiesHtml}</div>
        </div>
        <div class="sgq-section-card">
          <div class="sgq-section-head">
            <h4>4. Histórico Plurianual — Avisos de Mau Tempo</h4>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <span class="badge badge-muted">Dezembro pertence ao 1º TRI do ciclo seguinte</span>
              <button type="button" class="btn btn-xs btn-success" data-copy-target="tblExcelPluriAvisos" onclick="copiarTabelaOficial(this)">📋 Copiar Tabela Plurianual (p/ Word)</button>
            </div>
          </div>
          <div class="excel-doc-wrap">${tblPluriAv}</div>
          <div class="sgq-charts-grid">${chPluriAnual}${chPluriTri}</div>
        </div>
        <div class="sgq-section-card">
          <details class="sgq-criterios-details">
            <summary>5. Critérios Oficiais ${escapeHtml(FEID_REF)} &amp; Faixas OMM (clique para expandir)</summary>
            <div style="display:flex;flex-direction:column;gap:10px;margin-top:8px;">
              <div class="excel-doc-wrap">
                <table id="tblExcelCriteriosFeid" class="excel-doc-table" border="1" cellspacing="0" cellpadding="4">
                  <tr><th style="background:#2A6099;color:#FFFFFF;border:1px solid #BFBFBF;padding:5px;">Parâmetro</th><th style="background:#2A6099;color:#FFFFFF;border:1px solid #BFBFBF;padding:5px;">Correto</th><th style="background:#2A6099;color:#FFFFFF;border:1px solid #BFBFBF;padding:5px;">Aceitável</th><th style="background:#2A6099;color:#FFFFFF;border:1px solid #BFBFBF;padding:5px;">Incorreto</th></tr>
                  ${(typeof montarTabelaCriteriosFeidV55 === 'function' && feidObjAv
                    ? montarTabelaCriteriosFeidV55(feidObjAv).rows.slice(0, 3)
                    : [
                        { variavel: 'Força do vento (Escala Beaufort)', correto: 'Mesma faixa', aceitavel: '1 acima ou abaixo', incorreto: '2 ou mais faixas acima ou abaixo' },
                        { variavel: 'Altura de onda (metros)', correto: '± 0,5 metro', aceitavel: '± 0,5 a 1 metro', incorreto: '> ± 1 metro' },
                        { variavel: 'Visibilidade', correto: 'Mesma faixa', aceitavel: '1 acima ou abaixo', incorreto: '2 ou mais faixas acima ou abaixo' }
                      ]
                  ).map((rowC, rIdx) => `<tr><td style="${TD_BASE}background:${rIdx % 2 === 1 ? '#F5F8FC' : '#FFFFFF'};font-weight:bold;text-align:left;">${escapeHtml(String(rowC.variavel || '').replace(/\n/g, ' '))}</td><td style="${TD_BASE}background:#E2EFDA;">${escapeHtml(rowC.correto)}</td><td style="${TD_BASE}background:#FFF2CC;">${escapeHtml(rowC.aceitavel)}</td><td style="${TD_BASE}background:#FCE4D6;">${escapeHtml(rowC.incorreto)}</td></tr>`).join('')}
                </table>
              </div>
              <div class="excel-doc-wrap">
                <table class="excel-doc-table" border="1" cellspacing="0" cellpadding="4">
                  <tr><th colspan="4" style="background:#1B365D;color:#FFFFFF;border:1px solid #BFBFBF;padding:5px;">FAIXAS DE VISIBILIDADE MARÍTIMA (OMM / METEOROMARINHA)</th></tr>
                  <tr><th style="background:#2A6099;color:#FFFFFF;border:1px solid #BFBFBF;padding:4px;">Faixa</th><th style="background:#2A6099;color:#FFFFFF;border:1px solid #BFBFBF;padding:4px;">Classificação</th><th style="background:#2A6099;color:#FFFFFF;border:1px solid #BFBFBF;padding:4px;">Metros (METAR/SYNOP/SHIP)</th><th style="background:#2A6099;color:#FFFFFF;border:1px solid #BFBFBF;padding:4px;">Milhas Náuticas</th></tr>
                  <tr><td style="${TD_BASE}background:#FFFFFF;font-weight:bold;">Faixa 0</td><td style="${TD_BASE}background:#FFFFFF;">Muito Fraca / Nevoeiro (FG)</td><td style="${TD_BASE}background:#FFFFFF;">&lt; 1000 m</td><td style="${TD_BASE}background:#FFFFFF;">&lt; 0,5 MN</td></tr>
                  <tr><td style="${TD_BASE}background:#F5F8FC;font-weight:bold;">Faixa 1</td><td style="${TD_BASE}background:#F5F8FC;">Fraca / Restrita (BR)</td><td style="${TD_BASE}background:#F5F8FC;">1000 m a &lt; 4000 m</td><td style="${TD_BASE}background:#F5F8FC;">0,5 a 2 MN</td></tr>
                  <tr><td style="${TD_BASE}background:#FFFFFF;font-weight:bold;">Faixa 2</td><td style="${TD_BASE}background:#FFFFFF;">Moderada</td><td style="${TD_BASE}background:#FFFFFF;">4000 m a &lt; 10000 m</td><td style="${TD_BASE}background:#FFFFFF;">2 a 5 MN</td></tr>
                  <tr><td style="${TD_BASE}background:#F5F8FC;font-weight:bold;">Faixa 3</td><td style="${TD_BASE}background:#F5F8FC;">Boa (CAVOK / 9999)</td><td style="${TD_BASE}background:#F5F8FC;">≥ 10000 m</td><td style="${TD_BASE}background:#F5F8FC;">≥ 5 MN</td></tr>
                </table>
              </div>
              <div style="font-size:0.74rem;line-height:1.5;color:var(--text);background:var(--bg-subtle);border:1px solid var(--border);border-radius:7px;padding:9px 12px;">
                <strong>Referência Oficial:</strong> ${escapeHtml(FEID_REF)} — CHM / Div. de Previsões Meteoceanográficas (CH-12.2) | Anexo H da NAVEMARINST 10-11A.<br/>
                <strong>Indicador IAAMT:</strong> Periodicidade Trimestral • Meta oficial ≥ ${META_IAAMT}% • <em>(Correto + Aceitável) / Total de avisos comparados × 100%</em> (Não Observado e Cancelamento não entram).<br/>
                <strong>Fontes FEID:</strong> METAR/SPECI (aeródromos costeiros), SYNOP, SHIP (boias e navios), sensores satelitais (escaterômetros, radiômetros, altímetros) e canal visível.<br/>
                <strong>Regra de Área:</strong> Inclusão estrita por coordenadas ou cidades costeiras com sobreposição marítima ≥ 5% na METAREA V.<br/>
                <strong>Regra ASCAT / Radiômetros:</strong> Validação de vento satelital local com mínimo de <strong>3 barbelas/células válidas</strong> na mesma passagem orbital.<br/>
                <strong>Hierarquia de Sensores:</strong> Observações reais (METAR/SPECI, Plataformas @10m, SYNOP, ASCAT/Radiômetros, SHIP, Boias SiMCosta/CH-11, Altímetros, Canal Visível) prevalecem sobre contingência (Open-Meteo/ERA5, destacada em âmbar na auditoria).<br/>
                <strong>Regra Costeira:</strong> Vento/Visibilidade projetados mar adentro pela distância informada (padrão 30 MN); Ressaca somente costa.
              </div>
            </div>
          </details>
        </div>`;
    }

    function somarContadoresSgq(list, feidKey = 'IAMET24') {
      let c = 0, a = 0, i = 0, n = 0;
      list.forEach(r => {
        if (r.sgqC != null || r.sgqA != null || r.sgqI != null) {
          c += r.sgqC || 0; a += r.sgqA || 0; i += r.sgqI || 0; n += r.sgqN || 0;
        } else {
          if (r.veredito === 'CORRETO') c++;
          else if (r.veredito === 'ACEITÁVEL') a++;
          else if (r.veredito === 'INCORRETO') i++;
          else n++;
        }
      });
      if (typeof calcularIndiceFeidV55 === 'function') {
        const res = calcularIndiceFeidV55(feidKey, c, a, i, n);
        const aval = c + a + i;
        const tot = aval + n;
        const pa = res.denom > 0 ? Number(((a / res.denom) * 100).toFixed(1)) : null;
        return { c, a, i, n, aval, tot, sgq: res.indicePct, pc: res.taePct, pa, pi: res.incPct, pn: pct1(n, tot), score: res.scorePct };
      }
      const aval = c + a + i;
      const tot = aval + n;
      return { c, a, i, n, aval, tot, sgq: pct1(c + a, aval), pc: pct1(c, aval), pa: pct1(a, aval), pi: pct1(i, aval), pn: pct1(n, tot), score: pct1(c * 1.0 + a * 0.7, aval) };
    }

    let secDashMm = { hz: 'ALL', area: 'ALL', param: 'ALL', prev: 'ALL' };
    function atualizarFiltroDashMm(k, v) {
      secDashMm[k] = v || 'ALL';
      rerenderSgqPreservandoScroll();
    }
    function somarContadoresSgqParam(list, paramKey, feidKey = 'IAMET24') {
      if (!paramKey || paramKey === 'ALL') return somarContadoresSgq(list, feidKey);
      let c = 0, a = 0, i = 0, n = 0;
      list.forEach(r => {
        const v = parsearMapaParametrosMeteoro(r.previsao)[paramKey];
        if (v === 'C') c++;
        else if (v === 'A') a++;
        else if (v === 'I') i++;
        else if (v === 'N' || v === '-') n++;
      });
      if (typeof calcularIndiceFeidV55 === 'function') {
        const res = calcularIndiceFeidV55(feidKey, c, a, i, n);
        const aval = c + a + i;
        const tot = aval + n;
        const pa = res.denom > 0 ? Number(((a / res.denom) * 100).toFixed(1)) : null;
        return { c, a, i, n, aval, tot, sgq: res.indicePct, pc: res.taePct, pa, pi: res.incPct, pn: pct1(n, tot), score: res.scorePct };
      }
      const aval = c + a + i;
      const tot = aval + n;
      return { c, a, i, n, aval, tot, sgq: pct1(c + a, aval), pc: pct1(c, aval), pa: pct1(a, aval), pi: pct1(i, aval), pn: pct1(n, tot), score: pct1(c * 1.0 + a * 0.7, aval) };
    }

    function montarHtmlGraficosMeteoro(allRows, fYear, fTri, fMonth = 'ALL') {
      const feidCfgMm = typeof obterMetasFeidSMM === 'function' ? obterMetasFeidSMM() : { feidRef: 'FEID 12-01/2024', IAMET24: 95, IAMET48: 95 };
      const feidRefsMm = typeof obterRefsFeidSMM === 'function' ? obterRefsFeidSMM() : { IAMET24: 'FEID 12-01/2009', IAMET48: 'FEID 12-10/2010' };
      const FEID_REF_MM = `${feidRefsMm.IAMET24} / ${feidRefsMm.IAMET48}`;
      const META_SGQ_METEORO = feidCfgMm.IAMET24;
      const META_SGQ_METEORO_48 = feidCfgMm.IAMET48;
      const manMm = normalizarManualSgqObj(sectionData.manualSgq).meteoro;
      const cicloAlvo = obterCicloAlvoEdicaoSgq(fYear, allRows);
      const rows = allRows.filter(r =>
        (fYear === 'ALL' || String(r.ciclo) === fYear)
        && (fTri === 'ALL' || r.tri === fTri)
        && (fMonth === 'ALL' || String(r.mesNum).padStart(2, '0') === fMonth)
      );
      if (!rows.length && !Object.keys(manMm).length && fYear === 'ALL' && fMonth === 'ALL') {
        return `<div class="empty-state" style="padding:28px;">Nenhum dado de Meteoromarinha encontrado para o filtro selecionado.</div>`;
      }
      const fMonthTag = fMonth === 'ALL' ? '' : ` • Mês ${fMonth}`;
      const trisCfg = [
        { cod: '1º TRI', titulo: '1º TRIMESTRE (DEZ-FEV)', lbl: '1º TRI (DEZ–FEV)' },
        { cod: '2º TRI', titulo: '2º TRIMESTRE (MAR-MAI)', lbl: '2º TRI (MAR–MAI)' },
        { cod: '3º TRI', titulo: '3º TRIMESTRE (JUN-AGO)', lbl: '3º TRI (JUN–AGO)' },
        { cod: '4º TRI', titulo: '4º TRIMESTRE (SET-NOV)', lbl: '4º TRI (SET–NOV)' }
      ];
      const triLabels = trisCfg.map(x => x.lbl);
      const TD_BASE = 'border:1px solid #BFBFBF;padding:3px 6px;color:#000000;font-family:Calibri,Arial,sans-serif;font-size:11px;text-align:center;';
      const fmtP = v => v != null ? v.toFixed(1) + '%' : '0.0%';
      const fmtPOpt = v => v != null ? v.toFixed(1) + '%' : '—';

      const mmKeys = ['sgq24', 'sgq48', 'pc24', 'pc48', 'pa24', 'pa48', 'pi24', 'pi48'];
      const calcTriMm = (listRows, cicloRef, tCod, triNumOpt = null) => {
        const sub = listRows.filter(r => r.tri === tCod && String(r.ciclo) === String(cicloRef));
        const s24 = somarContadoresSgq(sub.filter(r => r.prazo === '24H'), 'IAMET24');
        const s48 = somarContadoresSgq(sub.filter(r => r.prazo === '48H'), 'IAMET48');
        const mObj = manMm[`${cicloRef}|${tCod}`];
        if (mObj && mmKeys.some(f => mObj[f] != null)) {
          return {
            cicloRef: String(cicloRef),
            tri: tCod,
            isManual: true,
            s24: { ...s24, sgq: mObj.sgq24 ?? null, pc: mObj.pc24 ?? null, pa: mObj.pa24 ?? null, pi: mObj.pi24 ?? null },
            s48: { ...s48, sgq: mObj.sgq48 ?? null, pc: mObj.pc48 ?? null, pa: mObj.pa48 ?? null, pi: mObj.pi48 ?? null }
          };
        }
        if (s24.aval === 0 && s48.aval === 0 && typeof SMM_SGQ_ID_OFFICIAL_SEED === 'object' && SMM_SGQ_ID_OFFICIAL_SEED) {
          const tn = triNumOpt || parseInt(String(tCod), 10) || 1;
          const cyNum = Number(cicloRef);
          const isAssinado = (cyNum < 2026) || (cyNum === 2026 && tn <= 3);
          const off24 = isAssinado ? SMM_SGQ_ID_OFFICIAL_SEED.IAMET24?.[`${cyNum}|${tn}`] : null;
          const off48 = isAssinado ? SMM_SGQ_ID_OFFICIAL_SEED.IAMET48?.[`${cyNum}|${tn}`] : null;
          if (off24 || off48) {
            return {
              cicloRef: String(cicloRef),
              tri: tCod,
              isManual: false,
              fromSeed: true,
              s24: off24 ? { ...s24, sgq: Number(off24.c), pc: null, pa: null, pi: Number(off24.i) } : s24,
              s48: off48 ? { ...s48, sgq: Number(off48.c), pc: null, pa: null, pi: Number(off48.i) } : s48
            };
          }
        }
        return { cicloRef: String(cicloRef), tri: tCod, isManual: false, s24, s48 };
      };

      // Bloco 1: Grafico_SGQ (Janela Móvel 4 Trimestres ou Ano Fixo 24H vs 48H — Meta 95% + edição manual)
      const rowsForWindowMm = fMonth === 'ALL' ? allRows : allRows.filter(r => String(r.mesNum).padStart(2, '0') === fMonth);
      const winSlotsMm = resolverJanela4TrimestresSgqUI('METEOROMARINHA', cicloAlvo, rowsForWindowMm, manMm);
      const triData = winSlotsMm.map(sl => ({
        ...calcTriMm(rowsForWindowMm, sl.ciclo, sl.tri, sl.triNum),
        slotCiclo: String(sl.ciclo),
        triNum: sl.triNum,
        isParcial: sl.isParcial,
        colHeader: `${sl.triNum}TRI${sl.ciclo}`,
        barLabel: `${sl.triNum}TRI${sl.ciclo}${sl.isParcial ? ' (PARC.)' : ''}`
      }));
      const qtdManuaisMm = triData.filter(x => x.isManual).length;
      const chTriMain = renderSvgGroupedBarChart({
        title: `Índice de Assertividade Trimestral SGQ (24H vs 48H - C, A e Incorreto)`,
        subtitle: `Meta oficial Meteoromarinha: ≥ ${META_SGQ_METEORO}%`,
        categories: triData.map(x => x.barLabel),
        series: [
          { name: 'SGQ 24H (C+A)', color: '#1B365D', values: triData.map(x => x.s24.sgq) },
          { name: 'SGQ 48H (C+A)', color: '#2874A6', values: triData.map(x => x.s48.sgq) },
          { name: 'Correto 24H', color: '#1E8449', values: triData.map(x => x.s24.pc) },
          { name: 'Correto 48H', color: '#27AE60', values: triData.map(x => x.s48.pc) },
          { name: 'Aceitável 24H', color: '#D97706', values: triData.map(x => x.s24.pa) },
          { name: 'Aceitável 48H', color: '#F59E0B', values: triData.map(x => x.s48.pa) },
          { name: 'Incorreto 24H', color: '#990000', values: triData.map(x => x.s24.pi) },
          { name: 'Incorreto 48H', color: '#DC2626', values: triData.map(x => x.s48.pi) }
        ],
        maxVal: 100, isPercent: true, metaLine: META_SGQ_METEORO, height: 280, full: true
      });
      const chTri24 = renderSvgGroupedBarChart({
        title: `Boletim 24H por Trimestre - Correto (C+A) vs Incorreto${fMonthTag}`,
        subtitle: `Meta ≥ ${META_SGQ_METEORO}%`,
        categories: triData.map(x => x.barLabel),
        series: [
          { name: 'SGQ 24H (C+A)', color: '#1E8449', values: triData.map(x => x.s24.sgq) },
          { name: 'Incorreto 24H', color: '#C00000', values: triData.map(x => x.s24.pi) }
        ],
        maxVal: 100, isPercent: true, metaLine: META_SGQ_METEORO, height: 270
      });
      const chTri48 = renderSvgGroupedBarChart({
        title: `Boletim 48H por Trimestre - Correto (C+A) vs Incorreto${fMonthTag}`,
        subtitle: `Meta ≥ ${META_SGQ_METEORO_48}%`,
        categories: triData.map(x => x.barLabel),
        series: [
          { name: 'SGQ 48H (C+A)', color: '#2874A6', values: triData.map(x => x.s48.sgq) },
          { name: 'Incorreto 48H', color: '#C00000', values: triData.map(x => x.s48.pi) }
        ],
        maxVal: 100, isPercent: true, metaLine: META_SGQ_METEORO_48, height: 270
      });
      const cellInpMm = (x, campo, val) => {
        const cls = val == null ? 'sgq-cell-input is-empty' : (x.isManual ? 'sgq-cell-input is-manual' : 'sgq-cell-input');
        return `<input class="${cls}" type="text" inputmode="decimal" data-unit="%" data-empty-text="—" value="${val != null ? Number(val).toFixed(1) : ''}" placeholder="—" aria-label="${escapeHtml(x.colHeader)} ${campo}" onchange="editarCelulaSgqMeteoro('${x.slotCiclo}','${x.tri}','${campo}',this.value)" onkeydown="if(event.key==='Enter')this.blur()" />`;
      };
      const metaCellStyle = (v, fallbackColor = '#000000') => {
        if (v == null) return `${TD_BASE}background:#FFFFFF;font-weight:bold;color:${fallbackColor};`;
        return v >= META_SGQ_METEORO
          ? `${TD_BASE}background:#E2EFDA;color:#274E13;font-weight:bold;`
          : `${TD_BASE}background:#FCE4D6;color:#990000;font-weight:bold;`;
      };
      const tblGrafSgq = `<table id="tblExcelGrafSgq" class="excel-doc-table" border="1" cellspacing="0" cellpadding="4">
        <tr><th colspan="9" style="background:#0A192F;color:#FFFFFF;font-size:12px;font-weight:bold;text-align:center;border:1px solid #BFBFBF;padding:6px;">INDICADORES DE QUALIDADE SGQ - ${secGrafWindowMode === 'ROLLING4' ? escapeHtml(triData.map(x => x.colHeader).join(' • ')) : 'EVOLUÇÃO TRIMESTRAL'} (24H E 48H • META &gt;= ${META_SGQ_METEORO}%)</th></tr>
        <tr>${['TRIMESTRE','SGQ 24H (C+A)','SGQ 48H (C+A)','Correto 24H','Correto 48H','Aceitável 24H','Aceitável 48H','Incorreto 24H','Incorreto 48H'].map(h => `<th style="background:#1B365D;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:5px;font-size:10.5px;">${h}</th>`).join('')}</tr>
        ${triData.map(x => `<tr>
          <td style="${TD_BASE}background:#FFFFFF;font-weight:bold;">${escapeHtml(x.colHeader)}${x.isParcial ? ' <span style="font-size:9px;background:#fef08a;color:#713f12;padding:1px 4px;border-radius:3px;">PARC.</span>' : ''}${x.isManual ? ` <button type="button" class="sgq-reset-tri-btn sgq-no-export" title="Voltar ao valor automático do script" onclick="limparManualSgqTrimestre('meteoro','${x.slotCiclo}','${x.tri}')">↺</button>` : ''}</td>
          <td style="${metaCellStyle(x.s24.sgq, '#1B365D')}">${cellInpMm(x, 'sgq24', x.s24.sgq)}</td>
          <td style="${metaCellStyle(x.s48.sgq, '#2874A6')}">${cellInpMm(x, 'sgq48', x.s48.sgq)}</td>
          <td style="${TD_BASE}background:#FFFFFF;">${cellInpMm(x, 'pc24', x.s24.pc)}</td>
          <td style="${TD_BASE}background:#FFFFFF;">${cellInpMm(x, 'pc48', x.s48.pc)}</td>
          <td style="${TD_BASE}background:#FFFFFF;">${cellInpMm(x, 'pa24', x.s24.pa)}</td>
          <td style="${TD_BASE}background:#FFFFFF;">${cellInpMm(x, 'pa48', x.s48.pa)}</td>
          <td style="${TD_BASE}background:#FFFFFF;color:#990000;">${cellInpMm(x, 'pi24', x.s24.pi)}</td>
          <td style="${TD_BASE}background:#FFFFFF;color:#990000;">${cellInpMm(x, 'pi48', x.s48.pi)}</td>
        </tr>`).join('')}
      </table>`;
      const hintBarMm = `<div class="sgq-edit-hint sgq-no-export" style="justify-content:space-between;flex-wrap:wrap;gap:6px;">
        <span>✏️ <strong>${secGrafWindowMode === 'ROLLING4' ? 'Janela Móvel (4 últimos trimestres)' : `Ano Fixo (${escapeHtml(cicloAlvo)})`}:</strong> atualiza automaticamente após cada comparação e preenche os trimestres anteriores (inclusive do ano passado).</span>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button type="button" class="pill-btn ${secGrafWindowMode === 'ROLLING4' ? 'active' : ''}" onclick="trocarModoJanelaSgq('ROLLING4')">📊 Últimos 4 Trimestres</button>
          <button type="button" class="pill-btn ${secGrafWindowMode === 'FIXED_YEAR' ? 'active' : ''}" onclick="trocarModoJanelaSgq('FIXED_YEAR')">📅 Ano Fixo (${escapeHtml(cicloAlvo)})</button>
          ${qtdManuaisMm ? `<button type="button" class="btn btn-xs" onclick="limparTodosManuaisSgqCiclo('meteoro','${cicloAlvo}')">↺ Limpar Manuais (${escapeHtml(cicloAlvo)})</button>` : ''}
        </div>
      </div>`;

      // Bloco 2: TABELAS OFICIAIS TRIMESTRAIS 24H (#1B365D) E 48H (#2874A6) — IDÊNTICAS AO criar_aba_estatistica_por_area DO EXCEL DO SUB!
      const calcBlocoExcelArea = (sub, fk = 'IAMET24') => {
        const s = somarContadoresSgq(sub, fk);
        const tot = s.tot; // C + A + I + N
        const pC = tot > 0 ? (s.c / tot) * 100 : 0;
        const pA = tot > 0 ? (s.a / tot) * 100 : 0;
        const pI = tot > 0 ? (s.i / tot) * 100 : 0;
        const pN = tot > 0 ? (s.n / tot) * 100 : 0;
        const pTot = pC + pA + pI + pN;
        const pCA = pC + pA;
        const sgqLiq = s.sgq != null ? s.sgq : 0;
        return { pC, pA, pI, pN, pTot, pCA, sgqLiq, hasData: tot > 0 };
      };
      const SUB_COLS_EXCEL = ['ÁREA', 'CORRETA (C)', 'ACEITÁVEL (A)', 'INCORRETA (I)', 'NÃO OBS (N)', 'TOTAL', 'C + A', 'SGQ LÍQUIDO'];
      const avgOf = (arr, k) => arr.length ? arr.reduce((acc, x) => acc + x[k], 0) / arr.length : 0;

      const trisToShow = trisCfg.filter(tc => {
        if (fTri !== 'ALL') return tc.cod === fTri;
        if (secMeteoroShowAllTris) return true;
        return rows.some(r => r.tri === tc.cod);
      });
      const triExcelBlocksHtml = trisToShow.map(tc => {
        const rowsT = rows.filter(r => r.tri === tc.cod);
        const list24 = [], list48 = [];
        const bodyRows = METAREA_V_ORDEM.map(ar => {
          const b24 = calcBlocoExcelArea(rowsT.filter(r => r.prazo === '24H' && normTxtSemAcento(r.area) === normTxtSemAcento(ar)), 'IAMET24');
          const b48 = calcBlocoExcelArea(rowsT.filter(r => r.prazo === '48H' && normTxtSemAcento(r.area) === normTxtSemAcento(ar)), 'IAMET48');
          list24.push(b24); list48.push(b48);
          const cellsSide = b => `
            <td style="${TD_BASE}background:#FFFFFF;font-weight:bold;">${escapeHtml(ar)}</td>
            <td style="${TD_BASE}background:#FFFFFF;">${b.pC.toFixed(1)}%</td>
            <td style="${TD_BASE}background:#FFFFFF;">${b.pA.toFixed(1)}%</td>
            <td style="${TD_BASE}background:#FFFFFF;">${b.pI.toFixed(1)}%</td>
            <td style="${TD_BASE}background:#FFFFFF;">${b.pN.toFixed(1)}%</td>
            <td style="${TD_BASE}background:#FFFFFF;">${b.pTot.toFixed(1)}%</td>
            <td style="${TD_BASE}background:#FFFFFF;">${b.pCA.toFixed(1)}%</td>
            <td style="${TD_BASE}background:#FFFFFF;color:#1E8449;font-weight:bold;">${b.sgqLiq.toFixed(1)}%</td>`;
          return `<tr>${cellsSide(b24)}<td style="width:14px;background:#FFFFFF;border:none;"></td>${cellsSide(b48)}</tr>`;
        }).join('');

        const m24 = {
          pC: avgOf(list24, 'pC'), pA: avgOf(list24, 'pA'), pI: avgOf(list24, 'pI'),
          pN: avgOf(list24, 'pN'), pTot: avgOf(list24, 'pTot'), pCA: avgOf(list24, 'pCA'), sgqLiq: avgOf(list24, 'sgqLiq')
        };
        const m48 = {
          pC: avgOf(list48, 'pC'), pA: avgOf(list48, 'pA'), pI: avgOf(list48, 'pI'),
          pN: avgOf(list48, 'pN'), pTot: avgOf(list48, 'pTot'), pCA: avgOf(list48, 'pCA'), sgqLiq: avgOf(list48, 'sgqLiq')
        };
        const medCells = m => `
          <td style="${TD_BASE}background:#EDEDED;font-weight:bold;">MÉDIA</td>
          <td style="${TD_BASE}background:#EDEDED;font-weight:bold;">${m.pC.toFixed(1)}%</td>
          <td style="${TD_BASE}background:#EDEDED;font-weight:bold;">${m.pA.toFixed(1)}%</td>
          <td style="${TD_BASE}background:#EDEDED;font-weight:bold;">${m.pI.toFixed(1)}%</td>
          <td style="${TD_BASE}background:#EDEDED;font-weight:bold;">${m.pN.toFixed(1)}%</td>
          <td style="${TD_BASE}background:#EDEDED;font-weight:bold;">${m.pTot.toFixed(1)}%</td>
          <td style="${TD_BASE}background:#EDEDED;font-weight:bold;">${m.pCA.toFixed(1)}%</td>
          <td style="${TD_BASE}background:#EDEDED;color:#1E8449;font-weight:bold;">${m.sgqLiq.toFixed(1)}%</td>`;
        const tblId = `tblExcelMmTri_${tc.cod.replace(/[^0-9]/g, '')}`;
        return `<div style="display:flex;flex-direction:column;gap:5px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:0.78rem;color:var(--accent);">📋 ${escapeHtml(tc.titulo)} — Tabelas Oficiais 24H e 48H (${rowsT.length} linhas)</strong>
            <button type="button" class="btn btn-xs btn-success" data-copy-target="${tblId}" onclick="copiarTabelaOficial(this)">📋 Copiar Tabela ${escapeHtml(tc.cod)} (p/ Word)</button>
          </div>
          <div class="excel-doc-wrap">
            <table id="${tblId}" class="excel-doc-table" border="1" cellspacing="0" cellpadding="3">
              <tr>
                <th colspan="8" style="background:#1B365D;color:#FFFFFF;font-weight:bold;text-align:center;font-size:11.5px;border:1px solid #BFBFBF;padding:5px;">BOLETIM 24H - ${escapeHtml(tc.titulo)}</th>
                <th style="width:14px;background:#FFFFFF;border:none;"></th>
                <th colspan="8" style="background:#2874A6;color:#FFFFFF;font-weight:bold;text-align:center;font-size:11.5px;border:1px solid #BFBFBF;padding:5px;">BOLETIM 48H - ${escapeHtml(tc.titulo)}</th>
              </tr>
              <tr>
                ${SUB_COLS_EXCEL.map(c => `<th style="background:#D9E1F2;color:#0A192F;font-weight:bold;text-align:center;font-size:10px;border:1px solid #BFBFBF;padding:4px 5px;">${c}</th>`).join('')}
                <th style="width:14px;background:#FFFFFF;border:none;"></th>
                ${SUB_COLS_EXCEL.map(c => `<th style="background:#D9E1F2;color:#0A192F;font-weight:bold;text-align:center;font-size:10px;border:1px solid #BFBFBF;padding:4px 5px;">${c}</th>`).join('')}
              </tr>
              ${bodyRows}
              <tr>${medCells(m24)}<td style="width:14px;background:#FFFFFF;border:none;"></td>${medCells(m48)}</tr>
            </table>
          </div>
        </div>`;
      }).join('');

      const areaStatsMm = METAREA_V_ORDEM.map(area => ({
        area,
        s24: somarContadoresSgq(rows.filter(r => r.prazo === '24H' && normTxtSemAcento(r.area) === normTxtSemAcento(area)), 'IAMET24'),
        s48: somarContadoresSgq(rows.filter(r => r.prazo === '48H' && normTxtSemAcento(r.area) === normTxtSemAcento(area)), 'IAMET48')
      }));
      // Largura cheia (full: true) para não encostar os rótulos das 10 áreas!
      const chAreaMm = renderSvgGroupedBarChart({
        title: `Índice SGQ Líquido (C+A) por Área Marítima — 24H vs 48H`,
        subtitle: `10 áreas oficiais METAREA V • Meta ≥ ${META_SGQ_METEORO}%`,
        categories: areaStatsMm.map(x => x.area),
        series: [
          { name: 'Boletim 24H', color: '#1B365D', values: areaStatsMm.map(x => x.s24.sgq) },
          { name: 'Boletim 48H', color: '#2874A6', values: areaStatsMm.map(x => x.s48.sgq) }
        ],
        maxVal: 100, isPercent: true, metaLine: META_SGQ_METEORO, height: 270, full: true
      });

      const paramKeys = [['WW','WW (Tempo)'], ['Vdd','V DD'], ['Vff','V FF'], ['OndD','Ondas DD'], ['OndH','Ondas HH'], ['Vis','Visib.']];
      const paramStats = paramKeys.map(([k, lbl]) => {
        const calcP = prazo => somarContadoresSgqParam(rows.filter(r => r.prazo === prazo), k, prazo === '48H' ? 'IAMET48' : 'IAMET24').sgq;
        return { lbl, p24: calcP('24H'), p48: calcP('48H') };
      });
      const chParams = renderSvgGroupedBarChart({
        title: `Conformidade (C+A) por Parâmetro Meteorológico — 24H vs 48H`,
        subtitle: `Meta ≥ ${META_SGQ_METEORO}%`,
        categories: paramStats.map(p => p.lbl),
        series: [
          { name: '24H (C+A)', color: '#1E8449', values: paramStats.map(p => p.p24) },
          { name: '48H (C+A)', color: '#2874A6', values: paramStats.map(p => p.p48) }
        ],
        maxVal: 100, isPercent: true, metaLine: META_SGQ_METEORO, height: 255, full: true
      });

      const avgValid = vals => {
        const ok = vals.filter(v => v != null && !isNaN(v));
        return ok.length ? Number((ok.reduce((a, b) => a + Number(b), 0) / ok.length).toFixed(1)) : null;
      };
      const med24 = somarContadoresSgq(rows.filter(r => r.prazo === '24H'), 'IAMET24');
      const med48 = somarContadoresSgq(rows.filter(r => r.prazo === '48H'), 'IAMET48');
      const badgeSgq24 = qtdManuaisMm ? avgValid(triData.map(x => x.s24.sgq)) : med24.sgq;
      const badgeSgq48 = qtdManuaisMm ? avgValid(triData.map(x => x.s48.sgq)) : med48.sgq;

      // Bloco 3: Estatísticas de Previsores
      const prevNames = Array.from(new Set(rows.map(r => r.previsor).filter(p => p && p !== '—'))).sort();
      const prevStats = prevNames.map(nome => {
        const sub = rows.filter(r => r.previsor === nome);
        const st = somarContadoresSgq(sub, 'IAMET24');
        const st24 = somarContadoresSgq(sub.filter(r => r.prazo === '24H'), 'IAMET24');
        const idt = (st.c + st.a) ? (st.a / (st.c + st.a)) * 100 : 0;
        const score = st.score ?? 0;
        const diag = st.aval === 0 ? 'SEM DADOS' : (idt <= 3.5 ? 'ALTA PRECISÃO ESTRITA (C)' : (idt <= 6.5 ? 'CONSISTENTE (USO MODERADO DE A)' : 'DEPENDENTE DE TOLERÂNCIA (A)'));
        return { nome, st, st24, idt, score, diag };
      }).sort((a, b) => (b.st.sgq || 0) - (a.st.sgq || 0));

      const chPrev = renderSvgHorizontalBarChart({
        title: `Comparativo de Precisão por Previsor: Acerto Estrito (C) vs. Tolerância (A)`,
        categories: prevStats.map(p => p.nome),
        series: [
          { name: '% Correto Puro (C)', color: '#1E8449', values: prevStats.map(p => p.st.pc || 0) },
          { name: '% Aceitável (A)', color: '#2874A6', values: prevStats.map(p => p.st.pa || 0) }
        ],
        isPercent: true, full: true
      });
      const tblPrevExcel = `<table id="tblExcelPrevisores" class="excel-doc-table" border="1" cellspacing="0" cellpadding="4">
        <tr><th colspan="10" style="background:#0A192F;color:#FFFFFF;font-size:12px;font-weight:bold;text-align:center;border:1px solid #BFBFBF;padding:6px;">ANÁLISE ACUMULADA DE PRECISÃO DOS PREVISORES</th></tr>
        <tr>${['PREVISOR','TOTAL AVALIADO','% CORRETO (TAE)','% ACEITÁVEL (A)','% INCORRETO (I)','ÍNDICE SGQ (C+A)','DEPENDÊNCIA (IDT)','SCORE PONDERADO','ACERTO 24H (C+A)','DIAGNÓSTICO DE PRECISÃO'].map(h => `<th style="background:#1B365D;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:4px 5px;font-size:10.5px;">${h}</th>`).join('')}</tr>
        ${prevStats.map((p, idx) => {
          const zBg = idx % 2 === 1 ? '#F5F8FC' : '#FFFFFF';
          return `<tr>
            <td style="${TD_BASE}background:${zBg};text-align:left;font-weight:bold;color:#0A192F;">${escapeHtml(p.nome)}</td>
            <td style="${TD_BASE}background:${zBg};">${p.st.aval}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtP(p.st.pc)}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtP(p.st.pa)}</td>
            <td style="${TD_BASE}background:${zBg};color:#990000;">${fmtP(p.st.pi)}</td>
            <td style="${TD_BASE}background:${zBg};font-weight:bold;color:#1B365D;">${fmtP(p.st.sgq)}</td>
            <td style="${TD_BASE}background:${zBg};">${p.idt.toFixed(1)}%</td>
            <td style="${TD_BASE}background:${zBg};font-weight:bold;color:#1E8449;">${p.score.toFixed(1)}%</td>
            <td style="${TD_BASE}background:${zBg};">${fmtP(p.st24.sgq)}</td>
            <td style="${TD_BASE}background:${zBg};font-size:10px;">${escapeHtml(p.diag)}</td>
          </tr>`;
        }).join('')}
      </table>`;

      // Bloco 4: Histórico Plurianual (2020-2024 fixo + dinâmico + edições manuais)
      const dynAnosSet = new Set(allRows.map(r => r.ciclo));
      Object.keys(manMm).forEach(k => {
        const cy = parseInt(k.split('|')[0], 10);
        if (!isNaN(cy)) dynAnosSet.add(cy);
      });
      const dynAnos = Array.from(dynAnosSet).sort((a, b) => a - b);
      const pluri = HIST_FIXO_METEORO_SGQ.map(h => ({
        ano: h.ano,
        sgq24: h.sgq24 * 100, sgq48: h.sgq48 * 100,
        c24: h.c24 * 100, c48: h.c48 * 100,
        a24: h.a24 * 100, a48: h.a48 * 100,
        i24: h.i24 * 100, i48: h.i48 * 100,
        origem: 'Histórico Oficial'
      }));
      dynAnos.forEach(yr => {
        if (pluri.some(p => p.ano === yr)) return;
        const yrRows = allRows.filter(r => r.ciclo === yr);
        const yrTris = trisCfg.map(t => calcTriMm(yrRows, String(yr), t.cod));
        const hasAnyMan = yrTris.some(t => t.isManual);
        if (hasAnyMan) {
          pluri.push({
            ano: yr,
            sgq24: avgValid(yrTris.map(t => t.s24.sgq)),
            sgq48: avgValid(yrTris.map(t => t.s48.sgq)),
            c24: avgValid(yrTris.map(t => t.s24.pc)),
            c48: avgValid(yrTris.map(t => t.s48.pc)),
            a24: avgValid(yrTris.map(t => t.s24.pa)),
            a48: avgValid(yrTris.map(t => t.s48.pa)),
            i24: avgValid(yrTris.map(t => t.s24.pi)),
            i48: avgValid(yrTris.map(t => t.s48.pi)),
            origem: 'Ao Vivo + Manual'
          });
        } else {
          const s24 = somarContadoresSgq(yrRows.filter(r => r.prazo === '24H'), 'IAMET24');
          const s48 = somarContadoresSgq(yrRows.filter(r => r.prazo === '48H'), 'IAMET48');
          pluri.push({ ano: yr, sgq24: s24.sgq, sgq48: s48.sgq, c24: s24.pc, c48: s48.pc, a24: s24.pa, a48: s48.pa, i24: s24.pi, i48: s48.pi, origem: 'Dados ao Vivo' });
        }
      });

      const chPluriLine = renderSvgLineChart({
        title: `Evolução Histórica Plurianual do Índice SGQ (2020 a ${pluri[pluri.length - 1].ano})`,
        subtitle: `Comparativo 24H vs 48H • Meta ≥ ${META_SGQ_METEORO}%`,
        categories: pluri.map(p => String(p.ano)),
        series: [
          { name: 'SGQ 24H (C+A)', color: '#1B365D', values: pluri.map(p => p.sgq24) },
          { name: 'SGQ 48H (C+A)', color: '#2874A6', values: pluri.map(p => p.sgq48) },
          { name: 'Correto 24H', color: '#1E8449', values: pluri.map(p => p.c24) },
          { name: 'Correto 48H', color: '#800080', values: pluri.map(p => p.c48) }
        ],
        minVal: 70, maxVal: 100, metaLine: META_SGQ_METEORO, height: 270, full: true
      });
      const tblPluriMm = `<table id="tblExcelPluriMm" class="excel-doc-table" border="1" cellspacing="0" cellpadding="4">
        <tr><th colspan="9" style="background:#0A192F;color:#FFFFFF;font-size:12px;font-weight:bold;text-align:center;border:1px solid #BFBFBF;padding:6px;">MEMÓRIA HISTÓRICA PLURIANUAL DO SGQ METEOROMARINHA (2020–2030 • META &gt;= ${META_SGQ_METEORO}%)</th></tr>
        <tr>${['ANO / CICLO','SGQ 24H (C+A)','SGQ 48H (C+A)','Correto 24H','Correto 48H','Aceitável 24H','Aceitável 48H','Incorreto 24H','Incorreto 48H'].map(h => `<th style="background:#2874A6;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:4px 5px;font-size:10.5px;">${h}</th>`).join('')}</tr>
        ${pluri.map((p, idx) => {
          const zBg = idx % 2 === 1 ? '#F5F8FC' : '#FFFFFF';
          return `<tr>
            <td style="${TD_BASE}background:${zBg};font-weight:bold;">${p.ano} <span style="font-size:9px;color:#475569;">(${p.origem})</span></td>
            <td style="${metaCellStyle(p.sgq24, '#1B365D')}">${fmtPOpt(p.sgq24)}</td>
            <td style="${metaCellStyle(p.sgq48, '#2874A6')}">${fmtPOpt(p.sgq48)}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtPOpt(p.c24)}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtPOpt(p.c48)}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtPOpt(p.a24)}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtPOpt(p.a48)}</td>
            <td style="${TD_BASE}background:${zBg};color:#990000;">${fmtPOpt(p.i24)}</td>
            <td style="${TD_BASE}background:${zBg};color:#990000;">${fmtPOpt(p.i48)}</td>
          </tr>`;
        }).join('')}
      </table>`;

      const toggleAllTrisBtn = fTri === 'ALL'
        ? `<button type="button" class="btn btn-xs" onclick="secMeteoroShowAllTris=!secMeteoroShowAllTris;renderizarGraficosSgq()">${secMeteoroShowAllTris ? 'Ocultar trimestres vazios' : 'Mostrar todos os 4 trimestres'}</button>`
        : '';

      // Bloco 0: Dashboard_Executivo Interativo (paridade com validacao_chm/historico_desempenho_previsores.xlsx)
      const dashPrevsAll = Array.from(new Set(rows.map(r => r.previsor).filter(p => p && p !== '—'))).sort();
      if (secDashMm.prev !== 'ALL' && !dashPrevsAll.includes(secDashMm.prev)) secDashMm.prev = 'ALL';
      const dashBase = rows.filter(r =>
        (secDashMm.hz === 'ALL' || r.prazo === secDashMm.hz)
        && (secDashMm.area === 'ALL' || normTxtSemAcento(r.area) === normTxtSemAcento(secDashMm.area))
      );
      const dashBasePrev = secDashMm.prev === 'ALL' ? dashBase : dashBase.filter(r => r.previsor === secDashMm.prev);
      const calcDashDiag = st => {
        if (st.aval === 0) return 'SEM DADOS';
        const idt = (st.c + st.a) ? (st.a / (st.c + st.a)) * 100 : 0;
        if (idt <= 3.5) return 'ALTA PRECISÃO ESTRITA (C)';
        if (idt <= 6.5) return 'CONSISTENTE (USO MOD. DE A)';
        return 'DEPENDENTE DE TOLERÂNCIA (A)';
      };
      const dashFk = secDashMm.hz === '48H' ? 'IAMET48' : 'IAMET24';
      const dashPrevRows = dashPrevsAll.map(nome => {
        const sub = dashBase.filter(r => r.previsor === nome);
        const st = somarContadoresSgqParam(sub, secDashMm.param, dashFk);
        const idt = (st.c + st.a) ? (st.a / (st.c + st.a)) * 100 : 0;
        const score = st.score ?? 0;
        return { nome, st, idt, score, diag: calcDashDiag(st) };
      }).sort((a, b) => (b.st.sgq || 0) - (a.st.sgq || 0));
      const dashTeamTot = somarContadoresSgqParam(dashBase, secDashMm.param, dashFk);
      const dashTeamIdt = (dashTeamTot.c + dashTeamTot.a) ? (dashTeamTot.a / (dashTeamTot.c + dashTeamTot.a)) * 100 : 0;
      const dashTeamScore = dashTeamTot.score ?? 0;
      const dashKpiSt = somarContadoresSgqParam(dashBasePrev, secDashMm.param, dashFk);
      const dashKpiIdt = (dashKpiSt.c + dashKpiSt.a) ? (dashKpiSt.a / (dashKpiSt.c + dashKpiSt.a)) * 100 : 0;
      const dashKpiScore = dashKpiSt.score ?? 0;

      const dashAreasBase = rows.filter(r =>
        (secDashMm.hz === 'ALL' || r.prazo === secDashMm.hz)
        && (secDashMm.prev === 'ALL' || r.previsor === secDashMm.prev)
      );
      const dashAreaRows = METAREA_V_ORDEM.map(ar => ({
        area: ar,
        st: somarContadoresSgqParam(dashAreasBase.filter(r => normTxtSemAcento(r.area) === normTxtSemAcento(ar)), secDashMm.param, dashFk)
      }));
      const dashParamRows = paramKeys.map(([k, lbl]) => ({
        k, lbl,
        st: somarContadoresSgqParam(dashBasePrev, k, dashFk)
      }));

      const tblDashPrevs = `<table id="tblDashExecPrevs" class="excel-doc-table" border="1" cellspacing="0" cellpadding="3">
        <tr><th colspan="11" style="background:#0A192F;color:#FFFFFF;font-size:11.5px;font-weight:bold;text-align:center;border:1px solid #BFBFBF;padding:5px;">1. ÍNDICES DINÂMICOS DE TODOS OS PREVISORES (INTERPOLADOS NO FILTRO ATUAL)</th></tr>
        <tr>${['PREVISOR','OBS. VÁLIDAS','% CORRETO (C)','% ACEITÁVEL (A)','% INCORRETO (I)','% NÃO OBS (N)','ÍNDICE SGQ','DEPENDÊNCIA (IDT)','SCORE PONDERADO','CONTAGEM (C | A | I)','DIAGNÓSTICO NO FILTRO'].map(h => `<th style="background:#1B365D;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:4px 5px;font-size:9.8px;">${h}</th>`).join('')}</tr>
        ${dashPrevRows.map((p, idx) => {
          const isSel = secDashMm.prev !== 'ALL' && p.nome === secDashMm.prev;
          const zBg = isSel ? '#FFF2CC' : (idx % 2 === 1 ? '#F5F8FC' : '#FFFFFF');
          return `<tr>
            <td style="${TD_BASE}background:${zBg};text-align:left;font-weight:bold;color:#0A192F;">${escapeHtml(p.nome)}</td>
            <td style="${TD_BASE}background:${zBg};">${p.st.aval}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtP(p.st.pc)}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtP(p.st.pa)}</td>
            <td style="${TD_BASE}background:${zBg};color:#990000;">${fmtP(p.st.pi)}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtP(p.st.pn)}</td>
            <td style="${metaCellStyle(p.st.sgq, '#1B365D')}">${fmtP(p.st.sgq)}</td>
            <td style="${TD_BASE}background:${zBg};">${p.idt.toFixed(1)}%</td>
            <td style="${TD_BASE}background:${zBg};font-weight:bold;color:#7D6608;">${p.score.toFixed(1)}%</td>
            <td style="${TD_BASE}background:${zBg};font-size:10px;">${p.st.c} C | ${p.st.a} A | ${p.st.i} I</td>
            <td style="${TD_BASE}background:${zBg};font-size:9.8px;">${escapeHtml(p.diag)}</td>
          </tr>`;
        }).join('')}
        <tr>
          <td style="border:1px solid #BFBFBF;padding:4px 6px;background:#1B365D;color:#FFFFFF;font-weight:bold;font-size:10.5px;">TOTAL / MÉDIA DA EQUIPE</td>
          <td style="border:1px solid #BFBFBF;padding:4px 6px;background:#1B365D;color:#FFFFFF;font-weight:bold;text-align:center;font-size:10.5px;">${dashTeamTot.aval}</td>
          <td style="border:1px solid #BFBFBF;padding:4px 6px;background:#1B365D;color:#FFFFFF;font-weight:bold;text-align:center;font-size:10.5px;">${fmtP(dashTeamTot.pc)}</td>
          <td style="border:1px solid #BFBFBF;padding:4px 6px;background:#1B365D;color:#FFFFFF;font-weight:bold;text-align:center;font-size:10.5px;">${fmtP(dashTeamTot.pa)}</td>
          <td style="border:1px solid #BFBFBF;padding:4px 6px;background:#1B365D;color:#FFFFFF;font-weight:bold;text-align:center;font-size:10.5px;">${fmtP(dashTeamTot.pi)}</td>
          <td style="border:1px solid #BFBFBF;padding:4px 6px;background:#1B365D;color:#FFFFFF;font-weight:bold;text-align:center;font-size:10.5px;">${fmtP(dashTeamTot.pn)}</td>
          <td style="border:1px solid #BFBFBF;padding:4px 6px;background:#1B365D;color:#FFFFFF;font-weight:bold;text-align:center;font-size:10.5px;">${fmtP(dashTeamTot.sgq)}</td>
          <td style="border:1px solid #BFBFBF;padding:4px 6px;background:#1B365D;color:#FFFFFF;font-weight:bold;text-align:center;font-size:10.5px;">${dashTeamIdt.toFixed(1)}%</td>
          <td style="border:1px solid #BFBFBF;padding:4px 6px;background:#1B365D;color:#FFFFFF;font-weight:bold;text-align:center;font-size:10.5px;">${dashTeamScore.toFixed(1)}%</td>
          <td style="border:1px solid #BFBFBF;padding:4px 6px;background:#1B365D;color:#FFFFFF;font-weight:bold;text-align:center;font-size:10px;">${dashTeamTot.c} C | ${dashTeamTot.a} A | ${dashTeamTot.i} I</td>
          <td style="border:1px solid #BFBFBF;padding:4px 6px;background:#1B365D;color:#FFFFFF;font-weight:bold;text-align:center;font-size:9.8px;">CONSOLIDADO FILTRADO</td>
        </tr>
      </table>`;

      const tblDashAreas = `<table id="tblDashExecAreas" class="excel-doc-table" border="1" cellspacing="0" cellpadding="3">
        <tr><th colspan="6" style="background:#0A192F;color:#FFFFFF;font-size:11px;font-weight:bold;text-align:center;border:1px solid #BFBFBF;padding:5px;">2. DESEMPENHO POR ÁREA MARÍTIMA (NO FILTRO)</th></tr>
        <tr>${['ÁREA MARÍTIMA','% C','% A','% I','% N','SGQ (C+A)'].map(h => `<th style="background:#1B365D;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:4px;font-size:9.8px;">${h}</th>`).join('')}</tr>
        ${dashAreaRows.map((x, idx) => {
          const isSel = secDashMm.area !== 'ALL' && normTxtSemAcento(x.area) === normTxtSemAcento(secDashMm.area);
          const zBg = isSel ? '#FFF2CC' : (idx % 2 === 1 ? '#F5F8FC' : '#FFFFFF');
          return `<tr>
            <td style="${TD_BASE}background:${zBg};font-weight:bold;">${escapeHtml(x.area)}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtP(x.st.pc)}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtP(x.st.pa)}</td>
            <td style="${TD_BASE}background:${zBg};color:#990000;">${fmtP(x.st.pi)}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtP(x.st.pn)}</td>
            <td style="${metaCellStyle(x.st.sgq, '#1E8449')}">${fmtP(x.st.sgq)}</td>
          </tr>`;
        }).join('')}
      </table>`;

      const tblDashParams = `<table id="tblDashExecParams" class="excel-doc-table" border="1" cellspacing="0" cellpadding="3">
        <tr><th colspan="5" style="background:#0A192F;color:#FFFFFF;font-size:11px;font-weight:bold;text-align:center;border:1px solid #BFBFBF;padding:5px;">3. DESEMPENHO POR PARÂMETRO (NO FILTRO)</th></tr>
        <tr>${['PARÂMETRO','% C','% A','% I','SGQ (C+A)'].map(h => `<th style="background:#2874A6;color:#FFFFFF;text-align:center;border:1px solid #BFBFBF;padding:4px;font-size:9.8px;">${h}</th>`).join('')}</tr>
        ${dashParamRows.map((x, idx) => {
          const isSel = secDashMm.param !== 'ALL' && x.k === secDashMm.param;
          const zBg = isSel ? '#FFF2CC' : (idx % 2 === 1 ? '#F5F8FC' : '#FFFFFF');
          return `<tr>
            <td style="${TD_BASE}background:${zBg};font-weight:bold;">${escapeHtml(x.k)} <span style="font-weight:normal;font-size:9.5px;color:#475569;">(${escapeHtml(x.lbl)})</span></td>
            <td style="${TD_BASE}background:${zBg};">${fmtP(x.st.pc)}</td>
            <td style="${TD_BASE}background:${zBg};">${fmtP(x.st.pa)}</td>
            <td style="${TD_BASE}background:${zBg};color:#990000;">${fmtP(x.st.pi)}</td>
            <td style="${metaCellStyle(x.st.sgq, '#1E8449')}">${fmtP(x.st.sgq)}</td>
          </tr>`;
        }).join('')}
      </table>`;

      const dashHtml = `<div class="sgq-section-card">
        <div class="sgq-section-head">
          <h4>0. Dashboard Executivo Interativo — Meteoromarinha (24H e 48H)${fMonthTag}</h4>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
            <span class="badge badge-muted">Filtros cruzados em tempo real</span>
            <button type="button" class="btn btn-xs" onclick="secDashMm={hz:'ALL',area:'ALL',param:'ALL',prev:'ALL'};rerenderSgqPreservandoScroll()">↺ Limpar Filtros</button>
            <button type="button" class="btn btn-xs btn-success" data-copy-target="tblDashExecPrevs" onclick="copiarTabelaOficial(this)">📋 Copiar Previsores</button>
          </div>
        </div>
        <div class="dash-mm-wrap">
          <div class="dash-mm-filters sgq-no-export">
            <div class="dash-mm-sel-box">
              <label>▼ HORIZONTE</label>
              <select onchange="atualizarFiltroDashMm('hz',this.value)">
                <option value="ALL" ${secDashMm.hz === 'ALL' ? 'selected' : ''}>TODOS (24H + 48H)</option>
                <option value="24H" ${secDashMm.hz === '24H' ? 'selected' : ''}>24H</option>
                <option value="48H" ${secDashMm.hz === '48H' ? 'selected' : ''}>48H</option>
              </select>
            </div>
            <div class="dash-mm-sel-box">
              <label>▼ ÁREA MARÍTIMA</label>
              <select onchange="atualizarFiltroDashMm('area',this.value)">
                <option value="ALL" ${secDashMm.area === 'ALL' ? 'selected' : ''}>TODAS (10 ÁREAS)</option>
                ${METAREA_V_ORDEM.map(a => `<option value="${escapeHtml(a)}" ${secDashMm.area === a ? 'selected' : ''}>${escapeHtml(a)}</option>`).join('')}
              </select>
            </div>
            <div class="dash-mm-sel-box">
              <label>▼ PARÂMETRO</label>
              <select onchange="atualizarFiltroDashMm('param',this.value)">
                <option value="ALL" ${secDashMm.param === 'ALL' ? 'selected' : ''}>TODOS (6 PARÂMETROS)</option>
                ${paramKeys.map(([k, lbl]) => `<option value="${k}" ${secDashMm.param === k ? 'selected' : ''}>${k} — ${lbl}</option>`).join('')}
              </select>
            </div>
            <div class="dash-mm-sel-box">
              <label>▼ PREVISOR (FILTRO)</label>
              <select onchange="atualizarFiltroDashMm('prev',this.value)">
                <option value="ALL" ${secDashMm.prev === 'ALL' ? 'selected' : ''}>TODOS (${dashPrevsAll.length})</option>
                ${dashPrevsAll.map(p => `<option value="${escapeHtml(p)}" ${secDashMm.prev === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="dash-mm-kpis">
            <div class="dash-mm-kpi"><div class="dash-mm-kpi-h" style="background:#1E8449;">ÍNDICE SGQ NO FILTRO</div><div class="dash-mm-kpi-v" style="color:#1E8449;">${fmtP(dashKpiSt.sgq)}</div></div>
            <div class="dash-mm-kpi"><div class="dash-mm-kpi-h" style="background:#1B365D;">ACERTO ESTRITO 'C'</div><div class="dash-mm-kpi-v" style="color:#1B365D;">${fmtP(dashKpiSt.pc)}</div></div>
            <div class="dash-mm-kpi"><div class="dash-mm-kpi-h" style="background:#2874A6;">TOLERÂNCIA 'A'</div><div class="dash-mm-kpi-v" style="color:#2874A6;">${fmtP(dashKpiSt.pa)}</div></div>
            <div class="dash-mm-kpi"><div class="dash-mm-kpi-h" style="background:#117A65;">DEPENDÊNCIA 'A' (IDT)</div><div class="dash-mm-kpi-v" style="color:#117A65;">${dashKpiIdt.toFixed(1)}%</div></div>
            <div class="dash-mm-kpi"><div class="dash-mm-kpi-h" style="background:#7D6608;">SCORE PONDERADO</div><div class="dash-mm-kpi-v" style="color:#7D6608;">${dashKpiScore.toFixed(1)}%</div></div>
            <div class="dash-mm-kpi"><div class="dash-mm-kpi-h" style="background:#0A192F;">OBSERVAÇÕES VÁLIDAS</div><div class="dash-mm-kpi-v" style="color:#0A192F;">${dashKpiSt.aval.toLocaleString('pt-BR')}</div></div>
          </div>
          <div class="excel-doc-wrap">${tblDashPrevs}</div>
          <div class="dash-mm-grid-2">
            <div style="display:flex;flex-direction:column;gap:5px;">
              <div style="display:flex;justify-content:flex-end;" class="sgq-no-export"><button type="button" class="btn btn-xs btn-success" data-copy-target="tblDashExecAreas" onclick="copiarTabelaOficial(this)">📋 Copiar Áreas</button></div>
              <div class="excel-doc-wrap">${tblDashAreas}</div>
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              <div style="display:flex;justify-content:flex-end;" class="sgq-no-export"><button type="button" class="btn btn-xs btn-success" data-copy-target="tblDashExecParams" onclick="copiarTabelaOficial(this)">📋 Copiar Parâmetros</button></div>
              <div class="excel-doc-wrap">${tblDashParams}</div>
            </div>
          </div>
        </div>
      </div>`;

      return `
        ${dashHtml}
        <div class="sgq-section-card">
          <div class="sgq-section-head">
            <h4>1. Grafico_SGQ — Evolução Trimestral Meteoromarinha (24H e 48H • Meta ≥ ${META_SGQ_METEORO}%)${fMonthTag}</h4>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <span class="badge badge-info">${rows.length} linha(s)${qtdManuaisMm ? ' (+manual)' : ''} • 24H: ${fmtPOpt(badgeSgq24)} | 48H: ${fmtPOpt(badgeSgq48)}</span>
              <button type="button" class="btn btn-xs btn-info" onclick="abrirQuadroTrimestralFlutuanteV50('METEOROMARINHA')">📌 Flutuante na Tela</button>
              <button type="button" class="btn btn-xs btn-primary" onclick="abrirQuadroTrimestralNovaJanelaV50('METEOROMARINHA')">↗ Nova Janela</button>
              <button type="button" class="btn btn-xs btn-success" data-copy-target="tblExcelGrafSgq" onclick="copiarTabelaOficial(this)">📋 Copiar Tabela (p/ Word)</button>
            </div>
          </div>
          ${hintBarMm}
          <div class="excel-doc-wrap">${tblGrafSgq}</div>
          <div class="sgq-charts-grid">${chTriMain}${chTri24}${chTri48}</div>
        </div>
        <div class="sgq-section-card">
          <div class="sgq-section-head">
            <h4>2. Estatística Operacional por Área Marítima — Tabelas Trimestrais Oficiais (24H e 48H)</h4>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">${toggleAllTrisBtn}</div>
          </div>
          ${triExcelBlocksHtml}
          <div class="sgq-charts-grid">${chAreaMm}${chParams}</div>
        </div>
        <div class="sgq-section-card">
          <div class="sgq-section-head">
            <h4>3. Estatísticas de Previsores — Precisão Estrita (C) vs. Tolerância (A)</h4>
            <button type="button" class="btn btn-xs btn-success" data-copy-target="tblExcelPrevisores" onclick="copiarTabelaOficial(this)">📋 Copiar Tabela (p/ Word)</button>
          </div>
          <div class="excel-doc-wrap">${tblPrevExcel}</div>
          <div class="sgq-charts-grid">${chPrev}</div>
        </div>
        <div class="sgq-section-card">
          <div class="sgq-section-head">
            <h4>4. Memória Histórica Plurianual do SGQ (2020–2030)</h4>
            <button type="button" class="btn btn-xs btn-success" data-copy-target="tblExcelPluriMm" onclick="copiarTabelaOficial(this)">📋 Copiar Tabela (p/ Word)</button>
          </div>
          <div class="excel-doc-wrap">${tblPluriMm}</div>
          <div class="sgq-charts-grid">${chPluriLine}</div>
        </div>`;
    }

    function exportarTabelasSgqXLS() {
      const cont = document.getElementById('secGraficosContainer');
      const tables = cont ? Array.from(cont.querySelectorAll('table.excel-doc-table')) : [];
      if (!tables.length) { mostrarToast('⚠️ Não há tabelas geradas para exportar.'); return; }
      const tablesHtml = tables.map(t => clonarTabelaLimpaParaExport(t).outerHTML).join('<br><br>');
      const feidExpLbl = secGrafModo === 'METEOROMARINHA'
        ? `${feidRefsMm.IAMET24} / ${feidRefsMm.IAMET48}`
        : (typeof obterRefsFeidSMM === 'function' ? obterRefsFeidSMM().IAAMT : (typeof obterMetasFeidSMM === 'function' ? obterMetasFeidSMM().feidRef : 'FEID 12-01/2024'));
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatorio SGQ ${secGrafModo}</title></head><body style="font-family:Calibri,Arial,sans-serif;background:#FFFFFF;color:#000000;"><div style="background:#0A3D2E;color:#FFFFFF;padding:10px 14px;border-bottom:4px solid #00A933;margin-bottom:14px;"><h2 style="margin:0;">SMM/CHM — Relatório Oficial SGQ (${secGrafModo})</h2><div style="font-size:11px;margin-top:3px;">Gerado em ${new Date().toLocaleString('pt-BR')} • Padrão ${escapeHtml(feidExpLbl)} &amp; DHN/SMM</div></div>${tablesHtml}</body></html>`;
      baixarArquivo(`RELATORIO_SGQ_${secGrafModo}_${formatDateISO(new Date())}.xls`, html, 'application/vnd.ms-excel;charset=utf-8');
    }

    function exportarRelatorioGraficoHTML() {
      const cont = document.getElementById('secGraficosContainer');
      if (!cont) return;
      const cleanHtml = clonarTabelaLimpaParaExport(cont).innerHTML;
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>SMM/CHM — Painel Gráfico SGQ (${secGrafModo})</title><style>body{font-family:Calibri,Arial,sans-serif;background:#f8fafc;color:#0f172a;padding:18px;}h1{color:#0a3d2e;font-size:20px;border-bottom:3px solid #00a933;padding-bottom:6px;}.sgq-section-card{background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:14px;margin-bottom:16px;}.sgq-section-head{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #cbd5e1;padding-bottom:6px;margin-bottom:10px;}.sgq-section-head h4{margin:0;color:#0a192f;}.sgq-charts-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:10px 0;}.sgq-chart-card{background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:8px;padding:10px;}.sgq-chart-card.full{grid-column:1/-1;}.sgq-chart-actions,button{display:none!important;}.sgq-chart-title{font-weight:bold;text-align:center;font-size:12px;color:#0a192f;}.sgq-chart-sub{font-size:10px;text-align:center;color:#475569;}.sgq-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;font-size:10px;margin-top:6px;color:#334155;}.sgq-legend-item{display:inline-flex;align-items:center;gap:4px;}.sgq-dot{width:9px;height:9px;display:inline-block;}.sgq-pie-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;}.sgq-pie-wrap{border:1px solid #cbd5e1;border-radius:8px;padding:8px;background:#fff;}.excel-doc-wrap{overflow-x:auto;margin-bottom:8px;}table{border-collapse:collapse;}svg{width:100%;height:auto;}.badge{font-size:10px;padding:2px 6px;border-radius:999px;background:#e2e8f0;color:#0f172a;}</style></head><body><h1>SMM/CHM — Painel Gráfico SGQ (${escapeHtml(secGrafModo)})</h1><p>Gerado em ${new Date().toLocaleString('pt-BR')}</p>${cleanHtml}</body></html>`;
      baixarArquivo(`PAINEL_GRAFICO_SGQ_${secGrafModo}_${formatDateISO(new Date())}.html`, html, 'text/html;charset=utf-8');
    }

    /* =========================================================================

       20. ATENDIMENTO AO CLIENTE (SEÇÃO CH12.2) — BUSCA RÁPIDA & PACOTE .ZIP

       ========================================================================= */

    let cliItemsFound = [];
    let cliSelectedIds = new Set();

    const _ZIP_CRC32_TABLE = (() => {
      const tbl = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        tbl[i] = c >>> 0;
      }
      return tbl;
    })();

    function crc32Uint8(u8) {
      let c = 0xFFFFFFFF;
      for (let i = 0; i < u8.length; i++) c = _ZIP_CRC32_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
      return (c ^ 0xFFFFFFFF) >>> 0;
    }

    function dataParaDosZip(dt) {
      const d = dt instanceof Date && !isNaN(dt) ? dt : new Date();
      const yr = Math.max(1980, Math.min(2107, d.getFullYear()));
      const dosTime = ((d.getHours() & 0x1F) << 11) | ((d.getMinutes() & 0x3F) << 5) | ((d.getSeconds() >> 1) & 0x1F);
      const dosDate = (((yr - 1980) & 0x7F) << 9) | (((d.getMonth() + 1) & 0x0F) << 5) | (d.getDate() & 0x1F);
      return { dosTime, dosDate };
    }

    function gerarBlobZip(entries) {
      const enc = new TextEncoder();
      const localParts = [];
      const centralParts = [];
      let offset = 0;
      const usedPaths = new Map();

      entries.forEach(entry => {
        let cleanPath = String(entry.path || 'arquivo.txt').replace(/\\+/g, '/').replace(/^\/+/, '');
        if (usedPaths.has(cleanPath.toLowerCase())) {
          const cnt = usedPaths.get(cleanPath.toLowerCase()) + 1;
          usedPaths.set(cleanPath.toLowerCase(), cnt);
          const dot = cleanPath.lastIndexOf('.');
          cleanPath = dot > cleanPath.lastIndexOf('/') ? `${cleanPath.slice(0, dot)}_${cnt}${cleanPath.slice(dot)}` : `${cleanPath}_${cnt}`;
        } else {
          usedPaths.set(cleanPath.toLowerCase(), 1);
        }
        const nameBytes = enc.encode(cleanPath);
        const dataBytes = entry.bytes instanceof Uint8Array ? entry.bytes : enc.encode(String(entry.bytes || ''));
        const crc = crc32Uint8(dataBytes);
        const { dosTime, dosDate } = dataParaDosZip(entry.date);
        const zipFlags = nameBytes.some(b => b >= 0x80) ? 0x0800 : 0x0000;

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
      });

      const cdSize = centralParts.reduce((s, p) => s + p.length, 0);
      const eocd = new Uint8Array(22);
      const ev = new DataView(eocd.buffer);
      ev.setUint32(0, 0x06054b50, true);
      ev.setUint16(4, 0, true);
      ev.setUint16(6, 0, true);
      ev.setUint16(8, centralParts.length, true);
      ev.setUint16(10, centralParts.length, true);
      ev.setUint32(12, cdSize, true);
      ev.setUint32(16, offset, true);
      ev.setUint16(20, 0, true);

      return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
    }

    function base64ParaUint8(b64) {
      const clean = String(b64 || '').includes(',') ? String(b64).split(',')[1] : String(b64 || '');
      const bin = atob(clean);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }

    function _ehElegivelAtendimentoV66(f) {
      if (!f || typeof f !== 'object') return false;
      if (typeof ehArquivoModeloOuTesteV49 === 'function' && ehArquivoModeloOuTesteV49(f)) return false;
      const cat = String(f.category || '').toLowerCase();
      if (cat !== 'avisos' && cat !== 'meteoromarinha' && cat !== 'carta_sinotica') return false;
      if (/\.vgf$/i.test(String(f.fileName || f.originalName || ''))) return false;
      if (f.storageProvider === 'legacy_db' && !Number(f.size || f.sizeBytes || 0) && !f.storagePath) return false;
      return true;
    }

    function _subtrairDiasIsoV66(isoDate, deltaDays) {
      const m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return String(isoDate || '');
      const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) - Number(deltaDays || 0)));
      return d.toISOString().slice(0, 10);
    }

    function abrirSubAbaAtendimentoCliente() {
      const fFrom = document.getElementById('secCliDateFrom');
      const fTo = document.getElementById('secCliDateTo');
      if (fFrom && !fFrom.value && fTo && !fTo.value) {
        const ref = state.serviceDate || formatDateISO(new Date());
        const d30Ini = _subtrairDiasIsoV66(ref, 29);
        const elegiveis = (sectionData.files || []).filter(_ehElegivelAtendimentoV66);
        const hasIn30 = elegiveis.some(f => {
          const dt = String(f.refDate || '').slice(0, 10);
          return dt >= d30Ini && dt <= ref;
        });
        if (hasIn30 || !elegiveis.length) {
          fFrom.value = d30Ini;
          fTo.value = ref;
        } else {
          const maxDt = elegiveis.reduce((mx, f) => {
            const dt = String(f.refDate || '').slice(0, 10);
            return (/^\d{4}-\d{2}-\d{2}$/.test(dt) && dt > mx) ? dt : mx;
          }, '');
          if (maxDt) {
            fFrom.value = _subtrairDiasIsoV66(maxDt, 29);
            fTo.value = maxDt;
          } else {
            fFrom.value = d30Ini;
            fTo.value = ref;
          }
        }
      }
      buscarArquivosAtendimentoCliente();
    }

    function aplicarPresetDataCliente(preset) {
      const fFrom = document.getElementById('secCliDateFrom');
      const fTo = document.getElementById('secCliDateTo');
      if (!fFrom || !fTo) return;
      const hoje = new Date();
      const iso = d => formatDateISO(d);
      if (preset === 'hoje') {
        fFrom.value = iso(hoje); fTo.value = iso(hoje);
      } else if (preset === '7d') {
        const d0 = new Date(hoje); d0.setDate(d0.getDate() - 7);
        fFrom.value = iso(d0); fTo.value = iso(hoje);
      } else if (preset === '30d') {
        const d0 = new Date(hoje); d0.setDate(d0.getDate() - 30);
        fFrom.value = iso(d0); fTo.value = iso(hoje);
      } else if (preset === 'mes') {
        const ref = state.serviceDate || iso(hoje);
        fFrom.value = ref.slice(0, 7) + '-01';
        const y = parseInt(ref.slice(0, 4), 10), m = parseInt(ref.slice(5, 7), 10);
        fTo.value = iso(new Date(y, m, 0));
      } else if (preset === '2026') {
        fFrom.value = '2026-01-01'; fTo.value = '2026-12-31';
      } else {
        fFrom.value = ''; fTo.value = '';
      }
      buscarArquivosAtendimentoCliente();
    }

    function normalizarDataIsoQualquer(str) {
      const s = String(str || '').trim();
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
      const mBr = s.match(/(\d{2})\/(\d{2})\/(\d{4})/);
      if (mBr) return `${mBr[3]}-${mBr[2]}-${mBr[1]}`;
      return '';
    }

    function buscarArquivosAtendimentoCliente() {
      const dtFrom = document.getElementById('secCliDateFrom')?.value || '';
      const dtTo = document.getElementById('secCliDateTo')?.value || '';
      const wantAv = !!document.getElementById('secCliChkAvisos')?.checked;
      const wantMm = !!document.getElementById('secCliChkMeteoro')?.checked;
      const wantCs = !!document.getElementById('secCliChkCartas')?.checked;
      const areaF = document.getElementById('secCliArea')?.value || 'ALL';
      const q = normTxtSemAcento(document.getElementById('secCliSearch')?.value || '');

      const elegiveisAll = (sectionData.files || []).filter(_ehElegivelAtendimentoV66);
      const elegiveisCount = elegiveisAll.length;
      const cntBdg = document.getElementById('secCliNativeCountsBadge');
      if (cntBdg) cntBdg.textContent = `${elegiveisCount} arquivo(s) elegível(is) no atendimento (Avisos e Meteoromarinha entregues em PDF)`;

      const inRange = dt => {
        if (!dtFrom && !dtTo) return true;
        if (!dt) return false;
        if (dtFrom && dt < dtFrom) return false;
        if (dtTo && dt > dtTo) return false;
        return true;
      };

      const out = [];
      // 1) Arquivos reais armazenados no R2 / nuvem (exclui Detalhe, CNPA, SHIP, PNBOIA, .VGF e órfãos sem binário; entrega Avisos e Meteoromarinha sempre em .PDF)
      const seenDedupAtend = new Set();
      elegiveisAll.forEach(f => {
        const cat = f.category;
        if (cat === 'avisos' && !wantAv) return;
        if (cat === 'meteoromarinha' && !wantMm) return;
        if (cat === 'carta_sinotica' && !wantCs) return;
        const realDate = String(f.refDate || '').slice(0, 10);
        if (!inRange(realDate)) return;
        if (areaF !== 'ALL' && cat !== 'carta_sinotica') {
          const areaHay = normTxtSemAcento(`${(f.areasDetectadas || []).join(' ')} ${f.detectedMeta || ''} ${String(f.text || '').slice(0, 4000)}`);
          if (!areaHay.includes(normTxtSemAcento(areaF))) return;
        }
        if (q && !normTxtSemAcento(`${f.fileName} ${f.originalName || ''} ${f.detectedMeta || ''} ${f.numAviso || ''} ${realDate} ${String(f.text || '').slice(0, 1500)}`).includes(q)) return;
        if (typeof chaveDedupArquivoV49 === 'function') {
          const dk = chaveDedupArquivoV49(f);
          if (seenDedupAtend.has(dk)) return;
          seenDedupAtend.add(dk);
        }
        const isDocPdfTarget = (cat === 'avisos' || cat === 'meteoromarinha');
        const extOrigMatch = String(f.fileName || f.originalName || '').match(/\.([a-z0-9]+)$/i);
        const extOrig = extOrigMatch ? extOrigMatch[1].toUpperCase() : '';
        const pdfName = isDocPdfTarget
          ? (typeof normalizarNomePdfAtendimentoV66 === 'function'
              ? normalizarNomePdfAtendimentoV66(f.fileName)
              : String(f.fileName || 'documento').replace(/\.[a-z0-9]{2,6}$/i, '') + '.pdf')
          : f.fileName;
        const zipFolder = cat === 'avisos' ? 'AVISOS_DE_MAU_TEMPO'
          : cat === 'meteoromarinha' ? 'METEOROMARINHA'
          : 'CARTAS_SINOTICAS';
        const srcBadge = cat === 'carta_sinotica'
          ? '🖼️ Imagem Original'
          : (extOrig === 'PDF'
              ? '📄 PDF Original (R2)'
              : `📄 PDF (de ${extOrig || 'DOC'})`);
        out.push({
          id: `file_${f.id}`,
          kind: 'SUPABASE_FILE',
          tipo: cat,
          tipoLbl: formatarCategoriaAnexo(cat),
          date: realDate,
          name: pdfName,
          sub: `${f.detectedMeta || f.targetFolder || ''}${(f.areasDetectadas || []).length ? ` • ${f.areasDetectadas.join(', ')}` : ''}${isDocPdfTarget && extOrig && extOrig !== 'PDF' ? ` • Orig.: ${f.fileName}` : ''}`,
          source: srcBadge,
          sizeBytes: f.size || (f.text || '').length || 0,
          zipPath: `${zipFolder}/${pdfName}`,
          refObj: f
        });
      });

      // 100% documentos oficiais reais: sem geração de .TXT sintético de auditoria!
      out.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.name || '').localeCompare(b.name || ''));
      cliItemsFound = out;
      // Mantém selecionados somente os itens ainda visíveis
      const visibleIds = new Set(out.map(x => x.id));
      Array.from(cliSelectedIds).forEach(id => { if (!visibleIds.has(id)) cliSelectedIds.delete(id); });
      if (typeof renderizarArvoreAtendimentoV49 === 'function') renderizarArvoreAtendimentoV49();
      renderizarResultadosAtendimento();
    }

    function renderizarResultadosAtendimento() {
      const tb = document.getElementById('secCliResultsBody');
      if (!tb) return;
      if (!cliItemsFound.length) {
        tb.innerHTML = `<tr><td colspan="7"><div class="empty-state" style="padding:24px;">Nenhum arquivo encontrado neste filtro. Ajuste o período, clique em <strong>Tudo</strong> ou <strong>2026</strong>, ou marque mais categorias acima.</div></td></tr>`;
        atualizarContadorAtendimento();
        return;
      }
      const LIM = 250;
      const slice = cliItemsFound.slice(0, LIM);
      tb.innerHTML = slice.map(it => {
        const chk = cliSelectedIds.has(it.id) ? 'checked' : '';
        const tamTxt = it.sizeBytes ? `${Math.max(1, Math.round(it.sizeBytes / 1024))} KB` : '—';
        const actBtn = it.kind === 'SUPABASE_FILE'
          ? `<button class="btn btn-xs btn-info" onclick="visualizarTextoAnexoSecao('${it.refObj.id}',{fromAtendimento:true})" title="Visualizar conteúdo sem sair do Atendimento">👁️ Ver</button> <button class="btn btn-xs" onclick="if(typeof baixarPdfItemAtendimentoSMM==='function'){baixarPdfItemAtendimentoSMM('${it.refObj.id}');}else{baixarAnexoSecaoNuvem('${it.refObj.id}');}" title="${it.tipo === 'carta_sinotica' ? 'Baixar imagem original' : 'Baixar em PDF oficial (CHM)'}">⬇️</button>`
          : `<button class="btn btn-xs" onclick="baixarItemHistTxtCliente('${it.id}')" title="Baixar">⬇️</button>`;
        return `<tr>
          <td style="text-align:center;"><input type="checkbox" ${chk} onchange="toggleItemAtendimento('${it.id}', this.checked)" /></td>
          <td class="mono">${escapeHtml(it.date ? formatDateBR(it.date) : '—')}</td>
          <td><span class="badge ${it.tipo === 'avisos' ? 'badge-warn' : it.tipo === 'meteoromarinha' ? 'badge-info' : it.tipo === 'cnpa' ? 'badge-purple' : 'badge-success'}">${escapeHtml(it.tipoLbl)}</span></td>
          <td><strong style="color:var(--accent);">${escapeHtml(it.name)}</strong><div style="font-size:0.69rem;color:var(--text-muted);">${escapeHtml(it.sub || '')}</div></td>
          <td style="font-size:0.72rem;white-space:nowrap;">${escapeHtml(it.source)}</td>
          <td class="mono">${tamTxt}</td>
          <td style="white-space:nowrap;">${actBtn}</td>
        </tr>`;
      }).join('') + (cliItemsFound.length > LIM ? `<tr><td colspan="7" style="text-align:center;font-size:0.74rem;color:var(--text-muted);padding:8px;">Exibindo ${LIM} de ${cliItemsFound.length} resultados — refine a data ou busca para listar menos itens.</td></tr>` : '');
      atualizarContadorAtendimento();
    }

    function baixarItemHistTxtCliente(itemId) {
      const it = cliItemsFound.find(x => x.id === itemId);
      if (!it || !it.textContent) return;
      baixarArquivo(it.name, it.textContent, 'text/plain;charset=utf-8');
    }

    function toggleItemAtendimento(id, checked) {
      if (checked) cliSelectedIds.add(id); else cliSelectedIds.delete(id);
      atualizarContadorAtendimento();
    }

    function toggleTodosAtendimento(checked) {
      cliSelectedIds.clear();
      if (checked) cliItemsFound.forEach(it => cliSelectedIds.add(it.id));
      renderizarResultadosAtendimento();
    }

    function atualizarContadorAtendimento() {
      const el = document.getElementById('secCliSelInfo');
      const mChk = document.getElementById('secCliMasterChk');
      const selArr = cliItemsFound.filter(x => cliSelectedIds.has(x.id));
      const estKb = Math.round(selArr.reduce((s, x) => s + (x.sizeBytes || 0), 0) / 1024);
      if (el) el.textContent = `${cliItemsFound.length} item(ns) • ${selArr.length} selecionado(s)${estKb ? ` • ~${estKb} KB` : ''}`;
      if (mChk) mChk.checked = cliItemsFound.length > 0 && selArr.length === cliItemsFound.length;
    }

    function copiarResumoAtendimentoEmailV45() {
      const selArr = cliItemsFound.filter(x => cliSelectedIds.has(x.id));
      const base = selArr.length ? selArr : cliItemsFound.slice(0, 30);
      if (!base.length) {
        mostrarToast('⚠️ Nenhum item listado no Atendimento para copiar.');
        return;
      }
      const solic = (document.getElementById('secCliRequester')?.value || 'Solicitante não informado').trim();
      const reqFrom = (document.getElementById('secCliReqPeriodFrom')?.value || '').trim();
      const reqTo = (document.getElementById('secCliReqPeriodTo')?.value || '').trim();
      const dFrom = reqFrom || (document.getElementById('secCliDateFrom')?.value || '').trim();
      const dTo = reqTo || (document.getElementById('secCliDateTo')?.value || '').trim();
      const periodo = (dFrom || dTo)
        ? `${dFrom ? formatDateBR(dFrom) : '...'} a ${dTo ? formatDateBR(dTo) : '...'}`
        : 'Período completo';
      const linhas = base.map((it, idx) => `${idx + 1}. [${it.date ? formatDateBR(it.date) : '—'}] ${it.name} (${it.tipoLbl})`);
      const prodNamesMap = { avisos: 'Avisos de Mau Tempo', meteoromarinha: 'Meteoromarinha', carta_sinotica: 'Cartas Sinóticas', outro: 'Outros' };
      const prodKeys = new Set(base.map(it => it.tipo).filter(Boolean));
      document.querySelectorAll('#secCliDrawerProdGroup [data-att-drawer-prod].is-active').forEach(b => {
        const k = b.getAttribute('data-att-drawer-prod');
        if (k) prodKeys.add(k);
      });
      const produtosStr = Array.from(prodKeys).map(k => prodNamesMap[k] || k).join(', ') || 'Produtos Meteorológicos';

      let linkPesquisa = '';
      if (typeof montarUrlPesquisaPublicaV53 === 'function') {
        const stats = Array.isArray(sectionData?.clientStats) ? sectionData.clientStats : [];
        const normSol = normTxtSemAcento(solic).toUpperCase();
        const match = (normSol && normSol !== 'SOLICITANTE NAO INFORMADO')
          ? stats.find(s => s && s.surveyToken && normTxtSemAcento(s.requester || '').toUpperCase() === normSol)
          : null;
        linkPesquisa = match?.surveyToken
          ? montarUrlPesquisaPublicaV53(match.surveyToken)
          : montarUrlPesquisaPublicaV53('');
      }

      if (typeof montarTextoEmailAtendimentoV53 === 'function') {
        const res = montarTextoEmailAtendimentoV53({
          solicitante: solic,
          periodo,
          produtos: produtosStr,
          arquivos: linhas,
          qtd: base.length,
          linkPesquisa
        });
        if (linkPesquisa && typeof copiarEmailComLinksMascaradosV53 === 'function') {
          copiarEmailComLinksMascaradosV53(
            res.fullText,
            linkPesquisa,
            '📋 Responder Pesquisa de Satisfação — Seção CH-12.2 (CHM)',
            '📧 E-mail padrão formatado (com link mascarado) copiado!'
          );
        } else {
          copiarTexto(res.fullText, '📧 E-mail padrão formatado copiado!');
        }
        return;
      }

      const txt = [
        'MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA (CH-12.2 / SMM)',
        `ATENDIMENTO AO CLIENTE — RESUMO PARA ENVIO (${new Date().toLocaleDateString('pt-BR')})`,
        `Solicitante / Órgão: ${solic}`,
        `Total de arquivo(s) selecionado(s): ${base.length}`,
        '',
        'Relação dos produtos/documentos encaminhados:',
        ...linhas,
        '',
        'Atenciosamente,',
        'Seção de Serviço Meteorológico Marinho — CH-12.2 / CHM'
      ].join('\n');
      copiarTexto(txt, '📧 Resumo formatado para e-mail copiado!');
    }

    async function baixarAtendimentoClienteZip() {
      const sel = cliItemsFound.filter(x => cliSelectedIds.has(x.id));
      if (!sel.length) { mostrarToast('⚠️ Selecione pelo menos 1 arquivo para montar o pacote .ZIP.'); return; }
      const prog = document.getElementById('secCliProgress');
      const btn = document.getElementById('btnCliDownloadZip');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Gerando .ZIP...'; }
      if (prog) { prog.classList.add('visible'); prog.textContent = `⏳ Preparando ${sel.length} item(ns) para o pacote .ZIP...`; }

      const enc = new TextEncoder();
      const entries = [];
      const manifesto = [];
      const failedItems = [];
      const packedItems = [];
      const solRaw = (document.getElementById('secCliRequester')?.value || '').trim();
      const solSlug = solRaw ? '_' + normTxtSemAcento(solRaw).replace(/[^A-Z0-9]+/g, '_').slice(0, 24) : '';

      for (let i = 0; i < sel.length; i++) {
        const it = sel[i];
        if (prog) prog.textContent = `⏳ Preparando (${i + 1}/${sel.length}): ${it.name}...`;
        if (it.kind !== 'SUPABASE_FILE' || it.tipo === 'detalhe' || it.tipo === 'cnpa' || it.tipo === 'alerta_cnpa' || it.tipo === 'ship' || it.tipo === 'pnboia') {
          continue;
        }
        const f = it.refObj;
        const pdfRes = typeof obterBytesPdfParaClienteSMM === 'function'
          ? await obterBytesPdfParaClienteSMM(f)
          : null;
        if (pdfRes && pdfRes.ok && pdfRes.bytes && pdfRes.bytes.length) {
          const folderPrefix = it.zipPath.includes('/') ? it.zipPath.slice(0, it.zipPath.indexOf('/') + 1) : '';
          const entryPath = `${folderPrefix}${pdfRes.fileName || it.name}`;
          entries.push({
            path: entryPath,
            bytes: pdfRes.bytes,
            date: f.refDate ? new Date(f.refDate + 'T12:00:00') : new Date()
          });
          packedItems.push(it);
          const tagOrig = it.tipo === 'carta_sinotica'
            ? '[IMAGEM ORIGINAL]'
            : (pdfRes.isConverted ? '[PDF OFICIAL (CHM)]' : '[PDF ORIGINAL]');
          manifesto.push(`${tagOrig} ${entryPath} (${Math.max(1, Math.round(pdfRes.bytes.length / 1024))} KB)`);
        } else {
          const reason = pdfRes?.error || 'Arquivo indisponível na nuvem';
          failedItems.push(`${it.name} (${reason})`);
          manifesto.push(`[FALHA] ${it.zipPath} — ${reason}`);
        }
      }

      if (!packedItems.length) {
        if (btn) { btn.disabled = false; btn.textContent = '📦 Baixar Selecionados (.ZIP)'; }
        if (prog) prog.textContent = `❌ Nenhum arquivo pôde ser recuperado ou convertido em PDF (${failedItems.length} falha(s)).`;
        mostrarToast('❌ Nenhum arquivo selecionado pôde ser baixado ou convertido em PDF.');
        return;
      }

      const reqFrom = (document.getElementById('secCliReqPeriodFrom')?.value || '').trim();
      const reqTo = (document.getElementById('secCliReqPeriodTo')?.value || '').trim();
      const dtFrom = reqFrom || document.getElementById('secCliDateFrom')?.value || 'início';
      const dtTo = reqTo || document.getElementById('secCliDateTo')?.value || 'hoje';
      const idxTxt = [
        'SMM / CHM — ATENDIMENTO AO CLIENTE (SEÇÃO CH12.2)',
        `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
        `Solicitante / Protocolo: ${solRaw || 'Não informado'}`,
        `Período pesquisado: ${dtFrom} até ${dtTo}`,
        `Itens empacotados no ZIP: ${entries.length}${failedItems.length ? ` (${failedItems.length} falha(s))` : ''}`,
        '',
        '--- LISTA DE ARQUIVOS ---',
        ...manifesto,
        ...(failedItems.length ? ['', '--- FALHAS DE DOWNLOAD ---', ...failedItems] : [])
      ].join('\n') + '\n';
      entries.unshift({ path: 'INDICE_ATENDIMENTO.txt', bytes: enc.encode(idxTxt), date: new Date() });

      const zipBlob = gerarBlobZip(entries);
      const zipName = `ATENDIMENTO_SMM_${formatDateISO(new Date())}${solSlug}.zip`;
      const u = URL.createObjectURL(zipBlob);
      const a = document.createElement('a'); a.href = u; a.download = zipName;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 10000);

      if (btn) { btn.disabled = false; btn.textContent = '📦 Baixar Selecionados (.ZIP)'; }
      if (prog) {
        prog.textContent = failedItems.length
          ? `⚠️ Pacote ${zipName} gerado com ${packedItems.length} arquivo(s) e ${failedItems.length} falha(s) (${Math.max(1, Math.round(zipBlob.size / 1024))} KB).`
          : `✅ Pacote ${zipName} gerado (${packedItems.length} arquivo(s), ${Math.max(1, Math.round(zipBlob.size / 1024))} KB).`;
      }
      registrarLog(`Atendimento Cliente (Seção CH12.2): gerado ${zipName} com ${packedItems.length} arquivo(s)${solRaw ? ' — ' + solRaw : ''}.`);
      if (typeof registrarEstatisticaAtendimento === 'function') {
        const tiposCont = {};
        packedItems.forEach(x => { tiposCont[x.tipo || 'outro'] = (tiposCont[x.tipo || 'outro'] || 0) + 1; });
        document.querySelectorAll('#secCliDrawerProdGroup [data-att-drawer-prod].is-active').forEach(b => {
          const k = b.getAttribute('data-att-drawer-prod');
          if (k && !tiposCont[k]) tiposCont[k] = 1;
        });
        const pFromFmt = /^\d{4}-\d{2}-\d{2}$/.test(dtFrom) ? formatDateBR(dtFrom) : dtFrom;
        const pToFmt = /^\d{4}-\d{2}-\d{2}$/.test(dtTo) ? formatDateBR(dtTo) : dtTo;
        registrarEstatisticaAtendimento({
          requester: solRaw || 'Solicitante não informado',
          email: (document.getElementById('secCliEmail')?.value || '').trim(),
          category: document.getElementById('secCliCategoria')?.value || '',
          subject: (document.getElementById('secCliAssunto')?.value || '').trim(),
          responsible: (document.getElementById('secCliResponsavel')?.value || '').trim(),
          initialContactDate: (document.getElementById('secCliContatoInicial')?.value || '').trim(),
          surveySent: document.getElementById('secCliQuestEnviado')?.value || 'NÃO',
          period: `${pFromFmt} a ${pToFmt}`,
          periodFrom: /^\d{4}-\d{2}-\d{2}$/.test(dtFrom) ? dtFrom : '',
          periodTo: /^\d{4}-\d{2}-\d{2}$/.test(dtTo) ? dtTo : '',
          filesCount: sel.length,
          sizeKb: Math.max(1, Math.round(zipBlob.size / 1024)),
          types: tiposCont,
          zipName,
          mode: 'ZIP',
          prazoStatus: document.getElementById('secCliPrazoStatus')?.value || 'NO_PRAZO',
          tempoRespostaHoras: document.getElementById('secCliTempoHoras')?.value || '',
          avaliacaoCliente: document.getElementById('secCliAvaliacao')?.value || '',
          avaliacaoObs: (document.getElementById('secCliAvaliacaoObs')?.value || '').trim()
        });
      }
      mostrarToast(`📦 ${zipName} baixado com sucesso!`);
    }

    /* =========================================================================
       21. PAINEL EXECUTIVO & CONFORMIDADE PREDITIVA (PAINEL COMANDO — CH-12.2)
       ========================================================================= */
    let secCmdSelectedYear = null;
    let secCmdSim = { produto: 'AVISOS', trimestre: 'AUTO', qtd: 30, taxa: 95 };
    let secCmdShowVerifiedAlerts = false;
    const SMM_CMD_VERIFIED_ALERTS_KEY = 'smm_verified_alerts_v50';

    function obterMapaAlertasVerificadosV50() {
      const out = {};
      try {
        const raw = localStorage.getItem(SMM_CMD_VERIFIED_ALERTS_KEY);
        if (raw) Object.assign(out, JSON.parse(raw) || {});
      } catch (_) {}
      if (typeof sectionData !== 'undefined' && sectionData?.verifiedAlertsV50 && typeof sectionData.verifiedAlertsV50 === 'object') {
        Object.assign(out, sectionData.verifiedAlertsV50);
      }
      return out;
    }

    function alertaComandoFoiVerificadoV50(sigKey) {
      if (!sigKey) return false;
      return Boolean(obterMapaAlertasVerificadosV50()[String(sigKey)]);
    }

    function persistirMapaAlertasVerificadosV50(map) {
      try { localStorage.setItem(SMM_CMD_VERIFIED_ALERTS_KEY, JSON.stringify(map)); } catch (_) {}
      if (typeof sectionData !== 'undefined' && sectionData) {
        sectionData.verifiedAlertsV50 = { ...map };
        if (typeof agendarSalvarDadosSecaoNuvemV50 === 'function') {
          agendarSalvarDadosSecaoNuvemV50({ silent: true, skipConsolidate: true });
        } else if (typeof salvarDadosSecaoNuvem === 'function') {
          salvarDadosSecaoNuvem({ silent: true, skipConsolidate: true }).catch(() => {});
        }
      }
    }

    function marcarAlertaComandoVerificadoV50(sigKey, silencioso = false) {
      if (sigKey) {
        const map = obterMapaAlertasVerificadosV50();
        map[String(sigKey)] = {
          at: new Date().toISOString(),
          by: (typeof smmAuthSession !== 'undefined' && (smmAuthSession?.fullName || smmAuthSession?.email)) || 'CH-12.2'
        };
        persistirMapaAlertasVerificadosV50(map);
      }
      renderizarPainelComando();
      atualizarBadgeAlertasComando();
      if (!silencioso && typeof mostrarToast === 'function') {
        mostrarToast('✓ Alerta verificado e removido da lista.');
      }
    }

    function restaurarAlertaComandoV50(sigKey) {
      if (!sigKey) return;
      const map = obterMapaAlertasVerificadosV50();
      delete map[String(sigKey)];
      persistirMapaAlertasVerificadosV50(map);
      renderizarPainelComando();
      atualizarBadgeAlertasComando();
      if (typeof mostrarToast === 'function') mostrarToast('↺ Alerta restaurado para pendentes.');
    }

    function restaurarTodosAlertasComandoV50() {
      persistirMapaAlertasVerificadosV50({});
      secCmdShowVerifiedAlerts = false;
      renderizarPainelComando();
      atualizarBadgeAlertasComando();
      if (typeof mostrarToast === 'function') mostrarToast('↺ Todos os alertas verificados foram restaurados.');
    }

    function alternarVerAlertasVerificadosV50() {
      secCmdShowVerifiedAlerts = !secCmdShowVerifiedAlerts;
      renderizarPainelComando();
    }

    if (typeof globalThis !== 'undefined') {
      globalThis.obterMapaAlertasVerificadosV50 = obterMapaAlertasVerificadosV50;
      globalThis.alertaComandoFoiVerificadoV50 = alertaComandoFoiVerificadoV50;
      globalThis.marcarAlertaComandoVerificadoV50 = marcarAlertaComandoVerificadoV50;
      globalThis.restaurarAlertaComandoV50 = restaurarAlertaComandoV50;
      globalThis.restaurarTodosAlertasComandoV50 = restaurarTodosAlertasComandoV50;
      globalThis.alternarVerAlertasVerificadosV50 = alternarVerAlertasVerificadosV50;
    }
    if (typeof window !== 'undefined') {
      window.obterMapaAlertasVerificadosV50 = obterMapaAlertasVerificadosV50;
      window.alertaComandoFoiVerificadoV50 = alertaComandoFoiVerificadoV50;
      window.marcarAlertaComandoVerificadoV50 = marcarAlertaComandoVerificadoV50;
      window.restaurarAlertaComandoV50 = restaurarAlertaComandoV50;
      window.restaurarTodosAlertasComandoV50 = restaurarTodosAlertasComandoV50;
      window.alternarVerAlertasVerificadosV50 = alternarVerAlertasVerificadosV50;
    }

    function listarCiclosDisponiveisComando() {
      const anoAtual = String(new Date().getFullYear());
      const av = coletarLinhasAvisosConsolidadas();
      const mm = coletarLinhasMeteoroConsolidadas();
      const set = new Set([anoAtual]);
      av.forEach(r => set.add(String(r.ciclo)));
      mm.forEach(r => set.add(String(r.ciclo)));
      const man = normalizarManualSgqObj(sectionData?.manualSgq);
      Object.keys(man.avisos || {}).forEach(k => { const y = k.split('|')[0]; if (y) set.add(y); });
      Object.keys(man.meteoro || {}).forEach(k => { const y = k.split('|')[0]; if (y) set.add(y); });
      return Array.from(set).sort();
    }

    function selecionarAnoPainelComando(yr) {
      secCmdSelectedYear = yr || 'ALL';
      renderizarPainelComando();
    }

    function calcularProjecaoPreditivaMeta(ok, aval, metaPct) {
      const m = metaPct / 100;
      if (!aval || aval <= 0) {
        return { pct: null, status: 'sem_dados', margemErros: null, acertosNecessarios: null, texto: 'Sem avaliações suficientes neste ciclo para projeção estatística.' };
      }
      const pct = Number(((ok / aval) * 100).toFixed(1));
      if (pct >= metaPct) {
        const margem = Math.max(0, Math.floor((ok - m * aval) / m));
        const folgaPp = Number((pct - metaPct).toFixed(1));
        return {
          pct,
          status: folgaPp < 2 ? 'atencao' : 'ok',
          margemErros: margem,
          acertosNecessarios: 0,
          folgaPp,
          texto: margem > 0
            ? `Meta atingida (+${folgaPp.toFixed(1)} p.p.). Suporta até ${margem} incorreto(s) consecutivo(s) sem cair abaixo de ${metaPct}%.`
            : `No limite exato da meta (+${folgaPp.toFixed(1)} p.p.): 1 novo erro já derruba abaixo de ${metaPct}%.`
        };
      }
      const nec = Math.max(1, Math.ceil((m * aval - ok) / (1 - m)));
      const defPp = Number((metaPct - pct).toFixed(1));
      return {
        pct,
        status: 'bad',
        margemErros: 0,
        acertosNecessarios: nec,
        folgaPp: -defPp,
        texto: `Abaixo da meta (${defPp.toFixed(1)} p.p.). Precisa de ~${nec} acerto(s) (C ou A) consecutivo(s) para alcançar ${metaPct}%.`
      };
    }

    function calcularTendenciaTrimestral(triArr) {
      const validos = triArr.filter(t => t.pct != null);
      if (validos.length < 2) return { delta: null, label: 'Tendência: aguardando 2+ trimestres' };
      const prev = validos[validos.length - 2];
      const curr = validos[validos.length - 1];
      const d = Number((curr.pct - prev.pct).toFixed(1));
      const seta = d > 0 ? '↗️ +' : (d < 0 ? '↘️ ' : '→ ');
      return { delta: d, label: `${seta}${d.toFixed(1)} p.p. (${prev.tri} → ${curr.tri})` };
    }

    function parseDataBpmeFlex(str) {
      const s = String(str || '').trim().toUpperCase();
      if (!s || s === 'ASD' || s === 'FIXA' || s === '-') return null;
      const mesesMap = { JAN: 0, FEV: 1, FEB: 1, MAR: 2, ABR: 3, APR: 3, MAI: 4, MAY: 4, JUN: 5, JUL: 6, AGO: 7, AUG: 7, SET: 8, SEP: 8, OUT: 9, OCT: 9, NOV: 10, DEZ: 11, DEC: 11 };
      const mMil = s.match(/^(\d{2})(\d{2})?(\d{2})?Z?\/([A-Z]{3})\/(\d{4})/);
      if (mMil && mesesMap[mMil[4]] != null) {
        return new Date(Number(mMil[5]), mesesMap[mMil[4]], Number(mMil[1]), Number(mMil[2] || 23), Number(mMil[3] || 59), 59);
      }
      const mBr = s.match(/(\d{2})\/(\d{2})\/(\d{4})/);
      if (mBr) return new Date(Number(mBr[3]), Number(mBr[2]) - 1, Number(mBr[1]), 23, 59, 59);
      const mIso = s.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (mIso) return new Date(Number(mIso[1]), Number(mIso[2]) - 1, Number(mIso[3]), 23, 59, 59);
      return null;
    }

    function coletarDadosExecutivosComando(anoFiltro) {
      const ciclos = listarCiclosDisponiveisComando();
      const anoAtual = String(new Date().getFullYear());
      const fYear = anoFiltro || (ciclos.includes(anoAtual) ? anoAtual : ciclos[ciclos.length - 1]);
      const tris = ['1º TRI', '2º TRI', '3º TRI', '4º TRI'];

      const allAv = coletarLinhasAvisosConsolidadas();
      const allMm = coletarLinhasMeteoroConsolidadas();
      const rowsAv = fYear === 'ALL' ? allAv : allAv.filter(r => String(r.ciclo) === fYear);
      const rowsMm = fYear === 'ALL' ? allMm : allMm.filter(r => String(r.ciclo) === fYear);

      const feidCmd = typeof obterMetasFeidSMM === 'function'
        ? obterMetasFeidSMM()
        : { feidRef: 'FEID 12-01/2024', IAAMT: 85, IAMET24: 95, IAMET48: 95, ITRMET: 95, ITREC: 98, IGSC: 90 };
      const metaAv = feidCmd.IAAMT;
      const metaMm24 = feidCmd.IAMET24;
      const metaMm48 = feidCmd.IAMET48;

      // Avisos IAAMT
      const avC = rowsAv.filter(r => r.veredito === 'CORRETO').length;
      const avA = rowsAv.filter(r => r.veredito === 'ACEITÁVEL').length;
      const avI = rowsAv.filter(r => r.veredito === 'INCORRETO').length;
      const avN = rowsAv.filter(r => r.veredito === 'NÃO OBSERVADO').length;
      const rAvCmd = (typeof calcularIndiceFeidV55 === 'function')
        ? calcularIndiceFeidV55('IAAMT', avC, avA, avI, avN)
        : { num: avC + avA, denom: avC + avA + avI, taePct: pct1(avC, avC + avA + avI), scorePct: pct1(avC + avA * 0.7, avC + avA + avI) };
      const avAval = rAvCmd.denom;
      const avOk = rAvCmd.num;
      const avProj = calcularProjecaoPreditivaMeta(avOk, avAval, metaAv);
      const fmtMesesTriCmd = t => {
        if (fYear === 'ALL') {
          if (t === '1º TRI') return 'DEZ–FEV';
          if (t === '2º TRI') return 'MAR–MAI';
          if (t === '3º TRI') return 'JUN–AGO';
          return 'SET–NOV';
        }
        const cy = Number(fYear);
        if (t === '1º TRI') return `DEZ/${cy - 1}–FEV/${cy}`;
        if (t === '2º TRI') return `MAR–MAI/${cy}`;
        if (t === '3º TRI') return `JUN–AGO/${cy}`;
        return `SET–NOV/${cy}`;
      };

      const avTris = tris.map(t => {
        const sub = rowsAv.filter(r => r.tri === t);
        const c = sub.filter(r => r.veredito === 'CORRETO').length;
        const a = sub.filter(r => r.veredito === 'ACEITÁVEL').length;
        const i = sub.filter(r => r.veredito === 'INCORRETO').length;
        const n = sub.filter(r => r.veredito === 'NÃO OBSERVADO').length;
        const rTriAv = (typeof calcularIndiceFeidV55 === 'function')
          ? calcularIndiceFeidV55('IAAMT', c, a, i, n)
          : { num: c + a, denom: c + a + i, indicePct: pct1(c + a, c + a + i) };
        return { tri: t, label: fYear === 'ALL' ? `${t} (Todos)` : `${t} ${fYear}`, meses: fmtMesesTriCmd(t), c, a, i, ok: rTriAv.num, aval: rTriAv.denom, pct: rTriAv.indicePct };
      });
      const avTrend = calcularTendenciaTrimestral(avTris);

      // Meteoromarinha 24H e 48H
      const s24 = somarContadoresSgq(rowsMm.filter(r => r.prazo === '24H'), 'IAMET24');
      const s48 = somarContadoresSgq(rowsMm.filter(r => r.prazo === '48H'), 'IAMET48');
      const c24Base = (typeof calcularIndiceFeidV55 === 'function') ? calcularIndiceFeidV55('IAMET24', s24.c, s24.a, s24.i, s24.n) : { num: s24.c + s24.a, denom: s24.aval };
      const c48Base = (typeof calcularIndiceFeidV55 === 'function') ? calcularIndiceFeidV55('IAMET48', s48.c, s48.a, s48.i, s48.n) : { num: s48.c + s48.a, denom: s48.aval };
      const mm24Proj = calcularProjecaoPreditivaMeta(c24Base.num, c24Base.denom, metaMm24);
      const mm48Proj = calcularProjecaoPreditivaMeta(c48Base.num, c48Base.denom, metaMm48);
      const mm24Tris = tris.map(t => {
        const st = somarContadoresSgq(rowsMm.filter(r => r.prazo === '24H' && r.tri === t), 'IAMET24');
        const rf = (typeof calcularIndiceFeidV55 === 'function') ? calcularIndiceFeidV55('IAMET24', st.c, st.a, st.i, st.n) : { num: st.c + st.a, denom: st.aval, indicePct: st.sgq };
        return { tri: t, label: fYear === 'ALL' ? `${t} (Todos)` : `${t} ${fYear}`, meses: fmtMesesTriCmd(t), c: st.c, a: st.a, i: st.i, ok: rf.num, aval: rf.denom, pct: rf.indicePct };
      });
      const mm48Tris = tris.map(t => {
        const st = somarContadoresSgq(rowsMm.filter(r => r.prazo === '48H' && r.tri === t), 'IAMET48');
        const rf = (typeof calcularIndiceFeidV55 === 'function') ? calcularIndiceFeidV55('IAMET48', st.c, st.a, st.i, st.n) : { num: st.c + st.a, denom: st.aval, indicePct: st.sgq };
        return { tri: t, label: fYear === 'ALL' ? `${t} (Todos)` : `${t} ${fYear}`, meses: fmtMesesTriCmd(t), c: st.c, a: st.a, i: st.i, ok: rf.num, aval: rf.denom, pct: rf.indicePct };
      });
      const mm24Trend = calcularTendenciaTrimestral(mm24Tris);
      const mm48Trend = calcularTendenciaTrimestral(mm48Tris);

      // Áreas críticas (Avisos < metaAv e Meteoro < metaMm24)
      const areasAvCrit = METAREA_V_ORDEM.map(area => {
        const sub = rowsAv.filter(r => normTxtSemAcento(r.area) === normTxtSemAcento(area));
        const c = sub.filter(r => r.veredito === 'CORRETO').length;
        const a = sub.filter(r => r.veredito === 'ACEITÁVEL').length;
        const i = sub.filter(r => r.veredito === 'INCORRETO').length;
        const n = sub.filter(r => r.veredito === 'NÃO OBSERVADO').length;
        const rf = (typeof calcularIndiceFeidV55 === 'function') ? calcularIndiceFeidV55('IAAMT', c, a, i, n) : { num: c + a, denom: c + a + i, indicePct: pct1(c + a, c + a + i) };
        return { area, aval: rf.denom, ok: rf.num, err: i, pct: rf.indicePct, meta: metaAv, prod: 'AVISOS' };
      }).filter(x => x.aval > 0 && x.pct < metaAv).sort((a, b) => a.pct - b.pct);

      const areasMmCrit = METAREA_V_ORDEM.map(area => {
        const st = somarContadoresSgq(rowsMm.filter(r => normTxtSemAcento(r.area) === normTxtSemAcento(area)));
        return { area, aval: st.aval, ok: st.c + st.a, err: st.i, pct: st.sgq, meta: metaMm24, prod: 'METEORO' };
      }).filter(x => x.aval > 0 && x.pct < metaMm24).sort((a, b) => a.pct - b.pct);

      // Parâmetros ofensores (Meteoromarinha)
      const paramList = [['WW', 'Tempo (WW)'], ['Vdd', 'Vento Dir. (Vdd)'], ['Vff', 'Vento Int. (Vff)'], ['OndD', 'Ondas Dir.'], ['OndH', 'Ondas Alt.'], ['Vis', 'Visibilidade']];
      const paramRank = paramList.map(([k, lbl]) => {
        const st = somarContadoresSgqParam(rowsMm, k);
        return { key: k, label: lbl, aval: st.aval, err: st.i, pct: st.sgq };
      }).filter(x => x.aval > 0).sort((a, b) => (a.pct ?? 100) - (b.pct ?? 100));

      // CNPA
      const archCnpa = typeof carregarAcervoCnpa === 'function' ? carregarAcervoCnpa() : { lastNumber: 0, items: [] };
      const cnpaItems = Array.isArray(archCnpa.items) ? archCnpa.items : [];
      const cnpaFens = cnpaItems.flatMap(it => it.fenomenos || []);
      const cnpaPend = cnpaFens.filter(f => f.ocorreu === 'PENDENTE').length;
      const cnpaConf = cnpaFens.filter(f => f.ocorreu === 'SIM' || f.ocorreu === 'PARCIAL').length;
      const cnpaAval = cnpaFens.length - cnpaPend;
      const cnpaTaxa = cnpaAval > 0 ? pct1(cnpaConf, cnpaAval) : null;

      // Auditoria de Incorretos
      const auditList = Array.isArray(sectionData?.auditoriaIncorretos) ? sectionData.auditoriaIncorretos : [];
      const auditRev = auditList.filter(x => String(x.statusAtual || '').startsWith('REVISADO'));
      const auditPend = auditList.length - auditRev.length;
      const auditRevAv = auditList.filter(x => x.modulo === 'AVISOS' && !String(x.statusAtual || '').startsWith('REVISADO')).length;
      const auditRevMm = auditList.filter(x => x.modulo === 'METEOROMARINHA' && !String(x.statusAtual || '').startsWith('REVISADO')).length;
      const revisoresUnicos = Array.from(new Set(auditRev.map(x => String(x.revisor || '').trim()).filter(Boolean)));

      // BPMEs
      const bpmes = Array.isArray(state?.bpmes) ? state.bpmes : [];
      const bpmeAguard = bpmes.filter(b => b.cat === 'AGUARDANDO');
      const now = Date.now();
      const bpmeVenc48 = bpmes.filter(b => {
        if (b.cat === 'AGUARDANDO') return false;
        const dt = parseDataBpmeFlex(b.termino);
        if (!dt) return false;
        const diffH = (dt.getTime() - now) / 3600000;
        return diffH <= 48;
      });

      // Tarefas da seção e rastreabilidade
      const tasks = Array.isArray(sectionData?.tasks) ? sectionData.tasks : [];
      const runs = Array.isArray(sectionData?.runs) ? sectionData.runs : [];
      const runsDrive = runs.filter(r => r.origem === 'DRIVE_COLAB').length;
      const runsWeb = runs.length - runsDrive;
      const files = Array.isArray(sectionData?.files) ? sectionData.files : [];
      const man = normalizarManualSgqObj(sectionData?.manualSgq);
      const manualKeys = [...Object.keys(man.avisos || {}), ...Object.keys(man.meteoro || {})];
      const trisVaziosAv = fYear !== 'ALL' ? avTris.filter(t => t.aval === 0).map(t => t.tri) : [];
      const trisVaziosMm = fYear !== 'ALL' ? mm24Tris.filter(t => t.aval === 0).map(t => t.tri) : [];

      // Alertas automatizados priorizados (com sigKey para sumir após verificados)
      const alertasBrutos = [];
      if (auditPend > 0) {
        alertasBrutos.push({
          sigKey: `cmd_audit|${auditPend}|${auditRevAv}|${auditRevMm}`,
          nivel: 'critico',
          titulo: `${auditPend} item(ns) pendente(s) na Auditoria de Incorretos`,
          detalhe: `Avisos: ${auditRevAv} • Meteoromarinha: ${auditRevMm} • Já revisados: ${auditRev.length}/${auditList.length}.`,
          acaoLabel: '🔎 Revisar Auditoria',
          acaoJs: "trocarSubAbaSecao('auditoria')"
        });
      }
      if (avProj.status === 'bad') {
        alertasBrutos.push({
          sigKey: `cmd_iaamt|${fYear}|bad|${avProj.pct.toFixed(1)}`,
          nivel: 'critico',
          titulo: `Avisos IAAMT (${fYear}) abaixo da meta: ${avProj.pct.toFixed(1)}% (meta ≥ ${metaAv}%)`,
          detalhe: avProj.texto,
          acaoLabel: '📊 Ver Gráficos',
          acaoJs: "trocarSubAbaSecao('graficos')"
        });
      } else if (avProj.status === 'atencao') {
        alertasBrutos.push({
          sigKey: `cmd_iaamt|${fYear}|atencao|${avProj.pct.toFixed(1)}`,
          nivel: 'atencao',
          titulo: `Avisos IAAMT (${fYear}) com margem curta: ${avProj.pct.toFixed(1)}% (meta ≥ ${metaAv}%)`,
          detalhe: avProj.texto,
          acaoLabel: '📊 Ver Gráficos',
          acaoJs: "trocarSubAbaSecao('graficos')"
        });
      }
      if (mm24Proj.status === 'bad' || mm24Proj.status === 'atencao') {
        alertasBrutos.push({
          sigKey: `cmd_mm24|${fYear}|${mm24Proj.status}|${mm24Proj.pct.toFixed(1)}`,
          nivel: mm24Proj.status === 'bad' ? 'critico' : 'atencao',
          titulo: `Meteoromarinha 24H (${fYear}): ${mm24Proj.pct.toFixed(1)}% (meta ≥ ${metaMm24}%)`,
          detalhe: mm24Proj.texto,
          acaoLabel: '🌊 Abrir Meteoro',
          acaoJs: "trocarSubAbaSecao('graficos');trocarModoGraficosSgq('METEOROMARINHA')"
        });
      }
      if (mm48Proj.status === 'bad' || mm48Proj.status === 'atencao') {
        alertasBrutos.push({
          sigKey: `cmd_mm48|${fYear}|${mm48Proj.status}|${mm48Proj.pct.toFixed(1)}`,
          nivel: mm48Proj.status === 'bad' ? 'critico' : 'atencao',
          titulo: `Meteoromarinha 48H (${fYear}): ${mm48Proj.pct.toFixed(1)}% (meta ≥ ${metaMm48}%)`,
          detalhe: mm48Proj.texto,
          acaoLabel: '🌊 Abrir Meteoro',
          acaoJs: "trocarSubAbaSecao('graficos');trocarModoGraficosSgq('METEOROMARINHA')"
        });
      }
      if (trisVaziosAv.length || trisVaziosMm.length) {
        const parts = [];
        if (trisVaziosAv.length) parts.push(`Avisos: ${trisVaziosAv.join(', ')}`);
        if (trisVaziosMm.length) parts.push(`Meteoromarinha: ${trisVaziosMm.join(', ')}`);
        alertasBrutos.push({
          sigKey: `cmd_lacunas|${fYear}|${trisVaziosAv.join(',')}|${trisVaziosMm.join(',')}`,
          nivel: 'atencao',
          titulo: `Lacunas trimestrais sem rodadas no Ciclo SGQ ${fYear}`,
          detalhe: `${parts.join(' • ')}. Anexe os arquivos ou preencha os valores históricos manuais em Gráficos SGQ.`,
          acaoLabel: '📂 Arquivos',
          acaoJs: "trocarSubAbaSecao('arquivos')"
        });
      }
      if (areasAvCrit.length || areasMmCrit.length || (paramRank.length && (paramRank[0].pct ?? 100) < metaMm24)) {
        const desc = [];
        if (areasAvCrit.length) desc.push(`Avisos < ${metaAv}%: ${areasAvCrit.slice(0, 3).map(a => `${a.area} (${a.pct.toFixed(1)}%)`).join(', ')}`);
        if (areasMmCrit.length) desc.push(`Meteoro < ${metaMm24}%: ${areasMmCrit.slice(0, 3).map(a => `${a.area} (${a.pct.toFixed(1)}%)`).join(', ')}`);
        if (paramRank.length && (paramRank[0].pct ?? 100) < metaMm24) desc.push(`Principal ofensor: ${paramRank[0].label} (${paramRank[0].pct.toFixed(1)}%)`);
        alertasBrutos.push({
          sigKey: `cmd_areas|${fYear}|${areasAvCrit.map(a => a.area).join(',')}|${areasMmCrit.map(a => a.area).join(',')}|${paramRank[0]?.key || ''}`,
          nivel: 'atencao',
          titulo: `Pontos de atenção operacional identificados (${areasAvCrit.length + areasMmCrit.length} área(s) abaixo da meta)`,
          detalhe: desc.join(' • '),
          acaoLabel: '📊 Analisar',
          acaoJs: "trocarSubAbaSecao('graficos')"
        });
      }
      if (cnpaPend > 0) {
        alertasBrutos.push({
          sigKey: `cmd_cnpa|${cnpaPend}`,
          nivel: 'atencao',
          titulo: `${cnpaPend} fenômeno(s) CNPA aguardando verificação`,
          detalhe: `Total no acervo: ${cnpaItems.length} alerta(s). Verifique contra METAR SBRJ / boias SiMCosta.`,
          acaoLabel: '🚨 Abrir CNPA',
          acaoJs: "trocarSubAbaSecao('cnpa')"
        });
      }
      if (bpmeVenc48.length || bpmeAguard.length) {
        const d = [];
        if (bpmeVenc48.length) d.push(`Vencendo/vencida (≤48h): ${bpmeVenc48.map(b => b.sol).join(', ')}`);
        if (bpmeAguard.length) d.push(`Aguardando início: ${bpmeAguard.map(b => b.sol).join(', ')}`);
        alertasBrutos.push({
          sigKey: `cmd_bpme|${bpmeVenc48.map(b => b.sol).join(',')}|${bpmeAguard.map(b => b.sol).join(',')}`,
          nivel: bpmeVenc48.length ? 'atencao' : 'info',
          titulo: `Monitoramento de BPMEs (${bpmeVenc48.length} próxima(s) do vencimento • ${bpmeAguard.length} aguardando)`,
          detalhe: d.join(' • '),
          acaoLabel: '↩️ Área Comum',
          acaoJs: 'minimizarAreaSecao()'
        });
      }
      const valOps = typeof coletarAlertasValidadeSistema === 'function' ? coletarAlertasValidadeSistema() : [];
      const escSemPrev = valOps.filter(v => v.tipo === 'escala');
      if (escSemPrev.length) {
        alertasBrutos.push({
          sigKey: `cmd_escala|${escSemPrev.map(x => x.msg).join('|')}`,
          nivel: 'atencao',
          titulo: `Atenção na cobertura de Escala / Previsores (${escSemPrev.length} aviso(s))`,
          detalhe: escSemPrev.map(x => x.msg).join(' • '),
          acaoLabel: '↩️ Ver Escalas',
          acaoJs: "minimizarAreaSecao();trocarAbaPrincipal('passagem');trocarSubAbaPassagem('escalas')"
        });
      }
      if (tasks.length > 0) {
        alertasBrutos.push({
          sigKey: `cmd_tasks|${tasks.length}`,
          nivel: 'info',
          titulo: `${tasks.length} tarefa(s) / rotina(s) registrada(s) na Seção`,
          detalhe: tasks.slice(0, 3).map(t => t.title).join(' • '),
          acaoLabel: '🧰 Ver Tarefas',
          acaoJs: "trocarSubAbaSecao('tarefas')"
        });
      }

      const verifiedMap = obterMapaAlertasVerificadosV50();
      const alertas = [];
      const alertasVerificados = [];
      alertasBrutos.forEach(a => {
        const ver = verifiedMap[a.sigKey];
        if (ver) alertasVerificados.push({ ...a, verificadoMeta: ver });
        else alertas.push(a);
      });

      const ordNivel = { critico: 0, atencao: 1, info: 2, ok: 3 };
      alertas.sort((a, b) => (ordNivel[a.nivel] ?? 9) - (ordNivel[b.nivel] ?? 9));
      alertasVerificados.sort((a, b) => (ordNivel[a.nivel] ?? 9) - (ordNivel[b.nivel] ?? 9));

      return {
        fYear, ciclos,
        metas: { feidRef: feidCmd.feidRef, av: metaAv, mm24: metaMm24, mm48: metaMm48 },
        av: { c: avC, a: avA, i: avI, n: avN, ok: avOk, aval: avAval, tae: rAvCmd.taePct ?? pct1(avC, avAval), score: rAvCmd.scorePct ?? pct1(avC + avA * 0.7, avAval), proj: avProj, trend: avTrend, tris: avTris },
        mm24: { st: s24, okFeid: c24Base.num, avalFeid: c24Base.denom, proj: mm24Proj, trend: mm24Trend, tris: mm24Tris },
        mm48: { st: s48, okFeid: c48Base.num, avalFeid: c48Base.denom, proj: mm48Proj, trend: mm48Trend, tris: mm48Tris },
        cnpa: { total: cnpaItems.length, fens: cnpaFens.length, pend: cnpaPend, conf: cnpaConf, aval: cnpaAval, taxa: cnpaTaxa },
        audit: { total: auditList.length, rev: auditRev.length, pend: auditPend, pendAv: auditRevAv, pendMm: auditRevMm, revisores: revisoresUnicos },
        areasAvCrit, areasMmCrit, paramRank,
        bpme: { total: bpmes.length, aguard: bpmeAguard.length, venc48: bpmeVenc48.length },
        trace: {
          runsTotal: runs.length, runsDrive, runsWeb,
          filesTotal: files.length,
          manualKeysCount: manualKeys.length,
          manualKeys,
          updatedAt: sectionData?.updatedAt || ''
        },
        alertas,
        alertasVerificados
      };
    }

    function atualizarBadgeAlertasComando() {
      const b = document.getElementById('secCmdAlertBadge');
      if (!b) return;
      try {
        const d = coletarDadosExecutivosComando(secCmdSelectedYear);
        const qtd = d.alertas.filter(a => a.nivel === 'critico' || a.nivel === 'atencao').length;
        if (qtd > 0) {
          b.style.display = 'inline-flex';
          b.textContent = String(qtd);
          b.className = d.alertas.some(a => a.nivel === 'critico') ? 'badge badge-danger' : 'badge badge-warn';
        } else {
          b.style.display = 'none';
        }
      } catch (e) {}
    }

    function resolverTrimestreSimuladorComando(d) {
      const feidSim = typeof obterMetasFeidSMM === 'function'
        ? obterMetasFeidSMM()
        : { IAAMT: d?.metas?.av ?? 85, IAMET24: d?.metas?.mm24 ?? 95, IAMET48: d?.metas?.mm48 ?? 95 };
      const prod = secCmdSim.produto;
      let meta = feidSim.IAAMT, nomeProd = 'Avisos de Mau Tempo (IAAMT)';
      let trisArr = d.av.tris || [];
      let cicloOk = d.av.ok || 0, cicloAval = d.av.aval || 0;
      if (prod === 'METEORO_24H') {
        meta = feidSim.IAMET24; nomeProd = 'Meteoromarinha 24H (SGQ)';
        trisArr = d.mm24.tris || [];
        cicloOk = d.mm24.okFeid ?? ((d.mm24.st.c || 0) + (d.mm24.st.a || 0));
        cicloAval = d.mm24.avalFeid ?? (d.mm24.st.aval || 0);
      } else if (prod === 'METEORO_48H') {
        meta = feidSim.IAMET48; nomeProd = 'Meteoromarinha 48H (SGQ)';
        trisArr = d.mm48.tris || [];
        cicloOk = d.mm48.okFeid ?? ((d.mm48.st.c || 0) + (d.mm48.st.a || 0));
        cicloAval = d.mm48.avalFeid ?? (d.mm48.st.aval || 0);
      }

      const mode = String(secCmdSim.trimestre || 'AUTO');
      let chosenTri = null;
      if (mode !== 'CICLO' && d.fYear !== 'ALL') {
        if (mode === 'AUTO') {
          const comDados = trisArr.filter(t => (t.aval || 0) > 0);
          if (comDados.length) {
            chosenTri = comDados[comDados.length - 1];
          } else {
            const triAtual = typeof obterTrimestreSgq === 'function' ? obterTrimestreSgq(new Date().getMonth() + 1) : '1º TRI';
            chosenTri = trisArr.find(t => t.tri === triAtual) || trisArr[0] || null;
          }
        } else {
          chosenTri = trisArr.find(t => t.tri === mode) || null;
        }
      }

      if (chosenTri) {
        return {
          triKey: chosenTri.tri,
          badgeTxt: `${chosenTri.label} • ${chosenTri.meses}`,
          periodoDesc: `${chosenTri.label} (${chosenTri.meses})`,
          baseOk: chosenTri.ok || 0,
          baseAval: chosenTri.aval || 0,
          meta,
          nomeProd
        };
      }

      const cicloDesc = d.fYear === 'ALL'
        ? 'Todos os Ciclos'
        : `Ciclo Completo ${d.fYear} (Dez/${Number(d.fYear) - 1}–Nov/${d.fYear})`;
      return {
        triKey: 'CICLO',
        badgeTxt: d.fYear === 'ALL' ? 'Todos os Ciclos' : `Ciclo ${d.fYear}`,
        periodoDesc: cicloDesc,
        baseOk: cicloOk,
        baseAval: cicloAval,
        meta,
        nomeProd
      };
    }
    if (typeof globalThis !== 'undefined') globalThis.resolverTrimestreSimuladorComando = resolverTrimestreSimuladorComando;

    function montarHtmlResultadoSimuladorComando(d) {
      const qtd = Math.max(1, Math.min(5000, parseInt(secCmdSim.qtd, 10) || 1));
      const taxa = Math.max(0, Math.min(100, Number(secCmdSim.taxa) || 0));
      const ctx = resolverTrimestreSimuladorComando(d);
      const { baseOk, baseAval, meta, nomeProd, periodoDesc } = ctx;

      const novosOk = Math.round((qtd * taxa) / 100);
      const novoTotal = baseAval + qtd;
      const novoOkTotal = baseOk + novosOk;
      const pctAtual = baseAval > 0 ? (baseOk / baseAval) * 100 : null;
      const pctProj = novoTotal > 0 ? (novoOkTotal / novoTotal) * 100 : 0;
      const atinge = pctProj >= meta;
      const delta = pctAtual != null ? (pctProj - pctAtual) : null;
      return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:${atinge ? 'rgba(22,163,74,0.12)' : 'rgba(220,38,38,0.12)'};border:1.5px solid ${atinge ? '#16a34a' : '#dc2626'};border-radius:8px;padding:9px 12px;">
        <div>
          <div style="font-size:0.72rem;font-weight:700;color:var(--text-muted);">PROJEÇÃO PARA ${escapeHtml(nomeProd)} — <span style="color:var(--accent);">${escapeHtml(periodoDesc)}</span></div>
          <div style="font-size:1.25rem;font-weight:900;color:${atinge ? '#15803d' : '#b91c1c'};">
            ${pctAtual != null ? pctAtual.toFixed(1) + '%' : '—'} → ${pctProj.toFixed(1)}%
            ${delta != null ? `<span style="font-size:0.78rem;margin-left:6px;">(${delta >= 0 ? '+' : ''}${delta.toFixed(1)} p.p.)</span>` : ''}
          </div>
          <div style="font-size:0.72rem;color:var(--text);">Base atual no período: <b>${baseOk}/${baseAval}</b> • Com +${qtd} avaliação(ões) a ${taxa.toFixed(0)}% de acerto (${novosOk} C/A), acumulado irá para <b>${novoOkTotal}/${novoTotal}</b>.</div>
        </div>
        <span class="badge ${atinge ? 'badge-success' : 'badge-danger'}" style="font-size:0.78rem;padding:5px 10px;">${atinge ? `✅ ATINGE META ≥ ${meta}%` : `⚠️ ABAIXO DA META (${meta}%)`}</span>
      </div>`;
    }

    function atualizarSimuladorComando(campo, valor) {
      if (campo === 'produto') secCmdSim.produto = valor;
      else if (campo === 'trimestre') secCmdSim.trimestre = valor || 'AUTO';
      else if (campo === 'qtd') secCmdSim.qtd = Math.max(1, Math.min(5000, parseInt(valor, 10) || 1));
      else if (campo === 'taxa') secCmdSim.taxa = Math.max(0, Math.min(100, Number(valor) || 0));
      const d = coletarDadosExecutivosComando(secCmdSelectedYear);
      const badgeEl = document.getElementById('secCmdSimTriBadge');
      if (badgeEl) badgeEl.textContent = resolverTrimestreSimuladorComando(d).badgeTxt;
      const el = document.getElementById('secCmdSimResult');
      if (el) el.innerHTML = montarHtmlResultadoSimuladorComando(d);
    }

    function renderizarPainelComando() {
      const cont = document.getElementById('secComandoContainer');
      const tabsEl = document.getElementById('secCmdYearTabs');
      if (!cont) return;
      aplicarBrasaoOficialCH122();

      const ciclos = listarCiclosDisponiveisComando();
      const anoAtual = String(new Date().getFullYear());
      if (secCmdSelectedYear === null || (secCmdSelectedYear !== 'ALL' && !ciclos.includes(secCmdSelectedYear))) {
        secCmdSelectedYear = ciclos.includes(anoAtual) ? anoAtual : ciclos[ciclos.length - 1];
      }
      const d = coletarDadosExecutivosComando(secCmdSelectedYear);
      atualizarBadgeAlertasComando();

      if (tabsEl) {
        const info = d.fYear === 'ALL'
          ? 'Consolidado de todos os ciclos SGQ disponíveis'
          : `Visão executiva do Ciclo SGQ ${d.fYear} (Dez/${Number(d.fYear) - 1} a Nov/${d.fYear})`;
        tabsEl.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;flex:1 1 auto;">`
          + `<span style="font-size:0.72rem;font-weight:800;color:var(--text-muted);margin-right:2px;">📅 CICLO SGQ:</span>`
          + ciclos.map(c => `<button type="button" class="files-year-btn ${d.fYear === c ? 'active' : ''}" onclick="selecionarAnoPainelComando('${c}')">📅 ${escapeHtml(c)}</button>`).join('')
          + `<button type="button" class="files-year-btn ${d.fYear === 'ALL' ? 'active' : ''}" onclick="selecionarAnoPainelComando('ALL')">Todos os anos</button>`
          + `</div><span class="badge badge-info" style="font-size:0.72rem;">${escapeHtml(info)}</span>`;
      }

      const mkBar = (pct, meta, status) => {
        const cor = status === 'ok' ? '#16a34a' : (status === 'atencao' ? '#d97706' : (status === 'bad' ? '#dc2626' : '#64748b'));
        const w = pct != null ? Math.max(2, Math.min(100, pct)) : 0;
        return `<div class="cmd-kpi-bar" title="Meta: ${meta}%"><div class="cmd-kpi-bar-fill" style="width:${w}%;background:${cor};"></div><div class="cmd-kpi-meta-mark" style="left:${meta}%;"></div></div>`;
      };
      const clsCard = st => st === 'ok' ? 'is-ok' : (st === 'atencao' ? 'is-warn' : (st === 'bad' ? 'is-bad' : 'is-info'));
      const badgeSt = (st, meta) => st === 'ok' ? `<span class="badge badge-success">Meta ≥ ${meta}% OK</span>` : (st === 'atencao' ? `<span class="badge badge-warn">Margem curta</span>` : (st === 'bad' ? `<span class="badge badge-danger">Abaixo de ${meta}%</span>` : `<span class="badge badge-muted">Sem dados</span>`));

      const mAv = d.metas?.av ?? 85;
      const mMm24 = d.metas?.mm24 ?? 95;
      const mMm48 = d.metas?.mm48 ?? 95;
      const kpiHtml = `<div class="cmd-kpi-grid">
        <div class="cmd-kpi-card ${clsCard(d.av.proj.status)}">
          <div class="cmd-kpi-top"><span class="cmd-kpi-label">⚠️ Avisos (IAAMT)</span>${badgeSt(d.av.proj.status, mAv)}</div>
          <div class="cmd-kpi-val">${d.av.proj.pct != null ? d.av.proj.pct.toFixed(1) + '%' : '—'}</div>
          ${mkBar(d.av.proj.pct, mAv, d.av.proj.status)}
          <div style="font-size:0.71rem;color:var(--text-muted);">${d.av.ok}/${d.av.aval} avaliados (C:${d.av.c} A:${d.av.a} I:${d.av.i}) • ${escapeHtml(d.av.trend.label)}</div>
          <div class="cmd-kpi-pred"><strong>Projeção:</strong> ${escapeHtml(d.av.proj.texto)}</div>
        </div>
        <div class="cmd-kpi-card ${clsCard(d.mm24.proj.status)}">
          <div class="cmd-kpi-top"><span class="cmd-kpi-label">🌊 Meteoromarinha 24H</span>${badgeSt(d.mm24.proj.status, mMm24)}</div>
          <div class="cmd-kpi-val">${d.mm24.proj.pct != null ? d.mm24.proj.pct.toFixed(1) + '%' : '—'}</div>
          ${mkBar(d.mm24.proj.pct, mMm24, d.mm24.proj.status)}
          <div style="font-size:0.71rem;color:var(--text-muted);">${d.mm24.st.c + d.mm24.st.a}/${d.mm24.st.aval} obs. válidas • ${escapeHtml(d.mm24.trend.label)}</div>
          <div class="cmd-kpi-pred"><strong>Projeção:</strong> ${escapeHtml(d.mm24.proj.texto)}</div>
        </div>
        <div class="cmd-kpi-card ${clsCard(d.mm48.proj.status)}">
          <div class="cmd-kpi-top"><span class="cmd-kpi-label">🌊 Meteoromarinha 48H</span>${badgeSt(d.mm48.proj.status, mMm48)}</div>
          <div class="cmd-kpi-val">${d.mm48.proj.pct != null ? d.mm48.proj.pct.toFixed(1) + '%' : '—'}</div>
          ${mkBar(d.mm48.proj.pct, mMm48, d.mm48.proj.status)}
          <div style="font-size:0.71rem;color:var(--text-muted);">${d.mm48.st.c + d.mm48.st.a}/${d.mm48.st.aval} obs. válidas • ${escapeHtml(d.mm48.trend.label)}</div>
          <div class="cmd-kpi-pred"><strong>Projeção:</strong> ${escapeHtml(d.mm48.proj.texto)}</div>
        </div>
        <div class="cmd-kpi-card ${d.audit.pend > 0 ? 'is-warn' : 'is-ok'}">
          <div class="cmd-kpi-top"><span class="cmd-kpi-label">🚨 CNPA &amp; Auditoria</span><span class="badge ${d.audit.pend > 0 ? 'badge-danger' : 'badge-success'}">${d.audit.pend > 0 ? d.audit.pend + ' p/ revisar' : 'Em dia'}</span></div>
          <div class="cmd-kpi-val">${d.audit.total ? Math.round((d.audit.rev / d.audit.total) * 100) + '%' : '100%'}</div>
          ${mkBar(d.audit.total ? (d.audit.rev / d.audit.total) * 100 : 100, 100, d.audit.pend > 0 ? 'atencao' : 'ok')}
          <div style="font-size:0.71rem;color:var(--text-muted);">Auditoria revisada: <b>${d.audit.rev}/${d.audit.total}</b> • CNPA acervo: <b>${d.cnpa.total}</b> (${d.cnpa.pend} pend.)</div>
          <div class="cmd-kpi-pred"><strong>Atenção:</strong> ${d.cnpa.taxa != null ? `Acerto CNPA atual: ${d.cnpa.taxa.toFixed(1)}%.` : 'Sem fenômenos CNPA comparados no momento.'} ${d.bpme.aguard} BPME(s) aguardando início.</div>
        </div>
      </div>`;

      const iconNivel = { critico: '🔴', atencao: '🟡', info: '🔵', ok: '🟢' };
      const escSigAttr = s => escapeHtml(String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
      const verCount = (d.alertasVerificados || []).length;
      const verHtml = (secCmdShowVerifiedAlerts && verCount > 0)
        ? `<div class="cmd-alert-verified-wrap" style="margin-top:8px;padding-top:8px;border-top:1px dashed rgba(148,163,184,0.22);display:flex;flex-direction:column;gap:5px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:0.72rem;color:var(--text-muted);">
              <span>✅ Verificados nesta sessão/nuvem (${verCount})</span>
              <button type="button" class="btn btn-xs btn-ghost" onclick="restaurarTodosAlertasComandoV50()">↺ Restaurar todos</button>
            </div>
            ${d.alertasVerificados.map(a => `<div class="cmd-alert-item is-verified" style="opacity:0.78;">
              <div style="min-width:0;flex:1 1 300px;">
                <strong>✓ ${escapeHtml(a.titulo)}</strong>
                <div style="font-size:0.70rem;color:var(--text-muted);margin-top:2px;">${escapeHtml(a.detalhe)}</div>
              </div>
              <button type="button" class="btn btn-xs btn-ghost" onclick="restaurarAlertaComandoV50('${escSigAttr(a.sigKey)}')">↺ Restaurar</button>
            </div>`).join('')}
          </div>`
        : '';
      const alertasHtml = `<div class="cmd-card">
        <div class="cmd-card-head">
          <h5>🔔 Central de Alertas Automatizados &amp; Ações Pendentes</h5>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="badge ${d.alertas.length ? 'badge-info' : 'badge-success'}">${d.alertas.length} pendente(s)</span>
            ${verCount > 0 ? `<button type="button" class="btn btn-xs btn-ghost" onclick="alternarVerAlertasVerificadosV50()">👁️ Verificados (${verCount})</button>` : ''}
          </div>
        </div>
        <div class="cmd-alert-list">
          ${d.alertas.length
            ? d.alertas.map(a => `<div class="cmd-alert-item is-${a.nivel}">
              <div style="min-width:0;flex:1 1 320px;">
                <strong>${iconNivel[a.nivel] || '•'} ${escapeHtml(a.titulo)}</strong>
                <div style="font-size:0.72rem;color:var(--text-muted);margin-top:2px;">${escapeHtml(a.detalhe)}</div>
              </div>
              <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                <button type="button" class="btn btn-xs btn-primary" onclick="marcarAlertaComandoVerificadoV50('${escSigAttr(a.sigKey)}', true); ${escapeHtml(a.acaoJs)}">${escapeHtml(a.acaoLabel)}</button>
                <button type="button" class="btn btn-xs btn-ghost" title="Marcar alerta como verificado e remover da lista" onclick="marcarAlertaComandoVerificadoV50('${escSigAttr(a.sigKey)}')">✓ Verificado</button>
              </div>
            </div>`).join('')
            : `<div class="cmd-alert-item is-ok"><div><strong>🟢 Todos os alertas deste ciclo foram verificados!</strong><div style="font-size:0.72rem;color:var(--text-muted);margin-top:2px;">Qualquer nova pendência ou alteração de índice volta a aparecer automaticamente aqui.</div></div></div>`}
        </div>
        ${verHtml}
      </div>`;

      const critAll = [...d.areasAvCrit, ...d.areasMmCrit];
      const riskTableHtml = critAll.length
        ? `<table class="cmd-risk-table">
            <thead><tr><th>Área METAREA V</th><th>Produto</th><th>Aval.</th><th>Erros</th><th>Índice</th><th>Meta</th></tr></thead>
            <tbody>${critAll.slice(0, 10).map(x => `<tr>
              <td>${escapeHtml(x.area)}</td>
              <td><span class="badge ${x.prod === 'AVISOS' ? 'badge-warn' : 'badge-info'}">${x.prod === 'AVISOS' ? 'Avisos' : 'Meteoro'}</span></td>
              <td>${x.aval}</td>
              <td style="color:#dc2626;font-weight:700;">${x.err}</td>
              <td style="color:#b91c1c;font-weight:800;">${x.pct.toFixed(1)}%</td>
              <td>≥ ${x.meta}%</td>
            </tr>`).join('')}</tbody>
          </table>`
        : `<div class="empty-state" style="padding:12px;">Nenhuma área abaixo da meta neste ciclo.</div>`;

      const paramHtml = d.paramRank.length
        ? `<table class="cmd-risk-table" style="margin-top:6px;">
            <thead><tr><th>Parâmetro (Meteoromarinha)</th><th>Aval.</th><th>Incorretos</th><th>SGQ (C+A)</th></tr></thead>
            <tbody>${d.paramRank.map(p => `<tr>
              <td>${escapeHtml(p.label)}</td>
              <td>${p.aval}</td>
              <td>${p.err}</td>
              <td style="font-weight:800;color:${(p.pct ?? 0) >= mMm24 ? '#15803d' : '#b91c1c'};">${p.pct != null ? p.pct.toFixed(1) + '%' : '—'}</td>
            </tr>`).join('')}</tbody>
          </table>`
        : `<div class="empty-state" style="padding:10px;">Sem dados de parâmetros de Meteoromarinha neste ciclo.</div>`;

      const middleHtml = `<div class="cmd-grid-2">
        <div class="cmd-card">
          <div class="cmd-card-head">
            <h5>🎯 Radar de Risco — Áreas Abaixo da Meta &amp; Parâmetros Ofensores</h5>
            <span class="badge badge-muted">${critAll.length} alerta(s) de área</span>
          </div>
          ${riskTableHtml}
          ${paramHtml}
        </div>
        <div class="cmd-card">
          <div class="cmd-card-head">
            <h5>🧮 Simulador Preditivo — Cenário de Fechamento</h5>
            <span id="secCmdSimTriBadge" class="badge badge-info">${escapeHtml(resolverTrimestreSimuladorComando(d).badgeTxt)}</span>
          </div>
          <div class="cmd-sim-box">
            <div style="font-size:0.73rem;color:var(--text-muted);">Simule o impacto de novas avaliações no índice oficial antes do encerramento do trimestre ou ciclo:</div>
            <div class="cmd-sim-controls">
              <label>Produto
                <select class="inline-input" onchange="atualizarSimuladorComando('produto', this.value)">
                  <option value="AVISOS" ${secCmdSim.produto === 'AVISOS' ? 'selected' : ''}>⚠️ Avisos (IAAMT ≥ ${mAv}%)</option>
                  <option value="METEORO_24H" ${secCmdSim.produto === 'METEORO_24H' ? 'selected' : ''}>🌊 Meteoro 24H (≥ ${mMm24}%)</option>
                  <option value="METEORO_48H" ${secCmdSim.produto === 'METEORO_48H' ? 'selected' : ''}>🌊 Meteoro 48H (≥ ${mMm48}%)</option>
                </select>
              </label>
              <label>Trimestre / Período
                <select id="secCmdSimTriSel" class="inline-input" onchange="atualizarSimuladorComando('trimestre', this.value)">
                  <option value="AUTO" ${secCmdSim.trimestre === 'AUTO' ? 'selected' : ''}>🎯 Trimestre atual c/ dados (Auto)</option>
                  <option value="1º TRI" ${secCmdSim.trimestre === '1º TRI' ? 'selected' : ''}>1º TRI (DEZ–FEV)</option>
                  <option value="2º TRI" ${secCmdSim.trimestre === '2º TRI' ? 'selected' : ''}>2º TRI (MAR–MAI)</option>
                  <option value="3º TRI" ${secCmdSim.trimestre === '3º TRI' ? 'selected' : ''}>3º TRI (JUN–AGO)</option>
                  <option value="4º TRI" ${secCmdSim.trimestre === '4º TRI' ? 'selected' : ''}>4º TRI (SET–NOV)</option>
                  <option value="CICLO" ${secCmdSim.trimestre === 'CICLO' ? 'selected' : ''}>📅 Ciclo Completo</option>
                </select>
              </label>
              <label>Novas avaliações (+qtd)
                <input class="inline-input mono" type="number" min="1" max="5000" value="${secCmdSim.qtd}" oninput="atualizarSimuladorComando('qtd', this.value)" />
              </label>
              <label>Acerto esperado (%)
                <input class="inline-input mono" type="number" min="0" max="100" step="1" value="${secCmdSim.taxa}" oninput="atualizarSimuladorComando('taxa', this.value)" />
              </label>
            </div>
            <div id="secCmdSimResult">${montarHtmlResultadoSimuladorComando(d)}</div>
          </div>
        </div>
      </div>`;

      const opsStripHtml = (typeof montarHtmlOpsStripComando === 'function') ? montarHtmlOpsStripComando() : '';
      const updStr = d.trace.updatedAt ? new Date(d.trace.updatedAt).toLocaleString('pt-BR') : '—';
      const traceHtml = `<div class="cmd-card">
        <div class="cmd-card-head">
          <h5>🛡️ Trilha de Rastreabilidade &amp; Integridade da Base</h5>
          <span class="badge badge-success">🗄️ 100% Interno (Supabase em Tempo Real)</span>
        </div>
        <div class="cmd-trace-strip">
          <div class="cmd-trace-item">Rodadas consolidadas<strong>${d.trace.runsTotal} (${d.trace.runsDrive} Históricas • ${d.trace.runsWeb} Web)</strong></div>
          <div class="cmd-trace-item">Anexos padronizados<strong>${d.trace.filesTotal} arquivo(s)</strong></div>
          <div class="cmd-trace-item">Auditoria revisada<strong>${d.audit.rev} / ${d.audit.total}</strong></div>
          <div class="cmd-trace-item">Revisores identificados<strong>${d.audit.revisores.length ? escapeHtml(d.audit.revisores.slice(0, 3).join(', ')) : 'Nenhum ainda'}</strong></div>
          <div class="cmd-trace-item">Ajustes manuais SGQ<strong>${d.trace.manualKeysCount} trimestre(s)</strong></div>
          <div class="cmd-trace-item">Última sincronização<strong>${escapeHtml(updStr)}</strong></div>
        </div>
      </div>`;

      const execChart1 = renderSvgGroupedBarChart({
        title: `Panorama Executivo dos Indicadores SGQ — Ciclo ${d.fYear === 'ALL' ? 'Geral' : d.fYear}`,
        subtitle: 'Avisos (IAAMT) & Meteoromarinha 24H/48H (%)',
        categories: ['IAAMT (Avisos)', 'IAMET 24H', 'IAMET 48H'],
        series: [
          {
            name: 'Índice Atual (%)',
            color: '#0284c7',
            values: [
              d.av.proj.pct != null ? Number(d.av.proj.pct.toFixed(1)) : 0,
              d.mm24.proj.pct != null ? Number(d.mm24.proj.pct.toFixed(1)) : 0,
              d.mm48.proj.pct != null ? Number(d.mm48.proj.pct.toFixed(1)) : 0
            ]
          },
          {
            name: 'Meta FEID (%)',
            color: '#10b981',
            values: [mAv, mMm24, mMm48]
          }
        ],
        maxVal: 100,
        isPercent: true,
        height: 248
      });
      const totCor = (d.av.c || 0) + (d.mm24.st.c || 0) + (d.mm48.st.c || 0);
      const totAce = (d.av.a || 0) + (d.mm24.st.a || 0) + (d.mm48.st.a || 0);
      const totInc = (d.av.i || 0) + (d.mm24.st.i || 0) + (d.mm48.st.i || 0);
      const execChart2 = renderSvgPieChart({
        title: `Distribuição Geral de Vereditos (${d.fYear === 'ALL' ? 'Geral' : 'Ciclo ' + d.fYear})`,
        slices: [
          { name: 'Correto', value: totCor, color: '#16a34a' },
          { name: 'Aceitável', value: totAce, color: '#f59e0b' },
          { name: 'Incorreto', value: totInc, color: '#dc2626' }
        ],
        height: 220
      });
      const execChartsHtml = `<div class="sgq-charts-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px;">${execChart1}${execChart2}</div>`;

      cont.innerHTML = kpiHtml + opsStripHtml + execChartsHtml + alertasHtml + middleHtml + traceHtml;
      if (typeof hidratarGraficosApexSgqV53 === 'function') hidratarGraficosApexSgqV53(cont);
    }

    function montarHtmlRelatorioComando(d, incluirBotaoPrint = false) {
      const dataGer = new Date().toLocaleString('pt-BR');
      const corSt = st => st === 'ok' ? '#15803d' : (st === 'atencao' ? '#b45309' : (st === 'bad' ? '#b91c1c' : '#475569'));
      const bgSt = st => st === 'ok' ? '#dcfce7' : (st === 'atencao' ? '#fef3c7' : (st === 'bad' ? '#fee2e2' : '#f1f5f9'));
      const mAvR = d.metas?.av ?? 85;
      const mMm24R = d.metas?.mm24 ?? 95;
      const mMm48R = d.metas?.mm48 ?? 95;
      const linhasKpi = [
        ['Avisos de Mau Tempo (IAAMT)', `≥ ${mAvR}%`, d.av.proj, `${d.av.ok}/${d.av.aval} (C:${d.av.c} A:${d.av.a} I:${d.av.i})`],
        ['Meteoromarinha 24H (SGQ)', `≥ ${mMm24R}%`, d.mm24.proj, `${d.mm24.st.c + d.mm24.st.a}/${d.mm24.st.aval} obs. válidas`],
        ['Meteoromarinha 48H (SGQ)', `≥ ${mMm48R}%`, d.mm48.proj, `${d.mm48.st.c + d.mm48.st.a}/${d.mm48.st.aval} obs. válidas`]
      ].map(([nome, meta, proj, det]) => `<tr>
        <td style="border:1px solid #cbd5e1;padding:6px 8px;font-weight:bold;">${escapeHtml(nome)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${meta}</td>
        <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;font-weight:bold;background:${bgSt(proj.status)};color:${corSt(proj.status)};">${proj.pct != null ? proj.pct.toFixed(1) + '%' : '—'}</td>
        <td style="border:1px solid #cbd5e1;padding:6px 8px;text-align:center;">${escapeHtml(det)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px 8px;">${escapeHtml(proj.texto)}</td>
      </tr>`).join('');
      const critAll = [...d.areasAvCrit, ...d.areasMmCrit];
      const critRows = critAll.length
        ? critAll.map(x => `<tr><td style="border:1px solid #cbd5e1;padding:5px 7px;font-weight:bold;">${escapeHtml(x.area)}</td><td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;">${x.prod === 'AVISOS' ? 'Avisos' : 'Meteoromarinha'}</td><td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;">${x.aval}</td><td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;color:#b91c1c;font-weight:bold;">${x.pct.toFixed(1)}%</td><td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;">≥ ${x.meta}%</td></tr>`).join('')
        : `<tr><td colspan="5" style="border:1px solid #cbd5e1;padding:6px;text-align:center;color:#15803d;">Nenhuma área abaixo da meta neste ciclo.</td></tr>`;
      const alertRows = d.alertas.map(a => `<li style="margin-bottom:4px;"><strong>${escapeHtml(a.titulo)}:</strong> ${escapeHtml(a.detalhe)}</li>`).join('');
      const crestImg = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" alt="Brasão CH-12.2" style="width:62px;height:62px;border-radius:50%;object-fit:cover;border:2px solid #d4af37;" />` : '';

      return `<div style="max-width:900px;margin:0 auto;font-family:Calibri,Arial,sans-serif;color:#0f172a;background:#ffffff;padding:20px 24px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:3px solid #1b365d;padding-bottom:10px;margin-bottom:14px;">
          <div style="display:flex;align-items:center;gap:12px;">
            ${crestImg}
            <div>
              <div style="font-size:11px;font-weight:bold;color:#1b365d;letter-spacing:0.05em;">MARINHA DO BRASIL • CENTRO DE HIDROGRAFIA DA MARINHA (CHM)</div>
              <h1 style="margin:2px 0;font-size:18px;color:#0a192f;">Relatório Executivo — Seção CH-12.2 (Ciclo SGQ ${escapeHtml(d.fYear)})</h1>
              <div style="font-size:11px;color:#475569;">Emitido em ${escapeHtml(dataGer)} • Fonte: base sincronizada em tempo real (SMM/CHM)</div>
            </div>
          </div>
          ${incluirBotaoPrint ? `<button class="no-print" onclick="window.print()" style="background:#1b365d;color:#fff;border:none;border-radius:6px;padding:8px 14px;font-weight:bold;cursor:pointer;">🖨️ Imprimir / Salvar PDF</button>` : ''}
        </div>
        <h2 style="font-size:13.5px;color:#1b365d;margin:12px 0 6px;">1. Semáforo de Metas &amp; Projeção Preditiva</h2>
        <table style="width:100%;border-collapse:collapse;font-size:11.5px;">
          <thead><tr style="background:#1b365d;color:#ffffff;"><th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:left;">Indicador</th><th style="border:1px solid #cbd5e1;padding:6px 8px;">Meta</th><th style="border:1px solid #cbd5e1;padding:6px 8px;">Atual</th><th style="border:1px solid #cbd5e1;padding:6px 8px;">Base</th><th style="border:1px solid #cbd5e1;padding:6px 8px;text-align:left;">Análise Preditiva</th></tr></thead>
          <tbody>${linhasKpi}</tbody>
        </table>
        <h2 style="font-size:13.5px;color:#1b365d;margin:14px 0 6px;">2. Áreas METAREA V Abaixo da Meta</h2>
        <table style="width:100%;border-collapse:collapse;font-size:11.5px;">
          <thead><tr style="background:#1b365d;color:#ffffff;"><th style="border:1px solid #cbd5e1;padding:5px 7px;text-align:left;">Área</th><th style="border:1px solid #cbd5e1;padding:5px 7px;">Produto</th><th style="border:1px solid #cbd5e1;padding:5px 7px;">Aval.</th><th style="border:1px solid #cbd5e1;padding:5px 7px;">Índice</th><th style="border:1px solid #cbd5e1;padding:5px 7px;">Meta</th></tr></thead>
          <tbody>${critRows}</tbody>
        </table>
        <h2 style="font-size:13.5px;color:#1b365d;margin:14px 0 6px;">3. Alertas Automatizados &amp; Pendências</h2>
        <ul style="font-size:11.5px;line-height:1.45;padding-left:18px;margin:0;">${alertRows}</ul>
        <h2 style="font-size:13.5px;color:#1b365d;margin:14px 0 6px;">4. Rastreabilidade da Base</h2>
        <p style="font-size:11px;color:#334155;margin:0;">Rodadas: <b>${d.trace.runsTotal}</b> (${d.trace.runsDrive} Drive / ${d.trace.runsWeb} Web) • Anexos padronizados: <b>${d.trace.filesTotal}</b> • Auditoria revisada: <b>${d.audit.rev}/${d.audit.total}</b> • Alertas CNPA: <b>${d.cnpa.total}</b> (${d.cnpa.pend} fenômeno(s) pendente(s)) • Ajustes manuais SGQ: <b>${d.trace.manualKeysCount}</b> trimestre(s).</p>
      </div>`;
    }

    async function copiarBriefingComandoWord() {
      const d = coletarDadosExecutivosComando(secCmdSelectedYear);
      const html = `<html><head><meta charset="utf-8"></head><body>${montarHtmlRelatorioComando(d, false)}</body></html>`;
      const mAvP = d.metas?.av ?? 85;
      const mMm24P = d.metas?.mm24 ?? 95;
      const mMm48P = d.metas?.mm48 ?? 95;
      const plain = [
        `MARINHA DO BRASIL / CHM — BRIEFING EXECUTIVO SEÇÃO CH-12.2 (CICLO SGQ ${d.fYear})`,
        `Gerado em: ${new Date().toLocaleString('pt-BR')}`,
        ``,
        `1. METAS & PROJEÇÃO (${d.metas?.feidRef || 'FEID 12-01/2024'}):`,
        `- Avisos (IAAMT, meta >= ${mAvP}%): ${d.av.proj.pct != null ? d.av.proj.pct.toFixed(1) + '%' : '—'} | ${d.av.proj.texto}`,
        `- Meteoromarinha 24H (meta >= ${mMm24P}%): ${d.mm24.proj.pct != null ? d.mm24.proj.pct.toFixed(1) + '%' : '—'} | ${d.mm24.proj.texto}`,
        `- Meteoromarinha 48H (meta >= ${mMm48P}%): ${d.mm48.proj.pct != null ? d.mm48.proj.pct.toFixed(1) + '%' : '—'} | ${d.mm48.proj.texto}`,
        ``,
        `2. PENDÊNCIAS & ALERTAS:`,
        ...d.alertas.map(a => `- ${a.titulo}: ${a.detalhe}`),
        ``,
        `3. RASTREABILIDADE: ${d.trace.runsTotal} rodadas • ${d.trace.filesTotal} anexos • Auditoria ${d.audit.rev}/${d.audit.total} • CNPA ${d.cnpa.total} (${d.cnpa.pend} pend.)`
      ].join('\n');
      try {
        if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
          await navigator.clipboard.write([
            new ClipboardItem({
              'text/html': new Blob([html], { type: 'text/html' }),
              'text/plain': new Blob([plain], { type: 'text/plain' })
            })
          ]);
          mostrarToast('📋 Briefing executivo copiado! Cole (Ctrl+V) direto no Word ou E-mail.');
          return;
        }
      } catch (e) {}
      try {
        await navigator.clipboard.writeText(plain);
        mostrarToast('📋 Briefing executivo copiado em texto!');
      } catch (e2) {
        mostrarToast('⚠️ Não foi possível copiar automaticamente — use "Relatório Executivo A4 (.HTML)".');
      }
    }

    function exportarRelatorioExecutivoComandoHTML() {
      const d = coletarDadosExecutivosComando(secCmdSelectedYear);
      const body = montarHtmlRelatorioComando(d, true);
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório Executivo CH-12.2 — Ciclo ${escapeHtml(d.fYear)}</title><style>@page{size:A4 portrait;margin:12mm;}body{margin:0;background:#f1f5f9;}@media print{body{background:#fff;}.no-print{display:none!important;}}</style></head><body>${body}</body></html>`;
      baixarArquivo(`RELATORIO_EXECUTIVO_COMANDO_CH122_${d.fYear}_${formatDateISO(new Date())}.html`, html, 'text/html;charset=utf-8');
      mostrarToast('📄 Relatório Executivo A4 (.HTML) baixado!');
    }

    function exportarResumoExecutivoComandoXLS() {
      const d = coletarDadosExecutivosComando(secCmdSelectedYear);
      const body = montarHtmlRelatorioComando(d, false);
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Consolidado Executivo CH-12.2</title></head><body>${body}</body></html>`;
      baixarArquivo(`CONSOLIDADO_EXECUTIVO_CH122_${d.fYear}_${formatDateISO(new Date())}.xls`, html, 'application/vnd.ms-excel;charset=utf-8');
      mostrarToast('📊 Consolidado Executivo (.XLS) baixado!');
    }

    /* =========================================================================
       22. PACOTE V28: MURAL, VALIDADE, ESCALAS, APROVAÇÕES, PRODUTIVIDADE,
           LIÇÕES APRENDIDAS, HISTÓRICO DE REGRAS & SNAPSHOTS EM NUVEM
       ========================================================================= */
    let currentMuralFilter = 'todos';
    let secCmdInnerTab = 'executivo';
    let secTarefasInnerTab = 'geral';
    let cloudSnapshotsCache = [];
    let cloudSnapshotsLoaded = false;

    function obterAutorPadraoUsuario() {
      try {
        const p = (typeof obterPerfilChat === 'function') ? obterPerfilChat() : null;
        if (p?.name && p.name.trim()) return p.name.trim();
      } catch (e) {}
      try {
        const rev = localStorage.getItem('smm_last_audit_reviewer_v1');
        if (rev && rev.trim()) return rev.trim();
      } catch (e) {}
      return cloudSyncCfg?.terminal || 'Equipe SMM';
    }

    // --- 22.1 MURAL DE RECADOS INTERNOS ---
    function garantirMuralRecados() {
      if (!Array.isArray(state.muralRecados)) state.muralRecados = [];
      return state.muralRecados;
    }

    function obterRecadosAtivosMural() {
      const hoje = formatDateISO(new Date());
      const lista = garantirMuralRecados().filter(r => !r.expiresAt || r.expiresAt >= hoje);
      const prioOrd = { URGENTE: 0, ATENCAO: 1, NORMAL: 2 };
      return lista.sort((a, b) => {
        if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
        const pa = prioOrd[a.prio] ?? 2, pb = prioOrd[b.prio] ?? 2;
        if (pa !== pb) return pa - pb;
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      });
    }

    function abrirModalMural() {
      const aEl = document.getElementById('muralAutorInput');
      if (aEl && !aEl.value.trim()) aEl.value = obterAutorPadraoUsuario();
      renderizarMuralRecados();
      document.getElementById('muralBackdrop').classList.add('open');
    }

    function filtrarMuralRecados(f, btn) {
      currentMuralFilter = f || 'todos';
      if (btn?.parentElement) btn.parentElement.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarMuralRecados();
    }

    function publicarRecadoMural() {
      const texto = (document.getElementById('muralTextoInput')?.value || '').trim();
      if (!texto) { mostrarToast('⚠️ Escreva o recado antes de publicar.'); return; }
      const autor = (document.getElementById('muralAutorInput')?.value || '').trim() || obterAutorPadraoUsuario();
      const prio = document.getElementById('muralPrioSelect')?.value || 'NORMAL';
      const expiresAt = (document.getElementById('muralExpDate')?.value || '').trim();
      const pinned = !!document.getElementById('muralPinChk')?.checked;
      garantirMuralRecados().unshift({
        id: 'mur_' + Date.now(),
        autor, prio, texto, expiresAt, pinned,
        createdAt: new Date().toISOString(),
        acks: []
      });
      document.getElementById('muralTextoInput').value = '';
      document.getElementById('muralExpDate').value = '';
      registrarLog(`Mural (${prio}): recado publicado por ${autor}`);
      tocarSomConfirmacao();
      salvarEstado();
      renderizarTudo();
      mostrarToast('📌 Recado publicado no Mural da Equipe!');
    }

    function confirmarCienciaRecadoMural(id) {
      const r = garantirMuralRecados().find(x => x.id === id);
      if (!r) return;
      if (!Array.isArray(r.acks)) r.acks = [];
      const quem = obterAutorPadraoUsuario();
      if (!r.acks.some(a => a.who === quem)) {
        r.acks.push({ who: quem, at: new Date().toISOString() });
        registrarLog(`Mural: ${quem} deu ciente em recado de ${r.autor}`);
        salvarEstado();
        renderizarTudo();
        mostrarToast(`✅ Ciência registrada (${quem}).`);
      } else {
        mostrarToast('ℹ️ Você já confirmou ciência neste recado.');
      }
    }

    function alternarFixarRecadoMural(id) {
      const r = garantirMuralRecados().find(x => x.id === id);
      if (!r) return;
      r.pinned = !r.pinned;
      salvarEstado();
      renderizarTudo();
    }

    function excluirRecadoMural(id) {
      const r = garantirMuralRecados().find(x => x.id === id);
      if (!r) return;
      abrirConfirmacao('🗑️ Remover Recado', `Deseja remover este recado de "${r.autor}" do Mural?`, () => {
        state.muralRecados = garantirMuralRecados().filter(x => x.id !== id);
        salvarEstado();
        renderizarTudo();
        mostrarToast('🗑️ Recado removido do Mural.');
      }, 'Remover', true);
    }

    function renderizarBannerMuralChecklist() {
      const ativos = obterRecadosAtivosMural();
      const bdg = document.getElementById('muralCountBadge');
      if (bdg) {
        bdg.textContent = String(ativos.length);
        bdg.className = ativos.some(r => r.prio === 'URGENTE') ? 'badge badge-danger' : (ativos.length ? 'badge badge-purple' : 'badge badge-muted');
      }
      const el = document.getElementById('muralPinnedBanner');
      if (!el) return;
      const fixados = ativos.filter(r => r.pinned);
      if (!fixados.length) { el.classList.remove('visible', 'is-urgente'); el.innerHTML = ''; return; }
      const top = fixados[0];
      const isUrg = fixados.some(r => r.prio === 'URGENTE');
      el.className = `mural-pinned-banner visible${isUrg ? ' is-urgente' : ''}`;
      el.innerHTML = `<div style="min-width:0;flex:1;">
        <strong>${isUrg ? '🚨' : '📌'} MURAL (${escapeHtml(top.autor)}):</strong> ${escapeHtml(top.texto.slice(0, 140))}${top.texto.length > 140 ? '…' : ''}
        ${fixados.length > 1 ? ` <span class="badge badge-muted">+${fixados.length - 1}</span>` : ''}
      </div>
      <div style="display:flex;gap:4px;flex-shrink:0;">
        <button type="button" class="btn btn-xs btn-success" onclick="confirmarCienciaRecadoMural('${top.id}')" title="Registrar ciência">👁️ Ciente</button>
        <button type="button" class="btn btn-xs" onclick="abrirModalMural()">Ver Mural</button>
      </div>`;
    }

    function renderizarMuralRecados() {
      const listEl = document.getElementById('muralListContainer');
      const infoEl = document.getElementById('muralSummaryInfo');
      if (!listEl) return;
      const ativos = obterRecadosAtivosMural();
      const filtrados = ativos.filter(r => {
        if (currentMuralFilter === 'fixados') return !!r.pinned;
        if (currentMuralFilter === 'urgentes') return r.prio === 'URGENTE';
        return true;
      });
      if (infoEl) infoEl.textContent = `${ativos.length} ativo(s) • ${ativos.filter(r => r.pinned).length} fixado(s)`;
      if (!filtrados.length) {
        listEl.innerHTML = `<div class="empty-state" style="padding:18px;">Nenhum recado neste filtro. Publique orientações acima para compartilhar entre todos os turnos.</div>`;
        return;
      }
      const pLabel = { URGENTE: '<span class="badge badge-danger">🚨 URGENTE</span>', ATENCAO: '<span class="badge badge-warn">⚠️ ATENÇÃO</span>', NORMAL: '<span class="badge badge-info">ℹ️ Normal</span>' };
      listEl.innerHTML = filtrados.map(r => {
        const cls = `mural-item${r.prio === 'URGENTE' ? ' is-urgente' : r.prio === 'ATENCAO' ? ' is-atencao' : ''}${r.pinned ? ' is-pinned' : ''}`;
        const acks = Array.isArray(r.acks) ? r.acks : [];
        return `<div class="${cls}">
          <div class="mural-meta">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              ${r.pinned ? '<span class="badge badge-purple">📌 FIXADO</span>' : ''}
              ${pLabel[r.prio] || pLabel.NORMAL}
              <strong style="color:var(--text);">${escapeHtml(r.autor || 'Equipe')}</strong>
              <span>• ${new Date(r.createdAt || Date.now()).toLocaleString('pt-BR')}</span>
              ${r.expiresAt ? `<span class="badge badge-muted">Até ${formatDateBR(r.expiresAt)}</span>` : ''}
            </div>
            <div style="display:flex;gap:4px;">
              <button type="button" class="btn btn-xs btn-success" onclick="confirmarCienciaRecadoMural('${r.id}')">👁️ Ciente</button>
              <button type="button" class="btn btn-xs" onclick="alternarFixarRecadoMural('${r.id}')" title="${r.pinned ? 'Desafixar do topo' : 'Fixar no topo'}">${r.pinned ? 'Desafixar' : '📌 Fixar'}</button>
              <button type="button" class="btn btn-xs btn-ghost" onclick="excluirRecadoMural('${r.id}')" title="Remover">🗑️</button>
            </div>
          </div>
          <div style="font-size:0.84rem;white-space:pre-wrap;line-height:1.42;color:var(--text);">${escapeHtml(r.texto)}</div>
          <div class="mural-ack-list">${acks.length ? `✅ Ciente (${acks.length}): ${acks.map(a => escapeHtml(a.who)).join(', ')}` : 'Aguardando ciência da equipe.'}</div>
        </div>`;
      }).join('');
    }

    // --- 22.2 ALERTAS AUTOMÁTICOS DE VALIDADE (BPMEs, AVARIAS E ESCALA/PREVISORES) ---
    function coletarAlertasValidadeSistema() {
      const alertas = [];
      const now = Date.now();
      const hojeIso = formatDateISO(new Date());

      (state.bpmes || []).forEach(b => {
        const emEspera = typeof bpmeEstaAguardandoInicioSMM === 'function' ? bpmeEstaAguardandoInicioSMM(b) : (b.cat === 'AGUARDANDO');
        if (emEspera) {
          const envioDt = typeof obterInicioEnvioBpmeDate === 'function' ? obterInicioEnvioBpmeDate(b.inicio) : null;
          if (envioDt) {
            const diffH = (envioDt.getTime() - now) / 3600000;
            if (diffH > 0 && diffH <= 24) {
              alertas.push({ tipo: 'bpme', nivel: 'warn', msg: `BPME ${b.sol} inicia envios (48h antes) em ${Math.ceil(diffH)}h — previsão a partir de ${b.inicio}` });
            }
          }
          return;
        }
        const vs = typeof avaliarValidadeBpme === 'function' ? avaliarValidadeBpme(b.termino) : 'ok';
        if (vs === 'expired') {
          alertas.push({ tipo: 'bpme', nivel: 'danger', msg: `BPME ${b.sol} ENCERRADA (${b.termino})` });
        } else if (vs === 'ending') {
          alertas.push({ tipo: 'bpme', nivel: 'warn', msg: `⚠️ BPME ${b.sol}: ÚLTIMO ENVIO (SÓ 24h) — encerra amanhã (${b.termino})` });
        }
      });

      const avarias = state.passagem?.avariasList || [];
      avarias.forEach(a => {
        if (a.dueDate && a.dueDate < hojeIso) alertas.push({ tipo: 'avaria', nivel: 'danger', msg: `Avaria vencida: ${a.desc} (${formatDateBR(a.dueDate)})` });
        else if (a.dueDate === hojeIso) alertas.push({ tipo: 'avaria', nivel: 'warn', msg: `Verificar avaria hoje: ${a.desc}` });
      });

      const sched = state.schedule || [];
      const byDate = {};
      sched.forEach(r => { if (r.date) byDate[r.date] = r; });
      const semPrev = [];
      const semDia = [];
      for (let i = 0; i < 4; i++) {
        const d = new Date(); d.setDate(d.getDate() + i);
        const iso = formatDateISO(d);
        const row = byDate[iso];
        if (!row) semDia.push(formatDateBR(iso));
        else if (!String(row.prev || '').trim()) semPrev.push(formatDateBR(iso));
      }
      if (semDia.length) alertas.push({ tipo: 'escala', nivel: 'warn', msg: `Escala sem cadastro em: ${semDia.join(', ')}` });
      if (semPrev.length) alertas.push({ tipo: 'escala', nivel: 'warn', msg: `Previsor indefinido em: ${semPrev.join(', ')}` });
      return alertas;
    }

    function silenciarBannerValidadeHoje() {
      try { sessionStorage.setItem('smm_validity_muted_' + formatDateISO(new Date()), '1'); } catch (e) {}
      const el = document.getElementById('validityAlertBanner');
      if (el) el.classList.remove('visible');
    }

    function renderizarBannerAlertasValidade() {
      const el = document.getElementById('validityAlertBanner');
      if (!el) return;
      let muted = false;
      try { muted = sessionStorage.getItem('smm_validity_muted_' + formatDateISO(new Date())) === '1'; } catch (e) {}
      const alertas = coletarAlertasValidadeSistema();
      if (!alertas.length || muted) { el.classList.remove('visible', 'is-danger'); el.innerHTML = ''; return; }
      const hasDanger = alertas.some(a => a.nivel === 'danger');
      el.className = `validity-alert-banner visible${hasDanger ? ' is-danger' : ''}`;
      el.innerHTML = `<div style="min-width:0;flex:1;">
        <strong>${hasDanger ? '🚨' : '⏳'} Alertas de Validade (${alertas.length}):</strong> ${escapeHtml(alertas.slice(0, 2).map(a => a.msg).join(' • '))}${alertas.length > 2 ? ` <i>(+${alertas.length - 2})</i>` : ''}
      </div>
      <div style="display:flex;gap:4px;flex-shrink:0;">
        <button type="button" class="btn btn-xs" onclick="trocarAbaPrincipal('passagem');trocarSubAbaPassagem('escalas')">Escalas</button>
        <button type="button" class="btn btn-xs btn-ghost" onclick="silenciarBannerValidadeHoje()" title="Ocultar até o fim da sessão de hoje">Ocultar</button>
      </div>`;
    }

    // --- 22.3 EXPORTAÇÃO COMPLETA DE ESCALAS DE TURNO (.XLS / .CSV / A4 .HTML) ---
    function obterLinhasEscalaFiltradas() {
      const mf = document.getElementById('scaleMonthFilter')?.value || 'ALL';
      const rows = (state.schedule || []).filter(r => mf === 'ALL' || String(r.date || '').startsWith(mf));
      return { mf, rows: [...rows].sort((a, b) => String(a.date || '').localeCompare(String(b.date || ''))) };
    }

    function calcularContagemServicosPorMilitar(rows) {
      const map = {};
      const add = (nomeRaw, campo) => {
        const clean = String(nomeRaw || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
        if (!clean || clean === '—' || clean === '-') return;
        if (!map[clean]) map[clean] = { nome: clean, noite: 0, dia: 0, op: 0, prev: 0, total: 0 };
        map[clean][campo]++;
        map[clean].total++;
      };
      (rows || []).forEach(r => {
        add(r.noite, 'noite');
        add(r.dia, 'dia');
        add(r.op, 'op');
        String(r.prev || '').split('/').forEach(p => add(p, 'prev'));
      });
      return Object.values(map).sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome));
    }

    function exportarEscalaTurnoCSV() {
      const { mf, rows } = obterLinhasEscalaFiltradas();
      if (!rows.length) { mostrarToast('⚠️ Nenhuma linha de escala para exportar.'); return; }
      const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = [
        'DATA;ANALISTA_NOITE;ANALISTA_DIA;OPERADOR;PREVISOR',
        ...rows.map(r => [formatDateBR(r.date), r.noite, r.dia, r.op, r.prev].map(esc).join(';'))
      ];
      baixarArquivo(`ESCALA_SMM_${mf === 'ALL' ? 'COMPLETA' : mf}.csv`, '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
      mostrarToast(`📄 Escala exportada em .CSV (${rows.length} dias)!`);
    }

    function montarHtmlEscalaExportavel(incluirPrintBtn = false) {
      const { mf, rows } = obterLinhasEscalaFiltradas();
      const ranking = calcularContagemServicosPorMilitar(rows);
      const titulo = mf === 'ALL' ? 'Completa' : mf;
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" alt="Brasão CH-12.2" style="width:54px;height:54px;border-radius:50%;object-fit:cover;border:2px solid #d4af37;" />` : '';
      return `<div style="max-width:960px;margin:0 auto;font-family:Calibri,Arial,sans-serif;color:#0f172a;background:#fff;padding:18px 22px;">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #1b365d;padding-bottom:8px;margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:12px;">${crest}<div>
            <div style="font-size:11px;font-weight:bold;color:#1b365d;">MARINHA DO BRASIL • CHM • SEÇÃO DE PREVISÃO CH-12.2</div>
            <h1 style="margin:2px 0;font-size:17px;">Escala de Serviço — SMM (${escapeHtml(titulo)})</h1>
            <div style="font-size:11px;color:#475569;">Gerado em ${escapeHtml(new Date().toLocaleString('pt-BR'))} • ${rows.length} dia(s) listado(s)</div>
          </div></div>
          ${incluirPrintBtn ? `<button class="no-print" onclick="window.print()" style="background:#1b365d;color:#fff;border:none;border-radius:6px;padding:7px 13px;font-weight:bold;cursor:pointer;">🖨️ Imprimir / PDF</button>` : ''}
        </div>
        <h2 style="font-size:13px;color:#1b365d;margin:8px 0 5px;">1. Detalhamento Diário</h2>
        <table style="width:100%;border-collapse:collapse;font-size:11px;">
          <thead><tr style="background:#1b365d;color:#fff;"><th style="border:1px solid #94a3b8;padding:5px;">Data</th><th style="border:1px solid #94a3b8;padding:5px;">Analista Noite</th><th style="border:1px solid #94a3b8;padding:5px;">Analista Dia</th><th style="border:1px solid #94a3b8;padding:5px;">Operador</th><th style="border:1px solid #94a3b8;padding:5px;">Previsor (P1 / P2)</th></tr></thead>
          <tbody>${rows.map(r => `<tr><td style="border:1px solid #cbd5e1;padding:4px 6px;text-align:center;font-weight:bold;">${formatDateBR(r.date)}</td><td style="border:1px solid #cbd5e1;padding:4px 6px;">${escapeHtml(r.noite || '—')}</td><td style="border:1px solid #cbd5e1;padding:4px 6px;">${escapeHtml(r.dia || '—')}</td><td style="border:1px solid #cbd5e1;padding:4px 6px;">${escapeHtml(r.op || '—')}</td><td style="border:1px solid #cbd5e1;padding:4px 6px;">${escapeHtml(r.prev || '—')}</td></tr>`).join('')}</tbody>
        </table>
        <h2 style="font-size:13px;color:#1b365d;margin:14px 0 5px;">2. Resumo de Serviços por Militar</h2>
        <table style="width:100%;border-collapse:collapse;font-size:11px;">
          <thead><tr style="background:#0f766e;color:#fff;"><th style="border:1px solid #94a3b8;padding:5px;text-align:left;">Militar</th><th style="border:1px solid #94a3b8;padding:5px;">Noite</th><th style="border:1px solid #94a3b8;padding:5px;">Dia</th><th style="border:1px solid #94a3b8;padding:5px;">Operador</th><th style="border:1px solid #94a3b8;padding:5px;">Previsor</th><th style="border:1px solid #94a3b8;padding:5px;">Total</th></tr></thead>
          <tbody>${ranking.map(x => `<tr><td style="border:1px solid #cbd5e1;padding:4px 6px;font-weight:bold;">${escapeHtml(x.nome)}</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${x.noite}</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${x.dia}</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${x.op}</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${x.prev}</td><td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;">${x.total}</td></tr>`).join('')}</tbody>
        </table>
      </div>`;
    }

    function exportarEscalaTurnoXLS() {
      const { mf, rows } = obterLinhasEscalaFiltradas();
      if (!rows.length) { mostrarToast('⚠️ Nenhuma linha de escala para exportar.'); return; }
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Escala SMM ${escapeHtml(mf)}</title></head><body>${montarHtmlEscalaExportavel(false)}</body></html>`;
      baixarArquivo(`ESCALA_SMM_${mf === 'ALL' ? 'COMPLETA' : mf}.xls`, html, 'application/vnd.ms-excel;charset=utf-8');
      mostrarToast(`📊 Escala exportada em .XLS com contagem por militar!`);
    }

    function exportarEscalaTurnoHTML() {
      const { mf, rows } = obterLinhasEscalaFiltradas();
      if (!rows.length) { mostrarToast('⚠️ Nenhuma linha de escala para exportar.'); return; }
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Escala A4 SMM ${escapeHtml(mf)}</title><style>@page{size:A4 landscape;margin:10mm;}body{margin:0;background:#f1f5f9;}@media print{body{background:#fff;}.no-print{display:none!important;}}</style></head><body>${montarHtmlEscalaExportavel(true)}</body></html>`;
      baixarArquivo(`ESCALA_A4_SMM_${mf === 'ALL' ? 'COMPLETA' : mf}.html`, html, 'text/html;charset=utf-8');
      mostrarToast(`🖨️ Folha A4 da escala gerada (.HTML)!`);
    }

    // --- 22.4 EXPANSÃO DO DASHBOARD EXECUTIVO + SUB-ABAS ---
    function montarHtmlOpsStripComando() {
      const tasks = (typeof DEFAULT_SCHEDULED_TASKS !== 'undefined' ? DEFAULT_SCHEDULED_TASKS : []).concat(state.customTasks || []);
      const feitas = tasks.filter(t => ['done', 'na'].includes(state.taskStates?.[t.id]?.status)).length;
      const pctChk = tasks.length ? Math.round((feitas / tasks.length) * 100) : 0;

      const bpmeCtrl = (state.bpmes || []).filter(b => b.inControl);
      const bpmeProntas = bpmeCtrl.filter(bpmeEstaConcluida).length;
      const secomPend = bpmeCtrl.filter(b => canalUsaRecim(b.canal) && b.recimTimeZ && !String(b.secomDateTime || '').trim()).length;

      const byDate = {};
      (state.schedule || []).forEach(r => { if (r.date) byDate[r.date] = r; });
      let cob = 0;
      for (let i = 0; i < 7; i++) {
        const d = new Date(); d.setDate(d.getDate() + i);
        const rw = byDate[formatDateISO(d)];
        if (rw && String(rw.prev || '').trim()) cob++;
      }

      const aprs = Array.isArray(sectionData?.aprovacoesComando) ? sectionData.aprovacoesComando : [];
      const aprPend = aprs.filter(x => x.status === 'PENDENTE').length;
      const aprOk = aprs.filter(x => x.status === 'APROVADO').length;

      const licoes = Array.isArray(sectionData?.licoesAprendidas) ? sectionData.licoesAprendidas : [];
      const licOk = licoes.filter(x => x.status === 'IMPLEMENTADA').length;

      const mur = obterRecadosAtivosMural();
      const murFix = mur.filter(r => r.pinned).length;

      return `<div class="cmd-ops-strip">
        <div class="cmd-ops-tile"><span class="ot-lbl">✅ Checklist 24h</span><span class="ot-val" style="color:${pctChk >= 80 ? 'var(--success)' : 'var(--accent)'};">${pctChk}%</span><span class="ot-sub">${feitas}/${tasks.length} fainas do turno</span></div>
        <div class="cmd-ops-tile"><span class="ot-lbl">📡 BPMEs Hoje</span><span class="ot-val">${bpmeProntas}/${bpmeCtrl.length}</span><span class="ot-sub">${secomPend ? `${secomPend} recibo(s) SECOM pend.` : 'Recibos em dia'}</span></div>
        <div class="cmd-ops-tile"><span class="ot-lbl">📅 Cobertura Escala</span><span class="ot-val" style="color:${cob < 7 ? 'var(--warn)' : 'var(--success)'};">${cob}/7 dias</span><span class="ot-sub">Próx. 7 dias c/ Previsor</span></div>
        <div class="cmd-ops-tile"><span class="ot-lbl">🎖️ Aprovações Enc.</span><span class="ot-val" style="color:${aprPend ? 'var(--warn)' : 'var(--success)'};">${aprPend} pend.</span><span class="ot-sub">${aprOk} aprovada(s) no acervo</span></div>
        <div class="cmd-ops-tile"><span class="ot-lbl">🧠 Lições Aprendidas</span><span class="ot-val">${licOk}/${licoes.length}</span><span class="ot-sub">Implementadas / registradas</span></div>
        <div class="cmd-ops-tile"><span class="ot-lbl">📌 Mural Interno</span><span class="ot-val">${mur.length} ativo(s)</span><span class="ot-sub">${murFix} fixado(s) no Checklist</span></div>
      </div>`;
    }

    function atualizarBadgesGovernanca() {
      const aprPend = (sectionData?.aprovacoesComando || []).filter(x => x.status === 'PENDENTE').length;
      const bApr = document.getElementById('secCmdPendAprBadge');
      if (bApr) {
        bApr.style.display = aprPend > 0 ? 'inline-flex' : 'none';
        bApr.textContent = String(aprPend);
        bApr.className = aprPend > 0 ? 'badge badge-warn' : 'badge badge-muted';
      }
      const licAt = (sectionData?.licoesAprendidas || []).filter(x => x.status !== 'IMPLEMENTADA').length;
      const bLic = document.getElementById('secCmdLicoesBadge');
      if (bLic) {
        bLic.style.display = licAt > 0 ? 'inline-flex' : 'none';
        bLic.textContent = String(licAt);
        bLic.className = licAt > 0 ? 'badge badge-info' : 'badge badge-muted';
      }
    }

    function trocarSubPainelComando(tab, _skipHist = false) {
      if (!_skipHist && tab !== secCmdInnerTab && typeof registrarPassoNavegacao === 'function') registrarPassoNavegacao();
      secCmdInnerTab = tab || 'executivo';
      document.querySelectorAll('#secCmdInnerTabs .sec-inner-tab').forEach(b => {
        b.classList.toggle('active', b.dataset.cpanel === secCmdInnerTab);
      });
      const map = {
        executivo: 'secCmdPanelExecutivo',
        aprovacoes: 'secCmdPanelAprovacoes',
        produtividade: 'secCmdPanelProdutividade',
        licoes: 'secCmdPanelLicoes',
        feid: 'secCmdPanelFeid',
        apresentacao: 'secCmdPanelApresentacao'
      };
      Object.entries(map).forEach(([k, id]) => {
        document.getElementById(id)?.classList.toggle('active', k === secCmdInnerTab);
      });
      renderizarPainelComandoAtivo();
    }

    function renderizarPainelComandoAtivo() {
      atualizarBadgesGovernanca();
      if (secCmdInnerTab === 'aprovacoes') renderizarAprovacoesComando();
      else if (secCmdInnerTab === 'produtividade') renderizarProdutividadeComando();
      else if (secCmdInnerTab === 'licoes') renderizarLicoesAprendidas();
      else if (secCmdInnerTab === 'feid') { if (typeof renderizarPainelFeidComandoV55 === 'function') renderizarPainelFeidComandoV55(); }
      else if (secCmdInnerTab === 'apresentacao') renderizarApresentacaoTrimestralComando();
      else renderizarPainelComando();
    }

    // --- 22.4B ESPAÇO RESERVADO & LEMBRETE: APRESENTAÇÃO TRIMESTRAL AO COMANDANTE ---
    const CMD_APRES_REMINDER_DISMISSED_KEY = 'smm_cmd_apres_reminder_dismissed_v1';
    let cmdApresReminderSnoozedSession = false;

    function lembreteApresentacaoEstaAtivo() {
      if (cmdApresReminderSnoozedSession) return false;
      try { return localStorage.getItem(CMD_APRES_REMINDER_DISMISSED_KEY) !== '1'; } catch (e) { return true; }
    }

    function verificarLembreteApresentacaoComando() {
      if (typeof renderizarStudioApresentacaoTrimestralV55 === 'function') {
        const bdgOk = document.getElementById('secCmdApresBadge');
        if (bdgOk) {
          bdgOk.textContent = 'Studio Slides';
          bdgOk.className = 'badge badge-info';
        }
        const bannerOk = document.getElementById('secCmdApresReminderBanner');
        if (bannerOk) bannerOk.style.display = 'none';
        return;
      }
      if (typeof renderizarCentralApresentacaoSgqSubMoura === 'function') {
        const bdgOk = document.getElementById('secCmdApresBadge');
        if (bdgOk) {
          bdgOk.textContent = 'Oficial SGQ';
          bdgOk.className = 'badge badge-success';
        }
        const bannerOk = document.getElementById('secCmdApresReminderBanner');
        if (bannerOk) bannerOk.style.display = 'none';
        return;
      }
      const ativo = lembreteApresentacaoEstaAtivo();
      const bdg = document.getElementById('secCmdApresBadge');
      if (bdg) {
        bdg.textContent = ativo ? 'Lembrete' : 'Reservado';
        bdg.className = ativo ? 'badge badge-warn' : 'badge badge-info';
      }
      const banner = document.getElementById('secCmdApresReminderBanner');
      if (!banner) return;
      if (!ativo) {
        banner.style.display = 'none';
        return;
      }
      banner.style.display = 'flex';
      banner.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span>🔔 <b>Lembrete (Painel Comando):</b> conferir o modelo da <b>Apresentação Trimestral que o Chefe faz ao Comandante</b> (comparações, gráficos SGQ e metas) para montarmos fielmente na sub-aba reservada.</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="abrirLembreteApresentacaoComando()">📽️ Abrir no Painel Comando</button>
          <button type="button" class="btn btn-xs btn-ghost" onclick="dispensarLembreteApresentacaoComando(false)">⏰ Lembrar depois</button>
          <button type="button" class="btn btn-xs btn-success" onclick="dispensarLembreteApresentacaoComando(true)">✅ Já conferi (silenciar)</button>
        </div>`;
    }

    function abrirLembreteApresentacaoComando() {
      if (!document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
        abrirWorkspaceSecao();
      }
      trocarSubAbaSecao('comando');
      trocarSubPainelComando('apresentacao');
    }

    function dispensarLembreteApresentacaoComando(permanente = false) {
      if (permanente) {
        try { localStorage.setItem(CMD_APRES_REMINDER_DISMISSED_KEY, '1'); } catch (e) {}
        mostrarToast('✅ Lembrete silenciado. Você pode reativar quando quiser em Painel Comando → Apresentação Trimestral.');
      } else {
        cmdApresReminderSnoozedSession = true;
        mostrarToast('⏰ Combinado! O lembrete voltará na próxima vez que abrir a Área Exclusiva.');
      }
      verificarLembreteApresentacaoComando();
      if (secCmdInnerTab === 'apresentacao') renderizarApresentacaoTrimestralComando();
    }

    function reativarLembreteApresentacaoComando() {
      cmdApresReminderSnoozedSession = false;
      try { localStorage.removeItem(CMD_APRES_REMINDER_DISMISSED_KEY); } catch (e) {}
      verificarLembreteApresentacaoComando();
      renderizarApresentacaoTrimestralComando();
      mostrarToast('🔔 Lembrete da Apresentação Trimestral reativado!');
    }

    async function salvarNotasApresentacaoComando() {
      const ta = document.getElementById('cmdApresNotesInput');
      if (!ta) return;
      sectionData.cmdApresentacaoNotes = String(ta.value || '');
      await salvarDadosSecaoNuvem();
      mostrarToast('💾 Anotações do modelo da Apresentação Trimestral salvas na nuvem!');
    }

    function renderizarApresentacaoTrimestralComando() {
      if (typeof renderizarStudioApresentacaoTrimestralV55 === 'function') {
        renderizarStudioApresentacaoTrimestralV55();
        return;
      }
      if (typeof renderizarCentralApresentacaoSgqSubMoura === 'function') {
        renderizarCentralApresentacaoSgqSubMoura();
        return;
      }
      const box = document.getElementById('secCmdPanelApresentacao');
      if (!box) return;
      const dismissed = (() => { try { return localStorage.getItem(CMD_APRES_REMINDER_DISMISSED_KEY) === '1'; } catch (e) { return false; } })();
      const notes = String(sectionData?.cmdApresentacaoNotes || '');
      box.innerHTML = `
        <div class="gov-card" style="border-color:rgba(245,158,11,0.55);background:linear-gradient(145deg,rgba(245,158,11,0.10),rgba(15,23,42,0.28));display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
            <div>
              <h4 style="margin:0;color:#fbbf24;font-size:0.98rem;">📽️ Apresentação Trimestral ao Comandante — Espaço Reservado</h4>
              <div style="font-size:0.78rem;color:var(--text-muted);margin-top:3px;line-height:1.45;">
                Este painel está reservado dentro do <b>Painel Comando</b> para gerar automaticamente a apresentação trimestral que o Chefe da Seção CH-12.2 apresenta ao Comandante, assim que você conferir o modelo oficial utilizado por ele.
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${dismissed
                ? `<button type="button" class="btn btn-xs btn-warn" onclick="reativarLembreteApresentacaoComando()">🔔 Reativar Lembrete</button>`
                : `<button type="button" class="btn btn-xs btn-success" onclick="dispensarLembreteApresentacaoComando(true)">✅ Já conferi o modelo (silenciar lembrete)</button>`}
              <button type="button" class="btn btn-xs btn-info" onclick="trocarSubAbaSecao('graficos')">📊 Abrir Gráficos SGQ</button>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;">
            <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:7px;">
              <strong style="font-size:0.84rem;color:var(--accent);">📋 Roteiro rápido do que observar na apresentação do Chefe</strong>
              <ol style="margin:0;padding-left:18px;font-size:0.77rem;line-height:1.65;color:var(--text);">
                <li><b>Capa e ordem dos slides:</b> quais seções aparecem e em que sequência.</li>
                <li><b>Gráficos SGQ e metas:</b> quais gráficos do sistema ele extrai (Avisos IAAMT — meta 85%, Meteoromarinha 24H/48H — meta 95%, área/fenômeno, CNPA).</li>
                <li><b>Comparações históricas:</b> se compara trimestre atual com o anterior ou com o mesmo trimestre do ano passado.</li>
                <li><b>Justificativas e destaques:</b> se leva resumo dos incorretos auditados, principais causas e plano de ação.</li>
                <li><b>Formato de exibição:</b> apresentação em tela cheia 16:9 no próprio sistema, exportação para PowerPoint/PDF ou impressão.</li>
              </ol>
            </div>

            <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;">
              <div class="field" style="margin:0;">
                <label for="cmdApresNotesInput">📝 Anotações sobre o modelo da apresentação do Chefe (salvo na nuvem)</label>
                <textarea id="cmdApresNotesInput" class="notes-compact" rows="6" placeholder="Ex.: Slide 1 capa CH-12.2; Slide 2 IAAMT trimestral vs meta 85%; Slide 3 Meteoromarinha 24h/48h; Slide 4 Avisos por área e fenômeno; Slide 5 CNPA e destaques...">${escapeHtml(notes)}</textarea>
              </div>
              <div style="display:flex;justify-content:flex-end;gap:6px;">
                <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="salvarNotasApresentacaoComando()">💾 Salvar Anotações do Modelo</button>
              </div>
            </div>
          </div>
        </div>`;
    }

    // --- 22.5 FLUXO DE APROVAÇÃO RÁPIDA PARA O ENCARREGADO(A) DA SEÇÃO ---
    function renderizarAprovacoesComando() {
      const box = document.getElementById('secCmdPanelAprovacoes');
      if (!box) return;
      if (!Array.isArray(sectionData.aprovacoesComando)) sectionData.aprovacoesComando = [];
      const lista = sectionData.aprovacoesComando;
      const titular = typeof obterEncarregadoTitularAutomaticoV53 === 'function' ? obterEncarregadoTitularAutomaticoV53() : null;
      const perm = typeof obterPermissaoDespachoEncarregadoV53 === 'function'
        ? obterPermissaoDespachoEncarregadoV53()
        : { podeDespachar: true, ehTitular: true, titularNome: 'Encarregado(a)', motivo: '' };
      const podeDelegar = typeof usuarioPodeGerenciarDelegacaoEncarregadoV53 === 'function'
        ? usuarioPodeGerenciarDelegacaoEncarregadoV53()
        : true;
      const delCfg = typeof garantirDelegacaoEncarregadoV53 === 'function'
        ? garantirDelegacaoEncarregadoV53()
        : { delegates: [], allowSupervisorDispatch: false };
      const oficiais = typeof listarOficiaisSecaoV53 === 'function' ? listarOficiaisSecaoV53() : [];
      const titularTxt = titular
        ? `${titular.rank || ''} ${titular.nomeGuerra || ''}`.trim()
        : 'Defina os militares em ordem hierárquica na aba Seção CH-12.2';

      const stCls = s => s === 'APROVADO' ? 'st-aprovado' : s === 'REJEITADO' ? 'st-rejeitado' : s === 'AJUSTE' ? 'st-ajuste' : 'st-pendente';
      const stBadge = s => s === 'APROVADO' ? '<span class="badge badge-success">✅ APROVADO</span>'
        : s === 'REJEITADO' ? '<span class="badge badge-danger">❌ REJEITADO</span>'
        : s === 'AJUSTE' ? '<span class="badge badge-purple">↩️ REVISAR</span>'
        : '<span class="badge badge-warn">⏳ AGUARDANDO ENCARREGADO(A)</span>';

      box.innerHTML = `
        <div class="gov-card" style="border-color:rgba(2,132,199,0.45);background:rgba(2,132,199,0.08);margin-bottom:10px;">
          <h5>
            <span>🎖️ Encarregado(a) da Seção &amp; Delegação de Despachos</span>
            <span class="badge ${perm.podeDespachar ? 'badge-success' : 'badge-muted'}">${perm.podeDespachar ? '✓ Habilitado p/ despachar' : '🔒 Somente envio'}</span>
          </h5>
          <div style="font-size:0.77rem;color:var(--text);line-height:1.45;margin-bottom:8px;">
            <b>Encarregado(a) Titular (topo da lista da Seção CH-12.2):</b> <span class="badge badge-info">${escapeHtml(titularTxt)}</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
            <select id="encDelOfficialSelectV53" class="inline-input" style="min-width:220px;" ${podeDelegar ? '' : 'disabled'}>
              <option value="">Selecionar Oficial da Seção p/ delegar...</option>
              ${oficiais.map(o => `<option value="${escapeHtml(o.id)}">${escapeHtml((o.rank || '') + ' ' + (o.nomeGuerra || ''))}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-xs btn-primary" ${podeDelegar ? '' : 'disabled'} onclick="salvarDelegacaoEncarregadoV53('add')">➕ Delegar a Oficial</button>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.76rem;cursor:pointer;margin-left:auto;">
              <input type="checkbox" ${delCfg.allowSupervisorDispatch ? 'checked' : ''} ${podeDelegar ? '' : 'disabled'} onchange="alternarAutorizacaoSupervisorEncarregadoV53(this.checked)" />
              Autorizar Supervisor da Seção a registrar despachos
            </label>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${!delCfg.delegates.length ? `<span style="font-size:0.72rem;color:var(--text-muted);">Nenhum Oficial delegado no momento.</span>` : delCfg.delegates.map((d, idx) => `
              <span class="badge ${d.active !== false ? 'badge-info' : 'badge-muted'}" style="gap:6px;">
                ${escapeHtml(d.label || d.name || d.email)}
                ${podeDelegar ? `<button type="button" class="btn btn-xs btn-ghost" style="padding:0 4px;" onclick="salvarDelegacaoEncarregadoV53('toggle', ${idx})" title="Ativar/Pausar">${d.active !== false ? '⏸️' : '▶️'}</button><button type="button" class="btn btn-xs btn-ghost" style="padding:0 4px;" onclick="salvarDelegacaoEncarregadoV53('remove', ${idx})" title="Remover">✕</button>` : ''}
              </span>
            `).join('')}
          </div>
        </div>
        <div class="gov-card" style="border-color:rgba(16,185,129,0.5);background:rgba(16,185,129,0.08);margin-bottom:10px;">
          <h5>
            <span>💾 Importar do PC ou Pendrive → Nuvem (disponível no Atendimento ao Cliente)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="document.getElementById('pcPendriveFolderInput').click()" title="Selecionar uma pasta no computador ou pendrive para subir todos os arquivos para a nuvem">📁 Importar Pasta (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="document.getElementById('pcPendriveFilesInput').click()" title="Selecionar arquivos individuais no PC ou pendrive para subir para a nuvem">📄 Importar Arquivos (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-info" onclick="trocarSubAbaSecao('atendimento')">📦 Abrir Atendimento ao Cliente</button>
            </div>
          </h5>
          <input id="pcPendriveFolderInput" type="file" webkitdirectory multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <input id="pcPendriveFilesInput" type="file" accept=".txt,.odt,.doc,.docx,.pdf,.png,.jpg,.jpeg,.tif,.tiff,.gif,.webp,.csv" multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.4;">
            Todos os arquivos importados do seu computador ou pendrive são padronizados, salvos na <b>nuvem (Supabase)</b> e ficam imediatamente pesquisáveis e prontos para gerar pacotes <b>.ZIP</b> na aba <b>📦 Atendimento ao Cliente</b>.
          </div>
        </div>
        <div class="gov-card">
          <h5><span>📤 Submeter Item para Aprovação do Encarregado(a)</span><div style="display:flex;gap:5px;flex-wrap:wrap;"><button type="button" class="btn btn-xs btn-info" onclick="preencherAprovacaoCicloAtual()">⚡ Submeter Ciclo SGQ Atual</button><button type="button" class="btn btn-xs" onclick="exportarAtaAprovacoesComandoHTML()">📄 Ata A4 (.HTML)</button></div></h5>
          <div class="form-grid" style="grid-template-columns:1.2fr 1fr 0.8fr;margin-bottom:7px;">
            <div class="field"><label>Título do Relatório / Demanda *</label><input id="aprTitleIn" type="text" placeholder="Ex.: Fechamento SGQ 4º TRI 2026" /></div>
            <div class="field"><label>Tipo</label><select id="aprTipoIn"><option value="RELATORIO_SGQ">📊 Relatório SGQ</option><option value="BRIEFING_CMDO">🎖️ Briefing / Nota</option><option value="ALTERACAO_REGRA">📜 Alteração de Regra</option><option value="OUTRO">📌 Outro</option></select></div>
            <div class="field"><label>Solicitante</label><input id="aprSolIn" type="text" value="${escapeHtml(obterAutorPadraoUsuario())}" /></div>
          </div>
          <div class="field" style="margin-bottom:7px;"><label>Resumo executivo / observação para despacho</label><textarea id="aprDescIn" rows="2" placeholder="Síntese objetiva dos índices, justificativa ou documento anexado..."></textarea></div>
          <div style="display:flex;justify-content:flex-end;"><button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="criarSolicitacaoAprovacaoComando()">📨 Enviar p/ Aprovação do Encarregado(a)</button></div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${!lista.length ? `<div class="empty-state" style="padding:20px;">Nenhuma solicitação na fila. Clique em <b>⚡ Submeter Ciclo SGQ Atual</b> ou preencha o formulário acima.</div>` : lista.map(it => `
            <div class="gov-item ${stCls(it.status)}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    ${stBadge(it.status)}
                    <strong style="font-size:0.88rem;color:var(--text);">${escapeHtml(it.title)}</strong>
                    <span class="badge badge-muted">${escapeHtml(it.tipo || 'OUTRO')}</span>
                  </div>
                  <div style="font-size:0.72rem;color:var(--text-muted);margin-top:2px;">Solicitado por <b>${escapeHtml(it.solicitante || 'Seção')}</b> em ${new Date(it.createdAt || Date.now()).toLocaleString('pt-BR')}</div>
                </div>
                <button type="button" class="btn btn-xs btn-ghost" onclick="excluirAprovacaoComando('${it.id}')" title="Excluir">🗑️</button>
              </div>
              ${it.resumo ? `<div style="font-size:0.79rem;white-space:pre-wrap;color:var(--text);">${escapeHtml(it.resumo)}</div>` : ''}
              ${it.despacho ? `<div style="font-size:0.75rem;background:var(--bg-subtle);border-radius:6px;padding:6px 8px;color:var(--text);"><b>Despacho (${escapeHtml(it.aprovador || 'Encarregado(a)')} • ${new Date(it.decidedAt || Date.now()).toLocaleString('pt-BR')}):</b> ${escapeHtml(it.despacho)}</div>` : ''}
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <input id="aprObs_${it.id}" class="inline-input" style="flex:1;min-width:190px;" type="text" placeholder="Parecer / despacho do Encarregado(a) (opcional)..." ${perm.podeDespachar ? '' : 'disabled'} />
                <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" ${perm.podeDespachar ? '' : `disabled title="${escapeHtml(perm.motivo)}"`} onclick="decidirAprovacaoComando('${it.id}','APROVADO')">✅ Aprovar</button>
                <button type="button" class="btn btn-xs btn-warn" ${perm.podeDespachar ? '' : `disabled title="${escapeHtml(perm.motivo)}"`} onclick="decidirAprovacaoComando('${it.id}','AJUSTE')">↩️ Pedir Ajuste</button>
                <button type="button" class="btn btn-xs btn-danger" ${perm.podeDespachar ? '' : `disabled title="${escapeHtml(perm.motivo)}"`} onclick="decidirAprovacaoComando('${it.id}','REJEITADO')">❌ Rejeitar</button>
              </div>
            </div>
          `).join('')}
        </div>`;
    }

    function preencherAprovacaoCicloAtual() {
      const d = coletarDadosExecutivosComando(secCmdSelectedYear);
      const t = document.getElementById('aprTitleIn');
      const r = document.getElementById('aprDescIn');
      if (t) t.value = `Aprovação Fechamento SGQ — Ciclo ${d.fYear}`;
      if (r) r.value = `Avisos IAAMT (≥85%): ${d.av.proj.pct != null ? d.av.proj.pct.toFixed(1) + '%' : '—'} • Meteoro 24H (≥95%): ${d.mm24.proj.pct != null ? d.mm24.proj.pct.toFixed(1) + '%' : '—'} • Meteoro 48H (≥95%): ${d.mm48.proj.pct != null ? d.mm48.proj.pct.toFixed(1) + '%' : '—'} • Auditoria revisada: ${d.audit.rev}/${d.audit.total}.`;
      mostrarToast('⚡ Resumo do ciclo SGQ atual preenchido!');
    }

    async function criarSolicitacaoAprovacaoComando() {
      const title = (document.getElementById('aprTitleIn')?.value || '').trim();
      if (!title) { mostrarToast('⚠️ Informe o título da solicitação.'); return; }
      const tipo = document.getElementById('aprTipoIn')?.value || 'RELATORIO_SGQ';
      const solicitante = (document.getElementById('aprSolIn')?.value || '').trim() || obterAutorPadraoUsuario();
      const resumo = (document.getElementById('aprDescIn')?.value || '').trim();
      if (!Array.isArray(sectionData.aprovacoesComando)) sectionData.aprovacoesComando = [];
      sectionData.aprovacoesComando.unshift({
        id: 'apr_' + Date.now(), title, tipo, solicitante, resumo,
        status: 'PENDENTE', despacho: '', aprovador: '', createdAt: new Date().toISOString(), decidedAt: ''
      });
      await salvarDadosSecaoNuvem();
      atualizarBadgesGovernanca();
      renderizarAprovacoesComando();
      if (typeof renderizarAlertaEncarregadoPendentesV53 === 'function') renderizarAlertaEncarregadoPendentesV53();
      mostrarToast('📨 Solicitação enviada para aprovação do Encarregado(a)!');
    }

    async function decidirAprovacaoComando(id, novoStatus) {
      const perm = typeof obterPermissaoDespachoEncarregadoV53 === 'function'
        ? obterPermissaoDespachoEncarregadoV53()
        : { podeDespachar: true, papel: 'ENCARREGADO' };
      if (!perm.podeDespachar) {
        mostrarToast(`🔒 ${perm.motivo || 'Despacho restrito ao Encarregado(a) ou delegado autorizado.'}`);
        return;
      }
      const it = (sectionData.aprovacoesComando || []).find(x => x.id === id);
      if (!it) return;
      const obs = (document.getElementById('aprObs_' + id)?.value || '').trim();
      const baseDesp = obs || (novoStatus === 'APROVADO' ? 'Ciente e aprovado conforme apresentado.' : (novoStatus === 'AJUSTE' ? 'Solicitados ajustes antes da aprovação final.' : 'Rejeitado.'));
      const sufixoSup = perm.papel === 'SUPERVISOR_AUTORIZADO' ? ' (despacho autorizado pelo Encarregado(a))' : '';
      it.status = novoStatus;
      it.despacho = baseDesp + sufixoSup;
      it.autorizadoPeloEncarregado = perm.papel === 'SUPERVISOR_AUTORIZADO';
      it.aprovador = obterAutorPadraoUsuario();
      it.decidedAt = new Date().toISOString();
      registrarMudancaRegraAuto('Despacho Encarregado(a)', `${novoStatus}: ${it.title}`, it.despacho, it.aprovador, { save: false });
      await salvarDadosSecaoNuvem();
      atualizarBadgesGovernanca();
      renderizarAprovacoesComando();
      if (typeof renderizarAlertaEncarregadoPendentesV53 === 'function') renderizarAlertaEncarregadoPendentesV53();
      mostrarToast(`🎖️ Status atualizado: ${novoStatus}!`);
    }

    function excluirAprovacaoComando(id) {
      abrirConfirmacao('🗑️ Excluir Solicitação', 'Remover esta solicitação de aprovação do histórico?', async () => {
        sectionData.aprovacoesComando = (sectionData.aprovacoesComando || []).filter(x => x.id !== id);
        await salvarDadosSecaoNuvem();
        atualizarBadgesGovernanca();
        renderizarAprovacoesComando();
        if (typeof renderizarAlertaEncarregadoPendentesV53 === 'function') renderizarAlertaEncarregadoPendentesV53();
      }, 'Excluir', true);
    }

    function exportarAtaAprovacoesComandoHTML() {
      const lista = sectionData.aprovacoesComando || [];
      const rows = lista.map(it => `<tr><td style="border:1px solid #cbd5e1;padding:6px;"><b>${escapeHtml(it.title)}</b><div style="font-size:10px;color:#475569;">${escapeHtml(it.resumo || '')}</div></td><td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${escapeHtml(it.status)}</td><td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(it.solicitante || '')}</td><td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(it.despacho || '—')}<div style="font-size:10px;color:#475569;">${it.aprovador ? `${escapeHtml(it.aprovador)} • ${new Date(it.decidedAt).toLocaleString('pt-BR')}` : ''}</div></td></tr>`).join('');
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Ata de Despachos do Encarregado(a) — CH-12.2</title></head><body style="font-family:Calibri,Arial,sans-serif;padding:24px;max-width:920px;margin:0 auto;"><h1>Ata de Despachos e Aprovações do Encarregado(a) — Seção CH-12.2</h1><p>Emitida em ${new Date().toLocaleString('pt-BR')}</p><table style="width:100%;border-collapse:collapse;font-size:11.5px;"><thead><tr style="background:#1b365d;color:#fff;"><th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Demanda</th><th style="border:1px solid #cbd5e1;padding:6px;">Status</th><th style="border:1px solid #cbd5e1;padding:6px;">Solicitante</th><th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Despacho</th></tr></thead><tbody>${rows || '<tr><td colspan="4" style="padding:10px;text-align:center;">Sem registros.</td></tr>'}</tbody></table></body></html>`;
      baixarArquivo(`ATA_DESPACHOS_ENCARREGADO_CH122_${formatDateISO(new Date())}.html`, html, 'text/html;charset=utf-8');
      mostrarToast('📄 Ata de Aprovações (.HTML) baixada!');
    }

    // --- 22.6 RELATÓRIOS AUTOMÁTICOS DE PRODUTIVIDADE ---
    function coletarMetricasProdutividade(mesFiltro = 'ALL') {
      const audit = Array.isArray(sectionData?.auditoriaIncorretos) ? sectionData.auditoriaIncorretos : [];
      const revMap = {};
      audit.forEach(x => {
        if (!String(x.statusAtual || '').startsWith('REVISADO')) return;
        const nome = String(x.revisor || 'NÃO IDENTIFICADO').trim().toUpperCase();
        if (!revMap[nome]) revMap[nome] = { nome, total: 0, avisos: 0, meteoro: 0 };
        revMap[nome].total++;
        if (x.modulo === 'AVISOS') revMap[nome].avisos++; else revMap[nome].meteoro++;
      });
      const revisores = Object.values(revMap).sort((a, b) => b.total - a.total);

      const schedRows = (state.schedule || []).filter(r => mesFiltro === 'ALL' || String(r.date || '').startsWith(mesFiltro));
      const militares = calcularContagemServicosPorMilitar(schedRows);

      const histDays = (typeof carregarHistoricoDias === 'function') ? carregarHistoricoDias() : [];
      const avgChk = histDays.length
        ? Math.round(histDays.reduce((acc, h) => acc + (Number(h.pct) || 0), 0) / histDays.length)
        : 0;
      const runs = Array.isArray(sectionData?.runs) ? sectionData.runs : [];
      const files = Array.isArray(sectionData?.files) ? sectionData.files : [];
      const catCounts = {};
      files.forEach(f => { catCounts[f.category] = (catCounts[f.category] || 0) + 1; });

      return {
        mesFiltro,
        revisores,
        auditTotal: audit.length,
        auditRev: audit.filter(x => String(x.statusAtual || '').startsWith('REVISADO')).length,
        militares,
        schedDias: schedRows.length,
        histDias: histDays.length,
        avgChk,
        runsTotal: runs.length,
        runsHist: runs.filter(r => r.origem === 'DRIVE_COLAB').length,
        runsWeb: runs.filter(r => r.origem !== 'DRIVE_COLAB').length,
        filesTotal: files.length,
        catCounts,
        aprovacoes: (sectionData?.aprovacoesComando || []).length,
        licoes: (sectionData?.licoesAprendidas || []).length
      };
    }

    function renderizarProdutividadeComando(mesForcado = null) {
      const box = document.getElementById('secCmdPanelProdutividade');
      if (!box) return;
      const meses = Array.from(new Set((state.schedule || []).map(r => String(r.date || '').slice(0, 7)).filter(Boolean))).sort().reverse();
      const selEl = document.getElementById('prodMesEscalaSel');
      const mes = mesForcado != null ? mesForcado : (selEl?.value || 'ALL');
      const m = coletarMetricasProdutividade(mes);

      box.innerHTML = `
        <div class="gov-card" style="border-color:rgba(16,185,129,0.5);background:rgba(16,185,129,0.08);margin-bottom:10px;">
          <h5>
            <span>💾 Importar do PC ou Pendrive → Nuvem (disponível no Atendimento ao Cliente)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="document.getElementById('pcPendriveFolderInput').click()" title="Selecionar uma pasta no computador ou pendrive para subir todos os arquivos para a nuvem">📁 Importar Pasta (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="document.getElementById('pcPendriveFilesInput').click()" title="Selecionar arquivos individuais no PC ou pendrive para subir para a nuvem">📄 Importar Arquivos (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-info" onclick="trocarSubAbaSecao('atendimento')">📦 Abrir Atendimento ao Cliente</button>
            </div>
          </h5>
          <input id="pcPendriveFolderInput" type="file" webkitdirectory multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <input id="pcPendriveFilesInput" type="file" accept=".txt,.odt,.doc,.docx,.pdf,.png,.jpg,.jpeg,.tif,.tiff,.gif,.webp,.csv" multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.4;">
            Todos os arquivos importados do seu computador ou pendrive são padronizados, salvos na <b>nuvem (Supabase)</b> e ficam imediatamente pesquisáveis e prontos para gerar pacotes <b>.ZIP</b> na aba <b>📦 Atendimento ao Cliente</b>.
          </div>
        </div>
        <div class="gov-card">
          <h5>
            <span>📈 Produtividade Automática da Seção CH-12.2 &amp; Carga de Turnos</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <select id="prodMesEscalaSel" class="inline-input" style="width:140px;" onchange="renderizarProdutividadeComando(this.value)">
                <option value="ALL" ${mes === 'ALL' ? 'selected' : ''}>Escala: Todos</option>
                ${meses.map(ym => `<option value="${ym}" ${mes === ym ? 'selected' : ''}>${ym}</option>`).join('')}
              </select>
              <button type="button" class="btn btn-xs btn-primary" onclick="exportarRelatorioProdutividadeHTML()">📄 Relatório A4 (.HTML)</button>
              <button type="button" class="btn btn-xs btn-success" onclick="exportarRelatorioProdutividadeXLS()">📊 Planilha (.XLS)</button>
            </div>
          </h5>
          <div class="cmd-ops-strip">
            <div class="cmd-ops-tile"><span class="ot-lbl">Auditoria Revisada</span><span class="ot-val">${m.auditRev}/${m.auditTotal}</span><span class="ot-sub">${m.revisores.length} revisor(es) ativo(s)</span></div>
            <div class="cmd-ops-tile"><span class="ot-lbl">Rodadas Processadas</span><span class="ot-val">${m.runsTotal}</span><span class="ot-sub">${m.runsHist} Históricas • ${m.runsWeb} Web</span></div>
            <div class="cmd-ops-tile"><span class="ot-lbl">Acervo Interno</span><span class="ot-val">${m.filesTotal} arq.</span><span class="ot-sub">Avisos: ${m.catCounts.avisos || 0} • MM: ${m.catCounts.meteoromarinha || 0} • SHIP: ${m.catCounts.ship || 0}</span></div>
            <div class="cmd-ops-tile"><span class="ot-lbl">Turnos no Histórico</span><span class="ot-val">${m.histDias}</span><span class="ot-sub">Média checklist: ${m.avgChk}%</span></div>
            <div class="cmd-ops-tile"><span class="ot-lbl">Dias de Escala</span><span class="ot-val">${m.schedDias}</span><span class="ot-sub">${m.militares.length} militar(es) escalado(s)</span></div>
          </div>
        </div>
        <div class="gov-grid-2">
          <div class="gov-card">
            <h5><span>🔎 Revisões Concluídas por Revisor (Auditoria)</span></h5>
            ${m.revisores.length ? `<table class="cmd-risk-table"><thead><tr><th>Revisor</th><th>Avisos</th><th>Meteoro</th><th>Total</th></tr></thead><tbody>${m.revisores.map(r => `<tr><td><b>${escapeHtml(r.nome)}</b></td><td>${r.avisos}</td><td>${r.meteoro}</td><td style="font-weight:800;color:var(--accent);">${r.total}</td></tr>`).join('')}</tbody></table>` : `<div class="empty-state" style="padding:14px;">Nenhuma revisão marcada como concluída na aba Auditoria ainda.</div>`}
          </div>
          <div class="gov-card">
            <h5><span>👥 Carga de Serviços por Militar (${escapeHtml(mes === 'ALL' ? 'Escala Completa' : mes)})</span></h5>
            ${m.militares.length ? `<div style="max-height:310px;overflow:auto;"><table class="cmd-risk-table"><thead><tr><th>Militar</th><th>Noite</th><th>Dia</th><th>Op</th><th>Prev</th><th>Total</th></tr></thead><tbody>${m.militares.map(x => `<tr><td><b>${escapeHtml(x.nome)}</b></td><td>${x.noite}</td><td>${x.dia}</td><td>${x.op}</td><td>${x.prev}</td><td style="font-weight:800;color:var(--accent);">${x.total}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty-state" style="padding:14px;">Sem escalas carregadas para este filtro.</div>`}
          </div>
        </div>`;
    }

    function montarHtmlRelatorioProdutividade(m) {
      return `<div style="max-width:940px;margin:0 auto;font-family:Calibri,Arial,sans-serif;padding:22px;">
        <h1 style="margin:0 0 4px;color:#1b365d;">Relatório de Produtividade — Seção CH-12.2</h1>
        <div style="font-size:11px;color:#475569;margin-bottom:12px;">Emitido em ${new Date().toLocaleString('pt-BR')} • Filtro escala: ${escapeHtml(m.mesFiltro)}</div>
        <p style="font-size:12px;">Auditoria: <b>${m.auditRev}/${m.auditTotal}</b> • Rodadas: <b>${m.runsTotal}</b> (${m.runsHist} Históricas / ${m.runsWeb} Web) • Arquivos internos: <b>${m.filesTotal}</b> • Turnos registrados: <b>${m.histDias}</b> (média ${m.avgChk}%).</p>
        <h2 style="font-size:13px;color:#1b365d;">1. Revisões por Revisor</h2>
        <table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr style="background:#1b365d;color:#fff;"><th style="border:1px solid #cbd5e1;padding:5px;text-align:left;">Revisor</th><th style="border:1px solid #cbd5e1;padding:5px;">Avisos</th><th style="border:1px solid #cbd5e1;padding:5px;">Meteoro</th><th style="border:1px solid #cbd5e1;padding:5px;">Total</th></tr></thead><tbody>${m.revisores.map(r => `<tr><td style="border:1px solid #cbd5e1;padding:5px;">${escapeHtml(r.nome)}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${r.avisos}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${r.meteoro}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;">${r.total}</td></tr>`).join('') || '<tr><td colspan="4" style="padding:6px;text-align:center;">Sem revisões concluídas.</td></tr>'}</tbody></table>
        <h2 style="font-size:13px;color:#1b365d;margin-top:14px;">2. Carga de Serviços por Militar</h2>
        <table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr style="background:#0f766e;color:#fff;"><th style="border:1px solid #cbd5e1;padding:5px;text-align:left;">Militar</th><th style="border:1px solid #cbd5e1;padding:5px;">Noite</th><th style="border:1px solid #cbd5e1;padding:5px;">Dia</th><th style="border:1px solid #cbd5e1;padding:5px;">Op</th><th style="border:1px solid #cbd5e1;padding:5px;">Prev</th><th style="border:1px solid #cbd5e1;padding:5px;">Total</th></tr></thead><tbody>${m.militares.map(x => `<tr><td style="border:1px solid #cbd5e1;padding:5px;">${escapeHtml(x.nome)}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${x.noite}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${x.dia}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${x.op}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${x.prev}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;">${x.total}</td></tr>`).join('')}</tbody></table>
      </div>`;
    }

    function exportarRelatorioProdutividadeHTML() {
      const m = coletarMetricasProdutividade(document.getElementById('prodMesEscalaSel')?.value || 'ALL');
      baixarArquivo(`PRODUTIVIDADE_CH122_${formatDateISO(new Date())}.html`, `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Produtividade CH-12.2</title></head><body>${montarHtmlRelatorioProdutividade(m)}</body></html>`, 'text/html;charset=utf-8');
      mostrarToast('📄 Relatório de Produtividade (.HTML) baixado!');
    }

    function exportarRelatorioProdutividadeXLS() {
      const m = coletarMetricasProdutividade(document.getElementById('prodMesEscalaSel')?.value || 'ALL');
      baixarArquivo(`PRODUTIVIDADE_CH122_${formatDateISO(new Date())}.xls`, `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"></head><body>${montarHtmlRelatorioProdutividade(m)}</body></html>`, 'application/vnd.ms-excel;charset=utf-8');
      mostrarToast('📊 Planilha de Produtividade (.XLS) baixada!');
    }

    // --- 22.7 MÓDULO DE LIÇÕES APRENDIDAS PÓS-INCIDENTES ---
    function renderizarLicoesAprendidas() {
      const box = document.getElementById('secCmdPanelLicoes');
      if (!box) return;
      if (!Array.isArray(sectionData.licoesAprendidas)) sectionData.licoesAprendidas = [];
      const q = normTxtSemAcento(document.getElementById('licSearchIn')?.value || '');
      const fSt = document.getElementById('licFilterSt')?.value || 'ALL';
      const lista = sectionData.licoesAprendidas.filter(it => {
        if (fSt !== 'ALL' && it.status !== fSt) return false;
        if (q && !normTxtSemAcento(`${it.title} ${it.categoria} ${it.causa} ${it.acao} ${it.responsavel}`).includes(q)) return false;
        return true;
      });
      const stCls = s => s === 'IMPLEMENTADA' ? 'st-aprovado' : s === 'EM_CURSO' ? 'st-ajuste' : 'st-pendente';
      const nextLbl = s => s === 'EM_ANALISE' ? '▶️ Iniciar Ação' : s === 'EM_CURSO' ? '✅ Marcar Implementada' : '↺ Reabrir';
      const sevBdg = v => v === 'ALTA' ? '<span class="badge badge-danger">ALTA</span>' : v === 'MEDIA' ? '<span class="badge badge-warn">MÉDIA</span>' : '<span class="badge badge-info">BAIXA</span>';

      box.innerHTML = `
        <div class="gov-card" style="border-color:rgba(16,185,129,0.5);background:rgba(16,185,129,0.08);margin-bottom:10px;">
          <h5>
            <span>💾 Importar do PC ou Pendrive → Nuvem (disponível no Atendimento ao Cliente)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="document.getElementById('pcPendriveFolderInput').click()" title="Selecionar uma pasta no computador ou pendrive para subir todos os arquivos para a nuvem">📁 Importar Pasta (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="document.getElementById('pcPendriveFilesInput').click()" title="Selecionar arquivos individuais no PC ou pendrive para subir para a nuvem">📄 Importar Arquivos (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-info" onclick="trocarSubAbaSecao('atendimento')">📦 Abrir Atendimento ao Cliente</button>
            </div>
          </h5>
          <input id="pcPendriveFolderInput" type="file" webkitdirectory multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <input id="pcPendriveFilesInput" type="file" accept=".txt,.odt,.doc,.docx,.pdf,.png,.jpg,.jpeg,.tif,.tiff,.gif,.webp,.csv" multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.4;">
            Todos os arquivos importados do seu computador ou pendrive são padronizados, salvos na <b>nuvem (Supabase)</b> e ficam imediatamente pesquisáveis e prontos para gerar pacotes <b>.ZIP</b> na aba <b>📦 Atendimento ao Cliente</b>.
          </div>
        </div>
        <div class="gov-card">
          <h5><span>🧠 Registrar Lição Aprendida Pós-Incidente</span><div style="display:flex;gap:5px;"><button type="button" class="btn btn-xs btn-primary" onclick="exportarLicoesAprendidasHTML()">📄 .HTML</button><button type="button" class="btn btn-xs btn-success" onclick="exportarLicoesAprendidasXLS()">📊 .XLS</button></div></h5>
          <div class="form-grid" style="grid-template-columns:1.3fr 0.8fr 0.6fr 0.8fr;margin-bottom:7px;">
            <div class="field"><label>Incidente / Título *</label><input id="licTitleIn" type="text" placeholder="Ex.: Atraso transmissão PORT 18Z por queda SECOM" /></div>
            <div class="field"><label>Categoria</label><select id="licCatIn"><option value="TRANSMISSAO">📡 Transmissão</option><option value="PREVISAO">🌊 Previsão / Aviso</option><option value="CNPA">🚨 Alerta CNPA</option><option value="SISTEMA">⚙️ Rede / Sistema</option><option value="ESCALA">👥 Escala / Turno</option></select></div>
            <div class="field"><label>Severidade</label><select id="licSevIn"><option value="MEDIA">Média</option><option value="ALTA">Alta</option><option value="BAIXA">Baixa</option></select></div>
            <div class="field"><label>Responsável</label><input id="licRespIn" type="text" value="${escapeHtml(obterAutorPadraoUsuario())}" /></div>
          </div>
          <div class="form-grid" style="grid-template-columns:1fr 1fr;margin-bottom:7px;">
            <div class="field"><label>Causa raiz identificada</label><textarea id="licCausaIn" rows="2" placeholder="O que causou o desvio ou incidente..."></textarea></div>
            <div class="field"><label>Ação preventiva / lição aprendida *</label><textarea id="licAcaoIn" rows="2" placeholder="O que a equipe deve fazer para evitar recorrência..."></textarea></div>
          </div>
          <div style="display:flex;justify-content:flex-end;"><button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="adicionarLicaoAprendida()">💾 Registrar Lição</button></div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <input id="licSearchIn" class="inline-input" style="width:240px;" type="text" placeholder="🔍 Filtrar lições aprendidas..." value="${escapeHtml(document.getElementById('licSearchIn')?.value || '')}" oninput="renderizarLicoesAprendidas()" />
          <select id="licFilterSt" class="inline-input" style="width:170px;" onchange="renderizarLicoesAprendidas()">
            <option value="ALL" ${fSt === 'ALL' ? 'selected' : ''}>Todos os status</option>
            <option value="EM_ANALISE" ${fSt === 'EM_ANALISE' ? 'selected' : ''}>Em Análise</option>
            <option value="EM_CURSO" ${fSt === 'EM_CURSO' ? 'selected' : ''}>Em Curso</option>
            <option value="IMPLEMENTADA" ${fSt === 'IMPLEMENTADA' ? 'selected' : ''}>Implementada</option>
          </select>
        </div>
        <div style="display:flex;flex-direction:column;gap:7px;">
          ${!lista.length ? `<div class="empty-state" style="padding:18px;">Nenhuma lição aprendida registrada neste filtro.</div>` : lista.map(it => `
            <div class="gov-item ${stCls(it.status)}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  ${sevBdg(it.severidade)}
                  <strong style="font-size:0.86rem;">${escapeHtml(it.title)}</strong>
                  <span class="badge badge-muted">${escapeHtml(it.categoria)}</span>
                  <span class="badge badge-info">${escapeHtml(it.status)}</span>
                </div>
                <div style="display:flex;gap:4px;">
                  <button type="button" class="btn btn-xs btn-success" onclick="avancarStatusLicaoAprendida('${it.id}')">${nextLbl(it.status)}</button>
                  <button type="button" class="btn btn-xs btn-ghost" onclick="excluirLicaoAprendida('${it.id}')">🗑️</button>
                </div>
              </div>
              <div style="font-size:0.78rem;color:var(--text);"><b>Causa:</b> ${escapeHtml(it.causa || '—')} &nbsp;•&nbsp; <b>Ação preventiva:</b> ${escapeHtml(it.acao || '—')}</div>
              <div style="font-size:0.70rem;color:var(--text-muted);">Responsável: <b>${escapeHtml(it.responsavel || 'Seção')}</b> • ${new Date(it.createdAt || Date.now()).toLocaleString('pt-BR')}</div>
            </div>
          `).join('')}
        </div>`;
    }

    async function adicionarLicaoAprendida() {
      const title = (document.getElementById('licTitleIn')?.value || '').trim();
      const acao = (document.getElementById('licAcaoIn')?.value || '').trim();
      if (!title || !acao) { mostrarToast('⚠️ Preencha Título e Ação Preventiva.'); return; }
      sectionData.licoesAprendidas.unshift({
        id: 'lic_' + Date.now(),
        title,
        categoria: document.getElementById('licCatIn')?.value || 'SISTEMA',
        severidade: document.getElementById('licSevIn')?.value || 'MEDIA',
        responsavel: (document.getElementById('licRespIn')?.value || '').trim() || obterAutorPadraoUsuario(),
        causa: (document.getElementById('licCausaIn')?.value || '').trim(),
        acao,
        status: 'EM_ANALISE',
        createdAt: new Date().toISOString()
      });
      await salvarDadosSecaoNuvem();
      atualizarBadgesGovernanca();
      renderizarLicoesAprendidas();
      mostrarToast('🧠 Lição aprendida registrada!');
    }

    async function avancarStatusLicaoAprendida(id) {
      const it = (sectionData.licoesAprendidas || []).find(x => x.id === id);
      if (!it) return;
      it.status = it.status === 'EM_ANALISE' ? 'EM_CURSO' : it.status === 'EM_CURSO' ? 'IMPLEMENTADA' : 'EM_ANALISE';
      await salvarDadosSecaoNuvem();
      atualizarBadgesGovernanca();
      renderizarLicoesAprendidas();
    }

    function excluirLicaoAprendida(id) {
      abrirConfirmacao('🗑️ Excluir Lição Aprendida', 'Remover este registro?', async () => {
        sectionData.licoesAprendidas = (sectionData.licoesAprendidas || []).filter(x => x.id !== id);
        await salvarDadosSecaoNuvem();
        atualizarBadgesGovernanca();
        renderizarLicoesAprendidas();
      }, 'Excluir', true);
    }

    function exportarLicoesAprendidasHTML() {
      const rows = (sectionData.licoesAprendidas || []).map(it => `<tr><td style="border:1px solid #cbd5e1;padding:5px;"><b>${escapeHtml(it.title)}</b></td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${escapeHtml(it.severidade)}</td><td style="border:1px solid #cbd5e1;padding:5px;">${escapeHtml(it.causa || '—')}</td><td style="border:1px solid #cbd5e1;padding:5px;">${escapeHtml(it.acao || '—')}</td><td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${escapeHtml(it.status)}</td></tr>`).join('');
      baixarArquivo(`LICOES_APRENDIDAS_CH122_${formatDateISO(new Date())}.html`, `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"></head><body style="font-family:Calibri,Arial,sans-serif;padding:22px;"><h1>Registro de Lições Aprendidas — Seção CH-12.2</h1><table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr style="background:#1b365d;color:#fff;"><th style="padding:6px;">Incidente</th><th>Sev.</th><th>Causa Raiz</th><th>Ação Preventiva</th><th>Status</th></tr></thead><tbody>${rows || '<tr><td colspan="5" style="padding:8px;text-align:center;">Sem registros.</td></tr>'}</tbody></table></body></html>`, 'text/html;charset=utf-8');
      mostrarToast('📄 Lições Aprendidas (.HTML) baixado!');
    }

    function exportarLicoesAprendidasXLS() {
      const rows = (sectionData.licoesAprendidas || []).map(it => `<tr><td>${escapeHtml(it.title)}</td><td>${escapeHtml(it.categoria)}</td><td>${escapeHtml(it.severidade)}</td><td>${escapeHtml(it.causa || '')}</td><td>${escapeHtml(it.acao || '')}</td><td>${escapeHtml(it.status)}</td><td>${escapeHtml(it.responsavel || '')}</td></tr>`).join('');
      baixarArquivo(`LICOES_APRENDIDAS_CH122_${formatDateISO(new Date())}.xls`, `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"></head><body><table border="1"><thead><tr><th>Incidente</th><th>Categoria</th><th>Severidade</th><th>Causa</th><th>Ação</th><th>Status</th><th>Responsável</th></tr></thead><tbody>${rows}</tbody></table></body></html>`, 'application/vnd.ms-excel;charset=utf-8');
      mostrarToast('📊 Lições Aprendidas (.XLS) baixado!');
    }

    // --- 22.8 HISTÓRICO DE MUDANÇAS NAS REGRAS, METAS E PROCEDIMENTOS ---
    function registrarMudancaRegraAuto(categoria, titulo, detalhe = '', autor = '', opts = {}) {
      if (!sectionData || typeof sectionData !== 'object') return;
      if (!Array.isArray(sectionData.historicoRegras)) sectionData.historicoRegras = [];
      sectionData.historicoRegras.unshift({
        id: 'reg_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        categoria: categoria || 'Operacional',
        titulo: String(titulo || 'Alteração registrada'),
        detalhe: String(detalhe || ''),
        autor: autor || obterAutorPadraoUsuario(),
        at: new Date().toISOString()
      });
      if (sectionData.historicoRegras.length > 300) sectionData.historicoRegras = sectionData.historicoRegras.slice(0, 300);
      if (typeof salvarDadosSecaoLocal === 'function') salvarDadosSecaoLocal();
      if (opts.save && typeof salvarDadosSecaoNuvem === 'function') salvarDadosSecaoNuvem();
    }

    function trocarSubPainelTarefas(tab, _skipHist = false) {
      if (!_skipHist && tab !== secTarefasInnerTab && typeof registrarPassoNavegacao === 'function') registrarPassoNavegacao();
      secTarefasInnerTab = tab || 'geral';
      document.querySelectorAll('#secTarefasInnerTabs .sec-inner-tab').forEach(b => {
        b.classList.toggle('active', b.dataset.tpanel === secTarefasInnerTab);
      });
      const map = {
        geral: 'secTarefasPanelGeral',
        pastas: 'secTarefasPanelPastas',
        regras: 'secTarefasPanelRegras',
        backup: 'secTarefasPanelBackup',
        audit: 'secTarefasPanelAudit'
      };
      Object.entries(map).forEach(([k, id]) => {
        document.getElementById(id)?.classList.toggle('active', k === secTarefasInnerTab);
      });
      if (secTarefasInnerTab === 'pastas' && typeof renderizarPainelPastasPC === 'function') renderizarPainelPastasPC();
      if (secTarefasInnerTab === 'regras') renderizarHistoricoRegras();
      if (secTarefasInnerTab === 'backup') renderizarPainelBackupNuvem();
      if (secTarefasInnerTab === 'audit' && typeof abrirPainelAuditStorageConteudo === 'function') abrirPainelAuditStorageConteudo();
    }

    function renderizarHistoricoRegras() {
      const box = document.getElementById('secTarefasPanelRegras');
      if (!box) return;
      if (!Array.isArray(sectionData.historicoRegras)) sectionData.historicoRegras = [];
      const lista = sectionData.historicoRegras;
      box.innerHTML = `
        <div class="gov-card" style="border-color:rgba(16,185,129,0.5);background:rgba(16,185,129,0.08);margin-bottom:10px;">
          <h5>
            <span>💾 Importar do PC ou Pendrive → Nuvem (disponível no Atendimento ao Cliente)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="document.getElementById('pcPendriveFolderInput').click()" title="Selecionar uma pasta no computador ou pendrive para subir todos os arquivos para a nuvem">📁 Importar Pasta (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="document.getElementById('pcPendriveFilesInput').click()" title="Selecionar arquivos individuais no PC ou pendrive para subir para a nuvem">📄 Importar Arquivos (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-info" onclick="trocarSubAbaSecao('atendimento')">📦 Abrir Atendimento ao Cliente</button>
            </div>
          </h5>
          <input id="pcPendriveFolderInput" type="file" webkitdirectory multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <input id="pcPendriveFilesInput" type="file" accept=".txt,.odt,.doc,.docx,.pdf,.png,.jpg,.jpeg,.tif,.tiff,.gif,.webp,.csv" multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.4;">
            Todos os arquivos importados do seu computador ou pendrive são padronizados, salvos na <b>nuvem (Supabase)</b> e ficam imediatamente pesquisáveis e prontos para gerar pacotes <b>.ZIP</b> na aba <b>📦 Atendimento ao Cliente</b>.
          </div>
        </div>
        <div class="gov-card">
          <h5><span>📜 Histórico de Mudanças nas Regras, Metas &amp; Procedimentos</span><div style="display:flex;gap:5px;"><button type="button" class="btn btn-xs btn-info" onclick="exportarHistoricoRegrasCSV()">📄 .CSV</button><button type="button" class="btn btn-xs btn-primary" onclick="exportarHistoricoRegrasHTML()">🖨️ .HTML</button></div></h5>
          <div class="form-grid" style="grid-template-columns:0.8fr 1.2fr 0.8fr;margin-bottom:7px;">
            <div class="field"><label>Categoria</label><select id="regCatIn"><option value="Procedimento">📋 Procedimento</option><option value="SGQ / Metas">📊 SGQ / Metas</option><option value="Configurações">⚙️ Configurações</option><option value="Segurança">🔑 Segurança</option><option value="Ordem Permanente">📌 Ordem Permanente</option></select></div>
            <div class="field"><label>Título da mudança *</label><input id="regTitleIn" type="text" placeholder="Ex.: Alterado prazo de verificação do ALERTA CNPA" /></div>
            <div class="field"><label>Autor / Responsável</label><input id="regAutorIn" type="text" value="${escapeHtml(obterAutorPadraoUsuario())}" /></div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <input id="regDetIn" class="inline-input" style="flex:1;" type="text" placeholder="Detalhes ou referência documental (ex.: DET CH-12.2 nº ...)" />
            <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="adicionarMudancaRegraManual()">➕ Registrar</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;max-height:52vh;overflow:auto;">
          ${!lista.length ? `<div class="empty-state" style="padding:18px;">Nenhuma mudança registrada ainda. Alterações em configurações, metas SGQ, despachos do Comando e PIN da seção são logadas automaticamente aqui.</div>` : lista.map(r => `
            <div class="gov-item" style="padding:7px 10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span class="badge badge-info">${escapeHtml(r.categoria)}</span>
                  <strong>${escapeHtml(r.titulo)}</strong>
                </div>
                <div style="display:flex;align-items:center;gap:6px;font-size:0.70rem;color:var(--text-muted);">
                  <span>${escapeHtml(r.autor || 'Sistema')} • ${new Date(r.at || Date.now()).toLocaleString('pt-BR')}</span>
                  <button type="button" class="btn btn-xs btn-ghost" onclick="excluirMudancaRegra('${r.id}')">🗑️</button>
                </div>
              </div>
              ${r.detalhe ? `<div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(r.detalhe)}</div>` : ''}
            </div>
          `).join('')}
        </div>`;
    }

    async function adicionarMudancaRegraManual() {
      const titulo = (document.getElementById('regTitleIn')?.value || '').trim();
      if (!titulo) { mostrarToast('⚠️ Informe o título da mudança.'); return; }
      registrarMudancaRegraAuto(
        document.getElementById('regCatIn')?.value || 'Procedimento',
        titulo,
        (document.getElementById('regDetIn')?.value || '').trim(),
        (document.getElementById('regAutorIn')?.value || '').trim() || obterAutorPadraoUsuario(),
        { save: false }
      );
      await salvarDadosSecaoNuvem();
      renderizarHistoricoRegras();
      mostrarToast('📜 Mudança registrada no histórico!');
    }

    async function excluirMudancaRegra(id) {
      sectionData.historicoRegras = (sectionData.historicoRegras || []).filter(x => x.id !== id);
      await salvarDadosSecaoNuvem();
      renderizarHistoricoRegras();
    }

    function exportarHistoricoRegrasCSV() {
      const lista = sectionData.historicoRegras || [];
      const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = ['DATA;CATEGORIA;TITULO;DETALHE;AUTOR', ...lista.map(r => [new Date(r.at).toLocaleString('pt-BR'), r.categoria, r.titulo, r.detalhe, r.autor].map(esc).join(';'))];
      baixarArquivo(`HISTORICO_REGRAS_CH122_${formatDateISO(new Date())}.csv`, '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
      mostrarToast('📄 Histórico de Regras (.CSV) baixado!');
    }

    function exportarHistoricoRegrasHTML() {
      const rows = (sectionData.historicoRegras || []).map(r => `<tr><td style="border:1px solid #cbd5e1;padding:5px;">${new Date(r.at).toLocaleString('pt-BR')}</td><td style="border:1px solid #cbd5e1;padding:5px;">${escapeHtml(r.categoria)}</td><td style="border:1px solid #cbd5e1;padding:5px;"><b>${escapeHtml(r.titulo)}</b></td><td style="border:1px solid #cbd5e1;padding:5px;">${escapeHtml(r.detalhe || '')}</td><td style="border:1px solid #cbd5e1;padding:5px;">${escapeHtml(r.autor || '')}</td></tr>`).join('');
      baixarArquivo(`HISTORICO_REGRAS_CH122_${formatDateISO(new Date())}.html`, `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"></head><body style="font-family:Calibri,Arial,sans-serif;padding:22px;"><h1>Histórico de Mudanças em Regras e Metas — CH-12.2</h1><table style="width:100%;border-collapse:collapse;font-size:11px;"><thead><tr style="background:#1b365d;color:#fff;"><th style="padding:5px;">Data</th><th>Categoria</th><th>Título</th><th>Detalhe</th><th>Autor</th></tr></thead><tbody>${rows || '<tr><td colspan="5" style="padding:8px;text-align:center;">Sem registros.</td></tr>'}</tbody></table></body></html>`, 'text/html;charset=utf-8');
      mostrarToast('🖨️ Histórico de Regras (.HTML) baixado!');
    }

    // --- 22.9 SISTEMA DE BACKUP EM NUVEM ROBUSTO (SNAPSHOTS VERSIONADOS SUPABASE) ---
    async function listarSnapshotsNuvem(silencioso = false) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return [];
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(CLOUD_BACKUP_ROOM_ID)}&select=state_json,updated_at`, {
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
        });
        if (!r.ok) return cloudSnapshotsCache;
        const rows = await r.json();
        const sj = rows?.[0]?.state_json;
        cloudSnapshotsCache = Array.isArray(sj?.snapshots) ? sj.snapshots : [];
        cloudSnapshotsLoaded = true;
        if (!silencioso) renderizarListaSnapshotsUI();
      } catch (e) {}
      return cloudSnapshotsCache;
    }

    async function criarSnapshotNuvem(rotuloManual = '', silencioso = false) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) {
        if (!silencioso) mostrarToast('⚠️ Supabase não configurado.');
        return false;
      }
      const existing = await listarSnapshotsNuvem(true);
      const cnpaArchive = typeof carregarAcervoCnpa === 'function' ? carregarAcervoCnpa() : { lastNumber: 0, items: [], deletedIds: [] };
      const slimSection = {
        pinHash: sectionData.pinHash || DEFAULT_SECTION_PIN_HASH,
        files: (sectionData.files || []).map(f => ({ ...f, text: String(f.text || '').slice(0, 2000) })),
        runs: sectionData.runs || [],
        tasks: sectionData.tasks || [],
        auditoriaIncorretos: sectionData.auditoriaIncorretos || [],
        manualSgq: normalizarManualSgqObj(sectionData.manualSgq),
        aprovacoesComando: sectionData.aprovacoesComando || [],
        licoesAprendidas: sectionData.licoesAprendidas || [],
        historicoRegras: (sectionData.historicoRegras || []).slice(0, 200),
        updatedAt: sectionData.updatedAt || ''
      };
      const snap = {
        id: 'snap_' + Date.now(),
        label: String(rotuloManual || '').trim() || `Snapshot ${formatDateBR(formatDateISO(new Date()))} ${formatTimeHM(new Date())}`,
        createdAt: new Date().toISOString(),
        by: obterAutorPadraoUsuario(),
        counts: {
          bpmes: (state.bpmes || []).length,
          mural: (state.muralRecados || []).length,
          files: (sectionData.files || []).length,
          runs: (sectionData.runs || []).length,
          audit: (sectionData.auditoriaIncorretos || []).length,
          cnpa: (cnpaArchive.items || []).length
        },
        payload: {
          format: 'SMM_FULL_BACKUP_V2',
          appVersion: 'v28',
          state,
          cnpaArchive,
          sectionData: slimSection
        }
      };
      const nextSnaps = [snap, ...existing].slice(0, 8);
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          }),
          body: JSON.stringify({
            room_id: CLOUD_BACKUP_ROOM_ID,
            state_json: { snapshots: nextSnaps },
            cnpa_json: {},
            history_json: {},
            updated_by: `${SYNC_CLIENT_ID}|${cloudSyncCfg.terminal}`,
            updated_at: new Date().toISOString()
          })
        });
        if (!r.ok) {
          if (!silencioso) mostrarToast(`⚠️ Falha ao gravar snapshot na nuvem (HTTP ${r.status}).`);
          return false;
        }
        cloudSnapshotsCache = nextSnaps;
        cloudSnapshotsLoaded = true;
        if (!silencioso) {
          renderizarListaSnapshotsUI();
          mostrarToast(`☁️ Snapshot "${snap.label}" salvo na nuvem!`);
        }
        return true;
      } catch (e) {
        if (!silencioso) mostrarToast('⚠️ Erro de rede ao gravar snapshot na nuvem.');
        return false;
      }
    }

    function criarSnapshotNuvemRapido() {
      criarSnapshotNuvem(`Snapshot Manual ${formatTimeHM(new Date())}`, false);
    }

    function baixarSnapshotNuvemJSON(snapId) {
      const s = cloudSnapshotsCache.find(x => x.id === snapId);
      if (!s?.payload) return;
      baixarArquivo(`snapshot-${s.id}.json`, JSON.stringify(s.payload, null, 2), 'application/json');
      mostrarToast('💾 Snapshot baixado em .JSON!');
    }

    function restaurarSnapshotNuvem(snapId) {
      const s = cloudSnapshotsCache.find(x => x.id === snapId);
      if (!s?.payload) return;
      abrirConfirmacao(
        '⏪ Restaurar Snapshot da Nuvem',
        `Restaurar "${s.label}" (${new Date(s.createdAt).toLocaleString('pt-BR')})?\n\nOs dados atuais serão substituídos pelos do snapshot.`,
        async () => {
          const p = s.payload;
          if (p.state) state = p.state;
          if (p.cnpaArchive && typeof salvarAcervoCnpa === 'function') salvarAcervoCnpa(p.cnpaArchive);
          if (p.sectionData) {
            sectionData = {
              ...sectionData,
              ...p.sectionData,
              manualSgq: normalizarManualSgqObj(p.sectionData.manualSgq),
              aprovacoesComando: Array.isArray(p.sectionData.aprovacoesComando) ? p.sectionData.aprovacoesComando : [],
              licoesAprendidas: Array.isArray(p.sectionData.licoesAprendidas) ? p.sectionData.licoesAprendidas : [],
              historicoRegras: Array.isArray(p.sectionData.historicoRegras) ? p.sectionData.historicoRegras : []
            };
            await salvarDadosSecaoNuvem();
          }
          salvarEstado();
          renderizarTudo();
          if (sectionUnlocked) renderizarWorkspaceSecao();
          mostrarToast(`⏪ Snapshot "${s.label}" restaurado com sucesso!`);
        },
        'Restaurar Agora',
        true
      );
    }

    function excluirSnapshotNuvem(snapId) {
      abrirConfirmacao('🗑️ Excluir Snapshot', 'Remover este snapshot versionado da nuvem?', async () => {
        const nextSnaps = cloudSnapshotsCache.filter(x => x.id !== snapId);
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          }),
          body: JSON.stringify({
            room_id: CLOUD_BACKUP_ROOM_ID,
            state_json: { snapshots: nextSnaps },
            cnpa_json: {},
            history_json: {},
            updated_by: `${SYNC_CLIENT_ID}|${cloudSyncCfg.terminal}`,
            updated_at: new Date().toISOString()
          })
        });
        if (r.ok) {
          cloudSnapshotsCache = nextSnaps;
          renderizarListaSnapshotsUI();
          mostrarToast('🗑️ Snapshot removido.');
        }
      }, 'Excluir', true);
    }

    function renderizarListaSnapshotsUI() {
      const el = document.getElementById('secCloudSnapshotsList');
      if (!el) return;
      if (!cloudSnapshotsCache.length) {
        el.innerHTML = `<div class="empty-state" style="padding:18px;">Nenhum snapshot versionado na nuvem ainda. Clique em <b>☁️ Criar Snapshot Agora</b> acima.</div>`;
        return;
      }
      el.innerHTML = cloudSnapshotsCache.map(s => {
        const c = s.counts || {};
        return `<div class="snap-row">
          <div>
            <strong style="color:var(--accent);">${escapeHtml(s.label)}</strong>
            <div style="font-size:0.70rem;color:var(--text-muted);margin-top:2px;">
              ${new Date(s.createdAt).toLocaleString('pt-BR')} • por <b>${escapeHtml(s.by || 'Sistema')}</b>
              • BPMEs: ${c.bpmes ?? 0} • Arquivos: ${c.files ?? 0} • Rodadas: ${c.runs ?? 0} • Auditoria: ${c.audit ?? 0} • CNPA: ${c.cnpa ?? 0}
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-warn" onclick="restaurarSnapshotNuvem('${s.id}')">⏪ Restaurar</button>
            <button type="button" class="btn btn-xs btn-info" onclick="baixarSnapshotNuvemJSON('${s.id}')">💾 .JSON</button>
            <button type="button" class="btn btn-xs btn-ghost" onclick="excluirSnapshotNuvem('${s.id}')">🗑️</button>
          </div>
        </div>`;
      }).join('');
    }

    function renderizarPainelBackupNuvem() {
      const box = document.getElementById('secTarefasPanelBackup');
      if (!box) return;
      box.innerHTML = `
        <div class="gov-card" style="border-color:rgba(16,185,129,0.5);background:rgba(16,185,129,0.08);margin-bottom:10px;">
          <h5>
            <span>💾 Importar do PC ou Pendrive → Nuvem (disponível no Atendimento ao Cliente)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="document.getElementById('pcPendriveFolderInput').click()" title="Selecionar uma pasta no computador ou pendrive para subir todos os arquivos para a nuvem">📁 Importar Pasta (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="document.getElementById('pcPendriveFilesInput').click()" title="Selecionar arquivos individuais no PC ou pendrive para subir para a nuvem">📄 Importar Arquivos (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-info" onclick="trocarSubAbaSecao('atendimento')">📦 Abrir Atendimento ao Cliente</button>
            </div>
          </h5>
          <input id="pcPendriveFolderInput" type="file" webkitdirectory multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <input id="pcPendriveFilesInput" type="file" accept=".txt,.odt,.doc,.docx,.pdf,.png,.jpg,.jpeg,.tif,.tiff,.gif,.webp,.csv" multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.4;">
            Todos os arquivos importados do seu computador ou pendrive são padronizados, salvos na <b>nuvem (Supabase)</b> e ficam imediatamente pesquisáveis e prontos para gerar pacotes <b>.ZIP</b> na aba <b>📦 Atendimento ao Cliente</b>.
          </div>
        </div>
        <div class="gov-card">
          <h5><span>☁️ Backup em Nuvem Robusto &amp; Snapshots Versionados (100% Supabase — sem Google Drive)</span><span class="badge badge-success">Até 8 snapshots rotativos</span></h5>
          <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:8px;">
            Salva cópias completas versionadas (Checklist, BPMEs, Mural, Escalas, CNPA, Rodadas, Auditoria, Metas SGQ, Aprovações, Lições e Histórico de Regras) direto na nuvem Supabase, além de exportação/restauração offline em <code>.JSON v2</code>.
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <input id="snapLabelInput" class="inline-input" style="flex:1;min-width:210px;" type="text" placeholder="Rótulo opcional (ex.: Fechamento Dez/2026)" />
            <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="criarSnapshotNuvem(document.getElementById('snapLabelInput')?.value || '', false)">☁️ Criar Snapshot Agora</button>
            <button type="button" class="btn btn-sm btn-info" onclick="exportarBackupCompletoJSON()">💾 Backup Total (.JSON v2)</button>
            <button type="button" class="btn btn-sm" onclick="document.getElementById('importBackupInput').click()">📥 Restaurar .JSON</button>
            <button type="button" class="btn btn-sm" onclick="listarSnapshotsNuvem(false)">↻ Atualizar</button>
          </div>
        </div>
        <div id="secCloudSnapshotsList" style="display:flex;flex-direction:column;gap:7px;"></div>`;
      renderizarListaSnapshotsUI();
      if (!cloudSnapshotsLoaded) listarSnapshotsNuvem(false);
    }

    // --- 22.10 CONECTOR SIMPLES DE PASTAS DO PC / REDE DO TRABALHO (V32: Filtro estrito dos 4 tipos oficiais antes do upload) ---
    const PC_FOLDERS_CFG_KEY = 'smm_pc_folders_cfg_v1';
    const PC_FOLDERS_IDB_NAME = 'smm_local_folders_db_v1';
    const PC_FOLDER_SLOTS = [
      { key: 'avisos', icon: '⚠️', label: 'Avisos de Mau Tempo', hint: 'Somente avisos (.odt, .docx, .doc, .pdf, .txt, .rtf)' },
      { key: 'meteoromarinha', icon: '🌊', label: 'Meteoromarinha', hint: 'Somente boletins M*.odt/.docx/.pdf/.txt' },
      { key: 'ship', icon: '🚢', label: 'Navios / Mensagens SHIP', hint: 'Somente mensagens SHIP/BBXX (.txt, .csv, .log, .odt, .docx)' },
      { key: 'detalhe', icon: '📋', label: 'Detalhe de Serviço', hint: 'Detalhes mensais de Previsores e Equipe (.pdf, .odt, .docx, .csv, .txt)' },
      { key: 'carta_sinotica', icon: '🗺️', label: 'Cartas Sinóticas', hint: 'Somente cartas C+data+hora (.png, .jpg, .gif, .tif, .pdf)' }
    ];
    const PC_SLOT_EXTS = {
      avisos: new Set(['odt', 'docx', 'doc', 'pdf', 'txt', 'rtf', 'html', 'htm']),
      meteoromarinha: new Set(['odt', 'docx', 'pdf', 'txt']),
      ship: new Set(['odt', 'docx', 'txt', 'csv', 'log']),
      detalhe: new Set(['pdf', 'odt', 'docx', 'doc', 'csv', 'txt', 'xls', 'xlsx', 'ods', 'png', 'jpg', 'jpeg']),
      carta_sinotica: new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'tif', 'tiff', 'bmp', 'pdf'])
    };
    const PC_ALLOWED_EXTS = new Set(['odt', 'docx', 'doc', 'txt', 'csv', 'json', 'log', 'pdf', 'rtf', 'html', 'htm', 'xls', 'xlsx', 'ods', 'png', 'jpg', 'jpeg', 'tif', 'tiff', 'gif', 'webp', 'bmp']);
    const PC_FORBIDDEN_NAME_RE = /SENHA|PASSWORD|CREDENCIA|CONTATO|EMAIL|BIZU|FAXINA|EXERC[IÍ]?CIO|MACRO|C[OÓ]DIGO[\s_\-]*FONTE|DIGITADOR|TIMBRE|PASSAGEM|BRIEFING|NOTA[\s_\-]*A?[\s_\-]*IMPRENSA|MODELO|BACKUP|DATAMET|SAFETYNE|SAFETYPO|PORT18|IAC_N|BATHY|PRECIPIT|^XXX|\bXXX\b/i;
    const PC_CARTA_RE = /CARTA|SINOT|^CS[\s_\-.]?\d|^C[\s_\-.]?(?:\d{2}|\d{4})[\s_\-.]?\d{2}[\s_\-.]?\d{2}[\s_\-.]?(?:00|06|12|18)|^S[\s_\-.]?(?:\d{2}|\d{4})[\s_\-.]?\d{2}[\s_\-.]?\d{2}[\s_\-.]?(?:00|06|12|18)|\d{6,8}(?:00|06|12|18)Z?|PRESSAO|SUPERFICIE|ISOBAR|WCHARTS|AS\d{2}/i;
    const PC_OLD_SN_RE = /^SN_(?:201\d|202[0-5])\d{4}_/i;
    const PC_MAX_FILE_BYTES = 10 * 1024 * 1024;
    let pcFolderHandles = {};
    let pcFolderStates = {};
    let pcFoldersIntervalTimer = null;
    let pcFallbackSlotKey = null;
    let pcSyncRunning = false;
    let pcSyncQueue = [];
    let pcSyncCancelRequested = false;
    let pcFoldersLiveLog = [];

    function adicionarLogPastasPC(msg, level = 'info') {
      const ts = new Date().toLocaleTimeString('pt-BR');
      const icon = level === 'err' ? '❌' : level === 'warn' ? '⚠️' : level === 'ok' ? '✅' : 'ℹ️';
      pcFoldersLiveLog.unshift(`[${ts}] ${icon} ${msg}`);
      if (pcFoldersLiveLog.length > 60) pcFoldersLiveLog = pcFoldersLiveLog.slice(0, 60);
      const logEl = document.getElementById('pcFoldersLiveLog');
      if (logEl) logEl.textContent = pcFoldersLiveLog.join('\n');
    }

    function solicitarParadaPastasPC() {
      if (pcSyncRunning) {
        pcSyncCancelRequested = true;
        pcSyncQueue = [];
        adicionarLogPastasPC('Parada solicitada pelo operador — encerrando após o arquivo atual.', 'warn');
        mostrarToast('⏹️ Encerrando varredura após o arquivo atual...');
      }
    }

    function caminhoPassaEscopoAno(relPath, yearScope) {
      if (!yearScope || yearScope === 'ALL') return true;
      const relStr = String(relPath || '');
      const yearsFound = relStr.match(/(?:^|[\\/_\-\s])(19\d{2}|20[0-3]\d)(?:$|[\\/_\-\s])/g);
      if (!yearsFound || !yearsFound.length) return true;
      const nums = yearsFound.map(x => parseInt(x.replace(/\D/g, ''), 10)).filter(n => n >= 1950 && n <= 2035);
      if (!nums.length) return true;
      const yrAtual = new Date().getFullYear();
      // Aceita 2026 em diante automaticamente (e Dezembro/2025 pois integra o 1º TRI SGQ 2026)
      if (yearScope === '2026' || yearScope === 'CUR' || yearScope === 'AUTO_2026_PLUS') {
        if (nums.some(n => n >= 2026 || n >= yrAtual)) return true;
        if (nums.includes(2025) && /(?:^|[\\/_\-\s])(12|dez(?:embro)?)(?:[\\/_\-\s]|$)/i.test(relStr)) return true;
        return false;
      }
      if (yearScope === 'RECENT_2Y') return nums.some(n => n >= Math.min(2025, yrAtual - 1));
      return true;
    }

    function validarArquivoPermitidoSlotPC(fileName, relPath, slotKey, texto = null) {
      if (!slotKey || !PC_SLOT_EXTS[slotKey]) {
        return { ok: false, reason: 'categoria fora dos 5 tipos oficiais' };
      }
      const fn = String(fileName || '');
      const low = fn.toLowerCase();
      const ext = low.includes('.') ? low.split('.').pop() : '';
      if (!PC_SLOT_EXTS[slotKey].has(ext)) {
        return { ok: false, reason: `extensão .${ext || '?'} não permitida para ${slotKey}` };
      }
      const nameNorm = normTxtSemAcento(fn);
      const pathNorm = normTxtSemAcento(String(relPath || fn));
      if (PC_FORBIDDEN_NAME_RE.test(nameNorm) || PC_FORBIDDEN_NAME_RE.test(pathNorm)) {
        return { ok: false, reason: 'documento interno/restrito bloqueado pela política de segurança' };
      }
      if (slotKey !== 'detalhe' && (/ESCALA|DETALHE/.test(nameNorm) || /ESCALA|DETALHE/.test(pathNorm))) {
        return { ok: false, reason: 'arquivo de escala/detalhe deve ir no slot Detalhe de Serviço' };
      }
      if (slotKey === 'avisos' && PC_OLD_SN_RE.test(fn)) {
        return { ok: false, reason: 'modelo antigo SN_ de aviso ignorado' };
      }
      if (slotKey === 'carta_sinotica') {
        if (!PC_CARTA_RE.test(nameNorm) && !PC_CARTA_RE.test(pathNorm)) {
          return { ok: false, reason: 'não reconhecido como Carta Sinótica oficial (padrão C+data+hora)' };
        }
      }
      if (texto !== null) {
        const txtNorm = normTxtSemAcento(texto);
        if (slotKey === 'avisos') {
          if (/AVISO\s+NR\s+XXX|XXX\/(?:XX|20\d{2})/.test(txtNorm)) {
            return { ok: false, reason: 'modelo em branco (XXX) ignorado' };
          }
          const ehAv = /AVISO\s+(?:DE\s+MAU\s+TEMPO|NR|N[ºO.]|\d{1,4}\/\d{2,4})|WARNING\s+NR|GALE\s+WARNING|METAREA\s+V|VENTO\s+FORTE|VENTO\s+MUITO\s+FORTE|MAR\s+GROSSO|MAR\s+MUITO\s+GROSSO|RESSACA|NEVOEIRO|BAIXA\s+VISIBILIDADE|TEMPESTADE|CANCELAMENTO|CANCELA\s+O\s+AVISO/.test(txtNorm + ' ' + nameNorm)
            || /^\d{1,4}[\s_\-](?:20)?\d{2}\b/.test(fn);
          if (!ehAv) return { ok: false, reason: 'conteúdo não reconhecido como Aviso de Mau Tempo' };
        } else if (slotKey === 'meteoromarinha') {
          const ehMet = /METEOROMARINHA|PARTE\s+UM|PARTE\s+DOIS|PARTE\s+TRES|PREVISAO\s+(?:24|48)\s*HORAS|PREVISAO\s+DO\s+TEMPO\s+VALIDA\s+DE/.test(txtNorm + ' ' + nameNorm)
            || /^M\d{6}(?:00|06|12|18)\b/i.test(fn);
          if (!ehMet) return { ok: false, reason: 'conteúdo não reconhecido como boletim Meteoromarinha' };
        } else if (slotKey === 'ship') {
          const ehShip = /\bBBXX\b|\b99\d{3}\s+[1357]\d{4}\b/.test(txtNorm)
            || (/\bSHIP\b|\bNAVIOS\b/.test(nameNorm) && /\b\d{5}\s+\d{5}\b/.test(txtNorm));
          if (!ehShip) return { ok: false, reason: 'conteúdo não reconhecido como mensagem SHIP/BBXX' };
        } else if (slotKey === 'detalhe') {
          const ehDet = /DETALHE|ESCALA|PREVISOR|ANALISTA|OPERADOR|SMM/.test(txtNorm + ' ' + nameNorm + ' ' + pathNorm);
          if (!ehDet) return { ok: false, reason: 'conteúdo não reconhecido como Detalhe de Serviço do SMM' };
        }
      }
      return { ok: true, reason: '' };
    }

    function carregarCfgPastasPC() {
      try {
        const raw = localStorage.getItem(PC_FOLDERS_CFG_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          if (p && typeof p === 'object') {
            return {
              intervalMin: Number(p.intervalMin) || 0,
              fixedTimes: typeof p.fixedTimes === 'string' ? p.fixedTimes : '08:00, 14:00, 20:00',
              yearScope: typeof p.yearScope === 'string' ? p.yearScope : '2026',
              autoCompare: p.autoCompareV44OptIn === true && p.autoCompare === true,
              autoCompareV44OptIn: p.autoCompareV44OptIn === true,
              lastRunAt: p.lastRunAt || '',
              lastSummary: p.lastSummary || '',
              lastFixedRunMap: (p.lastFixedRunMap && typeof p.lastFixedRunMap === 'object') ? p.lastFixedRunMap : {},
              seenFiles: (p.seenFiles && typeof p.seenFiles === 'object') ? p.seenFiles : {},
              slotMeta: (p.slotMeta && typeof p.slotMeta === 'object') ? p.slotMeta : {}
            };
          }
        }
      } catch (e) {}
      return { intervalMin: 15, fixedTimes: '08:00, 14:00, 20:00', yearScope: '2026', autoCompare: false, autoCompareV44OptIn: false, lastRunAt: '', lastSummary: '', lastFixedRunMap: {}, seenFiles: {}, slotMeta: {} };
    }

    function salvarCfgPastasPC(cfg) {
      try {
        const keys = Object.keys(cfg.seenFiles || {});
        if (keys.length > 5000) {
          const trimmed = {};
          keys.slice(-3500).forEach(k => { trimmed[k] = cfg.seenFiles[k]; });
          cfg.seenFiles = trimmed;
        }
        localStorage.setItem(PC_FOLDERS_CFG_KEY, JSON.stringify(cfg));
      } catch (e) {}
    }

    function abrirIdbPastasPC() {
      return new Promise(resolve => {
        try {
          if (!window.indexedDB) { resolve(null); return; }
          const req = window.indexedDB.open(PC_FOLDERS_IDB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains('handles')) db.createObjectStore('handles');
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
      });
    }

    async function idbSalvarHandlePasta(slotKey, handle) {
      const db = await abrirIdbPastasPC();
      if (!db) return;
      return new Promise(resolve => {
        try {
          const tx = db.transaction('handles', 'readwrite');
          tx.objectStore('handles').put(handle, slotKey);
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => { db.close(); resolve(); };
        } catch (e) { try { db.close(); } catch (e2) {} resolve(); }
      });
    }

    async function idbRemoverHandlePasta(slotKey) {
      const db = await abrirIdbPastasPC();
      if (!db) return;
      return new Promise(resolve => {
        try {
          const tx = db.transaction('handles', 'readwrite');
          tx.objectStore('handles').delete(slotKey);
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => { db.close(); resolve(); };
        } catch (e) { try { db.close(); } catch (e2) {} resolve(); }
      });
    }

    async function idbCarregarTodosHandlesPastas() {
      const db = await abrirIdbPastasPC();
      if (!db) return {};
      return new Promise(resolve => {
        try {
          const out = {};
          const tx = db.transaction('handles', 'readonly');
          const req = tx.objectStore('handles').openCursor();
          req.onsuccess = e => {
            const cur = e.target.result;
            if (cur) { out[cur.key] = cur.value; cur.continue(); }
            else { db.close(); resolve(out); }
          };
          req.onerror = () => { db.close(); resolve(out); };
        } catch (e) { try { db.close(); } catch (e2) {} resolve({}); }
      });
    }

    function atualizarBadgesPastasPC() {
      const cfg = carregarCfgPastasPC();
      const linked = PC_FOLDER_SLOTS.filter(s => !!pcFolderHandles[s.key] || !!cfg.slotMeta?.[s.key]?.name).length;
      const b1 = document.getElementById('secPcFoldersBadge');
      if (b1) {
        b1.textContent = `${linked}/${PC_FOLDER_SLOTS.length}`;
        b1.className = linked > 0 ? 'badge badge-success' : 'badge badge-muted';
      }
      const b2 = document.getElementById('secPcFoldersTabBadge');
      if (b2) {
        b2.style.display = linked > 0 ? 'inline-flex' : 'none';
        b2.textContent = String(linked);
        b2.className = linked > 0 ? 'badge badge-success' : 'badge badge-muted';
      }
    }

    function abrirConfigPastasPC() {
      trocarSubAbaSecao('tarefas');
      trocarSubPainelTarefas('pastas');
    }

    function registrarMetaRemotaSlotPC(slotKey, metaPatch = {}) {
      try {
        if (!sectionData.pcFoldersRemoteMeta || typeof sectionData.pcFoldersRemoteMeta !== 'object') {
          sectionData.pcFoldersRemoteMeta = {};
        }
        const prev = sectionData.pcFoldersRemoteMeta[slotKey] || {};
        sectionData.pcFoldersRemoteMeta[slotKey] = {
          ...prev,
          ...metaPatch,
          terminal: metaPatch.terminal || obterAutorPadraoUsuario(),
          updatedAt: new Date().toISOString()
        };
      } catch (e) {}
    }

    function registrarStatusRemotoPastasPC(summary, importedCount, errorsCount) {
      try {
        if (!Array.isArray(sectionData.pcFoldersRemoteLog)) sectionData.pcFoldersRemoteLog = [];
        const cfg = carregarCfgPastasPC();
        const linked = PC_FOLDER_SLOTS.filter(s => !!pcFolderHandles[s.key] || !!cfg.slotMeta?.[s.key]?.name).length;
        const ua = navigator.userAgent || '';
        const browser = ua.includes('Edg/') ? 'Edge' : ua.includes('Chrome/') ? 'Chrome' : ua.includes('Firefox/') ? 'Firefox' : 'Navegador';
        sectionData.pcFoldersRemoteLog.unshift({
          at: new Date().toISOString(),
          terminal: obterAutorPadraoUsuario(),
          browser,
          summary: String(summary || ''),
          imported: Number(importedCount) || 0,
          errors: Number(errorsCount) || 0,
          slotsLinked: linked
        });
        if (sectionData.pcFoldersRemoteLog.length > 10) sectionData.pcFoldersRemoteLog = sectionData.pcFoldersRemoteLog.slice(0, 10);
      } catch (e) {}
    }

    async function inicializarPastasLocaisPC() {
      try {
        pcFolderHandles = await idbCarregarTodosHandlesPastas();
        for (const s of PC_FOLDER_SLOTS) {
          const h = pcFolderHandles[s.key];
          if (h && h.queryPermission) {
            try {
              const perm = await h.queryPermission({ mode: 'read' });
              pcFolderStates[s.key] = perm === 'granted' ? 'ok' : 'needs_auth';
            } catch (e) { pcFolderStates[s.key] = 'needs_auth'; }
          }
        }
      } catch (e) {
        adicionarLogPastasPC(`Falha ao ler IndexedDB local: ${e?.message || e}`, 'warn');
      }
      atualizarBadgesPastasPC();
      reagendarVarreduraPastasPC();
    }

    function reagendarVarreduraPastasPC() {
      if (pcFoldersIntervalTimer) { clearInterval(pcFoldersIntervalTimer); pcFoldersIntervalTimer = null; }
      const cfg = carregarCfgPastasPC();
      if (cfg.intervalMin > 0) {
        pcFoldersIntervalTimer = setInterval(() => {
          sincronizarPastasLocaisPC(null, true);
        }, Math.max(2, cfg.intervalMin) * 60000);
      }
    }

    function verificarAgendamentoPastasPC() {
      const cfg = carregarCfgPastasPC();
      if (!Object.keys(pcFolderHandles).length) return;
      const now = new Date();
      const hoje = formatDateISO(now);
      const hm = formatTimeHM(now);
      const horarios = String(cfg.fixedTimes || '').split(/[;,]/).map(s => s.trim()).filter(s => /^\d{2}:\d{2}$/.test(s));
      if (!horarios.includes(hm)) return;
      const chave = `${hoje}|${hm}`;
      if (cfg.lastFixedRunMap?.[chave]) return;
      cfg.lastFixedRunMap = { ...(cfg.lastFixedRunMap || {}), [chave]: true };
      salvarCfgPastasPC(cfg);
      sincronizarPastasLocaisPC(null, true);
    }

    function importarPastaModoRede(slotKey) {
      pcFallbackSlotKey = slotKey;
      const inp = document.getElementById('pcFolderFallbackInput');
      if (inp) {
        inp.value = '';
        adicionarLogPastasPC(`Abrindo seletor compatível de rede para "${slotKey}"...`);
        inp.click();
      }
    }

    function enfileirarSyncSlotPC(slotKey) {
      if (slotKey && !pcSyncQueue.includes(slotKey)) pcSyncQueue.push(slotKey);
      if (!pcSyncRunning) {
        const next = pcSyncQueue.shift();
        if (next) sincronizarPastasLocaisPC(next, false);
      } else {
        adicionarLogPastasPC(`Slot "${slotKey}" adicionado à fila (posição ${pcSyncQueue.length}).`);
      }
    }

    async function vincularPastaLocalPC(slotKey) {
      if (!window.showDirectoryPicker) {
        adicionarLogPastasPC('Navegador sem showDirectoryPicker — usando Modo Rede compatível.', 'warn');
        importarPastaModoRede(slotKey);
        return;
      }
      try {
        const handle = await window.showDirectoryPicker({ mode: 'read' });
        pcFolderHandles[slotKey] = handle;
        pcFolderStates[slotKey] = 'ok';
        await idbSalvarHandlePasta(slotKey, handle);
        const cfg = carregarCfgPastasPC();
        cfg.slotMeta[slotKey] = { name: handle.name, linkedAt: new Date().toISOString(), lastCount: 0, mode: 'linked' };
        salvarCfgPastasPC(cfg);
        registrarMetaRemotaSlotPC(slotKey, { name: handle.name, mode: 'linked', status: 'ok', lastSyncAt: new Date().toISOString() });
        salvarDadosSecaoNuvem().catch(() => {});
        atualizarBadgesPastasPC();
        adicionarLogPastasPC(`Pasta "${handle.name}" vinculada em "${slotKey}". Entrando na fila de leitura...`, 'ok');
        renderizarPainelPastasPC();
        mostrarToast(`🖥️ Pasta "${handle.name}" vinculada! Lendo arquivos...`);
        enfileirarSyncSlotPC(slotKey);
      } catch (e) {
        if (e?.name === 'AbortError') return;
        const msg = `${e?.name || 'Erro'}: ${e?.message || 'pasta bloqueada pelo navegador'}`;
        adicionarLogPastasPC(`showDirectoryPicker falhou em "${slotKey}" (${msg}). Use "📁 Importar da Rede".`, 'err');
        pcFolderStates[slotKey] = 'err';
        renderizarPainelPastasPC();
        registrarStatusRemotoPastasPC(`Bloqueio em "${slotKey}": ${msg}`, 0, 1);
        salvarDadosSecaoNuvem().catch(() => {});
        abrirConfirmacao(
          '⚠️ Pasta de rede bloqueada pelo vínculo automático',
          `O Chrome/Edge bloqueou o vínculo automático nesta pasta (${msg}).\n\nIsso é comum em caminhos de rede (\\servidor\\... ou Z:\\). Deseja abrir agora pelo Modo Rede compatível (importa todas as subpastas normalmente)?`,
          () => importarPastaModoRede(slotKey),
          '📁 Importar da Rede',
          false
        );
      }
    }

    async function importarArquivoParaBancoSecao(file, relPath, slotKey, cfg, refBase, autor, opts = {}) {
      const sk = `${slotKey}|${relPath}|${file.size}|${file.lastModified}`;
      const chkPre = validarArquivoPermitidoSlotPC(file.name, relPath, slotKey, null);
      if (!chkPre.ok) {
        cfg.seenFiles[sk] = '__SKIPPED__';
        adicionarLogPastasPC(`Bloqueado localmente (${chkPre.reason}): ${relPath}`, 'warn');
        return { ok: false, skipped: true, reason: chkPre.reason, cloudSaved: false, errMsg: '' };
      }
      const texto = await extrairTextoDeArquivoAnexado(file);
      const chkPos = validarArquivoPermitidoSlotPC(file.name, relPath, slotKey, texto);
      if (!chkPos.ok) {
        cfg.seenFiles[sk] = '__SKIPPED__';
        adicionarLogPastasPC(`Bloqueado localmente (${chkPos.reason}): ${relPath}`, 'warn');
        return { ok: false, skipped: true, reason: chkPos.reason, cloudSaved: false, errMsg: '' };
      }
      const info = classificarERenomearArquivoInteligente(file, texto, slotKey, refBase, {
        modoAcervo: slotKey === 'carta_sinotica',
        relPath,
        fromFolderImport: true
      });
      if (info.category === 'avisos' && info.isTemplate) {
        cfg.seenFiles[sk] = '__SKIPPED__';
        adicionarLogPastasPC(`Ignorado automaticamente (modelo em branco / fraseologia de aviso): ${relPath}`, 'warn');
        return { ok: false, skipped: true, reason: 'modelo em branco de aviso', cloudSaved: false, errMsg: '' };
      }
      if (info.acervoPertence === false) {
        cfg.seenFiles[sk] = '__SKIPPED__';
        adicionarLogPastasPC(`Bloqueado (fora do acervo SMM: ${info.acervoMotivo || 'não reconhecido'}): ${relPath}`, 'warn');
        return { ok: false, skipped: true, reason: info.acervoMotivo || 'fora do acervo SMM', cloudSaved: false, errMsg: '' };
      }
      if (!PC_SLOT_EXTS[info.category]) {
        cfg.seenFiles[sk] = '__SKIPPED__';
        adicionarLogPastasPC(`Bloqueado localmente (classificado como "${info.category}", fora dos 5 tipos oficiais): ${relPath}`, 'warn');
        return { ok: false, skipped: true, reason: 'categoria fora dos 5 tipos oficiais', cloudSaved: false, errMsg: '' };
      }
      const ab = (file && typeof file.arrayBuffer === 'function') ? await file.arrayBuffer() : null;
      let abUploadFinal = ab;
      let uploadMime = file.type || 'application/octet-stream';
      let uploadSize = file.size || 0;
      if (info.category === 'carta_sinotica' && abUploadFinal && typeof otimizarCartaSinoticaSePesadaSMM === 'function') {
        const optC = await otimizarCartaSinoticaSePesadaSMM(file, abUploadFinal);
        if (optC?.compressed && optC.bytes?.byteLength) {
          abUploadFinal = optC.bytes.buffer.slice(optC.bytes.byteOffset, optC.bytes.byteOffset + optC.bytes.byteLength);
          uploadMime = optC.mime || uploadMime;
          uploadSize = optC.bytes.byteLength;
          info.fileName = info.fileName.replace(/\.[^.]+$/, `.${optC.ext}`);
        }
      }
      const normTextoNovo = sanitizarTextoJsonb(texto || '', info.category === 'carta_sinotica' ? 600 : Number.MAX_SAFE_INTEGER);
      const contentHash = (typeof calcularHashConteudoArquivoSMM === 'function')
        ? calcularHashConteudoArquivoSMM(abUploadFinal || ab, normTextoNovo)
        : '';
      const ymNovo = String(info.refDate || '').slice(0, 7);
      const candKey = (typeof chaveDedupArquivoV49 === 'function')
        ? chaveDedupArquivoV49({ category: info.category, refDate: info.refDate, fileName: info.fileName, originalName: info.originalName })
        : '';
      const dupIdx = (sectionData.files || []).findIndex(ex =>
        ex && ex.category === info.category && (
          (ex.fileName === info.fileName && ex.refDate === info.refDate) ||
          ex.fileName === info.fileName ||
          (candKey && typeof chaveDedupArquivoV49 === 'function' && chaveDedupArquivoV49(ex) === candKey) ||
          (contentHash && ex.contentHash && ex.contentHash === contentHash && String(ex.refDate || '').slice(0, 7) === ymNovo)
        )
      );

      if (dupIdx >= 0) {
        const ex = sectionData.files[dupIdx];
        let ehIdentico = false;
        if (ex.contentHash && contentHash) {
          ehIdentico = (ex.contentHash === contentHash);
        } else if (ex.text && normTextoNovo) {
          ehIdentico = (ex.text === normTextoNovo) && (!ex.size || Number(ex.size) === Number(file.size || 0));
        } else {
          ehIdentico = (Number(ex.size || 0) > 0 && Number(ex.size) === Number(file.size || 0));
        }
        if (ehIdentico) {
          if (!ex.contentHash && contentHash) {
            ex.contentHash = contentHash;
            if (typeof sincronizarHashBackfillPastaCompV49 === 'function') {
              sincronizarHashBackfillPastaCompV49(info.category, String(ex.refDate || info.refDate || '').slice(0, 7));
            }
          }
          cfg.seenFiles[sk] = ex.fileName || info.fileName;
          adicionarLogPastasPC(`Descartado (arquivo idêntico já existe no acervo): ${info.fileName}`, 'info');
          return { ok: true, skipped: false, duplicateDiscarded: true, cloudSaved: true, errMsg: '', category: info.category, fileName: ex.fileName || info.fileName };
        }
      }

      const oldDocKey = dupIdx >= 0 ? sectionData.files[dupIdx].docKey : null;
      const oldStoragePath = dupIdx >= 0 ? (sectionData.files[dupIdx].storagePath || '') : '';
      const ts = Date.now() + Math.floor(Math.random() * 999);
      const slug = info.fileName.replace(/[^\w.\-]/g, '_').slice(0, 60);
      const docKey = `sec-${info.category}-${info.refDate}-${slug}-${ts}`;

      let cloudSaved = false;
      let storagePath = '';
      let storageProvider = '';
      let errMsg = '';
      if (cloudSyncCfg?.url && cloudSyncCfg?.anonKey) {
        try {
          const abUpload = abUploadFinal || ab || (typeof file.arrayBuffer === 'function' ? await file.arrayBuffer() : null);
          if (abUpload) {
            if (typeof uploadArquivoStorageOuLegadoSMM === 'function') {
              const up = await uploadArquivoStorageOuLegadoSMM('secao', docKey, abUpload, info.fileName, uploadMime, SECTION_ROOM_ID, autor);
              cloudSaved = up.ok;
              storagePath = up.storagePath || '';
              storageProvider = up.storageMode || '';
              if (!up.ok) errMsg = up.error || `Falha ao enviar ${info.fileName}`;
              if (cloudSaved && oldDocKey && oldDocKey !== docKey && typeof excluirArquivoStorageOuLegadoSMM === 'function') {
                excluirArquivoStorageOuLegadoSMM(oldDocKey, oldStoragePath, sectionData.files[dupIdx]?.storageProvider || '').catch(() => {});
              }
            } else {
              const b64 = arrayBufferParaBase64(abUpload);
              const rDoc = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?on_conflict=doc_key`, {
                method: 'POST',
                headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
                  'Content-Type': 'application/json',
                  'Prefer': 'resolution=merge-duplicates,return=minimal'
                }),
                body: JSON.stringify({
                  doc_key: docKey,
                  room_id: SECTION_ROOM_ID,
                  file_name: info.fileName,
                  mime_type: uploadMime,
                  data_base64: b64,
                  uploaded_by: autor,
                  uploaded_at: new Date().toISOString()
                })
              });
              cloudSaved = rDoc.ok;
              if (cloudSaved) storageProvider = 'legacy_db';
              if (!rDoc.ok) errMsg = `HTTP ${rDoc.status} ao enviar ${info.fileName}`;
            }
          }
        } catch (e) {
          errMsg = `Erro de rede ao enviar ${info.fileName}: ${e?.message || e}`;
        }
      }

      const novoObj = {
        id: 'sf_' + ts, docKey, storagePath, ...(storageProvider ? { storageProvider } : {}), contentHash,
        refDate: info.refDate, category: info.category, fileName: info.fileName,
        originalName: info.originalName, targetFolder: info.targetFolder,
        sourceSubfolder: info.sourceSubfolder || '',
        detectedMeta: info.detectedMeta, numAviso: info.numAviso || '',
        tipoAviso: info.tipoAviso || '',
        areasDetectadas: info.areasDetectadas || [],
        isTemplate: Boolean(info.isTemplate),
        mimeType: file.type || 'application/octet-stream',
        size: file.size || 0, text: normTextoNovo,
        cloudSaved, uploadedBy: `${autor} (${opts.modoRede ? 'Rede' : 'Pasta PC'})`, uploadedAt: new Date().toISOString()
      };
      if (dupIdx >= 0) sectionData.files.splice(dupIdx, 1, novoObj);
      else sectionData.files.unshift(novoObj);

      if (typeof invalidarHashPastaCompV49 === 'function' && ymNovo) {
        invalidarHashPastaCompV49(info.category, ymNovo);
      }
      cfg.seenFiles[sk] = info.fileName;
      return { ok: true, skipped: false, duplicateDiscarded: false, cloudSaved, errMsg, category: info.category, fileName: info.fileName };
    }

    async function importarPastaFallbackSlot(inputEl) {
      const slotKey = pcFallbackSlotKey || 'auto';
      pcFallbackSlotKey = null;
      const rawFiles = Array.from(inputEl?.files || []);
      if (inputEl) inputEl.value = '';
      if (!rawFiles.length) return;
      if (slotKey === 'auto') {
        await enviarAnexosServico('auto', { files: rawFiles, value: '' }, true, { modoAcervo: true, fromFolderImport: true });
        return;
      }

      const cfg = carregarCfgPastasPC();
      const prog = document.getElementById('pcFoldersProgress');
      let bloqueadosPre = 0;
      const filtrados = rawFiles.filter(f => {
        const rel = f.webkitRelativePath || f.name;
        const low = String(f.name || '').toLowerCase();
        if (low.startsWith('~$') || low.startsWith('.') || /^xxx/i.test(low) || low === 'thumbs.db' || low === 'desktop.ini') { bloqueadosPre++; return false; }
        if (!caminhoPassaEscopoAno(rel, cfg.yearScope)) return false;
        if (!(f.size > 0 && f.size <= PC_MAX_FILE_BYTES)) return false;
        const chk = validarArquivoPermitidoSlotPC(f.name, rel, slotKey, null);
        if (!chk.ok) { bloqueadosPre++; return false; }
        return true;
      }).sort((a, b) => String(b.webkitRelativePath || b.name).localeCompare(String(a.webkitRelativePath || a.name)));

      const folderName = (rawFiles[0]?.webkitRelativePath || '').split('/')[0] || slotKey;
      adicionarLogPastasPC(`Modo Rede ("${folderName}"): ${rawFiles.length} encontrados → ${filtrados.length} permitidos no escopo "${cfg.yearScope}" (${bloqueadosPre} bloqueado(s) pelo filtro estrito).`);
      if (!filtrados.length) {
        mostrarToast(`⚠️ Nenhum arquivo oficial compatível encontrado para "${slotKey}" (${bloqueadosPre} bloqueados fora do padrão).`);
        if (prog) { prog.classList.add('visible'); prog.textContent = `⚠️ 0 arquivo(s) permitidos em "${folderName}" (${bloqueadosPre} bloqueados pelo filtro estrito; escopo: ${cfg.yearScope}).`; }
        return;
      }

      pcSyncRunning = true;
      pcSyncCancelRequested = false;
      renderizarPainelPastasPC();

      const autor = obterAutorPadraoUsuario();
      const refBase = state.serviceDate || formatDateISO(new Date());
      let imp = 0, erros = 0, pulados = 0, bloqueadosPos = bloqueadosPre, dispararAv = false, dispararMm = false;
      const novos = filtrados.filter(f => {
        const rel = f.webkitRelativePath || f.name;
        const sk = `${slotKey}|${rel}|${f.size}|${f.lastModified}`;
        if (cfg.seenFiles[sk]) { pulados++; return false; }
        return true;
      }).slice(0, 5000);

      if (typeof iniciarHudProgressoSMM === 'function') {
        iniciarHudProgressoSMM('pc_rede', {
          title: `📂 Importando Subpastas ("${folderName}")`,
          step: `Preparando ${novos.length} arquivo(s)...`,
          current: 0,
          total: Math.max(1, novos.length)
        });
      }
      try {
        for (let i = 0; i < novos.length; i++) {
          if (pcSyncCancelRequested) break;
          const f = novos[i];
          const rel = f.webkitRelativePath || f.name;
          if (prog) { prog.classList.add('visible'); prog.textContent = `⏳ Importando da Rede (${i + 1}/${novos.length}): ${rel}`; }
          if (typeof atualizarHudProgressoSMM === 'function') {
            atualizarHudProgressoSMM('pc_rede', { current: i + 1, total: novos.length, step: rel });
          }
          try {
            const res = await importarArquivoParaBancoSecao(f, rel, slotKey, cfg, refBase, autor, { modoRede: true });
            if (res.skipped) { bloqueadosPos++; continue; }
            if (res.duplicateDiscarded) { pulados++; continue; }
            imp++;
            if (!res.cloudSaved && res.errMsg) { erros++; adicionarLogPastasPC(res.errMsg, 'warn'); }
            if (res.category === 'avisos') dispararAv = true;
            if (res.category === 'meteoromarinha') dispararMm = true;
            if (res.category === 'ship') { dispararAv = true; dispararMm = true; }
            if (imp % 20 === 0) {
              salvarCfgPastasPC(cfg);
              const okIdx = await salvarDadosSecaoNuvem({ skipMerge: true, isCheckpoint: true, silent: true });
              if (!okIdx) {
                erros++;
                adicionarLogPastasPC(`Alerta: falha ao atualizar índice na nuvem após ${imp} arquivo(s).`, 'err');
              }
            }
          } catch (e) {
            erros++;
            adicionarLogPastasPC(`Falha em ${rel}: ${e?.message || e}`, 'err');
          }
          if (i % 4 === 0 && typeof smmYieldMainThread === 'function') await smmYieldMainThread();
        }
      } finally {
        if (typeof finalizarHudProgressoSMM === 'function') finalizarHudProgressoSMM('pc_rede');
      }

      cfg.slotMeta[slotKey] = {
        name: folderName,
        mode: 'network',
        lastCount: (cfg.slotMeta?.[slotKey]?.lastCount || 0) + imp,
        totalSeen: filtrados.length,
        lastSyncAt: new Date().toISOString()
      };
      registrarMetaRemotaSlotPC(slotKey, {
        name: folderName,
        mode: 'network',
        status: 'ok',
        lastCount: cfg.slotMeta[slotKey].lastCount,
        totalSeen: filtrados.length,
        lastSyncAt: cfg.slotMeta[slotKey].lastSyncAt
      });
      cfg.lastRunAt = new Date().toISOString();
      cfg.lastSummary = `Modo Rede "${folderName}": ${imp} novo(s), ${bloqueadosPos} bloqueado(s), ${pulados} já salvos${erros ? `, ${erros} alerta(s)` : ''}`;
      salvarCfgPastasPC(cfg);
      pcSyncRunning = false;
      pcSyncCancelRequested = false;
      registrarStatusRemotoPastasPC(cfg.lastSummary, imp, erros);
      const okFinal = await salvarDadosSecaoNuvem();
      if (!okFinal) {
        erros++;
        adicionarLogPastasPC('Alerta: falha ao gravar resumo final no Supabase — tente "🔄 Reindexar da Nuvem".', 'err');
      }
      if (sectionUnlocked) renderizarWorkspaceSecao();
      if (imp > 0 && cfg.autoCompare) {
        const querAv = Boolean(dispararAv && (sectionData.files || []).some(f => f.category === 'avisos'));
        const querMm = Boolean(dispararMm && (sectionData.files || []).some(f => f.category === 'meteoromarinha'));
        if (querAv || querMm) {
          if (typeof agendarComparacaoIncrementalAutoSMM === 'function') {
            agendarComparacaoIncrementalAutoSMM({ avisos: querAv, meteoro: querMm, motivo: 'Pastas do PC (Rede)' });
          } else {
            if (querAv) executarComparacaoAvisosWeb(true);
            if (querMm) executarComparacaoMeteoroWeb(true);
          }
        }
      }
      adicionarLogPastasPC(cfg.lastSummary, erros ? 'warn' : 'ok');
      renderizarPainelPastasPC();
      atualizarBadgesPastasPC();
      mostrarToast(`✅ ${cfg.lastSummary}`);
    }

    async function desvincularPastaLocalPC(slotKey) {
      delete pcFolderHandles[slotKey];
      delete pcFolderStates[slotKey];
      await idbRemoverHandlePasta(slotKey);
      const cfg = carregarCfgPastasPC();
      delete cfg.slotMeta[slotKey];
      salvarCfgPastasPC(cfg);
      atualizarBadgesPastasPC();
      renderizarPainelPastasPC();
      mostrarToast('Pasta desvinculada deste computador.');
    }

    async function lerArquivosRecursivoHandle(dirHandle, prefix = '', depth = 0, out = [], yearScope = '2026', onProgress = null, slotKey = null) {
      if (!dirHandle || depth > 12 || out.length >= 10000 || pcSyncCancelRequested) return out;
      const dirs = [];
      const files = [];
      try {
        for await (const [name, entry] of dirHandle.entries()) {
          if (pcSyncCancelRequested) break;
          const low = name.toLowerCase();
          if (low.startsWith('~$') || low.startsWith('.') || /^xxx/i.test(low) || low === 'thumbs.db' || low === 'desktop.ini') continue;
          if (entry.kind === 'directory') dirs.push([name, entry]);
          else if (entry.kind === 'file') files.push([name, entry]);
        }
      } catch (e) {
        adicionarLogPastasPC(`Erro lendo pasta "${prefix || dirHandle.name}": ${e?.name || ''} ${e?.message || e}`, 'err');
        return out;
      }

      // Ordem decrescente: prioriza anos e meses mais recentes (2026 -> 2025 -> ...)
      dirs.sort((a, b) => b[0].localeCompare(a[0], 'pt-BR', { numeric: true }));
      files.sort((a, b) => b[0].localeCompare(a[0], 'pt-BR', { numeric: true }));

      for (const [name, entry] of files) {
        if (out.length >= 10000 || pcSyncCancelRequested) break;
        const rel = prefix ? `${prefix}/${name}` : name;
        if (!caminhoPassaEscopoAno(rel, yearScope)) continue;
        if (slotKey) {
          if (!validarArquivoPermitidoSlotPC(name, rel, slotKey, null).ok) continue;
        } else {
          const low = name.toLowerCase();
          const ext = low.includes('.') ? low.split('.').pop() : '';
          if (!PC_ALLOWED_EXTS.has(ext)) continue;
        }
        try {
          const file = await entry.getFile();
          if (file.size > 0 && file.size <= PC_MAX_FILE_BYTES) out.push({ file, relPath: rel });
        } catch (e) {
          adicionarLogPastasPC(`Não foi possível abrir "${rel}": ${e?.message || e}`, 'warn');
        }
      }

      for (const [name, entry] of dirs) {
        if (out.length >= 10000 || pcSyncCancelRequested) break;
        const rel = prefix ? `${prefix}/${name}` : name;
        if (!caminhoPassaEscopoAno(rel, yearScope)) {
          continue;
        }
        if (onProgress) onProgress(rel, out.length);
        await lerArquivosRecursivoHandle(entry, rel, depth + 1, out, yearScope, onProgress, slotKey);
      }
      return out;
    }

    async function sincronizarPastasLocaisPC(onlySlotKey = null, silencioso = false) {
      if (pcSyncRunning) {
        if (onlySlotKey) enfileirarSyncSlotPC(onlySlotKey);
        return;
      }
      pcSyncRunning = true;
      pcSyncCancelRequested = false;
      const cfg = carregarCfgPastasPC();
      const slots = PC_FOLDER_SLOTS.filter(s => (!onlySlotKey || s.key === onlySlotKey) && pcFolderHandles[s.key]);
      if (!slots.length) {
        pcSyncRunning = false;
        if (!silencioso) mostrarToast('ℹ️ Nenhuma pasta fixa vinculada ainda. Clique em "📂 Vincular (Auto)" ou "📁 Importar da Rede".');
        return;
      }

      renderizarPainelPastasPC();
      const prog = document.getElementById('pcFoldersProgress');
      if (prog && !silencioso) { prog.classList.add('visible'); prog.textContent = `⏳ Varrendo ${slots.length} pasta(s) (escopo: ${cfg.yearScope})...`; }

      let importadosTotal = 0;
      let bloqueadosTotal = 0;
      let puladosAuth = 0;
      let errosTotal = 0;
      let dispararAv = false;
      let dispararMm = false;
      const autor = obterAutorPadraoUsuario();
      const refBase = state.serviceDate || formatDateISO(new Date());

      for (const slot of slots) {
        if (pcSyncCancelRequested) break;
        const handle = pcFolderHandles[slot.key];
        try {
          let perm = await handle.queryPermission({ mode: 'read' });
          if (perm !== 'granted' && !silencioso && handle.requestPermission) {
            perm = await handle.requestPermission({ mode: 'read' });
          }
          if (perm !== 'granted') {
            pcFolderStates[slot.key] = 'needs_auth';
            puladosAuth++;
            adicionarLogPastasPC(`"${slot.label}" aguarda clique de reautorização do navegador.`, 'warn');
            continue;
          }
          pcFolderStates[slot.key] = 'ok';
          adicionarLogPastasPC(`Varrendo "${slot.label}" (${handle.name}) • escopo: ${cfg.yearScope}...`);
          const encontrados = await lerArquivosRecursivoHandle(handle, '', 0, [], cfg.yearScope, (sub, total) => {
            if (prog) { prog.classList.add('visible'); prog.textContent = `⏳ Varrendo "${slot.label}": ${sub} (${total} arq. encontrados)...`; }
          }, slot.key);
          const novos = encontrados.filter(it => {
            const sk = `${slot.key}|${it.relPath}|${it.file.size}|${it.file.lastModified}`;
            return !cfg.seenFiles[sk];
          }).slice(0, 1500);
          adicionarLogPastasPC(`"${slot.label}": ${encontrados.length} arquivo(s) permitido(s) no escopo, ${novos.length} novo(s) p/ importar.`);

          let cntSlot = 0;
          if (!silencioso && novos.length && typeof iniciarHudProgressoSMM === 'function') {
            iniciarHudProgressoSMM('pc_sync_' + slot.key, {
              title: `🖥️ Sincronizando "${slot.label}"`,
              step: `Lendo ${novos.length} arquivo(s)...`,
              current: 0,
              total: novos.length
            });
          }
          try {
            for (let i = 0; i < novos.length; i++) {
              if (pcSyncCancelRequested) break;
              const it = novos[i];
              if (prog) { prog.classList.add('visible'); prog.textContent = `⏳ "${slot.label}" (${i + 1}/${novos.length}): ${it.relPath}`; }
              if (!silencioso && typeof atualizarHudProgressoSMM === 'function') {
                atualizarHudProgressoSMM('pc_sync_' + slot.key, { current: i + 1, total: novos.length, step: it.relPath });
              }
              try {
                const res = await importarArquivoParaBancoSecao(it.file, it.relPath, slot.key, cfg, refBase, autor, { modoRede: false });
                if (res.skipped) { bloqueadosTotal++; continue; }
                if (res.duplicateDiscarded) continue;
                cntSlot++;
                importadosTotal++;
                if (!res.cloudSaved && res.errMsg) { errosTotal++; adicionarLogPastasPC(res.errMsg, 'warn'); }
                if (res.category === 'avisos') dispararAv = true;
                if (res.category === 'meteoromarinha') dispararMm = true;
                if (res.category === 'ship') { dispararAv = true; dispararMm = true; }
                if (importadosTotal % 20 === 0) {
                  salvarCfgPastasPC(cfg);
                  const okIdx = await salvarDadosSecaoNuvem({ skipMerge: true, isCheckpoint: true, silent: true });
                  if (!okIdx) {
                    errosTotal++;
                    adicionarLogPastasPC(`Alerta: falha ao atualizar índice na nuvem após ${importadosTotal} arquivo(s).`, 'err');
                  }
                }
              } catch (e) {
                errosTotal++;
                adicionarLogPastasPC(`Falha em "${it.relPath}": ${e?.message || e}`, 'err');
              }
              if (i % 4 === 0 && typeof smmYieldMainThread === 'function') await smmYieldMainThread();
            }
          } finally {
            if (!silencioso && typeof finalizarHudProgressoSMM === 'function') finalizarHudProgressoSMM('pc_sync_' + slot.key);
          }
          if (!cfg.slotMeta[slot.key]) cfg.slotMeta[slot.key] = { name: handle.name };
          cfg.slotMeta[slot.key].lastCount = (cfg.slotMeta[slot.key].lastCount || 0) + cntSlot;
          cfg.slotMeta[slot.key].totalSeen = encontrados.length;
          cfg.slotMeta[slot.key].lastSyncAt = new Date().toISOString();
          registrarMetaRemotaSlotPC(slot.key, {
            name: handle.name,
            mode: 'linked',
            status: 'ok',
            lastCount: cfg.slotMeta[slot.key].lastCount,
            totalSeen: encontrados.length,
            lastSyncAt: cfg.slotMeta[slot.key].lastSyncAt
          });
        } catch (e) {
          errosTotal++;
          pcFolderStates[slot.key] = 'err';
          adicionarLogPastasPC(`Erro geral em "${slot.label}": ${e?.name || ''} ${e?.message || e}`, 'err');
        }
      }

      cfg.lastRunAt = new Date().toISOString();
      cfg.lastSummary = importadosTotal > 0
        ? `${importadosTotal} arquivo(s) novo(s) importado(s)${bloqueadosTotal ? `, ${bloqueadosTotal} bloqueado(s) fora dos 4 tipos oficiais` : ''}${errosTotal ? ` (${errosTotal} alerta(s))` : ''}`
        : (puladosAuth > 0 ? `${puladosAuth} pasta(s) aguardando reautorização (1 clique)` : (errosTotal ? `${errosTotal} erro(s) ao ler pasta(s) — veja o Log ao Vivo` : (bloqueadosTotal ? `0 importados (${bloqueadosTotal} bloqueado(s) fora dos 4 tipos oficiais)` : 'Tudo atualizado — nenhum arquivo novo')));
      salvarCfgPastasPC(cfg);
      pcSyncRunning = false;
      pcSyncCancelRequested = false;

      if (importadosTotal > 0 || errosTotal > 0) {
        registrarStatusRemotoPastasPC(cfg.lastSummary, importadosTotal, errosTotal);
        const okFinalAuto = await salvarDadosSecaoNuvem();
        if (!okFinalAuto) {
          errosTotal++;
          adicionarLogPastasPC('Alerta: falha ao gravar resumo final no Supabase — tente "🔄 Reindexar da Nuvem".', 'err');
        }
        if (sectionUnlocked) renderizarWorkspaceSecao();
        if (importadosTotal > 0 && cfg.autoCompare) {
          const querAv = Boolean(dispararAv && (sectionData.files || []).some(f => f.category === 'avisos'));
          const querMm = Boolean(dispararMm && (sectionData.files || []).some(f => f.category === 'meteoromarinha'));
          if (querAv || querMm) {
            if (typeof agendarComparacaoIncrementalAutoSMM === 'function') {
              agendarComparacaoIncrementalAutoSMM({ avisos: querAv, meteoro: querMm, motivo: 'Pastas do PC' });
            } else {
              if (querAv) executarComparacaoAvisosWeb(true);
              if (querMm) executarComparacaoMeteoroWeb(true);
            }
          }
        }
      }
      if (prog) { prog.classList.add('visible'); prog.textContent = `${errosTotal ? '⚠️' : '✅'} ${cfg.lastSummary} (${new Date(cfg.lastRunAt).toLocaleTimeString('pt-BR')}).`; }
      renderizarPainelPastasPC();
      atualizarBadgesPastasPC();
      if (!silencioso || importadosTotal > 0) {
        mostrarToast(importadosTotal > 0 ? `🖥️ ${importadosTotal} arquivo(s) puxado(s) das pastas!` : `🖥️ ${cfg.lastSummary}`);
      }
      // Processa próximo item enfileirado (quando operador vinculou várias pastas seguidas!)
      if (pcSyncQueue.length) {
        const nextSlot = pcSyncQueue.shift();
        setTimeout(() => sincronizarPastasLocaisPC(nextSlot, false), 150);
      }
    }

    function salvarConfigPastasPC() {
      const cfg = carregarCfgPastasPC();
      cfg.intervalMin = Number(document.getElementById('pcCfgInterval')?.value || 0);
      cfg.fixedTimes = (document.getElementById('pcCfgFixedTimes')?.value || '').trim();
      cfg.yearScope = document.getElementById('pcCfgYearScope')?.value || '2026';
      cfg.autoCompare = !!document.getElementById('pcCfgAutoCompare')?.checked;
      cfg.autoCompareV44OptIn = cfg.autoCompare;
      salvarCfgPastasPC(cfg);
      reagendarVarreduraPastasPC();
      mostrarToast('⏱️ Configurações das pastas salvas!');
    }

    function base64ParaUint8Array(b64) {
      const bin = atob(String(b64 || ''));
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }

    async function reindexarArquivosDaNuvemSecao(opts = {}) {
      const silencioso = Boolean(opts && opts.silencioso);
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) {
        if (!silencioso) mostrarToast('⚠️ Sem configuração do Supabase para reindexar.');
        return;
      }
      if (pcSyncRunning) {
        if (!silencioso) mostrarToast('⏳ Já existe uma sincronização em andamento — aguarde ou clique em Parar.');
        return;
      }
      const prog = document.getElementById('pcFoldersProgress');
      if (prog) { prog.classList.add('visible'); prog.textContent = '🔎 Consultando Storage (smm-arquivos) e banco legado...'; }
      adicionarLogPastasPC('Iniciando recuperação unificada (Storage smm-arquivos + smm_shared_docs)...');
      pcSyncRunning = true;
      pcSyncCancelRequested = false;
      renderizarPainelPastasPC();
      if (!silencioso && typeof iniciarHudProgressoSMM === 'function') {
        iniciarHudProgressoSMM('reindex_nuvem', {
          title: '🚑 Recuperando Arquivos da Nuvem',
          step: 'Listando arquivos no Storage e legado...',
          current: 0,
          total: 100
        });
      }

      try {
        const baseUrl = cloudSyncCfg.url.replace(/\/+$/, '');
        let storageItems = [];
        let legadoItems = [];

        if (typeof listarObjetosStorageSecaoPaginadoSMM === 'function') {
          const stRes = await listarObjetosStorageSecaoPaginadoSMM(baseUrl, cnt => {
            if (prog) prog.textContent = `🔎 Listando Storage smm-arquivos/secao (${cnt} encontrados)...`;
          });
          if (stRes.ok) storageItems = stRes.items || [];
          else if (stRes.status && stRes.status !== 404) {
            adicionarLogPastasPC(`Aviso ao listar Storage: ${typeof descreverErroHttpSupabaseSMM === 'function' ? descreverErroHttpSupabaseSMM(stRes.status) : 'HTTP ' + stRes.status}`, 'warn');
          }
        }

        if (typeof listarDocsLegadoSecaoPaginadoSMM === 'function') {
          const legRes = await listarDocsLegadoSecaoPaginadoSMM(baseUrl, cnt => {
            if (prog) prog.textContent = `🔎 Listando tabela legada smm_shared_docs (${cnt} encontrados)...`;
          });
          if (legRes.ok) legadoItems = legRes.items || [];
        } else {
          const rList = await fetch(`${baseUrl}/rest/v1/smm_shared_docs?room_id=eq.${encodeURIComponent(SECTION_ROOM_ID)}&select=doc_key,file_name,mime_type,uploaded_by,uploaded_at&order=uploaded_at.desc&limit=1000`, {
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
          });
          if (rList.ok) legadoItems = await rList.json();
        }

        const existingKeys = new Set((sectionData.files || []).map(f => f.docKey).filter(Boolean));
        const existingPaths = new Set((sectionData.files || []).map(f => f.storagePath).filter(Boolean));
        const allowedCats = new Set(['avisos', 'meteoromarinha', 'ship', 'carta_sinotica', 'detalhe', 'pnboia']);

        const candidatos = [];
        const seenBatchKeys = new Set();

        (storageItems || []).forEach(it => {
          const dk = it.doc_key;
          const sp = it.storage_path || '';
          if (!dk || existingKeys.has(dk) || (sp && existingPaths.has(sp)) || seenBatchKeys.has(dk)) return;
          seenBatchKeys.add(dk);
          candidatos.push({ source: 'storage', doc_key: dk, storage_path: sp, meta: it });
        });
        (legadoItems || []).forEach(d => {
          const dk = d.doc_key;
          if (!dk || existingKeys.has(dk) || seenBatchKeys.has(dk)) return;
          seenBatchKeys.add(dk);
          candidatos.push({ source: 'legacy', doc_key: dk, storage_path: '', meta: d });
        });

        const recuperaveis = [];
        candidatos.forEach(c => {
          const obj = typeof reconstruirMetaArquivoPorStorageKeySMM === 'function'
            ? reconstruirMetaArquivoPorStorageKeySMM(c.doc_key, c.storage_path, c.meta)
            : null;
          if (!obj) return;
          if (!allowedCats.has(obj.category)) return;
          const lowFn = String(obj.fileName || '').toLowerCase();
          if (lowFn.startsWith('~$') || lowFn === 'thumbs.db' || lowFn === 'desktop.ini' || lowFn.endsWith('.emptyfolderplaceholder')) return;
          recuperaveis.push({ source: c.source, obj });
        });

        if (!recuperaveis.length) {
          const diagMsg = `Storage: ${storageItems.length} • Legado: ${legadoItems.length} • Total no índice: ${(sectionData.files || []).length}`;
          adicionarLogPastasPC(`Índice já sincronizado (${diagMsg}).`, 'ok');
          if (prog) prog.textContent = `✅ Todos os arquivos da nuvem já estão no índice (${diagMsg}).`;
          if (!silencioso) mostrarToast(`✅ Índice atualizado (${diagMsg})!`);
          return;
        }

        let recStorage = 0;
        let recLegado = 0;
        let dispararAv = false;
        let dispararMm = false;
        for (let i = 0; i < recuperaveis.length; i++) {
          if (pcSyncCancelRequested) break;
          const item = recuperaveis[i];
          const obj = item.obj;
          if (!silencioso && typeof atualizarHudProgressoSMM === 'function' && (i === 0 || i % 20 === 0 || i === recuperaveis.length - 1)) {
            atualizarHudProgressoSMM('reindex_nuvem', { current: i + 1, total: recuperaveis.length, step: `Indexando ${obj.fileName}...` });
          }
          sectionData.files.unshift(obj);
          if (item.source === 'storage') recStorage++;
          else recLegado++;
          if (obj.category === 'avisos') dispararAv = true;
          if (obj.category === 'meteoromarinha') dispararMm = true;
          if (obj.category === 'ship') { dispararAv = true; dispararMm = true; }
          if (i % 100 === 0 && typeof smmYieldMainThread === 'function') await smmYieldMainThread();
        }

        const totalRec = recStorage + recLegado;
        registrarStatusRemotoPastasPC(`Recuperação da nuvem: ${totalRec} indexado(s) (${recStorage} Storage, ${recLegado} legado)`, totalRec, 0);
        const savedOk = await salvarDadosSecaoNuvem();
        const msg = savedOk
          ? `✅ ${totalRec} arquivo(s) recuperado(s) (Storage: ${recStorage} • Legado: ${recLegado} • Total: ${(sectionData.files || []).length})!`
          : `⚠️ Arquivos recuperados na tela (${totalRec}), mas falha ao gravar o índice atualizado no Supabase.`;
        if (prog) prog.textContent = msg;
        adicionarLogPastasPC(msg, savedOk ? 'ok' : 'warn');
        mostrarToast(msg);
        if (sectionUnlocked) renderizarWorkspaceSecao();
        if (typeof renderizarPreflightComparacaoSMM === 'function') {
          renderizarPreflightComparacaoSMM('AVISOS');
          renderizarPreflightComparacaoSMM('METEOROMARINHA');
        }
        if (savedOk && sectionData?.autoCompareMeta?.enabled === true && (dispararAv || dispararMm) && typeof agendarComparacaoIncrementalAutoSMM === 'function') {
          agendarComparacaoIncrementalAutoSMM({ avisos: dispararAv, meteoro: dispararMm, motivo: 'Arquivos recuperados da nuvem' });
        }
      } catch (e) {
        const msg = `❌ Erro na recuperação: ${e?.message || e}`;
        if (prog) prog.textContent = msg;
        adicionarLogPastasPC(msg, 'err');
        if (!silencioso) mostrarToast(msg);
      } finally {
        if (!silencioso && typeof finalizarHudProgressoSMM === 'function') finalizarHudProgressoSMM('reindex_nuvem');
        pcSyncRunning = false;
        pcSyncCancelRequested = false;
        renderizarPainelPastasPC();
      }
    }

    function renderizarPainelPastasPC() {
      const box = document.getElementById('secTarefasPanelPastas');
      if (!box) return;
      const cfg = carregarCfgPastasPC();
      const supApi = !!window.showDirectoryPicker;
      const ua = navigator.userAgent || '';
      const navNome = ua.includes('Edg/') ? 'Microsoft Edge' : ua.includes('Chrome/') ? 'Google Chrome' : ua.includes('Firefox/') ? 'Firefox' : 'Navegador';
      const remMetaMap = (sectionData && sectionData.pcFoldersRemoteMeta && typeof sectionData.pcFoldersRemoteMeta === 'object') ? sectionData.pcFoldersRemoteMeta : {};
      const cardsHtml = PC_FOLDER_SLOTS.map(s => {
        const h = pcFolderHandles[s.key];
        const meta = cfg.slotMeta?.[s.key] || null;
        const rMeta = remMetaMap[s.key] || null;
        const effMeta = meta || rMeta;
        const st = pcFolderStates[s.key] || '';
        const isLinked = !!h;
        const isRemoteLinked = !isLinked && !!(rMeta && (rMeta.name || rMeta.totalSeen || rMeta.lastSyncAt));
        const cardCls = isLinked
          ? (st === 'needs_auth' || st === 'err' ? 'pc-folder-card is-needs-auth' : 'pc-folder-card is-linked')
          : (isRemoteLinked ? 'pc-folder-card is-linked' : 'pc-folder-card');
        const badge = isLinked
          ? (st === 'err' ? '<span class="badge badge-danger">❌ Erro de leitura</span>' : st === 'needs_auth' ? '<span class="badge badge-warn">🟡 Reautorizar</span>' : '<span class="badge badge-success">🟢 Vinculada (este PC)</span>')
          : (isRemoteLinked ? `<span class="badge badge-info">☁️ Vinculada em ${escapeHtml(rMeta.terminal || 'outro PC')}</span>` : (meta?.mode === 'network' ? '<span class="badge badge-info">📡 Modo Rede</span>' : '<span class="badge badge-muted">Não vinculada</span>'));
        const folderLabel = (isLinked || effMeta?.name) ? `📁 ${escapeHtml(h?.name || effMeta?.name || '')}` : 'Nenhuma pasta selecionada neste PC';
        return `<div class="${cardCls}">
          <div class="pc-folder-title"><span>${s.icon} ${escapeHtml(s.label)}</span>${badge}</div>
          <div style="font-size:0.71rem;color:var(--text-muted);">${escapeHtml(s.hint)}</div>
          <div class="pc-folder-name">${folderLabel}</div>
          ${effMeta?.lastSyncAt ? `<div style="font-size:0.69rem;color:var(--text-muted);">Última leitura: ${new Date(effMeta.lastSyncAt).toLocaleString('pt-BR')} • ${effMeta.totalSeen ?? effMeta.lastCount ?? 0} arq.${isRemoteLinked ? ' (espelhado via nuvem)' : ' no escopo'}</div>` : ''}
          ${isRemoteLinked ? `<div style="font-size:0.67rem;color:var(--accent);line-height:1.25;">ℹ️ Vínculo físico ativo no navegador de <b>${escapeHtml(rMeta.terminal || 'outro PC')}</b>; novos arquivos aparecem aqui automaticamente em <b>📂 Arquivos</b>.</div>` : ''}
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:2px;">
            <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="vincularPastaLocalPC('${s.key}')">${isLinked ? '🔄 Trocar' : '📂 Vincular (Auto)'}</button>
            <button type="button" class="btn btn-xs btn-info" onclick="importarPastaModoRede('${s.key}')" title="Modo mais compatível com pastas de rede (\\\\servidor ou Z:\\)">📁 Importar da Rede</button>
            ${isLinked ? `<button type="button" class="btn btn-xs btn-success" onclick="sincronizarPastasLocaisPC('${s.key}', false)" title="Puxar arquivos novos agora">⚡ Puxar</button><button type="button" class="btn btn-xs btn-ghost" onclick="desvincularPastaLocalPC('${s.key}')" title="Desvincular">✖</button>` : ''}
          </div>
        </div>`;
      }).join('');

      const remLog = Array.isArray(sectionData?.pcFoldersRemoteLog) ? sectionData.pcFoldersRemoteLog : [];
      const remHtml = remLog.length
        ? remLog.slice(0, 4).map(r => `<div style="font-size:0.71rem;color:var(--text-muted);">• <b>${escapeHtml(r.terminal)}</b> (${escapeHtml(r.browser || '?')}) em ${new Date(r.at).toLocaleString('pt-BR')}: ${escapeHtml(r.summary)}</div>`).join('')
        : `<div style="font-size:0.71rem;color:var(--text-muted);">Nenhum terminal registrou leitura de pasta ainda (atualize a página com <b>Ctrl+F5</b> no computador do serviço).</div>`;

      box.innerHTML = `
        <div class="gov-card" style="border-color:rgba(16,185,129,0.5);background:rgba(16,185,129,0.08);margin-bottom:10px;">
          <h5>
            <span>💾 Importar do PC ou Pendrive → Nuvem (disponível no Atendimento ao Cliente)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="document.getElementById('pcPendriveFolderInput').click()" title="Selecionar uma pasta no computador ou pendrive para subir todos os arquivos para a nuvem">📁 Importar Pasta (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="document.getElementById('pcPendriveFilesInput').click()" title="Selecionar arquivos individuais no PC ou pendrive para subir para a nuvem">📄 Importar Arquivos (PC / Pendrive)</button>
              <button type="button" class="btn btn-sm btn-info" onclick="trocarSubAbaSecao('atendimento')">📦 Abrir Atendimento ao Cliente</button>
            </div>
          </h5>
          <input id="pcPendriveFolderInput" type="file" webkitdirectory multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <input id="pcPendriveFilesInput" type="file" accept=".txt,.odt,.doc,.docx,.pdf,.png,.jpg,.jpeg,.tif,.tiff,.gif,.webp,.csv" multiple style="display:none" onchange="enviarAnexosServico('auto', this, true, { modoAcervo: true })" />
          <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.4;">
            Todos os arquivos importados do seu computador ou pendrive são padronizados, salvos na <b>nuvem (Supabase)</b> e ficam imediatamente pesquisáveis e prontos para gerar pacotes <b>.ZIP</b> na aba <b>📦 Atendimento ao Cliente</b>.
          </div>
        </div>
        <div class="gov-card">
          <h5>
            <span>🖥️ Pastas do Computador / Rede do Trabalho (v33 — Status espelhado entre PCs + Filtro estrito)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${pcSyncRunning ? `<button type="button" class="btn btn-sm btn-danger" onclick="solicitarParadaPastasPC()">⏹️ Parar</button>` : ''}
              <button type="button" class="btn btn-sm btn-info" onclick="reindexarArquivosDaNuvemSecao()" title="Recupera arquivos oficiais que subiram para smm_shared_docs e ainda não aparecem no índice da Seção">🔄 Reindexar da Nuvem</button>
              <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="sincronizarPastasLocaisPC(null, false)">⚡ Puxar Arquivos Novos Agora</button>
            </div>
          </h5>
          <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.42;margin-bottom:8px;">
            <b>🛡️ Filtro estrito ativo:</b> somente <b>Avisos de Mau Tempo</b>, <b>Meteoromarinha</b>, <b>Mensagens SHIP</b>, <b>Detalhes de Serviço</b> e <b>Cartas Sinóticas</b> (padrão <code>C+data+hora</code>) saem da pasta; qualquer outro arquivo é bloqueado localmente antes do envio. A permissão física fica no navegador onde a pasta foi vinculada; os demais PCs acompanham o status abaixo ao vivo pelo Supabase.
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1.1fr auto;gap:8px;align-items:end;background:var(--bg-card);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
            <div class="field">
              <label for="pcCfgYearScope">Escopo de varredura (velocidade)</label>
              <select id="pcCfgYearScope" onchange="salvarConfigPastasPC()">
                <option value="2026" ${cfg.yearScope === '2026' || cfg.yearScope === 'AUTO_2026_PLUS' ? 'selected' : ''}>2026 em diante — Novos anos automáticos (Rápido p/ rede)</option>
                <option value="RECENT_2Y" ${cfg.yearScope === 'RECENT_2Y' ? 'selected' : ''}>Últimos anos (2025 em diante)</option>
                <option value="ALL" ${cfg.yearScope === 'ALL' ? 'selected' : ''}>Todos os anos (histórico completo)</option>
              </select>
            </div>
            <div class="field">
              <label for="pcCfgInterval">Verificar automaticamente</label>
              <select id="pcCfgInterval" onchange="salvarConfigPastasPC()">
                <option value="0" ${cfg.intervalMin === 0 ? 'selected' : ''}>Somente ao clicar / horários fixos</option>
                <option value="5" ${cfg.intervalMin === 5 ? 'selected' : ''}>A cada 5 minutos</option>
                <option value="15" ${cfg.intervalMin === 15 ? 'selected' : ''}>A cada 15 minutos</option>
                <option value="30" ${cfg.intervalMin === 30 ? 'selected' : ''}>A cada 30 minutos</option>
                <option value="60" ${cfg.intervalMin === 60 ? 'selected' : ''}>A cada 1 hora</option>
              </select>
            </div>
            <div class="field">
              <label for="pcCfgFixedTimes">Horários fixos diários</label>
              <input id="pcCfgFixedTimes" class="inline-input mono" type="text" data-smm-time="hhmm_list" value="${escapeHtml(cfg.fixedTimes)}" placeholder="08:00, 14:00, 20:00" onchange="salvarConfigPastasPC()" />
            </div>
            <div style="display:flex;gap:8px;align-items:center;padding-bottom:2px;">
              <label style="display:flex;align-items:center;gap:5px;font-size:0.75rem;cursor:pointer;white-space:nowrap;">
                <input id="pcCfgAutoCompare" type="checkbox" ${cfg.autoCompare ? 'checked' : ''} onchange="salvarConfigPastasPC()" style="width:15px;height:15px;accent-color:var(--success);" />
                <span>Auto-comparar</span>
              </label>
              <button type="button" class="btn btn-xs btn-primary" onclick="salvarConfigPastasPC()">💾 Salvar</button>
            </div>
          </div>
          <div id="pcFoldersProgress" class="sec-progress${cfg.lastSummary ? ' visible' : ''}" style="margin-top:8px;">${cfg.lastSummary ? `Última execução (${cfg.lastRunAt ? new Date(cfg.lastRunAt).toLocaleString('pt-BR') : '—'}): ${escapeHtml(cfg.lastSummary)}` : ''}</div>
        </div>
        <div class="pc-folders-grid">${cardsHtml}</div>
        <div class="gov-grid-2">
          <div class="gov-card">
            <h5><span>🩺 Diagnóstico &amp; Log ao Vivo (este PC)</span><span class="badge ${supApi ? 'badge-success' : 'badge-warn'}">${escapeHtml(navNome)} • ${supApi ? 'Vínculo OK' : 'Só Modo Rede'}</span></h5>
            <pre id="pcFoldersLiveLog" style="max-height:110px;overflow:auto;font-size:0.70rem;margin:0;white-space:pre-wrap;color:var(--text-muted);">${escapeHtml(pcFoldersLiveLog.length ? pcFoldersLiveLog.join('\n') : 'Aguardando ação — ao vincular ou importar uma pasta, cada etapa e eventual erro aparecerá aqui na hora.')}</pre>
          </div>
          <div class="gov-card">
            <h5><span>☁️ Últimas Leituras Registradas na Equipe (Supabase)</span></h5>
            <div style="display:flex;flex-direction:column;gap:4px;">${remHtml}</div>
          </div>
        </div>`;
    }

    /* =========================================================================
       23. MÓDULO ADESTRAMENTO, PAPELETA DIGITAL MOBILE-FIRST COM FOTO & OS
       ========================================================================= */
    const ADEST_ROOM_ID = 'smm-chm-adestramento';
    const ADEST_SHEET_PREFIX = 'smm-adest-';
    const SEC_FICHA_PREFIX = 'smm-ficha-';
    const ADEST_CACHE_KEY = 'smm_adestramento_v1';

    const DEFAULT_ADEST_TEMPLATES = [
      {
        id: 'tpl_supervisor',
        roleName: 'Supervisor',
        displayTitle: 'Supervisor / Auxiliar do SMM',
        circle: 'Praça',
        version: 'chm-unificada-v2',
        oiRef: 'subitem 3.4 do anexo A da Ordem Interna nº 40-03D',
        description: 'Ficha Única de Capacitação para o Serviço Meteorológico Marinho (SMM) — consolida integralmente as tarefas de Auxiliar do SMM, Supervisor/Analista do SMM e Adestramentos/Leituras Necessárias (OI 40-03D do CHM).',
        items: [
          // --- TAREFAS: AUXILIAR DO SMM (8 itens oficiais) ---
          { id: 'su_aux_1', group: 'Tarefas — Auxiliar do SMM', text: 'Preparação das PME para o Previsor 1 e 2.' },
          { id: 'su_aux_2', group: 'Tarefas — Auxiliar do SMM', text: 'Atualização da Carta Sinótica na intranet/internet.' },
          { id: 'su_aux_3', group: 'Tarefas — Auxiliar do SMM', text: 'Envio de produtos para navios (Cartas sinóticas, SIGWX e Imagens de satélite).' },
          { id: 'su_aux_4', group: 'Tarefas — Auxiliar do SMM', text: 'Atualização do Meteoromarinha no aplicativo Boletim ao mar.' },
          { id: 'su_aux_5', group: 'Tarefas — Auxiliar do SMM', text: 'Preparar sala para o Briefing meteorológico.' },
          { id: 'su_aux_6', group: 'Tarefas — Auxiliar do SMM', text: 'Atualização dos gifs do tempo no Plano do Dia (PD).' },
          { id: 'su_aux_7', group: 'Tarefas — Auxiliar do SMM', text: 'Envio dos SHIP/SYNOP para o INMET (GTS).' },
          { id: 'su_aux_8', group: 'Tarefas — Auxiliar do SMM', text: 'Verificar a recepção dos dados meteorológicos no Sistema IDD/Gempak.' },
          // --- TAREFAS: SUPERVISOR / ANALISTA DO SMM (13 itens oficiais) ---
          { id: 'su_sup_1', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Supervisionar e orientar os demais integrantes da equipe para a execução de todas as tarefas pertinentes ao serviço.' },
          { id: 'su_sup_2', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Acessar e tramitar mensagens e documentos na conta do SMM no Zimbra e SIGAD, tomando as providências cabíveis e dando SITREP necessários nos comentários.' },
          { id: 'su_sup_3', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Proceder a correta abertura do BPME.' },
          { id: 'su_sup_4', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Abertura/interpretação dos modelos numéricos para auxílio da análise da Carta Sinótica.' },
          { id: 'su_sup_5', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Gerar o arquivo editável (.vgf) da Carta Sinótica no GEMPAK.' },
          { id: 'su_sup_6', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Analisar a Carta Sinótica de superfície corretamente e em tempo adequado.' },
          { id: 'su_sup_7', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Verificar e informar ao Previsor as posições atualizadas dos navios que solicitaram BPME, bem como os casos SAR em andamento.' },
          { id: 'su_sup_8', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Certificar-se que todo o conteúdo da página do SMM está atualizado na Internet e na Intranet, bem como a previsão para o Plano do Dia (PD).' },
          { id: 'su_sup_9', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Certificar-se que os Avisos de Mau Tempo e o Meteoromarinha estão atualizados no WWMIWS.' },
          { id: 'su_sup_10', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Transmitir os sinais meteorológicos para a BHMN de 08:00h e 13:00h.' },
          { id: 'su_sup_11', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Preparar Nota à Imprensa para divulgação no Facebook.' },
          { id: 'su_sup_12', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Elaborar os arquivos para a passagem de serviço.' },
          { id: 'su_sup_13', group: 'Tarefas — Supervisor/Analista do SMM', text: 'Comunicar, imediatamente, ao Previsor os problemas verificados no decorrer do serviço, informando as providências adotadas.' },
          // --- ADESTRAMENTOS E LEITURAS NECESSÁRIAS (8 itens oficiais unificados) ---
          { id: 'su_lei_1', group: 'Adestramentos e Leituras Necessárias', text: 'Ordem Interna 40-03D do CHM' },
          { id: 'su_lei_2', group: 'Adestramentos e Leituras Necessárias', text: 'Ordem Interna 10-01 do CHM' },
          { id: 'su_lei_3', group: 'Adestramentos e Leituras Necessárias', text: 'Sistema de Gestão da Qualidade para o SMM' },
          { id: 'su_lei_4', group: 'Adestramentos e Leituras Necessárias', text: 'Leitura dos PP afetos ao serviço do CH-12.2' },
          { id: 'su_lei_5', group: 'Adestramentos e Leituras Necessárias', text: 'Leitura da NAVEMARINST 10-11A' },
          { id: 'su_lei_6', group: 'Adestramentos e Leituras Necessárias', text: 'Leitura da NORMAM-701' },
          { id: 'su_lei_7', group: 'Adestramentos e Leituras Necessárias', text: 'Interpretação de MSG SHIP, SYNOP e METAR' },
          { id: 'su_lei_8', group: 'Adestramentos e Leituras Necessárias', text: 'Conceitos de Meteorologia Sinótica/Dinâmica para análise da Carta Sinótica de superfície.' }
        ]
      },
      {
        id: 'tpl_previsor',
        roleName: 'Previsor',
        displayTitle: 'Previsor do SMM',
        circle: 'Oficial',
        version: 'chm-v2',
        oiRef: 'subitem 3.4 do anexo A da Ordem Interna nº 40-03D',
        description: 'Capacitação para previsão meteorológica marinha, análise sinótica e emissão de produtos (Oficiais — OI 40-03D do CHM).',
        items: [
          { id: 'pr_1', group: 'Tarefas — Previsor do SMM', text: 'Elaborar e revisar a Carta Sinótica de Superfície (00Z e 12Z) com posicionamento de sistemas e frentes.' },
          { id: 'pr_2', group: 'Tarefas — Previsor do SMM', text: 'Confeccionar e validar o boletim Meteoromarinha (24h e 48h) para todas as áreas METAREA V.' },
          { id: 'pr_3', group: 'Tarefas — Previsor do SMM', text: 'Emitir, reemitir e cancelar Avisos de Mau Tempo (vento, mar, ressaca e nevoeiro).' },
          { id: 'pr_4', group: 'Tarefas — Previsor do SMM', text: 'Acompanhar METAR SBRJ/SBGL e boias SiMCosta para emissão do Alerta CNPA (Baía de Guanabara).' },
          { id: 'pr_5', group: 'Tarefas — Previsor do SMM', text: 'Conduzir briefing meteorológico e validar Previsão Local (.php) e BPMEs especiais.' },
          { id: 'pr_6', group: 'Tarefas — Previsor do SMM', text: 'Realizar passagem de serviço técnica registrando pendências, sistemas sinóticos e observações.' },
          { id: 'pr_7', group: 'Adestramentos e Leituras Necessárias', text: 'Ordem Interna 40-03D do CHM e Sistema de Gestão da Qualidade para o SMM' },
          { id: 'pr_8', group: 'Adestramentos e Leituras Necessárias', text: 'Leitura dos PP afetos ao serviço do CH-12.2, NAVEMARINST 10-11A e NORMAM-701' }
        ]
      }
    ];

    const DEFAULT_ADEST_OS_CFG = {
      city: 'Niterói, RJ',
      oiRef: 'subitem 3.4 do anexo A da Ordem Interna nº 40-03D',
      directorName: 'ALEXANDRE FONSECA DE AZEREDO',
      directorRank: 'Capitão de Mar e Guerra',
      directorTitle: 'Diretor',
      sectionHeadName: 'Fellipe ROMÃO Sousa Correia',
      sectionHeadRank: 'Capitão-Tenente (T)',
      sectionHeadTitle: 'Encarregado da Seção de Previsão',
      distribution: 'CH-10\nCH-12\nCH-41\nCH-41.1\nCH-41.1.04\nArquivo'
    };

    const ADEST_STATUS_META = {
      ADESTRAMENTO: { label: '🎓 Em Adestramento', cls: 'badge-info' },
      AGUARDANDO_OS: { label: '⏳ Aguardando OS', cls: 'badge-warn' },
      HABILITADO: { label: '✅ Habilitado', cls: 'badge-success' },
      AFASTADO: { label: '⏸️ Afastado', cls: 'badge-muted' },
      DESLIGADO: { label: '🚫 Desligado', cls: 'badge-danger' }
    };

    const ADEST_SHEET_STATUS_META = {
      PREENCHENDO: { label: '✏️ Preenchendo', cls: 'badge-info' },
      AGUARDANDO_REVISAO: { label: '🔔 Aguardando Revisão', cls: 'badge-warn' },
      DEVOLVIDA: { label: '↩️ Devolvida p/ Ajustes', cls: 'badge-danger' },
      APROVADA: { label: '✅ Aprovada', cls: 'badge-success' }
    };

    const ADEST_OS_STATUS_META = {
      MINUTA: { label: '📝 Minuta', cls: 'badge-muted' },
      ENVIADA: { label: '📤 Enviada p/ Assinatura', cls: 'badge-warn' },
      ASSINADA: { label: '✅ Assinada / Publicada', cls: 'badge-success' }
    };

    let adestData = carregarAdestLocal();
    if (typeof window !== 'undefined') {
      if (typeof window._smmBridgeLexicalGlobal === 'function') {
        window._smmBridgeLexicalGlobal('adestData', () => adestData, (v) => { adestData = v; });
      }
      window.getAdestDataV46 = () => adestData;
    }
    let adestLoadedFromCloud = false;
    if (typeof window !== 'undefined' && typeof window._smmBridgeLexicalGlobal === 'function') {
      window._smmBridgeLexicalGlobal('adestLoadedFromCloud', () => adestLoadedFromCloud, (v) => { adestLoadedFromCloud = Boolean(v); });
    }
    let adestInnerTab = 'smm';
    let adestSelectedTplId = 'tpl_supervisor';
    let adestModalPhotoDataUrl = '';
    let adestCurrentOsPdf = null;
    let adestPublicSheet = null;
    let adestPublicSaveTimer = null;
    let adestSyncPollBusy = false;

    function normalizarTemplatesAdest(templates, sheets = []) {
      const validList = Array.isArray(templates) && templates.length ? templates : null;
      if (!validList) return JSON.parse(JSON.stringify(DEFAULT_ADEST_TEMPLATES));
      const ids = validList.map(t => t?.id);
      const isLegacy4 = ids.length === 4
        && ids.includes('tpl_previsor')
        && ids.includes('tpl_supervisor')
        && ids.includes('tpl_analista')
        && ids.includes('tpl_operador');
      const hasSheetUsingRemoved = Array.isArray(sheets) && sheets.some(s => s?.templateId === 'tpl_analista' || s?.templateId === 'tpl_operador');
      if (isLegacy4 && !hasSheetUsingRemoved) {
        return JSON.parse(JSON.stringify(DEFAULT_ADEST_TEMPLATES));
      }
      // Migração automática do modelo provisório de 10 itens (su_1..su_10) para a Ficha Oficial Unificada (Auxiliar + Supervisor, 29 itens)
      const supIdx = validList.findIndex(t => t?.id === 'tpl_supervisor');
      if (supIdx >= 0) {
        const sup = validList[supIdx];
        const supItems = Array.isArray(sup.items) ? sup.items : [];
        const isOldGenericSup = supItems.length === 10
          && supItems[0]?.id === 'su_1'
          && supItems[9]?.id === 'su_10'
          && !sup.version;
        if (isOldGenericSup) {
          const officialSup = DEFAULT_ADEST_TEMPLATES.find(t => t.id === 'tpl_supervisor');
          if (officialSup) {
            const upgraded = validList.map((t, i) => i === supIdx ? JSON.parse(JSON.stringify(officialSup)) : t);
            return upgraded;
          }
        }
      }
      return validList;
    }

    function criarSecurityCfgPadrao() {
      return {
        dataKeyEnabled: false,
        dataKeySalt: '',
        rsaPublicKeyJwk: null,
        encRsaPrivateKey: null,
        encRecoveryBundle: null,
        portalCodeHash: '',
        portalCodeHint: '',
        officerPassEnabled: false,
        officerSalt: '',
        officerCheckCipher: null,
        officerRecoveryCipher: null,
        chiefName: '',
        chiefPhone: '',
        supervisorName: '',
        supervisorPhone: '',
        masterAuth: null
      };
    }

    function carregarAdestLocal() {
      try {
        // Blindagem v39.3: nunca persistir dados pessoais/efetivo da Seção em localStorage
        localStorage.removeItem(ADEST_CACHE_KEY);
        const sessAtiva = Boolean(typeof smmAuthSession !== 'undefined' && smmAuthSession?.isSupervisor)
          || sessionStorage.getItem(SECTION_UNLOCKED_SESSION_KEY) === '1';
        const raw = sessAtiva ? sessionStorage.getItem(ADEST_CACHE_KEY) : null;
        if (raw) {
          const p = JSON.parse(raw);
          if (p && typeof p === 'object') {
            const sheets = Array.isArray(p.sheets) ? p.sheets : [];
            return {
              people: Array.isArray(p.people) ? p.people : [],
              sheets,
              orders: Array.isArray(p.orders) ? p.orders : [],
              templates: normalizarTemplatesAdest(p.templates, sheets),
              osConfig: { ...DEFAULT_ADEST_OS_CFG, ...(p.osConfig || {}) },
              securityCfg: { ...criarSecurityCfgPadrao(), ...(p.securityCfg || {}) },
              customFields: Array.isArray(p.customFields) ? p.customFields : [],
              sitrepConfig: { alertTime: '09:30', headerText: '*Bom dia, SITREP do 122.*', ...(p.sitrepConfig || {}) },
              sitrepDays: (p.sitrepDays && typeof p.sitrepDays === 'object') ? p.sitrepDays : {},
              updatedAt: p.updatedAt || ''
            };
          }
        }
      } catch (e) {}
      return {
        people: [],
        sheets: [],
        orders: [],
        templates: JSON.parse(JSON.stringify(DEFAULT_ADEST_TEMPLATES)),
        osConfig: { ...DEFAULT_ADEST_OS_CFG },
        securityCfg: criarSecurityCfgPadrao(),
        customFields: [],
        sitrepConfig: { alertTime: '09:30', headerText: '*Bom dia, SITREP do 122.*' },
        sitrepDays: {},
        updatedAt: ''
      };
    }

    function salvarAdestLocal() {
      try { localStorage.removeItem(ADEST_CACHE_KEY); } catch (e) {}
      if (typeof smmAuthSession !== 'undefined' && smmAuthSession?.isSupervisor && typeof sectionUnlocked !== 'undefined' && sectionUnlocked) {
        try { sessionStorage.setItem(ADEST_CACHE_KEY, JSON.stringify(adestData)); } catch (e) {}
      } else {
        try { sessionStorage.removeItem(ADEST_CACHE_KEY); } catch (e) {}
      }
      atualizarBadgesAdestramento();
    }

    function gerarTokenComNomeMilitar(rank, nomeGuerra) {
      const slugify = s => normTxtSemAcento(String(s || ''))
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      const p1 = slugify(rank).slice(0, 10);
      const p2 = slugify(nomeGuerra).slice(0, 16);
      const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
      const bytes = new Uint8Array(16);
      if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        crypto.getRandomValues(bytes);
      } else {
        for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
      }
      let rand = '';
      for (let i = 0; i < bytes.length; i++) rand += chars[bytes[i] % chars.length];
      const maskToken = !!(
        (typeof sectionData !== 'undefined' && sectionData?.maskPersonalTokenUrl) ||
        (typeof state !== 'undefined' && state?.settings?.maskPersonalTokenUrl) ||
        (typeof localStorage !== 'undefined' && localStorage.getItem('smm_mask_personal_token_v53') === '1')
      );
      if (maskToken) {
        return `c122-${rand.slice(0, 12)}`;
      }
      return [p1, p2, rand].filter(Boolean).join('-').slice(0, 48);
    }

    function obterUrlPublicaPapeleta(token) {
      const enc = encodeURIComponent(String(token || ''));
      const base = typeof obterBaseUrlSistemaSMM === 'function'
        ? obterBaseUrlSistemaSMM()
        : (window.location.protocol.startsWith('http')
          ? `${window.location.origin}${window.location.pathname.replace(/\/index\.html$/i, '/').replace(/\/(?:sitrep|cadastro|ficha|capacitacao|checklist)\/?$/i, '/')}`
          : 'https://1hngualberto.github.io/CheckList-SMM/');
      return `${base}capacitacao/?adestramento=${enc}`;
    }

    function iniciaisMilitar(nome) {
      const parts = String(nome || '?').trim().split(/\s+/).filter(Boolean);
      if (!parts.length) return '?';
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    function htmlAvatarMilitar(photoDataUrl, nome, large = false) {
      const cls = large ? 'adest-avatar adest-avatar-lg' : 'adest-avatar';
      if (photoDataUrl && String(photoDataUrl).startsWith('data:image/')) {
        return `<img class="${cls}" src="${photoDataUrl}" alt="Foto de ${escapeHtml(nome || 'militar')}" />`;
      }
      return `<div class="${cls}" aria-hidden="true">${escapeHtml(iniciaisMilitar(nome))}</div>`;
    }

    function comprimirFotoMilitarCanvas(file) {
      return new Promise((resolve, reject) => {
        if (!file || !String(file.type || '').startsWith('image/')) {
          reject(new Error('Selecione um arquivo de imagem válido.'));
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Falha ao ler a foto selecionada.'));
        reader.onload = ev => {
          const img = new Image();
          img.onerror = () => reject(new Error('Formato de imagem não suportado pelo navegador.'));
          img.onload = () => {
            const size = 240;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            const minSide = Math.min(img.width, img.height);
            const sx = Math.max(0, (img.width - minSide) / 2);
            const sy = Math.max(0, (img.height - minSide) / 2);
            ctx.fillStyle = '#0b2432';
            ctx.fillRect(0, 0, size, size);
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            resolve(canvas.toDataURL('image/jpeg', 0.78));
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
    }

    async function salvarAdestNuvem(opts = {}) {
      if (!adestLoadedFromCloud && !opts?.forceBeforeLoad) {
        return false;
      }
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) {
        adestData.updatedAt = new Date().toISOString();
        salvarAdestLocal();
        return false;
      }
      const peopleArr = Array.isArray(adestData?.people) ? adestData.people : [];
      if (peopleArr.length === 0 && !opts?.allowEmptyPeople) {
        try {
          const chkUrl = `${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(ADEST_ROOM_ID)}&select=state_json`;
          const chkFetch = typeof smmFetchComTimeoutIntegral === 'function' ? smmFetchComTimeoutIntegral : fetch;
          const rChk = await chkFetch(chkUrl, {
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
          }, 8000);
          if (!rChk || !rChk.ok) {
            return false;
          }
          const rowsChk = await rChk.json();
          const remotePeople = rowsChk?.[0]?.state_json?.people;
          if (Array.isArray(remotePeople) && remotePeople.length > 0) {
            if (typeof mostrarToast === 'function') {
              mostrarToast('🛡️ Gravação vazia bloqueada para proteger o efetivo na nuvem.', { force: true });
            }
            if (typeof sincronizarAdestramentoNuvem === 'function') {
              sincronizarAdestramentoNuvem(false).catch(() => {});
            }
            return false;
          }
        } catch (e) {
          return false;
        }
      }
      adestData.updatedAt = new Date().toISOString();
      salvarAdestLocal();
      try {
        const toCloud = (typeof prepararAdestDataParaNuvem === 'function')
          ? await prepararAdestDataParaNuvem(adestData)
          : adestData;
        const bodyStr = JSON.stringify({
          room_id: ADEST_ROOM_ID,
          state_json: toCloud,
          cnpa_json: {},
          history_json: {},
          updated_by: `${SYNC_CLIENT_ID}|${cloudSyncCfg.terminal}`,
          updated_at: adestData.updatedAt
        }).replace(/\\u0000/g, '');
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          }),
          body: bodyStr
        });
        if (r.ok && typeof publicarConfigPortalPublicoNuvem === 'function') {
          publicarConfigPortalPublicoNuvem().catch(() => {});
        }
        return r.ok;
      } catch (e) {
        return false;
      }
    }

    function montarEspelhoSeguroPapeleta(sheet) {
      // ZERO NIP pré-existente do banco, ZERO outros militares — traineeSelfData só guarda o que o próprio militar preencher no celular
      const sd = (sheet?.traineeSelfData && typeof sheet.traineeSelfData === 'object') ? sheet.traineeSelfData : {};
      return {
        token: sheet.token,
        rank: sheet.rank || '',
        nomeGuerra: sheet.nomeGuerra || '',
        roleName: sheet.roleName || '',
        photoDataUrl: sheet.photoDataUrl || '',
        status: sheet.status || 'PREENCHENDO',
        supervisorNote: sheet.supervisorNote || '',
        traineeSelfData: {
          fullName: String(sd.fullName || ''),
          nip: String(sd.nip || ''),
          originSector: String(sd.originSector || ''),
          phone: String(sd.phone || '')
        },
        items: (sheet.items || []).map(it => ({
          id: it.id,
          group: it.group || 'Geral',
          text: it.text || '',
          done: Boolean(it.done),
          instructor: it.instructor || '',
          date: it.date || '',
          note: it.note || ''
        })),
        createdAt: sheet.createdAt || new Date().toISOString(),
        submittedAt: sheet.submittedAt || '',
        reviewedAt: sheet.reviewedAt || '',
        updatedAt: sheet.updatedAt || new Date().toISOString()
      };
    }

    async function publicarEspelhoPapeletaNuvem(sheet) {
      if (!sheet?.token || !cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return false;
      const mirror = montarEspelhoSeguroPapeleta(sheet);
      const roomId = ADEST_SHEET_PREFIX + sheet.token;
      try {
        const rpc = await chamarRpcSupabase('smm_save_public_sheet', { p_room_id: roomId, p_state_json: mirror });
        if (rpc.ok) return true;
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          }),
          body: JSON.stringify({
            room_id: roomId,
            state_json: mirror,
            cnpa_json: {},
            history_json: {},
            updated_by: `adest_pub|${sheet.token}`,
            updated_at: mirror.updatedAt
          })
        });
        return r.ok;
      } catch (e) {
        return false;
      }
    }

    async function mesclarEspelhosRemotosEmAdest() {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return { changed: 0, submittedNames: [] };
      const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=like.${encodeURIComponent(ADEST_SHEET_PREFIX + '%')}&select=room_id,state_json,updated_at`, {
        headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
      });
      if (!r.ok) return { changed: 0, submittedNames: [] };
      const rows = await r.json();
      let changed = 0;
      const submittedNames = [];
      (rows || []).forEach(row => {
        const remote = row?.state_json;
        if (!remote || !remote.token || remote.status === 'REVOGADA') return;
        const localSheet = (adestData.sheets || []).find(s => s.token === remote.token);
        if (!localSheet) return;
        const rTime = String(remote.updatedAt || row.updated_at || '');
        const lTime = String(localSheet.updatedAt || '');
        if (rTime && lTime && rTime <= lTime) return;
        if (localSheet.status === 'APROVADA') return;
        const prevStatus = localSheet.status;
        localSheet.items = Array.isArray(remote.items) ? remote.items : localSheet.items;
        localSheet.status = remote.status || localSheet.status;
        localSheet.submittedAt = remote.submittedAt || localSheet.submittedAt;
        if (remote.photoDataUrl && remote.photoDataUrl.startsWith('data:image/')) {
          localSheet.photoDataUrl = remote.photoDataUrl;
          const p = (adestData.people || []).find(x => x.id === localSheet.personId);
          if (p) p.photoDataUrl = remote.photoDataUrl;
        }
        if (remote.traineeSelfData && typeof remote.traineeSelfData === 'object') {
          const sd = remote.traineeSelfData;
          localSheet.traineeSelfData = {
            fullName: String(sd.fullName || '').trim(),
            nip: String(sd.nip || '').trim(),
            originSector: String(sd.originSector || '').trim(),
            phone: String(sd.phone || '').trim()
          };
          const p = (adestData.people || []).find(x => x.id === localSheet.personId);
          if (p) {
            if (localSheet.traineeSelfData.fullName) {
              p.fullName = localSheet.traineeSelfData.fullName.toUpperCase();
              p.nomeCompleto = p.fullName;
            }
            if (localSheet.traineeSelfData.nip && /^\d{2}\.\d{4}\.\d{2}$/.test(localSheet.traineeSelfData.nip)) {
              p.nip = localSheet.traineeSelfData.nip;
            }
            if (localSheet.traineeSelfData.originSector) {
              p.originSector = localSheet.traineeSelfData.originSector;
            }
            if (localSheet.traineeSelfData.phone) {
              if (!p.sectionProfile || typeof p.sectionProfile !== 'object') p.sectionProfile = {};
              p.sectionProfile.phone = localSheet.traineeSelfData.phone;
            }
          }
        }
        localSheet.updatedAt = rTime || new Date().toISOString();
        changed++;
        if (prevStatus !== 'AGUARDANDO_REVISAO' && localSheet.status === 'AGUARDANDO_REVISAO') {
          submittedNames.push(`${localSheet.rank} ${localSheet.nomeGuerra}`.trim());
        }
      });
      if (changed > 0) await salvarAdestNuvem();
      const fichaRes = (typeof mesclarEspelhosFichasSecao === 'function')
        ? await mesclarEspelhosFichasSecao()
        : { changed: 0, submittedNames: [] };
      return {
        changed: changed + (fichaRes.changed || 0),
        submittedNames: [...submittedNames, ...(fichaRes.submittedNames || [])]
      };
    }

    async function sincronizarAdestramentoNuvem(avisar = false) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) {
        if (avisar) mostrarToast('⚠️ Supabase não configurado.');
        return;
      }
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(ADEST_ROOM_ID)}&select=state_json,updated_at`, {
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
        });
        if (r.ok) {
          const rows = await r.json();
          const remote = rows?.[0]?.state_json;
          if (remote && typeof remote === 'object' && Object.keys(remote).length) {
            const remoteSheets = Array.isArray(remote.sheets) ? remote.sheets : [];
            const remoteTpls = normalizarTemplatesAdest(remote.templates, remoteSheets);
            adestData = {
              ...remote,
              people: Array.isArray(remote.people) ? remote.people : [],
              sheets: remoteSheets,
              orders: Array.isArray(remote.orders) ? remote.orders : [],
              templates: remoteTpls,
              osConfig: { ...DEFAULT_ADEST_OS_CFG, ...(remote.osConfig || {}) },
              securityCfg: { ...criarSecurityCfgPadrao(), ...(remote.securityCfg || {}) },
              customFields: Array.isArray(remote.customFields) ? remote.customFields : [],
              sitrepConfig: { alertTime: '09:30', headerText: '*Bom dia, SITREP do 122.*', ...(remote.sitrepConfig || {}) },
              sitrepDays: (remote.sitrepDays && typeof remote.sitrepDays === 'object') ? remote.sitrepDays : {},
              pendingApprovals: Array.isArray(remote.pendingApprovals) ? remote.pendingApprovals : (Array.isArray(adestData?.pendingApprovals) ? adestData.pendingApprovals : []),
              dismissedAlertsV48: (remote.dismissedAlertsV48 && typeof remote.dismissedAlertsV48 === 'object') ? remote.dismissedAlertsV48 : ((adestData?.dismissedAlertsV48 && typeof adestData.dismissedAlertsV48 === 'object') ? adestData.dismissedAlertsV48 : {}),
              updatedAt: rows[0].updated_at || new Date().toISOString()
            };
            if (typeof descriptografarOficiaisEmMemoria === 'function') {
              await descriptografarOficiaisEmMemoria();
            }
            if (!remoteTpls.some(t => t.id === adestSelectedTplId) && remoteTpls[0]) {
              adestSelectedTplId = remoteTpls[0].id;
            }
          }
        }
        const mergeRes = await mesclarEspelhosRemotosEmAdest();
        if (typeof sincronizarInboxPortalPublico === 'function') await sincronizarInboxPortalPublico();
        if (typeof sincronizarSitrepNuvem === 'function') await sincronizarSitrepNuvem();
        if (!window._portalPubSyncedOnce && typeof publicarConfigPortalPublicoNuvem === 'function' && (adestData.people || []).some(p => p.isSectionMember)) {
          window._portalPubSyncedOnce = true;
          publicarConfigPortalPublicoNuvem().catch(() => {});
        }
        salvarAdestLocal();
        adestLoadedFromCloud = true;
        atualizarBadgesAdestramento();
        if (typeof atualizarVisibilidadeMonitorPorSessaoV50 === 'function') {
          atualizarVisibilidadeMonitorPorSessaoV50();
        }
        if (document.getElementById('secSubAdestramento')?.classList.contains('active')) {
          renderizarPainelAdestramento();
        }
        if (document.getElementById('secSubSecao122')?.classList.contains('active') && typeof renderizarPainelSecaoCH122 === 'function') {
          renderizarPainelSecaoCH122();
        }
        if (mergeRes.submittedNames.length) {
          mostrarToast(`🔔 Ficha de Capacitação enviada para revisão por: ${mergeRes.submittedNames.join(', ')}!`);
        } else if (avisar) {
          mostrarToast(mergeRes.changed > 0
            ? `🔄 ${mergeRes.changed} ficha(s) atualizada(s) pelos militares!`
            : `☁️ Capacitação atualizada (${adestData.people.length} militar(es), ${adestData.sheets.length} ficha(s), ${adestData.orders.length} OS).`);
        }
      } catch (e) {
        if (avisar) mostrarToast('⚠️ Erro ao sincronizar Adestramento com a nuvem.');
      }
    }

    async function sincronizarPapeletasPublicasSilencioso() {
      if (adestSyncPollBusy || !cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
      adestSyncPollBusy = true;
      try {
        const res = await mesclarEspelhosRemotosEmAdest();
        if (res.changed > 0) {
          atualizarBadgesAdestramento();
          if (document.getElementById('secSubAdestramento')?.classList.contains('active')) {
            renderizarPainelAdestramento();
          }
          if (res.submittedNames.length) {
            mostrarToast(`🔔 Ficha de Capacitação enviada para revisão por: ${res.submittedNames.join(', ')}!`);
          }
        }
      } catch (e) {} finally {
        adestSyncPollBusy = false;
      }
    }

    function atualizarBadgesAdestramento() {
      const pendRev = (adestData.sheets || []).filter(s => s.status === 'AGUARDANDO_REVISAO').length;
      const secAlerts = (typeof coletarAlertasSecaoCH122 === 'function')
        ? coletarAlertasSecaoCH122().filter(a => a.severity === 'crit' || a.severity === 'warn')
        : [];
      const osCnt = (adestData.orders || []).length;
      const totalAlert = pendRev + secAlerts.length;
      const bMain = document.getElementById('secAdestBadge');
      if (bMain) {
        bMain.style.display = totalAlert > 0 ? 'inline-flex' : 'none';
        bMain.textContent = secAlerts.length && pendRev
          ? `${pendRev} rev. • ${secAlerts.length} al.`
          : (pendRev ? `${pendRev} rev.` : `${secAlerts.length} al.`);
      }
      const bSec = document.getElementById('adestSecAlertsBadge');
      if (bSec) {
        bSec.style.display = secAlerts.length > 0 ? 'inline-flex' : 'none';
        bSec.textContent = String(secAlerts.length);
      }
      const bPap = document.getElementById('adestPapeletasPendBadge');
      if (bPap) {
        bPap.style.display = pendRev > 0 ? 'inline-flex' : 'none';
        bPap.textContent = String(pendRev);
      }
      const bOs = document.getElementById('adestOsCountBadge');
      if (bOs) {
        bOs.style.display = osCnt > 0 ? 'inline-flex' : 'none';
        bOs.textContent = String(osCnt);
      }
    }

    function abrirSubAbaAdestramento() {
      sincronizarAdestramentoNuvem(false);
      renderizarPainelAdestramento();
    }

    function trocarSubPainelAdestramento(panel, _skipHist = false) {
      if (panel === 'secao') {
        trocarSubAbaSecao('secao122');
        return;
      }
      if (!_skipHist && panel !== adestInnerTab && typeof registrarPassoNavegacao === 'function') registrarPassoNavegacao();
      adestInnerTab = panel || 'smm';
      document.querySelectorAll('#secAdestInnerTabs .sec-inner-tab').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-apanel') === adestInnerTab);
      });
      const map = {
        smm: 'adestPanelSmm',
        papeletas: 'adestPanelPapeletas',
        os: 'adestPanelOs',
        modelos: 'adestPanelModelos'
      };
      Object.values(map).forEach(id => document.getElementById(id)?.classList.remove('active'));
      document.getElementById(map[adestInnerTab] || 'adestPanelSmm')?.classList.add('active');
      renderizarPainelAdestramento();
    }

    function renderizarKpisAdestramento() {
      const box = document.getElementById('adestKpiStrip');
      if (!box) return;
      const people = adestData.people || [];
      const smmPeople = people.filter(p => p.servesSmm !== false);
      const secPeople = people.filter(p => p.isSectionMember);
      const hab = smmPeople.filter(p => p.status === 'HABILITADO').length;
      const habOf = smmPeople.filter(p => p.status === 'HABILITADO' && p.circle === 'Oficial').length;
      const habPr = smmPeople.filter(p => p.status === 'HABILITADO' && p.circle !== 'Oficial').length;
      const pendRev = (adestData.sheets || []).filter(s => s.status === 'AGUARDANDO_REVISAO').length;
      const emAdest = (adestData.sheets || []).filter(s => s.status === 'PREENCHENDO' || s.status === 'DEVOLVIDA').length;
      const osAss = (adestData.orders || []).filter(o => o.status === 'ASSINADA').length;
      const osPend = (adestData.orders || []).filter(o => o.status !== 'ASSINADA').length;
      const secAlerts = (typeof coletarAlertasSecaoCH122 === 'function') ? coletarAlertasSecaoCH122() : [];
      const secCritWarn = secAlerts.filter(a => a.severity === 'crit' || a.severity === 'warn').length;
      const secOf = secPeople.filter(p => p.circle === 'Oficial').length;
      const secPr = secPeople.filter(p => p.circle !== 'Oficial').length;
      box.innerHTML = `
        <div class="adest-kpi" style="border-top-color:#10b981;"><span class="adest-kpi-lbl">✅ Habilitados SMM</span><span class="adest-kpi-val" style="color:#10b981;">${hab}</span><span class="adest-kpi-sub">${habOf} Oficial(is) • ${habPr} Praça(s)</span></div>
        <div class="adest-kpi" style="border-top-color:${secCritWarn ? '#f59e0b' : '#0284c7'};"><span class="adest-kpi-lbl">🏛️ Seção CH-12.2</span><span class="adest-kpi-val" style="color:${secCritWarn ? '#fbbf24' : '#38bdf8'};">${secPeople.length}</span><span class="adest-kpi-sub">${secOf} Of. • ${secPr} Pr.${secCritWarn ? ` • 🚨 ${secCritWarn} alerta(s)` : ''}</span></div>
        <div class="adest-kpi" style="border-top-color:${pendRev ? '#f59e0b' : '#64748b'};"><span class="adest-kpi-lbl">📋 Capacitações</span><span class="adest-kpi-val" style="color:${pendRev ? '#fbbf24' : 'var(--accent)'};">${pendRev} rev.</span><span class="adest-kpi-sub">${emAdest} em andamento</span></div>
        <div class="adest-kpi" style="border-top-color:#a855f7;"><span class="adest-kpi-lbl">📜 Ordens de Serviço</span><span class="adest-kpi-val" style="color:#c084fc;">${osAss}</span><span class="adest-kpi-sub">${osAss} assinada(s) • ${osPend} em trâmite</span></div>`;
    }

    function renderizarPainelAdestramento() {
      if (typeof garantirSubMouraSeedCarregadoSMM === 'function') garantirSubMouraSeedCarregadoSMM();
      atualizarBadgesAdestramento();
      renderizarKpisAdestramento();
      if (adestInnerTab === 'smm') renderizarPainelAdestSmm();
      else if (adestInnerTab === 'papeletas') renderizarPainelAdestPapeletas();
      else if (adestInnerTab === 'os') renderizarPainelAdestOs();
      else if (adestInnerTab === 'modelos') renderizarPainelAdestModelos();
      if (document.getElementById('secSubSecao122')?.classList.contains('active') && typeof renderizarPainelSecaoCH122 === 'function') {
        renderizarPainelSecaoCH122();
      }
    }

    function obterFuncoesDisponiveisAdest() {
      const set = new Set((adestData.templates || []).map(t => t.roleName).filter(Boolean));
      ['Previsor', 'Supervisor'].forEach(r => set.add(r));
      return Array.from(set);
    }

    // --- 23.1 EFETIVO (SERVIÇO SMM E SEÇÃO CH-12.2) ---
    function atualizarPreviewFotoPessoaModal() {
      const box = document.getElementById('adestPersonPhotoPreview');
      if (!box) return;
      const nm = document.getElementById('adestPersonNomeGuerra')?.value || '?';
      box.innerHTML = htmlAvatarMilitar(adestModalPhotoDataUrl, nm, true);
    }

    async function selecionarFotoPessoaModal(inputEl) {
      const f = inputEl?.files?.[0];
      if (!f) return;
      abrirEditorCropFoto(f, dataUrl => {
        adestModalPhotoDataUrl = dataUrl;
        atualizarPreviewFotoPessoaModal();
        mostrarToast('📷 Foto enquadrada e carregada (salve o cadastro para confirmar).');
      });
      setTimeout(() => { try { if (inputEl) inputEl.value = ''; } catch (e) {} }, 250);
    }

    function removerFotoPessoaModal() {
      adestModalPhotoDataUrl = '';
      atualizarPreviewFotoPessoaModal();
    }

    function abrirModalPessoaAdest(personId = null, presetSecao = false) {
      const p = personId ? (adestData.people || []).find(x => x.id === personId) : null;
      if (p && militarEstaBloqueadoOficial(p)) {
        exigirDesbloqueioOficiais(() => abrirModalPessoaAdest(personId, presetSecao));
        return;
      }
      document.getElementById('adestPersonModalTitle').textContent = p ? `✏️ Editar Militar — ${p.rank} ${p.nomeGuerra}` : (presetSecao ? '➕ Novo Militar da Seção CH-12.2' : '➕ Cadastrar Militar');
      document.getElementById('adestPersonId').value = p?.id || '';
      document.getElementById('adestPersonCircle').value = p?.circle || 'Praça';
      const rankEl = document.getElementById('adestPersonRank');
      if (rankEl) rankEl.value = p?.rank || '';
      if (typeof preencherSelectPostoProfV46 === 'function') {
        preencherSelectPostoProfV46('adestPersonPosto', 'adestPersonProf', p?.rank || '');
      }
      document.getElementById('adestPersonNomeGuerra').value = p?.nomeGuerra || '';
      document.getElementById('adestPersonNomeCompleto').value = p?.nomeCompleto || '';
      document.getElementById('adestPersonNip').value = formatarMascaraNip(p?.nip || '');
      const isSec = p ? Boolean(p.isSectionMember) : Boolean(presetSecao);
      document.getElementById('adestPersonIsSec').checked = isSec;
      document.getElementById('adestPersonSecRoleWrap').style.display = isSec ? 'flex' : 'none';
      document.getElementById('adestPersonSecRole').value = p?.sectionRole || '';
      document.getElementById('adestPersonServesSmm').checked = p ? (p.servesSmm !== false) : true;
      document.getElementById('adestPersonOrigin').value = typeof normalizarDivisaoOficialV45 === 'function'
        ? normalizarDivisaoOficialV45(p?.originSector || (isSec ? 'CH12.2' : 'OUTROS'))
        : (p?.originSector || (isSec ? 'CH12.2' : 'OUTROS'));
      document.getElementById('adestPersonStatus').value = p?.status || 'ADESTRAMENTO';
      document.getElementById('adestPersonObs').value = p?.obs || '';
      adestModalPhotoDataUrl = p?.photoDataUrl || '';
      atualizarPreviewFotoPessoaModal();

      const rolesBox = document.getElementById('adestPersonRolesChecks');
      const curRoles = new Set(p?.qualifiedRoles || []);
      rolesBox.innerHTML = obterFuncoesDisponiveisAdest().map(r => `
        <label style="display:inline-flex;align-items:center;gap:5px;font-size:0.76rem;cursor:pointer;">
          <input type="checkbox" class="adest-role-chk" value="${escapeHtml(r)}" ${curRoles.has(r) ? 'checked' : ''} style="width:15px;height:15px;accent-color:var(--success);" />
          <span>${escapeHtml(r)}</span>
        </label>`).join('');
      document.getElementById('adestPersonBackdrop').classList.add('open');
    }

    async function salvarPessoaAdest(opts = {}) {
      const id = document.getElementById('adestPersonId').value;
      const circle = document.getElementById('adestPersonCircle').value;
      const rankComb = typeof lerPostoProfCombinadoV46 === 'function'
        ? lerPostoProfCombinadoV46('adestPersonPosto', 'adestPersonProf', 'adestPersonRank')
        : '';
      const rank = (rankComb || document.getElementById('adestPersonRank')?.value || '').trim().toUpperCase();
      const nomeGuerra = (document.getElementById('adestPersonNomeGuerra').value || '').trim().toUpperCase();
      const nipFmt = formatarMascaraNip(document.getElementById('adestPersonNip').value || '');
      const allowPendingNip = Boolean(opts?.allowPendingNip);
      if (!rank || !nomeGuerra) {
        mostrarToast('⚠️ Informe Posto/Graduação e Nome de Guerra.');
        return null;
      }
      if (!allowPendingNip && !/^\d{2}\.\d{4}\.\d{2}$/.test(nipFmt)) {
        mostrarToast('⚠️ O NIP é obrigatório no formato 00.0000.00 (8 dígitos). Para enviar link de preenchimento sem NIP, use "🔗 Salvar & Gerar Link".');
        document.getElementById('adestPersonNip')?.focus();
        return null;
      }
      const qualifiedRoles = Array.from(document.querySelectorAll('.adest-role-chk:checked')).map(el => el.value);
      const isSectionMember = document.getElementById('adestPersonIsSec').checked;
      const obj = {
        id: id || ('mil_' + Date.now() + '_' + Math.floor(Math.random() * 999)),
        circle,
        rank,
        nomeGuerra,
        nomeCompleto: (document.getElementById('adestPersonNomeCompleto').value || '').trim().toUpperCase(),
        nip: /^\d{2}\.\d{4}\.\d{2}$/.test(nipFmt) ? nipFmt : '',
        isSectionMember,
        servesSmm: document.getElementById('adestPersonServesSmm').checked,
        sectionRole: isSectionMember ? (document.getElementById('adestPersonSecRole').value || '').trim().toUpperCase() : '',
        originSector: typeof normalizarDivisaoOficialV45 === 'function'
          ? normalizarDivisaoOficialV45(document.getElementById('adestPersonOrigin').value || (isSectionMember ? 'CH12.2' : 'OUTROS'))
          : ((document.getElementById('adestPersonOrigin').value || '').trim().toUpperCase() || (isSectionMember ? 'CH12.2' : '')),
        status: document.getElementById('adestPersonStatus').value || 'ADESTRAMENTO',
        qualifiedRoles,
        photoDataUrl: adestModalPhotoDataUrl || '',
        obs: (document.getElementById('adestPersonObs').value || '').trim().toUpperCase(),
        updatedAt: new Date().toISOString()
      };
      const idx = (adestData.people || []).findIndex(x => x.id === id);
      let savedObj = obj;
      if (idx >= 0) {
        savedObj = { ...adestData.people[idx], ...obj };
        adestData.people.splice(idx, 1, savedObj);
      } else {
        const maxOrd = (adestData.people || []).reduce((m, x) => Math.max(m, Number.isFinite(x.sortOrder) ? x.sortOrder : 0), 0);
        savedObj.sortOrder = maxOrd + 10;
        adestData.people.push(savedObj);
      }

      await salvarAdestNuvem();
      if (typeof propagarAlteracoesMilitarSistemaV48 === 'function') propagarAlteracoesMilitarSistemaV48(savedObj.id);
      fecharModal('adestPersonBackdrop');
      renderizarPainelAdestramento();
      if (typeof renderizarPainelSecaoCH122 === 'function') renderizarPainelSecaoCH122();
      if (typeof renderizarPainelSitrepSecao === 'function') renderizarPainelSitrepSecao();
      if (typeof renderizarBannerAprovacoesSupervisorV46 === 'function') renderizarBannerAprovacoesSupervisorV46();
      mostrarToast(`✅ Militar "${rank} ${nomeGuerra}" salvo!`);
      return savedObj;
    }

    async function salvarPessoaAdestEGerarLinkV46() {
      const p = await salvarPessoaAdest({ allowPendingNip: true });
      if (!p) return null;
      if (typeof gerarECopiarLinkFichaSecao === 'function') {
        await gerarECopiarLinkFichaSecao(p.id);
      }
      return p;
    }

    function pesoHierarquiaPostoMB(rank, circle = '') {
      const r = normTxtSemAcento(String(rank || '')).toUpperCase().replace(/\s+/g, '');
      if (/\bAE\b|ALTE/.test(r)) return 10;
      if (/\bVA\b|VICE/.test(r)) return 15;
      if (/\bCA\b|CONTRA/.test(r)) return 20;
      if (/CMG|CAPITAODEMAR/.test(r)) return 30;
      if (/\bCF\b|FRAGATA/.test(r)) return 40;
      if (/\bCC\b|CORVETA/.test(r)) return 50;
      if (/\bCT\b|CAPITAOTEN/.test(r)) return 60;
      if (/1[º°O]?TEN|\b1T\b/.test(r)) return 70;
      if (/2[º°O]?TEN|\b2T\b/.test(r)) return 80;
      if (/\bGM\b|GUARDAM/.test(r)) return 90;
      if (/\bSO\b|SUBOF/.test(r)) return 100;
      if (/1[º°O]?SG|1[º°O]?SARG/.test(r)) return 110;
      if (/2[º°O]?SG|2[º°O]?SARG/.test(r)) return 120;
      if (/3[º°O]?SG|3[º°O]?SARG/.test(r)) return 130;
      if (/\bCB\b|CABO/.test(r)) return 140;
      if (/\bMN\b|MARINH/.test(r)) return 150;
      return circle === 'Oficial' ? 95 : 160;
    }

    function obterPessoasOrdenadasAdest(sourceList = null) {
      const arr = Array.isArray(sourceList) ? [...sourceList] : [...(adestData.people || [])];
      return arr.sort((a, b) => {
        const oa = Number.isFinite(a?.sortOrder) ? a.sortOrder : null;
        const ob = Number.isFinite(b?.sortOrder) ? b.sortOrder : null;
        if (oa !== null && ob !== null && oa !== ob) return oa - ob;
        if (oa !== null && ob === null) return -1;
        if (oa === null && ob !== null) return 1;
        const pa = pesoHierarquiaPostoMB(a?.rank, a?.circle);
        const pb = pesoHierarquiaPostoMB(b?.rank, b?.circle);
        if (pa !== pb) return pa - pb;
        return String(a?.nomeGuerra || '').localeCompare(String(b?.nomeGuerra || ''));
      });
    }

    async function moverOrdemPessoaAdest(personId, delta, scope = 'smm') {
      const ordered = obterPessoasOrdenadasAdest();
      const filtered = scope === 'secao'
        ? ordered.filter(p => p.isSectionMember)
        : ordered.filter(p => p.servesSmm !== false);
      const pos = filtered.findIndex(p => p.id === personId);
      const targetPos = pos + delta;
      if (pos < 0 || targetPos < 0 || targetPos >= filtered.length) return;
      ordered.forEach((p, idx) => { p.sortOrder = (idx + 1) * 10; });
      const a = filtered[pos];
      const b = filtered[targetPos];
      const tmp = a.sortOrder;
      a.sortOrder = b.sortOrder;
      b.sortOrder = tmp;
      await salvarAdestNuvem();
      renderizarPainelAdestramento();
      if (typeof renderizarPainelSecaoCH122 === 'function') renderizarPainelSecaoCH122();
      if (typeof renderizarPainelSitrepSecao === 'function') renderizarPainelSitrepSecao();
    }

    async function ordenarEfetivoPorPostoGrad() {
      const arr = [...(adestData.people || [])].sort((a, b) => {
        const pa = pesoHierarquiaPostoMB(a?.rank, a?.circle);
        const pb = pesoHierarquiaPostoMB(b?.rank, b?.circle);
        if (pa !== pb) return pa - pb;
        return String(a?.nomeGuerra || '').localeCompare(String(b?.nomeGuerra || ''));
      });
      arr.forEach((p, idx) => { p.sortOrder = (idx + 1) * 10; });
      await salvarAdestNuvem();
      renderizarPainelAdestramento();
      if (typeof renderizarPainelSecaoCH122 === 'function') renderizarPainelSecaoCH122();
      if (typeof renderizarPainelSitrepSecao === 'function') renderizarPainelSitrepSecao();
      mostrarToast('⚖️ Efetivo ordenado por Posto/Graduação! Use ▲/▼ para ajustar antiguidade.');
    }

    async function vincularMilitarASecao(personId, abrirFichaDepois = false) {
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!p) return;
      p.isSectionMember = true;
      if (!p.originSector) p.originSector = 'CH-12.2';
      if (!p.secProfile) p.secProfile = criarPerfilSecaoPadrao(p);
      p.updatedAt = new Date().toISOString();
      await salvarAdestNuvem();
      renderizarPainelAdestramento();
      mostrarToast(`🏛️ ${p.rank} ${p.nomeGuerra} vinculado(a) ao Efetivo da Seção CH-12.2!`);
      if (abrirFichaDepois) {
        trocarSubPainelAdestramento('secao');
        abrirModalFichaSecaoCH122(p.id);
      }
    }

    async function puxarMilitarSelecionadoParaSecao() {
      const sel = document.getElementById('sec122PullFromSmmSelect');
      const pid = sel?.value || '';
      if (!pid) { mostrarToast('⚠️ Selecione um militar do Efetivo SMM para puxar para a Seção CH-12.2.'); return; }
      await vincularMilitarASecao(pid, true);
    }

    function removerMilitarDaSecaoCH122(personId) {
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!p) return;
      abrirConfirmacao('➖ Desvincular da Seção CH-12.2', `Retirar "${p.rank} ${p.nomeGuerra}" do efetivo interno da Seção CH-12.2? (Ele continuará no Efetivo de Serviço SMM se concorrer à escala.)`, async () => {
        p.isSectionMember = false;
        p.updatedAt = new Date().toISOString();
        await salvarAdestNuvem();
        renderizarPainelAdestramento();
        mostrarToast(`✅ ${p.rank} ${p.nomeGuerra} desvinculado(a) da Seção CH-12.2.`);
      }, 'Desvincular', false);
    }

    function excluirPessoaAdest(personId) {
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!p) return;
      abrirConfirmacao('🗑️ Excluir Militar', `Mover "${p.rank} ${p.nomeGuerra}" para a Lixeira? (As OS já registradas serão mantidas e você pode restaurar o militar pela Lixeira.)`, async () => {
        if (typeof enviarParaLixeiraSMM === 'function') {
          enviarParaLixeiraSMM({ tipo: 'MILITAR', titulo: `${p.rank} ${p.nomeGuerra}`, detalhe: `${p.circle}${p.isSectionMember ? ' • Seção CH-12.2' : ' • SMM'}`, payload: p });
        }
        adestData.people = adestData.people.filter(x => x.id !== personId);
        await salvarAdestNuvem({ allowEmptyPeople: (adestData.people || []).length === 0 });
        renderizarPainelAdestramento();
        if (typeof renderizarPainelSecaoCH122 === 'function') renderizarPainelSecaoCH122();
        mostrarToast('🗑️ Militar movido para a Lixeira (recuperável).');
      }, 'Mover p/ Lixeira', true);
    }

    function renderizarPainelAdestSmm() {
      const box = document.getElementById('adestPanelSmm');
      if (!box) return;
      const fQ = (document.getElementById('adestSmmSearch')?.value || '').trim().toLowerCase();
      const fCirc = document.getElementById('adestSmmCircle')?.value || 'ALL';
      const fOrig = document.getElementById('adestSmmOrigin')?.value || 'ALL';
      const fSt = document.getElementById('adestSmmStatus')?.value || 'ALL';

      const base = obterPessoasOrdenadasAdest().filter(p => p.servesSmm !== false);
      const roleCounts = {};
      obterFuncoesDisponiveisAdest().forEach(r => {
        roleCounts[r] = base.filter(p => p.status === 'HABILITADO' && (p.qualifiedRoles || []).includes(r)).length;
      });

      const list = base.filter(p => {
        if (fCirc !== 'ALL' && p.circle !== fCirc) return false;
        if (fOrig === 'SEC' && !p.isSectionMember) return false;
        if (fOrig === 'EXT' && p.isSectionMember) return false;
        if (fSt !== 'ALL' && p.status !== fSt) return false;
        if (fQ && !`${p.rank} ${p.nomeGuerra} ${p.nomeCompleto || ''} ${p.originSector || ''} ${(p.qualifiedRoles || []).join(' ')}`.toLowerCase().includes(fQ)) return false;
        return true;
      });
      const canReorder = !fQ && fCirc === 'ALL' && fOrig === 'ALL' && fSt === 'ALL';

      const summaryChips = Object.entries(roleCounts).map(([r, c]) => `<span class="badge ${c > 0 ? 'badge-success' : 'badge-muted'}">${escapeHtml(r)}: ${c}</span>`).join(' ');
      const rowsHtml = list.length ? list.map((p, idx) => {
        const st = ADEST_STATUS_META[p.status] || ADEST_STATUS_META.ADESTRAMENTO;
        const osList = (adestData.orders || []).filter(o => o.personId === p.id);
        const osTags = osList.map(o => `<span class="badge ${o.status === 'ASSINADA' ? 'badge-success' : 'badge-warn'}" style="font-size:0.65rem;">OS ${escapeHtml(o.osNumber || 's/n')}-${escapeHtml(o.osYear || '')}</span>`).join(' ');
        const rolesTxt = (p.qualifiedRoles || []).length ? p.qualifiedRoles.map(r => `<span class="badge badge-info" style="font-size:0.65rem;">${escapeHtml(r)}</span>`).join(' ') : '<span style="font-size:0.71rem;color:var(--text-muted);">Em capacitação</span>';
        const secBtn = p.isSectionMember
          ? `<button class="btn btn-xs btn-info" onclick="trocarSubPainelAdestramento('secao');abrirModalFichaSecaoCH122('${p.id}')" title="Abrir Ficha Completa da Seção CH-12.2">🗂️ Ficha 12.2</button>`
          : `<button class="btn btn-xs" style="border-color:rgba(56,189,248,0.5);color:#7dd3fc;" onclick="vincularMilitarASecao('${p.id}',false)" title="Puxar este militar também para o Efetivo da Seção CH-12.2">🏛️ + Seção 12.2</button>`;
        return `<tr data-person-id="${p.id}">
          <td style="width:74px;">
            <div class="sec122-order-cell">
              <span class="mono" style="font-size:0.71rem;font-weight:800;color:var(--text-muted);min-width:20px;">#${idx + 1}</span>
              ${canReorder ? `<span class="smm-drag-handle" draggable="true" title="Segure e arraste a linha para ajustar antiguidade" style="cursor:grab;padding:2px 6px;border-radius:5px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.3);font-weight:800;">⠿</span>` : ''}
            </div>
          </td>
          <td>
            <button type="button" class="sec122-name-trigger" onclick="if(typeof abrirDossieMilitarSMM==='function')abrirDossieMilitarSMM('${p.id}');else if(${p.isSectionMember ? 'true' : 'false'})abrirModalFichaSecaoCH122('${p.id}','busca');else abrirModalPessoaAdest('${p.id}');" title="Clique para abrir o Card / Dossiê completo deste militar (anexos, OS, capacitação e resumo)">${htmlAvatarMilitar(p.photoDataUrl, p.nomeGuerra)}<div><strong class="sec122-name-title">${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)} <span style="font-size:0.68rem;opacity:0.75;">↗</span></strong><div style="font-size:0.69rem;color:var(--text-muted);">${escapeHtml(p.circle)}${p.nip ? ` • ${escapeHtml(p.nip)}` : ''}${p.nomeCompleto ? ` • ${escapeHtml(p.nomeCompleto)}` : ''}</div></div></button>
          </td>
          <td>${p.isSectionMember ? `<span class="badge badge-success">🏛️ CH-12.2</span>` : `<span class="badge badge-muted">${escapeHtml(p.originSector || 'Externo')}</span>`}</td>
          <td><div style="display:flex;gap:3px;flex-wrap:wrap;">${rolesTxt}</div>${osTags ? `<div style="display:flex;gap:3px;flex-wrap:wrap;margin-top:2px;">${osTags}</div>` : ''}</td>
          <td><span class="badge ${st.cls}">${st.label}</span></td>
          <td style="white-space:nowrap;">
            ${secBtn}
            <button class="btn btn-xs btn-success" onclick="abrirModalNovaPapeletaRapida('${p.id}')" title="Gerar Ficha de Capacitação para Serviço e link para o celular">📋 Capacitação</button>
            <button class="btn btn-xs btn-warn" onclick="abrirModalOsAdest(null,{personId:'${p.id}'})" title="Gerar ou cadastrar OS">📜 OS</button>
            <button class="btn btn-xs" onclick="abrirModalPessoaAdest('${p.id}')" title="Editar (incl. Nome de Guerra)">✏️</button>
            <button class="btn btn-xs btn-danger" onclick="excluirPessoaAdest('${p.id}')" title="Excluir">🗑️</button>
          </td>
        </tr>`;
      }).join('') : `<tr><td colspan="6"><div class="empty-state" style="padding:20px;">Nenhum militar cadastrado no serviço SMM ainda. Clique em <b>➕ Cadastrar Militar</b> ou <b>⚡ Importar PDF de OS</b> acima.</div></td></tr>`;

      box.innerHTML = `
        <div class="adest-toolbar">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <input id="adestSmmSearch" class="inline-input" style="width:185px;" type="text" value="${escapeHtml(fQ)}" placeholder="🔍 Posto, nome ou setor..." oninput="renderizarPainelAdestSmm()" />
            <select id="adestSmmCircle" class="inline-input" style="width:115px;" onchange="renderizarPainelAdestSmm()">
              <option value="ALL" ${fCirc === 'ALL' ? 'selected' : ''}>Todos círculos</option>
              <option value="Oficial" ${fCirc === 'Oficial' ? 'selected' : ''}>Oficiais</option>
              <option value="Praça" ${fCirc === 'Praça' ? 'selected' : ''}>Praças</option>
            </select>
            <select id="adestSmmOrigin" class="inline-input" style="width:132px;" onchange="renderizarPainelAdestSmm()">
              <option value="ALL" ${fOrig === 'ALL' ? 'selected' : ''}>Todas origens</option>
              <option value="SEC" ${fOrig === 'SEC' ? 'selected' : ''}>🏛️ Só CH-12.2</option>
              <option value="EXT" ${fOrig === 'EXT' ? 'selected' : ''}>Externos à seção</option>
            </select>
            <select id="adestSmmStatus" class="inline-input" style="width:145px;" onchange="renderizarPainelAdestSmm()">
              <option value="ALL" ${fSt === 'ALL' ? 'selected' : ''}>Todos status</option>
              <option value="HABILITADO" ${fSt === 'HABILITADO' ? 'selected' : ''}>✅ Habilitados</option>
              <option value="AGUARDANDO_OS" ${fSt === 'AGUARDANDO_OS' ? 'selected' : ''}>⏳ Aguardando OS</option>
              <option value="ADESTRAMENTO" ${fSt === 'ADESTRAMENTO' ? 'selected' : ''}>🎓 Em Adestramento</option>
              <option value="AFASTADO" ${fSt === 'AFASTADO' ? 'selected' : ''}>⏸️ Afastados</option>
            </select>
            <button type="button" class="btn btn-xs" onclick="ordenarEfetivoPorPostoGrad()" title="Organizar inicialmente por Posto/Graduação (depois use ▲/▼ para ajustar antiguidade)">⚖️ Ordenar Posto/Grad</button>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;"><strong style="font-size:0.71rem;color:var(--text-muted);">Habilitados:</strong> ${summaryChips}</div>
        </div>
        <div style="border:1px solid var(--border);border-radius:8px;overflow:auto;">
          <table class="data-table">
            <thead><tr><th title="Ordem hierárquica / antiguidade — segure ⠿ e arraste para mover">Antig.</th><th>Militar (Foto / Posto / Nome)</th><th>Origem</th><th>Funções &amp; OS</th><th>Status</th><th>Ações</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
      if (canReorder && typeof instalarDragDropOrdemMilitaresV48 === 'function') {
        instalarDragDropOrdemMilitaresV48(box.querySelector('tbody'), 'smm');
      }
    }

    function renderizarPainelAdestSecao() {
      const box = document.getElementById('adestPanelSecao');
      if (!box) return;
      const orderedAll = obterPessoasOrdenadasAdest();
      const list = orderedAll.filter(p => p.isSectionMember);
      const nonSecSmm = orderedAll.filter(p => !p.isSectionMember);
      const alerts = coletarAlertasSecaoCH122();

      const alertsHtml = alerts.length ? `
        <div class="sec122-alert-strip">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:0.78rem;color:#fbbf24;">🚨 Central de Alertas da Seção CH-12.2 (${alerts.length}) — IS (4 meses antes), Promoções, TAF, Afastamentos &amp; Aniversários</strong>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button type="button" class="btn btn-xs btn-info" onclick="copiarResumoAlertasSecao()">📋 Copiar Alertas</button>
              <button type="button" class="btn btn-xs btn-success" onclick="enviarResumoAlertasWhatsapp()">📲 WhatsApp</button>
            </div>
          </div>
          ${alerts.map((a, aIdx) => `
            <div class="sec122-alert-item ${a.severity}">
              <div><strong>${escapeHtml(a.title)}</strong> — ${escapeHtml(a.detail)}</div>
              <div style="display:flex;gap:4px;flex-wrap:wrap;">
                <button type="button" class="btn btn-xs btn-primary" onclick="abrirModalFichaSecaoCH122('${a.personId}','${a.tab || 'carreira'}')">🗂️ Abrir Ficha</button>
                ${a.waMsg ? `<button type="button" class="btn btn-xs btn-success" onclick="abrirAlertaWhatsappSecao(${aIdx})">📲 Avisar WhatsApp</button>` : ''}
              </div>
            </div>`).join('')}
        </div>` : '';

      const pullOpts = nonSecSmm.length
        ? `<div style="display:inline-flex;gap:5px;align-items:center;flex-wrap:wrap;">
            <select id="sec122PullFromSmmSelect" class="inline-input" style="width:220px;">
              <option value="">🔗 Puxar militar do Efetivo SMM...</option>
              ${nonSecSmm.map((p, i) => `<option value="${p.id}">#${i + 1} • ${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)} (${escapeHtml(p.circle)})</option>`).join('')}
            </select>
            <button type="button" class="btn btn-xs btn-info" style="font-weight:800;" onclick="puxarMilitarSelecionadoParaSecao()">➕ Incluir na Seção</button>
          </div>` : '';

      const rowsHtml = list.length ? list.map((p, idx) => {
        const prof = garantirPerfilSecaoMilitar(p);
        const isSt = calcularStatusIsMilitar(prof);
        const prSt = calcularStatusPromocaoMilitar(prof);
        const bday = calcularProximoAniversario(prof.birthDate);
        const activeAbs = obterAfastamentoAtivoOuProximo(prof.absences);
        const sitMeta = SEC122_SITUACAO_META[prof.secSituation] || SEC122_SITUACAO_META.PRONTO;
        const sitBadge = activeAbs && activeAbs.isActive
          ? `<span class="badge badge-warn">${escapeHtml(activeAbs.label)}</span>`
          : `<span class="badge ${sitMeta.cls}">${sitMeta.label}</span>`;
        const embarkTxt = prof.embarkDate ? ` • Embarque ${formatarDataBRCurta(prof.embarkDate)} (${calcularTempoEmbarque(prof.embarkDate)})` : '';
        const fichaBadge = prof.profileStatus === 'RECEBIDA'
          ? `<span class="badge badge-warn" style="font-size:0.64rem;">🔔 Ficha recebida</span>`
          : (prof.profileToken ? `<span class="badge badge-muted" style="font-size:0.64rem;">🔗 Link ativo</span>` : '');
        const coursesCnt = (prof.courses || []).length;

        return `<tr data-person-id="${p.id}">
          <td style="width:74px;">
            <div class="sec122-order-cell">
              <span class="mono" style="font-size:0.71rem;font-weight:800;color:var(--text-muted);min-width:20px;">#${idx + 1}</span>
              <span class="smm-drag-handle" draggable="true" title="Segure e arraste a linha para ajustar antiguidade" style="cursor:grab;padding:2px 6px;border-radius:5px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.3);font-weight:800;">⠿</span>
            </div>
          </td>
          <td>
            <button type="button" class="sec122-name-trigger" onclick="abrirModalFichaSecaoCH122('${p.id}','busca')" title="Clique no nome para abrir a aba exclusiva de ${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}">
              ${htmlAvatarMilitar(p.photoDataUrl, p.nomeGuerra)}
              <div>
                <strong class="sec122-name-title">${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)} <span style="font-size:0.68rem;opacity:0.75;">↗</span></strong> ${fichaBadge}
                <div style="font-size:0.68rem;color:var(--text-muted);">${escapeHtml(p.circle)}${p.sectionRole ? ` • ${escapeHtml(p.sectionRole)}` : ''}${escapeHtml(embarkTxt)}</div>
                ${prof.phone ? `<div class="mono" style="font-size:0.67rem;color:var(--text-muted);">📞 ${escapeHtml(prof.phone)}${prof.emailZimbra ? ` • ✉️ ${escapeHtml(prof.emailZimbra)}` : ''}</div>` : ''}
              </div>
            </button>
          </td>
          <td>
            <div>${sitBadge}</div>
            ${activeAbs && !activeAbs.isActive ? `<div style="font-size:0.67rem;color:#fbbf24;margin-top:2px;">${escapeHtml(activeAbs.label)}</div>` : ''}
            ${prof.vacationNotes ? `<div style="font-size:0.66rem;color:var(--text-muted);margin-top:2px;">🏖️ ${escapeHtml(prof.vacationNotes.slice(0, 48))}</div>` : ''}
          </td>
          <td>
            <span class="badge ${isSt.badgeCls}">${escapeHtml(isSt.shortLabel)}</span>
            <div style="font-size:0.67rem;color:var(--text-muted);margin-top:2px;">${escapeHtml(isSt.subLabel)}</div>
          </td>
          <td>
            <span class="badge ${prSt.badgeCls}">${escapeHtml(prSt.shortLabel)}</span>
            <div style="font-size:0.67rem;color:var(--text-muted);margin-top:2px;">${escapeHtml(prSt.subLabel)}</div>
          </td>
          <td>
            <div style="font-size:0.71rem;">${bday ? `🎂 <b>${bday.ddmm}</b>${bday.daysUntil === 0 ? ' <span class="badge badge-warn">HOJE!</span>' : (bday.daysUntil <= 30 ? ` <span style="color:#c084fc;">(em ${bday.daysUntil}d)</span>` : '')}` : '<span style="color:var(--text-muted);">🎂 —</span>'}</div>
            <div style="font-size:0.68rem;color:var(--text-muted);margin-top:2px;">🎓 <b>${coursesCnt}</b> curso(s)${prof.favoriteTeam ? ` • ⚽ ${escapeHtml(prof.favoriteTeam)}` : ''}</div>
          </td>
          <td style="white-space:nowrap;">
            <button class="btn btn-xs btn-primary" style="font-weight:800;" onclick="abrirModalFichaSecaoCH122('${p.id}')" title="Abrir aba exclusiva com Busca, Carreira, IS, Férias e Cursos">🗂️ Abrir Aba</button>
            <button class="btn btn-xs btn-success" onclick="enviarLembretePrazosWhatsapp('${p.id}')" title="Enviar lembrete dos prazos pendentes (IS, Promoção, TAF) direto no WhatsApp deste militar">📲 Prazos</button>
            <button class="btn btn-xs btn-info" onclick="gerarECopiarLinkFichaSecao('${p.id}')" title="Gerar/copiar link individual p/ o militar preencher no celular">🔗 Link</button>
            <button class="btn btn-xs" onclick="baixarFormularioFichaHtml('${p.id}')" title="Baixar anexo HTML offline p/ enviar ao militar preencher">📎</button>
            <button class="btn btn-xs" onclick="abrirModalPessoaAdest('${p.id}')" title="Editar dados básicos / Nome de Guerra">✏️</button>
            <button class="btn btn-xs btn-danger" onclick="removerMilitarDaSecaoCH122('${p.id}')" title="Retirar da Seção CH-12.2 (mantém no SMM se aplicável)">➖</button>
          </td>
        </tr>`;
      }).join('') : `<tr><td colspan="7"><div class="empty-state" style="padding:24px;">Nenhum militar cadastrado no <b>Efetivo da Seção CH-12.2</b> ainda. Use <b>🔗 Puxar militar do Efetivo SMM</b> acima ou clique em <b>➕ Novo Militar</b> — o controle profundo (Busca, Aniversário, Embarque, Carreira/IS, Férias/Licenças e Cursos) aplica-se exclusivamente ao pessoal da Seção.</div></td></tr>`;

      box.innerHTML = `
        ${alertsHtml}
        <div class="adest-toolbar">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span style="font-size:0.78rem;font-weight:800;color:var(--accent);">🏛️ Efetivo da Seção CH-12.2 (${list.length}) — Oficiais &amp; Praças</span>
            ${pullOpts}
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="abrirModalPessoaAdest(null, true)">➕ Novo Militar</button>
            <button type="button" class="btn btn-xs btn-info" style="font-weight:800;" onclick="abrirModalMatrizCursosSecao()">🎓 Cursos da Seção</button>
            <button type="button" class="btn btn-xs" onclick="imprimirControleBuscaSecaoA4()">🖨️ Controle de Busca A4</button>
            <button type="button" class="btn btn-xs" onclick="baixarFormularioFichaHtml(null)" title="Baixar modelo em branco (HTML offline) para enviar por e-mail/WhatsApp">📎 Anexo em Branco</button>
            <button type="button" class="btn btn-xs btn-success" onclick="abrirImportadorFichaSecao(null)" title="Importar ficha .json devolvida pelo militar ou planilha .xlsx de carreira">📥 Importar (.json / .xlsx)</button>
            <button type="button" class="btn btn-xs" onclick="ordenarEfetivoPorPostoGrad()" title="Ordenar por Posto/Graduação">⚖️ Posto/Grad</button>
          </div>
        </div>
        <div style="border:1px solid var(--border);border-radius:8px;overflow:auto;">
          <table class="data-table">
            <thead><tr><th title="Antiguidade — use ▲/▼ para ajustar">Antig.</th><th>Militar (Foto / Posto / Embarque)</th><th>Prontidão &amp; Férias/Afast.</th><th>Inspeção de Saúde (IS)</th><th>Carreira / Promoção</th><th>Aniv. &amp; Cursos</th><th>Ações (Exclusivo Seção 12.2)</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
    }

    // --- 23.2 PAPELETAS & LINKS EXCLUSIVOS MOBILE-FIRST ---
    function progressoPapeleta(sheet) {
      const items = sheet?.items || [];
      const total = items.length;
      const done = items.filter(i => i.done).length;
      return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
    }

    let adestNewSheetMode = 'existing';

    function alternarModoModalNovaPapeleta(modo) {
      const people = obterPessoasOrdenadasAdest();
      adestNewSheetMode = (modo === 'new' || !people.length) ? 'new' : 'existing';
      const exBox = document.getElementById('adestNewSheetExistingBox');
      const nwBox = document.getElementById('adestNewSheetQuickBox');
      const bEx = document.getElementById('btnAdestModeExisting');
      const bNw = document.getElementById('btnAdestModeNew');
      if (exBox) exBox.style.display = adestNewSheetMode === 'existing' ? 'block' : 'none';
      if (nwBox) nwBox.style.display = adestNewSheetMode === 'new' ? 'grid' : 'none';
      if (bEx) {
        bEx.className = `btn btn-sm ${adestNewSheetMode === 'existing' ? 'btn-primary' : 'btn-ghost'}`;
      }
      if (bNw) {
        bNw.className = `btn btn-sm ${adestNewSheetMode === 'new' ? 'btn-success' : 'btn-ghost'}`;
      }
      if (adestNewSheetMode === 'new') {
        ajustarModeloPapeletaPorCirculo(document.getElementById('adestQuickCircle')?.value || 'Praça');
        setTimeout(() => document.getElementById('adestQuickRank')?.focus(), 60);
      } else {
        ajustarModeloPapeletaPorMilitar(document.getElementById('adestNewSheetPerson')?.value);
      }
    }

    function ajustarModeloPapeletaPorCirculo(circle) {
      const sel = document.getElementById('adestNewSheetTpl');
      if (!sel) return;
      const target = String(circle || '') === 'Oficial' ? 'tpl_previsor' : 'tpl_supervisor';
      if (Array.from(sel.options).some(o => o.value === target)) sel.value = target;
    }

    function abrirModalNovaPapeletaRapida(personIdPre = null) {
      const people = obterPessoasOrdenadasAdest();
      const hasPeople = people.length > 0;
      adestNewSheetMode = (hasPeople && personIdPre !== '__NEW__') ? 'existing' : 'new';
      const pOpts = people.map((p, idx) => `<option value="${p.id}" ${p.id === personIdPre ? 'selected' : ''}>#${idx + 1} • ${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)} (${escapeHtml(p.circle)}${p.isSectionMember ? ' • CH-12.2' : ''})</option>`).join('');
      const selP = people.find(x => x.id === personIdPre) || people[0];
      const defTplId = selP?.circle === 'Oficial' ? 'tpl_previsor' : 'tpl_supervisor';
      const tOpts = (adestData.templates || []).map(t => `<option value="${t.id}" ${t.id === defTplId ? 'selected' : ''}>${escapeHtml(t.displayTitle || t.roleName)} (${(t.items || []).length} itens)</option>`).join('');
      document.getElementById('adestReviewTitle').textContent = '📋 Nova Ficha de Capacitação para Serviço — Link Exclusivo';
      document.getElementById('adestReviewBody').innerHTML = `
        <div style="font-size:0.78rem;color:var(--text-muted);line-height:1.45;">
          O sistema cria um <b>link exclusivo com o nome do militar</b> para ele abrir no celular, anexar foto, completar <b>Nome Completo / NIP</b> e marcar cada tarefa/leitura concluída (OI 40-03D). <b>Nenhum dado de outros militares fica visível nesse link.</b>
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:7px 9px;">
          <button id="btnAdestModeExisting" type="button" class="btn btn-sm ${adestNewSheetMode === 'existing' ? 'btn-primary' : 'btn-ghost'}" ${hasPeople ? '' : 'disabled'} onclick="alternarModoModalNovaPapeleta('existing')">👥 Escolher militar cadastrado (${people.length})</button>
          <button id="btnAdestModeNew" type="button" class="btn btn-sm ${adestNewSheetMode === 'new' ? 'btn-success' : 'btn-ghost'}" style="font-weight:800;" onclick="alternarModoModalNovaPapeleta('new')">➕ Digitar novo militar agora</button>
        </div>
        <div id="adestNewSheetExistingBox" style="display:${adestNewSheetMode === 'existing' ? 'block' : 'none'};">
          <div class="field"><label for="adestNewSheetPerson">Militar em Capacitação (Ordem Hierárquica) *</label><select id="adestNewSheetPerson" onchange="ajustarModeloPapeletaPorMilitar(this.value)">${pOpts}</select></div>
        </div>
        <div id="adestNewSheetQuickBox" style="display:${adestNewSheetMode === 'new' ? 'grid' : 'none'};grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:9px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.42);border-radius:8px;padding:10px 11px;">
          <div class="field"><label for="adestQuickCircle">Círculo *</label><select id="adestQuickCircle" onchange="ajustarModeloPapeletaPorCirculo(this.value)"><option value="Praça" selected>Praça (Supervisor / Auxiliar SMM)</option><option value="Oficial">Oficial (Previsor SMM)</option></select></div>
          <div class="field"><label for="adestQuickRank">Posto / Graduação * <small style="color:var(--text-muted);">(sigla + prof.)</small></label>${typeof montarSelectPostoGradHtmlV46 === 'function' ? montarSelectPostoGradHtmlV46('adestQuickPosto', 'adestQuickProf', '') : ''}<input id="adestQuickRank" list="adestQuickRanksList" type="text" placeholder="Ex.: 1ºSG-HN, 2ºSG-HN, CB, CT..." style="${typeof montarSelectPostoGradHtmlV46 === 'function' ? 'display:none;' : ''}" /><datalist id="adestQuickRanksList"><option value="SO-HN"></option><option value="1ºSG-HN"></option><option value="2ºSG-HN"></option><option value="3ºSG-HN"></option><option value="CB-HN"></option><option value="MN"></option><option value="CF"></option><option value="CC"></option><option value="CT"></option><option value="1ºTen"></option><option value="2ºTen"></option><option value="GM"></option></datalist></div>
          <div class="field"><label for="adestQuickNomeGuerra">Nome de Guerra *</label><input id="adestQuickNomeGuerra" data-uppercase="1" type="text" placeholder="EX.: SILVA, SANTOS..." style="text-transform:uppercase;" onkeydown="if(event.key==='Enter')criarPapeletaDoModal()" /></div>
          <div class="field"><label for="adestQuickPhone">WhatsApp / Celular (opcional)</label><input id="adestQuickPhone" data-mask="phone-br" type="tel" placeholder="(21)98711-5622" /></div>
          <div class="field"><label for="adestQuickOrigin">Seção / Divisão de Origem</label><select id="adestQuickOrigin">${(typeof montarOpcoesDivisaoSelectV45 === 'function' ? montarOpcoesDivisaoSelectV45('CH12.2') : '<option value="CH12.1">CH12.1</option><option value="CH12.2" selected>CH12.2</option><option value="CH12.3">CH12.3</option><option value="CH11">CH11</option><option value="SECRETARIA">SECRETARIA</option><option value="OUTROS">OUTROS</option>')}</select></div>
          <div style="grid-column:1 / -1;font-size:0.73rem;color:#6ee7b7;line-height:1.4;">
            💡 <b>Sem travar no NIP:</b> o militar já entra automaticamente na lista do Efetivo SMM como <b>Em Adestramento</b> e ele mesmo preenche <b>Nome Completo e NIP</b> pelo celular ao abrir o link.
          </div>
        </div>
        <div class="field"><label for="adestNewSheetTpl">Modelo de Capacitação (Função) *</label><select id="adestNewSheetTpl">${tOpts}</select></div>
        <div class="field"><label for="adestNewSheetNote">Orientação inicial para o militar (opcional)</label><input id="adestNewSheetNote" type="text" placeholder="Ex.: Preencher após cada turno e enviar ao concluir todos os tópicos." /></div>`;
      document.getElementById('adestReviewFoot').innerHTML = `
        <button class="btn" onclick="fecharModal('adestReviewBackdrop')">Cancelar</button>
        <button class="btn btn-success" style="font-weight:800;" onclick="criarPapeletaDoModal()">🔗 Criar Ficha de Capacitação e Gerar Link</button>`;
      document.getElementById('adestReviewBackdrop').classList.add('open');
      if (adestNewSheetMode === 'new') setTimeout(() => document.getElementById('adestQuickRank')?.focus(), 80);
    }

    function ajustarModeloPapeletaPorMilitar(personId) {
      const p = (adestData.people || []).find(x => x.id === personId);
      const sel = document.getElementById('adestNewSheetTpl');
      if (!p || !sel) return;
      const target = p.circle === 'Oficial' ? 'tpl_previsor' : 'tpl_supervisor';
      if (Array.from(sel.options).some(o => o.value === target)) sel.value = target;
    }

    async function criarPapeletaDoModal() {
      const tId = document.getElementById('adestNewSheetTpl')?.value;
      const note = (document.getElementById('adestNewSheetNote')?.value || '').trim();
      const tpl = (adestData.templates || []).find(x => x.id === tId);
      if (!tpl) { mostrarToast('⚠️ Selecione um Modelo de Capacitação.'); return; }

      let p = null;
      if (adestNewSheetMode === 'new') {
        const circle = document.getElementById('adestQuickCircle')?.value || 'Praça';
        const rankComb = typeof lerPostoProfCombinadoV46 === 'function'
          ? lerPostoProfCombinadoV46('adestQuickPosto', 'adestQuickProf', 'adestQuickRank')
          : '';
        const rank = (rankComb || document.getElementById('adestQuickRank')?.value || '').trim();
        const nomeGuerra = (document.getElementById('adestQuickNomeGuerra')?.value || '').trim().toUpperCase();
        const phone = (document.getElementById('adestQuickPhone')?.value || '').trim();
        const origin = (document.getElementById('adestQuickOrigin')?.value || '').trim();
        if (!rank) {
          mostrarToast('⚠️ Informe o Posto / Graduação do militar (ex.: 1ºSG-HN, CB, CT).');
          document.getElementById('adestQuickRank')?.focus();
          return;
        }
        if (nomeGuerra.length < 2) {
          mostrarToast('⚠️ Informe o Nome de Guerra do militar que será capacitado.');
          document.getElementById('adestQuickNomeGuerra')?.focus();
          return;
        }
        const rankN = normTxtSemAcento(rank);
        const guerraN = normTxtSemAcento(nomeGuerra);
        p = (adestData.people || []).find(x => normTxtSemAcento(x.rank) === rankN && normTxtSemAcento(x.nomeGuerra) === guerraN);
        if (!p) {
          p = {
            id: 'mil_' + Date.now() + '_' + Math.floor(Math.random() * 999),
            circle,
            rank,
            nomeGuerra,
            fullName: '',
            nomeCompleto: '',
            nip: '',
            isSectionMember: /12[\.\-]?2/.test(origin),
            servesSmm: true,
            sectionRole: '',
            originSector: origin || 'SMM',
            status: 'EM_ADESTRAMENTO',
            obs: 'Cadastrado rapidamente ao gerar link de Capacitação',
            photoDataUrl: '',
            orderRank: ((adestData.people || []).length + 1) * 10,
            sectionProfile: phone ? { phone } : {},
            createdAt: new Date().toISOString()
          };
          adestData.people.push(p);
        } else if (phone) {
          if (!p.sectionProfile || typeof p.sectionProfile !== 'object') p.sectionProfile = {};
          if (!p.sectionProfile.phone) p.sectionProfile.phone = phone;
        }
      } else {
        const pId = document.getElementById('adestNewSheetPerson')?.value;
        p = (adestData.people || []).find(x => x.id === pId);
      }
      if (!p) {
        mostrarToast('⚠️ Selecione um militar ou clique em "➕ Digitar novo militar agora".');
        return;
      }

      const token = gerarTokenComNomeMilitar(p.rank, p.nomeGuerra);
      const nowIso = new Date().toISOString();
      const sheet = {
        id: 'sh_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        token,
        personId: p.id,
        rank: p.rank,
        nomeGuerra: p.nomeGuerra,
        templateId: tpl.id,
        roleName: tpl.roleName,
        oiRef: tpl.oiRef || adestData.osConfig.oiRef,
        photoDataUrl: p.photoDataUrl || '',
        traineeSelfData: { fullName: '', nip: '', originSector: p.originSector || '', phone: p.sectionProfile?.phone || '' },
        status: 'PREENCHENDO',
        supervisorNote: note,
        items: (tpl.items || []).map((it, idx) => ({
          id: it.id || ('it_' + idx),
          group: it.group || 'Geral',
          text: it.text || '',
          done: false,
          instructor: '',
          date: '',
          note: ''
        })),
        createdAt: nowIso,
        submittedAt: '',
        reviewedAt: '',
        updatedAt: nowIso
      };
      adestData.sheets.unshift(sheet);
      await salvarAdestNuvem();
      const okMirror = await publicarEspelhoPapeletaNuvem(sheet);
      trocarSubPainelAdestramento('papeletas');
      abrirModalRevisarPapeleta(sheet.id);
      mostrarToast(okMirror ? `🔗 Link exclusivo criado para ${p.rank} ${p.nomeGuerra}!` : '⚠️ Ficha de Capacitação criada localmente (verifique conexão p/ publicar link).');
    }

    function copiarLinkPapeleta(sheetId) {
      const sh = (adestData.sheets || []).find(s => s.id === sheetId);
      if (!sh) return;
      const url = obterUrlPublicaPapeleta(sh.token);
      const lbl = `Papeleta de Capacitação SMM — ${sh.rank} ${sh.nomeGuerra}`;
      const msgOk = `🔗 Link exclusivo (mascarado) de ${sh.rank} ${sh.nomeGuerra} copiado!`;
      if (typeof copiarLinkMascaradoHtmlV53 === 'function') {
        copiarLinkMascaradoHtmlV53(url, lbl, msgOk);
      } else {
        copiarTexto(url, msgOk);
      }
    }

    function montarMsgWhatsappPapeleta(sh) {
      const url = obterUrlPublicaPapeleta(sh.token);
      const roleLbl = sh.roleName === 'Supervisor' ? 'Supervisor / Auxiliar do SMM' : sh.roleName;
      return `Olá, ${sh.rank} ${sh.nomeGuerra}!\n\nSegue o link exclusivo da sua *Ficha de Capacitação para o Serviço (SMM) — ${roleLbl}* (CH-12.2 / OI 40-03D) para preencher pelo celular:\n\n${url}\n\nVocê pode adicionar sua foto, marcar cada tarefa e leitura concluída (com quem avaliou/adestrou e a data) e, ao finalizar, tocar em *Enviar para Revisão do Supervisor*.`;
    }

    function copiarMsgWhatsappPapeleta(sheetId) {
      const sh = (adestData.sheets || []).find(s => s.id === sheetId);
      if (!sh) return;
      copiarTexto(montarMsgWhatsappPapeleta(sh), '💬 Mensagem pronta para WhatsApp copiada!');
    }

    function abrirWhatsappPapeleta(sheetId) {
      const sh = (adestData.sheets || []).find(s => s.id === sheetId);
      if (!sh) return;
      abrirWhatsappPorPessoa(sh.personId, montarMsgWhatsappPapeleta(sh));
    }

    function renderizarPainelAdestPapeletas() {
      const box = document.getElementById('adestPanelPapeletas');
      if (!box) return;
      const sheets = adestData.sheets || [];
      if (!sheets.length) {
        box.innerHTML = `<div class="empty-state" style="padding:26px;">Nenhuma Ficha de Capacitação para Serviço gerada ainda. Clique em <b>📋 Nova Capacitação / Link</b> para criar um link exclusivo com o nome do militar (já com os 29 itens oficiais unificados de Auxiliar + Supervisor).</div>`;
        return;
      }
      box.innerHTML = `<div style="border:1px solid var(--border);border-radius:8px;overflow:auto;">
        <table class="data-table">
          <thead><tr><th>Militar &amp; Foto</th><th>Função</th><th>Progresso</th><th>Status</th><th>Link Exclusivo</th><th>Ações</th></tr></thead>
          <tbody>${sheets.map(sh => {
            const pg = progressoPapeleta(sh);
            const st = ADEST_SHEET_STATUS_META[sh.status] || ADEST_SHEET_STATUS_META.PREENCHENDO;
            const url = obterUrlPublicaPapeleta(sh.token);
            return `<tr>
              <td><div style="display:flex;align-items:center;gap:8px;">${htmlAvatarMilitar(sh.photoDataUrl, sh.nomeGuerra)}<div><strong>${escapeHtml(sh.rank)} ${escapeHtml(sh.nomeGuerra)}</strong><div style="font-size:0.68rem;color:var(--text-muted);">Criada ${new Date(sh.createdAt).toLocaleDateString('pt-BR')}</div></div></div></td>
              <td><span class="badge badge-info">${escapeHtml(sh.roleName)}</span></td>
              <td style="min-width:130px;">
                <div style="font-size:0.72rem;font-weight:700;margin-bottom:3px;">${pg.done}/${pg.total} (${pg.pct}%)</div>
                <div class="adest-progress-track"><div class="adest-progress-fill" style="width:${pg.pct}%;"></div></div>
              </td>
              <td><span class="badge ${st.cls}">${st.label}</span></td>
              <td style="max-width:210px;">
                <code style="font-size:0.68rem;word-break:break-all;">/capacitacao/?adestramento=${escapeHtml(sh.token)}</code>
                <div style="display:flex;gap:4px;margin-top:3px;">
                  <button class="btn btn-xs btn-info" onclick="copiarLinkPapeleta('${sh.id}')" title="Copiar URL completa">🔗 Link</button>
                  <button class="btn btn-xs btn-success" onclick="abrirWhatsappPapeleta('${sh.id}')" title="Abrir WhatsApp com o link pronto">📲 WhatsApp</button>
                  <button class="btn btn-xs" onclick="copiarMsgWhatsappPapeleta('${sh.id}')" title="Copiar texto da mensagem">📋</button>
                  <a class="btn btn-xs" href="${escapeHtml(url)}" target="_blank" rel="noopener" title="Abrir link em nova aba">↗</a>
                </div>
              </td>
              <td style="white-space:nowrap;">
                <button class="btn btn-xs btn-primary" onclick="abrirModalRevisarPapeleta('${sh.id}')">👁️ Revisar</button>
                <button class="btn btn-xs btn-warn" onclick="gerarOsAPartirDePapeleta('${sh.id}')" title="Gerar Minuta da OS">📜 OS</button>
                <button class="btn btn-xs" onclick="imprimirPapeletaPorId('${sh.id}')" title="Imprimir Ficha de Capacitação A4 c/ assinatura do Comandante (PDF)">🖨️</button>
                <button class="btn btn-xs btn-info" onclick="baixarPapeletaOficialOdt('${sh.id}')" title="Baixar Documento Oficial da Papeleta em .ODT (LibreOffice Writer)">📝 .ODT</button>
                <button class="btn btn-xs btn-danger" onclick="excluirPapeletaAdest('${sh.id}')" title="Excluir ficha de capacitação">🗑️</button>
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>`;
    }

    function abrirModalRevisarPapeleta(sheetId) {
      const sh = (adestData.sheets || []).find(s => s.id === sheetId);
      if (!sh) return;
      const pg = progressoPapeleta(sh);
      const st = ADEST_SHEET_STATUS_META[sh.status] || ADEST_SHEET_STATUS_META.PREENCHENDO;
      const url = obterUrlPublicaPapeleta(sh.token);
      document.getElementById('adestReviewTitle').textContent = `📋 Capacitação para Serviço — ${sh.rank} ${sh.nomeGuerra} (${sh.roleName === 'Supervisor' ? 'Supervisor / Auxiliar' : sh.roleName})`;
      const rows = (sh.items || []).map((it, idx) => `
        <tr>
          <td style="text-align:center;"><input type="checkbox" ${it.done ? 'checked' : ''} onchange="editarItemPapeletaSupervisor('${sh.id}',${idx},'done',this.checked)" style="width:17px;height:17px;accent-color:var(--success);" /></td>
          <td><div style="font-size:0.67rem;color:var(--text-muted);font-weight:700;">${escapeHtml(it.group)}</div><div style="font-size:0.78rem;">${escapeHtml(it.text)}</div></td>
          <td><input class="inline-input" type="text" value="${escapeHtml(it.instructor || '')}" placeholder="Instrutor..." onchange="editarItemPapeletaSupervisor('${sh.id}',${idx},'instructor',this.value)" /></td>
          <td><input class="inline-input" type="date" value="${escapeHtml(it.date || '')}" onchange="editarItemPapeletaSupervisor('${sh.id}',${idx},'date',this.value)" /></td>
          <td><input class="inline-input" type="text" value="${escapeHtml(it.note || '')}" placeholder="Obs..." onchange="editarItemPapeletaSupervisor('${sh.id}',${idx},'note',this.value)" /></td>
        </tr>`).join('');

      document.getElementById('adestReviewBody').innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:10px 12px;">
          <div style="display:flex;align-items:center;gap:10px;">
            ${htmlAvatarMilitar(sh.photoDataUrl, sh.nomeGuerra, true)}
            <div>
              <strong style="font-size:0.95rem;">${escapeHtml(sh.rank)} ${escapeHtml(sh.nomeGuerra)}</strong>
              <div style="font-size:0.76rem;color:var(--text-muted);">Função: <b>${escapeHtml(sh.roleName)}</b> • Progresso: <b>${pg.done}/${pg.total} (${pg.pct}%)</b></div>
              <div style="margin-top:4px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                <span class="badge ${st.cls}">${st.label}</span>
                ${sh.submittedAt ? `<span class="badge badge-muted">Enviada ${new Date(sh.submittedAt).toLocaleString('pt-BR')}</span>` : ''}
              </div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end;">
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button class="btn btn-xs btn-info" onclick="copiarLinkPapeleta('${sh.id}')">🔗 Copiar Link</button>
              <button class="btn btn-xs btn-success" onclick="abrirWhatsappPapeleta('${sh.id}')">📲 WhatsApp</button>
              <button class="btn btn-xs" onclick="copiarMsgWhatsappPapeleta('${sh.id}')" title="Copiar mensagem">💬</button>
              <button class="btn btn-xs" onclick="imprimirPapeletaPorId('${sh.id}')">🖨️ Imprimir A4</button>
              <button class="btn btn-xs btn-success" onclick="baixarPapeletaOficialOdt('${sh.id}')">📝 Baixar .ODT</button>
            </div>
            <code style="font-size:0.67rem;color:var(--text-muted);max-width:340px;word-break:break-all;">${escapeHtml(url)}</code>
          </div>
        </div>
        <div class="field">
          <label for="adestReviewNote">Observação / Parecer do Supervisor (exibido no celular do militar se devolver)</label>
          <input id="adestReviewNote" type="text" value="${escapeHtml(sh.supervisorNote || '')}" placeholder="Ex.: Favor informar o nome do instrutor no item 3 e reenviar." />
        </div>
        <div style="border:1px solid var(--border);border-radius:8px;overflow:auto;">
          <table class="data-table">
            <thead><tr><th style="width:42px;">APTO</th><th>Tarefa / Adestramento &amp; Leitura</th><th style="width:160px;">Avaliador / Instrutor</th><th style="width:130px;">Data</th><th style="width:160px;">Obs.</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;

      const shIdJs = typeof escJsAttrSMM === 'function' ? escJsAttrSMM(sh.id) : escapeHtml(sh.id);
      document.getElementById('adestReviewFoot').innerHTML = `
        <button class="btn" onclick="fecharModal('adestReviewBackdrop')">Fechar</button>
        ${sh.status !== 'APROVADA' ? `<button class="btn btn-danger" onclick="devolverPapeletaSupervisor('${shIdJs}')">↩️ Devolver p/ Ajustes</button>` : ''}
        <button class="btn btn-success" style="font-weight:800;" onclick="aprovarPapeletaSupervisor('${shIdJs}')">${sh.status === 'APROVADA' ? '✅ Já Aprovada (Atualizar)' : '✅ Aprovar Capacitação'}</button>
        <button class="btn btn-info" onclick="baixarPapeletaOficialOdt('${shIdJs}')">📝 .ODT Oficial</button>
        <button class="btn btn-warn" style="font-weight:800;" onclick="gerarOsAPartirDePapeleta('${shIdJs}')">📜 Gerar Minuta da OS</button>`;
      document.getElementById('adestReviewBackdrop').classList.add('open');
    }

    async function editarItemPapeletaSupervisor(sheetId, idx, field, val) {
      const sh = (adestData.sheets || []).find(s => s.id === sheetId);
      if (!sh || !sh.items[idx]) return;
      sh.items[idx][field] = val;
      if (field === 'done' && val && !sh.items[idx].date) sh.items[idx].date = formatDateISO(new Date());
      sh.updatedAt = new Date().toISOString();
      await salvarAdestNuvem();
      await publicarEspelhoPapeletaNuvem(sh);
      renderizarPainelAdestPapeletas();
    }

    async function devolverPapeletaSupervisor(sheetId) {
      const sh = (adestData.sheets || []).find(s => s.id === sheetId);
      if (!sh) return;
      sh.supervisorNote = (document.getElementById('adestReviewNote')?.value || '').trim();
      sh.status = 'DEVOLVIDA';
      sh.updatedAt = new Date().toISOString();
      await salvarAdestNuvem();
      await publicarEspelhoPapeletaNuvem(sh);
      fecharModal('adestReviewBackdrop');
      renderizarPainelAdestramento();
      mostrarToast(`↩️ Ficha de Capacitação devolvida para ${sh.rank} ${sh.nomeGuerra} ajustar pelo link.`);
    }

    async function aprovarPapeletaSupervisor(sheetId) {
      const sh = (adestData.sheets || []).find(s => s.id === sheetId);
      if (!sh) return;
      sh.supervisorNote = (document.getElementById('adestReviewNote')?.value || '').trim();
      sh.status = 'APROVADA';
      sh.reviewedAt = new Date().toISOString();
      sh.updatedAt = sh.reviewedAt;
      const p = (adestData.people || []).find(x => x.id === sh.personId);
      if (p) {
        if (sh.photoDataUrl) p.photoDataUrl = sh.photoDataUrl;
        if (p.status === 'ADESTRAMENTO') p.status = 'AGUARDANDO_OS';
      }
      await salvarAdestNuvem();
      await publicarEspelhoPapeletaNuvem(sh);
      fecharModal('adestReviewBackdrop');
      renderizarPainelAdestramento();
      mostrarToast(`✅ Capacitação de ${sh.rank} ${sh.nomeGuerra} aprovada e travada! Pronto para gerar a OS.`);
    }

    function excluirPapeletaAdest(sheetId) {
      const sh = (adestData.sheets || []).find(s => s.id === sheetId);
      if (!sh) return;
      abrirConfirmacao('🗑️ Excluir Ficha de Capacitação', `Mover a Ficha de Capacitação de "${sh.rank} ${sh.nomeGuerra} (${sh.roleName})" para a Lixeira? O link deixará de funcionar até que seja restaurada.`, async () => {
        if (typeof enviarParaLixeiraSMM === 'function') {
          enviarParaLixeiraSMM({ tipo: 'CAPACITACAO', titulo: `Capacitação ${sh.rank} ${sh.nomeGuerra}`, detalhe: `Função: ${sh.roleName}`, payload: sh });
        }
        adestData.sheets = adestData.sheets.filter(s => s.id !== sheetId);
        await salvarAdestNuvem();
        await publicarEspelhoPapeletaNuvem({ ...sh, status: 'REVOGADA', items: [], photoDataUrl: '', updatedAt: new Date().toISOString() });
        renderizarPainelAdestramento();
        mostrarToast('🗑️ Ficha de Capacitação movida para a Lixeira.');
      }, 'Mover p/ Lixeira', true);
    }

    function montarHtmlPapeletaA4(sh, opts = {}) {
      const osCfg = adestData.osConfig || DEFAULT_ADEST_OS_CFG;
      const osVinc = opts?.osVinculada || (typeof encontrarOsVinculadaAPapeletaSMM === 'function' ? encontrarOsVinculadaAPapeletaSMM(sh) : null);
      const brasaoSrc = (typeof BRASAO_CHM_SGQ_DATA_URL === 'string' && BRASAO_CHM_SGQ_DATA_URL)
        ? BRASAO_CHM_SGQ_DATA_URL
        : ((typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL) ? BRASAO_CH122_DATA_URL : '');
      const brasaoImg = brasaoSrc ? `<img src="${brasaoSrc}" alt="Brasão CHM" style="height:56px;width:auto;" />` : '';
      const foto = (sh.photoDataUrl && sh.photoDataUrl.startsWith('data:image/'))
        ? `<img src="${sh.photoDataUrl}" alt="Foto" style="width:54px;height:54px;border-radius:6px;object-fit:cover;border:1.5px solid #334155;" />` : '';
      const items = Array.isArray(sh.items) ? sh.items : [];
      const isLeitura = it => /leitura|adestramento/i.test(String(it?.group || ''));
      const tarefas = items.filter(it => !isLeitura(it));
      const leituras = items.filter(it => isLeitura(it));
      const isBlank = String(sh.nomeGuerra || '').includes('____');
      const roleTitle = sh.roleName === 'Supervisor' ? 'Supervisor / Analista e Auxiliar do SMM' : `${sh.roleName || ''} do SMM`;
      const inicioTxt = sh.createdAt ? formatDateBR(sh.createdAt.slice(0, 10)) : '___/___/_____';

      // Agrupa tarefas preservando a ordem (Auxiliar do SMM -> Supervisor/Analista do SMM)
      let lastGrp = '';
      const taskRows = tarefas.map(it => {
        const g = String(it.group || '').trim();
        let grpRow = '';
        if (g && g !== lastGrp) {
          lastGrp = g;
          grpRow = `<tr><td colspan="4" style="border:1px solid #000;background:#f1f5f9;padding:3px 6px;font-weight:700;font-size:8.5pt;text-transform:uppercase;">${escapeHtml(g)}</td></tr>`;
        }
        const sitTxt = it.done ? 'APTO' : (isBlank ? '' : 'PENDENTE');
        return `${grpRow}<tr>
          <td style="border:1px solid #000;padding:3.5px 6px;">${escapeHtml(it.text || '')}${it.note ? `<div style="font-size:7.5pt;color:#475569;font-style:italic;">Obs.: ${escapeHtml(it.note)}</div>` : ''}</td>
          <td style="border:1px solid #000;padding:3.5px 5px;text-align:center;font-weight:700;white-space:nowrap;">${sitTxt}</td>
          <td style="border:1px solid #000;padding:3.5px 5px;text-align:center;white-space:nowrap;">${it.date ? formatDateBR(it.date) : ''}</td>
          <td style="border:1px solid #000;padding:3.5px 6px;">${escapeHtml(it.instructor || '')}</td>
        </tr>`;
      }).join('');

      const leitRows = leituras.map(it => {
        const sitTxt = it.done ? 'APTO' : (isBlank ? '' : 'PENDENTE');
        return `<tr>
          <td style="border:1px solid #000;padding:3.5px 6px;">${escapeHtml(it.text || '')}${it.note ? `<div style="font-size:7.5pt;color:#475569;font-style:italic;">Obs.: ${escapeHtml(it.note)}</div>` : ''}</td>
          <td style="border:1px solid #000;padding:3.5px 5px;text-align:center;font-weight:700;white-space:nowrap;">${sitTxt}</td>
          <td style="border:1px solid #000;padding:3.5px 5px;text-align:center;white-space:nowrap;">${it.date ? formatDateBR(it.date) : ''}</td>
        </tr>`;
      }).join('');

      const headName = osCfg.sectionHeadName || DEFAULT_ADEST_OS_CFG.sectionHeadName;
      const headRank = osCfg.sectionHeadRank || DEFAULT_ADEST_OS_CFG.sectionHeadRank;
      const headTitle = osCfg.sectionHeadTitle || DEFAULT_ADEST_OS_CFG.sectionHeadTitle;
      const dirName = osCfg.directorName || DEFAULT_ADEST_OS_CFG.directorName;
      const dirRank = osCfg.directorRank || DEFAULT_ADEST_OS_CFG.directorRank;
      const dirTitle = osCfg.directorTitle || DEFAULT_ADEST_OS_CFG.directorTitle;
      const osRefHtml = osVinc
        ? `<div style="margin-bottom:5px;font-size:8.8pt;"><b>Documento vinculado:</b> Ordem de Serviço nº ${escapeHtml(osVinc.osNumber || '___')}/${escapeHtml(String(osVinc.osYear || new Date().getFullYear()))}${osVinc.nup ? ` (NUP ${escapeHtml(osVinc.nup)})` : ''}</div>` : '';
      const parecerHtml = sh.supervisorNote
        ? `<div style="border:1px solid #000;padding:5px 7px;margin-bottom:10px;font-size:8.6pt;"><b>Parecer / Observação do Supervisor CH-12.2:</b> ${escapeHtml(sh.supervisorNote)}</div>` : '';

      return `<div style="color:#000;font-family:'Times New Roman',Times,Arial,sans-serif;font-size:9.2pt;line-height:1.28;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;">
          <div style="width:58px;text-align:left;">${brasaoImg}</div>
          <div style="flex:1;text-align:center;">
            <div style="font-size:10.5pt;font-weight:700;">MARINHA DO BRASIL</div>
            <div style="font-size:10pt;font-weight:700;">CENTRO DE HIDROGRAFIA DA MARINHA</div>
            <div style="font-size:9.5pt;font-weight:700;">DIVISÃO DE PREVISÕES METEOCEANOGRÁFICAS</div>
            <div style="font-size:10.5pt;font-weight:900;margin-top:4px;text-decoration:underline;">CAPACITAÇÃO PARA O SERVIÇO METEOROLÓGICO MARINHO (SMM)</div>
          </div>
          <div style="width:58px;text-align:right;">${foto}</div>
        </div>
        <div style="display:flex;justify-content:space-between;gap:12px;margin-bottom:4px;font-size:9.2pt;">
          <div><b>Função:</b> ${escapeHtml(roleTitle)}</div>
          <div><b>Início da avaliação:</b> ${escapeHtml(inicioTxt)}</div>
        </div>
        <div style="margin-bottom:5px;font-size:9.2pt;"><b>Avaliado:</b> ${escapeHtml(sh.rank || '')} ${escapeHtml(sh.nomeGuerra || '')}</div>
        ${osRefHtml}
        <div style="font-size:8.6pt;text-align:justify;margin-bottom:8px;">
          Solicita-se aos responsáveis pela avaliação, indicar como <b>APTO</b> ou <b>NÃO APTO</b> ao lado dos itens a seguir, de acordo com as tarefas atribuídas à função pretendida, conforme a Ordem Interna 40-03D do CHM.
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:8.6pt;">
          <thead><tr>
            <th style="border:1px solid #000;background:#e2e8f0;padding:4px 6px;text-align:left;">Tarefa</th>
            <th style="border:1px solid #000;background:#e2e8f0;padding:4px 5px;width:72px;">Situação</th>
            <th style="border:1px solid #000;background:#e2e8f0;padding:4px 5px;width:74px;">Data</th>
            <th style="border:1px solid #000;background:#e2e8f0;padding:4px 6px;width:130px;text-align:left;">Rubrica / Avaliador</th>
          </tr></thead>
          <tbody>${taskRows}</tbody>
        </table>
        ${leituras.length ? `
          <table style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:8.6pt;">
            <thead><tr>
              <th style="border:1px solid #000;background:#e2e8f0;padding:4px 6px;text-align:left;">Adestramentos e leituras necessárias</th>
              <th style="border:1px solid #000;background:#e2e8f0;padding:4px 5px;width:72px;">Situação</th>
              <th style="border:1px solid #000;background:#e2e8f0;padding:4px 5px;width:74px;">Data</th>
            </tr></thead>
            <tbody>${leitRows}</tbody>
          </table>` : ''}
        ${parecerHtml}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:34px;margin-top:20px;text-align:center;font-size:8.8pt;">
          <div>
            <div style="border-top:1px solid #000;padding-top:4px;"><b>${isBlank ? 'MIL avaliado' : `${escapeHtml(sh.rank || '')} ${escapeHtml(sh.nomeGuerra || '')}`}</b><br/>Militar Avaliado</div>
          </div>
          <div>
            <div style="border-top:1px solid #000;padding-top:4px;"><b>${escapeHtml(headName)}</b><br/>${escapeHtml(headRank)}<br/>${escapeHtml(headTitle)}</div>
          </div>
        </div>
        <div style="margin-top:20px;text-align:center;font-size:8.9pt;">
          <div style="font-weight:700;margin-bottom:22px;">APROVO A CAPACITAÇÃO PARA CONSTAR NA ORDEM DE SERVIÇO DO SMM.</div>
          <div style="display:inline-block;min-width:290px;border-top:1px solid #000;padding-top:4px;">
            <b>${escapeHtml(dirName)}</b><br/>${escapeHtml(dirRank)} — ${escapeHtml(dirTitle)} do CHM
          </div>
        </div>
      </div>`;
    }

    function imprimirPapeletaPorId(sheetId) {
      const sh = (adestData.sheets || []).find(s => s.id === sheetId);
      if (!sh) return;
      const pa = document.getElementById('printArea');
      if (!pa) return;
      pa.classList.remove('is-multipage-print');
      pa.innerHTML = montarHtmlPapeletaA4(sh);
      window.print();
    }

    // --- 23.3 ORDENS DE SERVIÇO (OS) — PADRÃO EXATO OS 473-2026 ---
    function formatarDataMilitarOS(iso) {
      if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'DDMMMAAAA';
      const [y, m, d] = iso.split('-');
      const meses = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
      return `${d}${meses[parseInt(m, 10) - 1] || 'MES'}${y}`;
    }

    function formatarDataExtensoOS(iso) {
      if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
      const [y, m, d] = iso.split('-');
      const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
      return `${parseInt(d, 10)} de ${meses[parseInt(m, 10) - 1] || ''} de ${y}`;
    }

    function normalizarFuncaoOsAdest(roleName, circle = '') {
      const norm = normTxtSemAcento(String(roleName || '')).toLowerCase();
      if (norm.includes('previsor')) return 'Previsor';
      if (norm.includes('supervisor') || norm.includes('analista') || norm.includes('operador') || norm.includes('auxiliar')) return 'Supervisor';
      return normTxtSemAcento(String(circle || '')).toLowerCase().includes('oficial') ? 'Previsor' : 'Supervisor';
    }

    function lerDadosModalOs() {
      return {
        id: document.getElementById('adestOsId')?.value || '',
        sheetId: document.getElementById('adestOsSheetId')?.value || '',
        personId: document.getElementById('adestOsPersonSelect')?.value || '',
        status: document.getElementById('adestOsStatus')?.value || 'MINUTA',
        osNumber: (document.getElementById('adestOsNum')?.value || '').trim(),
        osYear: (document.getElementById('adestOsYear')?.value || String(new Date().getFullYear())).trim(),
        nup: (document.getElementById('adestOsNup')?.value || '').trim(),
        rank: (document.getElementById('adestOsRank')?.value || '').trim(),
        nip: (document.getElementById('adestOsNip')?.value || '').trim(),
        nomeCompleto: (document.getElementById('adestOsNomeCompleto')?.value || '').trim().toUpperCase(),
        roleName: normalizarFuncaoOsAdest(document.getElementById('adestOsRole')?.value),
        effectiveDate: document.getElementById('adestOsEffDate')?.value || '',
        issueDate: document.getElementById('adestOsIssueDate')?.value || formatDateISO(new Date()),
        oiRef: (document.getElementById('adestOsOiRef')?.value || adestData.osConfig.oiRef).trim(),
        city: adestData.osConfig.city || 'Niterói, RJ',
        directorName: (document.getElementById('adestOsDirName')?.value || adestData.osConfig.directorName).trim().toUpperCase(),
        directorRank: (document.getElementById('adestOsDirRank')?.value || adestData.osConfig.directorRank).trim(),
        directorTitle: (document.getElementById('adestOsDirTitle')?.value || adestData.osConfig.directorTitle).trim(),
        distribution: (document.getElementById('adestOsDist')?.value || adestData.osConfig.distribution).trim()
      };
    }

    function montarTextoOsSigad(o) {
      const numTxt = o.osNumber ? `${o.osNumber}-${o.osYear}` : `        -${o.osYear}`;
      const ident = [o.rank, o.nip, o.nomeCompleto].filter(Boolean).join(' ');
      const dist = String(o.distribution || '').split('\n').map(s => s.trim()).filter(Boolean).join('\n');
      return [
        'MARINHA DO BRASIL',
        'CENTRO DE HIDROGRAFIA DA MARINHA',
        '',
        `ORDEM DE SERVIÇO Nº ${numTxt}`,
        o.nup || 'NUP: ______________________',
        '',
        'Assunto: Qualificação de Militar - SMM',
        '',
        '1. QUALIFICAÇÃO PARA O SERVIÇO',
        `   O ${ident || '[POSTO/GRAD NIP NOME COMPLETO]'} encontra-se apto, a contar a partir de ${formatarDataMilitarOS(o.effectiveDate)}, a concorrer à escala de ${o.roleName || '[FUNÇÃO]'} do Serviço Meteorológico Marinho, de acordo com o ${o.oiRef}.`,
        '',
        `${o.city || 'Niterói, RJ'}, ${formatarDataExtensoOS(o.issueDate)}.`,
        '',
        o.directorName,
        o.directorRank,
        o.directorTitle,
        '',
        'Distribuição:',
        dist
      ].join('\n');
    }

    function montarHtmlOsOficialA4(o, opts = {}) {
      const crestSrc = opts.crestUrlOverride
        || ((typeof BRASAO_REPUBLICA_DATA_URL === 'string' && BRASAO_REPUBLICA_DATA_URL)
          ? BRASAO_REPUBLICA_DATA_URL
          : ((typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL) ? BRASAO_CH122_DATA_URL : ''));
      const crest = crestSrc
        ? `<img src="${crestSrc}" alt="Brasão das Armas Nacionais — Marinha do Brasil" width="68" height="68" style="width:68px;height:68px;object-fit:contain;margin-bottom:6px;display:inline-block;" />` : '';
      const numHtml = o.osNumber
        ? `${escapeHtml(o.osNumber)}-${escapeHtml(o.osYear)}`
        : `<span style="display:inline-block;min-width:44px;">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>-${escapeHtml(o.osYear)}`;
      const ident = [o.rank, o.nip, o.nomeCompleto].filter(Boolean).join(' ');
      const distLines = String(o.distribution || '').split('\n').map(s => s.trim()).filter(Boolean).map(l => `<div>${escapeHtml(l)}</div>`).join('');
      return `<div style="font-family:'Times New Roman',Times,Georgia,serif;color:#000;font-size:11.5pt;line-height:1.45;">
        <div style="text-align:center;margin-bottom:18px;">
          ${crest}
          <div style="font-weight:700;font-size:11.5pt;letter-spacing:0.02em;">MARINHA DO BRASIL</div>
          <div style="font-weight:700;font-size:11.5pt;letter-spacing:0.02em;">CENTRO DE HIDROGRAFIA DA MARINHA</div>
        </div>
        <div style="margin-bottom:16px;">
          <div>ORDEM DE SERVIÇO Nº ${numHtml}</div>
          <div>${escapeHtml(o.nup || '')}</div>
        </div>
        <div style="margin-bottom:18px;">Assunto: Qualificação de Militar - SMM</div>
        <div style="text-align:center;font-weight:700;margin-bottom:10px;">1. QUALIFICAÇÃO PARA O SERVIÇO</div>
        <p style="text-align:justify;text-indent:28px;margin:0 0 22px 0;">
          O ${escapeHtml(ident || '[POSTO/GRAD NIP NOME COMPLETO]')} encontra-se apto, a contar a partir de ${escapeHtml(formatarDataMilitarOS(o.effectiveDate))}, a concorrer à escala de ${escapeHtml(o.roleName || '[FUNÇÃO]')} do Serviço Meteorológico Marinho, de acordo com o ${escapeHtml(o.oiRef)}.
        </p>
        <div style="text-align:center;margin-bottom:46px;">${escapeHtml(o.city || 'Niterói, RJ')}, ${escapeHtml(formatarDataExtensoOS(o.issueDate))}.</div>
        <div style="text-align:center;margin-bottom:26px;">
          <div>${escapeHtml(o.directorName)}</div>
          <div>${escapeHtml(o.directorRank)}</div>
          <div>${escapeHtml(o.directorTitle)}</div>
        </div>
        <div style="font-size:10.5pt;line-height:1.3;">
          <div>Distribuição:</div>
          ${distLines}
        </div>
      </div>`;
    }

    let adestLastOsFile = null;
    let adestLibPromises = {};
    let adestOcrWorkerPromise = null;
    let adestOcrProgressCb = null;

    function renderizarBoxPdfOsModal() {
      const box = document.getElementById('adestOsPdfBox');
      if (!box) return;
      const reextractBtn = adestLastOsFile
        ? `<button type="button" class="btn btn-xs btn-success" onclick="reextrairDadosOsAtual()">✨ Re-extrair dados</button>` : '';
      if (adestCurrentOsPdf && adestCurrentOsPdf.docKey) {
        box.innerHTML = `
          <div>📄 <strong>${escapeHtml(adestCurrentOsPdf.fileName || 'OS_assinada.pdf')}</strong></div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-info" onclick="baixarPdfOsAssinada('${escapeHtml(adestCurrentOsPdf.docKey)}','${escapeHtml(adestCurrentOsPdf.fileName || 'OS.pdf')}')">⬇️ Baixar</button>
            ${reextractBtn}
            <button type="button" class="btn btn-xs" onclick="document.getElementById('adestOsPdfInput').click()">🔄 Trocar</button>
            <button type="button" class="btn btn-xs btn-danger" onclick="adestCurrentOsPdf=null;adestLastOsFile=null;renderizarBoxPdfOsModal()">✖</button>
          </div>`;
      } else if (adestLastOsFile) {
        box.innerHTML = `
          <div>📄 <strong>${escapeHtml(adestLastOsFile.name)}</strong> <span style="color:var(--text-muted);font-size:0.66rem;">(lido localmente)</span></div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            ${reextractBtn}
            <button type="button" class="btn btn-xs btn-info" onclick="document.getElementById('adestOsPdfInput').click()">📎 Anexar na Nuvem</button>
          </div>`;
      } else {
        box.innerHTML = `
          <span style="color:var(--text-muted);">Nenhum PDF anexado (opcional).</span>
          <button type="button" class="btn btn-xs btn-info" onclick="document.getElementById('adestOsPdfInput').click()">📎 Anexar PDF Assinado</button>`;
      }
    }

    // --- 23.3.1 EXTRATOR AUTOMÁTICO DE OS (PDF NATIVO + OCR LOCAL NO NAVEGADOR) ---
    function carregarScriptDinamico(url) {
      if (adestLibPromises[url]) return adestLibPromises[url];
      adestLibPromises[url] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = url;
        s.async = true;
        s.crossOrigin = 'anonymous';
        s.onload = () => resolve(true);
        s.onerror = () => {
          delete adestLibPromises[url];
          reject(new Error(`Falha ao carregar ${url}`));
        };
        document.head.appendChild(s);
      });
      return adestLibPromises[url];
    }

    async function garantirPdfJs() {
      if (!window.pdfjsLib) {
        await carregarScriptDinamico('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js');
      }
      const lib = window.pdfjsLib;
      if (!lib) throw new Error('Biblioteca pdf.js indisponível.');
      if (!lib.GlobalWorkerOptions.workerSrc) {
        try {
          const wr = await fetch('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js');
          if (!wr.ok) throw new Error(`HTTP ${wr.status}`);
          const wCode = await wr.text();
          const blob = new Blob([wCode], { type: 'application/javascript' });
          lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob);
          lib.__smmWorkerOk = true;
        } catch (e) {
          lib.__smmWorkerOk = false;
        }
      }
      return lib;
    }

    async function garantirTesseractWorker(onProgress) {
      if (!window.Tesseract) {
        await carregarScriptDinamico('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
      }
      if (!window.Tesseract) throw new Error('Biblioteca Tesseract.js indisponível.');
      adestOcrProgressCb = typeof onProgress === 'function' ? onProgress : null;
      if (!adestOcrWorkerPromise) {
        adestOcrWorkerPromise = window.Tesseract.createWorker('por', 1, {
          logger: m => {
            if (!adestOcrProgressCb) return;
            const pct = typeof m?.progress === 'number' ? Math.round(m.progress * 100) : null;
            const st = String(m?.status || '');
            if (st.includes('recognizing text')) {
              adestOcrProgressCb(`🔎 PDF escaneado — OCR local em português (${pct !== null ? pct + '%' : '...'})...`);
            } else if (st.includes('loading language')) {
              adestOcrProgressCb(`⏳ Baixando dicionário de português para OCR local (${pct !== null ? pct + '%' : '...'})...`);
            } else if (st.includes('initializing') || st.includes('loading tesseract')) {
              adestOcrProgressCb(`⏳ Iniciando motor OCR local no navegador (${pct !== null ? pct + '%' : '...'})...`);
            }
          }
        }).catch(err => {
          adestOcrWorkerPromise = null;
          throw err;
        });
      }
      return adestOcrWorkerPromise;
    }

    function preprocessarCanvasParaOcr(srcCanvas) {
      const ctx = srcCanvas.getContext('2d', { willReadFrequently: true });
      const imgData = ctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        let gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (gray >= 225) {
          gray = 255;
        } else if (gray <= 80) {
          gray = 0;
        } else {
          gray = Math.max(0, Math.min(255, Math.round((gray - 105) * 1.65 + 150)));
        }
        d[i] = d[i + 1] = d[i + 2] = gray;
      }
      ctx.putImageData(imgData, 0, 0);
      return srcCanvas;
    }

    async function executarOcrEmCanvas(canvas, onProgress) {
      preprocessarCanvasParaOcr(canvas);
      try {
        const worker = await garantirTesseractWorker(onProgress);
        const res = await worker.recognize(canvas);
        return String(res?.data?.text || '');
      } catch (e) {
        if (!window.Tesseract) {
          await carregarScriptDinamico('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
        }
        const res = await window.Tesseract.recognize(canvas, 'por', {
          logger: m => {
            if (typeof onProgress === 'function' && String(m?.status || '').includes('recognizing text')) {
              onProgress(`🔎 OCR local em português (${Math.round((m.progress || 0) * 100)}%)...`);
            }
          }
        });
        return String(res?.data?.text || '');
      } finally {
        adestOcrProgressCb = null;
      }
    }

    async function extrairTextoDeArquivoOs(file, onProgress) {
      const name = String(file?.name || '');
      const lower = name.toLowerCase();
      const mime = String(file?.type || '').toLowerCase();
      const report = msg => { if (typeof onProgress === 'function') onProgress(msg); };

      try {
        if (lower.endsWith('.txt') || lower.endsWith('.html') || lower.endsWith('.htm') || lower.endsWith('.doc') || mime.startsWith('text/')) {
          report('⏳ Lendo texto do documento...');
          const raw = await file.text();
          if (raw && !raw.startsWith('\u00d0\u00cf\u0011\u00e0')) {
            const clean = raw.includes('<') && raw.includes('>')
              ? raw.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|tr|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ')
              : raw;
            return { text: clean, metodo: 'texto' };
          }
        }

        if (mime.startsWith('image/') || /\.(png|jpe?g|webp|bmp|gif)$/i.test(lower)) {
          report('⏳ Preparando imagem para OCR local...');
          const url = URL.createObjectURL(file);
          try {
            const img = await new Promise((resolve, reject) => {
              const im = new Image();
              im.onload = () => resolve(im);
              im.onerror = () => reject(new Error('Imagem inválida ou não suportada.'));
              im.src = url;
            });
            const scale = img.width < 1400 ? Math.min(2.6, 1400 / Math.max(1, img.width)) : 1;
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const text = await executarOcrEmCanvas(canvas, report);
            return { text, metodo: 'imagem-ocr' };
          } finally {
            URL.revokeObjectURL(url);
          }
        }

        if (lower.endsWith('.pdf') || mime === 'application/pdf') {
          report('⏳ Lendo estrutura do PDF no navegador...');
          const lib = await garantirPdfJs();
          const buf = await file.arrayBuffer();
          const uint8 = new Uint8Array(buf.slice(0));
          const docTask = lib.getDocument({
            data: uint8,
            disableWorker: lib.__smmWorkerOk === false
          });
          const pdf = await docTask.promise;

          const maxPagesText = Math.min(pdf.numPages, 2);
          let nativeText = '';
          for (let pNum = 1; pNum <= maxPagesText; pNum++) {
            const page = await pdf.getPage(pNum);
            const tc = await page.getTextContent();
            let lastY = null;
            let pageLines = '';
            for (const it of (tc.items || [])) {
              const y = it?.transform?.[5];
              const str = String(it?.str || '');
              if (lastY !== null && typeof y === 'number' && Math.abs(y - lastY) > 4) {
                pageLines += '\n';
              } else if (pageLines && !pageLines.endsWith('\n') && !pageLines.endsWith(' ') && str && !str.startsWith(' ')) {
                pageLines += ' ';
              }
              pageLines += str;
              if (typeof y === 'number') lastY = y;
            }
            nativeText += pageLines + '\n';
          }
          nativeText = nativeText.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
          const hasAnchor = /ORDEM\s+DE\s+SERVI|MARINHA|NUP|QUALIFICA|APTO|ESCALA/i.test(nativeText);
          if (nativeText.length >= 80 && hasAnchor) {
            return { text: nativeText, metodo: 'pdf-texto' };
          }

          report('🔎 PDF sem texto selecionável (escaneado) — preparando OCR local...');
          const page1 = await pdf.getPage(1);
          const vp1 = page1.getViewport({ scale: 1 });
          const scale = Math.min(2.6, Math.max(2.0, 2100 / Math.max(1, vp1.width)));
          const viewport = page1.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page1.render({ canvasContext: ctx, viewport }).promise;
          const ocrText = await executarOcrEmCanvas(canvas, report);
          return { text: ocrText, metodo: 'pdf-ocr' };
        }

        return { text: '', metodo: 'filename-only' };
      } catch (e) {
        return { text: '', metodo: 'filename-only', error: e?.message || String(e) };
      }
    }

    function normalizarPostoGradOs(raw) {
      let s = String(raw || '').trim()
        .replace(/^[^\wÀ-ÿ]+|[^\wÀ-ÿ]+$/g, '')
        .replace(/\s+/g, ' ')
        .replace(/[°oO](?=\s*(?:SG|Ten|T)\b)/g, 'º')
        .replace(/([123])[º°o]?\s*(SG|Ten|T)(?=\b|-)/gi, (_, n, p) => {
          const pp = p.toUpperCase() === 'SG' ? 'SG' : (p.toUpperCase() === 'TEN' ? 'Ten' : 'T');
          return `${n}º${pp}`;
        })
        .replace(/\b10\s*SG\b/gi, '1ºSG')
        .replace(/\b20\s*SG\b/gi, '2ºSG')
        .replace(/\b30\s*SG\b/gi, '3ºSG')
        .replace(/([123]º(?:SG|Ten|T))\s*-\s*([A-Z]{2,4})/gi, (_, p, esp) => `${p}-${esp.toUpperCase()}`)
        .replace(/\b(SO|CB|MN|GM|CT|CC|CF|CMG)\s*-\s*([A-Z]{2,4})/gi, (_, p, esp) => `${p.toUpperCase()}-${esp.toUpperCase()}`)
        .replace(/^(1ºSG|2ºSG|3ºSG)-(?:RN|HM|HI|HH)\b/i, (_, p) => `${p}-HN`)
        .trim();
      return s;
    }

    function parsearDataMilitarOuExtensoOs(str) {
      const s = String(str || '').trim();
      if (!s) return '';
      const mesesMap = {
        JAN: '01', JANEIRO: '01',
        FEV: '02', FEVEREIRO: '02',
        MAR: '03', MARCO: '03',
        ABR: '04', ABRIL: '04',
        MAI: '05', MAIO: '05',
        JUN: '06', JUNHO: '06',
        JUL: '07', JULHO: '07',
        AGO: '08', AGOSTO: '08',
        SET: '09', SETEMBRO: '09',
        OUT: '10', OUTUBRO: '10',
        NOV: '11', NOVEMBRO: '11',
        DEZ: '12', DEZEMBRO: '12'
      };
      const norm = normTxtSemAcento(s).toUpperCase().replace(/\s+/g, ' ');
      let m = norm.match(/^([0-9O]{1,2})\s*(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)[A-Z]*\s*([0-9O]{4})$/);
      if (m) {
        const dd = m[1].replace(/O/g, '0').padStart(2, '0');
        const mm = mesesMap[m[2]];
        const yy = m[3].replace(/O/g, '0');
        if (mm && Number(dd) >= 1 && Number(dd) <= 31) return `${yy}-${mm}-${dd}`;
      }
      m = norm.match(/^([0-9O]{1,2})\s+DE\s+([A-Z]+)\s+DE\s+([0-9O]{4})$/);
      if (m) {
        const dd = m[1].replace(/O/g, '0').padStart(2, '0');
        const mm = mesesMap[m[2]] || mesesMap[m[2].slice(0, 3)];
        const yy = m[3].replace(/O/g, '0');
        if (mm && Number(dd) >= 1 && Number(dd) <= 31) return `${yy}-${mm}-${dd}`;
      }
      m = norm.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (m) {
        const dd = m[1].padStart(2, '0');
        const mm = m[2].padStart(2, '0');
        return `${m[3]}-${mm}-${dd}`;
      }
      return '';
    }

    function sugerirNomeGuerraOs(nomeCompleto, hint = '') {
      const cleanHint = String(hint || '').replace(/[^A-Za-zÀ-ÿ\s-]/g, '').trim().toUpperCase();
      if (cleanHint && cleanHint.length >= 2) return cleanHint;
      const stop = new Set(['DE', 'DA', 'DO', 'DAS', 'DOS', 'E', 'FILHO', 'JUNIOR', 'NETO', 'SOBRINHO']);
      const parts = String(nomeCompleto || '').trim().toUpperCase().split(/\s+/).filter(w => w.length >= 2 && !stop.has(w));
      return parts[parts.length - 1] || '';
    }

    function parsearDadosOsMarinha(texto, fileName = '') {
      const rawText = String(texto || '').replace(/\r/g, '');
      const lines = rawText.split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean);
      const flat = lines.join(' ');
      const fnBase = String(fileName || '').replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();

      const out = {
        osNumber: '',
        osYear: '',
        nup: '',
        rank: '',
        nip: '',
        nomeCompleto: '',
        nomeGuerraHint: '',
        effectiveDate: '',
        roleName: '',
        oiRef: '',
        city: '',
        issueDate: '',
        directorName: '',
        directorRank: '',
        distribution: '',
        rawText: rawText.trim(),
        fromFilename: []
      };

      // 1) Número e ano da OS
      let m = flat.match(/ORDEM\s+DE\s+SERVI[ÇC]O\s*N[º°o\.\s]*(\d{1,5})\s*[-–—/]\s*(20\d{2})/i)
        || flat.match(/\bO\.?S\.?\s*N?[º°o\.\s]*(\d{1,5})\s*[-–—/]\s*(20\d{2})\b/i);
      if (m) {
        out.osNumber = m[1];
        out.osYear = m[2];
      } else {
        m = fnBase.match(/\bOS[\s.-]*(\d{1,5})[\s.-]+(20\d{2})\b/i);
        if (m) {
          out.osNumber = m[1];
          out.osYear = m[2];
          out.fromFilename.push('osNumber', 'osYear');
        }
      }

      // 2) NUP
      m = flat.match(/(\d{5})[\.\s,]+(\d{6})\s*\/\s*(\d{4})\s*[-–—]\s*(\d{2})/);
      if (m) out.nup = `${m[1]}.${m[2]}/${m[3]}-${m[4]}`;

      // 3) Nome do arquivo como apoio para Posto/Grad e Nome de Guerra
      const fnRankMatch = fnBase.match(/\b([123][º°o]?\s*(?:SG|Ten|T)(?:-[A-Z]{2,4})?|(?:SO|CB|MN|GM|CT|CC|CF|CMG)(?:-[A-Z]{2,4})?)\s+([A-ZÀ-ÿ][A-ZÀ-ÿ\s-]{1,40})$/i);
      if (fnRankMatch) {
        out.nomeGuerraHint = fnRankMatch[2].replace(/\s+(?:ASSINAD[AO]|OS|SMM|FINAL|PDF).*$/i, '').trim().toUpperCase();
      }

      // 4) Identificação do militar no corpo ("O 1ºSG-HN 04.0115.11 NOME encontra-se apto")
      const bodyStartIdx = (() => {
        const bm = flat.search(/QUALIFICA[ÇC][ÃA]O\s+PARA\s+O\s+SERVI[ÇC]O/i);
        return bm >= 0 ? bm : 0;
      })();
      const bodySlice = flat.slice(bodyStartIdx);
      m = bodySlice.match(/(?:^|\s)[OA0]\s+([^\r\n]{6,140}?)\s+encontra[\s-]?se\s+apt[oa]/i);
      if (m && m[1].includes('SERVI')) {
        const inner = m[1].match(/(?:^|\s)(?:QUALIFICA[ÇC][ÃA]O\s+PARA\s+O\s+SERVI[ÇC]O\s+)?[OA0]\s+(.+)$/i);
        if (inner) m = [m[0], inner[1]];
      }
      if (m) {
        const seg = m[1].replace(/[|]+/g, ' ').replace(/\s+/g, ' ').trim();
        const nipM = seg.match(/([0-9O]{2})[\.\s,]+([0-9O]{4})[\.\s,]+([0-9O]{2})/);
        if (nipM) {
          out.nip = `${nipM[1]}.${nipM[2]}.${nipM[3]}`.replace(/O/g, '0');
          const before = seg.slice(0, nipM.index).trim();
          const after = seg.slice(nipM.index + nipM[0].length).trim();
          if (before) {
            const rankTail = before.match(/([123][º°o0]?\s*(?:SG|Ten|T)(?:-[A-Za-z]{2,4})?|(?:SO|CB|MN|GM|CT|CC|CF|CMG)(?:-[A-Za-z]{2,4})?)\s*$/i);
            out.rank = normalizarPostoGradOs(rankTail ? rankTail[1] : before.split(/\s+/).slice(-1)[0]);
          }
          if (after) out.nomeCompleto = after.replace(/[^A-Za-zÀ-ÿ\s'-]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
        } else {
          const sp = seg.match(/^([123][º°o]?\s*(?:SG|Ten|T)(?:-[A-Z]{2,4})?|(?:SO|CB|MN|GM|CT|CC|CF|CMG)(?:-[A-Z]{2,4})?)\s+(.+)$/i);
          if (sp) {
            out.rank = normalizarPostoGradOs(sp[1]);
            out.nomeCompleto = sp[2].replace(/[^A-Za-zÀ-ÿ\s'-]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
          } else {
            out.nomeCompleto = seg.replace(/[^A-Za-zÀ-ÿ\s'-]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
          }
        }
      }
      // Fallback NIP solto no texto
      if (!out.nip) {
        const nipLoose = flat.match(/\b([0-9O]{2})[\.\s,]+([0-9O]{4})[\.\s,]+([0-9O]{2})\b/);
        if (nipLoose) out.nip = `${nipLoose[1]}.${nipLoose[2]}.${nipLoose[3]}`.replace(/O/g, '0');
      }
      // Fallback Posto/Grad e Nome do arquivo
      if (!out.rank && fnRankMatch) {
        out.rank = normalizarPostoGradOs(fnRankMatch[1]);
        out.fromFilename.push('rank');
      }
      if (!out.nomeCompleto && out.nomeGuerraHint) {
        out.nomeCompleto = out.nomeGuerraHint;
        out.fromFilename.push('nomeCompleto');
      }

      // 5) Data "a contar a partir de"
      m = flat.match(/a\s+contar\s+(?:a\s+partir\s+)?de\s+([0-9O]{1,2}\s*(?:JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)[A-Z]*\s*[0-9O]{4}|[0-9O]{1,2}\s+de\s+[A-Za-zçÇ]+\s+de\s+[0-9O]{4}|\d{1,2}\/\d{1,2}\/\d{4})/i);
      if (m) out.effectiveDate = parsearDataMilitarOuExtensoOs(m[1]);

      // 6) Escala / Função (normalizada para Supervisor ou Previsor)
      m = flat.match(/escala\s+de\s+([A-Za-zÀ-ÿ\/\s]{3,40}?)(?:\s+do\s+Servi[çc]o|\s*,|\s+de\s+acordo)/i);
      if (m) {
        const isOficial = /\b(CT|CC|CF|CMG|GM|TEN|1ºTEN|2ºTEN)\b/i.test(out.rank);
        out.roleName = normalizarFuncaoOsAdest(m[1], isOficial ? 'Oficial' : 'Praça');
      } else if (out.rank) {
        const isOficial = /\b(CT|CC|CF|CMG|GM|TEN|1ºTEN|2ºTEN)\b/i.test(out.rank);
        out.roleName = isOficial ? 'Previsor' : 'Supervisor';
      }

      // 7) Base normativa (OI)
      m = flat.match(/de\s+acordo\s+com\s+o\s+(.{8,120}?)(?:\.\s+(?:Niter|[A-ZÀ-ÿ][a-zà-ÿ\s]{2,20},\s*[A-Z]{2})|\.\s*$|Distribui)/i);
      if (m) {
        out.oiRef = m[1].replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
      }

      // 8) Local e data de emissão da OS
      m = flat.match(/([A-ZÀ-ÿ][A-Za-zÀ-ÿ\s]{2,25},\s*[A-Z]{2})\s*[,\.]\s*([0-9O]{1,2}\s+de\s+[A-Za-zçÇ]+\s+de\s+[0-9O]{4})/i);
      if (m) {
        out.city = m[1].replace(/\s+/g, ' ').trim();
        out.issueDate = parsearDataMilitarOuExtensoOs(m[2]);
      }

      // 9) Diretor (2 linhas imediatamente acima de "Diretor")
      const dirIdx = lines.findIndex(l => /^Diretor\.?$/i.test(l));
      if (dirIdx >= 2) {
        const maybeRank = lines[dirIdx - 1];
        const maybeName = lines[dirIdx - 2];
        if (/Capit[ãa]o|Almirante|Comandante|Contra|Vice/i.test(maybeRank)) {
          out.directorRank = maybeRank;
          if (maybeName.length >= 5 && !/\d{4}/.test(maybeName)) {
            out.directorName = maybeName.replace(/[^A-Za-zÀ-ÿ\s'-]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
          }
        }
      }

      // 10) Distribuição
      const distIdx = lines.findIndex(l => /^Distribui[çc][ãa]o\s*:?/i.test(l));
      if (distIdx >= 0) {
        const distItems = [];
        for (let i = distIdx + 1; i < Math.min(lines.length, distIdx + 16); i++) {
          const ln = lines[i].trim();
          if (!ln) continue;
          if (/assinad[oa]\s+digital|validar\.iti|gov\.br|ICP-Brasil|Documento\s+assinado|P[áa]gina\s+\d|SERPRO/i.test(ln)) break;
          if (/^(CH-\d[\d.\s]*|Arquivo|BHMN|DHN|CHM|SMM)/i.test(ln) || ln.length <= 24) {
            distItems.push(ln.replace(/[.]+$/, '').trim());
          }
        }
        if (distItems.length) out.distribution = distItems.join('\n');
      }

      return out;
    }

    function casarMilitarCadastradoPorOs(parsed) {
      const list = adestData.people || [];
      if (!list.length) return null;
      const nipDigits = String(parsed.nip || '').replace(/\D+/g, '');
      if (nipDigits.length >= 6) {
        const byNip = list.find(p => String(p.nip || '').replace(/\D+/g, '') === nipDigits);
        if (byNip) return byNip;
      }
      const normFull = normTxtSemAcento(String(parsed.nomeCompleto || '')).toUpperCase().replace(/\s+/g, ' ').trim();
      if (normFull.length >= 6) {
        const byFull = list.find(p => normTxtSemAcento(String(p.nomeCompleto || '')).toUpperCase().replace(/\s+/g, ' ').trim() === normFull);
        if (byFull) return byFull;
      }
      const hint = normTxtSemAcento(String(parsed.nomeGuerraHint || '')).toUpperCase().trim();
      const words = new Set(normFull.split(/\s+/).filter(w => w.length >= 3));
      const byGuerra = list.find(p => {
        const ng = normTxtSemAcento(String(p.nomeGuerra || '')).toUpperCase().trim();
        if (!ng || ng.length < 3) return false;
        return (hint && ng === hint) || words.has(ng);
      });
      return byGuerra || null;
    }

    function atualizarVisibilidadeAutoCadastroOs(hintGuerra = '') {
      const wrap = document.getElementById('adestOsAutoCreatePersonWrap');
      const pid = document.getElementById('adestOsPersonSelect')?.value || '';
      const nome = (document.getElementById('adestOsNomeCompleto')?.value || '').trim();
      const shouldShow = !pid && Boolean(nome);
      const chk = document.getElementById('adestOsAutoCreatePerson');
      if (wrap) wrap.style.display = shouldShow ? 'flex' : 'none';
      if (shouldShow) {
        if (chk && !chk.dataset.userTouched) chk.checked = true;
        const ngEl = document.getElementById('adestOsAutoNomeGuerra');
        if (ngEl && (!ngEl.value.trim() || hintGuerra)) {
          ngEl.value = sugerirNomeGuerraOs(nome, hintGuerra);
        }
      }
      const saveBtn = document.getElementById('adestOsSaveBtn');
      if (saveBtn) {
        saveBtn.textContent = (shouldShow && chk && chk.checked)
          ? '💾 Salvar OS e Cadastrar Militar'
          : '💾 Salvar Ordem de Serviço';
      }
    }

    function aplicarDadosExtraidosNoModalOs(parsed, { overwriteFilled = true, markSigned = true } = {}) {
      if (!parsed) return [];
      const filled = [];
      const setVal = (elId, val, label) => {
        if (!val) return;
        const el = document.getElementById(elId);
        if (!el) return;
        const cur = String(el.value || '').trim();
        if (!overwriteFilled && cur) return;
        el.value = val;
        filled.push(label);
      };

      setVal('adestOsNum', parsed.osNumber, 'Nº OS');
      setVal('adestOsYear', parsed.osYear, 'Ano');
      setVal('adestOsNup', parsed.nup, 'NUP');
      setVal('adestOsRank', parsed.rank, 'Posto/Grad');
      setVal('adestOsNip', parsed.nip, 'NIP');
      setVal('adestOsNomeCompleto', parsed.nomeCompleto, 'Nome');
      setVal('adestOsRole', parsed.roleName, 'Função');
      setVal('adestOsEffDate', parsed.effectiveDate, 'A contar de');
      setVal('adestOsIssueDate', parsed.issueDate, 'Data OS');
      setVal('adestOsOiRef', parsed.oiRef, 'OI');
      setVal('adestOsDirName', parsed.directorName, 'Diretor');
      setVal('adestOsDirRank', parsed.directorRank, 'Posto Dir.');
      setVal('adestOsDist', parsed.distribution, 'Distribuição');

      if (markSigned && (parsed.osNumber || parsed.nup)) {
        const stEl = document.getElementById('adestOsStatus');
        if (stEl && (overwriteFilled || stEl.value === 'MINUTA')) {
          stEl.value = 'ASSINADA';
        }
      }

      const matched = casarMilitarCadastradoPorOs(parsed);
      const pSel = document.getElementById('adestOsPersonSelect');
      if (matched && pSel) {
        pSel.value = matched.id;
        filled.push(`Vínculo: ${matched.rank} ${matched.nomeGuerra}`);
        const chk = document.getElementById('adestOsAutoCreatePerson');
        if (chk) chk.checked = false;
      } else if (parsed.nomeCompleto) {
        const chk = document.getElementById('adestOsAutoCreatePerson');
        if (chk) chk.checked = true;
      }
      atualizarVisibilidadeAutoCadastroOs(parsed.nomeGuerraHint);
      atualizarPreviewOsAdest();
      return filled;
    }

    function renderizarStatusExtracaoOs(html, tone = 'info') {
      const box = document.getElementById('adestOsExtractStatus');
      if (!box) return;
      if (!html) {
        box.style.display = 'none';
        box.innerHTML = '';
        return;
      }
      const styles = {
        info: 'background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.35);color:var(--text);',
        success: 'background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.40);color:#bbf7d0;',
        warn: 'background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.40);color:#fde68a;',
        error: 'background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.40);color:#fecaca;'
      };
      box.style.cssText = `display:block;font-size:0.72rem;line-height:1.38;padding:6px 9px;border-radius:6px;${styles[tone] || styles.info}`;
      box.innerHTML = html;
    }

    async function enviarPdfOsParaNuvem(file) {
      if (!file || !String(file.name || '').toLowerCase().endsWith('.pdf')) return false;
      if (file.size > 6 * 1024 * 1024) {
        mostrarToast('⚠️ PDF acima de 6 MB — dados extraídos localmente, mas PDF não enviado à nuvem.');
        return false;
      }
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) {
        mostrarToast('⚠️ Sem conexão com o Supabase para anexar o PDF na nuvem.');
        return false;
      }
      const osIdTmp = document.getElementById('adestOsId')?.value || ('os_' + Date.now());
      const docKey = `adest-os-pdf-${osIdTmp}-${Date.now()}`;
      const b64 = arrayBufferParaBase64(await file.arrayBuffer());
      const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?on_conflict=doc_key`, {
        method: 'POST',
        headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates,return=minimal'
        }),
        body: JSON.stringify({
          doc_key: docKey,
          room_id: ADEST_ROOM_ID,
          file_name: file.name,
          mime_type: 'application/pdf',
          data_base64: b64,
          uploaded_by: obterAutorPadraoUsuario(),
          uploaded_at: new Date().toISOString()
        })
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      adestCurrentOsPdf = { docKey, fileName: file.name, size: file.size };
      renderizarBoxPdfOsModal();
      return true;
    }

    async function processarArquivoOsAutomatico(file, { uploadCloud = false, overwriteFilled = true } = {}) {
      if (!file) return;
      adestLastOsFile = file;
      renderizarBoxPdfOsModal();

      // Passo 1 instantâneo: nome do arquivo (0 ms)
      const fnParsed = parsearDadosOsMarinha('', file.name);
      if (fnParsed.osNumber || fnParsed.rank || fnParsed.nomeCompleto) {
        aplicarDadosExtraidosNoModalOs(fnParsed, { overwriteFilled, markSigned: true });
      }
      renderizarStatusExtracaoOs(`⏳ Analisando <b>${escapeHtml(file.name)}</b> localmente no navegador...`, 'info');

      // Upload opcional em paralelo se marcado
      let uploadPromise = null;
      if (uploadCloud && String(file.name || '').toLowerCase().endsWith('.pdf')) {
        uploadPromise = enviarPdfOsParaNuvem(file).catch(err => ({ uploadErr: err?.message || String(err) }));
      }

      // Passo 2: texto nativo do PDF / OCR local em português
      const res = await extrairTextoDeArquivoOs(file, msg => renderizarStatusExtracaoOs(escapeHtml(msg), 'info'));
      const parsed = parsearDadosOsMarinha(res.text || '', file.name);
      const filled = aplicarDadosExtraidosNoModalOs(parsed, { overwriteFilled, markSigned: true });

      let uploadNote = '';
      if (uploadPromise) {
        const upRes = await uploadPromise;
        if (upRes === true) uploadNote = ' • ☁️ PDF anexado na nuvem';
        else if (upRes && upRes.uploadErr) uploadNote = ` • ⚠️ Upload na nuvem falhou (${escapeHtml(upRes.uploadErr)})`;
      }

      const methodLabels = {
        'pdf-texto': 'texto nativo do PDF',
        'pdf-ocr': 'OCR local em português (PDF escaneado)',
        'imagem-ocr': 'OCR local em português (imagem)',
        'texto': 'texto direto do arquivo',
        'filename-only': 'nome do arquivo (OCR/leitor indisponível)'
      };
      const metLabel = methodLabels[res.metodo] || res.metodo;
      const errNote = res.error ? `<div style="margin-top:3px;opacity:0.9;">Motivo técnico: ${escapeHtml(res.error)}</div>` : '';
      const rawPreview = parsed.rawText
        ? `<details style="margin-top:4px;"><summary style="cursor:pointer;opacity:0.85;">Ver texto lido (${parsed.rawText.length} caracteres)</summary><pre style="margin:4px 0 0;max-height:110px;overflow:auto;white-space:pre-wrap;font-size:0.66rem;background:rgba(0,0,0,0.28);padding:6px;border-radius:5px;">${escapeHtml(parsed.rawText.slice(0, 2200))}</pre></details>`
        : '';

      if (filled.length > 0 && res.metodo !== 'filename-only') {
        const canQuickSave = Boolean(
          (document.getElementById('adestOsRank')?.value || '').trim() &&
          (document.getElementById('adestOsNomeCompleto')?.value || '').trim() &&
          (document.getElementById('adestOsRole')?.value || '').trim()
        );
        const willCreatePerson = !document.getElementById('adestOsPersonSelect')?.value && Boolean(document.getElementById('adestOsAutoCreatePerson')?.checked);
        const quickSaveHtml = canQuickSave
          ? `<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;"><button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="salvarOsAdest()">${willCreatePerson ? '✅ Confirmar e Salvar Agora (OS + Efetivo)' : '✅ Confirmar e Salvar OS Agora'}</button></div>`
          : '';
        renderizarStatusExtracaoOs(
          `✅ <b>${filled.length} campo(s) preenchido(s) automaticamente</b> via ${metLabel}: ${escapeHtml(filled.join(', '))}${uploadNote}. Confira antes de salvar.${quickSaveHtml}${rawPreview}`,
          'success'
        );
        mostrarToast(`✅ ${filled.length} campo(s) extraído(s) da OS automaticamente!`);
      } else if (filled.length > 0) {
        renderizarStatusExtracaoOs(
          `⚠️ Leitura parcial via ${metLabel}: ${escapeHtml(filled.join(', '))}${uploadNote}. Complete os demais campos manualmente.${errNote}`,
          'warn'
        );
        mostrarToast('⚠️ Extração parcial via nome do arquivo — revise os campos.');
      } else {
        renderizarStatusExtracaoOs(
          `⚠️ Não foi possível identificar os campos automaticamente (${metLabel})${uploadNote}. Preencha manualmente.${errNote}${rawPreview}`,
          'warn'
        );
      }
    }

    async function importarOsNoModal(inputEl) {
      const f = inputEl?.files?.[0];
      if (inputEl) inputEl.value = '';
      if (!f) return;
      const attach = Boolean(document.getElementById('adestOsAlsoAttachCloud')?.checked);
      await processarArquivoOsAutomatico(f, { uploadCloud: attach, overwriteFilled: true });
    }

    async function importarOsAutomaticaRapida(inputEl) {
      const f = inputEl?.files?.[0];
      if (inputEl) inputEl.value = '';
      if (!f) return;
      abrirModalOsAdest(null);
      const attach = Boolean(document.getElementById('adestOsAlsoAttachCloud')?.checked);
      await processarArquivoOsAutomatico(f, { uploadCloud: attach, overwriteFilled: true });
    }

    async function reextrairDadosOsAtual() {
      if (!adestLastOsFile) {
        mostrarToast('⚠️ Selecione o PDF ou imagem novamente para re-extrair.');
        return;
      }
      await processarArquivoOsAutomatico(adestLastOsFile, { uploadCloud: false, overwriteFilled: true });
    }

    async function handleDropOsAutoImport(ev) {
      ev.preventDefault();
      const banner = document.getElementById('adestOsDropBanner');
      if (banner) {
        banner.style.borderColor = 'rgba(56,189,248,0.45)';
        banner.style.background = 'rgba(56,189,248,0.06)';
      }
      const f = ev?.dataTransfer?.files?.[0];
      if (!f) return;
      const attach = Boolean(document.getElementById('adestOsAlsoAttachCloud')?.checked);
      await processarArquivoOsAutomatico(f, { uploadCloud: attach, overwriteFilled: true });
    }

    async function anexarPdfOsAssinada(inputEl) {
      const f = inputEl?.files?.[0];
      if (inputEl) inputEl.value = '';
      if (!f) return;
      const hasManualData = Boolean(
        (document.getElementById('adestOsNum')?.value || '').trim() ||
        (document.getElementById('adestOsNup')?.value || '').trim() ||
        (document.getElementById('adestOsNomeCompleto')?.value || '').trim()
      );
      await processarArquivoOsAutomatico(f, { uploadCloud: true, overwriteFilled: !hasManualData });
    }

    async function baixarPdfOsAssinada(docKey, fileName) {
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(docKey)}&select=data_base64,mime_type`, {
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
        });
        const rows = await r.json();
        const b64 = rows?.[0]?.data_base64;
        if (!b64) { mostrarToast('⚠️ PDF não encontrado na nuvem.'); return; }
        const bytes = base64ParaUint8Array(b64);
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = fileName || 'OS_SMM.pdf';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      } catch (e) {
        mostrarToast('⚠️ Erro ao baixar PDF da OS.');
      }
    }

    function preencherCamposOsPorPessoa(personId) {
      const p = (adestData.people || []).find(x => x.id === personId);
      if (p) {
        document.getElementById('adestOsRank').value = p.rank || '';
        document.getElementById('adestOsNip').value = p.nip || '';
        document.getElementById('adestOsNomeCompleto').value = p.nomeCompleto || p.nomeGuerra || '';
        document.getElementById('adestOsRole').value = normalizarFuncaoOsAdest('', p.circle);
      }
      atualizarVisibilidadeAutoCadastroOs();
      atualizarPreviewOsAdest();
    }

    function abrirModalOsAdest(osId = null, preset = null) {
      if (typeof garantirSubMouraSeedCarregadoSMM === 'function') garantirSubMouraSeedCarregadoSMM();
      const o = osId ? (adestData.orders || []).find(x => x.id === osId) : null;
      const cfgOs = adestData.osConfig || DEFAULT_ADEST_OS_CFG;
      const pSel = document.getElementById('adestOsPersonSelect');
      pSel.innerHTML = `<option value="">— Selecionar militar cadastrado —</option>` +
        obterPessoasOrdenadasAdest().map((p, idx) => `<option value="${p.id}">#${idx + 1} • ${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}</option>`).join('');

      document.getElementById('adestOsModalTitle').textContent = o ? `📜 Editar OS ${o.osNumber || 's/n'}-${o.osYear || ''}` : '📜 Nova / Cadastrar Ordem de Serviço (OS)';
      document.getElementById('adestOsId').value = o?.id || '';
      document.getElementById('adestOsSheetId').value = o?.sheetId || preset?.sheetId || '';
      const pid = o?.personId || preset?.personId || '';
      pSel.value = pid;
      const pObj = (adestData.people || []).find(x => x.id === pid);

      document.getElementById('adestOsStatus').value = o?.status || 'MINUTA';
      document.getElementById('adestOsNum').value = o?.osNumber || '';
      document.getElementById('adestOsYear').value = o?.osYear || String(new Date().getFullYear());
      document.getElementById('adestOsNup').value = o?.nup || '';
      document.getElementById('adestOsRank').value = o?.rank || preset?.rank || pObj?.rank || '';
      document.getElementById('adestOsNip').value = o?.nip || pObj?.nip || '';
      document.getElementById('adestOsNomeCompleto').value = o?.nomeCompleto || pObj?.nomeCompleto || pObj?.nomeGuerra || '';
      document.getElementById('adestOsRole').value = normalizarFuncaoOsAdest(o?.roleName || preset?.roleName, pObj?.circle);
      document.getElementById('adestOsEffDate').value = o?.effectiveDate || formatDateISO(new Date());
      document.getElementById('adestOsIssueDate').value = o?.issueDate || formatDateISO(new Date());
      document.getElementById('adestOsOiRef').value = o?.oiRef || preset?.oiRef || cfgOs.oiRef;
      document.getElementById('adestOsDirName').value = o?.directorName || cfgOs.directorName;
      document.getElementById('adestOsDirRank').value = o?.directorRank || cfgOs.directorRank;
      document.getElementById('adestOsDirTitle').value = o?.directorTitle || cfgOs.directorTitle;
      document.getElementById('adestOsDist').value = o?.distribution || cfgOs.distribution;
      document.getElementById('adestOsStripNipCloud').checked = Boolean(o?.nipStripped);
      adestCurrentOsPdf = o?.pdfDocKey ? { docKey: o.pdfDocKey, fileName: o.pdfFileName || 'OS_assinada.pdf' } : null;
      adestLastOsFile = null;
      renderizarStatusExtracaoOs('');
      const autoChk = document.getElementById('adestOsAutoCreatePerson');
      if (autoChk) {
        autoChk.checked = false;
        delete autoChk.dataset.userTouched;
      }
      const autoNg = document.getElementById('adestOsAutoNomeGuerra');
      if (autoNg) autoNg.value = '';
      atualizarVisibilidadeAutoCadastroOs();
      renderizarBoxPdfOsModal();
      atualizarPreviewOsAdest();
      document.getElementById('adestOsBackdrop').classList.add('open');
    }

    function gerarOsAPartirDePapeleta(sheetId) {
      const sh = (adestData.sheets || []).find(s => s.id === sheetId);
      if (!sh) return;
      fecharModal('adestReviewBackdrop');
      abrirModalOsAdest(null, { personId: sh.personId, sheetId: sh.id, rank: sh.rank, roleName: normalizarFuncaoOsAdest(sh.roleName), oiRef: sh.oiRef });
    }

    function atualizarPreviewOsAdest() {
      const box = document.getElementById('adestOsPreviewA4');
      if (box) box.innerHTML = montarHtmlOsOficialA4(lerDadosModalOs());
    }

    function montarHtmlOsSigadV45(o) {
      const numTxt = o.osNumber ? `${escapeHtml(o.osNumber)}-${escapeHtml(o.osYear)}` : `&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;-${escapeHtml(o.osYear)}`;
      const ident = escapeHtml([o.rank, o.nip, o.nomeCompleto].filter(Boolean).join(' ') || '[POSTO/GRAD NIP NOME COMPLETO]');
      const distLines = String(o.distribution || '').split('\n').map(s => s.trim()).filter(Boolean)
        .map(l => `<p style="margin:0;padding:0;font-family:'Times New Roman',Times,serif;font-size:11pt;line-height:1.3;color:#000000;">${escapeHtml(l)}</p>`).join('');
      return `<div style="font-family:'Times New Roman',Times,serif;font-size:12pt;line-height:1.45;color:#000000;background:#ffffff;">
        <p align="center" style="margin:0;text-align:center;font-weight:bold;font-size:12pt;">MARINHA DO BRASIL</p>
        <p align="center" style="margin:0 0 14pt 0;text-align:center;font-weight:bold;font-size:12pt;">CENTRO DE HIDROGRAFIA DA MARINHA</p>
        <p style="margin:0;">ORDEM DE SERVIÇO Nº ${numTxt}</p>
        <p style="margin:0 0 12pt 0;">${escapeHtml(o.nup || 'NUP: ______________________')}</p>
        <p style="margin:0 0 14pt 0;">Assunto: Qualificação de Militar - SMM</p>
        <p align="center" style="margin:0 0 10pt 0;text-align:center;font-weight:bold;">1. QUALIFICAÇÃO PARA O SERVIÇO</p>
        <p style="margin:0 0 18pt 0;text-align:justify;text-indent:1.25cm;">O ${ident} encontra-se apto, a contar a partir de ${escapeHtml(formatarDataMilitarOS(o.effectiveDate))}, a concorrer à escala de ${escapeHtml(o.roleName || '[FUNÇÃO]')} do Serviço Meteorológico Marinho, de acordo com o ${escapeHtml(o.oiRef)}.</p>
        <p align="center" style="margin:0 0 32pt 0;text-align:center;">${escapeHtml(o.city || 'Niterói, RJ')}, ${escapeHtml(formatarDataExtensoOS(o.issueDate))}.</p>
        <p align="center" style="margin:0;text-align:center;">${escapeHtml(o.directorName || '')}</p>
        <p align="center" style="margin:0;text-align:center;">${escapeHtml(o.directorRank || '')}</p>
        <p align="center" style="margin:0 0 22pt 0;text-align:center;">${escapeHtml(o.directorTitle || '')}</p>
        <p style="margin:0;font-size:11pt;">Distribuição:</p>
        ${distLines}
      </div>`;
    }

    async function copiarTextoOsSigad() {
      const o = lerDadosModalOs();
      const plain = montarTextoOsSigad(o);
      const html = montarHtmlOsSigadV45(o);
      let okRich = false;
      try {
        if (navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof ClipboardItem === 'function') {
          await navigator.clipboard.write([
            new ClipboardItem({
              'text/html': new Blob([html], { type: 'text/html' }),
              'text/plain': new Blob([plain], { type: 'text/plain' })
            })
          ]);
          okRich = true;
        }
      } catch (_) {}
      if (!okRich && typeof document !== 'undefined' && document.body) {
        try {
          const box = document.createElement('div');
          box.setAttribute('contenteditable', 'true');
          box.style.cssText = 'position:fixed;left:-9999px;top:0;background:#fff;color:#000;';
          box.innerHTML = html;
          document.body.appendChild(box);
          const range = document.createRange();
          range.selectNodeContents(box);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          okRich = document.execCommand('copy');
          sel.removeAllRanges();
          box.remove();
        } catch (_) {}
      }
      if (okRich) {
        mostrarToast('📋 Minuta da OS copiada com formatação limpa para colar no SIGAD!', 'success');
      } else {
        copiarTexto(plain, '📋 Minuta da OS copiada no formato SIGAD!');
      }
    }

    function imprimirOsAdestA4() {
      document.getElementById('printArea').innerHTML = montarHtmlOsOficialA4(lerDadosModalOs());
      window.print();
    }

    function baixarOsAdestDOC() {
      const o = lerDadosModalOs();
      const crestDataUrl = (typeof BRASAO_REPUBLICA_DATA_URL === 'string' && BRASAO_REPUBLICA_DATA_URL.includes(','))
        ? BRASAO_REPUBLICA_DATA_URL
        : ((typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL.includes(',')) ? BRASAO_CH122_DATA_URL : '');
      const crestB64Raw = crestDataUrl ? crestDataUrl.split(',')[1] : '';
      const crestB64Wrapped = crestB64Raw ? crestB64Raw.match(/.{1,76}/g).join('\r\n') : '';
      const crestMime = crestDataUrl.startsWith('data:image/jpeg') ? 'image/jpeg' : 'image/png';
      const crestExt = crestMime === 'image/jpeg' ? 'jpg' : 'png';
      const crestLoc = `brasao_armas.${crestExt}`;
      const body = montarHtmlOsOficialA4(o, crestB64Raw ? { crestUrlOverride: crestLoc } : {});
      const htmlDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40" lang="pt-BR"><head><meta charset="utf-8"><title>OS ${escapeHtml(o.osNumber || 'MINUTA')}-${escapeHtml(o.osYear)}</title><style>@page{size:A4;margin:2.2cm 2.2cm 2cm 2.2cm;}body{margin:0;padding:0;font-family:'Times New Roman',Times,serif;color:#000;}</style></head><body>${body}</body></html>`;
      const boundary = '----=_NextPart_SMM_OS_CHM_2026';
      const mhtml = [
        'MIME-Version: 1.0',
        `Content-Type: multipart/related; boundary="${boundary}"`,
        '',
        `--${boundary}`,
        'Content-Type: text/html; charset="utf-8"',
        'Content-Transfer-Encoding: 8bit',
        'Content-Location: index.html',
        '',
        htmlDoc,
        ...(crestB64Raw ? [
          '',
          `--${boundary}`,
          `Content-Type: ${crestMime}`,
          'Content-Transfer-Encoding: base64',
          `Content-Location: ${crestLoc}`,
          '',
          crestB64Wrapped
        ] : []),
        '',
        `--${boundary}--`,
        ''
      ].join('\r\n');
      const numSlug = o.osNumber ? o.osNumber : 'SN';
      baixarArquivo(`OS_${numSlug}_${o.osYear}_${(o.nomeCompleto || 'SMM').replace(/\s+/g, '_')}.doc`, mhtml, 'application/msword;charset=utf-8');
      mostrarToast('📄 Minuta da OS baixada em .DOC com o Brasão Oficial embutido!');
    }

    async function salvarOsAdest() {
      const o = lerDadosModalOs();
      if (!o.rank || !o.nomeCompleto || !o.roleName) {
        mostrarToast('⚠️ Preencha Posto/Grad, Nome Completo e Escala/Função.');
        return;
      }
      const stripNip = document.getElementById('adestOsStripNipCloud')?.checked;
      let resolvedPersonId = o.personId;
      let autoCreatedMsg = '';
      if (!resolvedPersonId && document.getElementById('adestOsAutoCreatePerson')?.checked) {
        const ng = sugerirNomeGuerraOs(o.nomeCompleto, document.getElementById('adestOsAutoNomeGuerra')?.value || '');
        const newPerson = {
          id: 'mil_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          circle: o.roleName === 'Previsor' ? 'Oficial' : 'Praça',
          rank: o.rank,
          nomeGuerra: ng || o.nomeCompleto.split(/\s+/).slice(-1)[0],
          nomeCompleto: o.nomeCompleto,
          nip: stripNip ? '' : o.nip,
          isSectionMember: false,
          sectionRole: '',
          servesSmm: true,
          originSector: '',
          status: o.status === 'ASSINADA' ? 'HABILITADO' : 'AGUARDANDO_OS',
          qualifiedRoles: o.status === 'ASSINADA' ? [o.roleName] : [],
          photoDataUrl: '',
          obs: `Cadastrado automaticamente via OS ${o.osNumber || 's/n'}-${o.osYear}.`,
          updatedAt: new Date().toISOString()
        };
        if (!Array.isArray(adestData.people)) adestData.people = [];
        adestData.people.push(newPerson);
        resolvedPersonId = newPerson.id;
        autoCreatedMsg = ` Militar ${newPerson.rank} ${newPerson.nomeGuerra} cadastrado no Efetivo SMM!`;
      }
      const savedObj = {
        ...o,
        personId: resolvedPersonId,
        id: o.id || ('os_' + Date.now() + '_' + Math.floor(Math.random() * 999)),
        nip: stripNip ? '' : o.nip,
        nipStripped: Boolean(stripNip),
        pdfDocKey: adestCurrentOsPdf?.docKey || '',
        pdfFileName: adestCurrentOsPdf?.fileName || '',
        updatedAt: new Date().toISOString()
      };
      const idx = (adestData.orders || []).findIndex(x => x.id === savedObj.id);
      if (idx >= 0) adestData.orders.splice(idx, 1, savedObj);
      else adestData.orders.unshift(savedObj);

      if (savedObj.personId && savedObj.status === 'ASSINADA') {
        const p = (adestData.people || []).find(x => x.id === savedObj.personId);
        if (p) {
          p.status = 'HABILITADO';
          if (!Array.isArray(p.qualifiedRoles)) p.qualifiedRoles = [];
          if (!p.qualifiedRoles.includes(savedObj.roleName)) p.qualifiedRoles.push(savedObj.roleName);
        }
      }
      await salvarAdestNuvem();
      fecharModal('adestOsBackdrop');
      trocarSubPainelAdestramento('os');
      mostrarToast(`✅ Ordem de Serviço ${savedObj.osNumber ? `${savedObj.osNumber}-${savedObj.osYear}` : '(Minuta)'} salva!${autoCreatedMsg}`);
    }

    function excluirOsAdest(osId) {
      const o = (adestData.orders || []).find(x => x.id === osId);
      if (!o) return;
      abrirConfirmacao('🗑️ Excluir OS', `Mover a OS ${o.osNumber || 's/n'}-${o.osYear || ''} (${o.rank} ${o.nomeCompleto}) para a Lixeira?`, async () => {
        if (typeof enviarParaLixeiraSMM === 'function') {
          enviarParaLixeiraSMM({ tipo: 'OS', titulo: `OS ${o.osNumber || 's/n'}-${o.osYear || ''}`, detalhe: `${o.rank} ${o.nomeCompleto} (${o.roleName})`, payload: o });
        }
        adestData.orders = adestData.orders.filter(x => x.id !== osId);
        await salvarAdestNuvem();
        renderizarPainelAdestramento();
        mostrarToast('🗑️ Ordem de Serviço movida para a Lixeira (recuperável).');
      }, 'Mover p/ Lixeira', true);
    }

    function renderizarPainelAdestOs() {
      const box = document.getElementById('adestPanelOs');
      if (!box) return;
      const list = adestData.orders || [];
      if (!list.length) {
        box.innerHTML = `<div class="empty-state" style="padding:26px;">Nenhuma Ordem de Serviço registrada ainda. Clique em <b>📜 Nova / Cadastrar OS</b> para cadastrar uma OS vigente (ex.: OS 473-2026) ou gerar uma nova minuta no padrão oficial.</div>`;
        return;
      }
      box.innerHTML = `<div style="border:1px solid var(--border);border-radius:8px;overflow:auto;">
        <table class="data-table">
          <thead><tr><th>OS / NUP</th><th>Militar</th><th>Função Habilitada</th><th>A contar de</th><th>Status</th><th>PDF</th><th>Ações</th></tr></thead>
          <tbody>${list.map(o => {
            const st = ADEST_OS_STATUS_META[o.status] || ADEST_OS_STATUS_META.MINUTA;
            return `<tr>
              <td class="mono"><strong>OS ${escapeHtml(o.osNumber || 's/n')}-${escapeHtml(o.osYear || '')}</strong><div style="font-size:0.68rem;color:var(--text-muted);">${escapeHtml(o.nup || 'Sem NUP')}</div></td>
              <td><strong>${escapeHtml(o.rank)} ${escapeHtml(o.nomeCompleto)}</strong>${o.nip ? `<div class="mono" style="font-size:0.68rem;color:var(--text-muted);">${escapeHtml(o.nip)}</div>` : ''}</td>
              <td><span class="badge badge-info">${escapeHtml(o.roleName)}</span></td>
              <td class="mono">${escapeHtml(formatarDataMilitarOS(o.effectiveDate))}</td>
              <td><span class="badge ${st.cls}">${st.label}</span></td>
              <td>${o.pdfDocKey ? `<button class="btn btn-xs btn-info" onclick="baixarPdfOsAssinada('${escapeHtml(o.pdfDocKey)}','${escapeHtml(o.pdfFileName || 'OS.pdf')}')">📄 PDF</button>` : '<span style="font-size:0.70rem;color:var(--text-muted);">—</span>'}</td>
              <td style="white-space:nowrap;">
                <button class="btn btn-xs btn-primary" onclick="abrirModalOsAdest('${o.id}')">✏️ Abrir / Imprimir</button>
                <button class="btn btn-xs btn-danger" onclick="excluirOsAdest('${o.id}')">🗑️</button>
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>`;
    }

    // --- 23.4 EDITOR DE MODELOS DE PAPELETA & PADRÕES DA OS ---
    function selecionarModeloAdest(tplId) {
      adestSelectedTplId = tplId;
      renderizarPainelAdestModelos();
    }

    function criarNovoModeloPapeleta() {
      abrirPromptInline('➕ Nova Função / Modelo de Papeleta', 'Nome da função (ex.: Previsor Adjunto, Estagiário SMM):', '', async nome => {
        const nm = String(nome || '').trim();
        if (!nm) return;
        const tpl = {
          id: 'tpl_' + Date.now(),
          roleName: nm,
          circle: 'Praça',
          oiRef: adestData.osConfig.oiRef,
          description: '',
          items: [{ id: 'it_' + Date.now(), group: 'Geral', text: 'Descrever faina ou competência obrigatória...' }]
        };
        adestData.templates.push(tpl);
        adestSelectedTplId = tpl.id;
        await salvarAdestNuvem();
        renderizarPainelAdestModelos();
        mostrarToast(`🧩 Modelo "${nm}" criado!`);
      });
    }

    async function clonarModeloPapeleta(tplId) {
      const src = (adestData.templates || []).find(t => t.id === tplId);
      if (!src) return;
      const clone = JSON.parse(JSON.stringify(src));
      clone.id = 'tpl_' + Date.now();
      clone.roleName = `${src.roleName} (Cópia)`;
      clone.items = (clone.items || []).map((it, i) => ({ ...it, id: 'it_' + Date.now() + '_' + i }));
      adestData.templates.push(clone);
      adestSelectedTplId = clone.id;
      await salvarAdestNuvem();
      renderizarPainelAdestModelos();
      mostrarToast('📋 Modelo clonado!');
    }

    function excluirModeloPapeleta(tplId) {
      if ((adestData.templates || []).length <= 1) { mostrarToast('⚠️ Mantenha ao menos 1 modelo.'); return; }
      const src = adestData.templates.find(t => t.id === tplId);
      if (!src) return;
      abrirConfirmacao('🗑️ Excluir Modelo', `Remover o modelo "${src.roleName}"? (Papeletas já geradas não são afetadas.)`, async () => {
        adestData.templates = adestData.templates.filter(t => t.id !== tplId);
        adestSelectedTplId = adestData.templates[0].id;
        await salvarAdestNuvem();
        renderizarPainelAdestModelos();
      }, 'Excluir', true);
    }

    async function salvarMetaModeloPapeleta(tplId) {
      const t = (adestData.templates || []).find(x => x.id === tplId);
      if (!t) return;
      t.roleName = (document.getElementById('adestTplRoleName')?.value || t.roleName).trim();
      t.circle = document.getElementById('adestTplCircle')?.value || t.circle;
      t.oiRef = (document.getElementById('adestTplOiRef')?.value || '').trim();
      t.description = (document.getElementById('adestTplDesc')?.value || '').trim();
      await salvarAdestNuvem();
      renderizarPainelAdestModelos();
      mostrarToast('💾 Cabeçalho do modelo salvo!');
    }

    async function adicionarItemModeloPapeleta(tplId) {
      const t = (adestData.templates || []).find(x => x.id === tplId);
      if (!t) return;
      const grp = (document.getElementById('adestTplNewGrp')?.value || 'Geral').trim();
      const txt = (document.getElementById('adestTplNewTxt')?.value || '').trim();
      if (!txt) { mostrarToast('⚠️ Descreva o item da papeleta.'); return; }
      t.items.push({ id: 'it_' + Date.now() + '_' + Math.floor(Math.random() * 999), group: grp, text: txt });
      await salvarAdestNuvem();
      renderizarPainelAdestModelos();
      mostrarToast('➕ Item adicionado ao modelo!');
    }

    async function editarItemModeloPapeleta(tplId, idx, field, val) {
      const t = (adestData.templates || []).find(x => x.id === tplId);
      if (!t || !t.items[idx]) return;
      t.items[idx][field] = String(val || '').trim();
      await salvarAdestNuvem();
    }

    async function moverItemModeloPapeleta(tplId, idx, dir) {
      const t = (adestData.templates || []).find(x => x.id === tplId);
      if (!t) return;
      const ni = idx + dir;
      if (ni < 0 || ni >= t.items.length) return;
      const [mv] = t.items.splice(idx, 1);
      t.items.splice(ni, 0, mv);
      await salvarAdestNuvem();
      renderizarPainelAdestModelos();
    }

    async function removerItemModeloPapeleta(tplId, idx) {
      const t = (adestData.templates || []).find(x => x.id === tplId);
      if (!t) return;
      t.items.splice(idx, 1);
      await salvarAdestNuvem();
      renderizarPainelAdestModelos();
    }

    function imprimirModeloEmBrancoA4(tplId) {
      const t = (adestData.templates || []).find(x => x.id === tplId);
      if (!t) return;
      document.getElementById('printArea').innerHTML = montarHtmlPapeletaA4({
        rank: '________', nomeGuerra: '________________', roleName: t.roleName, oiRef: t.oiRef,
        status: 'PREENCHENDO', items: (t.items || []).map(it => ({ ...it, done: false, instructor: '', date: '', note: '' }))
      });
      window.print();
    }

    function restaurarModeloOficialCapacitacao(tplId) {
      const def = DEFAULT_ADEST_TEMPLATES.find(t => t.id === tplId);
      if (!def) { mostrarToast('⚠️ Este modelo personalizado não possui versão oficial padrão.'); return; }
      abrirConfirmacao('🔄 Restaurar Modelo Oficial CHM', `Restaurar todos os ${(def.items || []).length} itens oficiais de "${def.displayTitle || def.roleName}"? (Fichas já geradas para militares não serão alteradas.)`, async () => {
        const idx = (adestData.templates || []).findIndex(t => t.id === tplId);
        if (idx >= 0) adestData.templates.splice(idx, 1, JSON.parse(JSON.stringify(def)));
        await salvarAdestNuvem();
        renderizarPainelAdestModelos();
        mostrarToast(`✅ Modelo oficial "${def.displayTitle || def.roleName}" restaurado (${def.items.length} itens)!`);
      }, 'Restaurar', false);
    }

    async function salvarPadroesOsAdest() {
      adestData.osConfig = {
        city: (document.getElementById('adestCfgCity')?.value || 'Niterói, RJ').trim(),
        oiRef: (document.getElementById('adestCfgOiRef')?.value || DEFAULT_ADEST_OS_CFG.oiRef).trim(),
        directorName: (document.getElementById('adestCfgDirName')?.value || DEFAULT_ADEST_OS_CFG.directorName).trim().toUpperCase(),
        directorRank: (document.getElementById('adestCfgDirRank')?.value || DEFAULT_ADEST_OS_CFG.directorRank).trim(),
        directorTitle: (document.getElementById('adestCfgDirTitle')?.value || 'Diretor').trim(),
        sectionHeadName: (document.getElementById('adestCfgSecHeadName')?.value || DEFAULT_ADEST_OS_CFG.sectionHeadName).trim(),
        sectionHeadRank: (document.getElementById('adestCfgSecHeadRank')?.value || DEFAULT_ADEST_OS_CFG.sectionHeadRank).trim(),
        sectionHeadTitle: (document.getElementById('adestCfgSecHeadTitle')?.value || DEFAULT_ADEST_OS_CFG.sectionHeadTitle).trim(),
        distribution: (document.getElementById('adestCfgDist')?.value || DEFAULT_ADEST_OS_CFG.distribution).trim()
      };
      await salvarAdestNuvem();
      mostrarToast('💾 Padrões de Capacitação e OS salvos!');
    }

    function renderizarPainelAdestModelos() {
      const box = document.getElementById('adestPanelModelos');
      if (!box) return;
      const tpls = adestData.templates || [];
      if (!tpls.some(t => t.id === adestSelectedTplId) && tpls[0]) adestSelectedTplId = tpls[0].id;
      const active = tpls.find(t => t.id === adestSelectedTplId) || tpls[0];
      const osCfg = { ...DEFAULT_ADEST_OS_CFG, ...(adestData.osConfig || {}) };

      const sideHtml = tpls.map(t => `
        <div class="adest-tpl-card ${active && active.id === t.id ? 'active' : ''}" onclick="selecionarModeloAdest('${t.id}')">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;"><strong>${escapeHtml(t.displayTitle || t.roleName)}</strong><span class="badge badge-muted">${escapeHtml(t.circle)}</span></div>
          <div style="font-size:0.70rem;color:var(--text-muted);">${(t.items || []).length} item(ns) • Escala: ${escapeHtml(t.roleName)}</div>
        </div>`).join('');

      const hasOfficialDef = active && DEFAULT_ADEST_TEMPLATES.some(d => d.id === active.id);
      const editorHtml = active ? `
        <div class="gov-card" style="display:flex;flex-direction:column;gap:9px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="color:var(--accent);font-size:0.88rem;">🧩 Editando Ficha de Capacitação: ${escapeHtml(active.displayTitle || active.roleName)}</strong>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button class="btn btn-xs btn-info" onclick="clonarModeloPapeleta('${active.id}')">📋 Clonar</button>
              <button class="btn btn-xs" onclick="imprimirModeloEmBrancoA4('${active.id}')">🖨️ A4 em Branco</button>
              <button class="btn btn-xs btn-danger" onclick="excluirModeloPapeleta('${active.id}')">🗑️ Excluir</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1.2fr 120px 1.6fr;gap:8px;align-items:end;">
            <div class="field"><label>Função (para OS)</label><input id="adestTplRoleName" type="text" value="${escapeHtml(active.roleName)}" /></div>
            <div class="field"><label>Círculo</label><select id="adestTplCircle"><option value="Oficial" ${active.circle === 'Oficial' ? 'selected' : ''}>Oficial</option><option value="Praça" ${active.circle === 'Praça' ? 'selected' : ''}>Praça</option></select></div>
            <div class="field"><label>Base Normativa (OI / Subitem)</label><input id="adestTplOiRef" type="text" value="${escapeHtml(active.oiRef || '')}" /></div>
          </div>
          <div style="display:flex;gap:8px;align-items:end;">
            <div class="field" style="flex:1;"><label>Descrição / Orientação</label><input id="adestTplDesc" type="text" value="${escapeHtml(active.description || '')}" /></div>
            <button class="btn btn-xs btn-primary" onclick="salvarMetaModeloPapeleta('${active.id}')">💾 Salvar Cabeçalho</button>
          </div>
          <div style="border-top:1px solid var(--border);padding-top:8px;">
            <strong style="font-size:0.78rem;">Itens da Ficha de Capacitação (${(active.items || []).length}) — 100% editáveis</strong>
            <div style="display:grid;grid-template-columns:220px 1fr auto;gap:6px;margin:6px 0;">
              <input id="adestTplNewGrp" class="inline-input" type="text" placeholder="Grupo (ex.: Tarefas — Auxiliar do SMM)" />
              <input id="adestTplNewTxt" class="inline-input" type="text" placeholder="Nova tarefa, adestramento ou leitura..." onkeydown="if(event.key==='Enter')adicionarItemModeloPapeleta('${active.id}')" />
              <button class="btn btn-xs btn-success" style="font-weight:800;" onclick="adicionarItemModeloPapeleta('${active.id}')">➕ Adicionar Item</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;max-height:360px;overflow:auto;">
              ${(active.items || []).map((it, idx) => `
                <div style="display:grid;grid-template-columns:28px 220px 1fr auto;gap:5px;align-items:center;background:var(--bg-subtle);border:1px solid var(--border);border-radius:6px;padding:4px 6px;">
                  <span class="mono" style="font-size:0.72rem;font-weight:700;text-align:center;">${idx + 1}</span>
                  <input class="inline-input" type="text" value="${escapeHtml(it.group || '')}" onchange="editarItemModeloPapeleta('${active.id}',${idx},'group',this.value)" />
                  <input class="inline-input" type="text" value="${escapeHtml(it.text || '')}" onchange="editarItemModeloPapeleta('${active.id}',${idx},'text',this.value)" />
                  <div style="display:flex;gap:3px;">
                    <button class="btn btn-xs" onclick="moverItemModeloPapeleta('${active.id}',${idx},-1)" title="Subir">▲</button>
                    <button class="btn btn-xs" onclick="moverItemModeloPapeleta('${active.id}',${idx},1)" title="Descer">▼</button>
                    <button class="btn btn-xs btn-danger" onclick="removerItemModeloPapeleta('${active.id}',${idx})" title="Remover">🗑️</button>
                  </div>
                </div>`).join('')}
            </div>
          </div>
        </div>` : '';

      box.innerHTML = `
        <div class="adest-tpl-grid">
          <div style="display:flex;flex-direction:column;gap:6px;">
            <button class="btn btn-sm btn-success" style="font-weight:800;" onclick="criarNovoModeloPapeleta()">➕ Nova Função / Modelo</button>
            ${sideHtml}
          </div>
          ${editorHtml}
        </div>
        <div class="gov-card" style="margin-top:10px;">
          <h5><span>📜 Padrões da Ordem de Serviço &amp; Assinatura da Capacitação (CHM)</span><button class="btn btn-xs btn-primary" onclick="salvarPadroesOsAdest()">💾 Salvar Padrões</button></h5>
          <div style="display:grid;grid-template-columns:1fr 1.6fr 1fr;gap:8px;margin-bottom:8px;">
            <div class="field"><label>Cidade</label><input id="adestCfgCity" type="text" value="${escapeHtml(osCfg.city)}" /></div>
            <div class="field"><label>Subitem / Ordem Interna padrão</label><input id="adestCfgOiRef" type="text" value="${escapeHtml(osCfg.oiRef)}" /></div>
            <div class="field"><label>Cargo (OS)</label><input id="adestCfgDirTitle" type="text" value="${escapeHtml(osCfg.directorTitle)}" /></div>
          </div>
          <div style="display:grid;grid-template-columns:1.2fr 1fr 1.2fr;gap:8px;margin-bottom:8px;">
            <div class="field"><label>Nome do Diretor (OS)</label><input id="adestCfgDirName" type="text" value="${escapeHtml(osCfg.directorName)}" /></div>
            <div class="field"><label>Posto do Diretor (OS)</label><input id="adestCfgDirRank" type="text" value="${escapeHtml(osCfg.directorRank)}" /></div>
            <div class="field"><label>Distribuição padrão (1 por linha)</label><textarea id="adestCfgDist" rows="3">${escapeHtml(osCfg.distribution)}</textarea></div>
          </div>
          <div style="display:grid;grid-template-columns:1.2fr 1fr 1.2fr;gap:8px;border-top:1px solid var(--border);padding-top:8px;">
            <div class="field"><label>Encarregado da Seção (Rodapé Ficha A4)</label><input id="adestCfgSecHeadName" type="text" value="${escapeHtml(osCfg.sectionHeadName || '')}" /></div>
            <div class="field"><label>Posto do Encarregado</label><input id="adestCfgSecHeadRank" type="text" value="${escapeHtml(osCfg.sectionHeadRank || '')}" /></div>
            <div class="field"><label>Cargo do Encarregado</label><input id="adestCfgSecHeadTitle" type="text" value="${escapeHtml(osCfg.sectionHeadTitle || '')}" /></div>
          </div>
        </div>`;
    }

    // --- 23.5 MODO LINK PÚBLICO MOBILE-FIRST (?adestramento=TOKEN) ---
    async function iniciarModoPapeletaPublica(token) {
      cloudSyncCfg = carregarConfigCloudSync();
      document.title = 'Capacitação para o Serviço (SMM) — CH-12.2';
      ['smmIntroOverlay', 'pinLockOverlay', 'pinLockBackdrop', 'btnSectionLogin'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });
      document.querySelectorAll('header.topbar, .views-host').forEach(el => { el.style.display = 'none'; });
      const host = document.getElementById('adestPublicHost');
      if (!host) return;
      host.classList.add('active');
      host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:34px 18px;">⏳ Carregando sua Ficha de Capacitação para o Serviço...</div></div>`;

      try {
        const roomId = ADEST_SHEET_PREFIX + token;
        let sh = null;
        const rpc = await chamarRpcSupabase('smm_get_public_sheet', { p_room_id: roomId });
        if (rpc.ok && rpc.data && typeof rpc.data === 'object') {
          sh = rpc.data;
        } else {
          const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(roomId)}&select=state_json,updated_at`, {
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
          });
          const rows = r.ok ? await r.json() : [];
          sh = rows?.[0]?.state_json;
        }
        if (!sh || !sh.token || sh.status === 'REVOGADA') {
          host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:30px 18px;">
            <div style="font-size:2rem;margin-bottom:8px;">🔒</div>
            <h2 style="margin:0 0 8px;font-size:1.15rem;">Link não encontrado ou revogado</h2>
            <p style="margin:0;color:#94a3b8;font-size:0.9rem;">Solicite um novo link exclusivo de Capacitação para Serviço ao Supervisor da Seção CH-12.2.</p>
          </div></div>`;
          return;
        }
        adestPublicSheet = sh;
        renderizarPapeletaPublicaMobile();
      } catch (e) {
        host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:30px 18px;">
          <h2 style="margin:0 0 8px;">Sem conexão no momento</h2>
          <p style="color:#94a3b8;font-size:0.9rem;">Verifique sua internet e recarregue esta página.</p>
        </div></div>`;
      }
    }

    function renderizarPapeletaPublicaMobile(saveLabel = '☁️ Salvo') {
      const host = document.getElementById('adestPublicHost');
      const sh = adestPublicSheet;
      if (!host || !sh) return;
      const locked = sh.status === 'APROVADA';
      const pg = progressoPapeleta(sh);
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" alt="Brasão CH-12.2" style="width:52px;height:52px;border-radius:50%;object-fit:cover;border:2px solid #10b981;flex-shrink:0;" />` : '';

      let statusBanner = '';
      if (sh.status === 'APROVADA') {
        statusBanner = `<div class="adest-pub-card" style="border-color:#10b981;background:rgba(16,185,129,0.16);"><strong style="color:#34d399;">✅ Capacitação Aprovada pelo Supervisor!</strong><div style="font-size:0.84rem;color:#d1fae5;margin-top:3px;">Esta Ficha de Capacitação está concluída e bloqueada para edição. Acompanhe a emissão da sua OS junto à Seção CH-12.2.</div></div>`;
      } else if (sh.status === 'AGUARDANDO_REVISAO') {
        statusBanner = `<div class="adest-pub-card" style="border-color:#f59e0b;background:rgba(245,158,11,0.15);"><strong style="color:#fbbf24;">🔔 Enviada para Revisão do Supervisor!</strong><div style="font-size:0.84rem;color:#fef3c7;margin-top:3px;">Se precisar ajustar algum item antes da aprovação, você ainda pode alterar e salvar novamente.</div></div>`;
      } else if (sh.status === 'DEVOLVIDA') {
        statusBanner = `<div class="adest-pub-card" style="border-color:#ef4444;background:rgba(239,68,68,0.15);"><strong style="color:#fca5a5;">↩️ Devolvida pelo Supervisor para ajustes</strong>${sh.supervisorNote ? `<div style="font-size:0.86rem;color:#fee2e2;margin-top:4px;"><b>Parecer:</b> ${escapeHtml(sh.supervisorNote)}</div>` : ''}</div>`;
      } else if (sh.supervisorNote) {
        statusBanner = `<div class="adest-pub-card" style="border-color:#38bdf8;"><strong style="color:#7dd3fc;">ℹ️ Orientação do Supervisor</strong><div style="font-size:0.84rem;color:#e0f2fe;margin-top:3px;">${escapeHtml(sh.supervisorNote)}</div></div>`;
      }

      const groups = {};
      (sh.items || []).forEach((it, idx) => {
        const g = it.group || 'Geral';
        if (!groups[g]) groups[g] = [];
        groups[g].push({ it, idx });
      });

      const groupsHtml = Object.entries(groups).map(([gName, arr]) => `
        <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:9px;">
          <div style="font-size:0.82rem;font-weight:800;color:#38bdf8;text-transform:uppercase;letter-spacing:0.04em;border-bottom:1px solid rgba(56,189,248,0.22);padding-bottom:5px;">${escapeHtml(gName)}</div>
          ${arr.map(({ it, idx }) => `
            <div class="adest-pub-item ${it.done ? 'is-done' : ''}" id="pubItem_${idx}">
              <label class="adest-pub-check-row">
                <input type="checkbox" ${it.done ? 'checked' : ''} ${locked ? 'disabled' : ''} onchange="atualizarItemPublico(${idx},'done',this.checked)" />
                <span style="font-size:0.93rem;line-height:1.35;color:#f8fafc;">${escapeHtml(it.text)}</span>
              </label>
              <div class="adest-pub-item-fields">
                <div>
                  <label style="display:block;font-size:0.70rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Avaliador / Quem adestrou</label>
                  <input class="adest-pub-input" type="text" value="${escapeHtml(it.instructor || '')}" ${locked ? 'disabled' : ''} placeholder="Ex.: 1ºSG Gualberto" oninput="atualizarItemPublico(${idx},'instructor',this.value,true)" />
                </div>
                <div>
                  <label style="display:block;font-size:0.70rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Data</label>
                  <input class="adest-pub-input" type="date" value="${escapeHtml(it.date || '')}" ${locked ? 'disabled' : ''} onchange="atualizarItemPublico(${idx},'date',this.value)" />
                </div>
                <div>
                  <label style="display:block;font-size:0.70rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Observação (opcional)</label>
                  <input class="adest-pub-input" type="text" value="${escapeHtml(it.note || '')}" ${locked ? 'disabled' : ''} placeholder="Alguma nota..." oninput="atualizarItemPublico(${idx},'note',this.value,true)" />
                </div>
              </div>
            </div>`).join('')}
        </div>`).join('');

      const roleLbl = sh.roleName === 'Supervisor' ? 'Supervisor / Auxiliar do SMM' : sh.roleName;
      host.innerHTML = `
        <div class="adest-pub-shell">
          <div class="adest-pub-card" style="display:flex;align-items:center;gap:12px;">
            ${crest}
            <div style="min-width:0;">
              <div style="font-size:0.68rem;font-weight:800;color:#5eead4;letter-spacing:0.06em;text-transform:uppercase;">CHM • CH-12.2 • Capacitação para Serviço (SMM)</div>
              <div style="font-size:1.15rem;font-weight:900;color:#fff;line-height:1.18;">${escapeHtml(sh.rank)} ${escapeHtml(sh.nomeGuerra)}</div>
              <div style="font-size:0.84rem;color:#93c5fd;font-weight:700;">Função: ${escapeHtml(roleLbl)} • OI 40-03D</div>
            </div>
          </div>

          <div class="adest-pub-card">
            <div class="adest-pub-photo-wrap">
              ${htmlAvatarMilitar(sh.photoDataUrl, sh.nomeGuerra, true)}
              <div style="flex:1;min-width:200px;display:flex;flex-direction:column;gap:6px;">
                <strong style="font-size:0.9rem;color:#f8fafc;">📷 Minha Foto</strong>
                <span style="font-size:0.78rem;color:#94a3b8;">Tire uma foto ou escolha da galeria do celular para anexar à sua Ficha de Capacitação.</span>
                ${locked ? '' : `
                  <div style="display:flex;gap:7px;flex-wrap:wrap;">
                    <label for="adestPubPhotoCamInput" class="adest-pub-btn" style="background:#0284c7;color:#fff;font-size:0.82rem;padding:7px 12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">📷 Câmera</label>
                    <label for="adestPubPhotoGalInput" class="adest-pub-btn" style="background:#0f766e;color:#fff;font-size:0.82rem;padding:7px 12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">🖼️ Galeria</label>
                    ${sh.photoDataUrl ? `<button type="button" class="adest-pub-btn" style="background:#334155;color:#e2e8f0;font-size:0.78rem;padding:7px 10px;" onclick="removerFotoPublica()">Remover</button>` : ''}
                  </div>
                  <input id="adestPubPhotoCamInput" type="file" accept="image/*" capture="user" style="position:fixed;left:-9999px;opacity:0;width:1px;height:1px;" onchange="selecionarFotoPublica(this)" />
                  <input id="adestPubPhotoGalInput" type="file" accept="image/*" style="position:fixed;left:-9999px;opacity:0;width:1px;height:1px;" onchange="selecionarFotoPublica(this)" />
                `}
              </div>
            </div>
          </div>

          <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:8px;">
            <strong style="font-size:0.88rem;color:#5eead4;">🪪 Meus Dados para a Ordem de Serviço (OS)</strong>
            <span style="font-size:0.76rem;color:#94a3b8;">Preencha ou confirme seus dados abaixo para o Supervisor emitir sua OS assim que concluir a capacitação:</span>
            <div style="display:grid;grid-template-columns:1fr;gap:8px;">
              <div>
                <label style="display:block;font-size:0.70rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Nome Completo</label>
                <input data-uppercase="1" class="adest-pub-input" type="text" value="${escapeHtml(sh.traineeSelfData?.fullName || '')}" ${locked ? 'disabled' : ''} placeholder="SEU NOME COMPLETO EM MAIÚSCULAS" oninput="this.value=this.value.toUpperCase();atualizarDadosPessoaisPapeletaPublica('fullName', this.value)" />
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <div>
                  <label style="display:block;font-size:0.70rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">NIP (00.0000.00)</label>
                  <input class="adest-pub-input mono" type="text" inputmode="numeric" maxlength="10" value="${escapeHtml(sh.traineeSelfData?.nip || '')}" ${locked ? 'disabled' : ''} placeholder="00.0000.00" oninput="this.value=(typeof formatarMascaraNip==='function'?formatarMascaraNip(this.value):this.value);atualizarDadosPessoaisPapeletaPublica('nip', this.value)" />
                </div>
                <div>
                  <label style="display:block;font-size:0.70rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Seção / Divisão</label>
                  <select class="adest-pub-input" ${locked ? 'disabled' : ''} onchange="atualizarDadosPessoaisPapeletaPublica('originSector', this.value)">${(typeof montarOpcoesDivisaoSelectV45 === 'function' ? montarOpcoesDivisaoSelectV45(sh.traineeSelfData?.originSector || 'CH12.2') : '<option value="CH12.1">CH12.1</option><option value="CH12.2" selected>CH12.2</option><option value="CH12.3">CH12.3</option><option value="CH11">CH11</option><option value="SECRETARIA">SECRETARIA</option><option value="OUTROS">OUTROS</option>')}</select>
                </div>
              </div>
              <div>
                <label style="display:block;font-size:0.70rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Celular / WhatsApp (com DDD)</label>
                <input data-mask="phone-br" class="adest-pub-input" type="tel" value="${escapeHtml(sh.traineeSelfData?.phone || '')}" ${locked ? 'disabled' : ''} placeholder="(21)98711-5622" oninput="this.value=(typeof formatarTelefoneBrV45==='function'?formatarTelefoneBrV45(this.value):this.value);atualizarDadosPessoaisPapeletaPublica('phone', this.value)" />
              </div>
            </div>
          </div>

          ${statusBanner}
          ${groupsHtml}
        </div>

        <div class="adest-pub-sticky-bar">
          <div class="adest-pub-sticky-inner">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.76rem;color:#cbd5e1;font-weight:700;">
              <span id="adestPubProgTxt">Progresso: ${pg.done}/${pg.total} (${pg.pct}%)</span>
              <span id="adestPubSaveTxt">${saveLabel}</span>
            </div>
            <div class="adest-progress-track"><div id="adestPubProgFill" class="adest-progress-fill" style="width:${pg.pct}%;"></div></div>
            <div class="adest-pub-btn-row">
              ${locked ? '' : `
                <button type="button" class="adest-pub-btn" style="background:#1e293b;border-color:#475569;color:#e2e8f0;flex:0 0 auto;" onclick="salvarPapeletaPublicaAgora(true)">💾 Salvar</button>
                <button type="button" class="adest-pub-btn" style="background:#10b981;color:#042f2e;flex:1;" onclick="enviarPapeletaParaRevisao()">📤 Enviar p/ Supervisor</button>
              `}
              <button type="button" class="adest-pub-btn" style="background:#0f172a;border-color:#38bdf8;color:#7dd3fc;flex:${locked ? '1' : '0 0 auto'};" onclick="imprimirPapeletaPublicaA4()">🖨️ A4</button>
            </div>
          </div>
        </div>`;
    }

    async function selecionarFotoPublica(inputEl) {
      const f = inputEl?.files?.[0];
      if (!f || !adestPublicSheet) return;
      abrirEditorCropFoto(f, async dataUrl => {
        adestPublicSheet.photoDataUrl = dataUrl;
        adestPublicSheet.updatedAt = new Date().toISOString();
        renderizarPapeletaPublicaMobile('⏳ Salvando foto...');
        await salvarPapeletaPublicaAgora(false);
        mostrarToast('📷 Foto enquadrada e salva na sua Ficha de Capacitação!');
      });
      setTimeout(() => { try { if (inputEl) inputEl.value = ''; } catch (e) {} }, 250);
    }

    async function removerFotoPublica() {
      if (!adestPublicSheet) return;
      adestPublicSheet.photoDataUrl = '';
      adestPublicSheet.updatedAt = new Date().toISOString();
      renderizarPapeletaPublicaMobile('⏳ Salvando...');
      await salvarPapeletaPublicaAgora(false);
    }

    function atualizarDadosPessoaisPapeletaPublica(field, val) {
      if (!adestPublicSheet || adestPublicSheet.status === 'APROVADA') return;
      if (!adestPublicSheet.traineeSelfData || typeof adestPublicSheet.traineeSelfData !== 'object') {
        adestPublicSheet.traineeSelfData = { fullName: '', nip: '', originSector: '', phone: '' };
      }
      adestPublicSheet.traineeSelfData[field] = String(val || '');
      adestPublicSheet.updatedAt = new Date().toISOString();
      const stTxt = document.getElementById('adestPubSaveTxt');
      if (stTxt) stTxt.textContent = '⏳ Salvando...';
      clearTimeout(adestPublicSaveTimer);
      adestPublicSaveTimer = setTimeout(() => salvarPapeletaPublicaAgora(false), 700);
    }

    function atualizarItemPublico(idx, field, val, debounceOnly = false) {
      if (!adestPublicSheet || !adestPublicSheet.items[idx] || adestPublicSheet.status === 'APROVADA') return;
      const it = adestPublicSheet.items[idx];
      it[field] = val;
      if (field === 'done' && val && !it.date) {
        it.date = formatDateISO(new Date());
      }
      adestPublicSheet.updatedAt = new Date().toISOString();
      const pg = progressoPapeleta(adestPublicSheet);
      const stTxt = document.getElementById('adestPubSaveTxt');
      if (stTxt) stTxt.textContent = '⏳ Salvando...';
      const pTxt = document.getElementById('adestPubProgTxt');
      if (pTxt) pTxt.textContent = `Progresso: ${pg.done}/${pg.total} (${pg.pct}%)`;
      const pFill = document.getElementById('adestPubProgFill');
      if (pFill) pFill.style.width = `${pg.pct}%`;
      if (!debounceOnly) {
        renderizarPapeletaPublicaMobile('⏳ Salvando...');
      }
      clearTimeout(adestPublicSaveTimer);
      adestPublicSaveTimer = setTimeout(() => salvarPapeletaPublicaAgora(false), 650);
    }

    async function salvarPapeletaPublicaAgora(avisar = false) {
      if (!adestPublicSheet) return;
      adestPublicSheet.updatedAt = new Date().toISOString();
      const ok = await publicarEspelhoPapeletaNuvem(adestPublicSheet);
      const stTxt = document.getElementById('adestPubSaveTxt');
      if (stTxt) stTxt.textContent = ok ? `☁️ Salvo ${formatTimeHM(new Date())}` : '⚠️ Sem conexão';
      if (avisar) mostrarToast(ok ? '☁️ Ficha de Capacitação salva!' : '⚠️ Falha de conexão ao salvar.');
    }

    async function enviarPapeletaParaRevisao() {
      if (!adestPublicSheet || adestPublicSheet.status === 'APROVADA') return;
      const pg = progressoPapeleta(adestPublicSheet);
      const msg = pg.done < pg.total
        ? `Você marcou ${pg.done} de ${pg.total} item(ns). Deseja enviar mesmo assim para revisão do Supervisor da Seção CH-12.2?`
        : `Todos os ${pg.total} itens marcados! Confirmar envio para revisão do Supervisor da Seção CH-12.2?`;
      abrirConfirmacao('📤 Enviar Capacitação para Revisão', msg, async () => {
        adestPublicSheet.status = 'AGUARDANDO_REVISAO';
        adestPublicSheet.submittedAt = new Date().toISOString();
        adestPublicSheet.updatedAt = adestPublicSheet.submittedAt;
        const ok = await publicarEspelhoPapeletaNuvem(adestPublicSheet);
        renderizarPapeletaPublicaMobile(ok ? '☁️ Enviada!' : '⚠️ Falha ao enviar');
        mostrarToast(ok ? '✅ Ficha de Capacitação enviada automaticamente para o Supervisor!' : '⚠️ Erro de rede ao enviar.');
      }, 'Enviar Agora', false);
    }

    function imprimirPapeletaPublicaA4() {
      if (!adestPublicSheet) return;
      document.getElementById('printArea').innerHTML = montarHtmlPapeletaA4(adestPublicSheet);
      window.print();
    }

