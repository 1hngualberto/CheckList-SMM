    // =========================================================================
    // MÓDULO 24: GESTÃO PROFUNDA DA SEÇÃO CH-12.2 (BUSCA, CARREIRA/IS, AFASTAMENTOS,
    // CURSOS, ALERTAS, LINK MOBILE ?ficha=, ANEXO HTML OFFLINE, XLSX & WHATSAPP)
    // =========================================================================
    const SEC122_SITUACAO_META = {
      PRONTO: { label: '🟢 Pronto / Em Serviço', cls: 'badge-success' },
      FERIAS: { label: '🏖️ De Férias', cls: 'badge-warn' },
      LTS: { label: '🏥 Licença Médica (LTS)', cls: 'badge-danger' },
      MATERNIDADE: { label: '👶 Lic. Maternidade', cls: 'badge-info' },
      PATERNIDADE: { label: '👶 Lic. Paternidade', cls: 'badge-info' },
      DISPENSA: { label: '📋 Dispensa / Abono', cls: 'badge-warn' },
      CURSO: { label: '🎓 Em Curso / Adest.', cls: 'badge-info' },
      MISSAO: { label: '✈️ Comissão / Viagem', cls: 'badge-info' },
      RESTRICAO: { label: '⚠️ Restrição (LTF)', cls: 'badge-warn' }
    };

    const SEC122_AFASTAMENTO_TIPOS = [
      'Férias',
      'Recesso',
      'Licença Médica (LTS)',
      'Licença-Maternidade',
      'Licença-Paternidade',
      'Dispensa Recompensa',
      'Dispensa Médica',
      'Luto / Núpcias',
      'Curso / Adestramento',
      'Comissão / Viagem',
      'Restrição Médica (LTF)',
      'Outro'
    ];

    const SEC122_CURSO_CATS = [
      'Carreira / MB',
      'Meteorologia / Oceanografia',
      'Operacional / SMM',
      'TI / Dados / Programação',
      'Idiomas',
      'Gestão / SGQ / Liderança',
      'Outro'
    ];

    let sec122LastAlerts = [];
    let secFichaModalPersonId = null;
    let secFichaActiveTab = 'busca';
    let secFichaImportTargetPersonId = null;
    let secFichaPublicState = null;
    let secFichaPublicSaveTimer = null;

    function criarPerfilSecaoPadrao(p = null) {
      return {
        profileToken: '',
        profileStatus: 'NAO_ENVIADA',
        profileSubmittedAt: '',
        profileUpdatedAt: '',
        birthDate: '',
        embarkDate: '',
        phone: '',
        emailPessoal: '',
        emailZimbra: '',
        address: '',
        addrStreet: '',
        addrNumber: '',
        addrComp: '',
        addrNeighborhood: '',
        addrCity: '',
        addrUf: 'RJ',
        addrCep: '',
        addrLat: null,
        addrLng: null,
        addressRef: '',
        emergencyName: '',
        emergencyRelation: '',
        emergencyPhone: '',
        bloodType: '',
        maritalStatus: '',
        religion: '',
        favoriteTeam: '',
        instagram: '',
        cnhHas: '',
        cnhCategory: '',
        cnhExpiry: '',
        allergies: '',
        transport: '',
        currentGradLabel: p?.rank || '',
        lastPromoDate: '',
        gradeYears: p?.circle === 'Oficial' ? 4 : 5,
        requiredCourses: '',
        careerObs: '',
        lastIsDate: '',
        isValidityYears: 3,
        isExpiryOverride: '',
        isDonePending: false,
        isDoneAt: '',
        lastTafDate: '',
        tafNextDate: '',
        seaDays: '',
        careerHistory: [],
        secSituation: 'PRONTO',
        vacationNotes: '',
        vacationPlans: [],
        absences: [],
        courses: [],
        attachments: [],
        customValues: {}
      };
    }

    function garantirPerfilSecaoMilitar(p) {
      if (!p) return criarPerfilSecaoPadrao(null);
      if (!p.secProfile || typeof p.secProfile !== 'object') {
        p.secProfile = criarPerfilSecaoPadrao(p);
      } else {
        p.secProfile = {
          ...criarPerfilSecaoPadrao(p),
          ...p.secProfile,
          careerHistory: Array.isArray(p.secProfile.careerHistory) ? p.secProfile.careerHistory : [],
          vacationPlans: Array.isArray(p.secProfile.vacationPlans) ? p.secProfile.vacationPlans : [],
          absences: Array.isArray(p.secProfile.absences) ? p.secProfile.absences : [],
          courses: Array.isArray(p.secProfile.courses) ? p.secProfile.courses : [],
          attachments: Array.isArray(p.secProfile.attachments) ? p.secProfile.attachments : [],
          customValues: (p.secProfile.customValues && typeof p.secProfile.customValues === 'object') ? p.secProfile.customValues : {}
        };
      }
      return p.secProfile;
    }

    function parseIsoLocalNoon(iso) {
      const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (!m) return null;
      return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
    }

    function dateParaIsoLocal(dt) {
      if (!(dt instanceof Date) || isNaN(dt.getTime())) return '';
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    function addMonthsISO(iso, months) {
      const dt = parseIsoLocalNoon(iso);
      if (!dt || !Number.isFinite(months)) return '';
      const origDay = dt.getDate();
      dt.setMonth(dt.getMonth() + Math.round(months));
      if (dt.getDate() < origDay) dt.setDate(0);
      return dateParaIsoLocal(dt);
    }

    function diffDiasHojeISO(iso) {
      const dt = parseIsoLocalNoon(iso);
      if (!dt) return null;
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
      return Math.round((dt.getTime() - today.getTime()) / 86400000);
    }

    function diffDiasEntreISO(startIso, endIso) {
      const a = parseIsoLocalNoon(startIso);
      const b = parseIsoLocalNoon(endIso);
      if (!a || !b) return 0;
      return Math.max(1, Math.round((b.getTime() - a.getTime()) / 86400000) + 1);
    }

    function formatarDataBRCurta(iso) {
      const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
      return m ? `${m[3]}/${m[2]}/${m[1]}` : '—';
    }

    function calcularTempoEmbarque(embarkIso) {
      const dt = parseIsoLocalNoon(embarkIso);
      if (!dt) return '';
      const now = new Date();
      let months = (now.getFullYear() - dt.getFullYear()) * 12 + (now.getMonth() - dt.getMonth());
      if (now.getDate() < dt.getDate()) months--;
      if (months < 0) return 'futuro';
      const y = Math.floor(months / 12);
      const m = months % 12;
      if (y > 0 && m > 0) return `${y}a ${m}m`;
      if (y > 0) return `${y}a`;
      return `${m}m`;
    }

    function calcularProximoAniversario(birthIso) {
      const dt = parseIsoLocalNoon(birthIso);
      if (!dt) return null;
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
      let next = new Date(now.getFullYear(), dt.getMonth(), dt.getDate(), 12, 0, 0);
      if (next.getTime() < today.getTime()) {
        next = new Date(now.getFullYear() + 1, dt.getMonth(), dt.getDate(), 12, 0, 0);
      }
      const daysUntil = Math.round((next.getTime() - today.getTime()) / 86400000);
      const ageNext = next.getFullYear() - dt.getFullYear();
      const ddmm = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
      return { ddmm, daysUntil, ageNext, nextIso: dateParaIsoLocal(next), month: dt.getMonth() + 1 };
    }

    function calcularStatusPromocaoMilitar(prof) {
      const last = String(prof?.lastPromoDate || '').trim();
      const yrs = Number(prof?.gradeYears || 0);
      if (!last || !yrs) {
        return { status: 'SEM_DADO', severity: 'none', badgeCls: 'badge-muted', shortLabel: 'Não informado', subLabel: 'Preencher na Ficha 12.2', nextDate: '', daysLeft: null };
      }
      const nextDate = addMonthsISO(last, yrs * 12);
      const daysLeft = diffDiasHojeISO(nextDate);
      if (daysLeft === null) {
        return { status: 'SEM_DADO', severity: 'none', badgeCls: 'badge-muted', shortLabel: 'Data inválida', subLabel: '—', nextDate: '', daysLeft: null };
      }
      if (daysLeft < 0) {
        return { status: 'ATRASADO', severity: 'crit', badgeCls: 'badge-danger', shortLabel: '🔴 ATRASADO', subLabel: `Prev. ${formatarDataBRCurta(nextDate)} (${Math.abs(daysLeft)}d atrás)`, nextDate, daysLeft };
      }
      if (daysLeft <= 180) {
        return { status: 'ATENCAO', severity: 'warn', badgeCls: 'badge-warn', shortLabel: `🟠 ATENÇÃO (${daysLeft}d)`, subLabel: `Prev. ${formatarDataBRCurta(nextDate)}`, nextDate, daysLeft };
      }
      return { status: 'OK', severity: 'ok', badgeCls: 'badge-success', shortLabel: '🟢 OK', subLabel: `Prev. ${formatarDataBRCurta(nextDate)} (${daysLeft}d)`, nextDate, daysLeft };
    }

    function calcularStatusIsMilitar(prof) {
      const valYears = Number(prof?.isValidityYears || 3);
      const expiryDate = String(prof?.isExpiryOverride || '').trim()
        || (prof?.lastIsDate ? addMonthsISO(prof.lastIsDate, valYears * 12) : '');
      if (!expiryDate) {
        return { status: 'SEM_DADO', severity: 'none', badgeCls: 'badge-muted', shortLabel: 'IS não informada', subLabel: 'Preencher na Ficha 12.2', expiryDate: '', renewStartDate: '', daysToExpiry: null, daysToRenew: null };
      }
      const renewStartDate = addMonthsISO(expiryDate, -4); // 4 meses antes de vencer!
      const daysToExpiry = diffDiasHojeISO(expiryDate);
      const daysToRenew = diffDiasHojeISO(renewStartDate);
      if (daysToExpiry === null) {
        return { status: 'SEM_DADO', severity: 'none', badgeCls: 'badge-muted', shortLabel: 'Data inválida', subLabel: '—', expiryDate: '', renewStartDate: '', daysToExpiry: null, daysToRenew: null };
      }
      if (daysToExpiry < 0) {
        return { status: 'VENCIDA', severity: 'crit', badgeCls: 'badge-danger', shortLabel: '🔴 IS VENCIDA', subLabel: `Venceu ${formatarDataBRCurta(expiryDate)} (${Math.abs(daysToExpiry)}d)`, expiryDate, renewStartDate, daysToExpiry, daysToRenew };
      }
      if (daysToExpiry <= 120 || (daysToRenew !== null && daysToRenew <= 0)) {
        return { status: 'RENOVAR_AGORA', severity: daysToExpiry <= 30 ? 'crit' : 'warn', badgeCls: daysToExpiry <= 30 ? 'badge-danger' : 'badge-warn', shortLabel: `🟠 RENOVAR IS (${daysToExpiry}d)`, subLabel: `Vence ${formatarDataBRCurta(expiryDate)} (≤4m)`, expiryDate, renewStartDate, daysToExpiry, daysToRenew };
      }
      if (daysToExpiry <= 180) {
        return { status: 'ATENCAO', severity: 'info', badgeCls: 'badge-info', shortLabel: `🟡 Em breve (${daysToExpiry}d)`, subLabel: `Iniciar renov. ${formatarDataBRCurta(renewStartDate)}`, expiryDate, renewStartDate, daysToExpiry, daysToRenew };
      }
      return { status: 'OK', severity: 'ok', badgeCls: 'badge-success', shortLabel: '🟢 IS OK', subLabel: `Renovar ${formatarDataBRCurta(renewStartDate)}`, expiryDate, renewStartDate, daysToExpiry, daysToRenew };
    }

    function obterAfastamentoAtivoOuProximo(absences) {
      const list = Array.isArray(absences) ? absences : [];
      if (!list.length) return null;
      const now = new Date();
      const todayIso = dateParaIsoLocal(now);
      for (const a of list) {
        if (!a?.startDate) continue;
        const end = a.endDate || a.startDate;
        if (todayIso >= a.startDate && todayIso <= end) {
          return { isActive: true, item: a, label: `${a.type || 'Afastamento'} até ${formatarDataBRCurta(end)}` };
        }
      }
      let soonest = null;
      for (const a of list) {
        if (!a?.startDate) continue;
        const d = diffDiasHojeISO(a.startDate);
        if (d !== null && d > 0 && d <= 15) {
          if (!soonest || d < soonest.days) soonest = { isActive: false, item: a, days: d, label: `${a.type || 'Afastamento'} em ${d}d (${formatarDataBRCurta(a.startDate)})` };
        }
      }
      return soonest;
    }

    function coletarAlertasSecaoCH122() {
      const list = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      const alerts = [];
      list.forEach(p => {
        const prof = garantirPerfilSecaoMilitar(p);
        const nm = `${p.rank} ${p.nomeGuerra}`.trim();

        if (prof.profileStatus === 'RECEBIDA') {
          alerts.push({
            personId: p.id, tab: 'busca', severity: 'warn', priority: 15,
            title: `🔔 Ficha enviada pelo celular — ${nm}`,
            detail: `O militar preencheu/atualizou os dados em ${prof.profileSubmittedAt ? new Date(prof.profileSubmittedAt).toLocaleString('pt-BR') : 'recentemente'}. Abra a ficha para conferir.`,
            waMsg: ''
          });
        }

        const isSt = calcularStatusIsMilitar(prof);
        if (isSt.status === 'VENCIDA') {
          alerts.push({
            personId: p.id, tab: 'carreira', severity: 'crit', priority: 1,
            title: `🩺 IS VENCIDA — ${nm}`,
            detail: `Inspeção de Saúde vencida em ${formatarDataBRCurta(isSt.expiryDate)} (${Math.abs(isSt.daysToExpiry)} dia(s) em atraso).`,
            waMsg: `Olá, ${nm}! Alerta da Seção CH-12.2: sua Inspeção de Saúde (IS) venceu em ${formatarDataBRCurta(isSt.expiryDate)}. Por favor, providencie a renovação com prioridade.`
          });
        } else if (isSt.status === 'RENOVAR_AGORA') {
          alerts.push({
            personId: p.id, tab: 'carreira', severity: isSt.daysToExpiry <= 30 ? 'crit' : 'warn', priority: isSt.daysToExpiry <= 30 ? 5 : 10,
            title: `🩺 Iniciar Renovação de IS — ${nm}`,
            detail: `Inspeção de Saúde vence em ${formatarDataBRCurta(isSt.expiryDate)} (faltam ${isSt.daysToExpiry} dias — janela de 4 meses antes!).`,
            waMsg: `Olá, ${nm}! Lembrete da Seção CH-12.2: sua Inspeção de Saúde (IS) vence em ${formatarDataBRCurta(isSt.expiryDate)} (faltam ${isSt.daysToExpiry} dias). Já estamos na janela de 4 meses antes do vencimento para dar início à renovação.`
          });
        }

        const prSt = calcularStatusPromocaoMilitar(prof);
        if (prSt.status === 'ATRASADO' || prSt.status === 'ATENCAO') {
          const curTxt = prof.requiredCourses ? ` • Cursos p/ promoção: ${prof.requiredCourses}` : '';
          alerts.push({
            personId: p.id, tab: 'carreira', severity: prSt.status === 'ATRASADO' ? 'warn' : 'info', priority: prSt.status === 'ATRASADO' ? 18 : 25,
            title: `📈 Promoção / Interstício — ${nm}`,
            detail: `${prSt.status === 'ATRASADO' ? 'Prazo previsto já atingido' : `Faltam ${prSt.daysLeft} dia(s)`} (${formatarDataBRCurta(prSt.nextDate)})${curTxt}.`,
            waMsg: `Olá, ${nm}! Lembrete de carreira da Seção CH-12.2: sua próxima promoção prevista está marcada para ${formatarDataBRCurta(prSt.nextDate)}.${prof.requiredCourses ? ` Verifique os cursos necessários: ${prof.requiredCourses}.` : ''}`
          });
        }

        if (prof.tafNextDate) {
          const dTaf = diffDiasHojeISO(prof.tafNextDate);
          if (dTaf !== null && dTaf <= 60) {
            alerts.push({
              personId: p.id, tab: 'carreira', severity: dTaf < 0 ? 'crit' : 'warn', priority: dTaf < 0 ? 8 : 20,
              title: `🏃 TAF ${dTaf < 0 ? 'Vencido' : 'Próximo'} — ${nm}`,
              detail: dTaf < 0 ? `TAF venceu em ${formatarDataBRCurta(prof.tafNextDate)}.` : `Próximo TAF previsto para ${formatarDataBRCurta(prof.tafNextDate)} (em ${dTaf}d).`,
              waMsg: `Olá, ${nm}! Lembrete da Seção CH-12.2: prazo do TAF em ${formatarDataBRCurta(prof.tafNextDate)}.`
            });
          }
        }

        const abs = obterAfastamentoAtivoOuProximo(prof.absences);
        if (abs) {
          alerts.push({
            personId: p.id, tab: 'afastamentos', severity: 'info', priority: abs.isActive ? 22 : 28,
            title: `📅 ${abs.isActive ? 'Afastamento em Curso' : 'Afastamento Próximo'} — ${nm}`,
            detail: `${abs.label}${abs.item?.notes ? ` — ${abs.item.notes}` : ''}`,
            waMsg: ''
          });
        }

        const bday = calcularProximoAniversario(prof.birthDate);
        if (bday && bday.daysUntil <= 30) {
          alerts.push({
            personId: p.id, tab: 'busca', severity: 'bday', priority: bday.daysUntil === 0 ? 12 : 35,
            title: bday.daysUntil === 0 ? `🎂 ANIVERSÁRIO HOJE — ${nm}!` : `🎂 Aniversário em ${bday.daysUntil}d — ${nm}`,
            detail: `Dia ${bday.ddmm} (completa ${bday.ageNext} anos).`,
            waMsg: `Parabéns, ${nm}! A Seção CH-12.2 deseja feliz aniversário, muita saúde e sucesso! 🎂⚓`
          });
        }
      });

      alerts.sort((a, b) => a.priority - b.priority);
      sec122LastAlerts = alerts;
      return alerts;
    }

    function normalizarTelefoneWhatsapp(phone) {
      let digits = String(phone || '').replace(/\D+/g, '');
      if (!digits) return '';
      if (digits.startsWith('0')) digits = digits.replace(/^0+/, '');
      if (digits.length === 10 || digits.length === 11) digits = '55' + digits;
      return digits;
    }

    function abrirWhatsappUrl(phone, msg) {
      const digits = normalizarTelefoneWhatsapp(phone);
      const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
      const url = `${base}?text=${encodeURIComponent(String(msg || ''))}`;
      window.open(url, '_blank', 'noopener');
    }

    function abrirWhatsappPorPessoa(personId, msg) {
      const p = (adestData.people || []).find(x => x.id === personId);
      const phone = p?.secProfile?.phone || '';
      abrirWhatsappUrl(phone, msg);
    }

    function abrirAlertaWhatsappSecao(alertIdx) {
      const a = sec122LastAlerts[alertIdx];
      if (!a || !a.waMsg) return;
      abrirWhatsappPorPessoa(a.personId, a.waMsg);
    }

    function montarTextoResumoAlertasSecao() {
      const alerts = coletarAlertasSecaoCH122();
      if (!alerts.length) return '✅ Seção CH-12.2: nenhum alerta pendente no momento.';
      const lines = [
        `*🚨 ALERTAS ADMINISTRATIVOS — SEÇÃO CH-12.2 (${new Date().toLocaleDateString('pt-BR')})*`,
        ''
      ];
      alerts.forEach(a => lines.push(`• *${a.title}*: ${a.detail}`));
      return lines.join('\n');
    }

    function copiarResumoAlertasSecao() {
      copiarTexto(montarTextoResumoAlertasSecao(), '📋 Resumo de alertas da Seção CH-12.2 copiado!');
    }

    function enviarResumoAlertasWhatsapp() {
      abrirWhatsappUrl('', montarTextoResumoAlertasSecao());
    }

    function montarMsgLembretePrazosMilitar(personId) {
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!p) return '';
      const prof = garantirPerfilSecaoMilitar(p);
      const nm = `${p.rank} ${p.nomeGuerra}`.trim();
      const lines = [`Olá, ${nm}! Lembrete de prazos da *Seção CH-12.2 (CHM)*:`, ''];
      const pend = [];

      const isSt = calcularStatusIsMilitar(prof);
      if (isSt.status === 'VENCIDA') {
        pend.push(`🩺 *Inspeção de Saúde (IS) VENCIDA* em ${formatarDataBRCurta(isSt.expiryDate)} (${Math.abs(isSt.daysToExpiry)}d em atraso) — providenciar renovação com prioridade.`);
      } else if (isSt.status === 'RENOVAR_AGORA') {
        pend.push(`🩺 *Renovação de Inspeção de Saúde (IS)*: vence em ${formatarDataBRCurta(isSt.expiryDate)} (faltam ${isSt.daysToExpiry} dias — já estamos na janela de 4 meses antes).`);
      }

      const prSt = calcularStatusPromocaoMilitar(prof);
      if (prSt.status === 'ATRASADO' || prSt.status === 'ATENCAO') {
        pend.push(`📈 *Carreira / Promoção*: previsão ${formatarDataBRCurta(prSt.nextDate)} (${prSt.status === 'ATRASADO' ? 'prazo já atingido' : `faltam ${prSt.daysLeft} dias`}).${prof.requiredCourses ? ` Cursos exigidos: ${prof.requiredCourses}.` : ''}`);
      }

      if (prof.tafNextDate) {
        const dTaf = diffDiasHojeISO(prof.tafNextDate);
        if (dTaf !== null && dTaf <= 60) {
          pend.push(`🏃 *TAF*: prazo ${formatarDataBRCurta(prof.tafNextDate)} (${dTaf < 0 ? `${Math.abs(dTaf)}d vencido` : `em ${dTaf} dias`}).`);
        }
      }

      const abs = obterAfastamentoAtivoOuProximo(prof.absences);
      if (abs) {
        pend.push(`📅 *${abs.isActive ? 'Afastamento em curso' : 'Afastamento próximo'}*: ${abs.label}.`);
      }

      if (pend.length) {
        pend.forEach(item => lines.push(`• ${item}`));
      } else {
        lines.push('✅ Sem vencimentos críticos no momento.');
        if (isSt.expiryDate) lines.push(`• 🩺 Inspeção de Saúde (IS): vence em ${formatarDataBRCurta(isSt.expiryDate)} (iniciar renovação em ${formatarDataBRCurta(isSt.renewStartDate)}).`);
        if (prSt.nextDate) lines.push(`• 📈 Próxima promoção prevista: ${formatarDataBRCurta(prSt.nextDate)}.`);
        if (prof.tafNextDate) lines.push(`• 🏃 Próximo TAF: ${formatarDataBRCurta(prof.tafNextDate)}.`);
      }

      if (prof.profileToken) {
        lines.push('', `🔗 Caso precise atualizar sua Ficha Individual CH-12.2: ${obterUrlPublicaFichaSecao(prof.profileToken)}`);
      }
      return lines.join('\n');
    }

    function enviarLembretePrazosWhatsapp(personId) {
      if (secFichaModalPersonId === personId) lerCamposAtuaisFichaParaObjeto();
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!p) return;
      const msg = montarMsgLembretePrazosMilitar(personId);
      if (!p.secProfile?.phone) {
        mostrarToast('ℹ️ Telefone/WhatsApp não cadastrado nesta ficha — o WhatsApp abrirá para você escolher o contato.');
      }
      abrirWhatsappPorPessoa(personId, msg);
    }

    function trocarMilitarNaFichaSecao(personId) {
      if (personId === secFichaModalPersonId) return;
      lerCamposAtuaisFichaParaObjeto();
      secFichaModalPersonId = personId;
      renderizarModalFichaSecaoCH122();
    }

    // --- 24.1 MODAL FICHA COMPLETA DA SEÇÃO CH-12.2 (EXCLUSIVO EFETIVO DA SEÇÃO) ---
    function abrirModalFichaSecaoCH122(personId, tab = 'busca') {
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!p) return;
      if (!p.isSectionMember) {
        mostrarToast('⚠️ A ficha administrativa detalhada é exclusiva de militares da Seção CH-12.2.');
        return;
      }
      if (militarEstaBloqueadoOficial(p)) {
        exigirDesbloqueioOficiais(() => abrirModalFichaSecaoCH122(personId, tab));
        return;
      }
      garantirPerfilSecaoMilitar(p);
      secFichaModalPersonId = p.id;
      secFichaActiveTab = tab || 'busca';
      renderizarModalFichaSecaoCH122();
      document.getElementById('secFichaBackdrop').classList.add('open');
    }

    function trocarAbaFichaSecao(tab) {
      lerCamposAtuaisFichaParaObjeto();
      secFichaActiveTab = tab;
      renderizarModalFichaSecaoCH122();
    }

    function lerCamposAtuaisFichaParaObjeto() {
      const p = (adestData.people || []).find(x => x.id === secFichaModalPersonId);
      if (!p) return null;
      const prof = garantirPerfilSecaoMilitar(p);
      const getV = id => {
        const el = document.getElementById(id);
        return el ? String(el.value || '').trim() : null;
      };
      const mapStr = [
        ['sfBirthDate', 'birthDate'], ['sfEmbarkDate', 'embarkDate'], ['sfPhone', 'phone'],
        ['sfEmailPessoal', 'emailPessoal'], ['sfEmailZimbra', 'emailZimbra'],
        ['sfAddress', 'address'], ['sfAddressRef', 'addressRef'],
        ['sfEmergName', 'emergencyName'], ['sfEmergRel', 'emergencyRelation'], ['sfEmergPhone', 'emergencyPhone'],
        ['sfBlood', 'bloodType'], ['sfMarital', 'maritalStatus'], ['sfReligion', 'religion'],
        ['sfTeam', 'favoriteTeam'], ['sfInsta', 'instagram'], ['sfAllergies', 'allergies'], ['sfTransport', 'transport'],
        ['sfGradLabel', 'currentGradLabel'], ['sfLastPromo', 'lastPromoDate'],
        ['sfReqCourses', 'requiredCourses'], ['sfCareerObs', 'careerObs'],
        ['sfLastIs', 'lastIsDate'], ['sfIsExpiryOverride', 'isExpiryOverride'],
        ['sfLastTaf', 'lastTafDate'], ['sfTafNext', 'tafNextDate'], ['sfSeaDays', 'seaDays'],
        ['sfSecSituation', 'secSituation'], ['sfVacNotes', 'vacationNotes']
      ];
      mapStr.forEach(([id, key]) => {
        const v = getV(id);
        if (v !== null) prof[key] = v;
      });
      const gy = getV('sfGradeYears');
      if (gy !== null && gy !== '') prof.gradeYears = Number(gy) || 0;
      const isY = getV('sfIsValYears');
      if (isY !== null && isY !== '') prof.isValidityYears = Number(isY) || 3;
      const secRole = getV('sfSectionRole');
      if (secRole !== null) p.sectionRole = secRole;
      const ng = getV('sfNomeGuerra');
      if (ng) p.nomeGuerra = ng.toUpperCase();
      return p;
    }

    function atualizarCardsCalculadosFicha() {
      const p = lerCamposAtuaisFichaParaObjeto();
      if (!p) return;
      const box = document.getElementById('sfCareerCalcCards');
      if (!box) return;
      const prof = garantirPerfilSecaoMilitar(p);
      const pr = calcularStatusPromocaoMilitar(prof);
      const isSt = calcularStatusIsMilitar(prof);
      const emb = prof.embarkDate ? `${formatarDataBRCurta(prof.embarkDate)} (${calcularTempoEmbarque(prof.embarkDate)})` : 'Não informado';
      box.innerHTML = `
        <div class="sec122-calc-card" style="border-top:3px solid ${pr.severity === 'crit' ? '#ef4444' : (pr.severity === 'warn' ? '#f59e0b' : '#10b981')};">
          <span class="k">📈 Próxima Promoção Prevista</span>
          <span class="v">${escapeHtml(pr.nextDate ? formatarDataBRCurta(pr.nextDate) : '—')}</span>
          <span class="s"><span class="badge ${pr.badgeCls}">${escapeHtml(pr.shortLabel)}</span> ${escapeHtml(pr.subLabel)}</span>
        </div>
        <div class="sec122-calc-card" style="border-top:3px solid ${isSt.severity === 'crit' ? '#ef4444' : (isSt.severity === 'warn' ? '#f59e0b' : '#10b981')};">
          <span class="k">🩺 Renovação IS (4 meses antes)</span>
          <span class="v">${escapeHtml(isSt.renewStartDate ? formatarDataBRCurta(isSt.renewStartDate) : '—')}</span>
          <span class="s"><span class="badge ${isSt.badgeCls}">${escapeHtml(isSt.shortLabel)}</span> ${isSt.expiryDate ? `Vence ${formatarDataBRCurta(isSt.expiryDate)}` : 'Informe a última IS'}</span>
        </div>
        <div class="sec122-calc-card" style="border-top:3px solid #38bdf8;">
          <span class="k">⚓ Tempo de Embarque (CHM)</span>
          <span class="v">${escapeHtml(emb)}</span>
          <span class="s">${prof.seaDays ? `Dias de mar: ${escapeHtml(prof.seaDays)}` : 'Dias de mar: opcional'}</span>
        </div>`;
    }

    function renderizarModalFichaSecaoCH122() {
      const p = (adestData.people || []).find(x => x.id === secFichaModalPersonId);
      if (!p) return;
      const prof = garantirPerfilSecaoMilitar(p);
      const bday = calcularProximoAniversario(prof.birthDate);
      const titleEl = document.getElementById('secFichaModalTitle');
      const bodyEl = document.getElementById('secFichaModalBody');
      const footEl = document.getElementById('secFichaModalFoot');
      if (!bodyEl) return;

      if (titleEl) titleEl.textContent = `🗂️ Ficha Completa CH-12.2 — ${p.rank} ${p.nomeGuerra} (${p.circle})`;

      const absRows = (prof.absences || []).length ? prof.absences.map((a, idx) => `
        <tr>
          <td><span class="badge badge-info">${escapeHtml(a.type || 'Afastamento')}</span></td>
          <td class="mono">${escapeHtml(formatarDataBRCurta(a.startDate))} → ${escapeHtml(formatarDataBRCurta(a.endDate || a.startDate))}</td>
          <td class="mono">${diffDiasEntreISO(a.startDate, a.endDate || a.startDate)}d</td>
          <td>${escapeHtml(a.notes || '—')}</td>
          <td><button type="button" class="btn btn-xs btn-danger" onclick="removerAfastamentoFichaSecao(${idx})">🗑️</button></td>
        </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:12px;">Nenhum afastamento/férias registrado ainda.</td></tr>`;

      const courseRows = (prof.courses || []).length ? prof.courses.map((c, idx) => `
        <tr>
          <td><strong>${escapeHtml(c.name || '')}</strong></td>
          <td><span class="badge badge-muted">${escapeHtml(c.category || 'Geral')}</span></td>
          <td>${escapeHtml(c.institution || '—')}</td>
          <td class="mono">${escapeHtml(c.year || '—')}${c.hours ? ` • ${escapeHtml(c.hours)}h` : ''}</td>
          <td>${c.hasCert ? '<span class="badge badge-success">✅ Sim</span>' : '<span class="badge badge-muted">—</span>'}</td>
          <td><button type="button" class="btn btn-xs btn-danger" onclick="removerCursoFichaSecao(${idx})">🗑️</button></td>
        </tr>`).join('') : `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:12px;">Nenhum curso cadastrado ainda.</td></tr>`;

      const histRows = (prof.careerHistory || []).length ? prof.careerHistory.map((h, idx) => {
        const nextD = (h.promoDate && h.years) ? addMonthsISO(h.promoDate, Number(h.years) * 12) : '';
        return `<tr>
          <td style="text-align:center;"><input type="checkbox" class="att-row-chk" value="${x.id}" aria-label="Selecionar atendimento de ${escapeHtml(x.requester)}" /></td>
          <td><input class="inline-input" type="text" value="${escapeHtml(h.grad || '')}" onchange="editarLinhaHistCarreira(${idx},'grad',this.value)" /></td>
          <td><input class="inline-input" type="date" value="${escapeHtml(h.promoDate || '')}" onchange="editarLinhaHistCarreira(${idx},'promoDate',this.value)" /></td>
          <td><input class="inline-input mono" style="width:68px;" type="number" min="1" max="15" value="${escapeHtml(h.years || '')}" onchange="editarLinhaHistCarreira(${idx},'years',this.value)" /></td>
          <td class="mono">${escapeHtml(nextD ? formatarDataBRCurta(nextD) : '—')}</td>
          <td><input class="inline-input" type="text" value="${escapeHtml(h.reqCourses || '')}" onchange="editarLinhaHistCarreira(${idx},'reqCourses',this.value)" /></td>
          <td><input class="inline-input" type="text" value="${escapeHtml(h.obs || '')}" onchange="editarLinhaHistCarreira(${idx},'obs',this.value)" /></td>
          <td><button type="button" class="btn btn-xs btn-danger" onclick="removerLinhaHistCarreira(${idx})">🗑️</button></td>
        </tr>`;
      }).join('') : `<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:10px;">Nenhuma linha de histórico. Você pode adicionar acima ou importar sua planilha <b>.xlsx</b> de controle de carreira.</td></tr>`;

      const receivedBanner = prof.profileStatus === 'RECEBIDA'
        ? `<div style="background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.45);border-radius:8px;padding:7px 10px;font-size:0.75rem;color:#fde68a;">🔔 <b>Dados recebidos pelo link do celular</b> em ${prof.profileSubmittedAt ? new Date(prof.profileSubmittedAt).toLocaleString('pt-BR') : 'recentemente'}. Confira as abas abaixo e clique em <b>💾 Salvar Ficha</b> para confirmar.</div>` : '';

      const secMembers = obterPessoasOrdenadasAdest().filter(m => m.isSectionMember);
      const memberTabsHtml = secMembers.length > 1 ? `
        <div class="sec122-member-strip" aria-label="Alternar aba exclusiva de outro militar da Seção CH-12.2">
          <span style="font-size:0.69rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;margin-right:3px;">🏛️ Abas CH-12.2:</span>
          ${secMembers.map((m, i) => `<button type="button" class="sec122-member-pill ${m.id === p.id ? 'active' : ''}" onclick="trocarMilitarNaFichaSecao('${m.id}')">#${i + 1} ${escapeHtml(m.rank)} ${escapeHtml(m.nomeGuerra)}</button>`).join('')}
        </div>` : '';

      const personAlertsCount = coletarAlertasSecaoCH122().filter(a => a.personId === p.id && (a.severity === 'crit' || a.severity === 'warn')).length;

      bodyEl.innerHTML = `
        ${memberTabsHtml}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:var(--bg-subtle);border:1px solid var(--border);border-radius:9px;padding:9px 12px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
              ${htmlAvatarMilitar(p.photoDataUrl, p.nomeGuerra, true)}
              <label for="sfDirectPhotoInp" class="btn btn-xs" style="font-size:0.65rem;padding:2px 6px;cursor:pointer;display:inline-flex;align-items:center;">📷 Foto</label>
              <input id="sfDirectPhotoInp" type="file" accept="image/*" style="position:fixed;left:-9999px;opacity:0;width:1px;height:1px;" onchange="alterarFotoDiretoFichaSecao('${p.id}',this)" />
            </div>
            <div>
              <strong style="font-size:0.98rem;">${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}</strong>
              <div style="font-size:0.73rem;color:var(--text-muted);">${escapeHtml(p.circle)}${p.nomeCompleto ? ` • ${escapeHtml(p.nomeCompleto)}` : ''}</div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">
                <span class="badge badge-success">🏛️ Efetivo CH-12.2</span>
                ${bday ? `<span class="badge badge-info">🎂 Aniv. ${bday.ddmm}</span>` : ''}
                ${prof.bloodType ? `<span class="badge badge-danger">🩸 ${escapeHtml(prof.bloodType)}</span>` : ''}
                ${prof.favoriteTeam ? `<span class="badge badge-muted">⚽ ${escapeHtml(prof.favoriteTeam)}</span>` : ''}
                ${prof.instagram ? `<span class="badge badge-muted">📸 ${escapeHtml(prof.instagram)}</span>` : ''}
              </div>
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="enviarLembretePrazosWhatsapp('${p.id}')" title="Monta automaticamente todos os prazos pendentes (IS, Promoção, TAF) e abre o WhatsApp deste militar">📲 Lembrar Prazos${personAlertsCount ? ` (${personAlertsCount})` : ''}</button>
            <button type="button" class="btn btn-xs btn-info" onclick="gerarECopiarLinkFichaSecao('${p.id}')">🔗 Link Celular</button>
            <button type="button" class="btn btn-xs btn-success" onclick="enviarLinkFichaWhatsapp('${p.id}')">💬 Enviar Link WhatsApp</button>
            <button type="button" class="btn btn-xs" onclick="baixarFormularioFichaHtml('${p.id}')">📎 Anexo HTML</button>
            <button type="button" class="btn btn-xs" onclick="abrirImportadorFichaSecao('${p.id}')">📥 Importar .json/.xlsx</button>
            <button type="button" class="btn btn-xs btn-primary" onclick="imprimirFichaIndividualSecaoA4('${p.id}')">🖨️ Imprimir A4</button>
          </div>
        </div>
        ${receivedBanner}
        <div class="sec122-ficha-tabs">
          <button type="button" class="sec122-ficha-tab ${secFichaActiveTab === 'busca' ? 'active' : ''}" onclick="trocarAbaFichaSecao('busca')">📇 Controle de Busca &amp; Pessoal</button>
          <button type="button" class="sec122-ficha-tab ${secFichaActiveTab === 'carreira' ? 'active' : ''}" onclick="trocarAbaFichaSecao('carreira')">📈 Carreira, Promoção &amp; IS</button>
          <button type="button" class="sec122-ficha-tab ${secFichaActiveTab === 'afastamentos' ? 'active' : ''}" onclick="trocarAbaFichaSecao('afastamentos')">📅 Férias, Licenças &amp; Afastamentos (${(prof.absences || []).length})</button>
          <button type="button" class="sec122-ficha-tab ${secFichaActiveTab === 'cursos' ? 'active' : ''}" onclick="trocarAbaFichaSecao('cursos')">🎓 Cursos &amp; Qualificações (${(prof.courses || []).length})</button>
        </div>

        <!-- PANE 1: CONTROLE DE BUSCA & PESSOAL -->
        <div class="sec122-ficha-pane ${secFichaActiveTab === 'busca' ? 'active' : ''}">
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;">
            <div class="field"><label for="sfNomeGuerra">Nome de Guerra</label><input id="sfNomeGuerra" data-uppercase="1" type="text" value="${escapeHtml(p.nomeGuerra || '')}" /></div>
            <div class="field"><label for="sfSectionRole">Função na Seção CH-12.2</label><input id="sfSectionRole" type="text" value="${escapeHtml(p.sectionRole || '')}" placeholder="Ex.: Encarregado, Supervisor..." /></div>
            <div class="field"><label for="sfBirthDate">🎂 Data de Nascimento</label><input id="sfBirthDate" type="date" value="${escapeHtml(prof.birthDate || '')}" /></div>
            <div class="field"><label for="sfEmbarkDate">⚓ Data de Embarque (CHM)</label><input id="sfEmbarkDate" type="date" value="${escapeHtml(prof.embarkDate || '')}" /></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
            <div class="field"><label for="sfPhone">📞 Telefone / WhatsApp (usado p/ links e lembretes)</label><input id="sfPhone" data-mask="phone-br" type="tel" value="${escapeHtml(prof.phone || '')}" placeholder="(21)98711-5622" /></div>
            <div class="field"><label for="sfEmailZimbra">✉️ E-mail Zimbra (MB)</label><input id="sfEmailZimbra" type="email" value="${escapeHtml(prof.emailZimbra || '')}" placeholder="nome@marinha.mil.br" /></div>
            <div class="field"><label for="sfEmailPessoal">📧 E-mail Pessoal</label><input id="sfEmailPessoal" type="email" value="${escapeHtml(prof.emailPessoal || '')}" placeholder="nome@gmail.com" /></div>
          </div>
          <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;">
            <div class="field"><label for="sfAddress">🏠 Endereço Completo (Controle de Busca — Rua, Nº, Comp., Bairro, Cidade/UF, CEP)</label><input id="sfAddress" type="text" value="${escapeHtml(prof.address || '')}" placeholder="Rua..., nº..., Bairro..., Niterói/RJ, CEP..." /></div>
            <div class="field"><label for="sfAddressRef">📍 Ponto de Referência</label><input id="sfAddressRef" type="text" value="${escapeHtml(prof.addressRef || '')}" placeholder="Próximo a..." /></div>
          </div>
          <div style="display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:8px;">
            <div class="field"><label for="sfEmergName">🆘 Contato de Emergência (Nome)</label><input id="sfEmergName" data-uppercase="1" type="text" value="${escapeHtml(prof.emergencyName || '')}" placeholder="NOME DO FAMILIAR/CONTATO" /></div>
            <div class="field"><label for="sfEmergRel">Parentesco / Vínculo</label><input id="sfEmergRel" type="text" value="${escapeHtml(prof.emergencyRelation || '')}" placeholder="Esposa, Mãe, Pai..." /></div>
            <div class="field"><label for="sfEmergPhone">Telefone de Emergência</label><input id="sfEmergPhone" data-mask="phone-br" type="tel" value="${escapeHtml(prof.emergencyPhone || '')}" placeholder="(21)98711-5622" /></div>
          </div>
          <div style="display:grid;grid-template-columns:110px 1fr 1fr 1fr 1fr;gap:8px;">
            <div class="field">
              <label for="sfBlood">🩸 Tipo Sang.</label>
              <select id="sfBlood">
                <option value="">—</option>
                ${['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b => `<option value="${b}" ${prof.bloodType === b ? 'selected' : ''}>${b}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="sfMarital">Estado Civil</label>
              <select id="sfMarital">
                <option value="">—</option>
                ${['Solteiro(a)','Casado(a)','União Estável','Divorciado(a)','Viúvo(a)'].map(m => `<option value="${m}" ${prof.maritalStatus === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </div>
            <div class="field"><label for="sfReligion">Religião (opcional)</label><input id="sfReligion" type="text" value="${escapeHtml(prof.religion || '')}" placeholder="Opcional" /></div>
            <div class="field"><label for="sfTeam">⚽ Time do Coração</label><input id="sfTeam" type="text" value="${escapeHtml(prof.favoriteTeam || '')}" placeholder="Ex.: Flamengo, Vasco..." /></div>
            <div class="field"><label for="sfInsta">📸 Instagram (opcional)</label><input id="sfInsta" type="text" value="${escapeHtml(prof.instagram || '')}" placeholder="@perfil" /></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="field"><label for="sfAllergies">💊 Alergias / Medicação Contínua (opcional)</label><input id="sfAllergies" type="text" value="${escapeHtml(prof.allergies || '')}" placeholder="Nenhuma ou especificar..." /></div>
            <div class="field"><label for="sfTransport">🚗 Transporte / Acesso (opcional)</label><input id="sfTransport" type="text" value="${escapeHtml(prof.transport || '')}" placeholder="Carro próprio, ônibus, barca..." /></div>
          </div>
        </div>

        <!-- PANE 2: CARREIRA, PROMOÇÃO & INSPEÇÃO DE SAÚDE -->
        <div class="sec122-ficha-pane ${secFichaActiveTab === 'carreira' ? 'active' : ''}">
          <div id="sfCareerCalcCards" class="sec122-calc-grid"></div>
          <div style="display:grid;grid-template-columns:1.2fr 1fr 130px 1fr 110px 1fr;gap:8px;">
            <div class="field"><label for="sfGradLabel">Posto / Graduação Atual</label><input id="sfGradLabel" type="text" value="${escapeHtml(prof.currentGradLabel || p.rank || '')}" placeholder="Ex.: 1º Sargento / CT" oninput="atualizarCardsCalculadosFicha()" /></div>
            <div class="field"><label for="sfLastPromo">Data da Última Promoção</label><input id="sfLastPromo" type="date" value="${escapeHtml(prof.lastPromoDate || '')}" onchange="atualizarCardsCalculadosFicha()" /></div>
            <div class="field"><label for="sfGradeYears">Interstício (anos)</label><input id="sfGradeYears" class="mono" type="number" min="1" max="15" value="${escapeHtml(prof.gradeYears || 5)}" oninput="atualizarCardsCalculadosFicha()" /></div>
            <div class="field"><label for="sfLastIs">🩺 Última Inspeção (IS)</label><input id="sfLastIs" type="date" value="${escapeHtml(prof.lastIsDate || '')}" onchange="atualizarCardsCalculadosFicha()" /></div>
            <div class="field"><label for="sfIsValYears">Valid. IS (anos)</label><input id="sfIsValYears" class="mono" type="number" min="1" max="5" value="${escapeHtml(prof.isValidityYears || 3)}" oninput="atualizarCardsCalculadosFicha()" /></div>
            <div class="field"><label for="sfIsExpiryOverride">Venc. IS Manual (opc.)</label><input id="sfIsExpiryOverride" type="date" value="${escapeHtml(prof.isExpiryOverride || '')}" onchange="atualizarCardsCalculadosFicha()" title="Preencha só se o vencimento da IS for diferente de Última IS + Validade" /></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1.6fr;gap:8px;">
            <div class="field"><label for="sfLastTaf">🏃 Último TAF</label><input id="sfLastTaf" type="date" value="${escapeHtml(prof.lastTafDate || '')}" /></div>
            <div class="field"><label for="sfTafNext">Próximo TAF / Prazo</label><input id="sfTafNext" type="date" value="${escapeHtml(prof.tafNextDate || '')}" /></div>
            <div class="field"><label for="sfSeaDays">⚓ Dias de Mar (opc.)</label><input id="sfSeaDays" type="text" value="${escapeHtml(prof.seaDays || '')}" placeholder="Ex.: 420 / 730 dias" oninput="atualizarCardsCalculadosFicha()" /></div>
            <div class="field"><label for="sfReqCourses">📚 Cursos Necessários p/ Promoção</label><input id="sfReqCourses" type="text" value="${escapeHtml(prof.requiredCourses || '')}" placeholder="Ex.: C-ApA, C-ESP, C-A-SO..." /></div>
          </div>
          <div class="field"><label for="sfCareerObs">Observações de Carreira</label><input id="sfCareerObs" type="text" value="${escapeHtml(prof.careerObs || '')}" placeholder="Ex.: Apto por merecimento, pendências de embarque..." /></div>
          <div style="border-top:1px solid var(--border);padding-top:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
              <strong style="font-size:0.78rem;">📊 Histórico de Promoções / Graduações (Padrão Planilha de Carreira MB)</strong>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button type="button" class="btn btn-xs btn-success" onclick="adicionarLinhaHistCarreira()">➕ Adicionar Graduação</button>
                <button type="button" class="btn btn-xs btn-info" onclick="abrirImportadorFichaSecao('${p.id}')">📥 Importar Planilha .XLSX</button>
              </div>
            </div>
            <div style="border:1px solid var(--border);border-radius:7px;overflow:auto;">
              <table class="data-table">
                <thead><tr><th>Posto/Grad</th><th>Data Promoção</th><th>Anos</th><th>Próx. Prev.</th><th>Cursos Necessários</th><th>Obs.</th><th></th></tr></thead>
                <tbody>${histRows}</tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- PANE 3: FÉRIAS, LICENÇAS & AFASTAMENTOS -->
        <div class="sec122-ficha-pane ${secFichaActiveTab === 'afastamentos' ? 'active' : ''}">
          <div style="display:grid;grid-template-columns:240px 1fr;gap:8px;">
            <div class="field">
              <label for="sfSecSituation">Situação Atual na Seção</label>
              <select id="sfSecSituation">
                ${Object.entries(SEC122_SITUACAO_META).map(([k, v]) => `<option value="${k}" ${prof.secSituation === k ? 'selected' : ''}>${v.label}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="sfVacNotes">🏖️ Controle de Férias (Período aquisitivo, saldo de dias, previsão)</label>
              <input id="sfVacNotes" type="text" value="${escapeHtml(prof.vacationNotes || '')}" placeholder="Ex.: Período 2025/2026 — 15 dias restantes (previsto Jul/2027)" />
            </div>
          </div>
          <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
            <strong style="font-size:0.76rem;display:block;margin-bottom:6px;">➕ Lançar Férias, Licença ou Afastamento</strong>
            <div style="display:grid;grid-template-columns:1.2fr 135px 135px 1.4fr auto;gap:6px;align-items:end;">
              <div class="field"><label>Tipo</label><select id="sfNewAbsType">${SEC122_AFASTAMENTO_TIPOS.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}</select></div>
              <div class="field"><label>Início *</label><input id="sfNewAbsStart" type="date" /></div>
              <div class="field"><label>Término *</label><input id="sfNewAbsEnd" type="date" /></div>
              <div class="field"><label>Portaria / Observação</label><input id="sfNewAbsNotes" type="text" placeholder="Ex.: 1º período, atestado, OS..." /></div>
              <button type="button" class="btn btn-xs btn-success" style="font-weight:800;height:32px;" onclick="adicionarAfastamentoFichaSecao()">➕ Lançar</button>
            </div>
          </div>
          <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
            <table class="data-table">
              <thead><tr><th>Tipo</th><th>Período</th><th>Dias</th><th>Observação / Documento</th><th></th></tr></thead>
              <tbody>${absRows}</tbody>
            </table>
          </div>
        </div>

        <!-- PANE 4: CURSOS & QUALIFICAÇÕES -->
        <div class="sec122-ficha-pane ${secFichaActiveTab === 'cursos' ? 'active' : ''}">
          <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
            <strong style="font-size:0.76rem;display:block;margin-bottom:6px;">➕ Adicionar Curso / Qualificação Realizada</strong>
            <div style="display:grid;grid-template-columns:1.5fr 1.1fr 1fr 78px 72px auto;gap:6px;align-items:end;">
              <div class="field"><label>Nome do Curso / Sigla *</label><input id="sfNewCourseName" type="text" placeholder="Ex.: C-ESP-HN, Meteorologia Sinótica..." /></div>
              <div class="field"><label>Categoria</label><select id="sfNewCourseCat">${SEC122_CURSO_CATS.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</select></div>
              <div class="field"><label>OM / Instituição</label><input id="sfNewCourseInst" type="text" placeholder="CHM, CIAA, UFRJ..." /></div>
              <div class="field"><label>Ano</label><input id="sfNewCourseYear" class="mono" type="text" placeholder="2025" /></div>
              <div class="field"><label>CH (h)</label><input id="sfNewCourseHours" class="mono" type="text" placeholder="40" /></div>
              <button type="button" class="btn btn-xs btn-success" style="font-weight:800;height:32px;" onclick="adicionarCursoFichaSecao()">➕ Incluir</button>
            </div>
          </div>
          <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
            <table class="data-table">
              <thead><tr><th>Curso / Qualificação</th><th>Categoria</th><th>OM / Instituição</th><th>Ano / CH</th><th>Cert.</th><th></th></tr></thead>
              <tbody>${courseRows}</tbody>
            </table>
          </div>
        </div>`;

      if (footEl) {
        footEl.innerHTML = `
          <button class="btn" onclick="fecharModal('secFichaBackdrop')">Fechar</button>
          <button class="btn btn-primary" style="font-weight:800;" onclick="salvarFichaSecaoCH122()">💾 Salvar Ficha da Seção CH-12.2</button>`;
      }
      if (typeof preencherSelectPostoProfV46 === 'function') {
        preencherSelectPostoProfV46('sfPostoV48', 'sfProfV48', p.rank || '');
      }
      if (secFichaActiveTab === 'carreira') atualizarCardsCalculadosFicha();
    }

    function adicionarAfastamentoFichaSecao() {
      const p = lerCamposAtuaisFichaParaObjeto();
      if (!p) return;
      const type = document.getElementById('sfNewAbsType')?.value || 'Férias';
      const startDate = document.getElementById('sfNewAbsStart')?.value || '';
      const endDate = document.getElementById('sfNewAbsEnd')?.value || startDate;
      const notes = (document.getElementById('sfNewAbsNotes')?.value || '').trim().toUpperCase();
      if (!startDate) { mostrarToast('⚠️ Informe a data de início.'); return; }
      p.secProfile.absences.unshift({ id: 'abs_' + Date.now(), type, startDate, endDate: endDate || startDate, notes });
      renderizarModalFichaSecaoCH122();
    }

    function removerAfastamentoFichaSecao(idx) {
      const p = lerCamposAtuaisFichaParaObjeto();
      if (!p) return;
      p.secProfile.absences.splice(idx, 1);
      renderizarModalFichaSecaoCH122();
    }

    function adicionarCursoFichaSecao() {
      const p = lerCamposAtuaisFichaParaObjeto();
      if (!p) return;
      const name = (document.getElementById('sfNewCourseName')?.value || '').trim().toUpperCase();
      if (!name) { mostrarToast('⚠️ Informe o nome do curso.'); return; }
      const category = document.getElementById('sfNewCourseCat')?.value || 'Carreira / MB';
      const institution = (document.getElementById('sfNewCourseInst')?.value || '').trim().toUpperCase();
      const year = (document.getElementById('sfNewCourseYear')?.value || '').trim();
      const hours = (document.getElementById('sfNewCourseHours')?.value || '').trim();
      p.secProfile.courses.unshift({ id: 'crs_' + Date.now(), name, category, institution, year, hours, hasCert: true });
      renderizarModalFichaSecaoCH122();
    }

    function removerCursoFichaSecao(idx) {
      const p = lerCamposAtuaisFichaParaObjeto();
      if (!p) return;
      p.secProfile.courses.splice(idx, 1);
      renderizarModalFichaSecaoCH122();
    }

    function adicionarLinhaHistCarreira() {
      const p = lerCamposAtuaisFichaParaObjeto();
      if (!p) return;
      p.secProfile.careerHistory.push({ grad: '', promoDate: '', years: 5, reqCourses: '', obs: '' });
      renderizarModalFichaSecaoCH122();
    }

    function editarLinhaHistCarreira(idx, field, val) {
      const p = (adestData.people || []).find(x => x.id === secFichaModalPersonId);
      if (!p || !p.secProfile?.careerHistory?.[idx]) return;
      p.secProfile.careerHistory[idx][field] = field === 'years' ? (Number(val) || 0) : (field === 'promoDate' ? String(val || '').trim() : String(val || '').trim().toUpperCase());
      renderizarModalFichaSecaoCH122();
    }

    function removerLinhaHistCarreira(idx) {
      const p = lerCamposAtuaisFichaParaObjeto();
      if (!p) return;
      p.secProfile.careerHistory.splice(idx, 1);
      renderizarModalFichaSecaoCH122();
    }

    async function salvarFichaSecaoCH122() {
      const p = lerCamposAtuaisFichaParaObjeto();
      if (!p) return;
      const nowIso = new Date().toISOString();
      p.secProfile.profileUpdatedAt = nowIso;
      if (p.secProfile.profileStatus === 'RECEBIDA') p.secProfile.profileStatus = 'CONFERIDA';
      p.updatedAt = nowIso;
      const sitTodayEl = document.getElementById('sfSitrepHojeV48');
      const todayIso = formatDateISO(new Date());
      if (sitTodayEl && sitTodayEl.value && typeof adestData !== 'undefined') {
        if (!adestData.sitrepDays) adestData.sitrepDays = {};
        if (!adestData.sitrepDays[todayIso]) adestData.sitrepDays[todayIso] = { entries: {}, sentAt: '' };
        if (!adestData.sitrepDays[todayIso].entries) adestData.sitrepDays[todayIso].entries = {};
        const curSt = adestData.sitrepDays[todayIso].entries[p.id];
        if (!curSt || curSt.status !== sitTodayEl.value) {
          adestData.sitrepDays[todayIso].entries[p.id] = {
            status: sitTodayEl.value,
            detail: curSt?.detail || '',
            returnDate: curSt?.returnDate || '',
            source: 'ficha_secao',
            updatedAt: nowIso
          };
          if (typeof publicarDiaSitrepNuvem === 'function') publicarDiaSitrepNuvem(todayIso).catch(() => {});
        }
      }
      await salvarAdestNuvem();
      if (p.secProfile.profileToken) {
        await publicarEspelhoFichaSecao(p);
      }
      if (typeof propagarAlteracoesMilitarSistemaV48 === 'function') {
        propagarAlteracoesMilitarSistemaV48(p.id);
      }
      fecharModal('secFichaBackdrop');
      renderizarPainelAdestramento();
      mostrarToast(`✅ Ficha completa de ${p.rank} ${p.nomeGuerra} salva e propagada no sistema!`);
    }

    // --- 24.2 LINK INDIVIDUAL MOBILE-FIRST DA FICHA DA SEÇÃO (/ficha/?ficha=TOKEN) ---
    function obterBaseUrlSistemaSMM() {
      if (typeof obterBasePublicaLinksSMMV53 === 'function') {
        return obterBasePublicaLinksSMMV53();
      }
      try {
        if (typeof window !== 'undefined' && window.location && String(window.location.protocol || '').startsWith('http')) {
          let p = String(window.location.pathname || '/');
          p = p.replace(/\/index\.html$/i, '/');
          p = p.replace(/\/(?:sitrep|cadastro|ficha|capacitacao|checklist|pesquisa)(?:\/index\.html)?\/?$/i, '/');
          if (!p.endsWith('/')) {
            p = p.replace(/\/[^/]*$/, '/') || '/';
          }
          return `${window.location.origin}${p}`;
        }
      } catch (e) {}
      return 'https://1hngualberto.github.io/CheckList-SMM/';
    }
    window.obterBaseUrlSistemaSMM = obterBaseUrlSistemaSMM;

    function obterUrlSistemaPrincipal() {
      return obterBaseUrlSistemaSMM();
    }
    window.obterUrlSistemaPrincipal = obterUrlSistemaPrincipal;

    function obterUrlChecklistTelaCheia() {
      return `${obterBaseUrlSistemaSMM()}checklist/`;
    }
    window.obterUrlChecklistTelaCheia = obterUrlChecklistTelaCheia;

    function obterUrlPublicaFichaSecao(token) {
      const enc = encodeURIComponent(String(token || ''));
      return `${obterBaseUrlSistemaSMM()}ficha/?ficha=${enc}`;
    }
    window.obterUrlPublicaFichaSecao = obterUrlPublicaFichaSecao;

    function montarEspelhoSeguroFichaSecao(p) {
      const prof = garantirPerfilSecaoMilitar(p);
      return {
        token: prof.profileToken,
        personId: p.id,
        rank: p.rank,
        nomeGuerra: p.nomeGuerra,
        circle: p.circle,
        sectionRole: p.sectionRole || '',
        photoDataUrl: p.photoDataUrl || '',
        profileStatus: prof.profileStatus || 'AGUARDANDO_PREENCHIMENTO',
        profileSubmittedAt: prof.profileSubmittedAt || '',
        profile: {
          birthDate: prof.birthDate || '',
          embarkDate: prof.embarkDate || '',
          phone: prof.phone || '',
          emailPessoal: prof.emailPessoal || '',
          emailZimbra: prof.emailZimbra || '',
          address: prof.address || '',
          addressRef: prof.addressRef || '',
          emergencyName: prof.emergencyName || '',
          emergencyRelation: prof.emergencyRelation || '',
          emergencyPhone: prof.emergencyPhone || '',
          bloodType: prof.bloodType || '',
          maritalStatus: prof.maritalStatus || '',
          religion: prof.religion || '',
          favoriteTeam: prof.favoriteTeam || '',
          instagram: prof.instagram || '',
          allergies: prof.allergies || '',
          transport: prof.transport || '',
          currentGradLabel: prof.currentGradLabel || p.rank || '',
          lastPromoDate: prof.lastPromoDate || '',
          gradeYears: prof.gradeYears || (p.circle === 'Oficial' ? 4 : 5),
          requiredCourses: prof.requiredCourses || '',
          careerObs: prof.careerObs || '',
          lastIsDate: prof.lastIsDate || '',
          isValidityYears: prof.isValidityYears || 3,
          isExpiryOverride: prof.isExpiryOverride || '',
          lastTafDate: prof.lastTafDate || '',
          tafNextDate: prof.tafNextDate || '',
          seaDays: prof.seaDays || '',
          careerHistory: Array.isArray(prof.careerHistory) ? prof.careerHistory : [],
          vacationNotes: prof.vacationNotes || '',
          absences: Array.isArray(prof.absences) ? prof.absences : [],
          courses: Array.isArray(prof.courses) ? prof.courses : []
        },
        updatedAt: prof.profileUpdatedAt || new Date().toISOString()
      };
    }

    async function publicarEspelhoFichaSecao(p) {
      const prof = garantirPerfilSecaoMilitar(p);
      if (!prof.profileToken || !cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return false;
      const mirror = montarEspelhoSeguroFichaSecao(p);
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          }),
          body: JSON.stringify({
            room_id: SEC_FICHA_PREFIX + prof.profileToken,
            state_json: mirror,
            cnpa_json: {},
            history_json: {},
            updated_by: `sec122_ficha|${prof.profileToken}`,
            updated_at: mirror.updatedAt
          })
        });
        return r.ok;
      } catch (e) {
        return false;
      }
    }

    async function garantirLinkFichaSecao(personId) {
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!p || !p.isSectionMember) return null;
      const prof = garantirPerfilSecaoMilitar(p);
      if (!prof.profileToken) {
        prof.profileToken = gerarTokenComNomeMilitar(p.rank, p.nomeGuerra);
        prof.profileStatus = 'AGUARDANDO_PREENCHIMENTO';
        prof.profileUpdatedAt = new Date().toISOString();
        await salvarAdestNuvem();
      }
      await publicarEspelhoFichaSecao(p);
      renderizarPainelAdestramento();
      return { person: p, url: obterUrlPublicaFichaSecao(prof.profileToken), token: prof.profileToken };
    }

    async function gerarECopiarLinkFichaSecao(personId) {
      const res = await garantirLinkFichaSecao(personId);
      if (!res) return;
      const lbl = `Ficha Individual CH-12.2 — ${res.person.rank} ${res.person.nomeGuerra}`;
      const msgOk = `🔗 Link mascarado da Ficha CH-12.2 de ${res.person.rank} ${res.person.nomeGuerra} copiado!`;
      if (typeof copiarLinkMascaradoHtmlV53 === 'function') {
        await copiarLinkMascaradoHtmlV53(res.url, lbl, msgOk);
      } else {
        copiarTexto(res.url, msgOk);
      }
    }

    async function enviarLinkFichaWhatsapp(personId) {
      const res = await garantirLinkFichaSecao(personId);
      if (!res) return;
      const p = res.person;
      const msg = `Olá, ${p.rank} ${p.nomeGuerra}!\n\nSegue o seu *link exclusivo da Ficha Individual da Seção CH-12.2* (Controle de Busca, Aniversário, Embarque, Carreira/Promoção, Inspeção de Saúde, Férias e Cursos) para preencher pelo celular:\n\n${res.url}\n\nAssim que tocar em *Enviar Ficha para a Seção CH-12.2*, o sistema atualiza automaticamente o seu cadastro.`;
      abrirWhatsappPorPessoa(p.id, msg);
    }

    async function mesclarEspelhosFichasSecao() {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return { changed: 0, submittedNames: [] };
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=like.${encodeURIComponent(SEC_FICHA_PREFIX + '%')}&select=room_id,state_json,updated_at`, {
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
        });
        if (!r.ok) return { changed: 0, submittedNames: [] };
        const rows = await r.json();
        let changed = 0;
        const submittedNames = [];
        (rows || []).forEach(row => {
          const remote = row?.state_json;
          if (!remote || !remote.token || remote.profileStatus === 'REVOGADA') return;
          const p = (adestData.people || []).find(x => (x.secProfile?.profileToken === remote.token || x.id === remote.personId));
          if (!p) return;
          if (Array.isArray(remote.rhRequests) && remote.rhRequests.length) {
            if (!Array.isArray(adestData.pendingApprovals)) adestData.pendingApprovals = [];
            const existIds = new Set(adestData.pendingApprovals.map(q => q.id));
            remote.rhRequests.forEach(req => {
              if (req && req.id && !existIds.has(req.id)) {
                adestData.pendingApprovals.unshift(req);
                existIds.add(req.id);
                changed++;
              }
            });
          }
          const prof = garantirPerfilSecaoMilitar(p);
          const rTime = String(remote.updatedAt || row.updated_at || '');
          const lTime = String(prof.profileUpdatedAt || '');
          if (rTime && lTime && rTime <= lTime) return;
          const prevStatus = prof.profileStatus;
          if (remote.profile && typeof remote.profile === 'object') {
            Object.assign(prof, remote.profile);
          }
          if (remote.circle === 'Oficial' || remote.circle === 'Praça') {
            p.circle = remote.circle;
            prof.circle = remote.circle;
          } else if (remote.profile?.circle === 'Oficial' || remote.profile?.circle === 'Praça') {
            p.circle = remote.profile.circle;
          }
          if (remote.photoDataUrl && remote.photoDataUrl.startsWith('data:image/')) {
            p.photoDataUrl = remote.photoDataUrl;
          }
          prof.profileToken = remote.token;
          prof.profileStatus = remote.profileStatus || 'RECEBIDA';
          prof.profileSubmittedAt = remote.profileSubmittedAt || rTime;
          prof.profileUpdatedAt = rTime || new Date().toISOString();
          p.updatedAt = prof.profileUpdatedAt;
          changed++;
          if (prevStatus !== 'RECEBIDA' && prof.profileStatus === 'RECEBIDA') {
            submittedNames.push(`${p.rank} ${p.nomeGuerra}`.trim());
          }
        });
        if (changed > 0) await salvarAdestNuvem();
        if (typeof renderizarBannerAprovacoesSupervisorV46 === 'function') renderizarBannerAprovacoesSupervisorV46();
        return { changed, submittedNames };
      } catch (e) {
        return { changed: 0, submittedNames: [] };
      }
    }

    async function iniciarModoFichaPublica(token) {
      cloudSyncCfg = carregarConfigCloudSync();
      document.title = 'Ficha Individual — Seção CH-12.2 (CHM)';
      ['smmIntroOverlay', 'pinLockOverlay', 'pinLockBackdrop', 'btnSectionLogin'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });
      document.querySelectorAll('header.topbar, .views-host').forEach(el => { el.style.display = 'none'; });
      const host = document.getElementById('adestPublicHost');
      if (!host) return;
      host.classList.add('active');
      host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:34px 18px;">⏳ Carregando sua Ficha Individual da Seção CH-12.2...</div></div>`;
      try {
        const roomId = SEC_FICHA_PREFIX + token;
        let data = null;
        const rpc = await chamarRpcSupabase('smm_get_public_sheet', { p_room_id: roomId });
        if (rpc.ok && rpc.data && typeof rpc.data === 'object') {
          data = rpc.data;
        } else {
          const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(roomId)}&select=state_json,updated_at`, {
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
          });
          const rows = r.ok ? await r.json() : [];
          data = rows?.[0]?.state_json;
        }
        if (!data || !data.token || data.profileStatus === 'REVOGADA') {
          host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:30px 18px;">
            <div style="font-size:2rem;margin-bottom:8px;">🔒</div>
            <h2 style="margin:0 0 8px;font-size:1.15rem;">Link não encontrado ou revogado</h2>
            <p style="margin:0;color:#94a3b8;font-size:0.9rem;">Solicite um novo link exclusivo da Ficha Individual ao Supervisor da Seção CH-12.2.</p>
          </div></div>`;
          return;
        }
        if (!data.profile || typeof data.profile !== 'object') data.profile = criarPerfilSecaoPadrao(data);
        data.profile.courses = Array.isArray(data.profile.courses) ? data.profile.courses : [];
        data.profile.absences = Array.isArray(data.profile.absences) ? data.profile.absences : [];
        data.profile.careerHistory = Array.isArray(data.profile.careerHistory) ? data.profile.careerHistory : [];
        secFichaPublicState = data;
        document.title = `Ficha Individual — ${[data.rank, data.nomeGuerra].filter(Boolean).join(' ') || 'Militar'} | CH-12.2`;
        renderizarFichaPublicaMobile();
      } catch (e) {
        host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:30px 18px;">
          <h2 style="margin:0 0 8px;">Sem conexão no momento</h2>
          <p style="color:#94a3b8;font-size:0.9rem;">Verifique sua internet e recarregue esta página.</p>
        </div></div>`;
      }
    }

    function renderizarFichaPublicaMobile(saveLabel = '☁️ Pronto') {
      const host = document.getElementById('adestPublicHost');
      const st = secFichaPublicState;
      if (!host || !st) return;
      const pr = st.profile || {};
      if (!Array.isArray(pr.courses)) pr.courses = [];
      if (!Array.isArray(pr.absences)) pr.absences = [];
      if (!Array.isArray(pr.vacationPlans)) pr.vacationPlans = [];
      if (!Array.isArray(pr.attachments)) pr.attachments = [];
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" alt="Brasão CH-12.2" style="width:52px;height:52px;border-radius:50%;object-fit:cover;border:2px solid #10b981;flex-shrink:0;" />` : '';
      const isCalc = calcularStatusIsMilitar(pr);
      const prCalc = calcularStatusPromocaoMilitar(pr);
      const zimbraUser = extrairUserZimbra(pr.emailZimbra || '');
      const escudoHtml = pr.favoriteTeam ? renderEscudoTimeSvg(pr.favoriteTeam, 24) : '';
      const instaHtml = pr.instagram ? renderInstagramChipHtml(pr.instagram) : '';

      const personalAlerts = typeof obterAlertasPessoaisMilitarV46 === 'function'
        ? obterAlertasPessoaisMilitarV46({ ...st, secProfile: pr })
        : [];
      const alertsBannerHtml = personalAlerts.length
        ? `<div class="adest-pub-card" style="border-color:#f59e0b;background:rgba(245,158,11,0.14);"><strong style="color:#fbbf24;">⚠️ Avisos &amp; Fainas Pessoais:</strong><div style="display:flex;flex-direction:column;gap:4px;margin-top:4px;font-size:0.82rem;color:#fef3c7;">${personalAlerts.map(a => `<span>${escapeHtml(a.text)}</span>`).join('')}</div></div>`
        : '';
      const statusBanner = alertsBannerHtml +
        (st.profileStatus === 'RECEBIDA'
        ? `<div class="adest-pub-card" style="border-color:#10b981;background:rgba(16,185,129,0.16);"><strong style="color:#34d399;">✅ Ficha enviada para a Seção CH-12.2!</strong><div style="font-size:0.84rem;color:#d1fae5;margin-top:3px;">Se precisar corrigir ou atualizar algum dado (endereço, curso, férias, anexos ou inspeção), basta editar abaixo e tocar novamente em Enviar. Caso altere algo, uma pendência será enviada para validação do Supervisor.</div></div>`
        : '');

      const crsHtml = pr.courses.length ? pr.courses.map((c, i) => `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:rgba(15,23,42,0.7);border:1px solid rgba(148,163,184,0.22);border-radius:8px;padding:8px 10px;">
          <div style="font-size:0.85rem;"><b>${escapeHtml(c.name)}</b><div style="font-size:0.74rem;color:#94a3b8;">${escapeHtml(c.category || '')}${c.institution ? ` • ${escapeHtml(c.institution)}` : ''}${c.year ? ` • ${escapeHtml(c.year)}` : ''}</div></div>
          <button type="button" class="adest-pub-btn" style="background:#7f1d1d;color:#fecaca;padding:5px 9px;font-size:0.75rem;" onclick="removerCursoFichaPublica(${i})">✖</button>
        </div>`).join('') : `<div style="font-size:0.82rem;color:#94a3b8;">Nenhum curso adicionado ainda.</div>`;

      const vacPlansHtml = pr.vacationPlans.length ? pr.vacationPlans.map((vp, vi) => `
        <div style="background:rgba(15,23,42,0.7);border:1px solid rgba(16,185,129,0.32);border-radius:8px;padding:9px;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:0.82rem;color:#34d399;">🏖️ Plano ${escapeHtml(vp.year)} (${escapeHtml(vp.mode)})</strong>
            <button type="button" class="adest-pub-btn" style="background:#7f1d1d;color:#fecaca;padding:4px 8px;font-size:0.72rem;" onclick="removerPlanoFeriasFichaPublica(${vi})">✖</button>
          </div>
          ${(vp.stages || []).map((stg, si) => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <div><label style="font-size:0.68rem;color:#94a3b8;display:block;">${si + 1}ª Etapa (${stg.days}d) — Início</label><input class="adest-pub-input" type="date" value="${escapeHtml(stg.startDate || '')}" onchange="atualizarEtapaFeriasFichaPublica(${vi},${si},'startDate',this.value)" /></div>
            <div><label style="font-size:0.68rem;color:#94a3b8;display:block;">Término (calc.)</label><input class="adest-pub-input" type="date" value="${escapeHtml(stg.endDate || '')}" onchange="atualizarEtapaFeriasFichaPublica(${vi},${si},'endDate',this.value)" /></div>
          </div>`).join('')}
        </div>`).join('') : `<div style="font-size:0.78rem;color:#94a3b8;">Nenhum plano anual de férias por etapas lançado.</div>`;

      const absHtml = pr.absences.length ? pr.absences.map((a, i) => `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:rgba(15,23,42,0.7);border:1px solid rgba(148,163,184,0.22);border-radius:8px;padding:8px 10px;">
          <div style="font-size:0.85rem;"><b>${escapeHtml(a.type)}</b> — ${escapeHtml(formatarDataBRCurta(a.startDate))} a ${escapeHtml(formatarDataBRCurta(a.endDate || a.startDate))}${a.notes ? `<div style="font-size:0.74rem;color:#94a3b8;">${escapeHtml(a.notes)}</div>` : ''}</div>
          <button type="button" class="adest-pub-btn" style="background:#7f1d1d;color:#fecaca;padding:5px 9px;font-size:0.75rem;" onclick="removerAfastamentoFichaPublica(${i})">✖</button>
        </div>`).join('') : `<div style="font-size:0.82rem;color:#94a3b8;">Nenhum afastamento/licença informado.</div>`;

      const docsHtml = pr.attachments.length ? pr.attachments.map((d, i) => `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:rgba(15,23,42,0.7);border:1px solid rgba(148,163,184,0.22);border-radius:8px;padding:8px 10px;">
          <div style="font-size:0.82rem;">📎 <b>${escapeHtml(d.fileName || 'Documento')}</b><div style="font-size:0.72rem;color:#94a3b8;">${escapeHtml(d.category || 'Outros')} • ${d.sizeKb || 1} KB</div></div>
          <button type="button" class="adest-pub-btn" style="background:#7f1d1d;color:#fecaca;padding:5px 9px;font-size:0.75rem;" onclick="removerAnexoFichaPublica(${i})">✖</button>
        </div>`).join('') : `<div style="font-size:0.80rem;color:#94a3b8;">Nenhum documento anexado ainda.</div>`;

      const clubOpts = CLUBES_BRASIL_META.map(c => `<option value="${escapeHtml(c.name)}"></option>`).join('');

      host.innerHTML = `
        <datalist id="pubFichaClubesDl">${clubOpts}</datalist>
        <div class="adest-pub-shell">
          <div class="adest-pub-card" style="display:flex;align-items:center;gap:12px;">
            ${crest}
            <div style="min-width:0;">
              <div style="font-size:0.68rem;font-weight:800;color:#5eead4;letter-spacing:0.06em;text-transform:uppercase;">SEÇÃO CH-12.2 • FICHA INDIVIDUAL (RESTRITA)</div>
              <div style="font-size:1.15rem;font-weight:900;color:#fff;line-height:1.18;">${escapeHtml(st.rank)} ${escapeHtml(st.nomeGuerra)}</div>
              <div style="font-size:0.80rem;color:#93c5fd;">Controle de Busca, Carreira, Inspeções, Férias, Cursos e Anexos</div>
            </div>
          </div>
          ${statusBanner}

          <!-- FOTO (CÂMERA + GALERIA + ENQUADRAMENTO) -->
          <div class="adest-pub-card">
            <div class="adest-pub-photo-wrap">
              ${htmlAvatarMilitar(st.photoDataUrl, st.nomeGuerra, true)}
              <div style="flex:1;min-width:200px;display:flex;flex-direction:column;gap:6px;">
                <strong style="font-size:0.9rem;color:#f8fafc;">📷 Minha Foto (com Enquadramento &amp; Zoom)</strong>
                <span style="font-size:0.78rem;color:#94a3b8;">Tire na hora ou escolha da galeria do celular — você poderá ajustar o recorte e o zoom antes de salvar.</span>
                <div style="display:flex;gap:7px;flex-wrap:wrap;">
                  <label for="secPubPhotoCamInput" class="adest-pub-btn" style="background:#0284c7;color:#fff;font-size:0.82rem;padding:7px 12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">📷 Câmera</label>
                  <label for="secPubPhotoGalInput" class="adest-pub-btn" style="background:#0f766e;color:#fff;font-size:0.82rem;padding:7px 12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">🖼️ Galeria</label>
                </div>
                <input id="secPubPhotoCamInput" type="file" accept="image/*" capture="user" style="position:fixed;left:-9999px;opacity:0;width:1px;height:1px;" onchange="selecionarFotoFichaPublica(this)" />
                <input id="secPubPhotoGalInput" type="file" accept="image/*" style="position:fixed;left:-9999px;opacity:0;width:1px;height:1px;" onchange="selecionarFotoFichaPublica(this)" />
              </div>
            </div>
          </div>

          <!-- 1. CONTROLE DE BUSCA & DADOS PESSOAIS -->
          <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:9px;">
            <div style="font-size:0.84rem;font-weight:800;color:#38bdf8;text-transform:uppercase;border-bottom:1px solid rgba(56,189,248,0.22);padding-bottom:5px;">📇 1. Controle de Busca &amp; Dados Pessoais</div>
            <div class="adest-pub-item-fields">
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">⭐ Círculo Hierárquico</label><select id="pubCircleSel" class="adest-pub-input" onchange="atualizarCampoFichaPublica('circle',this.value)"><option value="Praça" ${(st.circle || pr.circle || 'Praça') !== 'Oficial' ? 'selected' : ''}>Praça</option><option value="Oficial" ${(st.circle || pr.circle) === 'Oficial' ? 'selected' : ''}>Oficial</option></select></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">🎂 Data de Nascimento</label><input class="adest-pub-input" type="date" value="${escapeHtml(pr.birthDate || '')}" onchange="atualizarCampoFichaPublica('birthDate',this.value)" /></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">⚓ Data de Embarque (CHM)</label><input class="adest-pub-input" type="date" value="${escapeHtml(pr.embarkDate || '')}" onchange="atualizarCampoFichaPublica('embarkDate',this.value)" /></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">📞 Telefone / WhatsApp</label><input id="pubPersonalPhone" data-mask="phone-br" class="adest-pub-input" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="next" value="${escapeHtml(pr.phone || '')}" placeholder="(21)98711-5622" oninput="this.value=(typeof formatarTelefoneBrV45==='function'?formatarTelefoneBrV45(this.value):this.value);atualizarCampoFichaPublica('phone',this.value,true)" /></div>
            </div>
            <div class="adest-pub-item-fields">
              <div>
                <label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">✉️ E-mail Zimbra (digite só o usuário)</label>
                <div class="zimbra-combo"><input class="adest-pub-input" style="border:none;" type="text" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" value="${escapeHtml(zimbraUser)}" placeholder="nome.sobrenome" oninput="atualizarCampoFichaPublica('emailZimbra',normalizarEmailZimbra(this.value),true)" /><span>@marinha.mil.br</span></div>
              </div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">📧 E-mail Pessoal</label><input class="adest-pub-input" type="email" inputmode="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" value="${escapeHtml(pr.emailPessoal || '')}" placeholder="seuemail@gmail.com" oninput="atualizarCampoFichaPublica('emailPessoal',this.value,true)" /></div>
            </div>

            <!-- ENDEREÇO SEPARADO + CEP -->
            <div style="background:rgba(15,23,42,0.55);border:1px solid rgba(56,189,248,0.25);border-radius:8px;padding:9px;display:flex;flex-direction:column;gap:8px;">
              <strong style="font-size:0.78rem;color:#7dd3fc;">🏠 Endereço (preenchimento automático pelo CEP)</strong>
              <div class="adest-pub-item-fields">
                <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">CEP (preenche automático)</label><input id="pubAddrCep" class="adest-pub-input mono" type="text" inputmode="numeric" autocomplete="postal-code" enterkeyhint="next" maxlength="9" value="${escapeHtml(pr.addrCep || '')}" placeholder="24000-000" oninput="this.value=formatarMascaraCep(this.value,'pub');atualizarCampoFichaPublica('addrCep',this.value,true)" onchange="sincronizarEnderecoFichaPublicaDeInputs()" onblur="buscarCepViaCepGenerico(this.value,'pub')" /></div>
                <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Rua / Logradouro</label><input id="pubAddrStreet" class="adest-pub-input" type="text" autocomplete="street-address" enterkeyhint="next" value="${escapeHtml(pr.addrStreet || '')}" placeholder="Rua / Av." oninput="atualizarEnderecoFichaPublica('addrStreet',this.value)" onchange="sincronizarEnderecoFichaPublicaDeInputs()" /></div>
                <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Número</label><input id="pubAddrNumber" class="adest-pub-input" type="text" inputmode="numeric" enterkeyhint="next" value="${escapeHtml(pr.addrNumber || '')}" placeholder="123" oninput="atualizarEnderecoFichaPublica('addrNumber',this.value)" onchange="sincronizarEnderecoFichaPublicaDeInputs()" /></div>
              </div>
              <div class="adest-pub-item-fields">
                <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Complemento</label><input id="pubAddrComp" class="adest-pub-input" type="text" value="${escapeHtml(pr.addrComp || '')}" placeholder="Bloco / Apto" oninput="atualizarEnderecoFichaPublica('addrComp',this.value)" onchange="sincronizarEnderecoFichaPublicaDeInputs()" /></div>
                <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Bairro</label><input id="pubAddrNeighborhood" class="adest-pub-input" type="text" value="${escapeHtml(pr.addrNeighborhood || '')}" placeholder="Bairro" oninput="atualizarEnderecoFichaPublica('addrNeighborhood',this.value)" onchange="sincronizarEnderecoFichaPublicaDeInputs()" /></div>
                <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Cidade</label><input id="pubAddrCity" class="adest-pub-input" type="text" value="${escapeHtml(pr.addrCity || '')}" placeholder="Niterói" oninput="atualizarEnderecoFichaPublica('addrCity',this.value)" onchange="sincronizarEnderecoFichaPublicaDeInputs()" /></div>
              </div>
              <div class="adest-pub-item-fields">
                <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">UF</label><select id="pubAddrUf" class="adest-pub-input" onchange="sincronizarEnderecoFichaPublicaDeInputs()">${SEC122_UF_LIST.map(u => `<option value="${u}" ${(pr.addrUf || 'RJ') === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
                <div style="grid-column:span 2;"><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">📍 Ponto de Referência</label><input class="adest-pub-input" type="text" value="${escapeHtml(pr.addressRef || '')}" placeholder="Próximo a..." oninput="atualizarCampoFichaPublica('addressRef',this.value,true)" /></div>
              </div>
            </div>

            <div class="adest-pub-item-fields">
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">🆘 Contato de Emergência (Nome)</label><input id="pubPersonalEmergName" data-uppercase="1" class="adest-pub-input" type="text" value="${escapeHtml(pr.emergencyName || '')}" placeholder="NOME COMPLETO" oninput="this.value=this.value.toUpperCase();atualizarCampoFichaPublica('emergencyName',this.value,true)" /></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Parentesco</label><input class="adest-pub-input" type="text" value="${escapeHtml(pr.emergencyRelation || '')}" placeholder="Esposa, Mãe, Pai..." oninput="atualizarCampoFichaPublica('emergencyRelation',this.value,true)" /></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Telefone de Emergência</label><input id="pubPersonalEmergPhone" data-mask="phone-br" class="adest-pub-input" type="tel" value="${escapeHtml(pr.emergencyPhone || '')}" placeholder="(21)98711-5622" oninput="this.value=(typeof formatarTelefoneBrV45==='function'?formatarTelefoneBrV45(this.value):this.value);atualizarCampoFichaPublica('emergencyPhone',this.value,true)" /></div>
            </div>

            <!-- CNH -->
            <div class="adest-pub-item-fields">
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">🪪 Possui CNH?</label><select class="adest-pub-input" onchange="atualizarCampoFichaPublica('cnhHas',this.value)"><option value="" ${!pr.cnhHas ? 'selected' : ''}>—</option><option value="Sim" ${pr.cnhHas === 'Sim' || pr.cnhHas === 'SIM' ? 'selected' : ''}>Sim</option><option value="Não" ${pr.cnhHas === 'Não' || pr.cnhHas === 'NAO' ? 'selected' : ''}>Não</option></select></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Categoria CNH</label><select class="adest-pub-input" onchange="atualizarCampoFichaPublica('cnhCategory',this.value)"><option value="">—</option>${['A','B','AB','C','AC','D','AD','E','AE'].map(c => `<option value="${c}" ${pr.cnhCategory === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Validade CNH</label><input class="adest-pub-input" type="date" value="${escapeHtml(pr.cnhExpiry || '')}" onchange="atualizarCampoFichaPublica('cnhExpiry',this.value)" /></div>
            </div>

            <div class="adest-pub-item-fields">
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">🩸 Tipo Sanguíneo</label><select class="adest-pub-input" onchange="atualizarCampoFichaPublica('bloodType',this.value)"><option value="">—</option>${['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b => `<option value="${b}" ${pr.bloodType === b ? 'selected' : ''}>${b}</option>`).join('')}</select></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Estado Civil</label><select class="adest-pub-input" onchange="atualizarCampoFichaPublica('maritalStatus',this.value)"><option value="">—</option>${['Solteiro(a)','Casado(a)','União Estável','Divorciado(a)','Viúvo(a)'].map(m => `<option value="${m}" ${pr.maritalStatus === m ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Religião (opc.)</label><input class="adest-pub-input" type="text" value="${escapeHtml(pr.religion || '')}" oninput="atualizarCampoFichaPublica('religion',this.value,true)" /></div>
            </div>
            <div class="adest-pub-item-fields">
              <div>
                <label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">⚽ Time do Coração (opc.)</label>
                <div style="display:flex;align-items:center;gap:6px;"><input class="adest-pub-input" list="pubFichaClubesDl" type="text" value="${escapeHtml(pr.favoriteTeam || '')}" placeholder="Ex.: Flamengo..." onchange="atualizarCampoFichaPublica('favoriteTeam',this.value)" />${escudoHtml}</div>
              </div>
              <div>
                <label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Instagram (opc.)</label>
                <input class="adest-pub-input" type="text" value="${escapeHtml(pr.instagram || '')}" placeholder="@seuusuario" onchange="atualizarCampoFichaPublica('instagram',this.value)" />
                ${instaHtml ? `<div style="margin-top:4px;">${instaHtml}</div>` : ''}
              </div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">💊 Alergias / Medicação (opc.)</label><input class="adest-pub-input" type="text" value="${escapeHtml(pr.allergies || '')}" oninput="atualizarCampoFichaPublica('allergies',this.value,true)" /></div>
            </div>
          </div>

          <!-- 2. CARREIRA, PROMOÇÃO & INSPEÇÃO DE SAÚDE -->
          <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:9px;">
            <div style="font-size:0.84rem;font-weight:800;color:#38bdf8;text-transform:uppercase;border-bottom:1px solid rgba(56,189,248,0.22);padding-bottom:5px;">📈 2. Carreira, Promoção &amp; Inspeção de Saúde (3 anos)</div>
            <div class="adest-pub-item-fields">
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Posto / Graduação Atual</label><input class="adest-pub-input" type="text" value="${escapeHtml(pr.currentGradLabel || st.rank || '')}" oninput="atualizarCampoFichaPublica('currentGradLabel',this.value,true)" /></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Data da Última Promoção</label><input class="adest-pub-input" type="date" value="${escapeHtml(pr.lastPromoDate || '')}" onchange="atualizarCampoFichaPublica('lastPromoDate',this.value)" /></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Tempo na Graduação (anos)</label><input class="adest-pub-input" type="number" min="1" max="15" value="${escapeHtml(pr.gradeYears || 5)}" onchange="atualizarCampoFichaPublica('gradeYears',Number(this.value)||5)" /></div>
            </div>
            <div class="adest-pub-item-fields">
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">🩺 Data da Última Inspeção (IS)</label><input class="adest-pub-input" type="date" value="${escapeHtml(pr.lastIsDate || '')}" onchange="atualizarCampoFichaPublica('lastIsDate',this.value)" /></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">Validade IS (anos — padrão 3)</label><input class="adest-pub-input" type="number" min="1" max="5" value="${escapeHtml(pr.isValidityYears || 3)}" onchange="atualizarCampoFichaPublica('isValidityYears',Number(this.value)||3)" /></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">🏃 Último TAF (opc.)</label><input class="adest-pub-input" type="date" value="${escapeHtml(pr.lastTafDate || '')}" onchange="atualizarCampoFichaPublica('lastTafDate',this.value)" /></div>
            </div>
            <div class="adest-pub-item-fields">
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">⚓ Dias de Mar (opc.)</label><input class="adest-pub-input" type="text" value="${escapeHtml(pr.seaDays || '')}" placeholder="Ex.: 420 dias" oninput="atualizarCampoFichaPublica('seaDays',this.value,true)" /></div>
              <div><label style="display:block;font-size:0.74rem;color:#94a3b8;margin-bottom:3px;font-weight:700;">📚 Cursos Necessários p/ Promoção</label><input class="adest-pub-input" type="text" value="${escapeHtml(pr.requiredCourses || '')}" placeholder="Ex.: C-ApA, C-A-SO..." oninput="atualizarCampoFichaPublica('requiredCourses',this.value,true)" /></div>
            </div>
            <div style="font-size:0.78rem;color:#cbd5e1;background:rgba(15,23,42,0.55);border-radius:7px;padding:7px 9px;">
              <div>📈 Promoção prevista: <b>${escapeHtml(prCalc.nextDate ? formatarDataBRCurta(prCalc.nextDate) : '—')}</b> (${escapeHtml(prCalc.shortLabel)})</div>
              <div style="margin-top:2px;">🩺 Renovação IS (4 meses antes): <b>${escapeHtml(isCalc.renewStartDate ? formatarDataBRCurta(isCalc.renewStartDate) : '—')}</b> (${escapeHtml(isCalc.shortLabel)})</div>
            </div>
          </div>

          <!-- 3. FÉRIAS POR ETAPAS & AFASTAMENTOS -->
          <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:9px;">
            <div style="font-size:0.84rem;font-weight:800;color:#38bdf8;text-transform:uppercase;border-bottom:1px solid rgba(56,189,248,0.22);padding-bottom:5px;">📅 3. Férias por Etapas &amp; Afastamentos</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:flex-end;">
              <div style="flex:0 0 90px;"><label style="font-size:0.70rem;color:#94a3b8;display:block;">Ano Férias</label><input id="pubFerYear" class="adest-pub-input" type="number" value="${new Date().getFullYear()}" /></div>
              <div style="flex:1;min-width:140px;"><label style="font-size:0.70rem;color:#94a3b8;display:block;">Modalidade (30d)</label><select id="pubFerMode" class="adest-pub-input">${Object.entries(SEC122_FERIAS_MODOS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select></div>
              <button type="button" class="adest-pub-btn" style="background:#059669;color:#fff;padding:8px 11px;font-size:0.78rem;" onclick="adicionarPlanoFeriasFichaPublica()">➕ Criar Plano</button>
            </div>
            ${vacPlansHtml}
            <div style="border-top:1px solid rgba(148,163,184,0.2);padding-top:8px;display:flex;flex-direction:column;gap:7px;">
              <strong style="font-size:0.76rem;color:#cbd5e1;">Outros Afastamentos / Licenças / Destaque</strong>
              <div class="adest-pub-item-fields">
                <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Tipo</label><select id="pubAbsType" class="adest-pub-input">${SEC122_AFASTAMENTO_TIPOS.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}</select></div>
                <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Início</label><input id="pubAbsStart" class="adest-pub-input" type="date" /></div>
                <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Término</label><input id="pubAbsEnd" class="adest-pub-input" type="date" /></div>
              </div>
              <button type="button" class="adest-pub-btn" style="background:#0284c7;color:#fff;font-size:0.82rem;padding:8px;" onclick="adicionarAfastamentoFichaPublica()">➕ Adicionar Afastamento</button>
              ${absHtml}
            </div>
          </div>

          <!-- 4. CURSOS & QUALIFICAÇÕES -->
          <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:9px;">
            <div style="font-size:0.84rem;font-weight:800;color:#38bdf8;text-transform:uppercase;border-bottom:1px solid rgba(56,189,248,0.22);padding-bottom:5px;">🎓 4. Meus Cursos &amp; Qualificações</div>
            <div class="adest-pub-item-fields">
              <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Nome do Curso</label><input id="pubCrsName" class="adest-pub-input" type="text" placeholder="Ex.: C-ESP-HN, Sinótica..." /></div>
              <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">OM / Instituição</label><input id="pubCrsInst" class="adest-pub-input" type="text" placeholder="CHM, CIAA..." /></div>
              <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Ano</label><input id="pubCrsYear" class="adest-pub-input" type="text" placeholder="2025" /></div>
            </div>
            <button type="button" class="adest-pub-btn" style="background:#0284c7;color:#fff;font-size:0.84rem;padding:8px;" onclick="adicionarCursoFichaPublica()">➕ Adicionar Curso</button>
            ${crsHtml}
          </div>

          <!-- 5. DOCUMENTOS & ANEXOS (PDF / JPG / PNG ATÉ 5 MB) -->
          <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:9px;">
            <div style="font-size:0.84rem;font-weight:800;color:#38bdf8;text-transform:uppercase;border-bottom:1px solid rgba(56,189,248,0.22);padding-bottom:5px;">📎 5. Anexar Documentos (Certificados, IS, Férias — até 5 MB)</div>
            <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
              <select id="pubDocCat" class="adest-pub-input" style="flex:1;min-width:170px;">${SEC122_DOC_CATS.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</select>
              <button type="button" class="adest-pub-btn" style="background:#0284c7;color:#fff;padding:8px 12px;font-size:0.82rem;" onclick="document.getElementById('pubDocFileInp').click()">📎 Escolher PDF / Imagem</button>
              <input id="pubDocFileInp" type="file" accept=".pdf,image/*" style="display:none" onchange="anexarDocFichaPublica(this)" />
            </div>
            ${docsHtml}
          </div>

          <!-- 6. SOLICITAÇÃO RH DIRETA AO SUPERVISOR -->
          <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:9px;border-color:rgba(245,158,11,0.4);">
            <div style="font-size:0.84rem;font-weight:800;color:#fbbf24;text-transform:uppercase;border-bottom:1px solid rgba(245,158,11,0.22);padding-bottom:5px;">📝 6. Enviar Solicitação de RH / Alteração ao Supervisor</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
              <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Tipo de Solicitação</label><select id="pubRhReqTipo" class="adest-pub-input"><option value="FERIAS">🏖️ Férias / Etapa</option><option value="DISPENSA">🏠 Dispensa</option><option value="TROCA_SVC">🔄 Troca de Serviço</option><option value="ALTERACAO_CADASTRAL">✏️ Alteração Cadastral / Anexo</option><option value="OUTROS">📌 Outra Solicitação</option></select></div>
              <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Data Prevista (opc.)</label><input id="pubRhReqDate" class="adest-pub-input" type="date" /></div>
            </div>
            <div><label style="display:block;font-size:0.72rem;color:#94a3b8;margin-bottom:2px;">Motivo / Justificativa</label><input id="pubRhReqDesc" class="adest-pub-input" type="text" placeholder="Descreva sua solicitação para aprovação do Supervisor..." /></div>
            <button type="button" class="adest-pub-btn" style="background:#d97706;color:#fff;font-size:0.84rem;padding:9px;" onclick="enviarSolicitacaoRhFichaPublicaV46()">📨 Enviar Solicitação ao Supervisor</button>
          </div>
        </div>

        <div class="adest-pub-sticky-bar">
          <div class="adest-pub-sticky-inner">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.76rem;color:#cbd5e1;font-weight:700;">
              <span>🏛️ Ficha Individual CH-12.2 • ${escapeHtml(st.rank)} ${escapeHtml(st.nomeGuerra)}</span>
              <span id="secPubSaveTxt">${saveLabel}</span>
            </div>
            <div class="adest-pub-btn-row">
              <button type="button" class="adest-pub-btn" style="background:#1e293b;border-color:#475569;color:#e2e8f0;flex:0 0 auto;" onclick="salvarFichaPublicaAgora(false,true)">💾 Salvar Rascunho</button>
              <button type="button" class="adest-pub-btn" style="background:#10b981;color:#042f2e;flex:1;" onclick="enviarFichaPublicaParaSecao()">📤 Enviar p/ Seção CH-12.2</button>
            </div>
          </div>
        </div>`;
    }

    function atualizarEnderecoFichaPublica(key, val) {
      if (!secFichaPublicState) return;
      secFichaPublicState.profile[key] = val;
      secFichaPublicState.profile.address = montarEnderecoCompletoObj(secFichaPublicState.profile);
      atualizarCampoFichaPublica('address', secFichaPublicState.profile.address, true);
    }

    function sincronizarEnderecoFichaPublicaDeInputs() {
      if (!secFichaPublicState) return;
      const g = id => (document.getElementById(id)?.value || '').trim();
      const pr = secFichaPublicState.profile;
      pr.addrCep = g('pubAddrCep');
      pr.addrStreet = g('pubAddrStreet');
      pr.addrNumber = g('pubAddrNumber');
      pr.addrComp = g('pubAddrComp');
      pr.addrNeighborhood = g('pubAddrNeighborhood');
      pr.addrCity = g('pubAddrCity');
      pr.addrUf = g('pubAddrUf') || 'RJ';
      pr.address = montarEnderecoCompletoObj(pr);
      atualizarCampoFichaPublica('address', pr.address, true);
    }

    function adicionarPlanoFeriasFichaPublica() {
      if (!secFichaPublicState) return;
      const year = String(document.getElementById('pubFerYear')?.value || new Date().getFullYear());
      const mode = document.getElementById('pubFerMode')?.value || '10+10+10';
      const meta = SEC122_FERIAS_MODOS[mode] || SEC122_FERIAS_MODOS['10+10+10'];
      if (!Array.isArray(secFichaPublicState.profile.vacationPlans)) secFichaPublicState.profile.vacationPlans = [];
      secFichaPublicState.profile.vacationPlans.unshift({ id: 'vp_' + Date.now(), year, mode, stages: meta.parts.map(d => ({ days: d, startDate: '', endDate: '', notes: '' })) });
      renderizarFichaPublicaMobile('⏳ Salvando...');
      salvarFichaPublicaAgora(false, false);
    }

    function atualizarEtapaFeriasFichaPublica(vi, si, field, val) {
      const vp = secFichaPublicState?.profile?.vacationPlans?.[vi];
      const stg = vp?.stages?.[si];
      if (!stg) return;
      stg[field] = val;
      if (field === 'startDate' && val) stg.endDate = calcularFimEtapaFeriasISO(val, stg.days);
      renderizarFichaPublicaMobile('⏳ Salvando...');
      salvarFichaPublicaAgora(false, false);
    }

    function removerPlanoFeriasFichaPublica(vi) {
      if (!secFichaPublicState?.profile?.vacationPlans) return;
      secFichaPublicState.profile.vacationPlans.splice(vi, 1);
      renderizarFichaPublicaMobile('⏳ Salvando...');
      salvarFichaPublicaAgora(false, false);
    }

    async function anexarDocFichaPublica(inputEl) {
      const f = inputEl?.files?.[0];
      if (inputEl) inputEl.value = '';
      if (!f || !secFichaPublicState) return;
      if (f.size > 5 * 1024 * 1024) { mostrarToast('⚠️ Limite máximo: 5 MB por arquivo.'); return; }
      try {
        mostrarToast('⏳ Enviando documento...');
        const prep = await comprimirImagemDocumentoSeNecessario(f);
        const cat = document.getElementById('pubDocCat')?.value || 'Documentos Pessoais';
        const docKey = `sec122-fichadoc-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?on_conflict=doc_key`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
          body: JSON.stringify({ doc_key: docKey, room_id: ADEST_ROOM_ID, file_name: prep.name, mime_type: prep.mime, data_base64: bytesParaB64(prep.bytes), uploaded_by: 'ficha_pub', uploaded_at: new Date().toISOString() })
        });
        if (!r.ok) throw new Error('Falha no upload');
        if (!Array.isArray(secFichaPublicState.profile.attachments)) secFichaPublicState.profile.attachments = [];
        secFichaPublicState.profile.attachments.unshift({ id: 'doc_' + Date.now(), docKey, fileName: prep.name, mime: prep.mime, sizeKb: Math.max(1, Math.round(prep.bytes.length / 1024)), category: cat, notes: 'Enviado pelo celular', encMode: 'plain', uploadedAt: new Date().toISOString() });
        renderizarFichaPublicaMobile('⏳ Salvando...');
        await salvarFichaPublicaAgora(false, false);
        mostrarToast(`✅ Documento "${prep.name}" anexado!`);
      } catch (e) {
        mostrarToast(`⚠️ Erro ao anexar: ${e?.message || e}`);
      }
    }

    function removerAnexoFichaPublica(idx) {
      if (!secFichaPublicState?.profile?.attachments) return;
      secFichaPublicState.profile.attachments.splice(idx, 1);
      renderizarFichaPublicaMobile('⏳ Salvando...');
      salvarFichaPublicaAgora(false, false);
    }

    function atualizarCampoFichaPublica(key, val, debounceOnly = false) {
      if (!secFichaPublicState) return;
      if (key === 'circle') {
        secFichaPublicState.circle = val;
        secFichaPublicState.profile.circle = val;
      } else {
        secFichaPublicState.profile[key] = val;
      }
      secFichaPublicState.updatedAt = new Date().toISOString();
      const stTxt = document.getElementById('secPubSaveTxt');
      if (stTxt) stTxt.textContent = '⏳ Salvando...';
      if (!debounceOnly) renderizarFichaPublicaMobile('⏳ Salvando...');
      clearTimeout(secFichaPublicSaveTimer);
      secFichaPublicSaveTimer = setTimeout(() => salvarFichaPublicaAgora(false, false), 700);
    }

    function adicionarCursoFichaPublica() {
      if (!secFichaPublicState) return;
      const name = (document.getElementById('pubCrsName')?.value || '').trim();
      if (!name) { mostrarToast('⚠️ Informe o nome do curso.'); return; }
      const institution = (document.getElementById('pubCrsInst')?.value || '').trim();
      const year = (document.getElementById('pubCrsYear')?.value || '').trim();
      secFichaPublicState.profile.courses.unshift({ id: 'crs_' + Date.now(), name, category: 'Carreira / MB', institution, year, hours: '', hasCert: true });
      renderizarFichaPublicaMobile('⏳ Salvando...');
      salvarFichaPublicaAgora(false, false);
    }

    function removerCursoFichaPublica(idx) {
      if (!secFichaPublicState) return;
      secFichaPublicState.profile.courses.splice(idx, 1);
      renderizarFichaPublicaMobile('⏳ Salvando...');
      salvarFichaPublicaAgora(false, false);
    }

    function adicionarAfastamentoFichaPublica() {
      if (!secFichaPublicState) return;
      const type = document.getElementById('pubAbsType')?.value || 'Férias';
      const startDate = document.getElementById('pubAbsStart')?.value || '';
      const endDate = document.getElementById('pubAbsEnd')?.value || startDate;
      if (!startDate) { mostrarToast('⚠️ Informe a data de início.'); return; }
      secFichaPublicState.profile.absences.unshift({ id: 'abs_' + Date.now(), type, startDate, endDate: endDate || startDate, notes: '' });
      renderizarFichaPublicaMobile('⏳ Salvando...');
      salvarFichaPublicaAgora(false, false);
    }

    function removerAfastamentoFichaPublica(idx) {
      if (!secFichaPublicState) return;
      secFichaPublicState.profile.absences.splice(idx, 1);
      renderizarFichaPublicaMobile('⏳ Salvando...');
      salvarFichaPublicaAgora(false, false);
    }

    async function salvarFichaPublicaAgora(markSubmitted = false, avisar = false) {
      if (!secFichaPublicState || !cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return false;
      const nowIso = new Date().toISOString();
      secFichaPublicState.updatedAt = nowIso;
      if (markSubmitted) {
        secFichaPublicState.profileStatus = 'RECEBIDA';
        secFichaPublicState.profileSubmittedAt = nowIso;
      }
      try {
        const roomId = SEC_FICHA_PREFIX + secFichaPublicState.token;
        const rpc = await chamarRpcSupabase('smm_save_public_sheet', { p_room_id: roomId, p_state_json: secFichaPublicState });
        let ok = rpc.ok;
        if (!ok) {
          const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
            method: 'POST',
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
              'Content-Type': 'application/json',
              'Prefer': 'resolution=merge-duplicates,return=minimal'
            }),
            body: JSON.stringify({
              room_id: roomId,
              state_json: secFichaPublicState,
              cnpa_json: {},
              history_json: {},
              updated_by: `sec122_ficha|${secFichaPublicState.token}`,
              updated_at: nowIso
            })
          });
          ok = r.ok;
        }
        const stTxt = document.getElementById('secPubSaveTxt');
        if (stTxt) stTxt.textContent = ok ? (markSubmitted ? '✅ Enviada!' : `☁️ Salvo ${formatTimeHM(new Date())}`) : '⚠️ Sem conexão';
        if (avisar) mostrarToast(ok ? '☁️ Ficha salva!' : '⚠️ Falha de conexão ao salvar.');
        return ok;
      } catch (e) {
        if (avisar) mostrarToast('⚠️ Erro de conexão.');
        return false;
      }
    }

    function enviarFichaPublicaParaSecao() {
      abrirConfirmacao('📤 Enviar Ficha para a Seção CH-12.2', 'Confirmar o envio dos seus dados pessoais, carreira, inspeções e cursos para aprovação do Supervisor da Seção CH-12.2?', async () => {
        if (secFichaPublicState) {
          if (!Array.isArray(secFichaPublicState.rhRequests)) secFichaPublicState.rhRequests = [];
          const reqObj = {
            id: 'req_ficha_' + Date.now() + '_' + Math.floor(Math.random() * 999),
            kind: 'CADASTRO_FICHA',
            subType: 'Atualização / Cadastro de Ficha',
            personId: secFichaPublicState.personId || '',
            personName: `${secFichaPublicState.rank || ''} ${secFichaPublicState.nomeGuerra || ''}`.trim().toUpperCase(),
            notes: 'Ficha cadastral preenchida/atualizada via link mobile — aguardando aprovação do Supervisor.',
            profilePatch: secFichaPublicState.profile || {},
            status: 'PENDENTE',
            createdAt: new Date().toISOString()
          };
          secFichaPublicState.rhRequests.unshift(reqObj);
          if (typeof registrarSolicitacaoRhV46 === 'function') {
            try { registrarSolicitacaoRhV46(reqObj); } catch (_) {}
          }
        }
        const ok = await salvarFichaPublicaAgora(true, false);
        renderizarFichaPublicaMobile(ok ? '✅ Enviada p/ Aprovação!' : '⚠️ Erro ao enviar');
        mostrarToast(ok ? '✅ Ficha enviada! O Supervisor recebeu o aviso na tela para aprovação.' : '⚠️ Erro de rede ao enviar.');
      }, 'Enviar Agora', false);
    }

    async function enviarSolicitacaoRhFichaPublicaV46() {
      if (!secFichaPublicState) return;
      const tipoSel = document.getElementById('pubRhReqTipo');
      const subType = tipoSel?.options?.[tipoSel.selectedIndex]?.textContent?.trim() || tipoSel?.value || 'Solicitação RH';
      const dt = document.getElementById('pubRhReqDate')?.value || '';
      const desc = (document.getElementById('pubRhReqDesc')?.value || '').trim();
      if (!desc) {
        mostrarToast('⚠️ Descreva o motivo/detalhe da solicitação antes de enviar.');
        return;
      }
      if (!Array.isArray(secFichaPublicState.rhRequests)) secFichaPublicState.rhRequests = [];
      const reqObj = {
        id: 'req_rh_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        kind: 'SOLICITACAO_RH',
        subType,
        personId: secFichaPublicState.personId || '',
        personName: `${secFichaPublicState.rank || ''} ${secFichaPublicState.nomeGuerra || ''}`.trim().toUpperCase(),
        startDate: dt,
        endDate: dt,
        notes: desc,
        status: 'PENDENTE',
        createdAt: new Date().toISOString()
      };
      secFichaPublicState.rhRequests.unshift(reqObj);
      if (typeof registrarSolicitacaoRhV46 === 'function') {
        try { registrarSolicitacaoRhV46(reqObj); } catch (_) {}
      }
      const ok = await salvarFichaPublicaAgora(false, false);
      if (ok) {
        const inp = document.getElementById('pubRhReqDesc');
        if (inp) inp.value = '';
        mostrarToast('✅ Solicitação enviada para aprovação do Supervisor!');
        return;
      }
      mostrarToast('⚠️ Não foi possível enviar a solicitação no momento.');
    }

    // --- 24.3 ANEXO HTML OFFLINE + IMPORTADOR (.JSON & PLANILHA .XLSX) ---
    function baixarFormularioFichaHtml(personId = null) {
      const p = personId ? (adestData.people || []).find(x => x.id === personId) : null;
      const prof = p ? garantirPerfilSecaoMilitar(p) : criarPerfilSecaoPadrao(null);
      const initPayload = {
        personId: p?.id || '',
        circle: p?.circle || 'Praça',
        rank: p?.rank || '',
        nomeGuerra: p?.nomeGuerra || '',
        nomeCompleto: p?.nomeCompleto || '',
        sectionRole: p?.sectionRole || '',
        profile: prof
      };
      const safeJson = JSON.stringify(initPayload).replace(/<\/script/gi, '<\\/script');
      const fileLabel = p ? `${p.rank}_${p.nomeGuerra}`.replace(/[^A-Za-z0-9_-]+/g, '_') : 'MODELO_EM_BRANCO';
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ficha Individual CH-12.2 — ${escapeHtml(p ? `${p.rank} ${p.nomeGuerra}` : 'Militar da Seção')}</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:14px;background:#081b26;color:#e2e8f0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.wrap{max-width:780px;margin:0 auto;display:flex;flex-direction:column;gap:12px}
.card{background:#0f2836;border:1px solid rgba(56,189,248,0.28);border-radius:11px;padding:14px}
h1{margin:0;font-size:1.15rem;color:#fff}h2{margin:0 0 10px;font-size:0.9rem;color:#38bdf8;text-transform:uppercase;border-bottom:1px solid rgba(56,189,248,0.22);padding-bottom:5px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px}
label{display:block;font-size:0.74rem;color:#94a3b8;font-weight:700;margin-bottom:3px}
input,select,textarea{width:100%;padding:8px 10px;border-radius:7px;border:1px solid #334155;background:#071722;color:#fff;font-size:15px}
.btn{padding:10px 14px;border-radius:8px;border:none;font-weight:800;cursor:pointer;font-size:0.9rem}
.btn-p{background:#10b981;color:#042f2e}.btn-i{background:#0284c7;color:#fff}.btn-d{background:#7f1d1d;color:#fecaca;padding:5px 9px;font-size:0.75rem}
.row-item{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#071722;border:1px solid #1e293b;border-radius:7px;padding:7px 10px;margin-top:6px;font-size:0.84rem}
</style></head><body><div class="wrap">
<div class="card"><h1>🏛️ Ficha Individual — Seção CH-12.2 (CHM / SMM)</h1>
<p style="margin:5px 0 0;font-size:0.82rem;color:#94a3b8;">Preencha seus dados abaixo (funciona 100% offline). Ao terminar, clique em <b>💾 Salvar Arquivo Preenchido (.json)</b> e devolva ao Supervisor da Seção CH-12.2 para importação automática.</p></div>
<div class="card"><h2>📇 Identificação &amp; Controle de Busca</h2><div class="grid">
<div><label>Círculo</label><select id="fCircle"><option value="Praça">Praça</option><option value="Oficial">Oficial</option></select></div>
<div><label>Posto / Graduação *</label><input id="fRank" placeholder="Ex.: 1ºSG-HN, CT..." /></div>
<div><label>Nome de Guerra *</label><input id="fGuerra" placeholder="Ex.: SARDI" /></div>
<div><label>Nome Completo</label><input id="fNome" /></div>
<div><label>🎂 Data de Nascimento</label><input id="fBirth" type="date" /></div>
<div><label>⚓ Data de Embarque (CHM)</label><input id="fEmbark" type="date" /></div>
<div><label>📞 Telefone / WhatsApp</label><input id="fPhone" /></div>
<div><label>✉️ E-mail Zimbra (MB)</label><input id="fZimbra" type="email" /></div>
<div><label>📧 E-mail Pessoal</label><input id="fEmail" type="email" /></div>
</div><div class="grid" style="margin-top:9px;">
<div style="grid-column:1/-1;"><label>🏠 Endereço Completo (Rua, Nº, Comp., Bairro, Cidade/UF, CEP)</label><input id="fAddr" /></div>
<div><label>📍 Ponto de Referência</label><input id="fAddrRef" /></div>
<div><label>🆘 Contato de Emergência (Nome)</label><input id="fEmergN" /></div>
<div><label>Parentesco</label><input id="fEmergR" /></div>
<div><label>Telefone de Emergência</label><input id="fEmergP" /></div>
<div><label>🩸 Tipo Sanguíneo</label><select id="fBlood"><option value="">—</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option></select></div>
<div><label>Estado Civil</label><select id="fMarital"><option value="">—</option><option>Solteiro(a)</option><option>Casado(a)</option><option>União Estável</option><option>Divorciado(a)</option><option>Viúvo(a)</option></select></div>
<div><label>Religião (opc.)</label><input id="fRelig" /></div>
<div><label>⚽ Time do Coração (opc.)</label><input id="fTeam" /></div>
<div><label>📸 Instagram (opc.)</label><input id="fInsta" placeholder="@perfil" /></div>
<div><label>💊 Alergias / Medicação (opc.)</label><input id="fAllerg" /></div>
</div></div>
<div class="card"><h2>📈 Carreira, Promoção &amp; Inspeção de Saúde</h2><div class="grid">
<div><label>Posto/Grad Atual</label><input id="fGrad" /></div>
<div><label>Data da Última Promoção</label><input id="fPromo" type="date" /></div>
<div><label>Tempo na Graduação (anos)</label><input id="fYears" type="number" min="1" max="15" value="5" /></div>
<div><label>🩺 Data Última Inspeção (IS)</label><input id="fIs" type="date" /></div>
<div><label>Validade IS (anos)</label><input id="fIsVal" type="number" min="1" max="5" value="3" /></div>
<div><label>🏃 Último TAF (opc.)</label><input id="fTaf" type="date" /></div>
<div><label>⚓ Dias de Mar (opc.)</label><input id="fSea" /></div>
<div><label>📚 Cursos p/ Promoção</label><input id="fReqCrs" /></div>
</div><div style="margin-top:9px;"><label>🏖️ Previsão / Saldo de Férias</label><input id="fVac" /></div></div>
<div class="card"><h2>🎓 Cursos &amp; Qualificações</h2><div class="grid">
<div><label>Nome do Curso</label><input id="cName" placeholder="Ex.: C-ESP-HN" /></div>
<div><label>Instituição / OM</label><input id="cInst" placeholder="CHM, CIAA..." /></div>
<div><label>Ano</label><input id="cYear" placeholder="2025" /></div>
</div><button type="button" class="btn btn-i" style="margin-top:8px;" onclick="addCrs()">➕ Adicionar Curso</button><div id="crsList"></div></div>
<div class="card" style="display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between;align-items:center;">
<button type="button" class="btn btn-p" onclick="baixarJson()">💾 Salvar Arquivo Preenchido (.json) p/ Devolver</button>
<button type="button" class="btn btn-i" onclick="window.print()">🖨️ Imprimir</button>
</div></div>
<script>
const INIT = ${safeJson};
const courses = Array.isArray(INIT.profile?.courses) ? [...INIT.profile.courses] : [];
function v(id, val){const el=document.getElementById(id);if(el&&val!==undefined&&val!==null)el.value=val;}
function g(id){return (document.getElementById(id)?.value||'').trim();}
v('fCircle',INIT.circle||'Praça');v('fRank',INIT.rank);v('fGuerra',INIT.nomeGuerra);v('fNome',INIT.nomeCompleto);
const pr=INIT.profile||{};
v('fBirth',pr.birthDate);v('fEmbark',pr.embarkDate);v('fPhone',pr.phone);v('fZimbra',pr.emailZimbra);v('fEmail',pr.emailPessoal);
v('fAddr',pr.address);v('fAddrRef',pr.addressRef);v('fEmergN',pr.emergencyName);v('fEmergR',pr.emergencyRelation);v('fEmergP',pr.emergencyPhone);
v('fBlood',pr.bloodType);v('fMarital',pr.maritalStatus);v('fRelig',pr.religion);v('fTeam',pr.favoriteTeam);v('fInsta',pr.instagram);v('fAllerg',pr.allergies);
v('fGrad',pr.currentGradLabel||INIT.rank);v('fPromo',pr.lastPromoDate);v('fYears',pr.gradeYears||5);v('fIs',pr.lastIsDate);v('fIsVal',pr.isValidityYears||3);
v('fTaf',pr.lastTafDate);v('fSea',pr.seaDays);v('fReqCrs',pr.requiredCourses);v('fVac',pr.vacationNotes);
function renderCrs(){document.getElementById('crsList').innerHTML=courses.map((c,i)=>'<div class="row-item"><span><b>'+c.name+'</b>'+(c.institution?' • '+c.institution:'')+(c.year?' ('+c.year+')':'')+'</span><button class="btn btn-d" onclick="courses.splice('+i+',1);renderCrs()">✖</button></div>').join('');}
function addCrs(){const n=g('cName');if(!n)return;courses.unshift({id:'crs_'+Date.now(),name:n,category:'Carreira / MB',institution:g('cInst'),year:g('cYear'),hours:'',hasCert:true});v('cName','');v('cInst','');v('cYear','');renderCrs();}
renderCrs();
function baixarJson(){
  const out={schema:'smm-ch122-ficha-v1',personId:INIT.personId||'',circle:g('fCircle'),rank:g('fRank'),nomeGuerra:g('fGuerra').toUpperCase(),nomeCompleto:g('fNome').toUpperCase(),exportedAt:new Date().toISOString(),profile:{
    birthDate:g('fBirth'),embarkDate:g('fEmbark'),phone:g('fPhone'),emailZimbra:g('fZimbra'),emailPessoal:g('fEmail'),address:g('fAddr'),addressRef:g('fAddrRef'),
    emergencyName:g('fEmergN'),emergencyRelation:g('fEmergR'),emergencyPhone:g('fEmergP'),bloodType:g('fBlood'),maritalStatus:g('fMarital'),religion:g('fRelig'),
    favoriteTeam:g('fTeam'),instagram:g('fInsta'),allergies:g('fAllerg'),currentGradLabel:g('fGrad'),lastPromoDate:g('fPromo'),gradeYears:Number(g('fYears'))||5,
    lastIsDate:g('fIs'),isValidityYears:Number(g('fIsVal'))||3,lastTafDate:g('fTaf'),seaDays:g('fSea'),requiredCourses:g('fReqCrs'),vacationNotes:g('fVac'),courses
  }};
  const blob=new Blob([JSON.stringify(out,null,2)],{type:'application/json;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Ficha_Preenchida_CH122_'+(out.nomeGuerra||'MILITAR')+'.json';a.click();
}
<\/script></body></html>`;
      baixarArquivo(`Ficha_Individual_CH122_${fileLabel}.html`, html, 'text/html;charset=utf-8');
      mostrarToast('📎 Formulário HTML offline baixado! Envie ao militar e importe o .json devolvido.');
    }

    function abrirImportadorFichaSecao(personId = null) {
      secFichaImportTargetPersonId = personId || null;
      const inp = document.getElementById('secFichaImportInput');
      if (inp) inp.click();
    }

    function excelSerialOuTextoParaIso(val) {
      const s = String(val || '').trim();
      if (!s) return '';
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
      if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) {
        const [d, m, y] = s.split('/');
        return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
      }
      const num = Number(s);
      if (Number.isFinite(num) && num > 25000 && num < 80000) {
        const dt = new Date(Date.UTC(1899, 11, 30) + Math.round(num) * 86400000);
        return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
      }
      return '';
    }

    async function lerPlanilhaCarreiraXlsx(file) {
      const ab = await file.arrayBuffer();
      const parser = new DOMParser();
      let sharedStrings = [];
      try {
        const ssXml = await extrairEntradaZip(ab, 'xl/sharedStrings.xml');
        const ssDoc = parser.parseFromString(ssXml, 'application/xml');
        sharedStrings = Array.from(ssDoc.getElementsByTagName('si')).map(si =>
          Array.from(si.getElementsByTagName('t')).map(t => t.textContent || '').join('')
        );
      } catch (e) {}
      const shXml = await extrairEntradaZip(ab, 'xl/worksheets/sheet1.xml');
      const shDoc = parser.parseFromString(shXml, 'application/xml');
      const rows = Array.from(shDoc.getElementsByTagName('row')).map(rEl => {
        const map = {};
        Array.from(rEl.getElementsByTagName('c')).forEach(c => {
          const ref = c.getAttribute('r') || '';
          const col = ref.replace(/\d+/g, '');
          const t = c.getAttribute('t') || '';
          const vEl = c.getElementsByTagName('v')[0];
          const isEl = c.getElementsByTagName('is')[0];
          let val = '';
          if (t === 's' && vEl) val = sharedStrings[Number(vEl.textContent)] || '';
          else if (t === 'inlineStr' && isEl) val = Array.from(isEl.getElementsByTagName('t')).map(x => x.textContent || '').join('');
          else if (vEl) val = vEl.textContent || '';
          map[col] = String(val || '').trim();
        });
        return map;
      });
      const history = [];
      let lastIs = '';
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row.A && !row.B) continue;
        const promoDate = excelSerialOuTextoParaIso(row.B);
        const years = Number(row.C) || 0;
        const isDate = excelSerialOuTextoParaIso(row.I);
        if (isDate) lastIs = isDate;
        history.push({
          grad: row.A || '',
          promoDate,
          years,
          reqCourses: row.G || '',
          obs: row.H || ''
        });
      }
      return { history, lastIs };
    }

    async function importarFichaOuPlanilhaSecao(inputEl) {
      const f = inputEl?.files?.[0];
      if (inputEl) inputEl.value = '';
      if (!f) return;
      const lower = String(f.name || '').toLowerCase();
      try {
        if (lower.endsWith('.json')) {
          const data = JSON.parse(await f.text());
          if (!data || typeof data !== 'object') throw new Error('JSON inválido.');
          let p = (secFichaImportTargetPersonId && (adestData.people || []).find(x => x.id === secFichaImportTargetPersonId))
            || (data.personId && (adestData.people || []).find(x => x.id === data.personId))
            || (data.nomeGuerra && (adestData.people || []).find(x => normTxtSemAcento(x.nomeGuerra).toUpperCase() === normTxtSemAcento(data.nomeGuerra).toUpperCase()));
          if (!p) {
            if (!data.rank && !data.nomeGuerra) throw new Error('Informe Posto/Grad e Nome de Guerra na ficha.');
            const maxOrd = (adestData.people || []).reduce((m, x) => Math.max(m, Number.isFinite(x.sortOrder) ? x.sortOrder : 0), 0);
            p = {
              id: 'mil_' + Date.now() + '_' + Math.floor(Math.random() * 999),
              circle: data.circle || 'Praça',
              rank: data.rank || '',
              nomeGuerra: String(data.nomeGuerra || 'MILITAR').toUpperCase(),
              nomeCompleto: String(data.nomeCompleto || '').toUpperCase(),
              nip: '',
              isSectionMember: true,
              sectionRole: data.sectionRole || '',
              servesSmm: true,
              originSector: 'CH-12.2',
              status: 'HABILITADO',
              qualifiedRoles: [],
              photoDataUrl: '',
              obs: '',
              sortOrder: maxOrd + 10,
              updatedAt: new Date().toISOString()
            };
            adestData.people.push(p);
          }
          p.isSectionMember = true;
          const prof = garantirPerfilSecaoMilitar(p);
          Object.assign(prof, data.profile || {});
          prof.profileStatus = 'CONFERIDA';
          prof.profileUpdatedAt = new Date().toISOString();
          await salvarAdestNuvem();
          renderizarPainelAdestramento();
          abrirModalFichaSecaoCH122(p.id, 'busca');
          mostrarToast(`✅ Ficha importada para ${p.rank} ${p.nomeGuerra}!`);
          return;
        }
        if (lower.endsWith('.xlsx')) {
          const parsed = await lerPlanilhaCarreiraXlsx(f);
          if (!parsed.history.length) throw new Error('Nenhuma linha de carreira encontrada na planilha.');
          const target = (secFichaImportTargetPersonId && (adestData.people || []).find(x => x.id === secFichaImportTargetPersonId))
            || obterPessoasOrdenadasAdest().find(x => x.isSectionMember);
          if (!target) {
            mostrarToast('⚠️ Cadastre ou vincule primeiro o militar na Seção CH-12.2 antes de importar a planilha .xlsx.');
            return;
          }
          const prof = garantirPerfilSecaoMilitar(target);
          prof.careerHistory = parsed.history;
          const lastRow = parsed.history[parsed.history.length - 1];
          if (lastRow) {
            prof.currentGradLabel = lastRow.grad || prof.currentGradLabel;
            if (lastRow.promoDate) prof.lastPromoDate = lastRow.promoDate;
            if (lastRow.years) prof.gradeYears = lastRow.years;
            if (lastRow.reqCourses) prof.requiredCourses = lastRow.reqCourses;
            if (lastRow.obs) prof.careerObs = lastRow.obs;
          }
          if (parsed.lastIs) {
            // Se a data da coluna I for futura (ex.: 2029-02-05), guarda como vencimento; se passada, como última IS
            const dIs = diffDiasHojeISO(parsed.lastIs);
            if (dIs !== null && dIs > 0) prof.isExpiryOverride = parsed.lastIs;
            else prof.lastIsDate = parsed.lastIs;
          }
          prof.profileUpdatedAt = new Date().toISOString();
          await salvarAdestNuvem();
          renderizarPainelAdestramento();
          abrirModalFichaSecaoCH122(target.id, 'carreira');
          mostrarToast(`✅ ${parsed.history.length} linha(s) da planilha de carreira importada(s) para ${target.rank} ${target.nomeGuerra}!`);
          return;
        }
        mostrarToast('⚠️ Formato não suportado. Use .json (devolvido pelo anexo) ou .xlsx (planilha de carreira).');
      } catch (e) {
        mostrarToast(`⚠️ Erro ao importar arquivo: ${e?.message || e}`);
      }
    }

    // --- 24.4 MATRIZ DE CURSOS & IMPRESSÃO CONTROLE DE BUSCA A4 ---
    function abrirModalMatrizCursosSecao() {
      renderizarModalMatrizCursosSecao();
      document.getElementById('secCursosBackdrop').classList.add('open');
    }

    function renderizarModalMatrizCursosSecao() {
      const box = document.getElementById('secCursosModalBody');
      if (!box) return;
      const q = (document.getElementById('secCursosSearch')?.value || '').trim().toLowerCase();
      const cat = document.getElementById('secCursosCat')?.value || 'ALL';
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      const flat = [];
      secPeople.forEach(p => {
        const prof = garantirPerfilSecaoMilitar(p);
        (prof.courses || []).forEach(c => {
          if (cat !== 'ALL' && c.category !== cat) return;
          const hay = `${p.rank} ${p.nomeGuerra} ${c.name} ${c.category} ${c.institution} ${c.year}`.toLowerCase();
          if (q && !hay.includes(q)) return;
          flat.push({ p, c });
        });
      });

      const rows = flat.length ? flat.map(({ p, c }) => `
        <tr>
          <td><strong>${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}</strong><div style="font-size:0.68rem;color:var(--text-muted);">${escapeHtml(p.circle)}</div></td>
          <td><strong>${escapeHtml(c.name)}</strong></td>
          <td><span class="badge badge-info">${escapeHtml(c.category || 'Geral')}</span></td>
          <td>${escapeHtml(c.institution || '—')}</td>
          <td class="mono">${escapeHtml(c.year || '—')}${c.hours ? ` • ${escapeHtml(c.hours)}h` : ''}</td>
        </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:18px;">Nenhum curso encontrado com esse filtro.</td></tr>`;

      box.innerHTML = `
        <div class="adest-toolbar">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <input id="secCursosSearch" class="inline-input" style="width:230px;" type="text" value="${escapeHtml(q)}" placeholder="🔍 Buscar curso, sigla ou militar..." oninput="renderizarModalMatrizCursosSecao()" />
            <select id="secCursosCat" class="inline-input" style="width:190px;" onchange="renderizarModalMatrizCursosSecao()">
              <option value="ALL" ${cat === 'ALL' ? 'selected' : ''}>Todas as categorias</option>
              ${SEC122_CURSO_CATS.map(ct => `<option value="${escapeHtml(ct)}" ${cat === ct ? 'selected' : ''}>${escapeHtml(ct)}</option>`).join('')}
            </select>
            <span class="badge badge-info">${flat.length} curso(s)</span>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-success" onclick="copiarRelatorioCursosSecao()">📋 Copiar Relatório</button>
            <button type="button" class="btn btn-xs btn-info" onclick="exportarCursosSecaoXls()">📊 Exportar .XLS</button>
          </div>
        </div>
        <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
          <table class="data-table">
            <thead><tr><th>Militar (Antiguidade)</th><th>Curso / Qualificação</th><th>Categoria</th><th>OM / Instituição</th><th>Ano / CH</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    }

    function copiarRelatorioCursosSecao() {
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember && !militarEstaBloqueadoOficial(p));
      const lines = [`RELAÇÃO DE CURSOS E QUALIFICAÇÕES — SEÇÃO CH-12.2 (${new Date().toLocaleDateString('pt-BR')})`, ''];
      secPeople.forEach((p, idx) => {
        const crs = garantirPerfilSecaoMilitar(p).courses || [];
        const txt = crs.length ? crs.map(c => `${c.name}${c.year ? ` (${c.year})` : ''}`).join('; ') : 'Sem cursos lançados';
        lines.push(`${idx + 1}. ${p.rank} ${p.nomeGuerra}: ${txt}`);
      });
      copiarTexto(lines.join('\n'), '📋 Relação de cursos da Seção CH-12.2 copiada!');
    }

    function exportarCursosSecaoXls() {
      if (typeof exportarCursosSecaoXlsx === 'function') { exportarCursosSecaoXlsx(); return; }
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember && !militarEstaBloqueadoOficial(p));
      let rows = '';
      secPeople.forEach(p => {
        const crs = garantirPerfilSecaoMilitar(p).courses || [];
        if (!crs.length) {
          rows += `<tr><td>${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}</td><td>${escapeHtml(p.circle)}</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>`;
        } else {
          crs.forEach(c => {
            rows += `<tr><td>${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}</td><td>${escapeHtml(p.circle)}</td><td>${escapeHtml(c.name)}</td><td>${escapeHtml(c.category || '')}</td><td>${escapeHtml(c.institution || '')}</td><td>${escapeHtml(c.year || '')}</td></tr>`;
          });
        }
      });
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><table border="1"><thead><tr><th>Militar</th><th>Círculo</th><th>Curso</th><th>Categoria</th><th>OM/Instituição</th><th>Ano</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
      baixarArquivo(`Cursos_Secao_CH122_${formatDateISO(new Date())}.xls`, html, 'application/vnd.ms-excel;charset=utf-8');
      mostrarToast('📊 Planilha de cursos exportada!');
    }

    function imprimirControleBuscaSecaoA4() {
      const allSec = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      const lockedOff = allSec.filter(p => militarEstaBloqueadoOficial(p)).length;
      const secPeople = allSec.filter(p => !militarEstaBloqueadoOficial(p));
      if (!secPeople.length) {
        if (lockedOff) { exigirDesbloqueioOficiais(() => imprimirControleBuscaSecaoA4()); return; }
        mostrarToast('⚠️ Nenhum militar cadastrado na Seção CH-12.2.');
        return;
      }
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;" />` : '';
      const rows = secPeople.map((p, idx) => {
        const pr = garantirPerfilSecaoMilitar(p);
        const bday = calcularProximoAniversario(pr.birthDate);
        const fullAddr = montarEnderecoCompletoObj(pr) || pr.address || '—';
        return `<tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td><b>${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}</b><br/><span style="font-size:8pt;">${escapeHtml(p.nomeCompleto || '')}${p.nip ? ` • NIP ${escapeHtml(formatarMascaraNip(p.nip))}` : ''}</span></td>
          <td>${escapeHtml(bday ? bday.ddmm : '—')}<br/><span style="font-size:8pt;">Emb: ${escapeHtml(formatarDataBRCurta(pr.embarkDate))}${pr.cnhCategory ? ` • CNH ${escapeHtml(pr.cnhCategory)}` : ''}</span></td>
          <td>${escapeHtml(pr.phone || '—')}<br/><span style="font-size:8pt;">${escapeHtml(pr.emailZimbra || pr.emailPessoal || '')}</span></td>
          <td>${escapeHtml(fullAddr)}${pr.addressRef ? `<br/><span style="font-size:8pt;">Ref: ${escapeHtml(pr.addressRef)}</span>` : ''}</td>
          <td>${escapeHtml(pr.emergencyName || '—')}${pr.emergencyRelation ? ` (${escapeHtml(pr.emergencyRelation)})` : ''}<br/><span style="font-size:8pt;">${escapeHtml(pr.emergencyPhone || '')}</span></td>
          <td style="text-align:center;">${escapeHtml(pr.bloodType || '—')}</td>
        </tr>`;
      }).join('');
      document.getElementById('printArea').innerHTML = `
        <div style="font-family:Arial,sans-serif;color:#000;font-size:9pt;">
          <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:10px;">
            ${crest}
            <div>
              <div style="font-weight:700;font-size:11pt;">MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA</div>
              <div style="font-weight:900;font-size:11.5pt;color:#0369a1;">CH12.2 SEÇÃO DE SERVIÇO</div>
              <div style="font-weight:700;font-size:9.5pt;">CONTROLE DE BUSCA &amp; EFETIVO (Emitido em ${new Date().toLocaleDateString('pt-BR')})</div>
              ${lockedOff ? `<div style="font-size:8pt;color:#92400e;">🔒 ${lockedOff} Oficial(is) omitido(s) — área dos Oficiais bloqueada.</div>` : ''}
            </div>
          </div>
          <table style="width:100%;border-collapse:collapse;" border="1" cellpadding="5">
            <thead><tr style="background:#e2e8f0;"><th>#</th><th>Militar</th><th>Aniv. / Emb. / CNH</th><th>Telefone / E-mail</th><th>Endereço (Controle de Busca)</th><th>Contato de Emergência</th><th>Sangue</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
      window.print();
    }

    function imprimirFichaIndividualSecaoA4(personId) {
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!p) return;
      if (militarEstaBloqueadoOficial(p)) {
        exigirDesbloqueioOficiais(() => imprimirFichaIndividualSecaoA4(personId));
        return;
      }
      const pr = garantirPerfilSecaoMilitar(p);
      const isSt = calcularStatusIsMilitar(pr);
      const promoSt = calcularStatusPromocaoMilitar(pr);
      const fullAddr = montarEnderecoCompletoObj(pr) || pr.address || '—';
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" style="width:52px;height:52px;border-radius:50%;object-fit:cover;" />` : '';
      const photo = p.photoDataUrl ? `<img src="${p.photoDataUrl}" style="width:74px;height:74px;border-radius:8px;object-fit:cover;border:1px solid #333;" />` : '';
      const vacHtml = (pr.vacationPlans || []).map(vp => `<li><b>Férias ${escapeHtml(vp.year)} (${escapeHtml(vp.mode)}):</b> ${(vp.stages || []).map((st, i) => `${i + 1}ª etapa (${st.days}d): ${formatarDataBRCurta(st.startDate)} a ${formatarDataBRCurta(st.endDate)}`).join(' | ')}</li>`).join('');
      document.getElementById('printArea').innerHTML = `
        <div style="font-family:Arial,sans-serif;color:#000;font-size:9.5pt;line-height:1.4;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:12px;">
            <div style="display:flex;align-items:center;gap:10px;">${crest}<div><div style="font-weight:800;font-size:10pt;color:#0369a1;">CH12.2 SEÇÃO DE SERVIÇO — CHM</div><div style="font-weight:700;font-size:11pt;">FICHA INDIVIDUAL DO MILITAR</div><div>${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)} — ${escapeHtml(p.nomeCompleto || '')}${p.nip ? ` • NIP ${escapeHtml(formatarMascaraNip(p.nip))}` : ''}</div></div></div>
            ${photo}
          </div>
          <h4 style="margin:8px 0 4px;border-bottom:1px solid #999;">1. Controle de Busca &amp; Dados Pessoais</h4>
          <div><b>Nascimento:</b> ${escapeHtml(formatarDataBRCurta(pr.birthDate))} | <b>Embarque CHM:</b> ${escapeHtml(formatarDataBRCurta(pr.embarkDate))} | <b>Tipo Sanguíneo:</b> ${escapeHtml(pr.bloodType || '—')} | <b>Estado Civil:</b> ${escapeHtml(pr.maritalStatus || '—')}</div>
          <div><b>Telefone:</b> ${escapeHtml(pr.phone || '—')} | <b>Zimbra:</b> ${escapeHtml(pr.emailZimbra || '—')} | <b>E-mail Pessoal:</b> ${escapeHtml(pr.emailPessoal || '—')}</div>
          <div><b>CNH:</b> ${(pr.cnhHas === 'Sim' || pr.cnhHas === 'SIM' || pr.cnhCategory) ? `Sim (${escapeHtml(pr.cnhCategory || '—')}${pr.cnhExpiry ? ` • Val: ${formatarDataBRCurta(pr.cnhExpiry)}` : ''})` : ((pr.cnhHas === 'Não' || pr.cnhHas === 'NAO') ? 'Não possui' : '—')}</div>
          <div><b>Endereço:</b> ${escapeHtml(fullAddr)} ${pr.addressRef ? `(Ref.: ${escapeHtml(pr.addressRef)})` : ''}</div>
          <div><b>Emergência:</b> ${escapeHtml(pr.emergencyName || '—')} (${escapeHtml(pr.emergencyRelation || '—')}) — ${escapeHtml(pr.emergencyPhone || '—')}</div>
          <div><b>Religião:</b> ${escapeHtml(pr.religion || '—')} | <b>Time:</b> ${escapeHtml(pr.favoriteTeam || '—')} | <b>Instagram:</b> ${escapeHtml(pr.instagram || '—')}</div>
          <h4 style="margin:12px 0 4px;border-bottom:1px solid #999;">2. Carreira, Promoção &amp; Inspeção de Saúde</h4>
          <div><b>Última Promoção:</b> ${escapeHtml(formatarDataBRCurta(pr.lastPromoDate))} (${escapeHtml(pr.gradeYears || '—')} anos) | <b>Próx. Prev.:</b> ${escapeHtml(formatarDataBRCurta(promoSt.nextDate))} (${escapeHtml(promoSt.status)})</div>
          <div><b>Última IS:</b> ${escapeHtml(formatarDataBRCurta(pr.lastIsDate))} | <b>Vencimento IS:</b> ${escapeHtml(formatarDataBRCurta(isSt.expiryDate))} | <b>Iniciar Renovação (4m antes):</b> ${escapeHtml(formatarDataBRCurta(isSt.renewStartDate))}</div>
          <div><b>Último TAF:</b> ${escapeHtml(formatarDataBRCurta(pr.lastTafDate))} | <b>Dias de Mar:</b> ${escapeHtml(pr.seaDays || '—')} | <b>Cursos p/ Promoção:</b> ${escapeHtml(pr.requiredCourses || '—')}</div>
          <h4 style="margin:12px 0 4px;border-bottom:1px solid #999;">3. Férias por Etapas, Licenças &amp; Afastamentos</h4>
          <div><b>Observações Férias:</b> ${escapeHtml(pr.vacationNotes || '—')}</div>
          <ul>${vacHtml}${(pr.absences || []).map(a => `<li><b>${escapeHtml(a.type)}:</b> ${escapeHtml(formatarDataBRCurta(a.startDate))} a ${escapeHtml(formatarDataBRCurta(a.endDate || a.startDate))} ${a.notes ? `— ${escapeHtml(a.notes)}` : ''}</li>`).join('') || (!vacHtml ? '<li>Sem registros.</li>' : '')}</ul>
          <h4 style="margin:12px 0 4px;border-bottom:1px solid #999;">4. Cursos &amp; Qualificações</h4>
          <ul>${(pr.courses || []).map(c => `<li><b>${escapeHtml(c.name)}</b> (${escapeHtml(c.category || '')}${c.institution ? ` — ${escapeHtml(c.institution)}` : ''}${c.year ? `, ${escapeHtml(c.year)}` : ''})</li>`).join('') || '<li>Sem cursos registrados.</li>'}</ul>
        </div>`;
      window.print();
    }

    // =========================================================================
    // MÓDULO 25: LIXEIRA RECUPERÁVEL & MODO GUIA CONTEXTUAL ("PARA QUE SERVE?")
    // =========================================================================
    const SMM_TRASH_KEY = 'smm_lixeira_recuperavel_v1';
    const SMM_GUIDE_KEY = 'smm_modo_guia_ativo_v1';

    function carregarLixeiraSMM() {
      try {
        const arr = JSON.parse(localStorage.getItem(SMM_TRASH_KEY) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function salvarLixeiraSMM(list) {
      try { localStorage.setItem(SMM_TRASH_KEY, JSON.stringify((list || []).slice(0, 120))); } catch (e) {}
      atualizarBadgeLixeiraSMM();
    }

    function enviarParaLixeiraSMM({ tipo, titulo, detalhe = '', payload }) {
      const list = carregarLixeiraSMM();
      list.unshift({
        id: 'tr_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
        tipo: tipo || 'ITEM',
        titulo: titulo || 'Item excluído',
        detalhe: detalhe || '',
        deletedAt: new Date().toISOString(),
        payload: JSON.parse(JSON.stringify(payload || {}))
      });
      salvarLixeiraSMM(list);
    }

    function atualizarBadgeLixeiraSMM() {
      const n = carregarLixeiraSMM().length;
      ['secTrashCountBadge', 'cfgTrashBadge'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = String(n);
        el.className = n > 0 ? 'badge badge-warn' : 'badge badge-muted';
      });
    }

    function abrirModalLixeiraSMM() {
      renderizarModalLixeiraSMM();
      document.getElementById('smmTrashBackdrop')?.classList.add('open');
    }

    function renderizarModalLixeiraSMM() {
      const box = document.getElementById('smmTrashBody');
      if (!box) return;
      const list = carregarLixeiraSMM();
      if (!list.length) {
        box.innerHTML = `<div class="empty-state" style="padding:30px;">🗑️ A Lixeira está vazia. Tudo o que for excluído no sistema (militares, fichas, OS, arquivos, anexos, alertas CNPA, campos personalizados) aparecerá aqui para restauração rápida.</div>`;
        return;
      }
      const labels = {
        MILITAR: '👤 Militar',
        CAPACITACAO: '📋 Capacitação',
        OS: '📜 Ordem de Serviço',
        ARQUIVO_SECAO: '📂 Arquivo da Seção',
        CNPA: '🚨 Alerta CNPA',
        ANEXO_MILITAR: '📎 Anexo de Militar',
        CAMPO_EXTRA: '🧩 Campo Personalizado',
        ATENDIMENTO: '📦 Registro Atendimento'
      };
      box.innerHTML = `<div style="border:1px solid var(--border);border-radius:8px;overflow:auto;">
        <table class="data-table">
          <thead><tr><th>Tipo</th><th>Item Excluído</th><th>Detalhes</th><th>Excluído em</th><th>Ações</th></tr></thead>
          <tbody>${list.map(it => `<tr>
            <td><span class="badge badge-info">${escapeHtml(labels[it.tipo] || it.tipo)}</span></td>
            <td><strong>${escapeHtml(it.titulo)}</strong></td>
            <td style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(it.detalhe || '—')}</td>
            <td class="mono" style="font-size:0.72rem;white-space:nowrap;">${new Date(it.deletedAt).toLocaleString('pt-BR')}</td>
            <td style="white-space:nowrap;">
              <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="restaurarItemLixeiraSMM('${it.id}')">♻️ Restaurar</button>
              <button type="button" class="btn btn-xs btn-danger" onclick="excluirDefinitivoLixeiraSMM('${it.id}')" title="Apagar definitivamente">🔥</button>
            </td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`;
    }

    async function restaurarItemLixeiraSMM(trashId) {
      const list = carregarLixeiraSMM();
      const idx = list.findIndex(x => x.id === trashId);
      if (idx < 0) return;
      const item = list[idx];
      const p = item.payload;
      try {
        if (item.tipo === 'MILITAR' && p?.id) {
          if (!Array.isArray(adestData.people)) adestData.people = [];
          if (!adestData.people.some(x => x.id === p.id)) adestData.people.push(p);
          await salvarAdestNuvem();
          renderizarPainelAdestramento();
          if (typeof renderizarPainelSecaoCH122 === 'function') renderizarPainelSecaoCH122();
        } else if (item.tipo === 'CAPACITACAO' && p?.id) {
          if (!Array.isArray(adestData.sheets)) adestData.sheets = [];
          if (!adestData.sheets.some(x => x.id === p.id)) adestData.sheets.unshift(p);
          await salvarAdestNuvem();
          await publicarEspelhoPapeletaNuvem(p);
          renderizarPainelAdestramento();
        } else if (item.tipo === 'OS' && p?.id) {
          if (!Array.isArray(adestData.orders)) adestData.orders = [];
          if (!adestData.orders.some(x => x.id === p.id)) adestData.orders.unshift(p);
          await salvarAdestNuvem();
          renderizarPainelAdestramento();
        } else if (item.tipo === 'ARQUIVO_SECAO' && p?.id) {
          if (!Array.isArray(sectionData.files)) sectionData.files = [];
          if (!sectionData.files.some(x => x.id === p.id)) sectionData.files.unshift(p);
          await salvarDadosSecaoNuvem();
          renderizarWorkspaceSecao();
        } else if (item.tipo === 'CNPA' && p?.id) {
          const arch = carregarAcervoCnpa();
          if (!arch.items.some(x => x.id === p.id)) arch.items.unshift(p);
          arch.deletedIds = (arch.deletedIds || []).filter(id => id !== p.id);
          salvarAcervoCnpa(arch);
          renderizarAcervoCnpa();
          if (typeof renderizarCnpaSecao === 'function' && sectionUnlocked) renderizarCnpaSecao();
          atualizarBadgeAcervoCnpa();
        } else if (item.tipo === 'ANEXO_MILITAR' && p?.personId && p?.doc) {
          const mil = (adestData.people || []).find(x => x.id === p.personId);
          if (mil) {
            const prof = garantirPerfilSecaoMilitar(mil);
            if (!Array.isArray(prof.attachments)) prof.attachments = [];
            prof.attachments.unshift(p.doc);
            await salvarAdestNuvem();
            if (secFichaModalPersonId === mil.id) renderizarModalFichaSecaoCH122();
          }
        } else if (item.tipo === 'CAMPO_EXTRA' && p?.id) {
          if (!Array.isArray(adestData.customFields)) adestData.customFields = [];
          if (!adestData.customFields.some(x => x.id === p.id)) adestData.customFields.push(p);
          await salvarAdestNuvem();
          if (typeof renderizarModalCamposPersonalizados === 'function') renderizarModalCamposPersonalizados();
        } else if (item.tipo === 'ATENDIMENTO' && p?.id) {
          if (!Array.isArray(sectionData.clientStats)) sectionData.clientStats = [];
          if (!sectionData.clientStats.some(x => x.id === p.id)) sectionData.clientStats.unshift(p);
          await salvarDadosSecaoNuvem();
          if (typeof renderizarEstatisticasAtendimento === 'function') renderizarEstatisticasAtendimento();
        }
        list.splice(idx, 1);
        salvarLixeiraSMM(list);
        renderizarModalLixeiraSMM();
        mostrarToast(`♻️ "${item.titulo}" restaurado com sucesso!`);
      } catch (e) {
        mostrarToast(`⚠️ Erro ao restaurar: ${e?.message || e}`);
      }
    }

    function excluirDefinitivoLixeiraSMM(trashId) {
      const list = carregarLixeiraSMM();
      const it = list.find(x => x.id === trashId);
      if (!it) return;
      abrirConfirmacao('🔥 Exclusão Definitiva', `Apagar "${it.titulo}" definitivamente da Lixeira? Esta ação não poderá ser desfeita.`, () => {
        if (it.tipo === 'ARQUIVO_SECAO' && it.payload?.docKey && cloudSyncCfg?.url && cloudSyncCfg?.anonKey) {
          fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(it.payload.docKey)}`, {
            method: 'DELETE',
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey)
          }).catch(() => {});
        }
        salvarLixeiraSMM(list.filter(x => x.id !== trashId));
        renderizarModalLixeiraSMM();
        mostrarToast('🔥 Item apagado definitivamente.');
      }, 'Apagar Definitivamente', true);
    }

    function esvaziarLixeiraSMM() {
      const list = carregarLixeiraSMM();
      if (!list.length) { mostrarToast('A Lixeira já está vazia.'); return; }
      abrirConfirmacao('🧹 Esvaziar Lixeira', `Apagar definitivamente todos os ${list.length} item(ns) da Lixeira? Esta ação não pode ser desfeita.`, () => {
        salvarLixeiraSMM([]);
        renderizarModalLixeiraSMM();
        mostrarToast('🧹 Lixeira esvaziada.');
      }, 'Esvaziar Tudo', true);
    }

    // --- MODO GUIA CONTEXTUAL ("Para que serve?" em 100% das Abas, Campos, Filtros e Botões) ---
    const SMM_TAB_GUIDES = {
      navTabChecklist: { t: 'Aba Checklist 24h', d: 'Lista diária de todas as fainas do serviço SMM (07:30 às 07:30), LDM automático, ocorrências condicionais e BPMEs em vigor.' },
      navTabTransmissoes: { t: 'Aba Transmissões', d: 'Controle de transmissão das BPMEs, Meteoromarinha e Avisos via SIGAD, Datamet, Rádio CHM/BHMN, SafetyNET e Iridium com horários-recibo.' },
      navTabBandeiras: { t: 'Aba Sinais de Bandeira', d: 'Consulta e preparo dos Sinais de Bandeira para a BHMN (08:00 e 13:00), com previsão automática do dia seguinte.' },
      navTabPassagem: { t: 'Aba Passagem de Serviço', d: 'Monta a folha oficial A4 de Passagem de Serviço com equipe, escalas, sistemas, atrasos justificados e PDF da escala.' },
      navTabRamais: { t: 'Aba Ramais', d: 'Agenda rápida de ramais e telefones operacionais do CHM, estações rádio, chefia e TI — editável e sincronizada.' },
      navTabLimpeza: { t: 'Aba Escala de Limpeza', d: 'Escala semanal de limpeza do andar compartilhado (CH-12, CH-13 e CH-30) pronta para imprimir em A4 e colar na geladeira da copa.' },
      secTabArquivos: { t: 'Aba Arquivos do Serviço', d: 'Acervo permanente organizado automaticamente por Pastas de Ano Civil → Mês (ex.: 2027 / 01_JANEIRO) e filtro de Trimestre SGQ.' },
      secTabAvisos: { t: 'Aba Comparação de Avisos', d: 'Executa a verificação quantitativa (FEID / IAAMT) cruzando Avisos de Mau Tempo emitidos com observações de navios (SHIP) e estações.' },
      secTabMeteoro: { t: 'Aba Comparação Meteoromarinha', d: 'Verifica o acerto das previsões 24h e 48h do boletim Meteoromarinha em todas as áreas da METAREA V.' },
      secTabCnpa: { t: 'Aba Alertas CNPA', d: 'Planilha visual, importação de alertas antigos e estatísticas de acerto dos Alertas CNPA (Baía de Guanabara) cruzados com METAR SBRJ e Boias.' },
      secTabAuditoria: { t: 'Aba Auditoria de Incorretos', d: 'Revisão técnica travada exclusivamente para contas autenticadas da Seção CH-12.2 para reclassificar e justificar itens incorretos.' },
      secTabGraficos: { t: 'Aba Gráficos SGQ', d: 'Gera gráficos e tabelas trimestrais, por área e por fenômeno (3D na tela, plano 2D ao copiar para o Word) com edição manual e rótulos editáveis.' },
      secTabComando: { t: 'Aba Painel Comando', d: 'Resumo executivo para a chefia: semáforo de metas, projeção preditiva de acertos, aprovações, produtividade, lições aprendidas e Apresentação Trimestral.' },
      secTabAtendimento: { t: 'Aba Atendimento ao Cliente', d: 'Busca rápida de Avisos, Meteoromarinha, Cartas Sinóticas, SHIP e CNPA por data/área, gera pacote .ZIP pronto para envio e registra estatísticas.' },
      secTabHistorico: { t: 'Aba Histórico Permanente', d: 'Consulta de todas as rodadas anteriores de comparação salvas na nuvem para auditoria e reabertura imediata.' },
      secTabTarefas: { t: 'Aba Admin & Sistema', d: 'Centraliza Pendências da Seção, Pastas do PC, Histórico de Regras, Auto-bloqueio por inatividade, Backup & Snapshots e Audit Log / Storage.' },
      secTabSecao122: { t: 'Aba Controle da Seção CH-12.2 (Dedicada)', d: 'Área exclusiva do efetivo da Seção CH-12.2: Controle de Busca, Carreira, Inspeção de Saúde (4m/3m/2m/10d), Férias, SITREP 09:30, Ausências, Anexos, Cursos e Senha dos Oficiais.' },
      secTabAdestramento: { t: 'Aba Capacitação & Efetivo SMM', d: 'Controla todo o efetivo habilitado/em formação para o serviço SMM, Ficha Única de Capacitação (Auxiliar + Supervisor), links mobile e gerador/leitor de OS.' },
      secTabUsuarios: { t: 'Aba Gestão de Usuários & Acessos', d: 'Permite ao Supervisor criar contas de Operadores e Supervisores, promover perfis, redefinir senhas e excluir acessos diretamente no sistema.' }
    };

    const SMM_INNER_TAB_GUIDES = {
      geral: { t: 'Pendências & Controle de Acesso', d: 'Lista de lembretes/atalhos da seção e configuração do tempo de auto-bloqueio por inatividade (padrão 60 min).' },
      pastas: { t: 'Pastas do PC / Rede', d: 'Vincula pastas do computador ou importa da rede/pendrive filtrando apenas os 4 tipos oficiais (Avisos, Meteoromarinha, SHIP e Cartas Sinóticas).' },
      regras: { t: 'Histórico de Regras', d: 'Registro cronológico de alterações nas regras de comparação, validações e parâmetros operacionais.' },
      backup: { t: 'Backup & Snapshots', d: 'Exportação e restauração segura de cópias de segurança da base da Seção CH-12.2.' },
      audit: { t: 'Audit Log & Storage', d: 'Trilha de auditoria imutável (quem alterou o quê e quando) e migração de anexos para o bucket privado Supabase Storage.' },
      executivo: { t: 'Visão Executiva', d: 'Semáforo de metas (85% Avisos / 95% Meteoromarinha), projeções preditivas e simulador de fechamento de ciclo.' },
      aprovacoes: { t: 'Aprovação Encarregado(a)', d: 'Fluxo de pareceres e validações rápidas submetidas ao Encarregado(a) da Seção (topo da lista) ou Oficial delegado / Supervisor autorizado.' },
      produtividade: { t: 'Produtividade', d: 'Volume de avisos, boletins, revisões e atendimentos executados pela equipe no período.' },
      licoes: { t: 'Lições Aprendidas', d: 'Banco de melhorias, não conformidades e aprendizados operacionais acumulados na Seção.' },
      apresentacao: { t: 'Apresentação Trimestral ao Comandante', d: 'Espaço reservado no Painel Comando para montar a apresentação trimestral do Chefe ao Comandante com comparações, gráficos SGQ e metas.' }
    };

    const SMM_FIELD_GUIDES = {
      // Operação / Checklist / BPME
      bpmeSearchInput: 'Filtra rapidamente as BPMEs em vigor ou no aguardo por nome do navio, solicitante, canal ou observação.',
      avisosEmitidosInput: 'Informe apenas os números dos Avisos de Mau Tempo emitidos neste turno (ex.: 630, 631, 632) para registro no resumo e passagem.',
      bpmeSol: 'Sigla da OM, navio ou órgão solicitante da BPME (ex.: NAOARO, NBHAES, ComOpNav).',
      bpmeName: 'Nome ou título identificador da BPME exibido no Checklist, no Controle de Transmissões e na Passagem de Serviço.',
      bpmeCat: 'Define o tipo da BPME: FIXA (permanente), ESPECIAL, SAR (busca e salvamento) ou AGUARDANDO início.',
      bpmeSigilo: 'Grau de sigilo da mensagem (Ostensivo, Reservado etc.) para orientação do canal de transmissão.',
      bpmeCanal: 'Meio oficial de envio da BPME (SIGAD, Datamet, E-mail Zimbra, Rádio CHM/BHMN etc.).',
      bpmeTargetCat: 'Categoria de destino onde a BPME deve entrar assim que atingir sua data/hora de início de vigência.',
      bpmeInicio: 'Data e hora (Zulu ou DD/MM/AAAA) em que a BPME entra em vigor (ex.: 041200Z/JAN/2027).',
      bpmeTermino: 'Data/hora de término da validade da BPME ou "ASD" (Até Segunda Determinação).',
      bpmeObs: 'Instruções especiais de elaboração ou anexos exigidos na BPME (ex.: Carta Sinótica 00Z e 12Z).',
      bpmeInControl: 'Quando marcado, inclui esta BPME automaticamente na tabela da aba Controle de Transmissões.',
      // Transmissões & Atrasos
      txDateInput: 'Data de referência do turno (serviço de 24h) exibida no Controle de Transmissões.',
      txMetaMet12: 'Horário e recibo SIGAD/Zimbra do boletim Meteoromarinha das 12Z (ex.: 12 – 15:37 O201545Z/DEZ/2026).',
      txMetaMet18: 'Horário de Envio SMM e DHG Envio Rádio do PORT 18 (até 23:30Z).',
      txMetaMet00: 'Horário e recibo do boletim Meteoromarinha das 00Z.',
      txSn1930Hora: 'Hora Zulu (HH:MM) da transmissão do Meteoromarinha/Avisos das 19:30Z via SafetyNET (Inmarsat-C).',
      txSn1930Id: 'Número de protocolo / ID retornado pelo terminal SafetyNET no envio das 19:30Z.',
      txIr1930Hora: 'Hora Zulu (HH:MM) da transmissão das 19:30Z via Iridium SafetyCast.',
      txIr1930Id: 'Identificador (ID) do recibo da transmissão das 19:30Z no sistema Iridium.',
      txIr1930Kb: 'Tamanho do arquivo transmitido via Iridium às 19:30Z (em KB) para conferência de integridade.',
      txSn0730Hora: 'Hora Zulu (HH:MM) da transmissão das 07:30Z via SafetyNET (Inmarsat-C).',
      txSn0730Id: 'Número de protocolo / ID do recibo SafetyNET da transmissão das 07:30Z.',
      txIr0730Hora: 'Hora Zulu (HH:MM) da transmissão das 07:30Z via Iridium SafetyCast.',
      txIr0730Id: 'Identificador (ID) do recibo Iridium da transmissão das 07:30Z.',
      txIr0730Kb: 'Tamanho do arquivo transmitido via Iridium às 07:30Z (em KB).',
      txMetaRioRadio: 'Registro dos horários Zulu de transmissão via Estação Rádio da Marinha no Rio de Janeiro (12Z e 00Z).',
      txMetaAvisos: 'Números dos Avisos de Mau Tempo transmitidos no período ou "NIL" quando não houver avisos.',
      delayRealHoraInput: 'Se o envio ocorreu no prazo e você apenas marcou depois, informe aqui a hora real (HH:MM Z) para remover o alerta de atraso.',
      delayReasonText: 'Justificativa técnica do atraso fora do horário limite — inserida automaticamente na Folha A4 de Passagem de Serviço.',
      // Sinais de Bandeira
      flagDate: 'Data para a qual os Sinais de Bandeira serão içados na BHMN (normalmente o dia seguinte).',
      cFlag08Tempo: 'Condição de tempo prevista para as 08:00 (define a bandeira superior de tempo).',
      cFlag08Dir: 'Direção predominante do vento prevista para as 08:00.',
      cFlag08Int: 'Intensidade do vento prevista para as 08:00 (define o galhardete/bandeira correspondente).',
      cFlag13Tempo: 'Condição de tempo prevista para as 13:00.',
      cFlag13Dir: 'Direção predominante do vento prevista para as 13:00.',
      cFlag13Int: 'Intensidade do vento prevista para as 13:00.',
      // Passagem de Serviço, Escala, Avarias, Ramais e Limpeza
      psDateStart: 'Data de início do serviço de 24 horas que está sendo encerrado/passado.',
      psDateEnd: 'Data de término do serviço de 24 horas (dia seguinte ao início).',
      psPassaAnalistaDia: 'Militar que está passando o serviço na função de Analista Dia.',
      psPassaOperadorDia: 'Militar que está passando o serviço na função de Operador / Auxiliar.',
      psPassaAnalistaNoite: 'Militar que está passando o serviço na função de Analista Noite.',
      psPassaPrevisor: 'Oficial Previsor que está passando o serviço.',
      psAssumeAnalistaDia: 'Militar que está assumindo o serviço na função de Analista Dia.',
      psAssumeOperadorDia: 'Militar que está assumindo o serviço na função de Operador / Auxiliar.',
      psAssumeAnalistaNoite: 'Militar que está assumindo o serviço na função de Analista Noite.',
      psAssumePrevisor: 'Oficial Previsor que está assumindo o serviço.',
      scaleImportYear: 'Ano de referência usado ao colar linhas de escala que não tragam os 4 dígitos do ano.',
      scaleImportMode: 'Define se a escala colada substitui apenas os dias informados ou mescla por função (Praças / Previsores).',
      scaleQuickPaste: 'Cole aqui as linhas copiadas do PDF ou planilha da Escala de Serviço — o sistema interpreta datas, Praças e Previsores automaticamente.',
      scaleMonthFilter: 'Filtra a tabela da escala exibida na tela por mês/ano.',
      psAtrasosInput: 'Resumo dos atrasos de transmissão justificados no turno (preenchido automaticamente pelo Controle de Transmissões).',
      avariaDescInput: 'Descrição curta de equipamento, rede ou sistema com falha/avaria para acompanhamento entre turnos.',
      avariaDueDateInput: 'Prazo previsto ou data de abertura/acompanhamento da avaria.',
      psObsDiaInput: 'Novidades, ocorrências relevantes e recados operacionais do turno — espelhados automaticamente na Folha A4 e no Resumo Central.',
      psOrdensPermInput: 'Ordens permanentes e orientações fixas que devem permanecer visíveis em todas as passagens de serviço.',
      ramaisSearchInput: 'Busca instantânea por nome do setor, OM, estação rádio ou número de ramal.',
      ramalNomeInput: 'Nome da OM, setor ou contato para cadastrar na lista sincronizada de ramais.',
      ramalNumInput: 'Número do ramal interno ou telefone de contato.',
      ramalCatInput: 'Grupo/categoria para organizar o ramal na agenda (CHM, Rádio, Chefia, TI etc.).',
      ramalObsInput: 'Observação complementar sobre horário de atendimento ou uso do ramal.',
      limpezaOrderSelect: 'Ordem de rodízio semanal entre os 3 setores do andar (CH-12, CH-13 e CH-30).',
      limpezaPeriodSelect: 'Período abrangido pela tabela da Escala de Limpeza (trimestre, semestre ou ano).',
      limpezaYearSelect: 'Ano de referência da Escala de Limpeza gerada para impressão A4.',
      limpezaRegrasInput: 'Regras e combinados exibidos no rodapé da folha A4 fixada na geladeira da copa.',
      // Alertas CNPA
      cnpaNumInput: 'Número sequencial do Alerta CNPA — todos os fenômenos marcados abaixo compartilham este mesmo número.',
      cnpaEmitidoInput: 'Data de emissão do Alerta CNPA no formato DD/MM/AAAA.',
      cnpaDescPlanilha: 'Texto consolidado dos fenômenos para a planilha oficial de Alertas CNPA (gerado automaticamente, editável se necessário).',
      cnpaChuvaOn: 'Ativa o bloco de Chuva Intensa neste Alerta CNPA.',
      cnpaChuvaDi: 'Data de início da vigência do alerta de Chuva.',
      cnpaChuvaHi: 'Hora de início da vigência do alerta de Chuva.',
      cnpaChuvaDf: 'Data de término da vigência do alerta de Chuva.',
      cnpaChuvaHf: 'Hora de término da vigência do alerta de Chuva.',
      cnpaChuvaInt: 'Intensidade prevista da Chuva (ex.: Forte, Muito Forte).',
      cnpaVisibilidadeOn: 'Ativa o bloco de Baixa Visibilidade / Nevoeiro neste Alerta CNPA.',
      cnpaVisibilidadeDi: 'Data de início da vigência do alerta de Baixa Visibilidade.',
      cnpaVisibilidadeHi: 'Hora de início da vigência do alerta de Baixa Visibilidade.',
      cnpaVisibilidadeDf: 'Data de término da vigência do alerta de Baixa Visibilidade.',
      cnpaVisibilidadeHf: 'Hora de término da vigência do alerta de Baixa Visibilidade.',
      cnpaVisibilidadeInt: 'Faixa de visibilidade prevista (ex.: < 1000 m).',
      cnpaVentoOn: 'Ativa o bloco de Vento Forte / Rajadas neste Alerta CNPA.',
      cnpaVentoDi: 'Data de início da vigência do alerta de Vento.',
      cnpaVentoHi: 'Hora de início da vigência do alerta de Vento.',
      cnpaVentoDf: 'Data de término da vigência do alerta de Vento.',
      cnpaVentoHf: 'Hora de término da vigência do alerta de Vento.',
      cnpaVentoInt: 'Intensidade/rajada prevista do Vento (em nós ou km/h).',
      cnpaVentoDir: 'Direção predominante prevista do Vento (ex.: S/SW).',
      cnpaRessacaOn: 'Ativa o bloco de Ressaca / Mar Grosso na Baía de Guanabara.',
      cnpaRessacaDi: 'Data de início da vigência do alerta de Ressaca.',
      cnpaRessacaHi: 'Hora de início da vigência do alerta de Ressaca.',
      cnpaRessacaDf: 'Data de término da vigência do alerta de Ressaca.',
      cnpaRessacaHf: 'Hora de término da vigência do alerta de Ressaca.',
      cnpaRessacaInt: 'Altura de onda prevista para a Ressaca (em metros).',
      cnpaRessacaDir: 'Direção de chegada das ondas de Ressaca (ex.: S/SE).',
      cnpaNextNumSetting: 'Define manualmente o próximo número sequencial de Alerta CNPA caso precise sincronizar com a numeração oficial.',
      cnpaFilterYear: 'Filtra o acervo de Alertas CNPA pelo ano selecionado.',
      cnpaFilterMonth: 'Filtra o acervo de Alertas CNPA pelo mês selecionado.',
      cnpaArchiveSearch: 'Busca rápida no acervo de Alertas CNPA por número, data, fenômeno ou evidência.',
      secCnpaNextNumSetting: 'Próximo número sequencial de Alerta CNPA configurado na Área Exclusiva.',
      secCnpaFilterYear: 'Filtra os Alertas CNPA e estatísticas na Área Exclusiva por ano.',
      secCnpaFilterMonth: 'Filtra os Alertas CNPA na Área Exclusiva por mês.',
      secCnpaSearch: 'Busca nos Alertas CNPA da Área Exclusiva por número, data ou observação.',
      // Alertas, Voz, Histórico, Configurações, Sync, Chat, Mural, Login
      alertNoteInput: 'Anotação opcional registrada junto à confirmação/conclusão deste alerta de faina.',
      briefingVoiceSelect: 'Escolhe a voz em português do Brasil usada na leitura falada do briefing/resumo.',
      historyDatePicker: 'Seleciona uma data anterior para consultar o histórico salvo de checklists e transmissões daquele turno.',
      inlineInputField: 'Digite o valor solicitado e pressione Enter ou clique em confirmar.',
      cfgGuideModeEnabled: 'Liga ou desliga o Modo Guia: bolinhas "?" nos campos de formulário e balão explicativo ao passar o mouse em filtros e botões.',
      cfgShiftStart: 'Horário de início do serviço de 24 horas (padrão 07:30) usado como referência para todas as fainas do dia.',
      cfgSoundMode: 'Escolhe o tipo de alerta sonoro das fainas (voz falada, bipe discreto ou silencioso).',
      cfgHandoverTime: 'Horário em que o painel centralizado de Passagem de Serviço abre automaticamente para conferência final.',
      cfgHandoverEnabled: 'Ativa ou desativa a abertura automática do resumo de Passagem de Serviço no horário configurado.',
      cfgThemeSelect: 'Alterna a paleta de cores visual do sistema (DHN Escuro, Marinha Claro, Noturno etc.).',
      cfgVoiceGender: 'Preferência de timbre de voz (feminina ou masculina) para os avisos falados.',
      cfgVoiceRate: 'Velocidade da fala nos alertas sonoros e leitura de resumos.',
      cfgSimcostaKey: 'Chave opcional x-api-key do portal SiMCosta/FURG para consultar dados ao vivo das boias oceânicas.',
      cfgSimcostaBuoys: 'IDs das boias SiMCosta monitoradas (ex.: 12,14) para cruzamento com CNPA e Apoio Meteo.',
      cfgLdmAutoMark: 'Quando ativo, marca automaticamente os envios de LDM nos horários configurados abaixo.',
      cfgLdm0: '1º horário programado para conferência/envio da Lista de Dados Meteorológicos (LDM).',
      cfgLdm1: '2º horário programado para conferência/envio da LDM.',
      cfgLdm2: '3º horário programado para conferência/envio da LDM.',
      cfgLdm3: '4º horário programado para conferência/envio da LDM.',
      newTaskTime: 'Horário limite (HH:MM) da nova faina personalizada a incluir no Checklist 24h.',
      newTaskTitle: 'Nome curto da nova faina a adicionar ao Checklist diário.',
      newTaskDesc: 'Instrução prática ou passo a passo exibido para o operador executar a faina.',
      newTaskVerb: 'Ação principal da faina (Enviar, Conferir, Verificar etc.) usada nos alertas falados.',
      syncTerminalInput: 'Apelido identificador deste computador (ex.: PC Analista 1) exibido nos logs e na presença online.',
      syncRoomInput: 'Identificador da sala compartilhada no Supabase (padrão: smm-chm-principal).',
      syncSupabaseUrl: 'Endereço oficial do projeto Supabase onde o sistema salva e sincroniza os dados.',
      syncSupabaseKey: 'Chave pública (anon key) do Supabase — o acesso real aos dados é protegido por login individual + RLS.',
      syncPinInput: 'Campo legado mantido apenas para referência; o acesso hoje é protegido por conta individual no Supabase Auth.',
      chatSearchInput: 'Pesquisa mensagens antigas no Chat da Equipe por palavra-chave ou nome do remetente.',
      chatSenderName: 'Seu posto/graduação e nome de guerra exibidos nas mensagens enviadas no Chat.',
      chatSenderRole: 'Função que você está exercendo no serviço atual (Previsor, Analista, Operador, Supervisor).',
      chatMsgInput: 'Digite a mensagem para a equipe (Enter envia • Shift+Enter quebra linha • Ctrl+V cola prints diretamente).',
      chatUrgentChk: 'Marca a mensagem como URGENTE com destaque visual e alerta sonoro para os demais terminais.',
      muralAutorInput: 'Posto e nome de quem está publicando o recado fixo no Mural da Equipe.',
      muralPrioSelect: 'Nível de prioridade do recado no Mural (Normal, Atenção ou Urgente).',
      muralExpDate: 'Data opcional de expiração após a qual o recado pode ser arquivado.',
      muralTextoInput: 'Texto do recado interno compartilhado entre todos os turnos no Mural da Equipe.',
      muralPinChk: 'Fixa o recado permanentemente no topo do Mural até ser desfixado.',
      authLoginEmail: 'Seu e-mail de acesso cadastrado pela Seção CH-12.2 no Supabase Auth.',
      authLoginPass: 'Senha individual da sua conta (Operador de Serviço ou Supervisor CH-12.2).',
      authKeepLogged: 'Mantém sua sessão ativa neste computador; desmarque em computadores compartilhados.',
      svcUpDate: 'Data de referência padrão usada apenas se algum arquivo anexado não trouxer a data no nome nem no texto.',
      sectionPinInput: 'Campo de desbloqueio da Área Exclusiva (o acesso oficial ocorre automaticamente para contas com perfil Supervisor).',
      // Área Exclusiva — Arquivos, Avisos, Meteoromarinha, Auditoria, Gráficos, Atendimento, Histórico, Admin
      secFilterTri: 'Filtra os arquivos pelo Trimestre SGQ (1º TRI DEZ–FEV, 2º TRI MAR–MAI, 3º TRI JUN–AGO, 4º TRI SET–NOV).',
      secFilterMonth: 'Filtra a lista de arquivos por uma subpasta específica de Ano / Mês (sincronizado com os botões de pasta).',
      secFilterCat: 'Filtra os arquivos por categoria oficial (Avisos, Meteoromarinha, SHIP, Detalhe de Serviço, Carta Sinótica ou Rodadas).',
      secFilesSearch: 'Busca arquivos por número do aviso, nome original/padronizado, pasta destino ou quem enviou.',
      secAvisosPeriod: 'Mês/Ano de referência da comparação quantitativa de Avisos de Mau Tempo (IAAMT).',
      secAvisosAllFiles: 'Quando marcado, inclui todos os avisos e mensagens SHIP disponíveis no acervo para o período; desmarque para restringir ao mês.',
      secAvisosAreaFilter: 'Filtra o resultado da comparação de Avisos por Área METAREA V (Alfa, Bravo, Charlie, Delta, Sul Oceânica etc.).',
      secAvisosVereditoFilter: 'Filtra a tabela de comparação por veredito (CORRETO, ACEITÁVEL, INCORRETO ou NÃO OBSERVADO).',
      secAvisosSearch: 'Busca rápida na tabela de comparação por número do aviso, fenômeno ou previsor.',
      secMeteoroPeriod: 'Mês/Ano de referência da comparação do boletim Meteoromarinha (24H e 48H).',
      secMeteoroAllFiles: 'Quando marcado, cruza todos os boletins Meteoromarinha e SHIP disponíveis no banco para montar a comparação.',
      secMeteoroPrazoFilter: 'Filtra o resultado da comparação Meteoromarinha entre previsão de 24H e previsão de 48H.',
      secMeteoroAreaFilter: 'Filtra os resultados de Meteoromarinha por Área METAREA V.',
      secMeteoroPrevFilter: 'Filtra a tabela por resultado da avaliação (CORRETO, ACEITÁVEL, INCORRETO etc.).',
      secMeteoroSearch: 'Busca na tabela de Meteoromarinha por data, área ou analista.',
      secAuditModuleFilter: 'Alterna a Auditoria de Incorretos entre Avisos (IAAMT), Meteoromarinha ou visão unificada.',
      secAuditTriFilter: 'Filtra os itens pendentes/revisados da Auditoria por Trimestre SGQ.',
      secAuditStatusFilter: 'Filtra entre itens ainda pendentes (INCORRETO) e itens já revisados pela Seção CH-12.2.',
      secAuditPeriodFilter: 'Filtra os registros da Auditoria por mês/ano específico.',
      secAuditAreaFilter: 'Filtra a Auditoria por Área da METAREA V.',
      secAuditSearch: 'Busca na Auditoria por número de aviso, data, causa diagnóstica ou fonte observacional.',
      secGrafTriFilter: 'Seleciona qual Trimestre SGQ exibir nos gráficos e tabelas (ou o ciclo anual completo).',
      secGrafMonthFilter: 'Filtra os gráficos SGQ para um mês específico dentro do ano selecionado.',
      secCliDateFrom: 'Data inicial do período solicitado pelo cliente / OM no Atendimento ao Cliente.',
      secCliDateTo: 'Data final do período solicitado pelo cliente / OM.',
      secCliChkAvisos: 'Inclui Avisos de Mau Tempo na busca e no pacote .ZIP de atendimento.',
      secCliChkMeteoro: 'Inclui boletins Meteoromarinha na busca e no pacote .ZIP de atendimento.',
      secCliChkShip: 'Inclui observações de navios (Mensagens SHIP) na busca e no pacote .ZIP.',
      secCliChkCartas: 'Inclui Cartas Sinóticas do período no pacote .ZIP.',
      secCliArea: 'Filtra os documentos do Atendimento ao Cliente por uma área marítima específica.',
      secCliSearch: 'Refina a pesquisa do cliente por número do aviso, fenômeno ou horário sinótico (00Z/12Z).',
      secCliRequester: 'Nome do solicitante, OM ou número do protocolo — registrado automaticamente nas Estatísticas da Central de Atendimento.',
      secCliMasterChk: 'Marca ou desmarca todos os arquivos listados na pesquisa para baixar em pacote .ZIP de uma vez.',
      secHistTypeFilter: 'Filtra o Histórico Permanente de rodadas por tipo (Avisos ou Meteoromarinha).',
      secNewTaskTitle: 'Título resumido da pendência ou lembrete interno da Seção CH-12.2.',
      secNewTaskUrl: 'Link ou caminho de referência opcional para abrir direto a partir da pendência.',
      secNewTaskDesc: 'Detalhes ou passos rápidos para concluir esta pendência da seção.',
      secIdleLockSelect: 'Define após quantos minutos sem mexer no sistema a Área Exclusiva e a Senha dos Oficiais são bloqueadas automaticamente (padrão: 60 min).',
      pcCfgYearScope: 'Controla a partir de qual ano a varredura de Pastas do PC lê os arquivos (o padrão "2026 em diante" inclui 2027, 2028... automaticamente).',
      pcCfgInterval: 'Intervalo em minutos para verificar automaticamente se chegaram novos arquivos nas pastas vinculadas deste computador.',
      pcCfgFixedTimes: 'Horários fixos diários (HH:MM separados por vírgula) em que o sistema verifica automaticamente as pastas vinculadas.',
      pcCfgAutoCompare: 'Quando marcado, dispara automaticamente a comparação de Avisos/Meteoromarinha assim que chegam arquivos novos.',
      // Efetivo, Capacitação, OS, Ficha CH-12.2, Usuários e Apresentação
      adestPersonNip: 'Número de Identificação Pessoal da Marinha no formato 00.0000.00 (obrigatório; os pontos entram sozinhos e evitam cadastros duplicados).',
      adestPersonCircle: 'Define se o militar é Oficial (Previsor / protegido pela Senha dos Oficiais na Seção) ou Praça (Supervisor).',
      adestPersonRank: 'Posto ou Graduação abreviada no padrão MB (ex.: CT, 1ºTen, SO, 1ºSG-HN, CB). Usado na ordenação hierárquica e na OS.',
      adestPersonNomeGuerra: 'Nome de guerra exibido nas tabelas, no SITREP diário das 09:30 e nos links enviados ao celular.',
      adestPersonNomeCompleto: 'Nome civil completo em maiúsculas, usado automaticamente na minuta da Ordem de Serviço (OS).',
      adestPersonIsSec: 'Marca este militar como integrante orgânico da Seção CH-12.2 (habilita Ficha Completa, SITREP 09:30, Carreira e Inspeção de Saúde).',
      adestPersonServesSmm: 'Indica que o militar concorre (ou está em adestramento) para a escala do Serviço Meteorológico Marinho (SMM).',
      adestPersonSecRole: 'Cargo ou incumbência desempenhada na Seção CH-12.2 (ex.: Encarregado, Supervisor, Previsor).',
      adestPersonOrigin: 'Seção ou divisão de origem do militar no CHM (ex.: CH-12.2, CH-13, CH-30).',
      adestPersonStatus: 'Situação atual do militar frente ao serviço SMM (Em Adestramento, Apto / Habilitado com OS, Afastado etc.).',
      adestPersonObs: 'Observações administrativas sobre o adestramento, previsão de conclusão ou restrições.',
      adestOsAlsoAttachCloud: 'Quando marcado, guarda também o PDF/imagem da OS importada na nuvem (Supabase Storage) vinculada ao militar.',
      adestOsPersonSelect: 'Seleciona o militar já cadastrado para preencher automaticamente os campos da Ordem de Serviço (OS).',
      adestOsStatus: 'Situação da Ordem de Serviço (Minuta em preparo, Assinada / Em Vigor ou Revogada).',
      adestOsNum: 'Número oficial da OS atribuído pela secretaria. Deixe em branco para gerar a minuta apenas com espaço para preenchimento.',
      adestOsYear: 'Ano de emissão da Ordem de Serviço (OS).',
      adestOsNup: 'Número Único de Protocolo do processo no SIGAD (ex.: 63998.002486/2026-01).',
      adestOsRank: 'Posto/Graduação do militar conforme constará no texto oficial da Ordem de Serviço.',
      adestOsNip: 'NIP do militar impresso na Ordem de Serviço (formato 00.0000.00).',
      adestOsNomeCompleto: 'Nome completo do militar impresso na Ordem de Serviço.',
      adestOsRole: 'Função para a qual o militar está sendo habilitado na OS (Previsor para Oficiais ou Supervisor para Praças).',
      adestOsEffDate: 'Data a partir da qual o militar fica oficialmente apto a concorrer à escala do SMM.',
      adestOsIssueDate: 'Data de assinatura/emissão da Ordem de Serviço pelo Comandante do CHM.',
      adestOsOiRef: 'Referência regulamentar da Ordem Interna (OI) citada no texto da OS.',
      adestOsDirName: 'Nome do Comandante / Diretor do CHM que assina a Ordem de Serviço.',
      adestOsDirRank: 'Posto e corpo do Comandante / Diretor do CHM.',
      adestOsDirTitle: 'Cargo do signatário (ex.: Diretor / Comandante).',
      adestOsDist: 'Lista de distribuição (OMs/divisões que recebem cópia da OS) impressa ao final do documento.',
      adestOsStripNipCloud: 'Opção de privacidade: oculta o NIP ao arquivar a cópia na nuvem se necessário.',
      adestOsAutoCreatePerson: 'Quando marcado, cadastra automaticamente o militar no Efetivo caso ainda não exista ao importar um PDF de OS.',
      adestOsAutoNomeGuerra: 'Nome de guerra sugerido automaticamente a partir do PDF da OS para cadastrar o militar.',
      sfBirthDate: 'Data de nascimento usada para exibir o controle de aniversariantes da Seção na Central de Alertas.',
      sfEmbarkDate: 'Data de apresentação/embarque no CHM — calcula automaticamente o tempo de embarque na OM.',
      sfPhone: 'Celular com DDD usado para abrir o WhatsApp direto com lembretes de prazos, IS e links da ficha.',
      sfEmailZimbra: 'Digite apenas o usuário antes do @ — o sistema completa @marinha.mil.br automaticamente.',
      sfEmailPessoal: 'E-mail pessoal alternativo do militar para contato ou cadastro de conta.',
      sfCnhCat: 'Categoria da Carteira Nacional de Habilitação do militar (A, B, AB, C, D ou E) para controle administrativo.',
      sfCnhExp: 'Data de validade da CNH — gera alerta automático quando estiver vencida ou próxima de vencer.',
      sfLastIs: 'Data da última Inspeção de Saúde (IS). Ao preencher, o sistema calcula automaticamente o vencimento (+3 anos) e dispara alertas em 4m, 3m, 2m e a cada 10 dias no último mês.',
      sfIsValYears: 'Validade padrão da Inspeção de Saúde (3 anos). Pode ser ajustada se o militar tiver validade especial.',
      sfLastPromo: 'Data da última promoção na carreira — combinada com o interstício (anos), calcula a data prevista da próxima promoção.',
      sfGradeYears: 'Tempo de interstício regulamentar no posto/graduação atual (em anos) para projeção da próxima promoção.',
      sfSeaDays: 'Quantidade acumulada de dias de mar para acompanhamento dos requisitos de carreira.',
      sfCep: 'Digite os 8 dígitos do CEP para preencher automaticamente Rua, Bairro, Cidade e UF via Correios/ViaCEP.',
      smmCropZoom: 'Controla o nível de ampliação (zoom) ao enquadrar a foto do militar no círculo do perfil.',
      sitrepAlertText: 'Texto pronto do SITREP diário das 09:30 consolidado com presenças pelo celular e afastamentos vigentes.',
      secUsrNewName: 'Posto/Graduação e nome de guerra do novo usuário (ex.: 1ºSG-HN Silva) — aparece na Auditoria e no Audit Log.',
      secUsrNewEmail: 'E-mail que o militar usará para fazer login individual no sistema.',
      secUsrNewPass: 'Senha inicial do novo usuário (mínimo 6 caracteres; use "🎲 Gerar" para criar uma senha forte).',
      secUsrNewRole: 'Define o nível de permissão: Operador (Área Comum do serviço) ou Supervisor (acesso total à Área Exclusiva CH-12.2 e Auditoria).',
      secUsrSearch: 'Busca usuários cadastrados por nome, e-mail ou perfil de acesso.',
      secUsrPwdNewInput: 'Nova senha (mínimo 6 caracteres) que substituirá imediatamente a senha atual da conta selecionada.',
      cmdApresNotesInput: 'Anote aqui os tópicos, ordem dos slides, gráficos e comparações observados na apresentação trimestral do Chefe ao Comandante.',
      adestQuickCircle: 'Define se o novo militar em capacitação é Praça (Supervisor / Auxiliar SMM) ou Oficial (Previsor SMM), escolhendo automaticamente a ficha certa.',
      adestQuickRank: 'Posto ou Graduação do militar que será capacitado (ex.: 1ºSG-HN, 2ºSG-HN, CB-HN, CT, 1ºTen).',
      adestQuickNomeGuerra: 'Nome de guerra do militar que receberá o link exclusivo de Capacitação no celular.',
      adestQuickPhone: 'Celular/WhatsApp opcional para já disparar o link exclusivo pelo WhatsApp em 1 clique.',
      adestQuickOrigin: 'Seção ou divisão de origem opcional do militar (ex.: CH-12.2, CH-13, CH-30).',
      secGeminiApiKeyInput: 'Chave gratuita da API Google Gemini (Google AI Studio) salva exclusivamente na sala restrita de Supervisores CH-12.2 (RLS).',
      cfgPredAvisosExpOn: 'Ativa o alerta automático antes que um Aviso de Mau Tempo expire sem renovação ou cancelamento.',
      cfgPredAvisosMin: 'Quantos minutos antes do vencimento (padrão: 120 min = 2h) o sistema deve avisar sobre um Aviso perto de expirar.',
      cfgPredCnpaDivOn: 'Ativa a vigilância automática de divergência entre METAR/SPECI (SBRJ/SBGL) e Alertas CNPA ativos na Baía de Guanabara.',
      cfgPredWindKt: 'Velocidade ou rajada de vento em nós (padrão: 25 kt) a partir da qual o sistema dispara alerta se não houver CNPA de Vento ativo.',
      cfgPredVisM: 'Visibilidade horizontal em metros (padrão: 1000 m) abaixo da qual o sistema dispara alerta se não houver CNPA de Baixa Visibilidade ativo.',
      aiBriefingOutputText: 'Texto gerado pela IA Google Gemini (gemini-helium) — revise ou edite livremente antes de copiar ou aplicar no sistema.',
      cfgSubMouraImpCanalV54: 'Canal da planilha atual do Sub Moura que será extraída (.ODS ou .XLSX): Auto-detectar, SafetyNET (INMARSAT) ou SafetyCast (IRIDIUM).',
      cfgSubMouraImpModoV54: 'Define se a importação preenche apenas campos vazios existentes no livro ou sobrescreve datas já lançadas.'
    };

    const SMM_CTRL_FRIENDLY_TITLES = {
      bpmeSearchInput: 'Filtro de BPMEs',
      secFilterTri: 'Filtro de Trimestre SGQ',
      secFilterMonth: 'Filtro de Mês / Subpasta',
      secFilterCat: 'Filtro de Categoria',
      secFilesSearch: 'Busca de Arquivos',
      secAvisosAreaFilter: 'Filtro de Área (Avisos)',
      secAvisosVereditoFilter: 'Filtro de Veredito (Avisos)',
      secAvisosSearch: 'Busca na Comparação de Avisos',
      secMeteoroPrazoFilter: 'Filtro de Prazo (24H / 48H)',
      secMeteoroAreaFilter: 'Filtro de Área (Meteoromarinha)',
      secMeteoroPrevFilter: 'Filtro de Resultado (Meteoromarinha)',
      secMeteoroSearch: 'Busca no Meteoromarinha',
      secAuditModuleFilter: 'Módulo da Auditoria SGQ',
      secAuditTriFilter: 'Trimestre da Auditoria SGQ',
      secAuditStatusFilter: 'Status da Auditoria SGQ',
      secAuditPeriodFilter: 'Mês da Auditoria SGQ',
      secAuditAreaFilter: 'Área da Auditoria SGQ',
      secAuditSearch: 'Busca na Auditoria SGQ',
      secGrafTriFilter: 'Trimestre dos Gráficos SGQ',
      secGrafMonthFilter: 'Mês dos Gráficos SGQ',
      cnpaFilterYear: 'Ano dos Alertas CNPA',
      cnpaFilterMonth: 'Mês dos Alertas CNPA',
      secCnpaFilterYear: 'Ano dos Alertas CNPA',
      secCnpaFilterMonth: 'Mês dos Alertas CNPA',
      secCliArea: 'Filtro de Área (Atendimento)',
      secHistTypeFilter: 'Tipo de Rodada (Histórico)',
      scaleMonthFilter: 'Mês da Escala de Serviço',
      smmQuickSearchInput: 'Busca Rápida Universal (Ctrl+K)',
      smmAiHelpInput: 'Pergunta ao Assistente de Ajuda IA'
    };

    function obterExplicacaoControleSMM(ctrl, labelEl = null) {
      if (!ctrl && !labelEl) return { title: 'Ajuda do Campo', text: '' };
      const id = String(ctrl?.id || '').trim();
      const rawLbl = String(
        labelEl?.textContent
        || (id ? document.querySelector(`label[for="${CSS?.escape ? CSS.escape(id) : id}"]`)?.textContent : '')
        || ctrl?.closest?.('.field')?.querySelector?.('label')?.textContent
        || ctrl?.getAttribute?.('aria-label')
        || ctrl?.getAttribute?.('placeholder')
        || ''
      ).replace(/\?/g, '').replace(/\*/g, '').replace(/^🔍\s*/, '').replace(/\s+/g, ' ').trim();

      const opt0 = (String(ctrl?.tagName || '').toLowerCase() === 'select' && ctrl?.options?.[0]?.textContent)
        ? String(ctrl.options[0].textContent).replace(/\(\d+\)/g, '').trim()
        : '';
      const title = (id && SMM_CTRL_FRIENDLY_TITLES[id])
        || rawLbl
        || (opt0 ? `Filtro: ${opt0}` : 'Campo do Sistema');
      const direct = (id && SMM_FIELD_GUIDES[id])
        || ctrl?.getAttribute?.('data-guide-text')
        || labelEl?.getAttribute?.('data-guide');
      if (direct) return { title, text: direct };

      // Prefixos dinâmicos gerados por tabelas e formulários dinâmicos
      if (id.startsWith('aud_cls_')) return { title: 'Classificação Revisada', text: 'Reclassificação técnica do item na Auditoria SGQ (CORRETO, ACEITÁVEL, NÃO OBSERVADO ou INCORRETO) — recalcula automaticamente IAAMT e Gráficos SGQ.' };
      if (id.startsWith('aud_jus_')) {
        const curVal = String(ctrl?.value || '').trim();
        if (curVal) return { title: 'Justificativa Técnica (conteúdo completo)', text: curVal };
        return { title: 'Justificativa Técnica', text: 'Motivo técnico objetivo que fundamenta a reclassificação deste item perante a auditoria do SGQ.' };
      }
      if (id.startsWith('aud_evi_')) {
        const curVal = String(ctrl?.value || '').trim();
        if (curVal) return { title: 'Evidência / Fonte (conteúdo completo)', text: curVal };
        return { title: 'Evidência / Fonte', text: 'Fonte comprobatória usada na revisão (ex.: ASCAT, Boia SiMCosta, Carta Sinótica, METAR/SPECI, Imagem de Satélite).' };
      }
      if (id.startsWith('aud_rev_')) return { title: 'Revisor CH-12.2', text: 'Identificação oficial do revisor CH-12.2 preenchida e travada automaticamente pela conta autenticada no sistema.' };
      if (/^sgq.*lbl|rotulo/i.test(id)) return { title: title || 'Rótulo do Gráfico SGQ', text: 'Personaliza o texto exibido no título ou legenda deste gráfico SGQ sem alterar os dados calculados.' };
      if (/^man_?sgq|manualSgq/i.test(id)) return { title: title || 'Valor Manual SGQ', text: 'Valor consolidado manual do trimestre SGQ para complementar períodos históricos.' };
      if (/^cf_|custom/i.test(id)) return { title: title || 'Campo Personalizado', text: `Campo personalizado da Ficha CH-12.2 (${title}) preenchido pelo militar ou Supervisor.` };
      if (/^sf[A-Z]/.test(id)) return { title: title || 'Ficha Individual CH-12.2', text: `Informação cadastral/administrativa da ficha individual do militar na Seção CH-12.2 (${title}).` };
      if (/^adest/i.test(id)) return { title: title || 'Capacitação & OS (SMM)', text: `Campo do controle de capacitação, efetivo ou Ordem de Serviço do SMM (${title}).` };
      if (/^secUsr/i.test(id)) return { title: title || 'Gestão de Usuários', text: `Campo de administração de contas e permissões do sistema (${title}).` };

      // Fallback universal inteligente: garante explicação útil para 100% dos campos
      const tipAttr = String(ctrl?.getAttribute?.('title') || '').trim();
      if (tipAttr && tipAttr.length >= 6) return { title, text: tipAttr };

      const tag = String(ctrl?.tagName || '').toLowerCase();
      const type = String(ctrl?.getAttribute?.('type') || '').toLowerCase();
      const ph = String(ctrl?.getAttribute?.('placeholder') || '').replace(/^🔍\s*/, '').trim();
      const alvo = rawLbl || ph || 'este item';

      if (tag === 'select') return { title, text: `Seleciona a opção desejada para "${alvo}" e atualiza automaticamente a visualização ou o registro.` };
      if (type === 'date') return { title, text: `Define a data de referência para "${alvo}".` };
      if (type === 'month') return { title, text: `Seleciona o mês e ano de referência para "${alvo}".` };
      if (type === 'time') return { title, text: `Define o horário (HH:MM) correspondente a "${alvo}".` };
      if (type === 'checkbox') return { title, text: `Ativa ou desativa a opção "${alvo}".` };
      if (type === 'search' || /^🔍/.test(String(ctrl?.getAttribute?.('placeholder') || ''))) {
        return { title: title || 'Busca / Filtro', text: `Filtra instantaneamente a lista na tela por "${ph || alvo}".` };
      }
      if (type === 'range') return { title, text: `Ajusta o nível/valor de "${alvo}" arrastando o controle.` };
      if (tag === 'textarea') return { title, text: `Campo de texto livre para registrar "${alvo}".` };
      return { title, text: `Informe "${alvo}"${ph && ph !== alvo ? ` (${ph})` : ''} para salvar ou filtrar neste módulo.` };
    }

    function obterEstadoModoGuiaSMM() {
      try {
        const raw = localStorage.getItem(SMM_GUIDE_KEY);
        return raw === null ? true : raw === '1';
      } catch (e) { return true; }
    }

    function sincronizarBotoesModoGuiaUI() {
      const on = obterEstadoModoGuiaSMM();
      const chk = document.getElementById('cfgGuideModeEnabled');
      if (chk) chk.checked = on;
      const topBtn = document.getElementById('btnTopGuideToggle');
      if (topBtn) {
        topBtn.classList.toggle('btn-info', on);
        topBtn.classList.toggle('btn-ghost', !on);
        topBtn.title = on
          ? 'Modo Guia ATIVO — clique para desligar as explicações dos campos'
          : 'Modo Guia DESLIGADO — clique para ativar as explicações de todos os campos';
      }
      const secBtn = document.getElementById('btnSecGuideToggle');
      if (secBtn) {
        secBtn.classList.toggle('btn-info', on);
        secBtn.classList.toggle('btn-ghost', !on);
        secBtn.textContent = on ? '❓ Guia: ON' : '❓ Guia: OFF';
        secBtn.title = on
          ? 'Modo Guia ATIVO — passe o mouse ou toque em qualquer campo/filtro/botão para ver para que serve (clique para desligar)'
          : 'Modo Guia DESLIGADO — clique para reativar as explicações';
      }
    }

    function alternarModoGuiaSMM(ativo) {
      const on = Boolean(ativo);
      try { localStorage.setItem(SMM_GUIDE_KEY, on ? '1' : '0'); } catch (e) {}
      document.body.classList.toggle('guide-mode-off', !on);
      sincronizarBotoesModoGuiaUI();
      if (!on) esconderTooltipGuiaSMM();
      else decorarAjudaCamposDOM(document);
      mostrarToast(on ? '❓ Modo Guia ATIVADO — todos os campos, filtros e botões exibem explicação.' : '✅ Modo Guia DESATIVADO — interface limpa.');
    }

    function mostrarTooltipGuiaSMM(title, text, anchorEl) {
      if (!obterEstadoModoGuiaSMM() || !text) return;
      const tip = document.getElementById('smmGuideTooltip');
      if (!tip || !anchorEl) return;
      tip.innerHTML = `<strong>❓ ${escapeHtml(title)}</strong><div>${escapeHtml(text)}</div>`;
      tip.classList.add('visible');
      tip.setAttribute('aria-hidden', 'false');
      const rect = anchorEl.getBoundingClientRect();
      const tw = tip.offsetWidth || 300;
      const th = tip.offsetHeight || 70;
      let left = Math.min(window.innerWidth - tw - 12, Math.max(10, rect.left + rect.width / 2 - tw / 2));
      let top = rect.bottom + 8;
      if (top + th > window.innerHeight - 10) top = Math.max(10, rect.top - th - 8);
      tip.style.left = `${Math.round(left)}px`;
      tip.style.top = `${Math.round(top)}px`;
    }

    function esconderTooltipGuiaSMM() {
      const tip = document.getElementById('smmGuideTooltip');
      if (!tip) return;
      tip.classList.remove('visible');
      tip.setAttribute('aria-hidden', 'true');
    }

    let smmGuideDecorating = false;
    let smmGuideDecorTimer = null;
    function decorarAjudaCamposDOM(root = document) {
      if (!obterEstadoModoGuiaSMM() || smmGuideDecorating) return;
      smmGuideDecorating = true;
      try {
        root.querySelectorAll('label').forEach(lbl => {
          if (lbl.querySelector('.smm-field-help')) return;
          if (lbl.closest('#adestPublicHost')) return; // Nunca alterar layout mobile público (?sitrep=1 / ?cadastro=1)
          if (lbl.closest('table')) return; // Tabelas usam balão no hover/toque para não poluir colunas estreitas
          const txtLimpo = lbl.textContent.replace(/\s+/g, ' ').trim();
          if (txtLimpo.length < 2) return;

          const forId = lbl.getAttribute('for');
          let ctrl = forId ? document.getElementById(forId) : null;
          if (!ctrl) {
            const fieldWrap = lbl.closest('.field');
            if (fieldWrap) ctrl = fieldWrap.querySelector('input:not([type="hidden"]):not([type="file"]), select, textarea');
          }
          if (!ctrl) {
            const inside = lbl.querySelector('input:not([type="hidden"]):not([type="file"]), select, textarea');
            if (inside) ctrl = inside;
          }
          if (!ctrl) return;
          const info = obterExplicacaoControleSMM(ctrl, lbl);
          if (!info.text) return;
          const span = document.createElement('span');
          span.className = 'smm-field-help';
          span.textContent = '?';
          span.setAttribute('data-guide-title', info.title || txtLimpo);
          span.setAttribute('data-guide-text', info.text);
          lbl.appendChild(span);
        });
      } finally {
        smmGuideDecorating = false;
      }
    }

    let smmGuideInitDone = false;
    function inicializarModoGuiaSMM() {
      document.body.classList.toggle('guide-mode-off', !obterEstadoModoGuiaSMM());
      sincronizarBotoesModoGuiaUI();
      const agendarDecorInicial = () => decorarAjudaCamposDOM(document);
      if (typeof requestIdleCallback === 'function') requestIdleCallback(agendarDecorInicial, { timeout: 700 });
      else setTimeout(agendarDecorInicial, 250);
      if (smmGuideInitDone) return;
      smmGuideInitDone = true;

      document.addEventListener('mouseover', ev => {
        if (!obterEstadoModoGuiaSMM()) return;
        const tgt = ev.target;
        if (!tgt || tgt.closest?.('#adestPublicHost')) return;
        if (tgt.closest?.('.sgq-chart-info-btn')) return;
        if (tgt.closest?.('.sgq-legend-item[data-sigla-body]')) return;
        const _thSigla = tgt.closest?.('table.excel-doc-table th, .sec-table th');
        if (_thSigla && Number(_thSigla.getAttribute('colspan') || 1) === 1 && typeof obterSignificadoSiglaSgq === 'function' && obterSignificadoSiglaSgq(_thSigla.textContent || '')) return;
        const audInp = tgt.closest?.('input[id^="aud_jus_"], input[id^="aud_evi_"]');
        if (audInp && String(audInp.value || '').trim()) return;

        const helpDot = tgt.closest?.('.smm-field-help');
        if (helpDot) {
          mostrarTooltipGuiaSMM(helpDot.getAttribute('data-guide-title') || 'Para que serve', helpDot.getAttribute('data-guide-text') || '', helpDot);
          return;
        }
        const tabBtn = tgt.closest?.('.nav-tab, #sectionWorkspaceBackdrop .section-ws-tabs .pill-btn, .sec-inner-tab, [data-guide-text]');
        if (tabBtn) {
          const gById = tabBtn.id && SMM_TAB_GUIDES[tabBtn.id];
          const innerKey = tabBtn.dataset?.tpanel || tabBtn.dataset?.cpanel || '';
          const gInner = innerKey && SMM_INNER_TAB_GUIDES[innerKey];
          const gTxt = tabBtn.getAttribute('data-guide-text');
          const gTitle = tabBtn.getAttribute('data-guide-title') || tabBtn.textContent.replace(/\d+/g, '').trim();
          if (gById) mostrarTooltipGuiaSMM(gById.t, gById.d, tabBtn);
          else if (gInner) mostrarTooltipGuiaSMM(gInner.t, gInner.d, tabBtn);
          else if (gTxt) mostrarTooltipGuiaSMM(gTitle, gTxt, tabBtn);
          return;
        }
        const ctrl = tgt.closest?.('input:not([type="hidden"]):not([type="file"]), select, textarea');
        if (ctrl && !ctrl.disabled) {
          const info = obterExplicacaoControleSMM(ctrl);
          if (info.text) mostrarTooltipGuiaSMM(info.title, info.text, ctrl);
          return;
        }
        const btn = tgt.closest?.('button[title]');
        if (btn && !btn.disabled) {
          const bTitle = btn.textContent.replace(/\s+/g, ' ').trim() || 'Botão de ação';
          const bDesc = btn.getAttribute('title');
          if (bDesc && bDesc.length >= 6) mostrarTooltipGuiaSMM(bTitle, bDesc, btn);
        }
      });

      document.addEventListener('mouseout', ev => {
        if (ev.target?.closest?.('.smm-field-help, .nav-tab, #sectionWorkspaceBackdrop .section-ws-tabs .pill-btn, .sec-inner-tab, [data-guide-text], input, select, textarea, button[title]')) {
          esconderTooltipGuiaSMM();
        }
      });

      // Suporte no celular (toque em campo de formulário mostra o balão sem bloquear digitação)
      document.addEventListener('focusin', ev => {
        if (!obterEstadoModoGuiaSMM()) return;
        const isTouch = window.matchMedia?.('(hover: none)')?.matches;
        if (!isTouch) return;
        const ctrl = ev.target?.closest?.('input:not([type="hidden"]):not([type="file"]), select, textarea');
        if (!ctrl || ctrl.closest('#adestPublicHost')) return;
        const info = obterExplicacaoControleSMM(ctrl);
        if (info.text) {
          mostrarTooltipGuiaSMM(info.title, info.text, ctrl);
          setTimeout(esconderTooltipGuiaSMM, 3800);
        }
      });

      document.addEventListener('keydown', esconderTooltipGuiaSMM, true);
      document.addEventListener('input', esconderTooltipGuiaSMM, true);
      document.addEventListener('scroll', esconderTooltipGuiaSMM, true);

      document.addEventListener('click', ev => {
        const helpDot = ev.target?.closest?.('.smm-field-help');
        if (helpDot) {
          ev.preventDefault();
          ev.stopPropagation();
          mostrarTooltipGuiaSMM(helpDot.getAttribute('data-guide-title') || 'Para que serve', helpDot.getAttribute('data-guide-text') || '', helpDot);
          setTimeout(esconderTooltipGuiaSMM, 5000);
        }
      });

      const smmGuidePendingRoots = new Set();
      const obs = new MutationObserver((mutations) => {
        if (!obterEstadoModoGuiaSMM() || smmGuideDecorating) return;
        let hasAdded = false;
        for (let i = 0; i < mutations.length; i++) {
          const mut = mutations[i];
          const tgt = mut.target;
          if (tgt && tgt.closest && tgt.closest('#scheduledList, #mmContent, #eventsList, #chatMessages, #toastWrap, #smmTaskProgressHud, #smmCompLiveMonitorV50, #smmCompLiveLogV50, #secAvisosKpis, #secMeteoroKpis, #secAvisosResultBody, #secMeteoroResultBody, #secAvisosProgress, #secMeteoroProgress, #secFilesBody, #secFilesTableBody, #secAtendBody, #secGraficosContainer, #secComandoContainer, #secAtendimentoContainer, #subMouraSheetsBody, #smmManualBackdropV64, #viewSinotica, #smmChart3dTooltipV65, #smmGuideTooltip, #clockLocal, #clockZulu')) {
            continue;
          }
          const added = mut.addedNodes;
          for (let j = 0; j < added.length; j++) {
            const node = added[j];
            if (!node || node.nodeType !== 1) continue;
            if (node.tagName === 'LABEL' || (node.querySelector && node.querySelector('label'))) {
              smmGuidePendingRoots.add(node.tagName === 'LABEL' ? (node.parentElement || node) : node);
              hasAdded = true;
            }
          }
        }
        if (!hasAdded && !smmGuidePendingRoots.size) return;
        if (smmGuideDecorTimer) clearTimeout(smmGuideDecorTimer);
        smmGuideDecorTimer = setTimeout(() => {
          smmGuideDecorTimer = null;
          const batch = Array.from(smmGuidePendingRoots);
          smmGuidePendingRoots.clear();
          batch.forEach(r => {
            if (r && r.isConnected) decorarAjudaCamposDOM(r);
          });
        }, 350);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }

    // =========================================================================
    // MÓDULO 26: XLSX NATIVO OOXML, METAR/SPECI+TAF+DEFESA CIVIL, ESTATÍSTICAS
    // ATENDIMENTO, RÓTULOS EDITÁVEIS SGQ E ACERVO HISTÓRICO CNPA
    // =========================================================================

    // --- 26.1 GERADOR DE PLANILHA .XLSX REAL (OOXML VIA ZIP NATIVO) ---
    function colIndexParaExcelLetra(idx) {
      let s = '', n = idx + 1;
      while (n > 0) {
        const r = (n - 1) % 26;
        s = String.fromCharCode(65 + r) + s;
        n = Math.floor((n - 1) / 26);
      }
      return s;
    }

    function gerarBlobXlsxNativo(sheets) {
      const enc = new TextEncoder();
      const safeSheets = (Array.isArray(sheets) && sheets.length ? sheets : [{ name: 'Dados', rows: [['Sem dados']] }]).map((sh, i) => ({
        name: String(sh.name || `Aba_${i + 1}`).replace(/[\[\]\*\?\/\\:]/g, ' ').trim().slice(0, 31) || `Aba_${i + 1}`,
        rows: Array.isArray(sh.rows) ? sh.rows : []
      }));

      const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${safeSheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('\n  ')}
</Types>`;

      const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

      const wbXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${safeSheets.map((sh, i) => `<sheet name="${escapeXmlText(sh.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('\n    ')}
  </sheets>
</workbook>`;

      const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${safeSheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('\n  ')}
  <Relationship Id="rId${safeSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

      const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1B365D"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
  </cellXfs>
</styleSheet>`;

      const entries = [
        { path: '[Content_Types].xml', bytes: enc.encode(contentTypes), date: new Date() },
        { path: '_rels/.rels', bytes: enc.encode(rootRels), date: new Date() },
        { path: 'xl/workbook.xml', bytes: enc.encode(wbXml), date: new Date() },
        { path: 'xl/_rels/workbook.xml.rels', bytes: enc.encode(wbRels), date: new Date() },
        { path: 'xl/styles.xml', bytes: enc.encode(stylesXml), date: new Date() }
      ];

      safeSheets.forEach((sh, si) => {
        const colWidths = [];
        const rowsXml = sh.rows.map((row, rIdx) => {
          const cells = (Array.isArray(row) ? row : []).map((val, cIdx) => {
            const strVal = val === null || val === undefined ? '' : String(val);
            colWidths[cIdx] = Math.min(48, Math.max(colWidths[cIdx] || 10, strVal.length + 3));
            const ref = `${colIndexParaExcelLetra(cIdx)}${rIdx + 1}`;
            const stAttr = rIdx === 0 ? ' s="1"' : ' s="0"';
            if (typeof val === 'number' && Number.isFinite(val)) {
              return `<c r="${ref}"${stAttr}><v>${val}</v></c>`;
            }
            return `<c r="${ref}" t="inlineStr"${stAttr}><is><t>${escapeXmlText(strVal)}</t></is></c>`;
          }).join('');
          return `<row r="${rIdx + 1}">${cells}</row>`;
        }).join('');
        const colsXml = colWidths.length
          ? `<cols>${colWidths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
          : '';
        const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${colsXml}
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;
        entries.push({ path: `xl/worksheets/sheet${si + 1}.xml`, bytes: enc.encode(sheetXml), date: new Date() });
      });

      const zipBlob = gerarBlobZip(entries);
      return new Blob([zipBlob], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    }

    function baixarPlanilhaXlsxNativo(fileName, sheets) {
      const blob = gerarBlobXlsxNativo(sheets);
      const safeName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = safeName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 8000);
      if (typeof arquivarPlanilhaGeradaAutomaticamenteSMM === 'function') {
        setTimeout(() => arquivarPlanilhaGeradaAutomaticamenteSMM(safeName, blob, blob.type).catch(() => {}), 80);
      }
    }

    // --- 26.2 APOIO METEO: METAR/SPECI CODIFICADO, ALERTA AUTOMÁTICO DE PERIGO, TAF & DEFESA CIVIL RJ ---
    const METEO_DANGER_ACK_KEY = 'smm_meteo_danger_ack_v1';
    let meteoDangerCurrentHash = '';
    let meteoMonitorTimer = null;

    function analisarPerigoMetarSpeci(lines) {
      const perigos = [];
      (lines || []).forEach(raw => {
        const line = String(raw || '').trim();
        if (!line) return;
        const stM = line.match(/\b(SB[A-Z]{2})\b/);
        const st = stM ? stM[1] : 'RJ';
        const motivos = [];
        if (/^SPECI\b/i.test(line)) motivos.push('Boletim Especial SPECI publicado (mudança significativa)');
        if (/\b(\+|-|VC)?(TSRA|TSGR|TSGS|TSSN|TS)\b/.test(line)) motivos.push('Trovoada / Tempestade (TS)');
        if (/\bSQ\b/.test(line)) motivos.push('Linha de Instabilidade / Rajada Súbita (SQ)');
        if (/\b(\+)?FC\b/.test(line)) motivos.push('Nuvem Funil / Tornado (FC)');
        if (/\+(RA|SHRA|DZ|TSRA)\b/.test(line)) motivos.push('Chuva Forte (+RA / +SHRA)');
        if (/\b(GR|GS)\b/.test(line)) motivos.push('Granizo (GR / GS)');
        if (/\b(CB|TCU)\b/.test(line)) motivos.push('Nuvens Cumulonimbus / Convectivas (CB)');
        if (/\bWS\b/.test(line)) motivos.push('Tesoura de Vento / Wind Shear (WS)');
        if (/\b(FG|FZFG|MIFG|BCFG|PRFG)\b/.test(line)) motivos.push('Nevoeiro / Baixa Visibilidade (FG)');
        const windM = line.match(/\b(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?KT\b/);
        if (windM) {
          const spd = parseInt(windM[2], 10) || 0;
          const gst = parseInt(windM[3] || '0', 10) || 0;
          if (gst >= 25) motivos.push(`Rajada de vento forte: ${gst} kt (${windM[0]})`);
          else if (spd >= 25) motivos.push(`Vento sustentado forte: ${spd} kt (${windM[0]})`);
        }
        const visM = line.match(/\b(\d{3}|VRB)\d{2,3}(?:G\d{2,3})?KT(?:\s+\d{3}V\d{3})?\s+(\d{4})\b/);
        if (visM) {
          const vis = parseInt(visM[2], 10);
          if (!isNaN(vis) && vis <= 1500) motivos.push(`Visibilidade restrita: ${vis} metros`);
        }
        if (motivos.length) {
          perigos.push({ station: st, raw: line, motivos });
        }
      });
      return perigos;
    }

    function exibirAlertaPerigoMeteoNaTela(perigos, defesaCivilCrit = []) {
      if ((!perigos || !perigos.length) && (!defesaCivilCrit || !defesaCivilCrit.length)) return;
      // Deduplica METARs e alertas da Defesa Civil / INMET antes de renderizar
      const seenPer = new Set();
      const perigosUniq = (perigos || []).filter(p => {
        const k = String(p?.raw || `${p?.station}|${(p?.motivos || []).join(',')}`).trim();
        if (!k || seenPer.has(k)) return false;
        seenPer.add(k);
        return true;
      });
      const seenDc = new Set();
      const dcUniq = (defesaCivilCrit || []).filter(d => {
        const k = `${String(d?.descricao || '').trim().toUpperCase()}|${String(d?.municipios || '').trim().toUpperCase()}|${String(d?.vigencia || '').trim().toUpperCase()}`;
        if (seenDc.has(k)) return false;
        seenDc.add(k);
        return true;
      });

      const hashStr = [
        ...perigosUniq.map(p => p.raw),
        ...dcUniq.map(d => `${d.id || d.descricao || ''}|${d.vigencia || d.inicio || ''}`)
      ].join('||');
      try {
        if (sessionStorage.getItem(METEO_DANGER_ACK_KEY) === hashStr) return;
      } catch (e) {}
      meteoDangerCurrentHash = hashStr;
      const body = document.getElementById('meteoDangerBody');
      if (!body) return;

      const metarHtml = perigosUniq.map(p => `
        <div class="smm-danger-alert-card">
          <div class="smm-alert-card-title">✈️ ${escapeHtml(p.station)} — ${escapeHtml(p.motivos.join(' • '))}</div>
          <code class="smm-metar-code-pill">${escapeHtml(p.raw)}</code>
        </div>`).join('');

      const dcHtml = dcUniq.map(d => `
        <div class="smm-warn-alert-card">
          <div class="smm-alert-card-title">🚨 Defesa Civil / INMET (${escapeHtml(d.severidade || 'Alerta')}) — ${escapeHtml(d.descricao || 'Evento Severo RJ')}</div>
          <div class="smm-alert-card-sub">${escapeHtml(d.municipios || 'Rio de Janeiro / Niterói')} • Vigência: ${escapeHtml(d.vigencia || '')}</div>
        </div>`).join('');

      body.innerHTML = `
        <div style="font-size:0.84rem;color:var(--text);">
          O monitoramento automático identificou <b>situação de perigo meteorológico</b> na área do Rio de Janeiro / Baía de Guanabara. Avalie emissão/atualização de <b>Alerta CNPA</b> ou <b>Aviso de Mau Tempo</b>:
        </div>
        ${metarHtml}
        ${dcHtml}`;
      abrirAlertaMeteoComAutoFechamentoSMM(6000);
      tocarSomAlerta();
      enviarNotificacaoDesktop('🚨 PERIGO METEOROLÓGICO — SMM/CHM', (perigos[0]?.motivos?.[0] || defesaCivilCrit[0]?.descricao || 'Verifique METAR/SPECI e Defesa Civil'));
    }

    let _smmMeteoAutoCloseTimer = null;
    let _smmMeteoCountdownTimer = null;
    let _smmMeteoAutoFrozen = false;
    let _smmMeteoRemainingMs = 0;
    let _smmMeteoOpenedAtMs = 0;

    function cancelarAutoFechamentoAlertaMeteoSMM() {
      if (_smmMeteoAutoCloseTimer) { clearTimeout(_smmMeteoAutoCloseTimer); _smmMeteoAutoCloseTimer = null; }
      if (_smmMeteoCountdownTimer) { clearInterval(_smmMeteoCountdownTimer); _smmMeteoCountdownTimer = null; }
      _smmMeteoAutoFrozen = false;
      _smmMeteoRemainingMs = 0;
      _smmMeteoOpenedAtMs = 0;
      const card = document.getElementById('meteoDangerCard');
      if (card) card.classList.remove('is-frozen');
      const bar = document.getElementById('meteoDangerAutoBar');
      if (bar) {
        bar.classList.remove('is-running', 'is-frozen');
        bar.style.animationDuration = '';
        bar.style.animationPlayState = '';
      }
    }

    function iniciarContagemAlertaMeteoSMM(duracaoMs = 6000, resetBar = true) {
      const ms = Math.max(1000, Number(duracaoMs || 6000));
      if (_smmMeteoAutoCloseTimer) { clearTimeout(_smmMeteoAutoCloseTimer); _smmMeteoAutoCloseTimer = null; }
      if (_smmMeteoCountdownTimer) { clearInterval(_smmMeteoCountdownTimer); _smmMeteoCountdownTimer = null; }
      _smmMeteoAutoFrozen = false;
      _smmMeteoRemainingMs = ms;
      _smmMeteoOpenedAtMs = Date.now();

      const bd = document.getElementById('meteoDangerBackdrop');
      if (!bd) return;
      const card = document.getElementById('meteoDangerCard');
      if (card) card.classList.remove('is-frozen');

      const totalSec = Math.max(1, Math.ceil(ms / 1000));
      let rem = totalSec;
      const cd = document.getElementById('meteoDangerCountdown');
      if (cd) {
        cd.className = 'badge badge-danger';
        cd.textContent = `Fecha em ${rem}s • clique p/ congelar`;
        cd.title = 'Clique em qualquer área do alerta para congelar e ler com calma';
      }

      const bar = document.getElementById('meteoDangerAutoBar');
      if (bar) {
        if (resetBar) {
          bar.classList.remove('is-running', 'is-frozen');
          bar.style.animationPlayState = '';
          void bar.offsetWidth;
          bar.style.animationDuration = `${ms}ms`;
          bar.classList.add('is-running');
          bar.style.animationPlayState = 'running';
        } else {
          bar.classList.remove('is-frozen');
          bar.style.animationPlayState = 'running';
        }
      }

      _smmMeteoCountdownTimer = setInterval(() => {
        rem = Math.max(0, rem - 1);
        if (cd) cd.textContent = rem > 0 ? `Fecha em ${rem}s • clique p/ congelar` : 'Fechando...';
      }, 1000);

      _smmMeteoAutoCloseTimer = setTimeout(() => {
        cancelarAutoFechamentoAlertaMeteoSMM();
        if (typeof fecharModal === 'function') fecharModal('meteoDangerBackdrop');
        else bd.classList.remove('open');
      }, ms);
    }

    function abrirAlertaMeteoComAutoFechamentoSMM(duracaoMs = 6000) {
      const ms = Math.max(1000, Number(duracaoMs || 6000));
      cancelarAutoFechamentoAlertaMeteoSMM();
      const bd = document.getElementById('meteoDangerBackdrop');
      if (!bd) return;
      bd.classList.add('open');
      iniciarContagemAlertaMeteoSMM(ms, true);
    }

    function congelarAlertaMeteoParaLeituraSMM(ev) {
      if (ev && ev.target && typeof ev.target.closest === 'function') {
        if (ev.target.closest('button, a, input, select, textarea, #meteoDangerCountdown')) return;
      }
      if (_smmMeteoAutoFrozen || !_smmMeteoAutoCloseTimer) return;
      const elapsed = Math.max(0, Date.now() - _smmMeteoOpenedAtMs);
      _smmMeteoRemainingMs = Math.max(1000, _smmMeteoRemainingMs - elapsed);
      clearTimeout(_smmMeteoAutoCloseTimer);
      _smmMeteoAutoCloseTimer = null;
      if (_smmMeteoCountdownTimer) {
        clearInterval(_smmMeteoCountdownTimer);
        _smmMeteoCountdownTimer = null;
      }
      _smmMeteoAutoFrozen = true;

      const card = document.getElementById('meteoDangerCard');
      if (card) card.classList.add('is-frozen');
      const bar = document.getElementById('meteoDangerAutoBar');
      if (bar) {
        bar.style.animationPlayState = 'paused';
        bar.classList.add('is-frozen');
      }
      const cd = document.getElementById('meteoDangerCountdown');
      if (cd) {
        cd.className = 'badge badge-warn';
        cd.textContent = '📌 Congelado — leia com calma';
        cd.title = 'Alerta congelado. Clique neste selo para retomar a contagem ou use ✕ / Ciente para fechar.';
      }
    }

    function alternarCongelamentoAlertaMeteoBadgeSMM(ev) {
      if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
      if (_smmMeteoAutoFrozen) {
        iniciarContagemAlertaMeteoSMM(Math.max(2000, _smmMeteoRemainingMs), false);
      } else {
        congelarAlertaMeteoParaLeituraSMM(null);
      }
    }

    if (typeof window !== 'undefined') {
      window.abrirAlertaMeteoComAutoFechamentoSMM = abrirAlertaMeteoComAutoFechamentoSMM;
      window.cancelarAutoFechamentoAlertaMeteoSMM = cancelarAutoFechamentoAlertaMeteoSMM;
      window.congelarAlertaMeteoParaLeituraSMM = congelarAlertaMeteoParaLeituraSMM;
      window.alternarCongelamentoAlertaMeteoBadgeSMM = alternarCongelamentoAlertaMeteoBadgeSMM;
    }

    function confirmarCientePerigoMeteo() {
      cancelarAutoFechamentoAlertaMeteoSMM();
      try { if (meteoDangerCurrentHash) sessionStorage.setItem(METEO_DANGER_ACK_KEY, meteoDangerCurrentHash); } catch (e) {}
      fecharModal('meteoDangerBackdrop');
      mostrarToast('✅ Alerta meteorológico registrado como ciente.');
    }

    async function buscarMetarSpeciCodificado() {
      const stations = ['SBRJ', 'SBGL', 'SBSC', 'SBJR'];
      // 1) VATSIM ICAO METAR/SPECI (texto oficial real com CORS aberto!)
      try {
        const r = await smmFetchComTimeoutIntegral(`https://metar.vatsim.net/${stations.join(',')}`, {}, 10000);
        if (r.ok) {
          const txt = (await r.text()).trim();
          const lines = txt.split(/\r?\n/).map(s => s.trim()).filter(l => /\bSB[A-Z]{2}\b/.test(l));
          if (lines.length) return { ok: true, source: 'ICAO / METAR Oficial ao vivo', lines };
        }
      } catch (e) {}
      // 2) Fallback NOAA AviationWeather
      try {
        const r2 = await smmFetchComTimeoutIntegral(`https://aviationweather.gov/api/data/metar?ids=${stations.join(',')}&format=raw`, {}, 10000);
        if (r2.ok) {
          const txt = (await r2.text()).trim();
          const lines = txt.split(/\r?\n/).map(s => s.trim()).filter(l => /\bSB[A-Z]{2}\b/.test(l));
          if (lines.length) return { ok: true, source: 'NOAA AviationWeather', lines };
        }
      } catch (e) {}
      return { ok: false, source: '', lines: [] };
    }

    async function buscarTafOficial() {
      // Projeção operacional 24h estilo TAF (SBRJ / SBGL) via Open-Meteo (CORS aberto, zero erro de console) + acesso direto REDEMET/NOAA
      try {
        const r2 = await smmFetchComTimeoutIntegral('https://api.open-meteo.com/v1/forecast?latitude=-22.9105&longitude=-43.1631&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation_probability,precipitation,weather_code&wind_speed_unit=kn&timezone=America%2FSao_Paulo&forecast_days=2', {}, 10000);
        if (r2.ok) {
          const j = await r2.json();
          const h = j.hourly || {};
          const nowIso = `${formatDateISO(new Date())}T${pad2(new Date().getHours())}:00`;
          let idx0 = (h.time || []).findIndex(t => t >= nowIso);
          if (idx0 < 0) idx0 = 0;
          const blocks = [0, 6, 12, 18].map(off => {
            const k = idx0 + off;
            if (!h.time?.[k]) return '';
            const hr = String(h.time[k]).slice(11, 16);
            const dir = String(Math.round(h.wind_direction_10m?.[k] || 0)).padStart(3, '0');
            const spd = pad2(Math.round(h.wind_speed_10m?.[k] || 0));
            const gst = (h.wind_gusts_10m?.[k] || 0) > (h.wind_speed_10m?.[k] || 0) + 5 ? `G${pad2(Math.round(h.wind_gusts_10m[k]))}` : '';
            const pp = h.precipitation_probability?.[k] ?? 0;
            const mm = Number(h.precipitation?.[k] || 0).toFixed(1);
            return `FM+${off}h (${hr}P): ${dir}${spd}${gst}KT • Prob.Chuva ${pp}% (${mm}mm/h)`;
          }).filter(Boolean);
          return { ok: true, source: 'TAF Sintético 24h SBRJ/SBGL (Open-Meteo • Link REDEMET oficial ao lado)', raw: `SBRJ/SBGL — Tendência 24h (estilo TAF):\n${blocks.join('\n')}` };
        }
      } catch (e) {}
      return { ok: false, source: '', raw: '' };
    }

    async function atualizarDefesaCivilRJ(avisar = false) {
      const box = document.getElementById('meteoDefesaCivilBox');
      const bdg = document.getElementById('meteoDefesaCivilBadge');
      const critList = [];
      try {
        const r = await smmFetchComTimeoutIntegral('https://apiprevmet3.inmet.gov.br/avisos/ativos', {}, 10000);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const data = await r.json();
        const allRaw = [...(data?.hoje || []), ...(data?.futuro || [])];
        const seenAllDc = new Set();
        const all = allRaw.filter(av => {
          const k = `${String(av?.descricao || '').trim().toUpperCase()}|${String(av?.data_inicio || '').trim()}|${String(av?.hora_inicio || '').trim()}|${String(av?.data_fim || '').trim()}|${String(av?.hora_fim || '').trim()}`;
          if (seenAllDc.has(k)) return false;
          seenAllDc.add(k);
          return true;
        });
        const rjAlerts = all.filter(av => {
          const hay = normTxtSemAcento(`${av.estados || ''} ${av.municipios || ''} ${av.regioes || ''}`).toUpperCase();
          return hay.includes('RIO DE JANEIRO') || hay.includes('NITEROI') || hay.includes('(RJ)') || /\bRJ\b/.test(hay);
        });
        if (!rjAlerts.length) {
          if (bdg) { bdg.textContent = '✅ Sem Alertas Severos RJ'; bdg.className = 'badge badge-success'; }
          if (box) box.innerHTML = `<div style="color:var(--success);font-weight:700;">✅ Nenhum alerta meteorológico severo ativo no INMET/Defesa Civil para Niterói e Estado do Rio de Janeiro neste momento.</div>`;
        } else {
          const hasRed = rjAlerts.some(a => /grande\s+perigo|vermelho/i.test(`${a.severidade} ${a.aviso_cor}`));
          const hasOrg = rjAlerts.some(a => /perigo(?!\s+potencial)|laranja/i.test(`${a.severidade} ${a.aviso_cor}`));
          if (bdg) {
            bdg.textContent = `🚨 ${rjAlerts.length} Alerta(s) RJ`;
            bdg.className = hasRed ? 'badge badge-danger' : (hasOrg ? 'badge badge-warn' : 'badge badge-info');
          }
          if (box) {
            box.innerHTML = rjAlerts.map(av => {
              const sev = String(av.severidade || 'Alerta');
              const isCrit = /grande\s+perigo|vermelho/i.test(`${sev} ${av.aviso_cor}`);
              const isOrg = !isCrit && /perigo(?!\s+potencial)|laranja/i.test(`${sev} ${av.aviso_cor}`);
              const col = isCrit ? 'var(--danger)' : 'var(--warn)';
              const bg = isCrit ? 'var(--danger-soft)' : 'var(--warn-soft)';
              const hitNitRj = /niteroi|rio de janeiro/i.test(normTxtSemAcento(av.municipios || ''));
              const vig = `${av.data_inicio || ''} ${av.hora_inicio || ''} até ${av.data_fim || ''} ${av.hora_fim || ''}`.trim();
              if (isCrit || (isOrg && hitNitRj)) {
                critList.push({ id: av.id, severidade: sev, descricao: av.descricao, municipios: hitNitRj ? 'Niterói / Rio de Janeiro e Região' : 'Áreas do Estado do RJ', vigencia: vig });
              }
              return `<div style="border-left:4px solid ${col};background:${bg};border-radius:7px;padding:7px 10px;margin-bottom:6px;">
                <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                  <strong style="color:${col};">${escapeHtml(av.descricao || 'Alerta Meteorológico')} — ${escapeHtml(sev)}</strong>
                  ${hitNitRj ? '<span class="badge badge-danger">📍 Inclui Niterói / Capital RJ</span>' : '<span class="badge badge-info">Estado do RJ</span>'}
                </div>
                <div style="font-size:0.72rem;color:var(--text);margin-top:2px;"><b>Vigência:</b> ${escapeHtml(vig)}</div>
                ${Array.isArray(av.riscos) && av.riscos.length ? `<div style="font-size:0.71rem;color:var(--text-muted);margin-top:2px;">${escapeHtml(av.riscos.slice(0, 2).join(' • '))}</div>` : ''}
              </div>`;
            }).join('');
          }
        }
        if (avisar) mostrarToast('🚨 Alertas da Defesa Civil / INMET RJ atualizados!');
      } catch (e) {
        if (bdg) { bdg.textContent = '🔗 Portais Diretos RJ'; bdg.className = 'badge badge-info'; }
        if (box) box.innerHTML = `<div>ℹ️ Consulta automática indisponível nesta rede — utilize os botões diretos abaixo para <b>Defesa Civil de Niterói</b>, <b>Alerta Rio</b>, <b>COR-RJ</b> e <b>INMET Alertas RJ</b>.</div>`;
      }
      return critList;
    }

    async function atualizarMetarTafDefesaCivil(checkPopup = true) {
      const metarEl = document.getElementById('meteoMetarBox');
      const alertChip = document.getElementById('meteoMetarAlertChip');
      const tafEl = document.getElementById('meteoTafBox');
      const tafBdg = document.getElementById('meteoTafBadge');

      const [metarRes, tafRes, dcCrit] = await Promise.all([
        buscarMetarSpeciCodificado(),
        buscarTafOficial(),
        atualizarDefesaCivilRJ(false)
      ]);

      let perigos = [];
      if (metarRes.ok && metarRes.lines.length) {
        window.smmUltimoMetarSpeciCacheV48 = metarRes.lines.find(l => /SBRJ/i.test(l)) || metarRes.lines[0] || '';
        perigos = analisarPerigoMetarSpeci(metarRes.lines);
        if (alertChip) {
          alertChip.textContent = perigos.length ? `🚨 ${perigos.length} PERIGO(S) DETECTADO(S)` : '✅ Sem Perigo no METAR';
          alertChip.className = perigos.length ? 'badge badge-danger' : 'badge badge-success';
        }
        if (metarEl) {
          metarEl.innerHTML = metarRes.lines.map(l => {
            const p = perigos.find(x => x.raw === l);
            return `<div style="padding:4px 6px;margin-bottom:4px;border-radius:5px;${p ? 'background:rgba(239,68,68,0.18);border-left:3px solid #ef4444;color:#fff;' : 'background:rgba(255,255,255,0.03);'}">
              <div class="mono" style="font-size:0.74rem;font-weight:${p ? '800' : '600'};word-break:break-word;">${escapeHtml(l)}</div>
              ${p ? `<div style="font-size:0.70rem;color:#fca5a5;margin-top:2px;">⚠️ ${escapeHtml(p.motivos.join(' • '))}</div>` : ''}
            </div>`;
          }).join('') + `<div style="font-size:0.67rem;color:var(--text-dim);margin-top:3px;">Fonte: ${escapeHtml(metarRes.source)} • Atualizado às ${formatTimeHM(new Date())}</div>`;
        }
      } else if (alertChip) {
        alertChip.textContent = 'Fallback Local';
        alertChip.className = 'badge badge-info';
      }

      if (tafEl) {
        if (tafRes.ok && tafRes.raw) {
          tafEl.innerHTML = `<pre class="mono" style="margin:0;white-space:pre-wrap;font-size:0.72rem;line-height:1.38;">${escapeHtml(tafRes.raw)}</pre><div style="font-size:0.66rem;color:var(--text-dim);margin-top:3px;">Fonte: ${escapeHtml(tafRes.source)}</div>`;
          if (tafBdg) { tafBdg.textContent = '✅ Atualizado'; tafBdg.className = 'badge badge-success'; }
        } else {
          tafEl.innerHTML = 'Consulte o TAF oficial diretamente em <b>✈️ REDEMET</b> abaixo.';
          if (tafBdg) { tafBdg.textContent = 'Via REDEMET'; tafBdg.className = 'badge badge-muted'; }
        }
      }

      if (checkPopup && (perigos.length || dcCrit.length)) {
        exibirAlertaPerigoMeteoNaTela(perigos, dcCrit);
      }
      return { perigos, dcCrit };
    }

    function iniciarMonitoramentoMeteoPerigo() {
      if (meteoMonitorTimer) clearInterval(meteoMonitorTimer);
      setTimeout(() => { atualizarMetarTafDefesaCivil(true).catch(() => {}); }, 8500);
      meteoMonitorTimer = setInterval(() => { atualizarMetarTafDefesaCivil(true).catch(() => {}); }, 10 * 60 * 1000);
    }

    // --- 26.3 ESTATÍSTICAS DA CENTRAL DE ATENDIMENTO AO CLIENTE (CH-12.2) ---
    let secCliInnerTab = 'busca';

    function trocarSubPainelAtendimento(tab, _skipHist = false) {
      if (!_skipHist && tab !== secCliInnerTab && typeof registrarPassoNavegacao === 'function') registrarPassoNavegacao();
      secCliInnerTab = tab || 'busca';
      document.querySelectorAll('#secCliInnerTabs .sec-inner-tab').forEach(b => b.classList.toggle('active', b.getAttribute('data-cpanel') === secCliInnerTab));
      const pBusca = document.getElementById('secCliPanelBusca');
      const pStats = document.getElementById('secCliPanelStats');
      if (pBusca) pBusca.style.display = secCliInnerTab === 'busca' ? 'flex' : 'none';
      if (pStats) pStats.style.display = secCliInnerTab === 'stats' ? 'flex' : 'none';
      if (secCliInnerTab === 'stats') {
        renderizarEstatisticasAtendimento();
        if (typeof sincronizarRespostasPesquisaAtendimentoV53 === 'function') {
          sincronizarRespostasPesquisaAtendimentoV53(true).catch(() => {});
        }
      }
      atualizarBadgeStatsAtendimento();
    }

    function atualizarBadgeStatsAtendimento() {
      const n = (sectionData?.clientStats || []).length;
      const b = document.getElementById('secCliStatsBadge');
      if (b) { b.style.display = n > 0 ? 'inline-flex' : 'none'; b.textContent = String(n); }
    }

    function registrarEstatisticaAtendimento(rec) {
      if (!Array.isArray(sectionData.clientStats)) sectionData.clientStats = [];
      const reqDt = rec.requestDate || rec.date || formatDateISO(new Date());
      const contatoDt = rec.initialContactDate || rec.sentDate || rec.date || reqDt;
      const sntDt = rec.sentDate || rec.initialContactDate || rec.date || reqDt;
      const slaRes = typeof classificarPrazoAtendimentoV53 === 'function'
        ? classificarPrazoAtendimentoV53(reqDt, contatoDt)
        : { sla: 2, diasUteis: 0, status: 'NO_PRAZO' };
      const duAtend = typeof calcularDiasUteisEntreDatasV53 === 'function'
        ? calcularDiasUteisEntreDatasV53(reqDt, sntDt)
        : slaRes.diasUteis;
      const notaRaw = rec.avaliacaoCliente === '' || rec.avaliacaoCliente === undefined || rec.avaliacaoCliente === null
        ? null
        : Math.min(5, Math.max(1, Number(rec.avaliacaoCliente)));
      const horasRaw = rec.tempoRespostaHoras === '' || rec.tempoRespostaHoras === undefined || rec.tempoRespostaHoras === null
        ? null
        : Math.max(0, Number(rec.tempoRespostaHoras));
      const cat = typeof inferirCategoriaAtendimentoCh10V58 === 'function'
        ? inferirCategoriaAtendimentoCh10V58({ category: rec.category, types: rec.types })
        : (rec.category || 'Informações SMM');
      const questEnv = String(rec.surveySent || (rec.surveyToken ? 'SIM' : 'NÃO')).toUpperCase() === 'SIM' ? 'SIM' : 'NÃO';
      sectionData.clientStats.unshift({
        id: 'att_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        date: sntDt,
        requestDate: reqDt,
        initialContactDate: contatoDt,
        sentDate: sntDt,
        businessDays: slaRes.diasUteis,
        serviceBusinessDays: duAtend,
        slaLimitDays: slaRes.sla,
        at: new Date().toISOString(),
        requester: String(rec.requester || 'Solicitante não informado').trim(),
        email: String(rec.email || '').trim(),
        category: cat,
        subject: String(rec.subject || '').trim(),
        responsible: String(rec.responsible || '').trim(),
        period: rec.period || '',
        periodFrom: rec.periodFrom || '',
        periodTo: rec.periodTo || '',
        filesCount: Number(rec.filesCount) || 0,
        sizeKb: Number(rec.sizeKb) || 0,
        types: rec.types || {},
        requestedProducts: Array.isArray(rec.requestedProducts) ? rec.requestedProducts : Object.keys(rec.types || {}),
        zipName: rec.zipName || '',
        mode: rec.mode || 'ZIP',
        notes: rec.notes || '',
        prazoStatus: rec.prazoStatus || slaRes.status,
        tempoRespostaHoras: Number.isFinite(horasRaw) ? horasRaw : null,
        avaliacaoCliente: Number.isFinite(notaRaw) ? notaRaw : null,
        igscRatings: rec.igscRatings && typeof rec.igscRatings === 'object' ? rec.igscRatings : null,
        avaliacaoObs: String(rec.avaliacaoObs || '').trim(),
        surveySent: questEnv,
        surveyToken: rec.surveyToken || '',
        surveyStatus: rec.surveyStatus || (questEnv === 'SIM' ? 'AGUARDANDO' : 'NAO_ENVIADA')
      });
      atualizarBadgeStatsAtendimento();
      if (secCliInnerTab === 'stats') {
        renderizarEstatisticasAtendimento();
        if (typeof sincronizarRespostasPesquisaAtendimentoV53 === 'function') {
          sincronizarRespostasPesquisaAtendimentoV53(true).catch(() => {});
        }
      }
      salvarDadosSecaoNuvem({ skipConsolidate: true, lightMetaSync: true }).catch(() => {});
    }

    async function atualizarAvaliacaoAtendimentoV46(attId, field, value) {
      const list = Array.isArray(sectionData.clientStats) ? sectionData.clientStats : [];
      const it = list.find(x => x.id === attId);
      if (!it) return;
      if (field === 'prazoStatus') it.prazoStatus = value || 'NO_PRAZO';
      else if (field === 'category') it.category = String(value || 'Diversos').trim();
      else if (field === 'email' || field === 'subject' || field === 'responsible') it[field] = String(value || '').trim();
      else if (field === 'surveySent') it.surveySent = String(value || '').toUpperCase() === 'SIM' ? 'SIM' : 'NÃO';
      else if (field.startsWith('igsc_q')) {
        const qk = field.replace('igsc_', '');
        if (!it.igscRatings || typeof it.igscRatings !== 'object') it.igscRatings = {};
        if (!value) delete it.igscRatings[qk];
        else it.igscRatings[qk] = value;
      } else if (field === 'requestDate' || field === 'initialContactDate' || field === 'sentDate') {
        it[field] = String(value || '').slice(0, 10) || it.date;
        if (field === 'sentDate') it.date = it.sentDate;
        const reqDt = it.requestDate || it.date;
        const contatoDt = it.initialContactDate || it.sentDate || it.date;
        const sntDt = it.sentDate || it.initialContactDate || it.date;
        const slaRes = typeof classificarPrazoAtendimentoV53 === 'function'
          ? classificarPrazoAtendimentoV53(reqDt, contatoDt)
          : null;
        if (slaRes) {
          it.businessDays = slaRes.diasUteis;
          it.slaLimitDays = slaRes.sla;
          it.prazoStatus = slaRes.status;
        }
        if (typeof calcularDiasUteisEntreDatasV53 === 'function') {
          it.serviceBusinessDays = calcularDiasUteisEntreDatasV53(reqDt, sntDt);
        }
      } else if (field === 'tempoRespostaHoras') {
        const n = Number(value);
        it.tempoRespostaHoras = value === '' || !Number.isFinite(n) ? null : Math.max(0, n);
      } else if (field === 'avaliacaoCliente') {
        const n = Number(value);
        it.avaliacaoCliente = value === '' || !Number.isFinite(n) ? null : Math.min(5, Math.max(1, n));
      } else if (field === 'avaliacaoObs') {
        it.avaliacaoObs = String(value || '').trim();
      }
      renderizarEstatisticasAtendimento();
      salvarDadosSecaoNuvem({ skipConsolidate: true, lightMetaSync: true, silent: true }).catch(() => {});
    }

    function alternarProdutoAtendManualV53(btn) {
      if (!btn) return;
      btn.classList.toggle('is-active');
      const grp = document.getElementById('attManProdGroup');
      const activeBtns = grp ? Array.from(grp.querySelectorAll('[data-att-man-prod].is-active')) : [];
      if (!activeBtns.length) btn.classList.add('is-active');
      const selKeys = grp ? Array.from(grp.querySelectorAll('[data-att-man-prod].is-active')).map(b => b.getAttribute('data-att-man-prod')).filter(Boolean) : ['avisos'];
      const hid = document.getElementById('attManProd');
      if (hid) hid.value = selKeys[0] || 'avisos';
    }

    function adicionarAtendimentoManual() {
      const req = (document.getElementById('attManReq')?.value || '').trim();
      if (!req) { mostrarToast('⚠️ Informe o Solicitante / OM / Protocolo.'); return; }
      const reqDate = document.getElementById('attManDate')?.value || formatDateISO(new Date());
      const contatoInicial = document.getElementById('attManContatoInicial')?.value || document.getElementById('attManSentDate')?.value || reqDate;
      const sentDate = document.getElementById('attManSentDate')?.value || contatoInicial;
      const email = (document.getElementById('attManEmail')?.value || '').trim();
      const category = document.getElementById('attManCat')?.value || 'Informações SMM';
      const subject = (document.getElementById('attManAssunto')?.value || '').trim();
      const responsible = (document.getElementById('attManResp')?.value || '').trim();
      const surveySent = document.getElementById('attManQuestEnv')?.value || 'NÃO';
      const grp = document.getElementById('attManProdGroup');
      const selProds = grp
        ? Array.from(grp.querySelectorAll('[data-att-man-prod].is-active')).map(b => b.getAttribute('data-att-man-prod')).filter(Boolean)
        : [];
      const fallbackProd = document.getElementById('attManProd')?.value || 'avisos';
      const prods = selProds.length ? selProds : [fallbackProd];
      const qtd = Math.max(1, Number(document.getElementById('attManQtd')?.value || 1));
      const periodFrom = (document.getElementById('attManPeriodFrom')?.value || '').trim();
      const periodTo = (document.getElementById('attManPeriodTo')?.value || '').trim();
      const period = (periodFrom || periodTo)
        ? `${periodFrom ? formatDateBR(periodFrom) : '...'} a ${periodTo ? formatDateBR(periodTo) : '...'}`
        : '';
      const notes = (document.getElementById('attManAvalObs')?.value || '').trim();
      const slaAuto = typeof classificarPrazoAtendimentoV53 === 'function'
        ? classificarPrazoAtendimentoV53(reqDate, contatoInicial).status
        : 'NO_PRAZO';
      const prazoSel = document.getElementById('attManPrazo')?.value || 'AUTO';
      const prazoStatus = prazoSel === 'AUTO' ? slaAuto : prazoSel;
      const tempoRespostaHoras = document.getElementById('attManHoras')?.value || '';
      const avaliacaoCliente = document.getElementById('attManAval')?.value || '';
      const avaliacaoObs = (document.getElementById('attManAvalObs')?.value || '').trim();
      const typesObj = {};
      prods.forEach((p, idx) => { typesObj[p] = idx === 0 ? qtd : 1; });
      registrarEstatisticaAtendimento({
        date: sentDate,
        requestDate: reqDate,
        initialContactDate: contatoInicial,
        sentDate,
        email,
        category,
        subject,
        responsible,
        surveySent,
        period,
        periodFrom,
        periodTo,
        requester: req,
        filesCount: qtd,
        sizeKb: 0,
        types: typesObj,
        requestedProducts: prods,
        mode: 'MANUAL',
        notes,
        prazoStatus,
        tempoRespostaHoras,
        avaliacaoCliente,
        avaliacaoObs
      });
      mostrarToast('✅ Atendimento CH-10 registrado (ITREC recalculado automaticamente)!');
    }

    function excluirEstatisticaAtendimento(attId) {
      const list = sectionData.clientStats || [];
      const it = list.find(x => x.id === attId);
      if (!it) return;
      abrirConfirmacao('🗑️ Excluir Registro de Atendimento', `Mover o atendimento de "${it.requester}" (${formatDateBR(it.date)}) para a Lixeira?`, () => {
        enviarParaLixeiraSMM({ tipo: 'ATENDIMENTO', titulo: `Atendimento: ${it.requester}`, detalhe: `${formatDateBR(it.date)} • ${it.filesCount} arquivo(s)`, payload: it });
        sectionData.clientStats = list.filter(x => x.id !== attId);
        renderizarEstatisticasAtendimento();
        mostrarToast('🗑️ Registro movido para a Lixeira.');
        salvarDadosSecaoNuvem({ skipConsolidate: true, lightMetaSync: true }).catch(() => {});
      }, 'Mover p/ Lixeira', true);
    }

    function selecionarTodosAtendimentosV53(checked) {
      document.querySelectorAll('.att-row-chk').forEach(chk => { chk.checked = !!checked; });
    }

    function alternarRecolherRegistrosAtendimentoV53() {
      let nextCollapsed = true;
      try {
        nextCollapsed = localStorage.getItem('smm_att_records_collapsed_v53') !== '1';
        localStorage.setItem('smm_att_records_collapsed_v53', nextCollapsed ? '1' : '0');
      } catch (e) {}
      const wrap = document.getElementById('secCliRecordsTableBodyWrapV53');
      const btn = document.getElementById('btnToggleAtendRecordsV53');
      const btnDel = document.getElementById('btnExcluirAtendSelV53');
      const totalVis = Number(btn?.getAttribute('data-count') || (sectionData?.clientStats || []).length || 0);
      if (wrap) wrap.style.display = nextCollapsed ? 'none' : 'block';
      if (btnDel) btnDel.style.display = nextCollapsed ? 'none' : 'inline-flex';
      if (btn) {
        btn.setAttribute('aria-expanded', nextCollapsed ? 'false' : 'true');
        btn.textContent = nextCollapsed ? `▸ Expandir (${totalVis})` : '▾ Recolher';
      }
    }

    function excluirAtendimentosSelecionadosV53() {
      const chks = Array.from(document.querySelectorAll('.att-row-chk:checked'));
      if (!chks.length) {
        mostrarToast('⚠️ Marque ao menos 1 atendimento na tabela para excluir.');
        return;
      }
      const ids = new Set(chks.map(c => c.value));
      const list = Array.isArray(sectionData.clientStats) ? sectionData.clientStats : [];
      const targets = list.filter(x => ids.has(x.id));
      if (!targets.length) return;
      abrirConfirmacao(
        `🗑️ Excluir ${targets.length} Atendimento(s)`,
        `Mover ${targets.length} registro(s) selecionado(s) para a Lixeira? As planilhas e fichas SGQ serão recalculadas imediatamente.`,
        () => {
          targets.forEach(it => {
            enviarParaLixeiraSMM({
              tipo: 'ATENDIMENTO',
              titulo: `Atendimento: ${it.requester}`,
              detalhe: `${formatDateBR(it.date)} • ${it.filesCount} arquivo(s)`,
              payload: it
            });
          });
          sectionData.clientStats = list.filter(x => !ids.has(x.id));
          renderizarEstatisticasAtendimento();
          mostrarToast(`🗑️ ${targets.length} atendimento(s) movido(s) para a Lixeira.`);
          salvarDadosSecaoNuvem({ skipConsolidate: true, lightMetaSync: true }).catch(() => {});
        },
        'Mover Selecionados p/ Lixeira',
        true
      );
    }

    function renderizarEstatisticasAtendimento() {
      const box = document.getElementById('secCliPanelStats');
      if (!box) return;
      atualizarBadgeStatsAtendimento();
      const slaDias = typeof obterSlaDiasUteisAtendV53 === 'function' ? obterSlaDiasUteisAtendV53() : 2;
      const all = Array.isArray(sectionData.clientStats) ? sectionData.clientStats : [];
      const cicloAtualNum = typeof obterCicloETriAtualSGQV53 === 'function'
        ? obterCicloETriAtualSGQV53().cicloAtual
        : ((new Date().getMonth() + 1) === 12 ? new Date().getFullYear() + 1 : new Date().getFullYear());
      const obterCicloRec = x => {
        const refDt = x.requestDate || x.date || '';
        if (typeof obterCicloSgqDataISO === 'function' && /^\d{4}-\d{2}/.test(refDt)) {
          return String(obterCicloSgqDataISO(refDt));
        }
        const mm = Number(String(refDt).slice(5, 7));
        const yy = Number(String(refDt).slice(0, 4)) || cicloAtualNum;
        return String(mm === 12 ? yy + 1 : yy);
      };
      const fYr = document.getElementById('attStatYear')?.value || 'ALL';
      const fTriRaw = document.getElementById('attStatTri')?.value || 'ALL';
      const trisAvail = typeof obterTrimestresDisponiveisCicloSGQV53 === 'function'
        ? obterTrimestresDisponiveisCicloSGQV53(fYr)
        : ['1º TRI', '2º TRI', '3º TRI', '4º TRI'];
      const fTri = (fTriRaw === 'ALL' || trisAvail.includes(fTriRaw)) ? fTriRaw : 'ALL';
      const yrs = Array.from(new Set([String(cicloAtualNum), ...all.map(obterCicloRec).filter(Boolean)])).sort().reverse();
      const getTriOfRec = x => {
        const refDt = x.requestDate || x.date || '';
        const mm = Number(String(refDt).slice(5, 7)) || 1;
        return mm === 12 || mm <= 2 ? '1º TRI' : mm <= 5 ? '2º TRI' : mm <= 8 ? '3º TRI' : '4º TRI';
      };
      const listByYear = all.filter(x => fYr === 'ALL' || obterCicloRec(x) === fYr);
      const list = listByYear.filter(x => fTri === 'ALL' || getTriOfRec(x) === fTri);

      const totAtt = list.length;
      const totFiles = list.reduce((s, x) => s + (Number(x.filesCount) || 0), 0);
      const uniqueReq = new Set(list.map(x => normTxtSemAcento(x.requester).toUpperCase()).filter(Boolean)).size;
      const noPrazoCnt = list.filter(x => {
        const st = x.prazoStatus || (typeof classificarPrazoAtendimentoV53 === 'function' ? classificarPrazoAtendimentoV53(x.requestDate || x.date, x.sentDate || x.date, slaDias).status : 'NO_PRAZO');
        return st === 'NO_PRAZO';
      }).length;
      const pctNoPrazo = list.length ? ((noPrazoCnt / list.length) * 100).toFixed(1) : '—';
      const horasArr = list.map(x => Number(x.tempoRespostaHoras)).filter(n => Number.isFinite(n) && n >= 0);
      const mediaHoras = horasArr.length ? (horasArr.reduce((a, b) => a + b, 0) / horasArr.length).toFixed(1) + 'h' : '—';
      const anoIgscAlvo = fYr !== 'ALL' ? Number(fYr) : Number(cicloAtualNum);
      const igscSummary = typeof calcularIgscAnualCH10V58 === 'function' ? calcularIgscAnualCH10V58(anoIgscAlvo) : null;
      const itrecAnualSummary = typeof calcularItrecAnualCH10V58 === 'function' ? calcularItrecAnualCH10V58(anoIgscAlvo) : null;
      const ch10Cats = (typeof SMM_ATEND_CATEGORIAS_CH10 !== 'undefined' && Array.isArray(SMM_ATEND_CATEGORIAS_CH10))
        ? SMM_ATEND_CATEGORIAS_CH10
        : ['Informações SMM', 'Cartas Sinóticas', 'Dados BNDO', 'Produtos Numéricos (CH-13)', 'Cartografia e Seg. Nav (CH-30)', 'Oceanografia (CH-11)', 'Diversos'];
      const typeNames = { avisos: 'Avisos Mau Tempo', meteoromarinha: 'Meteoromarinha', carta_sinotica: 'Cartas Sinóticas', cnpa: 'Alertas CNPA', ship: 'Mensagens SHIP', detalhe: 'Detalhes Svc', outro: 'Outros' };
      const atendProdNames = { avisos: 'Avisos Mau Tempo', meteoromarinha: 'Meteoromarinha', carta_sinotica: 'Cartas Sinóticas', outro: 'Outros' };
      const prodCounts = {};
      list.forEach(x => {
        Object.entries(x.types || {}).forEach(([k, v]) => { prodCounts[k] = (prodCounts[k] || 0) + (Number(v) || 0); });
      });
      const months = ['12','01','02','03','04','05','06','07','08','09','10','11'];
      const mLabels = ['DEZ','JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV'];
      const attByMonth = months.map(m => list.filter(x => String(x.requestDate || x.date || '').slice(5, 7) === m).length);
      const filesByMonth = months.map(m => list.filter(x => String(x.requestDate || x.date || '').slice(5, 7) === m).reduce((s, x) => s + (Number(x.filesCount) || 0), 0));
      const resumoTriMap = typeof resumoTrimestralAtendimentoV53 === 'function' ? resumoTrimestralAtendimentoV53(listByYear, slaDias) : null;

      const chMes = renderSvgGroupedBarChart({
        title: `ESTATÍSTICA MENSAL — CENTRAL DE ATENDIMENTO CH-12.2 (CICLO ${fYr === 'ALL' ? 'CONSOLIDADO' : fYr} • DEZ–NOV)`,
        categories: mLabels,
        series: [
          { name: 'Atendimentos', color: '#004586', values: attByMonth },
          { name: 'Arquivos Entregues', color: '#00A933', values: filesByMonth }
        ],
        height: 245, full: true
      });

      const rows = list.length ? list.map(x => {
        const prodEntries = Object.entries(x.types || {});
        const prodBadges = prodEntries.length
          ? prodEntries.map(([k, v]) => `<span class="badge badge-muted" style="font-size:0.66rem;margin:1px 2px 1px 0;">${escapeHtml(typeNames[k] || k)}: <b>${v}</b></span>`).join('')
          : '—';
        const perHtml = x.period ? `<div style="font-size:0.68rem;color:var(--accent);margin-top:2px;">📅 ${escapeHtml(x.period)}</div>` : '';
        const reqDt = x.requestDate || x.date || '';
        const contatoDt = x.initialContactDate || x.sentDate || x.date || '';
        const sntDt = x.sentDate || x.initialContactDate || x.date || '';
        const du = typeof calcularDiasUteisEntreDatasV53 === 'function' ? calcularDiasUteisEntreDatasV53(reqDt, contatoDt) : (x.businessDays ?? 0);
        const duAt = typeof calcularDiasUteisEntreDatasV53 === 'function' ? calcularDiasUteisEntreDatasV53(reqDt, sntDt) : (x.serviceBusinessDays ?? du);
        const catAtual = typeof inferirCategoriaAtendimentoCh10V58 === 'function' ? inferirCategoriaAtendimentoCh10V58(x) : (x.category || 'Informações SMM');
        const questSent = String(x.surveySent || (x.surveyToken ? 'SIM' : 'NÃO')).toUpperCase() === 'SIM' ? 'SIM' : 'NÃO';
        const igscR = (x.igscRatings && typeof x.igscRatings === 'object') ? x.igscRatings : {};
        const stBadgePesq = x.surveyStatus === 'RESPONDIDA'
          ? '<span class="badge badge-success" style="font-size:0.65rem;">⭐ Respondida</span>'
          : (x.surveyStatus === 'AGUARDANDO' ? '<span class="badge badge-warn" style="font-size:0.65rem;">⏳ Aguardando cliente</span>' : '');
        return `<tr>
          <td style="text-align:center;"><input type="checkbox" class="att-row-chk" value="${x.id}" aria-label="Selecionar atendimento de ${escapeHtml(x.requester)}" /></td>
          <td>
            <div style="display:flex;flex-direction:column;gap:3px;font-size:0.70rem;">
              <label>Ent.: <input type="date" class="inline-input mono" style="width:116px;font-size:0.69rem;" value="${escapeHtml(reqDt)}" onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','requestDate',this.value)" /></label>
              <label>Ini.: <input type="date" class="inline-input mono" style="width:116px;font-size:0.69rem;" value="${escapeHtml(contatoDt)}" onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','initialContactDate',this.value)" /></label>
              <label>Fin.: <input type="date" class="inline-input mono" style="width:116px;font-size:0.69rem;" value="${escapeHtml(sntDt)}" onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','sentDate',this.value)" /></label>
            </div>
          </td>
          <td>
            <strong>${escapeHtml(x.requester)}</strong>
            <input class="inline-input" style="width:170px;font-size:0.69rem;margin-top:3px;display:block;" type="email" value="${escapeHtml(x.email || '')}" placeholder="E-mail..." onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','email',this.value)" />
            ${perHtml}
          </td>
          <td>
            <select class="inline-input" style="width:155px;font-size:0.70rem;" onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','category',this.value)">
              ${ch10Cats.map(c => `<option value="${escapeHtml(c)}" ${catAtual === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
            <input class="inline-input" style="width:155px;font-size:0.69rem;margin-top:3px;display:block;" type="text" value="${escapeHtml(x.subject || '')}" placeholder="Assunto..." onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','subject',this.value)" />
            <input class="inline-input" style="width:155px;font-size:0.69rem;margin-top:3px;display:block;" type="text" value="${escapeHtml(x.responsible || '')}" placeholder="Responsável..." onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','responsible',this.value)" />
          </td>
          <td style="font-size:0.72rem;"><span class="badge ${x.mode === 'ZIP' ? 'badge-success' : 'badge-info'}" style="margin-bottom:3px;display:inline-block;">${escapeHtml(x.mode)}</span><br>${prodBadges}<div style="font-size:0.68rem;color:var(--text-muted);margin-top:2px;">Qtd: <b>${x.filesCount}</b></div></td>
          <td>
            <select class="inline-input" style="width:105px;font-size:0.71rem;" onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','prazoStatus',this.value)">
              <option value="NO_PRAZO" ${(x.prazoStatus || 'NO_PRAZO') === 'NO_PRAZO' ? 'selected' : ''}>✅ No Prazo</option>
              <option value="ATRASADO" ${x.prazoStatus === 'ATRASADO' ? 'selected' : ''}>⏳ Atrasado</option>
            </select>
            <div style="display:flex;gap:4px;align-items:center;margin-top:3px;flex-wrap:wrap;">
              <span class="badge badge-info mono" style="font-size:0.65rem;" title="Tempo de Resposta (ITREC)">Resp: ${du} d.u.</span>
              <span class="badge badge-muted mono" style="font-size:0.65rem;" title="Tempo de Atendimento Final">At: ${duAt} d.u.</span>
            </div>
            <div style="display:flex;gap:4px;align-items:center;margin-top:3px;">
              <select class="inline-input" style="width:82px;font-size:0.69rem;" title="Questionário enviado?" onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','surveySent',this.value)">
                <option value="NÃO" ${questSent !== 'SIM' ? 'selected' : ''}>Quest: NÃO</option>
                <option value="SIM" ${questSent === 'SIM' ? 'selected' : ''}>Quest: SIM</option>
              </select>
              <input class="inline-input mono" style="width:48px;font-size:0.69rem;" type="number" min="0" step="0.5" value="${x.tempoRespostaHoras ?? ''}" placeholder="h" title="Horas" onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','tempoRespostaHoras',this.value)" />
            </div>
          </td>
          <td>
            <div style="display:flex;gap:3px;flex-wrap:wrap;margin-bottom:3px;">
              ${[1, 2, 3, 4].map(qn => `<select class="inline-input" style="width:68px;font-size:0.67rem;" title="Quesito ${qn} IGSC" onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','igsc_q${qn}',this.value)"><option value="">Q${qn}: —</option><option value="Ótimo" ${igscR['q' + qn] === 'Ótimo' ? 'selected' : ''}>Q${qn}: Ót</option><option value="Regular" ${igscR['q' + qn] === 'Regular' ? 'selected' : ''}>Q${qn}: Reg</option><option value="Ruim" ${igscR['q' + qn] === 'Ruim' ? 'selected' : ''}>Q${qn}: Ruim</option></select>`).join('')}
            </div>
            <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-xs btn-info" onclick="gerarLinkPesquisaAtendimentoV53('${x.id}')" title="Gerar e copiar link público de pesquisa de satisfação para o cliente">🔗 Pesquisa</button>
              ${stBadgePesq}
            </div>
            <input class="inline-input" style="width:170px;font-size:0.70rem;margin-top:3px;" type="text" value="${escapeHtml(x.avaliacaoObs || '')}" placeholder="Obs. / Comentário..." onchange="atualizarAvaliacaoAtendimentoV46('${x.id}','avaliacaoObs',this.value)" />
          </td>
          <td><button type="button" class="btn btn-xs btn-danger" onclick="excluirEstatisticaAtendimento('${x.id}')" title="Excluir atendimento">🗑️</button></td>
        </tr>`;
      }).join('') : `<tr><td colspan="8"><div class="empty-state" style="padding:20px;">Nenhum atendimento vivo registrado ainda para o filtro atual. Os gráficos oficiais abaixo já exibem o histórico consolidado CH-10 (2023–2026); todo novo pacote <b>.ZIP</b> ou lançamento manual entra automaticamente na apuração.</div></td></tr>`;

      const triTableHtml = resumoTriMap ? `
        <div class="sgq-section-card" style="padding:10px 12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
            <strong style="font-size:0.82rem;color:var(--accent);">📋 Quadro Trimestral SGQ — ITREC (≤ ${slaDias} d.u. • Meta ≥ 98%) &amp; IGSC (Meta ≥ 90%)</strong>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="abrirPreviaFichaOficialAtendimentoV53('${escapeHtml(fYr)}','${escapeHtml(fTri)}','ITREC')">📄 Ficha ITREC (A4)</button>
              <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="abrirPreviaFichaOficialAtendimentoV53('${escapeHtml(fYr)}','${escapeHtml(fTri)}','IGSC')">📄 Ficha IGSC (A4)</button>
            </div>
          </div>
          <div class="excel-doc-wrap">
            <table class="excel-doc-table" style="width:100%;">
              <thead><tr><th>INDICADOR / TRIMESTRE</th>${trisAvail.map(t => `<th>${escapeHtml(t)}</th>`).join('')}</tr></thead>
              <tbody>
                <tr><td style="text-align:left;font-weight:700;">Total de e-mails respondidos</td>${trisAvail.map(t => `<td>${resumoTriMap[t]?.total ?? 0}</td>`).join('')}</tr>
                <tr><td style="text-align:left;font-weight:700;">Mesmo dia (0 d.u.)</td>${trisAvail.map(t => `<td>${resumoTriMap[t]?.mesmoDia ?? 0}</td>`).join('')}</tr>
                <tr><td style="text-align:left;font-weight:700;">Entre 1 e ${slaDias} d.u.</td>${trisAvail.map(t => `<td>${resumoTriMap[t]?.ate2Dias ?? 0}</td>`).join('')}</tr>
                <tr><td style="text-align:left;font-weight:700;">Maior que ${slaDias} d.u.</td>${trisAvail.map(t => `<td>${resumoTriMap[t]?.maior2Dias ?? 0}</td>`).join('')}</tr>
                <tr><td style="text-align:left;font-weight:700;">ITREC (% No Prazo)</td>${trisAvail.map(t => { const b = resumoTriMap[t]; return `<td><b>${b && b.total ? ((b.noPrazo / b.total) * 100).toFixed(1) + '%' : '—'}</b></td>`; }).join('')}</tr>
                <tr><td style="text-align:left;font-weight:700;">IGSC (% Ótimo + Regular)</td>${trisAvail.map(t => { const b = resumoTriMap[t]; return `<td><b>${b && b.qtdNotas ? ((b.satisfeitos / b.qtdNotas) * 100).toFixed(1) + '%' : '—'}</b></td>`; }).join('')}</tr>
              </tbody>
            </table>
          </div>
        </div>` : '';

      const itrecKpiPct = list.length ? pctNoPrazo + '%' : (itrecAnualSummary?.itrecPct != null ? String(itrecAnualSummary.itrecPct).replace('.', ',') + '%' : '—');
      const igscKpiPct = igscSummary?.okPct != null ? String(igscSummary.okPct).replace('.', ',') + '%' : '—';

      box.innerHTML = `
        <div class="adest-toolbar">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <strong style="color:var(--accent);font-size:0.86rem;">📊 Estatísticas da Central de Atendimento — Padrão CH-10 (ITREC &amp; IGSC)</strong>
            <select id="attStatYear" class="inline-input" style="width:128px;" onchange="renderizarEstatisticasAtendimento()">
              <option value="ALL" ${fYr === 'ALL' ? 'selected' : ''}>Todos ciclos</option>
              ${yrs.map(y => `<option value="${y}" ${fYr === y ? 'selected' : ''}>Ciclo ${y}</option>`).join('')}
            </select>
            <select id="attStatTri" class="inline-input" style="width:138px;" onchange="renderizarEstatisticasAtendimento()">
              <option value="ALL" ${fTri === 'ALL' ? 'selected' : ''}>Todos trimestres</option>
              ${trisAvail.map(t => `<option value="${escapeHtml(t)}" ${fTri === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
            </select>
            <label style="display:inline-flex;align-items:center;gap:4px;font-size:0.74rem;">Prazo ITREC (d.u.):
              <input type="number" class="inline-input mono" style="width:52px;" min="1" max="30" value="${slaDias}" onchange="definirSlaDiasUteisAtendV53(this.value)" title="Prazo máximo em dias úteis para ITREC (padrão 2 d.u.)" />
            </label>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-info" onclick="baixarQuestionarioSatisfacaoOdtSMM(${anoIgscAlvo})" title="Baixar Questionário de Satisfação oficial CHM em .ODT (Word/LibreOffice)">📝 Questionário (.ODT)</button>
            <button type="button" class="btn btn-xs" onclick="abrirModalFeriadosLicAtendimentoV58()" title="Editar feriados e LIC excluídos do cálculo de dias úteis do ITREC">📅 Feriados e LIC</button>
            <button type="button" class="btn btn-xs btn-success" onclick="abrirModalRegistrarIgscManualV58()" title="Registrar resposta recebida do Questionário de Satisfação (.ODT)">⭐ + Quest. IGSC</button>
            <button type="button" class="btn btn-xs" onclick="abrirModalConfigPesquisaV53()" title="Personalizar link, nome e perguntas da Pesquisa de Satisfação">⚙️ Pesquisa</button>
            <button type="button" class="btn btn-xs btn-info" onclick="copiarLinkGeralPesquisaV53()" title="Copiar link geral personalizado para enviar por e-mail">🔗 Link Pesquisa</button>
            <button type="button" class="btn btn-xs btn-info" onclick="sincronizarRespostasPesquisaAtendimentoV53(false)" title="Buscar respostas enviadas pelos clientes no link público">🔄 Sincronizar</button>
            <button type="button" class="btn btn-xs btn-primary" onclick="exportarEstatisticasAtendimentoHTML()">🌐 HTML / A4</button>
            <button type="button" class="btn btn-xs btn-success" onclick="exportarEstatisticasAtendimentoXlsx()">📊 .XLSX</button>
          </div>
        </div>
        <div class="adest-kpi-strip">
          <div class="adest-kpi" style="border-top-color:#0284c7;"><span class="adest-kpi-lbl">📦 Atendimentos Vivos</span><span class="adest-kpi-val" style="color:#38bdf8;">${totAtt}</span><span class="adest-kpi-sub">${totFiles} arquivo(s) • ${uniqueReq} solicitante(s)</span></div>
          <div class="adest-kpi" style="border-top-color:#22c55e;"><span class="adest-kpi-lbl">⏱️ ITREC (≤ ${slaDias} d.u.)</span><span class="adest-kpi-val" style="color:#4ade80;">${escapeHtml(itrecKpiPct)}</span><span class="adest-kpi-sub">Meta FEID 10-02/2016 ≥ 98% • Média: ${escapeHtml(mediaHoras)}</span></div>
          <div class="adest-kpi" style="border-top-color:#f59e0b;"><span class="adest-kpi-lbl">⭐ IGSC (${anoIgscAlvo})</span><span class="adest-kpi-val" style="color:#fbbf24;">${escapeHtml(igscKpiPct)}</span><span class="adest-kpi-sub">Meta FEID 10-01/2021 ≥ 90% (${igscSummary?.totalResp || 0} resp.)</span></div>
          <div class="adest-kpi" style="border-top-color:#a855f7;"><span class="adest-kpi-lbl">🗓️ Feriados e LIC</span><span class="adest-kpi-val" style="color:#c084fc;">${typeof obterFeriadosLicAtendimentoV58 === 'function' ? obterFeriadosLicAtendimentoV58().length : 16}</span><span class="adest-kpi-sub">Datas não úteis configuradas</span></div>
        </div>
        ${triTableHtml}
        <div style="flex-shrink:0;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:9px 11px;">
          <strong style="font-size:0.76rem;display:block;margin-bottom:6px;">➕ Registrar Atendimento Manual — Planilha RC CH-10 (ITREC automático com Feriados e LIC)</strong>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
            <span style="font-size:0.73rem;font-weight:700;color:var(--text-muted);">Produtos solicitados:</span>
            <div id="attManProdGroup" style="display:flex;gap:5px;flex-wrap:wrap;">
              ${Object.entries(atendProdNames).map(([k, v], i) => `<button type="button" class="smm-toggle-pill-btn ${i === 0 ? 'is-active' : ''}" data-att-man-prod="${k}" onclick="alternarProdutoAtendManualV53(this)">${v}</button>`).join('')}
            </div>
            <input type="hidden" id="attManProd" value="meteoromarinha" />
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(138px,1fr));gap:8px;align-items:end;">
            <div class="field"><label>Data de Entrada</label><input id="attManDate" type="date" value="${formatDateISO(new Date())}" /></div>
            <div class="field"><label>Contato Inicial (ITREC)</label><input id="attManContatoInicial" type="date" value="${formatDateISO(new Date())}" /></div>
            <div class="field"><label>Resposta Final</label><input id="attManSentDate" type="date" value="${formatDateISO(new Date())}" /></div>
            <div class="field"><label>Solicitante / OM *</label><input id="attManReq" type="text" placeholder="Ex.: Capitania dos Portos..." /></div>
            <div class="field"><label>E-mail</label><input id="attManEmail" type="email" placeholder="contato@..." /></div>
            <div class="field"><label>Categoria (CH-10)</label><select id="attManCat">${ch10Cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</select></div>
            <div class="field"><label>Assunto</label><input id="attManAssunto" type="text" placeholder="Dados / Carta / Meteoromarinha..." /></div>
            <div class="field"><label>Responsável</label><input id="attManResp" type="text" placeholder="Militar responsável..." /></div>
            <div class="field"><label>Quest. Enviado?</label><select id="attManQuestEnv"><option value="NÃO">NÃO</option><option value="SIM">SIM</option></select></div>
            <div class="field"><label>Qtd</label><input id="attManQtd" class="mono" type="number" min="1" value="1" /></div>
            <div class="field"><label>Prazo</label><select id="attManPrazo"><option value="AUTO">Auto (${slaDias} d.u.)</option><option value="NO_PRAZO">No Prazo</option><option value="ATRASADO">Atrasado</option></select></div>
            <div class="field"><label>Horas</label><input id="attManHoras" class="mono" type="number" min="0" step="0.5" placeholder="2" /></div>
            <div class="field"><label>Obs. / Comentário</label><input id="attManAvalObs" type="text" placeholder="Observações..." /></div>
            <div class="field"><label>&nbsp;</label><button type="button" class="btn btn-xs btn-success" style="font-weight:800;height:32px;width:100%;" onclick="adicionarAtendimentoManual()">➕ Salvar</button></div>
          </div>
          <div style="display:grid;grid-template-columns:140px 140px;gap:8px;margin-top:6px;">
            <div class="field"><label>Período De</label><input id="attManPeriodFrom" type="date" /></div>
            <div class="field"><label>Período Até</label><input id="attManPeriodTo" type="date" /></div>
          </div>
        </div>
        <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow:hidden;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;background:var(--bg-subtle);border-bottom:1px solid var(--border);">
            <button type="button" onclick="alternarRecolherRegistrosAtendimentoV53()" style="background:none;border:0;padding:0;color:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-weight:800;font-size:0.78rem;" title="Clique para recolher ou expandir a lista de registros">📋 Registros de Atendimento (${list.length})</button>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <button type="button" id="btnToggleAtendRecordsV53" data-count="${list.length}" class="btn btn-xs" onclick="alternarRecolherRegistrosAtendimentoV53()" aria-expanded="${(typeof localStorage !== 'undefined' && localStorage.getItem('smm_att_records_collapsed_v53') === '1') ? 'false' : 'true'}" title="Recolher ou expandir registros cadastrados">${(typeof localStorage !== 'undefined' && localStorage.getItem('smm_att_records_collapsed_v53') === '1') ? `▸ Expandir (${list.length})` : '▾ Recolher'}</button>
              <button type="button" id="btnExcluirAtendSelV53" class="btn btn-xs btn-danger" style="font-weight:800;${(typeof localStorage !== 'undefined' && localStorage.getItem('smm_att_records_collapsed_v53') === '1') ? 'display:none;' : ''}" onclick="excluirAtendimentosSelecionadosV53()" title="Mover atendimentos marcados para a Lixeira">🗑️ Excluir Selecionados</button>
            </div>
          </div>
          <div id="secCliRecordsTableBodyWrapV53" style="display:${(typeof localStorage !== 'undefined' && localStorage.getItem('smm_att_records_collapsed_v53') === '1') ? 'none' : 'block'};overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th style="width:32px;text-align:center;"><input type="checkbox" id="attSelAllChk" onchange="selecionarTodosAtendimentosV53(this.checked)" title="Selecionar todos visíveis" /></th><th>Entrada / Contato Ini. / Final</th><th>Solicitante / E-mail</th><th>Categoria / Assunto / Resp.</th><th>Produtos / Qtd</th><th>ITREC (d.u.) / Quest.</th><th>IGSC (4 Quesitos) / Obs.</th><th>Ação</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
        <div id="secCliCh10GraficosHostV58" style="display:flex;flex-direction:column;gap:12px;"></div>
        ${chMes}`;
      if (typeof renderizarPainelGraficosAtendimentoCH10SMM === 'function') {
        renderizarPainelGraficosAtendimentoCH10SMM('secCliCh10GraficosHostV58', {
          context: 'ATENDIMENTO_STATS',
          ciclo: fYr !== 'ALL' ? Number(fYr) : undefined
        });
      }
      if (typeof hidratarGraficosApexSgqV53 === 'function') {
        if (typeof requestAnimationFrame === 'function') {
          if (window._smmAttApexRaf) cancelAnimationFrame(window._smmAttApexRaf);
          window._smmAttApexRaf = requestAnimationFrame(() => {
            window._smmAttApexRaf = 0;
            hidratarGraficosApexSgqV53(box);
          });
        } else {
          hidratarGraficosApexSgqV53(box);
        }
      }
    }

    function exportarEstatisticasAtendimentoHTML() {
      const list = sectionData.clientStats || [];
      const rows = list.map(x => `<tr><td>${escapeHtml(formatDateBR(x.requestDate || x.date))}</td><td>${escapeHtml(formatDateBR(x.initialContactDate || x.sentDate || x.date))}</td><td>${escapeHtml(formatDateBR(x.sentDate || x.date))}</td><td>${escapeHtml(x.requester)}</td><td>${escapeHtml(x.email || '—')}</td><td>${escapeHtml(x.category || 'Diversos')}</td><td>${escapeHtml(x.subject || '—')}</td><td>${escapeHtml(x.responsible || '—')}</td><td>${escapeHtml((x.businessDays ?? 0) + ' d.u. (' + (x.prazoStatus || 'NO_PRAZO') + ')')}</td><td>${escapeHtml(String(x.serviceBusinessDays ?? x.businessDays ?? 0) + ' d.u.')}</td><td>${escapeHtml(x.surveySent || 'NÃO')}</td><td>${escapeHtml(x.notes || '')}</td></tr>`).join('');
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Controle RC CH-10 — Atendimento ao Cliente</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#0f172a;}table{width:100%;border-collapse:collapse;font-size:11.5px;}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;}th{background:#004586;color:#fff;}</style></head><body><h2>Controle de Relacionamento com o Cliente — CH-10 (ITREC &amp; IGSC)</h2><p>Emitido em ${new Date().toLocaleString('pt-BR')} • Total: <b>${list.length} atendimento(s)</b>.</p><table><thead><tr><th>Entrada</th><th>Contato Inicial</th><th>Resposta Final</th><th>Solicitante</th><th>E-mail</th><th>Categoria</th><th>Assunto</th><th>Responsável</th><th>Tempo Resp. (ITREC)</th><th>Tempo Atend.</th><th>Quest. Enviado?</th><th>Obs.</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
      baixarArquivo(`Relatorio_Atendimento_CH10_${formatDateISO(new Date())}.html`, html, 'text/html;charset=utf-8');
      mostrarToast('🌐 Relatório HTML da Central de Atendimento baixado!');
    }

    function exportarEstatisticasAtendimentoXlsx() {
      const list = sectionData.clientStats || [];
      const rows = [
        ['DATA DE ENTRADA', 'SOLICITANTE', 'E-MAIL', 'CATEGORIA', 'ASSUNTO', 'RESPONSÁVEL', 'CONTATO INICIAL', 'TEMPO DE RESPOSTA (d.u.)', 'RESPOSTA FINAL', 'TEMPO DE ATENDIMENTO (d.u.)', 'QUESTIONÁRIO ENVIADO?', 'STATUS ITREC', 'OBS'],
        ...list.map(x => [
          formatDateBR(x.requestDate || x.date),
          x.requester,
          x.email || '',
          x.category || 'Diversos',
          x.subject || '',
          x.responsible || '',
          formatDateBR(x.initialContactDate || x.sentDate || x.date),
          Number(x.businessDays ?? 0),
          formatDateBR(x.sentDate || x.date),
          Number(x.serviceBusinessDays ?? x.businessDays ?? 0),
          x.surveySent || 'NÃO',
          x.prazoStatus || 'NO_PRAZO',
          x.avaliacaoObs || x.notes || ''
        ])
      ];
      baixarPlanilhaXlsxNativo(`Controle_RC_CH10_${formatDateISO(new Date())}.xlsx`, [{ name: 'Atendimentos CH-10', rows }]);
      mostrarToast('📊 Planilha .XLSX no padrão Controle RC CH-10 baixada!');
    }

    // --- 26.4 EDITOR DE RÓTULOS DOS GRÁFICOS SGQ ---
    let sgqEditingOrigKey = '';

    function abrirEditorRotulosGraficoSgq(btn) {
      const card = btn?.closest?.('.sgq-chart-card');
      if (!card) return;
      let meta = null;
      try { meta = JSON.parse(card.getAttribute('data-sgq-meta') || '{}'); } catch (e) { meta = {}; }
      sgqEditingOrigKey = String(meta.origKey || card.querySelector('.sgq-chart-head')?.getAttribute('data-sgq-orig-key') || '').trim();
      if (!sgqEditingOrigKey) return;
      const body = document.getElementById('sgqLabelEditBody');
      if (!body) return;
      const serNames = Array.isArray(meta.seriesNames) ? meta.seriesNames : [];
      const cats = Array.isArray(meta.categories) ? meta.categories : [];
      body.innerHTML = `
        <div style="font-size:0.75rem;color:var(--text-muted);">Personalize os textos exibidos neste gráfico. As alterações aparecem na tela 3D <b>e</b> ao copiar/baixar em PNG plano 2D para o Word.</div>
        <div class="field"><label>Título do Gráfico</label><input id="sgqLblTitle" type="text" value="${escapeHtml(meta.title || sgqEditingOrigKey)}" /></div>
        <div class="field"><label>Subtítulo (opcional)</label><input id="sgqLblSub" type="text" value="${escapeHtml(meta.subtitle || '')}" placeholder="Deixe vazio se não quiser subtítulo" /></div>
        ${serNames.length ? `<div><strong style="font-size:0.77rem;">Legendas / Séries:</strong><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:6px;margin-top:5px;">
          ${serNames.map((n, i) => `<input class="inline-input sgq-lbl-ser" data-idx="${i}" type="text" value="${escapeHtml(n)}" />`).join('')}
        </div></div>` : ''}
        ${cats.length ? `<div><strong style="font-size:0.77rem;">Rótulos do Eixo X (Categorias):</strong><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin-top:5px;">
          ${cats.map((c, i) => `<input class="inline-input sgq-lbl-cat" data-idx="${i}" type="text" value="${escapeHtml(c)}" />`).join('')}
        </div></div>` : ''}`;
      document.getElementById('sgqLabelEditBackdrop')?.classList.add('open');
    }

    async function salvarRotulosGraficoSgq() {
      if (!sgqEditingOrigKey) return;
      if (!sectionData.sgqLabelOverrides || typeof sectionData.sgqLabelOverrides !== 'object') sectionData.sgqLabelOverrides = {};
      sectionData.sgqLabelOverrides[sgqEditingOrigKey] = {
        title: (document.getElementById('sgqLblTitle')?.value || '').trim() || sgqEditingOrigKey,
        subtitle: (document.getElementById('sgqLblSub')?.value || '').trim(),
        seriesNames: Array.from(document.querySelectorAll('.sgq-lbl-ser')).map(el => el.value.trim()),
        categories: Array.from(document.querySelectorAll('.sgq-lbl-cat')).map(el => el.value.trim())
      };
      await salvarDadosSecaoNuvem();
      fecharModal('sgqLabelEditBackdrop');
      if (document.getElementById('secSubGraficos')?.classList.contains('active')) renderizarGraficosSgq();
      if (document.getElementById('secSubCnpa')?.classList.contains('active') && cnpaArchiveMode === 'stats') renderizarEstatisticasCnpa();
      if (document.getElementById('secSubAtendimento')?.classList.contains('active') && secCliInnerTab === 'stats') renderizarEstatisticasAtendimento();
      mostrarToast('✏️ Rótulos do gráfico salvos!');
    }

    async function restaurarRotulosGraficoSgq() {
      if (!sgqEditingOrigKey || !sectionData.sgqLabelOverrides) return;
      delete sectionData.sgqLabelOverrides[sgqEditingOrigKey];
      await salvarDadosSecaoNuvem();
      fecharModal('sgqLabelEditBackdrop');
      if (document.getElementById('secSubGraficos')?.classList.contains('active')) renderizarGraficosSgq();
      mostrarToast('↺ Rótulos originais restaurados!');
    }

    // --- 26.5 ACERVO HISTÓRICO DE ALERTAS CNPA (IMPORTAÇÃO ANTIGOS + ESTATÍSTICAS & COMPARAÇÕES) ---
    function abrirModalImportarCnpaAntigos() {
      const body = document.getElementById('cnpaImportHistBody');
      if (!body) return;
      body.innerHTML = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
            <strong style="color:var(--accent);font-size:0.84rem;">📂 Opção 1: Anexar Lote de Alertas CNPA Antigos (PDF / Imagens)</strong>
            <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.4;">
              Selecione artes/PDFs de Alertas CNPA antigos (ex.: <code>Alerta_CNPA_014_2025.jpg</code>). O sistema detecta número e data pelo nome do arquivo, guarda no acervo permanente e já contabiliza nas estatísticas.
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <div class="field"><label>Fenômeno Padrão</label>
                <select id="cnpaImpFileFen">
                  <option value="VENTO">💨 Vento Forte</option>
                  <option value="CHUVA">⛈️ Chuva / Trovoada</option>
                  <option value="VISIBILIDADE">🌫️ Baixa Visibilidade</option>
                  <option value="RESSACA">🌊 Ressaca / Mar Grosso</option>
                </select>
              </div>
              <div class="field"><label>Verificação Inicial</label>
                <select id="cnpaImpFileStatus">
                  <option value="PENDENTE">⏳ Pendente (comparar depois)</option>
                  <option value="SIM">✅ Sim (Ocorreu)</option>
                  <option value="PARCIAL">⚠️ Parcial</option>
                  <option value="NÃO">❌ Não ocorreu</option>
                </select>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="document.getElementById('cnpaImpFilesInput').click()">📎 Selecionar Arquivos CNPA Antigos (Lote)</button>
            <input id="cnpaImpFilesInput" type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" multiple style="display:none" onchange="importarLoteArquivosCnpaAntigos(this)" />
          </div>
          <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
            <strong style="color:var(--accent);font-size:0.84rem;">📋 Opção 2: Importar Tabela / Lista de Alertas Antigos</strong>
            <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.4;">
              Cole 1 alerta por linha no formato: <code>Nº; DD/MM/AAAA; FENÔMENO (VENTO/CHUVA/VISIBILIDADE/RESSACA); OCORREU (SIM/PARCIAL/NÃO/PENDENTE); EVIDÊNCIA</code>
            </div>
            <textarea id="cnpaImpTextArea" rows="6" class="notes-compact mono" placeholder="001/2025; 14/01/2025; VENTO; SIM; Rajada 28kt SBRJ&#10;002/2025; 03/02/2025; CHUVA; PARCIAL; Pancada forte SBGL&#10;003/2025; 19/03/2025; VISIBILIDADE; NÃO; Visib > 4km"></textarea>
            <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="importarTabelaTextoCnpaAntigos()">📥 Importar Lista para Estatísticas</button>
          </div>
        </div>`;
      document.getElementById('cnpaImportHistBackdrop')?.classList.add('open');
    }

    async function importarLoteArquivosCnpaAntigos(inputEl) {
      const files = Array.from(inputEl?.files || []);
      if (inputEl) inputEl.value = '';
      if (!files.length) return;
      const fenKey = document.getElementById('cnpaImpFileFen')?.value || 'VENTO';
      const stInit = document.getElementById('cnpaImpFileStatus')?.value || 'PENDENTE';
      const fenLabelMap = { VENTO: 'Vento Forte', CHUVA: 'Chuva / Trovoada', VISIBILIDADE: 'Baixa Visibilidade', RESSACA: 'Ressaca / Mar Grosso' };
      const arch = carregarAcervoCnpa();
      const winCnpaImp = typeof obterJanelaRetencaoCnpa3AnosSMM === 'function' ? obterJanelaRetencaoCnpa3AnosSMM() : { anoMin: new Date().getFullYear() - 2, anoAtual: new Date().getFullYear() };
      let count = 0;
      let ignoredOld = 0;

      for (const f of files) {
        const nm = f.name || '';
        const dtM = nm.match(/(20\d{2})[-_.]?(\d{2})[-_.]?(\d{2})/) || nm.match(/(\d{2})[-_.](\d{2})[-_.](20\d{2})/);
        let iso = formatDateISO(new Date(f.lastModified || Date.now()));
        if (dtM) {
          iso = dtM[1].length === 4 ? `${dtM[1]}-${dtM[2]}-${dtM[3]}` : `${dtM[3]}-${dtM[2]}-${dtM[1]}`;
        }
        const ano = iso.slice(0, 4);
        if ((Number(ano) || winCnpaImp.anoAtual) < winCnpaImp.anoMin) { ignoredOld++; continue; }
        const numM = nm.match(/(?:cnpa|alerta|n[ºo]?)[_\-\s]*0*(\d{1,4})/i) || nm.match(/^0*(\d{1,4})\b/);
        const controle = numM ? `${numM[1].padStart(3, '0')}/${ano}` : `HIST-${String(arch.items.length + count + 1).padStart(3, '0')}/${ano}`;
        let imgData = '';
        if (String(f.type || '').startsWith('image/')) {
          try {
            imgData = await new Promise(res => {
              const rd = new FileReader();
              rd.onload = () => res(rd.result || '');
              rd.onerror = () => res('');
              rd.readAsDataURL(f);
            });
          } catch (e) {}
        }
        arch.items.unshift({
          id: 'cnpa_hist_' + Date.now() + '_' + count + '_' + Math.floor(Math.random() * 999),
          controle,
          ano: Number(ano) || new Date().getFullYear(),
          emitidoISO: iso,
          emitidoEm: formatDateBR(iso),
          createdAt: new Date(iso + 'T12:00:00').toISOString(),
          imagemDataUrl: imgData.length < 450000 ? imgData : '',
          fenomenos: [{ tipo: fenKey, label: fenLabelMap[fenKey] || fenKey, inicio: formatDateBR(iso), fim: formatDateBR(iso), ocorreu: stInit, evidencia: `Importado do arquivo: ${nm}` }],
          resumoMetar: `Importado ao acervo histórico (${nm}).`,
          historicoImportado: true
        });
        count++;
      }
      salvarAcervoCnpa(arch);
      fecharModal('cnpaImportHistBackdrop');
      renderizarAcervoCnpa();
      if (typeof renderizarCnpaSecao === 'function') renderizarCnpaSecao();
      atualizarBadgeAcervoCnpa();
      mostrarToast(ignoredOld
        ? `✅ ${count} Alerta(s) CNPA importado(s)! (${ignoredOld} ignorado(s) com mais de 3 anos — retidos apenas ${winCnpaImp.anoMin}–${winCnpaImp.anoAtual})`
        : `✅ ${count} Alerta(s) CNPA antigo(s) importado(s) para o acervo!`);
    }

    function importarTabelaTextoCnpaAntigos() {
      const raw = (document.getElementById('cnpaImpTextArea')?.value || '').trim();
      if (!raw) { mostrarToast('⚠️ Cole pelo menos 1 linha de alerta CNPA.'); return; }
      const arch = carregarAcervoCnpa();
      const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      const fenLabelMap = { VENTO: 'Vento Forte', CHUVA: 'Chuva / Trovoada', VISIBILIDADE: 'Baixa Visibilidade', RESSACA: 'Ressaca / Mar Grosso' };
      const winCnpaTxt = typeof obterJanelaRetencaoCnpa3AnosSMM === 'function' ? obterJanelaRetencaoCnpa3AnosSMM() : { anoMin: new Date().getFullYear() - 2, anoAtual: new Date().getFullYear() };
      let added = 0;
      let ignoredOld = 0;
      lines.forEach((line, idx) => {
        const parts = line.split(/[;\t]/).map(s => s.trim());
        if (parts.length < 2) return;
        const controle = parts[0] || `HIST-${idx + 1}`;
        const iso = excelSerialOuTextoParaIso(parts[1]) || formatDateISO(new Date());
        if ((Number(iso.slice(0, 4)) || winCnpaTxt.anoAtual) < winCnpaTxt.anoMin) { ignoredOld++; return; }
        const fenRaw = normTxtSemAcento(parts[2] || 'VENTO').toUpperCase();
        const tipo = fenRaw.includes('CHUV') || fenRaw.includes('TROV') ? 'CHUVA'
          : (fenRaw.includes('VIS') || fenRaw.includes('NEV') ? 'VISIBILIDADE'
          : (fenRaw.includes('RESS') || fenRaw.includes('MAR') || fenRaw.includes('OND') ? 'RESSACA' : 'VENTO'));
        const stRaw = normTxtSemAcento(parts[3] || 'PENDENTE').toUpperCase();
        const ocorreu = stRaw.startsWith('SIM') ? 'SIM' : (stRaw.startsWith('PARC') ? 'PARCIAL' : (stRaw.startsWith('NAO') ? 'NÃO' : 'PENDENTE'));
        const evidencia = parts[4] || 'Importado via histórico CNPA';
        arch.items.unshift({
          id: 'cnpa_txt_' + Date.now() + '_' + idx,
          controle,
          ano: Number(iso.slice(0, 4)) || new Date().getFullYear(),
          emitidoISO: iso,
          emitidoEm: formatDateBR(iso),
          createdAt: new Date(iso + 'T12:00:00').toISOString(),
          imagemDataUrl: '',
          fenomenos: [{ tipo, label: fenLabelMap[tipo] || tipo, inicio: formatDateBR(iso), fim: formatDateBR(iso), ocorreu, evidencia }],
          resumoMetar: evidencia,
          historicoImportado: true
        });
        added++;
      });
      if (!added && !ignoredOld) { mostrarToast('⚠️ Nenhuma linha válida encontrada.'); return; }
      salvarAcervoCnpa(arch);
      fecharModal('cnpaImportHistBackdrop');
      renderizarAcervoCnpa();
      if (typeof renderizarCnpaSecao === 'function') renderizarCnpaSecao();
      atualizarBadgeAcervoCnpa();
      mostrarToast(ignoredOld
        ? `✅ ${added} Alerta(s) CNPA importado(s)! (${ignoredOld} ignorado(s) com mais de 3 anos — retidos apenas ${winCnpaTxt.anoMin}–${winCnpaTxt.anoAtual})`
        : `✅ ${added} Alerta(s) CNPA histórico(s) importado(s) com sucesso!`);
    }

    function renderizarEstatisticasCnpa() {
      const box = document.getElementById('secCnpaViewStats');
      if (!box) return;
      const arch = carregarAcervoCnpa();
      const fYear = document.getElementById('secCnpaFilterYear')?.value || 'ALL';
      const items = (arch.items || []).filter(r => {
        if (fYear === 'ALL') return true;
        const iso = normalizarDataIsoQualquer(r.emitidoISO || r.emitidoEm) || '';
        if (typeof obterCicloSgqDataISO === 'function' && /^\d{4}-\d{2}/.test(iso)) {
          return String(obterCicloSgqDataISO(iso)) === String(fYear);
        }
        const mm = parseInt(iso.slice(5, 7) || '0', 10);
        const yy = parseInt(iso.slice(0, 4) || String(r.ano || ''), 10);
        const ciclo = mm === 12 ? (yy + 1) : yy;
        return String(ciclo) === String(fYear);
      });
      if (!items.length) {
        box.innerHTML = `<div class="empty-state" style="padding:28px;">Nenhum Alerta CNPA registrado neste período. Use <b>📥 Importar CNPA Antigos</b> acima para carregar seu acervo histórico e gerar os gráficos comparativos!</div>`;
        return;
      }
      const fens = [];
      items.forEach(r => {
        const iso = normalizarDataIsoQualquer(r.emitidoISO || r.emitidoEm) || '';
        const mes = parseInt(iso.slice(5, 7) || '0', 10);
        const tri = (mes === 12 || mes === 1 || mes === 2) ? '1º TRI' : (mes >= 3 && mes <= 5) ? '2º TRI' : (mes >= 6 && mes <= 8) ? '3º TRI' : '4º TRI';
        (r.fenomenos || []).forEach(f => {
          const tNorm = normTxtSemAcento(`${f.tipo || ''} ${f.label || ''}`).toUpperCase();
          const cat = tNorm.includes('CHUV') || tNorm.includes('TROV') ? 'CHUVA'
            : (tNorm.includes('VIS') || tNorm.includes('NEV') ? 'VISIBILIDADE'
            : (tNorm.includes('RESS') || tNorm.includes('MAR') ? 'RESSACA' : 'VENTO'));
          fens.push({ iso, mes, tri, cat, ocorreu: f.ocorreu || 'PENDENTE' });
        });
      });

      const triFullLabelsMap = {
        '1º TRI': '1º TRI (DEZ–FEV)',
        '2º TRI': '2º TRI (MAR–MAI)',
        '3º TRI': '3º TRI (JUN–AGO)',
        '4º TRI': '4º TRI (SET–NOV)'
      };
      const trisVis = typeof obterTrimestresDisponiveisCicloSGQV53 === 'function'
        ? obterTrimestresDisponiveisCicloSGQV53(fYear, fens.map(x => x.tri))
        : ['1º TRI', '2º TRI', '3º TRI', '4º TRI'];
      const triData = trisVis.map(t => {
        const sub = fens.filter(x => x.tri === t);
        const sim = sub.filter(x => x.ocorreu === 'SIM').length;
        const parc = sub.filter(x => x.ocorreu === 'PARCIAL').length;
        const nao = sub.filter(x => x.ocorreu === 'NÃO').length;
        const pend = sub.filter(x => x.ocorreu === 'PENDENTE').length;
        const aval = sim + parc + nao;
        return { t, sim, parc, nao, pend, aval, taxa: aval ? Number((((sim + parc) / aval) * 100).toFixed(1)) : null };
      });
      const cats = ['VENTO', 'CHUVA', 'VISIBILIDADE', 'RESSACA'];
      const catData = cats.map(c => {
        const sub = fens.filter(x => x.cat === c);
        const sim = sub.filter(x => x.ocorreu === 'SIM').length;
        const parc = sub.filter(x => x.ocorreu === 'PARCIAL').length;
        const nao = sub.filter(x => x.ocorreu === 'NÃO').length;
        const aval = sim + parc + nao;
        return { c, tot: sub.length, sim, parc, nao, taxa: aval ? Number((((sim + parc) / aval) * 100).toFixed(1)) : null };
      });

      const chTri = renderSvgGroupedBarChart({
        title: `ALERTAS CNPA — VERIFICAÇÃO QUANTITATIVA TRIMESTRAL (${fYear === 'ALL' ? 'CONSOLIDADO' : 'CICLO ' + fYear})`,
        categories: trisVis.map(t => triFullLabelsMap[t] || t),
        series: [
          { name: 'SIM', color: '#004586', values: triData.map(x => x.sim) },
          { name: 'PARCIAL', color: '#FF420E', values: triData.map(x => x.parc) },
          { name: 'NÃO', color: '#FFD320', values: triData.map(x => x.nao) },
          { name: 'PENDENTE', color: '#64748b', values: triData.map(x => x.pend) }
        ],
        height: 250
      });
      const chTaxa = renderSvgGroupedBarChart({
        title: `ALERTAS CNPA — TAXA DE ACERTO (SIM + PARCIAL %) POR TRIMESTRE`,
        categories: trisVis,
        series: [{ name: 'Taxa de Acerto (%)', color: '#00A933', values: triData.map(x => x.taxa) }],
        maxVal: 100, isPercent: true, metaLine: 85, height: 250
      });
      const chFen = renderSvgGroupedBarChart({
        title: `ALERTAS CNPA — ACERTO POR FENÔMENO (${fYear === 'ALL' ? 'CONSOLIDADO' : fYear})`,
        categories: cats,
        series: [
          { name: 'SIM', color: '#004586', values: catData.map(x => x.sim) },
          { name: 'PARCIAL', color: '#FF420E', values: catData.map(x => x.parc) },
          { name: 'NÃO', color: '#FFD320', values: catData.map(x => x.nao) }
        ],
        height: 255, full: true
      });
      box.innerHTML = `<div class="sgq-charts-grid">${chTri}${chTaxa}</div>${chFen}`;
    }

    // =========================================================================
    // MÓDULO 27: SEGURANÇA CRIPTOGRÁFICA (CHAVE DE DADOS + SENHA DOS OFICIAIS),
    // CONTROLE DEDICADO SEÇÃO CH-12.2 & PERSONALIZAÇÃO DOS CAMPOS DA FICHA
    // =========================================================================
    const SEC_DATAKEY_LOCAL_STORAGE = 'smm_ch122_datakey_pc_v1';
    const SEC_OFFICER_SESSION_KEY = 'smm_ch122_officer_key_sess_v1';
    let sec122ActivePanel = 'efetivo';
    let secDataKeyAesObj = null;
    let secDataRsaPrivObj = null;
    let secOfficerAesObj = null;
    let secOfficerUnlockCallback = null;

    function bytesParaB64(uint8) {
      let bin = '';
      const chunk = 0x8000;
      for (let i = 0; i < uint8.length; i += chunk) {
        bin += String.fromCharCode.apply(null, uint8.subarray(i, i + chunk));
      }
      return btoa(bin);
    }

    function b64ParaBytes(b64) {
      const bin = atob(String(b64 || ''));
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }

    function gerarCodigoRecuperacaoForte() {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const rnd = new Uint8Array(24);
      crypto.getRandomValues(rnd);
      let s = '';
      for (let i = 0; i < 24; i++) {
        if (i > 0 && i % 4 === 0) s += '-';
        s += chars[rnd[i] % chars.length];
      }
      return s;
    }

    async function derivarChaveAesPbkdf2(passphrase, saltB64) {
      const enc = new TextEncoder();
      const baseKey = await crypto.subtle.importKey('raw', enc.encode(String(passphrase || '')), 'PBKDF2', false, ['deriveKey']);
      const salt = b64ParaBytes(saltB64);
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
      );
    }

    async function criptografarAesGcm(aesKey, obj) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const plain = new TextEncoder().encode(JSON.stringify(obj));
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plain);
      return { v: 1, iv: bytesParaB64(iv), ct: bytesParaB64(new Uint8Array(ct)) };
    }

    async function descriptografarAesGcm(aesKey, pkg) {
      if (!pkg || !pkg.iv || !pkg.ct) throw new Error('Pacote criptografado inválido.');
      const iv = b64ParaBytes(pkg.iv);
      const ct = b64ParaBytes(pkg.ct);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
      return JSON.parse(new TextDecoder().decode(plain));
    }

    async function criptografarBytesAesGcm(aesKey, uint8) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, uint8);
      return { v: 1, iv: bytesParaB64(iv), ct: bytesParaB64(new Uint8Array(ct)) };
    }

    async function descriptografarBytesAesGcm(aesKey, pkg) {
      const iv = b64ParaBytes(pkg.iv);
      const ct = b64ParaBytes(pkg.ct);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
      return new Uint8Array(plain);
    }

    async function criptografarHibridoRsaPublica(publicKeyJwk, obj) {
      const rsaPub = await crypto.subtle.importKey('jwk', publicKeyJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
      const aesKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
      const rawAes = await crypto.subtle.exportKey('raw', aesKey);
      const encKeyBuf = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, rsaPub, rawAes);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const plain = new TextEncoder().encode(JSON.stringify(obj));
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plain);
      return {
        enc: 'SMM-E2E-V1',
        ek: bytesParaB64(new Uint8Array(encKeyBuf)),
        iv: bytesParaB64(iv),
        ct: bytesParaB64(new Uint8Array(ct))
      };
    }

    async function descriptografarHibridoRsaPrivada(privateKey, pkg) {
      if (!pkg || pkg.enc !== 'SMM-E2E-V1') return pkg;
      const rawAes = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, privateKey, b64ParaBytes(pkg.ek));
      const aesKey = await crypto.subtle.importKey('raw', rawAes, { name: 'AES-GCM' }, false, ['decrypt']);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ParaBytes(pkg.iv) }, aesKey, b64ParaBytes(pkg.ct));
      return JSON.parse(new TextDecoder().decode(plain));
    }

    function garantirSecurityCfg() {
      if (!adestData.securityCfg || typeof adestData.securityCfg !== 'object') {
        adestData.securityCfg = criarSecurityCfgPadrao();
      } else {
        adestData.securityCfg = { ...criarSecurityCfgPadrao(), ...adestData.securityCfg };
      }
      return adestData.securityCfg;
    }

    function oficiaisEstaoDesbloqueados() {
      const cfg = garantirSecurityCfg();
      if (!cfg.officerPassEnabled) return true;
      return Boolean(secOfficerAesObj);
    }

    function militarEstaBloqueadoOficial(p) {
      return Boolean(p && p.isSectionMember && p.circle === 'Oficial' && !oficiaisEstaoDesbloqueados());
    }

    const SMM_CRYPTO_IDB_NAME_V55 = 'smm_ch122_crypto_v55';
    const SMM_CRYPTO_IDB_STORE_V55 = 'keys';
    const SMM_CRYPTO_IDB_DATAKEY_ID = 'sec_datakey_v55';
    let _smmCryptoIdbPromiseV55 = null;

    function _smmCryptoIdbOpen() {
      if (_smmCryptoIdbPromiseV55) return _smmCryptoIdbPromiseV55;
      if (typeof indexedDB === 'undefined') return Promise.resolve(null);
      _smmCryptoIdbPromiseV55 = new Promise(resolve => {
        try {
          const req = indexedDB.open(SMM_CRYPTO_IDB_NAME_V55, 1);
          req.onupgradeneeded = ev => {
            const db = ev.target.result;
            if (!db.objectStoreNames.contains(SMM_CRYPTO_IDB_STORE_V55)) {
              db.createObjectStore(SMM_CRYPTO_IDB_STORE_V55);
            }
          };
          req.onsuccess = ev => resolve(ev.target.result);
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
      return _smmCryptoIdbPromiseV55;
    }

    async function _smmCryptoIdbGet(key) {
      const db = await _smmCryptoIdbOpen();
      if (!db) return null;
      return new Promise(resolve => {
        try {
          const tx = db.transaction(SMM_CRYPTO_IDB_STORE_V55, 'readonly');
          const req = tx.objectStore(SMM_CRYPTO_IDB_STORE_V55).get(String(key));
          req.onsuccess = () => resolve(req.result ?? null);
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
    }

    async function _smmCryptoIdbPut(key, val) {
      const db = await _smmCryptoIdbOpen();
      if (!db) return false;
      return new Promise(resolve => {
        try {
          const tx = db.transaction(SMM_CRYPTO_IDB_STORE_V55, 'readwrite');
          const req = tx.objectStore(SMM_CRYPTO_IDB_STORE_V55).put(val, String(key));
          req.onsuccess = () => resolve(true);
          req.onerror = () => resolve(false);
        } catch (_) {
          resolve(false);
        }
      });
    }

    async function _smmCryptoIdbDel(key) {
      const db = await _smmCryptoIdbOpen();
      if (!db) return false;
      return new Promise(resolve => {
        try {
          const tx = db.transaction(SMM_CRYPTO_IDB_STORE_V55, 'readwrite');
          const req = tx.objectStore(SMM_CRYPTO_IDB_STORE_V55).delete(String(key));
          req.onsuccess = () => resolve(true);
          req.onerror = () => resolve(false);
        } catch (_) {
          resolve(false);
        }
      });
    }

    async function _garantirChaveAesNaoExportavelSMM(aesKey) {
      if (!aesKey) return null;
      if (aesKey.extractable === false) return aesKey;
      const rawBuf = await crypto.subtle.exportKey('raw', aesKey);
      const rawBytes = new Uint8Array(rawBuf);
      try {
        return await crypto.subtle.importKey('raw', rawBytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
      } finally {
        try { rawBytes.fill(0); } catch (_) {}
      }
    }

    async function _salvarChaveDadosNaoExportavelSMM(aesKeySource, rememberPc) {
      const nonExt = await _garantirChaveAesNaoExportavelSMM(aesKeySource);
      const curSid = typeof SYNC_CLIENT_ID !== 'undefined' ? String(SYNC_CLIENT_ID) : '';
      try {
        await _smmCryptoIdbPut(SMM_CRYPTO_IDB_DATAKEY_ID, {
          aesKey: nonExt,
          persistent: Boolean(rememberPc),
          sessionId: curSid,
          savedAt: Date.now()
        });
      } catch (_) {}
      try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(SEC_DATAKEY_LOCAL_STORAGE);
        if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(SEC_DATAKEY_LOCAL_STORAGE);
      } catch (_) {}
      return nonExt;
    }

    async function tentarRestaurarChavesEmSessao() {
      const cfg = garantirSecurityCfg();
      const curSid = typeof SYNC_CLIENT_ID !== 'undefined' ? String(SYNC_CLIENT_ID) : '';
      // 1) Tenta restaurar Chave de Dados como CryptoKey não-exportável do IndexedDB (v55.5 P0-B)
      if (cfg.dataKeyEnabled && !secDataKeyAesObj && cfg.encRsaPrivateKey) {
        try {
          const idbRec = await _smmCryptoIdbGet(SMM_CRYPTO_IDB_DATAKEY_ID);
          if (idbRec?.aesKey && (idbRec.persistent || (curSid && idbRec.sessionId === curSid))) {
            const privJwk = await descriptografarAesGcm(idbRec.aesKey, cfg.encRsaPrivateKey);
            const privKey = await crypto.subtle.importKey('jwk', privJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
            secDataKeyAesObj = idbRec.aesKey;
            secDataRsaPrivObj = privKey;
          }
        } catch (_) {
          secDataKeyAesObj = null;
          secDataRsaPrivObj = null;
        }
        // 1b) Migração automática e limpeza de JWK legado em localStorage/sessionStorage
        try {
          const fromLocal = typeof localStorage !== 'undefined' ? localStorage.getItem(SEC_DATAKEY_LOCAL_STORAGE) : null;
          const fromSession = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(SEC_DATAKEY_LOCAL_STORAGE) : null;
          const savedJwk = fromLocal || fromSession;
          if (!secDataKeyAesObj && savedJwk) {
            const jwk = JSON.parse(savedJwk);
            const aesTmp = await crypto.subtle.importKey('jwk', jwk, { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);
            const privJwk = await descriptografarAesGcm(aesTmp, cfg.encRsaPrivateKey);
            const privKey = await crypto.subtle.importKey('jwk', privJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
            secDataKeyAesObj = await _salvarChaveDadosNaoExportavelSMM(aesTmp, Boolean(fromLocal));
            secDataRsaPrivObj = privKey;
          } else if (savedJwk) {
            try { if (typeof localStorage !== 'undefined') localStorage.removeItem(SEC_DATAKEY_LOCAL_STORAGE); } catch (_) {}
            try { if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(SEC_DATAKEY_LOCAL_STORAGE); } catch (_) {}
          }
        } catch (e) {
          secDataKeyAesObj = null;
          secDataRsaPrivObj = null;
        }
      }
      // 2) Tenta restaurar Senha dos Oficiais (SOMENTE sessionStorage — nunca localStorage)
      if (cfg.officerPassEnabled && !secOfficerAesObj) {
        try {
          const savedOff = sessionStorage.getItem(SEC_OFFICER_SESSION_KEY);
          if (savedOff && cfg.officerCheckCipher) {
            const aesOff = await crypto.subtle.importKey('jwk', JSON.parse(savedOff), { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);
            const chk = await descriptografarAesGcm(aesOff, cfg.officerCheckCipher);
            if (chk?.ok === 'SMM_OFFICER_OK') {
              secOfficerAesObj = aesOff;
              await descriptografarOficiaisEmMemoria();
            }
          }
        } catch (e) {
          secOfficerAesObj = null;
        }
      }
      atualizarPillsSegurancaSecao122();
    }

    function atualizarPillsSegurancaSecao122() {
      const cfg = garantirSecurityCfg();
      const bData = document.getElementById('btnSec122DataKeyPill');
      if (bData) {
        if (!cfg.dataKeyEnabled) {
          bData.textContent = '🔐 Configurar Chave Dados';
          bData.className = 'btn btn-xs btn-warn';
        } else if (secDataRsaPrivObj) {
          bData.textContent = '🔐 Chave Dados: Ativa';
          bData.className = 'btn btn-xs btn-success';
        } else {
          bData.textContent = '🔐 Desbloquear Chave Dados';
          bData.className = 'btn btn-xs btn-danger';
        }
      }
      const bOff = document.getElementById('btnSec122OfficerPill');
      if (bOff) {
        if (!cfg.officerPassEnabled) {
          bOff.textContent = '🎖️ Criar Senha Oficiais';
          bOff.className = 'btn btn-xs btn-warn';
        } else if (secOfficerAesObj) {
          bOff.textContent = '🎖️ Oficiais: 🔓 (Bloquear)';
          bOff.className = 'btn btn-xs btn-success';
        } else {
          bOff.textContent = '🎖️ Oficiais: 🔒 Bloqueado';
          bOff.className = 'btn btn-xs btn-danger';
        }
      }
    }

    function _temCamposSensiveisPessoaPreenchidosSMM(p) {
      if (!p || typeof p !== 'object') return false;
      return Boolean(
        String(p.nomeCompleto || '').trim()
        || String(p.nip || '').trim()
        || String(p.obs || '').trim()
        || String(p.photoDataUrl || '').trim()
        || (p.secProfile && typeof p.secProfile === 'object' && Object.keys(p.secProfile).length > 0)
      );
    }

    async function hidratarAdestRemotoParaMergeSMM(remoteObj) {
      if (!remoteObj || typeof remoteObj !== 'object') return remoteObj;
      const clone = JSON.parse(JSON.stringify(remoteObj));
      const cfg = (clone.securityCfg && typeof clone.securityCfg === 'object')
        ? { ...criarSecurityCfgPadrao(), ...clone.securityCfg }
        : garantirSecurityCfg();
      const people = Array.isArray(clone.people) ? clone.people : [];
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        if (!p || !p.isSectionMember) continue;
        if (p.circle === 'Oficial' && cfg.officerPassEnabled && p.encOfficerData) {
          if (secOfficerAesObj) {
            try {
              const dec = await descriptografarAesGcm(secOfficerAesObj, p.encOfficerData);
              p.nomeCompleto = dec.nomeCompleto || '';
              p.nip = dec.nip || '';
              p.sectionRole = dec.sectionRole || p.sectionRole || '';
              p.obs = dec.obs || '';
              p.photoDataUrl = dec.photoDataUrl || '';
              p.secProfile = dec.secProfile || criarPerfilSecaoPadrao(p);
              p._officerLocked = false;
            } catch (_) {
              p._officerLocked = true;
            }
          } else {
            p._officerLocked = true;
          }
        } else if (p.circle !== 'Oficial' && cfg.dataKeyEnabled && p.encSectionData) {
          if (secDataRsaPrivObj) {
            try {
              const dec = await descriptografarHibridoRsaPrivada(secDataRsaPrivObj, p.encSectionData);
              p.nomeCompleto = dec.nomeCompleto || '';
              p.nip = dec.nip || '';
              p.sectionRole = dec.sectionRole || p.sectionRole || '';
              p.obs = dec.obs || '';
              p.photoDataUrl = dec.photoDataUrl || '';
              p.secProfile = dec.secProfile || criarPerfilSecaoPadrao(p);
              p._sectionLocked = false;
            } catch (_) {
              p._sectionLocked = true;
            }
          } else {
            p._sectionLocked = true;
          }
        }
      }
      return clone;
    }
    if (typeof window !== 'undefined') {
      window.hidratarAdestRemotoParaMergeSMM = hidratarAdestRemotoParaMergeSMM;
    }

    async function prepararAdestDataParaNuvem(rawData) {
      const clone = JSON.parse(JSON.stringify(rawData));
      const cfg = clone.securityCfg || criarSecurityCfgPadrao();
      const people = Array.isArray(clone.people) ? clone.people : [];
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        if (!p || !p.isSectionMember) continue;
        const temConteudo = _temCamposSensiveisPessoaPreenchidosSMM(p);
        if (p.circle === 'Oficial' && cfg.officerPassEnabled) {
          const podeRecifrarOf = Boolean(
            secOfficerAesObj && !p._officerLocked && (temConteudo || !p.encOfficerData || p._allowEmptyEncrypt === true)
          );
          if (podeRecifrarOf) {
            const secretPayload = {
              nomeCompleto: p.nomeCompleto || '',
              nip: p.nip || '',
              sectionRole: p.sectionRole || '',
              obs: p.obs || '',
              photoDataUrl: p.photoDataUrl || '',
              secProfile: p.secProfile || criarPerfilSecaoPadrao(p)
            };
            p.encOfficerData = await criptografarAesGcm(secOfficerAesObj, secretPayload);
            p.nomeCompleto = ''; p.nip = ''; p.obs = ''; p.photoDataUrl = ''; p.secProfile = null;
            delete p._officerLocked;
            delete p._allowEmptyEncrypt;
          } else if (p.encOfficerData) {
            p.nomeCompleto = ''; p.nip = ''; p.obs = ''; p.photoDataUrl = ''; p.secProfile = null;
            delete p._officerLocked;
            delete p._allowEmptyEncrypt;
          }
        } else if (p.circle !== 'Oficial' && cfg.dataKeyEnabled && cfg.rsaPublicKeyJwk) {
          const podeRecifrarSec = Boolean(
            !p._sectionLocked && (temConteudo || !p.encSectionData || p._allowEmptyEncrypt === true)
          );
          if (podeRecifrarSec) {
            const secretPayload = {
              nomeCompleto: p.nomeCompleto || '',
              nip: p.nip || '',
              sectionRole: p.sectionRole || '',
              obs: p.obs || '',
              photoDataUrl: p.photoDataUrl || '',
              secProfile: p.secProfile || criarPerfilSecaoPadrao(p)
            };
            p.encSectionData = await criptografarHibridoRsaPublica(cfg.rsaPublicKeyJwk, secretPayload);
            p.nomeCompleto = ''; p.nip = ''; p.obs = ''; p.photoDataUrl = ''; p.secProfile = null;
            delete p._sectionLocked;
            delete p._allowEmptyEncrypt;
          } else if (p.encSectionData) {
            p.nomeCompleto = ''; p.nip = ''; p.obs = ''; p.photoDataUrl = ''; p.secProfile = null;
            delete p._sectionLocked;
            delete p._allowEmptyEncrypt;
          }
        }
      }
      return clone;
    }

    async function descriptografarOficiaisEmMemoria() {
      const cfg = garantirSecurityCfg();
      for (const p of (adestData.people || [])) {
        if (!p || !p.isSectionMember) continue;
        if (p.circle === 'Oficial' && cfg.officerPassEnabled && p.encOfficerData) {
          if (secOfficerAesObj) {
            try {
              const dec = await descriptografarAesGcm(secOfficerAesObj, p.encOfficerData);
              p.nomeCompleto = dec.nomeCompleto || '';
              p.nip = dec.nip || '';
              p.sectionRole = dec.sectionRole || p.sectionRole || '';
              p.obs = dec.obs || '';
              p.photoDataUrl = dec.photoDataUrl || '';
              p.secProfile = dec.secProfile || criarPerfilSecaoPadrao(p);
              p._officerLocked = false;
            } catch (e) { p._officerLocked = true; }
          } else {
            p.nomeCompleto = ''; p.nip = ''; p.obs = ''; p.photoDataUrl = ''; p.secProfile = null;
            p._officerLocked = true;
          }
        } else if (p.circle !== 'Oficial' && cfg.dataKeyEnabled && p.encSectionData) {
          if (secDataRsaPrivObj) {
            try {
              const dec = await descriptografarHibridoRsaPrivada(secDataRsaPrivObj, p.encSectionData);
              p.nomeCompleto = dec.nomeCompleto || '';
              p.nip = dec.nip || '';
              p.sectionRole = dec.sectionRole || p.sectionRole || '';
              p.obs = dec.obs || '';
              p.photoDataUrl = dec.photoDataUrl || '';
              p.secProfile = dec.secProfile || criarPerfilSecaoPadrao(p);
              p._sectionLocked = false;
            } catch (e) { p._sectionLocked = true; }
          } else {
            p.nomeCompleto = ''; p.nip = ''; p.obs = ''; p.photoDataUrl = ''; p.secProfile = null;
            p._sectionLocked = true;
          }
        }
      }
    }

    function abrirModalChaveDadosSecao() {
      const cfg = garantirSecurityCfg();
      const body = document.getElementById('secCryptoModalBody');
      const foot = document.getElementById('secCryptoModalFoot');
      if (!body || !foot) return;

      if (!cfg.dataKeyEnabled) {
        document.getElementById('secCryptoModalTitle').textContent = '🔐 Criar Chave de Proteção dos Dados (CH-12.2)';
        body.innerHTML = `
          <div style="background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.4);border-radius:8px;padding:10px 12px;font-size:0.79rem;line-height:1.45;">
            <b>Como funciona a proteção ponta a ponta:</b><br/>
            • A senha <code>ch122</code> continua sendo usada para abrir a Área Exclusiva.<br/>
            • Esta <b>Chave de Proteção dos Dados</b> (8 ou mais caracteres) cria um cadeado criptográfico (<b>RSA-2048 + AES-256</b>): tudo o que o militar enviar pelo celular no <b>Link Geral</b> (NIP, endereço, telefone, CNH, férias e documentos) chega <b>criptografado</b> na nuvem e só abre com esta chave.<br/>
            • Você digita uma vez neste computador e recebe um <b>Código de Recuperação</b> para guardar em local seguro.
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;">
            <div class="field"><label>Nova Chave de Proteção (mín. 8 caracteres) *</label><input id="secDataKeyNew1" type="password" placeholder="Ex.: Marinha#CH122!2026" /></div>
            <div class="field"><label>Confirmar Chave *</label><input id="secDataKeyNew2" type="password" placeholder="Repita a mesma chave" /></div>
          </div>
          <label style="display:flex;align-items:center;gap:7px;font-size:0.78rem;cursor:pointer;">
            <input id="secDataKeyRememberPc" type="checkbox" checked style="width:16px;height:16px;accent-color:var(--success);" />
            <span>Lembrar chave neste computador (não pedir toda vez neste navegador)</span>
          </label>`;
        foot.innerHTML = `
          <button class="btn" onclick="fecharModal('secCryptoSetupBackdrop')">Cancelar</button>
          <button class="btn btn-success" style="font-weight:800;" onclick="criarChaveDadosSecao()">🔐 Ativar Criptografia Agora</button>`;
      } else if (!secDataRsaPrivObj) {
        document.getElementById('secCryptoModalTitle').textContent = '🔐 Desbloquear Chave de Proteção dos Dados';
        body.innerHTML = `
          <div style="font-size:0.79rem;color:var(--text-muted);line-height:1.45;">
            Digite sua <b>Chave de Proteção dos Dados</b> para descriptografar as fichas enviadas pelos militares pelo Link Geral e abrir anexos protegidos.
          </div>
          <div class="field"><label>Chave de Proteção dos Dados</label><input id="secDataKeyUnlockInput" type="password" placeholder="Digite sua chave..." onkeydown="if(event.key==='Enter')desbloquearChaveDadosSecao()" /></div>
          <label style="display:flex;align-items:center;gap:7px;font-size:0.78rem;cursor:pointer;">
            <input id="secDataKeyRememberUnlock" type="checkbox" checked style="width:16px;height:16px;accent-color:var(--success);" />
            <span>Lembrar neste computador</span>
          </label>
          <details style="margin-top:4px;font-size:0.75rem;color:var(--text-muted);">
            <summary style="cursor:pointer;color:var(--accent);font-weight:700;">Esqueceu a chave? Usar Código de Recuperação</summary>
            <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">
              <input id="secDataKeyRecoveryInput" class="inline-input mono" style="flex:1;" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" />
              <button type="button" class="btn btn-xs btn-warn" onclick="recuperarChaveDadosComCodigo()">♻️ Recuperar</button>
            </div>
          </details>`;
        foot.innerHTML = `
          <button class="btn" onclick="fecharModal('secCryptoSetupBackdrop')">Cancelar</button>
          <button class="btn btn-primary" style="font-weight:800;" onclick="desbloquearChaveDadosSecao()">🔓 Desbloquear</button>`;
      } else {
        document.getElementById('secCryptoModalTitle').textContent = '🔐 Chave de Proteção dos Dados — Ativa';
        body.innerHTML = `
          <div style="background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.45);border-radius:8px;padding:10px 12px;font-size:0.80rem;">
            ✅ <b>Criptografia ponta a ponta ATIVA neste computador!</b><br/>
            Todas as fichas enviadas pelo Link Geral (<code>?cadastro=1</code>) chegam cifradas com <b>RSA-2048 + AES-256-GCM</b> e são abertas automaticamente na sua fila <b>📥 Fichas Recebidas</b>.
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-warn" onclick="esquecerChaveDadosEstePC()">🔒 Esquecer Chave neste Computador</button>
          </div>`;
        foot.innerHTML = `<button class="btn btn-primary" onclick="fecharModal('secCryptoSetupBackdrop')">Fechar</button>`;
      }
      document.getElementById('secCryptoSetupBackdrop')?.classList.add('open');
    }

    async function criarChaveDadosSecao() {
      const k1 = (document.getElementById('secDataKeyNew1')?.value || '').trim();
      const k2 = (document.getElementById('secDataKeyNew2')?.value || '').trim();
      const remember = Boolean(document.getElementById('secDataKeyRememberPc')?.checked);
      if (k1.length < 8) { mostrarToast('⚠️ A Chave de Proteção precisa ter pelo menos 8 caracteres.'); return; }
      if (k1 !== k2) { mostrarToast('⚠️ As duas chaves digitadas não conferem.'); return; }
      try {
        mostrarToast('🔐 Gerando par de chaves RSA-2048 + AES-256...');
        const salt = bytesParaB64(crypto.getRandomValues(new Uint8Array(16)));
        const aesKey = await derivarChaveAesPbkdf2(k1, salt);
        const rsaPair = await crypto.subtle.generateKey(
          { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
          true, ['encrypt', 'decrypt']
        );
        const pubJwk = await crypto.subtle.exportKey('jwk', rsaPair.publicKey);
        const privJwk = await crypto.subtle.exportKey('jwk', rsaPair.privateKey);
        const dataAesJwk = await crypto.subtle.exportKey('jwk', aesKey);
        const encPriv = await criptografarAesGcm(aesKey, privJwk);

        const recoveryCode = gerarCodigoRecuperacaoForte();
        const recSalt = bytesParaB64(crypto.getRandomValues(new Uint8Array(16)));
        const recAes = await derivarChaveAesPbkdf2(recoveryCode, recSalt);
        const encRecBundle = {
          v: 2,
          salt: recSalt,
          data: await criptografarAesGcm(recAes, { privJwk, dataAesJwk })
        };

        const cfg = garantirSecurityCfg();
        cfg.dataKeyEnabled = true;
        cfg.dataKeySalt = salt;
        cfg.rsaPublicKeyJwk = pubJwk;
        cfg.encRsaPrivateKey = encPriv;
        cfg.encRecoveryBundle = encRecBundle;

        secDataKeyAesObj = await _salvarChaveDadosNaoExportavelSMM(aesKey, remember);
        secDataRsaPrivObj = await crypto.subtle.importKey('jwk', privJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);

        await salvarAdestNuvem();
        atualizarPillsSegurancaSecao122();

        const body = document.getElementById('secCryptoModalBody');
        const foot = document.getElementById('secCryptoModalFoot');
        if (body && foot) {
          body.innerHTML = `
            <div style="background:rgba(245,158,11,0.14);border:1.5px solid rgba(245,158,11,0.55);border-radius:9px;padding:12px;">
              <strong style="color:#fbbf24;font-size:0.9rem;">🔑 GUARDE SEU CÓDIGO DE RECUPERAÇÃO (EXIBIDO UMA ÚNICA VEZ!)</strong>
              <p style="font-size:0.78rem;margin:6px 0;line-height:1.4;">Anote ou imprima este código e guarde em local seguro. Se um dia esquecer a Chave de Proteção dos Dados, somente com ele será possível recuperar as fichas criptografadas:</p>
              <div class="mono" style="font-size:1.1rem;font-weight:900;letter-spacing:0.08em;background:rgba(0,0,0,0.35);padding:10px;border-radius:7px;text-align:center;color:#34d399;user-select:all;">${escapeHtml(recoveryCode)}</div>
              <div style="display:flex;gap:8px;justify-content:center;margin-top:8px;">
                <button type="button" class="btn btn-xs btn-info" onclick="copiarTexto('${escapeHtml(recoveryCode)}','🔑 Código de Recuperação copiado!')">📋 Copiar Código</button>
              </div>
            </div>`;
          foot.innerHTML = `<button class="btn btn-success" style="font-weight:800;" onclick="fecharModal('secCryptoSetupBackdrop');renderizarPainelSecaoCH122()">✅ Já guardei — Continuar</button>`;
        }
        mostrarToast('🔐 Criptografia ponta a ponta ativada com sucesso!');
      } catch (e) {
        mostrarToast(`⚠️ Erro ao configurar criptografia: ${e?.message || e}`);
      }
    }

    async function desbloquearChaveDadosSecao() {
      const k = (document.getElementById('secDataKeyUnlockInput')?.value || '').trim();
      const remember = Boolean(document.getElementById('secDataKeyRememberUnlock')?.checked);
      const cfg = garantirSecurityCfg();
      if (!k) { mostrarToast('⚠️ Digite a Chave de Proteção.'); return; }
      try {
        const aes = await derivarChaveAesPbkdf2(k, cfg.dataKeySalt);
        const privJwk = await descriptografarAesGcm(aes, cfg.encRsaPrivateKey);
        const privKey = await crypto.subtle.importKey('jwk', privJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
        secDataKeyAesObj = await _salvarChaveDadosNaoExportavelSMM(aes, remember);
        secDataRsaPrivObj = privKey;
        atualizarPillsSegurancaSecao122();
        fecharModal('secCryptoSetupBackdrop');
        if (typeof sincronizarInboxPortalPublico === 'function') await sincronizarInboxPortalPublico();
        renderizarPainelSecaoCH122();
        mostrarToast('🔓 Chave de Proteção dos Dados desbloqueada!');
      } catch (e) {
        mostrarToast('❌ Chave incorreta. Tente novamente ou use o Código de Recuperação.');
      }
    }

    async function recuperarChaveDadosComCodigo() {
      const code = (document.getElementById('secDataKeyRecoveryInput')?.value || '').trim().toUpperCase();
      const cfg = garantirSecurityCfg();
      if (!code || !cfg.encRecoveryBundle?.salt) { mostrarToast('⚠️ Informe o Código de Recuperação.'); return; }
      try {
        const recAes = await derivarChaveAesPbkdf2(code, cfg.encRecoveryBundle.salt);
        const recPayload = await descriptografarAesGcm(recAes, cfg.encRecoveryBundle.data);
        let privJwk = recPayload;
        let targetAes = recAes;
        if (recPayload && typeof recPayload === 'object' && recPayload.privJwk) {
          privJwk = recPayload.privJwk;
          if (recPayload.dataAesJwk) {
            targetAes = await crypto.subtle.importKey('jwk', recPayload.dataAesJwk, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
          }
        }
        const privKey = await crypto.subtle.importKey('jwk', privJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
        secDataKeyAesObj = await _salvarChaveDadosNaoExportavelSMM(targetAes, false);
        secDataRsaPrivObj = privKey;
        atualizarPillsSegurancaSecao122();
        fecharModal('secCryptoSetupBackdrop');
        renderizarPainelSecaoCH122();
        mostrarToast('♻️ Acesso recuperado com sucesso pelo Código de Recuperação!');
      } catch (e) {
        mostrarToast('❌ Código de Recuperação inválido.');
      }
    }

    function esquecerChaveDadosEstePC() {
      secDataKeyAesObj = null;
      secDataRsaPrivObj = null;
      _smmCryptoIdbDel(SMM_CRYPTO_IDB_DATAKEY_ID).catch(() => {});
      try {
        localStorage.removeItem(SEC_DATAKEY_LOCAL_STORAGE);
        sessionStorage.removeItem(SEC_DATAKEY_LOCAL_STORAGE);
      } catch (e) {}
      atualizarPillsSegurancaSecao122();
      fecharModal('secCryptoSetupBackdrop');
      renderizarPainelSecaoCH122();
      mostrarToast('🔒 Chave de Proteção removida deste computador.');
    }

    // --- SENHA EXCLUSIVA DOS OFICIAIS (CRIPTOGRAFIA AES-256-GCM POR SESSÃO) ---
    function clicarBotaoSenhaOficiais() {
      const cfg = garantirSecurityCfg();
      if (cfg.officerPassEnabled && secOfficerAesObj) {
        bloquearSenhaOficiaisSecao(false);
      } else {
        abrirModalSenhaOficiaisSecao(null);
      }
    }

    function bloquearSenhaOficiaisSecao(silencioso = false) {
      secOfficerAesObj = null;
      try { sessionStorage.removeItem(SEC_OFFICER_SESSION_KEY); } catch (e) {}
      descriptografarOficiaisEmMemoria().catch(() => {});
      atualizarPillsSegurancaSecao122();
      if (document.getElementById('secSubSecao122')?.classList.contains('active')) renderizarPainelSecaoCH122();
      if (!silencioso) mostrarToast('🔒 Fichas dos Oficiais bloqueadas nesta sessão.');
    }

    function exigirDesbloqueioOficiais(callback) {
      if (oficiaisEstaoDesbloqueados()) {
        if (typeof callback === 'function') callback();
        return;
      }
      abrirModalSenhaOficiaisSecao(callback);
    }

    function abrirModalSenhaOficiaisSecao(onSuccessCb = null) {
      secOfficerUnlockCallback = typeof onSuccessCb === 'function' ? onSuccessCb : null;
      const cfg = garantirSecurityCfg();
      const body = document.getElementById('secOfficerPinBody');
      const foot = document.getElementById('secOfficerPinFoot');
      if (!body || !foot) return;

      if (!cfg.officerPassEnabled) {
        document.getElementById('secOfficerPinTitle').textContent = '🎖️ Definir Senha Exclusiva dos Oficiais';
        body.innerHTML = `
          <div style="background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.45);border-radius:8px;padding:10px 12px;font-size:0.79rem;line-height:1.45;">
            <b>Proteção Dupla para Oficiais da Seção CH-12.2:</b><br/>
            • Na lista aparecem <b>somente Posto + Nome de Guerra + 🔒</b>.<br/>
            • A ficha completa, anexos, alertas, hover preview, impressões e exportações dos Oficiais ficam <b>criptografados na nuvem (AES-256-GCM)</b> com esta senha — nem quem souber a senha <code>ch122</code> da Seção consegue abrir.<br/>
            • Desbloqueia 1 vez por sessão e tranca automaticamente ao bloquear/sair da Área Exclusiva.
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="field"><label>Criar Senha dos Oficiais (mín. 6 caracteres) *</label><input id="secOffPassNew1" type="password" placeholder="Defina sua senha exclusiva" /></div>
            <div class="field"><label>Confirmar Senha *</label><input id="secOffPassNew2" type="password" placeholder="Repita a senha" onkeydown="if(event.key==='Enter')criarSenhaOficiaisSecao()" /></div>
          </div>`;
        foot.innerHTML = `
          <button class="btn" onclick="fecharModal('secOfficerPinBackdrop')">Cancelar</button>
          <button class="btn btn-warn" style="font-weight:800;" onclick="criarSenhaOficiaisSecao()">🎖️ Ativar Proteção dos Oficiais</button>`;
      } else {
        document.getElementById('secOfficerPinTitle').textContent = '🎖️ Desbloquear Fichas dos Oficiais (Sessão Atual)';
        body.innerHTML = `
          <div style="font-size:0.79rem;color:var(--text-muted);line-height:1.42;">
            Os dados pessoais, carreira, IS, anexos e alertas dos <b>Oficiais da Seção CH-12.2</b> estão criptografados com sua senha exclusiva. Digite-a abaixo para desbloquear nesta sessão:
          </div>
          <div class="field"><label>Senha dos Oficiais</label><input id="secOffPassUnlock" type="password" placeholder="Digite a Senha dos Oficiais..." onkeydown="if(event.key==='Enter')desbloquearSenhaOficiaisSecao()" /></div>`;
        foot.innerHTML = `
          <button class="btn" onclick="fecharModal('secOfficerPinBackdrop')">Cancelar</button>
          <button class="btn btn-primary" style="font-weight:800;" onclick="desbloquearSenhaOficiaisSecao()">🔓 Desbloquear Oficiais</button>`;
      }
      document.getElementById('secOfficerPinBackdrop')?.classList.add('open');
      setTimeout(() => document.getElementById(cfg.officerPassEnabled ? 'secOffPassUnlock' : 'secOffPassNew1')?.focus(), 70);
    }

    async function criarSenhaOficiaisSecao() {
      const p1 = (document.getElementById('secOffPassNew1')?.value || '').trim();
      const p2 = (document.getElementById('secOffPassNew2')?.value || '').trim();
      if (p1.length < 6) { mostrarToast('⚠️ A Senha dos Oficiais precisa ter pelo menos 6 caracteres.'); return; }
      if (p1 !== p2) { mostrarToast('⚠️ As senhas não conferem.'); return; }
      try {
        const _rootV57 = typeof window !== 'undefined' ? window : globalThis;
        const salt = bytesParaB64(crypto.getRandomValues(new Uint8Array(16)));
        const aesOff = await derivarChaveAesPbkdf2(p1, salt);
        const chk = await criptografarAesGcm(aesOff, { ok: 'SMM_OFFICER_OK', createdAt: new Date().toISOString() });
        const cfg = garantirSecurityCfg();
        cfg.officerPassEnabled = true;
        cfg.officerSalt = salt;
        cfg.officerCheckCipher = chk;
        secOfficerAesObj = aesOff;
        try { sessionStorage.setItem(SEC_OFFICER_SESSION_KEY, JSON.stringify(await crypto.subtle.exportKey('jwk', aesOff))); } catch (_) {}
        if (typeof _rootV57.sincronizarEnvelopeMestreOficiaisV57 === 'function') {
          await _rootV57.sincronizarEnvelopeMestreOficiaisV57(aesOff).catch(() => {});
        }
        await salvarAdestNuvem();
        atualizarPillsSegurancaSecao122();
        fecharModal('secOfficerPinBackdrop');
        renderizarPainelSecaoCH122();
        mostrarToast('🎖️ Senha exclusiva dos Oficiais ativada e dados criptografados na nuvem!');
        if (secOfficerUnlockCallback) { const cb = secOfficerUnlockCallback; secOfficerUnlockCallback = null; cb(); }
      } catch (e) {
        mostrarToast(`⚠️ Erro ao ativar Senha dos Oficiais: ${e?.message || e}`);
      }
    }

    async function desbloquearSenhaOficiaisSecao() {
      const p = (document.getElementById('secOffPassUnlock')?.value || '').trim();
      const cfg = garantirSecurityCfg();
      if (!p) { mostrarToast('⚠️ Digite a Senha dos Oficiais.'); return; }
      try {
        const _rootV57 = typeof window !== 'undefined' ? window : globalThis;
        let aesOff = null;
        let desbloqueouViaMestre = false;
        if (cfg.officerSalt && cfg.officerCheckCipher) {
          try {
            const cand = await derivarChaveAesPbkdf2(p, cfg.officerSalt);
            const chk = await descriptografarAesGcm(cand, cfg.officerCheckCipher);
            if (chk?.ok === 'SMM_OFFICER_OK') aesOff = cand;
          } catch (_) {}
        }
        if (!aesOff && typeof _rootV57.validarSenhaMestreV57 === 'function') {
          const okMestre = await _rootV57.validarSenhaMestreV57(p).catch(() => false);
          if (okMestre && cfg.masterAuth?.wrappedOfficerKey && typeof _rootV57.destravarOficiaisComChaveMestreSessaoV57 === 'function') {
            await _rootV57.destravarOficiaisComChaveMestreSessaoV57(p).catch(() => null);
            if (secOfficerAesObj) {
              aesOff = secOfficerAesObj;
              desbloqueouViaMestre = true;
            }
          }
        }
        if (!aesOff) throw new Error('inválida');
        secOfficerAesObj = aesOff;
        try { sessionStorage.setItem(SEC_OFFICER_SESSION_KEY, JSON.stringify(await crypto.subtle.exportKey('jwk', aesOff))); } catch (_) {}
        if (!desbloqueouViaMestre) {
          await descriptografarOficiaisEmMemoria();
          if (typeof _rootV57.sincronizarEnvelopeMestreOficiaisV57 === 'function') {
            await _rootV57.sincronizarEnvelopeMestreOficiaisV57(aesOff).catch(() => {});
          }
        }
        atualizarPillsSegurancaSecao122();
        fecharModal('secOfficerPinBackdrop');
        renderizarPainelSecaoCH122();
        mostrarToast(desbloqueouViaMestre ? '🔐 Fichas dos Oficiais desbloqueadas com Chave Mestre!' : '🔓 Fichas dos Oficiais desbloqueadas nesta sessão!');
        if (secOfficerUnlockCallback) { const cb = secOfficerUnlockCallback; secOfficerUnlockCallback = null; cb(); }
      } catch (e) {
        mostrarToast('❌ Senha dos Oficiais incorreta.');
      }
    }

    (function registrarBridgeOficiaisV57() {
      const _root = typeof window !== 'undefined' ? window : globalThis;
      _root._smmOfficerCryptoBridgeV57 = {
        getAes: () => secOfficerAesObj,
        setAes: async (aes) => {
          secOfficerAesObj = aes || null;
          try {
            if (aes) {
              sessionStorage.setItem(SEC_OFFICER_SESSION_KEY, JSON.stringify(await crypto.subtle.exportKey('jwk', aes)));
            } else {
              sessionStorage.removeItem(SEC_OFFICER_SESSION_KEY);
            }
          } catch (_) {}
        },
        clear: () => {
          secOfficerAesObj = null;
          try { sessionStorage.removeItem(SEC_OFFICER_SESSION_KEY); } catch (_) {}
        },
        decryptAll: () => descriptografarOficiaisEmMemoria(),
        derivarChaveAesPbkdf2,
        criptografarAesGcm,
        descriptografarAesGcm,
        atualizarPills: () => atualizarPillsSegurancaSecao122(),
        garantirSecurityCfg,
        salvarAdestNuvem,
        renderizarPainel: () => renderizarPainelSecaoCH122(),
        bytesParaB64
      };
    })();

    // --- PERSONALIZAÇÃO DOS CAMPOS EXTRAS DA FICHA DOS MILITARES ---
    function obterCamposPersonalizadosFicha() {
      if (!Array.isArray(adestData.customFields)) adestData.customFields = [];
      return adestData.customFields;
    }

    const SEC122_BASE_FICHA_FIELDS_V47 = [
      { key: 'circle', section: '1. Pessoais', label: '⭐ Círculo (Oficial / Praça)', locked: true },
      { key: 'nomeGuerra', section: '1. Pessoais', label: 'Nome de Guerra', locked: true },
      { key: 'nip', section: '1. Pessoais', label: 'NIP *', locked: true },
      { key: 'sectionRole', section: '1. Pessoais', label: 'Função na Seção' },
      { key: 'birthDate', section: '1. Pessoais', label: '🎂 Nascimento' },
      { key: 'embarkDate', section: '1. Pessoais', label: '⚓ Embarque (CHM)' },
      { key: 'phone', section: '1. Pessoais', label: '📞 Telefone / WhatsApp' },
      { key: 'emailZimbra', section: '1. Pessoais', label: '✉️ E-mail Zimbra' },
      { key: 'emailPessoal', section: '1. Pessoais', label: '📧 E-mail Pessoal' },
      { key: 'address', section: '1. Pessoais', label: '🏠 Endereço Completo + CEP' },
      { key: 'emergencyName', section: '1. Pessoais', label: '🆘 Contato de Emergência' },
      { key: 'bloodType', section: '1. Pessoais', label: '🩸 Sangue' },
      { key: 'maritalStatus', section: '1. Pessoais', label: 'Estado Civil' },
      { key: 'favoriteTeam', section: '1. Pessoais', label: '⚽ Time do Coração' },
      { key: 'instagram', section: '1. Pessoais', label: '📷 Instagram' },
      { key: 'currentGradLabel', section: '2. Carreira & IS', label: 'Graduação Atual / Promoção' },
      { key: 'lastIsDate', section: '2. Carreira & IS', label: '🩺 Última Inspeção de Saúde' },
      { key: 'lastTafDate', section: '2. Carreira & IS', label: '🏃 Último TAF / Próximo Prazo' },
      { key: 'seaDays', section: '2. Carreira & IS', label: '⚓ Dias de Mar' },
      { key: 'secSituation', section: '3. Férias & SITREP', label: 'Situação Padrão / Férias' }
    ];

    function obterConfigModeloFichaV47() {
      if (!adestData.fichaTemplateConfig || typeof adestData.fichaTemplateConfig !== 'object') {
        adestData.fichaTemplateConfig = { hiddenBase: {}, renamedBase: {} };
      }
      if (!adestData.fichaTemplateConfig.hiddenBase) adestData.fichaTemplateConfig.hiddenBase = {};
      if (!adestData.fichaTemplateConfig.renamedBase) adestData.fichaTemplateConfig.renamedBase = {};
      return adestData.fichaTemplateConfig;
    }

    function obterLabelCampoFichaV47(key, fallback) {
      const cfg = obterConfigModeloFichaV47();
      const custom = String(cfg.renamedBase?.[key] || '').trim();
      return custom || fallback || key;
    }

    function campoBaseFichaVisivelV47(key) {
      const cfg = obterConfigModeloFichaV47();
      return !cfg.hiddenBase?.[key];
    }

    async function alternarVisibilidadeCampoBaseV47(key) {
      const def = SEC122_BASE_FICHA_FIELDS_V47.find(x => x.key === key);
      if (def?.locked) {
        mostrarToast('🔒 Campo obrigatório de identificação não pode ser ocultado.');
        return;
      }
      const cfg = obterConfigModeloFichaV47();
      cfg.hiddenBase[key] = !cfg.hiddenBase[key];
      await salvarAdestNuvem();
      renderizarModalCamposPersonalizados();
      mostrarToast(cfg.hiddenBase[key] ? `🙈 Campo "${def?.label || key}" ocultado na ficha.` : `👁️ Campo "${def?.label || key}" reexibido na ficha.`);
    }

    async function renomearCampoBaseFichaV47(key, newLabel) {
      const cfg = obterConfigModeloFichaV47();
      const clean = String(newLabel || '').trim();
      const def = SEC122_BASE_FICHA_FIELDS_V47.find(x => x.key === key);
      if (!clean || clean === def?.label) delete cfg.renamedBase[key];
      else cfg.renamedBase[key] = clean;
      await salvarAdestNuvem();
      mostrarToast('✏️ Rótulo da ficha atualizado.');
    }

    async function resetarModeloFichaPadraoV47() {
      adestData.fichaTemplateConfig = { hiddenBase: {}, renamedBase: {} };
      await salvarAdestNuvem();
      renderizarModalCamposPersonalizados();
      mostrarToast('↺ Modelo da ficha restaurado para o padrão.');
    }

    function abrirModalCamposPersonalizadosFicha() {
      renderizarModalCamposPersonalizados();
      document.getElementById('secCustomFieldsBackdrop')?.classList.add('open');
    }

    function renderizarModalCamposPersonalizados() {
      const box = document.getElementById('secCustomFieldsBody');
      if (!box) return;
      const fields = obterCamposPersonalizadosFicha();
      const cfgTpl = obterConfigModeloFichaV47();
      const baseRows = SEC122_BASE_FICHA_FIELDS_V47.map(bf => {
        const vis = !cfgTpl.hiddenBase?.[bf.key];
        const curLbl = cfgTpl.renamedBase?.[bf.key] || bf.label;
        return `<tr style="${vis ? '' : 'opacity:0.55;'}">
          <td><span class="badge badge-muted">${escapeHtml(bf.section)}</span></td>
          <td><input type="text" class="inline-input" style="font-size:0.78rem;padding:4px 7px;width:100%;" value="${escapeHtml(curLbl)}" onchange="renomearCampoBaseFichaV47('${bf.key}', this.value)" /></td>
          <td style="white-space:nowrap;">${bf.locked ? '<span class="badge badge-info">Obrigatório</span>' : `<button type="button" class="btn btn-xs ${vis ? 'btn-success' : 'btn-warn'}" onclick="alternarVisibilidadeCampoBaseV47('${bf.key}')">${vis ? '👁️ Visível' : '🙈 Oculto'}</button>`}</td>
        </tr>`;
      }).join('');
      const rows = fields.length ? fields.map((f, idx) => `<tr>
        <td><strong>${escapeHtml(f.label)}</strong></td>
        <td><span class="badge badge-info">${escapeHtml(f.type)}</span></td>
        <td style="font-size:0.73rem;color:var(--text-muted);">${escapeHtml(f.options || f.placeholder || '—')}</td>
        <td style="white-space:nowrap;">
          <button type="button" class="btn btn-xs btn-danger" onclick="removerCampoPersonalizadoFicha(${idx})">🗑️</button>
        </td>
      </tr>`).join('') : `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:16px;">Nenhum campo personalizado criado ainda. Adicione acima qualquer informação extra (ex.: Tamanho da Farda, Placa do Veículo, Dependentes, Porte de Arma...) — ela aparecerá automaticamente na Ficha no PC, no Link do Celular e nas Consultas/Planilhas!</td></tr>`;

      box.innerHTML = `
        <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:10px 12px;margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:7px;">
            <strong style="font-size:0.80rem;color:var(--accent);">📋 Modelo Atual da Ficha de Cadastro (Editável)</strong>
            <button type="button" class="btn btn-xs" onclick="resetarModeloFichaPadraoV47()">↺ Restaurar Padrão</button>
          </div>
          <div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:7px;">Edite qualquer rótulo abaixo ou oculte campos opcionais da ficha atual dos militares:</div>
          <div style="max-height:220px;overflow:auto;border:1px solid var(--border);border-radius:7px;">
            <table class="data-table">
              <thead><tr><th>Seção</th><th>Rótulo Atual (editável)</th><th>Exibir</th></tr></thead>
              <tbody>${baseRows}</tbody>
            </table>
          </div>
        </div>
        <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:10px 12px;">
          <strong style="font-size:0.79rem;display:block;margin-bottom:7px;">➕ Criar Novo Campo Personalizado na Ficha dos Militares</strong>
          <div style="display:grid;grid-template-columns:1.4fr 130px 1.4fr auto;gap:7px;align-items:end;">
            <div class="field"><label>Nome do Campo *</label><input id="cfNewLabel" type="text" placeholder="Ex.: Tamanho Farda / Placa Carro" /></div>
            <div class="field"><label>Tipo</label>
              <select id="cfNewType">
                <option value="text">Texto</option>
                <option value="date">Data</option>
                <option value="number">Número</option>
                <option value="select">Lista (opções)</option>
                <option value="yesno">Sim / Não</option>
              </select>
            </div>
            <div class="field"><label>Opções (se Lista: separar por vírgula) ou Dica</label><input id="cfNewOpts" type="text" placeholder="Ex.: P, M, G, GG  ou  Ex.: ABC-1234" /></div>
            <button type="button" class="btn btn-xs btn-success" style="font-weight:800;height:32px;" onclick="adicionarCampoPersonalizadoFicha()">➕ Criar</button>
          </div>
        </div>
        <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
          <table class="data-table">
            <thead><tr><th>Campo na Ficha</th><th>Tipo</th><th>Opções / Dica</th><th>Ação</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    }

    async function adicionarCampoPersonalizadoFicha() {
      const label = (document.getElementById('cfNewLabel')?.value || '').trim();
      if (!label) { mostrarToast('⚠️ Informe o nome do campo.'); return; }
      const type = document.getElementById('cfNewType')?.value || 'text';
      const opts = (document.getElementById('cfNewOpts')?.value || '').trim();
      const fields = obterCamposPersonalizadosFicha();
      fields.push({
        id: 'cf_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        label,
        type,
        options: type === 'select' ? opts : '',
        placeholder: type !== 'select' ? opts : ''
      });
      await salvarAdestNuvem();
      renderizarModalCamposPersonalizados();
      mostrarToast(`🧩 Campo "${label}" adicionado à ficha dos militares!`);
    }

    function removerCampoPersonalizadoFicha(idx) {
      const fields = obterCamposPersonalizadosFicha();
      const f = fields[idx];
      if (!f) return;
      abrirConfirmacao('🗑️ Remover Campo Personalizado', `Mover o campo "${f.label}" para a Lixeira?`, async () => {
        enviarParaLixeiraSMM({ tipo: 'CAMPO_EXTRA', titulo: `Campo Ficha: ${f.label}`, detalhe: `Tipo: ${f.type}`, payload: f });
        fields.splice(idx, 1);
        await salvarAdestNuvem();
        renderizarModalCamposPersonalizados();
        mostrarToast('🗑️ Campo movido para a Lixeira.');
      }, 'Mover p/ Lixeira', true);
    }

    // --- CONTROLADOR DA ABA DEDICADA: SEÇÃO CH-12.2 ---
    async function abrirSubAbaSecaoCH122() {
      await tentarRestaurarChavesEmSessao();
      renderizarPainelSecaoCH122();
      sincronizarAdestramentoNuvem(false);
    }

    function trocarSubPainelSecao122(panel, _skipHist = false) {
      if (!_skipHist && panel !== sec122ActivePanel && typeof registrarPassoNavegacao === 'function') registrarPassoNavegacao();
      sec122ActivePanel = panel || 'efetivo';
      document.querySelectorAll('#sec122InnerTabs .sec-inner-tab').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-s122panel') === sec122ActivePanel);
      });
      const map = {
        efetivo: 'sec122PanelEfetivo',
        sitrep: 'sec122PanelSitrep',
        inbox: 'sec122PanelInbox',
        consultas: 'sec122PanelConsultas',
        config: 'sec122PanelConfig'
      };
      Object.values(map).forEach(id => document.getElementById(id)?.classList.remove('active'));
      document.getElementById(map[sec122ActivePanel] || 'sec122PanelEfetivo')?.classList.add('active');
      renderizarPainelSecaoCH122();
    }

    function renderizarKpisSecaoCH122() {
      const box = document.getElementById('sec122KpiStrip');
      if (!box) return;
      const secPeople = (adestData.people || []).filter(p => p.isSectionMember);
      const secOf = secPeople.filter(p => p.circle === 'Oficial').length;
      const secPr = secPeople.filter(p => p.circle !== 'Oficial').length;
      const alerts = coletarAlertasSecaoCH122();
      const critWarn = alerts.filter(a => a.severity === 'crit' || a.severity === 'warn').length;
      const inboxCnt = Array.isArray(window.sec122InboxCache) ? window.sec122InboxCache.length : 0;
      const sitToday = (typeof calcularResumoSitrepHoje === 'function') ? calcularResumoSitrepHoje() : { presentes: secPeople.length, afastados: 0 };

      const mainB = document.getElementById('sec122MainBadge');
      const totB = critWarn + inboxCnt;
      if (mainB) {
        mainB.style.display = totB > 0 ? 'inline-flex' : 'none';
        mainB.textContent = inboxCnt && critWarn ? `${critWarn} al. • ${inboxCnt} rec.` : (inboxCnt ? `${inboxCnt} rec.` : `${critWarn} al.`);
      }
      const alB = document.getElementById('sec122AlertsTabBadge');
      if (alB) { alB.style.display = critWarn > 0 ? 'inline-flex' : 'none'; alB.textContent = String(critWarn); }
      const inB = document.getElementById('sec122InboxTabBadge');
      if (inB) { inB.style.display = inboxCnt > 0 ? 'inline-flex' : 'none'; inB.textContent = String(inboxCnt); }

      box.innerHTML = `
        <div class="adest-kpi" style="border-top-color:#10b981;"><span class="adest-kpi-lbl">🏛️ Efetivo CH-12.2</span><span class="adest-kpi-val" style="color:#10b981;">${secPeople.length}</span><span class="adest-kpi-sub">${secOf} Oficial(is) • ${secPr} Praça(s)</span></div>
        <div class="adest-kpi" style="border-top-color:#0284c7;"><span class="adest-kpi-lbl">📋 SITREP Hoje</span><span class="adest-kpi-val" style="color:#38bdf8;">${sitToday.presentes}</span><span class="adest-kpi-sub">Pronto/Svc • ${sitToday.afastados} afastado(s)</span></div>
        <div class="adest-kpi" style="border-top-color:${critWarn ? '#f59e0b' : '#64748b'};"><span class="adest-kpi-lbl">🚨 Alertas IS / Prazos</span><span class="adest-kpi-val" style="color:${critWarn ? '#fbbf24' : 'var(--accent)'};">${critWarn}</span><span class="adest-kpi-sub">IS 4m/3m/2m/10d • Férias • CNH</span></div>
        <div class="adest-kpi" style="border-top-color:${inboxCnt ? '#a855f7' : '#64748b'};"><span class="adest-kpi-lbl">📥 Fichas Recebidas</span><span class="adest-kpi-val" style="color:${inboxCnt ? '#c084fc' : 'var(--text-muted)'};">${inboxCnt}</span><span class="adest-kpi-sub">Aguardando aprovação</span></div>`;
    }

    function renderizarPainelSecaoCH122() {
      atualizarPillsSegurancaSecao122();
      renderizarKpisSecaoCH122();
      if (sec122ActivePanel === 'efetivo') renderizarPainelAdestSecao();
      else if (sec122ActivePanel === 'sitrep' && typeof renderizarPainelSitrepSecao === 'function') renderizarPainelSitrepSecao();
      else if (sec122ActivePanel === 'inbox' && typeof renderizarPainelInboxSecao === 'function') renderizarPainelInboxSecao();
      else if (sec122ActivePanel === 'consultas' && typeof renderizarPainelConsultasSecao === 'function') renderizarPainelConsultasSecao();
      else if (sec122ActivePanel === 'config' && typeof renderizarPainelConfigSegurancaSecao === 'function') renderizarPainelConfigSegurancaSecao();
    }

    // =========================================================================
    // MÓDULO 28: FICHA CH-12.2 v37 (MÁSCARA NIP, ZIMBRA, ENDEREÇO+CEP+MAPA,
    // CROPPER DE FOTO + GALERIA, ESCUDOS DE TIMES, INSTAGRAM SVG, CNH,
    // IS 3 ANOS ESCALONADA + CÓPIAS, FÉRIAS POR ETAPAS, ANEXOS CRIPTOGRAFADOS,
    // HOVER PREVIEW E CONSULTAS/PLANILHAS HTML + XLSX)
    // =========================================================================
    const SEC122_UF_LIST = ['RJ','SP','MG','ES','BA','RS','PR','SC','PE','CE','DF','GO','PA','AM','MA','PB','RN','AL','SE','PI','MT','MS','RO','AC','AP','RR','TO'];
    const SEC122_DOC_CATS = ['Certificados de Cursos', 'Inspeção de Saúde', 'Férias / Licenças', 'Documentos Pessoais', 'Outros'];
    const SEC122_FERIAS_MODOS = {
      '30': { label: '30 dias corridos', parts: [30] },
      '10+20': { label: '10 + 20 dias (2 etapas)', parts: [10, 20] },
      '20+10': { label: '20 + 10 dias (2 etapas)', parts: [20, 10] },
      '15+15': { label: '15 + 15 dias (2 etapas)', parts: [15, 15] },
      '10+10+10': { label: '10 + 10 + 10 dias (3 etapas)', parts: [10, 10, 10] },
      'livre': { label: 'Livre / Personalizado (escolher dias)', parts: [15, 15], custom: true }
    };

    const CLUBES_BRASIL_META = [
      { name: 'Flamengo', sig: 'CRF', espnId: 819 },
      { name: 'Fluminense', sig: 'FFC', espnId: 3445 },
      { name: 'Vasco da Gama', sig: 'CRVG', espnId: 3454 },
      { name: 'Botafogo', sig: 'BFR', espnId: 6086 },
      { name: 'Corinthians', sig: 'SCCP', espnId: 874 },
      { name: 'Palmeiras', sig: 'SEP', espnId: 2029 },
      { name: 'São Paulo', sig: 'SPFC', espnId: 2026 },
      { name: 'Santos', sig: 'SFC', espnId: 2674 },
      { name: 'Atlético-MG', sig: 'CAM', espnId: 7632 },
      { name: 'Cruzeiro', sig: 'CEC', espnId: 2022 },
      { name: 'Grêmio', sig: 'GFPA', espnId: 6273 },
      { name: 'Internacional', sig: 'SCI', espnId: 1936 },
      { name: 'Bahia', sig: 'ECB', espnId: 9967 },
      { name: 'Fortaleza', sig: 'FEC', espnId: 6272 },
      { name: 'Athletico-PR', sig: 'CAP', espnId: 3458 },
      { name: 'Sport', sig: 'SCR', espnId: 7635 },
      { name: 'Vitória', sig: 'ECV', espnId: 3457 },
      { name: 'Ceará', sig: 'CSC', espnId: 9969 },
      { name: 'Coritiba', sig: 'CFC', espnId: 3456 },
      { name: 'Goiás', sig: 'GEC', espnId: 3395 },
      { name: 'América-MG', sig: 'AFC', espnId: 6154 },
      { name: 'RB Bragantino', sig: 'RBB', espnId: 6079 },
      { name: 'Remo', sig: 'REM', espnId: 4936 },
      { name: 'Náutico', sig: 'CNC', espnId: 7633 },
      { name: 'Avaí', sig: 'AVA', espnId: 9966 },
      { name: 'Chapecoense', sig: 'ACF', espnId: 9318 },
      { name: 'Criciúma', sig: 'CEC', espnId: 9971 },
      { name: 'Cuiabá', sig: 'CUI', espnId: 17313 },
      { name: 'Juventude', sig: 'ECJ', espnId: 6270 },
      { name: 'Ponte Preta', sig: 'AAPP', espnId: 3459 },
      { name: 'Vila Nova', sig: 'VNF', espnId: 9973 },
      { name: 'CRB', sig: 'CRB', espnId: 9970 },
      { name: 'Atlético-GO', sig: 'ACG', espnId: 10357 },
      { name: 'Mirassol', sig: 'MIR', espnId: 9169 },
      { name: 'Novorizontino', sig: 'NOV', espnId: 18127 },
      { name: 'Londrina', sig: 'LEC', espnId: 17333 },
      { name: 'Operário-PR', sig: 'OFEC', espnId: 18187 },
      { name: 'Botafogo-SP', sig: 'BFC', espnId: 10281 },
      { name: 'Seleção Brasileira', sig: 'BRA', espnId: 205 }
    ];

    function encontrarClubeMeta(teamName) {
      const q = normTxtSemAcento(String(teamName || '')).toLowerCase().trim();
      if (!q) return null;
      return CLUBES_BRASIL_META.find(c => {
        const cn = normTxtSemAcento(c.name).toLowerCase();
        return cn === q || cn.includes(q) || q.includes(cn) || c.sig.toLowerCase() === q;
      }) || { name: teamName, sig: String(teamName).slice(0, 3).toUpperCase(), espnId: 0 };
    }

    function renderEscudoTimeSvg(teamName, size = 24) {
      const c = encontrarClubeMeta(teamName);
      if (!c) return '';
      if (c.espnId) {
        const url = `https://a.espncdn.com/i/teamlogos/soccer/500/${c.espnId}.png`;
        return `<img src="${url}" alt="Escudo ${escapeHtml(c.name)}" title="${escapeHtml(c.name)}" width="${size}" height="${size}" style="width:${size}px;height:${size}px;object-fit:contain;vertical-align:middle;flex-shrink:0;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.45));" onerror="this.style.display='none'" />`;
      }
      return `<span style="display:inline-flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:50%;background:rgba(56,189,248,0.18);border:1px solid rgba(56,189,248,0.45);font-size:${Math.max(9, Math.round(size * 0.4))}px;font-weight:900;color:#e2e8f0;flex-shrink:0;">⚽</span>`;
    }

    function renderTeamChipHtml(teamName) {
      const t = String(teamName || '').trim();
      if (!t) return '';
      return `<span class="team-crest-chip" title="Time do coração: ${escapeHtml(t)}">${renderEscudoTimeSvg(t, 16)}<span>${escapeHtml(t)}</span></span>`;
    }

    function renderInstagramLogoSvg(size = 14) {
      const gid = 'igg_' + Math.random().toString(36).slice(2, 7);
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style="vertical-align:middle;flex-shrink:0;" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#feda75"/><stop offset="28%" stop-color="#fa7e1e"/><stop offset="55%" stop-color="#d62976"/><stop offset="80%" stop-color="#962fbf"/><stop offset="100%" stop-color="#4f5bd5"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#${gid})"/><circle cx="12" cy="12" r="4.3" fill="none" stroke="#ffffff" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.25" fill="#ffffff"/></svg>`;
    }

    function renderInstagramChipHtml(handle) {
      const clean = String(handle || '').trim().replace(/^@+/, '');
      if (!clean) return '';
      return `<a class="insta-chip" href="https://instagram.com/${encodeURIComponent(clean)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="Abrir @${escapeHtml(clean)} no Instagram">${renderInstagramLogoSvg(14)}<span>@${escapeHtml(clean)}</span></a>`;
    }

    // --- MÁSCARAS NIP, CEP, ZIMBRA & ENDEREÇO SEPARADO ---
    function formatarMascaraNip(val) {
      const digits = String(val || '').replace(/\D+/g, '').slice(0, 8);
      if (digits.length <= 2) return digits;
      if (digits.length <= 6) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
      return `${digits.slice(0, 2)}.${digits.slice(2, 6)}.${digits.slice(6)}`;
    }

    function aplicarMascaraNipInput(inp) {
      if (!inp) return;
      const fmt = formatarMascaraNip(inp.value);
      if (inp.value !== fmt) inp.value = fmt;
    }

    function extrairUserZimbra(val) {
      return String(val || '').trim().replace(/@marinha\.mil\.br$/i, '').replace(/\s+/g, '');
    }

    function normalizarEmailZimbra(val) {
      const u = extrairUserZimbra(val);
      if (!u) return '';
      if (u.includes('@')) return u.toLowerCase();
      return `${u.toLowerCase()}@marinha.mil.br`;
    }

    function formatarMascaraCep(val, autoPrefix = '') {
      const d = String(val || '').replace(/\D+/g, '').slice(0, 8);
      const fmt = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
      if (autoPrefix && d.length === 8) {
        if (!buscarCepViaCepGenerico._lastAuto) buscarCepViaCepGenerico._lastAuto = {};
        if (buscarCepViaCepGenerico._lastAuto[autoPrefix] !== d) {
          buscarCepViaCepGenerico._lastAuto[autoPrefix] = d;
          buscarCepViaCepGenerico(fmt, autoPrefix, { moveFocusToNumber: true });
        }
      }
      return fmt;
    }

    function montarEnderecoCompletoObj(pr) {
      if (!pr) return '';
      const parts = [];
      if (pr.addrStreet) parts.push(`${pr.addrStreet}${pr.addrNumber ? `, nº ${pr.addrNumber}` : ''}${pr.addrComp ? ` (${pr.addrComp})` : ''}`);
      if (pr.addrNeighborhood) parts.push(pr.addrNeighborhood);
      if (pr.addrCity || pr.addrUf) parts.push([pr.addrCity, pr.addrUf].filter(Boolean).join('/'));
      if (pr.addrCep) parts.push(`CEP ${pr.addrCep}`);
      return parts.length ? parts.join(' — ') : String(pr.address || '');
    }

    async function buscarCepViaCepGenerico(cepRaw, prefix, opts = {}) {
      const digits = String(cepRaw || '').replace(/\D+/g, '');
      if (digits.length !== 8) return;
      try {
        mostrarToast('🔎 Buscando CEP...');
        const r = await smmFetchComTimeoutIntegral(`https://viacep.com.br/ws/${digits}/json/`, {}, 10000);
        if (!r.ok) return;
        const j = await r.json();
        if (j.erro) { mostrarToast('⚠️ CEP não encontrado nos Correios.'); return; }
        const setEl = (suf, val) => {
          const el = document.getElementById(prefix + suf);
          if (el && val) { el.value = val; el.dispatchEvent(new Event('change')); }
        };
        setEl('AddrStreet', j.logradouro || '');
        setEl('AddrNeighborhood', j.bairro || '');
        setEl('AddrCity', j.localidade || '');
        setEl('AddrUf', j.uf || 'RJ');
        mostrarToast(`✅ CEP localizado: ${j.logradouro || j.bairro || j.localidade}/${j.uf}`);
        if (opts.moveFocusToNumber && typeof document !== 'undefined') {
          const numEl = document.getElementById(prefix + 'AddrNumber');
          if (numEl && !String(numEl.value || '').trim()) {
            setTimeout(() => { try { numEl.focus(); } catch (_) {} }, 60);
          }
        }
      } catch (e) {}
    }

    // --- EDITOR VISUAL DE ENQUADRAMENTO / ZOOM DA FOTO (CROPPER CANVAS) ---
    let cropState = { img: null, zoom: 1, x: 0, y: 0, rot: 0, dragging: false, sx: 0, sy: 0, onDone: null };

    function abrirEditorCropFoto(file, onDone) {
      if (!file) return;
      const mime = String(file.type || '').toLowerCase();
      const fname = String(file.name || '').toLowerCase();
      const pareceImg = !mime || mime.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(fname);
      if (!pareceImg) {
        mostrarToast('⚠️ Selecione uma imagem válida (JPG, PNG ou WebP).');
        return;
      }
      const carregarSrc = (srcUrl, revokeOnDone = false) => {
        const img = new Image();
        img.onload = () => {
          if (revokeOnDone) { try { URL.revokeObjectURL(srcUrl); } catch (e) {} }
          cropState = { img, zoom: 1, x: 0, y: 0, rot: 0, dragging: false, sx: 0, sy: 0, onDone };
          const zEl = document.getElementById('smmCropZoom');
          if (zEl) zEl.value = '1';
          configurarEventosArrasteCrop();
          desenharPreviewCropFoto();
          document.getElementById('smmPhotoCropBackdrop')?.classList.add('open');
        };
        img.onerror = () => {
          if (revokeOnDone) {
            try { URL.revokeObjectURL(srcUrl); } catch (e) {}
            const reader = new FileReader();
            reader.onload = ev => carregarSrc(ev.target.result, false);
            reader.onerror = () => mostrarToast('⚠️ Não foi possível abrir esta foto. Tente outra imagem (JPG/PNG).');
            reader.readAsDataURL(file);
          } else {
            mostrarToast('⚠️ Não foi possível abrir esta imagem (se for HEIC no iPhone, converta/exporte em JPG).');
          }
        };
        img.src = srcUrl;
      };
      try {
        const objUrl = URL.createObjectURL(file);
        carregarSrc(objUrl, true);
      } catch (e) {
        const reader = new FileReader();
        reader.onload = ev => carregarSrc(ev.target.result, false);
        reader.readAsDataURL(file);
      }
    }

    let cropEventsBound = false;
    function configurarEventosArrasteCrop() {
      if (cropEventsBound) return;
      const stage = document.getElementById('smmCropStage');
      if (!stage) return;
      cropEventsBound = true;
      const getPt = e => (e.touches && e.touches[0]) ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : { x: e.clientX, y: e.clientY };
      const down = e => {
        const pt = getPt(e);
        cropState.dragging = true;
        cropState.sx = pt.x - cropState.x;
        cropState.sy = pt.y - cropState.y;
      };
      const move = e => {
        if (!cropState.dragging) return;
        e.preventDefault();
        const pt = getPt(e);
        cropState.x = pt.x - cropState.sx;
        cropState.y = pt.y - cropState.sy;
        desenharPreviewCropFoto();
      };
      const up = () => { cropState.dragging = false; };
      stage.addEventListener('mousedown', down);
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
      stage.addEventListener('touchstart', down, { passive: true });
      stage.addEventListener('touchmove', move, { passive: false });
      window.addEventListener('touchend', up);
    }

    function rotacionarCropFoto90() {
      cropState.rot = (cropState.rot + 90) % 360;
      desenharPreviewCropFoto();
    }

    function desenharPreviewCropFoto() {
      const canvas = document.getElementById('smmCropCanvas');
      if (!canvas || !cropState.img) return;
      cropState.zoom = Number(document.getElementById('smmCropZoom')?.value || 1);
      const ctx = canvas.getContext('2d');
      const S = canvas.width;
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, S, S);
      const im = cropState.img;
      const baseScale = Math.max(S / im.width, S / im.height);
      const scale = baseScale * cropState.zoom;
      ctx.save();
      ctx.translate(S / 2 + cropState.x, S / 2 + cropState.y);
      ctx.rotate((cropState.rot * Math.PI) / 180);
      ctx.drawImage(im, (-im.width * scale) / 2, (-im.height * scale) / 2, im.width * scale, im.height * scale);
      ctx.restore();
    }

    function confirmarCropFoto() {
      const srcCanvas = document.getElementById('smmCropCanvas');
      if (!srcCanvas) return;
      const out = document.createElement('canvas');
      out.width = 240;
      out.height = 240;
      out.getContext('2d').drawImage(srcCanvas, 0, 0, 240, 240);
      const dataUrl = out.toDataURL('image/jpeg', 0.84);
      fecharModal('smmPhotoCropBackdrop');
      if (typeof cropState.onDone === 'function') cropState.onDone(dataUrl);
    }

    // --- INSPEÇÃO DE SAÚDE (3 ANOS AUTOMÁTICO + ESCALONAMENTO 4m/3m/2m/10d + CÓPIAS) ---
    function calcularStatusIsMilitar(prof) {
      const valYears = Number(prof?.isValidityYears || 3);
      const expiryDate = String(prof?.isExpiryOverride || '').trim()
        || (prof?.lastIsDate ? addMonthsISO(prof.lastIsDate, valYears * 12) : '');
      if (prof?.isDonePending) {
        return {
          status: 'REALIZADA_AGUARDANDO', severity: 'ok', badgeCls: 'badge-info',
          shortLabel: '✅ IS Realizada (Aguard. Lanç.)',
          subLabel: prof.isDoneAt ? `Informada em ${formatarDataBRCurta(prof.isDoneAt)}` : 'Aguardando nova data',
          expiryDate, renewStartDate: expiryDate ? addMonthsISO(expiryDate, -4) : '', daysToExpiry: null, stageLabel: 'Realizada'
        };
      }
      if (!expiryDate) {
        return { status: 'SEM_DADO', severity: 'none', badgeCls: 'badge-muted', shortLabel: 'IS não informada', subLabel: 'Preencher na Ficha 12.2', expiryDate: '', renewStartDate: '', daysToExpiry: null, stageLabel: '' };
      }
      const renewStartDate = addMonthsISO(expiryDate, -4);
      const daysToExpiry = diffDiasHojeISO(expiryDate);
      if (daysToExpiry === null) {
        return { status: 'SEM_DADO', severity: 'none', badgeCls: 'badge-muted', shortLabel: 'Data inválida', subLabel: '—', expiryDate: '', renewStartDate: '', daysToExpiry: null, stageLabel: '' };
      }
      if (daysToExpiry < 0) {
        return { status: 'VENCIDA', severity: 'crit', badgeCls: 'badge-danger', shortLabel: '🔴 IS VENCIDA', subLabel: `Venceu ${formatarDataBRCurta(expiryDate)} (${Math.abs(daysToExpiry)}d)`, expiryDate, renewStartDate, daysToExpiry, stageLabel: 'VENCIDA (urgente)' };
      }
      if (daysToExpiry <= 30) {
        const subCiclo = daysToExpiry <= 10 ? 'Último mês — Aviso 10d' : (daysToExpiry <= 20 ? 'Último mês — Aviso 20d' : 'Último mês — Aviso 30d');
        return { status: 'RENOVAR_AGORA', severity: 'crit', badgeCls: 'badge-danger', shortLabel: `🔴 ÚLT. MÊS (${daysToExpiry}d)`, subLabel: `${subCiclo} • Vence ${formatarDataBRCurta(expiryDate)}`, expiryDate, renewStartDate, daysToExpiry, stageLabel: `${subCiclo} (a cada 10 dias)` };
      }
      if (daysToExpiry <= 60) {
        return { status: 'RENOVAR_AGORA', severity: 'warn', badgeCls: 'badge-warn', shortLabel: `🟠 2º MÊS (${daysToExpiry}d)`, subLabel: `Vence ${formatarDataBRCurta(expiryDate)}`, expiryDate, renewStartDate, daysToExpiry, stageLabel: 'Aviso do 2º mês antes' };
      }
      if (daysToExpiry <= 90) {
        return { status: 'RENOVAR_AGORA', severity: 'warn', badgeCls: 'badge-warn', shortLabel: `🟠 3º MÊS (${daysToExpiry}d)`, subLabel: `Vence ${formatarDataBRCurta(expiryDate)}`, expiryDate, renewStartDate, daysToExpiry, stageLabel: 'Aviso do 3º mês antes' };
      }
      if (daysToExpiry <= 120) {
        return { status: 'RENOVAR_AGORA', severity: 'warn', badgeCls: 'badge-warn', shortLabel: `🟡 4º MÊS (${daysToExpiry}d)`, subLabel: `Vence ${formatarDataBRCurta(expiryDate)} (iniciar IS)`, expiryDate, renewStartDate, daysToExpiry, stageLabel: 'Aviso do 4º mês antes' };
      }
      if (daysToExpiry <= 180) {
        return { status: 'ATENCAO', severity: 'info', badgeCls: 'badge-info', shortLabel: `🟡 Em breve (${daysToExpiry}d)`, subLabel: `Iniciar em ${formatarDataBRCurta(renewStartDate)}`, expiryDate, renewStartDate, daysToExpiry, stageLabel: '' };
      }
      return { status: 'OK', severity: 'ok', badgeCls: 'badge-success', shortLabel: '🟢 IS OK', subLabel: `Vence ${formatarDataBRCurta(expiryDate)}`, expiryDate, renewStartDate, daysToExpiry, stageLabel: '' };
    }

    function calcularFimEtapaFeriasISO(startIso, days) {
      const dt = parseIsoLocalNoon(startIso);
      if (!dt || !days) return '';
      dt.setDate(dt.getDate() + Math.max(1, Number(days)) - 1);
      return dateParaIsoLocal(dt);
    }

    function obterAfastamentoAtivoOuProximo(absences, vacationPlans = []) {
      const list = [...(Array.isArray(absences) ? absences : [])];
      (Array.isArray(vacationPlans) ? vacationPlans : []).forEach(vp => {
        (vp.stages || []).forEach((st, idx) => {
          if (st?.startDate) {
            list.push({ type: `Férias ${vp.year} (${idx + 1}ª etapa • ${st.days}d)`, startDate: st.startDate, endDate: st.endDate || calcularFimEtapaFeriasISO(st.startDate, st.days), notes: st.notes || '', isFeriasPlan: true });
          }
        });
      });
      if (!list.length) return null;
      const todayIso = dateParaIsoLocal(new Date());
      for (const a of list) {
        if (!a?.startDate) continue;
        const end = a.endDate || a.startDate;
        if (todayIso >= a.startDate && todayIso <= end) {
          return { isActive: true, item: a, label: `${a.type || 'Afastamento'} até ${formatarDataBRCurta(end)}` };
        }
      }
      let soonest = null;
      for (const a of list) {
        if (!a?.startDate) continue;
        const d = diffDiasHojeISO(a.startDate);
        if (d !== null && d > 0 && d <= 15) {
          if (!soonest || d < soonest.days) soonest = { isActive: false, item: a, days: d, label: `${a.type || 'Afastamento'} em ${d}d (${formatarDataBRCurta(a.startDate)})` };
        }
      }
      return soonest;
    }

    function coletarAlertasSecaoCH122() {
      const list = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      const alerts = [];
      const isSelfFn = typeof ehAcaoDaPropriaContaLogadaV48 === 'function' ? ehAcaoDaPropriaContaLogadaV48 : () => false;
      const isVerifFn = typeof alertaFoiVerificadoV48 === 'function' ? alertaFoiVerificadoV48 : () => false;
      list.forEach(p => {
        if (militarEstaBloqueadoOficial(p)) return; // Oficiais ficam ocultos dos alertas até desbloquear Senha dos Oficiais!
        const prof = garantirPerfilSecaoMilitar(p);
        const nm = `${p.rank} ${p.nomeGuerra}`.trim();

        if (prof.profileStatus === 'RECEBIDA' && !isSelfFn(prof)) {
          alerts.push({
            sig: `ficha_recebida_${p.id}`,
            personId: p.id, tab: 'busca', severity: 'warn', priority: 14,
            title: `🔔 Ficha atualizada pelo celular — ${nm}`,
            detail: `Recebida em ${prof.profileSubmittedAt ? new Date(prof.profileSubmittedAt).toLocaleString('pt-BR') : 'recentemente'}.`,
            waMsg: ''
          });
        }

        const isSt = calcularStatusIsMilitar(prof);
        if (isSt.status === 'VENCIDA' || isSt.status === 'RENOVAR_AGORA') {
          const isVenc = isSt.status === 'VENCIDA';
          const msgIs = isVenc
            ? `Olá, ${nm}! *ALERTA DE INSPEÇÃO DE SAÚDE (SEÇÃO CH-12.2)*: sua IS venceu em ${formatarDataBRCurta(isSt.expiryDate)} (${Math.abs(isSt.daysToExpiry)}d em atraso). Favor providenciar a renovação imediatamente e avisar quando concluir.`
            : `Olá, ${nm}! *LEMBRETE DE INSPEÇÃO DE SAÚDE — ${isSt.stageLabel} (SEÇÃO CH-12.2)*: sua IS vence em ${formatarDataBRCurta(isSt.expiryDate)} (faltam ${isSt.daysToExpiry} dias). Favor programar/realizar a inspeção e informar quando já tiver realizado.`;
          alerts.push({
            sig: `is_${p.id}_${isSt.stageLabel || isSt.status}`,
            personId: p.id, tab: 'carreira', severity: isSt.severity, priority: isVenc ? 1 : (isSt.daysToExpiry <= 30 ? 4 : 10),
            title: `🩺 IS [${isSt.stageLabel}] — ${nm}`,
            detail: isVenc ? `Vencida em ${formatarDataBRCurta(isSt.expiryDate)} (${Math.abs(isSt.daysToExpiry)}d atrás).` : `Vence em ${formatarDataBRCurta(isSt.expiryDate)} (faltam ${isSt.daysToExpiry}d — cronograma 4m/3m/2m/10d).`,
            waMsg: msgIs,
            isHealthAlert: true
          });
        }

        // Alerta de Férias saindo em até 7 dias!
        (prof.vacationPlans || []).forEach(vp => {
          (vp.stages || []).forEach((st, si) => {
            if (!st?.startDate) return;
            const d = diffDiasHojeISO(st.startDate);
            if (d !== null && d >= 0 && d <= 7) {
              alerts.push({
                sig: `ferias_${p.id}_${st.startDate}`,
                personId: p.id, tab: 'afastamentos', severity: 'warn', priority: 12,
                title: `🏖️ Férias em ${d === 0 ? 'HOJE' : d + 'd'} — ${nm}`,
                detail: `Ano ${vp.year} (${si + 1}ª etapa • ${st.days}d): ${formatarDataBRCurta(st.startDate)} a ${formatarDataBRCurta(st.endDate)}.`,
                waMsg: `Olá, ${nm}! Lembrete da Seção CH-12.2: sua ${si + 1}ª etapa de Férias (${st.days}d) inicia em ${formatarDataBRCurta(st.startDate)} (retorno após ${formatarDataBRCurta(st.endDate)}).`
              });
            }
          });
        });

        const prSt = calcularStatusPromocaoMilitar(prof);
        if (prSt.status === 'ATRASADO' || prSt.status === 'ATENCAO') {
          alerts.push({
            sig: `promo_${p.id}_${prSt.nextDate || ''}`,
            personId: p.id, tab: 'carreira', severity: prSt.status === 'ATRASADO' ? 'warn' : 'info', priority: prSt.status === 'ATRASADO' ? 18 : 25,
            title: `📈 Promoção / Interstício — ${nm}`,
            detail: `${prSt.status === 'ATRASADO' ? 'Prazo previsto já atingido' : `Faltam ${prSt.daysLeft} dia(s)`} (${formatarDataBRCurta(prSt.nextDate)})${prof.requiredCourses ? ` • Cursos: ${prof.requiredCourses}` : ''}.`,
            waMsg: `Olá, ${nm}! Lembrete de carreira da Seção CH-12.2: sua próxima promoção prevista está marcada para ${formatarDataBRCurta(prSt.nextDate)}.${prof.requiredCourses ? ` Verifique os cursos exigidos: ${prof.requiredCourses}.` : ''}`
          });
        }

        if (prof.cnhExpiry) {
          const dCnh = diffDiasHojeISO(prof.cnhExpiry);
          if (dCnh !== null && dCnh <= 60) {
            alerts.push({
              sig: `cnh_${p.id}_${prof.cnhExpiry}`,
              personId: p.id, tab: 'busca', severity: dCnh < 0 ? 'warn' : 'info', priority: 26,
              title: `🪪 CNH ${dCnh < 0 ? 'Vencida' : `vence em ${dCnh}d`} — ${nm}`,
              detail: `Cat. ${prof.cnhCategory || '—'} • Validade ${formatarDataBRCurta(prof.cnhExpiry)}.`,
              waMsg: `Olá, ${nm}! Lembrete da Seção CH-12.2: sua CNH (Cat. ${prof.cnhCategory || '—'}) ${dCnh < 0 ? 'venceu' : 'vence'} em ${formatarDataBRCurta(prof.cnhExpiry)}.`
            });
          }
        }

        if (prof.tafNextDate) {
          const dTaf = diffDiasHojeISO(prof.tafNextDate);
          if (dTaf !== null && dTaf <= 60) {
            alerts.push({
              sig: `taf_${p.id}_${prof.tafNextDate}`,
              personId: p.id, tab: 'carreira', severity: dTaf < 0 ? 'crit' : 'warn', priority: dTaf < 0 ? 8 : 20,
              title: `🏃 TAF ${dTaf < 0 ? 'Vencido' : 'Próximo'} — ${nm}`,
              detail: dTaf < 0 ? `TAF venceu em ${formatarDataBRCurta(prof.tafNextDate)}.` : `Próximo TAF em ${formatarDataBRCurta(prof.tafNextDate)} (em ${dTaf}d).`,
              waMsg: `Olá, ${nm}! Lembrete da Seção CH-12.2: prazo do TAF em ${formatarDataBRCurta(prof.tafNextDate)}.`
            });
          }
        }

        const abs = obterAfastamentoAtivoOuProximo(prof.absences, prof.vacationPlans);
        if (abs && !abs.item?.isFeriasPlan) {
          const absLabel = `${abs.label}${abs.item?.notes ? ` — ${abs.item.notes}` : ''}`;
          alerts.push({
            sig: `abs_${p.id}_${abs.item?.id || abs.label}_${abs.item?.startDate || ''}`,
            shortName: nm,
            groupKey: `abs_${abs.isActive ? 'active' : 'next'}_${absLabel}`,
            groupTitle: abs.isActive ? 'Afastamento em Curso' : 'Afastamento Próximo',
            groupTitlePrefix: `📅 ${abs.isActive ? 'Afastamento em Curso' : 'Afastamento Próximo'}`,
            groupDetail: absLabel,
            personId: p.id, tab: 'afastamentos', severity: 'info', priority: abs.isActive ? 22 : 28,
            title: `📅 ${abs.isActive ? 'Afastamento em Curso' : 'Afastamento Próximo'} — ${nm}`,
            detail: absLabel,
            waMsg: ''
          });
        }

        const bday = calcularProximoAniversario(prof.birthDate);
        if (bday && bday.daysUntil <= 30) {
          alerts.push({
            sig: `bday_${p.id}_${bday.ddmm}`,
            personId: p.id, tab: 'busca', severity: 'bday', priority: bday.daysUntil === 0 ? 11 : 35,
            title: bday.daysUntil === 0 ? `🎂 ANIVERSÁRIO HOJE — ${nm}!` : `🎂 Aniversário em ${bday.daysUntil}d — ${nm}`,
            detail: `Dia ${bday.ddmm} (completa ${bday.ageNext} anos).`,
            waMsg: `Parabéns, ${nm}! A Seção CH-12.2 deseja feliz aniversário, muita saúde e sucesso! 🎂⚓`
          });
        }
      });

      const unverified = alerts.filter(a => !isVerifFn(a.sig));
      const grouped = typeof agruparAlertasSecaoV48 === 'function' ? agruparAlertasSecaoV48(unverified) : unverified;
      grouped.sort((a, b) => a.priority - b.priority);
      sec122LastAlerts = grouped;
      return grouped;
    }

    function enviarCopiaAlertaIsWhatsapp(alertIdx, destino) {
      const a = sec122LastAlerts[alertIdx];
      if (!a || !a.waMsg) return;
      const cfg = garantirSecurityCfg();
      const tel = destino === 'chefe' ? cfg.chiefPhone : cfg.supervisorPhone;
      const lbl = destino === 'chefe' ? `Chefe da Seção (${cfg.chiefName || 'CH-12.2'})` : `Supervisor (${cfg.supervisorName || 'CH-12.2'})`;
      const msg = `[CÓPIA PARA ${lbl.toUpperCase()}]\n${a.title}\n${a.detail}\n\nMensagem ao militar:\n${a.waMsg}`;
      if (!tel) mostrarToast(`ℹ️ Cadastre o WhatsApp do ${lbl} em "🔗 Link Geral, QR & Segurança" para abrir direto no número dele.`);
      abrirWhatsappUrl(tel, msg);
    }

    async function marcarIsJaRealizadaMilitar(personId) {
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!p) return;
      const prof = garantirPerfilSecaoMilitar(p);
      prof.isDonePending = !prof.isDonePending;
      prof.isDoneAt = prof.isDonePending ? formatDateISO(new Date()) : '';
      await salvarAdestNuvem();
      if (secFichaModalPersonId === personId) renderizarModalFichaSecaoCH122();
      renderizarPainelSecaoCH122();
      mostrarToast(prof.isDonePending ? '✅ IS marcada como já realizada — alertas pausados até lançar a nova data!' : '🔔 Controle de alertas de IS reativado.');
    }

    // --- ANEXOS CRIPTOGRAFADOS DE DOCUMENTOS DO MILITAR (PC & CELULAR) ---
    let secDocUploadTarget = { personId: null, category: 'Documentos Pessoais', absenceIdx: null };

    function abrirAnexoDocMilitar(personId, category = 'Documentos Pessoais', absenceIdx = null) {
      secDocUploadTarget = { personId, category, absenceIdx };
      let inp = document.getElementById('secMilDocFileInput');
      if (!inp) {
        inp = document.createElement('input');
        inp.id = 'secMilDocFileInput';
        inp.type = 'file';
        inp.accept = '.pdf,image/*';
        inp.style.display = 'none';
        inp.onchange = () => processarUploadDocMilitar(inp);
        document.body.appendChild(inp);
      }
      inp.click();
    }

    async function comprimirImagemDocumentoSeNecessario(file) {
      if (!String(file.type || '').startsWith('image/')) {
        return { bytes: new Uint8Array(await file.arrayBuffer()), mime: file.type || 'application/pdf', name: file.name };
      }
      if (file.size <= 700 * 1024) {
        return { bytes: new Uint8Array(await file.arrayBuffer()), mime: file.type, name: file.name };
      }
      return new Promise((resolve, reject) => {
        const rd = new FileReader();
        rd.onerror = () => reject(new Error('Falha ao ler imagem.'));
        rd.onload = ev => {
          const img = new Image();
          img.onerror = () => reject(new Error('Imagem inválida.'));
          img.onload = () => {
            const maxDim = 1600;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.round(img.width * scale);
            c.height = Math.round(img.height * scale);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            c.toBlob(async blob => {
              if (!blob) { reject(new Error('Erro ao comprimir.')); return; }
              resolve({ bytes: new Uint8Array(await blob.arrayBuffer()), mime: 'image/jpeg', name: file.name.replace(/\.[^.]+$/, '.jpg') });
            }, 'image/jpeg', 0.82);
          };
          img.src = ev.target.result;
        };
        rd.readAsDataURL(file);
      });
    }

    async function processarUploadDocMilitar(inputEl) {
      const f = inputEl?.files?.[0];
      if (inputEl) inputEl.value = '';
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { mostrarToast('⚠️ Limite máximo por documento: 5 MB.'); return; }
      const p = (adestData.people || []).find(x => x.id === secDocUploadTarget.personId);
      if (!p) return;
      try {
        mostrarToast('⏳ Preparando e criptografando documento...');
        const prep = await comprimirImagemDocumentoSeNecessario(f);
        const cfg = garantirSecurityCfg();
        let encMode = 'plain';
        let dataB64 = '';
        if (p.circle === 'Oficial' && cfg.officerPassEnabled && secOfficerAesObj) {
          const encPkg = await criptografarBytesAesGcm(secOfficerAesObj, prep.bytes);
          dataB64 = btoa(JSON.stringify(encPkg));
          encMode = 'officer-aes';
        } else if (cfg.dataKeyEnabled && secDataKeyAesObj) {
          const encPkg = await criptografarBytesAesGcm(secDataKeyAesObj, prep.bytes);
          dataB64 = btoa(JSON.stringify(encPkg));
          encMode = 'section-aes';
        } else {
          dataB64 = bytesParaB64(prep.bytes);
        }
        const docKey = `sec122-doc-${p.id}-${Date.now()}`;
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?on_conflict=doc_key`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
          body: JSON.stringify({
            doc_key: docKey,
            room_id: ADEST_ROOM_ID,
            file_name: prep.name,
            mime_type: encMode === 'plain' ? prep.mime : 'application/x-smm-encrypted',
            data_base64: dataB64,
            uploaded_by: `sec122|${p.id}`,
            uploaded_at: new Date().toISOString()
          })
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const prof = garantirPerfilSecaoMilitar(p);
        const catEl = document.getElementById('sfNewDocCat');
        const noteEl = document.getElementById('sfNewDocNote');
        const docObj = {
          id: 'doc_' + Date.now(),
          docKey,
          fileName: prep.name,
          mime: prep.mime,
          sizeKb: Math.max(1, Math.round(prep.bytes.length / 1024)),
          category: secDocUploadTarget.absenceIdx !== null ? 'Férias / Licenças' : (catEl?.value || secDocUploadTarget.category || 'Outros'),
          notes: (noteEl?.value || '').trim(),
          encMode,
          uploadedAt: new Date().toISOString()
        };
        prof.attachments.unshift(docObj);
        if (secDocUploadTarget.absenceIdx !== null && prof.absences[secDocUploadTarget.absenceIdx]) {
          prof.absences[secDocUploadTarget.absenceIdx].docKey = docKey;
          prof.absences[secDocUploadTarget.absenceIdx].docFileName = prep.name;
          prof.absences[secDocUploadTarget.absenceIdx].docMime = prep.mime;
          prof.absences[secDocUploadTarget.absenceIdx].docEncMode = encMode;
        }
        await salvarAdestNuvem();
        if (secFichaModalPersonId === p.id) renderizarModalFichaSecaoCH122();
        mostrarToast(`✅ Documento "${prep.name}" anexado${encMode !== 'plain' ? ' (criptografado 🔒)' : ''}!`);
      } catch (e) {
        mostrarToast(`⚠️ Erro ao anexar documento: ${e?.message || e}`);
      }
    }

    async function abrirOuBaixarDocMilitar(docKey, fileName, mime, encMode, downloadOnly = false) {
      try {
        mostrarToast('⏳ Carregando documento...');
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?doc_key=eq.${encodeURIComponent(docKey)}&select=data_base64`, {
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
        });
        const rows = await r.json();
        const b64 = rows?.[0]?.data_base64;
        if (!b64) { mostrarToast('⚠️ Documento não encontrado na nuvem.'); return; }
        let bytes;
        if (encMode === 'officer-aes') {
          if (!secOfficerAesObj) { exigirDesbloqueioOficiais(() => abrirOuBaixarDocMilitar(docKey, fileName, mime, encMode, downloadOnly)); return; }
          bytes = await descriptografarBytesAesGcm(secOfficerAesObj, JSON.parse(atob(b64)));
        } else if (encMode === 'section-aes') {
          if (!secDataKeyAesObj) { abrirModalChaveDadosSecao(); mostrarToast('🔐 Desbloqueie a Chave de Dados para abrir este documento.'); return; }
          bytes = await descriptografarBytesAesGcm(secDataKeyAesObj, JSON.parse(atob(b64)));
        } else if (encMode === 'rsa-e2e') {
          if (!secDataRsaPrivObj) { abrirModalChaveDadosSecao(); mostrarToast('🔐 Desbloqueie a Chave de Dados para abrir este documento.'); return; }
          const decObj = await descriptografarHibridoRsaPrivada(secDataRsaPrivObj, JSON.parse(atob(b64)));
          bytes = b64ParaBytes(decObj.b64);
        } else {
          bytes = b64ParaBytes(b64);
        }
        const blob = new Blob([bytes], { type: mime || 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        if (downloadOnly) {
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName || 'documento';
          a.click();
        } else {
          window.open(url, '_blank', 'noopener');
        }
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } catch (e) {
        mostrarToast(`⚠️ Falha ao abrir documento: ${e?.message || e}`);
      }
    }

    function excluirDocMilitar(personId, docIdx) {
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!p) return;
      const prof = garantirPerfilSecaoMilitar(p);
      const doc = prof.attachments[docIdx];
      if (!doc) return;
      abrirConfirmacao('🗑️ Excluir Anexo', `Mover "${doc.fileName}" para a Lixeira?`, async () => {
        enviarParaLixeiraSMM({ tipo: 'ANEXO_MILITAR', titulo: doc.fileName, detalhe: `${p.rank} ${p.nomeGuerra} • ${doc.category}`, payload: { personId: p.id, doc } });
        prof.attachments.splice(docIdx, 1);
        await salvarAdestNuvem();
        if (secFichaModalPersonId === p.id) renderizarModalFichaSecaoCH122();
        mostrarToast('🗑️ Anexo movido para a Lixeira.');
      }, 'Mover p/ Lixeira', true);
    }

    // --- HOVER PREVIEW FLUTUANTE AO PASSAR CURSOR SOBRE MILITAR DA SEÇÃO ---
    function mostrarHoverCardMilitar(personId, anchorEl) {
      const card = document.getElementById('sec122HoverCard');
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!card || !p || !anchorEl) return;
      if (militarEstaBloqueadoOficial(p)) {
        card.innerHTML = `<div style="display:flex;align-items:center;gap:9px;"><div style="font-size:1.5rem;">🔒</div><div><strong style="color:#fbbf24;">${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)} (Oficial)</strong><div style="color:#94a3b8;font-size:0.72rem;">Dados protegidos pela Senha Exclusiva dos Oficiais. Clique no nome para desbloquear.</div></div></div>`;
      } else {
        const pr = garantirPerfilSecaoMilitar(p);
        const isSt = calcularStatusIsMilitar(pr);
        const prSt = calcularStatusPromocaoMilitar(pr);
        const bday = calcularProximoAniversario(pr.birthDate);
        const sitHoje = (typeof obterSituacaoSitrepHojeMilitar === 'function') ? obterSituacaoSitrepHojeMilitar(p) : { label: 'a bordo' };
        const endTxt = montarEnderecoCompletoObj(pr);
        card.innerHTML = `
          <div style="display:flex;align-items:center;gap:10px;border-bottom:1px solid rgba(56,189,248,0.22);padding-bottom:7px;margin-bottom:7px;">
            ${htmlAvatarMilitar(p.photoDataUrl, p.nomeGuerra)}
            <div style="min-width:0;">
              <strong style="font-size:0.88rem;color:#fff;">${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}</strong>
              <div style="font-size:0.70rem;color:#93c5fd;">${escapeHtml(p.circle)}${p.nip ? ` • NIP ${escapeHtml(p.nip)}` : ''}${p.sectionRole ? ` • ${escapeHtml(p.sectionRole)}` : ''}</div>
              <div style="margin-top:3px;display:flex;gap:4px;flex-wrap:wrap;">
                <span class="badge badge-info">📋 Hoje: ${escapeHtml(sitHoje.label)}</span>
                ${pr.bloodType ? `<span class="badge badge-danger">🩸 ${escapeHtml(pr.bloodType)}</span>` : ''}
              </div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:3px;font-size:0.73rem;">
            <div>📞 <b>Tel:</b> ${escapeHtml(pr.phone || '—')} &nbsp;•&nbsp; ✉️ <b>Zimbra:</b> ${escapeHtml(pr.emailZimbra || '—')}${pr.emailPessoal ? ` &nbsp;•&nbsp; 📧 <b>Pessoal:</b> ${escapeHtml(pr.emailPessoal)}` : ''}</div>
            <div>🎂 <b>Aniv.:</b> ${bday ? `${bday.ddmm} (em ${bday.daysUntil}d)` : '—'} &nbsp;•&nbsp; ⚓ <b>Embarque:</b> ${pr.embarkDate ? formatarDataBRCurta(pr.embarkDate) : '—'}</div>
            <div>🩺 <b>IS:</b> <span class="badge ${isSt.badgeCls}">${escapeHtml(isSt.shortLabel)}</span> &nbsp;•&nbsp; 📈 <b>Promo:</b> ${escapeHtml(prSt.shortLabel)}</div>
            ${endTxt ? `<div>🏠 <b>End.:</b> ${escapeHtml(endTxt.slice(0, 75))}${endTxt.length > 75 ? '…' : ''}</div>` : ''}
            <div>🎓 <b>Cursos:</b> ${(pr.courses || []).length ? escapeHtml(pr.courses.slice(0, 4).map(c => c.name).join(', ')) : 'Nenhum'} &nbsp;•&nbsp; 📎 ${(pr.attachments || []).length} anexo(s)</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;align-items:center;">
              ${renderTeamChipHtml(pr.favoriteTeam)}
              ${renderInstagramChipHtml(pr.instagram)}
            </div>
          </div>`;
      }
      card.classList.add('visible');
      card.setAttribute('aria-hidden', 'false');
      const rect = anchorEl.getBoundingClientRect();
      const cw = card.offsetWidth || 370;
      const ch = card.offsetHeight || 220;
      let left = rect.right + 12;
      if (left + cw > window.innerWidth - 10) left = Math.max(10, rect.left - cw - 12);
      let top = Math.min(window.innerHeight - ch - 12, Math.max(10, rect.top - 10));
      card.style.left = `${Math.round(left)}px`;
      card.style.top = `${Math.round(top)}px`;
    }

    function esconderHoverCardMilitar() {
      const card = document.getElementById('sec122HoverCard');
      if (!card) return;
      card.classList.remove('visible');
      card.setAttribute('aria-hidden', 'true');
    }

    // --- PLANO DE FÉRIAS POR ETAPAS (ANO + PARCELAMENTO 30 / 10+20 / 20+10 / 15+15 / 10+10+10 / LIVRE) ---
    function adicionarPlanoFeriasFicha() {
      const p = lerCamposAtuaisFichaParaObjeto();
      if (!p) return;
      const year = String(document.getElementById('sfNewFeriasYear')?.value || new Date().getFullYear());
      const mode = document.getElementById('sfNewFeriasMode')?.value || '10+10+10';
      const customDays = Math.min(30, Math.max(1, Number(document.getElementById('sfNewFeriasDaysLivre')?.value) || 0));
      const meta = SEC122_FERIAS_MODOS[mode] || SEC122_FERIAS_MODOS['10+10+10'];
      let parts = meta.parts;
      if (mode === 'livre' && customDays > 0) {
        parts = customDays < 30 ? [customDays, 30 - customDays] : [customDays];
      }
      const stages = parts.map(d => ({ days: d, startDate: '', endDate: '', notes: '' }));
      p.secProfile.vacationPlans.unshift({ id: 'vp_' + Date.now(), year, mode, stages });
      renderizarModalFichaSecaoCH122();
    }

    function adicionarEtapaLivreFeriasV48(vpIdx) {
      const p = lerCamposAtuaisFichaParaObjeto();
      const vp = p?.secProfile?.vacationPlans?.[vpIdx];
      if (!vp) return;
      if (!Array.isArray(vp.stages)) vp.stages = [];
      const used = vp.stages.reduce((s, st) => s + (Number(st.days) || 0), 0);
      const rem = Math.max(1, 30 - used);
      vp.stages.push({ days: rem, startDate: '', endDate: '', notes: '' });
      vp.mode = 'livre';
      renderizarModalFichaSecaoCH122();
    }

    function removerEtapaLivreFeriasV48(vpIdx, stIdx) {
      const p = lerCamposAtuaisFichaParaObjeto();
      const vp = p?.secProfile?.vacationPlans?.[vpIdx];
      if (!vp || !Array.isArray(vp.stages) || vp.stages.length <= 1) return;
      vp.stages.splice(stIdx, 1);
      vp.mode = 'livre';
      renderizarModalFichaSecaoCH122();
    }

    function atualizarEtapaPlanoFerias(vpIdx, stIdx, field, val) {
      const p = (adestData.people || []).find(x => x.id === secFichaModalPersonId);
      if (!p) return;
      const st = p.secProfile?.vacationPlans?.[vpIdx]?.stages?.[stIdx];
      if (!st) return;
      if (field === 'days') {
        st.days = Math.min(30, Math.max(1, Number(val) || 1));
        if (st.startDate) st.endDate = calcularFimEtapaFeriasISO(st.startDate, st.days);
      } else if (field === 'startDate') {
        st.startDate = val;
        if (val) st.endDate = calcularFimEtapaFeriasISO(val, st.days);
      } else {
        st[field] = val;
      }
      renderizarModalFichaSecaoCH122();
    }

    function removerPlanoFeriasFicha(vpIdx) {
      const p = lerCamposAtuaisFichaParaObjeto();
      if (!p) return;
      p.secProfile.vacationPlans.splice(vpIdx, 1);
      renderizarModalFichaSecaoCH122();
    }

    // --- EVOLUÇÃO DE renderizarPainelAdestSecao (RENDERIZA NA ABA DEDICADA #sec122PanelEfetivo) ---
    function renderizarPainelAdestSecao() {
      const box = document.getElementById('sec122PanelEfetivo') || document.getElementById('adestPanelSecao');
      if (!box) return;
      const orderedAll = obterPessoasOrdenadasAdest();
      const list = orderedAll.filter(p => p.isSectionMember);
      const nonSecSmm = orderedAll.filter(p => !p.isSectionMember);
      const alerts = coletarAlertasSecaoCH122();
      const cfgSec = garantirSecurityCfg();

      const alertsHtml = alerts.length ? `
        <div class="sec122-alert-strip">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:0.78rem;color:#fbbf24;">🚨 Central de Alertas CH-12.2 (${alerts.length}) — IS (4m/3m/2m/10d c/ cópias), Férias (7d), Promoções, CNH &amp; Aniversários</strong>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button type="button" class="btn btn-xs btn-info" onclick="copiarResumoAlertasSecao()">📋 Copiar Alertas</button>
              <button type="button" class="btn btn-xs btn-success" onclick="enviarResumoAlertasWhatsapp()">📲 WhatsApp Geral</button>
            </div>
          </div>
          ${alerts.map((a, aIdx) => {
            const pIdJs = typeof escJsAttrSMM === 'function' ? escJsAttrSMM(a.personId) : escapeHtml(a.personId);
            const tabJs = typeof escJsAttrSMM === 'function' ? escJsAttrSMM(a.tab || 'carreira') : escapeHtml(a.tab || 'carreira');
            const sigJs = typeof escJsAttrSMM === 'function' ? escJsAttrSMM(a.sig || '') : escapeHtml(a.sig || '');
            return `
            <div class="sec122-alert-item ${a.severity}">
              <div><strong>${escapeHtml(a.title)}</strong> — ${escapeHtml(a.detail)}</div>
              <div style="display:flex;gap:4px;flex-wrap:wrap;">
                ${a.personId ? `<button type="button" class="btn btn-xs btn-primary" onclick="abrirModalFichaSecaoCH122('${pIdJs}','${tabJs}')">🗂️ Abrir</button>` : `<button type="button" class="btn btn-xs btn-primary" onclick="trocarSubPainelSecaoCH122('sitrep')">📅 Ver no SITREP</button>`}
                ${a.waMsg ? `<button type="button" class="btn btn-xs btn-success" onclick="abrirAlertaWhatsappSecao(${aIdx})">📲 Militar</button>` : ''}
                ${a.isHealthAlert ? `<button type="button" class="btn btn-xs btn-warn" onclick="enviarCopiaAlertaIsWhatsapp(${aIdx},'chefe')" title="Enviar cópia deste alerta de IS para o Chefe da Seção">📲 Cópia Chefe</button><button type="button" class="btn btn-xs btn-info" onclick="enviarCopiaAlertaIsWhatsapp(${aIdx},'supervisor')" title="Enviar cópia deste alerta de IS para o Supervisor">📲 Cópia Sup.</button><button type="button" class="btn btn-xs" onclick="marcarIsJaRealizadaMilitar('${pIdJs}')" title="Marcar que o militar já realizou a IS e pausar alertas">✅ IS Feita</button>` : ''}
                <button type="button" class="btn btn-xs" onclick="if(typeof marcarAlertaVerificadoV48==='function')marcarAlertaVerificadoV48('${sigJs}')" title="Remover este aviso após conferência">✓ Verificado</button>
              </div>
            </div>`;
          }).join('')}
        </div>` : '';

      const pullOpts = nonSecSmm.length
        ? `<div style="display:inline-flex;gap:5px;align-items:center;flex-wrap:wrap;">
            <select id="sec122PullFromSmmSelect" class="inline-input" style="width:225px;">
              <option value="">🔗 Puxar militar do Efetivo SMM...</option>
              ${nonSecSmm.map((p, i) => `<option value="${p.id}">#${i + 1} • ${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)} (${escapeHtml(p.circle)})</option>`).join('')}
            </select>
            <button type="button" class="btn btn-xs btn-info" style="font-weight:800;" onclick="puxarMilitarSelecionadoParaSecao()">➕ Incluir na Seção</button>
          </div>` : '';

      const rowsHtml = list.length ? list.map((p, idx) => {
        const lockedOff = militarEstaBloqueadoOficial(p);
        if (lockedOff) {
          return `<tr data-person-id="${p.id}">
            <td style="width:74px;">
              <div class="sec122-order-cell">
                <span class="mono" style="font-size:0.71rem;font-weight:800;color:var(--text-muted);min-width:20px;">#${idx + 1}</span>
                <span class="smm-drag-handle" draggable="true" title="Segure e arraste a linha para ajustar antiguidade" style="cursor:grab;padding:2px 6px;border-radius:5px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.3);font-weight:800;">⠿</span>
              </div>
            </td>
            <td>
              <button type="button" class="sec122-name-trigger" onmouseenter="mostrarHoverCardMilitar('${p.id}',this)" onmouseleave="esconderHoverCardMilitar()" onclick="if(typeof abrirDossieMilitarSMM==='function')abrirDossieMilitarSMM('${p.id}');else abrirModalFichaSecaoCH122('${p.id}','busca');">
                <div class="adest-avatar" aria-hidden="true">🔒</div>
                <div>
                  <strong class="sec122-name-title">${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)} <span class="badge badge-warn">🔒 Oficial</span></strong>
                  <div style="font-size:0.68rem;color:var(--text-muted);">Oficial — dados criptografados (clique para desbloquear)</div>
                </div>
              </button>
            </td>
            <td colspan="4" style="color:var(--text-muted);font-size:0.74rem;">🔒 Protegido pela <b>Senha Exclusiva dos Oficiais</b> (dados cifrados na nuvem).</td>
            <td style="white-space:nowrap;">
              <button class="btn btn-xs btn-warn" style="font-weight:800;" onclick="abrirModalFichaSecaoCH122('${p.id}','busca')">🔓 Desbloquear Ficha</button>
            </td>
          </tr>`;
        }

        const prof = garantirPerfilSecaoMilitar(p);
        const isSt = calcularStatusIsMilitar(prof);
        const prSt = calcularStatusPromocaoMilitar(prof);
        const bday = calcularProximoAniversario(prof.birthDate);
        const activeAbs = obterAfastamentoAtivoOuProximo(prof.absences, prof.vacationPlans);
        const sitHoje = (typeof obterSituacaoSitrepHojeMilitar === 'function') ? obterSituacaoSitrepHojeMilitar(p) : null;
        const sitMeta = SEC122_SITUACAO_META[prof.secSituation] || SEC122_SITUACAO_META.PRONTO;
        const sitBadge = sitHoje
          ? `<span class="badge ${sitHoje.isAway ? 'badge-warn' : 'badge-success'}">${escapeHtml(sitHoje.label)}</span>`
          : (activeAbs && activeAbs.isActive ? `<span class="badge badge-warn">${escapeHtml(activeAbs.label)}</span>` : `<span class="badge ${sitMeta.cls}">${sitMeta.label}</span>`);
        const embarkTxt = prof.embarkDate ? ` • Emb. ${formatarDataBRCurta(prof.embarkDate)} (${calcularTempoEmbarque(prof.embarkDate)})` : '';
        const fichaBadge = prof.profileStatus === 'RECEBIDA' ? `<span class="badge badge-warn" style="font-size:0.64rem;">🔔 Recebida</span>` : '';
        const coursesCnt = (prof.courses || []).length;
        const docsCnt = (prof.attachments || []).length;

        return `<tr data-person-id="${p.id}">
          <td style="width:74px;">
            <div class="sec122-order-cell">
              <span class="mono" style="font-size:0.71rem;font-weight:800;color:var(--text-muted);min-width:20px;">#${idx + 1}</span>
              <span class="smm-drag-handle" draggable="true" title="Segure e arraste a linha para ajustar antiguidade" style="cursor:grab;padding:2px 6px;border-radius:5px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.3);font-weight:800;">⠿</span>
            </div>
          </td>
          <td>
            <button type="button" class="sec122-name-trigger" onmouseenter="mostrarHoverCardMilitar('${p.id}',this)" onmouseleave="esconderHoverCardMilitar()" onclick="if(typeof abrirDossieMilitarSMM==='function')abrirDossieMilitarSMM('${p.id}');else abrirModalFichaSecaoCH122('${p.id}','busca');" title="Passe o mouse p/ ver resumo ou clique para abrir o Card completo do militar (anexos, SITREP e resumo)">
              ${htmlAvatarMilitar(p.photoDataUrl, p.nomeGuerra)}
              <div>
                <strong class="sec122-name-title">${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)} <span style="font-size:0.68rem;opacity:0.75;">↗</span></strong> ${fichaBadge}
                <div style="font-size:0.68rem;color:var(--text-muted);">${escapeHtml(p.circle)}${p.nip ? ` • NIP ${escapeHtml(p.nip)}` : ''}${p.sectionRole ? ` • ${escapeHtml(p.sectionRole)}` : ''}${escapeHtml(embarkTxt)}</div>
                ${prof.phone || prof.emailZimbra ? `<div class="mono" style="font-size:0.67rem;color:var(--text-muted);">${prof.phone ? `📞 ${escapeHtml(prof.phone)}` : ''}${prof.emailZimbra ? ` • ✉️ ${escapeHtml(prof.emailZimbra)}` : ''}</div>` : ''}
              </div>
            </button>
          </td>
          <td>
            <div>${sitBadge}</div>
            ${activeAbs && !activeAbs.isActive ? `<div style="font-size:0.67rem;color:#fbbf24;margin-top:2px;">${escapeHtml(activeAbs.label)}</div>` : ''}
            ${(prof.vacationPlans || []).length ? `<div style="font-size:0.66rem;color:var(--text-muted);margin-top:2px;">🏖️ ${prof.vacationPlans[0].year}: ${escapeHtml(prof.vacationPlans[0].mode)}</div>` : ''}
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
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-top:3px;font-size:0.68rem;">
              <span>🎓 <b>${coursesCnt}</b> • 📎 <b>${docsCnt}</b></span>
              ${renderTeamChipHtml(prof.favoriteTeam)}
              ${renderInstagramChipHtml(prof.instagram)}
            </div>
          </td>
          <td style="white-space:nowrap;">
            <button class="btn btn-xs btn-primary" style="font-weight:800;" onclick="abrirModalFichaSecaoCH122('${p.id}')">🗂️ Abrir Aba</button>
            <button class="btn btn-xs btn-success" onclick="enviarLembretePrazosWhatsapp('${p.id}')" title="Enviar lembrete dos prazos pendentes no WhatsApp">📲 Prazos</button>
            <button class="btn btn-xs btn-info" onclick="gerarECopiarLinkFichaSecao('${p.id}')" title="Link individual p/ celular">🔗 Link</button>
            <button class="btn btn-xs" onclick="abrirModalPessoaAdest('${p.id}')" title="Editar cadastro básico">✏️</button>
            <button class="btn btn-xs btn-danger" onclick="removerMilitarDaSecaoCH122('${p.id}')" title="Retirar da Seção CH-12.2">➖</button>
          </td>
        </tr>`;
      }).join('') : `<tr><td colspan="7"><div class="empty-state" style="padding:24px;">Nenhum militar cadastrado na <b>Seção CH-12.2</b> ainda. Clique em <b>➕ Novo Militar CH-12.2</b>, puxe do <b>Efetivo SMM</b> ou divulgue o <b>🔗 Link Geral &amp; QR Code</b> no grupo!</div></td></tr>`;

      box.innerHTML = `
        ${alertsHtml}
        <div class="adest-toolbar">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span style="font-size:0.78rem;font-weight:800;color:var(--accent);">🏛️ Efetivo da Seção CH-12.2 (${list.length}) — Passe o mouse sobre o nome para ver o resumo rápido</span>
            ${pullOpts}
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-xs" onclick="imprimirControleBuscaSecaoA4()">🖨️ Controle de Busca A4</button>
            <button type="button" class="btn btn-xs" onclick="baixarFormularioFichaHtml(null)">📎 Anexo HTML Offline</button>
            <button type="button" class="btn btn-xs btn-success" onclick="abrirImportadorFichaSecao(null)">📥 Importar (.json / .xlsx)</button>
            <button type="button" class="btn btn-xs" onclick="ordenarEfetivoPorPostoGrad()">⚖️ Posto/Grad</button>
          </div>
        </div>
        <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
          <table class="data-table">
            <thead><tr><th title="Segure ⠿ e arraste para ajustar a antiguidade">Antig.</th><th>Militar (Hover p/ Resumo • Clique p/ Aba)</th><th>SITREP / Férias</th><th>Inspeção de Saúde (IS)</th><th>Carreira / Promoção</th><th>Aniv. / Cursos / Time / Insta</th><th>Ações</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
      if (typeof instalarDragDropOrdemMilitaresV48 === 'function') {
        instalarDragDropOrdemMilitaresV48(box.querySelector('tbody'), 'secao');
      }
    }

    // --- EVOLUÇÃO DE lerCamposAtuaisFichaParaObjeto & renderizarModalFichaSecaoCH122 (5 ABAS COMPLETAS) ---
    function lerCamposAtuaisFichaParaObjeto() {
      const p = (adestData.people || []).find(x => x.id === secFichaModalPersonId);
      if (!p) return null;
      const prof = garantirPerfilSecaoMilitar(p);
      const getV = id => {
        const el = document.getElementById(id);
        return el ? String(el.value || '').trim() : null;
      };
      const mapStr = [
        ['sfBirthDate', 'birthDate'], ['sfEmbarkDate', 'embarkDate'], ['sfPhone', 'phone'],
        ['sfEmailPessoal', 'emailPessoal'],
        ['sfAddrStreet', 'addrStreet'], ['sfAddrNumber', 'addrNumber'], ['sfAddrComp', 'addrComp'],
        ['sfAddrNeighborhood', 'addrNeighborhood'], ['sfAddrCity', 'addrCity'], ['sfAddrUf', 'addrUf'], ['sfAddrCep', 'addrCep'],
        ['sfAddressRef', 'addressRef'],
        ['sfEmergName', 'emergencyName'], ['sfEmergRel', 'emergencyRelation'], ['sfEmergPhone', 'emergencyPhone'],
        ['sfBlood', 'bloodType'], ['sfMarital', 'maritalStatus'], ['sfReligion', 'religion'],
        ['sfTeam', 'favoriteTeam'], ['sfInsta', 'instagram'], ['sfCnhHas', 'cnhHas'], ['sfCnhCat', 'cnhCategory'], ['sfCnhExp', 'cnhExpiry'],
        ['sfAllergies', 'allergies'], ['sfTransport', 'transport'],
        ['sfGradLabel', 'currentGradLabel'], ['sfLastPromo', 'lastPromoDate'],
        ['sfReqCourses', 'requiredCourses'], ['sfCareerObs', 'careerObs'],
        ['sfLastIs', 'lastIsDate'], ['sfIsExpiryOverride', 'isExpiryOverride'],
        ['sfLastTaf', 'lastTafDate'], ['sfTafNext', 'tafNextDate'], ['sfSeaDays', 'seaDays'],
        ['sfSecSituation', 'secSituation'], ['sfVacNotes', 'vacationNotes']
      ];
      const LOWERCASE_KEYS_V49 = new Set(['emailPessoal', 'emailZimbra']);
      const KEEP_CASE_KEYS_V49 = new Set(['birthDate', 'embarkDate', 'lastPromoDate', 'lastIsDate', 'isExpiryOverride', 'lastTafDate', 'tafNextDate', 'cnhExpiry', 'secSituation', 'maritalStatus', 'cnhHas', 'bloodType', 'favoriteTeam', 'phone', 'emergencyPhone', 'addrCep']);
      mapStr.forEach(([id, key]) => {
        const v = getV(id);
        if (v === null) return;
        if (LOWERCASE_KEYS_V49.has(key)) prof[key] = v.toLowerCase();
        else if (KEEP_CASE_KEYS_V49.has(key)) prof[key] = v;
        else prof[key] = v.toUpperCase();
      });
      const zUser = getV('sfEmailZimbra');
      if (zUser !== null) prof.emailZimbra = normalizarEmailZimbra(zUser.toLowerCase());
      const teamCustom = getV('sfTeamCustom');
      if (prof.favoriteTeam === '__OUTRO__' && teamCustom !== null) prof.favoriteTeam = teamCustom.toUpperCase();
      prof.address = montarEnderecoCompletoObj(prof);
      const nipV = getV('sfNip');
      if (nipV !== null && nipV) p.nip = formatarMascaraNip(nipV);
      const gy = getV('sfGradeYears');
      if (gy !== null && gy !== '') prof.gradeYears = Number(gy) || 0;
      const isY = getV('sfIsValYears');
      if (isY !== null && isY !== '') prof.isValidityYears = Number(isY) || 3;
      const secRole = getV('sfSectionRole');
      if (secRole !== null) p.sectionRole = secRole.toUpperCase();
      const ng = getV('sfNomeGuerra');
      if (ng) p.nomeGuerra = ng.toUpperCase();
      const nf = getV('sfFullNameV48');
      if (nf !== null) {
        p.nomeCompleto = nf.toUpperCase();
        prof.nomeCompleto = nf.toUpperCase();
      }
      if (document.getElementById('sfPostoV48') && typeof lerPostoProfCombinadoV46 === 'function') {
        const combRank = lerPostoProfCombinadoV46('sfPostoV48', 'sfProfV48', 'sfGradLabel');
        if (combRank) {
          p.rank = combRank.toUpperCase();
          prof.currentGradLabel = combRank.toUpperCase();
        }
      } else if (prof.currentGradLabel) {
        p.rank = prof.currentGradLabel.toUpperCase();
      }
      const circV = getV('sfCircle');
      if (circV === 'Oficial' || circV === 'Praça') {
        p.circle = circV;
        prof.circle = circV;
      }
      // Campos personalizados (caixa alta exceto e-mail)
      obterCamposPersonalizadosFicha().forEach(cf => {
        const v = getV('sfCustom_' + cf.id);
        if (v === null) return;
        const isEm = cf.type === 'email' || /email|e-mail|zimbra/i.test(`${cf.id || ''} ${cf.label || ''}`);
        const isRaw = cf.type === 'date' || cf.type === 'number';
        prof.customValues[cf.id] = isEm ? v.toLowerCase() : (isRaw ? v : v.toUpperCase());
      });
      return p;
    }

    function aoAlterarUltimaIsFicha() {
      const last = document.getElementById('sfLastIs')?.value || '';
      const yrs = Number(document.getElementById('sfIsValYears')?.value || 3);
      const ovEl = document.getElementById('sfIsExpiryOverride');
      if (last && ovEl) {
        ovEl.value = addMonthsISO(last, yrs * 12);
      }
      const p = (adestData.people || []).find(x => x.id === secFichaModalPersonId);
      if (p && p.secProfile) p.secProfile.isDonePending = false;
      atualizarCardsCalculadosFicha();
    }

    function renderizarModalFichaSecaoCH122() {
      const p = (adestData.people || []).find(x => x.id === secFichaModalPersonId);
      if (!p) return;
      if (militarEstaBloqueadoOficial(p)) { fecharModal('secFichaBackdrop'); exigirDesbloqueioOficiais(() => abrirModalFichaSecaoCH122(p.id)); return; }
      const prof = garantirPerfilSecaoMilitar(p);
      const bday = calcularProximoAniversario(prof.birthDate);
      const titleEl = document.getElementById('secFichaModalTitle');
      const bodyEl = document.getElementById('secFichaModalBody');
      const footEl = document.getElementById('secFichaModalFoot');
      if (!bodyEl) return;

      if (titleEl) titleEl.textContent = `🗂️ Aba Exclusiva CH-12.2 — ${p.rank} ${p.nomeGuerra} (${p.circle})`;

      const teamKnown = CLUBES_BRASIL_META.some(c => normTxtSemAcento(c.name).toLowerCase() === normTxtSemAcento(prof.favoriteTeam).toLowerCase());
      const teamSelectVal = !prof.favoriteTeam ? '' : (teamKnown ? CLUBES_BRASIL_META.find(c => normTxtSemAcento(c.name).toLowerCase() === normTxtSemAcento(prof.favoriteTeam).toLowerCase()).name : '__OUTRO__');

      // Resumo rápido diário para o grupo/chefia dentro da aba Férias/Afastamentos
      const sitHoje = (typeof obterSituacaoSitrepHojeMilitar === 'function') ? obterSituacaoSitrepHojeMilitar(p) : { label: 'a bordo' };
      const resumoSituacaoTxt = `${p.rank} ${p.nomeGuerra}: ${sitHoje.label}${prof.vacationPlans?.length ? ` | Férias ${prof.vacationPlans[0].year}: ${prof.vacationPlans[0].mode}` : ''}${(prof.absences || []).length ? ` | ${prof.absences.length} afastamento(s) registrado(s)` : ''}`;

      const plansHtml = (prof.vacationPlans || []).length ? prof.vacationPlans.map((vp, vpIdx) => {
        const totDays = (vp.stages || []).reduce((s, st) => s + (Number(st.days) || 0), 0);
        const ok30 = totDays === 30;
        const isLivre = vp.mode === 'livre';
        return `<div style="background:var(--bg-subtle);border:1px solid ${ok30 ? 'rgba(16,185,129,0.45)' : 'rgba(245,158,11,0.55)'};border-radius:8px;padding:8px 10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
            <strong style="font-size:0.78rem;color:var(--accent);">🏖️ Férias ${escapeHtml(vp.year)} — ${isLivre ? 'Livre / Personalizado' : 'Parcelamento ' + escapeHtml(vp.mode)}</strong>
            <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
              <span class="badge ${ok30 ? 'badge-success' : 'badge-warn'}">${ok30 ? '✅ Total: 30/30 dias' : `Total: ${totDays}/30 dias`}</span>
              <button type="button" class="btn btn-xs btn-info" style="font-weight:800;" onclick="if(typeof abrirModalReqFeriasV48==='function')abrirModalReqFeriasV48('${p.id}',${vpIdx})" title="Gerar Requerimento de Férias editável, .ODT oficial e copiar p/ SIGAD">📝 Requerimento de Férias</button>
              <button type="button" class="btn btn-xs" onclick="adicionarEtapaLivreFeriasV48(${vpIdx})" title="Adicionar mais uma etapa personalizada">➕ Etapa</button>
              <button type="button" class="btn btn-xs btn-danger" onclick="removerPlanoFeriasFicha(${vpIdx})">🗑️</button>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px;">
            ${(vp.stages || []).map((st, si) => `<div style="display:grid;grid-template-columns:80px 70px 136px 136px 1fr auto;gap:6px;align-items:center;">
              <span style="font-size:0.74rem;font-weight:700;">${si + 1}ª Etapa</span>
              <input class="inline-input mono" type="number" min="1" max="30" value="${escapeHtml(st.days)}" onchange="atualizarEtapaPlanoFerias(${vpIdx},${si},'days',this.value)" title="Escolha quantos dias (cálculo automático do término e total)" />
              <input class="inline-input" type="date" value="${escapeHtml(st.startDate || '')}" onchange="atualizarEtapaPlanoFerias(${vpIdx},${si},'startDate',this.value)" title="Início da etapa (calcula o término automaticamente)" />
              <input class="inline-input" type="date" value="${escapeHtml(st.endDate || '')}" onchange="atualizarEtapaPlanoFerias(${vpIdx},${si},'endDate',this.value)" title="Término (calculado, editável)" />
              <input class="inline-input" type="text" value="${escapeHtml(st.notes || '')}" placeholder="Portaria / Obs. (opc.)" onchange="atualizarEtapaPlanoFerias(${vpIdx},${si},'notes',this.value)" />
              ${(vp.stages || []).length > 1 ? `<button type="button" class="btn btn-xs btn-danger" onclick="removerEtapaLivreFeriasV48(${vpIdx},${si})" title="Remover esta etapa">✕</button>` : '<span></span>'}
            </div>`).join('')}
          </div>
        </div>`;
      }).join('') : `<div style="font-size:0.75rem;color:var(--text-muted);padding:6px 0;">Nenhum plano de férias lançado ainda. Escolha o parcelamento padrão ou <b>Livre / Personalizado</b> acima para calcular os dias e gerar o Requerimento de Férias.</div>`;

      const absRows = (prof.absences || []).length ? prof.absences.map((a, idx) => `
        <tr>
          <td><span class="badge badge-info">${escapeHtml(a.type || 'Afastamento')}</span></td>
          <td class="mono">${escapeHtml(formatarDataBRCurta(a.startDate))} → ${escapeHtml(formatarDataBRCurta(a.endDate || a.startDate))}</td>
          <td class="mono">${diffDiasEntreISO(a.startDate, a.endDate || a.startDate)}d</td>
          <td>${escapeHtml(a.notes || '—')}</td>
          <td style="white-space:nowrap;">
            ${a.docKey
              ? `<button type="button" class="btn btn-xs btn-info" onclick="abrirOuBaixarDocMilitar('${escapeHtml(a.docKey)}','${escapeHtml(a.docFileName || 'doc')}','${escapeHtml(a.docMime || '')}','${escapeHtml(a.docEncMode || 'plain')}',false)">📄 Ver Doc</button>`
              : `<button type="button" class="btn btn-xs btn-success" onclick="abrirAnexoDocMilitar('${p.id}','Férias / Licenças',${idx})">📎 Anexar Doc</button>`}
          </td>
          <td><button type="button" class="btn btn-xs btn-danger" onclick="removerAfastamentoFichaSecao(${idx})">🗑️</button></td>
        </tr>`).join('') : `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:12px;">Nenhuma licença, dispensa ou destaque registrado ainda.</td></tr>`;

      const courseRows = (prof.courses || []).length ? prof.courses.map((c, idx) => `
        <tr>
          <td><strong>${escapeHtml(c.name || '')}</strong></td>
          <td><span class="badge badge-muted">${escapeHtml(c.category || 'Geral')}</span></td>
          <td>${escapeHtml(c.institution || '—')}</td>
          <td class="mono">${escapeHtml(c.year || '—')}${c.hours ? ` • ${escapeHtml(c.hours)}h` : ''}</td>
          <td>${c.hasCert ? '<span class="badge badge-success">✅ Sim</span>' : '<span class="badge badge-muted">—</span>'}</td>
          <td><button type="button" class="btn btn-xs btn-danger" onclick="removerCursoFichaSecao(${idx})">🗑️</button></td>
        </tr>`).join('') : `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:12px;">Nenhum curso cadastrado ainda.</td></tr>`;

      const docsRows = (prof.attachments || []).length ? prof.attachments.map((d, idx) => `
        <tr>
          <td><span class="badge badge-info">${escapeHtml(d.category || 'Outros')}</span></td>
          <td><strong>${escapeHtml(d.fileName)}</strong>${d.notes ? `<div style="font-size:0.69rem;color:var(--text-muted);">${escapeHtml(d.notes)}</div>` : ''}</td>
          <td class="mono">${d.sizeKb || 1} KB ${d.encMode && d.encMode !== 'plain' ? '<span class="badge badge-success">🔒</span>' : ''}</td>
          <td class="mono" style="font-size:0.71rem;">${d.uploadedAt ? new Date(d.uploadedAt).toLocaleDateString('pt-BR') : '—'}</td>
          <td style="white-space:nowrap;">
            <button type="button" class="btn btn-xs btn-info" onclick="abrirOuBaixarDocMilitar('${escapeHtml(d.docKey)}','${escapeHtml(d.fileName)}','${escapeHtml(d.mime || '')}','${escapeHtml(d.encMode || 'plain')}',false)">👁️ Ver</button>
            <button type="button" class="btn btn-xs" onclick="abrirOuBaixarDocMilitar('${escapeHtml(d.docKey)}','${escapeHtml(d.fileName)}','${escapeHtml(d.mime || '')}','${escapeHtml(d.encMode || 'plain')}',true)">⬇️</button>
            <button type="button" class="btn btn-xs btn-danger" onclick="excluirDocMilitar('${p.id}',${idx})">🗑️</button>
          </td>
        </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:14px;">Nenhum documento anexado ainda (certificados, IS, portarias de férias/licenças, CNH, etc.).</td></tr>`;

      const histRows = (prof.careerHistory || []).length ? prof.careerHistory.map((h, idx) => {
        const nextD = (h.promoDate && h.years) ? addMonthsISO(h.promoDate, Number(h.years) * 12) : '';
        return `<tr>
          <td style="text-align:center;"><input type="checkbox" class="att-row-chk" value="${x.id}" aria-label="Selecionar atendimento de ${escapeHtml(x.requester)}" /></td>
          <td><input class="inline-input" type="text" value="${escapeHtml(h.grad || '')}" onchange="editarLinhaHistCarreira(${idx},'grad',this.value)" /></td>
          <td><input class="inline-input" type="date" value="${escapeHtml(h.promoDate || '')}" onchange="editarLinhaHistCarreira(${idx},'promoDate',this.value)" /></td>
          <td><input class="inline-input mono" style="width:68px;" type="number" min="1" max="15" value="${escapeHtml(h.years || '')}" onchange="editarLinhaHistCarreira(${idx},'years',this.value)" /></td>
          <td class="mono">${escapeHtml(nextD ? formatarDataBRCurta(nextD) : '—')}</td>
          <td><input class="inline-input" type="text" value="${escapeHtml(h.reqCourses || '')}" onchange="editarLinhaHistCarreira(${idx},'reqCourses',this.value)" /></td>
          <td><input class="inline-input" type="text" value="${escapeHtml(h.obs || '')}" onchange="editarLinhaHistCarreira(${idx},'obs',this.value)" /></td>
          <td><button type="button" class="btn btn-xs btn-danger" onclick="removerLinhaHistCarreira(${idx})">🗑️</button></td>
        </tr>`;
      }).join('') : `<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:10px;">Nenhuma linha de histórico. Adicione acima ou importe sua planilha <b>.xlsx</b> de controle de carreira.</td></tr>`;

      const customFields = obterCamposPersonalizadosFicha();
      const customFieldsHtml = customFields.length ? `
        <div style="border-top:1px solid var(--border);padding-top:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:0.76rem;color:var(--accent);">🧩 Campos Personalizados da Seção</strong>
            <button type="button" class="btn btn-xs" onclick="abrirModalCamposPersonalizadosFicha()">⚙️ Gerenciar Campos</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;">
            ${customFields.map(cf => {
              const curVal = prof.customValues?.[cf.id] ?? '';
              if (cf.type === 'select') {
                const opts = String(cf.options || '').split(',').map(s => s.trim()).filter(Boolean);
                return `<div class="field"><label for="sfCustom_${cf.id}">${escapeHtml(cf.label)}</label><select id="sfCustom_${cf.id}"><option value="">—</option>${opts.map(o => `<option value="${escapeHtml(o)}" ${curVal === o ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('')}</select></div>`;
              }
              if (cf.type === 'yesno') {
                return `<div class="field"><label for="sfCustom_${cf.id}">${escapeHtml(cf.label)}</label><select id="sfCustom_${cf.id}"><option value="">—</option><option value="Sim" ${curVal === 'Sim' ? 'selected' : ''}>Sim</option><option value="Não" ${curVal === 'Não' ? 'selected' : ''}>Não</option></select></div>`;
              }
              return `<div class="field"><label for="sfCustom_${cf.id}">${escapeHtml(cf.label)}</label><input id="sfCustom_${cf.id}" type="${cf.type === 'date' ? 'date' : (cf.type === 'number' ? 'number' : 'text')}" value="${escapeHtml(curVal)}" placeholder="${escapeHtml(cf.placeholder || '')}" /></div>`;
            }).join('')}
          </div>
        </div>` : '';

      const secMembers = obterPessoasOrdenadasAdest().filter(m => m.isSectionMember);
      const memberTabsHtml = secMembers.length > 1 ? `
        <div class="sec122-member-strip">
          <span style="font-size:0.69rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;margin-right:3px;">🏛️ Abas CH-12.2:</span>
          ${secMembers.map((m, i) => `<button type="button" class="sec122-member-pill ${m.id === p.id ? 'active' : ''}" onclick="trocarMilitarNaFichaSecao('${m.id}')">${militarEstaBloqueadoOficial(m) ? '🔒 ' : ''}#${i + 1} ${escapeHtml(m.rank)} ${escapeHtml(m.nomeGuerra)}</button>`).join('')}
        </div>` : '';

      const personAlertsCount = coletarAlertasSecaoCH122().filter(a => a.personId === p.id && (a.severity === 'crit' || a.severity === 'warn')).length;

      bodyEl.innerHTML = `
        ${memberTabsHtml}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:var(--bg-subtle);border:1px solid var(--border);border-radius:9px;padding:9px 12px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
              ${htmlAvatarMilitar(p.photoDataUrl, p.nomeGuerra, true)}
              <label for="sfDirectPhotoInp" class="btn btn-xs" style="font-size:0.65rem;padding:2px 6px;cursor:pointer;display:inline-flex;align-items:center;">📷 Foto</label>
              <input id="sfDirectPhotoInp" type="file" accept="image/*" style="position:fixed;left:-9999px;opacity:0;width:1px;height:1px;" onchange="alterarFotoDiretoFichaSecao('${p.id}',this)" />
            </div>
            <div>
              <strong style="font-size:0.98rem;">${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}</strong>
              <div style="font-size:0.73rem;color:var(--text-muted);">${escapeHtml(p.circle)}${p.nip ? ` • NIP ${escapeHtml(p.nip)}` : ''}${p.nomeCompleto ? ` • ${escapeHtml(p.nomeCompleto)}` : ''}</div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;align-items:center;">
                <span class="badge badge-success">🏛️ CH-12.2</span>
                ${bday ? `<span class="badge badge-info">🎂 Aniv. ${bday.ddmm}</span>` : ''}
                ${prof.bloodType ? `<span class="badge badge-danger">🩸 ${escapeHtml(prof.bloodType)}</span>` : ''}
                ${prof.cnhCategory ? `<span class="badge badge-info">🪪 CNH ${escapeHtml(prof.cnhCategory)}</span>` : ''}
                ${renderTeamChipHtml(prof.favoriteTeam)}
                ${renderInstagramChipHtml(prof.instagram)}
              </div>
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="enviarLembretePrazosWhatsapp('${p.id}')">📲 Lembrar Prazos${personAlertsCount ? ` (${personAlertsCount})` : ''}</button>
            <button type="button" class="btn btn-xs btn-info" onclick="gerarECopiarLinkFichaSecao('${p.id}')">🔗 Link Celular</button>
            <button type="button" class="btn btn-xs btn-success" onclick="enviarLinkFichaWhatsapp('${p.id}')">💬 Enviar Link</button>
            <button type="button" class="btn btn-xs" onclick="abrirImportadorFichaSecao('${p.id}')">📥 Importar .xlsx</button>
            <button type="button" class="btn btn-xs btn-primary" onclick="imprimirFichaIndividualSecaoA4('${p.id}')">🖨️ Imprimir A4</button>
          </div>
        </div>

        <div class="sec122-ficha-tabs">
          <button type="button" class="sec122-ficha-tab ${secFichaActiveTab === 'busca' ? 'active' : ''}" onclick="trocarAbaFichaSecao('busca')">📇 Controle de Busca &amp; Pessoal</button>
          <button type="button" class="sec122-ficha-tab ${secFichaActiveTab === 'carreira' ? 'active' : ''}" onclick="trocarAbaFichaSecao('carreira')">📈 Carreira, Promoção &amp; IS</button>
          <button type="button" class="sec122-ficha-tab ${secFichaActiveTab === 'afastamentos' ? 'active' : ''}" onclick="trocarAbaFichaSecao('afastamentos')">📅 Férias por Etapas &amp; Afastamentos (${(prof.vacationPlans || []).length + (prof.absences || []).length})</button>
          <button type="button" class="sec122-ficha-tab ${secFichaActiveTab === 'cursos' ? 'active' : ''}" onclick="trocarAbaFichaSecao('cursos')">🎓 Cursos (${(prof.courses || []).length})</button>
          <button type="button" class="sec122-ficha-tab ${secFichaActiveTab === 'anexos' ? 'active' : ''}" onclick="trocarAbaFichaSecao('anexos')">📎 Documentos &amp; Anexos (${(prof.attachments || []).length})</button>
        </div>

        <!-- PANE 1: CONTROLE DE BUSCA & PESSOAL -->
        <div class="sec122-ficha-pane ${secFichaActiveTab === 'busca' ? 'active' : ''}">
          <div style="display:grid;grid-template-columns:150px 132px 104px 1fr 1.35fr;gap:8px;">
            <div class="field"><label for="sfPostoV48">🎖️ Posto / Grad.</label><div style="display:flex;gap:4px;align-items:center;"><select id="sfPostoV48" style="flex:1;min-width:0;" onchange="if(document.getElementById('sfGradLabel'))document.getElementById('sfGradLabel').value=typeof lerPostoProfCombinadoV46==='function'?lerPostoProfCombinadoV46('sfPostoV48','sfProfV48','sfGradLabel'):this.value;if(typeof sugerirCirculoPorPostoV49==='function'&&document.getElementById('sfCircle'))document.getElementById('sfCircle').value=sugerirCirculoPorPostoV49(this.value);"></select><button type="button" class="btn btn-xs" title="Adicionar Posto/Grad personalizado" onclick="if(typeof adicionarPostoOuProfPersonalizadoV46==='function')adicionarPostoOuProfPersonalizadoV46('sfPostoV48','Posto/Grad')">+</button></div></div>
            <div class="field"><label for="sfProfV48">⚓ Profissão</label><div style="display:flex;gap:4px;align-items:center;"><select id="sfProfV48" style="flex:1;min-width:0;" onchange="if(document.getElementById('sfGradLabel'))document.getElementById('sfGradLabel').value=typeof lerPostoProfCombinadoV46==='function'?lerPostoProfCombinadoV46('sfPostoV48','sfProfV48','sfGradLabel'):this.value;"></select><button type="button" class="btn btn-xs" title="Adicionar Profissão personalizada" onclick="if(typeof adicionarPostoOuProfPersonalizadoV46==='function')adicionarPostoOuProfPersonalizadoV46('sfProfV48','Profissão')">+</button></div></div>
            <div class="field"><label for="sfCircle">${escapeHtml(obterLabelCampoFichaV47('circle', '⭐ Círculo'))}</label><select id="sfCircle"><option value="Praça" ${(p.circle || 'Praça') !== 'Oficial' ? 'selected' : ''}>Praça</option><option value="Oficial" ${p.circle === 'Oficial' ? 'selected' : ''}>Oficial</option></select></div>
            <div class="field"><label for="sfNomeGuerra">${escapeHtml(obterLabelCampoFichaV47('nomeGuerra', 'Nome de Guerra'))}</label><input id="sfNomeGuerra" type="text" data-uppercase="1" style="text-transform:uppercase;" value="${escapeHtml(p.nomeGuerra || '')}" /></div>
            <div class="field"><label for="sfFullNameV48">🪪 Nome Completo (documentos / férias)</label><input id="sfFullNameV48" type="text" data-uppercase="1" style="text-transform:uppercase;" value="${escapeHtml(p.nomeCompleto || prof.nomeCompleto || '')}" placeholder="NOME COMPLETO DO MILITAR" /></div>
          </div>
          <div style="display:grid;grid-template-columns:125px 1.1fr 1.1fr 1fr 1fr;gap:8px;">
            <div class="field"><label for="sfNip">${escapeHtml(obterLabelCampoFichaV47('nip', 'NIP *'))}</label><input id="sfNip" class="mono" type="text" inputmode="numeric" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" maxlength="10" value="${escapeHtml(formatarMascaraNip(p.nip || ''))}" placeholder="04.0115.11" oninput="aplicarMascaraNipInput(this)" /></div>
            ${campoBaseFichaVisivelV47('sectionRole') ? `<div class="field"><label for="sfSectionRole">${escapeHtml(obterLabelCampoFichaV47('sectionRole', 'Função na Seção'))}</label><input id="sfSectionRole" type="text" value="${escapeHtml(p.sectionRole || '')}" placeholder="Encarregado, Supervisor..." /></div>` : ''}
            <div class="field"><label for="sfSitrepHojeV48">📡 Situação SITREP Hoje</label><select id="sfSitrepHojeV48">${SITREP_STATUS_OPTS.map(o => `<option value="${escapeHtml(o.code)}" ${(sitHoje?.status || 'a bordo') === o.code ? 'selected' : ''}>${o.icon} ${escapeHtml(o.label)}</option>`).join('')}</select></div>
            ${campoBaseFichaVisivelV47('birthDate') ? `<div class="field"><label for="sfBirthDate">${escapeHtml(obterLabelCampoFichaV47('birthDate', '🎂 Nascimento'))}</label><input id="sfBirthDate" type="date" value="${escapeHtml(prof.birthDate || '')}" /></div>` : ''}
            ${campoBaseFichaVisivelV47('embarkDate') ? `<div class="field"><label for="sfEmbarkDate">${escapeHtml(obterLabelCampoFichaV47('embarkDate', '⚓ Embarque (CHM)'))}</label><input id="sfEmbarkDate" type="date" value="${escapeHtml(prof.embarkDate || '')}" /></div>` : ''}
          </div>
          <div style="display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:8px;">
            ${campoBaseFichaVisivelV47('phone') ? `<div class="field"><label for="sfPhone">${escapeHtml(obterLabelCampoFichaV47('phone', '📞 Telefone / WhatsApp'))}</label><input id="sfPhone" data-mask="phone-br" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="next" value="${escapeHtml(prof.phone || '')}" placeholder="(21) 99999-9999" /></div>` : ''}
            ${campoBaseFichaVisivelV47('emailZimbra') ? `<div class="field">
              <label for="sfEmailZimbra">${escapeHtml(obterLabelCampoFichaV47('emailZimbra', '✉️ E-mail Zimbra (só o usuário)'))}</label>
              <div class="zimbra-combo"><input id="sfEmailZimbra" type="text" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" data-lowercase="1" style="text-transform:lowercase;" value="${escapeHtml(extrairUserZimbra(prof.emailZimbra || '').toLowerCase())}" placeholder="nome.sobrenome" /><span>@marinha.mil.br</span></div>
            </div>` : ''}
            ${campoBaseFichaVisivelV47('emailPessoal') ? `<div class="field"><label for="sfEmailPessoal">${escapeHtml(obterLabelCampoFichaV47('emailPessoal', '📧 E-mail Pessoal'))}</label><input id="sfEmailPessoal" type="email" inputmode="email" autocomplete="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" data-lowercase="1" style="text-transform:lowercase;" value="${escapeHtml(String(prof.emailPessoal || '').toLowerCase())}" placeholder="nome@gmail.com" /></div>` : ''}
          </div>
          <!-- ENDEREÇO SEPARADO + CEP -->
          <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:7px;">
            <strong style="font-size:0.76rem;color:var(--accent);">🏠 Endereço Residencial (Controle de Busca — CEP automático)</strong>
            <div style="display:grid;grid-template-columns:125px 2fr 95px 1.1fr;gap:7px;">
              <div class="field"><label for="sfAddrCep">CEP (auto)</label><input id="sfAddrCep" class="mono" type="text" inputmode="numeric" autocomplete="postal-code" enterkeyhint="next" maxlength="9" value="${escapeHtml(prof.addrCep || '')}" placeholder="24048-900" oninput="this.value=formatarMascaraCep(this.value,'sf')" onblur="buscarCepViaCepGenerico(this.value,'sf')" /></div>
              <div class="field"><label for="sfAddrStreet">Rua / Logradouro</label><input id="sfAddrStreet" type="text" autocomplete="street-address" enterkeyhint="next" value="${escapeHtml(prof.addrStreet || (!prof.addrCity && prof.address ? prof.address : ''))}" placeholder="Rua, Avenida..." /></div>
              <div class="field"><label for="sfAddrNumber">Número</label><input id="sfAddrNumber" type="text" inputmode="numeric" enterkeyhint="next" value="${escapeHtml(prof.addrNumber || '')}" placeholder="Nº" /></div>
              <div class="field"><label for="sfAddrComp">Complemento</label><input id="sfAddrComp" type="text" enterkeyhint="next" value="${escapeHtml(prof.addrComp || '')}" placeholder="Apto, Bloco..." /></div>
            </div>
            <div style="display:grid;grid-template-columns:1.2fr 1.2fr 82px 1.2fr;gap:7px;">
              <div class="field"><label for="sfAddrNeighborhood">Bairro</label><input id="sfAddrNeighborhood" type="text" value="${escapeHtml(prof.addrNeighborhood || '')}" /></div>
              <div class="field"><label for="sfAddrCity">Cidade</label><input id="sfAddrCity" type="text" value="${escapeHtml(prof.addrCity || '')}" /></div>
              <div class="field"><label for="sfAddrUf">UF</label><select id="sfAddrUf">${SEC122_UF_LIST.map(u => `<option value="${u}" ${(prof.addrUf || 'RJ') === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
              <div class="field"><label for="sfAddressRef">Ponto de Referência</label><input id="sfAddressRef" type="text" value="${escapeHtml(prof.addressRef || '')}" placeholder="Próximo a..." /></div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:8px;">
            <div class="field"><label for="sfEmergName">🆘 Contato de Emergência</label><input id="sfEmergName" type="text" value="${escapeHtml(prof.emergencyName || '')}" /></div>
            <div class="field"><label for="sfEmergRel">Parentesco</label><input id="sfEmergRel" type="text" value="${escapeHtml(prof.emergencyRelation || '')}" /></div>
            <div class="field"><label for="sfEmergPhone">Tel. Emergência</label><input id="sfEmergPhone" type="text" value="${escapeHtml(prof.emergencyPhone || '')}" /></div>
          </div>
          <!-- CNH + SANGUE + ESTADO CIVIL + TIME COM ESCUDO + INSTAGRAM COM LOGO -->
          <div style="display:grid;grid-template-columns:100px 100px 135px 95px 1fr;gap:8px;">
            <div class="field"><label for="sfCnhHas">🪪 Possui CNH?</label><select id="sfCnhHas"><option value="">—</option><option value="Sim" ${prof.cnhHas === 'Sim' ? 'selected' : ''}>Sim</option><option value="Não" ${prof.cnhHas === 'Não' ? 'selected' : ''}>Não</option></select></div>
            <div class="field"><label for="sfCnhCat">Cat. CNH</label><select id="sfCnhCat"><option value="">—</option>${['A','B','AB','C','D','E','AC','AD','AE'].map(c => `<option value="${c}" ${prof.cnhCategory === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
            <div class="field"><label for="sfCnhExp">Validade CNH</label><input id="sfCnhExp" type="date" value="${escapeHtml(prof.cnhExpiry || '')}" /></div>
            <div class="field"><label for="sfBlood">🩸 Sangue</label><select id="sfBlood"><option value="">—</option>${['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b => `<option value="${b}" ${prof.bloodType === b ? 'selected' : ''}>${b}</option>`).join('')}</select></div>
            <div class="field"><label for="sfMarital">Estado Civil</label><select id="sfMarital"><option value="">—</option>${['Solteiro(a)','Casado(a)','União Estável','Divorciado(a)','Viúvo(a)'].map(m => `<option value="${m}" ${prof.maritalStatus === m ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
          </div>
          <div style="display:grid;grid-template-columns:1.2fr 1fr 1fr 1fr;gap:8px;align-items:end;">
            <div class="field">
              <label for="sfTeam">⚽ Time do Coração (escudo oficial)</label>
              <select id="sfTeam" onchange="const v=this.value==='__OUTRO__'?'':this.value;document.getElementById('sfTeamCrestPreview').innerHTML=v?('<div style=&quot;display:inline-flex;align-items:center;gap:8px;margin-top:6px;padding:4px 10px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border);&quot;>'+renderEscudoTimeSvg(v,34)+'<strong style=&quot;font-size:0.80rem;&quot;>'+escapeHtml(v)+'</strong></div>'):'';document.getElementById('sfTeamCustomWrap').style.display=this.value==='__OUTRO__'?'flex':'none';">
                <option value="">— Nenhum / Não informado —</option>
                ${CLUBES_BRASIL_META.map(c => `<option value="${escapeHtml(c.name)}" ${teamSelectVal === c.name ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
                <option value="__OUTRO__" ${teamSelectVal === '__OUTRO__' ? 'selected' : ''}>Outro clube...</option>
              </select>
              <div id="sfTeamCrestPreview">${prof.favoriteTeam ? `<div style="display:inline-flex;align-items:center;gap:8px;margin-top:6px;padding:4px 10px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border);">${renderEscudoTimeSvg(prof.favoriteTeam, 34)}<strong style="font-size:0.80rem;">${escapeHtml(prof.favoriteTeam)}</strong></div>` : ''}</div>
              <div id="sfTeamCustomWrap" style="display:${teamSelectVal === '__OUTRO__' ? 'flex' : 'none'};margin-top:4px;">
                <input id="sfTeamCustom" class="inline-input" type="text" value="${escapeHtml(!teamKnown ? prof.favoriteTeam : '')}" placeholder="Nome do clube..." />
              </div>
            </div>
            <div class="field">
              <label for="sfInsta">${renderInstagramLogoSvg(13)} Instagram (opcional)</label>
              <input id="sfInsta" type="text" value="${escapeHtml(prof.instagram || '')}" placeholder="@perfil" />
            </div>
            <div class="field"><label for="sfReligion">Religião (opc.)</label><input id="sfReligion" type="text" value="${escapeHtml(prof.religion || '')}" /></div>
            <div class="field"><label for="sfAllergies">💊 Alergias / Medicação</label><input id="sfAllergies" type="text" value="${escapeHtml(prof.allergies || '')}" /></div>
          </div>
          ${customFieldsHtml}
        </div>

        <!-- PANE 2: CARREIRA, PROMOÇÃO & INSPEÇÃO DE SAÚDE (3 ANOS AUTOMÁTICO + 4m/3m/2m/10d) -->
        <div class="sec122-ficha-pane ${secFichaActiveTab === 'carreira' ? 'active' : ''}">
          <div id="sfCareerCalcCards" class="sec122-calc-grid"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:rgba(16,185,129,0.09);border:1px solid rgba(16,185,129,0.35);border-radius:8px;padding:7px 10px;font-size:0.74rem;">
            <span>🩺 <b>Regra automática IS:</b> ao preencher a <b>Última IS</b>, o vencimento (+3 anos) é calculado na hora, com alertas no <b>4º mês, 3º mês, 2º mês e a cada 10 dias no último mês</b> (cópia p/ Chefe e Supervisor).</span>
            <button type="button" class="btn btn-xs ${prof.isDonePending ? 'btn-info' : 'btn-success'}" style="font-weight:800;" onclick="marcarIsJaRealizadaMilitar('${p.id}')">${prof.isDonePending ? '✅ IS marcada como já realizada (Desfazer)' : '✅ Militar já realizou a IS (Pausar Alertas)'}</button>
          </div>
          <div style="display:grid;grid-template-columns:1.2fr 1fr 115px 1fr 100px 1fr;gap:8px;">
            <div class="field"><label for="sfGradLabel">Posto / Graduação</label><input id="sfGradLabel" type="text" value="${escapeHtml(prof.currentGradLabel || p.rank || '')}" oninput="atualizarCardsCalculadosFicha()" /></div>
            <div class="field"><label for="sfLastPromo">Última Promoção</label><input id="sfLastPromo" type="date" value="${escapeHtml(prof.lastPromoDate || '')}" onchange="atualizarCardsCalculadosFicha()" /></div>
            <div class="field"><label for="sfGradeYears">Interstício (a)</label><input id="sfGradeYears" class="mono" type="number" min="1" max="15" value="${escapeHtml(prof.gradeYears || 5)}" oninput="atualizarCardsCalculadosFicha()" /></div>
            <div class="field"><label for="sfLastIs">🩺 Última IS</label><input id="sfLastIs" type="date" value="${escapeHtml(prof.lastIsDate || '')}" onchange="aoAlterarUltimaIsFicha()" /></div>
            <div class="field"><label for="sfIsValYears">Valid. (anos)</label><input id="sfIsValYears" class="mono" type="number" min="1" max="5" value="${escapeHtml(prof.isValidityYears || 3)}" onchange="aoAlterarUltimaIsFicha()" /></div>
            <div class="field"><label for="sfIsExpiryOverride">Próxima IS (auto +3a)</label><input id="sfIsExpiryOverride" type="date" value="${escapeHtml(prof.isExpiryOverride || (prof.lastIsDate ? addMonthsISO(prof.lastIsDate, (prof.isValidityYears || 3) * 12) : ''))}" onchange="atualizarCardsCalculadosFicha()" /></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1.6fr;gap:8px;">
            <div class="field"><label for="sfLastTaf">🏃 Último TAF</label><input id="sfLastTaf" type="date" value="${escapeHtml(prof.lastTafDate || '')}" /></div>
            <div class="field"><label for="sfTafNext">Próximo TAF</label><input id="sfTafNext" type="date" value="${escapeHtml(prof.tafNextDate || '')}" /></div>
            <div class="field"><label for="sfSeaDays">⚓ Dias de Mar</label><input id="sfSeaDays" type="text" value="${escapeHtml(prof.seaDays || '')}" placeholder="Ex.: 420 / 730" oninput="atualizarCardsCalculadosFicha()" /></div>
            <div class="field"><label for="sfReqCourses">📚 Cursos p/ Promoção</label><input id="sfReqCourses" type="text" value="${escapeHtml(prof.requiredCourses || '')}" /></div>
          </div>
          <div class="field"><label for="sfCareerObs">Observações de Carreira</label><input id="sfCareerObs" type="text" value="${escapeHtml(prof.careerObs || '')}" /></div>
          <div style="border-top:1px solid var(--border);padding-top:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
              <strong style="font-size:0.78rem;">📊 Histórico de Promoções / Graduações</strong>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button type="button" class="btn btn-xs btn-success" onclick="adicionarLinhaHistCarreira()">➕ Adicionar Graduação</button>
                <button type="button" class="btn btn-xs btn-info" onclick="abrirImportadorFichaSecao('${p.id}')">📥 Importar Planilha .XLSX</button>
              </div>
            </div>
            <div style="border:1px solid var(--border);border-radius:7px;overflow:auto;">
              <table class="data-table">
                <thead><tr><th>Posto/Grad</th><th>Data Promoção</th><th>Anos</th><th>Próx. Prev.</th><th>Cursos</th><th>Obs.</th><th></th></tr></thead>
                <tbody>${histRows}</tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- PANE 3: FÉRIAS POR ETAPAS, LICENÇAS & AFASTAMENTOS (C/ ANEXO + RESUMO RÁPIDO) -->
        <div class="sec122-ficha-pane ${secFichaActiveTab === 'afastamentos' ? 'active' : ''}">
          <div style="background:rgba(56,189,248,0.10);border:1px solid rgba(56,189,248,0.4);border-radius:8px;padding:8px 11px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="font-size:0.78rem;"><strong>📋 Resumo Rápido da Situação:</strong> ${escapeHtml(resumoSituacaoTxt)}</div>
            <button type="button" class="btn btn-xs btn-info" onclick="copiarTexto('${escapeHtml(resumoSituacaoTxt)}','📋 Resumo copiado!')">📋 Copiar</button>
          </div>
          <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:9px 11px;display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:0.79rem;color:var(--accent);">🏖️ Plano Anual de Férias por Etapas (alerta 7 dias antes + SITREP automático)</strong>
              <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
                <input id="sfNewFeriasYear" class="inline-input mono" style="width:74px;" type="number" value="${new Date().getFullYear()}" />
                <select id="sfNewFeriasMode" class="inline-input" style="width:215px;" onchange="const dw=document.getElementById('sfNewFeriasDaysLivreWrap');if(dw)dw.style.display=this.value==='livre'?'inline-flex':'none';">
                  ${Object.entries(SEC122_FERIAS_MODOS).map(([k, v]) => `<option value="${k}" ${k === '10+10+10' ? 'selected' : ''}>${escapeHtml(v.label)}</option>`).join('')}
                </select>
                <span id="sfNewFeriasDaysLivreWrap" style="display:none;align-items:center;gap:4px;"><input id="sfNewFeriasDaysLivre" class="inline-input mono" type="number" min="1" max="30" value="15" style="width:62px;" title="Dias iniciais da 1ª etapa" /><span style="font-size:0.72rem;color:var(--text-muted);">d</span></span>
                <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="adicionarPlanoFeriasFicha()">➕ Criar Plano de Férias</button>
              </div>
            </div>
            ${plansHtml}
          </div>
          <div style="display:grid;grid-template-columns:230px 1fr;gap:8px;">
            <div class="field"><label for="sfSecSituation">Situação Padrão na Seção</label><select id="sfSecSituation">${Object.entries(SEC122_SITUACAO_META).map(([k, v]) => `<option value="${k}" ${prof.secSituation === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
            <div class="field"><label for="sfVacNotes">Observações Gerais de Férias / Saldo</label><input id="sfVacNotes" type="text" value="${escapeHtml(prof.vacationNotes || '')}" placeholder="Ex.: Período aquisitivo 2025/2026..." /></div>
          </div>
          <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
            <strong style="font-size:0.76rem;display:block;margin-bottom:6px;">➕ Lançar Licença, Dispensa, Destaque ou Outro Afastamento (com opção de anexar documento)</strong>
            <div style="display:grid;grid-template-columns:1.2fr 132px 132px 1.4fr auto;gap:6px;align-items:end;">
              <div class="field"><label>Tipo</label><select id="sfNewAbsType">${SEC122_AFASTAMENTO_TIPOS.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}</select></div>
              <div class="field"><label>Início *</label><input id="sfNewAbsStart" type="date" /></div>
              <div class="field"><label>Término / Retorno *</label><input id="sfNewAbsEnd" type="date" /></div>
              <div class="field"><label>Portaria / Local / Obs.</label><input id="sfNewAbsNotes" type="text" placeholder="Ex.: DST CIASA, atestado, OS..." /></div>
              <button type="button" class="btn btn-xs btn-success" style="font-weight:800;height:32px;" onclick="adicionarAfastamentoFichaSecao()">➕ Lançar</button>
            </div>
          </div>
          <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
            <table class="data-table">
              <thead><tr><th>Tipo</th><th>Período</th><th>Dias</th><th>Portaria / Obs.</th><th>Documento</th><th></th></tr></thead>
              <tbody>${absRows}</tbody>
            </table>
          </div>
        </div>

        <!-- PANE 4: CURSOS & QUALIFICAÇÕES -->
        <div class="sec122-ficha-pane ${secFichaActiveTab === 'cursos' ? 'active' : ''}">
          <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
            <strong style="font-size:0.76rem;display:block;margin-bottom:6px;">➕ Adicionar Curso / Qualificação Realizada</strong>
            <div style="display:grid;grid-template-columns:1.5fr 1.1fr 1fr 78px 72px auto;gap:6px;align-items:end;">
              <div class="field"><label>Nome do Curso / Sigla *</label><input id="sfNewCourseName" type="text" placeholder="Ex.: C-ESP-HN, Meteorologia Sinótica..." /></div>
              <div class="field"><label>Categoria</label><select id="sfNewCourseCat">${SEC122_CURSO_CATS.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</select></div>
              <div class="field"><label>OM / Instituição</label><input id="sfNewCourseInst" type="text" placeholder="CHM, CIAA, UFRJ..." /></div>
              <div class="field"><label>Ano</label><input id="sfNewCourseYear" class="mono" type="text" placeholder="2025" /></div>
              <div class="field"><label>CH (h)</label><input id="sfNewCourseHours" class="mono" type="text" placeholder="40" /></div>
              <button type="button" class="btn btn-xs btn-success" style="font-weight:800;height:32px;" onclick="adicionarCursoFichaSecao()">➕ Incluir</button>
            </div>
          </div>
          <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
            <table class="data-table">
              <thead><tr><th>Curso / Qualificação</th><th>Categoria</th><th>OM / Instituição</th><th>Ano / CH</th><th>Cert.</th><th></th></tr></thead>
              <tbody>${courseRows}</tbody>
            </table>
          </div>
        </div>

        <!-- PANE 5: DOCUMENTOS & ANEXOS CRIPTOGRAFADOS -->
        <div class="sec122-ficha-pane ${secFichaActiveTab === 'anexos' ? 'active' : ''}">
          <div style="flex-shrink:0;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:9px 11px;">
            <strong style="font-size:0.78rem;display:block;margin-bottom:6px;">📎 Anexar Documento à Ficha (PDF / JPG / PNG até 5 MB — fotos comprimidas e cifradas)</strong>
            <div style="display:grid;grid-template-columns:1.2fr 1.6fr auto;gap:7px;align-items:end;">
              <div class="field"><label>Categoria do Documento</label><select id="sfNewDocCat">${SEC122_DOC_CATS.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</select></div>
              <div class="field"><label>Descrição / Observação (opc.)</label><input id="sfNewDocNote" type="text" placeholder="Ex.: Certificado C-ESP-HN, Ata IS 2026, Portaria Férias..." /></div>
              <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="abrirAnexoDocMilitar('${p.id}',document.getElementById('sfNewDocCat')?.value||'Outros',null)">📎 Selecionar Arquivo</button>
            </div>
          </div>
          <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
            <table class="data-table">
              <thead><tr><th>Categoria</th><th>Arquivo / Descrição</th><th>Tam. / Cifra</th><th>Data</th><th>Ações</th></tr></thead>
              <tbody>${docsRows}</tbody>
            </table>
          </div>
        </div>`;

      if (footEl) {
        footEl.innerHTML = `
          <button class="btn" onclick="fecharModal('secFichaBackdrop')">Fechar</button>
          <button class="btn btn-primary" style="font-weight:800;" onclick="salvarFichaSecaoCH122()">💾 Salvar Ficha da Seção CH-12.2</button>`;
      }
      if (typeof preencherSelectPostoProfV46 === 'function') {
        preencherSelectPostoProfV46('sfPostoV48', 'sfProfV48', p.rank || '');
      }
      if (secFichaActiveTab === 'carreira') atualizarCardsCalculadosFicha();
    }

    // --- CONSULTAS FILTRÁVEIS & EXPORTAÇÃO HTML / .XLSX REAL (PARA QUALQUER DEMANDA!) ---
    function obterColunasConsultaSecao() {
      const base = [
        { key: 'rank', label: 'Posto/Grad', def: true },
        { key: 'nomeGuerra', label: 'Nome de Guerra', def: true },
        { key: 'nomeCompleto', label: 'Nome Completo', def: false },
        { key: 'nip', label: 'NIP', def: true },
        { key: 'circle', label: 'Círculo', def: true },
        { key: 'sectionRole', label: 'Função Seção', def: false },
        { key: 'sitrepHoje', label: 'Situação Hoje', def: true },
        { key: 'phone', label: 'Telefone / WhatsApp', def: true },
        { key: 'emailZimbra', label: 'E-mail Zimbra', def: true },
        { key: 'emailPessoal', label: 'E-mail Pessoal', def: false },
        { key: 'birthDate', label: 'Aniversário', def: true },
        { key: 'embarkDate', label: 'Data Embarque', def: false },
        { key: 'address', label: 'Endereço Completo', def: false },
        { key: 'emergency', label: 'Contato Emergência', def: false },
        { key: 'bloodType', label: 'Tipo Sanguíneo', def: false },
        { key: 'cnh', label: 'CNH / Validade', def: false },
        { key: 'isStatus', label: 'Inspeção de Saúde (IS)', def: true },
        { key: 'promoStatus', label: 'Próxima Promoção', def: false },
        { key: 'ferias', label: 'Plano de Férias', def: false },
        { key: 'courses', label: 'Cursos', def: true },
        { key: 'favoriteTeam', label: 'Time', def: false },
        { key: 'instagram', label: 'Instagram', def: false }
      ];
      obterCamposPersonalizadosFicha().forEach(cf => {
        base.push({ key: 'cf_' + cf.id, label: cf.label, def: false });
      });
      return base;
    }

    function extrairValorColunaConsulta(p, colKey) {
      const pr = garantirPerfilSecaoMilitar(p);
      if (colKey === 'rank') return p.rank || '';
      if (colKey === 'nomeGuerra') return p.nomeGuerra || '';
      if (colKey === 'nomeCompleto') return p.nomeCompleto || '';
      if (colKey === 'nip') return p.nip || '';
      if (colKey === 'circle') return p.circle || '';
      if (colKey === 'sectionRole') return p.sectionRole || '';
      if (colKey === 'sitrepHoje') return (typeof obterSituacaoSitrepHojeMilitar === 'function') ? obterSituacaoSitrepHojeMilitar(p).label : (pr.secSituation || 'PRONTO');
      if (colKey === 'phone') return pr.phone || '';
      if (colKey === 'emailZimbra') return pr.emailZimbra || '';
      if (colKey === 'emailPessoal') return pr.emailPessoal || '';
      if (colKey === 'birthDate') return formatarDataBRCurta(pr.birthDate);
      if (colKey === 'embarkDate') return formatarDataBRCurta(pr.embarkDate);
      if (colKey === 'address') return montarEnderecoCompletoObj(pr);
      if (colKey === 'emergency') return [pr.emergencyName, pr.emergencyRelation, pr.emergencyPhone].filter(Boolean).join(' • ');
      if (colKey === 'bloodType') return pr.bloodType || '';
      if (colKey === 'cnh') return pr.cnhCategory ? `Cat. ${pr.cnhCategory}${pr.cnhExpiry ? ` (val. ${formatarDataBRCurta(pr.cnhExpiry)})` : ''}` : (pr.cnhHas || '—');
      if (colKey === 'isStatus') { const s = calcularStatusIsMilitar(pr); return `${s.shortLabel}${s.expiryDate ? ` (${formatarDataBRCurta(s.expiryDate)})` : ''}`; }
      if (colKey === 'promoStatus') { const s = calcularStatusPromocaoMilitar(pr); return `${s.shortLabel}${s.nextDate ? ` (${formatarDataBRCurta(s.nextDate)})` : ''}`; }
      if (colKey === 'ferias') return (pr.vacationPlans || []).map(v => `${v.year} (${v.mode}): ${(v.stages || []).filter(s => s.startDate).map(s => `${formatarDataBRCurta(s.startDate)}-${formatarDataBRCurta(s.endDate)}`).join(', ')}`).join(' | ') || pr.vacationNotes || '';
      if (colKey === 'courses') return (pr.courses || []).map(c => `${c.name}${c.year ? ` (${c.year})` : ''}`).join('; ');
      if (colKey === 'favoriteTeam') return pr.favoriteTeam || '';
      if (colKey === 'instagram') return pr.instagram || '';
      if (colKey.startsWith('cf_')) return pr.customValues?.[colKey.slice(3)] || '';
      return '';
    }

    function coletarResultadoConsultaSecao() {
      const fCirc = document.getElementById('secQCircle')?.value || 'ALL';
      const fIs = document.getElementById('secQIs')?.value || 'ALL';
      const fBdayM = document.getElementById('secQBdayMonth')?.value || 'ALL';
      const fCnh = document.getElementById('secQCnh')?.value || 'ALL';
      const fText = normTxtSemAcento(document.getElementById('secQText')?.value || '').toLowerCase();
      const allCols = obterColunasConsultaSecao();
      const checkedKeys = Array.from(document.querySelectorAll('.sec-q-col-chk:checked')).map(el => el.value);
      const cols = checkedKeys.length ? allCols.filter(c => checkedKeys.includes(c.key)) : allCols.filter(c => c.def);

      const people = obterPessoasOrdenadasAdest().filter(p => {
        if (!p.isSectionMember) return false;
        if (militarEstaBloqueadoOficial(p)) return false;
        const pr = garantirPerfilSecaoMilitar(p);
        if (fCirc !== 'ALL' && p.circle !== fCirc) return false;
        if (fIs !== 'ALL') {
          const isSt = calcularStatusIsMilitar(pr);
          if (fIs === 'ALERTA' && !(isSt.status === 'VENCIDA' || isSt.status === 'RENOVAR_AGORA')) return false;
          if (fIs === 'OK' && isSt.status !== 'OK') return false;
        }
        if (fBdayM !== 'ALL') {
          const bm = String(pr.birthDate || '').slice(5, 7);
          if (bm !== fBdayM) return false;
        }
        if (fCnh === 'SIM' && pr.cnhHas !== 'Sim' && !pr.cnhCategory) return false;
        if (fText) {
          const hay = normTxtSemAcento([
            p.rank, p.nomeGuerra, p.nomeCompleto, p.nip, p.sectionRole,
            pr.phone, pr.emailZimbra, pr.bloodType, pr.cnhCategory, pr.favoriteTeam,
            pr.addrNeighborhood, pr.addrCity, (pr.courses || []).map(c => c.name).join(' '),
            Object.values(pr.customValues || {}).join(' ')
          ].join(' ')).toLowerCase();
          if (!hay.includes(fText)) return false;
        }
        return true;
      });
      return { people, cols };
    }

    function renderizarPainelConsultasSecao() {
      const box = document.getElementById('sec122PanelConsultas');
      if (!box) return;
      const allCols = obterColunasConsultaSecao();
      if (!document.getElementById('secQCircle')) {
        box.innerHTML = `
          <div class="gov-card" style="display:flex;flex-direction:column;gap:9px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="color:var(--accent);font-size:0.86rem;">📊 Consultas Dinâmicas &amp; Planilhas Instantâneas (HTML e .XLSX)</strong>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="exportarConsultaSecaoHTML(false)">🌐 Gerar Planilha HTML</button>
                <button type="button" class="btn btn-xs btn-info" onclick="exportarConsultaSecaoHTML(true)">🖨️ Imprimir A4</button>
                <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="exportarConsultaSecaoXlsx()">📊 Baixar Planilha .XLSX</button>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:130px 150px 140px 125px 1fr;gap:7px;">
              <select id="secQCircle" class="inline-input" onchange="atualizarTabelaConsultaSecao()"><option value="ALL">Todos círculos</option><option value="Oficial">Só Oficiais</option><option value="Praça">Só Praças</option></select>
              <select id="secQIs" class="inline-input" onchange="atualizarTabelaConsultaSecao()"><option value="ALL">Qualquer IS</option><option value="ALERTA">🚨 IS a renovar / vencida</option><option value="OK">🟢 IS em dia</option></select>
              <select id="secQBdayMonth" class="inline-input" onchange="atualizarTabelaConsultaSecao()"><option value="ALL">Aniv.: Todos meses</option>${['01','02','03','04','05','06','07','08','09','10','11','12'].map(m => `<option value="${m}">Mês ${m}</option>`).join('')}</select>
              <select id="secQCnh" class="inline-input" onchange="atualizarTabelaConsultaSecao()"><option value="ALL">CNH: Todos</option><option value="SIM">🪪 Só com CNH</option></select>
              <input id="secQText" class="inline-input" placeholder="🔍 Filtrar por curso, bairro, sangue, time, campo personalizado..." oninput="atualizarTabelaConsultaSecao()" />
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:0.73rem;background:var(--bg-subtle);border:1px solid var(--border);border-radius:7px;padding:7px 9px;">
              <strong style="color:var(--text-muted);">Colunas na planilha:</strong>
              ${allCols.map(c => `<label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" class="sec-q-col-chk" value="${escapeHtml(c.key)}" ${c.def ? 'checked' : ''} onchange="atualizarTabelaConsultaSecao()" />${escapeHtml(c.label)}</label>`).join('')}
            </div>
          </div>
          <div id="secQResultWrap" style="margin-top:8px;"></div>`;
      }
      atualizarTabelaConsultaSecao();
    }

    function atualizarTabelaConsultaSecao() {
      const wrap = document.getElementById('secQResultWrap');
      if (!wrap) return;
      const { people, cols } = coletarResultadoConsultaSecao();
      const lockedOffCount = (adestData.people || []).filter(p => militarEstaBloqueadoOficial(p)).length;
      const lockNotice = lockedOffCount ? `<div style="font-size:0.74rem;color:#fbbf24;margin-bottom:6px;">🔒 ${lockedOffCount} Oficial(is) omitido(s) desta consulta porque a <b>Senha dos Oficiais</b> está bloqueada. <button type="button" class="btn btn-xs btn-warn" onclick="exigirDesbloqueioOficiais(()=>atualizarTabelaConsultaSecao())">🔓 Desbloquear Oficiais</button></div>` : '';
      const rows = people.length ? people.map(p => `<tr>${cols.map(c => `<td>${escapeHtml(extrairValorColunaConsulta(p, c.key))}</td>`).join('')}</tr>`).join('')
        : `<tr><td colspan="${cols.length}" style="text-align:center;color:var(--text-muted);padding:18px;">Nenhum militar encontrado com este filtro.</td></tr>`;
      wrap.innerHTML = `${lockNotice}<div style="font-size:0.74rem;color:var(--text-muted);margin-bottom:5px;">Exibindo <b>${people.length} militar(es)</b> com <b>${cols.length} coluna(s)</b>.</div>
        <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;"><table class="data-table"><thead><tr>${cols.map(c => `<th>${escapeHtml(c.label)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
    }

    function alterarFotoDiretoFichaSecao(personId, inputEl) {
      const f = inputEl?.files?.[0];
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!f || !p) return;
      abrirEditorCropFoto(f, async dataUrl => {
        p.photoDataUrl = dataUrl;
        p.updatedAt = new Date().toISOString();
        await salvarAdestNuvem();
        renderizarModalFichaSecao();
        renderizarPainelAdestSecao();
        mostrarToast('📷 Foto enquadrada e salva na ficha!');
      });
      setTimeout(() => { try { if (inputEl) inputEl.value = ''; } catch (e) {} }, 250);
    }

    function exportarConsultaSecaoHTML(printNow = false) {
      const { people, cols } = coletarResultadoConsultaSecao();
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;" />` : '';
      const tableHtml = `<div style="font-family:Arial,sans-serif;color:#0f172a;font-size:11px;">
        <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:10px;">
          ${crest}
          <div>
            <div style="font-weight:800;font-size:13px;">MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA</div>
            <div style="font-weight:900;font-size:14px;color:#0369a1;">CH12.2 SEÇÃO DE SERVIÇO</div>
            <div style="color:#475569;font-size:11px;">Consulta de Informações da Seção • Gerado em ${new Date().toLocaleString('pt-BR')} • ${people.length} militar(es)</div>
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;" border="1" cellpadding="5">
          <thead><tr style="background:#1b365d;color:#ffffff;">${cols.map(c => `<th style="text-align:left;">${escapeHtml(c.label)}</th>`).join('')}</tr></thead>
          <tbody>${people.map(p => `<tr>${cols.map(c => `<td>${escapeHtml(extrairValorColunaConsulta(p, c.key))}</td>`).join('')}</tr>`).join('')}</tbody>
        </table></div>`;
      if (printNow) {
        document.getElementById('printArea').innerHTML = tableHtml;
        window.print();
      } else {
        baixarArquivo(`Consulta_CH122_${formatDateISO(new Date())}.html`, `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>CH12.2 SEÇÃO DE SERVIÇO — Consulta</title></head><body style="padding:20px;">${tableHtml}</body></html>`, 'text/html;charset=utf-8');
        mostrarToast('🌐 Planilha HTML com cabeçalho CH12.2 SEÇÃO DE SERVIÇO baixada!');
      }
    }

    function exportarConsultaSecaoXlsx() {
      const { people, cols } = coletarResultadoConsultaSecao();
      const rows = [
        ['MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA'],
        ['CH12.2 SEÇÃO DE SERVIÇO'],
        [`CONSULTA DE INFORMAÇÕES DA SEÇÃO — Emitido em ${new Date().toLocaleString('pt-BR')} (${people.length} militar(es))`],
        [],
        cols.map(c => c.label),
        ...people.map(p => cols.map(c => extrairValorColunaConsulta(p, c.key)))
      ];
      baixarPlanilhaXlsxNativo(`Consulta_Efetivo_CH122_${formatDateISO(new Date())}.xlsx`, [{ name: 'CH12.2 Secao', rows }]);
      mostrarToast('📊 Planilha .XLSX com cabeçalho CH12.2 SEÇÃO DE SERVIÇO baixada!');
    }

    // =========================================================================
    // MÓDULO 29: LINK GERAL (?cadastro=1) + QR CODE + FILA CRIPTOGRAFADA E2E +
    // PAINEL DE SEGURANÇA & FICHA MOBILE INDIVIDUAL ATUALIZADA
    // =========================================================================
    const SEC_PORTAL_ROOM_ID = 'smm-chm-portal-publico';
    const SEC_INBOX_PREFIX = 'smm-inbox-';
    window.sec122InboxCache = [];
    let portalPubConfig = null;
    let portalPubState = { unlocked: false, mode: '', photoDataUrl: '', courses: [], absences: [], vacPlans: [], pendingDocs: [], customValues: {} };

    function obterUrlPortalGeralSecao() {
      return `${obterBaseUrlSistemaSMM()}cadastro/`;
    }
    window.obterUrlPortalGeralSecao = obterUrlPortalGeralSecao;

    function obterUrlSitrepFixoSecao() {
      return `${obterBaseUrlSistemaSMM()}sitrep/`;
    }
    window.obterUrlSitrepFixoSecao = obterUrlSitrepFixoSecao;

    async function publicarConfigPortalPublicoNuvem() {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return false;
      const cfg = garantirSecurityCfg();
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      const hojeIso = dateParaIsoLocal(new Date());
      const horizonDates = [];
      for (let i = 0; i < 7; i++) {
        horizonDates.push(typeof somarDiasIso === 'function' ? somarDiasIso(hojeIso, i) : hojeIso);
      }
      const sitrepRoster = secPeople.map(p => {
        const autoAway = (!militarEstaBloqueadoOficial(p) && typeof obterAusenciaProgramadaMilitarData === 'function')
          ? obterAusenciaProgramadaMilitarData(p, hojeIso)
          : null;
        const autoByDate = {};
        if (!militarEstaBloqueadoOficial(p) && typeof obterSituacaoSitrepMilitarData === 'function') {
          horizonDates.forEach(dIso => {
            const sitD = obterSituacaoSitrepMilitarData(p, dIso);
            if (sitD && sitD.auto && !sitD.unconfirmed && sitD.source !== 'padrao_0930') {
              autoByDate[dIso] = {
                status: sitD.status || '',
                label: sitD.label || sitD.status || '',
                endDate: sitD.endDate || '',
                returnDate: sitD.returnDate || '',
                source: sitD.source || 'auto'
              };
            }
          });
        }
        return {
          id: p.id,
          rank: p.rank || '',
          nomeGuerra: p.nomeGuerra || '',
          circle: p.circle || 'Praça',
          autoAway: autoAway ? { label: autoAway.label, endDate: autoAway.endDate || '' } : null,
          autoByDate
        };
      });
      const pubObj = {
        portalCodeHash: cfg.portalCodeHash || '',
        hasCode: Boolean(cfg.portalCodeHash),
        rsaPublicKeyJwk: cfg.dataKeyEnabled ? (cfg.rsaPublicKeyJwk || null) : null,
        customFields: obterCamposPersonalizadosFicha(),
        templates: (adestData.templates || DEFAULT_ADEST_TEMPLATES).map(t => ({
          id: t.id, roleName: t.roleName, displayTitle: t.displayTitle || t.roleName, circle: t.circle, oiRef: t.oiRef, items: t.items || []
        })),
        sitrepRoster,
        sitrepHeader: adestData.sitrepConfig?.headerText || '*Bom dia, SITREP do 122.*',
        updatedAt: new Date().toISOString()
      };
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
          body: JSON.stringify({
            room_id: SEC_PORTAL_ROOM_ID,
            state_json: pubObj,
            cnpa_json: {},
            history_json: {},
            updated_by: 'sec122_portal_cfg',
            updated_at: pubObj.updatedAt
          })
        });
        return r.ok;
      } catch (e) { return false; }
    }

    let smmBrasaoImgPromise = null;
    function smmCarregarImagemBrasaoCached() {
      if (typeof Image === 'undefined') return Promise.resolve(null);
      if (smmBrasaoImgPromise) return smmBrasaoImgPromise;
      const src = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? BRASAO_CH122_DATA_URL
        : 'assets/icons/icon-192.png';
      smmBrasaoImgPromise = new Promise(resolve => {
        try {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = src;
        } catch (e) { resolve(null); }
      });
      return smmBrasaoImgPromise;
    }

    async function garantirBibliotecaQrCodeSMM() {
      if (typeof window !== 'undefined' && window.qrcode) return window.qrcode;
      const urls = [
        'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js',
        'https://unpkg.com/qrcode-generator@1.4.4/qrcode.js'
      ];
      for (const u of urls) {
        try {
          if (typeof carregarScriptDinamico === 'function') {
            await carregarScriptDinamico(u);
            if (typeof window !== 'undefined' && window.qrcode) return window.qrcode;
          }
        } catch (e) {}
      }
      return (typeof window !== 'undefined' && window.qrcode) ? window.qrcode : null;
    }

    function _corModuloQrFinderSMM(r, c, count, accentColor) {
      const isFinderEye = (r < 7 && c < 7) || (r < 7 && c >= count - 7) || (r >= count - 7 && c < 7);
      const isFinderCenter = (r >= 2 && r <= 4 && c >= 2 && c <= 4) ||
        (r >= 2 && r <= 4 && c >= count - 5 && c <= count - 3) ||
        (r >= count - 5 && r <= count - 3 && c >= 2 && c <= 4);
      return isFinderCenter ? accentColor : (isFinderEye ? '#0B1F3A' : '#0F172A');
    }

    async function gerarQrCodeSvgMarkup(text, opts = {}) {
      const sizePx = Math.max(140, Math.min(640, Number(opts.sizePx) || 220));
      const withBrasao = opts.withBrasao !== false;
      const accentColor = opts.accentColor || '#0369A1';
      try {
        const qrcodeFn = await garantirBibliotecaQrCodeSMM();
        if (qrcodeFn) {
          const qr = qrcodeFn(0, 'H');
          qr.addData(String(text || ''));
          qr.make();
          const count = qr.getModuleCount();
          const quiet = 3;
          const total = count + quiet * 2;
          const mid = (count - 1) / 2;
          const clearModRadius = withBrasao ? count * 0.125 : 0;
          const rects = [];
          for (let r = 0; r < count; r++) {
            for (let c = 0; c < count; c++) {
              if (!qr.isDark(r, c)) continue;
              if (clearModRadius > 0 && Math.hypot(c - mid, r - mid) < clearModRadius) continue;
              const fill = _corModuloQrFinderSMM(r, c, count, accentColor);
              rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="${fill}"/>`);
            }
          }
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges" style="display:block;width:${sizePx}px;height:${sizePx}px;background:#FFFFFF;"><rect width="100%" height="100%" fill="#FFFFFF"/>${rects.join('')}</svg>`;
          const crestSrc = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
            ? BRASAO_CH122_DATA_URL
            : 'assets/icons/icon-192.png';
          const badgeSize = Math.round(sizePx * 0.22);
          const crestOverlay = withBrasao
            ? `<img src="${crestSrc}" alt="Brasão CH-12.2" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:${badgeSize}px;height:${badgeSize}px;border-radius:50%;background:#FFFFFF;padding:2px;border:2px solid #D4AF37;object-fit:cover;box-sizing:border-box;" />`
            : '';
          return `<div style="position:relative;display:inline-block;width:${sizePx}px;height:${sizePx}px;border:2px solid #cbd5e1;border-radius:10px;padding:6px;background:#FFFFFF;box-sizing:content-box;">${svg}${crestOverlay}</div>`;
        }
      } catch (e) {}
      const fallbackUrl = await gerarQrCodeDataUrl(text, { size: sizePx * 2, withBrasao, accentColor });
      return `<img src="${escapeHtml(fallbackUrl)}" alt="QR Code" style="width:${sizePx}px;height:${sizePx}px;border:2px solid #cbd5e1;border-radius:10px;padding:6px;background:#FFFFFF;" />`;
    }
    if (typeof window !== 'undefined') window.gerarQrCodeSvgMarkup = gerarQrCodeSvgMarkup;

    async function gerarQrCodeDataUrl(text, opts = {}) {
      const size = Math.max(220, Math.min(960, Number(opts.size) || 440));
      const withBrasao = opts.withBrasao !== false;
      const accentColor = opts.accentColor || '#0369A1';
      try {
        const qrcodeFn = await garantirBibliotecaQrCodeSMM();
        if (qrcodeFn) {
          const qr = qrcodeFn(0, 'H'); // Nível H (30% tolerância) garante leitura com Brasão no centro
          qr.addData(String(text || ''));
          qr.make();
          if (typeof document === 'undefined') return qr.createDataURL(6, 12);
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext && canvas.getContext('2d');
          if (!ctx) return qr.createDataURL(6, 12);
          canvas.width = size;
          canvas.height = size;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, size, size);
          const count = qr.getModuleCount();
          const quiet = 3;
          const cell = size / (count + quiet * 2);
          const cx = size / 2;
          const cy = size / 2;
          const clearRadius = withBrasao ? size * 0.118 : 0;
          for (let r = 0; r < count; r++) {
            for (let c = 0; c < count; c++) {
              if (!qr.isDark(r, c)) continue;
              const x = (c + quiet) * cell;
              const y = (r + quiet) * cell;
              if (clearRadius > 0) {
                const dist = Math.hypot((x + cell / 2) - cx, (y + cell / 2) - cy);
                if (dist < clearRadius) continue;
              }
              ctx.fillStyle = _corModuloQrFinderSMM(r, c, count, accentColor);
              ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(cell), Math.ceil(cell));
            }
          }
          if (withBrasao) {
            const crestImg = await smmCarregarImagemBrasaoCached();
            const badgeR = size * 0.112;
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.lineWidth = Math.max(2, size * 0.008);
            ctx.strokeStyle = '#D4AF37';
            ctx.stroke();
            if (crestImg) {
              const imgR = badgeR * 0.88;
              ctx.beginPath();
              ctx.arc(cx, cy, imgR, 0, Math.PI * 2);
              ctx.clip();
              ctx.drawImage(crestImg, cx - imgR, cy - imgR, imgR * 2, imgR * 2);
            }
            ctx.restore();
          }
          return canvas.toDataURL('image/png');
        }
      } catch (e) {}
      return `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=12&ecc=H&data=${encodeURIComponent(String(text || ''))}`;
    }

    const SMM_QR_POSTER_STORAGE_KEY = 'smm_qr_poster_cfg_v1';
    function obterCatalogoLinksOficiaisSMM() {
      const base = obterBaseUrlSistemaSMM();
      return [
        {
          id: 'sistema',
          nomeCurto: 'Sistema Principal',
          titulo: 'Sistema de Gestão Operacional — SMM',
          badge: 'SISTEMA COMPLETO',
          accent: '#0284C7',
          ogImg: `${base}assets/og/og-sistema.png`,
          url: obterUrlSistemaPrincipal(),
          shortPath: '/',
          paraQueServe: 'Acesso completo à Área Comum (Checklist, Passagem, Meteo, Avisos, Bandeiras) e Área Exclusiva da Seção CH-12.2.'
        },
        {
          id: 'sitrep',
          nomeCurto: 'SITREP Diário (09:30)',
          titulo: 'SITREP Diário da Seção CH-12.2',
          badge: 'DIÁRIO ATÉ 09:30',
          accent: '#059669',
          ogImg: `${base}assets/og/og-sitrep.png`,
          url: obterUrlSitrepFixoSecao(),
          shortPath: '/sitrep/',
          paraQueServe: 'Link fixo do grupo para o militar marcar presença, serviço, férias, licença ou afastamento antes das 09:30.'
        },
        {
          id: 'cadastro',
          nomeCurto: 'Portal Cadastro & Capacitação',
          titulo: 'Portal Geral — Ficha 12.2 & Capacitação',
          badge: 'LINK ÚNICO c/ CÓDIGO',
          accent: '#0891B2',
          ogImg: `${base}assets/og/og-cadastro.png`,
          url: obterUrlPortalGeralSecao(),
          shortPath: '/cadastro/',
          paraQueServe: 'Link geral com código de 4 dígitos para preencher Ficha Individual 12.2 ou iniciar Papeleta de Capacitação (chega cifrado).'
        },
        {
          id: 'checklist',
          nomeCurto: 'Checklist Tela Cheia',
          titulo: 'Checklist Operacional do Serviço',
          badge: 'FOCO SEM ROLAGEM',
          accent: '#0D9488',
          ogImg: `${base}assets/og/og-checklist.png`,
          url: obterUrlChecklistTelaCheia(),
          shortPath: '/checklist/',
          paraQueServe: 'Abre direto o Checklist Montável em tela cheia (Parte Fixa, Meteoromarinha 00Z/12Z, PORT/SafetyNet, BPMEs e Avisos).'
        }
      ];
    }

    function carregarConfigCartazQrSecao() {
      const defaults = {
        model: 'mural3',
        title: 'SEÇÃO DE PREVISÃO CH-12.2 — ACESSO RÁPIDO POR QR CODE',
        subtitle: 'Aponte a câmera do celular para acessar o link identificado abaixo.',
        footer: 'Marinha do Brasil • Centro de Hidrografia da Marinha • Serviço Meteorológico Marinho',
        theme: 'institucional',
        withBrasao: true,
        showCode: true,
        personId: '',
        personKind: 'ficha'
      };
      try {
        const raw = localStorage.getItem(SMM_QR_POSTER_STORAGE_KEY);
        if (raw) return { ...defaults, ...JSON.parse(raw) };
      } catch (e) {}
      return defaults;
    }

    function salvarConfigCartazQrSecao(partial = {}) {
      const next = { ...carregarConfigCartazQrSecao(), ...partial };
      try { localStorage.setItem(SMM_QR_POSTER_STORAGE_KEY, JSON.stringify(next)); } catch (e) {}
      return next;
    }

    function copiarLinkNomeadoSMM(id) {
      const item = obterCatalogoLinksOficiaisSMM().find(x => x.id === id);
      if (!item) return;
      if (typeof copiarLinkMascaradoHtmlV53 === 'function') {
        copiarLinkMascaradoHtmlV53(
          item.url,
          item.titulo,
          `📋 Link identificado "${item.nomeCurto}" (mascarado p/ e-mail) copiado!`
        );
        return;
      }
      const txt = `⚓ *${item.titulo}*\n${item.paraQueServe}\n\n🔗 ${item.url}`;
      copiarTexto(txt, `📋 Link identificado "${item.nomeCurto}" copiado!`);
    }

    function enviarLinkCatalogoWhatsappSMM(id) {
      const item = obterCatalogoLinksOficiaisSMM().find(x => x.id === id);
      if (!item) return;
      if (id === 'cadastro') { enviarPortalGeralWhatsapp(); return; }
      const msg = `⚓ *${item.titulo}*\n\n${item.paraQueServe}\n\n🔗 ${item.url}`;
      abrirWhatsappUrl('', msg);
    }

    async function gerarCartaoQrPersonalizadoPngDataUrl(opts = {}) {
      const W = 760, H = 980;
      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d');
      const isEco = opts.theme === 'economico';
      const accent = opts.accent || '#0369A1';
      const qrDataUrl = await gerarQrCodeDataUrl(opts.url || obterUrlSistemaPrincipal(), {
        size: 520,
        withBrasao: opts.withBrasao !== false,
        accentColor: accent
      });

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = isEco ? '#0F172A' : '#0B1F3A';
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 14, W - 28, H - 28);

      // Cabeçalho
      ctx.fillStyle = isEco ? '#F1F5F9' : '#0B1F3A';
      ctx.fillRect(17, 17, W - 34, 172);
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(17, 185, W - 34, 6);

      const crest = await smmCarregarImagemBrasaoCached();
      if (crest) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(98, 102, 54, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(crest, 44, 48, 108, 108);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(98, 102, 56, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#D4AF37';
        ctx.stroke();
      }

      const txtX = crest ? 174 : 44;
      ctx.fillStyle = isEco ? '#0F172A' : '#7DD3FC';
      ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
      ctx.fillText('MARINHA DO BRASIL • CENTRO DE HIDROGRAFIA DA MARINHA', txtX, 74);
      ctx.fillStyle = isEco ? '#0369A1' : '#FFFFFF';
      ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
      ctx.fillText('SEÇÃO CH-12.2 (SMM)', txtX, 114);
      ctx.fillStyle = isEco ? '#334155' : '#CBD5E1';
      ctx.font = '600 17px "Segoe UI", Arial, sans-serif';
      ctx.fillText(String(opts.badge || 'ACESSO OFICIAL'), txtX, 150);

      // Título do QR
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'center';
      ctx.font = 'bold 31px "Segoe UI", Arial, sans-serif';
      ctx.fillText(String(opts.title || 'Acesso Rápido CH-12.2').slice(0, 42), W / 2, 244);

      if (opts.subtitle) {
        ctx.fillStyle = '#475569';
        ctx.font = '18px "Segoe UI", Arial, sans-serif';
        ctx.fillText(String(opts.subtitle).slice(0, 68), W / 2, 278);
      }

      // Moldura + QR
      const qrBox = 470, qrX = (W - qrBox) / 2, qrY = 304;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(qrX - 10, qrY - 10, qrBox + 20, qrBox + 20);
      const qrImg = await new Promise(res => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = qrDataUrl;
      });
      if (qrImg) ctx.drawImage(qrImg, qrX, qrY, qrBox, qrBox);

      let nextY = qrY + qrBox + 46;
      if (opts.code) {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(W / 2 - 190, nextY - 30, 380, 44);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 21px Consolas, monospace';
        ctx.fillText(`CÓDIGO DA SEÇÃO: ${opts.code}`, W / 2, nextY - 1);
        nextY += 46;
      }

      ctx.fillStyle = accent;
      ctx.font = 'bold 17px Consolas, monospace';
      ctx.fillText(String(opts.url || '').slice(0, 64), W / 2, Math.min(H - 64, nextY));

      ctx.fillStyle = '#64748B';
      ctx.font = '14px "Segoe UI", Arial, sans-serif';
      ctx.fillText(String(opts.footer || 'Aponte a câmera do celular para abrir direto no sistema').slice(0, 82), W / 2, H - 30);

      return canvas.toDataURL('image/png');
    }

    async function gerarUrlPapeletaMilitarPorPessoaId(personId) {
      const p = (adestData.people || []).find(x => x.id === personId);
      if (!p) return null;
      if (!Array.isArray(adestData.sheets)) adestData.sheets = [];
      let sh = adestData.sheets.find(s => s.personId === p.id && s.token);
      if (!sh) {
        const tpls = (typeof adestData !== 'undefined' && Array.isArray(adestData.templates) && adestData.templates.length)
          ? adestData.templates
          : (typeof DEFAULT_ADEST_TEMPLATES !== 'undefined' ? DEFAULT_ADEST_TEMPLATES : []);
        const tpl = tpls.find(t => t.circle === p.circle) || tpls[0];
        if (!tpl) return null;
        const token = typeof gerarTokenComNomeMilitar === 'function'
          ? gerarTokenComNomeMilitar(p.rank, p.nomeGuerra)
          : `${String(p.nomeGuerra || 'mil').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
        const nowIso = new Date().toISOString();
        sh = {
          id: 'sh_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          token,
          personId: p.id,
          rank: p.rank || '',
          nomeGuerra: p.nomeGuerra || '',
          templateId: tpl.id,
          roleName: tpl.roleName || 'Capacitação SMM',
          oiRef: tpl.oiRef || adestData?.osConfig?.oiRef || 'OI 40-03D',
          photoDataUrl: p.photoDataUrl || '',
          traineeSelfData: { fullName: p.fullName || '', nip: p.nip || '', originSector: p.originSector || '', phone: p.sectionProfile?.phone || '' },
          status: 'PREENCHENDO',
          supervisorNote: '',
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
        adestData.sheets.unshift(sh);
        await salvarAdestNuvem();
      }
      if (typeof publicarEspelhoPapeletaNuvem === 'function') {
        await publicarEspelhoPapeletaNuvem(sh).catch(() => false);
      }
      return typeof obterUrlPublicaPapeleta === 'function'
        ? obterUrlPublicaPapeleta(sh.token)
        : `${obterBaseUrlSistemaSMM()}capacitacao/?adestramento=${encodeURIComponent(sh.token)}`;
    }

    async function resolverAlvosPersonalizadosCartazQr(cfg) {
      const cat = obterCatalogoLinksOficiaisSMM();
      const secCfg = garantirSecurityCfg();
      if (cfg.model === 'mural3') {
        return ['sistema', 'sitrep', 'cadastro'].map(id => cat.find(x => x.id === id)).filter(Boolean);
      }
      if (cfg.model === 'militar') {
        const p = (adestData.people || []).find(x => x.id === cfg.personId) || obterPessoasOrdenadasAdest().find(x => x.isSectionMember);
        if (p) {
          if (cfg.personKind === 'capacitacao' && typeof gerarUrlPapeletaMilitarPorPessoaId === 'function') {
            const urlCap = await gerarUrlPapeletaMilitarPorPessoaId(p.id);
            if (urlCap) {
              return [{
                id: 'capacitacao',
                badge: 'CAPACITAÇÃO • OI 40-03D',
                accent: '#D97706',
                titulo: `Capacitação SMM — ${p.rank} ${p.nomeGuerra}`,
                paraQueServe: 'Link exclusivo da Papeleta de Capacitação para o Serviço.',
                url: urlCap
              }];
            }
          }
          const resF = await garantirLinkFichaSecao(p.id);
          if (resF?.url) {
            return [{
              id: 'ficha',
              badge: 'FICHA INDIVIDUAL • CH-12.2',
              accent: '#2563EB',
              titulo: `Ficha Individual — ${p.rank} ${p.nomeGuerra}`,
              paraQueServe: 'Link exclusivo para preenchimento e atualização da Ficha CH-12.2.',
              url: resF.url
            }];
          }
        }
      }
      const one = cat.find(x => x.id === cfg.model) || cat.find(x => x.id === 'cadastro') || cat[0];
      return [{
        ...one,
        titulo: cfg.title || one.titulo,
        paraQueServe: cfg.subtitle || one.paraQueServe,
        code: (one.id === 'cadastro' && cfg.showCode && secCfg.portalCodeHint) ? secCfg.portalCodeHint : ''
      }];
    }

    async function baixarQrPersonalizadoPng(modelId = 'cadastro', fromPoster = false) {
      const cfg = fromPoster ? carregarConfigCartazQrSecao() : { ...carregarConfigCartazQrSecao(), model: modelId };
      const secCfg = garantirSecurityCfg();
      const targets = await resolverAlvosPersonalizadosCartazQr(cfg);
      const t = targets[0];
      if (!t) return;
      const dataUrl = await gerarCartaoQrPersonalizadoPngDataUrl({
        badge: t.badge,
        accent: t.accent,
        title: fromPoster ? (cfg.title || t.titulo) : t.titulo,
        subtitle: fromPoster ? (cfg.subtitle || t.paraQueServe) : '',
        footer: cfg.footer,
        url: t.url,
        code: ((t.id === 'cadastro' || cfg.showCode) && secCfg.portalCodeHint && t.id === 'cadastro') ? secCfg.portalCodeHint : '',
        theme: cfg.theme,
        withBrasao: cfg.withBrasao !== false
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `QR_CH122_${String(t.id || 'sistema').toUpperCase()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      mostrarToast(`🖼️ Imagem QR Code personalizada (${t.badge}) baixada em .PNG!`);
    }

    async function imprimirCartazQrPersonalizadoA4(modelOverride = '') {
      const pa = document.getElementById('printArea');
      if (!pa) return;
      const cfg = modelOverride ? { ...carregarConfigCartazQrSecao(), model: modelOverride } : carregarConfigCartazQrSecao();
      const secCfg = garantirSecurityCfg();
      const targets = await resolverAlvosPersonalizadosCartazQr(cfg);
      const isEco = cfg.theme === 'economico';
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" style="width:66px;height:66px;border-radius:50%;object-fit:cover;border:2px solid #D4AF37;flex-shrink:0;" />` : '';

      const qrsHtml = await Promise.all(targets.map(async (t, idx) => {
        const sizePx = targets.length > 1 ? 185 : 270;
        const qrMarkup = await gerarQrCodeSvgMarkup(t.url, {
          sizePx,
          withBrasao: cfg.withBrasao !== false,
          accentColor: t.accent
        });
        const showPortalCode = t.id === 'cadastro' && cfg.showCode !== false && secCfg.portalCodeHint;
        const urlFont = targets.length > 1 ? '7.3pt' : '9.2pt';
        return `
          <div style="border:2px solid ${t.accent};border-radius:12px;padding:${targets.length > 1 ? '10px 10px' : '18px 16px'};background:#fff;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:6px;page-break-inside:avoid;break-inside:avoid;${targets.length === 3 && idx === 0 ? 'grid-column:1 / -1;' : ''}">
            <span style="display:inline-block;background:${t.accent};color:#fff;font-size:${targets.length > 1 ? '8.5pt' : '11pt'};font-weight:800;padding:3px 11px;border-radius:999px;letter-spacing:.05em;">${escapeHtml(t.badge)}</span>
            <div style="font-size:${targets.length > 1 ? '11.5pt' : '15.5pt'};font-weight:900;color:#0f172a;line-height:1.18;">${escapeHtml(targets.length === 1 && !modelOverride && cfg.title ? cfg.title : t.titulo)}</div>
            <div style="font-size:${targets.length > 1 ? '8.4pt' : '10.2pt'};color:#475569;max-width:460px;line-height:1.3;">${escapeHtml(targets.length === 1 && !modelOverride && cfg.subtitle ? cfg.subtitle : t.paraQueServe)}</div>
            ${qrMarkup}
            ${showPortalCode ? `<div style="padding:4px 14px;border:2px dashed #0f172a;border-radius:8px;font-size:${targets.length > 1 ? '10pt' : '13.5pt'};font-weight:900;letter-spacing:0.12em;color:#0f172a;">CÓDIGO: ${escapeHtml(secCfg.portalCodeHint)}</div>` : ''}
            <div style="font-family:Consolas,monospace;font-size:${urlFont};font-weight:700;color:${t.accent};overflow-wrap:anywhere;word-break:normal;line-height:1.25;">${escapeHtml(t.url)}</div>
          </div>`;
      }));

      const hdrBg = isEco ? 'background:#f8fafc;color:#0f172a;border-bottom:3px solid #0f172a;' : 'background:#0B1F3A;color:#fff;border-bottom:4px solid #D4AF37;';
      pa.classList.add('is-multipage-print');
      pa.innerHTML = `
        <div style="font-family:Arial,sans-serif;color:#0f172a;border:2px solid #0f172a;border-radius:12px;overflow:hidden;background:#fff;page-break-inside:avoid;break-inside:avoid;">
          <div style="${hdrBg}padding:12px 16px;display:flex;align-items:center;gap:12px;justify-content:center;text-align:left;">
            ${crest}
            <div>
              <div style="font-size:9.2pt;font-weight:700;opacity:0.85;">MARINHA DO BRASIL • CENTRO DE HIDROGRAFIA DA MARINHA</div>
              <div style="font-size:14.5pt;font-weight:900;line-height:1.15;">${escapeHtml(cfg.title || 'SEÇÃO DE PREVISÃO CH-12.2 (SMM)')}</div>
              <div style="font-size:9.2pt;opacity:0.9;margin-top:2px;">${escapeHtml(cfg.subtitle || 'Aponte a câmera do celular para acessar diretamente.')}</div>
            </div>
          </div>
          <div style="padding:12px;display:grid;grid-template-columns:${targets.length > 1 ? '1fr 1fr' : '1fr'};gap:10px;">
            ${qrsHtml.join('')}
          </div>
          <div style="padding:8px 14px;background:#f8fafc;border-top:1px solid #cbd5e1;text-align:center;font-size:8.4pt;color:#475569;font-weight:600;">
            ${escapeHtml(cfg.footer || 'CHM • Serviço Meteorológico Marinho — Seção CH-12.2')}
          </div>
        </div>`;

      const imgs = Array.from(pa.querySelectorAll('img'));
      await Promise.all(imgs.map(im => {
        if (typeof im.decode === 'function') return im.decode().catch(() => {});
        if (im.complete) return Promise.resolve();
        return new Promise(res => { im.onload = res; im.onerror = res; setTimeout(res, 1200); });
      }));
      if (typeof requestAnimationFrame === 'function') {
        await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
      }
      await new Promise(res => setTimeout(res, 80));
      window.addEventListener('afterprint', () => {
        pa.classList.remove('is-multipage-print');
      }, { once: true });
      window.print();
    }

    function imprimirCartazQrPortalA4(tipo = '') {
      return imprimirCartazQrPersonalizadoA4(tipo || 'cadastro');
    }

    async function atualizarPreviewCartazQrSecao() {
      const prevEl = document.getElementById('secPosterPreviewHost');
      if (!prevEl) return;
      const cfg = carregarConfigCartazQrSecao();
      const targets = await resolverAlvosPersonalizadosCartazQr(cfg);
      const secCfg = garantirSecurityCfg();
      const isEco = cfg.theme === 'economico';
      const thumbs = await Promise.all(targets.map(async t => {
        const src = await gerarQrCodeDataUrl(t.url, { size: 240, withBrasao: cfg.withBrasao !== false, accentColor: t.accent });
        return `<div style="border:1.5px solid ${t.accent};border-radius:8px;padding:8px;background:#fff;color:#0f172a;text-align:center;flex:1;min-width:120px;">
          <div style="font-size:0.62rem;font-weight:800;color:#fff;background:${t.accent};border-radius:99px;padding:2px 7px;display:inline-block;margin-bottom:4px;">${escapeHtml(t.badge)}</div>
          <div style="font-size:0.70rem;font-weight:800;margin-bottom:4px;">${escapeHtml(targets.length === 1 ? (cfg.title || t.titulo) : t.titulo)}</div>
          <img src="${escapeHtml(src)}" alt="Preview QR" style="width:94px;height:94px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;" />
          ${(t.id === 'cadastro' && cfg.showCode && secCfg.portalCodeHint) ? `<div style="font-size:0.65rem;font-weight:900;margin-top:3px;">CÓDIGO: ${escapeHtml(secCfg.portalCodeHint)}</div>` : ''}
          <div style="font-size:0.58rem;font-family:monospace;color:${t.accent};word-break:break-all;margin-top:3px;">${escapeHtml(t.shortPath || t.url)}</div>
        </div>`;
      }));
      prevEl.innerHTML = `
        <div style="border-radius:10px;overflow:hidden;border:1px solid var(--border);background:#fff;color:#0f172a;">
          <div style="padding:8px 12px;${isEco ? 'background:#f1f5f9;color:#0f172a;border-bottom:2px solid #0f172a;' : 'background:#0B1F3A;color:#fff;border-bottom:3px solid #D4AF37;'}text-align:center;">
            <div style="font-size:0.72rem;font-weight:900;">${escapeHtml(cfg.title)}</div>
            <div style="font-size:0.62rem;opacity:0.85;">${escapeHtml(cfg.subtitle)}</div>
          </div>
          <div style="padding:10px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">${thumbs.join('')}</div>
          <div style="padding:5px 10px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:0.60rem;color:#64748B;text-align:center;">${escapeHtml(cfg.footer)}</div>
        </div>`;
    }

    function lerCamposPersonalizadorCartazQrSecao() {
      const m = document.getElementById('secPosterModelSel')?.value || 'mural3';
      const secCfg = carregarConfigCartazQrSecao();
      const updated = salvarConfigCartazQrSecao({
        model: m,
        title: (document.getElementById('secPosterTitleInp')?.value ?? secCfg.title).trim() || 'SEÇÃO DE PREVISÃO CH-12.2',
        subtitle: (document.getElementById('secPosterSubInp')?.value ?? secCfg.subtitle).trim(),
        footer: (document.getElementById('secPosterFootInp')?.value ?? secCfg.footer).trim(),
        theme: document.getElementById('secPosterThemeSel')?.value || 'institucional',
        withBrasao: document.getElementById('secPosterBrasaoChk')?.checked !== false,
        showCode: document.getElementById('secPosterCodeChk')?.checked !== false,
        personId: document.getElementById('secPosterPersonSel')?.value || '',
        personKind: document.getElementById('secPosterPersonKindSel')?.value || 'ficha'
      });
      const wrapMil = document.getElementById('secPosterMilitarWrap');
      if (wrapMil) wrapMil.style.display = updated.model === 'militar' ? 'grid' : 'none';
      atualizarPreviewCartazQrSecao();
    }

    async function acionarLinkIndividualMilitarPainel(acao) {
      const pid = document.getElementById('secIndivLinkPersonSel')?.value || '';
      const tipo = document.getElementById('secIndivLinkKindSel')?.value || 'ficha';
      if (!pid) { mostrarToast('⚠️ Selecione um militar primeiro.'); return; }
      const p = (adestData.people || []).find(x => x.id === pid);
      if (!p) return;
      if (tipo === 'capacitacao') {
        const res = (typeof gerarUrlPapeletaMilitarPorPessoaId === 'function')
          ? await gerarUrlPapeletaMilitarPorPessoaId(pid)
          : null;
        if (!res) { mostrarToast('⚠️ Não foi possível gerar o link de capacitação.'); return; }
        if (acao === 'copiar') copiarTexto(res, `🎓 Link de Capacitação de ${p.rank} ${p.nomeGuerra} copiado!`);
        else if (acao === 'whatsapp') abrirWhatsappPorPessoa(pid, `🎓 *Papeleta de Capacitação (SMM) — ${p.rank} ${p.nomeGuerra}*\nPreencha sua qualificação pelo celular:\n\n${res}`);
        else if (acao === 'qr') {
          salvarConfigCartazQrSecao({ model: 'militar', personId: pid, personKind: 'capacitacao' });
          await baixarQrPersonalizadoPng('militar', true);
        } else if (acao === 'abrir') window.open(res, '_blank', 'noopener');
        return;
      }
      if (acao === 'copiar') await gerarECopiarLinkFichaSecao(pid);
      else if (acao === 'whatsapp') await enviarLinkFichaWhatsapp(pid);
      else if (acao === 'qr') {
        salvarConfigCartazQrSecao({ model: 'militar', personId: pid, personKind: 'ficha' });
        await baixarQrPersonalizadoPng('militar', true);
      } else if (acao === 'abrir') {
        const info = await garantirLinkFichaSecao(pid);
        if (info?.url) window.open(info.url, '_blank', 'noopener');
      }
    }

    async function renderizarPainelConfigSegurancaSecao() {
      const box = document.getElementById('sec122PanelConfig');
      if (!box) return;
      const cfg = garantirSecurityCfg();
      const cat = obterCatalogoLinksOficiaisSMM();
      const qrMap = {};
      await Promise.all(cat.map(async item => {
        qrMap[item.id] = await gerarQrCodeDataUrl(item.url, { size: 280, withBrasao: true, accentColor: item.accent });
      }));
      const posterCfg = carregarConfigCartazQrSecao();
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      const peopleOptsHtml = secPeople.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(`${p.rank || ''} ${p.nomeGuerra || ''}`.trim())}</option>`).join('');

      const cardsHtml = cat.map(item => `
        <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;border-color:${item.accent}55;padding:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="font-size:0.86rem;color:#f1f5f9;">${escapeHtml(item.titulo)}</strong>
            <span style="font-size:0.65rem;font-weight:800;padding:2px 8px;border-radius:999px;background:${item.accent}28;border:1px solid ${item.accent}88;color:#e0f2fe;">${escapeHtml(item.badge)}</span>
          </div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <img src="${escapeHtml(item.ogImg)}" alt="Prévia ${escapeHtml(item.nomeCurto)}" style="width:176px;aspect-ratio:1200/630;object-fit:cover;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:#07172A;flex-shrink:0;" onerror="this.style.display='none'" />
            <img src="${escapeHtml(qrMap[item.id] || '')}" alt="QR Code ${escapeHtml(item.nomeCurto)}" style="width:94px;height:94px;border-radius:8px;background:#fff;padding:4px;border:1px solid #cbd5e1;flex-shrink:0;" />
          </div>
          <div style="font-size:0.73rem;color:#cbd5e1;line-height:1.38;">
            <b style="color:#7dd3fc;">Para que serve:</b> ${escapeHtml(item.paraQueServe)}
          </div>
          <code style="font-size:0.70rem;word-break:break-all;background:rgba(0,0,0,0.32);padding:5px 8px;border-radius:6px;color:#38bdf8;">${escapeHtml(item.url)}</code>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-info" onclick="copiarTexto('${escapeHtml(item.url)}','🔗 Link (${escapeHtml(item.shortPath)}) copiado!')">🔗 Copiar Link</button>
            <button type="button" class="btn btn-xs" onclick="copiarLinkNomeadoSMM('${item.id}')" title="Copia o nome, descrição e URL para colar no WhatsApp">📋 Copiar c/ Nome</button>
            <button type="button" class="btn btn-xs btn-success" onclick="enviarLinkCatalogoWhatsappSMM('${item.id}')">📲 WhatsApp</button>
            <button type="button" class="btn btn-xs" onclick="baixarQrPersonalizadoPng('${item.id}', false)" title="Baixar QR Code com o Brasão em .PNG">🖼️ Baixar QR</button>
            <button type="button" class="btn btn-xs btn-primary" onclick="imprimirCartazQrPersonalizadoA4('${item.id}')">🖨️ Cartaz A4</button>
            <a class="btn btn-xs" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">↗ Abrir</a>
          </div>
          ${item.id === 'cadastro' ? `
          <div style="border-top:1px solid var(--border);padding-top:7px;margin-top:2px;">
            <label style="display:block;font-size:0.71rem;font-weight:800;margin-bottom:4px;">🔢 Código Curto do Portal (4 dígitos — protege Cadastro &amp; Capacitação)</label>
            <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
              <input id="secPortalCodeInput" class="inline-input mono" inputmode="numeric" style="width:105px;text-align:center;font-weight:900;letter-spacing:0.16em;" maxlength="6" placeholder="Ex.: 1220" value="${escapeHtml(cfg.portalCodeHint || '')}" />
              <button type="button" class="btn btn-xs btn-success" onclick="salvarCodigoPortalSecao()">💾 Salvar</button>
              <button type="button" class="btn btn-xs" onclick="gerarNovoCodigoPortalSecao()">🎲 Aleatório</button>
              <span style="font-size:0.68rem;color:var(--text-muted);">${cfg.portalCodeHash ? '✅ Código ativo' : '⚠️ Sem código ainda'}</span>
            </div>
          </div>` : ''}
        </div>`).join('');

      box.innerHTML = `
        <div class="gov-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;border-color:rgba(56,189,248,0.45);background:linear-gradient(90deg,rgba(2,132,199,0.14),rgba(15,23,42,0.22));">
          <div>
            <strong style="color:var(--accent);font-size:0.86rem;">👥 Cadastro de Usuários &amp; Senhas do Sistema (Operadores e Supervisores)</strong>
            <div style="font-size:0.74rem;color:var(--text-muted);">Crie novos logins, promova Supervisores, troque senhas e remova acessos diretamente dentro do sistema.</div>
          </div>
          <button type="button" class="btn btn-xs btn-info" style="font-weight:800;" onclick="trocarSubAbaSecao('usuarios')">👥 Abrir Gestão de Usuários</button>
        </div>

        <!-- CENTRAL DE LINKS IDENTIFICADOS + IMAGENS + QR CODES C/ BRASÃO -->
        <div style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <div>
              <strong style="color:var(--accent);font-size:0.92rem;">🔗 Central de Links Identificados &amp; QR Codes Oficiais (c/ Brasão CH-12.2)</strong>
              <div style="font-size:0.73rem;color:var(--text-muted);">Cada link agora tem nome amigável na URL e imagem própria ao compartilhar no WhatsApp.</div>
            </div>
            <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="imprimirCartazQrPersonalizadoA4('mural3')">🖨️ Imprimir Mural 3 em 1 (Parede da Seção)</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:10px;">
            ${cardsHtml}
          </div>
        </div>

        <!-- LINKS INDIVIDUAIS COM NOME DO MILITAR -->
        <div class="gov-card" style="margin-bottom:12px;display:flex;flex-direction:column;gap:8px;border-color:rgba(37,99,235,0.4);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="color:#93c5fd;font-size:0.86rem;">👤 Links Individuais com o Nome do Militar (/ficha/ e /capacitacao/)</strong>
            <span style="font-size:0.71rem;color:var(--text-muted);">O posto e nome de guerra do militar já vão escritos dentro da URL</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select id="secIndivLinkPersonSel" class="inline-input" style="min-width:210px;">${peopleOptsHtml || '<option value="">Cadastre militares na Seção...</option>'}</select>
            <select id="secIndivLinkKindSel" class="inline-input" style="min-width:220px;">
              <option value="ficha">👤 Ficha Individual CH-12.2 (/ficha/)</option>
              <option value="capacitacao">🎓 Papeleta de Capacitação (/capacitacao/)</option>
            </select>
            <button type="button" class="btn btn-xs btn-info" onclick="acionarLinkIndividualMilitarPainel('copiar')">🔗 Copiar Link</button>
            <button type="button" class="btn btn-xs btn-success" onclick="acionarLinkIndividualMilitarPainel('whatsapp')">📲 WhatsApp</button>
            <button type="button" class="btn btn-xs" onclick="acionarLinkIndividualMilitarPainel('qr')">🖼️ Baixar QR (.PNG)</button>
            <button type="button" class="btn btn-xs" onclick="acionarLinkIndividualMilitarPainel('abrir')">↗ Abrir</button>
          </div>
        </div>

        <!-- PERSONALIZADOR DE CARTAZ A4 P/ FIXAR NA SEÇÃO -->
        <div class="gov-card" style="margin-bottom:12px;border-color:rgba(212,175,55,0.45);">
          <strong style="color:#fde68a;font-size:0.88rem;">🖨️ Personalizador de QR Code &amp; Cartaz A4 para Fixar na Seção</strong>
          <div style="font-size:0.73rem;color:var(--text-muted);margin:3px 0 10px;">Personalize título, chamada, rodapé e estilo antes de imprimir em A4 para colar no mural ou baixar o cartão em .PNG.</div>
          <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:12px;align-items:start;">
            <div style="display:flex;flex-direction:column;gap:7px;">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
                <div class="field">
                  <label>Modelo de Cartaz / QR</label>
                  <select id="secPosterModelSel" onchange="lerCamposPersonalizadorCartazQrSecao()">
                    <option value="mural3" ${posterCfg.model === 'mural3' ? 'selected' : ''}>🧱 Mural Completo 3 em 1 (Sistema + SITREP + Cadastro)</option>
                    <option value="sitrep" ${posterCfg.model === 'sitrep' ? 'selected' : ''}>📋 Apenas SITREP Diário (/sitrep/)</option>
                    <option value="cadastro" ${posterCfg.model === 'cadastro' ? 'selected' : ''}>📝 Apenas Portal Cadastro &amp; Capacitação (/cadastro/)</option>
                    <option value="sistema" ${posterCfg.model === 'sistema' ? 'selected' : ''}>⚓ Apenas Sistema Principal (/)</option>
                    <option value="checklist" ${posterCfg.model === 'checklist' ? 'selected' : ''}>✅ Apenas Checklist Operacional (/checklist/)</option>
                    <option value="militar" ${posterCfg.model === 'militar' ? 'selected' : ''}>👤 Militar Individual (/ficha/ ou /capacitacao/)</option>
                  </select>
                </div>
                <div class="field">
                  <label>Estilo de Impressão</label>
                  <select id="secPosterThemeSel" onchange="lerCamposPersonalizadorCartazQrSecao()">
                    <option value="institucional" ${posterCfg.theme !== 'economico' ? 'selected' : ''}>⚓ Institucional (Azul Marinho + Dourado)</option>
                    <option value="economico" ${posterCfg.theme === 'economico' ? 'selected' : ''}>🖨️ Econômico (Fundo Branco / Menos Tinta)</option>
                  </select>
                </div>
              </div>
              <div id="secPosterMilitarWrap" style="display:${posterCfg.model === 'militar' ? 'grid' : 'none'};grid-template-columns:1fr 1fr;gap:7px;">
                <div class="field"><label>Militar</label><select id="secPosterPersonSel" onchange="lerCamposPersonalizadorCartazQrSecao()">${peopleOptsHtml}</select></div>
                <div class="field"><label>Tipo de Link</label><select id="secPosterPersonKindSel" onchange="lerCamposPersonalizadorCartazQrSecao()"><option value="ficha" ${posterCfg.personKind !== 'capacitacao' ? 'selected' : ''}>Ficha Individual</option><option value="capacitacao" ${posterCfg.personKind === 'capacitacao' ? 'selected' : ''}>Capacitação</option></select></div>
              </div>
              <div class="field"><label>Título do Cartaz</label><input id="secPosterTitleInp" type="text" value="${escapeHtml(posterCfg.title)}" oninput="lerCamposPersonalizadorCartazQrSecao()" /></div>
              <div class="field"><label>Subtítulo / Instrução</label><input id="secPosterSubInp" type="text" value="${escapeHtml(posterCfg.subtitle)}" oninput="lerCamposPersonalizadorCartazQrSecao()" /></div>
              <div class="field"><label>Texto de Rodapé</label><input id="secPosterFootInp" type="text" value="${escapeHtml(posterCfg.footer)}" oninput="lerCamposPersonalizadorCartazQrSecao()" /></div>
              <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;font-size:0.76rem;">
                <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input id="secPosterBrasaoChk" type="checkbox" ${posterCfg.withBrasao !== false ? 'checked' : ''} onchange="lerCamposPersonalizadorCartazQrSecao()" /> Brasão CH-12.2 no centro do QR</label>
                <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;"><input id="secPosterCodeChk" type="checkbox" ${posterCfg.showCode !== false ? 'checked' : ''} onchange="lerCamposPersonalizadorCartazQrSecao()" /> Mostrar Código da Seção (4 dígitos)</label>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
                <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="imprimirCartazQrPersonalizadoA4()">🖨️ Imprimir Cartaz A4</button>
                <button type="button" class="btn btn-sm btn-info" onclick="baixarQrPersonalizadoPng(carregarConfigCartazQrSecao().model, true)">🖼️ Baixar Cartão QR (.PNG)</button>
              </div>
            </div>
            <div id="secPosterPreviewHost"></div>
          </div>
        </div>

        <!-- SEGURANÇA CRIPTOGRÁFICA & CÓPIAS DE ALERTAS IS -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start;">
          <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
            <strong style="color:var(--accent);font-size:0.86rem;">🛡️ Proteção Criptográfica dos Dados</strong>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
              <div>
                <strong style="font-size:0.79rem;">🔐 Chave de Proteção dos Dados (E2E)</strong>
                <div style="font-size:0.70rem;color:var(--text-muted);">${cfg.dataKeyEnabled ? (secDataRsaPrivObj ? '✅ Ativa e desbloqueada neste PC.' : '🔒 Ativa — clique para desbloquear.') : '⚠️ Ainda não configurada (ative para cifrar fichas do celular).'}</div>
              </div>
              <button type="button" class="btn btn-xs ${cfg.dataKeyEnabled ? 'btn-success' : 'btn-warn'}" onclick="abrirModalChaveDadosSecao()">${cfg.dataKeyEnabled ? 'Gerenciar' : '🔐 Ativar'}</button>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
              <div>
                <strong style="font-size:0.79rem;">🎖️ Senha Exclusiva dos Oficiais</strong>
                <div style="font-size:0.70rem;color:var(--text-muted);">${cfg.officerPassEnabled ? (secOfficerAesObj ? '🔓 Desbloqueada nesta sessão.' : '🔒 Bloqueada (dados cifrados na nuvem).') : '⚠️ Não definida — clique para proteger as fichas dos Oficiais.'}</div>
              </div>
              <button type="button" class="btn btn-xs btn-warn" onclick="clicarBotaoSenhaOficiais()">${cfg.officerPassEnabled ? (secOfficerAesObj ? '🔒 Bloquear' : '🔓 Desbloquear') : '🎖️ Definir'}</button>
            </div>
          </div>

          <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
            <strong style="color:var(--accent);font-size:0.86rem;">📲 Cópias dos Alertas de Inspeção de Saúde (Chefe + Supervisor)</strong>
            <div style="font-size:0.72rem;color:var(--text-muted);">Cadastre os WhatsApps do <b>Chefe da Seção</b> e do <b>Supervisor</b> para os botões de cópia rápida nos alertas de IS (4º, 3º, 2º mês e a cada 10 dias no último mês).</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
              <div class="field"><label>Nome do Chefe da Seção</label><input id="secCfgChiefName" type="text" value="${escapeHtml(cfg.chiefName || '')}" placeholder="Ex.: CT Romão" /></div>
              <div class="field"><label>WhatsApp do Chefe (c/ DDD)</label><input id="secCfgChiefPhone" type="text" value="${escapeHtml(cfg.chiefPhone || '')}" placeholder="(21) 99999-0000" /></div>
              <div class="field"><label>Nome do Supervisor</label><input id="secCfgSupName" type="text" value="${escapeHtml(cfg.supervisorName || '')}" placeholder="Ex.: 1ºSG Gualberto" /></div>
              <div class="field"><label>WhatsApp do Supervisor (c/ DDD)</label><input id="secCfgSupPhone" type="text" value="${escapeHtml(cfg.supervisorPhone || '')}" placeholder="(21) 99999-1111" /></div>
            </div>
            <button type="button" class="btn btn-sm btn-primary" style="font-weight:800;" onclick="salvarContatosCopiasSecao()">💾 Salvar Contatos de Cópia</button>
          </div>
        </div>
        <div id="sec122WaFixoHost" style="margin-top:12px;"></div>`;
      const selPersonPoster = document.getElementById('secPosterPersonSel');
      if (selPersonPoster && posterCfg.personId) selPersonPoster.value = posterCfg.personId;
      atualizarPreviewCartazQrSecao();
      if (typeof renderizarCardWhatsappFixo === 'function') renderizarCardWhatsappFixo();
    }

    async function salvarCodigoPortalSecao() {
      const code = (document.getElementById('secPortalCodeInput')?.value || '').trim();
      if (code && code.length < 4) { mostrarToast('⚠️ Use pelo menos 4 dígitos para o código.'); return; }
      const cfg = garantirSecurityCfg();
      cfg.portalCodeHash = code ? sha256Hex(code.toUpperCase()) : '';
      cfg.portalCodeHint = code;
      await salvarAdestNuvem();
      await publicarConfigPortalPublicoNuvem();
      renderizarPainelConfigSegurancaSecao();
      mostrarToast(code ? `🔢 Código do Link Geral definido: ${code}` : '🔓 Código removido do Link Geral.');
    }

    function gerarNovoCodigoPortalSecao() {
      const n = String(Math.floor(1000 + Math.random() * 9000));
      const inp = document.getElementById('secPortalCodeInput');
      if (inp) inp.value = n;
      salvarCodigoPortalSecao();
    }

    async function salvarContatosCopiasSecao() {
      const cfg = garantirSecurityCfg();
      cfg.chiefName = (document.getElementById('secCfgChiefName')?.value || '').trim();
      cfg.chiefPhone = (document.getElementById('secCfgChiefPhone')?.value || '').trim();
      cfg.supervisorName = (document.getElementById('secCfgSupName')?.value || '').trim();
      cfg.supervisorPhone = (document.getElementById('secCfgSupPhone')?.value || '').trim();
      await salvarAdestNuvem();
      mostrarToast('💾 Contatos do Chefe e Supervisor salvos para cópias de alertas!');
    }

    function enviarPortalGeralWhatsapp() {
      const cfg = garantirSecurityCfg();
      const url = obterUrlPortalGeralSecao();
      const codeTxt = cfg.portalCodeHint ? `\n🔑 *Código da Seção:* ${cfg.portalCodeHint}` : '';
      const msg = `⚓ *SEÇÃO CH-12.2 (SMM / CHM) — PORTAL DE CADASTRO & CAPACITAÇÃO*\n\nAcesse o link abaixo pelo celular para preencher/atualizar sua *Ficha Individual da Seção CH-12.2* ou iniciar sua *Ficha de Capacitação para o Serviço (SMM)*:\n\n${url}${codeTxt}\n\n🔒 Seus dados seguem criptografados diretamente para a Área Exclusiva da Seção.`;
      abrirWhatsappUrl('', msg);
    }

    // --- FILA DE "FICHAS RECEBIDAS" (CRIPTOGRAFADA PONTA A PONTA) ---
    async function sincronizarInboxPortalPublico() {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return [];
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=like.${encodeURIComponent(SEC_INBOX_PREFIX + '%')}&select=room_id,state_json,updated_at`, {
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
        });
        if (!r.ok) return [];
        const rows = await r.json();
        const pending = [];
        for (const row of (rows || [])) {
          const st = row?.state_json;
          if (!st || st.status === 'APROVADA_LIMPA' || st.status === 'DESCARTADA') continue;
          let decoded = null;
          let needsKey = false;
          if (st.encPayload && st.encPayload.enc === 'SMM-E2E-V1') {
            if (secDataRsaPrivObj) {
              try { decoded = await descriptografarHibridoRsaPrivada(secDataRsaPrivObj, st.encPayload); } catch (e) { needsKey = true; }
            } else {
              needsKey = true;
            }
          } else if (st.plainPayload) {
            decoded = st.plainPayload;
          }
          pending.push({
            roomId: row.room_id,
            id: st.id || row.room_id,
            kind: st.kind || 'FICHA_122',
            submittedAt: st.submittedAt || row.updated_at || '',
            encrypted: Boolean(st.encPayload),
            needsKey,
            data: decoded
          });
        }
        pending.sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
        window.sec122InboxCache = pending;
        return pending;
      } catch (e) { return []; }
    }

    function encontrarMilitarPorNip(nip) {
      const clean = formatarMascaraNip(nip);
      if (!clean) return null;
      return (adestData.people || []).find(p => formatarMascaraNip(p.nip) === clean) || null;
    }

    function renderizarPainelInboxSecao() {
      const box = document.getElementById('sec122PanelInbox');
      if (!box) return;
      const list = Array.isArray(window.sec122InboxCache) ? window.sec122InboxCache : [];
      if (!list.length) {
        box.innerHTML = `<div class="empty-state" style="padding:28px;">📥 Nenhuma ficha pendente na fila de recebidas. Quando um militar preencher pelo <b>Link Geral (?cadastro=1)</b>, ela aparecerá aqui criptografada aguardando sua aprovação em 1 clique!</div>`;
        return;
      }
      const cards = list.map((item, idx) => {
        if (item.needsKey || !item.data) {
          return `<div class="gov-card" style="border-color:rgba(245,158,11,0.55);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div>
              <strong>🔒 Ficha Criptografada (${item.kind === 'CAPACITACAO' ? 'Capacitação SMM' : 'Ficha Seção CH-12.2'})</strong>
              <div style="font-size:0.73rem;color:var(--text-muted);">Recebida em ${item.submittedAt ? new Date(item.submittedAt).toLocaleString('pt-BR') : '—'} • Desbloqueie a Chave de Proteção dos Dados para visualizar e aprovar.</div>
            </div>
            <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="abrirModalChaveDadosSecao()">🔐 Desbloquear Chave Dados</button>
          </div>`;
        }
        const d = item.data;
        const exist = encontrarMilitarPorNip(d.nip);
        const isCap = item.kind === 'CAPACITACAO';
        const badgeTipo = isCap ? '<span class="badge badge-info">🎓 Capacitação SMM</span>' : '<span class="badge badge-success">🏛️ Ficha Seção CH-12.2</span>';
        const badgeDup = exist
          ? `<span class="badge badge-warn">🔄 NIP já cadastrado — vai atualizar ${escapeHtml(exist.rank)} ${escapeHtml(exist.nomeGuerra)}</span>`
          : `<span class="badge badge-info">➕ Novo cadastro no efetivo</span>`;
        return `<div class="gov-card" style="display:flex;flex-direction:column;gap:8px;border-left:4px solid ${isCap ? '#38bdf8' : '#10b981'};">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:10px;">
              ${htmlAvatarMilitar(d.photoDataUrl, d.nomeGuerra)}
              <div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <strong style="font-size:0.92rem;">${escapeHtml(d.rank)} ${escapeHtml(d.nomeGuerra)}</strong>
                  ${badgeTipo} ${badgeDup} ${item.encrypted ? '<span class="badge badge-success">🔒 E2E</span>' : ''}
                </div>
                <div style="font-size:0.73rem;color:var(--text-muted);">
                  ${escapeHtml(d.circle || 'Praça')} • NIP <b class="mono">${escapeHtml(d.nip || '—')}</b> • ${escapeHtml(d.nomeCompleto || '')} • Recebida em ${item.submittedAt ? new Date(item.submittedAt).toLocaleString('pt-BR') : '—'}
                </div>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-success" style="font-weight:800;" onclick="aprovarItemInboxSecao(${idx})">✅ Aprovar em 1 Clique</button>
              <button type="button" class="btn btn-sm btn-danger" onclick="descartarItemInboxSecao(${idx})">🗑️ Descartar</button>
            </div>
          </div>
          <div style="font-size:0.74rem;color:var(--text-muted);display:flex;gap:12px;flex-wrap:wrap;">
            ${d.profile?.phone ? `<span>📞 ${escapeHtml(d.profile.phone)}</span>` : ''}
            ${d.profile?.emailZimbra ? `<span>✉️ ${escapeHtml(d.profile.emailZimbra)}</span>` : ''}
            ${d.profile?.addrCity ? `<span>🏠 ${escapeHtml(d.profile.addrNeighborhood || '')} — ${escapeHtml(d.profile.addrCity)}/${escapeHtml(d.profile.addrUf || '')}</span>` : ''}
            ${d.profile?.cnhCategory ? `<span>🪪 CNH ${escapeHtml(d.profile.cnhCategory)}</span>` : ''}
            ${d.profile?.courses?.length ? `<span>🎓 ${d.profile.courses.length} curso(s)</span>` : ''}
            ${d.pendingDocs?.length ? `<span>📎 ${d.pendingDocs.length} anexo(s)</span>` : ''}
            ${isCap && d.sheetToken ? `<span>🔗 Link pessoal já gerado: <code>?adestramento=${escapeHtml(d.sheetToken)}</code></span>` : ''}
          </div>
        </div>`;
      }).join('');

      box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong style="color:var(--accent);font-size:0.84rem;">📥 Fila de Fichas Recebidas pelo Link Geral (${list.length}) — Aprovação em 1 clique</strong>
        <button type="button" class="btn btn-xs btn-info" onclick="sincronizarInboxPortalPublico().then(()=>renderizarPainelSecaoCH122())">🔄 Atualizar Fila</button>
      </div><div style="display:flex;flex-direction:column;gap:9px;">${cards}</div>`;
    }

    async function limparEnvelopeInboxNuvem(roomId, finalStatus) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey || !roomId) return;
      await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(roomId)}`, {
        method: 'PATCH',
        headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' }),
        body: JSON.stringify({
          state_json: { status: finalStatus, encPayload: null, plainPayload: null, cleanedAt: new Date().toISOString() },
          updated_at: new Date().toISOString()
        })
      }).catch(() => {});
    }

    async function aprovarItemInboxSecao(idx) {
      const item = window.sec122InboxCache?.[idx];
      if (!item || !item.data) return;
      const d = item.data;
      if (d.circle === 'Oficial' && garantirSecurityCfg().officerPassEnabled && !secOfficerAesObj) {
        exigirDesbloqueioOficiais(() => aprovarItemInboxSecao(idx));
        return;
      }
      const nowIso = new Date().toISOString();
      const nipFmt = formatarMascaraNip(d.nip || '');
      let p = encontrarMilitarPorNip(nipFmt);
      const isNew = !p;
      if (!p) {
        const maxOrd = (adestData.people || []).reduce((m, x) => Math.max(m, Number.isFinite(x.sortOrder) ? x.sortOrder : 0), 0);
        p = {
          id: 'mil_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          circle: d.circle || 'Praça',
          rank: d.rank || '',
          nomeGuerra: String(d.nomeGuerra || '').toUpperCase(),
          nomeCompleto: String(d.nomeCompleto || '').toUpperCase(),
          nip: nipFmt,
          isSectionMember: item.kind !== 'CAPACITACAO',
          servesSmm: true,
          sectionRole: d.sectionRole || '',
          originSector: item.kind !== 'CAPACITACAO' ? 'CH-12.2' : (d.originSector || ''),
          status: item.kind === 'CAPACITACAO' ? 'ADESTRAMENTO' : 'HABILITADO',
          qualifiedRoles: [],
          photoDataUrl: d.photoDataUrl || '',
          obs: '',
          sortOrder: maxOrd + 10,
          updatedAt: nowIso
        };
        adestData.people.push(p);
      } else {
        if (d.rank) p.rank = d.rank;
        if (d.nomeGuerra) p.nomeGuerra = String(d.nomeGuerra).toUpperCase();
        if (d.nomeCompleto) p.nomeCompleto = String(d.nomeCompleto).toUpperCase();
        if (d.circle) p.circle = d.circle;
        if (d.sectionRole) p.sectionRole = d.sectionRole;
        if (d.photoDataUrl) p.photoDataUrl = d.photoDataUrl;
        if (item.kind !== 'CAPACITACAO') p.isSectionMember = true;
        p.updatedAt = nowIso;
      }

      if (d.profile && typeof d.profile === 'object') {
        const prof = garantirPerfilSecaoMilitar(p);
        Object.assign(prof, d.profile);
        prof.address = montarEnderecoCompletoObj(prof);
        prof.profileStatus = 'CONFERIDA';
        prof.profileUpdatedAt = nowIso;
        // Se vierem anexos enviados pelo celular, guarda na lista da ficha
        if (Array.isArray(d.pendingDocs) && d.pendingDocs.length) {
          d.pendingDocs.forEach(doc => {
            if (!prof.attachments.some(x => x.docKey === doc.docKey)) prof.attachments.unshift(doc);
          });
        }
      }

      // Se veio do fluxo de Capacitação, vincula o sheet criado na hora ao militar
      if (item.kind === 'CAPACITACAO' && d.sheetToken && !(adestData.sheets || []).some(s => s.token === d.sheetToken)) {
        const tpl = (adestData.templates || DEFAULT_ADEST_TEMPLATES).find(t => t.id === d.templateId) || DEFAULT_ADEST_TEMPLATES[0];
        adestData.sheets.unshift({
          id: 'sh_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          token: d.sheetToken,
          personId: p.id,
          rank: p.rank,
          nomeGuerra: p.nomeGuerra,
          templateId: tpl.id,
          roleName: tpl.roleName,
          oiRef: tpl.oiRef || adestData.osConfig.oiRef,
          photoDataUrl: p.photoDataUrl || '',
          status: 'PREENCHENDO',
          supervisorNote: '',
          items: (tpl.items || []).map((it, i) => ({ id: it.id || ('it_' + i), group: it.group || 'Geral', text: it.text || '', done: false, instructor: '', date: '', note: '' })),
          createdAt: item.submittedAt || nowIso,
          submittedAt: '',
          reviewedAt: '',
          updatedAt: nowIso
        });
      }

      await salvarAdestNuvem();
      await limparEnvelopeInboxNuvem(item.roomId, 'APROVADA_LIMPA');
      window.sec122InboxCache.splice(idx, 1);
      renderizarPainelSecaoCH122();
      renderizarPainelAdestramento();
      mostrarToast(isNew ? `✅ ${p.rank} ${p.nomeGuerra} aprovado e cadastrado! Caixa pública limpa.` : `✅ Cadastro de ${p.rank} ${p.nomeGuerra} atualizado (sem duplicar)! Caixa pública limpa.`);
    }

    function descartarItemInboxSecao(idx) {
      const item = window.sec122InboxCache?.[idx];
      if (!item) return;
      abrirConfirmacao('🗑️ Descartar Ficha Recebida', 'Descartar esta ficha pendente e limpar o registro da caixa pública?', async () => {
        await limparEnvelopeInboxNuvem(item.roomId, 'DESCARTADA');
        window.sec122InboxCache.splice(idx, 1);
        renderizarPainelSecaoCH122();
        mostrarToast('🗑️ Ficha descartada e caixa pública limpa.');
      }, 'Descartar', true);
    }

    // --- MODO PORTAL GERAL MOBILE-FIRST (?cadastro=1) ---
    async function iniciarModoPortalGeralPublico() {
      cloudSyncCfg = carregarConfigCloudSync();
      document.title = 'Portal de Cadastro & Capacitação — Seção CH-12.2';
      ['smmIntroOverlay', 'pinLockOverlay', 'pinLockBackdrop', 'btnSectionLogin'].forEach(id => {
        const el = document.getElementById(id); if (el) el.style.display = 'none';
      });
      document.querySelectorAll('header.topbar, .views-host').forEach(el => { el.style.display = 'none'; });
      const host = document.getElementById('adestPublicHost');
      if (!host) return;
      host.classList.add('active');
      host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:34px 18px;">⏳ Carregando Portal Digital da Seção CH-12.2...</div></div>`;
      try {
        let pubData = null;
        const rpc = await chamarRpcSupabase('smm_get_portal_config', {});
        if (rpc.ok && rpc.data && typeof rpc.data === 'object' && Object.keys(rpc.data).length) {
          pubData = rpc.data;
        } else {
          const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(SEC_PORTAL_ROOM_ID)}&select=state_json`, {
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
          });
          const rows = r.ok ? await r.json() : [];
          pubData = rows?.[0]?.state_json || null;
        }
        portalPubConfig = pubData || { hasCode: false, customFields: [], templates: DEFAULT_ADEST_TEMPLATES };
        portalPubState = {
          unlocked: !portalPubConfig.hasCode,
          enteredCodeHash: '',
          mode: '',
          photoDataUrl: '',
          courses: [],
          absences: [],
          vacPlans: [],
          pendingDocs: [],
          customValues: {}
        };
        renderizarPortalGeralPublico();
      } catch (e) {
        host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:28px;">⚠️ Sem conexão no momento. Recarregue a página.</div></div>`;
      }
    }

    async function validarCodigoPortalPublico() {
      const val = (document.getElementById('portalCodeInp')?.value || '').trim().toUpperCase();
      if (!val) { mostrarToast('⚠️ Digite o código da Seção CH-12.2.'); return; }
      const btn = document.getElementById('portalCodeSubmitBtn');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Verificando no servidor...'; }
      try {
        // Blindagem v39.3: validação 100% server-side (hash nunca trafega no payload público)
        const rpc = await chamarRpcSupabase('smm_verify_portal_code', { p_code: val });
        if (rpc.ok) {
          if (rpc.data === true) {
            portalPubState.unlocked = true;
            portalPubState.enteredCodeHash = sha256Hex(val);
            renderizarPortalGeralPublico();
            return;
          }
          mostrarToast('❌ Código incorreto. Peça o código atual ao Supervisor da Seção CH-12.2.');
          return;
        }
        // Fallback retrocompatível apenas enquanto supabase_blindagem_v39_3.sql não for executado
        if (portalPubConfig?.portalCodeHash) {
          const h = sha256Hex(val);
          if (h === portalPubConfig.portalCodeHash) {
            portalPubState.unlocked = true;
            portalPubState.enteredCodeHash = h;
            renderizarPortalGeralPublico();
            return;
          }
          mostrarToast('❌ Código incorreto. Peça o código atual ao Supervisor da Seção CH-12.2.');
          return;
        }
        mostrarToast('⚠️ Não foi possível validar o código no servidor no momento. Tente novamente.');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '🔓 Entrar'; }
      }
    }

    function selecionarFotoPortalPublico(inputEl) {
      const f = inputEl?.files?.[0];
      if (!f) return;
      abrirEditorCropFoto(f, dataUrl => {
        portalPubState.photoDataUrl = dataUrl;
        const prev = document.getElementById('portalPhotoPrev');
        if (prev) prev.innerHTML = htmlAvatarMilitar(dataUrl, 'EU', true);
        mostrarToast('📷 Foto enquadrada pronta para envio!');
      });
      setTimeout(() => { try { if (inputEl) inputEl.value = ''; } catch (e) {} }, 250);
    }

    async function anexarDocPortalPublico(inputEl) {
      const f = inputEl?.files?.[0];
      if (inputEl) inputEl.value = '';
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { mostrarToast('⚠️ Limite máximo: 5 MB por arquivo.'); return; }
      try {
        mostrarToast('⏳ Preparando anexo...');
        const prep = await comprimirImagemDocumentoSeNecessario(f);
        const cat = document.getElementById('portalDocCat')?.value || 'Documentos Pessoais';
        const docKey = `sec122-pubdoc-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
        let dataB64 = '';
        let encMode = 'plain';
        if (portalPubConfig?.rsaPublicKeyJwk) {
          const pkg = await criptografarHibridoRsaPublica(portalPubConfig.rsaPublicKeyJwk, { b64: bytesParaB64(prep.bytes), name: prep.name, mime: prep.mime });
          dataB64 = btoa(JSON.stringify(pkg));
          encMode = 'rsa-e2e';
        } else {
          dataB64 = bytesParaB64(prep.bytes);
        }
        const rpcDoc = await chamarRpcSupabase('smm_upload_public_doc', { p_doc_key: docKey, p_file_name: prep.name, p_mime_type: encMode === 'plain' ? prep.mime : 'application/x-smm-encrypted', p_data_base64: dataB64 });
        if (!rpcDoc.ok) {
          const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?on_conflict=doc_key`, {
            method: 'POST',
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
            body: JSON.stringify({ doc_key: docKey, room_id: ADEST_ROOM_ID, file_name: prep.name, mime_type: encMode === 'plain' ? prep.mime : 'application/x-smm-encrypted', data_base64: dataB64, uploaded_by: 'portal_pub', uploaded_at: new Date().toISOString() })
          });
          if (!r.ok) throw new Error('Falha no upload');
        }
        portalPubState.pendingDocs.push({ id: 'doc_' + Date.now(), docKey, fileName: prep.name, mime: prep.mime, sizeKb: Math.max(1, Math.round(prep.bytes.length / 1024)), category: cat, notes: 'Enviado pelo celular', encMode, uploadedAt: new Date().toISOString() });
        const lst = document.getElementById('portalDocsList');
        if (lst) lst.innerHTML = portalPubState.pendingDocs.map((d, i) => `<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(15,23,42,0.7);padding:6px 9px;border-radius:7px;font-size:0.80rem;"><span>📎 <b>${escapeHtml(d.fileName)}</b> (${escapeHtml(d.category)} • ${d.sizeKb} KB)</span><button type="button" class="adest-pub-btn" style="background:#7f1d1d;color:#fecaca;padding:4px 8px;font-size:0.72rem;" onclick="portalPubState.pendingDocs.splice(${i},1);this.parentElement.remove()">✖</button></div>`).join('');
        mostrarToast(`✅ Anexo "${prep.name}" enviado${encMode !== 'plain' ? ' com criptografia 🔒' : ''}!`);
      } catch (e) {
        mostrarToast(`⚠️ Erro ao anexar: ${e?.message || e}`);
      }
    }

    function adicionarPlanoFeriasPortal() {
      const year = String(document.getElementById('portalFeriasYear')?.value || new Date().getFullYear());
      const mode = document.getElementById('portalFeriasMode')?.value || '10+10+10';
      const meta = SEC122_FERIAS_MODOS[mode] || SEC122_FERIAS_MODOS['10+10+10'];
      portalPubState.vacPlans = [{ id: 'vp_' + Date.now(), year, mode, stages: meta.parts.map(d => ({ days: d, startDate: '', endDate: '', notes: '' })) }];
      renderizarEtapasFeriasPortal();
    }

    function renderizarEtapasFeriasPortal() {
      const box = document.getElementById('portalFeriasStagesBox');
      if (!box) return;
      const vp = portalPubState.vacPlans[0];
      if (!vp) { box.innerHTML = ''; return; }
      box.innerHTML = vp.stages.map((st, i) => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:rgba(15,23,42,0.55);padding:7px;border-radius:7px;">
        <div><label style="font-size:0.70rem;color:#94a3b8;display:block;">${i + 1}ª Etapa (${st.days}d) — Início</label><input class="adest-pub-input" type="date" value="${escapeHtml(st.startDate || '')}" onchange="portalPubState.vacPlans[0].stages[${i}].startDate=this.value;portalPubState.vacPlans[0].stages[${i}].endDate=calcularFimEtapaFeriasISO(this.value,${st.days});renderizarEtapasFeriasPortal()" /></div>
        <div><label style="font-size:0.70rem;color:#94a3b8;display:block;">Término (calculado)</label><input class="adest-pub-input" type="date" value="${escapeHtml(st.endDate || '')}" onchange="portalPubState.vacPlans[0].stages[${i}].endDate=this.value" /></div>
      </div>`).join('');
    }

    function renderizarPortalGeralPublico() {
      const host = document.getElementById('adestPublicHost');
      if (!host) return;
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" alt="Brasão CH-12.2" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:2px solid #10b981;flex-shrink:0;" />` : '';
      const e2eBadge = portalPubConfig?.rsaPublicKeyJwk
        ? '<span style="display:inline-block;background:rgba(16,185,129,0.2);color:#34d399;border:1px solid #10b981;border-radius:999px;padding:2px 8px;font-size:0.70rem;font-weight:800;margin-top:4px;">🔒 Criptografia Ponta a Ponta Ativa</span>' : '';

      const headCard = `<div class="adest-pub-card" style="display:flex;align-items:center;gap:12px;">${crest}<div>
        <div style="font-size:0.68rem;font-weight:800;color:#5eead4;letter-spacing:0.06em;text-transform:uppercase;">MARINHA DO BRASIL • CHM • SEÇÃO CH-12.2</div>
        <div style="font-size:1.12rem;font-weight:900;color:#fff;">Portal Digital do Efetivo &amp; Capacitação</div>
        ${e2eBadge}
      </div></div>`;

      if (!portalPubState.unlocked) {
        host.innerHTML = `<div class="adest-pub-shell">${headCard}<div class="adest-pub-card" style="text-align:center;display:flex;flex-direction:column;gap:12px;padding:24px 16px;">
          <div style="font-size:2rem;">🔐</div>
          <strong style="font-size:1.02rem;color:#fff;">Digite o Código da Seção CH-12.2</strong>
          <span style="font-size:0.82rem;color:#94a3b8;">Informe o código curto de 4 dígitos divulgado pelo Supervisor da Seção.</span>
          <input id="portalCodeInp" class="adest-pub-input mono" style="max-width:210px;margin:0 auto;text-align:center;font-size:1.35rem;letter-spacing:0.22em;font-weight:900;" inputmode="numeric" maxlength="6" placeholder="••••" onkeydown="if(event.key==='Enter')validarCodigoPortalPublico()" />
          <button id="portalCodeSubmitBtn" type="button" class="adest-pub-btn" style="background:#10b981;color:#042f2e;max-width:240px;margin:0 auto;width:100%;" onclick="validarCodigoPortalPublico()">🔓 Entrar</button>
        </div></div>`;
        return;
      }

      if (!portalPubState.mode) {
        host.innerHTML = `<div class="adest-pub-shell">${headCard}
          <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:12px;">
            <strong style="font-size:0.96rem;color:#fff;">Escolha a sua opção:</strong>
            <button type="button" class="adest-pub-btn" style="background:linear-gradient(135deg,#047857,#0f766e);color:#fff;padding:16px 14px;text-align:left;display:flex;flex-direction:column;gap:4px;" onclick="portalPubState.mode='FICHA_122';renderizarPortalGeralPublico()">
              <span style="font-size:1.02rem;">🏛️ Sou da Seção CH-12.2 → Ficha Individual</span>
              <span style="font-size:0.78rem;font-weight:500;color:#d1fae5;">Controle de Busca, NIP, Endereço/CEP, Carreira/IS, Férias por etapas, Cursos e Anexos.</span>
            </button>
            <button type="button" class="adest-pub-btn" style="background:linear-gradient(135deg,#0369a1,#1d4ed8);color:#fff;padding:16px 14px;text-align:left;display:flex;flex-direction:column;gap:4px;" onclick="portalPubState.mode='CAPACITACAO';renderizarPortalGeralPublico()">
              <span style="font-size:1.02rem;">🎓 Estou em Capacitação para o Serviço (SMM)</span>
              <span style="font-size:0.78rem;font-weight:500;color:#dbeafe;">Identifique-se e receba na hora o seu link pessoal de Capacitação (Supervisor/Auxiliar ou Previsor).</span>
            </button>
          </div>
        </div>`;
        return;
      }

      if (portalPubState.mode === 'CAPACITACAO') {
        const tpls = portalPubConfig?.templates || DEFAULT_ADEST_TEMPLATES;
        host.innerHTML = `<div class="adest-pub-shell">${headCard}
          <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="color:#38bdf8;font-size:0.92rem;">🎓 Iniciar Minha Capacitação para o Serviço (SMM)</strong>
              <button type="button" class="adest-pub-btn" style="background:#334155;color:#e2e8f0;padding:5px 9px;font-size:0.74rem;" onclick="portalPubState.mode='';renderizarPortalGeralPublico()">← Voltar</button>
            </div>
            <div class="adest-pub-photo-wrap">
              <div id="portalPhotoPrev">${htmlAvatarMilitar(portalPubState.photoDataUrl, 'EU', true)}</div>
              <div style="display:flex;gap:7px;flex-wrap:wrap;">
                <label for="portalCamInp" class="adest-pub-btn" style="background:#0284c7;color:#fff;font-size:0.80rem;padding:7px 11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">📷 Câmera</label>
                <label for="portalGalInp" class="adest-pub-btn" style="background:#0f766e;color:#fff;font-size:0.80rem;padding:7px 11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">🖼️ Galeria</label>
                <input id="portalCamInp" type="file" accept="image/*" capture="user" style="position:fixed;left:-9999px;opacity:0;width:1px;height:1px;" onchange="selecionarFotoPortalPublico(this)" />
                <input id="portalGalInp" type="file" accept="image/*" style="position:fixed;left:-9999px;opacity:0;width:1px;height:1px;" onchange="selecionarFotoPortalPublico(this)" />
              </div>
            </div>
            <div class="adest-pub-item-fields">
              <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Círculo *</label><select id="pCapCircle" class="adest-pub-input" onchange="const t=this.value==='Oficial'?'tpl_previsor':'tpl_supervisor';const s=document.getElementById('pCapTpl');if(s)s.value=t;"><option value="Praça">Praça</option><option value="Oficial">Oficial</option></select></div>
              <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Posto / Graduação *</label><input id="pCapRank" class="adest-pub-input" placeholder="Ex.: 2ºSG-HN, CT..." /></div>
              <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Nome de Guerra *</label><input id="pCapGuerra" data-uppercase="1" class="adest-pub-input" placeholder="EX.: SILVA" /></div>
            </div>
            <div class="adest-pub-item-fields">
              <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Nome Completo *</label><input id="pCapNome" data-uppercase="1" class="adest-pub-input" placeholder="NOME COMPLETO" /></div>
              <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">NIP (obrigatório: 00.0000.00) *</label><input id="pCapNip" class="adest-pub-input mono" inputmode="numeric" maxlength="10" placeholder="04.0115.11" oninput="aplicarMascaraNipInput(this)" /></div>
              <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Telefone / WhatsApp *</label><input id="pCapPhone" data-mask="phone-br" class="adest-pub-input" type="tel" placeholder="(21)98711-5622" /></div>
            </div>
            <div class="adest-pub-item-fields">
              <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Função da Capacitação *</label><select id="pCapTpl" class="adest-pub-input">${tpls.map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.displayTitle || t.roleName)} (${(t.items || []).length} itens)</option>`).join('')}</select></div>
              <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Setor / Divisão de Origem</label><select id="pCapOrigin" class="adest-pub-input">${(typeof montarOpcoesDivisaoSelectV45 === 'function' ? montarOpcoesDivisaoSelectV45('CH12.2') : '<option value="CH12.1">CH12.1</option><option value="CH12.2" selected>CH12.2</option><option value="CH12.3">CH12.3</option><option value="CH11">CH11</option><option value="SECRETARIA">SECRETARIA</option><option value="OUTROS">OUTROS</option>')}</select></div>
            </div>
            <button type="button" class="adest-pub-btn" style="background:#10b981;color:#042f2e;padding:13px;font-size:0.95rem;" onclick="enviarCadastroCapacitacaoPortal()">🚀 Gerar Meu Link Pessoal de Capacitação</button>
          </div>
        </div>`;
        return;
      }

      // MODO FICHA_122 (COMPLETO NO CELULAR)
      const cFields = portalPubConfig?.customFields || [];
      host.innerHTML = `<div class="adest-pub-shell">${headCard}
        <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="color:#34d399;font-size:0.92rem;">🏛️ Minha Ficha Individual — Seção CH-12.2</strong>
            <button type="button" class="adest-pub-btn" style="background:#334155;color:#e2e8f0;padding:5px 9px;font-size:0.74rem;" onclick="portalPubState.mode='';renderizarPortalGeralPublico()">← Voltar</button>
          </div>
          <div class="adest-pub-photo-wrap">
            <div id="portalPhotoPrev">${htmlAvatarMilitar(portalPubState.photoDataUrl, 'EU', true)}</div>
            <div style="display:flex;gap:7px;flex-wrap:wrap;">
              <label for="portalCamInp" class="adest-pub-btn" style="background:#0284c7;color:#fff;font-size:0.80rem;padding:7px 11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">📷 Câmera</label>
              <label for="portalGalInp" class="adest-pub-btn" style="background:#0f766e;color:#fff;font-size:0.80rem;padding:7px 11px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">🖼️ Galeria</label>
              <input id="portalCamInp" type="file" accept="image/*" capture="user" style="position:fixed;left:-9999px;opacity:0;width:1px;height:1px;" onchange="selecionarFotoPortalPublico(this)" />
              <input id="portalGalInp" type="file" accept="image/*" style="position:fixed;left:-9999px;opacity:0;width:1px;height:1px;" onchange="selecionarFotoPortalPublico(this)" />
            </div>
          </div>
          <div class="adest-pub-item-fields">
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Círculo *</label><select id="pfCircle" class="adest-pub-input"><option value="Praça">Praça</option><option value="Oficial">Oficial</option></select></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Posto / Graduação *</label><input id="pfRank" class="adest-pub-input" placeholder="Ex.: 1ºSG-HN, CT..." /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Nome de Guerra *</label><input id="pfGuerra" class="adest-pub-input" placeholder="Ex.: GUALBERTO" /></div>
          </div>
          <div class="adest-pub-item-fields">
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Nome Completo *</label><input id="pfNome" class="adest-pub-input" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">NIP (00.0000.00) *</label><input id="pfNip" class="adest-pub-input mono" inputmode="numeric" maxlength="10" placeholder="04.0115.11" oninput="aplicarMascaraNipInput(this)" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">Função na Seção</label><input id="pfRole" class="adest-pub-input" placeholder="Supervisor, Previsor..." /></div>
          </div>
          <div class="adest-pub-item-fields">
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">🎂 Data de Nascimento</label><input id="pfBirth" class="adest-pub-input" type="date" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">⚓ Data de Embarque (CHM)</label><input id="pfEmbark" class="adest-pub-input" type="date" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">📞 Telefone / WhatsApp *</label><input id="pfPhone" class="adest-pub-input" type="tel" placeholder="(21) 99999-9999" /></div>
          </div>
          <div class="adest-pub-item-fields">
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">✉️ Zimbra (só o usuário)</label><div class="zimbra-combo"><input id="pfZimbra" data-lowercase="1" type="text" placeholder="nome.sobrenome" style="color:#fff;text-transform:lowercase;" /><span>@marinha.mil.br</span></div></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;font-weight:700;">📧 E-mail Pessoal</label><input id="pfEmail" data-lowercase="1" class="adest-pub-input" type="email" style="text-transform:lowercase;" /></div>
          </div>
        </div>

        <!-- ENDEREÇO SEPARADO + CEP -->
        <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:8px;">
          <strong style="font-size:0.84rem;color:#38bdf8;">🏠 Endereço Residencial (Controle de Busca — CEP automático)</strong>
          <div class="adest-pub-item-fields">
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">CEP (preenche sozinho)</label><input id="pfAddrCep" class="adest-pub-input mono" inputmode="numeric" maxlength="9" placeholder="24048-900" oninput="this.value=formatarMascaraCep(this.value);if(this.value.replace(/\\D/g,'').length===8)buscarCepViaCepGenerico(this.value,'pf')" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Rua / Logradouro</label><input id="pfAddrStreet" class="adest-pub-input" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Número</label><input id="pfAddrNumber" class="adest-pub-input" /></div>
          </div>
          <div class="adest-pub-item-fields">
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Complemento</label><input id="pfAddrComp" class="adest-pub-input" placeholder="Apto / Bloco" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Bairro</label><input id="pfAddrNeighborhood" class="adest-pub-input" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Cidade</label><input id="pfAddrCity" class="adest-pub-input" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">UF</label><select id="pfAddrUf" class="adest-pub-input">${SEC122_UF_LIST.map(u => `<option value="${u}" ${u === 'RJ' ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
          </div>
          <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Ponto de Referência</label><input id="pfAddrRef" class="adest-pub-input" /></div>
        </div>

        <!-- EMERGÊNCIA, CNH, TIME, INSTAGRAM, PESSOAL -->
        <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:8px;">
          <strong style="font-size:0.84rem;color:#38bdf8;">🪪 Dados Pessoais, CNH, Emergência &amp; Perfil</strong>
          <div class="adest-pub-item-fields">
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">🆘 Emergência (Nome)</label><input id="pfEmergN" class="adest-pub-input" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Parentesco</label><input id="pfEmergR" class="adest-pub-input" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Tel. Emergência</label><input id="pfEmergP" class="adest-pub-input" type="tel" /></div>
          </div>
          <div class="adest-pub-item-fields">
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">🪪 Possui CNH?</label><select id="pfCnhHas" class="adest-pub-input"><option value="">—</option><option value="Sim">Sim</option><option value="Não">Não</option></select></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Categoria CNH</label><select id="pfCnhCat" class="adest-pub-input"><option value="">—</option>${['A','B','AB','C','D','E','AC','AD','AE'].map(c => `<option value="${c}">${c}</option>`).join('')}</select></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Validade CNH</label><input id="pfCnhExp" class="adest-pub-input" type="date" /></div>
          </div>
          <div class="adest-pub-item-fields">
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">🩸 Tipo Sanguíneo</label><select id="pfBlood" class="adest-pub-input"><option value="">—</option>${['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b => `<option value="${b}">${b}</option>`).join('')}</select></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Estado Civil</label><select id="pfMarital" class="adest-pub-input"><option value="">—</option>${['Solteiro(a)','Casado(a)','União Estável','Divorciado(a)','Viúvo(a)'].map(m => `<option value="${m}">${m}</option>`).join('')}</select></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Religião (opc.)</label><input id="pfRelig" class="adest-pub-input" /></div>
          </div>
          <div class="adest-pub-item-fields">
            <div>
              <label style="font-size:0.72rem;color:#94a3b8;display:block;">⚽ Time do Coração</label>
              <select id="pfTeam" class="adest-pub-input" onchange="document.getElementById('pfTeamCrest').innerHTML=this.value?('<div style=&quot;display:inline-flex;align-items:center;gap:6px;margin-top:5px;padding:3px 8px;border-radius:999px;background:rgba(15,23,42,0.7);border:1px solid rgba(148,163,184,0.3);&quot;>'+renderEscudoTimeSvg(this.value,26)+'<span style=&quot;font-size:0.76rem;font-weight:700;color:#fff;&quot;>'+escapeHtml(this.value)+'</span></div>'):''"><option value="">—</option>${CLUBES_BRASIL_META.map(c => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join('')}</select>
              <div id="pfTeamCrest"></div>
            </div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">${renderInstagramLogoSvg(13)} Instagram (opc.)</label><input id="pfInsta" class="adest-pub-input" placeholder="@perfil" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">💊 Alergias</label><input id="pfAllerg" class="adest-pub-input" /></div>
          </div>
          ${cFields.length ? `<div class="adest-pub-item-fields">${cFields.map(cf => `<div><label style="font-size:0.72rem;color:#94a3b8;display:block;">${escapeHtml(cf.label)}</label><input id="pfCust_${cf.id}" class="adest-pub-input" type="${cf.type === 'date' ? 'date' : (cf.type === 'number' ? 'number' : 'text')}" placeholder="${escapeHtml(cf.placeholder || '')}" /></div>`).join('')}</div>` : ''}
        </div>

        <!-- CARREIRA, IS (3 ANOS) & FÉRIAS POR ETAPAS -->
        <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:8px;">
          <strong style="font-size:0.84rem;color:#38bdf8;">📈 Carreira, Inspeção de Saúde (IS) &amp; Férias</strong>
          <div class="adest-pub-item-fields">
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Última Promoção</label><input id="pfPromo" class="adest-pub-input" type="date" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Interstício (anos)</label><input id="pfYears" class="adest-pub-input" type="number" value="5" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">🩺 Última IS (próx. auto +3a)</label><input id="pfIs" class="adest-pub-input" type="date" onchange="const nx=document.getElementById('pfIsNext');if(nx&&this.value)nx.value=addMonthsISO(this.value,36);" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">Próxima IS (auto)</label><input id="pfIsNext" class="adest-pub-input" type="date" /></div>
          </div>
          <div class="adest-pub-item-fields">
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">🏃 Último TAF</label><input id="pfTaf" class="adest-pub-input" type="date" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">⚓ Dias de Mar (opc.)</label><input id="pfSea" class="adest-pub-input" /></div>
            <div><label style="font-size:0.72rem;color:#94a3b8;display:block;">📚 Cursos p/ Promoção</label><input id="pfReqCrs" class="adest-pub-input" /></div>
          </div>
          <div style="border-top:1px solid rgba(56,189,248,0.2);padding-top:8px;">
            <strong style="font-size:0.78rem;color:#fde68a;">🏖️ Meu Plano de Férias por Etapas</strong>
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">
              <input id="portalFeriasYear" class="adest-pub-input mono" style="width:90px;" type="number" value="${new Date().getFullYear()}" />
              <select id="portalFeriasMode" class="adest-pub-input" style="flex:1;">${Object.entries(SEC122_FERIAS_MODOS).map(([k, v]) => `<option value="${k}" ${k === '10+10+10' ? 'selected' : ''}>${escapeHtml(v.label)}</option>`).join('')}</select>
              <button type="button" class="adest-pub-btn" style="background:#0284c7;color:#fff;font-size:0.78rem;padding:7px 10px;" onclick="adicionarPlanoFeriasPortal()">Configurar Etapas</button>
            </div>
            <div id="portalFeriasStagesBox" style="display:flex;flex-direction:column;gap:6px;margin-top:7px;"></div>
          </div>
        </div>

        <!-- CURSOS & ANEXOS PELO CELULAR -->
        <div class="adest-pub-card" style="display:flex;flex-direction:column;gap:8px;">
          <strong style="font-size:0.84rem;color:#38bdf8;">🎓 Meus Cursos &amp; 📎 Anexar Documentos (PDF/Foto até 5 MB)</strong>
          <div class="adest-pub-item-fields">
            <input id="pfCrsN" class="adest-pub-input" placeholder="Nome do curso (ex.: C-ESP-HN)" />
            <input id="pfCrsI" class="adest-pub-input" placeholder="OM / Instituição" />
            <input id="pfCrsY" class="adest-pub-input" placeholder="Ano" />
          </div>
          <button type="button" class="adest-pub-btn" style="background:#0284c7;color:#fff;font-size:0.80rem;padding:8px;" onclick="const n=(document.getElementById('pfCrsN')?.value||'').trim();if(!n)return;portalPubState.courses.unshift({id:'crs_'+Date.now(),name:n,category:'Carreira / MB',institution:document.getElementById('pfCrsI')?.value||'',year:document.getElementById('pfCrsY')?.value||'',hours:'',hasCert:true});document.getElementById('pfCrsN').value='';document.getElementById('portalCrsList').innerHTML=portalPubState.courses.map((c,i)=>'<div style=\\'display:flex;justify-content:space-between;background:rgba(15,23,42,0.7);padding:6px 9px;border-radius:7px;font-size:0.80rem;\\'><span>🎓 <b>'+escapeHtml(c.name)+'</b></span><button type=\\'button\\' onclick=\\'portalPubState.courses.splice('+i+',1);this.parentElement.remove()\\'>✖</button></div>').join('');">➕ Adicionar Curso</button>
          <div id="portalCrsList" style="display:flex;flex-direction:column;gap:5px;"></div>
          <div style="border-top:1px solid rgba(56,189,248,0.2);padding-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <select id="portalDocCat" class="adest-pub-input" style="flex:1;min-width:170px;">${SEC122_DOC_CATS.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</select>
            <button type="button" class="adest-pub-btn" style="background:#0f766e;color:#fff;font-size:0.80rem;padding:8px 12px;" onclick="document.getElementById('portalDocInp').click()">📎 Anexar PDF / Foto</button>
            <input id="portalDocInp" type="file" accept=".pdf,image/*" style="display:none" onchange="anexarDocPortalPublico(this)" />
          </div>
          <div id="portalDocsList" style="display:flex;flex-direction:column;gap:5px;"></div>
        </div>

        <button type="button" class="adest-pub-btn" style="background:#10b981;color:#042f2e;padding:14px;font-size:0.98rem;width:100%;" onclick="enviarFichaCompletaPortal()">📤 Enviar Minha Ficha para a Seção CH-12.2</button>
      </div>`;
    }

    async function publicarNoInboxPortalPublico(kind, payloadObj) {
      const id = 'inb_' + Date.now() + '_' + Math.floor(Math.random() * 9999);
      const nowIso = new Date().toISOString();
      let envObj;
      if (portalPubConfig?.rsaPublicKeyJwk) {
        const encPayload = await criptografarHibridoRsaPublica(portalPubConfig.rsaPublicKeyJwk, payloadObj);
        envObj = { id, kind, status: 'PENDENTE', submittedAt: nowIso, encPayload };
      } else {
        envObj = { id, kind, status: 'PENDENTE', submittedAt: nowIso, plainPayload: payloadObj };
      }
      const roomId = SEC_INBOX_PREFIX + id;
      const rpcInb = await chamarRpcSupabase('smm_submit_portal_inbox', {
        p_code_hash: portalPubState.enteredCodeHash || '',
        p_room_id: roomId,
        p_state_json: envObj
      });
      if (!rpcInb.ok) {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
          body: JSON.stringify({ room_id: roomId, state_json: envObj, cnpa_json: {}, history_json: {}, updated_by: `portal_${kind}`, updated_at: nowIso })
        });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
      }
      return id;
    }

    async function enviarFichaCompletaPortal() {
      const g = id => (document.getElementById(id)?.value || '').trim();
      const up = v => String(v || '').trim().toUpperCase();
      const lo = v => String(v || '').trim().toLowerCase();
      const rank = up(g('pfRank')), guerra = up(g('pfGuerra')), nome = up(g('pfNome')), nip = formatarMascaraNip(g('pfNip')), phone = g('pfPhone');
      if (!rank || !guerra || !nome) { mostrarToast('⚠️ Preencha Posto/Graduação, Nome de Guerra e Nome Completo.'); return; }
      if (!/^\d{2}\.\d{4}\.\d{2}$/.test(nip)) { mostrarToast('⚠️ Informe o NIP completo no formato 00.0000.00.'); return; }
      const customValues = {};
      (portalPubConfig?.customFields || []).forEach(cf => {
        const rawV = g('pfCust_' + cf.id);
        const isEm = cf.type === 'email' || /email|e-mail|zimbra/i.test(`${cf.id || ''} ${cf.label || ''}`);
        customValues[cf.id] = isEm ? lo(rawV) : ((cf.type === 'date' || cf.type === 'number') ? rawV : up(rawV));
      });
      const profile = {
        ...criarPerfilSecaoPadrao({ rank, circle: g('pfCircle') }),
        birthDate: g('pfBirth'), embarkDate: g('pfEmbark'), phone,
        emailZimbra: normalizarEmailZimbra(lo(g('pfZimbra'))), emailPessoal: lo(g('pfEmail')),
        addrCep: g('pfAddrCep'), addrStreet: up(g('pfAddrStreet')), addrNumber: up(g('pfAddrNumber')), addrComp: up(g('pfAddrComp')),
        addrNeighborhood: up(g('pfAddrNeighborhood')), addrCity: up(g('pfAddrCity')), addrUf: g('pfAddrUf') || 'RJ', addressRef: up(g('pfAddrRef')),
        emergencyName: up(g('pfEmergN')), emergencyRelation: up(g('pfEmergR')), emergencyPhone: g('pfEmergP'),
        cnhHas: g('pfCnhHas'), cnhCategory: g('pfCnhCat'), cnhExpiry: g('pfCnhExp'),
        bloodType: g('pfBlood'), maritalStatus: g('pfMarital'), religion: up(g('pfRelig')),
        favoriteTeam: g('pfTeam'), instagram: up(g('pfInsta')), allergies: up(g('pfAllerg')),
        currentGradLabel: rank, lastPromoDate: g('pfPromo'), gradeYears: Number(g('pfYears')) || 5,
        lastIsDate: g('pfIs'), isValidityYears: 3, isExpiryOverride: g('pfIsNext'),
        lastTafDate: g('pfTaf'), seaDays: up(g('pfSea')), requiredCourses: up(g('pfReqCrs')),
        vacationPlans: portalPubState.vacPlans, courses: portalPubState.courses, customValues
      };
      profile.address = montarEnderecoCompletoObj(profile);
      try {
        mostrarToast('🔒 Criptografando e enviando ficha...');
        await publicarNoInboxPortalPublico('FICHA_122', {
          circle: g('pfCircle') || 'Praça', rank, nomeGuerra: guerra, nomeCompleto: nome, nip,
          sectionRole: up(g('pfRole')), photoDataUrl: portalPubState.photoDataUrl, profile, pendingDocs: portalPubState.pendingDocs
        });
        document.getElementById('adestPublicHost').innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:30px 18px;border-color:#10b981;">
          <div style="font-size:2.4rem;">✅</div>
          <h2 style="margin:8px 0;color:#34d399;">Ficha Enviada com Sucesso!</h2>
          <p style="font-size:0.88rem;color:#d1fae5;line-height:1.45;">Obrigado, <b>${escapeHtml(rank)} ${escapeHtml(guerra)}</b>! Seus dados foram enviados${portalPubConfig?.rsaPublicKeyJwk ? ' com criptografia ponta a ponta 🔒' : ''} diretamente para a fila de conferência da <b>Seção CH-12.2</b>.</p>
        </div></div>`;
      } catch (e) {
        mostrarToast(`⚠️ Erro ao enviar: ${e?.message || e}`);
      }
    }

    async function enviarCadastroCapacitacaoPortal() {
      const g = id => (document.getElementById(id)?.value || '').trim();
      const circle = g('pCapCircle') || 'Praça';
      const rank = g('pCapRank').toUpperCase(), guerra = g('pCapGuerra').toUpperCase(), nome = g('pCapNome').toUpperCase(), nip = formatarMascaraNip(g('pCapNip')), phone = g('pCapPhone');
      if (!rank || !guerra || !nome) { mostrarToast('⚠️ Preencha Posto/Graduação, Nome de Guerra e Nome Completo.'); return; }
      if (!/^\d{2}\.\d{4}\.\d{2}$/.test(nip)) { mostrarToast('⚠️ Informe o NIP completo no formato 00.0000.00.'); return; }
      const tplId = g('pCapTpl') || (circle === 'Oficial' ? 'tpl_previsor' : 'tpl_supervisor');
      const tpl = (portalPubConfig?.templates || DEFAULT_ADEST_TEMPLATES).find(t => t.id === tplId) || DEFAULT_ADEST_TEMPLATES[0];
      const token = gerarTokenComNomeMilitar(rank, guerra);
      const nowIso = new Date().toISOString();
      const sheetObj = {
        token, rank, nomeGuerra: guerra, roleName: tpl.roleName, photoDataUrl: portalPubState.photoDataUrl || '',
        status: 'PREENCHENDO', supervisorNote: '',
        items: (tpl.items || []).map((it, i) => ({ id: it.id || ('it_' + i), group: it.group || 'Geral', text: it.text || '', done: false, instructor: '', date: '', note: '' })),
        createdAt: nowIso, submittedAt: '', reviewedAt: '', updatedAt: nowIso
      };
      try {
        mostrarToast('⏳ Gerando seu link pessoal de Capacitação...');
        await publicarEspelhoPapeletaNuvem(sheetObj);
        await publicarNoInboxPortalPublico('CAPACITACAO', {
          circle, rank, nomeGuerra: guerra, nomeCompleto: nome, nip, originSector: g('pCapOrigin'),
          photoDataUrl: portalPubState.photoDataUrl, templateId: tpl.id, sheetToken: token,
          profile: { phone }
        });
        const myUrl = obterUrlPublicaPapeleta(token);
        document.getElementById('adestPublicHost').innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:24px 16px;border-color:#10b981;display:flex;flex-direction:column;gap:12px;">
          <div style="font-size:2.3rem;">🎓</div>
          <h2 style="margin:0;color:#34d399;">Seu Link Pessoal de Capacitação está Pronto!</h2>
          <p style="margin:0;font-size:0.84rem;color:#d1fae5;line-height:1.45;"><b>${escapeHtml(rank)} ${escapeHtml(guerra)}</b> — seu cadastro já foi enviado para o Supervisor da CH-12.2 aprovar. Guarde este link ou salve na tela inicial do celular para ir marcando cada item ao longo das semanas:</p>
          <code style="font-size:0.76rem;word-break:break-all;background:rgba(0,0,0,0.35);padding:9px;border-radius:7px;color:#7dd3fc;">${escapeHtml(myUrl)}</code>
          <a class="adest-pub-btn" style="background:#10b981;color:#042f2e;text-decoration:none;display:block;padding:13px;" href="${escapeHtml(myUrl)}">📋 Abrir Minha Ficha de Capacitação Agora</a>
          <button type="button" class="adest-pub-btn" style="background:#0284c7;color:#fff;padding:10px;" onclick="copiarTexto('${escapeHtml(myUrl)}','🔗 Seu link pessoal foi copiado! Cole no seu bloco de notas ou WhatsApp.')">🔗 Copiar Meu Link Pessoal</button>
          <div style="font-size:0.75rem;color:#94a3b8;line-height:1.4;">💡 <b>Salvar na tela inicial:</b> depois de abrir sua ficha acima, toque no menu do navegador (⋮ no Android ou ⬆ no iPhone) e selecione <b>"Adicionar à tela inicial"</b>.</div>
        </div></div>`;
      } catch (e) {
        mostrarToast(`⚠️ Erro ao gerar link: ${e?.message || e}`);
      }
    }

    // --- ATUALIZAÇÃO DA FICHA INDIVIDUAL MOBILE (?ficha=TOKEN) + PROTEÇÃO OFICIAIS EM CURSOS/BUSCA A4 ---
    async function selecionarFotoFichaPublica(inputEl) {
      const f = inputEl?.files?.[0];
      if (!f || !secFichaPublicState) return;
      abrirEditorCropFoto(f, async dataUrl => {
        secFichaPublicState.photoDataUrl = dataUrl;
        secFichaPublicState.updatedAt = new Date().toISOString();
        renderizarFichaPublicaMobile('⏳ Salvando foto...');
        await salvarFichaPublicaAgora(false, false);
        mostrarToast('📷 Foto enquadrada e atualizada na sua ficha!');
      });
      setTimeout(() => { try { if (inputEl) inputEl.value = ''; } catch (e) {} }, 250);
    }

    function renderizarModalMatrizCursosSecao() {
      const box = document.getElementById('secCursosModalBody');
      if (!box) return;
      const q = (document.getElementById('secCursosSearch')?.value || '').trim().toLowerCase();
      const cat = document.getElementById('secCursosCat')?.value || 'ALL';
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      const lockedOff = secPeople.filter(p => militarEstaBloqueadoOficial(p)).length;
      const flat = [];
      secPeople.forEach(p => {
        if (militarEstaBloqueadoOficial(p)) return;
        const prof = garantirPerfilSecaoMilitar(p);
        (prof.courses || []).forEach(c => {
          if (cat !== 'ALL' && c.category !== cat) return;
          const hay = `${p.rank} ${p.nomeGuerra} ${c.name} ${c.category} ${c.institution} ${c.year}`.toLowerCase();
          if (q && !hay.includes(q)) return;
          flat.push({ p, c });
        });
      });
      const rows = flat.length ? flat.map(({ p, c }) => `
        <tr>
          <td><strong>${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}</strong><div style="font-size:0.68rem;color:var(--text-muted);">${escapeHtml(p.circle)}</div></td>
          <td><strong>${escapeHtml(c.name)}</strong></td>
          <td><span class="badge badge-info">${escapeHtml(c.category || 'Geral')}</span></td>
          <td>${escapeHtml(c.institution || '—')}</td>
          <td class="mono">${escapeHtml(c.year || '—')}${c.hours ? ` • ${escapeHtml(c.hours)}h` : ''}</td>
        </tr>`).join('') : `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:18px;">Nenhum curso encontrado com esse filtro.</td></tr>`;

      box.innerHTML = `
        ${lockedOff ? `<div style="font-size:0.75rem;color:#fbbf24;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.4);border-radius:7px;padding:7px 10px;">🔒 ${lockedOff} Oficial(is) oculto(s) por segurança. <button type="button" class="btn btn-xs btn-warn" onclick="exigirDesbloqueioOficiais(()=>renderizarModalMatrizCursosSecao())">🔓 Desbloquear Oficiais</button></div>` : ''}
        <div class="adest-toolbar">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <input id="secCursosSearch" class="inline-input" style="width:230px;" type="text" value="${escapeHtml(q)}" placeholder="🔍 Buscar curso, sigla ou militar..." oninput="renderizarModalMatrizCursosSecao()" />
            <select id="secCursosCat" class="inline-input" style="width:190px;" onchange="renderizarModalMatrizCursosSecao()">
              <option value="ALL" ${cat === 'ALL' ? 'selected' : ''}>Todas as categorias</option>
              ${SEC122_CURSO_CATS.map(ct => `<option value="${escapeHtml(ct)}" ${cat === ct ? 'selected' : ''}>${escapeHtml(ct)}</option>`).join('')}
            </select>
            <span class="badge badge-info">${flat.length} curso(s)</span>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-success" onclick="copiarRelatorioCursosSecao()">📋 Copiar Relatório</button>
            <button type="button" class="btn btn-xs btn-info" onclick="exportarCursosSecaoXlsx()">📊 Exportar .XLSX</button>
          </div>
        </div>
        <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
          <table class="data-table">
            <thead><tr><th>Militar (Antiguidade)</th><th>Curso / Qualificação</th><th>Categoria</th><th>OM / Instituição</th><th>Ano / CH</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    }

    function exportarCursosSecaoXlsx() {
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember && !militarEstaBloqueadoOficial(p));
      const rows = [
        ['MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA'],
        ['CH12.2 SEÇÃO DE SERVIÇO'],
        [`RELAÇÃO DE CURSOS E QUALIFICAÇÕES — Emitido em ${new Date().toLocaleString('pt-BR')}`],
        [],
        ['Militar', 'Círculo', 'Curso / Qualificação', 'Categoria', 'OM / Instituição', 'Ano', 'CH (h)']
      ];
      secPeople.forEach(p => {
        const crs = garantirPerfilSecaoMilitar(p).courses || [];
        if (!crs.length) rows.push([`${p.rank} ${p.nomeGuerra}`, p.circle, '—', '—', '—', '—', '—']);
        else crs.forEach(c => rows.push([`${p.rank} ${p.nomeGuerra}`, p.circle, c.name || '', c.category || '', c.institution || '', c.year || '', c.hours || '']));
      });
      baixarPlanilhaXlsxNativo(`Cursos_Secao_CH122_${formatDateISO(new Date())}.xlsx`, [{ name: 'Cursos CH12.2', rows }]);
      mostrarToast('📊 Planilha .XLSX de cursos com cabeçalho CH12.2 SEÇÃO DE SERVIÇO baixada!');
    }

    // =========================================================================
    // MÓDULO 30: SITREP DIÁRIO DAS 09:30 (?sitrep=1) + ALARME 09:30 +
    // PLANILHA ANUAL DE PRESENÇA & AUSÊNCIAS (HTML A4 + .XLSX REAL)
    // =========================================================================
    const SITREP_ROOM_PREFIX = 'smm-sitrep-';
    const SITREP_ALERT_SHOWN_KEY = 'smm_sitrep_alert_shown_date_v1';
    const SITREP_STATUS_OPTS = [
      { code: 'a bordo', label: 'A bordo', icon: '✅', cat: 'presente', isAway: false },
      { code: 'recesso', label: 'Recesso', icon: '🎄', cat: 'recesso', isAway: true, askReturn: true },
      { code: 'lic geral', label: 'LIC GERAL', icon: '🏛️', cat: 'lic_geral', isAway: true },
      { code: 'svc diurno', label: 'Svc Diurno (SMM)', icon: '☀️', cat: 'svc', isAway: false },
      { code: 'svc noturno', label: 'Svc Noturno (SMM)', icon: '🌙', cat: 'svc', isAway: false },
      { code: 'lic SMM', label: 'Lic SMM', icon: '🛌', cat: 'lic_smm', isAway: true },
      { code: 'férias', label: 'Férias', icon: '🏖️', cat: 'ferias', isAway: true, askReturn: true },
      { code: 'DST', label: 'DST (Destaque)', icon: '📍', cat: 'dst', isAway: true, askDetail: true, askReturn: true },
      { code: 'lic autorizada', label: 'Lic Autorizada', icon: '📝', cat: 'lic_outras', isAway: true, askReturn: true },
      { code: 'dispensa', label: 'Dispensa', icon: '🏠', cat: 'dispensa', isAway: true, askReturn: true },
      { code: 'lic maternidade', label: 'Lic Maternidade', icon: '👶', cat: 'lic_outras', isAway: true, askReturn: true },
      { code: 'lic paternidade', label: 'Lic Paternidade', icon: '👨‍🍼', cat: 'lic_outras', isAway: true, askReturn: true },
      { code: 'LTS', label: 'LTS (Saúde)', icon: '🏥', cat: 'lts', isAway: true, askReturn: true },
      { code: 'curso', label: 'Curso', icon: '🎓', cat: 'curso', isAway: true, askDetail: true, askReturn: true },
      { code: 'comissão', label: 'Comissão / Embarque', icon: '⚓', cat: 'curso', isAway: true, askDetail: true, askReturn: true },
      { code: 'licença', label: 'Licença (FDS)', icon: '📅', cat: 'folga', isAway: false },
      { code: 'outros', label: 'Outros', icon: '📌', cat: 'outros', isAway: false, askDetail: true }
    ];

    let sitrepUiSubMode = 'diario'; // 'diario' | 'planilha' | 'anual'
    let sitrepSelectedDate = formatDateISO(new Date());
    let sitrepShowReturnInMsg = false;
    let sitrepAnnualYear = new Date().getFullYear();
    let sitrepAnnualMonth = String(new Date().getMonth() + 1).padStart(2, '0'); // Abre no mês atual ('01'..'12' | 'ALL')
    let sitrepAnnualIncludeFuture = false;
    let sitrepLogSearch = '';
    let sitrepLogSource = 'ALL';
    let sitrepLogStatus = 'ALL';
    let sitrepPubState = { dateIso: formatDateISO(new Date()), roster: [], entries: {}, pickedId: '', headerText: '*Bom dia, SITREP do 122.*' };

    function garantirSitrepCfg() {
      if (!adestData.sitrepConfig || typeof adestData.sitrepConfig !== 'object') {
        adestData.sitrepConfig = { alertTime: '09:30', headerText: '*Bom dia, SITREP do 122.*', alarmEnabled: false };
      }
      if (adestData.sitrepConfig.alarmEnabled === undefined) adestData.sitrepConfig.alarmEnabled = false;
      if (!adestData.sitrepConfig.alertTime) adestData.sitrepConfig.alertTime = '09:30';
      if (!adestData.sitrepConfig.headerText) adestData.sitrepConfig.headerText = '*Bom dia, SITREP do 122.*';
      if (!adestData.sitrepDays || typeof adestData.sitrepDays !== 'object') adestData.sitrepDays = {};
      return adestData.sitrepConfig;
    }

    function ehFimDeSemanaIso(isoDate) {
      if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
      const [y, m, d] = isoDate.split('-').map(Number);
      const dow = new Date(y, m - 1, d).getDay();
      return dow === 0 || dow === 6;
    }

    function nomeDiaSemanaPt(isoDate) {
      if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
      const [y, m, d] = isoDate.split('-').map(Number);
      return ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'][new Date(y, m - 1, d).getDay()];
    }

    function somarDiasIso(isoDate, delta) {
      if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
      const [y, m, d] = isoDate.split('-').map(Number);
      const dt = new Date(y, m - 1, d + delta);
      return formatDateISO(dt);
    }

    function mapearTipoAfastamentoParaSitrep(typeRaw) {
      const t = String(typeRaw || '').toLowerCase();
      if (t.includes('recesso')) return 'recesso';
      if (t.includes('férias') || t.includes('ferias')) return 'férias';
      if (t.includes('dispensa')) return 'dispensa';
      if (t.includes('destaque') || t === 'dst') return 'DST';
      if (t.includes('maternidade')) return 'lic maternidade';
      if (t.includes('paternidade')) return 'lic paternidade';
      if (t.includes('lts') || t.includes('saúde') || t.includes('saude')) return 'LTS';
      if (t.includes('smm')) return 'lic SMM';
      if (t.includes('licen')) return 'lic autorizada';
      if (t.includes('curso')) return 'curso';
      if (t.includes('comiss')) return 'comissão';
      return 'dispensa';
    }

    function obterAusenciaProgramadaMilitarData(p, isoDate) {
      if (!p || !isoDate) return null;
      if (!militarEstaBloqueadoOficial(p)) {
        const pr = garantirPerfilSecaoMilitar(p);
        // 1. Plano anual de férias por etapas
        for (const vp of (pr.vacationPlans || [])) {
          for (const stg of (vp.stages || [])) {
            if (stg.startDate && stg.endDate && isoDate >= stg.startDate && isoDate <= stg.endDate) {
              return {
                status: 'férias',
                detail: '',
                label: 'férias',
                startDate: stg.startDate,
                endDate: stg.endDate,
                returnDate: somarDiasIso(stg.endDate, 1),
                source: 'ficha_ferias'
              };
            }
          }
        }
        // 2. Afastamentos / Licenças / Destaque cadastrados na ficha
        for (const a of (pr.absences || [])) {
          const ini = a.startDate || '';
          const fim = a.endDate || ini;
          if (ini && isoDate >= ini && isoDate <= fim) {
            const code = mapearTipoAfastamentoParaSitrep(a.type);
            const det = (code === 'DST' || code === 'curso' || code === 'comissão') ? String(a.notes || '').trim() : '';
            return {
              status: code,
              detail: det,
              label: det ? `${code} ${det}` : code,
              startDate: ini,
              endDate: fim,
              returnDate: somarDiasIso(fim, 1),
              source: 'ficha_afast'
            };
          }
        }
      }
      // 3. Afastamento multi-dia informado em SITREP anterior (com returnDate ainda futura)
      const daysObj = adestData.sitrepDays || {};
      const priorDates = Object.keys(daysObj).filter(k => k < isoDate).sort().reverse().slice(0, 60);
      for (const dk of priorDates) {
        const ent = daysObj[dk]?.entries?.[p.id];
        if (ent && ent.returnDate && isoDate < ent.returnDate) {
          const meta = SITREP_STATUS_OPTS.find(o => o.code === ent.status);
          if (meta && meta.isAway) {
            const det = String(ent.detail || '').trim();
            return {
              status: ent.status,
              detail: det,
              label: det ? `${ent.status} ${det}` : ent.status,
              startDate: dk,
              endDate: somarDiasIso(ent.returnDate, -1),
              returnDate: ent.returnDate,
              source: 'sitrep_anterior'
            };
          }
        }
      }
      return null;
    }

    function normalizarTokensGuerraEscalaSMM(txt) {
      let s = String(txt || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
      s = s.replace(/\([A-Z0-9\-]+\)/g, ' ').replace(/[*#()\[\]]+/g, ' ');
      s = s.replace(/\b(?:CMG|CF|CC|CT|1[º°]?T|2[º°]?T|GM|SO|[123][º°]?\s*SG|SG|CB|MN)(?:\s*-\s*[A-Z]{2})?\b/g, ' ');
      s = s.replace(/\s+/g, ' ').trim();
      if (!s) return [];
      const stop = new Set(['DE', 'DA', 'DO', 'DOS', 'DAS', 'T', 'S', 'O', 'R']);
      return s.split(/[^A-Z0-9]+/).filter(t => t && t.length >= 2 && !stop.has(t));
    }

    function nomeMilitarCasaComCelulaEscalaSMM(p, cellText, slotType) {
      if (!p || !cellText) return false;
      const circ = String(p.circle || '').toLowerCase();
      if (circ) {
        const isOf = /oficial/.test(circ);
        const isPr = /pra[cç]a/.test(circ);
        if (slotType === 'prev' && isPr && !isOf) return false;
        if (slotType !== 'prev' && isOf && !isPr) return false;
      }
      const pTokens = normalizarTokensGuerraEscalaSMM(p.nomeGuerra || p.fullName || '');
      if (!pTokens.length) return false;

      const allPeople = (typeof adestData !== 'undefined' && Array.isArray(adestData?.people)) ? adestData.people : [];
      const parts = String(cellText || '').split('/').map(x => x.trim()).filter(Boolean);
      for (const part of parts) {
        const cTokens = normalizarTokensGuerraEscalaSMM(part);
        if (!cTokens.length) continue;
        if (pTokens.length >= 2) {
          if (pTokens.every(pt => cTokens.includes(pt))) return true;
        } else {
          const tok = pTokens[0];
          if (cTokens.length === 1 && cTokens[0] === tok) return true;
          if (cTokens[0] === tok) {
            const homonimos = allPeople.filter(o => {
              if (!o || o.id === p.id) return false;
              const ot = normalizarTokensGuerraEscalaSMM(o.nomeGuerra || o.fullName || '');
              return ot[0] === tok;
            });
            if (!homonimos.length) return true;
          }
        }
      }
      return false;
    }

    function obterServicoEscalaMilitarDataSMM(p, isoDate) {
      if (!p || !isoDate) return null;
      const iso = String(isoDate).slice(0, 10);
      let row = (typeof state !== 'undefined' && Array.isArray(state?.schedule))
        ? state.schedule.find(r => r && r.date === iso)
        : null;
      if (!row && typeof sectionData !== 'undefined' && sectionData?.detalhesParsedByPeriod) {
        const dObj = sectionData.detalhesParsedByPeriod[iso.slice(0, 7)]?.days?.[iso];
        if (dObj) {
          row = {
            date: iso,
            noite: dObj.analistaNoite || '',
            dia: dObj.analistaDia || '',
            op: dObj.operador || '',
            prev: [dObj.previsor1, dObj.previsor2].filter(x => x && x !== '—').join(' / ')
          };
        }
      }
      if (!row) return null;
      if (nomeMilitarCasaComCelulaEscalaSMM(p, row.noite, 'noite')) return { code: 'svc noturno', funcao: 'Analista Noite (Escala SMM)' };
      if (nomeMilitarCasaComCelulaEscalaSMM(p, row.dia, 'dia')) return { code: 'svc diurno', funcao: 'Analista Dia (Escala SMM)' };
      if (nomeMilitarCasaComCelulaEscalaSMM(p, row.op, 'op')) return { code: 'svc diurno', funcao: 'Operador (Escala SMM)' };
      if (nomeMilitarCasaComCelulaEscalaSMM(p, row.prev, 'prev')) return { code: 'svc diurno', funcao: 'Previsor (Escala SMM)' };
      return null;
    }
    if (typeof globalThis !== 'undefined') {
      globalThis.normalizarTokensGuerraEscalaSMM = normalizarTokensGuerraEscalaSMM;
      globalThis.nomeMilitarCasaComCelulaEscalaSMM = nomeMilitarCasaComCelulaEscalaSMM;
      globalThis.obterServicoEscalaMilitarDataSMM = obterServicoEscalaMilitarDataSMM;
    }

    function ehDiaSemanaIso(isoDate) {
      if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return -1;
      const [y, m, d] = isoDate.split('-').map(Number);
      return new Date(y, m - 1, d).getDay();
    }

    function verificarLicSmmPosDomingoNoturnoSMM(p, isoDate) {
      if (!p || !isoDate || ehDiaSemanaIso(isoDate) !== 1) return false;
      const domIso = somarDiasIso(isoDate, -1);
      if (!domIso) return false;
      const domExplicit = adestData.sitrepDays?.[domIso]?.entries?.[p.id];
      if (domExplicit && domExplicit.status) {
        return domExplicit.status === 'svc noturno';
      }
      const domEsc = obterServicoEscalaMilitarDataSMM(p, domIso);
      return Boolean(domEsc && domEsc.code === 'svc noturno');
    }
    if (typeof globalThis !== 'undefined') globalThis.verificarLicSmmPosDomingoNoturnoSMM = verificarLicSmmPosDomingoNoturnoSMM;

    function obterSituacaoSitrepMilitarData(p, isoDate) {
      const dayRec = adestData.sitrepDays?.[isoDate];
      const explicit = dayRec?.entries?.[p.id];
      if (explicit && explicit.status) {
        const meta = explicit.status === 'folga'
          ? { cat: 'folga', isAway: false }
          : (SITREP_STATUS_OPTS.find(o => o.code === explicit.status) || SITREP_STATUS_OPTS[0]);
        const det = String(explicit.detail || '').trim();
        return {
          status: explicit.status,
          detail: det,
          label: det ? `${explicit.status} ${det}` : explicit.status,
          returnDate: explicit.returnDate || '',
          cat: meta.cat,
          isAway: meta.isAway,
          confirmed: true,
          unconfirmed: false,
          auto: false,
          source: explicit.source || 'manual',
          updatedAt: explicit.updatedAt || ''
        };
      }
      const prog = obterAusenciaProgramadaMilitarData(p, isoDate);
      if (prog) {
        const meta = SITREP_STATUS_OPTS.find(o => o.code === prog.status) || { cat: 'dispensa', isAway: true };
        return {
          status: prog.status,
          detail: prog.detail || '',
          label: prog.label,
          returnDate: prog.returnDate || '',
          endDate: prog.endDate || '',
          cat: meta.cat,
          isAway: true,
          confirmed: true,
          unconfirmed: false,
          auto: true,
          source: prog.source
        };
      }
      const escalaSvc = obterServicoEscalaMilitarDataSMM(p, isoDate);
      if (escalaSvc) {
        const meta = SITREP_STATUS_OPTS.find(o => o.code === escalaSvc.code) || { cat: 'svc', isAway: false };
        return {
          status: escalaSvc.code,
          detail: '',
          label: escalaSvc.code,
          returnDate: '',
          cat: meta.cat,
          isAway: false,
          confirmed: true,
          unconfirmed: false,
          auto: true,
          source: 'escala_smm',
          escalaFuncao: escalaSvc.funcao
        };
      }
      if (verificarLicSmmPosDomingoNoturnoSMM(p, isoDate)) {
        return {
          status: 'lic SMM',
          detail: '',
          label: 'lic SMM',
          returnDate: '',
          cat: 'lic_smm',
          isAway: true,
          confirmed: true,
          unconfirmed: false,
          auto: true,
          source: 'pos_svc_dom_noturno'
        };
      }
      if (ehFimDeSemanaIso(isoDate)) {
        return {
          status: 'licença',
          detail: '',
          label: 'licença',
          returnDate: '',
          cat: 'folga',
          isAway: false,
          confirmed: true,
          unconfirmed: false,
          auto: true,
          source: 'fim_de_semana'
        };
      }
      return {
        status: 'a bordo',
        detail: '',
        label: 'a bordo',
        returnDate: '',
        cat: 'presente',
        isAway: false,
        confirmed: false,
        unconfirmed: true,
        auto: true,
        source: 'padrao_0930'
      };
    }
    if (typeof globalThis !== 'undefined') globalThis.obterSituacaoSitrepMilitarData = obterSituacaoSitrepMilitarData;

    function obterSituacaoSitrepHojeMilitar(p) {
      return obterSituacaoSitrepMilitarData(p, formatDateISO(new Date()));
    }

    function calcularResumoSitrepHoje() {
      const today = formatDateISO(new Date());
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      let presentes = 0, afastados = 0, naoConfirmados = 0;
      secPeople.forEach(p => {
        const st = obterSituacaoSitrepMilitarData(p, today);
        if (st.isAway) afastados++;
        else presentes++;
        if (st.unconfirmed) naoConfirmados++;
      });
      return { total: secPeople.length, presentes, afastados, naoConfirmados };
    }

    function formatarNomeSitrepMilitar(p) {
      const rank = String(p.rank || '').trim();
      const guerra = String(p.nomeGuerra || '').trim();
      // Capitalização legível preservando acrônimos ou como cadastrado
      const niceGuerra = guerra ? (guerra === guerra.toUpperCase() && guerra.length > 2
        ? guerra.charAt(0).toUpperCase() + guerra.slice(1).toLowerCase()
        : guerra) : '';
      return `${rank} ${niceGuerra}`.trim();
    }

    function montarTextoSitrepDia(isoDate, incluirRetorno = sitrepShowReturnInMsg) {
      if (typeof montarTextoSitrepElaboradoV48 === 'function') {
        return montarTextoSitrepElaboradoV48(isoDate, incluirRetorno);
      }
      const cfg = garantirSitrepCfg();
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      const lines = [cfg.headerText || '*Bom dia, SITREP do 122.*'];
      secPeople.forEach(p => {
        const st = obterSituacaoSitrepMilitarData(p, isoDate);
        let txt = st.label || st.status || 'a bordo';
        if (incluirRetorno && st.isAway && st.returnDate) {
          txt += ` (retorno ${formatarDataBRCurta(st.returnDate)})`;
        }
        lines.push(`${formatarNomeSitrepMilitar(p)}: ${txt}`);
      });
      return lines.join('\n');
    }

    function aplicarEventoSitrepRealtime(row) {
      if (!row || !row.room_id) return;
      const dk = String(row.room_id || '').replace(SITREP_ROOM_PREFIX, '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dk)) return;
      const remoteEntries = row?.state_json?.entries;
      if (!remoteEntries || typeof remoteEntries !== 'object') return;
      garantirSitrepCfg();
      if (!adestData.sitrepDays[dk]) adestData.sitrepDays[dk] = { entries: {}, sentAt: '' };
      if (!adestData.sitrepDays[dk].entries) adestData.sitrepDays[dk].entries = {};
      const localEntries = adestData.sitrepDays[dk].entries;
      const novidades = [];
      Object.entries(remoteEntries).forEach(([pid, rEnt]) => {
        if (!rEnt || !rEnt.status) return;
        const lEnt = localEntries[pid];
        const rT = String(rEnt.updatedAt || '');
        const lT = String(lEnt?.updatedAt || '');
        if (!lEnt || (rT && (!lT || rT > lT))) {
          localEntries[pid] = { ...rEnt };
          const p = (adestData.people || []).find(x => x.id === pid);
          novidades.push(`${p ? `${p.rank} ${p.nomeGuerra}` : 'Militar'}: ${rEnt.status}${rEnt.detail ? ' ' + rEnt.detail : ''}`);
        }
      });
      if (novidades.length) {
        salvarAdestLocal();
        if (document.getElementById('sec122PanelSitrep')?.classList.contains('active')) renderizarPainelSitrepSecao();
        if (document.getElementById('secSubSecao122')?.classList.contains('active')) renderizarKpisSecaoCH122();
        mostrarToast(`📲 SITREP atualizado ao vivo (${formatarDataBRCurta(dk)}): ${novidades.join(' • ')}`);
        if (typeof tocarSomChat === 'function') tocarSomChat(false);
        if (sectionUnlocked && adestLoadedFromCloud && typeof salvarAdestNuvem === 'function') salvarAdestNuvem().catch(() => {});
        const todayIsoNow = formatDateISO(new Date());
        if (dk === todayIsoNow && !adestData.sitrepDays?.[todayIsoNow]?.sentAt && localStorage.getItem(SITREP_ALERT_SHOWN_KEY) !== todayIsoNow && !ehFimDeSemanaIso(todayIsoNow)) {
          const secRoster = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
          const pr = avaliarProntidaoSitrepSecaoInternaSMM(secRoster, todayIsoNow, new Date());
          if (pr.todosPreencheram && sectionUnlocked) {
            localStorage.setItem(SITREP_ALERT_SHOWN_KEY, todayIsoNow);
            abrirModalAlertaSitrep0930(todayIsoNow, true);
          }
        }
      }
    }

    async function sincronizarSitrepNuvem(onlyIsoDate = '', notificarNovos = false) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return 0;
      garantirSitrepCfg();
      try {
        const filter = onlyIsoDate
          ? `room_id=eq.${encodeURIComponent(SITREP_ROOM_PREFIX + onlyIsoDate)}`
          : `room_id=like.${encodeURIComponent(SITREP_ROOM_PREFIX + '%')}`;
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?${filter}&select=room_id,state_json,updated_at`, {
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
        });
        if (!r.ok) return 0;
        const rows = await r.json();
        let merged = 0;
        const novidades = [];
        for (const row of (rows || [])) {
          const dk = String(row.room_id || '').replace(SITREP_ROOM_PREFIX, '');
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dk)) continue;
          const remoteEntries = row?.state_json?.entries;
          if (!remoteEntries || typeof remoteEntries !== 'object') continue;
          if (!adestData.sitrepDays[dk]) adestData.sitrepDays[dk] = { entries: {}, sentAt: '' };
          if (!adestData.sitrepDays[dk].entries) adestData.sitrepDays[dk].entries = {};
          const localEntries = adestData.sitrepDays[dk].entries;
          Object.entries(remoteEntries).forEach(([pid, rEnt]) => {
            if (!rEnt || !rEnt.status) return;
            const lEnt = localEntries[pid];
            const rT = String(rEnt.updatedAt || '');
            const lT = String(lEnt?.updatedAt || '');
            if (!lEnt || (rT && (!lT || rT > lT))) {
              localEntries[pid] = { ...rEnt };
              merged++;
              if (rEnt.source === 'celular') {
                const p = (adestData.people || []).find(x => x.id === pid);
                novidades.push(`${p ? `${p.rank} ${p.nomeGuerra}` : 'Militar'} (${formatarDataBRCurta(dk)}): ${rEnt.status}`);
              }
            }
          });
        }
        if (merged > 0) {
          salvarAdestLocal();
          if (document.getElementById('sec122PanelSitrep')?.classList.contains('active')) renderizarPainelSitrepSecao();
          if (document.getElementById('secSubSecao122')?.classList.contains('active')) renderizarKpisSecaoCH122();
          if (notificarNovos && novidades.length) {
            mostrarToast(`📲 SITREP recebido do celular: ${novidades.slice(0, 3).join(' • ')}`);
            if (typeof tocarSomChat === 'function') tocarSomChat(false);
          }
          if (sectionUnlocked && adestLoadedFromCloud && typeof salvarAdestNuvem === 'function') salvarAdestNuvem().catch(() => {});
        }
        return merged;
      } catch (e) { return 0; }
    }

    async function publicarDiaSitrepNuvem(isoDate) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey || !isoDate) return false;
      const dayObj = adestData.sitrepDays?.[isoDate] || { entries: {} };
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
          body: JSON.stringify({
            room_id: SITREP_ROOM_PREFIX + isoDate,
            state_json: { dateIso: isoDate, entries: dayObj.entries || {}, updatedAt: new Date().toISOString() },
            cnpa_json: {},
            history_json: {},
            updated_by: 'sec122_sitrep_sup',
            updated_at: new Date().toISOString()
          })
        });
        return r.ok;
      } catch (e) { return false; }
    }

    async function atualizarStatusSitrepSupervisor(personId, newStatus, detail = null, returnDate = null) {
      garantirSitrepCfg();
      const dk = sitrepSelectedDate || formatDateISO(new Date());
      if (!adestData.sitrepDays[dk]) adestData.sitrepDays[dk] = { entries: {}, sentAt: '' };
      const prev = adestData.sitrepDays[dk].entries[personId] || {};
      const det = detail !== null ? String(detail).trim() : (newStatus === prev.status ? (prev.detail || '') : '');
      const ret = returnDate !== null ? String(returnDate).trim() : (newStatus === prev.status ? (prev.returnDate || '') : '');
      adestData.sitrepDays[dk].entries[personId] = {
        status: newStatus,
        detail: det,
        returnDate: ret,
        source: 'supervisor',
        updatedAt: new Date().toISOString()
      };
      renderizarPainelSitrepSecao();
      renderizarKpisSecaoCH122();
      await salvarAdestNuvem();
      await publicarDiaSitrepNuvem(dk);
    }

    async function confirmarTodosSitrepDia() {
      garantirSitrepCfg();
      const dk = sitrepSelectedDate || formatDateISO(new Date());
      if (!adestData.sitrepDays[dk]) adestData.sitrepDays[dk] = { entries: {}, sentAt: '' };
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      const nowIso = new Date().toISOString();
      secPeople.forEach(p => {
        if (!adestData.sitrepDays[dk].entries[p.id]) {
          const st = obterSituacaoSitrepMilitarData(p, dk);
          adestData.sitrepDays[dk].entries[p.id] = {
            status: st.status,
            detail: st.detail || '',
            returnDate: st.returnDate || '',
            source: 'confirmado_sup',
            updatedAt: nowIso
          };
        }
      });
      await salvarAdestNuvem();
      await publicarDiaSitrepNuvem(dk);
      renderizarPainelSitrepSecao();
      mostrarToast('✅ Todas as situações do dia foram confirmadas e gravadas no histórico anual!');
    }

    async function salvarConfigSitrepSecao() {
      const cfg = garantirSitrepCfg();
      cfg.alertTime = (document.getElementById('sitrepCfgTime')?.value || '09:30').trim();
      cfg.headerText = (document.getElementById('sitrepCfgHeader')?.value || '*Bom dia, SITREP do 122.*').trim();
      cfg.alarmEnabled = Boolean(document.getElementById('sitrepCfgAlarm')?.checked);
      await salvarAdestNuvem();
      renderizarPainelSitrepSecao();
      mostrarToast('💾 Configurações do SITREP salvas!');
    }

    async function marcarSitrepDiaEnviado(isoDate = sitrepSelectedDate) {
      garantirSitrepCfg();
      if (!adestData.sitrepDays[isoDate]) adestData.sitrepDays[isoDate] = { entries: {}, sentAt: '' };
      adestData.sitrepDays[isoDate].sentAt = new Date().toISOString();
      // Congela quem ainda estava no padrão a bordo para compor o histórico fiel do ano
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      secPeople.forEach(p => {
        if (!adestData.sitrepDays[isoDate].entries[p.id]) {
          const st = obterSituacaoSitrepMilitarData(p, isoDate);
          adestData.sitrepDays[isoDate].entries[p.id] = { status: st.status, detail: st.detail || '', returnDate: st.returnDate || '', source: st.source || 'padrao_0930', updatedAt: new Date().toISOString() };
        }
      });
      try { localStorage.setItem(SITREP_ALERT_SHOWN_KEY, isoDate); } catch (e) {}
      await salvarAdestNuvem();
      await publicarDiaSitrepNuvem(isoDate);
      renderizarPainelSitrepSecao();
    }

    function enviarSitrepDiaWhatsapp(isoDate = sitrepSelectedDate) {
      const msg = montarTextoSitrepDia(isoDate);
      abrirWhatsappUrl('', msg);
      marcarSitrepDiaEnviado(isoDate);
      mostrarToast('📲 SITREP aberto no WhatsApp e registrado no histórico anual!');
    }

    function aplicarRecessoTodosSitrepDia() {
      garantirSitrepCfg();
      const dk = sitrepSelectedDate || formatDateISO(new Date());
      const stInp = document.getElementById('sitrepRecessoStart');
      const endInp = document.getElementById('sitrepRecessoEnd');
      const noteInp = document.getElementById('sitrepRecessoNote');
      if (stInp) stInp.value = dk;
      if (endInp) endInp.value = dk;
      if (noteInp) noteInp.value = 'Recesso coletivo CH-12.2';
      const modal = document.getElementById('sitrepRecessoModal');
      if (modal) {
        modal.classList.add('open');
        return;
      }
      abrirInputInline('🎄 Aplicar Recesso para a Seção CH-12.2', 'Informe a data final do recesso (YYYY-MM-DD):', dk, async retVal => {
        const endIso = /^\d{4}-\d{2}-\d{2}$/.test(String(retVal || '').trim()) ? String(retVal).trim() : dk;
        await executarAplicacaoRecessoIntervaloV46(dk, endIso, 'Recesso coletivo CH-12.2');
      });
    }

    async function confirmarAplicarRecessoIntervaloV46() {
      const startIso = (document.getElementById('sitrepRecessoStart')?.value || '').trim();
      const endIso = (document.getElementById('sitrepRecessoEnd')?.value || startIso).trim();
      const note = (document.getElementById('sitrepRecessoNote')?.value || 'Recesso coletivo CH-12.2').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startIso) || !/^\d{4}-\d{2}-\d{2}$/.test(endIso) || endIso < startIso) {
        mostrarToast('⚠️ Informe datas válidas de início e término (término >= início).');
        return;
      }
      await executarAplicacaoRecessoIntervaloV46(startIso, endIso, note);
      fecharModal('sitrepRecessoModal');
    }

    async function aplicarLicGeralTodosSitrepDia(isoDate = sitrepSelectedDate) {
      garantirSitrepCfg();
      const dk = isoDate || formatDateISO(new Date());
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      if (!secPeople.length) {
        mostrarToast('⚠️ Nenhum militar cadastrado no Efetivo da Seção CH-12.2.');
        return;
      }
      if (!adestData.sitrepDays[dk]) adestData.sitrepDays[dk] = { entries: {}, sentAt: '' };
      if (!adestData.sitrepDays[dk].entries) adestData.sitrepDays[dk].entries = {};
      const nowIso = new Date().toISOString();
      let aplicados = 0;
      secPeople.forEach(p => {
        const curSit = obterSituacaoSitrepMilitarData(p, dk);
        if (curSit.cat === 'svc' || curSit.cat === 'ferias' || curSit.cat === 'lts' || curSit.status === 'lic maternidade' || curSit.status === 'lic paternidade') {
          return;
        }
        adestData.sitrepDays[dk].entries[p.id] = {
          status: 'lic geral',
          detail: '',
          returnDate: '',
          source: 'supervisor',
          updatedAt: nowIso
        };
        aplicados++;
      });
      await salvarAdestNuvem();
      await publicarDiaSitrepNuvem(dk);
      renderizarPainelSitrepSecao();
      renderizarKpisSecaoCH122();
      mostrarToast(`🏛️ LIC GERAL aplicada para ${aplicados} militar(es) em ${formatarDataBRCurta(dk)} (serviços e férias preservados).`);
    }
    if (typeof globalThis !== 'undefined') globalThis.aplicarLicGeralTodosSitrepDia = aplicarLicGeralTodosSitrepDia;

    async function executarAplicacaoRecessoIntervaloV46(startIso, endIso, note = '') {
      garantirSitrepCfg();
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      if (!secPeople.length) {
        mostrarToast('⚠️ Nenhum militar cadastrado no Efetivo da Seção CH-12.2.');
        return;
      }
      const nextWorkday = typeof somarDiasIso === 'function' ? somarDiasIso(endIso, 1) : endIso;
      const nowIso = new Date().toISOString();
      const daysList = [];
      let curIso = startIso;
      let guard = 0;
      while (curIso <= endIso && guard < 120) {
        daysList.push(curIso);
        curIso = typeof somarDiasIso === 'function' ? somarDiasIso(curIso, 1) : endIso + '9';
        guard++;
      }

      secPeople.forEach(p => {
        if (!p.secProfile || typeof p.secProfile !== 'object') p.secProfile = {};
        if (!Array.isArray(p.secProfile.absences)) p.secProfile.absences = [];
        const dup = p.secProfile.absences.some(a => a.type === 'Recesso' && a.startDate === startIso && a.endDate === endIso);
        if (!dup) {
          p.secProfile.absences.unshift({ id: 'abs_rec_' + Date.now() + '_' + Math.floor(Math.random() * 999), type: 'Recesso', startDate: startIso, endDate: endIso, notes: note });
        }
        daysList.forEach(dk => {
          if (!adestData.sitrepDays[dk]) adestData.sitrepDays[dk] = { entries: {}, sentAt: '' };
          const cur = adestData.sitrepDays[dk].entries[p.id];
          if (cur && (cur.status === 'svc diurno' || cur.status === 'svc noturno' || cur.status === 'férias')) return;
          adestData.sitrepDays[dk].entries[p.id] = {
            status: 'recesso',
            detail: note,
            returnDate: nextWorkday,
            source: 'supervisor',
            updatedAt: nowIso
          };
        });
      });

      await salvarAdestNuvem();
      await Promise.all(daysList.slice(0, 14).map(d => publicarDiaSitrepNuvem(d).catch(() => {})));
      renderizarPainelSitrepSecao();
      renderizarKpisSecaoCH122();
      if (typeof renderizarPainelSecaoCH122 === 'function') renderizarPainelSecaoCH122();
      mostrarToast(`🎄 Recesso aplicado para ${secPeople.length} militar(es) de ${formatarDataBRCurta(startIso)} a ${formatarDataBRCurta(endIso)}!`);
    }

    function coletarRegistrosOnlineSitrep() {
      garantirSitrepCfg();
      const peopleMap = new Map((adestData.people || []).map(p => [p.id, p]));
      const rows = [];
      Object.entries(adestData.sitrepDays || {}).forEach(([dk, dayObj]) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dk)) return;
        const entries = dayObj?.entries || {};
        Object.entries(entries).forEach(([pid, ent]) => {
          if (!ent || !ent.status) return;
          const p = peopleMap.get(pid);
          rows.push({
            dateIso: dk,
            dayName: nomeDiaSemanaPt(dk),
            timeStr: ent.updatedAt ? new Date(ent.updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—',
            updatedAt: ent.updatedAt || `${dk}T09:30:00Z`,
            personId: pid,
            militar: p ? `${p.rank} ${p.nomeGuerra}`.trim() : pid,
            circle: p?.circle || '—',
            status: ent.status,
            detail: ent.detail || '',
            returnDate: ent.returnDate || '',
            source: ent.source || 'supervisor'
          });
        });
      });
      rows.sort((a, b) => String(b.dateIso).localeCompare(String(a.dateIso)) || String(b.updatedAt).localeCompare(String(a.updatedAt)));
      return rows;
    }

    function montarHtmlPlanilhaOnlineSitrep() {
      const all = coletarRegistrosOnlineSitrep();
      const q = (sitrepLogSearch || '').trim().toLowerCase();
      const filtered = all.filter(r => {
        if (sitrepLogSource !== 'ALL' && r.source !== sitrepLogSource) return false;
        if (sitrepLogStatus !== 'ALL' && r.status !== sitrepLogStatus) return false;
        if (q && !`${r.militar} ${r.status} ${r.detail} ${formatarDataBRCurta(r.dateIso)}`.toLowerCase().includes(q)) return false;
        return true;
      });
      const trs = filtered.length ? filtered.map(r => {
        const srcBadge = r.source === 'celular'
          ? '<span class="badge badge-success">📱 Celular (?sitrep=1)</span>'
          : (r.source === 'supervisor' || r.source === 'confirmado_sup'
            ? '<span class="badge badge-info">💻 Supervisor</span>'
            : '<span class="badge">📅 Automático</span>');
        const stMeta = SITREP_STATUS_OPTS.find(o => o.code === r.status);
        return `<tr>
          <td class="mono"><b>${escapeHtml(formatarDataBRCurta(r.dateIso))}</b><div style="font-size:0.67rem;color:var(--text-muted);">${escapeHtml(r.dayName)}</div></td>
          <td class="mono">${escapeHtml(r.timeStr)}</td>
          <td><strong>${escapeHtml(r.militar)}</strong><div style="font-size:0.67rem;color:var(--text-muted);">${escapeHtml(r.circle)}</div></td>
          <td><strong>${stMeta ? stMeta.icon + ' ' : ''}${escapeHtml(r.status)}</strong>${r.detail ? ` <span class="badge">${escapeHtml(r.detail)}</span>` : ''}</td>
          <td class="mono">${r.returnDate ? escapeHtml(formatarDataBRCurta(r.returnDate)) : '—'}</td>
          <td>${srcBadge}</td>
        </tr>`;
      }).join('') : `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px;">Nenhum registro encontrado. Toda confirmação feita pelo link <code>?sitrep=1</code> no celular aparece aqui automaticamente em tempo real!</td></tr>`;

      return `<div class="gov-card" style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div>
            <strong style="color:var(--accent);font-size:0.88rem;">📑 Planilha Online de Registros do SITREP (Tempo Real)</strong>
            <div style="font-size:0.72rem;color:var(--text-muted);">Tudo que o pessoal preencher pelo link <code>?sitrep=1</code> no celular chega aqui automaticamente ao vivo e fica gravado na nuvem (${all.length} registro(s) no total).</div>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-info" onclick="exportarPlanilhaOnlineSitrepHtml()">🌐 Planilha HTML</button>
            <button type="button" class="btn btn-xs btn-success" onclick="exportarPlanilhaOnlineSitrepXlsx()">📊 Planilha .XLSX</button>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <input class="inline-input" style="width:210px;" type="text" placeholder="🔍 Filtrar por militar, data ou local..." value="${escapeHtml(sitrepLogSearch)}" oninput="sitrepLogSearch=this.value;renderizarPainelSitrepSecao()" />
          <select class="inline-input" style="width:170px;" onchange="sitrepLogStatus=this.value;renderizarPainelSitrepSecao()">
            <option value="ALL" ${sitrepLogStatus === 'ALL' ? 'selected' : ''}>Todas as situações</option>
            ${SITREP_STATUS_OPTS.map(o => `<option value="${escapeHtml(o.code)}" ${sitrepLogStatus === o.code ? 'selected' : ''}>${o.icon} ${escapeHtml(o.label)}</option>`).join('')}
          </select>
          <select class="inline-input" style="width:175px;" onchange="sitrepLogSource=this.value;renderizarPainelSitrepSecao()">
            <option value="ALL" ${sitrepLogSource === 'ALL' ? 'selected' : ''}>Todas as origens</option>
            <option value="celular" ${sitrepLogSource === 'celular' ? 'selected' : ''}>📱 Somente pelo Celular</option>
            <option value="supervisor" ${sitrepLogSource === 'supervisor' ? 'selected' : ''}>💻 Somente Supervisor</option>
          </select>
          <span class="badge badge-info">${filtered.length} linha(s)</span>
        </div>
        <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
          <table class="data-table">
            <thead><tr><th>Data / Dia</th><th>Hora</th><th>Militar</th><th>Situação / Local</th><th>Retorno</th><th>Origem</th></tr></thead>
            <tbody>${trs}</tbody>
          </table>
        </div>
      </div>`;
    }

    function exportarPlanilhaOnlineSitrepHtml() {
      const list = coletarRegistrosOnlineSitrep();
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;" />` : '';
      const trs = list.map((r, i) => `<tr><td style="text-align:center;">${i + 1}</td><td>${escapeHtml(formatarDataBRCurta(r.dateIso))} (${escapeHtml(r.dayName)})</td><td>${escapeHtml(r.timeStr)}</td><td><b>${escapeHtml(r.militar)}</b></td><td>${escapeHtml(r.status)}${r.detail ? ' ' + escapeHtml(r.detail) : ''}</td><td>${r.returnDate ? escapeHtml(formatarDataBRCurta(r.returnDate)) : '—'}</td><td>${r.source === 'celular' ? 'Celular (?sitrep=1)' : escapeHtml(r.source)}</td></tr>`).join('');
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>CH12.2 SEÇÃO DE SERVIÇO — Registros SITREP</title><style>body{font-family:Arial,sans-serif;margin:20px;color:#0f172a;}table{width:100%;border-collapse:collapse;font-size:12px;}th,td{border:1px solid #cbd5e1;padding:6px 8px;}th{background:#0f172a;color:#fff;}</style></head><body><div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:14px;">${crest}<div><div style="font-weight:800;font-size:14px;">MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA</div><div style="font-weight:900;font-size:15px;color:#0369a1;">CH12.2 SEÇÃO DE SERVIÇO</div><div style="font-size:12px;color:#475569;">REGISTROS ONLINE DE SITREP • Emitido em ${new Date().toLocaleString('pt-BR')}</div></div></div><table><thead><tr><th>#</th><th>Data</th><th>Hora</th><th>Militar</th><th>Situação</th><th>Retorno</th><th>Origem</th></tr></thead><tbody>${trs}</tbody></table></body></html>`;
      baixarArquivo(`Registros_Online_SITREP_CH122_${formatDateISO(new Date())}.html`, html, 'text/html;charset=utf-8');
      mostrarToast('🌐 Planilha HTML de registros online do SITREP baixada!');
    }

    function exportarPlanilhaOnlineSitrepXlsx() {
      const list = coletarRegistrosOnlineSitrep();
      const rows = [
        ['MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA'],
        ['CH12.2 SEÇÃO DE SERVIÇO'],
        [`REGISTROS ONLINE DE SITREP — Emitido em ${new Date().toLocaleString('pt-BR')}`],
        [],
        ['Data', 'Dia da Semana', 'Hora Registro', 'Militar', 'Círculo', 'Situação', 'Local / Detalhe', 'Data Retorno', 'Origem']
      ];
      list.forEach(r => rows.push([formatarDataBRCurta(r.dateIso), r.dayName, r.timeStr, r.militar, r.circle, r.status, r.detail, r.returnDate ? formatarDataBRCurta(r.returnDate) : '', r.source === 'celular' ? 'Celular (?sitrep=1)' : r.source]));
      baixarPlanilhaXlsxNativo(`Registros_Online_SITREP_CH122_${formatDateISO(new Date())}.xlsx`, [{ name: 'Registros SITREP', rows }]);
      mostrarToast('📊 Planilha .XLSX de registros online do SITREP baixada!');
    }

    function renderizarPainelSitrepSecao() {
      const box = document.getElementById('sec122PanelSitrep');
      if (!box) return;
      const cfg = garantirSitrepCfg();
      const topSwitch = `
        <div class="adest-toolbar" style="margin-bottom:10px;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="btn btn-sm ${sitrepUiSubMode === 'diario' ? 'btn-primary' : ''}" onclick="sitrepUiSubMode='diario';renderizarPainelSitrepSecao()">📋 SITREP Diário (09:30)</button>
            <button type="button" class="btn btn-sm ${sitrepUiSubMode === 'planilha' ? 'btn-primary' : ''}" onclick="sitrepUiSubMode='planilha';sincronizarSitrepNuvem().then(()=>renderizarPainelSitrepSecao())">📑 Planilha Online (Tempo Real)</button>
            <button type="button" class="btn btn-sm ${sitrepUiSubMode === 'anual' ? 'btn-primary' : ''}" onclick="sitrepUiSubMode='anual';renderizarPainelSitrepSecao()">📊 Planilha Mensal / Anual</button>
            <button type="button" class="btn btn-sm ${sitrepUiSubMode === 'stats' ? 'btn-primary' : ''}" onclick="sitrepUiSubMode='stats';renderizarPainelSitrepSecao()">📈 Relatório Estatístico</button>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-info" onclick="sincronizarSitrepNuvem('',true).then(n=>{renderizarPainelSitrepSecao();mostrarToast(n?'🔄 '+n+' resposta(s) recebida(s) do celular!':'☁️ SITREP atualizado.');})">🔄 Sincronizar Celulares</button>
            <button type="button" class="btn btn-xs" onclick="copiarTexto(obterUrlSitrepFixoSecao(),'📋 Link do SITREP (/sitrep/) copiado!')">🔗 Copiar Link SITREP</button>
            <a class="btn btn-xs" href="${escapeHtml(obterUrlSitrepFixoSecao())}" target="_blank" rel="noopener">↗ Testar Link Mobile</a>
          </div>
        </div>`;

      if (sitrepUiSubMode === 'planilha') {
        box.innerHTML = topSwitch + montarHtmlPlanilhaOnlineSitrep();
        return;
      }
      if (sitrepUiSubMode === 'anual') {
        box.innerHTML = topSwitch + montarHtmlPlanilhaAnualSitrep();
        return;
      }
      if (sitrepUiSubMode === 'stats') {
        box.innerHTML = topSwitch + montarHtmlRelatorioEstatisticoSitrepV46();
        return;
      }

      const dk = sitrepSelectedDate || formatDateISO(new Date());
      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);
      const isFds = ehFimDeSemanaIso(dk);
      const daySentAt = adestData.sitrepDays?.[dk]?.sentAt || '';
      const msgPronta = montarTextoSitrepDia(dk, sitrepShowReturnInMsg);
      const waOnline = typeof waBridgeState !== 'undefined' && waBridgeState?.connected;

      let cntConf = 0, cntAuto = 0, cntPend = 0;
      const rowsHtml = secPeople.length ? secPeople.map(p => {
        const st = obterSituacaoSitrepMilitarData(p, dk);
        const optMeta = SITREP_STATUS_OPTS.find(o => o.code === st.status) || SITREP_STATUS_OPTS[0];
        if (st.unconfirmed) cntPend++;
        else if (st.auto) cntAuto++;
        else cntConf++;

        const horaConf = st.updatedAt ? new Date(st.updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
        const badge = st.unconfirmed
          ? '<span class="badge badge-warn" title="Visível só para você — no SITREP sai limpo como a bordo">⚠️ Não confirmado</span>'
          : (st.source === 'celular'
            ? `<span class="badge badge-success">📱 Celular ${horaConf ? '(' + horaConf + ')' : ''}</span>`
            : (st.source === 'ficha_ferias' || st.source === 'ficha_afast'
              ? '<span class="badge badge-info">📅 Auto (Ficha)</span>'
              : (st.source === 'escala_smm'
                ? `<span class="badge badge-info" title="${escapeHtml(st.escalaFuncao || 'Escala SMM')}">⚓ Auto (Escala)</span>`
                : (st.source === 'pos_svc_dom_noturno'
                  ? '<span class="badge badge-info" title="Licença SMM após serviço noturno de domingo">🛌 Auto (Pós-Svc Dom)</span>'
                  : (st.source === 'sitrep_anterior'
                    ? '<span class="badge badge-info">📅 Auto (Retorno)</span>'
                    : (st.source === 'fim_de_semana'
                      ? '<span class="badge">📅 Licença (FDS)</span>'
                      : `<span class="badge badge-success">💻 Confirmado ${horaConf ? '(' + horaConf + ')' : ''}</span>`))))));

        const optsHtml = SITREP_STATUS_OPTS.map(o => `<option value="${escapeHtml(o.code)}" ${st.status === o.code ? 'selected' : ''}>${o.icon} ${escapeHtml(o.label)}</option>`).join('');
        const extraDetail = (optMeta.askDetail || st.detail)
          ? `<input class="inline-input" style="width:120px;font-size:0.74rem;" placeholder="${st.status === 'DST' ? 'Local (ex: CIASA)' : 'Detalhe'}" value="${escapeHtml(st.detail || '')}" onchange="atualizarStatusSitrepSupervisor('${escapeHtml(p.id)}','${escapeHtml(st.status)}',this.value,null)" />` : '';
        const extraRet = (optMeta.askReturn || st.returnDate)
          ? `<input class="inline-input" style="width:125px;font-size:0.73rem;" type="date" title="Data prevista de retorno" value="${escapeHtml(st.returnDate || '')}" onchange="atualizarStatusSitrepSupervisor('${escapeHtml(p.id)}','${escapeHtml(st.status)}',null,this.value)" />` : '';

        return `<tr>
          <td style="text-align:center;"><input type="checkbox" class="att-row-chk" value="${x.id}" aria-label="Selecionar atendimento de ${escapeHtml(x.requester)}" /></td>
          <td>
            <div style="display:flex;align-items:center;gap:7px;">
              ${htmlAvatarMilitar(p.photoDataUrl, p.nomeGuerra)}
              <div>
                <strong>${escapeHtml(p.rank)} ${escapeHtml(p.nomeGuerra)}</strong>
                <div style="font-size:0.68rem;color:var(--text-muted);">${escapeHtml(p.circle)}${p.sectionRole ? ` • ${escapeHtml(p.sectionRole)}` : ''}</div>
              </div>
            </div>
          </td>
          <td>
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              <select class="inline-input" style="width:175px;font-weight:700;" onchange="atualizarStatusSitrepSupervisor('${escapeHtml(p.id)}',this.value)">${optsHtml}</select>
              ${extraDetail}
              ${extraRet}
            </div>
          </td>
          <td>${badge}${st.returnDate ? `<div style="font-size:0.68rem;color:var(--text-muted);margin-top:2px;">Retorno: <b>${escapeHtml(formatarDataBRCurta(st.returnDate))}</b></div>` : ''}</td>
        </tr>`;
      }).join('') : `<tr><td colspan="3" style="text-align:center;color:var(--text-muted);padding:20px;">Cadastre os militares da <b>Seção CH-12.2</b> na aba Efetivo para montar o SITREP automaticamente.</td></tr>`;

      box.innerHTML = `${topSwitch}
        <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:12px;align-items:start;">
          <!-- TABELA INTERATIVA DO DIA -->
          <div class="gov-card" style="display:flex;flex-direction:column;gap:9px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
                <strong style="color:var(--accent);font-size:0.86rem;">📅 Data do SITREP:</strong>
                <input type="date" class="inline-input" style="width:150px;" value="${escapeHtml(dk)}" onchange="sitrepSelectedDate=this.value;sincronizarSitrepNuvem(this.value).then(()=>renderizarPainelSitrepSecao())" />
                <span class="badge ${isFds ? 'badge-warn' : 'badge-info'}">${escapeHtml(nomeDiaSemanaPt(dk))}${isFds ? ' (FDS — padrão licença, exceto Svc SMM)' : ' (Dia útil — padrão a bordo)'}</span>
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button type="button" class="btn btn-xs btn-info" style="font-weight:800;" onclick="aplicarLicGeralTodosSitrepDia()" title="Marcar LIC GERAL para toda a Seção neste dia (preserva quem está de serviço ou férias)">🏛️ LIC GERAL (Todos)</button>
                <button type="button" class="btn btn-xs btn-warn" onclick="aplicarRecessoTodosSitrepDia()">🎄 Aplicar Recesso p/ Todos</button>
                <button type="button" class="btn btn-xs btn-success" onclick="confirmarTodosSitrepDia()">✅ Confirmar Todos</button>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:0.74rem;">
              <span class="badge badge-success">✅ ${cntConf} confirmado(s)</span>
              <span class="badge badge-info">📅 ${cntAuto} automático(s)</span>
              ${cntPend ? `<span class="badge badge-warn">⚠️ ${cntPend} não confirmado(s) → sai "a bordo"</span>` : ''}
              ${daySentAt ? `<span class="badge badge-success">📤 Enviado às ${new Date(daySentAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>` : ''}
            </div>
            <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
              <table class="data-table">
                <thead><tr><th>Militar (Antiguidade)</th><th>Situação / Local / Retorno</th><th>Status</th></tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
          </div>

          <!-- PRÉ-VISUALIZAÇÃO DA MENSAGEM PRONTA + ALARME 09:30 -->
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="gov-card" style="display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="color:#10b981;font-size:0.86rem;">📲 Mensagem Pronta p/ WhatsApp (09:30)</strong>
                <label style="font-size:0.72rem;display:flex;align-items:center;gap:4px;cursor:pointer;">
                  <input type="checkbox" ${sitrepShowReturnInMsg ? 'checked' : ''} onchange="sitrepShowReturnInMsg=this.checked;renderizarPainelSitrepSecao()" /> Mostrar data de retorno
                </label>
              </div>
              <textarea id="sitrepMsgPreview" class="notes-area mono" style="min-height:220px;font-size:0.82rem;line-height:1.5;background:#0f172a;color:#f8fafc;border:1.5px solid #38bdf8;">${escapeHtml(msgPronta)}</textarea>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${waOnline ? `<button type="button" class="btn btn-sm btn-success" style="flex:1;font-weight:800;" onclick="enviarViaWhatsappFixoFila('sitrep',document.getElementById('sitrepMsgPreview').value,'${escapeHtml(dk)}')">🤖 Disparar pelo WhatsApp Fixo</button>` : ''}
                <button type="button" class="btn btn-sm ${waOnline ? 'btn-primary' : 'btn-success'}" style="flex:1;font-weight:800;" onclick="enviarSitrepDiaWhatsapp('${escapeHtml(dk)}')">📲 Enviar no WhatsApp (1 Clique)</button>
                <button type="button" class="btn btn-sm btn-info" onclick="copiarTexto(document.getElementById('sitrepMsgPreview').value,'📋 SITREP copiado!')">📋 Copiar</button>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-xs btn-primary" style="flex:1;font-weight:800;" onclick="if(typeof copiarOuBaixarCartaoSitrepPngV48==='function')copiarOuBaixarCartaoSitrepPngV48(false)" title="Gera cartão PNG oficial com Brasão da Seção CH-12.2 e copia para colar no WhatsApp">🖼️ Copiar Cartão PNG (Brasão)</button>
                <button type="button" class="btn btn-xs" style="font-weight:800;" onclick="if(typeof copiarOuBaixarCartaoSitrepPngV48==='function')copiarOuBaixarCartaoSitrepPngV48(true)" title="Baixa imagem PNG oficial do SITREP">⬇️ Baixar PNG</button>
              </div>
            </div>

            <div class="gov-card" style="display:flex;flex-direction:column;gap:7px;">
              <strong style="color:var(--accent);font-size:0.82rem;">⏰ Alarme Diário &amp; Cabeçalho do SITREP</strong>
              <div style="display:grid;grid-template-columns:120px 1fr;gap:7px;align-items:end;">
                <div class="field"><label>Horário Alarme</label><input id="sitrepCfgTime" class="mono" type="text" data-smm-time="hhmm" inputmode="numeric" maxlength="5" placeholder="HH:MM" value="${escapeHtml(cfg.alertTime || '09:30')}" /></div>
                <div class="field"><label>Cabeçalho da Mensagem</label><input id="sitrepCfgHeader" type="text" value="${escapeHtml(cfg.headerText || '*Bom dia, SITREP do 122.*')}" /></div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <label style="font-size:0.75rem;display:flex;align-items:center;gap:5px;cursor:pointer;">
                  <input id="sitrepCfgAlarm" type="checkbox" ${cfg.alarmEnabled !== false ? 'checked' : ''} /> Avisar automaticamente às ${escapeHtml(cfg.alertTime || '09:30')} (dias úteis)
                </label>
                <button type="button" class="btn btn-xs btn-primary" onclick="salvarConfigSitrepSecao()">💾 Salvar</button>
              </div>
            </div>
          </div>
        </div>`;
    }

    // --- PLANILHA MENSAL / ANUAL DE PRESENÇA & AUSÊNCIAS (CÁLCULO + GRADE DIÁRIA + HTML + .XLSX) ---
    function calcularPlanilhaAnualSitrep(year = sitrepAnnualYear, monthFilter = sitrepAnnualMonth, includeFuture = sitrepAnnualIncludeFuture) {
      const y = Number(year) || new Date().getFullYear();
      const todayIso = formatDateISO(new Date());
      const mStart = monthFilter === 'ALL' ? 1 : Number(monthFilter);
      const mEnd = monthFilter === 'ALL' ? 12 : Number(monthFilter);
      const startDt = new Date(y, mStart - 1, 1);
      const endDtRaw = new Date(y, mEnd, 0);
      const startIso = formatDateISO(startDt);
      const endRawIso = formatDateISO(endDtRaw);
      const isEntirelyFuture = !includeFuture && startIso > todayIso;
      const endIsoLimit = includeFuture
        ? endRawIso
        : (endRawIso > todayIso ? todayIso : endRawIso);

      const allDates = [];
      if (!isEntirelyFuture) {
        for (let d = new Date(startDt); formatDateISO(d) <= endIsoLimit; d.setDate(d.getDate() + 1)) {
          allDates.push(formatDateISO(d));
        }
      }

      const secPeople = obterPessoasOrdenadasAdest().filter(p => p.isSectionMember);

      // Afastamentos programados em datas futuras (nunca conta "A Bordo" em dias que ainda não ocorreram!)
      const futureScheduled = { ferias: 0, recesso: 0, licOutras: 0, total: 0, items: [] };
      const futStartIso = startIso > todayIso ? startIso : somarDiasIso(todayIso, 1);
      if (futStartIso <= endRawIso && secPeople.length) {
        const [fsY, fsM, fsD] = futStartIso.split('-').map(Number);
        const futSet = new Map();
        for (let d = new Date(fsY, fsM - 1, fsD); formatDateISO(d) <= endRawIso; d.setDate(d.getDate() + 1)) {
          const iso = formatDateISO(d);
          secPeople.forEach(p => {
            const explicit = adestData.sitrepDays?.[iso]?.entries?.[p.id];
            const prog = obterAusenciaProgramadaMilitarData(p, iso);
            const stCode = explicit?.status || prog?.status || '';
            if (!stCode || stCode === 'a bordo' || stCode === 'folga' || stCode === 'licença') return;
            futureScheduled.total++;
            if (stCode === 'férias') futureScheduled.ferias++;
            else if (stCode === 'recesso') futureScheduled.recesso++;
            else futureScheduled.licOutras++;
            const key = `${p.id}|${stCode}`;
            if (!futSet.has(key)) {
              futSet.set(key, { militar: `${p.rank} ${p.nomeGuerra}`.trim(), status: stCode, count: 0, firstDate: iso, lastDate: iso });
            }
            const agg = futSet.get(key);
            agg.count++;
            agg.lastDate = iso;
          });
        }
        futureScheduled.items = Array.from(futSet.values());
      }

      const summary = secPeople.map(p => {
        const rec = {
          person: p,
          militar: `${p.rank} ${p.nomeGuerra}`.trim(),
          circle: p.circle || 'Praça',
          aBordo: 0,
          svcSmm: 0,
          recesso: 0,
          licGeral: 0,
          licSmm: 0,
          ferias: 0,
          dispensa: 0,
          dst: 0,
          licOutras: 0,
          lts: 0,
          cursoCom: 0,
          folgaFds: 0,
          totalAusencias: 0,
          diasUteis: 0,
          pctPresenca: null
        };
        allDates.forEach(iso => {
          const fds = ehFimDeSemanaIso(iso);
          if (!fds) rec.diasUteis++;
          const st = obterSituacaoSitrepMilitarData(p, iso);
          if (st.cat === 'svc') rec.svcSmm++;
          else if (st.cat === 'presente') rec.aBordo++;
          else if (st.cat === 'recesso') { rec.recesso++; }
          else if (st.cat === 'lic_geral') { rec.licGeral++; }
          else if (st.cat === 'lic_smm') { rec.licSmm++; rec.totalAusencias++; }
          else if (st.cat === 'ferias') { rec.ferias++; rec.totalAusencias++; }
          else if (st.cat === 'dispensa') { rec.dispensa++; rec.totalAusencias++; }
          else if (st.cat === 'dst') { rec.dst++; rec.totalAusencias++; }
          else if (st.cat === 'lic_outras') { rec.licOutras++; rec.totalAusencias++; }
          else if (st.cat === 'lts') { rec.lts++; rec.totalAusencias++; }
          else if (st.cat === 'curso') { rec.cursoCom++; rec.totalAusencias++; }
          else rec.folgaFds++;
        });
        const denom = rec.aBordo + rec.svcSmm + rec.totalAusencias;
        rec.pctPresenca = (allDates.length > 0 && denom > 0)
          ? Math.round(((rec.aBordo + rec.svcSmm) / denom) * 100)
          : null;
        return rec;
      });

      const periodLabel = allDates.length
        ? `${formatarDataBRCurta(allDates[0])} a ${formatarDataBRCurta(allDates[allDates.length - 1])}`
        : `Período futuro (${formatarDataBRCurta(startIso)} a ${formatarDataBRCurta(endRawIso)}) — 0 dias decorridos`;

      return { year: y, monthFilter, isEntirelyFuture, futureScheduled, allDates, summary, periodLabel };
    }
    if (typeof globalThis !== 'undefined') globalThis.calcularPlanilhaAnualSitrep = calcularPlanilhaAnualSitrep;

    const SITREP_SIGLAS_GRADE_V50 = {
      'a bordo': { sig: 'AB', cor: '#10b981', bg: 'rgba(16,185,129,0.16)' },
      'svc diurno': { sig: 'SD', cor: '#38bdf8', bg: 'rgba(56,189,248,0.18)' },
      'svc noturno': { sig: 'SN', cor: '#818cf8', bg: 'rgba(129,140,248,0.20)' },
      'lic SMM': { sig: 'LS', cor: '#c084fc', bg: 'rgba(192,132,252,0.18)' },
      'lic geral': { sig: 'LG', cor: '#22d3ee', bg: 'rgba(34,211,238,0.16)' },
      'recesso': { sig: 'RC', cor: '#34d399', bg: 'rgba(52,211,153,0.15)' },
      'férias': { sig: 'FR', cor: '#fbbf24', bg: 'rgba(251,191,36,0.18)' },
      'dispensa': { sig: 'DP', cor: '#fb923c', bg: 'rgba(251,146,60,0.18)' },
      'DST': { sig: 'DS', cor: '#f472b6', bg: 'rgba(244,114,182,0.18)' },
      'LTS': { sig: 'LT', cor: '#f87171', bg: 'rgba(248,113,113,0.20)' },
      'lic autorizada': { sig: 'LA', cor: '#facc15', bg: 'rgba(250,204,21,0.15)' },
      'lic maternidade': { sig: 'LM', cor: '#f472b6', bg: 'rgba(244,114,182,0.16)' },
      'lic paternidade': { sig: 'LP', cor: '#60a5fa', bg: 'rgba(96,165,250,0.16)' },
      'curso': { sig: 'CR', cor: '#a78bfa', bg: 'rgba(167,139,250,0.16)' },
      'comissão': { sig: 'CM', cor: '#38bdf8', bg: 'rgba(56,189,248,0.16)' },
      'licença': { sig: 'LI', cor: '#94a3b8', bg: 'rgba(148,163,184,0.12)' },
      'folga': { sig: 'LI', cor: '#94a3b8', bg: 'rgba(148,163,184,0.12)' },
      'outros': { sig: 'OT', cor: '#cbd5e1', bg: 'rgba(203,213,225,0.12)' }
    };

    function montarHtmlPlanilhaAnualSitrep() {
      const res = calcularPlanilhaAnualSitrep(sitrepAnnualYear, sitrepAnnualMonth, sitrepAnnualIncludeFuture);
      const curY = new Date().getFullYear();
      const years = [curY - 1, curY, curY + 1];
      const meses = [['ALL', 'Ano Completo'], ['01', 'Janeiro'], ['02', 'Fevereiro'], ['03', 'Março'], ['04', 'Abril'], ['05', 'Maio'], ['06', 'Junho'], ['07', 'Julho'], ['08', 'Agosto'], ['09', 'Setembro'], ['10', 'Outubro'], ['11', 'Novembro'], ['12', 'Dezembro']];
      const nomeMesSel = (meses.find(m => m[0] === res.monthFilter) || ['', 'Ano'])[1];

      const rows = res.summary.length ? res.summary.map(r => `<tr>
        <td><strong>${escapeHtml(r.militar)}</strong><div style="font-size:0.67rem;color:var(--text-muted);">${escapeHtml(r.circle)}</div></td>
        <td class="mono" style="text-align:center;color:#10b981;font-weight:800;">${r.aBordo}</td>
        <td class="mono" style="text-align:center;color:#38bdf8;font-weight:800;">${r.svcSmm}</td>
        <td class="mono" style="text-align:center;color:#34d399;font-weight:700;">${r.recesso}</td>
        <td class="mono" style="text-align:center;color:#22d3ee;font-weight:700;">${r.licGeral}</td>
        <td class="mono" style="text-align:center;">${r.licSmm}</td>
        <td class="mono" style="text-align:center;color:#fbbf24;">${r.ferias}</td>
        <td class="mono" style="text-align:center;">${r.dispensa}</td>
        <td class="mono" style="text-align:center;">${r.dst}</td>
        <td class="mono" style="text-align:center;">${r.licOutras}</td>
        <td class="mono" style="text-align:center;color:${r.lts ? '#f87171' : 'inherit'};">${r.lts}</td>
        <td class="mono" style="text-align:center;">${r.cursoCom}</td>
        <td class="mono" style="text-align:center;font-weight:900;color:${r.totalAusencias ? '#fb923c' : 'var(--text-muted)'};">${r.totalAusencias}</td>
        <td class="mono" style="text-align:center;">${r.folgaFds}</td>
        <td class="mono" style="text-align:center;font-weight:800;">${r.pctPresenca != null ? r.pctPresenca + '%' : '—'}</td>
      </tr>`).join('') : `<tr><td colspan="15" style="text-align:center;color:var(--text-muted);padding:20px;">Nenhum militar cadastrado na Seção CH-12.2.</td></tr>`;

      const futureBanner = (res.allDates.length === 0)
        ? `<div style="background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.40);border-radius:8px;padding:10px 12px;font-size:0.77rem;">
            <strong>⏳ Este período (${escapeHtml(nomeMesSel)} / ${res.year}) ainda não começou</strong> (hoje é <b>${escapeHtml(formatarDataBRCurta(formatDateISO(new Date())))}</b>) — <b>0 dias decorridos</b>.
            ${res.futureScheduled.total > 0
              ? `<div style="margin-top:5px;color:#fcd34d;">📅 <b>Afastamentos já programados para ${res.year}:</b> ${res.futureScheduled.items.slice(0, 6).map(x => `${escapeHtml(x.militar)} (${escapeHtml(x.status)}: ${x.count}d de ${formatarDataBRCurta(x.firstDate)} a ${formatarDataBRCurta(x.lastDate)})`).join(' • ')}</div>`
              : `<div style="margin-top:3px;color:var(--text-muted);">Os dias úteis e finais de semana passam a ser contabilizados automaticamente a partir do dia 1º do período.</div>`}
          </div>`
        : '';

      let dailyGridHtml = '';
      if (res.monthFilter !== 'ALL' && res.allDates.length > 0 && res.summary.length > 0) {
        const dayHeaders = res.allDates.map(iso => `<th style="text-align:center;min-width:28px;font-size:0.66rem;padding:4px 2px;" title="${escapeHtml(nomeDiaSemanaPt(iso))} (${escapeHtml(formatarDataBRCurta(iso))})">${iso.slice(8, 10)}</th>`).join('');
        const gridRows = res.summary.map(r => {
          const cells = res.allDates.map(iso => {
            const st = obterSituacaoSitrepMilitarData(r.person, iso);
            const metaSig = SITREP_SIGLAS_GRADE_V50[st.status] || { sig: '?', cor: '#cbd5e1', bg: 'rgba(148,163,184,0.12)' };
            return `<td style="text-align:center;padding:3px 2px;background:${metaSig.bg};color:${metaSig.cor};font-weight:800;font-size:0.67rem;cursor:pointer;" title="${escapeHtml(r.militar)} em ${escapeHtml(formatarDataBRCurta(iso))}: ${escapeHtml(st.label || st.status)} (clique para editar no SITREP Diário)" onclick="sitrepSelectedDate='${iso}';sitrepUiSubMode='diario';renderizarPainelSitrepSecao()">${metaSig.sig}</td>`;
          }).join('');
          return `<tr><td style="white-space:nowrap;font-size:0.74rem;font-weight:700;position:sticky;left:0;background:var(--bg-card);z-index:1;">${escapeHtml(r.militar)}</td>${cells}</tr>`;
        }).join('');
        dailyGridHtml = `
          <div style="border-top:1px solid var(--border);padding-top:10px;display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:0.82rem;color:var(--accent);">🗓️ Acompanhamento Diário — ${escapeHtml(nomeMesSel)}/${res.year} (clique em qualquer dia para ajustar)</strong>
              <span style="font-size:0.69rem;color:var(--text-muted);"><b>AB</b>: A bordo • <b>SD</b>: Svc Diurno • <b>SN</b>: Svc Noturno • <b>LI</b>: Licença FDS • <b>LS</b>: Lic SMM • <b>LG</b>: LIC GERAL • <b>FR</b>: Férias • <b>RC</b>: Recesso</span>
            </div>
            <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
              <table class="data-table"><thead><tr><th style="position:sticky;left:0;z-index:2;background:var(--bg-elev);">Militar</th>${dayHeaders}</tr></thead><tbody>${gridRows}</tbody></table>
            </div>
          </div>`;
      }

      return `<div class="gov-card" style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
            <strong style="color:var(--accent);font-size:0.86rem;">📊 Planilha Mensal / Anual de Presença &amp; Ausências — CH-12.2</strong>
            <select class="inline-input" style="width:92px;" onchange="sitrepAnnualYear=Number(this.value);renderizarPainelSitrepSecao()">
              ${years.map(y => `<option value="${y}" ${y === res.year ? 'selected' : ''}>${y}</option>`).join('')}
            </select>
            <select class="inline-input" style="width:140px;" onchange="sitrepAnnualMonth=this.value;renderizarPainelSitrepSecao()">
              ${meses.map(([k, lbl]) => `<option value="${k}" ${k === res.monthFilter ? 'selected' : ''}>${lbl}</option>`).join('')}
            </select>
            <label style="font-size:0.72rem;display:flex;align-items:center;gap:4px;cursor:pointer;">
              <input type="checkbox" ${sitrepAnnualIncludeFuture ? 'checked' : ''} onchange="sitrepAnnualIncludeFuture=this.checked;renderizarPainelSitrepSecao()" /> Incluir dias futuros
            </label>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-info" onclick="exportarPlanilhaAnualSitrepHtml()">🌐 Planilha HTML</button>
            <button type="button" class="btn btn-xs btn-success" onclick="exportarPlanilhaAnualSitrepXlsx()">📊 Planilha .XLSX</button>
            <button type="button" class="btn btn-xs btn-primary" onclick="imprimirPlanilhaAnualSitrepA4()">🖨️ Imprimir A4</button>
          </div>
        </div>
        <div style="font-size:0.73rem;color:var(--text-muted);">
          Período contabilizado: <b>${escapeHtml(res.periodLabel)}</b> (${res.allDates.length} dia(s) decorridos). FDS sem serviço = <b>Licença (FDS)</b>; Segunda pós-Svc Noturno de domingo = <b>Lic SMM</b> automática; <b>Recesso</b> e <b>LIC GERAL</b> não penalizam a presença.
        </div>
        ${futureBanner}
        <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Militar</th><th>A Bordo</th><th>Svc SMM</th><th>Recesso</th><th>LIC GERAL</th><th>Lic SMM</th><th>Férias</th><th>Dispensa</th><th>DST</th><th>Licenças</th><th>LTS</th><th>Curso/Com.</th><th>Total Ausênc.</th><th>Licença FDS</th><th>% Pres.</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        ${dailyGridHtml}
      </div>`;
    }

    function montarHtmlRelatorioEstatisticoSitrepV46() {
      const res = calcularPlanilhaAnualSitrep(sitrepAnnualYear, sitrepAnnualMonth, sitrepAnnualIncludeFuture);
      const curY = new Date().getFullYear();
      const years = [curY - 1, curY, curY + 1];
      const meses = [['ALL', 'Ano Completo'], ['01', 'Janeiro'], ['02', 'Fevereiro'], ['03', 'Março'], ['04', 'Abril'], ['05', 'Maio'], ['06', 'Junho'], ['07', 'Julho'], ['08', 'Agosto'], ['09', 'Setembro'], ['10', 'Outubro'], ['11', 'Novembro'], ['12', 'Dezembro']];
      const nomeMesSel = (meses.find(m => m[0] === res.monthFilter) || ['', 'Ano'])[1];
      const lblPeriodoTitulo = res.monthFilter === 'ALL' ? `${res.year}` : `${nomeMesSel}/${res.year}`;
      const sm = res.summary || [];
      const sumField = k => sm.reduce((acc, r) => acc + (Number(r[k]) || 0), 0);
      const totABordo = sumField('aBordo');
      const totSvc = sumField('svcSmm');
      const totFerias = sumField('ferias');
      const totRecesso = sumField('recesso');
      const totLicGeral = sumField('licGeral');
      const totOutrasAfast = sumField('licSmm') + sumField('dispensa') + sumField('dst') + sumField('licOutras') + sumField('lts') + sumField('cursoCom');
      const totAusencias = sumField('totalAusencias');
      const comBase = sm.filter(r => r.pctPresenca != null);
      const avgPres = comBase.length ? (comBase.reduce((a, r) => a + r.pctPresenca, 0) / comBase.length).toFixed(1) : '—';

      const chCat = (res.allDates.length > 0 && typeof renderSvgGroupedBarChart === 'function') ? renderSvgGroupedBarChart({
        title: `DISTRIBUIÇÃO GERAL DO CONTROLE DE PESSOAL — CH12.2 (${lblPeriodoTitulo})`,
        categories: ['A Bordo', 'Svc SMM', 'Férias', 'Recesso', 'LIC GERAL', 'Disp./Lic./DST/LTS'],
        series: [{ name: 'Homem-Dia', color: '#0284c7', values: [totABordo, totSvc, totFerias, totRecesso, totLicGeral, totOutrasAfast] }],
        height: 230, full: true
      }) : '';

      const chMil = (res.allDates.length > 0 && sm.length && typeof renderSvgGroupedBarChart === 'function') ? renderSvgGroupedBarChart({
        title: `PRESENÇA VS AUSÊNCIAS POR MILITAR (${lblPeriodoTitulo})`,
        categories: sm.map(r => r.militar.split(' ').slice(-1)[0] || r.militar),
        series: [
          { name: 'A Bordo + Svc', color: '#10b981', values: sm.map(r => (r.aBordo || 0) + (r.svcSmm || 0)) },
          { name: 'Ausências', color: '#f59e0b', values: sm.map(r => r.totalAusencias || 0) }
        ],
        height: 240, full: true
      }) : '';

      const futureNoteHtml = (res.allDates.length === 0)
        ? `<div style="background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.40);border-radius:8px;padding:12px 14px;font-size:0.80rem;">
            <strong>⏳ Período futuro (${escapeHtml(lblPeriodoTitulo)}) ainda não iniciado</strong> — <b>0 dias realizados</b> até hoje (<b>${escapeHtml(formatarDataBRCurta(formatDateISO(new Date())))}</b>).
            ${res.futureScheduled.total > 0
              ? `<div style="margin-top:6px;color:#fcd34d;">📅 <b>Afastamentos programados já cadastrados para ${escapeHtml(lblPeriodoTitulo)}:</b> ${res.futureScheduled.items.slice(0, 8).map(x => `${escapeHtml(x.militar)} (${escapeHtml(x.status)}: ${x.count}d de ${formatarDataBRCurta(x.firstDate)} a ${formatarDataBRCurta(x.lastDate)})`).join(' • ')}</div>`
              : `<div style="margin-top:4px;color:var(--text-muted);">Não há registros futuros computados — os gráficos serão preenchidos dia a dia conforme o mês acontecer.</div>`}
          </div>`
        : '';

      const rows = sm.length ? sm.map(r => `<tr>
        <td><strong>${escapeHtml(r.militar)}</strong></td>
        <td class="mono" style="text-align:center;color:#10b981;font-weight:800;">${(r.aBordo || 0) + (r.svcSmm || 0)}</td>
        <td class="mono" style="text-align:center;color:#fbbf24;">${r.ferias || 0}</td>
        <td class="mono" style="text-align:center;color:#34d399;">${r.recesso || 0}</td>
        <td class="mono" style="text-align:center;color:#22d3ee;">${r.licGeral || 0}</td>
        <td class="mono" style="text-align:center;color:#fb923c;font-weight:800;">${r.totalAusencias || 0}</td>
        <td class="mono" style="text-align:center;font-weight:800;">${r.pctPresenca != null ? r.pctPresenca + '%' : '—'}</td>
      </tr>`).join('') : `<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:20px;">Nenhum militar cadastrado na Seção CH-12.2.</td></tr>`;

      return `<div class="gov-card" style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
            <strong style="color:var(--accent);font-size:0.86rem;">📈 Relatório Estatístico Mensal / Anual (SITREP) — CH12.2 (${escapeHtml(lblPeriodoTitulo)})</strong>
            <select class="inline-input" style="width:92px;" onchange="sitrepAnnualYear=Number(this.value);renderizarPainelSitrepSecao()">
              ${years.map(y => `<option value="${y}" ${y === res.year ? 'selected' : ''}>${y}</option>`).join('')}
            </select>
            <select class="inline-input" style="width:140px;" onchange="sitrepAnnualMonth=this.value;renderizarPainelSitrepSecao()">
              ${meses.map(([k, lbl]) => `<option value="${k}" ${k === res.monthFilter ? 'selected' : ''}>${lbl}</option>`).join('')}
            </select>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-xs btn-success" onclick="exportarPlanilhaAnualSitrepXlsx()">📊 Exportar .XLSX</button>
            <button type="button" class="btn btn-xs btn-primary" onclick="exportarRelatorioEstatisticoSitrepHtmlV46()">🌐 Exportar Relatório HTML / A4</button>
          </div>
        </div>
        <div class="adest-kpi-strip">
          <div class="adest-kpi" style="border-top-color:#10b981;"><span class="adest-kpi-lbl">📊 Taxa Média Presença</span><span class="adest-kpi-val" style="color:#34d399;">${avgPres === '—' ? '—' : avgPres + '%'}</span><span class="adest-kpi-sub">${escapeHtml(res.periodLabel)}</span></div>
          <div class="adest-kpi" style="border-top-color:#0284c7;"><span class="adest-kpi-lbl">⚓ A Bordo / Svc SMM</span><span class="adest-kpi-val" style="color:#38bdf8;">${totABordo} / ${totSvc}</span><span class="adest-kpi-sub">Homens-dia produtivos</span></div>
          <div class="adest-kpi" style="border-top-color:#f59e0b;"><span class="adest-kpi-lbl">🏖️ Férias / Recesso / LIC GERAL</span><span class="adest-kpi-val" style="color:#fbbf24;">${totFerias} / ${totRecesso} / ${totLicGeral}</span><span class="adest-kpi-sub">Sem penalizar presença</span></div>
          <div class="adest-kpi" style="border-top-color:#fb923c;"><span class="adest-kpi-lbl">📋 Total Ausências</span><span class="adest-kpi-val" style="color:#fb923c;">${totAusencias}</span><span class="adest-kpi-sub">Licenças, LTS, DST, Férias</span></div>
        </div>
        ${futureNoteHtml}
        ${chCat}
        ${chMil}
        <div style="flex-shrink:0;border:1px solid var(--border);border-radius:8px;overflow-x:auto;overflow-y:visible;">
          <table class="data-table">
            <thead><tr><th>Militar</th><th>A Bordo + Svc</th><th>Férias</th><th>Recesso</th><th>LIC GERAL</th><th>Total Ausências</th><th>% Presença</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
    }

    function exportarRelatorioEstatisticoSitrepHtmlV46() {
      const res = calcularPlanilhaAnualSitrep(sitrepAnnualYear, sitrepAnnualMonth, sitrepAnnualIncludeFuture);
      const html = montarHtmlRelatorioAnualSitrepCompleto(res);
      baixarArquivo(`Relatorio_Estatistico_SITREP_CH122_${res.year}${res.monthFilter !== 'ALL' ? '_' + res.monthFilter : ''}.html`, html, 'text/html;charset=utf-8');
      mostrarToast(`🌐 Relatório Estatístico SITREP (${res.monthFilter !== 'ALL' ? res.monthFilter + '/' : ''}${res.year}) baixado!`);
    }

    function montarHtmlRelatorioAnualSitrepCompleto(res) {
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" style="width:48px;height:48px;border-radius:50%;object-fit:cover;" />` : '';
      const trs = res.summary.map((r, i) => `<tr>
        <td style="text-align:center;">${i + 1}</td>
        <td><b>${escapeHtml(r.militar)}</b> (${escapeHtml(r.circle)})</td>
        <td style="text-align:center;color:#047857;font-weight:700;">${r.aBordo}</td>
        <td style="text-align:center;color:#0369a1;font-weight:700;">${r.svcSmm}</td>
        <td style="text-align:center;color:#059669;font-weight:700;">${r.recesso}</td>
        <td style="text-align:center;color:#0e7490;font-weight:700;">${r.licGeral}</td>
        <td style="text-align:center;">${r.licSmm}</td>
        <td style="text-align:center;">${r.ferias}</td>
        <td style="text-align:center;">${r.dispensa}</td>
        <td style="text-align:center;">${r.dst}</td>
        <td style="text-align:center;">${r.licOutras}</td>
        <td style="text-align:center;">${r.lts}</td>
        <td style="text-align:center;">${r.cursoCom}</td>
        <td style="text-align:center;font-weight:800;color:#b45309;">${r.totalAusencias}</td>
        <td style="text-align:center;">${r.folgaFds}</td>
        <td style="text-align:center;font-weight:700;">${r.pctPresenca != null ? r.pctPresenca + '%' : '—'}</td>
      </tr>`).join('');
      return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Planilha de Presença & Ausências — CH-12.2 (${res.year})</title>
        <style>body{font-family:Arial,sans-serif;color:#0f172a;margin:20px;}table{width:100%;border-collapse:collapse;font-size:12px;}th,td{border:1px solid #cbd5e1;padding:6px 8px;}th{background:#0f172a;color:#fff;}</style>
      </head><body>
        <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:14px;">
          ${crest}
          <div>
            <div style="font-weight:800;font-size:14px;">MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA</div>
            <div style="font-weight:900;font-size:15px;color:#0369a1;">CH12.2 SEÇÃO DE SERVIÇO</div>
            <div style="font-weight:700;font-size:12px;color:#0f172a;">PLANILHA DE PRESENÇA, SERVIÇOS, RECESSO, LIC GERAL E AUSÊNCIAS (${res.year} • ${escapeHtml(res.periodLabel)})</div>
            <div style="font-size:11px;color:#475569;">Emitido em ${new Date().toLocaleString('pt-BR')} • Fins de semana = Licença FDS (exceto Svc SMM) • Recesso e LIC GERAL em colunas próprias.</div>
          </div>
        </div>
        <table>
          <thead><tr><th>#</th><th>Militar</th><th>A Bordo</th><th>Svc SMM</th><th>Recesso</th><th>LIC GERAL</th><th>Lic SMM</th><th>Férias</th><th>Dispensa</th><th>DST</th><th>Licenças</th><th>LTS</th><th>Curso/Com.</th><th>Total Ausências</th><th>Licença FDS</th><th>% Presença</th></tr></thead>
          <tbody>${trs}</tbody>
        </table>
      </body></html>`;
    }

    function exportarPlanilhaAnualSitrepHtml() {
      const res = calcularPlanilhaAnualSitrep(sitrepAnnualYear, sitrepAnnualMonth, sitrepAnnualIncludeFuture);
      baixarArquivo(`Planilha_Presenca_Ausencias_CH122_${res.year}${res.monthFilter !== 'ALL' ? '_' + res.monthFilter : ''}.html`, montarHtmlRelatorioAnualSitrepCompleto(res), 'text/html;charset=utf-8');
      mostrarToast(`🌐 Planilha HTML (${res.monthFilter !== 'ALL' ? res.monthFilter + '/' : ''}${res.year}) baixada!`);
    }

    function imprimirPlanilhaAnualSitrepA4() {
      const res = calcularPlanilhaAnualSitrep(sitrepAnnualYear, sitrepAnnualMonth, sitrepAnnualIncludeFuture);
      const html = montarHtmlRelatorioAnualSitrepCompleto(res);
      const bodyMatch = html.match(/<body>([\s\S]*)<\/body>/i);
      document.getElementById('printArea').innerHTML = bodyMatch ? bodyMatch[1] : html;
      window.print();
    }

    function exportarPlanilhaAnualSitrepXlsx() {
      const res = calcularPlanilhaAnualSitrep(sitrepAnnualYear, sitrepAnnualMonth, sitrepAnnualIncludeFuture);
      const rowsResumo = [
        ['MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA'],
        ['CH12.2 SEÇÃO DE SERVIÇO'],
        [`PLANILHA DE PRESENÇA, SERVIÇOS, RECESSO, LIC GERAL E AUSÊNCIAS (${res.year} • ${res.periodLabel}) — Emitido em ${new Date().toLocaleString('pt-BR')}`],
        [],
        ['Militar', 'Círculo', 'A Bordo', 'Svc SMM', 'Recesso', 'LIC GERAL', 'Lic SMM', 'Férias', 'Dispensa', 'DST', 'Licenças (Aut/Mat/Pat)', 'LTS', 'Curso/Comissão', 'Total Ausências', 'Licença FDS', '% Presença']
      ];
      res.summary.forEach(r => {
        rowsResumo.push([r.militar, r.circle, r.aBordo, r.svcSmm, r.recesso, r.licGeral, r.licSmm, r.ferias, r.dispensa, r.dst, r.licOutras, r.lts, r.cursoCom, r.totalAusencias, r.folgaFds, r.pctPresenca != null ? `${r.pctPresenca}%` : '—']);
      });
      const rowsDiario = [
        ['MARINHA DO BRASIL — CENTRO DE HIDROGRAFIA DA MARINHA'],
        ['CH12.2 SEÇÃO DE SERVIÇO'],
        [`CONTROLE DIÁRIO DE SITREP (${res.year} • ${res.periodLabel})`],
        [],
        ['Data', 'Dia da Semana', ...res.summary.map(r => r.militar)]
      ];
      res.allDates.forEach(iso => {
        const line = [formatarDataBRCurta(iso), nomeDiaSemanaPt(iso)];
        res.summary.forEach(r => {
          const st = obterSituacaoSitrepMilitarData(r.person, iso);
          line.push(st.label || st.status);
        });
        rowsDiario.push(line);
      });
      baixarPlanilhaXlsxNativo(`Planilha_Presenca_Ausencias_CH122_${res.year}.xlsx`, [
        { name: `Resumo ${res.year}`, rows: rowsResumo },
        { name: 'Diario Detalhado', rows: rowsDiario }
      ]);
      mostrarToast(`📊 Planilha .XLSX anual (${res.year}) com cabeçalho CH12.2 SEÇÃO DE SERVIÇO baixada!`);
    }

    // --- ALARME AUTOMÁTICO DAS 09:30 OU ANTECIPADO QUANDO 100% DOS PREVISTOS PREENCHEREM ---
    function avaliarProntidaoSitrepSecaoInternaSMM(secPeople, isoDate, now = new Date()) {
      const list = Array.isArray(secPeople) ? secPeople : [];
      let dispensados = 0, previstosTotal = 0, previstosConfirmados = 0, pendentes = 0;
      list.forEach(p => {
        const sit = obterSituacaoSitrepMilitarData(p, isoDate);
        if (sit && sit.auto && !sit.unconfirmed && sit.source !== 'padrao_0930') {
          dispensados++;
        } else {
          previstosTotal++;
          if (sit && !sit.unconfirmed) previstosConfirmados++;
          else pendentes++;
        }
      });
      const todosPreencheram = list.length > 0 && pendentes === 0;
      const apos0930 = ehHorarioConsolidadoSitrepV45(now);
      return {
        total: list.length,
        dispensados,
        previstosTotal,
        previstosConfirmados,
        pendentes,
        todosPreencheram,
        apos0930,
        prontoParaGerar: apos0930 || todosPreencheram,
        liberadoAntecipado: todosPreencheram && !apos0930
      };
    }

    let sitrepAlarmTimer = null;
    function iniciarAgendadorSitrep0930() {
      if (sitrepAlarmTimer) clearInterval(sitrepAlarmTimer);
      const check = async () => {
        const cfg = garantirSitrepCfg();
        if (cfg.alarmEnabled === false) return;
        const now = new Date();
        const dow = now.getDay();
        if (dow === 0 || dow === 6) return; // Apenas dias úteis
        const todayIso = formatDateISO(now);
        if (localStorage.getItem(SITREP_ALERT_SHOWN_KEY) === todayIso) return;
        if (adestData.sitrepDays?.[todayIso]?.sentAt) return;
        const secPeople = (adestData.people || []).filter(p => p.isSectionMember);
        if (!secPeople.length) return;
        await sincronizarSitrepNuvem(todayIso);
        const pr = avaliarProntidaoSitrepSecaoInternaSMM(secPeople, todayIso, now);
        const [ah, am] = String(cfg.alertTime || '09:30').split(':').map(n => Number(n) || 0);
        const nowMin = now.getHours() * 60 + now.getMinutes();
        const targetMin = ah * 60 + am;
        // Dispara antecipadamente se todos os previstos já responderam, OU no horário limite (09:30..11:30)
        if ((pr.todosPreencheram && nowMin < targetMin) || (nowMin >= targetMin && nowMin <= targetMin + 120)) {
          localStorage.setItem(SITREP_ALERT_SHOWN_KEY, todayIso);
          abrirModalAlertaSitrep0930(todayIso, pr.liberadoAntecipado);
        }
      };
      setTimeout(check, 9000);
      sitrepAlarmTimer = setInterval(check, 30000);
    }

    function abrirModalAlertaSitrep0930(isoDate = formatDateISO(new Date()), antecipado = false) {
      const msg = montarTextoSitrepDia(isoDate);
      const ta = document.getElementById('sitrepAlertText');
      if (ta) ta.value = msg;
      const meta = document.getElementById('sitrepAlertMeta');
      const r = calcularResumoSitrepHoje();
      if (meta) {
        const antBadge = antecipado ? `<span class="badge badge-success" style="margin-right:6px;">⚡ Gerado antes das 09:30 — todos os previstos preencheram!</span>` : '';
        meta.innerHTML = `${antBadge}<b>${escapeHtml(nomeDiaSemanaPt(isoDate))}, ${escapeHtml(formatarDataBRCurta(isoDate))}</b> • ${r.presentes} presente(s)/svc, ${r.afastados} afastado(s)${r.naoConfirmados ? `, <span style="color:#fbbf24;">${r.naoConfirmados} sem resposta (entram como "a bordo")</span>` : ''}.`;
      }
      document.getElementById('sitrepAlertBackdrop')?.classList.add('open');
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(antecipado ? '✅ SITREP 122 Pronto Antes das 09:30!' : '📋 Hora do SITREP do 122 (09:30)', { body: 'Mensagem pronta para enviar no WhatsApp em 1 clique.' });
        }
      } catch (e) {}
    }

    function copiarSitrepAlertaModal() {
      const txt = document.getElementById('sitrepAlertText')?.value || '';
      copiarTexto(txt, '📋 SITREP copiado!');
    }

    function enviarSitrepAlertaWhatsapp() {
      const todayIso = formatDateISO(new Date());
      fecharModal('sitrepAlertBackdrop');
      enviarSitrepDiaWhatsapp(todayIso);
    }

    // --- LINK FIXO MOBILE-FIRST DO SITREP DIÁRIO (?sitrep=1 — LOOP 09:30 OU 100% <-> 00:00) ---
    let sitrepPubLoopTimerV45 = null;
    function ehHorarioConsolidadoSitrepV45(now = new Date()) {
      const mins = now.getHours() * 60 + now.getMinutes();
      return mins >= (9 * 60 + 30); // 09:30 ate 23:59; 00:00 volta automaticamente para o formulario
    }

    function obterAutoSituacaoRosterDataSMM(m, dateIso, isToday, isFds) {
      if (m?.autoByDate && m.autoByDate[dateIso]) return m.autoByDate[dateIso];
      if (isToday && m?.autoAway) return m.autoAway;
      if (isFds) return { status: 'licença', label: 'licença (FDS)', source: 'fim_de_semana' };
      return null;
    }

    function avaliarProntidaoSitrepDiaSMM(roster, entries, dateIso, now = new Date()) {
      const list = Array.isArray(roster) ? roster : [];
      const entMap = (entries && typeof entries === 'object') ? entries : {};
      const todayIso = formatDateISO(now);
      const isToday = dateIso === todayIso;
      const isFds = ehFimDeSemanaIso(dateIso);
      const dispensadosAuto = [];
      const obrigadosPreencher = [];
      const confirmadosObrigatorios = [];
      const pendentesObrigatorios = [];

      list.forEach(m => {
        if (!m || !m.id) return;
        const autoInfo = obterAutoSituacaoRosterDataSMM(m, dateIso, isToday, isFds);
        const ent = entMap[m.id];
        if (autoInfo) {
          dispensadosAuto.push({ member: m, autoInfo, entry: ent || null });
        } else {
          obrigadosPreencher.push({ member: m, entry: ent || null });
          if (ent && ent.status) confirmadosObrigatorios.push(m);
          else pendentesObrigatorios.push(m);
        }
      });

      const todosPreencheram = list.length > 0 && pendentesObrigatorios.length === 0;
      const apos0930 = ehHorarioConsolidadoSitrepV45(now);
      return {
        total: list.length,
        dispensadosAuto,
        obrigadosPreencher,
        confirmadosObrigatorios,
        pendentesObrigatorios,
        dispensadosCount: dispensadosAuto.length,
        previstosTotal: obrigadosPreencher.length,
        previstosConfirmados: confirmadosObrigatorios.length,
        pendentesCount: pendentesObrigatorios.length,
        todosPreencheram,
        apos0930,
        prontoParaGerar: apos0930 || todosPreencheram,
        liberadoAntecipado: todosPreencheram && !apos0930
      };
    }
    if (typeof globalThis !== 'undefined') globalThis.avaliarProntidaoSitrepDiaSMM = avaliarProntidaoSitrepDiaSMM;

    function montarTextoConsolidadoSitrepPublicoV45(st, isToday, isFds) {
      const linhas = [st.headerText || '*Bom dia, SITREP do 122.*'];
      st.roster.forEach(m => {
        const ent = st.entries[m.id];
        const autoInfo = !ent ? obterAutoSituacaoRosterDataSMM(m, st.dateIso, isToday, isFds) : null;
        let sitTxt = 'a bordo';
        if (ent) sitTxt = `${ent.status || 'a bordo'}${ent.detail ? ' ' + ent.detail : ''}`;
        else if (autoInfo) sitTxt = autoInfo.label || autoInfo.status || 'afastado';
        else if (isFds) sitTxt = 'licença';
        linhas.push(`${m.rank} ${m.nomeGuerra}: ${sitTxt}`);
      });
      return linhas.join('\n');
    }

    async function iniciarModoSitrepPublico() {
      cloudSyncCfg = carregarConfigCloudSync();
      document.title = 'SITREP Diário (09:30) — Seção CH-12.2 | SMM';
      ['smmIntroOverlay', 'pinLockOverlay', 'pinLockBackdrop', 'btnSectionLogin'].forEach(id => {
        const el = document.getElementById(id); if (el) el.style.display = 'none';
      });
      document.querySelectorAll('header.topbar, .views-host').forEach(el => { el.style.display = 'none'; });
      const host = document.getElementById('adestPublicHost');
      if (!host) return;
      host.classList.add('active');
      host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:34px 18px;">⏳ Carregando lista do SITREP de hoje...</div></div>`;
      const todayIso = formatDateISO(new Date());
      sitrepPubState = { dateIso: todayIso, roster: [], entries: {}, pickedId: '', forceEditMode: false, headerText: '*Bom dia, SITREP do 122.*' };
      await carregarDadosSitrepPublico(todayIso);

      if (sitrepPubLoopTimerV45) clearInterval(sitrepPubLoopTimerV45);
      let prevToday = todayIso;
      let prevConsol = ehHorarioConsolidadoSitrepV45(new Date());
      sitrepPubLoopTimerV45 = setInterval(async () => {
        const now = new Date();
        const curToday = formatDateISO(now);
        const curConsol = ehHorarioConsolidadoSitrepV45(now);
        if (curToday !== prevToday) {
          prevToday = curToday;
          prevConsol = curConsol;
          sitrepPubState.pickedId = '';
          sitrepPubState.forceEditMode = false;
          await carregarDadosSitrepPublico(curToday);
        } else if (curConsol !== prevConsol) {
          prevConsol = curConsol;
          if (!curConsol) sitrepPubState.forceEditMode = false;
          renderizarSitrepPublicoMobile();
        }
      }, 30000);
    }

    async function carregarDadosSitrepPublico(isoDate) {
      const host = document.getElementById('adestPublicHost');
      try {
        let pubCfg = null, dayJson = null;
        const [rpcPub, rpcDay] = await Promise.all([
          chamarRpcSupabase('smm_get_portal_config', {}),
          chamarRpcSupabase('smm_get_sitrep_day', { p_date_iso: isoDate })
        ]);
        if (rpcPub.ok && rpcPub.data) pubCfg = rpcPub.data;
        if (rpcDay.ok && rpcDay.data) dayJson = rpcDay.data;
        if (!pubCfg || !dayJson) {
          const [rPub, rDay] = await Promise.all([
            !pubCfg ? fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(SEC_PORTAL_ROOM_ID)}&select=state_json`, { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) }) : Promise.resolve(null),
            !dayJson ? fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(SITREP_ROOM_PREFIX + isoDate)}&select=state_json`, { headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' }) }) : Promise.resolve(null)
          ]);
          if (rPub && rPub.ok) pubCfg = (await rPub.json())?.[0]?.state_json || {};
          if (rDay && rDay.ok) dayJson = (await rDay.json())?.[0]?.state_json || {};
        }
        sitrepPubState.dateIso = isoDate;
        sitrepPubState.roster = Array.isArray(pubCfg?.sitrepRoster) ? pubCfg.sitrepRoster : [];
        sitrepPubState.headerText = pubCfg?.sitrepHeader || '*Bom dia, SITREP do 122.*';
        sitrepPubState.entries = (dayJson?.entries && typeof dayJson.entries === 'object') ? dayJson.entries : {};
        renderizarSitrepPublicoMobile();
      } catch (e) {
        if (host) host.innerHTML = `<div class="adest-pub-shell"><div class="adest-pub-card" style="text-align:center;padding:28px;">⚠️ Sem conexão no momento. Recarregue a página.</div></div>`;
      }
    }

    function copiarTextoConsolidadoSitrepPublicoV45() {
      copiarTexto(window.__sitrepPubTextoConsolidadoV45 || '', '📋 SITREP consolidado copiado!');
    }

    function renderizarSitrepPublicoMobile() {
      const host = document.getElementById('adestPublicHost');
      if (!host) return;
      const st = sitrepPubState;
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" alt="Brasão CH-12.2" style="width:52px;height:52px;border-radius:50%;object-fit:cover;border:2px solid #38bdf8;flex-shrink:0;" />` : '';
      const todayIso = formatDateISO(new Date());
      const tomorrowIso = somarDiasIso(todayIso, 1);
      const isToday = st.dateIso === todayIso;
      const isFds = ehFimDeSemanaIso(st.dateIso);
      const pront = avaliarProntidaoSitrepDiaSMM(st.roster, st.entries, st.dateIso, new Date());

      const statusSub = pront.previstosTotal > 0
        ? `${pront.previstosConfirmados} de ${pront.previstosTotal} previsto(s) respondido(s)${pront.dispensadosCount ? ` • ${pront.dispensadosCount} com situação/escala com data` : ''}`
        : `${pront.dispensadosCount} com situação automática nesta data`;

      const head = `<div class="adest-pub-card" style="display:flex;align-items:center;gap:10px;padding:9px 11px;margin-bottom:7px;">
        ${crest ? crest.replace('width:52px;height:52px;', 'width:40px;height:40px;') : ''}
        <div style="flex:1;min-width:0;">
          <div style="font-size:0.65rem;font-weight:800;color:#38bdf8;letter-spacing:0.05em;text-transform:uppercase;">CH12.2 SEÇÃO DE SERVIÇO • SITREP DIÁRIO (ATÉ 09:30)</div>
          <div style="font-size:1.0rem;font-weight:900;color:#fff;">${escapeHtml(nomeDiaSemanaPt(st.dateIso))}, ${escapeHtml(formatarDataBRCurta(st.dateIso))}</div>
          <div style="font-size:0.74rem;color:#93c5fd;">${statusSub}</div>
        </div>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:7px;">
        <button type="button" class="adest-pub-btn" style="flex:1;min-height:36px;padding:6px 8px;font-size:0.78rem;background:${isToday ? '#0284c7' : '#1e293b'};color:#fff;" onclick="sitrepPubState.pickedId='';carregarDadosSitrepPublico('${todayIso}')">📅 Hoje (${formatarDataBRCurta(todayIso)})</button>
        <button type="button" class="adest-pub-btn" style="flex:1;min-height:36px;padding:6px 8px;font-size:0.78rem;background:${!isToday ? '#0284c7' : '#1e293b'};color:#fff;" onclick="sitrepPubState.pickedId='';carregarDadosSitrepPublico('${tomorrowIso}')">⏭️ Amanhã (${formatarDataBRCurta(tomorrowIso)})</button>
      </div>`;

      const isConsolidadoWindow = isToday && pront.prontoParaGerar && !st.pickedId && !st.forceEditMode;
      if (isConsolidadoWindow) {
        const textoConsolidado = montarTextoConsolidadoSitrepPublicoV45(st, isToday, isFds);
        const rowsQuadro = st.roster.length ? st.roster.map(m => {
          const ent = st.entries[m.id];
          const autoInfo = !ent ? obterAutoSituacaoRosterDataSMM(m, st.dateIso, isToday, isFds) : null;
          const sitLbl = ent ? `${ent.status}${ent.detail ? ' ' + ent.detail : ''}` : (autoInfo ? (autoInfo.label || autoInfo.status) : (isFds ? 'licença' : 'a bordo'));
          const badgeClr = ent ? '#10b981' : (autoInfo ? '#38bdf8' : '#f59e0b');
          return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid rgba(148,163,184,0.16);gap:8px;">
            <strong style="color:#f8fafc;font-size:0.88rem;">${escapeHtml(m.rank)} ${escapeHtml(m.nomeGuerra)}</strong>
            <span style="font-size:0.78rem;font-weight:800;color:${badgeClr};">${escapeHtml(sitLbl)}${ent?.returnDate ? ` • volta ${formatarDataBRCurta(ent.returnDate)}` : ''}</span>
          </div>`;
        }).join('') : `<div style="padding:18px;text-align:center;color:#94a3b8;">Lista da Seção CH-12.2 vazia.</div>`;
        const waHref = `https://wa.me/?text=${encodeURIComponent(textoConsolidado)}`;
        window.__sitrepPubTextoConsolidadoV45 = textoConsolidado;
        const tituloCons = pront.liberadoAntecipado
          ? '⚡ SITREP Liberado Antes das 09:30 (Todos os Previstos Responderam!)'
          : '📋 SITREP Consolidado do Dia (a partir das 09:30)';
        host.innerHTML = `<div class="adest-pub-shell">
          ${head}
          <div class="adest-pub-card" style="padding:12px;border-color:#10b981;background:rgba(16,185,129,0.09);margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <strong style="color:#34d399;font-size:0.90rem;">${tituloCons}</strong>
              <span style="font-size:0.70rem;color:#94a3b8;">Retorna ao formulário às 00:00</span>
            </div>
            <div style="background:#0f172a;border:1px solid #334155;border-radius:8px;overflow:hidden;margin-bottom:10px;">${rowsQuadro}</div>
            <pre style="white-space:pre-wrap;background:#0b192c;color:#f1f5f9;border:1px solid #334155;border-radius:8px;padding:10px;font-size:0.80rem;margin:0 0 10px 0;">${escapeHtml(textoConsolidado)}</pre>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="adest-pub-btn" style="flex:1;background:#0284c7;color:#fff;padding:11px;font-size:0.86rem;" onclick="copiarTextoConsolidadoSitrepPublicoV45()">📋 Copiar SITREP</button>
              <a href="${escapeHtml(waHref)}" target="_blank" rel="noreferrer" class="adest-pub-btn" style="flex:1;background:#10b981;color:#042f2e;padding:11px;font-size:0.86rem;text-decoration:none;text-align:center;">💬 Enviar WhatsApp</a>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="adest-pub-btn" style="flex:1 1 200px;background:#f59e0b;color:#1e293b;padding:13px;font-size:0.90rem;font-weight:900;" onclick="sitrepPubState.forceEditMode=true;renderizarSitrepPublicoMobile()">✏️ Esqueci / Atualizar situação</button>
            <button type="button" class="adest-pub-btn" style="flex:0 1 auto;background:#0ea5e9;color:#042f2e;padding:13px 14px;font-size:0.90rem;font-weight:900;" onclick="aplicarLicGeralTodosPublicoMobile()">🏛️ LIC GERAL</button>
          </div>
        </div>`;
        return;
      }

      if (st.pickedId) {
        const mil = st.roster.find(m => m.id === st.pickedId);
        if (mil) {
          const autoMil = obterAutoSituacaoRosterDataSMM(mil, st.dateIso, isToday, isFds);
          const cur = st.entries[mil.id] || (autoMil ? { status: autoMil.status || autoMil.label.split(' ')[0], detail: '', returnDate: autoMil.returnDate || (autoMil.endDate ? somarDiasIso(autoMil.endDate, 1) : '') } : { status: isFds ? 'licença' : 'a bordo', detail: '', returnDate: '' });
          const shortLabels = {
            'a bordo': 'A bordo', 'recesso': 'Recesso', 'lic geral': 'LIC GERAL', 'svc diurno': 'Svc Diurno',
            'svc noturno': 'Svc Noturno', 'lic SMM': 'Lic SMM', 'férias': 'Férias',
            'DST': 'DST', 'lic autorizada': 'Lic Autoriz.', 'dispensa': 'Dispensa',
            'lic maternidade': 'Lic Matern.', 'lic paternidade': 'Lic Patern.',
            'LTS': 'LTS Saúde', 'curso': 'Curso', 'comissão': 'Comissão', 'licença': 'Licença (FDS)', 'folga': 'Licença (FDS)', 'outros': 'Outros'
          };
          const curOpt = SITREP_STATUS_OPTS.find(o => o.code === (cur.status || 'a bordo')) || SITREP_STATUS_OPTS[0];
          const showDetail = Boolean(curOpt.askDetail || cur.detail);
          const showReturn = Boolean(curOpt.askReturn || cur.returnDate);
          const btns = SITREP_STATUS_OPTS.map(o => {
            const sel = curOpt.code === o.code;
            const sLbl = shortLabels[o.code] || o.label;
            return `<button type="button" class="adest-pub-btn sitrep-pub-opt" data-code="${escapeHtml(o.code)}" style="min-height:38px;padding:6px 5px;font-size:0.76rem;line-height:1.15;gap:4px;justify-content:flex-start;text-align:left;background:${sel ? '#10b981' : '#0f172a'};color:${sel ? '#042f2e' : '#e2e8f0'};border:1.5px solid ${sel ? '#34d399' : '#334155'};" onclick="selecionarOpcaoSitrepPublico('${escapeHtml(o.code)}')"><span style="font-size:0.92rem;flex-shrink:0;">${o.icon}</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(sLbl)}</span></button>`;
          }).join('');
          host.scrollTop = 0;
          host.innerHTML = `<div class="adest-pub-shell" style="padding-bottom:76px;">
            <div class="adest-pub-card" style="padding:9px 11px;margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                ${crest ? crest.replace('width:52px;height:52px;', 'width:34px;height:34px;') : ''}
                <div style="min-width:0;">
                  <div style="font-size:0.92rem;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">👤 ${escapeHtml(mil.rank)} ${escapeHtml(mil.nomeGuerra)}</div>
                  <div style="font-size:0.70rem;color:#7dd3fc;">SITREP • ${isToday ? 'Hoje' : 'Amanhã'} (${escapeHtml(formatarDataBRCurta(st.dateIso))})</div>
                </div>
              </div>
              <button type="button" class="adest-pub-btn" style="min-height:32px;background:#334155;color:#e2e8f0;padding:4px 9px;font-size:0.74rem;flex-shrink:0;" onclick="sitrepPubState.pickedId='';renderizarSitrepPublicoMobile()">← Voltar</button>
            </div>
            <div class="adest-pub-card" style="padding:10px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:0.75rem;color:#94a3b8;font-weight:700;">Toque na sua situação e aperte Confirmar abaixo:</div>
              <input type="hidden" id="sitrepPubPickedStatus" value="${escapeHtml(curOpt.code)}" />
              <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;">${btns}</div>
              <div id="sitrepPubExtraBox" style="display:${(showDetail || showReturn) ? 'grid' : 'none'};grid-template-columns:${(showDetail && showReturn) ? '1fr 1fr' : '1fr'};gap:7px;padding-top:2px;">
                <div id="sitrepPubDetailWrap" style="display:${showDetail ? 'block' : 'none'};">
                  <label style="font-size:0.70rem;color:#94a3b8;display:block;font-weight:700;margin-bottom:2px;">${curOpt.code === 'outros' ? '📝 Justificativa (opc.)' : '📍 Local / Detalhe (opc.)'}</label>
                  <input id="sitrepPubDetail" class="adest-pub-input" style="min-height:38px;padding:6px 8px;font-size:15px;" type="text" value="${escapeHtml(cur.detail || '')}" placeholder="${curOpt.code === 'outros' ? 'Informe o motivo/observação...' : 'Ex.: CIASA'}" />
                </div>
                <div id="sitrepPubReturnWrap" style="display:${showReturn ? 'block' : 'none'};">
                  <label style="font-size:0.70rem;color:#94a3b8;display:block;font-weight:700;margin-bottom:2px;">📅 Retorno previsto (opc.)</label>
                  <input id="sitrepPubReturn" class="adest-pub-input" style="min-height:38px;padding:6px 8px;font-size:15px;" type="date" value="${escapeHtml(cur.returnDate || '')}" />
                </div>
              </div>
            </div>
          </div>
          <div class="adest-pub-sticky-bar">
            <div class="adest-pub-sticky-inner">
              <button id="sitrepPubConfirmBtn" type="button" class="adest-pub-btn" style="width:100%;background:#10b981;color:#042f2e;padding:12px;font-size:0.96rem;min-height:48px;box-shadow:0 4px 16px rgba(16,185,129,0.35);" onclick="confirmarSitrepPublicoMobile()">✅ Confirmar: ${curOpt.icon} ${escapeHtml(curOpt.label)}</button>
            </div>
          </div>`;
          return;
        }
      }

      const renderRowBtn = (m, isAutoDispensado, autoInfo) => {
        const ent = st.entries[m.id];
        const lbl = ent
          ? `${ent.status}${ent.detail ? ' ' + ent.detail : ''}`
          : (autoInfo ? `${autoInfo.label || autoInfo.status} (automático — não precisa preencher)` : 'Toque para informar');
        const ok = Boolean(ent || autoInfo);
        return `<button type="button" class="adest-pub-card" style="width:100%;text-align:left;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;border-color:${ent ? '#10b981' : (autoInfo ? '#38bdf8' : 'rgba(148,163,184,0.28)')};background:${ent ? 'rgba(16,185,129,0.12)' : (autoInfo ? 'rgba(56,189,248,0.09)' : 'rgba(15,23,42,0.82)')};margin-bottom:7px;${isAutoDispensado && !ent ? 'opacity:0.86;' : ''}" onclick="sitrepPubState.pickedId='${escapeHtml(m.id)}';renderizarSitrepPublicoMobile()">
          <div>
            <div style="font-size:0.96rem;font-weight:800;color:#fff;">${escapeHtml(m.rank)} ${escapeHtml(m.nomeGuerra)}</div>
            <div style="font-size:0.76rem;color:${ok ? '#34d399' : '#94a3b8'};">${ent ? '✅' : (autoInfo ? '📅' : '👉')} ${escapeHtml(lbl)}${ent?.returnDate ? ` • volta ${formatarDataBRCurta(ent.returnDate)}` : ''}</div>
          </div>
          <span style="font-size:0.76rem;font-weight:800;color:#7dd3fc;">${ok ? 'Alterar' : 'Informar ›'}</span>
        </button>`;
      };

      const prevHtml = pront.obrigadosPreencher.map(x => renderRowBtn(x.member, false, null)).join('');
      const dispHtml = pront.dispensadosAuto.length
        ? `<details style="margin-top:8px;" ${pront.obrigadosPreencher.length === 0 ? 'open' : ''}>
            <summary style="cursor:pointer;font-size:0.80rem;font-weight:800;color:#7dd3fc;padding:8px 10px;background:rgba(15,23,42,0.7);border:1px solid rgba(56,189,248,0.28);border-radius:8px;margin-bottom:7px;">
              📅 Com situação programada/escala nesta data (${pront.dispensadosCount} — não precisam preencher)
            </summary>
            ${pront.dispensadosAuto.map(x => renderRowBtn(x.member, true, x.autoInfo)).join('')}
          </details>`
        : '';

      const listHtml = st.roster.length
        ? (prevHtml + dispHtml)
        : `<div class="adest-pub-card" style="text-align:center;color:#94a3b8;padding:24px;">A lista da Seção CH-12.2 ainda não foi publicada. Peça ao Supervisor para cadastrar os militares na aba <b>Seção CH-12.2</b>.</div>`;

      host.innerHTML = `<div class="adest-pub-shell">
        ${head}
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:8px;">
          ${(isToday && pront.prontoParaGerar) ? `<button type="button" class="adest-pub-btn" style="flex:1 1 200px;background:#0f766e;color:#fff;padding:10px;font-size:0.84rem;" onclick="sitrepPubState.forceEditMode=false;renderizarSitrepPublicoMobile()">📊 Ver Quadro Consolidado ${pront.liberadoAntecipado ? '(Pronto!)' : '(09:30)'}</button>` : ''}
          <button type="button" class="adest-pub-btn" style="flex:${(isToday && pront.prontoParaGerar) ? '0 1 auto' : '1'};background:#0ea5e9;color:#042f2e;padding:10px 14px;font-size:0.84rem;font-weight:900;" onclick="aplicarLicGeralTodosPublicoMobile()">🏛️ LIC GERAL (Seção)</button>
        </div>
        ${listHtml}
        <div style="font-size:0.73rem;color:#94a3b8;text-align:center;padding:8px 4px;">
          Quem estiver de férias, recesso, licença, dispensa, destaque ou escala com data já entra automaticamente e não precisa preencher. Quando todos os previstos responderem (ou às 09:30), a relação é gerada automaticamente.
        </div>
      </div>`;
    }

    function selecionarOpcaoSitrepPublico(code) {
      const hid = document.getElementById('sitrepPubPickedStatus');
      if (hid) hid.value = code;
      document.querySelectorAll('.sitrep-pub-opt').forEach(b => {
        const sel = b.getAttribute('data-code') === code;
        b.style.background = sel ? '#10b981' : '#0f172a';
        b.style.color = sel ? '#042f2e' : '#e2e8f0';
        b.style.borderColor = sel ? '#34d399' : '#334155';
      });
      const opt = SITREP_STATUS_OPTS.find(o => o.code === code) || SITREP_STATUS_OPTS[0];
      const extraBox = document.getElementById('sitrepPubExtraBox');
      const detWrap = document.getElementById('sitrepPubDetailWrap');
      const retWrap = document.getElementById('sitrepPubReturnWrap');
      const showD = Boolean(opt?.askDetail);
      const showR = Boolean(opt?.askReturn);
      const detLbl = detWrap ? detWrap.querySelector('label') : null;
      const detInp = document.getElementById('sitrepPubDetail');
      if (detLbl) detLbl.textContent = code === 'outros' ? '📝 Justificativa (opc.)' : '📍 Local / Detalhe (opc.)';
      if (detInp) detInp.placeholder = code === 'outros' ? 'Informe o motivo/observação...' : 'Ex.: CIASA';
      if (detWrap) detWrap.style.display = showD ? 'block' : 'none';
      if (retWrap) retWrap.style.display = showR ? 'block' : 'none';
      if (extraBox) {
        extraBox.style.display = (showD || showR) ? 'grid' : 'none';
        extraBox.style.gridTemplateColumns = (showD && showR) ? '1fr 1fr' : '1fr';
      }
      const btn = document.getElementById('sitrepPubConfirmBtn');
      if (btn && opt) btn.textContent = `✅ Confirmar: ${opt.icon} ${opt.label}`;
    }

    async function aplicarLicGeralTodosPublicoMobile() {
      const dateIso = sitrepPubState.dateIso;
      if (!dateIso || !sitrepPubState.roster?.length) return;
      if (typeof confirm === 'function' && !confirm(`Aplicar LIC GERAL para toda a Seção CH-12.2 em ${formatarDataBRCurta(dateIso)}? (Militares escalados de serviço ou em férias são mantidos.)`)) {
        return;
      }
      try {
        mostrarToast('⏳ Aplicando LIC GERAL para a Seção...');
        let entries = { ...(sitrepPubState.entries || {}) };
        const nowIso = new Date().toISOString();
        let count = 0;
        for (const m of sitrepPubState.roster) {
          const cur = entries[m.id];
          if (cur && (cur.status === 'svc diurno' || cur.status === 'svc noturno' || cur.status === 'férias' || cur.status === 'LTS')) continue;
          if (!cur && dateIso === formatDateISO(new Date()) && m.autoAway && /férias|lts|maternidade|paternidade/i.test(m.autoAway.label || '')) continue;
          const entryObj = { status: 'lic geral', detail: '', returnDate: '', source: 'celular', updatedAt: nowIso };
          const rpc = await chamarRpcSupabase('smm_confirm_sitrep', { p_date_iso: dateIso, p_person_id: m.id, p_entry: entryObj });
          if (rpc.ok && rpc.data && typeof rpc.data === 'object') {
            entries = rpc.data;
          } else {
            entries[m.id] = entryObj;
          }
          count++;
        }
        const roomId = SITREP_ROOM_PREFIX + dateIso;
        await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
          body: JSON.stringify({
            room_id: roomId,
            state_json: { dateIso, entries, updatedAt: new Date().toISOString() },
            cnpa_json: {},
            history_json: {},
            updated_by: 'sitrep_mob|lic_geral',
            updated_at: new Date().toISOString()
          })
        }).catch(() => {});
        sitrepPubState.entries = entries;
        sitrepPubState.pickedId = '';
        renderizarSitrepPublicoMobile();
        mostrarToast(`🏛️ LIC GERAL aplicada para ${count} militar(es)!`);
      } catch (e) {
        mostrarToast(`⚠️ Erro ao aplicar LIC GERAL: ${e?.message || e}`);
      }
    }
    if (typeof globalThis !== 'undefined') globalThis.aplicarLicGeralTodosPublicoMobile = aplicarLicGeralTodosPublicoMobile;

    async function confirmarSitrepPublicoMobile() {
      const milId = sitrepPubState.pickedId;
      const dateIso = sitrepPubState.dateIso;
      if (!milId || !dateIso) return;
      const status = (document.getElementById('sitrepPubPickedStatus')?.value || 'a bordo').trim();
      const detail = (document.getElementById('sitrepPubDetail')?.value || '').trim();
      const returnDate = (document.getElementById('sitrepPubReturn')?.value || '').trim();
      try {
        mostrarToast('⏳ Confirmando sua situação...');
        const entryObj = { status, detail, returnDate, source: 'celular', updatedAt: new Date().toISOString() };
        const rpc = await chamarRpcSupabase('smm_confirm_sitrep', { p_date_iso: dateIso, p_person_id: milId, p_entry: entryObj });
        let entries = null;
        if (rpc.ok && rpc.data && typeof rpc.data === 'object') {
          entries = rpc.data;
        } else {
          const roomId = SITREP_ROOM_PREFIX + dateIso;
          const rGet = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(roomId)}&select=state_json`, {
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
          });
          const rows = rGet.ok ? await rGet.json() : [];
          entries = (rows?.[0]?.state_json?.entries && typeof rows[0].state_json.entries === 'object') ? { ...rows[0].state_json.entries } : { ...sitrepPubState.entries };
          entries[milId] = entryObj;
          const rPost = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
            method: 'POST',
            headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
            body: JSON.stringify({
              room_id: roomId,
              state_json: { dateIso, entries, updatedAt: new Date().toISOString() },
              cnpa_json: {},
              history_json: {},
              updated_by: `sitrep_mob|${milId}`,
              updated_at: new Date().toISOString()
            })
          });
          if (!rPost.ok) throw new Error('Falha de conexão');
        }
        sitrepPubState.entries = entries;
        sitrepPubState.pickedId = '';
        renderizarSitrepPublicoMobile();
        mostrarToast(`✅ Situação "${status}${detail ? ' ' + detail : ''}" confirmada com sucesso!`);
      } catch (e) {
        mostrarToast(`⚠️ Erro ao confirmar: ${e?.message || e}`);
      }
    }

    // =========================================================================
    // MÓDULO 31: WHATSAPP FIXO CONECTADO (CELULAR PAREADO VIA PONTE QR CODE)
    // =========================================================================
    const WA_BRIDGE_ROOM_ID = 'smm-chm-wa-bridge';
    const WA_OUTBOX_ROOM_ID = 'smm-chm-wa-outbox';
    let waBridgeState = { connected: false, phone: '', qrDataUrl: '', groups: [], sitrepTarget: '', autoSitrepEnabled: true, autoSitrepTime: '09:30', heartbeatAt: '' };

    async function carregarStatusWhatsappFixo() {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return waBridgeState;
      try {
        const r = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(WA_BRIDGE_ROOM_ID)}&select=state_json`, {
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
        });
        if (r.ok) {
          const rows = await r.json();
          const st = rows?.[0]?.state_json;
          if (st && typeof st === 'object') {
            const hbAgeMs = st.heartbeatAt ? (Date.now() - new Date(st.heartbeatAt).getTime()) : 999999;
            waBridgeState = {
              ...waBridgeState,
              ...st,
              connected: Boolean(st.connected) && hbAgeMs < 120000
            };
          }
        }
      } catch (e) {}
      return waBridgeState;
    }

    async function renderizarCardWhatsappFixo() {
      const host = document.getElementById('sec122WaFixoHost');
      if (!host) return;
      await carregarStatusWhatsappFixo();
      const wa = waBridgeState;
      const groupOpts = (wa.groups || []).map(g => `<option value="${escapeHtml(g.jid)}" ${wa.sitrepTarget === g.jid ? 'selected' : ''}>👥 Grupo: ${escapeHtml(g.name)}</option>`).join('');
      const authStatus = smmAuthSession?.email
        ? `<span class="badge badge-success">🛡️ Conta autenticada: ${escapeHtml(smmAuthSession.email)} (${smmAuthSession.isSupervisor ? 'Supervisor' : 'Serviço'})</span>`
        : '<span class="badge badge-warn">⚠️ Modo Transição — rode supabase_blindagem_v38.sql no Supabase para fechar o RLS</span>';

      host.innerHTML = `<div class="gov-card" style="display:flex;flex-direction:column;gap:10px;border-left:4px solid ${wa.connected ? '#25d366' : '#f59e0b'};">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="color:${wa.connected ? '#25d366' : 'var(--accent)'};font-size:0.90rem;">📱 WhatsApp Fixo Conectado do Sistema (Celular Pareado 24h)</strong>
            <span class="badge ${wa.connected ? 'badge-success' : 'badge-warn'}">${wa.connected ? `🟢 Conectado (+${escapeHtml(wa.phone)})` : (wa.qrDataUrl ? '📷 Aguardando leitura do QR Code' : '⚪ Ponte Offline')}</span>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
            ${authStatus}
            <button type="button" class="btn btn-xs btn-info" onclick="renderizarCardWhatsappFixo().then(()=>mostrarToast('🔄 Status do WhatsApp Fixo atualizado!'))">🔄 Atualizar</button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:${wa.qrDataUrl && !wa.connected ? '210px 1fr' : '1fr'};gap:12px;align-items:center;">
          ${wa.qrDataUrl && !wa.connected ? `<div style="text-align:center;background:#fff;padding:8px;border-radius:10px;"><img src="${escapeHtml(wa.qrDataUrl)}" alt="QR Parear WhatsApp" style="width:190px;height:190px;" /><div style="font-size:0.68rem;color:#0f172a;font-weight:800;margin-top:4px;">WhatsApp → Aparelhos Conectados</div></div>` : ''}
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.42;">
              Para deixar o seu celular conectado como <b>WhatsApp Fixo do Sistema</b> (enviando o <b>SITREP das 09:30 automaticamente</b> todo dia útil sem clicar), abra a pasta <code>whatsapp-bridge</code> do projeto no PC e execute <code>INICIAR_WHATSAPP_FIXO.bat</code> — o QR Code aparece aqui para parear em 5 segundos!
            </div>
            <div style="display:grid;grid-template-columns:1.3fr 1fr 120px;gap:7px;align-items:end;">
              <div class="field">
                <label>Destino Automático do SITREP 09:30 (Número c/ DDD ou Grupo)</label>
                <input id="waFixoTargetInp" type="text" value="${escapeHtml(wa.sitrepTarget || '')}" placeholder="Ex.: 21999998888 ou escolha um grupo ao lado" />
              </div>
              <div class="field">
                <label>Ou escolher Grupo do seu WhatsApp</label>
                <select class="inline-input" onchange="if(this.value){document.getElementById('waFixoTargetInp').value=this.value;}">
                  <option value="">${(wa.groups || []).length ? '— Selecione um grupo —' : 'Pareie o celular para listar grupos'}</option>
                  ${groupOpts}
                </select>
              </div>
              <div class="field">
                <label>Horário Auto</label>
                <input id="waFixoTimeInp" class="mono" type="text" data-smm-time="hhmm" inputmode="numeric" maxlength="5" placeholder="HH:MM" value="${escapeHtml(wa.autoSitrepTime || '09:30')}" />
              </div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <label style="font-size:0.75rem;display:flex;align-items:center;gap:5px;cursor:pointer;">
                <input id="waFixoAutoChk" type="checkbox" ${wa.autoSitrepEnabled !== false ? 'checked' : ''} /> Enviar SITREP automaticamente às 09:30 pelo celular conectado
              </label>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-xs btn-primary" onclick="salvarConfigWhatsappFixo()">💾 Salvar Destino</button>
                <button type="button" class="btn btn-xs btn-success" onclick="testarWhatsappFixo()">🧪 Enviar Teste Agora</button>
              </div>
            </div>
            ${wa.lastAutoSitrepAt ? `<div style="font-size:0.70rem;color:#34d399;">✅ Último SITREP automático enviado em ${new Date(wa.lastAutoSitrepAt).toLocaleString('pt-BR')}</div>` : ''}
          </div>
        </div>
      </div>`;
    }

    async function salvarConfigWhatsappFixo() {
      const target = (document.getElementById('waFixoTargetInp')?.value || '').trim();
      const autoTime = (document.getElementById('waFixoTimeInp')?.value || '09:30').trim();
      const autoEn = Boolean(document.getElementById('waFixoAutoChk')?.checked);
      await carregarStatusWhatsappFixo();
      waBridgeState.sitrepTarget = target;
      waBridgeState.autoSitrepTime = autoTime;
      waBridgeState.autoSitrepEnabled = autoEn;
      try {
        await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
          body: JSON.stringify({ room_id: WA_BRIDGE_ROOM_ID, state_json: waBridgeState, cnpa_json: {}, history_json: {}, updated_by: 'sec122_wa_cfg', updated_at: new Date().toISOString() })
        });
        mostrarToast('💾 Destino e horário do WhatsApp Fixo salvos!');
      } catch (e) { mostrarToast('⚠️ Erro ao salvar configuração do WhatsApp Fixo.'); }
    }

    async function enviarViaWhatsappFixoFila(kind, text, refDate = '', toOverride = '') {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return false;
      try {
        const rGet = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?room_id=eq.${encodeURIComponent(WA_OUTBOX_ROOM_ID)}&select=state_json`, {
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Accept': 'application/json' })
        });
        const rows = rGet.ok ? await rGet.json() : [];
        const queue = Array.isArray(rows?.[0]?.state_json?.queue) ? [...rows[0].state_json.queue] : [];
        queue.push({
          id: 'wa_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          kind: kind || 'msg',
          to: toOverride || waBridgeState.sitrepTarget || '',
          text: String(text || ''),
          status: 'PENDING',
          createdAt: new Date().toISOString()
        });
        const rPost = await fetch(`${cloudSyncCfg.url}/rest/v1/smm_sync_rooms?on_conflict=room_id`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
          body: JSON.stringify({ room_id: WA_OUTBOX_ROOM_ID, state_json: { queue: queue.slice(-40) }, cnpa_json: {}, history_json: {}, updated_by: 'sec122_wa_outbox', updated_at: new Date().toISOString() })
        });
        if (rPost.ok) {
          if (kind === 'sitrep' && refDate) marcarSitrepDiaEnviado(refDate);
          mostrarToast('🤖 Mensagem enviada para a fila do seu WhatsApp Fixo (disparo em até 4s)!');
          return true;
        }
      } catch (e) {}
      mostrarToast('⚠️ Não foi possível enfileirar no WhatsApp Fixo.');
      return false;
    }

    async function testarWhatsappFixo() {
      await salvarConfigWhatsappFixo();
      const txt = `✅ *Teste do WhatsApp Fixo — Sistema CH-12.2 (SMM)*\nConectado e pronto para enviar o SITREP diário às ${waBridgeState.autoSitrepTime || '09:30'}! (${new Date().toLocaleString('pt-BR')})`;
      await enviarViaWhatsappFixoFila('teste', txt);
    }

