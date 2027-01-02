    /* -------------------------------------------------------------------------
       1. SINAIS DE BANDEIRA — CÓDIGO INTERNACIONAL DE SINAIS (EXATO DO PORTAL)
       ------------------------------------------------------------------------- */
    const CIS_TEMPO = [
      { code: 'XT',  flags: ['RECON', 'X', 'T'],      label: 'XT — ESPERA-SE MAU TEMPO', desc: 'ESPERA-SE MAU TEMPO' },
      { code: 'XT1', flags: ['RECON', 'X', 'T', '1'], label: 'XT1 — ESPERA-SE BOM TEMPO', desc: 'ESPERA-SE BOM TEMPO' },
      { code: 'XT2', flags: ['RECON', 'X', 'T', '2'], label: 'XT2 — NÃO SE ESPERA MUDANÇA NAS CONDIÇÕES DE TEMPO', desc: 'NÃO SE ESPERA MUDANÇA NAS CONDIÇÕES DE TEMPO' }
    ];

    const CIS_VENTO_DIR = [
      { code: 'YB0', flags: ['RECON', 'Y', 'B', '0'], label: 'YB0 — CALMO / VARIÁVEL', desc: 'CALMO / VARIÁVEL' },
      { code: 'YB1', flags: ['RECON', 'Y', 'B', '1'], label: 'YB1 — NE (NORDESTE)', desc: 'NE – NORDESTE' },
      { code: 'YB2', flags: ['RECON', 'Y', 'B', '2'], label: 'YB2 — E (LESTE)', desc: 'E – LESTE' },
      { code: 'YB3', flags: ['RECON', 'Y', 'B', '3'], label: 'YB3 — SE (SUDESTE)', desc: 'SE – SUDESTE' },
      { code: 'YB4', flags: ['RECON', 'Y', 'B', '4'], label: 'YB4 — S (SUL)', desc: 'S – SUL' },
      { code: 'YB5', flags: ['RECON', 'Y', 'B', '5'], label: 'YB5 — SW (SUDOESTE)', desc: 'SW – SUDOESTE' },
      { code: 'YB6', flags: ['RECON', 'Y', 'B', '6'], label: 'YB6 — W (OESTE)', desc: 'W – OESTE' },
      { code: 'YB7', flags: ['RECON', 'Y', 'B', '7'], label: 'YB7 — NW (NOROESTE)', desc: 'NW – NOROESTE' },
      { code: 'YB8', flags: ['RECON', 'Y', 'B', '8'], label: 'YB8 — N (NORTE)', desc: 'N – NORTE' }
    ];

    const CIS_VENTO_INT = [
      { code: 'YC0',  flags: ['RECON', 'Y', 'C', '0'],      label: 'YC0 — FORÇA 0 (CALMO)', desc: 'FORÇA 0' },
      { code: 'YC1',  flags: ['RECON', 'Y', 'C', '1'],      label: 'YC1 — FORÇA 1 (BAFAGEM)', desc: 'FORÇA 1' },
      { code: 'YC2',  flags: ['RECON', 'Y', 'C', '2'],      label: 'YC2 — FORÇA 2 (ARAGEM)', desc: 'FORÇA 2' },
      { code: 'YC3',  flags: ['RECON', 'Y', 'C', '3'],      label: 'YC3 — FORÇA 3 (FRACO)', desc: 'FORÇA 3' },
      { code: 'YC4',  flags: ['RECON', 'Y', 'C', '4'],      label: 'YC4 — FORÇA 4 (MODERADO)', desc: 'FORÇA 4' },
      { code: 'YC5',  flags: ['RECON', 'Y', 'C', '5'],      label: 'YC5 — FORÇA 5 (FRESCO)', desc: 'FORÇA 5' },
      { code: 'YC6',  flags: ['RECON', 'Y', 'C', '6'],      label: 'YC6 — FORÇA 6 (MUITO FRESCO)', desc: 'FORÇA 6' },
      { code: 'YC7',  flags: ['RECON', 'Y', 'C', '7'],      label: 'YC7 — FORÇA 7 (FORTE)', desc: 'FORÇA 7' },
      { code: 'YC8',  flags: ['RECON', 'Y', 'C', '8'],      label: 'YC8 — FORÇA 8 (MUITO FORTE)', desc: 'FORÇA 8' },
      { code: 'YC9',  flags: ['RECON', 'Y', 'C', '9'],      label: 'YC9 — FORÇA 9 (DURO)', desc: 'FORÇA 9' },
      { code: 'YC10', flags: ['RECON', 'Y', 'C', '1', '0'], label: 'YC10 — FORÇA 10 (MUITO DURO)', desc: 'FORÇA 10' },
      { code: 'YC11', flags: ['RECON', 'Y', 'C', '1', '1'], label: 'YC11 — FORÇA 11 (TEMPESTUOSO)', desc: 'FORÇA 11' },
      { code: 'YC12', flags: ['RECON', 'Y', 'C', '1', '2'], label: 'YC12 — FORÇA 12 (FURACÃO)', desc: 'FORÇA 12' }
    ];

    function findCis(arr, code) { return arr.find(x => x.code === code) || arr[0]; }

    let svgUid = 0;
    function getFlagSvg(key, w = 40, h = 28) {
      const uid = ++svgUid;
      const s = inner => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 60 42">${inner}</svg>`;
      const pClip = `<defs><clipPath id="pClip_${key}_${uid}"><polygon points="0,0 60,12 60,30 0,42"/></clipPath></defs>`;
      const pBorder = `<polygon points="0,0 60,12 60,30 0,42" fill="none" stroke="#000" stroke-width="1.5"/>`;
      switch (key) {
        case 'RECON': return s(`${pClip}<g clip-path="url(#pClip_RECON_${uid})"><rect x="0" width="12" height="42" fill="#e11d25"/><rect x="12" width="12" height="42" fill="#ffffff"/><rect x="24" width="12" height="42" fill="#e11d25"/><rect x="36" width="12" height="42" fill="#ffffff"/><rect x="48" width="12" height="42" fill="#e11d25"/></g>${pBorder}`);
        case 'X': return s(`<rect width="60" height="42" fill="#ffffff" stroke="#000" stroke-width="1.5"/><rect x="23" width="14" height="42" fill="#0038a8"/><rect y="15" width="60" height="12" fill="#0038a8"/>`);
        case 'T': return s(`<rect x="0" width="20" height="42" fill="#e11d25"/><rect x="20" width="20" height="42" fill="#ffffff"/><rect x="40" width="20" height="42" fill="#0038a8"/><rect width="60" height="42" fill="none" stroke="#000" stroke-width="1.5"/>`);
        case 'Y': return s(`<defs><clipPath id="yClip_${uid}"><rect width="60" height="42"/></clipPath></defs><g clip-path="url(#yClip_${uid})"><rect width="60" height="42" fill="#ffd400"/><polygon points="-10,12 12,-10 22,-10 -10,22" fill="#e11d25"/><polygon points="-10,32 32,-10 42,-10 -10,42" fill="#e11d25"/><polygon points="0,42 52,-10 62,-10 10,42" fill="#e11d25"/><polygon points="20,42 70,-8 70,2 30,42" fill="#e11d25"/><polygon points="40,42 70,12 70,22 50,42" fill="#e11d25"/></g><rect width="60" height="42" fill="none" stroke="#000" stroke-width="1.5"/>`);
        case 'B': return s(`<polygon points="0,0 60,0 46,21 60,42 0,42" fill="#e11d25" stroke="#000" stroke-width="1.5"/>`);
        case 'C': return s(`<rect y="0" width="60" height="8.4" fill="#0038a8"/><rect y="8.4" width="60" height="8.4" fill="#ffffff"/><rect y="16.8" width="60" height="8.4" fill="#e11d25"/><rect y="25.2" width="60" height="8.4" fill="#ffffff"/><rect y="33.6" width="60" height="8.4" fill="#0038a8"/><rect width="60" height="42" fill="none" stroke="#000" stroke-width="1.5"/>`);
        case '0': return s(`${pClip}<g clip-path="url(#pClip_0_${uid})"><rect x="0" width="20" height="42" fill="#ffd400"/><rect x="20" width="20" height="42" fill="#e11d25"/><rect x="40" width="20" height="42" fill="#ffd400"/></g>${pBorder}`);
        case '1': return s(`${pClip}<g clip-path="url(#pClip_1_${uid})"><rect width="60" height="42" fill="#ffffff"/><circle cx="22" cy="21" r="10" fill="#e11d25"/></g>${pBorder}`);
        case '2': return s(`${pClip}<g clip-path="url(#pClip_2_${uid})"><rect width="60" height="42" fill="#002b7f"/><circle cx="22" cy="21" r="10" fill="#ffffff"/></g>${pBorder}`);
        case '3': return s(`${pClip}<g clip-path="url(#pClip_3_${uid})"><rect x="0" width="20" height="42" fill="#e11d25"/><rect x="20" width="20" height="42" fill="#ffffff"/><rect x="40" width="20" height="42" fill="#002b7f"/></g>${pBorder}`);
        case '4': return s(`${pClip}<g clip-path="url(#pClip_4_${uid})"><rect width="60" height="42" fill="#e11d25"/><rect x="17" width="10" height="42" fill="#ffffff"/><rect y="16" width="60" height="10" fill="#ffffff"/></g>${pBorder}`);
        case '5': return s(`${pClip}<g clip-path="url(#pClip_5_${uid})"><rect x="0" width="30" height="42" fill="#ffd400"/><rect x="30" width="30" height="42" fill="#0038a8"/></g>${pBorder}`);
        case '6': return s(`${pClip}<g clip-path="url(#pClip_6_${uid})"><rect width="60" height="21" fill="#111111"/><rect y="21" width="60" height="21" fill="#ffffff"/></g>${pBorder}`);
        case '7': return s(`${pClip}<g clip-path="url(#pClip_7_${uid})"><rect width="60" height="21" fill="#ffd400"/><rect y="21" width="60" height="21" fill="#e11d25"/></g>${pBorder}`);
        case '8': return s(`${pClip}<g clip-path="url(#pClip_8_${uid})"><rect width="60" height="42" fill="#ffffff"/><rect x="17" width="10" height="42" fill="#e11d25"/><rect y="16" width="60" height="10" fill="#e11d25"/></g>${pBorder}`);
        case '9': return s(`${pClip}<g clip-path="url(#pClip_9_${uid})"><rect x="0" y="0" width="30" height="21" fill="#ffffff"/><rect x="30" y="0" width="30" height="21" fill="#111111"/><rect x="0" y="21" width="30" height="21" fill="#e11d25"/><rect x="30" y="21" width="30" height="21" fill="#ffd400"/></g>${pBorder}`);
        default: return s(`<rect width="60" height="42" fill="#eee" stroke="#000"/>`);
      }
    }

    function buildFlagsDocHtml(flagsState) {
      const dStr = formatDateMilBarra(flagsState?.date || formatDateISO(new Date(Date.now() + 86400000)));
      const stripHtml = keys => keys.map(k => {
        const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(getFlagSvg(k, 60, 42))}`;
        return `<div style="display:inline-block;text-align:left;margin-right:6px;vertical-align:top;"><img src="${uri}" width="60" height="42" style="display:block;border:0.5pt solid #222;" alt="${k}" /><div style="font-family:'Times New Roman',serif;font-weight:bold;font-size:9pt;margin-top:2px;color:#000;">${k}</div></div>`;
      }).join('');
      const makeBlock = (horaLabel, blk) => {
        const t = findCis(CIS_TEMPO, blk?.tempo), d = findCis(CIS_VENTO_DIR, blk?.dir), i = findCis(CIS_VENTO_INT, blk?.int);
        return `
          <div style="text-align:center;font-family:'Times New Roman',serif;font-weight:bold;font-size:12pt;margin:6px 0 8px;color:#000;">SINAIS DE BANDEIRA PARA O DIA ${escapeHtml(dStr)} – ${horaLabel} "P"</div>
          <table style="width:100%;border-collapse:collapse;font-family:'Times New Roman',serif;margin-bottom:4px;">
            <tr><th colspan="2" style="background:#ffffff;font-size:11pt;padding:4px;border:1px solid #000;color:#000;text-align:center;">TEMPO</th></tr>
            <tr><td style="width:65%;padding:7px 8px;border:1px solid #000;background:#fff;">${stripHtml(t.flags)}</td><td style="width:35%;text-align:center;font-weight:bold;font-size:11pt;border:1px solid #000;background:#fff;color:#000;">${escapeHtml(t.desc)}</td></tr>
            <tr><th colspan="2" style="background:#ffffff;font-size:11pt;padding:4px;border:1px solid #000;color:#000;text-align:center;">VENTO – DIREÇÃO</th></tr>
            <tr><td style="padding:7px 8px;border:1px solid #000;background:#fff;">${stripHtml(d.flags)}</td><td style="text-align:center;font-weight:bold;font-size:11pt;border:1px solid #000;background:#fff;color:#000;">${escapeHtml(d.desc)}</td></tr>
            <tr><th colspan="2" style="background:#ffffff;font-size:11pt;padding:4px;border:1px solid #000;color:#000;text-align:center;">VENTO – INTENSIDADE</th></tr>
            <tr><td style="padding:7px 8px;border:1px solid #000;background:#fff;">${stripHtml(i.flags)}</td><td style="text-align:center;font-weight:bold;font-size:11pt;border:1px solid #000;background:#fff;color:#000;">${escapeHtml(i.desc)}</td></tr>
          </table>
          <div style="font-family:'Times New Roman',serif;font-size:9.5pt;margin:4px 0 18px;color:#000;">Referência: Código Internacional de Sinais.</div>`;
      };
      return `<div class="flags-a4-print-wrap">${makeBlock('0800', flagsState?.h0800)}${makeBlock('1300', flagsState?.h1300)}</div>`;
    }

    /* -------------------------------------------------------------------------
       2. TABELAS DE DADOS (ALINHADAS AOS 4 DOCUMENTOS ORIGINAIS DO SMM!)
       ------------------------------------------------------------------------- */
    const DEFAULT_LDM_TIMES = ['09:00', '15:00', '21:00', '03:00'];

    // LDM saiu da lista principal -> fica na barra automática maior no rodapé!
    // PORTs saíram da lista horária -> agora são marcados UMA ÚNICA VEZ no Meteoromarinha integrado logo abaixo (com alerta automático nos prazos 14:10, 20:10 e 02:10 caso ainda não enviados)!
    const DEFAULT_SCHEDULED_TASKS = [
      { id: 'cnpa_anterior', time: '07:50', title: 'Comparar Alerta CNPA anterior (METAR SBRJ)', desc: 'Ativo apenas quando houve Alerta CNPA no dia anterior: comprovar com METAR de Santos Dumont (SBRJ).', verb: 'Conferido', category: 'CNPA', daysOfWeek: null, conditionalCnpa: true, alertEnabled: true },
      { id: 'bpme_vigor', time: '08:00', title: 'Verificar BPMEs em vigor', desc: 'Conferir validades, canais e produtos das BPMEs antes do previsor iniciar a confecção.', verb: 'Conferido', category: 'BPME', daysOfWeek: null, alertEnabled: true },
      { id: 'prev_local_manha', time: '08:30', title: 'Previsão Local — Manhã (.php)', desc: 'Pegar .php no e-mail e atualizar no site (1ª de 3).', verb: 'Atualizado', category: 'Site', daysOfWeek: null, alertEnabled: true, provisional: true, provisionalHint: 'Ajustável em ⚙️ Horários' },
      { id: 'carta_sinotica', time: '09:30', title: 'Iniciar confecção da Carta Sinótica', desc: 'Dar início à confecção da carta sinótica do período.', verb: 'Iniciado', category: 'Sinótica', daysOfWeek: null, alertEnabled: true },
      { id: 'sala_briefing', time: '09:30', title: 'Prontificar sala de briefing', desc: 'Preparar sala e equipamentos (segundas e sextas-feiras).', verb: 'Pronto', category: 'Briefing', daysOfWeek: [1, 5], alertEnabled: true },
      { id: 'gts_12z', time: '09:50', title: 'Verificar envio GTS (arquivados)', desc: 'Checar na pasta de GTS arquivados se o envio foi realizado.', verb: 'Conferido', category: 'GTS', daysOfWeek: null, alertEnabled: true },
      { id: 'prev_local_meiodia', time: '12:00', title: 'Previsão Local — Meio-dia (.php)', desc: 'Pegar .php no e-mail e atualizar no site (2ª de 3).', verb: 'Atualizado', category: 'Site', daysOfWeek: null, alertEnabled: true },
      { id: 'prev_local_tarde', time: '17:00', title: 'Previsão Local — Tarde 17h (.php)', desc: 'Pegar .php no e-mail e atualizar no site (3ª de 3).', verb: 'Atualizado', category: 'Site', daysOfWeek: null, alertEnabled: true },
      { id: 'backup_pendrive_prata', time: '06:30', title: 'Backup das subpastas 2, 3, 4 e 8 (pasta Serviço → Pen Drive Prata)', desc: 'Antes da passagem do serviço noturno para a equipe da manhã, copiar as subpastas 2, 3, 4 e 8 da pasta Serviço para o Pen Drive Prata.', verb: 'Backup feito', category: 'Backup', daysOfWeek: null, alertEnabled: true }
    ];

    // Fluxo idêntico para Rodada 12Z e Rodada 00Z (etapas manuais e automáticas na ordem exata do serviço!)
    const METEOROMARINHA_STEPS = [
      { id: 'parte2', mode: 'manual', label: 'Inserir Parte 2 (METAREA V)', hint: 'Após o revisor prontificar o Meteoromarinha, inserir a Parte 2' },
      { id: 'avisos_en_pt', mode: 'manual', label: 'Conferir avisos ING / PORT no portal', hint: 'Verificar se todos os avisos constam certinhos em inglês e português no portal' },
      { id: 'safetynet', mode: 'manual', label: 'SafetyNET (envio manual)', hint: 'Envio manual no SafetyNET — sincroniza Transmissões e Passagem' },
      { id: 'safetynet_planilha', mode: 'manual', sub: true, label: 'Planilha do Sub — SafetyNET', hint: 'Atualizar planilha do Sub (SafetyNET)' },
      { id: 'iridium', mode: 'auto', label: 'SafetyCAST / Iridium (aut. — conferir)', hint: 'Envio automático — conferir e sincronizar Transmissões e Passagem' },
      { id: 'iridium_planilha', mode: 'manual', sub: true, label: 'Planilha do Sub — Iridium', hint: 'Atualizar planilha do Sub (Iridium)' },
      { id: 'port_sigad', mode: 'manual', label: 'PORT via SIGAD (manual)', hint: 'Envio manual via SIGAD — sincroniza Transmissões e Passagem' },
      { id: 'port18_sigad', mode: 'manual', label: 'PORT 18 via SIGAD (Envio SMM + DHG Rádio)', hint: 'Envio manual do PORT 18 via SIGAD — somente Envio SMM e DHG Envio Rádio (sincroniza 18Z)' },
      { id: 'mike', mode: 'manual', label: 'MIKE — pegar SisGeoDef (PT) e arquivar', hint: 'Pegar o SisGeoDef em português e arquivar como MIKE' },
      { id: 'site_24h', mode: 'manual', label: 'Atualizar Site 24h', hint: 'Atualizar Meteoromarinha 24h no site (figurameteorosite.php)' },
      { id: 'datamet', mode: 'auto', label: 'Datamet (aut. — conferir envio)', hint: 'Envio automático — conferir se foi enviado corretamente' },
      { id: 'rioradio', mode: 'auto', label: 'Rio Rádio (aut. — conferir envio)', hint: 'Conferir envio automático e sincronizar horário Z' }
    ];

    const EVENT_TEMPLATES = {
      aviso: {
        badge: 'Aviso', icon: '⚠️',
        hint: 'Conferir se entrou em Inglês e Português no portal e no próximo Meteoromarinha.',
        steps: [
          { id: 'enumerar', label: 'Enumerar aviso do supervisor' },
          { id: 'safetynet', label: 'Enviar SafetyNET' },
          { id: 'safetycast', label: 'Enviar SafetyCAST' },
          { id: 'pasta', label: 'Salvar na pasta do dia' },
          { id: 'rede', label: 'Arquivar na rede' },
          { id: 'portal', label: 'Conferir ING / PORT no portal' }
        ]
      },
      nota_imprensa: {
        badge: 'Nota à Imprensa', icon: '📰',
        hint: 'Após 19h em rotina normal ou em FDS/Admin, carregar também no site da DHN.',
        steps: [
          { id: 'confeccao', label: 'Conferir texto + arte' },
          { id: 'aprovacao', label: 'AFI do CH-12 / DHN' },
          { id: 'zimbra', label: 'Enviar ComSoc (Zimbra PDF/ODT)' },
          { id: 'whatsapp', label: 'WhatsApp (CH-12 / ComSoc)' },
          { id: 'dhn', label: 'Site DHN (se >19h / Admin / Dom)' },
          { id: 'arquivo', label: 'Arquivar na rede' }
        ]
      },
      alerta_cnpa: {
        badge: 'Alerta CNPA', icon: '🚨',
        hint: 'Envio individual no WhatsApp (DHN-01, DHN-02, CHM-01, CHM-02, CH-10), OSPs, Site CHM e Zimbra Timbre Baía. Salvo na Planilha/Acervo CNPA p/ comparação METAR SBRJ amanhã às 07:50.',
        steps: [
          { id: 'site', label: 'Site CHM (Alertas Baía de Guanabara)' },
          { id: 'wpp_dhn01', label: 'WhatsApp individual → DHN-01' },
          { id: 'wpp_dhn02', label: 'WhatsApp individual → DHN-02' },
          { id: 'wpp_chm01', label: 'WhatsApp individual → CHM-01' },
          { id: 'wpp_chm02', label: 'WhatsApp individual → CHM-02' },
          { id: 'wpp_ch10', label: 'WhatsApp individual → CH-10' },
          { id: 'wpp_osp', label: 'WhatsApp → CH-12 e todos OSP' },
          { id: 'zimbra', label: 'Zimbra (Timbre Baía / OMs entorno)' }
        ]
      }
    };

    // BPMEs, Escala e Ramais carregados exclusivamente do Supabase autenticado (removidos do código-fonte público na v38)
    const DEFAULT_BPMES = [];

    const DEFAULT_SCHEDULE_DEZ_2026 = [];

    const PASSAGEM_SYSTEMS = [
      { id: 'WWMIWS 12:00Z', opts: ['ATUALIZADA', 'DESATUALIZADA'] },
      { id: 'WWMIWS 00:00Z', opts: ['ATUALIZADA', 'DESATUALIZADA'] },
      { id: 'WWMIWS AVISOS', opts: ['ATUALIZADA', 'DESATUALIZADA'] },
      { id: 'INTERNET', opts: ['ATUALIZADA', 'DESATUALIZADA'] },
      { id: 'INTRANET', opts: ['ATUALIZADA', 'DESATUALIZADA'] },
      { id: 'CHAVE CH-12 / BRIEFING', opts: ['SIM', 'NÃO'] },
      { id: 'VERIFICAÇÃO DO IDD', opts: ['NORMAL', 'ANORMAL', 'AVARIA'] },
      { id: 'PORT', opts: ['ENVIADO', 'ENVIADO COM ATRASO', 'PENDENTE'] },
      { id: 'SAFETYNET', opts: ['ENVIADO', 'ENVIADO COM ATRASO', 'PENDENTE'] },
      { id: 'IRIDIUM', opts: ['ENVIADO', 'ENVIADO COM ATRASO', 'PENDENTE'] }
    ];

    const DEFAULT_RAMAIS = [];
    const DEFAULT_SENHAS_OPERACIONAIS = [];

    const LIMPEZA_SECTORS_META = {
      'CH-12': { label: 'CH-12', desc: 'Previsão / SMM', color: '#059669', bg: '#d1fae5', text: '#065f46', badgeCls: 'badge-success', cls: 'is-ch12', activeCls: 'active-ch12' },
      'CH-13': { label: 'CH-13', desc: 'Setor CH-13', color: '#0284c7', bg: '#dbeafe', text: '#1e3a8a', badgeCls: 'badge-info', cls: 'is-ch13', activeCls: 'active-ch13' },
      'CH-30': { label: 'CH-30', desc: 'Setor CH-30', color: '#d97706', bg: '#fef3c7', text: '#92400e', badgeCls: 'badge-warn', cls: 'is-ch30', activeCls: 'active-ch30' }
    };

    const DEFAULT_LIMPEZA = {
      order: ['CH-12', 'CH-13', 'CH-30'],
      anchorMonday: '2026-12-21',
      anchorIndex: 0,
      period: 'NEXT12',
      year: 2027,
      regras: '• A limpeza da copa e áreas comuns do andar é feita semanalmente (segunda a domingo) pelo setor escalado.\n• Conferir geladeira, micro-ondas, pia, bancada, cafeteira e retirada de lixo.\n• Eventuais trocas de semana devem ser acordadas entre os setores e registradas no painel.',
      overrides: {},
      checks: {}
    };

    const DELAY_SHORTCUTS = [
      { label: '+ PORT (Rede)', text: 'PORT enviado atrasado por problemas na rede.' },
      { label: '+ PORT (SECOM)', text: 'PORT enviado atrasado pela SECOM.' },
      { label: '+ SAFETYNET (Rede)', text: 'SAFETYNET enviado atrasado por problemas na rede.' },
      { label: '+ SAFETYCAST (SECOM)', text: 'SAFETYCAST enviado atrasado pela SECOM.' }
    ];

    /* -------------------------------------------------------------------------
       3. ESTADO E PERSISTÊNCIA
       ------------------------------------------------------------------------- */
    let state = null;
    let currentFilter = 'all';
    let currentBpmeFilter = 'vigor';
    let audioCtx = null;
    let audioUnlocked = false;
    let alertQueue = [];
    let activeAlertId = null;
    let alertBeepInterval = null;
    let titleBlinkInterval = null;
    let inlineInputCallback = null;
    let confirmModalCallback = null;
    let historyDirHandle = null;
    let selectedHistoryDate = null;
    let selectedCnpaArchId = null;
    let cnpaArchiveMode = 'planilha';
    let cnpaFilterStatus = 'ALL';
    let cnpaFilterFen = 'ALL';
    let historySaveTimer = null;
    let stateSaveLocalTimer = null;
    let _smmHistoryCache = null;
    let _smmHistoryCacheVer = 0;
    let _smmDirtyViews = { bandeiras: true, ramaisBizu: true };
    let _lastAppliedTheme = null;
    let _lastAppliedScale = null;
    let ldmAutoCloseTimer = null;
    let ldmCountdownInterval = null;
    let briefingScrollRaf = null;
    let briefingScrollPaused = false;
    let briefingHoverPaused = false;
    let briefingSpeechText = '';
    let briefingSpeechQueue = [];
    let briefingSpeechToken = 0;
    let briefingIsSpeaking = false;
    let lastMeteoCache = null;
    const SMM_THEME_STORAGE_KEY = 'smm_theme_v52';
    const THEME_ORDER = [
      { id: 'light', label: '☀️ Claro Neutro (Híbrido)' },
      { id: 'dark', label: '🌑 Dark Grafite' }
    ];
    function normalizarTemaSmmV52(raw) {
      return String(raw || '').toLowerCase() === 'dark' ? 'dark' : 'light';
    }
    function lerTemaSalvoLocalSmmV52() {
      try {
        const t = localStorage.getItem(SMM_THEME_STORAGE_KEY);
        return (t === 'dark' || t === 'light') ? t : null;
      } catch (_) { return null; }
    }
    const BASE_TITLE = 'Sistema de Gestão Operacional — SMM (CHM)';
    let sessionPdfEscala = null;

    function criarRodadaMM(id, name) {
      const checks = {};
      METEOROMARINHA_STEPS.forEach(s => { checks[s.id] = { done: false, at: null }; });
      return { id, name, readyAt: null, completedAt: null, checks };
    }

    function formatDateISO(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }

    function criarEstadoInicial(preserve, opts = {}) {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 86400000);
      const localTheme = lerTemaSalvoLocalSmmV52();
      const settings = preserve?.settings
        ? {
            theme: localTheme || 'light', scale: 'normal', shiftStart: '07:30', soundMode: 'repeat',
            voiceGender: 'female', voiceRate: 1.28, voiceName: '',
            simcostaApiKey: '', simcostaBuoyIds: '',
            ldmTimes: [...DEFAULT_LDM_TIMES], ldmAutoMark: true,
            handoverAlertTime: '06:30', handoverAlertEnabled: true, taskOverrides: {},
            portAlertOverrides: {}, customPopupAlerts: [],
            ...JSON.parse(JSON.stringify(preserve.settings))
          }
        : {
            theme: localTheme || 'light', scale: 'normal', shiftStart: '07:30', soundMode: 'repeat',
            voiceGender: 'female', voiceRate: 1.28, voiceName: '',
            simcostaApiKey: '', simcostaBuoyIds: '',
            ldmTimes: [...DEFAULT_LDM_TIMES], ldmAutoMark: true,
            handoverAlertTime: '06:30', handoverAlertEnabled: true, taskOverrides: {},
            portAlertOverrides: {}, customPopupAlerts: []
          };
      settings.theme = localTheme || normalizarTemaSmmV52(settings.theme);
      if (!settings.voiceRate || Number(settings.voiceRate) < 0.8) settings.voiceRate = 1.28;

      const taskStates = {};
      DEFAULT_SCHEDULED_TASKS.forEach(t => {
        taskStates[t.id] = { status: 'pending', completedAt: null, note: '', snoozeUntil: null, alertedKey: null, forceActiveToday: false };
      });

      const bpmes = preserve?.bpmes
        ? JSON.parse(JSON.stringify(preserve.bpmes)).map(b => ({ ...b, emailTimeZ: '', recimTimeZ: '', secomDateTime: '' }))
        : JSON.parse(JSON.stringify(DEFAULT_BPMES));

      const schedule = preserve?.schedule
        ? JSON.parse(JSON.stringify(preserve.schedule))
        : JSON.parse(JSON.stringify(DEFAULT_SCHEDULE_DEZ_2026));

      const prevCnpa = preserve?.events
        ? preserve.events.filter(e => e.type === 'alerta_cnpa').map(e => ({ num: e.num || e.title, createdAt: e.createdAt, compared: false }))
        : [];

      const sysStatus = {};
      PASSAGEM_SYSTEMS.forEach(s => { sysStatus[s.id] = s.opts[0]; });

      const base = {
        version: 9,
        checklistLocked: false,
        checklistLockMeta: { lockedAt: '', lockedBy: '' },
        ...(opts?.manualDayStart ? { manualDayStartDate: formatDateISO(now) } : {}),
        ...(preserve?.adminPinHash ? { adminPinHash: String(preserve.adminPinHash) } : {}),
        ...(preserve?.masterAuthHint && typeof preserve.masterAuthHint === 'object'
          ? { masterAuthHint: JSON.parse(JSON.stringify(preserve.masterAuthHint)) }
          : {}),
        ...(preserve?.checklistCards && typeof preserve.checklistCards === 'object'
          ? { checklistCards: JSON.parse(JSON.stringify(preserve.checklistCards)) }
          : {}),
        checklistOptionalDone: {},
        startedAt: now.toISOString(),
        serviceDate: formatDateISO(now),
        serviceNotes: '',
        prevShiftNotes: (preserve?.passagem?.obsDia || preserve?.serviceNotes || '').trim(),
        avisosEmitidos: '',
        prevCnpaToCompare: prevCnpa,
        handoverModalShownKey: null,
        portDeadlineAlerted: {},
        customPopupAlerted: {},
        customPopupSnooze: {},
        ldmStatus: {},
        settings,
        customTasks: [],
        taskStates,
        activeMMRoundId: 'mm_12z',
        mmRounds: [
          criarRodadaMM('mm_12z', 'Rodada 12Z (Diurna)'),
          criarRodadaMM('mm_00z', 'Rodada 00Z (Noturna)')
        ],
        mmContingencia: !opts?.resetContingencia && preserve?.mmContingencia && typeof preserve.mmContingencia === 'object'
          ? JSON.parse(JSON.stringify(preserve.mmContingencia))
          : {
              active: false,
              fileName: '',
              updatedAt: '',
              updatedBy: '',
              roundHoraZ: '00',
              dateStr: '',
              pastaPremet: '',
              autoTranslateP2: true,
              parsed: null
            },
        events: [],
        bpmes,
        bpmesExpiredLog: Array.isArray(preserve?.bpmesExpiredLog) ? JSON.parse(JSON.stringify(preserve.bpmesExpiredLog)) : [],
        muralRecados: Array.isArray(preserve?.muralRecados) ? JSON.parse(JSON.stringify(preserve.muralRecados)) : [],
        ramais: preserve?.ramais && Array.isArray(preserve.ramais) && preserve.ramais.length
          ? JSON.parse(JSON.stringify(preserve.ramais))
          : JSON.parse(JSON.stringify(DEFAULT_RAMAIS)),
        senhasOperacionais: Array.isArray(preserve?.senhasOperacionais)
          ? JSON.parse(JSON.stringify(preserve.senhasOperacionais))
          : JSON.parse(JSON.stringify(DEFAULT_SENHAS_OPERACIONAIS)),
        bpmeAcervoV56: preserve?.bpmeAcervoV56 && typeof preserve.bpmeAcervoV56 === 'object'
          ? JSON.parse(JSON.stringify(preserve.bpmeAcervoV56))
          : { items: [], folderMeta: { name: '', lastSyncIso: '', autoIntervalMin: 0, lastSummary: '' }, updatedAt: '' },
        limpeza: preserve?.limpeza && Array.isArray(preserve.limpeza.order)
          ? JSON.parse(JSON.stringify(preserve.limpeza))
          : JSON.parse(JSON.stringify(DEFAULT_LIMPEZA)),
        txDate: formatDateISO(now),
        txMeta: {
          met12: '', met18: '', met00: '',
          safety1930: '', safety0730: '',
          safety1930Data: { snHora: '', snId: '', irHora: '', irId: '', irKb: '' },
          safety0730Data: { snHora: '', snId: '', irHora: '', irId: '', irKb: '' },
          delayReasons: {},
          rioRadio: '', avisos: 'NIL.'
        },
        schedule,
        passagem: {
          dateStart: formatDateISO(now),
          dateEnd: formatDateISO(tomorrow),
          passaAnalistaDia: '', passaOperadorDia: '', passaAnalistaNoite: '', passaPrevisor: '',
          assumeAnalistaDia: '', assumeOperadorDia: '', assumeAnalistaNoite: '', assumePrevisor: '',
          systems: sysStatus,
          atrasos: '',
          obsDia: '',
          avarias: preserve?.passagem?.avarias || 'Sem alterações.',
          avariasList: Array.isArray(preserve?.passagem?.avariasList)
            ? JSON.parse(JSON.stringify(preserve.passagem.avariasList))
            : [],
          ordensPerm: preserve?.passagem?.ordensPerm ||
            '- A NOMENCLATURA DOS BPMES NÃO PODE CONTER NÚMEROS (MINUTA DEVERÁ CONSTAR LETRAS).\n' +
            '- POR ORDEM DA CH-10, COLOCAR TODOS OS OSP NO ENVIO DO ALERTA CNPA (OSP NAV DGN, OSP ROTINA NORMAL, OSP DOMINGO E OSP-DHN SÁBADO).\n' +
            '- ATUALIZAR PREVISÃO LOCAL NO SITE EXTERNO COM OS ARQUIVOS .PHP QUE CHEGAM NO ZIMBRA (MANHÃ, 12H E 17H).\n' +
            '- METEOROMARINHA NO SITE: SOMENTE 24H (FIGURAMETEOROSITE.PHP) — NÃO É MAIS NECESSÁRIO ATUALIZAR O APP BOLETIM AO MAR.\n' +
            '- A PARTIR DE 29SET2026, SÓ SERÃO ENVIADOS OS BPMES FIXOS DA EACF E A PREVISÃO METEOCEANOGRÁFICA (AS DEMAIS FIXAS ESTÃO EM PREVISÃO LOCAL).\n' +
            '- POR DET DO CH-12.2, OS HORÁRIOS DO CONTROLE DE TRANSMISSÕES DEVERÃO SER PREENCHIDOS NA ÍNTEGRA.\n' +
            '- QUANDO HOUVER ATRASO NO ENVIO DO PORT, SAFETYNET OU SAFETYCAST (INCLUSIVE SECOM), JUSTIFICAR NA PASSAGEM DE SERVIÇO.',
          a4ManualHtml: null
        },
        flags: {
          date: formatDateISO(tomorrow),
          autoFetchedFor: null,
          h0800: { tempo: 'XT1', dir: 'YB1', int: 'YC3' },
          h1300: { tempo: 'XT1', dir: 'YB3', int: 'YC4' },
          sourceMsg: 'Buscando previsão automática em segundo plano para o dia seguinte (06–12h e 12–18h)...'
        },
        logs: [{ at: formatTimeHMS(now), text: 'Serviço 24h iniciado no Checklist Diário SMM.' }]
      };

      aplicarEscalaNoObjeto(base);
      return base;
    }

    function aplicarEscalaNoObjeto(st) {
      const rH = (st.schedule || []).find(r => r.date === st.passagem.dateStart);
      const rA = (st.schedule || []).find(r => r.date === st.passagem.dateEnd);
      if (rH) {
        st.passagem.passaAnalistaNoite = rH.noite || '';
        st.passagem.passaAnalistaDia = rH.dia || '';
        st.passagem.passaOperadorDia = rH.op || '';
        st.passagem.passaPrevisor = rH.prev || '';
      }
      if (rA) {
        st.passagem.assumeAnalistaNoite = rA.noite || '';
        st.passagem.assumeAnalistaDia = rA.dia || '';
        st.passagem.assumeOperadorDia = rA.op || '';
        st.passagem.assumePrevisor = rA.prev || '';
      }
    }

    function carregarEstado() {
      try {
        let raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          for (const lk of LEGACY_KEYS) {
            const old = localStorage.getItem(lk);
            if (old) {
              const pOld = JSON.parse(old);
              state = criarEstadoInicial(pOld);
              salvarEstado();
              return;
            }
          }
          state = criarEstadoInicial(null);
          salvarEstado();
          return;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.settings || !parsed.taskStates || !parsed.bpmes || !parsed.flags?.h0800?.tempo?.startsWith('XT')) {
          state = criarEstadoInicial(null);
        } else {
          state = parsed;
          if (!state.serviceDate) state.serviceDate = state.txDate || formatDateISO(new Date());
          const savedLocalTheme = lerTemaSalvoLocalSmmV52();
          state.settings.theme = savedLocalTheme || normalizarTemaSmmV52(state.settings.theme);
          if (!state.settings.voiceGender) state.settings.voiceGender = 'female';
          if (!state.settings.voiceRate || Number(state.settings.voiceRate) < 0.8) state.settings.voiceRate = 1.28;
          if (typeof state.settings.voiceName !== 'string') state.settings.voiceName = '';
          if (typeof state.settings.simcostaApiKey !== 'string') state.settings.simcostaApiKey = '';
          if (typeof state.settings.simcostaBuoyIds !== 'string') state.settings.simcostaBuoyIds = '';
          if (!state.portDeadlineAlerted || typeof state.portDeadlineAlerted !== 'object') state.portDeadlineAlerted = {};
          if (!state.customPopupAlerted || typeof state.customPopupAlerted !== 'object') state.customPopupAlerted = {};
          if (!state.customPopupSnooze || typeof state.customPopupSnooze !== 'object') state.customPopupSnooze = {};
          if (!state.settings.portAlertOverrides || typeof state.settings.portAlertOverrides !== 'object') state.settings.portAlertOverrides = {};
          if (!Array.isArray(state.settings.customPopupAlerts)) state.settings.customPopupAlerts = [];
          if (!Array.isArray(state.settings.ldmTimes) || state.settings.ldmTimes.length !== 4) state.settings.ldmTimes = [...DEFAULT_LDM_TIMES];
          if (typeof state.settings.ldmAutoMark !== 'boolean') state.settings.ldmAutoMark = true;
          if (!state.settings.handoverAlertTime) state.settings.handoverAlertTime = '06:30';
          if (typeof state.settings.handoverAlertEnabled !== 'boolean') state.settings.handoverAlertEnabled = true;
          if (!state.ldmStatus || typeof state.ldmStatus !== 'object') state.ldmStatus = {};
          DEFAULT_SCHEDULED_TASKS.forEach(t => {
            if (!state.taskStates[t.id]) state.taskStates[t.id] = { status: 'pending', completedAt: null, note: '', snoozeUntil: null, alertedKey: null, forceActiveToday: false };
          });
          (state.mmRounds || []).forEach(r => {
            if (!r.checks) r.checks = {};
            METEOROMARINHA_STEPS.forEach(s => { if (!r.checks[s.id]) r.checks[s.id] = { done: false, at: null }; });
          });
          PASSAGEM_SYSTEMS.forEach(s => { if (!state.passagem.systems[s.id]) state.passagem.systems[s.id] = s.opts[0]; });
          if (state.passagem && state.passagem.a4ManualHtml) {
            state.passagem.a4ManualHtml = sanitizarHtmlPassagemA4SMM(state.passagem.a4ManualHtml);
          }
          if (!Array.isArray(state.passagem.avariasList)) state.passagem.avariasList = [];
          if (!state.schedule || !state.schedule.length) state.schedule = JSON.parse(JSON.stringify(DEFAULT_SCHEDULE_DEZ_2026));
          if (!Array.isArray(state.prevCnpaToCompare)) state.prevCnpaToCompare = [];
          if (!Array.isArray(state.ramais) || !state.ramais.length) state.ramais = JSON.parse(JSON.stringify(DEFAULT_RAMAIS));
          if (!Array.isArray(state.senhasOperacionais)) state.senhasOperacionais = JSON.parse(JSON.stringify(DEFAULT_SENHAS_OPERACIONAIS));
          if (!state.bpmeAcervoV56 || typeof state.bpmeAcervoV56 !== 'object') {
            state.bpmeAcervoV56 = { items: [], folderMeta: { name: '', lastSyncIso: '', autoIntervalMin: 0, lastSummary: '' }, updatedAt: '' };
          }
          if (!Array.isArray(state.bpmeAcervoV56.items)) state.bpmeAcervoV56.items = [];
          if (!Array.isArray(state.bpmesExpiredLog)) state.bpmesExpiredLog = [];
          if (!state.limpeza || !Array.isArray(state.limpeza.order) || state.limpeza.order.length !== 3) {
            state.limpeza = JSON.parse(JSON.stringify(DEFAULT_LIMPEZA));
          }
          if (!state.txMeta) state.txMeta = {};
          if (!state.txMeta.delayReasons || typeof state.txMeta.delayReasons !== 'object') state.txMeta.delayReasons = {};
          state.checklistLocked = Boolean(state.checklistLocked);
          if (!state.checklistLockMeta || typeof state.checklistLockMeta !== 'object') {
            state.checklistLockMeta = { lockedAt: '', lockedBy: '' };
          }
        }
      } catch (e) { state = criarEstadoInicial(null); }
      finally {
        if (state && typeof state === 'object') {
          state.checklistLocked = Boolean(state.checklistLocked);
          if (!state.checklistLockMeta || typeof state.checklistLockMeta !== 'object') {
            state.checklistLockMeta = { lockedAt: '', lockedBy: '' };
          }
        }
        if (typeof sincronizarBaselineUndoSMM === 'function') sincronizarBaselineUndoSMM();
      }
    }

    function salvarEstadoLocalImediatoSMM() {
      if (stateSaveLocalTimer) { clearTimeout(stateSaveLocalTimer); stateSaveLocalTimer = null; }
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    }

    function flushEstadoEHistoricoLocalSMM() {
      if (stateSaveLocalTimer) salvarEstadoLocalImediatoSMM();
      if (historySaveTimer) {
        clearTimeout(historySaveTimer);
        historySaveTimer = null;
        try { salvarDiaNoHistorico(false); } catch (e) {}
      }
      if (typeof flushPushCloudSyncImediatoSMM === 'function') {
        try { flushPushCloudSyncImediatoSMM(); } catch (e) {}
      }
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('beforeunload', flushEstadoEHistoricoLocalSMM);
      window.addEventListener('pagehide', flushEstadoEHistoricoLocalSMM);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) flushEstadoEHistoricoLocalSMM();
      });
    }

    function salvarEstado() {
      if (typeof registrarFaseUndoAposMutacaoSMM === 'function') registrarFaseUndoAposMutacaoSMM();
      if (stateSaveLocalTimer) clearTimeout(stateSaveLocalTimer);
      stateSaveLocalTimer = setTimeout(() => {
        stateSaveLocalTimer = null;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
        if (typeof emitirPingChecklistV45 === 'function') emitirPingChecklistV45('portal');
      }, 120);
      clearTimeout(historySaveTimer);
      historySaveTimer = setTimeout(() => {
        historySaveTimer = null;
        salvarDiaNoHistorico(false);
      }, 2500);
      agendarPushCloudSync();
    }
    if (typeof window !== 'undefined') {
      window._smmBridgeLexicalGlobal = function _smmBridgeLexicalGlobal(name, getFn, setFn) {
        const g = typeof window !== 'undefined' ? window : globalThis;
        if (!g || !name || typeof getFn !== 'function') return;
        try {
          const desc = Object.getOwnPropertyDescriptor(g, name);
          if (desc && desc.configurable === false) return;
          if (Object.prototype.hasOwnProperty.call(g, name) && !desc?.get && g[name] !== undefined && getFn() == null && typeof setFn === 'function') {
            setFn(g[name]);
          }
          const propDef = { get: getFn, configurable: true, enumerable: true };
          if (typeof setFn === 'function') propDef.set = setFn;
          Object.defineProperty(g, name, propDef);
        } catch (_) {}
      };
      window._smmBridgeLexicalGlobal('state', () => state, (v) => { state = v; });
      window.DEFAULT_SCHEDULED_TASKS = DEFAULT_SCHEDULED_TASKS;
      window.METEOROMARINHA_STEPS = METEOROMARINHA_STEPS;
      window.EVENT_TEMPLATES = EVENT_TEMPLATES;
      window.getSmmStateV45 = () => state;
      window.getSmmScheduledTasksV45 = () => getAllScheduledTasks();
      window.getSmmMeteoroStepsV45 = getSmmMeteoroStepsForRoundV46;
      window.getSmmCustomChecklistCfgV46 = () => getCustomChecklistCfgV46();
      window.ehFainaSemHorarioSMM = ehFainaSemHorarioSMM;
      window.reordenarFainaChecklistV52 = reordenarFainaChecklistV52;
      window.alternarCampoHoraNovaFainaV52 = alternarCampoHoraNovaFainaV52;
      window.bpmeAtivaNoDiaSMM = bpmeAtivaNoDiaSMM;
      window.obterDiasSemanaBpmeSMM = obterDiasSemanaBpmeSMM;
      window.formatarBadgeDiasBpmeSMM = formatarBadgeDiasBpmeSMM;
      window.registrarDiaAtualNoLivroSubMoura = typeof registrarDiaAtualNoLivroSubMoura === 'function' ? registrarDiaAtualNoLivroSubMoura : undefined;
      window.atualizarTxMetaCampoV46 = (campo, val) => {
        if (!state.txMeta) state.txMeta = {};
        const key = String(campo || '').trim();
        const vStr = String(val || '').trim();
        if (/^met(12|18|00)(SendZ|RadioDhg)$/.test(key)) {
          const baseKey = key.slice(0, 5);
          const part = key.endsWith('SendZ') ? 'sendZ' : 'radioDhg';
          if (typeof atualizarPortDualSMM === 'function') {
            atualizarPortDualSMM(baseKey, part, vStr);
            return;
          }
        }
        state.txMeta[key] = vStr;
        if (/^met(12|18|00)$/.test(key) && typeof parsePortLegadoParaDualSMM === 'function') {
          const parsed = parsePortLegadoParaDualSMM(key.replace('met', ''), vStr);
          state.txMeta[key + 'SendZ'] = parsed.sendZ;
          state.txMeta[key + 'RadioDhg'] = parsed.radioDhg;
        }
        if (state.passagem?.systems && key.startsWith('met')) state.passagem.systems['PORT'] = 'ENVIADO';
        salvarEstado();
        if (typeof registrarDiaAtualNoLivroSubMoura === 'function') registrarDiaAtualNoLivroSubMoura();
        renderizarTudo();
      };
      window.atualizarCampoSafetyV46 = (slot, campo, val) => atualizarCampoSafety(slot, campo, val);
    }
    function registrarLog(text) { state.logs.unshift({ at: formatTimeHMS(new Date()), text }); if (state.logs.length > 160) state.logs.length = 160; }

    /* -------------------------------------------------------------------------
       4. UTILITÁRIOS
       ------------------------------------------------------------------------- */
    function pad2(n) { return String(n).padStart(2, '0'); }
    function formatTimeHM(d) { return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
    function formatTimeHMS(d) { return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`; }
    function formatTimeZulu(d) { return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}Z`; }
    function formatDateBR(iso) { if (!iso || !iso.includes('-')) return iso || '—'; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; }
    function formatDateMilShort(iso) {
      if (!iso || !iso.includes('-')) return iso || '';
      const [y, m, d] = iso.split('-');
      const mes = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'][parseInt(m, 10) - 1] || m;
      return `${d}${mes}${y.slice(2)}`;
    }
    function formatDateMilBarra(iso) {
      if (!iso || !iso.includes('-')) return iso || '';
      const [y, m, d] = iso.split('-');
      const mes = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'][parseInt(m, 10) - 1] || m;
      return `${d}/${mes}/${y}`;
    }
    function formatDateExtenso(iso) {
      if (!iso || !iso.includes('-')) return iso || '—';
      const [y, m, d] = iso.split('-');
      const meses = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
      return `${d} DE ${meses[parseInt(m, 10) - 1] || m} DE ${y}`;
    }
    function formatDateDiaMesCurto(d = new Date()) {
      const m = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][d.getMonth()];
      return `${pad2(d.getDate())}/${m}`;
    }
    function timeToMinutes(hhmm) { if (!hhmm || !hhmm.includes(':')) return 0; const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; }
    function relativeShiftMinutes(hhmm) { return (timeToMinutes(hhmm) - timeToMinutes(state.settings.shiftStart || '07:30') + 1440) % 1440; }
    function nowShiftMinutes(now = new Date()) { return (now.getHours() * 60 + now.getMinutes() - timeToMinutes(state.settings.shiftStart || '07:30') + 1440) % 1440; }

    function getTaskScheduledDate(hhmm, now = new Date()) {
      const startMin = timeToMinutes(state.settings.shiftStart || '07:30');
      const curMin = now.getHours() * 60 + now.getMinutes();
      const s = new Date(now);
      s.setSeconds(0, 0);
      s.setHours(Math.floor(startMin / 60), startMin % 60, 0, 0);
      if (curMin < startMin) s.setDate(s.getDate() - 1);
      return new Date(s.getTime() + relativeShiftMinutes(hhmm) * 60000);
    }

    function ehRodadaPort18V46(round) {
      const nm = String(round?.name || round?.id || '').toUpperCase();
      return nm.includes('18') && (nm.includes('PORT') || nm.includes('EMENDA') || nm.includes('EXT'));
    }

    function ehFainaSemHorarioSMM(task) {
      return Boolean(task?.noTime || !String(task?.time || '').trim());
    }

    function getCustomChecklistCfgV46() {
      const def = { hidden: {}, deleted: {}, renamed: {}, added: {}, mmOrder: [], mmOverrides: {}, taskOrder: [], taskOverrides: {} };
      if (!state || !state.settings) return def;
      if (!state.settings.customChecklistV46 || typeof state.settings.customChecklistV46 !== 'object') {
        state.settings.customChecklistV46 = { ...def };
      }
      const c = state.settings.customChecklistV46;
      if (!c.hidden || typeof c.hidden !== 'object') c.hidden = {};
      if (!c.deleted || typeof c.deleted !== 'object') c.deleted = {};
      if (!c.renamed || typeof c.renamed !== 'object') c.renamed = {};
      if (!c.added || typeof c.added !== 'object') c.added = {};
      if (!Array.isArray(c.mmOrder)) c.mmOrder = [];
      if (!c.mmOverrides || typeof c.mmOverrides !== 'object') c.mmOverrides = {};
      if (!Array.isArray(c.taskOrder)) c.taskOrder = [];
      if (!c.taskOverrides || typeof c.taskOverrides !== 'object') c.taskOverrides = {};
      return c;
    }

    function getAllScheduledTasks() {
      const cfg = getCustomChecklistCfgV46();
      const base = DEFAULT_SCHEDULED_TASKS.filter(t => !cfg.hidden?.[`fixed:${t.id}`] && !cfg.deleted?.[`fixed:${t.id}`]).map(t => {
        const ovLegacy = (state.settings.taskOverrides && state.settings.taskOverrides[t.id]) || {};
        const ov = (cfg.taskOverrides && cfg.taskOverrides[t.id]) || {};
        const noTime = ov.noTime !== undefined ? Boolean(ov.noTime) : ehFainaSemHorarioSMM({ time: ov.time ?? ovLegacy.time ?? t.time });
        const timeVal = noTime ? '' : String(ov.time !== undefined ? ov.time : (ovLegacy.time || t.time || ''));
        return {
          ...t,
          title: ov.title || cfg.renamed?.[`fixed:${t.id}`] || t.title,
          desc: ov.desc !== undefined ? String(ov.desc) : (t.desc || ''),
          noTime,
          time: timeVal,
          alertEnabled: typeof ov.alertEnabled === 'boolean' ? ov.alertEnabled : (typeof ovLegacy.alertEnabled === 'boolean' ? ovLegacy.alertEnabled : (!noTime && t.alertEnabled)),
          isCustom: false
        };
      });
      const customs = (state.customTasks || []).map(t => ({
        ...t,
        noTime: ehFainaSemHorarioSMM(t),
        time: ehFainaSemHorarioSMM(t) ? '' : String(t.time || ''),
        isCustom: true
      }));
      const combined = [...base, ...customs];
      const order = Array.isArray(cfg.taskOrder) ? cfg.taskOrder : [];
      const orderIdx = new Map(order.map((id, i) => [id, i]));
      return combined.sort((a, b) => {
        const ia = orderIdx.has(a.id) ? orderIdx.get(a.id) : null;
        const ib = orderIdx.has(b.id) ? orderIdx.get(b.id) : null;
        if (ia !== null && ib !== null) return ia - ib;
        if (ia !== null) return -1;
        if (ib !== null) return 1;
        const noA = ehFainaSemHorarioSMM(a);
        const noB = ehFainaSemHorarioSMM(b);
        if (noA && !noB) return 1;
        if (!noA && noB) return -1;
        if (noA && noB) return String(a.id).localeCompare(String(b.id));
        return relativeShiftMinutes(a.time) - relativeShiftMinutes(b.time);
      });
    }

    function reordenarFainaChecklistV52(dragId, targetId) {
      if (!dragId || !targetId || dragId === targetId) return false;
      const cfg = getCustomChecklistCfgV46();
      const orderedIds = getAllScheduledTasks().map(t => t.id);
      const fromIdx = orderedIds.indexOf(dragId);
      const toIdx = orderedIds.indexOf(targetId);
      if (fromIdx < 0 || toIdx < 0) return false;
      const [moved] = orderedIds.splice(fromIdx, 1);
      orderedIds.splice(toIdx, 0, moved);
      cfg.taskOrder = orderedIds;
      salvarEstado();
      renderizarFainasProgramadas();
      atualizarContadoresTopo();
      if (typeof renderizarFullscreenChecklistV45 === 'function') renderizarFullscreenChecklistV45();
      return true;
    }

    function getSmmMeteoroStepsForRoundV46(round) {
      const cfg = getCustomChecklistCfgV46();
      const isP18 = ehRodadaPort18V46(round);
      const is00z = round?.id === 'mm_00z' || /00z/i.test(String(round?.name || round?.id || ''));
      const port18Skip = new Set(['safetynet', 'safetynet_planilha', 'iridium', 'iridium_planilha']);
      const overrides = cfg.mmOverrides || {};
      const applyMeta = s => {
        const ov = overrides[s.id] || {};
        const defaultLabel = s.id === 'port18_sigad' ? 'PORT 18 via SIGAD (Envio SMM + DHG Rádio)' : s.label;
        const legacyP18Re = /^PORT 18 via SIGAD \(Manh[ãa]\s*[—-]\s*sem SafetyNET\/SafetyCAST\)$/i;
        const rawOvLbl = ov.label;
        const rawRenamed = cfg.renamed?.[`mm:${s.id}`];
        const cleanOvLbl = (rawOvLbl && !(s.id === 'port18_sigad' && legacyP18Re.test(String(rawOvLbl).trim()))) ? rawOvLbl : '';
        const cleanRenLbl = (rawRenamed && !(s.id === 'port18_sigad' && legacyP18Re.test(String(rawRenamed).trim()))) ? rawRenamed : '';
        const lbl = cleanOvLbl || cleanRenLbl || defaultLabel;
        const mode = (ov.mode === 'auto' || ov.mode === 'manual') ? ov.mode : (s.mode || 'manual');
        const defaultHint = s.id === 'port18_sigad'
          ? 'Envio manual do PORT 18 via SIGAD — somente Envio SMM e DHG Envio Rádio (sincroniza 18Z)'
          : (s.hint || '');
        const hint = ov.hint !== undefined ? String(ov.hint) : defaultHint;
        const sub = ov.sub !== undefined ? Boolean(ov.sub) : Boolean(s.sub);
        return { ...s, label: lbl, mode, hint, sub };
      };
      const base = METEOROMARINHA_STEPS.filter(s => {
        if (isP18 && port18Skip.has(s.id)) return false;
        if (is00z && s.id === 'port18_sigad') return false;
        if (cfg.hidden?.[`mm:${s.id}`] || cfg.deleted?.[`mm:${s.id}`]) return false;
        return true;
      }).map(applyMeta);
      const added = (Array.isArray(cfg.added?.mm) ? cfg.added.mm : [])
        .filter(x => x && !cfg.hidden?.[`mm:${x.id}`] && !cfg.deleted?.[`mm:${x.id}`])
        .map(applyMeta);
      const all = [...base, ...added];
      const mmOrder = Array.isArray(cfg.mmOrder) ? cfg.mmOrder : [];
      if (!mmOrder.length) return all;
      const idxMap = new Map(mmOrder.map((id, i) => [id, i]));
      return all.sort((a, b) => {
        const ia = idxMap.has(a.id) ? idxMap.get(a.id) : 9999;
        const ib = idxMap.has(b.id) ? idxMap.get(b.id) : 9999;
        return ia - ib;
      });
    }

    function getSmmEventStepsV46(eventType) {
      const cfg = getCustomChecklistCfgV46();
      const aliasMap = { nota: 'nota_imprensa', cnpa: 'alerta_cnpa', avisos: 'aviso' };
      const canonKey = aliasMap[eventType] || eventType;
      const baseTpl = EVENT_TEMPLATES[canonKey] || EVENT_TEMPLATES[eventType] || EVENT_TEMPLATES.aviso;
      const base = (baseTpl.steps || []).filter(s => !cfg.hidden?.[`${canonKey}:${s.id}`]).map(s => ({
        ...s,
        label: cfg.renamed?.[`${canonKey}:${s.id}`] || s.label
      }));
      const added = Array.isArray(cfg.added?.[canonKey]) ? cfg.added[canonKey].filter(x => !cfg.hidden?.[`${canonKey}:${x.id}`]) : [];
      return [...base, ...added];
    }

    function isTaskActiveToday(task, now = new Date()) {
      if (task.conditionalCnpa) {
        if (state.taskStates[task.id]?.forceActiveToday) return true;
        return Array.isArray(state.prevCnpaToCompare) && state.prevCnpaToCompare.length > 0;
      }
      if (!task.daysOfWeek || !task.daysOfWeek.length) return true;
      if (state.taskStates[task.id]?.forceActiveToday) return true;
      return task.daysOfWeek.includes(getTaskScheduledDate(task.time, now).getDay());
    }

    function formatDaysLabel(days) { const map = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']; return days.map(d => map[d]).join('/'); }
    function formatCountdown(min) { if (min <= 0) return 'agora'; const h = Math.floor(min / 60), m = min % 60; return h === 0 ? `${m}m` : `${h}h${pad2(m)}`; }
    function escapeHtml(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

    function escJsAttrSMM(val) {
      return escapeHtml(
        String(val ?? '')
          .replace(/\\/g, '\\\\')
          .replace(/'/g, "\\'")
          .replace(/\r/g, '\\r')
          .replace(/\n/g, '\\n')
      );
    }

    function sanitizarHtmlPassagemA4SMM(rawHtml) {
      if (rawHtml === null || rawHtml === undefined) return null;
      const src = String(rawHtml);
      if (!src.trim()) return '';
      const FORBIDDEN_TAGS = new Set([
        'SCRIPT', 'IFRAME', 'FRAME', 'FRAMESET', 'OBJECT', 'EMBED', 'APPLET',
        'FORM', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'META', 'LINK', 'BASE',
        'STYLE', 'SVG', 'MATH', 'TEMPLATE', 'AUDIO', 'VIDEO', 'SOURCE', 'TRACK',
        'CANVAS', 'NOSCRIPT'
      ]);
      const isSafeUrl = (val) => {
        const clean = String(val || '').replace(/[\u0000-\u0020]+/g, '').trim();
        if (!clean) return true;
        if (/^#/i.test(clean)) return true;
        if (/^https?:\/\//i.test(clean)) return true;
        if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(clean)) return true;
        return false;
      };
      const cleanStyle = (st) => {
        const s = String(st || '');
        if (!s) return '';
        if (/expression\s*\(|javascript\s*:|vbscript\s*:|-moz-binding|behavior\s*:|@import|url\s*\(/i.test(s)) {
          return s
            .replace(/expression\s*\([^)]*\)/gi, '')
            .replace(/url\s*\([^)]*\)/gi, '')
            .replace(/(?:javascript|vbscript)\s*:[^;]*/gi, '')
            .replace(/(?:-moz-binding|behavior)\s*:[^;]*/gi, '')
            .trim();
        }
        return s;
      };
      if (typeof DOMParser !== 'undefined') {
        try {
          const parser = new DOMParser();
          const doc = parser.parseFromString(src, 'text/html');
          if (doc && doc.body) {
            const walk = (node) => {
              const children = Array.from(node.childNodes || []);
              for (let i = 0; i < children.length; i++) {
                const ch = children[i];
                if (ch.nodeType === 1) {
                  const tag = String(ch.tagName || '').toUpperCase();
                  if (FORBIDDEN_TAGS.has(tag)) {
                    ch.remove();
                    continue;
                  }
                  const attrs = Array.from(ch.attributes || []);
                  for (let j = 0; j < attrs.length; j++) {
                    const aName = String(attrs[j].name || '').toLowerCase();
                    const aVal = String(attrs[j].value || '');
                    if (aName.startsWith('on') || aName === 'srcdoc' || aName === 'formaction' || aName === 'xlink:href' || aName === 'xmlns') {
                      ch.removeAttribute(attrs[j].name);
                    } else if (aName === 'href' || aName === 'src' || aName === 'action' || aName === 'background' || aName === 'poster') {
                      if (!isSafeUrl(aVal)) ch.removeAttribute(attrs[j].name);
                    } else if (aName === 'style') {
                      const cs = cleanStyle(aVal);
                      if (cs) ch.setAttribute('style', cs);
                      else ch.removeAttribute('style');
                    }
                  }
                  walk(ch);
                } else if (ch.nodeType === 8) {
                  ch.remove();
                }
              }
            };
            walk(doc.body);
            return doc.body.innerHTML;
          }
        } catch (_) {}
      }
      // Fallback determinístico para ambientes sem DOMParser (ex.: testes Node vm)
      let out = src;
      const pairedRe = /<(script|iframe|frame|frameset|object|embed|applet|form|style|svg|math|template|audio|video|canvas|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
      const singleRe = /<\/?(?:script|iframe|frame|frameset|object|embed|applet|form|input|button|select|textarea|meta|link|base|style|svg|math|template|audio|video|source|track|canvas|noscript)\b[^>]*>/gi;
      let prev = '';
      for (let pass = 0; pass < 4 && out !== prev; pass++) {
        prev = out;
        out = out.replace(pairedRe, '').replace(singleRe, '');
      }
      out = out
        .replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+(?:srcdoc|formaction|xlink:href)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+(href|src|action|background|poster)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi, (m, attr, v1, v2, v3) => {
          const val = v1 ?? v2 ?? v3 ?? '';
          return isSafeUrl(val) ? ` ${attr}="${escapeHtml(val)}"` : '';
        })
        .replace(/\s+style\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, (m, v1, v2) => {
          const cs = cleanStyle(v1 ?? v2 ?? '');
          return cs ? ` style="${escapeHtml(cs)}"` : '';
        });
      return out;
    }

    function smmFetchComTimeoutIntegral(url, opts = {}, timeoutMs = 12000) {
      const ms = Math.max(500, Number(timeoutMs || 12000));
      const rawOpts = (opts && typeof opts === 'object') ? opts : {};
      const extSignal = rawOpts.signal || null;
      const cleanOpts = { ...rawOpts };
      delete cleanOpts.signal;
      delete cleanOpts.timeoutMs;

      if (extSignal?.aborted) {
        const ae = new Error('SMM_FETCH_ABORTED');
        ae.name = 'AbortError';
        return Promise.reject(ae);
      }
      if (typeof AbortController === 'undefined') {
        return fetch(url, cleanOpts);
      }

      const ctrl = new AbortController();
      let cleaned = false;
      let onExtAbort = null;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        if (timer) clearTimeout(timer);
        if (extSignal && onExtAbort && typeof extSignal.removeEventListener === 'function') {
          extSignal.removeEventListener('abort', onExtAbort);
        }
      };
      if (extSignal && typeof extSignal.addEventListener === 'function') {
        onExtAbort = () => { try { ctrl.abort(extSignal.reason || new Error('SMM_FETCH_ABORTED')); } catch (_) {} };
        extSignal.addEventListener('abort', onExtAbort, { once: true });
      }
      const timer = setTimeout(() => {
        try { ctrl.abort(new Error(`SMM_FETCH_TIMEOUT_${ms}MS`)); } catch (_) {}
      }, ms);
      if (typeof timer.unref === 'function') timer.unref();

      const reqMethod = String(cleanOpts.method || 'GET').toUpperCase();
      return fetch(url, { ...cleanOpts, signal: ctrl.signal }).then((resp) => {
        if (!resp || resp.status === 204 || resp.status === 304 || reqMethod === 'HEAD') {
          cleanup();
          return resp;
        }
        const wrapReader = (methodName) => function () {
          if (typeof resp[methodName] !== 'function') {
            cleanup();
            return Promise.resolve(null);
          }
          return new Promise((resolve, reject) => {
            if (ctrl.signal.aborted) {
              cleanup();
              const errAb = ctrl.signal.reason instanceof Error ? ctrl.signal.reason : new Error(`SMM_FETCH_TIMEOUT_${ms}MS`);
              errAb.name = 'AbortError';
              reject(errAb);
              return;
            }
            const onAbortRead = () => {
              cleanup();
              const errAb = ctrl.signal.reason instanceof Error ? ctrl.signal.reason : new Error(`SMM_FETCH_TIMEOUT_${ms}MS`);
              errAb.name = 'AbortError';
              reject(errAb);
            };
            ctrl.signal.addEventListener('abort', onAbortRead, { once: true });
            Promise.resolve(resp[methodName].call(resp)).then(
              (val) => {
                ctrl.signal.removeEventListener('abort', onAbortRead);
                cleanup();
                resolve(val);
              },
              (err) => {
                ctrl.signal.removeEventListener('abort', onAbortRead);
                cleanup();
                reject(err);
              }
            );
          });
        };
        return {
          ok: resp.ok,
          status: resp.status,
          statusText: resp.statusText,
          headers: resp.headers,
          url: resp.url,
          redirected: resp.redirected,
          type: resp.type,
          body: resp.body,
          clone: () => (typeof resp.clone === 'function' ? resp.clone() : resp),
          text: wrapReader('text'),
          json: wrapReader('json'),
          arrayBuffer: wrapReader('arrayBuffer'),
          blob: wrapReader('blob')
        };
      }, (err) => {
        cleanup();
        throw err;
      });
    }

    if (typeof window !== 'undefined') {
      window.escJsAttrSMM = escJsAttrSMM;
      window.sanitizarHtmlPassagemA4SMM = sanitizarHtmlPassagemA4SMM;
      window.smmFetchComTimeoutIntegral = smmFetchComTimeoutIntegral;
    }

    function avaliarValidadeBpme(termino, refNow) {
      if (!termino) return 'ok';
      const txt = String(termino).trim().toUpperCase();
      if (txt === 'ASD' || txt === 'FIXA' || txt === '-') return 'ok';
      const now = refNow instanceof Date ? refNow : new Date();
      const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      let endUtc = null;
      if (typeof parsearDataHoraUtcBpme === 'function') {
        const dtUtc = parsearDataHoraUtcBpme(txt);
        if (dtUtc) endUtc = Date.UTC(dtUtc.getUTCFullYear(), dtUtc.getUTCMonth(), dtUtc.getUTCDate());
      }
      if (endUtc === null && typeof parseDataBpmeFlex === 'function') {
        const dtFlex = parseDataBpmeFlex(txt);
        if (dtFlex) endUtc = Date.UTC(dtFlex.getFullYear(), dtFlex.getMonth(), dtFlex.getDate());
      }
      if (endUtc === null) {
        const m = txt.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
        if (!m) return 'ok';
        let y = m[3] ? parseInt(m[3], 10) : now.getUTCFullYear();
        if (y < 100) y += 2000;
        endUtc = Date.UTC(y, parseInt(m[2], 10) - 1, parseInt(m[1], 10));
      }
      // Regra operacional SMM (v56.4): encerra 24h antes do término (último envio = só 24h na véspera)
      const diff = Math.round((endUtc - todayUtc) / 86400000);
      return diff <= 0 ? 'expired' : diff === 1 ? 'ending' : 'ok';
    }

    function canalUsaEmailOuSite(c) { const u = (c || '').toUpperCase(); return u.includes('MAIL') || u.includes('SITE') || u.includes('WHATSAPP'); }
    function canalUsaRecim(c) { return (c || '').toUpperCase().includes('RECIM'); }
    function bpmeEstaConcluida(b) {
      return (!canalUsaEmailOuSite(b.canal) || !!b.emailTimeZ) && (!canalUsaRecim(b.canal) || !!b.recimTimeZ);
    }

    /* -------------------------------------------------------------------------
       5. NAVEGAÇÃO (4 ABAS), TEMA, MODO TV E MODAL GENÉRICO PERSONALIZADO
       ------------------------------------------------------------------------- */
    function trocarAbaPrincipal(aba, _skipHist = false) {
      if (!_skipHist && typeof registrarPassoNavegacao === 'function') registrarPassoNavegacao();
      document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
      document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
      const map = {
        checklist: ['viewChecklist', 'navTabChecklist'],
        transmissoes: ['viewTransmissoes', 'navTabTransmissoes'],
        bandeiras: ['viewBandeiras', 'navTabBandeiras'],
        passagem: ['viewPassagem', 'navTabPassagem'],
        ramais: ['viewRamais', 'navTabRamais'],
        limpeza: ['viewLimpeza', 'navTabLimpeza'],
        senhas: ['viewSenhas', 'navTabSenhas'],
        bpme: ['viewBpme', 'navTabBpme'],
        sinotica: ['viewSinotica', 'navTabSinotica']
      };
      const [vId, tId] = map[aba] || map.checklist;
      document.getElementById(vId).classList.add('active');
      document.getElementById(tId).classList.add('active');
      if (aba === 'transmissoes') renderizarTransmissoes();
      if (aba === 'bandeiras') renderizarBandeiras();
      if (aba === 'passagem') renderizarPassagem();
      if (aba === 'ramais') renderizarAbaRamais();
      if (aba === 'limpeza') renderizarAbaLimpeza();
      if (aba === 'senhas') renderizarAbaSenhas();
      if (aba === 'bpme' && typeof renderizarCentralBpmeV56 === 'function') renderizarCentralBpmeV56('common');
      if (aba === 'sinotica' && typeof renderizarModuloCartaSinoticaV59 === 'function') renderizarModuloCartaSinoticaV59();
      if (typeof atualizarBotoesVoltarUI === 'function') atualizarBotoesVoltarUI();
    }

    function trocarSubAbaPassagem(sub, btn) {
      document.querySelectorAll('.ps-subtab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.ps-subview').forEach(v => v.classList.remove('active'));
      if (btn) btn.classList.add('active');
      const map = { equipe: 'psSubEquipe', escalas: 'psSubEscalas', sistemas: 'psSubSistemas', notas: 'psSubNotas' };
      const el = document.getElementById(map[sub]);
      if (el) el.classList.add('active');
    }

    function alternarTema() {
      const cur = normalizarTemaSmmV52(state.settings.theme);
      const next = cur === 'dark' ? THEME_ORDER[0] : THEME_ORDER[1];
      state.settings.theme = next.id;
      try { localStorage.setItem(SMM_THEME_STORAGE_KEY, next.id); } catch (_) {}
      aplicarTemaUI(); salvarEstado();
    }
    function alternarModoTV() {
      state.settings.scale = state.settings.scale === 'tv' ? 'normal' : 'tv';
      salvarEstado(); aplicarTemaUI();
    }
    function aplicarTemaUI() {
      const theme = normalizarTemaSmmV52(state.settings.theme), scale = state.settings.scale || 'normal';
      state.settings.theme = theme;
      if (theme === _lastAppliedTheme && scale === _lastAppliedScale) return;
      _lastAppliedTheme = theme;
      _lastAppliedScale = scale;
      document.documentElement.setAttribute('data-theme', theme);
      document.documentElement.setAttribute('data-scale', scale);
      try { localStorage.setItem(SMM_THEME_STORAGE_KEY, theme); } catch (_) {}
      const metaColor = document.querySelector('meta[name="theme-color"]');
      if (metaColor) metaColor.setAttribute('content', theme === 'dark' ? '#18181B' : '#F8FAFC');
      const curT = THEME_ORDER.find(t => t.id === theme) || THEME_ORDER[0];
      const btnT = document.getElementById('btnTheme');
      if (btnT) { btnT.textContent = theme === 'dark' ? '🌑' : '☀️'; btnT.title = `Tema atual: ${curT.label} (clique para trocar)`; }
      const btnTv = document.getElementById('btnTvScale');
      if (btnTv) btnTv.className = scale === 'tv' ? 'btn btn-icon btn-primary smm-desktop-tool' : 'btn btn-icon btn-info smm-desktop-tool';
      if (typeof atualizarBotaoTemaTopbarV51 === 'function') atualizarBotaoTemaTopbarV51();
    }

    function abrirInlineInput(titulo, label, valorInicial, placeholder, cb) {
      inlineInputCallback = cb;
      document.getElementById('inlineInputTitle').textContent = titulo;
      document.getElementById('inlineInputLabel').textContent = label;
      const inp = document.getElementById('inlineInputField');
      inp.value = valorInicial || '';
      inp.placeholder = placeholder || '';
      document.getElementById('inlineInputBackdrop').classList.add('open');
      setTimeout(() => inp.focus(), 40);
    }

    function confirmarInlineInput() {
      const val = document.getElementById('inlineInputField').value.trim();
      fecharModal('inlineInputBackdrop');
      if (inlineInputCallback) { const fn = inlineInputCallback; inlineInputCallback = null; fn(val); }
    }

    function abrirConfirmacao(titulo, mensagem, onConfirm, btnTexto = 'Confirmar', isDanger = false) {
      confirmModalCallback = onConfirm;
      document.getElementById('confirmModalTitle').textContent = titulo;
      document.getElementById('confirmModalMessage').textContent = mensagem;
      document.getElementById('confirmModalHead').className = `std-modal-head ${isDanger ? 'is-danger' : 'is-warn'}`;
      const okBtn = document.getElementById('confirmModalBtnOk');
      okBtn.textContent = btnTexto;
      okBtn.className = isDanger ? 'btn btn-danger' : 'btn btn-primary';
      document.getElementById('confirmModalBackdrop').classList.add('open');
    }
    function fecharModalConfirmacao() {
      confirmModalCallback = null;
      fecharModal('confirmModalBackdrop');
    }
    function executarConfirmacaoModal() {
      const fn = confirmModalCallback;
      confirmModalCallback = null;
      fecharModal('confirmModalBackdrop');
      if (fn) fn();
    }

    /* -------------------------------------------------------------------------
       6. ÁUDIO E ALERTAS CENTRALIZADOS
       ------------------------------------------------------------------------- */
    function garantirAudioContext() {
      if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      if (audioCtx) audioUnlocked = true;
      atualizarStatusAudioUI();
    }
    function ativarOuAlternarAudio() {
      if (!audioUnlocked) { garantirAudioContext(); tocarSomConfirmacao(); }
      else { audioUnlocked = false; pararRepeticaoSonora(); atualizarStatusAudioUI(); }
    }
    function atualizarStatusAudioUI() {
      const btn = document.getElementById('btnAudioToggle');
      if (!btn) return;
      if (audioUnlocked) {
        btn.innerHTML = `<svg class="audio-svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.22"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg><span>Som</span>`;
        btn.className = 'btn btn-success btn-sm smm-desktop-tool';
        btn.title = 'Alertas sonoros ATIVADOS — clique para silenciar';
      } else {
        btn.innerHTML = `<svg class="audio-svg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.18"/><line x1="23" y1="9" x2="17" y2="15" stroke="#fca5a5" stroke-width="2.5"/><line x1="17" y1="9" x2="23" y2="15" stroke="#fca5a5" stroke-width="2.5"/><line x1="2" y1="2" x2="22" y2="22" stroke="#ef4444" stroke-width="2.3"/></svg><span>Mudo</span>`;
        btn.className = 'btn btn-warn btn-sm smm-desktop-tool';
        btn.title = 'Alertas sonoros SILENCIADOS — clique para ativar o som';
      }
    }
    function tocarSomAlerta() {
      if (!audioUnlocked) return;
      try {
        garantirAudioContext(); if (!audioCtx) return;
        const now = audioCtx.currentTime;
        [{ f: 880, s: 0, d: 0.16 }, { f: 1175, s: 0.2, d: 0.16 }, { f: 880, s: 0.42, d: 0.16 }, { f: 1175, s: 0.62, d: 0.24 }].forEach(n => {
          const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
          osc.type = 'triangle'; osc.frequency.setValueAtTime(n.f, now + n.s);
          g.gain.setValueAtTime(0.001, now + n.s); g.gain.exponentialRampToValueAtTime(0.28, now + n.s + 0.02); g.gain.exponentialRampToValueAtTime(0.001, now + n.s + n.d);
          osc.connect(g); g.connect(audioCtx.destination); osc.start(now + n.s); osc.stop(now + n.s + n.d + 0.02);
        });
      } catch (e) {}
    }
    function tocarSomConfirmacao() {
      if (!audioUnlocked) return;
      try {
        garantirAudioContext(); if (!audioCtx) return;
        const now = audioCtx.currentTime, osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(660, now); osc.frequency.exponentialRampToValueAtTime(990, now + 0.11);
        g.gain.setValueAtTime(0.001, now); g.gain.exponentialRampToValueAtTime(0.14, now + 0.02); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(g); g.connect(audioCtx.destination); osc.start(now); osc.stop(now + 0.16);
      } catch (e) {}
    }
    function iniciarRepeticaoSonora() { pararRepeticaoSonora(); tocarSomAlerta(); if (state.settings.soundMode === 'repeat') alertBeepInterval = setInterval(() => { if (activeAlertId) tocarSomAlerta(); }, 25000); }
    function pararRepeticaoSonora() { if (alertBeepInterval) { clearInterval(alertBeepInterval); alertBeepInterval = null; } }
    function iniciarPiscaTitulo(txt) { pararPiscaTitulo(); let t = false; titleBlinkInterval = setInterval(() => { document.title = t ? BASE_TITLE : `🔔 ${txt}`; t = !t; }, 1000); }
    function pararPiscaTitulo() { if (titleBlinkInterval) { clearInterval(titleBlinkInterval); titleBlinkInterval = null; } document.title = BASE_TITLE; }
    function solicitarNotificacaoDesktop() {
      if (!('Notification' in window)) { mostrarToast('Navegador sem suporte a notificações.'); return; }
      Notification.requestPermission().then(p => mostrarToast(p === 'granted' ? '🔔 Notificações ativadas!' : 'Permissão negada.'));
    }
    function enviarNotificacaoDesktop(t, c) { if ('Notification' in window && Notification.permission === 'granted') { try { new Notification(t, { body: c }); } catch (e) {} } }

    const DEFAULT_PORT_ALERTS = [
      { id: 'port12', time: '14:10', roundId: 'mm_12z', stepId: 'port_sigad', label: 'Prazo PORT 12 (até 14:30P / 17:30Z)', desc: 'O envio do PORT 12 ainda não foi marcado no Meteoromarinha. Assim que enviar pelo SIGAD, dê o check no Meteoromarinha.' },
      { id: 'port18_17h', time: '17:00', roundId: 'mm_12z', stepId: 'port18_sigad', label: 'Enviar PORT 18 via SIGAD (Envio SMM + DHG Rádio)', desc: 'Horário previsto para envio do PORT 18 pelo SIGAD (somente Envio SMM e DHG Envio Rádio).' },
      { id: 'port18', time: '20:10', roundId: 'mm_12z', stepId: 'port18_sigad', label: 'Reforço Prazo PORT 18 (até 20:30P / 23:30Z)', desc: 'O envio do PORT 18 ainda não foi marcado no Meteoromarinha. Assim que enviar pelo SIGAD, dê o check (somente Envio SMM e DHG Envio Rádio).' },
      { id: 'port00', time: '02:10', roundId: 'mm_00z', stepId: 'port_sigad', label: 'Prazo PORT 00 (até 02:30P / 05:30Z)', desc: 'O envio do PORT 00 ainda não foi marcado no Meteoromarinha. Assim que enviar pelo SIGAD, dê o check no Meteoromarinha.' }
    ];

    function getPortAlertsConfiguradosSMM() {
      const ov = (state && state.settings && state.settings.portAlertOverrides) || {};
      return DEFAULT_PORT_ALERTS.map(p => {
        const cur = ov[p.id] || {};
        const validTime = (typeof cur.time === 'string' && /^\d{2}:\d{2}$/.test(cur.time.trim())) ? cur.time.trim() : p.time;
        return {
          ...p,
          time: validTime,
          enabled: cur.enabled !== false
        };
      });
    }

    function verificarAlertasAgendados() {
      const now = new Date(), nowMs = now.getTime(), curRel = nowShiftMinutes(now);
      getAllScheduledTasks().forEach(task => {
        if (ehFainaSemHorarioSMM(task)) return;
        const st = state.taskStates[task.id];
        if (!st || st.status !== 'pending' || !task.alertEnabled || !isTaskActiveToday(task, now)) return;
        if (st.snoozeUntil) {
          if (nowMs >= st.snoozeUntil) { st.snoozeUntil = null; st.alertedKey = 'sn_' + Math.floor(nowMs / 60000); salvarEstado(); enfileirarAlerta(task.id); }
          return;
        }
        const diff = curRel - relativeShiftMinutes(task.time);
        const key = getTaskScheduledDate(task.time, now).toISOString().slice(0, 16);
        if (diff >= 0 && diff <= 2 && st.alertedKey !== key) { st.alertedKey = key; salvarEstado(); enfileirarAlerta(task.id); }
      });
      verificarLdmAutomatico(now);
      verificarPrazosPortNoMeteoromarinha(now);
      verificarAlertasPopupCustomizadosSMM(now);
      if (typeof verificarAlertasAgendaPopupV58 === 'function') verificarAlertasAgendaPopupV58();
      verificarPainelPassagemAutomatico(now);
    }

    function verificarPrazosPortNoMeteoromarinha(now = new Date()) {
      const curRel = nowShiftMinutes(now);
      const prazos = getPortAlertsConfiguradosSMM();
      if (!state.portDeadlineAlerted) state.portDeadlineAlerted = {};
      prazos.forEach(p => {
        if (!p.enabled) return;
        const round = (state.mmRounds || []).find(r => r.id === p.roundId);
        if (round?.checks?.[p.stepId]?.done) return;
        const diff = curRel - relativeShiftMinutes(p.time);
        const key = getTaskScheduledDate(p.time, now).toISOString().slice(0, 16);
        if (diff >= 0 && diff <= 2 && state.portDeadlineAlerted[p.id] !== key) {
          state.portDeadlineAlerted[p.id] = key;
          salvarEstado();
          enfileirarAlerta(`__PORT__:${p.id}:${p.time}:${p.label}`);
        }
      });
    }

    function verificarAlertasPopupCustomizadosSMM(now = new Date()) {
      const list = Array.isArray(state?.settings?.customPopupAlerts) ? state.settings.customPopupAlerts : [];
      if (!list.length) return;
      if (!state.customPopupAlerted || typeof state.customPopupAlerted !== 'object') state.customPopupAlerted = {};
      if (!state.customPopupSnooze || typeof state.customPopupSnooze !== 'object') state.customPopupSnooze = {};
      const nowMs = now.getTime();
      const curMins = now.getHours() * 60 + now.getMinutes();
      const localDateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const dow = now.getDay();
      let dirty = false;

      list.forEach(item => {
        if (!item || item.enabled === false || !item.id) return;
        const snoozeUntil = Number(state.customPopupSnooze[item.id] || 0);
        if (snoozeUntil > 0) {
          if (nowMs >= snoozeUntil) {
            delete state.customPopupSnooze[item.id];
            state.customPopupAlerted[item.id] = `sn_${Math.floor(nowMs / 60000)}`;
            dirty = true;
            enfileirarAlerta(`__CUSTOM__:${item.id}`);
          }
          return;
        }
        const rec = item.recurrence || 'daily';
        if (rec === 'once' && item.date !== localDateKey) return;
        if (rec === 'weekdays' && Array.isArray(item.weekdays) && item.weekdays.length && !item.weekdays.includes(dow)) return;
        const timeStr = String(item.time || '').trim();
        const m = /^(\d{2}):(\d{2})$/.exec(timeStr);
        if (!m) return;
        const targetMins = Number(m[1]) * 60 + Number(m[2]);
        const diff = curMins - targetMins;
        const key = `${localDateKey}T${timeStr}`;
        if (diff >= 0 && diff <= 2 && state.customPopupAlerted[item.id] !== key) {
          state.customPopupAlerted[item.id] = key;
          dirty = true;
          enfileirarAlerta(`__CUSTOM__:${item.id}`);
        }
      });

      if (dirty) salvarEstado();
    }

    function verificarLdmAutomatico(now = new Date(), allowPopup = true) {
      const times = state.settings.ldmTimes || DEFAULT_LDM_TIMES;
      if (!state.settings.ldmAutoMark) return;
      const curRel = nowShiftMinutes(now);
      let changed = false;
      times.forEach((hhmm, idx) => {
        if (!hhmm) return;
        const rel = relativeShiftMinutes(hhmm);
        const diff = curRel - rel;
        if (diff >= 0 && !state.ldmStatus[idx]?.done) {
          const alertKey = getTaskScheduledDate(hhmm, now).toISOString().slice(0, 16);
          state.ldmStatus[idx] = { done: true, auto: true, at: hhmm, alertedKey: alertKey };
          registrarLog(`LDM automático ${idx + 1}/4 (${hhmm}) atualizado automaticamente.`);
          changed = true;
          // Se estiver no horário exato (janela 0..2 min), abre alerta na tela avisando que o LDM foi atualizado!
          if (allowPopup && diff >= 0 && diff <= 2) {
            enfileirarAlerta(`__LDM__:${idx}:${hhmm}`);
          }
        }
      });
      if (changed) { salvarEstado(); renderizarLdmFooter(); }
    }

    function alternarLdmManual(idx) {
      const times = state.settings.ldmTimes || DEFAULT_LDM_TIMES;
      const cur = state.ldmStatus[idx];
      if (cur?.done) { state.ldmStatus[idx] = { done: false, auto: false, at: null }; }
      else { state.ldmStatus[idx] = { done: true, auto: false, at: formatTimeHM(new Date()) }; tocarSomConfirmacao(); registrarLog(`LDM ${idx + 1}/4 (${times[idx] || ''}) marcado manualmente.`); }
      salvarEstado(); renderizarLdmFooter();
    }

    function renderizarLdmFooter() {
      const el = document.getElementById('ldmFooterBar');
      if (!el) return;
      const times = state.settings.ldmTimes || DEFAULT_LDM_TIMES;
      const chips = times.map((hhmm, idx) => {
        const st = state.ldmStatus[idx];
        const done = !!st?.done;
        return `<button class="ldm-chip ${done ? 'done' : ''}" onclick="alternarLdmManual(${idx})" title="${done ? `Concluído (${st.auto ? 'automático' : 'manual'}) — clique para desmarcar` : `Aguardando ${hhmm} (auto-marcação ${state.settings.ldmAutoMark ? 'ativa' : 'desativada'})`}">${done ? '✓' : '⏳'} ${escapeHtml(hhmm || '--:--')}</button>`;
      }).join('');
      el.innerHTML = `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><strong style="color:var(--accent);">🤖 LDM (Aut.):</strong><div class="ldm-chips">${chips}</div></div>
        <button class="btn btn-xs btn-ghost" onclick="abrirModalConfig()" title="Configurar os 4 horários do LDM (script da Letícia)">⚙️ Horários</button>`;
    }

    function verificarPainelPassagemAutomatico(now = new Date()) {
      if (!state.settings.handoverAlertEnabled) return;
      const hhmm = state.settings.handoverAlertTime || '06:30';
      const diff = nowShiftMinutes(now) - relativeShiftMinutes(hhmm);
      const key = getTaskScheduledDate(hhmm, now).toISOString().slice(0, 10);
      if (diff >= 0 && diff <= 5 && state.handoverModalShownKey !== key) {
        state.handoverModalShownKey = key;
        salvarEstado();
        abrirResumoPassagemCentral(true);
      }
    }

    function limparTimersLdm() {
      if (ldmAutoCloseTimer) { clearTimeout(ldmAutoCloseTimer); ldmAutoCloseTimer = null; }
      if (ldmCountdownInterval) { clearInterval(ldmCountdownInterval); ldmCountdownInterval = null; }
    }
    function enfileirarAlerta(id) { if (activeAlertId === id || alertQueue.includes(id)) return; alertQueue.push(id); if (!activeAlertId) exibirProximoAlerta(); else atualizarBadgeFilaAlerta(); }
    function exibirProximoAlerta() {
      limparTimersLdm();
      if (!alertQueue.length) { activeAlertId = null; pararRepeticaoSonora(); pararPiscaTitulo(); document.getElementById('alertBackdrop').classList.remove('open'); return; }
      const nextId = alertQueue.shift(); activeAlertId = nextId;
      if (nextId === '__TEST__') {
        document.getElementById('alertHeaderLabel').textContent = 'SIMULAÇÃO DE ALERTA';
        document.getElementById('alertTimeBig').textContent = formatTimeHM(new Date());
        document.getElementById('alertTaskTitle').textContent = 'Exemplo: Comparar Alerta CNPA anterior (METAR SBRJ)';
        document.getElementById('alertTaskDesc').textContent = 'Alerta centralizado com toque sonoro automático no horário programado.';
        document.getElementById('btnAlertConfirm').textContent = '✅ Conferido (Fechar teste)';
        document.getElementById('alertNoteInput').value = '';
        document.getElementById('alertBackdrop').classList.add('open');
        atualizarBadgeFilaAlerta(); iniciarRepeticaoSonora(); iniciarPiscaTitulo('Teste de Alerta!');
        return;
      }
      if (String(nextId).startsWith('__LDM__:')) {
        const [, idxStr, hhmm] = String(nextId).split(':');
        const rodada = parseInt(idxStr, 10) + 1;
        document.getElementById('alertHeaderLabel').textContent = 'LDM AUTOMÁTICO — RODADA NO HORÁRIO';
        document.getElementById('alertTimeBig').textContent = hhmm || formatTimeHM(new Date());
        document.getElementById('alertTaskTitle').textContent = `🤖 LDM Atualizado Automaticamente (${rodada}/4)`;
        document.getElementById('alertTaskDesc').textContent = 'O script automático da Letícia roda neste horário e o LDM foi marcado no rodapé do Checklist 24h. Este aviso fecha sozinho em 15 segundos ou ao clicar abaixo.';
        let rest = 15;
        const btn = document.getElementById('btnAlertConfirm');
        btn.textContent = `✅ Ciente — Dispensar (${rest}s)`;
        document.getElementById('alertNoteInput').value = '';
        document.getElementById('alertBackdrop').classList.add('open');
        atualizarBadgeFilaAlerta(); tocarSomAlerta(); iniciarPiscaTitulo(`LDM ${hhmm} Atualizado!`);
        enviarNotificacaoDesktop(`SMM [${hhmm}] — LDM Atualizado`, `Rodada ${rodada}/4 do script automático do LDM.`);
        ldmCountdownInterval = setInterval(() => {
          rest--;
          if (rest > 0) btn.textContent = `✅ Ciente — Dispensar (${rest}s)`;
        }, 1000);
        ldmAutoCloseTimer = setTimeout(() => {
          if (String(activeAlertId).startsWith('__LDM__:')) exibirProximoAlerta();
        }, 15000);
        return;
      }
      if (String(nextId).startsWith('__PORT__:')) {
        const parts = String(nextId).split(':');
        const portId = parts[1];
        const hhmm = `${parts[2]}:${parts[3]}`;
        const label = parts.slice(4).join(':');
        const portDef = DEFAULT_PORT_ALERTS.find(p => p.id === portId);
        document.getElementById('alertHeaderLabel').textContent = 'PRAZO METEOROMARINHA (PORT)';
        document.getElementById('alertTimeBig').textContent = hhmm;
        document.getElementById('alertTaskTitle').textContent = `📡 ${label}`;
        document.getElementById('alertTaskDesc').textContent = portDef?.desc || 'O envio do PORT ainda não foi marcado no Meteoromarinha. Assim que enviar pelo SIGAD, dê o check lá no Meteoromarinha!';
        document.getElementById('btnAlertConfirm').textContent = '✅ Ciente — Conferir no Meteoromarinha';
        document.getElementById('alertNoteInput').value = '';
        document.getElementById('alertBackdrop').classList.add('open');
        atualizarBadgeFilaAlerta(); iniciarRepeticaoSonora(); iniciarPiscaTitulo(label);
        enviarNotificacaoDesktop(`SMM [${hhmm}] — ${label}`, 'Conferir envio do PORT no Meteoromarinha.');
        return;
      }
      if (String(nextId).startsWith('__AGENDA__:')) {
        const evId = String(nextId).slice('__AGENDA__:'.length);
        const ev = typeof obterCompromissoAgendaPorIdV46 === 'function' ? obterCompromissoAgendaPorIdV46(evId) : null;
        if (!ev) { activeAlertId = null; exibirProximoAlerta(); return; }
        const hhmm = ev.time || '--:--';
        document.getElementById('alertHeaderLabel').textContent = '📅 ALERTA DA AGENDA — CH-12.2';
        document.getElementById('alertTimeBig').textContent = hhmm;
        document.getElementById('alertTaskTitle').textContent = `📅 ${ev.title || 'Compromisso da Agenda'}`;
        document.getElementById('alertTaskDesc').textContent = [ev.date ? `Data: ${ev.date}` : '', ev.notes || 'Compromisso agendado na Agenda CH-12.2.'].filter(Boolean).join(' — ');
        document.getElementById('btnAlertConfirm').textContent = '✅ Ciente — Dispensar';
        document.getElementById('alertNoteInput').value = '';
        document.getElementById('alertBackdrop').classList.add('open');
        atualizarBadgeFilaAlerta();
        iniciarRepeticaoSonora();
        iniciarPiscaTitulo(ev.title || 'Compromisso Agenda');
        enviarNotificacaoDesktop(`SMM Agenda [${hhmm}] — ${ev.title || 'Compromisso'}`, ev.notes || `${ev.date || ''} ${hhmm}`);
        return;
      }
      if (String(nextId).startsWith('__CUSTOM__:')) {
        const customId = String(nextId).slice('__CUSTOM__:'.length);
        const item = (state?.settings?.customPopupAlerts || []).find(a => a.id === customId);
        if (!item) { activeAlertId = null; exibirProximoAlerta(); return; }
        const hhmm = item.time || '--:--';
        document.getElementById('alertHeaderLabel').textContent = 'ALERTA PERSONALIZADO — SMM';
        document.getElementById('alertTimeBig').textContent = hhmm;
        document.getElementById('alertTaskTitle').textContent = `🔔 ${item.title || 'Alerta Configurado'}`;
        document.getElementById('alertTaskDesc').textContent = item.message || 'Lembrete configurado nas preferências de alertas pop-up da seção.';
        document.getElementById('btnAlertConfirm').textContent = '✅ Ciente / Concluído';
        document.getElementById('alertNoteInput').value = '';
        document.getElementById('alertBackdrop').classList.add('open');
        atualizarBadgeFilaAlerta();
        if (item.soundEnabled !== false) iniciarRepeticaoSonora();
        iniciarPiscaTitulo(item.title || 'Alerta SMM');
        enviarNotificacaoDesktop(`SMM [${hhmm}] — ${item.title || 'Alerta'}`, item.message || 'Lembrete operacional.');
        return;
      }
      const task = getAllScheduledTasks().find(t => t.id === nextId), st = state.taskStates[nextId];
      if (!task || !st || st.status !== 'pending') { exibirProximoAlerta(); return; }
      document.getElementById('alertHeaderLabel').textContent = `HORA DA FAINA • ${task.category || 'Serviço'}`;
      document.getElementById('alertTimeBig').textContent = task.time;
      document.getElementById('alertTaskTitle').textContent = task.title;
      document.getElementById('alertTaskDesc').textContent = task.desc || '';
      document.getElementById('btnAlertConfirm').textContent = `✅ Marcar como ${task.verb || 'Concluído'}`;
      document.getElementById('alertNoteInput').value = st.note || '';
      document.getElementById('alertBackdrop').classList.add('open');
      atualizarBadgeFilaAlerta(); iniciarRepeticaoSonora(); iniciarPiscaTitulo(`[${task.time}] ${task.title}`);
      enviarNotificacaoDesktop(`SMM [${task.time}] — ${task.title}`, task.desc || '');
    }
    function atualizarBadgeFilaAlerta() {
      const b = document.getElementById('alertQueueBadge');
      b.style.display = alertQueue.length > 0 ? 'inline-flex' : 'none';
      if (alertQueue.length > 0) b.textContent = `+${alertQueue.length} na fila`;
    }
    function silenciarToqueAtual() { pararRepeticaoSonora(); }
    function dispararAlertaTeste() { if (!audioUnlocked) garantirAudioContext(); enfileirarAlerta('__TEST__'); }
    function confirmarAlertaAtual() {
      const note = document.getElementById('alertNoteInput').value.trim();
      if (activeAlertId === '__TEST__') { tocarSomConfirmacao(); exibirProximoAlerta(); return; }
      if (String(activeAlertId).startsWith('__AGENDA__:')) {
        const evId = String(activeAlertId).slice('__AGENDA__:'.length);
        if (typeof dispensarAlertaAgendaV46 === 'function') dispensarAlertaAgendaV46(evId, 0);
        tocarSomConfirmacao(); exibirProximoAlerta(); return;
      }
      if (String(activeAlertId).startsWith('__CUSTOM__:')) {
        const customId = String(activeAlertId).slice('__CUSTOM__:'.length);
        if (state.customPopupSnooze && state.customPopupSnooze[customId]) { delete state.customPopupSnooze[customId]; salvarEstado(); }
        tocarSomConfirmacao(); exibirProximoAlerta(); return;
      }
      if (String(activeAlertId).startsWith('__LDM__:') || String(activeAlertId).startsWith('__PORT__:')) { tocarSomConfirmacao(); exibirProximoAlerta(); return; }
      marcarTarefaAgendada(activeAlertId, 'done', note); exibirProximoAlerta();
    }
    function adiarAlertaAtual(m) {
      if (String(activeAlertId).startsWith('__AGENDA__:')) {
        const evId = String(activeAlertId).slice('__AGENDA__:'.length);
        if (typeof dispensarAlertaAgendaV46 === 'function') dispensarAlertaAgendaV46(evId, Number(m) || 10);
        exibirProximoAlerta();
        return;
      }
      if (String(activeAlertId).startsWith('__CUSTOM__:')) {
        const customId = String(activeAlertId).slice('__CUSTOM__:'.length);
        if (!state.customPopupSnooze) state.customPopupSnooze = {};
        state.customPopupSnooze[customId] = Date.now() + (Number(m) || 10) * 60000;
        salvarEstado();
        exibirProximoAlerta();
        return;
      }
      if (activeAlertId === '__TEST__' || String(activeAlertId).startsWith('__LDM__:') || String(activeAlertId).startsWith('__PORT__:')) { exibirProximoAlerta(); return; }
      adiarTarefa(activeAlertId, m); exibirProximoAlerta();
    }
    function marcarNAAlertaAtual() {
      const note = document.getElementById('alertNoteInput').value.trim();
      if (String(activeAlertId).startsWith('__AGENDA__:')) {
        const evId = String(activeAlertId).slice('__AGENDA__:'.length);
        if (typeof dispensarAlertaAgendaV46 === 'function') dispensarAlertaAgendaV46(evId, 0);
        exibirProximoAlerta();
        return;
      }
      if (String(activeAlertId).startsWith('__CUSTOM__:')) {
        const customId = String(activeAlertId).slice('__CUSTOM__:'.length);
        if (state.customPopupSnooze && state.customPopupSnooze[customId]) { delete state.customPopupSnooze[customId]; salvarEstado(); }
        exibirProximoAlerta();
        return;
      }
      if (activeAlertId === '__TEST__' || String(activeAlertId).startsWith('__LDM__:') || String(activeAlertId).startsWith('__PORT__:')) { exibirProximoAlerta(); return; }
      marcarTarefaAgendada(activeAlertId, 'na', note); exibirProximoAlerta();
    }

    function escapeHtmlPopupAlertSMM(str) {
      return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function renderizarListaPortAlertsSMM() {
      const box = document.getElementById('smmPortAlertsConfigList');
      if (!box) return;
      const prazos = getPortAlertsConfiguradosSMM();
      box.innerHTML = prazos.map(p => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:8px;background:var(--bg-card);border:1px solid var(--border);flex-wrap:wrap;">
          <label style="display:flex;align-items:center;gap:8px;font-size:.82rem;color:var(--text);cursor:pointer;flex:1;min-width:210px;">
            <input type="checkbox" data-port-alert-on="${p.id}" ${p.enabled ? 'checked' : ''} onchange="salvarOverridesAlertasPortSMM()" />
            <span><strong>${escapeHtmlPopupAlertSMM(p.label)}</strong></span>
          </label>
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="font-size:.74rem;color:var(--text-muted);">Hora (P):</span>
            <input type="text" class="mono" data-smm-time="hhmm" inputmode="numeric" maxlength="5" placeholder="HH:MM" data-port-alert-time="${p.id}" value="${escapeHtmlPopupAlertSMM(p.time)}" onchange="salvarOverridesAlertasPortSMM()"
              style="width:76px;text-align:center;padding:4px 8px;border-radius:6px;border:1px solid var(--border);background:var(--bg-card);color:var(--text);font-size:.82rem;" />
            <button type="button" class="btn btn-xs" style="padding:4px 8px;font-size:.74rem;" onclick="enfileirarAlerta('__PORT__:${p.id}:${p.time}:${escapeHtmlPopupAlertSMM(p.label)}')">🔔 Testar</button>
          </div>
        </div>
      `).join('');
    }

    function salvarOverridesAlertasPortSMM() {
      if (!state.settings) state.settings = {};
      if (!state.settings.portAlertOverrides || typeof state.settings.portAlertOverrides !== 'object') {
        state.settings.portAlertOverrides = {};
      }
      DEFAULT_PORT_ALERTS.forEach(p => {
        const chk = document.querySelector(`[data-port-alert-on="${p.id}"]`);
        const inp = document.querySelector(`[data-port-alert-time="${p.id}"]`);
        const time = (inp && /^\d{2}:\d{2}$/.test(inp.value.trim())) ? inp.value.trim() : p.time;
        const enabled = chk ? chk.checked : true;
        state.settings.portAlertOverrides[p.id] = { enabled, time };
      });
      salvarEstado();
      mostrarToast('✅ Alertas de PORT atualizados!');
    }

    function atualizarVisibilidadeRecorrenciaAlertaSMM() {
      const rec = document.getElementById('smmCustomAlertRec')?.value || 'daily';
      const wBox = document.getElementById('smmCustomAlertWeekdaysBox');
      const dBox = document.getElementById('smmCustomAlertDateBox');
      if (wBox) wBox.style.display = rec === 'weekdays' ? 'flex' : 'none';
      if (dBox) dBox.style.display = rec === 'once' ? 'flex' : 'none';
    }

    function limparFormularioAlertaCustomSMM() {
      const idEl = document.getElementById('smmCustomAlertEditId');
      const titleEl = document.getElementById('smmCustomAlertTitle');
      const timeEl = document.getElementById('smmCustomAlertTime');
      const recEl = document.getElementById('smmCustomAlertRec');
      const dateEl = document.getElementById('smmCustomAlertDate');
      const msgEl = document.getElementById('smmCustomAlertMsg');
      const soundEl = document.getElementById('smmCustomAlertSound');
      if (idEl) idEl.value = '';
      if (titleEl) titleEl.value = '';
      if (timeEl) timeEl.value = '17:00';
      if (recEl) recEl.value = 'once';
      if (dateEl) dateEl.value = formatDateISO(new Date());
      if (msgEl) msgEl.value = '';
      if (soundEl) soundEl.checked = true;
      document.querySelectorAll('input[name="smmCustomWday"]').forEach(c => { c.checked = ['1','2','3','4','5'].includes(c.value); });
      atualizarVisibilidadeRecorrenciaAlertaSMM();
    }

    function renderizarListaAlertasCustomSMM() {
      const box = document.getElementById('smmCustomAlertsList');
      const list = Array.isArray(state?.settings?.customPopupAlerts) ? state.settings.customPopupAlerts : [];
      const bPop = document.getElementById('dsbBadgeAvisosPopup');
      if (bPop) {
        const ativosPop = list.filter(a => a && a.enabled !== false).length;
        bPop.textContent = String(ativosPop);
        bPop.style.display = ativosPop > 0 ? 'inline-flex' : 'none';
      }
      if (!box) return;
      if (!list.length) {
        box.innerHTML = '<div style="padding:12px;border-radius:8px;border:1px dashed var(--border);color:var(--text-muted);font-size:.82rem;text-align:center;">Nenhum alerta pop-up personalizado cadastrado ainda.</div>';
        return;
      }
      const wNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      box.innerHTML = list.map(item => {
        const recTxt = item.recurrence === 'once'
          ? `Data única (${escapeHtmlPopupAlertSMM(item.date || '--')})`
          : item.recurrence === 'weekdays'
            ? `Dias: ${(item.weekdays || []).map(d => wNames[d] || d).join(', ') || 'nenhum'}`
            : 'Diário';
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:8px;background:var(--bg-card);border:1px solid var(--border);flex-wrap:wrap;">
            <div style="flex:1;min-width:220px;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <input type="checkbox" ${item.enabled !== false ? 'checked' : ''} onchange="alternarAlertaPopupCustomSMM('${item.id}', this.checked)" />
                <strong style="color:var(--text);font-size:.86rem;">${escapeHtmlPopupAlertSMM(item.time)} — ${escapeHtmlPopupAlertSMM(item.title)}</strong>
                <span style="font-size:.72rem;padding:2px 7px;border-radius:99px;background:var(--accent-bg);color:var(--accent);">${recTxt}</span>
                ${item.soundEnabled === false ? '<span style="font-size:.72rem;color:var(--text-muted);">🔇 Silencioso</span>' : '<span style="font-size:.72rem;color:var(--text-muted);">🔊 Com som</span>'}
              </div>
              ${item.message ? `<div style="font-size:.78rem;color:var(--text-muted);margin-top:4px;padding-left:22px;">${escapeHtmlPopupAlertSMM(item.message)}</div>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <button type="button" class="btn btn-xs" style="padding:4px 8px;font-size:.75rem;" onclick="testarAlertaPopupCustomSMM('${item.id}')">🔔 Testar</button>
              <button type="button" class="btn btn-xs" style="padding:4px 8px;font-size:.75rem;" onclick="editarAlertaPopupCustomSMM('${item.id}')">✏️</button>
              <button type="button" class="btn btn-xs" style="padding:4px 8px;font-size:.75rem;color:var(--danger);border-color:var(--danger);" onclick="excluirAlertaPopupCustomSMM('${item.id}')">🗑️</button>
            </div>
          </div>
        `;
      }).join('');
    }

    function abrirModalAlertasPopupSMM() {
      renderizarListaPortAlertsSMM();
      limparFormularioAlertaCustomSMM();
      renderizarListaAlertasCustomSMM();
      document.getElementById('smmPopupAlertsModal')?.classList.add('open');
    }

    function salvarAlertaPopupCustomSMM() {
      const title = (document.getElementById('smmCustomAlertTitle')?.value || '').trim();
      const time = (document.getElementById('smmCustomAlertTime')?.value || '').trim();
      const rec = document.getElementById('smmCustomAlertRec')?.value || 'daily';
      const date = (document.getElementById('smmCustomAlertDate')?.value || '').trim();
      const message = (document.getElementById('smmCustomAlertMsg')?.value || '').trim();
      const soundEnabled = document.getElementById('smmCustomAlertSound')?.checked !== false;
      const editId = (document.getElementById('smmCustomAlertEditId')?.value || '').trim();
      if (!title) { alert('Informe o título do alerta pop-up.'); return; }
      if (!/^\d{2}:\d{2}$/.test(time)) { alert('Informe um horário válido (HH:MM).'); return; }
      if (rec === 'once' && !/^\d{4}-\d{2}-\d{2}$/.test(date)) { alert('Selecione a data para alerta de data única.'); return; }
      const weekdays = Array.from(document.querySelectorAll('input[name="smmCustomWday"]:checked')).map(c => Number(c.value));
      if (rec === 'weekdays' && !weekdays.length) { alert('Marque ao menos um dia da semana.'); return; }

      if (!state.settings) state.settings = {};
      if (!Array.isArray(state.settings.customPopupAlerts)) state.settings.customPopupAlerts = [];
      const payload = {
        id: editId || ('calert_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
        title, time, recurrence: rec, weekdays, date, message, soundEnabled, enabled: true
      };
      const idx = state.settings.customPopupAlerts.findIndex(a => a.id === payload.id);
      if (idx >= 0) {
        payload.enabled = state.settings.customPopupAlerts[idx].enabled !== false;
        state.settings.customPopupAlerts[idx] = payload;
      } else {
        state.settings.customPopupAlerts.push(payload);
      }
      if (state.customPopupAlerted && state.customPopupAlerted[payload.id]) delete state.customPopupAlerted[payload.id];
      if (state.customPopupSnooze && state.customPopupSnooze[payload.id]) delete state.customPopupSnooze[payload.id];
      salvarEstado();
      limparFormularioAlertaCustomSMM();
      renderizarListaAlertasCustomSMM();
      mostrarToast('🔔 Alerta pop-up salvo!');
    }

    function alternarAlertaPopupCustomSMM(id, checked) {
      const item = (state?.settings?.customPopupAlerts || []).find(a => a.id === id);
      if (!item) return;
      item.enabled = !!checked;
      salvarEstado();
      mostrarToast(checked ? '🔔 Alerta ativado.' : '🔕 Alerta desativado.');
    }

    function editarAlertaPopupCustomSMM(id) {
      const item = (state?.settings?.customPopupAlerts || []).find(a => a.id === id);
      if (!item) return;
      if (document.getElementById('smmCustomAlertEditId')) document.getElementById('smmCustomAlertEditId').value = item.id;
      if (document.getElementById('smmCustomAlertTitle')) document.getElementById('smmCustomAlertTitle').value = item.title || '';
      if (document.getElementById('smmCustomAlertTime')) document.getElementById('smmCustomAlertTime').value = item.time || '17:00';
      if (document.getElementById('smmCustomAlertRec')) document.getElementById('smmCustomAlertRec').value = item.recurrence || 'daily';
      if (document.getElementById('smmCustomAlertDate')) document.getElementById('smmCustomAlertDate').value = item.date || '';
      if (document.getElementById('smmCustomAlertMsg')) document.getElementById('smmCustomAlertMsg').value = item.message || '';
      if (document.getElementById('smmCustomAlertSound')) document.getElementById('smmCustomAlertSound').checked = item.soundEnabled !== false;
      const wSet = new Set((item.weekdays || []).map(Number));
      document.querySelectorAll('input[name="smmCustomWday"]').forEach(c => { c.checked = wSet.has(Number(c.value)); });
      atualizarVisibilidadeRecorrenciaAlertaSMM();
    }

    function excluirAlertaPopupCustomSMM(id) {
      if (!Array.isArray(state?.settings?.customPopupAlerts)) return;
      if (!confirm('Excluir este alerta pop-up?')) return;
      state.settings.customPopupAlerts = state.settings.customPopupAlerts.filter(a => a.id !== id);
      if (state.customPopupAlerted) delete state.customPopupAlerted[id];
      if (state.customPopupSnooze) delete state.customPopupSnooze[id];
      salvarEstado();
      renderizarListaAlertasCustomSMM();
      mostrarToast('🗑️ Alerta removido.');
    }

    function testarAlertaPopupCustomSMM(id) {
      enfileirarAlerta(`__CUSTOM__:${id}`);
    }
    function fecharAlertaSemConcluir() { exibirProximoAlerta(); }

    /* -------------------------------------------------------------------------
       7. CHECKLIST 24H
       ------------------------------------------------------------------------- */
    function marcarTarefaAgendada(id, status, noteOverride) {
      const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
      const task = getAllScheduledTasks().find(t => t.id === id), st = state.taskStates[id];
      if (!task || !st) return;
      st.status = status; st.snoozeUntil = null;
      if (typeof noteOverride === 'string') st.note = noteOverride;
      if (status === 'done') {
        st.completedAt = formatTimeHM(new Date());
        registrarLog(`[${(task.noTime || !task.time) ? 'LIVRE' : task.time}] ${task.title} — ${task.verb || 'OK'}`);
        if (id === 'cnpa_anterior' && state.prevCnpaToCompare?.length) state.prevCnpaToCompare.forEach(c => { c.compared = true; });
        tocarSomConfirmacao();
      } else if (status === 'na') { st.completedAt = formatTimeHM(new Date()); }
      else { st.completedAt = null; }
      salvarEstado();
      renderizarFainasProgramadas();
      atualizarContadoresTopo();
      if (typeof verificarTimerDocsPosChecklistV47 === 'function') verificarTimerDocsPosChecklistV47();
      if (typeof registrarMetricaCliqueChecklistSMM === 'function' && t0) {
        registrarMetricaCliqueChecklistSMM(performance.now() - t0);
      }
    }

    function marcarPrevCnpaComparado() {
      (state.prevCnpaToCompare || []).forEach(c => { c.compared = true; });
      marcarTarefaAgendada('cnpa_anterior', 'done', 'Comparado via METAR SBRJ (Santos Dumont)');
    }

    function adiarTarefa(id, m) {
      const task = getAllScheduledTasks().find(t => t.id === id), st = state.taskStates[id];
      if (!task || !st) return;
      const ate = new Date(Date.now() + m * 60000);
      st.snoozeUntil = ate.getTime();
      registrarLog(`[${ehFainaSemHorarioSMM(task) ? 'LIVRE' : task.time}] ${task.title} — Adiada até ${formatTimeHM(ate)}`);
      salvarEstado(); renderizarTudo(); mostrarToast(`⏰ Adiada para ${formatTimeHM(ate)}`);
    }

    function editarNotaTarefa(id) {
      const task = getAllScheduledTasks().find(t => t.id === id), st = state.taskStates[id];
      if (!task || !st) return;
      abrirInlineInput(`📝 Observação — ${ehFainaSemHorarioSMM(task) ? 'Sem horário' : task.time}`, task.title, st.note || '', 'Digite uma observação rápida...', novo => {
        st.note = novo; salvarEstado(); renderizarTudo();
        if (typeof sincronizarCampoFNaFolhaA4SMM === 'function') sincronizarCampoFNaFolhaA4SMM();
      });
    }

    function ativarBriefingExtra(id) { if (state.taskStates[id]) { state.taskStates[id].forceActiveToday = true; salvarEstado(); renderizarTudo(); } }
    function removerFainaCustom(id) {
      abrirConfirmacao('🗑️ Remover Faina', 'Deseja remover esta faina personalizada do checklist?', () => {
        state.customTasks = state.customTasks.filter(t => t.id !== id);
        delete state.taskStates[id];
        const cfg = getCustomChecklistCfgV46();
        if (Array.isArray(cfg.taskOrder)) cfg.taskOrder = cfg.taskOrder.filter(x => x !== id);
        salvarEstado(); renderizarTudo();
      }, 'Remover', true);
    }
    function definirFiltro(f, btn) { currentFilter = f; btn.parentElement.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active'); renderizarFainasProgramadas(); }
    function alternarCampoHoraNovaFainaV52(hasTime) {
      const tEl = document.getElementById('newTaskTime');
      if (!tEl) return;
      tEl.disabled = !hasTime;
      tEl.style.opacity = hasTime ? '1' : '0.45';
      if (hasTime && !tEl.value) tEl.value = formatTimeHM(new Date(Date.now() + 15 * 60000));
    }
    function abrirModalNovaFaina() {
      const chk = document.getElementById('newTaskHasTime');
      if (chk) chk.checked = true;
      const tEl = document.getElementById('newTaskTime');
      if (tEl) { tEl.disabled = false; tEl.style.opacity = '1'; tEl.value = formatTimeHM(new Date(Date.now() + 15 * 60000)); }
      document.getElementById('newTaskTitle').value = ''; document.getElementById('newTaskDesc').value = '';
      document.getElementById('newTaskBackdrop').classList.add('open');
    }
    function salvarNovaFainaRapida() {
      const chk = document.getElementById('newTaskHasTime');
      const hasTime = chk ? Boolean(chk.checked) : true;
      const time = hasTime ? String(document.getElementById('newTaskTime')?.value || '').trim() : '';
      const title = document.getElementById('newTaskTitle').value.trim();
      if (!title) { mostrarToast('⚠️ Preencha o título da faina.'); return; }
      if (hasTime && !time) { mostrarToast('⚠️ Informe o horário ou desmarque "Com horário específico".'); return; }
      const id = 'custom_' + Date.now();
      const noTime = !hasTime || !time;
      state.customTasks.push({
        id,
        time: noTime ? '' : time,
        noTime,
        title,
        desc: document.getElementById('newTaskDesc').value.trim(),
        verb: document.getElementById('newTaskVerb').value,
        category: noTime ? 'Livre' : 'Extra',
        daysOfWeek: null,
        alertEnabled: !noTime
      });
      state.taskStates[id] = { status: 'pending', completedAt: null, note: '', snoozeUntil: null, alertedKey: null, forceActiveToday: false };
      const cfg = getCustomChecklistCfgV46();
      if (Array.isArray(cfg.taskOrder) && cfg.taskOrder.length) {
        cfg.taskOrder.push(id);
      }
      salvarEstado(); fecharModal('newTaskBackdrop'); renderizarTudo();
      mostrarToast(noTime ? '✅ Faina sem horário adicionada (arraste para posicionar)!' : '✅ Faina agendada adicionada!');
    }

    function renderizarFainasProgramadas() {
      const prevBanner = document.getElementById('cnpaPrevBanner');
      const pendPrev = (state.prevCnpaToCompare || []).filter(c => !c.compared);
      if (pendPrev.length) {
        prevBanner.classList.add('visible');
        prevBanner.innerHTML = `<span>🚨 <strong>Alerta CNPA de ontem (${pendPrev.map(p => escapeHtml(p.num)).join(', ')}):</strong> comparar com <b>METAR SBRJ</b>.</span>
          <div style="display:flex;gap:4px;">
            <button class="btn btn-xs btn-info" onclick="abrirComparacaoCnpaOntem()">🛰️ Comparar SBRJ</button>
            <button class="btn btn-xs btn-success" onclick="marcarPrevCnpaComparado()">✓ Comparado</button>
          </div>`;
      } else prevBanner.classList.remove('visible');

      const avBanner = document.getElementById('avariaCheckBanner');
      if (avBanner) {
        const vencAv = getAvariasVencidas();
        if (vencAv.length) {
          avBanner.classList.add('visible');
          avBanner.innerHTML = `<span>🛠️ <strong>${vencAv.length} avaria(s) com data de verificação vencida:</strong> conferir se já foi sanada ou atualizar prazo!</span>
            <button class="btn btn-xs btn-warn" onclick="abrirAbaAvarias()">Verificar →</button>`;
        } else avBanner.classList.remove('visible');
      }

      const container = document.getElementById('scheduledList');
      const now = new Date(), nowMs = now.getTime(), curRel = nowShiftMinutes(now);
      let activeCount = 0, doneCount = 0;
      const parts = [];

      getAllScheduledTasks().forEach(task => {
        const st = state.taskStates[task.id] || { status: 'pending' };
        const noTime = ehFainaSemHorarioSMM(task);
        const activeToday = isTaskActiveToday(task, now);
        if (activeToday) { activeCount++; if (st.status === 'done' || st.status === 'na') doneCount++; }
        if (currentFilter === 'pending' && (st.status !== 'pending' || !activeToday)) return;
        if (currentFilter === 'done' && st.status === 'pending') return;

        const diff = noTime ? 9999 : (relativeShiftMinutes(task.time) - curRel);
        let cls = 'state-wait', badge = noTime
          ? `<span class="badge badge-info">📌 Sem horário</span>`
          : `<span class="badge badge-info">${formatCountdown(diff)}</span>`;
        if (!activeToday) {
          cls = 'state-inactive';
          badge = task.conditionalCnpa
            ? `<span class="badge badge-muted">Sem CNPA ontem</span>`
            : `<span class="badge badge-muted">${formatDaysLabel(task.daysOfWeek)}</span>`;
        }
        else if (st.status === 'done') { cls = 'state-done'; badge = `<span class="badge badge-success">✓ ${st.completedAt || ''}</span>`; }
        else if (st.status === 'na') { cls = 'state-na'; badge = `<span class="badge badge-muted">N/A</span>`; }
        else if (st.snoozeUntil && st.snoozeUntil > nowMs) { cls = 'state-snoozed'; badge = `<span class="badge badge-purple">⏰ ${formatTimeHM(new Date(st.snoozeUntil))}</span>`; }
        else if (!noTime && diff <= 0) { cls = 'state-due'; badge = `<span class="badge badge-danger">${diff === 0 ? 'AGORA' : `-${Math.abs(diff)}m`}</span>`; }
        else if (!noTime && diff <= 20) { cls = 'state-soon'; badge = `<span class="badge badge-warn">${diff}m</span>`; }

        const isRowDone = st.status === 'done' || st.status === 'na';
        let acts = !activeToday
          ? `<button class="btn btn-sm btn-ghost" onclick="ativarBriefingExtra('${task.id}')">${task.conditionalCnpa ? 'Houve CNPA' : 'Ativar'}</button>`
          : st.status === 'pending'
            ? `<button class="smm-chk-btn" onclick="marcarTarefaAgendada('${task.id}','done')">CONCLUIR ✓</button>
               <button class="btn btn-xs" onclick="marcarTarefaAgendada('${task.id}','na')">N/A</button>
               <button class="btn btn-xs btn-ghost" onclick="editarNotaTarefa('${task.id}')" title="Nota">📝</button>`
            : `<button class="smm-chk-btn is-checked" onclick="marcarTarefaAgendada('${task.id}','pending')">✓ FEITA (Desfazer)</button>
               <button class="btn btn-xs btn-ghost" onclick="editarNotaTarefa('${task.id}')" title="Nota">📝</button>`;
        if (task.isCustom) acts += `<button class="btn btn-xs btn-ghost" onclick="removerFainaCustom('${task.id}')">🗑️</button>`;

        parts.push(`
          <div class="task-row ${cls} ${isRowDone ? 'is-row-done' : ''}" draggable="true" data-task-id="${escapeHtml(task.id)}"
               ondragstart="window._smmDragTaskId='${escapeHtml(task.id)}';this.classList.add('is-dragging')"
               ondragend="window._smmDragTaskId=null;document.querySelectorAll('.task-row.is-dragging,.task-row.is-drag-over').forEach(el=>el.classList.remove('is-dragging','is-drag-over'))"
               ondragover="event.preventDefault();if(window._smmDragTaskId&&window._smmDragTaskId!=='${escapeHtml(task.id)}')this.classList.add('is-drag-over')"
               ondragleave="this.classList.remove('is-drag-over')"
               ondrop="event.preventDefault();this.classList.remove('is-drag-over');if(window._smmDragTaskId&&typeof reordenarFainaChecklistV52==='function')reordenarFainaChecklistV52(window._smmDragTaskId,'${escapeHtml(task.id)}')"
               title="${escapeHtml(task.desc)}">
            <div class="task-hhmm ${noTime ? 'is-free' : ''}" title="Arraste para reposicionar no Checklist"><span class="smm-drag-handle">⠿</span><span>${noTime ? 'Livre' : escapeHtml(task.time)}</span></div>
            <div class="task-main">
              <div class="task-title-line">
                <span class="task-name">${escapeHtml(task.title)}</span>
                ${badge}
                ${task.provisional ? `<span class="badge badge-warn" title="${escapeHtml(task.provisionalHint || '')}">⚙️</span>` : ''}
              </div>
              ${st.note ? `<div class="task-note-mini">📝 ${escapeHtml(st.note)}</div>` : ''}
            </div>
            <div class="task-acts">${acts}</div>
          </div>
        `);
      });

      document.getElementById('scheduledCountBadge').textContent = `${doneCount}/${activeCount}`;
      container.innerHTML = parts.length ? parts.join('') : `<div class="empty-state">Nenhuma faina neste filtro.</div>`;
      renderizarLdmFooter();
    }

    /* -------------------------------------------------------------------------
       8. CHECKLIST DIRETO DE AVISOS / NOTA À IMPRENSA E GERADOR ALERTA CNPA
       ------------------------------------------------------------------------- */
    let lastAvisosNonNumToast = 0;
    function sanitizarAvisosEmitidos(val) {
      return String(val ?? '').replace(/[^0-9,\/\-\s]/g, '').replace(/\s{2,}/g, ' ');
    }
    function atualizarAvisosEmitidos(val, inpEl, evt) {
      const raw = String(val ?? '');
      const clean = sanitizarAvisosEmitidos(raw);
      const userTypingHere = Boolean(evt && evt.isTrusted && inpEl && document.activeElement === inpEl && !inpEl.hasAttribute('readonly'));
      if (raw !== clean) {
        if (inpEl) inpEl.value = clean;
        const now = Date.now();
        if (userTypingHere && /[a-zA-ZÀ-ÿ]/.test(raw) && now - lastAvisosNonNumToast > 1800) {
          lastAvisosNonNumToast = now;
          mostrarToast('⚠️ Este campo aceita somente números de Avisos (ex.: 630, 631, 632).', 2400);
        }
      }
      if (!userTypingHere && raw !== clean) return;
      state.avisosEmitidos = clean;
      state.txMeta.avisos = clean.trim() ? clean.trim() : 'NIL.';
      salvarEstado();
      if (typeof registrarDiaAtualNoLivroSubMoura === 'function') registrarDiaAtualNoLivroSubMoura();
      const txAv = document.getElementById('txMetaAvisos');
      if (txAv && document.activeElement !== txAv) txAv.value = state.txMeta.avisos;
      if (document.getElementById('viewPassagem').classList.contains('active')) regenerarFolhaPassagemA4(false);
    }

    // Abre direto o checklist interativo de destinos (sem modal pedindo número!)
    function criarEventoDireto(type) {
      const tpl = EVENT_TEMPLATES[type];
      if (!tpl) return;
      const count = state.events.filter(e => e.type === type).length + 1;
      const avisosTxt = (state.avisosEmitidos || '').trim();
      const titulo = type === 'aviso'
        ? (avisosTxt ? `Envio de Avisos (${avisosTxt})` : `Envio de Aviso #${count}`)
        : `Nota à Imprensa #${count}`;
      const ev = {
        id: 'ev_' + Date.now(),
        type,
        num: type === 'aviso' ? (avisosTxt || `#${count}`) : `#${count}`,
        title: titulo,
        createdAt: formatTimeHM(new Date()),
        createdAtZ: formatTimeZulu(new Date()),
        completedAt: null,
        steps: tpl.steps.map(s => ({ ...s, done: false, at: null }))
      };
      state.events.unshift(ev);
      registrarLog(`Checklist aberto: ${ev.title} (${ev.createdAtZ})`);
      tocarSomConfirmacao();
      salvarEstado();
      renderizarTudo();
      mostrarToast(`${tpl.icon} Checklist de ${tpl.badge} aberto — marque os destinos conforme enviar!`);
    }

    const SMM_CNPA_RETENTION_YEARS = 3;

    function obterJanelaRetencaoCnpa3AnosSMM(refDate = new Date()) {
      const anoAtual = (refDate && typeof refDate.getFullYear === 'function' && typeof refDate.getTime === 'function' && !isNaN(refDate.getTime())) ? refDate.getFullYear() : new Date().getFullYear();
      return {
        anoAtual,
        anoMin: anoAtual - (SMM_CNPA_RETENTION_YEARS - 1),
        years: SMM_CNPA_RETENTION_YEARS
      };
    }
    if (typeof window !== 'undefined') window.obterJanelaRetencaoCnpa3AnosSMM = obterJanelaRetencaoCnpa3AnosSMM;

    function extrairAnoRegistroCnpaSMM(rec, fallbackYear = new Date().getFullYear()) {
      if (!rec || typeof rec !== 'object') return fallbackYear;
      const yNum = Number(rec.ano);
      if (yNum >= 1950 && yNum <= 2100) return yNum;
      const mIso = String(rec.emitidoISO || '').match(/\b(19|20)\d{2}\b/);
      if (mIso) return Number(mIso[0]);
      const mEm = String(rec.emitidoEm || '').match(/\b(19|20)\d{2}\b/);
      if (mEm) return Number(mEm[0]);
      const mCtrl = String(rec.controle || '').match(/\b(19|20)\d{2}\b/);
      if (mCtrl) return Number(mCtrl[0]);
      return fallbackYear;
    }

    function extrairAnoEDataIsoAlertaCnpaV53(rec, fallbackYear = new Date().getFullYear()) {
      const ano = extrairAnoRegistroCnpaSMM(rec, fallbackYear);
      let iso = '';
      if (rec && /^\d{4}-\d{2}-\d{2}/.test(String(rec.emitidoISO || ''))) {
        iso = String(rec.emitidoISO).slice(0, 10);
      } else if (rec && /^(\d{2})\/(\d{2})\/(\d{4})/.test(String(rec.emitidoEm || ''))) {
        const m = String(rec.emitidoEm).match(/^(\d{2})\/(\d{2})\/(\d{4})/);
        iso = `${m[3]}-${m[2]}-${m[1]}`;
      } else if (rec && rec.updatedAt && /^\d{4}-\d{2}-\d{2}/.test(String(rec.updatedAt))) {
        iso = String(rec.updatedAt).slice(0, 10);
      }
      return { ano, iso };
    }

    function normalizarContadoresCnpaPorAnoV53(arch, refDate = new Date()) {
      const d = (refDate && typeof refDate.getFullYear === 'function' && typeof refDate.getTime === 'function' && !isNaN(refDate.getTime())) ? refDate : new Date();
      const anoAtual = d.getFullYear();
      const rawMap = (arch && arch.lastNumberByYear && typeof arch.lastNumberByYear === 'object') ? arch.lastNumberByYear : {};
      const byYear = {};
      Object.entries(rawMap).forEach(([yKey, val]) => {
        if (/^\d{4}$/.test(String(yKey))) {
          const n = parseInt(val, 10);
          if (!isNaN(n) && n >= 0) byYear[String(yKey)] = n;
        }
      });
      // Migra arch.lastNumber legado apenas para o próprio arch.year (jamais vaza para ano novo!)
      const legacyYr = parseInt(arch?.year, 10);
      const legacyNum = parseInt(arch?.lastNumber, 10);
      if (legacyYr >= 1950 && legacyYr <= 2100 && !isNaN(legacyNum) && legacyNum > 0) {
        const ky = String(legacyYr);
        byYear[ky] = Math.max(byYear[ky] || 0, legacyNum);
      }
      (Array.isArray(arch?.items) ? arch.items : []).forEach(it => {
        if (!it || typeof it !== 'object') return;
        const yr = extrairAnoRegistroCnpaSMM(it, anoAtual);
        const n = parseInt(it.num, 10);
        if (!isNaN(n) && n > 0) {
          const ky = String(yr);
          byYear[ky] = Math.max(byYear[ky] || 0, n);
        }
      });
      return {
        anoAtual,
        byYear,
        currentLast: byYear[String(anoAtual)] || 0
      };
    }

    function obterSugestaoNumeroCnpaV53(arch, dataIsoOpt = null, refDate = new Date()) {
      const d = (refDate && typeof refDate.getFullYear === 'function' && typeof refDate.getTime === 'function' && !isNaN(refDate.getTime())) ? refDate : new Date();
      const targetIso = /^\d{4}-\d{2}-\d{2}/.test(String(dataIsoOpt || ''))
        ? String(dataIsoOpt).slice(0, 10)
        : formatDateISO(d);
      const anoRef = Number(targetIso.slice(0, 4)) || d.getFullYear();
      const norm = normalizarContadoresCnpaPorAnoV53(arch, d);

      // Se já houve alerta emitido na mesma data do ano correspondente, mantém a mesma numeração do dia
      const sameDayRec = (Array.isArray(arch?.items) ? arch.items : []).find(it => {
        if (!it || typeof it !== 'object') return false;
        const info = extrairAnoEDataIsoAlertaCnpaV53(it, anoRef);
        const n = parseInt(it.num, 10);
        return info.ano === anoRef && info.iso === targetIso && !isNaN(n) && n > 0;
      });
      if (sameDayRec) {
        const sameNum = parseInt(sameDayRec.num, 10);
        return {
          num: sameNum,
          ano: anoRef,
          mesmoDia: true,
          controleExistente: sameDayRec.controle || `${sameNum}/${anoRef}`
        };
      }
      const nextNum = (norm.byYear[String(anoRef)] || 0) + 1;
      return {
        num: nextNum,
        ano: anoRef,
        mesmoDia: false,
        controleExistente: ''
      };
    }
    if (typeof window !== 'undefined') {
      window.normalizarContadoresCnpaPorAnoV53 = normalizarContadoresCnpaPorAnoV53;
      window.obterSugestaoNumeroCnpaV53 = obterSugestaoNumeroCnpaV53;
    }

    function podarAcervoCnpaUltimos3AnosSMM(arch, refDate = new Date()) {
      const { anoAtual, anoMin } = obterJanelaRetencaoCnpa3AnosSMM(refDate);
      const base = arch && typeof arch === 'object' ? arch : { lastNumber: 0, lastNumberByYear: {}, year: anoAtual, deletedIds: [], items: [] };
      const delSet = new Set(Array.isArray(base.deletedIds) ? base.deletedIds : []);
      const kept = [];
      const removedIds = [];
      (Array.isArray(base.items) ? base.items : []).forEach(it => {
        if (!it || typeof it !== 'object') return;
        const yr = extrairAnoRegistroCnpaSMM(it, anoAtual);
        if (yr < anoMin) {
          if (it.id) {
            delSet.add(it.id);
            removedIds.push(it.id);
          }
          return;
        }
        kept.push(it);
      });
      const norm = normalizarContadoresCnpaPorAnoV53({ ...base, items: kept }, refDate);
      const prunedByYear = {};
      Object.entries(norm.byYear).forEach(([yk, v]) => {
        if (Number(yk) >= anoMin) prunedByYear[yk] = v;
      });
      return {
        arch: {
          year: anoAtual,
          lastNumber: prunedByYear[String(anoAtual)] || 0,
          lastNumberByYear: prunedByYear,
          deletedIds: Array.from(delSet).slice(-400),
          items: kept
        },
        removedCount: removedIds.length,
        removedIds,
        anoMin,
        anoAtual
      };
    }
    if (typeof window !== 'undefined') window.podarAcervoCnpaUltimos3AnosSMM = podarAcervoCnpaUltimos3AnosSMM;

    async function limparImagensCnpaAntigasNuvemSMM(removedIds = []) {
      if (!removedIds || !removedIds.length) return;
      if (typeof cloudSyncCfg === 'undefined' || !cloudSyncCfg?.url || !cloudSyncCfg?.anonKey) return;
      try {
        const keys = removedIds.slice(0, 60).map(id => `cnpa-img-${String(id).replace(/[^a-zA-Z0-9_-]/g, '')}`);
        if (!keys.length) return;
        const url = `${cloudSyncCfg.url}/rest/v1/smm_shared_docs?room_id=eq.${encodeURIComponent(PERM_CNPA_ROOM_ID)}&doc_key=in.(${keys.map(k => encodeURIComponent(k)).join(',')})`;
        await fetch(url, {
          method: 'DELETE',
          headers: typeof montarHeadersSupabase === 'function' ? montarHeadersSupabase(cloudSyncCfg.anonKey, {}) : { apikey: cloudSyncCfg.anonKey }
        }).catch(() => {});
      } catch (e) {}
    }

    // --- GERADOR DE ALERTA CNPA (EXATAMENTE NO MODELO OFICIAL 960x720 + ACERVO PERMANENTE + EDIÇÃO + METAR SBRJ!) ---
    function desidratarAcervoParaStorage(arch, maxLocalImages = 15) {
      const items = (arch.items || []).map((it, idx) => {
        if (idx < maxLocalImages || !it.imageDataUrl) return it;
        return { ...it, imageDataUrl: '', hasCloudImage: true };
      });
      return {
        year: arch.year || new Date().getFullYear(),
        lastNumber: parseInt(arch.lastNumber, 10) || 0,
        lastNumberByYear: (arch.lastNumberByYear && typeof arch.lastNumberByYear === 'object') ? arch.lastNumberByYear : {},
        deletedIds: Array.isArray(arch.deletedIds) ? arch.deletedIds.slice(-300) : [],
        items
      };
    }

    function desidratarAcervoParaNuvem(arch) {
      return {
        year: arch.year || new Date().getFullYear(),
        lastNumber: parseInt(arch.lastNumber, 10) || 0,
        lastNumberByYear: (arch.lastNumberByYear && typeof arch.lastNumberByYear === 'object') ? arch.lastNumberByYear : {},
        deletedIds: Array.isArray(arch.deletedIds) ? arch.deletedIds.slice(-300) : [],
        items: (arch.items || []).map(it => ({
          ...it,
          imageDataUrl: '',
          hasCloudImage: true
        }))
      };
    }

    function mesclarAcervosCnpa(localArch, remoteArch, refDate = new Date()) {
      const l = localArch && Array.isArray(localArch.items) ? localArch : { lastNumber: 0, lastNumberByYear: {}, year: new Date().getFullYear(), items: [], deletedIds: [] };
      const r = remoteArch && Array.isArray(remoteArch.items) ? remoteArch : { lastNumber: 0, lastNumberByYear: {}, year: new Date().getFullYear(), items: [], deletedIds: [] };
      const delSet = new Set([...(l.deletedIds || []), ...(r.deletedIds || [])]);
      const byId = new Map();
      const ingest = (it) => {
        if (!it || !it.id || delSet.has(it.id)) return;
        const prev = byId.get(it.id);
        if (!prev) { byId.set(it.id, { ...it }); return; }
        const tNew = Date.parse(it.updatedAt || it.emitidoISO || '') || 0;
        const tOld = Date.parse(prev.updatedAt || prev.emitidoISO || '') || 0;
        const winner = tNew >= tOld ? { ...prev, ...it } : { ...it, ...prev };
        if (!winner.imageDataUrl) winner.imageDataUrl = it.imageDataUrl || prev.imageDataUrl || '';
        byId.set(it.id, winner);
      };
      (l.items || []).forEach(ingest);
      (r.items || []).forEach(ingest);
      const items = Array.from(byId.values()).sort((a, b) => {
        const ta = Date.parse(a.emitidoISO || a.updatedAt || '') || 0;
        const tb = Date.parse(b.emitidoISO || b.updatedAt || '') || 0;
        if (tb !== ta) return tb - ta;
        return (parseInt(b.num, 10) || 0) - (parseInt(a.num, 10) || 0);
      });
      const nLoc = normalizarContadoresCnpaPorAnoV53(l, refDate).byYear;
      const nRem = normalizarContadoresCnpaPorAnoV53(r, refDate).byYear;
      const mergedByYear = {};
      new Set([...Object.keys(nLoc), ...Object.keys(nRem)]).forEach(yk => {
        mergedByYear[yk] = Math.max(nLoc[yk] || 0, nRem[yk] || 0);
      });
      const anoAtual = (refDate && typeof refDate.getFullYear === 'function' && typeof refDate.getTime === 'function' && !isNaN(refDate.getTime())) ? refDate.getFullYear() : new Date().getFullYear();
      const lastNumber = mergedByYear[String(anoAtual)] || 0;
      return podarAcervoCnpaUltimos3AnosSMM({ year: anoAtual, lastNumber, lastNumberByYear: mergedByYear, deletedIds: Array.from(delSet).slice(-400), items }, refDate).arch;
    }

    function mesclarMapasHistorico(localMap, remoteMap) {
      const out = {};
      const l = localMap && typeof localMap === 'object' ? localMap : {};
      const r = remoteMap && typeof remoteMap === 'object' ? remoteMap : {};
      const allKeys = new Set([...Object.keys(l), ...Object.keys(r)]);
      allKeys.forEach(k => {
        if (k === '__subMouraOverrides') {
          const lo = (l[k] && typeof l[k] === 'object') ? l[k] : {};
          const ro = (r[k] && typeof r[k] === 'object') ? r[k] : {};
          const mergedOv = {};
          new Set([...Object.keys(lo), ...Object.keys(ro)]).forEach(dt => {
            if (!lo[dt]) { mergedOv[dt] = ro[dt]; return; }
            if (!ro[dt]) { mergedOv[dt] = lo[dt]; return; }
            const tl = Date.parse(lo[dt].updatedAt || '') || 0;
            const tr = Date.parse(ro[dt].updatedAt || '') || 0;
            mergedOv[dt] = tr >= tl ? ro[dt] : lo[dt];
          });
          out[k] = mergedOv;
          return;
        }
        if (!l[k]) { out[k] = r[k]; return; }
        if (!r[k]) { out[k] = l[k]; return; }
        const tl = Date.parse(l[k].savedAt || '') || 0;
        const tr = Date.parse(r[k].savedAt || '') || 0;
        out[k] = tr >= tl ? r[k] : l[k];
      });
      return out;
    }

    function obterImagemAlertaCnpa(rec) {
      if (!rec) return '';
      if (rec.imageDataUrl) return rec.imageDataUrl;
      if (!rec.form) return '';
      try {
        const off = document.createElement('canvas');
        off.width = 960;
        off.height = 720;
        desenharArteCnpaOficial(off, rec.form);
        const dataUrl = off.toDataURL('image/jpeg', 0.84);
        rec.imageDataUrl = dataUrl;
        return dataUrl;
      } catch (e) {
        return '';
      }
    }

    async function enviarImagemCnpaParaNuvem(rec, dataUrl) {
      if (!cloudSyncCfg?.url || !cloudSyncCfg?.anonKey || !rec?.id || !dataUrl) return;
      try {
        const b64 = String(dataUrl).includes(',') ? String(dataUrl).split(',')[1] : '';
        if (!b64) return;
        await fetch(`${cloudSyncCfg.url}/rest/v1/smm_shared_docs?on_conflict=doc_key`, {
          method: 'POST',
          headers: montarHeadersSupabase(cloudSyncCfg.anonKey, {
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          }),
          body: JSON.stringify({
            doc_key: `cnpa-img-${rec.id}`,
            room_id: PERM_CNPA_ROOM_ID,
            file_name: `AlertaCNPA_${String(rec.num || '').replace(/[^\w-]/g, '')}_${rec.ano || ''}.jpg`,
            mime_type: 'image/jpeg',
            data_base64: b64,
            uploaded_by: cloudSyncCfg.terminal || 'SMM',
            uploaded_at: new Date().toISOString()
          })
        });
      } catch (e) {}
    }

    function carregarAcervoCnpa() {
      try {
        const raw = localStorage.getItem(CNPA_ARCHIVE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        if (parsed && Array.isArray(parsed.items)) {
          if (!Array.isArray(parsed.deletedIds)) parsed.deletedIds = [];
          const pruned = podarAcervoCnpaUltimos3AnosSMM(parsed);
          if (pruned.removedCount > 0) {
            try { localStorage.setItem(CNPA_ARCHIVE_KEY, JSON.stringify(desidratarAcervoParaStorage(pruned.arch, 15))); } catch (e1) {}
            limparImagensCnpaAntigasNuvemSMM(pruned.removedIds);
            if (typeof agendarPushCloudSync === 'function') agendarPushCloudSync();
          }
          return pruned.arch;
        }
      } catch (e) {}
      return { lastNumber: 0, lastNumberByYear: {}, year: new Date().getFullYear(), deletedIds: [], items: [] };
    }

    function salvarAcervoCnpa(arch) {
      const pruned = podarAcervoCnpaUltimos3AnosSMM(arch);
      try {
        localStorage.setItem(CNPA_ARCHIVE_KEY, JSON.stringify(desidratarAcervoParaStorage(pruned.arch, 15)));
      } catch (e) {
        try { localStorage.setItem(CNPA_ARCHIVE_KEY, JSON.stringify(desidratarAcervoParaStorage(pruned.arch, 5))); } catch (e2) {}
      }
      if (pruned.removedCount > 0) limparImagensCnpaAntigasNuvemSMM(pruned.removedIds);
      agendarPushCloudSync();
    }

    function obterProximoNumeroCnpa(dataIsoOpt = null) {
      const arch = carregarAcervoCnpa();
      const sug = obterSugestaoNumeroCnpaV53(arch, dataIsoOpt);
      return sug.num;
    }

    function atualizarContadorCnpaManual(val) {
      const n = parseInt(val, 10);
      if (isNaN(n) || n < 1) return;
      const arch = carregarAcervoCnpa();
      const anoAtual = new Date().getFullYear();
      if (!arch.lastNumberByYear || typeof arch.lastNumberByYear !== 'object') arch.lastNumberByYear = {};
      arch.year = anoAtual;
      arch.lastNumber = n - 1;
      arch.lastNumberByYear[String(anoAtual)] = n - 1;
      salvarAcervoCnpa(arch);
      mostrarToast(`🔢 Próximo Alerta CNPA será enumerado como ${n}/${anoAtual}.`);
    }

    function abrirModalCnpa() {
      editingCnpaArchId = null;
      const tEl = document.getElementById('cnpaModalTitle');
      if (tEl) tEl.textContent = '🚨 Gerador Oficial de Alerta CNPA — Baía de Guanabara (960×720)';
      const sBtn = document.getElementById('cnpaModalSubmitBtn');
      if (sBtn) sBtn.textContent = '✅ Emitir, Salvar na Planilha & Abrir Checklist';
      const hoje = formatDateDiaMesCurto(new Date());
      const amanha = formatDateDiaMesCurto(new Date(Date.now() + 86400000));
      ['Chuva', 'Visibilidade', 'Vento', 'Ressaca'].forEach(p => {
        const di = document.getElementById(`cnpa${p}Di`);
        const df = document.getElementById(`cnpa${p}Df`);
        if (di && !di.dataset.touched) di.value = hoje;
        if (df && !df.dataset.touched) df.value = amanha;
      });
      const arch = carregarAcervoCnpa();
      const hojeIso = formatDateISO(new Date());
      const sug = obterSugestaoNumeroCnpaV53(arch, hojeIso);
      const numEl = document.getElementById('cnpaNumInput');
      if (numEl) numEl.value = String(sug.num);
      const emitEl = document.getElementById('cnpaEmitidoInput');
      if (emitEl) {
        emitEl.value = formatDateBR(hojeIso);
        if (!emitEl.dataset.smmCnpaDateBound) {
          emitEl.dataset.smmCnpaDateBound = '1';
          emitEl.addEventListener('change', () => {
            if (editingCnpaArchId) return;
            const m = String(emitEl.value || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
            if (m) {
              const iso = `${m[3]}-${m[2]}-${m[1]}`;
              const sDia = obterSugestaoNumeroCnpaV53(carregarAcervoCnpa(), iso);
              if (numEl) numEl.value = String(sDia.num);
              atualizarPreviewArteCnpa();
            }
          });
        }
      }
      document.getElementById('cnpaDescPlanilha').value = '';
      document.getElementById('cnpaModalBackdrop').classList.add('open');
      atualizarPreviewArteCnpa();
      if (sug.mesmoDia) {
        mostrarToast(`ℹ️ Alerta emitido hoje reaproveita o nº ${sug.controleExistente}.`);
      }
    }

    function editarAlertaCnpa(archId) {
      const arch = carregarAcervoCnpa();
      const rec = arch.items.find(x => x.id === archId);
      if (!rec) { mostrarToast('⚠️ Alerta CNPA não encontrado para edição.'); return; }
      editingCnpaArchId = archId;
      const f = rec.form || {};
      const tEl = document.getElementById('cnpaModalTitle');
      if (tEl) tEl.textContent = `✏️ Editar Alerta CNPA nº ${rec.controle}`;
      const sBtn = document.getElementById('cnpaModalSubmitBtn');
      if (sBtn) sBtn.textContent = '💾 Salvar Alterações do Alerta';

      document.getElementById('cnpaNumInput').value = f.num || rec.num || '';
      document.getElementById('cnpaEmitidoInput').value = f.emitidoEm || rec.emitidoEm || formatDateBR(formatDateISO(new Date()));
      document.getElementById('cnpaDescPlanilha').value = rec.descPlanilha || '';

      const setFen = (cap, key) => {
        const fd = f[key] || (rec.fenomenos || []).find(x => x.tipo === key.toUpperCase());
        const on = !!(f[key] ? f[key].on : fd);
        const cb = document.getElementById(`cnpa${cap}On`);
        if (cb) cb.checked = on;
        document.getElementById(`cnpaCard${cap}`)?.classList.toggle('active', on);
        if (fd) {
          const setVal = (suf, v) => { const el = document.getElementById(`cnpa${cap}${suf}`); if (el && v != null) el.value = v; };
          setVal('Di', fd.di); setVal('Hi', fd.hi); setVal('Df', fd.df); setVal('Hf', fd.hf);
          setVal('Int', fd.int ?? fd.valor);
          if (cap === 'Vento' || cap === 'Ressaca') setVal('Dir', fd.dir || 'sw/s');
        }
      };
      setFen('Chuva', 'chuva');
      setFen('Visibilidade', 'visibilidade');
      setFen('Vento', 'vento');
      setFen('Ressaca', 'ressaca');

      fecharModal('cnpaArchiveBackdrop');
      document.getElementById('cnpaModalBackdrop').classList.add('open');
      atualizarPreviewArteCnpa();
    }

    function toggleFenomenoCnpa(nome) {
      const checked = document.getElementById(`cnpa${nome}On`).checked;
      document.getElementById(`cnpaCard${nome}`).classList.toggle('active', checked);
      // Regra do Manual da Letícia: alerta de Chuva vem sempre acompanhado de Baixa Visibilidade
      if (nome === 'Chuva' && checked) {
        document.getElementById('cnpaVisibilidadeOn').checked = true;
        document.getElementById('cnpaCardVisibilidade').classList.add('active');
      }
      atualizarPreviewArteCnpa();
    }

    function lerDadosFormularioCnpa() {
      const emitTxt = (document.getElementById('cnpaEmitidoInput')?.value || '').trim();
      const mEmit = emitTxt.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      const emitIso = mEmit ? `${mEmit[3]}-${mEmit[2]}-${mEmit[1]}` : formatDateISO(new Date());
      const ano = mEmit ? Number(mEmit[3]) : new Date().getFullYear();
      const num = document.getElementById('cnpaNumInput').value.trim() || String(obterProximoNumeroCnpa(emitIso));
      const emitidoEm = emitTxt || formatDateBR(emitIso);
      return {
        num, ano, emitidoEm, emitIso,
        chuva: { on: document.getElementById('cnpaChuvaOn').checked, di: document.getElementById('cnpaChuvaDi').value.trim(), hi: document.getElementById('cnpaChuvaHi').value.trim(), df: document.getElementById('cnpaChuvaDf').value.trim(), hf: document.getElementById('cnpaChuvaHf').value.trim(), int: document.getElementById('cnpaChuvaInt').value.trim() || '25' },
        visibilidade: { on: document.getElementById('cnpaVisibilidadeOn').checked, di: document.getElementById('cnpaVisibilidadeDi').value.trim(), hi: document.getElementById('cnpaVisibilidadeHi').value.trim(), df: document.getElementById('cnpaVisibilidadeDf').value.trim(), hf: document.getElementById('cnpaVisibilidadeHf').value.trim(), int: document.getElementById('cnpaVisibilidadeInt').value.trim() || '1' },
        vento: { on: document.getElementById('cnpaVentoOn').checked, di: document.getElementById('cnpaVentoDi').value.trim(), hi: document.getElementById('cnpaVentoHi').value.trim(), df: document.getElementById('cnpaVentoDf').value.trim(), hf: document.getElementById('cnpaVentoHf').value.trim(), int: document.getElementById('cnpaVentoInt').value.trim() || '33', dir: document.getElementById('cnpaVentoDir').value.trim() || 'sw/s' },
        ressaca: { on: document.getElementById('cnpaRessacaOn').checked, di: document.getElementById('cnpaRessacaDi').value.trim(), hi: document.getElementById('cnpaRessacaHi').value.trim(), df: document.getElementById('cnpaRessacaDf').value.trim(), hf: document.getElementById('cnpaRessacaHf').value.trim(), int: document.getElementById('cnpaRessacaInt').value.trim() || '3,5', dir: document.getElementById('cnpaRessacaDir').value.trim() || 'sw/s' }
      };
    }

    function rumoTextoParaGrausSeta(dirStr) {
      // Seta aponta para onde o vento VAI (de SW/S vai para NE/N ~ 30° no modelo oficial!)
      const map = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 };
      const tokens = String(dirStr || 'SW').toUpperCase().split(/[\/\-\s]+/).filter(t => map[t] !== undefined);
      if (!tokens.length) return 30;
      let sx = 0, sy = 0;
      tokens.forEach(t => {
        const rad = ((map[t] + 180) % 360) * Math.PI / 180;
        sx += Math.sin(rad); sy += Math.cos(rad);
      });
      return (Math.atan2(sx, sy) * 180 / Math.PI + 360) % 360;
    }

    function desenharCapsula(ctx, x, y, w, h) {
      const r = h / 2;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(x + r, y + h);
      ctx.arc(x + r, y + r, r, Math.PI / 2, -Math.PI / 2);
      ctx.closePath();
    }

    function desenharTrianguloAlerta(ctx, cx, cy, size) {
      const h = size * 0.88;
      ctx.save();
      ctx.translate(cx, cy);
      // Contorno externo branco
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.58);
      ctx.lineTo(size * 0.56, h * 0.46);
      ctx.lineTo(-size * 0.56, h * 0.46);
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.fillStyle = '#ffd400';
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#111111';
      ctx.stroke();
      // Exclamação preta
      ctx.fillStyle = '#111111';
      ctx.beginPath();
      ctx.roundRect(-3.4, -h * 0.25, 6.8, h * 0.40, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, h * 0.28, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function desenharIconePilulaBranco(ctx, tipo, cx, cy, scale) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      if (tipo === 'CHUVA') {
        // Nuvem branca com raios e gotinhas
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-18, -8, 15, 0, Math.PI * 2);
        ctx.arc(-2, -16, 18, 0, Math.PI * 2);
        ctx.arc(17, -9, 14, 0, Math.PI * 2);
        ctx.roundRect(-24, -10, 48, 17, 8);
        ctx.fill();
        // Raio central e lateral
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(4, 9); ctx.lineTo(-4, 21); ctx.lineTo(3, 21); ctx.lineTo(-3, 35); ctx.lineTo(13, 17); ctx.lineTo(6, 17); ctx.lineTo(12, 9);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-16, 9); ctx.lineTo(-22, 18); ctx.lineTo(-17, 18); ctx.lineTo(-21, 27); ctx.lineTo(-10, 15); ctx.lineTo(-15, 15); ctx.lineTo(-11, 9);
        ctx.closePath(); ctx.fill();
        // Gotinhas diagonais
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        [[-26, 12], [-8, 14], [19, 13], [14, 24], [-11, 26]].forEach(([gx, gy]) => {
          ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy + 6); ctx.stroke();
        });
      } else if (tipo === 'VISIBILIDADE') {
        // Nuvem cinza clara + branca + barras horizontais de névoa
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(-16, -5, 18, 0, Math.PI * 2);
        ctx.arc(2, -11, 17, 0, Math.PI * 2);
        ctx.roundRect(-26, -6, 40, 26, 10);
        ctx.fill();
        ctx.fillStyle = '#e5e7eb';
        ctx.beginPath();
        ctx.arc(-4, 2, 16, 0, Math.PI * 2);
        ctx.arc(11, 4, 13, 0, Math.PI * 2);
        ctx.fill();
        // Barras brancas de névoa
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
        [[-10, 10, 32], [-6, 18, 22], [12, 2, 34], [2, 26, 26]].forEach(([x1, yy, x2]) => {
          ctx.beginPath(); ctx.moveTo(x1, yy); ctx.lineTo(x2, yy); ctx.stroke();
        });
      } else if (tipo === 'VENTO') {
        // 3 espirais de vento brancas idênticas ao modelo oficial
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.2; ctx.lineCap = 'round'; ctx.fillStyle = 'none';
        // Superior esquerda espiral
        ctx.beginPath(); ctx.moveTo(-24, -10); ctx.lineTo(-4, -10); ctx.arc(-4, -19, 9, Math.PI / 2, -Math.PI * 1.15, true); ctx.stroke();
        // Linha principal longa com espiral grande à direita
        ctx.beginPath(); ctx.moveTo(-34, -1); ctx.lineTo(20, -1); ctx.arc(20, -13, 12, Math.PI / 2, -Math.PI * 1.2, true); ctx.stroke();
        // Linha inferior com espiral para baixo
        ctx.beginPath(); ctx.moveTo(-26, 8); ctx.lineTo(10, 8); ctx.arc(10, 18, 10, -Math.PI / 2, Math.PI * 1.15, false); ctx.stroke();
      } else {
        // Ondas estilizadas de ressaca
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
        [-14, 2, 18].forEach(oy => {
          ctx.beginPath();
          ctx.moveTo(-30, oy);
          ctx.bezierCurveTo(-18, oy - 14, -6, oy + 14, 6, oy);
          ctx.bezierCurveTo(16, oy - 12, 24, oy + 8, 32, oy - 2);
          ctx.stroke();
        });
      }
      ctx.restore();
    }

    function desenharIconeCentroAzul(ctx, a, cx, cy, scale) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.strokeStyle = '#050f42';
      ctx.fillStyle = '#050f42';
      if (a.tipo === 'CHUVA') {
        // Gota d'água em contorno azul-marinho idêntica ao modelo
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.bezierCurveTo(22, -4, 26, 14, 18, 26);
        ctx.bezierCurveTo(10, 36, -10, 36, -18, 26);
        ctx.bezierCurveTo(-26, 14, -22, -4, 0, -34);
        ctx.closePath();
        ctx.stroke();
        // Brilho curvo interno
        ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 12, 12, Math.PI * 0.65, Math.PI * 1.12); ctx.stroke();
      } else if (a.tipo === 'VISIBILIDADE') {
        // Olho riscado em contorno azul-marinho idêntico ao modelo
        ctx.lineWidth = 4.5; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-36, 0);
        ctx.quadraticCurveTo(0, -28, 36, 0);
        ctx.quadraticCurveTo(0, 28, -36, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(-34, 26); ctx.lineTo(34, -26); ctx.stroke();
      } else if (a.tipo === 'VENTO') {
        // Ponteiro/seta de bússola metade preta metade branca rotacionado + texto direção abaixo
        const deg = rumoTextoParaGrausSeta(a.dir);
        ctx.save();
        ctx.translate(0, -10);
        ctx.rotate(deg * Math.PI / 180);
        // Metade esquerda preenchida preta
        ctx.beginPath();
        ctx.moveTo(0, -26); ctx.lineTo(-15, 22); ctx.lineTo(0, 13); ctx.closePath();
        ctx.fillStyle = '#050f42'; ctx.fill();
        ctx.lineWidth = 2.2; ctx.strokeStyle = '#050f42'; ctx.stroke();
        // Metade direita branca com contorno azul-marinho
        ctx.beginPath();
        ctx.moveTo(0, -26); ctx.lineTo(15, 22); ctx.lineTo(0, 13); ctx.closePath();
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = '#050f42'; ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#050f42';
        ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(a.dir || 'sw/s').toLowerCase(), 0, 34);
      } else {
        // Ícone de onda azul-marinho + direção abaixo
        ctx.lineWidth = 4.2; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-26, -8); ctx.bezierCurveTo(-14, -26, 2, -26, 10, -10);
        ctx.bezierCurveTo(16, 0, 26, -4, 30, -12); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-28, 6); ctx.bezierCurveTo(-14, -4, 4, 14, 28, 4); ctx.stroke();
        ctx.fillStyle = '#050f42';
        ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(a.dir || 'sw/s').toLowerCase(), 0, 34);
      }
      ctx.restore();
    }

    function obterListaFenomenosAtivos(d) {
      const ativos = [];
      if (d.chuva.on) ativos.push({ tipo: 'CHUVA', labelLines: ['CHUVA FORTE'], label: 'CHUVA FORTE', ...d.chuva, unit: 'mm/h', desc: `Chuva forte ${d.chuva.int} mm/h (${d.chuva.di} ${d.chuva.hi} a ${d.chuva.df} ${d.chuva.hf})` });
      if (d.visibilidade.on) ativos.push({ tipo: 'VISIBILIDADE', labelLines: ['BAIXA', 'VISIBILIDADE'], label: 'BAIXA VISIBILIDADE', ...d.visibilidade, unit: 'km', desc: `Baixa visibilidade ${d.visibilidade.int} km (${d.visibilidade.di} ${d.visibilidade.hi} a ${d.visibilidade.df} ${d.visibilidade.hf})` });
      if (d.vento.on) ativos.push({ tipo: 'VENTO', labelLines: ['RAJADAS', 'DE VENTO'], label: 'RAJADAS DE VENTO', ...d.vento, unit: 'nós', desc: `Rajadas de vento ${d.vento.dir} até ${d.vento.int} nós (${d.vento.di} ${d.vento.hi} a ${d.vento.df} ${d.vento.hf})` });
      if (d.ressaca.on) ativos.push({ tipo: 'RESSACA', labelLines: ['RESSACA'], label: 'RESSACA', ...d.ressaca, unit: 'm', desc: `Ressaca ${d.ressaca.dir} até ${d.ressaca.int} m (${d.ressaca.di} ${d.ressaca.hi} a ${d.ressaca.df} ${d.ressaca.hf})` });
      return ativos;
    }

    function desenharArteCnpaOficial(canvas, d) {
      const ativos = obterListaFenomenosAtivos(d);
      const W = 960, H = 720;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // 1. Fundo branco geral
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      // 2. Cabeçalho branco (0..72) — Brasões oficiais CHM+SMM + Título azul-marinho
      if (cnpaCrestsImg.complete && cnpaCrestsImg.naturalWidth > 0) {
        ctx.drawImage(cnpaCrestsImg, 18, 2, 144, 68);
      } else {
        ctx.fillStyle = '#050f42';
        ctx.font = 'bold 18px Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('CHM • SMM', 24, 44);
      }
      ctx.fillStyle = '#060d3d';
      ctx.font = 'bold 40px "Segoe UI", "Trebuchet MS", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Serviço Meteorológico Marinho', 562, 50);

      // Linha azul-marinho divisória
      ctx.fillStyle = '#050f42';
      ctx.fillRect(0, 72, W, 4);

      // 3. Faixa vermelha ALERTA METEOROLÓGICO (76..138)
      ctx.fillStyle = '#f42320';
      ctx.fillRect(0, 76, W, 62);
      desenharTrianguloAlerta(ctx, 92, 108, 56);
      desenharTrianguloAlerta(ctx, 868, 108, 56);

      ctx.font = '900 50px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#0f172a';
      ctx.strokeText('ALERTA METEOROLÓGICO', W / 2, 126);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('ALERTA METEOROLÓGICO', W / 2, 126);

      // 4. Corpo central atmosférico suave (138..651)
      const bodyGrad = ctx.createLinearGradient(0, 138, 0, 651);
      bodyGrad.addColorStop(0, '#f3f7f8');
      bodyGrad.addColorStop(0.55, '#e8eef1');
      bodyGrad.addColorStop(1, '#cfd7dc');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(0, 138, W, 513);

      // Textura suave de ondas/espuma no fundo inferior (remete à foto suave do modelo)
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.moveTo(0, 580);
      ctx.bezierCurveTo(220, 540, 480, 610, 740, 555);
      ctx.bezierCurveTo(840, 535, 910, 550, W, 540);
      ctx.lineTo(W, 651); ctx.lineTo(0, 651); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(148,163,184,0.16)';
      ctx.beginPath();
      ctx.moveTo(0, 610);
      ctx.bezierCurveTo(260, 580, 560, 640, W, 595);
      ctx.lineTo(W, 651); ctx.lineTo(0, 651); ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Controle interno no topo direito
      ctx.fillStyle = '#5c6670';
      ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`Controle interno: ${d.num}/${d.ano}`, 868, 155);

      // Caixa central pontilhada: Válido para o entorno da: Baía de Guanabara/RJ / Emitido em...
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.fillRect(302, 154, 368, 82);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([2, 2]);
      ctx.strokeRect(302, 154, 368, 82);
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Válido para o entorno da:', 486, 173);
      ctx.fillStyle = '#060d3d';
      ctx.font = '800 32px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Baía de Guanabara/RJ', 486, 206);
      ctx.fillStyle = '#5c6670';
      ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
      ctx.fillText(`Emitido em ${d.emitidoEm}`, 486, 227);

      // 5. Faixas de Fenômenos (Cápsulas pílula azul-marinho #050f42 exatamente como o modelo!)
      if (!ativos.length) {
        ctx.fillStyle = '#334155';
        ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Marque ao menos um fenômeno acima para visualizar a arte oficial.', W / 2, 430);
      } else {
        const count = ativos.length;
        const pillH = count >= 4 ? 88 : 106;
        const gapY = count >= 4 ? 10 : (count === 3 ? 11 : 22);
        const totalBlockH = count * pillH + (count - 1) * gapY;
        const areaTop = 250;
        const areaH = 390;
        const startY = areaTop + Math.max(4, Math.floor((areaH - totalBlockH) / 2));
        const sc = count >= 4 ? 0.84 : 1;

        ativos.forEach((a, idx) => {
          const y = startY + idx * (pillH + gapY);
          const cy = y + pillH / 2;

          // Faixa central branca ligando pílula esquerda à direita
          ctx.fillStyle = 'rgba(255,255,255,0.84)';
          ctx.fillRect(350, y + 3, 355, pillH - 6);

          // Linhas pontilhadas cinzas em cima e embaixo
          ctx.save();
          ctx.strokeStyle = '#7c8799';
          ctx.lineWidth = 4;
          ctx.setLineDash([5, 6]);
          ctx.beginPath(); ctx.moveTo(355, y + 3); ctx.lineTo(695, y + 3); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(355, y + pillH - 3); ctx.lineTo(695, y + pillH - 3); ctx.stroke();
          ctx.restore();

          // Pílula Esquerda (#050f42)
          ctx.fillStyle = '#050f42';
          desenharCapsula(ctx, 20, y, 386, pillH);
          ctx.fill();

          // Ícone branco à esquerda dentro da pílula
          desenharIconePilulaBranco(ctx, a.tipo, 84, cy, sc);

          // Título em amarelo-ouro #f5b800
          ctx.fillStyle = '#f5b800';
          ctx.textAlign = 'center';
          if (a.labelLines.length === 1) {
            ctx.font = `900 ${Math.round(33 * sc)}px "Segoe UI", Arial, sans-serif`;
            ctx.fillText(a.labelLines[0], 258, cy + Math.round(11 * sc));
          } else {
            ctx.font = `900 ${Math.round(29 * sc)}px "Segoe UI", Arial, sans-serif`;
            ctx.fillText(a.labelLines[0], 266, cy - Math.round(6 * sc));
            ctx.fillText(a.labelLines[1], 266, cy + Math.round(27 * sc));
          }

          // Centro branco — Ícone azul-marinho à esquerda + Número & Unidade à direita
          desenharIconeCentroAzul(ctx, a, 474, cy, sc);

          ctx.fillStyle = '#050f42';
          ctx.textAlign = 'center';
          ctx.font = `900 ${Math.round(48 * sc)}px "Segoe UI", Arial, sans-serif`;
          ctx.fillText(String(a.int), 582, cy + Math.round(6 * sc));
          ctx.font = `bold ${Math.round(23 * sc)}px "Segoe UI", Arial, sans-serif`;
          ctx.fillText(a.unit, 582, cy + Math.round(36 * sc));

          // Pílula Direita (#050f42) — Início / Fim
          ctx.fillStyle = '#050f42';
          desenharCapsula(ctx, 648, y, 292, pillH);
          ctx.fill();

          ctx.fillStyle = '#f5b800';
          ctx.font = `bold ${Math.round(24 * sc)}px "Segoe UI", Arial, sans-serif`;
          ctx.textAlign = 'right';
          ctx.fillText('Início:', 730, cy - Math.round(8 * sc));
          ctx.fillText('Fim:', 730, cy + Math.round(24 * sc));

          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${Math.round(20 * sc)}px "Segoe UI", Arial, sans-serif`;
          ctx.textAlign = 'left';
          ctx.fillText(`${a.di} - ${a.hi}`, 750, cy - Math.round(8 * sc));
          ctx.fillText(`${a.df} - ${a.hf}`, 750, cy + Math.round(24 * sc));
        });
      }

      // 6. Rodapé branco oficial (651..720) + QR Code oficial
      ctx.fillStyle = '#050f42';
      ctx.fillRect(0, 651, W, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 655, W, 65);

      ctx.fillStyle = '#060d3d';
      ctx.font = 'bold 17.5px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Divulgação interna da Marinha do Brasil. Para a previsão completa da Baía de Guanabara, consulte:', 444, 682);
      ctx.fillStyle = '#111827';
      ctx.font = '15.5px "Segoe UI", Arial, sans-serif';
      ctx.fillText('https://www.marinha.mil.br/chm/dados-do-smm-previsoes-especiais/baia-de-guanabara', 444, 704);

      if (cnpaQrImg.complete && cnpaQrImg.naturalWidth > 0) {
        ctx.drawImage(cnpaQrImg, 890, 658, 60, 58);
      }
    }

    function atualizarPreviewArteCnpa() {
      const d = lerDadosFormularioCnpa();
      const ativos = obterListaFenomenosAtivos(d);
      const descEl = document.getElementById('cnpaDescPlanilha');
      if (descEl && document.activeElement !== descEl) {
        descEl.value = ativos.length ? ativos.map(a => a.desc).join(' | ') : 'Selecione ao menos um fenômeno.';
      }
      const canvas = document.getElementById('cnpaCanvas');
      if (canvas) desenharArteCnpaOficial(canvas, d);
    }

    function gerarTextoAlertaCnpaTxt(dadosOverride) {
      const d = dadosOverride || lerDadosFormularioCnpa();
      return [
        'Arte da ALERTA CNPA',
        '',
        `nº do aviso = ${d.num}`,
        '',
        '=====',
        '',
        `Vento: ${d.vento.on ? 'S' : 'N'}`,
        `Data de início: ${d.vento.di}`,
        `Hora de início: ${d.vento.hi}`,
        `Data do fim: ${d.vento.df}`,
        `Hora do fim: ${d.vento.hf}`,
        `Intensidade: ${d.vento.int}`,
        `direção: ${d.vento.dir}`,
        '',
        '=====',
        `Ressaca: ${d.ressaca.on ? 'S' : 'N'}`,
        `Data de início: ${d.ressaca.di}`,
        `Hora de início: ${d.ressaca.hi}`,
        `Data do fim: ${d.ressaca.df}`,
        `Hora do fim: ${d.ressaca.hf}`,
        `Intensidade: ${d.ressaca.int}`,
        `direção: ${d.ressaca.dir}`,
        '',
        '=====',
        `visibilidade: ${d.visibilidade.on ? 'S' : 'N'}`,
        `Data de início: ${d.visibilidade.di}`,
        `Hora de início: ${d.visibilidade.hi}`,
        `Data do fim: ${d.visibilidade.df}`,
        `Hora do fim: ${d.visibilidade.hf}`,
        '',
        '=====',
        `chuva: ${d.chuva.on ? 'S' : 'N'}`,
        `Data de início: ${d.chuva.di}`,
        `Hora de início: ${d.chuva.hi}`,
        `Data do fim: ${d.chuva.df}`,
        `Hora do fim: ${d.chuva.hf}`,
        '',
        '====='
      ].join('\r\n');
    }

    function baixarArquivoAlertaCnpaTxt(dadosOverride) {
      const d = dadosOverride || lerDadosFormularioCnpa();
      baixarArquivo(`ALERTACNPA_${d.num}_${d.ano}.txt`, gerarTextoAlertaCnpaTxt(d), 'text/plain;charset=utf-8');
      mostrarToast('📄 ALERTACNPA.txt baixado!');
    }

    function baixarArteCnpaPng() {
      atualizarPreviewArteCnpa();
      const d = lerDadosFormularioCnpa();
      const canvas = document.getElementById('cnpaCanvas');
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `alerta_cnpa_${d.num}_${d.ano}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      mostrarToast(`🖼️ Arte oficial 960×720 do Alerta CNPA ${d.num}/${d.ano} baixada!`);
    }

    async function salvarCnpaNaPastaVinculada(record, canvas) {
      if (!historyDirHandle) return;
      try {
        const subDir = await historyDirHandle.getDirectoryHandle('Alertas_CNPA', { create: true });
        const fhTxt = await subDir.getFileHandle(`ALERTACNPA_${record.num}_${record.ano}.txt`, { create: true });
        const wrTxt = await fhTxt.createWritable();
        await wrTxt.write(gerarTextoAlertaCnpaTxt(record.form));
        await wrTxt.close();
        if (canvas) {
          const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
          if (blob) {
            const fhImg = await subDir.getFileHandle(`alerta_cnpa_${record.num}_${record.ano}.png`, { create: true });
            const wrImg = await fhImg.createWritable();
            await wrImg.write(blob);
            await wrImg.close();
          }
        }
      } catch (e) {}
    }

    function registrarAlertaCnpaNoChecklist() {
      const d = lerDadosFormularioCnpa();
      const ativos = obterListaFenomenosAtivos(d);
      if (!ativos.length) { mostrarToast('⚠️ Marque ao menos um fenômeno para emitir o Alerta CNPA.'); return; }
      atualizarPreviewArteCnpa();
      const canvas = document.getElementById('cnpaCanvas');
      let imgJpeg = '';
      try { imgJpeg = canvas.toDataURL('image/jpeg', 0.86); } catch (e) {}
      const desc = document.getElementById('cnpaDescPlanilha').value.trim();

      // 1. MODO EDIÇÃO: atualiza registro existente sem perder histórico nem duplicar linha!
      if (editingCnpaArchId) {
        const editId = editingCnpaArchId;
        const arch = carregarAcervoCnpa();
        const idx = arch.items.findIndex(x => x.id === editId);
        if (idx >= 0) {
          const oldRec = arch.items[idx];
          const numInt = parseInt(d.num, 10);
          const editYr = String(oldRec.ano || d.ano || new Date().getFullYear());
          if (!arch.lastNumberByYear || typeof arch.lastNumberByYear !== 'object') arch.lastNumberByYear = {};
          if (!isNaN(numInt) && numInt > (parseInt(arch.lastNumberByYear[editYr], 10) || 0)) {
            arch.lastNumberByYear[editYr] = numInt;
            if (String(new Date().getFullYear()) === editYr) arch.lastNumber = numInt;
          }
          const novosFenomenos = ativos.map(a => {
            const novoIni = `${a.di} - ${a.hi}`;
            const novoFim = `${a.df} - ${a.hf}`;
            const oldF = (oldRec.fenomenos || []).find(of => of.tipo === a.tipo);
            const mesmoAlvo = oldF && String(oldF.valor) === String(a.int) && oldF.inicio === novoIni && oldF.fim === novoFim;
            return {
              tipo: a.tipo,
              label: a.label,
              valor: a.int,
              unit: a.unit,
              dir: a.dir || '-',
              inicio: novoIni,
              fim: novoFim,
              di: a.di, hi: a.hi, df: a.df, hf: a.hf,
              ocorreu: mesmoAlvo ? oldF.ocorreu : 'PENDENTE',
              evidencia: mesmoAlvo ? (oldF.evidencia || '') : (oldF?.evidencia ? `[Editado] ${oldF.evidencia}` : '')
            };
          });
          const updated = {
            ...oldRec,
            num: d.num,
            ano: oldRec.ano || d.ano,
            controle: `${d.num}/${oldRec.ano || d.ano}`,
            emitidoEm: d.emitidoEm,
            descPlanilha: desc,
            form: d,
            imageDataUrl: imgJpeg,
            fenomenos: novosFenomenos,
            updatedAt: new Date().toISOString()
          };
          arch.items[idx] = updated;
          salvarAcervoCnpa(arch);
          enviarImagemCnpaParaNuvem(updated, imgJpeg);
          salvarCnpaNaPastaVinculada(updated, canvas);

          // Atualiza o card correspondente no checklist se existir
          const ev = (state.events || []).find(e => e.cnpaArchId === editId);
          if (ev) {
            ev.num = updated.controle;
            ev.title = `Alerta CNPA nº ${updated.controle}` + (desc ? ` — ${desc}` : '');
          }
          registrarLog(`Alerta CNPA ${updated.controle} editado e arte regerada (${ativos.map(a => a.label).join(', ')}).`);
          editingCnpaArchId = null;
          tocarSomConfirmacao();
          salvarEstado();
          fecharModal('cnpaModalBackdrop');
          renderizarTudo();
          if (document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open') && !document.getElementById('cnpaArchiveBackdrop')?.classList.contains('open')) {
            if (typeof renderizarCnpaSecao === 'function') renderizarCnpaSecao();
          } else {
            abrirModalAcervoCnpa(editId, cnpaArchiveMode);
          }
          mostrarToast(`✏️ Alerta CNPA ${updated.controle} atualizado com sucesso!`);
          return;
        }
        editingCnpaArchId = null;
      }

      // 2. NOVO ALERTA: grava permanentemente na Planilha & Acervo CNPA (sem limite de 80!)
      const arch = carregarAcervoCnpa();
      const numInt = parseInt(d.num, 10);
      const yrKey = String(d.ano || new Date().getFullYear());
      if (!arch.lastNumberByYear || typeof arch.lastNumberByYear !== 'object') arch.lastNumberByYear = {};
      if (!isNaN(numInt) && numInt > (parseInt(arch.lastNumberByYear[yrKey], 10) || 0)) {
        arch.lastNumberByYear[yrKey] = numInt;
        if (String(new Date().getFullYear()) === yrKey) arch.lastNumber = numInt;
      }
      const archRecord = {
        id: 'cnpa_' + Date.now(),
        num: d.num,
        ano: d.ano,
        controle: `${d.num}/${d.ano}`,
        emitidoEm: d.emitidoEm,
        emitidoISO: d.emitIso || formatDateISO(new Date()),
        createdAt: formatTimeHM(new Date()),
        updatedAt: new Date().toISOString(),
        descPlanilha: desc,
        form: d,
        imageDataUrl: imgJpeg,
        fenomenos: ativos.map(a => ({
          tipo: a.tipo,
          label: a.label,
          valor: a.int,
          unit: a.unit,
          dir: a.dir || '-',
          inicio: `${a.di} - ${a.hi}`,
          fim: `${a.df} - ${a.hf}`,
          di: a.di, hi: a.hi, df: a.df, hf: a.hf,
          ocorreu: 'PENDENTE',
          evidencia: ''
        })),
        resumoMetar: ''
      };
      arch.items.unshift(archRecord);
      salvarAcervoCnpa(arch);
      enviarImagemCnpaParaNuvem(archRecord, imgJpeg);
      salvarCnpaNaPastaVinculada(archRecord, canvas);

      // 3. Registra no Checklist de envios individuais (DHN-01, DHN-02, CHM-01, CHM-02, CH-10, OSP, Site, Zimbra)
      const tpl = EVENT_TEMPLATES.alerta_cnpa;
      const titulo = `Alerta CNPA nº ${d.num}/${d.ano}` + (desc ? ` — ${desc}` : '');
      const ev = {
        id: 'ev_' + Date.now(),
        cnpaArchId: archRecord.id,
        type: 'alerta_cnpa',
        num: `${d.num}/${d.ano}`,
        title: titulo,
        createdAt: formatTimeHM(new Date()),
        createdAtZ: formatTimeZulu(new Date()),
        completedAt: null,
        steps: tpl.steps.map(s => ({ ...s, done: false, at: null }))
      };
      state.events.unshift(ev);
      registrarLog(`Alerta CNPA ${d.num}/${d.ano} emitido e salvo permanentemente na Planilha/Acervo (${ativos.map(a => a.label).join(', ')}).`);
      tocarSomConfirmacao();
      salvarEstado();
      fecharModal('cnpaModalBackdrop');
      renderizarTudo();
      if (typeof renderizarCnpaSecao === 'function' && document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
        renderizarCnpaSecao();
      }
      mostrarToast(`🚨 Alerta CNPA ${d.num}/${d.ano} salvo permanentemente na Planilha/Acervo!`);
    }

    // --- ACERVO, PLANILHA VISUAL ESTILIZADA E COMPARAÇÃO METAR SBRJ + BOIAS SIMCOSTA + BAÍA ---
    function atualizarBadgeAcervoCnpa() {
      const arch = carregarAcervoCnpa();
      const total = arch.items.length;
      const pend = arch.items.filter(r => (r.fenomenos || []).some(f => f.ocorreu === 'PENDENTE')).length;
      const secB = document.getElementById('secCnpaCountBadge');
      if (secB) {
        secB.textContent = pend ? `${total} (${pend}⏳)` : `${total}`;
        secB.className = pend ? 'badge badge-warn' : 'badge badge-purple';
      }
      const b = document.getElementById('cnpaArchiveBtnBadge');
      if (!b) return;
      if (!total) { b.style.display = 'none'; return; }
      b.style.display = 'inline-flex';
      b.textContent = pend ? `${total} (${pend}⏳)` : `${total}`;
      b.className = pend ? 'badge badge-warn' : 'badge badge-success';
    }

    function abrirModalAcervoCnpa(focusId, modoPreferido) {
      const arch = carregarAcervoCnpa();
      const nextInp = document.getElementById('cnpaNextNumSetting');
      if (nextInp) nextInp.value = obterProximoNumeroCnpa();
      if (focusId) selectedCnpaArchId = focusId;
      if (modoPreferido) cnpaArchiveMode = modoPreferido;
      aplicarModoVisaoCnpaUI();
      renderizarAcervoCnpa();
      document.getElementById('cnpaArchiveBackdrop').classList.add('open');
      if (typeof executarComparacaoAutomaticaCnpaVencidosV53 === 'function') {
        setTimeout(() => executarComparacaoAutomaticaCnpaVencidosV53({ trigger: 'modal' }), 150);
      }
    }

    function abrirArteCnpaNaGaleria(archId) {
      selectedCnpaArchId = archId;
      trocarModoAcervoCnpa('galeria');
    }

    function abrirComparacaoCnpaOntem() {
      const arch = carregarAcervoCnpa();
      const firstId = arch.items[0]?.id || null;
      abrirModalAcervoCnpa(firstId, 'planilha');
      if (firstId) setTimeout(() => compararAlertaCnpaAuto(firstId), 200);
    }

    function aplicarModoVisaoCnpaUI() {
      const bGal = document.getElementById('btnCnpaViewGaleria');
      const bPlan = document.getElementById('btnCnpaViewPlanilha');
      const vGal = document.getElementById('cnpaArchiveViewGaleria');
      const vPlan = document.getElementById('cnpaArchiveViewPlanilha');
      if (bGal) bGal.classList.toggle('active', cnpaArchiveMode === 'galeria');
      if (bPlan) bPlan.classList.toggle('active', cnpaArchiveMode === 'planilha');
      if (vGal) vGal.style.display = cnpaArchiveMode === 'galeria' ? 'grid' : 'none';
      if (vPlan) vPlan.style.display = cnpaArchiveMode === 'planilha' ? 'flex' : 'none';
    }

    function trocarModoAcervoCnpa(modo) {
      cnpaArchiveMode = modo;
      aplicarModoVisaoCnpaUI();
      renderizarAcervoCnpa();
    }

    function definirFiltroCnpaStatus(st, btn) {
      cnpaFilterStatus = st;
      if (btn?.parentElement) btn.parentElement.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarAcervoCnpa();
    }

    function definirFiltroCnpaFen(fen, btn) {
      cnpaFilterFen = fen;
      if (btn?.parentElement) btn.parentElement.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarAcervoCnpa();
    }

    function atualizarStatusFenomenoCnpa(archId, fenIdx, campo, val) {
      const arch = carregarAcervoCnpa();
      const rec = arch.items.find(x => x.id === archId);
      if (!rec || !rec.fenomenos[fenIdx]) return;
      rec.fenomenos[fenIdx][campo] = val;
      rec.updatedAt = new Date().toISOString();
      salvarAcervoCnpa(arch);
      if (campo === 'ocorreu') renderizarAcervoCnpa();
      atualizarBadgeAcervoCnpa();
    }

    function excluirAlertaCnpaAcervo(archId) {
      abrirConfirmacao('🗑️ Excluir Alerta do Acervo', 'Deseja mover este Alerta CNPA para a Lixeira? (Você poderá restaurá-lo depois, se precisar.)', () => {
        const arch = carregarAcervoCnpa();
        const alvo = arch.items.find(x => x.id === archId);
        if (alvo && typeof enviarParaLixeiraSMM === 'function') {
          enviarParaLixeiraSMM({ tipo: 'CNPA', titulo: `Alerta CNPA nº ${alvo.controle || archId}`, detalhe: `Emitido em ${alvo.emitidoEm || '—'}`, payload: alvo });
        }
        arch.items = arch.items.filter(x => x.id !== archId);
        if (!Array.isArray(arch.deletedIds)) arch.deletedIds = [];
        if (!arch.deletedIds.includes(archId)) arch.deletedIds.push(archId);
        salvarAcervoCnpa(arch);
        const antesEv = (state.events || []).length;
        state.events = (state.events || []).filter(e => e.cnpaArchId !== archId);
        if (state.events.length !== antesEv) {
          salvarEstado();
          renderizarFainasEventuais();
        }
        selectedCnpaArchId = null;
        renderizarAcervoCnpa();
        if (typeof renderizarCnpaSecao === 'function' && sectionUnlocked) renderizarCnpaSecao();
        atualizarBadgeAcervoCnpa();
        mostrarToast('🗑️ Alerta movido para a Lixeira (recuperável).');
      }, 'Mover p/ Lixeira', true);
    }

    function parseDataCurtaCnpa(diaMesStr, anoPadrao) {
      const meses = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
      const m = String(diaMesStr || '').toLowerCase().match(/(\d{1,2})\s*\/\s*([a-z]{3}|\d{1,2})/);
      if (!m) return formatDateISO(new Date());
      const dd = pad2(parseInt(m[1], 10));
      const mm = meses[m[2]] ? pad2(meses[m[2]]) : pad2(parseInt(m[2], 10) || 1);
      return `${anoPadrao || new Date().getFullYear()}-${mm}-${dd}`;
    }

    const SMM_SIMCOSTA_DEFAULT_RJ_BUOYS = '6,7,10,11';
    const SMM_SIMCOSTA_PROXY_BASE = 'https://smm-r2-gateway.antunes-synop.workers.dev/proxy/simcosta';
    let _cnpaAutoCompRunningV53 = false;
    const _cnpaAutoCompCooldownMapV53 = new Map();
    let _cnpaAutoCompTimerV53 = null;

    function _parseMesCurtoOuNumCnpaV53(tok) {
      const meses = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
      const clean = String(tok || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
      if (meses[clean]) return meses[clean];
      const n = parseInt(clean, 10);
      return (n >= 1 && n <= 12) ? n : 0;
    }

    function parsearDataHoraFenomenoCnpaV53(dataStr, horaStr, anoBaseOpt = null, emitidoIsoOpt = '') {
      const rawD = String(dataStr || '').trim();
      if (!rawD) return null;
      const emitIso = String(emitidoIsoOpt || '');
      const emitMatch = emitIso.match(/^(\d{4})-(\d{2})-(\d{2})/);
      const emitAno = emitMatch ? parseInt(emitMatch[1], 10) : (parseInt(anoBaseOpt, 10) || new Date().getFullYear());
      const emitMes = emitMatch ? parseInt(emitMatch[2], 10) : 0;

      let yyyy = emitAno, mm = 0, dd = 0;
      const mIso = rawD.match(/^(\d{4})-(\d{2})-(\d{2})/);
      const mFull = rawD.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
      const mCurto = rawD.match(/(\d{1,2})\s*\/\s*([a-zA-ZçÇ]{3}|\d{1,2})/);
      if (mIso) {
        yyyy = parseInt(mIso[1], 10); mm = parseInt(mIso[2], 10); dd = parseInt(mIso[3], 10);
      } else if (mFull) {
        dd = parseInt(mFull[1], 10); mm = parseInt(mFull[2], 10);
        yyyy = mFull[3].length === 2 ? (2000 + parseInt(mFull[3], 10)) : parseInt(mFull[3], 10);
      } else if (mCurto) {
        dd = parseInt(mCurto[1], 10);
        mm = _parseMesCurtoOuNumCnpaV53(mCurto[2]);
        if (emitMes === 12 && mm === 1) yyyy = emitAno + 1;
        else if (emitMes === 1 && mm === 12) yyyy = emitAno - 1;
      }
      if (!mm || !dd) return null;
      const mHora = String(horaStr || '00:00').match(/(\d{1,2}):(\d{2})/);
      const hh = mHora ? Math.min(23, Math.max(0, parseInt(mHora[1], 10))) : 0;
      const min = mHora ? Math.min(59, Math.max(0, parseInt(mHora[2], 10))) : 0;
      const dt = new Date(yyyy, mm - 1, dd, hh, min, 0, 0);
      return !isNaN(dt.getTime()) ? dt : null;
    }

    function obterJanelaFenomenoCnpaV53(f, rec = {}) {
      if (!f || typeof f !== 'object') return { iniDate: null, fimDate: null };
      const emitIso = rec.emitidoISO || parseDataBRParaISO(rec.emitidoEm) || '';
      const anoBase = rec.ano || (emitIso ? parseInt(emitIso.slice(0, 4), 10) : new Date().getFullYear());
      let di = f.di, hi = f.hi, df = f.df, hf = f.hf;
      if (!di && f.inicio) {
        const pts = String(f.inicio).split(/\s*-\s*/);
        di = pts[0] || ''; hi = pts[1] || hi || '00:00';
      }
      if (!df && f.fim) {
        const pts = String(f.fim).split(/\s*-\s*/);
        df = pts[0] || ''; hf = pts[1] || hf || '23:59';
      }
      const iniDate = parsearDataHoraFenomenoCnpaV53(di, hi, anoBase, emitIso);
      const fimDate = parsearDataHoraFenomenoCnpaV53(df, hf, iniDate ? iniDate.getFullYear() : anoBase, emitIso);
      if (iniDate && fimDate && fimDate.getTime() < iniDate.getTime()) {
        // Caso raro de fim sem indicação de virada
        fimDate.setFullYear(fimDate.getFullYear() + 1);
      }
      return { iniDate, fimDate };
    }

    function fenomenoCnpaJaEncerrouV53(f, rec = {}, nowInput = new Date()) {
      const refNow = (nowInput && typeof nowInput.getTime === 'function' && !isNaN(nowInput.getTime())) ? nowInput : new Date();
      const { fimDate } = obterJanelaFenomenoCnpaV53(f, rec);
      if (!fimDate) return false;
      return refNow.getTime() >= fimDate.getTime();
    }

    // Consulta às Boias do SiMCosta (FURG) via API pública oficial (proxy CORS no Worker + fallback direto)
    async function consultarBoiasSiMCosta(horasAtras = 36, opts = {}) {
      const apiKey = (state.settings?.simcostaApiKey || '').trim();
      const rawIds = (state.settings?.simcostaBuoyIds || '').trim() || SMM_SIMCOSTA_DEFAULT_RJ_BUOYS;
      const ids = rawIds.split(/[\s,;]+/).map(x => x.trim()).filter(Boolean).slice(0, 6);
      if (!ids.length) return { ok: false, configured: false, publicApi: true, resumo: '', maxGustKt: 0, maxWaveM: 0, totalObs: 0, lastObs: '' };
      const t2 = (opts && Number.isFinite(Number(opts.time2)) && Number(opts.time2) > 0)
        ? Math.floor(Number(opts.time2))
        : Math.floor(Date.now() / 1000);
      const t1 = (opts && Number.isFinite(Number(opts.time1)) && Number(opts.time1) > 0)
        ? Math.floor(Number(opts.time1))
        : (t2 - Math.max(1, Number(horasAtras) || 36) * 3600);
      const params = 'Hsig,Avg_W_Sp,Gust_Sp,Avg_W_Dir,Mean_Dir';
      let maxGustKt = 0, maxWaveM = 0, totalObs = 0;
      const detalhes = [];
      for (const id of ids) {
        let data = null;
        try {
          const proxyUrl = `${SMM_SIMCOSTA_PROXY_BASE}?boiaID=${encodeURIComponent(id)}&time1=${t1}&time2=${t2}&params=${encodeURIComponent(params)}`;
          const pHeaders = { 'Accept': 'application/json' };
          if (apiKey) pHeaders['X-Simcosta-Key'] = apiKey;
          if (typeof smmAuthSession !== 'undefined' && smmAuthSession?.access_token) {
            pHeaders['Authorization'] = `Bearer ${smmAuthSession.access_token}`;
          }
          const rProxy = await smmFetchComTimeoutIntegral(proxyUrl, { headers: pHeaders }, 10000);
          if (rProxy.ok) {
            const parsed = await rProxy.json().catch(() => null);
            if (Array.isArray(parsed) || Array.isArray(parsed?.data)) data = parsed;
          }
        } catch (e) {}
        if (!data) {
          try {
            const directUrl = `https://simcosta.furg.br/api/intrans_data?boiaID=${encodeURIComponent(id)}&type=json&time1=${t1}&time2=${t2}&params=${encodeURIComponent(params)}`;
            const dHeaders = { 'Accept': 'application/json' };
            if (apiKey) dHeaders['x-api-key'] = apiKey;
            const resp = await smmFetchComTimeoutIntegral(directUrl, { headers: dHeaders }, 10000);
            if (resp.ok) {
              const parsed = await resp.json().catch(() => null);
              if (Array.isArray(parsed) || Array.isArray(parsed?.data)) data = parsed;
            }
          } catch (e) {}
        }
        const arr = Array.isArray(data) ? data : (data?.data || []);
        if (!arr.length) continue;
        totalObs += arr.length;
        let bGust = 0, bWave = 0;
        arr.forEach(o => {
          const rawG = Number(o?.Gust_Sp ?? o?.Gst_Wnd_Spd ?? o?.Avg_W_Sp ?? o?.Avg_Wnd_Spd ?? o?.Wspd);
          const wMs = (Number.isFinite(rawG) && rawG > 0 && rawG < 80) ? rawG : 0;
          const wKt = wMs > 0 ? wMs * 1.94384 : 0;
          const rawH = Number(o?.Hsig ?? o?.hsig ?? o?.Hm0);
          const hM = (Number.isFinite(rawH) && rawH > 0 && rawH < 25) ? rawH : 0;
          if (wKt > bGust) bGust = wKt;
          if (hM > bWave) bWave = hM;
        });
        if (bGust > maxGustKt) maxGustKt = bGust;
        if (bWave > maxWaveM) maxWaveM = bWave;
        detalhes.push(`Boia #${id}: rajada ${Math.round(bGust)} kt, onda ${bWave.toFixed(1)} m`);
      }
      return {
        ok: totalObs > 0,
        configured: true,
        publicApi: true,
        maxGustKt,
        maxWaveM,
        totalObs,
        detalhes,
        resumo: totalObs > 0
          ? `Boias SiMCosta (${totalObs} leituras): ${detalhes.join(' | ')}`
          : 'SiMCosta sem leituras na janela — utilizado ponto exterior RJ-3/RJ-4 Open-Meteo Marine.'
      };
    }

    async function compararTodosPendentesCnpa() {
      const arch = carregarAcervoCnpa();
      const pendItems = arch.items.filter(r => (r.fenomenos || []).some(f => f.ocorreu === 'PENDENTE'));
      const pendIds = pendItems.map(r => r.id);
      if (!pendIds.length) { mostrarToast('✅ Não há alertas CNPA pendentes de comparação!'); return; }
      const btn = document.getElementById('btnCompareAllPendCnpa');
      const btnSec = document.getElementById('btnSecCompareAllPendCnpa');
      if (btn) { btn.disabled = true; btn.textContent = `⏳ Comparando ${pendIds.length}...`; }
      if (btnSec) { btnSec.disabled = true; btnSec.textContent = `⏳ Comparando ${pendIds.length}...`; }

      const hasMon = typeof iniciarMonitorComparacaoV50 === 'function';
      if (hasMon) {
        iniciarMonitorComparacaoV50({
          tipo: 'CNPA',
          titulo: `🚨 Comparando Alertas CNPA (${pendIds.length} pendente(s))`,
          step: 'Consultando METAR SBRJ, SiMCosta e Baía de Guanabara...',
          totalFolders: pendIds.length,
          totalItems: pendIds.length,
          foldersList: pendItems.map(r => r.controle || r.id)
        });
      }

      const processed = [], pending = [];
      let cancelled = false;
      for (let i = 0; i < pendItems.length; i++) {
        const item = pendItems[i];
        const cancelNow = (typeof smmCompCancelRequested !== 'undefined' && smmCompCancelRequested) || Boolean(globalThis.smmCompCancelRequested);
        if (cancelNow) {
          cancelled = true;
          pending.push(`${item.controle || item.id} (interrompido)`);
          break;
        }
        if (hasMon && typeof atualizarProgressoComparacaoV50 === 'function') {
          atualizarProgressoComparacaoV50({
            pct: Math.round((i / Math.max(1, pendIds.length)) * 90) + 5,
            folderIdx: i + 1,
            folderTotal: pendIds.length,
            folderLabel: item.controle || item.id,
            itemIdx: i + 1,
            itemTotal: pendIds.length,
            step: `Comparando Alerta CNPA ${item.controle || item.id} (${i + 1}/${pendIds.length})...`,
            diagPatch: { currentFolder: `CNPA ${item.controle || item.id}` }
          });
        }
        await compararAlertaCnpaAuto(item.id, true, { _fromBatchCnpa: true });
        processed.push(`CNPA ${item.controle || item.id}`);
      }
      if (btn) { btn.disabled = false; btn.textContent = '🛰️ Comparar Pendentes'; }
      if (btnSec) { btnSec.disabled = false; btnSec.textContent = '🛰️ Comparar Pendentes'; }
      if (hasMon && typeof finalizarMonitorComparacaoV50 === 'function') {
        finalizarMonitorComparacaoV50({
          status: cancelled ? 'cancelled' : 'done',
          summary: cancelled
            ? `⏹ Parado: ${processed.length}/${pendIds.length} alerta(s) CNPA comparados.`
            : `✅ ${processed.length} alerta(s) CNPA comparados com SBRJ + Boias!`,
          diag: { processed, skipped: [], pending }
        });
      }
      mostrarToast(cancelled
        ? `⏹ Comparação CNPA interrompida (${processed.length}/${pendIds.length} concluídos).`
        : `🛰️ ${pendIds.length} alerta(s) CNPA cruzado(s) com METAR SBRJ/SBGL + Boias/Exterior da Baía!`);
    }

    async function compararAlertaCnpaAuto(archId, silencioso = false, opts = {}) {
      const arch = carregarAcervoCnpa();
      const rec = arch.items.find(x => x.id === archId);
      if (!rec) return false;
      const nowRef = (opts?.now && typeof opts.now.getTime === 'function' && !isNaN(opts.now.getTime())) ? opts.now : new Date();
      const onlyExpired = Boolean(opts?.onlyExpired);
      const targetIndices = [];
      let minIniMs = Infinity, maxFimMs = -Infinity;
      (rec.fenomenos || []).forEach((f, idx) => {
        if (onlyExpired && (f.ocorreu !== 'PENDENTE' || !fenomenoCnpaJaEncerrouV53(f, rec, nowRef))) return;
        targetIndices.push(idx);
        const { iniDate, fimDate } = obterJanelaFenomenoCnpaV53(f, rec);
        if (iniDate && iniDate.getTime() < minIniMs) minIniMs = iniDate.getTime();
        if (fimDate && fimDate.getTime() > maxFimMs) maxFimMs = fimDate.getTime();
      });
      if (!targetIndices.length) return false;
      if (!Number.isFinite(minIniMs) || !Number.isFinite(maxFimMs)) {
        maxFimMs = nowRef.getTime();
        minIniMs = maxFimMs - 48 * 3600 * 1000;
      }

      const btn = !silencioso ? document.getElementById('btnCompareSbrjNow') : null;
      const rowBtn = !silencioso ? document.getElementById(`btnCompareRow_${archId}`) : null;
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Consultando SBRJ + SiMCosta...'; }
      if (rowBtn) { rowBtn.disabled = true; rowBtn.textContent = '⏳'; }
      const ownMon = !opts?._fromBatchCnpa && !silencioso && typeof iniciarMonitorComparacaoV50 === 'function';
      if (ownMon) {
        iniciarMonitorComparacaoV50({
          tipo: 'CNPA',
          titulo: `🚨 Comparando Alerta CNPA ${rec.controle}`,
          step: 'Consultando SBRJ (Santos Dumont) + SiMCosta...',
          totalFolders: 1,
          totalItems: Math.max(1, targetIndices.length),
          folderLabel: rec.controle
        });
      } else if (opts?._fromBatchCnpa && typeof registrarLogComparacaoV50 === 'function') {
        registrarLogComparacaoV50(`🛰️ CNPA ${rec.controle}: consultando SBRJ + SiMCosta + Baía...`, 'info');
      }

      const sDateIso = formatDateISO(new Date(minIniMs - 6 * 3600 * 1000));
      const eDateIso = formatDateISO(new Date(Math.min(Date.now(), maxFimMs + 6 * 3600 * 1000)));
      const useArchiveOm = (Date.now() - minIniMs) > (4 * 86400000);
      const omBaseAtmos = useArchiveOm ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast';
      const omRangeQuery = useArchiveOm
        ? `start_date=${sDateIso}&end_date=${eDateIso}`
        : 'past_days=5&forecast_days=1';

      const parseOmSeries = (times = []) => times.map(t => {
        const m = String(t || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
        return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).getTime() : 0;
      });
      const sliceIdxWindow = (tsArr, wIni, wFim) => {
        const out = [];
        for (let i = 0; i < tsArr.length; i++) {
          if (tsArr[i] && tsArr[i] >= wIni && tsArr[i] <= wFim) out.push(i);
        }
        return out.length ? out : tsArr.map((_, i) => i);
      };

      let sbrjHourly = null, baiaHourly = null, extHourly = null, marHourly = null;
      let sbrjObsCount = 0;

      // 1. FONTE PRIMÁRIA: Aeroporto Santos Dumont (SBRJ: -22.9105, -43.1631)
      try {
        const rSbrj = await smmFetchComTimeoutIntegral(`${omBaseAtmos}?latitude=-22.9105&longitude=-43.1631&hourly=precipitation,wind_speed_10m,wind_gusts_10m,visibility,weather_code,cloud_cover,cape&wind_speed_unit=kn&timezone=America%2FSao_Paulo&${omRangeQuery}`, {}, 12000);
        if (rSbrj.ok) {
          const sj = await rSbrj.json();
          sbrjHourly = { h: sj.hourly || {}, ts: parseOmSeries(sj.hourly?.time || []) };
          sbrjObsCount = sbrjHourly.ts.length;
        }
      } catch (e) {}

      // 2. Boias SiMCosta RJ (API Pública FURG) na janela exata do alerta
      const simRes = await consultarBoiasSiMCosta(36, {
        time1: Math.floor((minIniMs - 7200000) / 1000),
        time2: Math.floor((maxFimMs + 7200000) / 1000)
      });

      // 3. Dados horários Baía de Guanabara (Atmos) + Exterior/Maré (Open-Meteo Marine)
      try {
        const [rOm, rExt, rMar] = await Promise.all([
          smmFetchComTimeoutIntegral(`${omBaseAtmos}?latitude=-22.8833&longitude=-43.1333&hourly=precipitation,wind_speed_10m,wind_gusts_10m,visibility&wind_speed_unit=kn&timezone=America%2FSao_Paulo&${omRangeQuery}`, {}, 12000).catch(() => null),
          smmFetchComTimeoutIntegral(`${omBaseAtmos}?latitude=-22.98&longitude=-43.13&hourly=wind_gusts_10m&wind_speed_unit=kn&timezone=America%2FSao_Paulo&${omRangeQuery}`, {}, 12000).catch(() => null),
          smmFetchComTimeoutIntegral(`https://marine-api.open-meteo.com/v1/marine?latitude=-22.98&longitude=-43.13&hourly=wave_height,sea_level_height_msl&timezone=America%2FSao_Paulo&${useArchiveOm ? `start_date=${sDateIso}&end_date=${eDateIso}` : 'past_days=5&forecast_days=1'}`, {}, 12000).catch(() => null)
        ]);
        if (rOm && rOm.ok) {
          const om = await rOm.json();
          baiaHourly = { h: om.hourly || {}, ts: parseOmSeries(om.hourly?.time || []) };
        }
        if (rExt && rExt.ok) {
          const ext = await rExt.json();
          extHourly = { h: ext.hourly || {}, ts: parseOmSeries(ext.hourly?.time || []) };
        }
        if (rMar && rMar.ok) {
          const mar = await rMar.json();
          marHourly = { h: mar.hourly || {}, ts: parseOmSeries(mar.hourly?.time || []) };
        }
      } catch (e) {}

      const calcMetricsWindow = (wIni, wFim) => {
        let sbrjMaxGustKt = 0, sbrjMinVisKm = 99, sbrjHadRain = false;
        let omMaxRain = 0, omMaxGustKt = 0, omMinVisKm = 99, omMaxWaveM = 0, omMaxTideM = -99, omExtGustKt = 0;
        let satMaxCloud = 0, satMaxCape = 0, satStormFlag = false;
        if (sbrjHourly) {
          const h = sbrjHourly.h;
          sliceIdxWindow(sbrjHourly.ts, wIni, wFim).forEach(i => {
            const pr = Number(h.precipitation?.[i]) || 0;
            const wg = Number(h.wind_gusts_10m?.[i]) || Number(h.wind_speed_10m?.[i]) || 0;
            const visKm = (Number(h.visibility?.[i]) || 24000) / 1000;
            const wc = Number(h.weather_code?.[i]) || 0;
            const cld = Number(h.cloud_cover?.[i]) || 0;
            const cp = Number(h.cape?.[i]) || 0;
            if (wg > sbrjMaxGustKt) sbrjMaxGustKt = wg;
            if (visKm < sbrjMinVisKm) sbrjMinVisKm = visKm;
            if (pr >= 2.0 || wc >= 61) sbrjHadRain = true;
            if (cld > satMaxCloud) satMaxCloud = cld;
            if (cp > satMaxCape) satMaxCape = cp;
            if (wc >= 95 || cp >= 900) satStormFlag = true;
          });
        }
        if (baiaHourly) {
          const h = baiaHourly.h;
          sliceIdxWindow(baiaHourly.ts, wIni, wFim).forEach(i => {
            const pr = Number(h.precipitation?.[i]) || 0;
            const wg = Number(h.wind_gusts_10m?.[i]) || Number(h.wind_speed_10m?.[i]) || 0;
            const visKm = (Number(h.visibility?.[i]) || 24000) / 1000;
            if (pr > omMaxRain) omMaxRain = pr;
            if (wg > omMaxGustKt) omMaxGustKt = wg;
            if (visKm < omMinVisKm) omMinVisKm = visKm;
          });
        }
        if (extHourly) {
          sliceIdxWindow(extHourly.ts, wIni, wFim).forEach(i => {
            const v = Number(extHourly.h.wind_gusts_10m?.[i]) || 0;
            if (v > omExtGustKt) omExtGustKt = v;
          });
        }
        if (marHourly) {
          sliceIdxWindow(marHourly.ts, wIni, wFim).forEach(i => {
            const wv = Number(marHourly.h.wave_height?.[i]) || 0;
            const td = marHourly.h.sea_level_height_msl?.[i];
            if (wv > omMaxWaveM) omMaxWaveM = wv;
            if (td !== null && td !== undefined && Number(td) > omMaxTideM) omMaxTideM = Number(td);
          });
        }
        return {
          sbrjMaxGustKt, sbrjMinVisKm, sbrjHadRain,
          omMaxRain, omMaxGustKt, omMinVisKm, omMaxWaveM, omMaxTideM, omExtGustKt,
          satMaxCloud, satMaxCape, satStormFlag,
          maxGust: Math.max(sbrjMaxGustKt, omMaxGustKt, omExtGustKt, simRes.maxGustKt || 0),
          maxWave: Math.max(omMaxWaveM, simRes.maxWaveM || 0),
          minVis: Math.min(sbrjMinVisKm, omMinVisKm)
        };
      };

      const globM = calcMetricsWindow(minIniMs - 3600000, maxFimMs + 3600000);
      if (!sbrjObsCount && !simRes.ok && globM.omMaxGustKt === 0 && globM.omMaxRain === 0 && globM.maxWave === 0) {
        if (!silencioso) mostrarToast('⚠️ Sem conexão para buscar METAR SBRJ / SiMCosta / Open-Meteo agora — preencha manualmente.');
        if (btn) { btn.disabled = false; btn.textContent = '🛰️ Comparar SBRJ + Boias'; }
        if (rowBtn) { rowBtn.disabled = false; rowBtn.textContent = '🛰️'; }
        if (ownMon && typeof finalizarMonitorComparacaoV50 === 'function') {
          finalizarMonitorComparacaoV50({ status: 'error', summary: `⚠️ Sem conexão para comparar CNPA ${rec.controle}.`, diag: { processed: [], skipped: [], pending: [rec.controle] } });
        }
        return false;
      }

      const tagBoia = simRes.ok ? 'SiMCosta' : 'Zona RJ-3/4';
      targetIndices.forEach(idx => {
        const f = rec.fenomenos[idx];
        const { iniDate, fimDate } = obterJanelaFenomenoCnpaV53(f, rec);
        const wIni = iniDate ? (iniDate.getTime() - 3600000) : (minIniMs - 3600000);
        const wFim = fimDate ? (fimDate.getTime() + 3600000) : (maxFimMs + 3600000);
        const m = calcMetricsWindow(wIni, wFim);
        const tagSat = m.satStormFlag ? ' • Sat/CAPE convectivo' : (m.satMaxCloud >= 80 ? ` • Nublado ${Math.round(m.satMaxCloud)}%` : '');
        const alvo = parseFloat(String(f.valor || '0').replace(',', '.')) || 0;
        if (f.tipo === 'CHUVA') {
          const confirmou = m.sbrjHadRain || m.omMaxRain >= Math.max(5, alvo * 0.5);
          f.ocorreu = confirmou ? 'SIM' : 'NÃO';
          f.evidencia = `SBRJ: ${m.sbrjHadRain ? 'CHUVA' : 'SEM RA'} • Baía ${m.omMaxRain.toFixed(1)} mm/h${tagSat}`;
        } else if (f.tipo === 'VISIBILIDADE') {
          const confirmou = m.minVis <= Math.max(3, alvo * 1.5);
          f.ocorreu = confirmou ? 'SIM' : 'NÃO';
          f.evidencia = `SBRJ/Baía visib. mín: ${m.minVis < 90 ? m.minVis.toFixed(1) + ' km' : '>10 km'}${tagSat}`;
        } else if (f.tipo === 'VENTO') {
          const confirmou = m.maxGust >= Math.max(20, alvo * 0.8);
          f.ocorreu = confirmou ? 'SIM' : 'NÃO';
          f.evidencia = `SBRJ ${Math.round(m.sbrjMaxGustKt)} kt • ${tagBoia} ${Math.round(Math.max(m.omExtGustKt, simRes.maxGustKt || 0))} kt (alerta ${f.valor} kt)`;
        } else if (f.tipo === 'RESSACA') {
          const confirmou = m.maxWave >= Math.max(2.0, alvo * 0.75);
          f.ocorreu = confirmou ? 'SIM' : 'NÃO';
          f.evidencia = `Onda (${tagBoia}): ${m.maxWave.toFixed(1)} m${m.omMaxTideM > -50 ? ` • Maré +${m.omMaxTideM.toFixed(2)}m` : ''} (alerta ${f.valor} m)`;
        }
      });

      const metarResumo = sbrjObsCount
        ? `[PRIMÁRIA] SBRJ — Santos Dumont (${sDateIso}..${eDateIso}): rajada máx ${Math.round(globM.sbrjMaxGustKt)} kt | visib. mín ${globM.sbrjMinVisKm < 90 ? globM.sbrjMinVisKm.toFixed(1) + ' km' : '>10 km'} | chuva: ${globM.sbrjHadRain ? 'SIM' : 'NÃO'}`
        : '[PRIMÁRIA] SBRJ indisponível por rede — confira em REDEMET';

      rec.resumoMetar = [
        metarResumo,
        simRes.ok ? `[APOIO BOIAS] ${simRes.resumo}` : `[APOIO BOIAS] Exterior da Baía (Zona SiMCosta RJ-3/RJ-4): rajada ${Math.round(globM.omExtGustKt)} kt | onda máx ${globM.omMaxWaveM.toFixed(1)} m${globM.omMaxTideM > -50 ? ` | maré MSL ${globM.omMaxTideM.toFixed(2)} m` : ''}`,
        `[APOIO SATÉLITE/BAÍA] Cobertura nuvens máx ${Math.round(globM.satMaxCloud)}% | CAPE máx ${Math.round(globM.satMaxCape)} J/kg | chuva máx Baía ${globM.omMaxRain.toFixed(1)} mm/h`,
        `Verificado ${opts?._autoBg ? 'automaticamente ' : ''}em ${formatDateBR(formatDateISO(new Date()))} às ${formatTimeHM(new Date())}`
      ].join('\n');

      salvarAcervoCnpa(arch);
      registrarLog(`Comparação automática Alerta CNPA ${rec.controle} via METAR SBRJ/SBGL + ${tagBoia}.`);
      renderizarAcervoCnpa();
      if (typeof renderizarCnpaSecao === 'function') renderizarCnpaSecao();
      if (typeof renderizarEstatisticasCnpa === 'function' && document.getElementById('secSubCnpa')?.classList.contains('active') && cnpaArchiveMode === 'stats') {
        renderizarEstatisticasCnpa();
      }
      atualizarBadgeAcervoCnpa();
      if (typeof registrarLogComparacaoV50 === 'function' && (ownMon || opts?._fromBatchCnpa)) {
        const fenResumo = (rec.fenomenos || []).map(f => `${f.label}: ${f.ocorreu}`).join(' | ');
        registrarLogComparacaoV50(`✅ CNPA ${rec.controle}: ${fenResumo || 'atualizado'}`, 'ok');
      }
      if (ownMon && typeof finalizarMonitorComparacaoV50 === 'function') {
        finalizarMonitorComparacaoV50({
          status: 'done',
          summary: `✅ Alerta CNPA ${rec.controle} comparado (SBRJ + ${tagBoia})`,
          diag: { processed: [`CNPA ${rec.controle}`], skipped: [], pending: [] }
        });
      }
      if (!silencioso) mostrarToast(`🛰️ Comparação do Alerta ${rec.controle} atualizada (SBRJ + ${tagBoia})!`);
      if (btn) { btn.disabled = false; btn.textContent = '🛰️ Comparar SBRJ + Boias'; }
      if (rowBtn) { rowBtn.disabled = false; rowBtn.textContent = '🛰️'; }
      return true;
    }

    async function executarComparacaoAutomaticaCnpaVencidosV53(opts = {}) {
      if (_cnpaAutoCompRunningV53) return 0;
      const nowRef = (opts?.now && typeof opts.now.getTime === 'function' && !isNaN(opts.now.getTime())) ? opts.now : new Date();
      const force = Boolean(opts?.force);
      const arch = carregarAcervoCnpa();
      const eligiveis = (arch.items || []).filter(rec => {
        const hasExpiredPend = (rec.fenomenos || []).some(f => f.ocorreu === 'PENDENTE' && fenomenoCnpaJaEncerrouV53(f, rec, nowRef));
        if (!hasExpiredPend) return false;
        if (!force) {
          const lastTry = _cnpaAutoCompCooldownMapV53.get(rec.id) || 0;
          if (Date.now() - lastTry < 15 * 60 * 1000) return false;
        }
        return true;
      }).slice(0, 8);
      if (!eligiveis.length) return 0;

      _cnpaAutoCompRunningV53 = true;
      let count = 0;
      try {
        for (const rec of eligiveis) {
          _cnpaAutoCompCooldownMapV53.set(rec.id, Date.now());
          const ok = await compararAlertaCnpaAuto(rec.id, true, { onlyExpired: true, _autoBg: true, now: nowRef });
          if (ok) count++;
        }
      } finally {
        _cnpaAutoCompRunningV53 = false;
      }
      return count;
    }

    function montarBotoesStatusCnpa(archId, fenIdx, atual) {
      const opts = [
        { v: 'PENDENTE', lbl: '⏳ Pend.', cls: 'active-pend' },
        { v: 'SIM', lbl: '✅ Sim', cls: 'active-sim' },
        { v: 'PARCIAL', lbl: '⚠️ Parc.', cls: 'active-parcial' },
        { v: 'NÃO', lbl: '❌ Não', cls: 'active-nao' }
      ];
      return `<div class="cnpa-status-group" role="group" aria-label="Status de ocorrência">
        ${opts.map(o => `<button type="button" class="cnpa-st-pill ${atual === o.v ? o.cls : ''}" onclick="atualizarStatusFenomenoCnpa('${archId}',${fenIdx},'ocorreu','${o.v}')">${o.lbl}</button>`).join('')}
      </div>`;
    }

    function obterChipFenomenoCnpa(f) {
      const map = {
        CHUVA: { ico: '⛈️', cls: 'is-chuva' },
        VISIBILIDADE: { ico: '🌫️', cls: 'is-visibilidade' },
        VENTO: { ico: '💨', cls: 'is-vento' },
        RESSACA: { ico: '🌊', cls: 'is-ressaca' }
      };
      const meta = map[f.tipo] || { ico: '🚨', cls: '' };
      return `<span class="cnpa-phen-chip ${meta.cls}">${meta.ico} ${escapeHtml(f.label)}</span>
        <div class="cnpa-phen-val">${escapeHtml(f.valor)} ${escapeHtml(f.unit)}${f.dir && f.dir !== '-' ? ` • Dir. ${escapeHtml(f.dir)}` : ''}</div>`;
    }

    function exportarPlanilhaCnpaCSV() {
      const arch = carregarAcervoCnpa();
      if (!arch.items.length) { mostrarToast('⚠️ Nenhum Alerta CNPA salvo ainda.'); return; }
      const header = ['Controle', 'Emissao', 'Fenomeno', 'Intensidade', 'Unidade', 'Direcao', 'Inicio', 'Fim', 'Ocorreu_SBRJ_SiMCosta', 'Evidencia'];
      const rows = [header.join(';')];
      arch.items.forEach(rec => {
        rec.fenomenos.forEach(f => {
          rows.push([
            rec.controle, rec.emitidoEm, f.label, f.valor, f.unit, f.dir, f.inicio, f.fim, f.ocorreu, (f.evidencia || '').replace(/;/g, ',')
          ].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';'));
        });
      });
      baixarArquivo(`planilha-alertas-cnpa-${new Date().getFullYear()}.csv`, '\uFEFF' + rows.join('\r\n'), 'text/csv;charset=utf-8');
      mostrarToast('📄 Planilha de Alertas CNPA (.CSV) baixada!');
    }

    function exportarPlanilhaCnpaXLS() {
      const arch = carregarAcervoCnpa();
      const allFens = arch.items.flatMap(r => r.fenomenos || []);
      const conf = allFens.filter(f => f.ocorreu === 'SIM' || f.ocorreu === 'PARCIAL').length;
      const pend = allFens.filter(f => f.ocorreu === 'PENDENTE').length;
      const aval = allFens.length - pend;
      const taxa = aval ? Math.round((conf / aval) * 100) + '%' : '—';
      const stCell = v => v === 'SIM' ? 'background:#14532d;color:#4ade80;font-weight:bold;'
        : v === 'PARCIAL' ? 'background:#1e3a5f;color:#38bdf8;font-weight:bold;'
        : v === 'NÃO' ? 'background:#450a0a;color:#f87171;font-weight:bold;'
        : 'background:#422006;color:#fbbf24;font-weight:bold;';

      const rows = arch.items.length
        ? arch.items.flatMap((rec, rIdx) => rec.fenomenos.map(f => `
          <tr style="background:${rIdx % 2 === 0 ? '#0b241f' : '#0f2e28'};color:#e6f4f0;">
            <td style="text-align:center;font-weight:bold;color:#c4b5fd;border:1px solid #1e4d41;">${escapeHtml(rec.controle)}</td>
            <td style="text-align:center;border:1px solid #1e4d41;">${escapeHtml(rec.emitidoEm)} ${escapeHtml(rec.createdAt || '')}</td>
            <td style="font-weight:bold;color:#47d7ac;border:1px solid #1e4d41;">${escapeHtml(f.label)}</td>
            <td style="text-align:center;border:1px solid #1e4d41;">${escapeHtml(f.valor)} ${escapeHtml(f.unit)}${f.dir && f.dir !== '-' ? ` (${escapeHtml(f.dir)})` : ''}</td>
            <td style="text-align:center;border:1px solid #1e4d41;">${escapeHtml(f.inicio)}</td>
            <td style="text-align:center;border:1px solid #1e4d41;">${escapeHtml(f.fim)}</td>
            <td style="text-align:center;border:1px solid #1e4d41;${stCell(f.ocorreu)}">${escapeHtml(f.ocorreu)}</td>
            <td style="border:1px solid #1e4d41;color:#d6ebe5;">${escapeHtml(f.evidencia || '—')}</td>
          </tr>`)).join('')
        : `<tr style="background:#0b241f;color:#a6cbc4;"><td colspan="8" style="text-align:center;padding:14px;border:1px solid #1e4d41;">Nenhum Alerta CNPA registrado neste navegador ainda — emita um alerta em "🚨 + Alerta CNPA" para preencher automaticamente.</td></tr>`;

      const xlsDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head><meta charset="UTF-8"><style>body{font-family:Calibri,Segoe UI,Arial,sans-serif;background:#071b18;color:#e6f4f0;} table{border-collapse:collapse;} th,td{padding:6px 10px;font-size:10.5pt;}</style></head>
        <body>
          <table>
            <tr><td colspan="8" style="background:#071b18;color:#47d7ac;font-size:14pt;font-weight:bold;padding:10px;border:1px solid #256455;">PLANILHA DE CONTROLE DE ALERTAS CNPA — BAÍA DE GUANABARA (SMM / CHM)</td></tr>
            <tr><td colspan="8" style="background:#0c2924;color:#a6cbc4;font-size:9.5pt;padding:6px 10px;border:1px solid #1e4d41;">Gerado em ${formatDateBR(formatDateISO(new Date()))} às ${formatTimeHM(new Date())} • Alertas: ${arch.items.length} | Fenômenos: ${allFens.length} | Confirmados: ${conf} | Pendentes: ${pend} | Taxa de Acerto: ${taxa}</td></tr>
            <tr style="background:#10322b;color:#47d7ac;font-weight:bold;">
              <th style="border:1px solid #256455;">CONTROLE</th>
              <th style="border:1px solid #256455;">EMISSÃO</th>
              <th style="border:1px solid #256455;">FENÔMENO</th>
              <th style="border:1px solid #256455;">INTENSIDADE / DIR.</th>
              <th style="border:1px solid #256455;">INÍCIO</th>
              <th style="border:1px solid #256455;">FIM</th>
              <th style="border:1px solid #256455;">OCORREU? (SBRJ/BOIAS)</th>
              <th style="border:1px solid #256455;">EVIDÊNCIA METAR SBRJ • BOIAS • SATÉLITE</th>
            </tr>
            ${rows}
          </table>
        </body></html>`;
      baixarArquivo(`planilha-alertas-cnpa-${new Date().getFullYear()}.xls`, '\uFEFF' + xlsDoc, 'application/vnd.ms-excel;charset=utf-8');
      mostrarToast(arch.items.length
        ? '📊 Planilha Excel Estilizada (.XLS no padrão Verde DHN) baixada!'
        : '📊 Planilha Modelo Excel (.XLS) baixada! Emita alertas CNPA para preenchê-la automaticamente.');
    }

    function exportarPlanilhaCnpaHTML() {
      const arch = carregarAcervoCnpa();
      const allFens = arch.items.flatMap(r => r.fenomenos || []);
      const conf = allFens.filter(f => f.ocorreu === 'SIM' || f.ocorreu === 'PARCIAL').length;
      const pend = allFens.filter(f => f.ocorreu === 'PENDENTE').length;
      const aval = allFens.length - pend;
      const taxa = aval ? Math.round((conf / aval) * 100) : 0;
      const stStyle = v => v === 'SIM' ? 'background:#14532d;color:#4ade80;border:1px solid #22c55e'
        : v === 'PARCIAL' ? 'background:#1e3a5f;color:#38bdf8;border:1px solid #38bdf8'
        : v === 'NÃO' ? 'background:#450a0a;color:#f87171;border:1px solid #ef4444'
        : 'background:#422006;color:#fbbf24;border:1px solid #f59e0b';

      const rowsHtml = arch.items.length
        ? arch.items.flatMap(rec => rec.fenomenos.map(f => `
          <tr>
            <td style="text-align:center;">
              ${rec.imageDataUrl ? `<img src="${rec.imageDataUrl}" style="width:74px;height:55px;object-fit:cover;border-radius:6px;border:1px solid #2d6a5a;display:block;margin:0 auto 4px;" />` : ''}
              <span style="display:inline-block;padding:2px 8px;border-radius:99px;background:#2d1f4d;color:#c4b5fd;font-family:Consolas,monospace;font-weight:800;">🚨 ${escapeHtml(rec.controle)}</span>
              <div style="font-size:11px;color:#8eb8ae;margin-top:2px;">${escapeHtml(rec.emitidoEm)} ${escapeHtml(rec.createdAt || '')}</div>
            </td>
            <td><strong>${escapeHtml(f.label)}</strong><div style="font-family:Consolas,monospace;color:#47d7ac;font-size:12px;">${escapeHtml(f.valor)} ${escapeHtml(f.unit)}${f.dir && f.dir !== '-' ? ` (${escapeHtml(f.dir)})` : ''}</div></td>
            <td style="font-family:Consolas,monospace;font-size:12px;">Início: ${escapeHtml(f.inicio)}<br>Fim: ${escapeHtml(f.fim)}</td>
            <td style="text-align:center;"><span style="display:inline-block;padding:3px 9px;border-radius:99px;font-weight:800;font-size:12px;${stStyle(f.ocorreu)}">${escapeHtml(f.ocorreu)}</span></td>
            <td style="font-size:12px;color:#d6ebe5;">${escapeHtml(f.evidencia || '—')}</td>
          </tr>`)).join('')
        : `<tr><td colspan="5" style="text-align:center;padding:24px;color:#8eb8ae;">Nenhum Alerta CNPA emitido ainda neste navegador.</td></tr>`;

      const htmlDoc = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Planilha de Alertas CNPA — SMM / CHM</title>
        <style>
          body{margin:0;padding:22px;background:#071b18;color:#e6f4f0;font-family:"Segoe UI",system-ui,sans-serif;}
          .wrap{max-width:1280px;margin:0 auto;}
          .head{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #21574a;padding-bottom:12px;margin-bottom:16px;}
          h1{margin:0;font-size:20px;color:#47d7ac;}
          .kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:16px;}
          .kpi{background:#0c2924;border:1px solid #1e4d41;border-top:3px solid #47d7ac;border-radius:9px;padding:10px 12px;}
          .kpi small{display:block;font-size:11px;text-transform:uppercase;color:#8eb8ae;font-weight:700;}
          .kpi strong{font-size:22px;font-family:Consolas,monospace;}
          table{width:100%;border-collapse:separate;border-spacing:0;background:#0b241f;border:1px solid #1e4d41;border-radius:10px;overflow:hidden;}
          th{background:#10322b;color:#47d7ac;font-size:11px;text-transform:uppercase;padding:10px;text-align:left;border-bottom:2px solid #256455;}
          td{padding:9px 10px;border-bottom:1px solid #173d34;vertical-align:middle;}
          tr:nth-child(even) td{background:rgba(255,255,255,0.02);}
          </style></head><body><div class="wrap">
        <div class="head"><div><h1>🚨 Planilha Oficial de Alertas CNPA — Baía de Guanabara (SMM / CHM)</h1><div style="font-size:12px;color:#8eb8ae;">Gerado em ${formatDateBR(formatDateISO(new Date()))} às ${formatTimeHM(new Date())} • Fonte Primária: METAR SBRJ + Apoio Boias SiMCosta &amp; Satélite</div></div></div>
        <div class="kpis">
          <div class="kpi"><small>Alertas Emitidos</small><strong>${arch.items.length}</strong></div>
          <div class="kpi"><small>Fenômenos</small><strong>${allFens.length}</strong></div>
          <div class="kpi" style="border-top-color:#22c55e"><small>Confirmados</small><strong>${conf}</strong></div>
          <div class="kpi" style="border-top-color:#f59e0b"><small>Pendentes</small><strong>${pend}</strong></div>
          <div class="kpi" style="border-top-color:#a78bfa"><small>Taxa de Acerto</small><strong>${aval ? taxa + '%' : '—'}</strong></div>
        </div>
        <table><thead><tr><th style="text-align:center;">Alerta / Arte</th><th>Fenômeno &amp; Intensidade</th><th>Janela</th><th style="text-align:center;">Ocorreu?</th><th>Evidência METAR SBRJ • Boias • Satélite</th></tr></thead><tbody>${rowsHtml}</tbody></table>
        </div></body></html>`;
      baixarArquivo(`planilha-alertas-cnpa-${new Date().getFullYear()}.html`, htmlDoc, 'text/html;charset=utf-8');
      mostrarToast('🌐 Relatório Visual de Alertas CNPA (.HTML no padrão do painel) baixado!');
    }

    function renderizarAcervoCnpa() {
      const arch = carregarAcervoCnpa();
      atualizarBadgeAcervoCnpa();

      // KPIs no topo da planilha
      const allFens = arch.items.flatMap(r => r.fenomenos || []);
      const qtdConf = allFens.filter(f => f.ocorreu === 'SIM' || f.ocorreu === 'PARCIAL').length;
      const qtdPend = allFens.filter(f => f.ocorreu === 'PENDENTE').length;
      const qtdAval = allFens.length - qtdPend;
      const taxaAcerto = qtdAval ? Math.round((qtdConf / qtdAval) * 100) : null;
      const kpiEl = document.getElementById('cnpaKpiStrip');
      const proxNumCur = obterProximoNumeroCnpa();
      if (kpiEl) {
        kpiEl.innerHTML = `
          <div class="cnpa-kpi-card is-purple"><div class="cnpa-kpi-label">🚨 Alertas Emitidos</div><div class="cnpa-kpi-val">${arch.items.length}</div><div class="cnpa-kpi-sub">Próx. automático (${arch.year}): nº ${proxNumCur}</div></div>
          <div class="cnpa-kpi-card"><div class="cnpa-kpi-label">📋 Fenômenos</div><div class="cnpa-kpi-val">${allFens.length}</div><div class="cnpa-kpi-sub">Mesmo nº por alerta</div></div>
          <div class="cnpa-kpi-card is-success"><div class="cnpa-kpi-label">✅ Confirmados</div><div class="cnpa-kpi-val">${qtdConf}</div><div class="cnpa-kpi-sub">Sim / Parcial</div></div>
          <div class="cnpa-kpi-card is-warn"><div class="cnpa-kpi-label">⏳ Pendentes</div><div class="cnpa-kpi-val">${qtdPend}</div><div class="cnpa-kpi-sub">Conferir SBRJ / Boias</div></div>
          <div class="cnpa-kpi-card ${taxaAcerto !== null && taxaAcerto < 50 ? 'is-danger' : 'is-success'}"><div class="cnpa-kpi-label">🎯 Taxa de Acerto</div><div class="cnpa-kpi-val">${taxaAcerto !== null ? taxaAcerto + '%' : '—'}</div><div class="cnpa-kpi-sub">${qtdAval} comparado(s)</div></div>`;
      }

      // Preenche seletor de anos do arquivo permanente
      const yrSel = document.getElementById('cnpaFilterYear');
      if (yrSel) {
        const prevYr = yrSel.value || 'ALL';
        const yrs = Array.from(new Set(arch.items.map(r => String(r.ano || (r.emitidoISO || '').slice(0, 4) || '')).filter(Boolean))).sort().reverse();
        yrSel.innerHTML = `<option value="ALL">Todos anos</option>` + yrs.map(y => `<option value="${y}">${y}</option>`).join('');
        if (yrs.includes(prevYr)) yrSel.value = prevYr;
      }
      const winCnpa = obterJanelaRetencaoCnpa3AnosSMM();
      const permB = document.getElementById('cnpaPermBadge');
      if (permB) permB.textContent = `☁️ Últimos 3 anos (${winCnpa.anoMin}–${winCnpa.anoAtual}): ${arch.items.length}`;

      const fYear = document.getElementById('cnpaFilterYear')?.value || 'ALL';
      const fMonth = document.getElementById('cnpaFilterMonth')?.value || 'ALL';
      const q = (document.getElementById('cnpaArchiveSearch')?.value || '').trim().toLowerCase();
      const filtrados = arch.items.filter(r => {
        const rAno = String(r.ano || (r.emitidoISO || '').slice(0, 4) || '');
        const rMes = (r.emitidoISO || '').slice(5, 7) || String(r.emitidoEm || '').split('/')[1] || '';
        if (fYear !== 'ALL' && rAno !== fYear) return false;
        if (fMonth !== 'ALL' && rMes !== fMonth) return false;
        if (q && !`${r.controle} ${r.emitidoEm} ${(r.fenomenos || []).map(f => `${f.label} ${f.evidencia || ''} ${f.ocorreu}`).join(' ')}`.toLowerCase().includes(q)) return false;
        return true;
      });

      // Modo 1 (Padrão): Planilha Visual estilizada no padrão do HTML (zero select feio do Windows!)
      const spBody = document.getElementById('cnpaSpreadsheetBody');
      if (spBody) {
        const allRows = [];
        filtrados.forEach(rec => {
          const thumbSrc = obterImagemAlertaCnpa(rec);
          (rec.fenomenos || []).forEach((f, idx) => {
            if (cnpaFilterStatus !== 'ALL' && f.ocorreu !== cnpaFilterStatus) return;
            if (cnpaFilterFen !== 'ALL' && f.tipo !== cnpaFilterFen) return;
            const rowCls = f.ocorreu === 'SIM' ? 'cnpa-row-sim' : f.ocorreu === 'PARCIAL' ? 'cnpa-row-parcial' : f.ocorreu === 'NÃO' ? 'cnpa-row-nao' : '';
            allRows.push(`<tr class="${rowCls}">
              <th>
                <div class="cnpa-alert-cell">
                  ${thumbSrc
                    ? `<button type="button" class="cnpa-thumb-btn" onclick="abrirArteCnpaNaGaleria('${rec.id}')" title="Ver arte oficial 960×720 do Alerta ${escapeHtml(rec.controle)}"><img src="${thumbSrc}" alt="Arte ${escapeHtml(rec.controle)}" /></button>`
                    : ''}
                  <div>
                    <span class="cnpa-ctrl-pill" style="cursor:pointer;" onclick="abrirArteCnpaNaGaleria('${rec.id}')" title="Abrir detalhes na Galeria">🚨 ${escapeHtml(rec.controle)}</span>
                    <div class="cnpa-emissao-sub">${escapeHtml(rec.emitidoEm)} ${escapeHtml(rec.createdAt || '')}</div>
                  </div>
                </div>
              </th>
              <td>${obterChipFenomenoCnpa(f)}</td>
              <td>
                <div class="cnpa-window-box">
                  <div><span>INÍCIO:</span> ${escapeHtml(f.inicio)}</div>
                  <div><span>FIM:</span> ${escapeHtml(f.fim)}</div>
                </div>
              </td>
              <td>${montarBotoesStatusCnpa(rec.id, idx, f.ocorreu)}</td>
              <td>
                <div class="cnpa-ev-cell">
                  <input class="cnpa-ev-input" value="${escapeHtml(f.evidencia || '')}" placeholder="Leitura METAR SBRJ / SiMCosta..." oninput="atualizarStatusFenomenoCnpa('${rec.id}',${idx},'evidencia',this.value)" />
                  <button class="btn btn-xs btn-warn" onclick="editarAlertaCnpa('${rec.id}')" title="Editar este Alerta CNPA depois de pronto">✏️</button>
                  <button id="btnCompareRow_${rec.id}" class="btn btn-xs btn-info" onclick="compararAlertaCnpaAuto('${rec.id}')" title="Comparar automaticamente este alerta com METAR SBRJ/SBGL + Boias/Exterior da Baía">🛰️</button>
                  <button class="btn btn-xs btn-danger" onclick="excluirAlertaCnpaAcervo('${rec.id}')" title="Excluir permanentemente este Alerta CNPA da Planilha e do Acervo">🗑️</button>
                </div>
              </td>
            </tr>`);
          });
        });
        spBody.innerHTML = allRows.length
          ? allRows.join('')
          : `<tr><td colspan="5"><div class="empty-state" style="padding:26px;">${arch.items.length ? 'Nenhum fenômeno encontrado neste filtro.' : 'Nenhum Alerta CNPA registrado ainda. Clique em "🚨 + Novo Alerta" para emitir o primeiro!'}</div></td></tr>`;
      }

      // Modo 2: Galeria + Arte 960x720 + Detalhe estilizado
      const listEl = document.getElementById('cnpaArchiveListItems');
      const detEl = document.getElementById('cnpaArchiveDetailPane');
      if (!listEl || !detEl) return;
      if (!filtrados.length) {
        listEl.innerHTML = `<div class="empty-state">Nenhum Alerta CNPA salvo ainda.</div>`;
        detEl.innerHTML = `<div class="empty-state" style="padding:36px;">Os Alertas CNPA emitidos ficam salvos automaticamente aqui (com imagem oficial, planilha estilizada e comparação METAR SBRJ + Boias SiMCosta) para consulta futura.</div>`;
        if (typeof renderizarCnpaSecao === 'function' && sectionUnlocked && document.getElementById('secSubCnpa')?.classList.contains('active')) renderizarCnpaSecao();
        return;
      }

      if (!selectedCnpaArchId || !filtrados.some(x => x.id === selectedCnpaArchId)) selectedCnpaArchId = filtrados[0].id;
      listEl.innerHTML = filtrados.map(rec => {
        const pend = rec.fenomenos.some(f => f.ocorreu === 'PENDENTE');
        const stBadge = pend ? `<span class="badge badge-warn">⏳ Pend.</span>` : `<span class="badge badge-success">✓ Comparado</span>`;
        return `<button class="cnpa-arch-item ${rec.id === selectedCnpaArchId ? 'active' : ''}" onclick="selectedCnpaArchId='${escJsAttrSMM(rec.id)}';renderizarAcervoCnpa()">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
            <strong>🚨 Alerta ${escapeHtml(rec.controle)}</strong>
            ${stBadge}
          </div>
          <div style="font-size:0.73rem;color:var(--text-muted);margin-top:2px;">Emitido em ${escapeHtml(rec.emitidoEm)} • ${escapeHtml(rec.fenomenos.map(f => f.label).join(', '))}</div>
        </button>`;
      }).join('');

      const rec = filtrados.find(x => x.id === selectedCnpaArchId) || filtrados[0];
      const recIdJs = escJsAttrSMM(rec.id);
      detEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <div>
            <strong style="font-size:0.96rem;color:var(--accent);">🚨 Alerta CNPA nº ${escapeHtml(rec.controle)}</strong>
            <span style="font-size:0.78rem;color:var(--text-muted);margin-left:6px;">Emitido em ${escapeHtml(rec.emitidoEm)} às ${escapeHtml(rec.createdAt || '')}</span>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button id="btnCompareSbrjNow" class="btn btn-xs btn-primary" onclick="compararAlertaCnpaAuto('${recIdJs}')">🛰️ Comparar SBRJ + Boias</button>
            <button class="btn btn-xs btn-warn" onclick="editarAlertaCnpa('${recIdJs}')">✏️ Editar Alerta</button>
            <button class="btn btn-xs btn-info" onclick="baixarImagemAcervoCnpa('${recIdJs}')">🖼️ Baixar Arte</button>
            <button class="btn btn-xs" onclick="baixarTxtAcervoCnpa('${recIdJs}')">📄 .TXT</button>
            <button class="btn btn-xs btn-danger" onclick="excluirAlertaCnpaAcervo('${recIdJs}')">🗑️</button>
          </div>
        </div>
        ${(obterImagemAlertaCnpa(rec)) ? `<img src="${obterImagemAlertaCnpa(rec)}" alt="Arte Alerta CNPA ${escapeHtml(rec.controle)}" class="cnpa-arch-img" />` : ''}
        <div tabindex="0" role="region" aria-label="Fenômenos do Alerta ${escapeHtml(rec.controle)}" class="cnpa-table-wrap" style="max-block-size:260px;">
          <table class="cnpa-sheet-table">
            <thead><tr><th>Fenômeno (nº ${escapeHtml(rec.controle)})</th><th>Janela</th><th>Ocorreu?</th><th>Evidência METAR / Boias</th></tr></thead>
            <tbody>
              ${rec.fenomenos.map((f, idx) => `<tr>
                <td>${obterChipFenomenoCnpa(f)}</td>
                <td><div class="cnpa-window-box">${escapeHtml(f.inicio)}<br><span>→</span> ${escapeHtml(f.fim)}</div></td>
                <td>${montarBotoesStatusCnpa(rec.id, idx, f.ocorreu)}</td>
                <td><input class="cnpa-ev-input" style="width:100%;" value="${escapeHtml(f.evidencia || '')}" placeholder="METAR SBRJ / SiMCosta..." oninput="atualizarStatusFenomenoCnpa('${rec.id}',${idx},'evidencia',this.value)" /></td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
        ${rec.resumoMetar ? `<div class="inpe-status" style="white-space:pre-line;"><strong>🛰️ Última verificação automática (SBRJ / SBGL / Boias):</strong>\n${escapeHtml(rec.resumoMetar)}</div>` : ''}
      `;
      if (typeof renderizarCnpaSecao === 'function' && sectionUnlocked && document.getElementById('secSubCnpa')?.classList.contains('active')) {
        renderizarCnpaSecao();
      }
      if (typeof executarComparacaoAutomaticaCnpaVencidosV53 === 'function') {
        if (_cnpaAutoCompTimerV53) clearTimeout(_cnpaAutoCompTimerV53);
        _cnpaAutoCompTimerV53 = setTimeout(() => executarComparacaoAutomaticaCnpaVencidosV53({ trigger: 'secCnpa' }), 350);
      }
    }

    // --- ESPELHO COMPLETO DE ALERTAS CNPA NA ÁREA EXCLUSIVA DA SEÇÃO ---
    let secCnpaFilterStatus = 'ALL';
    let secCnpaFilterFen = 'ALL';

    function trocarModoSecCnpa(modo) {
      cnpaArchiveMode = modo;
      aplicarModoVisaoCnpaUI();
      renderizarCnpaSecao();
    }

    function abrirArteSecCnpaNaGaleria(archId) {
      selectedCnpaArchId = archId;
      cnpaArchiveMode = 'galeria';
      renderizarCnpaSecao();
    }

    function definirFiltroSecCnpaStatus(st, btn) {
      secCnpaFilterStatus = st;
      if (btn?.parentElement) btn.parentElement.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarCnpaSecao();
    }

    function definirFiltroSecCnpaFen(fen, btn) {
      secCnpaFilterFen = fen;
      if (btn?.parentElement) btn.parentElement.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarCnpaSecao();
    }

    function renderizarCnpaSecao() {
      const spBody = document.getElementById('secCnpaSpreadsheetBody');
      if (!spBody) return;
      const arch = carregarAcervoCnpa();
      const proxNumSec = obterProximoNumeroCnpa();
      const nextInp = document.getElementById('secCnpaNextNumSetting');
      if (nextInp && document.activeElement !== nextInp) nextInp.value = proxNumSec;

      const bGal = document.getElementById('btnSecCnpaViewGaleria');
      const bPlan = document.getElementById('btnSecCnpaViewPlanilha');
      const bStats = document.getElementById('btnSecCnpaViewStats');
      const vGal = document.getElementById('secCnpaViewGaleria');
      const vPlan = document.getElementById('secCnpaViewPlanilha');
      const vStats = document.getElementById('secCnpaViewStats');
      if (bGal) bGal.classList.toggle('active', cnpaArchiveMode === 'galeria');
      if (bPlan) bPlan.classList.toggle('active', cnpaArchiveMode === 'planilha');
      if (bStats) bStats.classList.toggle('active', cnpaArchiveMode === 'stats');
      if (vGal) vGal.style.display = cnpaArchiveMode === 'galeria' ? 'grid' : 'none';
      if (vPlan) vPlan.style.display = cnpaArchiveMode === 'planilha' ? 'flex' : 'none';
      if (vStats) {
        vStats.style.display = cnpaArchiveMode === 'stats' ? 'flex' : 'none';
        if (cnpaArchiveMode === 'stats' && typeof renderizarEstatisticasCnpa === 'function') renderizarEstatisticasCnpa();
      }

      const allFens = arch.items.flatMap(r => r.fenomenos || []);
      const qtdConf = allFens.filter(f => f.ocorreu === 'SIM' || f.ocorreu === 'PARCIAL').length;
      const qtdPend = allFens.filter(f => f.ocorreu === 'PENDENTE').length;
      const qtdAval = allFens.length - qtdPend;
      const taxaAcerto = qtdAval ? Math.round((qtdConf / qtdAval) * 100) : null;
      const kpiEl = document.getElementById('secCnpaKpiStrip');
      if (kpiEl) {
        kpiEl.innerHTML = `
          <div class="cnpa-kpi-card is-purple"><div class="cnpa-kpi-label">🚨 Alertas Emitidos</div><div class="cnpa-kpi-val">${arch.items.length}</div><div class="cnpa-kpi-sub">Próx. automático (${arch.year}): nº ${proxNumSec}</div></div>
          <div class="cnpa-kpi-card"><div class="cnpa-kpi-label">📋 Fenômenos</div><div class="cnpa-kpi-val">${allFens.length}</div><div class="cnpa-kpi-sub">Mesmo nº por alerta</div></div>
          <div class="cnpa-kpi-card is-success"><div class="cnpa-kpi-label">✅ Confirmados</div><div class="cnpa-kpi-val">${qtdConf}</div><div class="cnpa-kpi-sub">Sim / Parcial</div></div>
          <div class="cnpa-kpi-card is-warn"><div class="cnpa-kpi-label">⏳ Pendentes</div><div class="cnpa-kpi-val">${qtdPend}</div><div class="cnpa-kpi-sub">Conferir SBRJ / Boias</div></div>
          <div class="cnpa-kpi-card ${taxaAcerto !== null && taxaAcerto < 50 ? 'is-danger' : 'is-success'}"><div class="cnpa-kpi-label">🎯 Taxa de Acerto</div><div class="cnpa-kpi-val">${taxaAcerto !== null ? taxaAcerto + '%' : '—'}</div><div class="cnpa-kpi-sub">${qtdAval} comparado(s)</div></div>`;
      }
      const winCnpaSec = obterJanelaRetencaoCnpa3AnosSMM();
      const permB = document.getElementById('secCnpaPermBadge');
      if (permB) permB.textContent = `☁️ Últimos 3 anos (${winCnpaSec.anoMin}–${winCnpaSec.anoAtual}): ${arch.items.length}`;

      const yrSel = document.getElementById('secCnpaFilterYear');
      if (yrSel) {
        const prevYr = yrSel.value || 'ALL';
        const yrs = Array.from(new Set(arch.items.map(r => String(r.ano || (r.emitidoISO || '').slice(0, 4) || '')).filter(Boolean))).sort().reverse();
        yrSel.innerHTML = `<option value="ALL">Todos anos</option>` + yrs.map(y => `<option value="${y}">${y}</option>`).join('');
        if (yrs.includes(prevYr)) yrSel.value = prevYr;
      }

      const fYear = document.getElementById('secCnpaFilterYear')?.value || 'ALL';
      const fMonth = document.getElementById('secCnpaFilterMonth')?.value || 'ALL';
      const q = (document.getElementById('secCnpaSearch')?.value || '').trim().toLowerCase();
      const filtrados = arch.items.filter(r => {
        const rAno = String(r.ano || (r.emitidoISO || '').slice(0, 4) || '');
        const rMes = (r.emitidoISO || '').slice(5, 7) || String(r.emitidoEm || '').split('/')[1] || '';
        if (fYear !== 'ALL' && rAno !== fYear) return false;
        if (fMonth !== 'ALL' && rMes !== fMonth) return false;
        if (q && !`${r.controle} ${r.emitidoEm} ${(r.fenomenos || []).map(f => `${f.label} ${f.evidencia || ''} ${f.ocorreu}`).join(' ')}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const allRows = [];
      filtrados.forEach(rec => {
        const thumbSrc = obterImagemAlertaCnpa(rec);
        (rec.fenomenos || []).forEach((f, idx) => {
          if (secCnpaFilterStatus !== 'ALL' && f.ocorreu !== secCnpaFilterStatus) return;
          if (secCnpaFilterFen !== 'ALL' && f.tipo !== secCnpaFilterFen) return;
          const rowCls = f.ocorreu === 'SIM' ? 'cnpa-row-sim' : f.ocorreu === 'PARCIAL' ? 'cnpa-row-parcial' : f.ocorreu === 'NÃO' ? 'cnpa-row-nao' : '';
          allRows.push(`<tr class="${rowCls}">
            <th>
              <div class="cnpa-alert-cell">
                ${thumbSrc
                  ? `<button type="button" class="cnpa-thumb-btn" onclick="abrirArteSecCnpaNaGaleria('${rec.id}')" title="Ver arte oficial 960×720 do Alerta ${escapeHtml(rec.controle)}"><img src="${thumbSrc}" alt="Arte ${escapeHtml(rec.controle)}" /></button>`
                  : ''}
                <div>
                  <span class="cnpa-ctrl-pill" style="cursor:pointer;" onclick="abrirArteSecCnpaNaGaleria('${rec.id}')">🚨 ${escapeHtml(rec.controle)}</span>
                  <div class="cnpa-emissao-sub">${escapeHtml(rec.emitidoEm)} ${escapeHtml(rec.createdAt || '')}</div>
                </div>
              </div>
            </th>
            <td>${obterChipFenomenoCnpa(f)}</td>
            <td><div class="cnpa-window-box"><div><span>INÍCIO:</span> ${escapeHtml(f.inicio)}</div><div><span>FIM:</span> ${escapeHtml(f.fim)}</div></div></td>
            <td>${montarBotoesStatusCnpa(rec.id, idx, f.ocorreu)}</td>
            <td>
              <div class="cnpa-ev-cell">
                <input class="cnpa-ev-input" value="${escapeHtml(f.evidencia || '')}" placeholder="Leitura METAR SBRJ / SiMCosta..." oninput="atualizarStatusFenomenoCnpa('${rec.id}',${idx},'evidencia',this.value)" />
                <button class="btn btn-xs btn-warn" onclick="editarAlertaCnpa('${rec.id}')" title="Editar Alerta CNPA">✏️</button>
                <button class="btn btn-xs btn-info" onclick="compararAlertaCnpaAuto('${rec.id}')" title="Comparar SBRJ/SBGL + Boias">🛰️</button>
                <button class="btn btn-xs btn-danger" onclick="excluirAlertaCnpaAcervo('${rec.id}')" title="Excluir permanentemente este Alerta CNPA">🗑️</button>
              </div>
            </td>
          </tr>`);
        });
      });
      spBody.innerHTML = allRows.length
        ? allRows.join('')
        : `<tr><td colspan="5"><div class="empty-state" style="padding:26px;">${arch.items.length ? 'Nenhum fenômeno encontrado neste filtro.' : 'Nenhum Alerta CNPA registrado ainda. Clique em "🚨 + Novo Alerta" para emitir o primeiro!'}</div></td></tr>`;

      const listEl = document.getElementById('secCnpaListItems');
      const detEl = document.getElementById('secCnpaDetailPane');
      if (!listEl || !detEl) return;
      if (!filtrados.length) {
        listEl.innerHTML = `<div class="empty-state">Nenhum Alerta CNPA salvo ainda.</div>`;
        detEl.innerHTML = `<div class="empty-state" style="padding:36px;">Os Alertas CNPA emitidos na área comum e na seção ficam sempre sincronizados aqui.</div>`;
        return;
      }
      if (!selectedCnpaArchId || !filtrados.some(x => x.id === selectedCnpaArchId)) selectedCnpaArchId = filtrados[0].id;
      listEl.innerHTML = filtrados.map(rec => {
        const pend = rec.fenomenos.some(f => f.ocorreu === 'PENDENTE');
        const stBadge = pend ? `<span class="badge badge-warn">⏳ Pend.</span>` : `<span class="badge badge-success">✓ Comparado</span>`;
        return `<button class="cnpa-arch-item ${rec.id === selectedCnpaArchId ? 'active' : ''}" onclick="selectedCnpaArchId='${rec.id}';renderizarCnpaSecao()">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;"><strong>🚨 Alerta ${escapeHtml(rec.controle)}</strong>${stBadge}</div>
          <div style="font-size:0.73rem;color:var(--text-muted);margin-top:2px;">Emitido em ${escapeHtml(rec.emitidoEm)} • ${escapeHtml(rec.fenomenos.map(f => f.label).join(', '))}</div>
        </button>`;
      }).join('');
      const rec = filtrados.find(x => x.id === selectedCnpaArchId) || filtrados[0];
      detEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <div><strong style="font-size:0.96rem;color:var(--accent);">🚨 Alerta CNPA nº ${escapeHtml(rec.controle)}</strong><span style="font-size:0.78rem;color:var(--text-muted);margin-left:6px;">Emitido em ${escapeHtml(rec.emitidoEm)} às ${escapeHtml(rec.createdAt || '')}</span></div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button class="btn btn-xs btn-primary" onclick="compararAlertaCnpaAuto('${rec.id}')">🛰️ Comparar SBRJ + Boias</button>
            <button class="btn btn-xs btn-warn" onclick="editarAlertaCnpa('${rec.id}')">✏️ Editar Alerta</button>
            <button class="btn btn-xs btn-info" onclick="baixarImagemAcervoCnpa('${rec.id}')">🖼️ Baixar Arte</button>
            <button class="btn btn-xs" onclick="baixarTxtAcervoCnpa('${rec.id}')">📄 .TXT</button>
            <button class="btn btn-xs btn-danger" onclick="excluirAlertaCnpaAcervo('${rec.id}')">🗑️</button>
          </div>
        </div>
        ${obterImagemAlertaCnpa(rec) ? `<img src="${obterImagemAlertaCnpa(rec)}" alt="Arte Alerta CNPA ${escapeHtml(rec.controle)}" class="cnpa-arch-img" />` : ''}
        <div class="cnpa-table-wrap" style="max-block-size:260px;">
          <table class="cnpa-sheet-table">
            <thead><tr><th>Fenômeno (nº ${escapeHtml(rec.controle)})</th><th>Janela</th><th>Ocorreu?</th><th>Evidência METAR / Boias</th></tr></thead>
            <tbody>
              ${rec.fenomenos.map((f, idx) => `<tr>
                <td>${obterChipFenomenoCnpa(f)}</td>
                <td><div class="cnpa-window-box">${escapeHtml(f.inicio)}<br><span>→</span> ${escapeHtml(f.fim)}</div></td>
                <td>${montarBotoesStatusCnpa(rec.id, idx, f.ocorreu)}</td>
                <td><input class="cnpa-ev-input" style="width:100%;" value="${escapeHtml(f.evidencia || '')}" placeholder="METAR SBRJ / SiMCosta..." oninput="atualizarStatusFenomenoCnpa('${rec.id}',${idx},'evidencia',this.value)" /></td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
        ${rec.resumoMetar ? `<div class="inpe-status" style="white-space:pre-line;"><strong>🛰️ Última verificação automática (SBRJ / SBGL / Boias):</strong>\n${escapeHtml(rec.resumoMetar)}</div>` : ''}
      `;
    }

    /* -------------------------------------------------------------------------
       PAINEL APOIO METEO: MARÉS, BOIAS SIMCOSTA RJ, METAR SBRJ/SBGL & SATÉLITE
       ------------------------------------------------------------------------- */
    function abrirModalApoioMeteo() {
      document.getElementById('meteoSupportBackdrop').classList.add('open');
      const stale = !lastMeteoCache || (Date.now() - lastMeteoCache.ts > 10 * 60 * 1000);
      if (stale) atualizarPainelApoioMeteo(false);
    }

    function extrairExtremosMare(times, levels) {
      const pontos = [];
      for (let i = 1; i < Math.min(times.length - 1, 30); i++) {
        const a = levels[i - 1], b = levels[i], c = levels[i + 1];
        if (a == null || b == null || c == null) continue;
        if (b >= a && b > c) pontos.push({ tipo: 'PREAMAR', hm: String(times[i]).slice(11, 16), val: b });
        else if (b <= a && b < c) pontos.push({ tipo: 'BAIXA-MAR', hm: String(times[i]).slice(11, 16), val: b });
      }
      return pontos.slice(0, 4);
    }

    function renderizarGraficoMareSvg(times, levels) {
      const n = Math.min(times.length, 24);
      const pts = [];
      for (let i = 0; i < n; i++) {
        if (levels[i] != null) pts.push({ i, t: String(times[i]).slice(11, 16), v: Number(levels[i]) });
      }
      if (pts.length < 3) return '';
      const minV = Math.min(...pts.map(p => p.v));
      const maxV = Math.max(...pts.map(p => p.v));
      const span = Math.max(0.2, maxV - minV);
      const W = 440, H = 108, padL = 34, padR = 12, padT = 14, padB = 22;
      const xOf = idx => padL + (idx / Math.max(1, n - 1)) * (W - padL - padR);
      const yOf = v => padT + (1 - (v - minV) / span) * (H - padT - padB);
      const linePath = pts.map((p, k) => `${k === 0 ? 'M' : 'L'}${xOf(p.i).toFixed(1)},${yOf(p.v).toFixed(1)}`).join(' ');
      const areaPath = `${linePath} L${xOf(pts[pts.length - 1].i).toFixed(1)},${(H - padB).toFixed(1)} L${xOf(pts[0].i).toFixed(1)},${(H - padB).toFixed(1)} Z`;
      const labels = [0, 6, 12, 18, Math.min(23, n - 1)].map(i => `<text x="${xOf(i).toFixed(1)}" y="${H - 5}" text-anchor="middle" fill="currentColor" opacity="0.65" font-size="9" font-family="Consolas,monospace">${String(times[i] || '').slice(11, 16)}</text>`).join('');
      return `<svg class="meteo-tide-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Curva de nível de maré das próximas 24 horas">
        <defs><linearGradient id="tideGradSmm" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/><stop offset="100%" stop-color="#38bdf8" stop-opacity="0.04"/></linearGradient></defs>
        <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="currentColor" opacity="0.12" stroke-dasharray="3,3"/>
        <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="currentColor" opacity="0.18"/>
        <path d="${areaPath}" fill="url(#tideGradSmm)"/>
        <path d="${linePath}" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linejoin="round"/>
        <text x="4" y="${padT + 4}" fill="currentColor" opacity="0.72" font-size="9" font-family="Consolas,monospace">${maxV >= 0 ? '+' : ''}${maxV.toFixed(2)}m</text>
        <text x="4" y="${H - padB}" fill="currentColor" opacity="0.72" font-size="9" font-family="Consolas,monospace">${minV >= 0 ? '+' : ''}${minV.toFixed(2)}m</text>
        ${labels}
      </svg>`;
    }

    async function atualizarPainelApoioMeteo(avisar = false) {
      const btn = document.getElementById('btnRefreshMeteo');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Atualizando...'; }

      try {
        const [rMar, rAtm, rSbrj, rSbgl, simRes] = await Promise.all([
          smmFetchComTimeoutIntegral('https://marine-api.open-meteo.com/v1/marine?latitude=-22.98&longitude=-43.13&hourly=wave_height,wave_direction,wave_period,swell_wave_height,sea_level_height_msl,sea_surface_temperature&timezone=America%2FSao_Paulo&forecast_days=2', {}, 12000).catch(() => null),
          smmFetchComTimeoutIntegral('https://api.open-meteo.com/v1/forecast?latitude=-22.98&longitude=-43.13&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,surface_pressure&wind_speed_unit=kn&timezone=America%2FSao_Paulo&forecast_days=2', {}, 12000).catch(() => null),
          smmFetchComTimeoutIntegral('https://api.open-meteo.com/v1/forecast?latitude=-22.9105&longitude=-43.1631&current=temperature_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,surface_pressure&hourly=visibility&wind_speed_unit=kn&timezone=America%2FSao_Paulo&forecast_days=1', {}, 12000).catch(() => null),
          smmFetchComTimeoutIntegral('https://api.open-meteo.com/v1/forecast?latitude=-22.8099&longitude=-43.2505&current=temperature_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,surface_pressure&hourly=visibility&wind_speed_unit=kn&timezone=America%2FSao_Paulo&forecast_days=1', {}, 12000).catch(() => null),
          consultarBoiasSiMCosta(24)
        ]);

        const nowHm = `${formatDateISO(new Date())}T${pad2(new Date().getHours())}:00`;
        let marHtml = '', alertTxt = '✅ Condições normais de maré e ondas na entrada da Baía de Guanabara.', alertCls = '';
        let waveNow = null, swellNow = null, periodNow = null, dirNow = null, tideNow = null, sstNow = null, maxWave24 = 0, maxTide24 = -99;
        let chartSvg = '', extremosTxt = '—';

        if (rMar && rMar.ok) {
          const mar = await rMar.json();
          const h = mar.hourly || {};
          const times = h.time || [];
          let idx0 = times.findIndex(t => t >= nowHm);
          if (idx0 < 0) idx0 = 0;
          const sliceT = times.slice(idx0, idx0 + 25);
          const sliceLvl = (h.sea_level_height_msl || []).slice(idx0, idx0 + 25);
          const sliceWav = (h.wave_height || []).slice(idx0, idx0 + 25);

          tideNow = sliceLvl[0];
          waveNow = sliceWav[0];
          swellNow = h.swell_wave_height?.[idx0];
          periodNow = h.wave_period?.[idx0];
          dirNow = h.wave_direction?.[idx0];
          sstNow = h.sea_surface_temperature?.[idx0];
          sliceWav.forEach(v => { if (Number(v) > maxWave24) maxWave24 = Number(v); });
          sliceLvl.forEach(v => { if (v != null && Number(v) > maxTide24) maxTide24 = Number(v); });

          const ext = extrairExtremosMare(sliceT, sliceLvl);
          extremosTxt = ext.length
            ? ext.slice(0, 2).map(e => `${e.tipo === 'PREAMAR' ? '▲' : '▼'} ${e.hm} (${e.val >= 0 ? '+' : ''}${e.val.toFixed(2)}m)`).join(' • ')
            : 'Sem inversão nas próx. 24h';
          chartSvg = renderizarGraficoMareSvg(sliceT, sliceLvl);

          if (maxWave24 >= 2.5 || (simRes.maxWaveM || 0) >= 2.5) {
            alertCls = 'is-danger';
            alertTxt = `🚨 ALERTA DE RESSACA / AGITAÇÃO MARÍTIMA: onda prevista até ${Math.max(maxWave24, simRes.maxWaveM || 0).toFixed(1)} m na entrada da Baía (verificar Aviso / CNPA)!`;
          } else if (maxTide24 >= 0.75 || maxWave24 >= 1.8) {
            alertCls = 'is-warn';
            alertTxt = `⚠️ Atenção Maré/Ondas: pico maré MSL ${maxTide24 > -50 ? (maxTide24 >= 0 ? '+' : '') + maxTide24.toFixed(2) + ' m' : '—'} • onda máx. 24h ${maxWave24.toFixed(1)} m.`;
          } else {
            alertTxt = `✅ Maré e ondas dentro do normal (onda máx. 24h: ${maxWave24.toFixed(1)} m • maré MSL máx.: ${maxTide24 > -50 ? (maxTide24 >= 0 ? '+' : '') + maxTide24.toFixed(2) + ' m' : '—'}).`;
          }
        } else {
          alertCls = 'is-warn';
          alertTxt = '⚠️ Sem conexão com Open-Meteo Marine no momento — utilize os atalhos oficiais abaixo (CHM / SiMCosta).';
        }

        const dirCard = deg => {
          if (deg == null || isNaN(deg)) return '';
          const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
          return dirs[Math.round(((Number(deg) % 360) / 45)) % 8];
        };

        document.getElementById('meteoTideBadge').textContent = maxWave24 >= 2.5 ? '🚨 Atenção Ressaca' : '📡 Online 24h';
        document.getElementById('meteoTideBadge').className = maxWave24 >= 2.5 ? 'badge badge-danger' : 'badge badge-success';
        const alEl = document.getElementById('meteoTideAlert');
        alEl.className = `meteo-alert-strip ${alertCls}`;
        alEl.textContent = alertTxt;
        document.getElementById('meteoMarineKpis').innerHTML = `
          <div class="meteo-kpi"><div class="mk-lbl">Nível Maré (MSL)</div><div class="mk-val">${tideNow != null ? (tideNow >= 0 ? '+' : '') + Number(tideNow).toFixed(2) + ' m' : '—'}</div><div class="mk-sub">Entrada Baía (Atual)</div></div>
          <div class="meteo-kpi"><div class="mk-lbl">Onda / Swell</div><div class="mk-val">${waveNow != null ? Number(waveNow).toFixed(1) + ' m' : '—'} ${dirCard(dirNow)}</div><div class="mk-sub">Swell ${swellNow != null ? Number(swellNow).toFixed(1) + 'm' : '—'} • ${periodNow != null ? Math.round(periodNow) + 's' : '—'}</div></div>
          <div class="meteo-kpi"><div class="mk-lbl">Próx. Extremos</div><div class="mk-val" style="font-size:0.78rem;line-height:1.25;">${extremosTxt}</div><div class="mk-sub">Curva 24h (MSL)</div></div>`;
        document.getElementById('meteoTideChartWrap').innerHTML = chartSvg;

        // Vento Exterior (Zona Boias RJ-3/RJ-4) + Pressão + SiMCosta
        let wNow = null, wDir = null, gMax24 = 0, pressNow = null;
        if (rAtm && rAtm.ok) {
          const atm = await rAtm.json();
          const h = atm.hourly || {};
          const times = h.time || [];
          let idx0 = times.findIndex(t => t >= nowHm);
          if (idx0 < 0) idx0 = 0;
          wNow = h.wind_speed_10m?.[idx0];
          wDir = h.wind_direction_10m?.[idx0];
          pressNow = h.surface_pressure?.[idx0];
          (h.wind_gusts_10m || []).slice(idx0, idx0 + 24).forEach(v => { if (Number(v) > gMax24) gMax24 = Number(v); });
        }
        const gFinal = Math.max(gMax24, simRes.maxGustKt || 0);
        document.getElementById('meteoBuoySummary').innerHTML = `
          <div class="meteo-kpi"><div class="mk-lbl">Vento Exterior</div><div class="mk-val">${wNow != null ? Math.round(wNow) + ' kt' : '—'} ${dirCard(wDir)}</div><div class="mk-sub">Zona RJ-3 / RJ-4</div></div>
          <div class="meteo-kpi"><div class="mk-lbl">Rajada Máx (24h)</div><div class="mk-val">${gFinal ? Math.round(gFinal) + ' kt' : '—'}</div><div class="mk-sub">${simRes.ok ? 'SiMCosta + Marine' : 'Exterior Baía'}</div></div>
          <div class="meteo-kpi"><div class="mk-lbl">TSM / Pressão</div><div class="mk-val" style="font-size:0.86rem;">${sstNow != null ? Number(sstNow).toFixed(1) + '°C' : '—'} / ${pressNow != null ? Math.round(pressNow) : '—'}</div><div class="mk-sub">hPa superfície</div></div>`;

        const simBadge = document.getElementById('meteoSimcostaBadge');
        const simMsg = document.getElementById('meteoSimcostaStatus');
        if (simRes.ok) {
          simBadge.textContent = '🛟 SiMCosta RJ (API Pública)';
          simBadge.className = 'badge badge-success';
          simMsg.innerHTML = `<strong style="color:var(--success);">✅ ${escapeHtml(simRes.resumo)}</strong>`;
        } else {
          simBadge.textContent = '🛟 Zona RJ-3/RJ-4 (Fallback)';
          simBadge.className = 'badge badge-info';
          simMsg.innerHTML = `API pública do SiMCosta consultada automaticamente (boias <b>6, 7, 10, 11</b>). Sem retorno na janela — exibindo ponto exterior <b>RJ-3/RJ-4 (-22.98, -43.13)</b>.`;
        }

        // Condições em tempo real SBRJ (Santos Dumont) e SBGL (Galeão) — CORS 100% aberto, sem erros de console!
        const wmoTxt = code => {
          const c = Number(code) || 0;
          if (c >= 95) return 'TSRA (Trovoada)';
          if (c >= 80) return 'SHRA (Pancadas)';
          if (c >= 61) return 'RA (Chuva)';
          if (c >= 51) return 'DZ (Chuvisco)';
          if (c >= 45) return 'FG/BR (Nevoeiro)';
          if (c >= 2) return 'SCT/BKN (Nublado)';
          return 'CAVOK / Limpo';
        };
        const formatarObsAeroporto = (sigla, nome, json) => {
          const cur = json?.current;
          if (!cur) return '';
          const hh = new Date().getHours();
          const visM = json?.hourly?.visibility?.[hh];
          const visStr = visM != null ? (visM >= 10000 ? '9999 (>10km)' : `${(visM / 1000).toFixed(1)}km`) : '—';
          const dir = String(Math.round(cur.wind_direction_10m || 0)).padStart(3, '0');
          const spd = pad2(Math.round(cur.wind_speed_10m || 0));
          const gst = cur.wind_gusts_10m > (cur.wind_speed_10m + 4) ? `G${pad2(Math.round(cur.wind_gusts_10m))}` : '';
          const qnh = Math.round(cur.surface_pressure || 1013);
          return `<div><strong style="color:var(--accent);">${sigla} (${nome}):</strong> ${dir}${spd}${gst}KT • Vis ${visStr} • ${wmoTxt(cur.weather_code)} • ${Math.round(cur.temperature_2m || 0)}°C • Q${qnh}</div>`;
        };
        const metarEl = document.getElementById('meteoMetarBox');
        const linesMetar = [];
        if (rSbrj && rSbrj.ok) linesMetar.push(formatarObsAeroporto('SBRJ', 'Santos Dumont', await rSbrj.json()));
        if (rSbgl && rSbgl.ok) linesMetar.push(formatarObsAeroporto('SBGL', 'Galeão', await rSbgl.json()));
        metarEl.innerHTML = linesMetar.filter(Boolean).length
          ? linesMetar.join('') + `<div style="margin-top:4px;font-size:0.68rem;color:var(--text-dim);">Para código METAR/SPECI oficial da Aeronáutica, clique em <b>✈️ REDEMET</b> abaixo.</div>`
          : 'Sem conexão agora — utilize o botão ✈️ REDEMET abaixo.';

        if (typeof atualizarMetarTafDefesaCivil === 'function') {
          await atualizarMetarTafDefesaCivil(false);
        }

        document.getElementById('meteoUpdatedSubtitle').textContent = `Baía de Guanabara / Entrada da Barra (Zona Boias RJ-3 & RJ-4) • Atualizado às ${formatTimeHM(new Date())}`;
        lastMeteoCache = { ts: Date.now() };
      } catch (e) {
        if (avisar) mostrarToast('⚠️ Não foi possível atualizar agora — verifique a conexão.');
      }
      if (btn) { btn.disabled = false; btn.textContent = '🔄 Atualizar Agora'; }
    }

    function baixarImagemAcervoCnpa(archId) {
      const rec = carregarAcervoCnpa().items.find(x => x.id === archId);
      const img = rec ? obterImagemAlertaCnpa(rec) : '';
      if (!img) { mostrarToast('⚠️ Imagem não disponível.'); return; }
      const a = document.createElement('a');
      a.href = img;
      a.download = `alerta_cnpa_${rec.num}_${rec.ano}.jpg`;
      document.body.appendChild(a); a.click(); a.remove();
    }

    function baixarTxtAcervoCnpa(archId) {
      const rec = carregarAcervoCnpa().items.find(x => x.id === archId);
      if (rec?.form) baixarArquivoAlertaCnpaTxt(rec.form);
    }

    function atualizarTituloEvento(id, v) { const e = state.events.find(x => x.id === id); if (e) { e.title = v; e.num = v; salvarEstado(); regenerarFolhaPassagemA4(false); } }
    function alternarEtapaEvento(eId, sId) {
      const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
      const e = state.events.find(x => x.id === eId), s = e?.steps.find(x => x.id === sId);
      if (!s) return;
      s.done = !s.done; s.at = s.done ? formatTimeHM(new Date()) : null;
      e.completedAt = e.steps.every(x => x.done) ? formatTimeHM(new Date()) : null;
      if (s.done) tocarSomConfirmacao();
      salvarEstado();
      renderizarFainasEventuais();
      atualizarContadoresTopo();
      if (typeof verificarTimerDocsPosChecklistV47 === 'function') verificarTimerDocsPosChecklistV47();
      if (typeof registrarMetricaCliqueChecklistSMM === 'function' && t0) {
        registrarMetricaCliqueChecklistSMM(performance.now() - t0);
      }
    }
    function removerEvento(id) {
      abrirConfirmacao('🗑️ Remover Ocorrência', 'Deseja remover este checklist de ocorrência do serviço atual?', () => {
        state.events = state.events.filter(x => x.id !== id);
        salvarEstado(); renderizarTudo();
      }, 'Remover', true);
    }

    function renderizarFainasEventuais() {
      const inp = document.getElementById('avisosEmitidosInput');
      const cleanAv = sanitizarAvisosEmitidos(state.avisosEmitidos || '');
      if (cleanAv !== (state.avisosEmitidos || '')) {
        state.avisosEmitidos = cleanAv;
        if (!cleanAv.trim() && /[a-zA-ZÀ-ÿ]/.test(String(state.txMeta?.avisos || '')) && String(state.txMeta?.avisos || '').toUpperCase() !== 'NIL.') {
          state.txMeta.avisos = 'NIL.';
        }
      }
      if (inp && document.activeElement !== inp) inp.value = cleanAv;
      if (typeof renderizarLotesAvisosTransmissoes === 'function') renderizarLotesAvisosTransmissoes();
      const el = document.getElementById('eventsList');
      document.getElementById('eventsCountBadge').textContent = `${state.events.length} hoje`;
      if (!state.events.length) {
        el.innerHTML = `<div class="empty-state" style="padding:7px;">Sem ocorrências registradas hoje. Use os botões acima quando houver emissão.</div>`;
        return;
      }
      el.innerHTML = state.events.map(ev => {
        const tpl = EVENT_TEMPLATES[ev.type] || EVENT_TEMPLATES.aviso;
        const ok = ev.steps.filter(s => s.done).length, done = ok === ev.steps.length;
        return `<div class="event-card-mini ${ev.type === 'alerta_cnpa' ? 'is-cnpa' : ''} ${done ? 'done' : ''}">
          <div style="display:flex;align-items:center;gap:5px;">
            <span class="badge ${done ? 'badge-success' : ev.type === 'alerta_cnpa' ? 'badge-purple' : 'badge-warn'}">${tpl.icon} ${ok}/${ev.steps.length}</span>
            <input class="event-title-input" value="${escapeHtml(ev.title)}" onchange="atualizarTituloEvento('${ev.id}',this.value)" />
            ${ev.type === 'alerta_cnpa' ? `<button class="btn btn-xs btn-info" onclick="abrirModalAcervoCnpa('${ev.cnpaArchId || ''}','planilha')" title="Abrir na Planilha Visual CNPA">📊 Planilha</button>` : ''}
            <span class="mono" style="font-size:0.70rem;color:var(--text-dim);">${ev.createdAtZ || ev.createdAt}</span>
            <button class="btn btn-xs btn-ghost" onclick="removerEvento('${ev.id}')">🗑️</button>
          </div>
          <div class="event-steps-grid">${ev.steps.map(s => `
            <button type="button" class="smm-chk-btn smm-mm-push-btn ${s.done ? 'is-checked is-row-done' : ''}" onclick="alternarEtapaEvento('${ev.id}','${s.id}')">
              <span class="smm-push-state">${s.done ? '✓' : '○'}</span>
              <span class="mm-lbl">${escapeHtml(s.label)}</span>
            </button>`).join('')}</div>
          ${tpl.hint ? `<div class="event-hint">💡 ${escapeHtml(tpl.hint)}</div>` : ''}
        </div>`;
      }).join('');
    }

    /* -------------------------------------------------------------------------
       9. BPMEs EM VIGOR (COMPACTA, SEM FIXAS AUTOMÁTICAS — MANTÉM EACF + ESPECIAIS)
       ------------------------------------------------------------------------- */
    function parseDataHoraBpmeZ(str) {
      if (!str) return null;
      const s = String(str).trim().toUpperCase();
      const mapM = { JAN:0, FEV:1, FEB:1, MAR:2, ABR:3, APR:3, MAI:4, MAY:4, JUN:5, JUL:6, AGO:7, AUG:7, SET:8, SEP:8, OUT:9, OCT:9, NOV:10, DEZ:11, DEC:11 };
      let m = s.match(/(\d{2})(\d{2})(\d{2})\s*Z\s*[\/\-\s]\s*([A-Z]{3})\s*[\/\-\s]\s*(\d{2,4})/);
      if (m && mapM[m[4]] !== undefined) {
        let y = parseInt(m[5], 10); if (y < 100) y += 2000;
        return new Date(Date.UTC(y, mapM[m[4]], parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)));
      }
      m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2})(Z)?)?/);
      if (m) {
        let y = parseInt(m[3], 10); if (y < 100) y += 2000;
        const mo = parseInt(m[2], 10) - 1, d = parseInt(m[1], 10);
        const hh = m[4] ? parseInt(m[4], 10) : 0, mm = m[5] ? parseInt(m[5], 10) : 0;
        return m[6] ? new Date(Date.UTC(y, mo, d, hh, mm)) : new Date(y, mo, d, hh, mm);
      }
      m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2}))?/);
      if (m) {
        return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10), parseInt(m[4] || '0', 10), parseInt(m[5] || '0', 10));
      }
      return null;
    }

    function formatarContagemRegressivaBpme(dt) {
      if (!dt) return 'Data indefinida';
      const diffMs = dt.getTime() - Date.now();
      if (diffMs <= 0) return 'AGORA (ativando...)';
      const totalMin = Math.ceil(diffMs / 60000);
      const d = Math.floor(totalMin / 1440);
      const h = Math.floor((totalMin % 1440) / 60);
      const m = totalMin % 60;
      if (d > 0) return `em ${d}d ${String(h).padStart(2, '0')}h`;
      if (h > 0) return `em ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
      return `em ${m}m`;
    }

    function obterInicioEnvioBpmeDate(inicioStr) {
      if (!inicioStr) return null;
      if (typeof parsearDataHoraUtcBpme === 'function') {
        const dtUtc = parsearDataHoraUtcBpme(inicioStr);
        if (dtUtc) {
          const dayMs = Date.UTC(dtUtc.getUTCFullYear(), dtUtc.getUTCMonth(), dtUtc.getUTCDate());
          return new Date(dayMs - 2 * 86400000);
        }
      }
      const dt = parseDataHoraBpmeZ(inicioStr);
      if (!dt) return null;
      const dayMs = Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate());
      return new Date(dayMs - 2 * 86400000);
    }

    function obterCategoriaRealBpmeSMM(b) {
      if (!b) return 'ESPECIAL';
      return b.cat === 'AGUARDANDO' ? (b.targetCat || 'ESPECIAL') : (b.cat || 'ESPECIAL');
    }

    function obterDataRefUtcMsBpmeSMM(refIso = '') {
      const iso = String(refIso || '').trim().slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
        const [y, m, d] = iso.split('-').map(Number);
        if (y && m && d) return Date.UTC(y, m - 1, d);
      }
      const now = new Date();
      return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    }

    function bpmeEstaAguardandoInicioSMM(b, refIso = '') {
      if (!b) return false;
      const envioDt = obterInicioEnvioBpmeDate(b.inicio);
      if (envioDt) return obterDataRefUtcMsBpmeSMM(refIso) < envioDt.getTime();
      return b.cat === 'AGUARDANDO';
    }

    if (typeof window !== 'undefined') {
      window.obterCategoriaRealBpmeSMM = obterCategoriaRealBpmeSMM;
      window.bpmeEstaAguardandoInicioSMM = bpmeEstaAguardandoInicioSMM;
    }

    function promoverBpmeParaVigor(id, automatico = false) {
      const b = state.bpmes.find(x => x.id === id);
      if (!b) return;
      if (b.cat !== 'AGUARDANDO' && !b.pendingAutoStart) return;
      b.cat = obterCategoriaRealBpmeSMM(b);
      b.pendingAutoStart = false;
      b.inControl = true;
      b.promotedAt = new Date().toISOString();
      registrarLog(`BPME ${b.sol} ${automatico ? 'ENTROU EM VIGOR AUTOMATICAMENTE (início envio 48h antes de ' + (b.inicio || '-') + ')' : 'ativada manualmente'} (categoria: ${b.cat}).`);
      tocarSomConfirmacao();
      salvarEstado();
      renderizarTudo();
      mostrarToast(`🚢 BPME "${b.sol}" ENTROU EM VIGOR (${b.cat})!`);
    }

    function verificarBpmeAguardando() {
      let migrated = false;
      (state.bpmes || []).forEach(b => {
        if (!b || b.cat !== 'AGUARDANDO') return;
        const envioDt = obterInicioEnvioBpmeDate(b.inicio);
        if (!envioDt) return;
        b.cat = obterCategoriaRealBpmeSMM(b);
        b.targetCat = b.cat;
        if (b.inControl === undefined) b.inControl = true;
        if (bpmeEstaAguardandoInicioSMM(b)) {
          b.pendingAutoStart = true;
        } else {
          b.pendingAutoStart = true; // será promovida imediatamente abaixo com log e toast
        }
        migrated = true;
      });
      const prontas = (state.bpmes || []).filter(b => {
        if (!b) return false;
        if (b.cat !== 'AGUARDANDO' && !b.pendingAutoStart) return false;
        const envioDt = obterInicioEnvioBpmeDate(b.inicio);
        return Boolean(envioDt && !bpmeEstaAguardandoInicioSMM(b));
      });
      if (prontas.length) {
        prontas.forEach(b => promoverBpmeParaVigor(b.id, true));
      } else if (migrated) {
        salvarEstado();
      }
    }

    function obterDiasSemanaBpmeSMM(b) {
      if (!b || typeof b !== 'object') return null;
      if (Array.isArray(b.daysOfWeek) && b.daysOfWeek.length) {
        const clean = Array.from(new Set(b.daysOfWeek.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))).sort((a, x) => a - x);
        if (clean.length > 0 && clean.length < 7) return clean;
        if (clean.length >= 7) return null;
      }
      if (b.allDaysExplicit === true || b.daysOfWeek === null) return null;
      if (/\bCPFBRA\b/i.test(String(b.sol || b.name || ''))) return [4];
      return null;
    }

    function obterDiaSemanaReferenciaBpmeSMM(dateIsoOverride = '') {
      const iso = String(dateIsoOverride || state?.serviceDate || state?.txDate || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
        const [y, m, d] = iso.split('-').map(Number);
        const dt = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
        if (!isNaN(dt.getTime())) return dt.getDay();
      }
      return new Date().getDay();
    }

    function bpmeAtivaNoDiaSMM(b, dateIsoOverride = '') {
      if (!b || bpmeEstaAguardandoInicioSMM(b, dateIsoOverride)) return false;
      const dias = obterDiasSemanaBpmeSMM(b);
      if (!dias || !dias.length || dias.length >= 7) return true;
      return dias.includes(obterDiaSemanaReferenciaBpmeSMM(dateIsoOverride));
    }

    function formatarBadgeDiasBpmeSMM(b) {
      const dias = obterDiasSemanaBpmeSMM(b);
      if (!dias || !dias.length || dias.length >= 7) return '';
      if (dias.length === 1 && dias[0] === 4) return 'Quintas';
      const nomes = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      return dias.map(d => nomes[d] || '').filter(Boolean).join('/');
    }

    function definirFiltroBpme(f, btn) { currentBpmeFilter = f; btn.parentElement.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active'); renderizarBpmeChecklist(); }
    function selecionarAddPortalBpme(val) {
      const v = (val === 'NÃO' || val === '-') ? val : 'SIM';
      const inp = document.getElementById('bpmeAddPortal');
      if (inp) inp.value = v;
      document.querySelectorAll('#bpmePortalSeg .bpme-portal-opt').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.val === v);
      });
    }
    function aplicarMascaraBarrasDataSMM(el) {
      if (!el) return;
      const raw = String(el.value || '');
      const prevLen = Number(el.dataset.prevLen || 0);
      el.dataset.prevLen = String(raw.length);
      if (raw.length < prevLen) return; // Permite apagar naturalmente sem travar cursor
      const trim = raw.trim();
      if (!trim) return;

      // 1) Data numérica pura (DD/MM/AAAA) — ex.: 25122026 -> 25/12/2026
      if (/^[\d\/]+$/.test(trim)) {
        const dig = trim.replace(/\D/g, '').slice(0, 8);
        let out = dig;
        if (dig.length >= 5) out = `${dig.slice(0, 2)}/${dig.slice(2, 4)}/${dig.slice(4)}`;
        else if (dig.length >= 3) out = `${dig.slice(0, 2)}/${dig.slice(2)}`;
        if (out !== raw) el.value = out;
        el.dataset.prevLen = String(el.value.length);
        return;
      }

      // 2) Formato naval Z — ex.: 041200ZJAN2027 -> 041200Z/JAN/2027
      const upper = trim.toUpperCase();
      const mNavFull = upper.match(/^(\d{6}Z)[\/\-\s]*([A-Z]{3})[\/\-\s]*(\d{1,4})$/);
      if (mNavFull) {
        const fmt = `${mNavFull[1]}/${mNavFull[2]}/${mNavFull[3]}`;
        if (fmt !== raw) el.value = fmt;
        el.dataset.prevLen = String(el.value.length);
        return;
      }
      const mNavPart = upper.match(/^(\d{6}Z)[\/\-\s]*([A-Z]{1,3})$/);
      if (mNavPart) {
        const fmt = `${mNavPart[1]}/${mNavPart[2]}`;
        if (fmt !== raw) el.value = fmt;
        el.dataset.prevLen = String(el.value.length);
      }
    }

    function aplicarMascaraBarrasAvisoSMM(el) {
      if (!el) return;
      const raw = String(el.value || '');
      const prevLen = Number(el.dataset.prevLen || 0);
      el.dataset.prevLen = String(raw.length);
      if (raw.length < prevLen) return;
      if (/nil/i.test(raw) || /[–\-]/.test(raw)) return;
      // Ex.: 8652026 -> 865/2026 (não interfere em listas como "865, 866")
      const fmt = raw.replace(/(^|[,\s;])(\d{1,4})(202\d|203\d)(?=$|[,\s;])/g, '$1$2/$3');
      if (fmt !== raw) {
        el.value = fmt;
        el.dataset.prevLen = String(el.value.length);
      }
    }

    function extrairDataInicioBpmeParaComparacao(str) {
      const s = String(str || '').trim();
      if (!s) return null;
      const zDt = parseDataHoraBpmeZ(s);
      if (zDt && !isNaN(zDt.getTime())) return zDt;
      const mBr = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
      if (mBr) {
        let y = parseInt(mBr[3], 10); if (y < 100) y += 2000;
        const d = new Date(y, parseInt(mBr[2], 10) - 1, parseInt(mBr[1], 10), 0, 0, 0, 0);
        return isNaN(d.getTime()) ? null : d;
      }
      return null;
    }

    function sincronizarChipsProdutosBpmeSMM() {
      const obsVal = String(document.getElementById('bpmeObs')?.value || '');
      const obsNorm = typeof normTxtSemAcento === 'function'
        ? normTxtSemAcento(obsVal)
        : obsVal.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
      document.querySelectorAll('#bpmeProdChips .bpme-prod-chip').forEach(btn => {
        const prod = String(btn.dataset.prod || '');
        const prodNorm = typeof normTxtSemAcento === 'function'
          ? normTxtSemAcento(prod)
          : prod.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
        btn.classList.toggle('active', Boolean(prodNorm && obsNorm.includes(prodNorm)));
      });
    }

    function alternarProdutoBpmeSMM(produto) {
      const inp = document.getElementById('bpmeObs');
      if (!inp || !produto) return;
      const prod = String(produto).trim().toUpperCase();
      const parts = String(inp.value || '')
        .split(/\s*(?:\+|,|;)\s*/g)
        .map(s => s.trim())
        .filter(Boolean);
      const prodNorm = typeof normTxtSemAcento === 'function'
        ? normTxtSemAcento(prod)
        : prod.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
      const idx = parts.findIndex(p => {
        const pn = typeof normTxtSemAcento === 'function'
          ? normTxtSemAcento(p)
          : p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
        return pn === prodNorm;
      });
      if (idx >= 0) parts.splice(idx, 1);
      else parts.push(prod);
      inp.value = parts.join(' + ');
      sincronizarChipsProdutosBpmeSMM();
    }

    function verificarDataFuturaBpmeModal() {
      const iniEl = document.getElementById('bpmeInicio');
      const hintEl = document.getElementById('bpmeFutureHint');
      if (!iniEl) return false;
      const raw = String(iniEl.value || '').trim();
      const envioDt = obterInicioEnvioBpmeDate(raw);
      const isFuture = Boolean(envioDt && obterDataRefUtcMsBpmeSMM() < envioDt.getTime());
      if (isFuture && envioDt) {
        const entraStr = `${String(envioDt.getUTCDate()).padStart(2, '0')}/${String(envioDt.getUTCMonth() + 1).padStart(2, '0')}/${envioDt.getUTCFullYear()}`;
        if (hintEl) {
          hintEl.style.display = 'block';
          hintEl.textContent = `📅 Entrada automática em ${entraStr} (48h antes de ${raw}) — ficará oculta de "Em Vigor" até chegar o dia e editável em "Todas".`;
        }
      } else if (hintEl) {
        hintEl.style.display = 'none';
        hintEl.textContent = '';
      }
      return isFuture;
    }

    function tratarDigitacaoInicioBpmeSMM(el) {
      aplicarMascaraBarrasDataSMM(el);
      verificarDataFuturaBpmeModal();
    }

    function abrirModalBpme(id, defaultCat = null) {
      const b = id ? state.bpmes.find(x => x.id === id) : null;
      const catInicial = b ? obterCategoriaRealBpmeSMM(b) : ((defaultCat && defaultCat !== 'AGUARDANDO') ? defaultCat : 'ESPECIAL');
      const apInicial = b ? (b.addPortal || (catInicial === 'FIXA' ? '-' : 'SIM')) : (catInicial === 'FIXA' ? '-' : 'SIM');
      document.getElementById('bpmeModalTitle').textContent = b ? `✏️ Editar BPME — ${b.sol}` : '➕ Nova BPME / Previsão Especial';
      document.getElementById('bpmeEditId').value = b ? b.id : '';
      document.getElementById('bpmeSol').value = b ? b.sol : '';
      const catEl = document.getElementById('bpmeCat');
      catEl.value = catInicial;
      delete catEl.dataset.autoScheduled;
      delete catEl.dataset.prevNonAg;
      document.getElementById('bpmeSigilo').value = b ? b.sigilo : 'OST';
      document.getElementById('bpmeCanal').value = b ? b.canal : 'RECIM/EMAIL';
      const iniEl = document.getElementById('bpmeInicio');
      iniEl.value = b ? b.inicio : formatDateBR(formatDateISO(new Date()));
      iniEl.dataset.prevLen = String(iniEl.value.length);
      const terEl = document.getElementById('bpmeTermino');
      terEl.value = b ? b.termino : 'ASD';
      terEl.dataset.prevLen = String(terEl.value.length);
      document.getElementById('bpmeObs').value = b ? b.obs : '';
      document.getElementById('bpmeInControl').checked = b ? !!b.inControl : true;
      const diasCfg = obterDiasSemanaBpmeSMM(b);
      document.querySelectorAll('input[name="bpmeWday"]').forEach(chk => {
        const d = Number(chk.value);
        chk.checked = !diasCfg || diasCfg.includes(d);
      });
      selecionarAddPortalBpme(apInicial);
      ajustarControlePorCategoria();
      sincronizarChipsProdutosBpmeSMM();
      verificarDataFuturaBpmeModal();
      document.getElementById('bpmeBackdrop').classList.add('open');
    }
    function ajustarControlePorCategoria() {
      const cat = document.getElementById('bpmeCat').value;
      if (!document.getElementById('bpmeEditId').value) {
        if (cat === 'FIXA') {
          selecionarAddPortalBpme('-');
        } else if ((document.getElementById('bpmeAddPortal')?.value || '-') === '-') {
          selecionarAddPortalBpme('SIM');
        }
      }
    }
    function salvarBpmeModal() {
      const id = document.getElementById('bpmeEditId').value, sol = document.getElementById('bpmeSol').value.trim().toUpperCase();
      if (!sol) { mostrarToast('⚠️ Informe o nome da PME / Navio.'); return; }
      const catRaw = document.getElementById('bpmeCat').value;
      const cat = catRaw === 'AGUARDANDO' ? 'ESPECIAL' : (catRaw || 'ESPECIAL');
      const addPortal = document.getElementById('bpmeAddPortal')?.value || (cat === 'FIXA' ? '-' : 'SIM');
      const wdayChecks = Array.from(document.querySelectorAll('input[name="bpmeWday"]'));
      const selDias = wdayChecks.filter(c => c.checked).map(c => Number(c.value)).filter(n => Number.isInteger(n) && n >= 0 && n <= 6).sort((a, b) => a - b);
      const hasCustomWdays = wdayChecks.length === 7 && selDias.length > 0 && selDias.length < 7;
      const inicio = document.getElementById('bpmeInicio').value.trim();
      const aguardando = bpmeEstaAguardandoInicioSMM({ cat, inicio });
      const dados = {
        sol, cat,
        targetCat: cat,
        sigilo: document.getElementById('bpmeSigilo').value,
        canal: document.getElementById('bpmeCanal').value, inicio,
        termino: document.getElementById('bpmeTermino').value.trim() || 'ASD', obs: document.getElementById('bpmeObs').value.trim(),
        addPortal,
        inControl: document.getElementById('bpmeInControl').checked,
        pendingAutoStart: aguardando,
        daysOfWeek: hasCustomWdays ? selDias : null,
        allDaysExplicit: !hasCustomWdays
      };
      if (id) { const i = state.bpmes.findIndex(x => x.id === id); if (i >= 0) state.bpmes[i] = { ...state.bpmes[i], ...dados }; }
      else state.bpmes.push({ id: 'b_' + Date.now(), ...dados, emailTimeZ: '', recimTimeZ: '', secomDateTime: '' });
      const envioDt = aguardando ? obterInicioEnvioBpmeDate(inicio) : null;
      const entraStr = envioDt
        ? `${String(envioDt.getUTCDate()).padStart(2, '0')}/${String(envioDt.getUTCMonth() + 1).padStart(2, '0')}/${envioDt.getUTCFullYear()}`
        : inicio;
      registrarLog(`BPME salva: ${sol} (${cat}) • Portal BPME: ${addPortal}${aguardando ? ` • Entrada automática em ${entraStr}` : ''}`);
      salvarEstado(); fecharModal('bpmeBackdrop');
      verificarBpmeAguardando();
      renderizarTudo();
      mostrarToast(aguardando
        ? `📅 BPME "${sol}" lançada! Entrará em vigor automaticamente em ${entraStr} (48h antes de ${inicio}).`
        : `🚢 BPME "${sol}" salva em Em Vigor!`);
    }
    function excluirBpme(id) {
      const b = state.bpmes.find(x => x.id === id);
      if (!b) return;
      abrirConfirmacao('🗑️ Excluir BPME', `Deseja excluir a BPME "${b.sol}" da lista em vigor?`, () => {
        state.bpmes = state.bpmes.filter(x => x.id !== id);
        salvarEstado(); renderizarTudo();
      }, 'Excluir', true);
    }
    function alternarPortalBpme(id) {
      const b = state.bpmes.find(x => x.id === id);
      if (!b) return;
      const atual = b.addPortal || (b.cat === 'FIXA' ? '-' : 'SIM');
      b.addPortal = atual === 'SIM' ? 'NÃO' : 'SIM';
      registrarLog(`BPME ${b.sol}: Portal BPME alterado para ${b.addPortal}`);
      tocarSomConfirmacao();
      salvarEstado();
      renderizarTudo();
      mostrarToast(b.addPortal === 'SIM'
        ? `🌐 BPME "${b.sol}" incluída no Portal BPME (SIM).`
        : `⚠️ BPME "${b.sol}" marcada como NÃO incluída no Portal BPME.`);
    }
    function registrarEnvioBpme(id, campo) {
      const b = state.bpmes.find(x => x.id === id); if (!b) return;
      const z = formatTimeZulu(new Date()); b[campo] = z;
      registrarLog(`BPME ${b.sol}: ${campo === 'emailTimeZ' ? 'E-mail' : 'RECIM'} às ${z}`);
      tocarSomConfirmacao(); salvarEstado(); renderizarTudo();
    }
    function limparEnvioBpme(id, campo) { const b = state.bpmes.find(x => x.id === id); if (b) { b[campo] = ''; salvarEstado(); renderizarTudo(); } }
    const MESES_SIGLAS_PT = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
    function placeholderReciboSecom() {
      const d = new Date();
      return `O${String(d.getUTCDate()).padStart(2,'0')}${String(d.getUTCHours()).padStart(2,'0')}${String(d.getUTCMinutes()).padStart(2,'0')}Z/${MESES_SIGLAS_PT[d.getUTCMonth()]}/${d.getUTCFullYear()}`;
    }
    function sanitizarReciboSecom(raw) {
      const upper = String(raw || '').toUpperCase().replace(/\s+/g, '');
      if (!upper) return '';
      // Prefixo válido: O (Oscar), I (Índia), P (Papa) ou R (Romeu).
      // Se começar com dígito, auto-prefixa 'O' sem apagar os números digitados.
      let first = '';
      let tailRaw = '';
      if ('OIPR'.includes(upper[0])) {
        first = upper[0];
        tailRaw = upper.slice(1);
      } else if (/[0-9]/.test(upper[0])) {
        first = 'O';
        tailRaw = upper;
      } else {
        const mNum = upper.match(/[0-9]/);
        if (!mNum) return '';
        first = 'O';
        tailRaw = upper.slice(mNum.index);
      }
      const rest = tailRaw.replace(/[^0-9A-Z]/g, '');
      let digits = '', after = '';
      for (const ch of rest) {
        if (!after && digits.length < 6 && /[0-9]/.test(ch)) digits += ch;
        else after += ch;
      }
      let out = first + digits;
      if (digits.length === 6 && after) {
        // Digitação contínua sem precisar digitar Z nem /: o201625dez2026 -> O201625Z/DEZ/2026
        const hadZ = after.startsWith('Z');
        const body = hadZ ? after.slice(1) : after;
        const mes = body.replace(/[^A-Z]/g, '').slice(0, 3);
        const ano = body.replace(/[^0-9]/g, '').slice(0, 4);
        if (hadZ || mes || ano) out += 'Z';
        if (mes) out += '/' + mes;
        if (mes.length === 3 && ano) out += '/' + ano;
      }
      return out;
    }
    function validarReciboSecomCompleto(val) {
      if (!val) return true;
      return /^[OIPR]\d{6}Z\/(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)\/\d{4}$/.test(val);
    }
    function atualizarCampoBpme(id, campo, val, inputEl = null) {
      const b = state.bpmes.find(x => x.id === id); if (!b) return;
      if (campo === 'secomDateTime') {
        const clean = sanitizarReciboSecom(val);
        if (val && !clean && !/[0-9OIPR]/i.test(String(val).trim()[0] || '')) {
          mostrarToast('⚠️ Use prefixo O (Oscar), I (Índia), P (Papa) ou R (Romeu) + DDHHMMZ/MMM/AAAA.');
        }
        val = clean;
        if (inputEl && inputEl.value !== clean) inputEl.value = clean;
        if (inputEl) {
          const ok = validarReciboSecomCompleto(clean);
          inputEl.style.borderColor = !clean ? '' : ok ? 'var(--success)' : 'var(--warn)';
        }
      }
      b[campo] = val; salvarEstado(); atualizarContadoresTopo();

      // Sincroniza outros inputs da mesma BPME abertos em Checklist / Transmissões sem interferir no input ativo
      if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
        document.querySelectorAll(`[data-bpme-id][data-bpme-field="${campo}"]`).forEach(el => {
          if (el !== inputEl && el.getAttribute('data-bpme-id') === String(id) && el.value !== val) {
            el.value = val || '';
            if (campo === 'secomDateTime') {
              el.classList.toggle('waiting-secom', Boolean(b.recimTimeZ && !String(val || '').trim()));
            }
          }
        });
      }

      const ativas = state.bpmes.filter(x => bpmeAtivaNoDiaSMM(x));
      const secomPendChk = ativas.filter(x => canalUsaRecim(x.canal) && x.recimTimeZ && !String(x.secomDateTime || '').trim()).length;
      const sb = document.getElementById('bpmeSecomBadge');
      if (sb) {
        sb.textContent = `${secomPendChk} SECOM`;
        sb.className = secomPendChk > 0 ? 'badge badge-warn' : 'badge badge-muted';
      }
      const listaTx = state.bpmes.filter(x => x.inControl && bpmeAtivaNoDiaSMM(x, state.txDate));
      const prontosTx = listaTx.filter(bpmeEstaConcluida).length;
      const secomPendTx = listaTx.filter(x => canalUsaRecim(x.canal) && x.recimTimeZ && !String(x.secomDateTime || '').trim()).length;
      const txKpi = document.getElementById('txKpiPill');
      if (txKpi) txKpi.textContent = `${prontosTx}/${listaTx.length}`;
      const txSec = document.getElementById('txSecomPill');
      if (txSec) txSec.textContent = `${secomPendTx} SECOM`;

      if (document.getElementById('psA4Editor')) regenerarFolhaPassagemA4(false);
      const fsHost = document.getElementById('smmChecklistFullscreenHost');
      if (fsHost?.classList?.contains('active') && !fsHost.contains(inputEl) && typeof renderizarFullscreenChecklistV45 === 'function') {
        renderizarFullscreenChecklistV45();
      }
    }
    function validarBlurReciboSecom(inputEl) {
      const v = (inputEl?.value || '').trim();
      if (v && !validarReciboSecomCompleto(v)) {
        inputEl.style.borderColor = 'var(--danger)';
        mostrarToast(`⚠️ Formato esperado: [O/I/P/R]DDHHMMZ/MMM/AAAA (ex.: ${placeholderReciboSecom()})`);
      } else if (v) {
        inputEl.style.borderColor = 'var(--success)';
      } else {
        inputEl.style.borderColor = '';
      }
    }

    function obterTerminoUtcMsBpmeSMM(termino, refNow) {
      if (!termino) return null;
      const txt = String(termino).trim().toUpperCase();
      if (!txt || txt === 'ASD' || txt === 'FIXA' || txt === '-') return null;
      if (typeof parsearDataHoraUtcBpme === 'function') {
        const dtUtc = parsearDataHoraUtcBpme(txt);
        if (dtUtc) return Date.UTC(dtUtc.getUTCFullYear(), dtUtc.getUTCMonth(), dtUtc.getUTCDate());
      }
      const dtLoc = parseDataHoraBpmeZ(txt);
      if (dtLoc) return Date.UTC(dtLoc.getFullYear(), dtLoc.getMonth(), dtLoc.getDate());
      const now = refNow instanceof Date ? refNow : new Date();
      const m = txt.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
      if (!m) return null;
      let y = m[3] ? parseInt(m[3], 10) : now.getUTCFullYear();
      if (y < 100) y += 2000;
      return Date.UTC(y, parseInt(m[2], 10) - 1, parseInt(m[1], 10));
    }

    function obterBpmesVencidasUltimos3DiasSMM(refNow = new Date()) {
      const now = refNow instanceof Date ? refNow : new Date();
      const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      const dedup = new Map();
      const normKey = (sol, term) => `${String(sol || '').trim().toUpperCase()}|${String(term || '').trim().toUpperCase()}`;

      const tentarAdicionar = (raw, opts = {}) => {
        if (!raw) return;
        const sol = String(raw.sol || raw.solicitante || raw.navio || '').trim();
        const termino = String(raw.termino || '').trim();
        const cat = String(raw.cat || raw.targetCat || '').trim().toUpperCase();
        if (!sol || cat === 'FIXA' || !termino || /^(ASD|FIXA|-)$/i.test(termino)) return;
        const endUtc = obterTerminoUtcMsBpmeSMM(termino, now);
        if (endUtc === null) return;
        const diffDays = Math.round((todayUtc - endUtc) / 86400000);
        if (diffDays < 0 || diffDays > 3) return;
        const k = normKey(sol, termino);
        const existing = dedup.get(k);
        const candidato = {
          id: raw.id || ('exp_' + k),
          _expKey: k,
          sol,
          cat: raw.cat || raw.targetCat || 'ESPECIAL',
          canal: raw.canal || 'E-MAIL',
          inicio: raw.inicio || '',
          termino,
          obs: raw.obs || raw.produto || raw.observacoes || '',
          sigilo: raw.sigilo || 'OST',
          addPortal: raw.addPortal || 'SIM',
          inControl: raw.inControl !== false,
          emailTimeZ: raw.emailTimeZ || '',
          recimTimeZ: raw.recimTimeZ || '',
          secomDateTime: raw.secomDateTime || '',
          bpmeV56Key: raw.bpmeV56Key || '',
          daysExpired: diffDays,
          inActiveList: Boolean(opts.inActiveList || existing?.inActiveList)
        };
        if (!existing || opts.priority > (existing._prio || 0)) {
          candidato._prio = opts.priority || 1;
          dedup.set(k, candidato);
        }
      };

      (state.bpmes || []).forEach(b => tentarAdicionar(b, { inActiveList: true, priority: 3 }));
      (state.bpmesExpiredLog || []).forEach(b => tentarAdicionar(b, { inActiveList: false, priority: 2 }));
      (state.bpmeAcervoV56?.items || []).forEach(it => {
        if (String(it?.status || '').toUpperCase() === 'ENCERRADA') {
          tentarAdicionar({
            id: 'acervo_' + (it.id || it.solicitante || ''),
            sol: it.solicitante || it.navio || '',
            cat: 'ESPECIAL',
            canal: it.canal || 'E-MAIL',
            inicio: it.inicio || '',
            termino: it.termino || '',
            obs: it.produto || it.observacoes || '',
            sigilo: it.sigilo || 'OST',
            addPortal: it.addPortal || 'SIM',
            bpmeV56Key: typeof chaveCanonicaBpmeV56 === 'function' ? chaveCanonicaBpmeV56(it) : ''
          }, { inActiveList: false, priority: 1 });
        }
      });

      return Array.from(dedup.values()).sort((a, b) => (a.daysExpired - b.daysExpired) || a.sol.localeCompare(b.sol));
    }

    function reativarBpmeVencidaSMM(expKey) {
      const listaExp = obterBpmesVencidasUltimos3DiasSMM();
      const item = listaExp.find(x => x._expKey === expKey || x.id === expKey);
      if (!item) { mostrarToast('⚠️ BPME vencida não encontrada.'); return false; }
      if (!Array.isArray(state.bpmes)) state.bpmes = [];
      let existente = state.bpmes.find(b => b.id === item.id || (`${String(b.sol || '').trim().toUpperCase()}|${String(b.termino || '').trim().toUpperCase()}` === item._expKey));
      if (!existente) {
        const novoId = 'bp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        existente = {
          id: novoId,
          sol: item.sol,
          cat: item.cat === 'SAR' ? 'SAR' : 'ESPECIAL',
          sigilo: item.sigilo || 'OST',
          canal: item.canal || 'E-MAIL',
          inicio: item.inicio || '',
          termino: item.termino || '',
          obs: item.obs || '',
          addPortal: item.addPortal || 'SIM',
          inControl: true,
          emailTimeZ: '',
          recimTimeZ: '',
          secomDateTime: ''
        };
        state.bpmes.push(existente);
      }
      state.bpmesExpiredLog = (state.bpmesExpiredLog || []).filter(x => `${String(x.sol || '').trim().toUpperCase()}|${String(x.termino || '').trim().toUpperCase()}` !== item._expKey);
      salvarEstado();
      renderizarTudo();
      if (typeof abrirModalBpme === 'function') abrirModalBpme(existente.id);
      mostrarToast(`🔄 BPME "${existente.sol}" reativada para atualização da validade!`);
      return existente.id;
    }

    function renderizarBpmeChecklist() {
      if (typeof reavaliarPrazosBpmeV56 === 'function') reavaliarPrazosBpmeV56();
      const tbody = document.getElementById('bpmeChecklistBody');
      const q = (document.getElementById('bpmeSearchInput').value || '').trim().toLowerCase();
      const ativas = state.bpmes.filter(b => bpmeAtivaNoDiaSMM(b));
      const feitas = ativas.filter(bpmeEstaConcluida).length;
      const secom = ativas.filter(b => canalUsaRecim(b.canal) && b.recimTimeZ && !b.secomDateTime.trim()).length;
      const venc = ativas.filter(b => avaliarValidadeBpme(b.termino) === 'expired');
      const venc3d = obterBpmesVencidasUltimos3DiasSMM();

      document.getElementById('bpmeCountBadge').textContent = `${feitas}/${ativas.length}`;
      const sb = document.getElementById('bpmeSecomBadge');
      sb.textContent = `${secom} SECOM`;
      sb.className = secom > 0 ? 'badge badge-warn' : 'badge badge-muted';
      const eb3 = document.getElementById('bpmeExpired3dBadge');
      if (eb3) {
        eb3.textContent = String(venc3d.length);
        eb3.style.display = venc3d.length > 0 ? 'inline-flex' : 'none';
        eb3.className = venc3d.length > 0 ? 'badge badge-danger' : 'badge badge-muted';
      }

      const ab = document.getElementById('bpmeAlertExpired');
      if (venc.length) { ab.classList.add('visible'); ab.innerHTML = `⚠️ <strong>${venc.length} vencida(s):</strong> ${venc.map(v => escapeHtml(v.sol)).join(', ')}`; }
      else ab.classList.remove('visible');

      if (currentBpmeFilter === 'aguardando') currentBpmeFilter = 'vigor';

      if (currentBpmeFilter === 'vencidas3d') {
        const filtradasExp = venc3d.filter(b => !q || `${b.sol} ${b.canal} ${b.obs} ${b.termino} ${b.secomDateTime}`.toLowerCase().includes(q));
        if (!filtradasExp.length) {
          tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">Nenhuma BPME vencida nos últimos 3 dias.</div></td></tr>`;
          return;
        }
        tbody.innerHTML = filtradasExp.map(b => {
          const expLbl = b.daysExpired === 0 ? 'Venceu hoje' : `Venceu há ${b.daysExpired}d`;
          const keyJs = escJsAttrSMM(b._expKey || b.id);
          const idJs = escJsAttrSMM(b.id);
          return `<tr class="row-expired" title="${escapeHtml(b.obs || '')}">
            <td><span class="bpme-name">${escapeHtml(b.sol)}</span> <span class="badge badge-danger">${escapeHtml(expLbl)}</span></td>
            <td class="bpme-canal" title="${escapeHtml(b.canal)}">${escapeHtml(b.canal)}</td>
            <td class="mono" style="font-weight:700;">${escapeHtml(b.termino)}</td>
            <td style="text-align:center;">${b.emailTimeZ ? `<span class="sent-chip">✓ ${escapeHtml(b.emailTimeZ)}</span>` : '—'}</td>
            <td style="text-align:center;">${b.recimTimeZ ? `<span class="sent-chip">✓ ${escapeHtml(b.recimTimeZ)}</span>` : '—'}</td>
            <td class="mono" style="font-size:0.72rem;">${escapeHtml(b.secomDateTime || '—')}</td>
            <td style="text-align:center;white-space:nowrap;">${b.inActiveList ? `<button class="btn btn-xs btn-ghost" onclick="abrirModalBpme('${idJs}')" title="Editar">✏️</button><button class="btn btn-xs btn-ghost" onclick="excluirBpme('${idJs}')" title="Excluir">🗑️</button>` : `<button class="btn btn-xs btn-info" onclick="reativarBpmeVencidaSMM('${keyJs}')" title="Reativar para editar ou prorrogar validade">🔄 Reativar</button>`}</td>
          </tr>`;
        }).join('');
        return;
      }

      const filtradas = state.bpmes.filter(b => {
        if (currentBpmeFilter === 'vigor' && !bpmeAtivaNoDiaSMM(b)) return false;
        if (q && !`${b.sol} ${b.canal} ${b.obs} ${obterCategoriaRealBpmeSMM(b)} ${formatarBadgeDiasBpmeSMM(b)}`.toLowerCase().includes(q)) return false;
        return true;
      });

      if (!filtradas.length) {
        tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">Nenhuma BPME neste filtro.</div></td></tr>`;
        return;
      }

      tbody.innerHTML = filtradas.map(b => {
        const bIdJs = escJsAttrSMM(b.id);
        const isWaiting = bpmeEstaAguardandoInicioSMM(b);
        const catReal = obterCategoriaRealBpmeSMM(b);
        const vs = isWaiting ? 'ok' : avaliarValidadeBpme(b.termino), usaE = canalUsaEmailOuSite(b.canal), usaR = canalUsaRecim(b.canal);
        const trCls = isWaiting ? 'row-waiting' : vs === 'expired' ? 'row-expired' : vs === 'ending' ? 'row-ending' : bpmeEstaConcluida(b) ? 'row-sent' : '';
        const catB = catReal === 'SAR' ? `<span class="badge badge-danger">SAR</span>` : catReal === 'FIXA' ? `<span class="badge badge-info">FIXA</span>` : `<span class="badge badge-warn">ESP</span>`;
        const envioDtWait = isWaiting ? obterInicioEnvioBpmeDate(b.inicio) : null;
        const entraDDMM = envioDtWait
          ? `${String(envioDtWait.getUTCDate()).padStart(2, '0')}/${String(envioDtWait.getUTCMonth() + 1).padStart(2, '0')}`
          : '';
        const waitBadge = isWaiting
          ? ` <span class="badge badge-purple" title="Início da previsão: ${escapeHtml(b.inicio || '—')} — entra em vigor automaticamente 48h antes (${escapeHtml(entraDDMM || '—')})">⏳ Entra em ${escapeHtml(entraDDMM || '—')}</span>`
          : '';
        const emailCell = (isWaiting || !usaE) ? '—' : b.emailTimeZ ? `<span class="sent-chip">✓ ${escapeHtml(b.emailTimeZ)} <button class="undo-x" onclick="limparEnvioBpme('${bIdJs}','emailTimeZ')">×</button></span>` : `<button class="chk-send-btn" onclick="registrarEnvioBpme('${bIdJs}','emailTimeZ')">📧 Enviar</button>`;
        const recimCell = (isWaiting || !usaR) ? '—' : b.recimTimeZ ? `<span class="sent-chip">✓ ${escapeHtml(b.recimTimeZ)} <button class="undo-x" onclick="limparEnvioBpme('${bIdJs}','recimTimeZ')">×</button></span>` : `<button class="chk-send-btn is-recim" onclick="registrarEnvioBpme('${bIdJs}','recimTimeZ')">📡 RECIM</button>`;
        const waitS = !isWaiting && usaR && b.recimTimeZ && !b.secomDateTime.trim();
        const secomCell = (isWaiting || !usaR) ? '—' : `<input class="secom-input ${waitS ? 'waiting-secom' : ''}" data-bpme-id="${bIdJs}" data-bpme-field="secomDateTime" maxlength="17" value="${escapeHtml(b.secomDateTime)}" placeholder="${waitS ? placeholderReciboSecom() : 'O/I/P/R DDHHMMZ/MMM/AAAA'}" title="Somente prefixo O (Oscar), I (Índia), P (Papa) ou R (Romeu) + data-hora (ex.: ${placeholderReciboSecom()})" oninput="atualizarCampoBpme('${bIdJs}','secomDateTime',this.value,this)" onblur="validarBlurReciboSecom(this)" />`;

        const apVal = b.addPortal || (catReal === 'FIXA' ? '-' : 'SIM');
        const portalPill = apVal === 'SIM'
          ? `<button type="button" class="bpme-portal-pill is-yes" onclick="alternarPortalBpme('${bIdJs}')" title="ADD AO PORTAL BPME: SIM (Passagem de Serviço) — clique para marcar como NÃO">🌐 Portal ✓</button>`
          : apVal === 'NÃO'
            ? `<button type="button" class="bpme-portal-pill is-no" onclick="alternarPortalBpme('${bIdJs}')" title="ADD AO PORTAL BPME: NÃO — clique para incluir no Portal BPME (SIM)">🌐 + Portal</button>`
            : '';

        const ult24Badge = (!isWaiting && vs === 'ending')
          ? ` <span class="badge badge-danger" style="margin-left:3px;" title="Encerra amanhã (${escapeHtml(b.termino)}): enviar previsão SOMENTE para 24h">⚠️ ÚLTIMO ENVIO (SÓ 24h)</span>`
          : '';
        const diasLbl = formatarBadgeDiasBpmeSMM(b);
        const ativaHoje = isWaiting ? false : bpmeAtivaNoDiaSMM(b);
        const diasBadge = diasLbl
          ? ` <span class="badge ${(!isWaiting && ativaHoje) ? 'badge-purple' : 'badge-muted'}" title="Envio programado: ${escapeHtml(diasLbl)}">🗓️ ${escapeHtml(diasLbl)}${(!isWaiting && !ativaHoje) ? ' (fora do dia)' : ''}</span>`
          : '';

        return `<tr class="${trCls}" title="${escapeHtml(b.obs || '')}">
          <td><span class="bpme-name">${escapeHtml(b.sol)}</span> ${catB}${portalPill}${waitBadge}${diasBadge}${ult24Badge}</td>
          <td class="bpme-canal" title="${escapeHtml(b.canal)}">${escapeHtml(b.canal)}</td>
          <td class="mono" style="font-weight:700;">${escapeHtml(b.termino)}</td>
          <td style="text-align:center;">${emailCell}</td>
          <td style="text-align:center;">${recimCell}</td>
          <td>${secomCell}</td>
          <td style="text-align:center;white-space:nowrap;"><button class="btn btn-xs btn-ghost" onclick="abrirModalBpme('${bIdJs}')">✏️</button><button class="btn btn-xs btn-ghost" onclick="excluirBpme('${bIdJs}')">🗑️</button></td>
        </tr>`;
      }).join('');
    }

    /* -------------------------------------------------------------------------
       10. METEOROMARINHA (SINCRONIZA TRANSMISSÕES E PASSAGEM AUTOMATICAMENTE)
       ------------------------------------------------------------------------- */
    function selecionarRodadaMM(id) { state.activeMMRoundId = id; salvarEstado(); renderizarMeteoromarinha(); }
    function marcarProntoRevisorAtivo() {
      const r = state.mmRounds.find(x => x.id === state.activeMMRoundId) || state.mmRounds[0];
      if (!r) return;
      r.readyAt = formatTimeHM(new Date());
      registrarLog(`Meteoromarinha (${r.name}): Pronto do revisor às ${r.readyAt}`);
      tocarSomConfirmacao(); salvarEstado(); renderizarTudo();
    }

    function abrirModalRodadaExtraMM() {
      abrirInlineInput('🌊 Nova Rodada Extra — Meteoromarinha', 'Nome da rodada (ex.: Emenda 18Z)', '', 'Emenda 18Z', nome => {
        if (!nome) return;
        const id = 'mm_extra_' + Date.now();
        state.mmRounds.push(criarRodadaMM(id, nome));
        state.activeMMRoundId = id;
        salvarEstado(); renderizarTudo();
      });
    }

    function sincronizarMeteoroComTransmissoesEPassagem(round, stepId, done) {
      if (!done) return;
      const z = formatTimeZulu(new Date());
      const is12z = round.id === 'mm_12z' || round.name.includes('12Z');
      const is00z = round.id === 'mm_00z' || round.name.includes('00Z');
      const sendHHMM = z.replace('Z', '');
      if (stepId === 'port_sigad') {
        const keyPort = is12z ? 'met12' : is00z ? 'met00' : null;
        if (keyPort) {
          const pref = is12z ? '12' : '00';
          state.txMeta[`${keyPort}SendZ`] = sendHHMM;
          state.txMeta[keyPort] = typeof comporTextoPortOficialSMM === 'function'
            ? comporTextoPortOficialSMM(pref, sendHHMM, state.txMeta[`${keyPort}RadioDhg`])
            : `${pref} - ${z}`;
        }
        state.passagem.systems['PORT'] = 'ENVIADO';
        if (keyPort) setTimeout(() => agendarVerificacaoAtrasoTx(keyPort, sendHHMM, true), 120);
      } else if (stepId === 'port18_sigad') {
        state.txMeta.met18SendZ = sendHHMM;
        state.txMeta.met18 = typeof comporTextoPortOficialSMM === 'function'
          ? comporTextoPortOficialSMM('18', sendHHMM, state.txMeta.met18RadioDhg)
          : `18 - ${z}`;
        state.passagem.systems['PORT'] = 'ENVIADO';
        setTimeout(() => agendarVerificacaoAtrasoTx('met18', sendHHMM, true), 120);
      } else if (stepId === 'safetynet') {
        if (ehRodadaPort18V46(round)) return;
        const slot = is12z ? '1930' : '0730';
        const d = garantirSafetyData()[slot];
        d.snHora = z.replace('Z', '');
        state.txMeta['safety' + slot] = formatarTextoSafetyIridium(slot, d);
        state.passagem.systems['SAFETYNET'] = 'ENVIADO';
        setTimeout(() => agendarVerificacaoAtrasoTx(`sn${slot}`, d.snHora, true), 120);
      } else if (stepId === 'iridium') {
        if (ehRodadaPort18V46(round)) return;
        const slot = is12z ? '1930' : '0730';
        const d = garantirSafetyData()[slot];
        d.irHora = z.replace('Z', '');
        state.txMeta['safety' + slot] = formatarTextoSafetyIridium(slot, d);
        state.passagem.systems['IRIDIUM'] = 'ENVIADO';
        setTimeout(() => agendarVerificacaoAtrasoTx(`ir${slot}`, d.irHora, true), 120);
      } else if (stepId === 'rioradio') {
        const tag = is12z ? `12Z:${z}` : is00z ? `00Z:${z}` : z;
        state.txMeta.rioRadio = state.txMeta.rioRadio ? `${state.txMeta.rioRadio} | ${tag}` : tag;
      } else if (stepId === 'site_24h') {
        state.passagem.systems['INTERNET'] = 'ATUALIZADA';
      } else if (stepId === 'avisos_en_pt') {
        state.passagem.systems['WWMIWS AVISOS'] = 'ATUALIZADA';
        state.passagem.systems['INTERNET'] = 'ATUALIZADA';
        state.passagem.systems['INTRANET'] = 'ATUALIZADA';
        if (is12z) state.passagem.systems['WWMIWS 12:00Z'] = 'ATUALIZADA';
        if (is00z) state.passagem.systems['WWMIWS 00:00Z'] = 'ATUALIZADA';
      }
    }

    function alternarEtapaMM(rId, sId) {
      const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
      const r = state.mmRounds.find(x => x.id === rId);
      const stepsRoundOk = getSmmMeteoroStepsForRoundV46(r);
      const def = stepsRoundOk.find(s => s.id === sId) || METEOROMARINHA_STEPS.find(s => s.id === sId);
      if (!r || !def) return;
      if (!r.checks) r.checks = {};
      if (!r.checks[sId]) r.checks[sId] = { done: false, at: null };
      const ck = r.checks[sId];
      ck.done = !ck.done; ck.at = ck.done ? formatTimeZulu(new Date()) : null;
      if (ck.done && !r.readyAt) r.readyAt = formatTimeHM(new Date());
      const ok = stepsRoundOk.filter(s => r.checks[s.id]?.done).length;
      r.completedAt = stepsRoundOk.length && ok === stepsRoundOk.length ? formatTimeZulu(new Date()) : null;
      if (ck.done) {
        tocarSomConfirmacao();
        registrarLog(`Meteoromarinha (${r.name}): ${def.label} — OK (${ck.at})`);
        sincronizarMeteoroComTransmissoesEPassagem(r, sId, true);
      }
      salvarEstado();
      renderizarMeteoromarinha();
      atualizarContadoresTopo();
      if (document.getElementById('viewTransmissoes')?.classList.contains('active')) renderizarTransmissoes();
      if (document.getElementById('viewPassagem')?.classList.contains('active')) renderizarPassagem();
      if (typeof verificarTimerDocsPosChecklistV47 === 'function') verificarTimerDocsPosChecklistV47();
      if (typeof registrarMetricaCliqueChecklistSMM === 'function' && t0) {
        registrarMetricaCliqueChecklistSMM(performance.now() - t0);
      }
    }

    function renderizarMeteoromarinha() {
      let completas = 0;
      document.getElementById('mmTabs').innerHTML = state.mmRounds.map(r => {
        const stepsTab = getSmmMeteoroStepsForRoundV46(r);
        const total = stepsTab.length;
        const ok = stepsTab.filter(s => r.checks[s.id]?.done).length;
        if (total && ok === total) completas++;
        const act = r.id === state.activeMMRoundId;
        const bCls = total && ok === total ? 'badge-success' : (ok > 0 || r.readyAt ? 'badge-warn' : 'badge-muted');
        return `<button class="mm-tab-mini ${act ? 'active' : ''}" onclick="selecionarRodadaMM('${r.id}')"><span>${escapeHtml(r.name)}</span><span class="badge ${bCls}">${ok}/${total}</span></button>`;
      }).join('');
      document.getElementById('mmGlobalBadge').textContent = `MM ${completas}/${state.mmRounds.length}`;

      const r = state.mmRounds.find(x => x.id === state.activeMMRoundId) || state.mmRounds[0];
      if (!r) return;
      const stepsRound = getSmmMeteoroStepsForRoundV46(r);
      const btn = document.getElementById('btnMmReady');
      btn.textContent = r.readyAt ? `✓ Pronto ${r.readyAt}` : '▶ Pronto Revisor';
      btn.className = r.readyAt ? 'btn btn-xs btn-success' : 'btn btn-xs btn-primary';

      const doneRound = stepsRound.filter(s => r.checks[s.id]?.done).length;
      const iconRound = r.id === 'mm_00z' ? '🌙' : '☀️';
      const prazoHint = ehRodadaPort18V46(r)
        ? 'PORT 18 (até 20:30P / 23:30Z) — Somente Envio SMM e DHG Envio Rádio'
        : (r.id === 'mm_00z' ? 'Prazo PORT 00: até 02:30P (05:30Z) • SafetyNET / Iridium (07:30Z)' : 'Diurno — PORT 12: até 14:30P (17:30Z) • PORT 18: até 20:30P (23:30Z — somente Envio SMM e DHG Rádio)');
      document.getElementById('mmContent').innerHTML = `
        <div class="mm-round-box">
          <div class="mm-round-banner">
            <span>${iconRound} ${escapeHtml(r.name)} (${doneRound}/${stepsRound.length})</span>
            <span style="font-weight:700;color:var(--warn);">${prazoHint}</span>
          </div>
          <div class="mm-grid-3">${stepsRound.map((s, idx) => {
            const ck = r.checks[s.id] || { done: false, at: null };
            return `<button type="button" class="smm-chk-btn smm-mm-push-btn ${ck.done ? 'is-checked is-row-done' : ''} ${s.sub ? 'is-sub' : ''}" title="${escapeHtml(s.hint)}" onclick="alternarEtapaMM('${r.id}','${s.id}')">
              <span class="smm-push-state">${ck.done ? '✓' : '○'}</span>
              <span class="mm-lbl">${idx + 1}. ${escapeHtml(s.label)}</span>
              ${ck.done && ck.at ? `<span class="mm-time">${ck.at}</span>` : ''}
              <span class="mm-tag ${s.mode === 'auto' ? 'aut' : 'man'}">${s.mode === 'auto' ? 'AUT' : 'MAN'}</span>
            </button>`;
          }).join('')}</div>
        </div>`;
    }

    /* -------------------------------------------------------------------------
       11. SINAIS DE BANDEIRA CIS (ABA PRÓPRIA — PREVISÃO AUTOMÁTICA DIA SEGUINTE)
       ------------------------------------------------------------------------- */
    function popularSelectsBandeira() {
      const fill = (id, arr) => { const el = document.getElementById(id); if (el) el.innerHTML = arr.map(o => `<option value="${o.code}">${escapeHtml(o.label)}</option>`).join(''); };
      fill('cFlag08Tempo', CIS_TEMPO); fill('cFlag13Tempo', CIS_TEMPO);
      fill('cFlag08Dir', CIS_VENTO_DIR); fill('cFlag13Dir', CIS_VENTO_DIR);
      fill('cFlag08Int', CIS_VENTO_INT); fill('cFlag13Int', CIS_VENTO_INT);
    }

    function renderizarBlocoCisHtml(slot) {
      const t = findCis(CIS_TEMPO, slot.tempo), d = findCis(CIS_VENTO_DIR, slot.dir), i = findCis(CIS_VENTO_INT, slot.int);
      const makeRow = (lbl, item) => `
        <div class="cis-strip-row">
          <div class="cis-flags-inline">
            ${item.flags.map(k => `<div class="cis-flag-unit">${getFlagSvg(k, 40, 27)}<span>${k}</span></div>`).join('')}
          </div>
          <div class="cis-code-desc"><div style="color:var(--accent);">${lbl} (${item.code})</div><div>${escapeHtml(item.desc)}</div></div>
        </div>`;
      return makeRow('TEMPO', t) + makeRow('DIREÇÃO', d) + makeRow('INTENSIDADE', i);
    }

    function aplicarRegraTempoIgualBandeirasSMM(flagsObj) {
      if (!flagsObj || !flagsObj.h0800 || !flagsObj.h1300) return false;
      const t08 = String(flagsObj.h0800.tempo || '').trim();
      const t13 = String(flagsObj.h1300.tempo || '').trim();
      if ((t08 === 'XT' || t08 === 'XT1') && t13 === t08) {
        flagsObj.h1300.tempo = 'XT2';
        return true;
      }
      return false;
    }

    function atualizarBandeira(slot, prop, val) {
      if (slot === 'date') state.flags.date = val;
      else if (state.flags[slot]) state.flags[slot][prop] = val;
      let switched = false;
      if (prop === 'tempo') {
        switched = aplicarRegraTempoIgualBandeirasSMM(state.flags);
      }
      salvarEstado(); renderizarBandeiras();
      if (switched) mostrarToast('🚩 13:00P ajustado para XT2 — Não se espera mudança nas condições de tempo.');
      if (document.getElementById('viewPassagem').classList.contains('active')) regenerarFolhaPassagemA4(false);
    }

    function renderizarBandeiras() {
      const f = state.flags;
      document.getElementById('flagDayBadge').textContent = `Amanhã (${formatDateMilShort(f.date)})`;
      document.getElementById('flagDate').value = f.date || '';
      [['cFlag08Tempo', f.h0800.tempo], ['cFlag08Dir', f.h0800.dir], ['cFlag08Int', f.h0800.int],
       ['cFlag13Tempo', f.h1300.tempo], ['cFlag13Dir', f.h1300.dir], ['cFlag13Int', f.h1300.int]]
        .forEach(([id, v]) => { const el = document.getElementById(id); if (el) el.value = v; });

      document.getElementById('checklistFlag08Code').textContent = `${f.h0800.tempo} · ${f.h0800.dir} · ${f.h0800.int}`;
      document.getElementById('checklistFlag13Code').textContent = `${f.h1300.tempo} · ${f.h1300.dir} · ${f.h1300.int}`;
      document.getElementById('cFlag08Preview').innerHTML = renderizarBlocoCisHtml(f.h0800);
      document.getElementById('cFlag13Preview').innerHTML = renderizarBlocoCisHtml(f.h1300);
      document.getElementById('inpeStatusLine').innerHTML = f.sourceMsg || '';
      document.getElementById('flagsA4Sheet').innerHTML = buildFlagsDocHtml(f);
      _smmDirtyViews.bandeiras = false;
    }

    function grausParaCisDir(deg, kt) {
      if (kt < 2) return 'YB0';
      return ['YB8', 'YB1', 'YB2', 'YB3', 'YB4', 'YB5', 'YB6', 'YB7'][Math.round((((deg % 360) + 360) % 360) / 45) % 8];
    }
    function nosParaBeaufortCis(kt) {
      if (kt < 1) return 'YC0'; if (kt <= 3) return 'YC1'; if (kt <= 6) return 'YC2'; if (kt <= 10) return 'YC3';
      if (kt <= 16) return 'YC4'; if (kt <= 21) return 'YC5'; if (kt <= 27) return 'YC6'; if (kt <= 33) return 'YC7';
      if (kt <= 40) return 'YC8'; if (kt <= 47) return 'YC9'; if (kt <= 55) return 'YC10'; if (kt <= 63) return 'YC11';
      return 'YC12';
    }
    function analisarJanelaHoraria(hourly, startH, endH) {
      let sumU = 0, sumV = 0, sumKt = 0, cnt = 0, mauTempo = false;
      (hourly.time || []).forEach((t, idx) => {
        const hh = parseInt(t.slice(11, 13), 10);
        if (hh < startH || hh > endH) return;
        const kt = hourly.wind_speed_10m[idx] || 0, deg = hourly.wind_direction_10m[idx] || 0;
        const wmo = hourly.weather_code[idx] || 0, rain = hourly.precipitation ? (hourly.precipitation[idx] || 0) : 0;
        const rad = (deg * Math.PI) / 180;
        sumU += Math.sin(rad); sumV += Math.cos(rad); sumKt += kt;
        if (wmo >= 51 || rain >= 0.4 || kt >= 22) mauTempo = true;
        cnt++;
      });
      if (!cnt) return null;
      const avgKt = Math.round(sumKt / cnt);
      const meanDeg = (Math.atan2(sumU, sumV) * 180 / Math.PI + 360) % 360;
      return { avgKt, tempo: mauTempo ? 'XT' : 'XT1', dir: grausParaCisDir(meanDeg, avgKt), int: nosParaBeaufortCis(avgKt) };
    }

    async function puxarPrevisaoBandeiras(silent = false) {
      const btn = document.getElementById('btnAutoFlags');
      if (btn && !silent) { btn.disabled = true; btn.textContent = '⏳ Atualizando...'; }
      try {
        const hojeISO = formatDateISO(new Date());
        const amanhaISO = formatDateISO(new Date(Date.now() + 86400000));
        // Bandeiras são sempre previstas para o dia seguinte (D+1): se hoje é 22, busca e preenche dia 23!
        const dt = (!silent || !state.flags.date || state.flags.date <= hojeISO) ? amanhaISO : state.flags.date;
        state.flags.date = dt;
        const flagDateEl = document.getElementById('flagDate');
        if (flagDateEl) flagDateEl.value = dt;
        const baseUrl = `https://api.open-meteo.com/v1/forecast?latitude=-22.8833&longitude=-43.1333&hourly=weather_code,precipitation,wind_speed_10m,wind_direction_10m&wind_speed_unit=kn&timezone=America%2FSao_Paulo&start_date=${dt}&end_date=${dt}`;
        let fonteModelo = 'ECMWF (mesmo modelo do Windy)';
        let data = null;
        // 1º: Tenta explicitamente o modelo europeu ECMWF IFS (padrão do Windy)
        try {
          const rEcmwf = await smmFetchComTimeoutIntegral(`${baseUrl}&models=ecmwf_ifs025`, {}, 12000);
          if (rEcmwf.ok) {
            const j = await rEcmwf.json();
            if (j?.hourly?.time?.length) data = j;
          }
        } catch (errE) {}
        // Fallback automático caso o endpoint ECMWF esteja indisponível na região/data
        if (!data) {
          fonteModelo = 'Open-Meteo (GFS/ICON)';
          const res = await smmFetchComTimeoutIntegral(baseUrl, {}, 12000);
          if (!res.ok) throw new Error('Offline');
          data = await res.json();
        }
        const t1 = analisarJanelaHoraria(data.hourly, 6, 12);
        const t2 = analisarJanelaHoraria(data.hourly, 12, 18);
        if (!t1 || !t2) throw new Error('Sem dados');
        state.flags.h0800 = { tempo: t1.tempo, dir: t1.dir, int: t1.int };
        state.flags.h1300 = { tempo: t2.tempo, dir: t2.dir, int: t2.int };
        aplicarRegraTempoIgualBandeirasSMM(state.flags);
        state.flags.autoFetchedFor = dt;
        state.flags.sourceMsg = `✅ Previsão automática para ${formatDateBR(dt)} — Modelo ${fonteModelo} (Baía de Guanabara): 1º Tempo (06–12h) ${t1.avgKt}kt · 2º Tempo (12–18h) ${t2.avgKt}kt.`;
        registrarLog(`Sinais de Bandeira (CIS) preenchidos via ${fonteModelo} para ${formatDateBR(dt)}.`);
        salvarEstado(); renderizarBandeiras();
        if (document.getElementById('viewPassagem').classList.contains('active')) regenerarFolhaPassagemA4(false);
        if (!silent) mostrarToast(`🌐 Bandeiras de ${formatDateBR(dt)} atualizadas (${fonteModelo})!`);
      } catch (e) {
        state.flags.sourceMsg = '⚠️ Sem conexão com o serviço meteorológico agora — selecione as bandeiras manualmente acima.';
        renderizarBandeiras();
        if (!silent) mostrarToast('⚠️ Sem conexão — ajuste manualmente.');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '🌐 Previsão Automática'; }
      }
    }

    function baixarFolhaBandeirasDoc() {
      try {
        if (typeof gerarBlobOdtBandeirasNativoSMM === 'function') {
          const blob = gerarBlobOdtBandeirasNativoSMM(state.flags);
          const nome = `Sinais_Bandeira_${state.flags.date || formatDateISO(new Date())}.odt`;
          if (baixarBlobGenerico(nome, blob)) {
            mostrarToast(`📝 Folha de Sinais de Bandeira (${nome}) baixada!`);
          }
          return;
        }
        const html = document.getElementById('flagsA4Sheet').innerHTML;
        const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="UTF-8"></head><body>${html}</body></html>`;
        baixarArquivo(`Sinais_Bandeira_${state.flags.date}.doc`, doc, 'application/msword');
        mostrarToast('💾 Folha de Sinais de Bandeira (.DOC) baixada!');
      } catch (err) {
        mostrarToast('❌ Erro ao gerar Sinais de Bandeira (.ODT): ' + (err?.message || err));
      }
    }
    function imprimirFolhaBandeiras() {
      const html = document.getElementById('flagsA4Sheet')?.innerHTML || buildFlagsDocHtml(state.flags);
      document.getElementById('printArea').innerHTML = `<div class="flags-a4-print-wrap">${html}</div>`;
      window.print();
    }
    function copiarFolhaBandeiras() { copiarTexto(document.getElementById('flagsA4Sheet').innerText, '📋 Sinais de Bandeira copiados!'); }

    /* -------------------------------------------------------------------------
       12. CONTROLE DE TRANSMISSÕES (ABA 2) + ALERTA OBRIGATÓRIO DE ATRASO
       ------------------------------------------------------------------------- */
    const TX_DELAY_RULES = {
      met12:       { label: 'PORT 12 (Envio SMM)',   limitMin: 17 * 60 + 30, limitStr: '17:30Z', maxLateMin: 630, sysKey: 'PORT',      boxId: 'txBoxMet12',      barId: 'txLateBar_met12',      inputId: 'txMetaMet12Send',  origin: 'smm' },
      met12_radio: { label: 'PORT 12 (Rádio)',       limitMin: 17 * 60 + 30, limitStr: '17:30Z', maxLateMin: 630, sysKey: 'PORT',      boxId: 'txBoxMet12',      barId: 'txLateBar_met12',      inputId: 'txMetaMet12Radio', origin: 'radio' },
      met18:       { label: 'PORT 18 (Envio SMM)',   limitMin: 23 * 60 + 30, limitStr: '23:30Z', maxLateMin: 480, sysKey: 'PORT',      boxId: 'txBoxMet18',      barId: 'txLateBar_met18',      inputId: 'txMetaMet18Send',  origin: 'smm' },
      met18_radio: { label: 'PORT 18 (Rádio)',       limitMin: 23 * 60 + 30, limitStr: '23:30Z', maxLateMin: 480, sysKey: 'PORT',      boxId: 'txBoxMet18',      barId: 'txLateBar_met18',      inputId: 'txMetaMet18Radio', origin: 'radio' },
      met00:       { label: 'PORT 00 (Envio SMM)',   limitMin:  5 * 60 + 30, limitStr: '05:30Z', maxLateMin: 480, sysKey: 'PORT',      boxId: 'txBoxMet00',      barId: 'txLateBar_met00',      inputId: 'txMetaMet00Send',  origin: 'smm' },
      met00_radio: { label: 'PORT 00 (Rádio)',       limitMin:  5 * 60 + 30, limitStr: '05:30Z', maxLateMin: 480, sysKey: 'PORT',      boxId: 'txBoxMet00',      barId: 'txLateBar_met00',      inputId: 'txMetaMet00Radio', origin: 'radio' },
      sn1930:      { label: 'SafetyNET 19:30',       limitMin: 19 * 60 + 30, limitStr: '19:30Z', maxLateMin: 480, sysKey: 'SAFETYNET', boxId: 'txBoxSafety1930', barId: 'txLateBar_safety1930', inputId: 'txSn1930Hora',     origin: 'smm' },
      ir1930:      { label: 'Iridium 19:30',         limitMin: 19 * 60 + 30, limitStr: '19:30Z', maxLateMin: 480, sysKey: 'IRIDIUM',   boxId: 'txBoxSafety1930', barId: 'txLateBar_safety1930', inputId: 'txIr1930Hora',     origin: 'smm' },
      sn0730:      { label: 'SafetyNET 07:30',       limitMin:  7 * 60 + 30, limitStr: '07:30Z', maxLateMin: 480, sysKey: 'SAFETYNET', boxId: 'txBoxSafety0730', barId: 'txLateBar_safety0730', inputId: 'txSn0730Hora',     origin: 'smm' },
      ir0730:      { label: 'Iridium 07:30',         limitMin:  7 * 60 + 30, limitStr: '07:30Z', maxLateMin: 480, sysKey: 'IRIDIUM',   boxId: 'txBoxSafety0730', barId: 'txLateBar_safety0730', inputId: 'txIr0730Hora',     origin: 'smm' }
    };
    let activeDelayKey = null;
    let txDelayPromptTimer = null;
    let txDelayLastPrompted = {};

    function extrairHoraZuluDeDhgOuTextoSMM(txt) {
      const s = String(txt || '').trim().toUpperCase();
      if (!s) return null;
      // 1) DHG militar ex: O201545Z/DEZ/2026 ou 201545Z
      const dhg = s.match(/(?:^|[^0-9])(?:[OIPR])?\d{2}([01]\d|2[0-3])([0-5]\d)Z\b/);
      if (dhg) {
        const hh = parseInt(dhg[1], 10);
        const mm = parseInt(dhg[2], 10);
        return { hhmm: `${pad2(hh)}:${pad2(mm)}`, mins: hh * 60 + mm };
      }
      // 2) Formato HH:MM(Z)
      const m = s.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
      if (m) {
        const hh = parseInt(m[1], 10);
        const mm = parseInt(m[2], 10);
        return { hhmm: `${pad2(hh)}:${pad2(mm)}`, mins: hh * 60 + mm };
      }
      return null;
    }

    function extrairHoraZuluDeTexto(txt) {
      return extrairHoraZuluDeDhgOuTextoSMM(txt);
    }

    function formatarDhgMilitarAtualSMM(d = new Date()) {
      const mes = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'][d.getUTCMonth()] || 'JAN';
      return `O${pad2(d.getUTCDate())}${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}Z/${mes}/${d.getUTCFullYear()}`;
    }

    function parsePortLegadoParaDualSMM(pref, raw) {
      const s = String(raw || '').trim();
      if (!s) return { sendZ: '', radioDhg: '' };
      const cleaned = s.replace(new RegExp(`^${pref}\\s*[-–]\\s*`, 'i'), '').trim();
      let radioDhg = '';
      const paren = cleaned.match(/\(([^)]+)\)/);
      if (paren) radioDhg = paren[1].trim();
      const withoutParen = cleaned.replace(/\([^)]*\)/g, '').trim();
      let sendZ = '';
      const hm = withoutParen.match(/\b([01]?\d|2[0-3]:[0-5]\d|[01]?\d:[0-5]\d)\b/);
      if (hm) {
        sendZ = hm[1];
      } else if (!radioDhg) {
        const dhgDirect = cleaned.match(/(?:[OIPR]?\d{6}Z(?:\/[A-Z]{3}\/\d{2,4})?)/i);
        if (dhgDirect) radioDhg = dhgDirect[0].toUpperCase();
        else sendZ = withoutParen;
      }
      return { sendZ: String(sendZ || '').replace(/Z$/i, '').trim(), radioDhg: String(radioDhg || '').trim() };
    }

    function comporTextoPortOficialSMM(pref, sendZ, radioDhg) {
      const s = String(sendZ || '').trim().replace(/Z$/i, '');
      const r = String(radioDhg || '').trim();
      if (!s && !r) return '';
      if (s && r) return `${pref} – ${s} (${r})`;
      if (s) return `${pref} – ${s}Z`;
      return `${pref} – (${r})`;
    }

    function garantirPortDualDataSMM() {
      if (!state.txMeta || typeof state.txMeta !== 'object') state.txMeta = {};
      const m = state.txMeta;
      [['met12', '12'], ['met18', '18'], ['met00', '00']].forEach(([key, pref]) => {
        const sendK = `${key}SendZ`;
        const radK = `${key}RadioDhg`;
        if (m[sendK] === undefined && m[radK] === undefined && m[key]) {
          const p = parsePortLegadoParaDualSMM(pref, m[key]);
          m[sendK] = p.sendZ;
          m[radK] = p.radioDhg;
        }
        m[sendK] = String(m[sendK] || '');
        m[radK] = String(m[radK] || '');
        const comp = comporTextoPortOficialSMM(pref, m[sendK], m[radK]);
        if (comp || (!m[sendK] && !m[radK] && !m[key])) m[key] = comp;
      });
      return m;
    }

    if (typeof window !== 'undefined') {
      window.extrairHoraZuluDeDhgOuTextoSMM = extrairHoraZuluDeDhgOuTextoSMM;
      window.formatarDhgMilitarAtualSMM = formatarDhgMilitarAtualSMM;
      window.parsePortLegadoParaDualSMM = parsePortLegadoParaDualSMM;
      window.comporTextoPortOficialSMM = comporTextoPortOficialSMM;
      window.garantirPortDualDataSMM = garantirPortDualDataSMM;
    }

    function formatarMinutosAtraso(min) {
      if (!min || min <= 0) return '0m';
      if (min < 60) return `${min}m`;
      return `${Math.floor(min / 60)}h${pad2(min % 60)}`;
    }

    function obterValorAtualRegraTx(key) {
      const m = garantirPortDualDataSMM();
      const sd = garantirSafetyData();
      if (key === 'met12' || key === 'met18' || key === 'met00') return m[`${key}SendZ`] || m[key] || '';
      if (key === 'met12_radio' || key === 'met18_radio' || key === 'met00_radio') {
        const base = key.replace('_radio', '');
        return m[`${base}RadioDhg`] || '';
      }
      if (key === 'sn1930') return sd['1930'].snHora || '';
      if (key === 'ir1930') return sd['1930'].irHora || '';
      if (key === 'sn0730') return sd['0730'].snHora || '';
      if (key === 'ir0730') return sd['0730'].irHora || '';
      return '';
    }

    function avaliarAtrasoCampoTx(key, rawVal) {
      const rule = TX_DELAY_RULES[key];
      if (!rule) return { late: false };
      const parsed = extrairHoraZuluDeDhgOuTextoSMM(rawVal !== undefined ? rawVal : obterValorAtualRegraTx(key));
      if (!parsed) return { late: false, rule };
      const diff = (parsed.mins - rule.limitMin + 1440) % 1440;
      if (diff >= 1 && diff <= rule.maxLateMin) {
        return { late: true, diffMin: diff, hhmm: parsed.hhmm, rule };
      }
      return { late: false, hhmm: parsed.hhmm, rule };
    }

    function atualizarIndicadoresAtrasoTx() {
      if (!state?.txMeta) return;
      garantirPortDualDataSMM();
      if (!state.txMeta.delayReasons || typeof state.txMeta.delayReasons !== 'object') state.txMeta.delayReasons = {};
      const reasons = state.txMeta.delayReasons;

      // PORT 12 / 18 / 00 (verifica envio SMM e DHG da Rádio no mesmo card)
      ['met12', 'met18', 'met00'].forEach(baseKey => {
        const radKey = `${baseKey}_radio`;
        const ruleSmm = TX_DELAY_RULES[baseKey];
        const ruleRad = TX_DELAY_RULES[radKey];
        const box = document.getElementById(ruleSmm.boxId);
        const inpSmm = document.getElementById(ruleSmm.inputId);
        const inpRad = document.getElementById(ruleRad.inputId);
        const bar = document.getElementById(ruleSmm.barId);

        const evSmm = avaliarAtrasoCampoTx(baseKey);
        const evRad = avaliarAtrasoCampoTx(radKey);
        const rSmm = reasons[baseKey];
        const rRad = reasons[radKey];
        const smmJust = rSmm && rSmm.motivo && (!evSmm.hhmm || rSmm.hora === evSmm.hhmm || rSmm.manual);
        const radJust = rRad && rRad.motivo && (!evRad.hhmm || rRad.hora === evRad.hhmm || rRad.manual);

        if (inpSmm) inpSmm.classList.toggle('is-late', evSmm.late && !smmJust);
        if (inpRad) inpRad.classList.toggle('is-late', evRad.late && !radJust);

        const pendKey = (evSmm.late && !smmJust) ? baseKey : ((evRad.late && !radJust) ? radKey : null);
        const pendEv = pendKey === baseKey ? evSmm : (pendKey === radKey ? evRad : null);
        const justItem = (radJust && (evRad.late || rRad.manual))
          ? { k: radKey, r: rRad }
          : ((smmJust && (evSmm.late || rSmm.manual)) ? { k: baseKey, r: rSmm } : null);

        if (box) box.classList.toggle('is-late', !!pendKey);
        if (!bar) return;
        if (pendKey && pendEv) {
          bar.className = 'tx-late-bar visible';
          bar.innerHTML = `<span>⚠️ ${escapeHtml(pendEv.rule.label)} fora do prazo (${pendEv.hhmm}Z &gt; ${pendEv.rule.limitStr}, +${formatarMinutosAtraso(pendEv.diffMin)})</span><button class="btn btn-xs btn-danger" onclick="abrirModalMotivoAtraso('${pendKey}', false)">📝 Relatar Motivo</button>`;
        } else if (justItem) {
          bar.className = 'tx-late-bar visible justified';
          const curto = justItem.r.motivo.length > 42 ? justItem.r.motivo.slice(0, 42) + '…' : justItem.r.motivo;
          bar.innerHTML = `<span>✓ Motivo (${escapeHtml(TX_DELAY_RULES[justItem.k].label)}): ${escapeHtml(curto)}</span><button class="btn btn-xs" onclick="abrirModalMotivoAtraso('${justItem.k}', false)">✏️ Editar</button>`;
        } else {
          bar.className = 'tx-late-bar';
          bar.innerHTML = '';
        }
      });

      // SafetyNET / Iridium (pares 1930 e 0730)
      [['1930', 'txBoxSafety1930', 'txLateBar_safety1930'], ['0730', 'txBoxSafety0730', 'txLateBar_safety0730']].forEach(([slot, boxId, barId]) => {
        const snKey = `sn${slot}`, irKey = `ir${slot}`;
        const evSn = avaliarAtrasoCampoTx(snKey), evIr = avaliarAtrasoCampoTx(irKey);
        const rSn = reasons[snKey], rIr = reasons[irKey];
        const snJust = rSn && rSn.motivo && (!evSn.hhmm || rSn.hora === evSn.hhmm || rSn.manual);
        const irJust = rIr && rIr.motivo && (!evIr.hhmm || rIr.hora === evIr.hhmm || rIr.manual);
        document.getElementById(`txSn${slot}Hora`)?.classList.toggle('is-late', evSn.late && !snJust);
        document.getElementById(`txIr${slot}Hora`)?.classList.toggle('is-late', evIr.late && !irJust);
        const box = document.getElementById(boxId);
        const bar = document.getElementById(barId);
        const pendKey = (evSn.late && !snJust) ? snKey : (evIr.late && !irJust) ? irKey : null;
        const pendEv = pendKey === snKey ? evSn : pendKey === irKey ? evIr : null;
        const justItem = snJust ? { k: snKey, r: rSn } : irJust ? { k: irKey, r: rIr } : null;
        if (box) box.classList.toggle('is-late', !!pendKey);
        if (!bar) return;
        if (pendKey && pendEv) {
          bar.className = 'tx-late-bar visible';
          bar.innerHTML = `<span>⚠️ ${escapeHtml(pendEv.rule.label)} fora do prazo (${pendEv.hhmm}Z &gt; ${pendEv.rule.limitStr}, +${formatarMinutosAtraso(pendEv.diffMin)})</span><button class="btn btn-xs btn-danger" onclick="abrirModalMotivoAtraso('${pendKey}', false)">📝 Relatar Motivo</button>`;
        } else if (justItem && ((evSn.late && snJust) || (evIr.late && irJust) || justItem.r.manual)) {
          bar.className = 'tx-late-bar visible justified';
          const curto = justItem.r.motivo.length > 38 ? justItem.r.motivo.slice(0, 38) + '…' : justItem.r.motivo;
          bar.innerHTML = `<span>✓ Motivo (${escapeHtml(TX_DELAY_RULES[justItem.k].label)}): ${escapeHtml(curto)}</span><button class="btn btn-xs" onclick="abrirModalMotivoAtraso('${justItem.k}', false)">✏️ Editar</button>`;
        } else {
          bar.className = 'tx-late-bar';
          bar.innerHTML = '';
        }
      });
    }

    function limparAtrasoSeDentroDoPrazo(key) {
      const rule = TX_DELAY_RULES[key];
      if (!rule) return;
      if (state.txMeta?.delayReasons?.[key] && !state.txMeta.delayReasons[key].manual) {
        delete state.txMeta.delayReasons[key];
      }
      if (state.passagem?.atrasos) {
        const linhas = String(state.passagem.atrasos).split(/\r?\n/).filter(l => l.trim() && !l.includes(`${rule.label} `));
        state.passagem.atrasos = linhas.join('\n');
        const psEl = document.getElementById('psAtrasosInput');
        if (psEl) psEl.value = state.passagem.atrasos;
      }
      const outroAtrasadoMesmoSys = Object.keys(TX_DELAY_RULES).some(k => {
        if (TX_DELAY_RULES[k].sysKey !== rule.sysKey) return false;
        const evK = avaliarAtrasoCampoTx(k);
        return evK.late || !!state.txMeta?.delayReasons?.[k]?.motivo;
      });
      if (!outroAtrasadoMesmoSys && state.passagem?.systems?.[rule.sysKey] === 'ENVIADO COM ATRASO') {
        state.passagem.systems[rule.sysKey] = 'ENVIADO';
      }
      if (document.getElementById('viewPassagem')?.classList.contains('active')) renderizarPassagem();
      else regenerarFolhaPassagemA4(false);
    }

    function corrigirHoraRealSemAtraso() {
      const key = activeDelayKey;
      const rule = TX_DELAY_RULES[key];
      if (!rule) return;
      const raw = (document.getElementById('delayRealHoraInput')?.value || '').trim().toUpperCase().replace('Z', '');
      const m = raw.match(/^(\d{1,2}):?(\d{2})$/);
      if (!m) {
        mostrarToast('⚠️ Informe a hora real em formato HH:MM (ex.: 19:22).');
        document.getElementById('delayRealHoraInput')?.focus();
        return;
      }
      const hh = Math.min(23, parseInt(m[1], 10));
      const mm = Math.min(59, parseInt(m[2], 10));
      const hhmm = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
      const z = `${hhmm}Z`;

      if (key === 'met12' || key === 'met18' || key === 'met00') {
        const pref = key.replace('met', '');
        const m = garantirPortDualDataSMM();
        m[`${key}SendZ`] = hhmm;
        const novoVal = comporTextoPortOficialSMM(pref, m[`${key}SendZ`], m[`${key}RadioDhg`]);
        m[key] = novoVal;
        const elSend = document.getElementById(rule.inputId);
        if (elSend) elSend.value = hhmm;
        const elLeg = document.getElementById(`txMetaMet${pref}`);
        if (elLeg) elLeg.value = novoVal;
      } else if (key === 'met12_radio' || key === 'met18_radio' || key === 'met00_radio') {
        const baseKey = key.replace('_radio', '');
        const pref = baseKey.replace('met', '');
        const m = garantirPortDualDataSMM();
        const curRad = String(m[`${baseKey}RadioDhg`] || '').trim();
        const novoRad = curRad && /(?:[OIPR]?\d{2})\d{4}Z/i.test(curRad)
          ? curRad.replace(/([OIPR]?\d{2})\d{4}Z/i, `$1${hhmm.replace(':', '')}Z`)
          : `${hhmm}Z`;
        m[`${baseKey}RadioDhg`] = novoRad;
        const novoVal = comporTextoPortOficialSMM(pref, m[`${baseKey}SendZ`], novoRad);
        m[baseKey] = novoVal;
        const elRad = document.getElementById(rule.inputId);
        if (elRad) elRad.value = novoRad;
        const elLeg = document.getElementById(`txMetaMet${pref}`);
        if (elLeg) elLeg.value = novoVal;
      } else {
        const slot = key.endsWith('1930') ? '1930' : '0730';
        const isSn = key.startsWith('sn');
        const struct = garantirSafetyData()[slot];
        if (isSn) struct.snHora = hhmm; else struct.irHora = hhmm;
        const el = document.getElementById(isSn ? `txSn${slot}Hora` : `txIr${slot}Hora`);
        if (el) el.value = hhmm;
        state.txMeta[`safety${slot}`] = formatarTextoSafetyIridium(slot, struct);
        atualizarPreviaSafety(slot, struct);
      }

      const ev = avaliarAtrasoCampoTx(key);
      if (!ev.late) {
        limparAtrasoSeDentroDoPrazo(key);
        salvarEstado();
        fecharModal('delayReasonBackdrop');
        atualizarIndicadoresAtrasoTx();
        mostrarToast(`✅ ${rule.label} corrigido para ${z} — dentro do prazo (sem atraso)!`);
      } else {
        salvarEstado();
        atualizarIndicadoresAtrasoTx();
        abrirModalMotivoAtraso(key, false);
        mostrarToast(`⚠️ ${z} ainda está fora do limite (${rule.limitStr}) — informe o motivo.`);
      }
    }

    function agendarVerificacaoAtrasoTx(key, rawVal, imediato = false) {
      atualizarIndicadoresAtrasoTx();
      const ev = avaliarAtrasoCampoTx(key, rawVal);
      if (!ev.late) {
        limparAtrasoSeDentroDoPrazo(key);
        salvarEstado();
        return;
      }
      const savedR = state.txMeta?.delayReasons?.[key];
      if (savedR && savedR.motivo && savedR.hora === ev.hhmm) return;
      const stamp = `${key}|${ev.hhmm}`;
      if (!imediato && txDelayLastPrompted[stamp]) return;
      clearTimeout(txDelayPromptTimer);
      if (imediato) {
        txDelayLastPrompted[stamp] = true;
        abrirModalMotivoAtraso(key, true);
      } else {
        txDelayPromptTimer = setTimeout(() => {
          const evNow = avaliarAtrasoCampoTx(key);
          if (evNow.late && !txDelayLastPrompted[`${key}|${evNow.hhmm}`]) {
            txDelayLastPrompted[`${key}|${evNow.hhmm}`] = true;
            abrirModalMotivoAtraso(key, true);
          }
        }, 550);
      }
    }

    function abrirModalMotivoAtraso(key, tocarSom = false) {
      const rule = TX_DELAY_RULES[key];
      if (!rule) return;
      activeDelayKey = key;
      const ev = avaliarAtrasoCampoTx(key);
      const sumEl = document.getElementById('delayModalSummary');
      if (sumEl) {
        const isRadioOrig = rule.origin === 'radio';
        const origNote = isRadioOrig
          ? '<br/><span style="color:#fcd34d;font-weight:700;">📡 Origem detectada: Transmissão pela Rádio / SECOM (se o SMM enviou no prazo, registre o atraso da Rádio).</span>'
          : (key.startsWith('met') ? '<br/><span style="color:#7dd3fc;">🏢 Origem: Envio SMM → Rádio via SIGAD.</span>' : '');
        sumEl.innerHTML = ev.late
          ? `<strong>${escapeHtml(rule.label)}</strong> registrado às <strong class="mono">${ev.hhmm}Z</strong> — passou <strong class="mono">+${formatarMinutosAtraso(ev.diffMin)}</strong> do limite (<strong class="mono">${rule.limitStr}</strong>).${origNote}<br/>Relate o motivo abaixo (ou corrija a hora real acima se apenas esqueceu de registrar).`
          : `Relato de atraso para <strong>${escapeHtml(rule.label)}</strong> (horário limite: <strong class="mono">${rule.limitStr}</strong>).${origNote}<br/>O motivo será gravado automaticamente na <b>Passagem de Serviço</b> e marcará <b>${escapeHtml(rule.sysKey)}</b> como <b>ENVIADO COM ATRASO</b>.`;
      }
      const realIn = document.getElementById('delayRealHoraInput');
      if (realIn) realIn.value = ev.hhmm || formatTimeZulu(new Date()).replace('Z', '');
      const existing = state.txMeta?.delayReasons?.[key]?.motivo || '';
      const txtEl = document.getElementById('delayReasonText');
      if (txtEl) txtEl.value = existing;
      document.getElementById('delayReasonBackdrop').classList.add('open');
      setTimeout(() => txtEl?.focus(), 60);
      if (tocarSom) tocarSomAlerta();
    }

    function aplicarMotivoAtrasoRapido(txt) {
      const el = document.getElementById('delayReasonText');
      if (!el) return;
      el.value = txt;
      el.focus();
    }

    function salvarMotivoAtrasoModal() {
      const key = activeDelayKey;
      const rule = TX_DELAY_RULES[key];
      if (!rule) return;
      const motivo = (document.getElementById('delayReasonText')?.value || '').trim();
      if (!motivo) {
        mostrarToast('⚠️ Informe ou escolha um motivo do atraso antes de salvar.');
        document.getElementById('delayReasonText')?.focus();
        return;
      }
      const ev = avaliarAtrasoCampoTx(key);
      const hhmm = ev.hhmm || formatTimeZulu(new Date()).replace('Z', '');
      if (!state.txMeta.delayReasons || typeof state.txMeta.delayReasons !== 'object') state.txMeta.delayReasons = {};
      state.txMeta.delayReasons[key] = { hora: hhmm, motivo, manual: !ev.late, savedAt: formatTimeHM(new Date()) };

      const linha = ev.late
        ? `• ${rule.label} enviado às ${hhmm}Z (limite ${rule.limitStr}, +${formatarMinutosAtraso(ev.diffMin)}): ${motivo}`
        : `• ${rule.label} (enviado com atraso — ${hhmm}Z): ${motivo}`;
      const atual = String(state.passagem.atrasos || '').trim();
      const linhas = atual ? atual.split(/\r?\n/).filter(l => !l.includes(`${rule.label} `)) : [];
      linhas.push(linha);
      state.passagem.atrasos = linhas.join('\n');
      const psEl = document.getElementById('psAtrasosInput');
      if (psEl) psEl.value = state.passagem.atrasos;
      if (state.passagem?.systems) state.passagem.systems[rule.sysKey] = 'ENVIADO COM ATRASO';

      registrarLog(`Atraso justificado (${rule.label} • ${hhmm}Z): ${motivo}`);
      tocarSomConfirmacao();
      salvarEstado();
      fecharModal('delayReasonBackdrop');
      atualizarIndicadoresAtrasoTx();
      if (document.getElementById('viewPassagem').classList.contains('active')) renderizarPassagem();
      else regenerarFolhaPassagemA4(false);
      mostrarToast(`📝 Motivo do atraso (${rule.label}) gravado automaticamente na Passagem de Serviço!`);
    }

    function atualizarDataTransmissoes(v) { state.txDate = v; salvarEstado(); renderizarTransmissoes(); atualizarContadoresTopo(); }
    function atualizarTxMeta(k, v) {
      state.txMeta[k] = v;
      if (k === 'avisos') state.avisosEmitidos = v === 'NIL.' ? '' : v;
      if (k === 'met12' || k === 'met18' || k === 'met00') {
        const pref = k.replace('met', '');
        const p = parsePortLegadoParaDualSMM(pref, v);
        state.txMeta[`${k}SendZ`] = p.sendZ;
        state.txMeta[`${k}RadioDhg`] = p.radioDhg;
      }
      salvarEstado();
      if (typeof registrarDiaAtualNoLivroSubMoura === 'function') registrarDiaAtualNoLivroSubMoura();
      if (k === 'met12' || k === 'met18' || k === 'met00') {
        agendarVerificacaoAtrasoTx(k, state.txMeta[`${k}SendZ`] || v, false);
        if (state.txMeta[`${k}RadioDhg`]) agendarVerificacaoAtrasoTx(`${k}_radio`, state.txMeta[`${k}RadioDhg`], false);
      }
    }
    function atualizarPortDualSMM(portKey, part, v) {
      const m = garantirPortDualDataSMM();
      const pref = portKey.replace('met', '');
      if (part === 'sendZ') m[`${portKey}SendZ`] = String(v || '').trim().replace(/Z$/i, '');
      else m[`${portKey}RadioDhg`] = String(v || '').trim().toUpperCase();
      const comp = comporTextoPortOficialSMM(pref, m[`${portKey}SendZ`], m[`${portKey}RadioDhg`]);
      m[portKey] = comp;
      const elLeg = document.getElementById(`txMetaMet${pref}`);
      if (elLeg) elLeg.value = comp;
      if (state.passagem?.systems && comp) state.passagem.systems['PORT'] = 'ENVIADO';
      salvarEstado();
      if (typeof registrarDiaAtualNoLivroSubMoura === 'function') registrarDiaAtualNoLivroSubMoura();
      if (part === 'sendZ') agendarVerificacaoAtrasoTx(portKey, m[`${portKey}SendZ`], false);
      else agendarVerificacaoAtrasoTx(`${portKey}_radio`, m[`${portKey}RadioDhg`], false);
    }
    function carimbarHoraPort(campo, prefixo) {
      const m = garantirPortDualDataSMM();
      const z = formatTimeZulu(new Date());
      const hhmm = z.replace('Z', '');
      m[`${campo}SendZ`] = hhmm;
      const val = comporTextoPortOficialSMM(prefixo, m[`${campo}SendZ`], m[`${campo}RadioDhg`]);
      m[campo] = val;
      const elSend = document.getElementById(`txMetaMet${prefixo}Send`);
      if (elSend) elSend.value = hhmm;
      const el = document.getElementById(`txMetaMet${prefixo}`);
      if (el) el.value = val;
      if (state.passagem?.systems) state.passagem.systems['PORT'] = 'ENVIADO';
      tocarSomConfirmacao();
      salvarEstado();
      if (typeof registrarDiaAtualNoLivroSubMoura === 'function') registrarDiaAtualNoLivroSubMoura();
      mostrarToast(`📡 PORT ${prefixo} (Envio SMM) carimbado às ${z}!`);
      agendarVerificacaoAtrasoTx(campo, hhmm, true);
    }
    function carimbarDhgRadioPortSMM(campo, prefixo) {
      const m = garantirPortDualDataSMM();
      const dhg = formatarDhgMilitarAtualSMM(new Date());
      m[`${campo}RadioDhg`] = dhg;
      const val = comporTextoPortOficialSMM(prefixo, m[`${campo}SendZ`], dhg);
      m[campo] = val;
      const elRad = document.getElementById(`txMetaMet${prefixo}Radio`);
      if (elRad) elRad.value = dhg;
      const el = document.getElementById(`txMetaMet${prefixo}`);
      if (el) el.value = val;
      if (state.passagem?.systems) state.passagem.systems['PORT'] = 'ENVIADO';
      tocarSomConfirmacao();
      salvarEstado();
      if (typeof registrarDiaAtualNoLivroSubMoura === 'function') registrarDiaAtualNoLivroSubMoura();
      mostrarToast(`📻 PORT ${prefixo} (DHG Rádio) carimbado: ${dhg}!`);
      agendarVerificacaoAtrasoTx(`${campo}_radio`, dhg, true);
    }
    if (typeof window !== 'undefined') {
      window.atualizarPortDualSMM = atualizarPortDualSMM;
      window.carimbarDhgRadioPortSMM = carimbarDhgRadioPortSMM;
    }
    function parseLegadoSafetyTexto(txt) {
      const res = { snHora: '', snId: '', irHora: '', irId: '', irKb: '' };
      if (!txt) return res;
      const s = String(txt);
      const parts = s.split(/IRIDIUM/i);
      const snPart = parts[0] || '';
      const irPart = parts[1] || '';
      const snTime = snPart.match(/(?:19:30|07:30)\s*[-–]\s*\(?(\d{2}:\d{2})Z?\)?/i);
      if (snTime) res.snHora = snTime[1];
      const snId = snPart.match(/\(([^)]+)\)/);
      if (snId && !/^\d{2}:\d{2}Z?$/i.test(snId[1].trim())) res.snId = snId[1].trim();
      else {
        const trailing = snPart.match(/\)\s*([0-9A-Za-z_]+)/);
        if (trailing) res.snId = trailing[1].trim();
      }
      if (irPart) {
        const irTime = irPart.match(/\(?(\d{2}:\d{2})Z?\)?/);
        if (irTime) res.irHora = irTime[1];
        const irId = irPart.match(/\(([^)]+)\)/);
        if (irId && !/^\d{2}:\d{2}Z?$/i.test(irId[1].trim())) res.irId = irId[1].trim();
        else {
          const irAfter = irPart.match(/\)\s*([0-9A-Za-z_]+)/);
          if (irAfter) res.irId = irAfter[1].trim();
        }
        const irKb = irPart.match(/(\d+(?:[.,]\d+)?)\s*KB/i);
        if (irKb) res.irKb = irKb[1];
      }
      return res;
    }

    function garantirSafetyData() {
      if (!state.txMeta) state.txMeta = {};
      if (!state.txMeta.delayReasons || typeof state.txMeta.delayReasons !== 'object') state.txMeta.delayReasons = {};
      if (!Array.isArray(state.txMeta.avisosTxList)) state.txMeta.avisosTxList = [];
      ['1930', '0730'].forEach(slot => {
        const key = `safety${slot}Data`;
        const cur = state.txMeta[key];
        const vazio = !cur || (!cur.snHora && !cur.snTrm && !cur.snId && !cur.snEgc && !cur.irHora && !cur.irTrm && !cur.irId && !cur.irKb);
        if (!cur || typeof cur !== 'object') {
          state.txMeta[key] = Object.assign({ snTrm: '', snEgc: '', irTrm: '' }, parseLegadoSafetyTexto(state.txMeta[`safety${slot}`]));
        } else if (vazio && state.txMeta[`safety${slot}`]) {
          state.txMeta[key] = Object.assign({ snTrm: '', snEgc: '', irTrm: '' }, parseLegadoSafetyTexto(state.txMeta[`safety${slot}`]));
        } else {
          state.txMeta[key] = {
            snHora: cur.snHora || '',
            snTrm: cur.snTrm || '',
            snId: cur.snId || '',
            snEgc: cur.snEgc || '',
            irHora: cur.irHora || '',
            irTrm: cur.irTrm || '',
            irId: cur.irId || '',
            irKb: cur.irKb || ''
          };
        }
      });
      return { '1930': state.txMeta.safety1930Data, '0730': state.txMeta.safety0730Data };
    }

    function formatarTextoSafetyIridium(slot, d) {
      const pref = slot === '1930' ? '19:30' : '07:30';
      const snHora = String(d?.snHora || '').trim();
      const snId = String(d?.snId || '').trim();
      const irHora = String(d?.irHora || '').trim();
      const irId = String(d?.irId || '').trim();
      const kb = String(d?.irKb || '').trim().replace(/\s*kb$/i, '');
      const l1 = (snHora || snId) ? `${pref} – ${snHora || '--:--'}${snId ? ` (${snId})` : ''}` : '';
      const l2 = (irHora || irId || kb) ? `IRIDIUM – ${irHora || '--:--'}${irId ? ` (${irId})` : ''}${kb ? ` ${kb}KB` : ''}` : '';
      return [l1, l2].filter(Boolean).join('\n');
    }

    function atualizarPreviaSafety(slot, d) {
      const pref = slot === '1930' ? '19:30' : '07:30';
      const el = document.getElementById(`txSafety${slot}Preview`);
      if (!el) return;
      const txt = formatarTextoSafetyIridium(slot, d);
      el.textContent = txt || `${pref} – —\nIRIDIUM – —`;
    }

    function atualizarCampoSafety(slot, campo, val) {
      const d = garantirSafetyData()[slot];
      const timeCampos = new Set(['snHora', 'snTrm', 'irHora', 'irTrm']);
      d[campo] = timeCampos.has(campo) ? String(val || '').trim() : String(val || '');
      state.txMeta[`safety${slot}`] = formatarTextoSafetyIridium(slot, d);
      atualizarPreviaSafety(slot, d);
      salvarEstado();
      if (typeof registrarDiaAtualNoLivroSubMoura === 'function') registrarDiaAtualNoLivroSubMoura();
      if (campo === 'snHora' || campo === 'irHora') {
        agendarVerificacaoAtrasoTx((campo === 'snHora' ? 'sn' : 'ir') + slot, d[campo], false);
      }
    }

    function carimbarSafetyIridium(slot, tipo) {
      const z = formatTimeZulu(new Date());
      const hhmm = z.replace('Z', '');
      const d = garantirSafetyData()[slot];
      const fieldKey = tipo === 'sn' ? 'snHora' : 'irHora';
      const trmKey = tipo === 'sn' ? 'snTrm' : 'irTrm';
      d[fieldKey] = hhmm;
      if (!String(d[trmKey] || '').trim()) d[trmKey] = slot === '1930' ? '19:30' : '07:30';
      state.txMeta[`safety${slot}`] = formatarTextoSafetyIridium(slot, d);

      // Sincroniza automaticamente a etapa correspondente no Meteoromarinha e Passagem
      const targetRoundId = slot === '1930' ? 'mm_12z' : 'mm_00z';
      const targetStepId = tipo === 'sn' ? 'safetynet' : 'iridium';
      const round = (state.mmRounds || []).find(r => r.id === targetRoundId || (slot === '1930' ? r.name?.includes('12Z') : r.name?.includes('00Z')));
      if (round && round.checks) {
        round.checks[targetStepId] = { done: true, at: z };
      }
      if (state.passagem?.systems) {
        state.passagem.systems[tipo === 'sn' ? 'SAFETYNET' : 'IRIDIUM'] = 'ENVIADO';
      }

      tocarSomConfirmacao();
      salvarEstado();
      if (typeof registrarDiaAtualNoLivroSubMoura === 'function') registrarDiaAtualNoLivroSubMoura();
      renderizarTudo();
      const labelSlot = slot === '1930' ? '19:30' : '07:30';
      const labelTipo = tipo === 'sn' ? 'SafetyNET' : 'Iridium';
      mostrarToast(`🛰️ ${labelTipo} ${labelSlot} carimbado às ${hhmm}Z — digite o ID${tipo === 'ir' ? ' e KB' : ''}!`);
      const evLate = avaliarAtrasoCampoTx(tipo + slot, hhmm);
      if (evLate.late) {
        agendarVerificacaoAtrasoTx(tipo + slot, hhmm, true);
      } else {
        const idFocus = tipo === 'sn' ? `txSn${slot}Id` : `txIr${slot}Id`;
        setTimeout(() => document.getElementById(idFocus)?.focus(), 40);
      }
    }

    function carimbarRioRadio(rodada) {
      const z = formatTimeZulu(new Date());
      const cur = String(state.txMeta.rioRadio || '').trim();
      const novaLinha = `${rodada}: ${z}`;
      const re = new RegExp(`^${rodada}\\s*:.*$`, 'im');
      if (!cur) state.txMeta.rioRadio = novaLinha;
      else if (re.test(cur)) state.txMeta.rioRadio = cur.replace(re, novaLinha);
      else state.txMeta.rioRadio = `${cur}\n${novaLinha}`;
      const el = document.getElementById('txMetaRioRadio');
      if (el) el.value = state.txMeta.rioRadio;
      tocarSomConfirmacao();
      salvarEstado();
      mostrarToast(`📻 Rio Rádio ${rodada} carimbado às ${z}!`);
    }

    function zerarHorariosTransmissoes() {
      abrirConfirmacao('🔄 Zerar Horários de Transmissão', 'Deseja zerar todos os horários de envio (E-mail, RECIM, Recibo e Meteoromarinha) do dia atual?', () => {
        state.bpmes.forEach(b => { b.emailTimeZ = ''; b.recimTimeZ = ''; b.secomDateTime = ''; });
        state.txMeta = {
          met12: '', met18: '', met00: '',
          met12SendZ: '', met12RadioDhg: '',
          met18SendZ: '', met18RadioDhg: '',
          met00SendZ: '', met00RadioDhg: '',
          safety1930: '', safety0730: '',
          safety1930Data: { snHora: '', snTrm: '', snId: '', snEgc: '', irHora: '', irTrm: '', irId: '', irKb: '' },
          safety0730Data: { snHora: '', snTrm: '', snId: '', snEgc: '', irHora: '', irTrm: '', irId: '', irKb: '' },
          avisosTxList: [],
          delayReasons: {},
          rioRadio: '', avisos: 'NIL.'
        };
        txDelayLastPrompted = {};
        salvarEstado();
        if (typeof registrarDiaAtualNoLivroSubMoura === 'function') registrarDiaAtualNoLivroSubMoura();
        renderizarTudo(); mostrarToast('🔄 Horários de transmissão zerados.');
      }, 'Zerar Horários', true);
    }

    function renderizarTransmissoes() {
      document.getElementById('txDateInput').value = state.txDate || formatDateISO(new Date());
      const m = garantirPortDualDataSMM();
      const sd = garantirSafetyData();
      [
        ['txMetaMet12', m.met12], ['txMetaMet18', m.met18], ['txMetaMet00', m.met00],
        ['txMetaMet12Send', m.met12SendZ], ['txMetaMet12Radio', m.met12RadioDhg],
        ['txMetaMet18Send', m.met18SendZ], ['txMetaMet18Radio', m.met18RadioDhg],
        ['txMetaMet00Send', m.met00SendZ], ['txMetaMet00Radio', m.met00RadioDhg],
        ['txMetaRioRadio', m.rioRadio], ['txMetaAvisos', m.avisos]
      ].forEach(([id, v]) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v || ''; });
      ['1930', '0730'].forEach(slot => {
        const d = sd[slot];
        [
          [`txSn${slot}Hora`, d.snHora],
          [`txSn${slot}Trm`, d.snTrm],
          [`txSn${slot}Id`, d.snId],
          [`txSn${slot}Egc`, d.snEgc],
          [`txIr${slot}Hora`, d.irHora],
          [`txIr${slot}Trm`, d.irTrm],
          [`txIr${slot}Id`, d.irId],
          [`txIr${slot}Kb`, d.irKb]
        ].forEach(([id, v]) => {
          const el = document.getElementById(id);
          if (el && document.activeElement !== el) el.value = v || '';
        });
        atualizarPreviaSafety(slot, d);
      });
      if (typeof renderizarLotesAvisosTransmissoes === 'function') renderizarLotesAvisosTransmissoes();
      atualizarIndicadoresAtrasoTx();

      const lista = state.bpmes.filter(b => b.inControl && bpmeAtivaNoDiaSMM(b, state.txDate));
      const prontos = lista.filter(bpmeEstaConcluida).length;
      const secom = lista.filter(b => canalUsaRecim(b.canal) && b.recimTimeZ && !b.secomDateTime.trim()).length;
      document.getElementById('txKpiPill').textContent = `${prontos}/${lista.length}`;
      document.getElementById('txSecomPill').textContent = `${secom} SECOM`;

      const tbody = document.getElementById('txTableBody');
      if (!lista.length) { tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state">Nenhuma BPME marcada para o Controle de Transmissões.</div></td></tr>`; return; }

      tbody.innerHTML = lista.map((b, i) => {
        const usaE = canalUsaEmailOuSite(b.canal), usaR = canalUsaRecim(b.canal);
        const isRes = (b.sigilo || 'OST').toUpperCase() === 'RES';
        const resStyle = isRes ? 'color:var(--danger);font-weight:800;' : '';
        const vs = avaliarValidadeBpme(b.termino);
        const trCls = vs === 'expired' ? 'row-expired' : vs === 'ending' ? 'row-ending' : '';
        const ult24Tag = vs === 'ending' ? ' <span class="badge badge-danger" style="font-size:0.64rem;">⚠️ ÚLTIMO ENVIO (SÓ 24h)</span>' : '';
        return `<tr class="${trCls}">
          <td style="text-align:center;font-weight:800;">${i + 1}</td>
          <td style="${resStyle}"><strong>${escapeHtml(b.sol)}</strong>${ult24Tag}</td>
          <td style="text-align:center;"><span class="badge ${isRes ? 'badge-danger' : 'badge-muted'}">${escapeHtml(b.sigilo || 'OST')}</span></td>
          <td style="${resStyle}">${escapeHtml(b.canal)}</td>
          <td style="text-align:center;">${usaE ? `<div style="display:flex;gap:3px;justify-content:center;"><input class="inline-input mono" style="width:74px;text-align:center;" data-bpme-id="${escJsAttrSMM(b.id)}" data-bpme-field="emailTimeZ" data-smm-time="hhmmz" inputmode="numeric" maxlength="6" value="${escapeHtml(b.emailTimeZ)}" placeholder="16:44Z" oninput="atualizarCampoBpme('${escJsAttrSMM(b.id)}','emailTimeZ',this.value,this)" /><button class="btn btn-xs btn-warn" onclick="registrarEnvioBpme('${escJsAttrSMM(b.id)}','emailTimeZ')">Z</button></div>` : '—'}</td>
          <td style="text-align:center;">${usaR ? `<div style="display:flex;gap:3px;justify-content:center;"><input class="inline-input mono" style="width:74px;text-align:center;" data-bpme-id="${escJsAttrSMM(b.id)}" data-bpme-field="recimTimeZ" data-smm-time="hhmmz" inputmode="numeric" maxlength="6" value="${escapeHtml(b.recimTimeZ)}" placeholder="16:44Z" oninput="atualizarCampoBpme('${escJsAttrSMM(b.id)}','recimTimeZ',this.value,this)" /><button class="btn btn-xs btn-info" onclick="registrarEnvioBpme('${escJsAttrSMM(b.id)}','recimTimeZ')">Z</button></div>` : '—'}</td>
          <td>${usaR ? `<input class="inline-input mono secom-tx-input" style="min-width:168px;width:100%;font-size:0.78rem;" data-bpme-id="${escJsAttrSMM(b.id)}" data-bpme-field="secomDateTime" maxlength="17" value="${escapeHtml(b.secomDateTime)}" placeholder="${placeholderReciboSecom()}" title="Somente prefixo O (Oscar), I (Índia), P (Papa) ou R (Romeu) + DDHHMMZ/MMM/AAAA" oninput="atualizarCampoBpme('${escJsAttrSMM(b.id)}','secomDateTime',this.value,this)" onblur="validarBlurReciboSecom(this)" />` : '—'}</td>
          <td style="text-align:center;white-space:nowrap;"><button class="btn btn-xs btn-ghost" onclick="abrirModalBpme('${b.id}')">✏️</button><button class="btn btn-xs btn-ghost" onclick="excluirBpme('${b.id}')">🗑️</button></td>
        </tr>`;
      }).join('');
    }

    // Layout 100% fiel ao documento original CONTROLE DE TRANSMISSÕES (20dez2026.odt — sem coluna OF!)
    function gerarHtmlDocTransmissoes(emBranco) {
      const lista = state.bpmes.filter(b => b.inControl && bpmeAtivaNoDiaSMM(b, state.txDate)), m = state.txMeta || {};
      return `<div class="tx-a4-print-wrap">
        <table border="1" cellspacing="0" cellpadding="4" style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif;font-size:8.3pt;color:#000;">
          <thead>
            <tr style="background:#595959;color:#ffffff;">
              <th colspan="6" style="text-align:center;font-weight:bold;padding:6px;border:1px solid #000;background:#595959;color:#fff;">CONTROLE DE TRANSMISSÃO DO METEOROMARINHA E PREVISÕES ESPECIAIS (HORÁRIO HMG)</th>
              <th colspan="2" style="text-align:center;font-weight:bold;padding:6px;border:1px solid #000;background:#595959;color:#fff;">DATA: ${formatDateBR(state.txDate)}</th>
            </tr>
            <tr style="background:#b7b7b7;color:#000;">
              <th rowspan="2" style="width:30px;text-align:center;border:1px solid #000;background:#b7b7b7;">NR</th>
              <th rowspan="2" style="text-align:center;border:1px solid #000;background:#b7b7b7;">PME</th>
              <th rowspan="2" style="width:44px;text-align:center;border:1px solid #000;background:#b7b7b7;">SIGILO</th>
              <th rowspan="2" style="width:54px;text-align:center;border:1px solid #000;background:#b7b7b7;">PRODUTO</th>
              <th rowspan="2" style="text-align:center;border:1px solid #000;background:#b7b7b7;">CANAL DE TRANSMISSÃO</th>
              <th colspan="2" style="text-align:center;border:1px solid #000;background:#b7b7b7;">HORÁRIOS</th>
              <th style="text-align:center;border:1px solid #000;background:#b7b7b7;">DATA-HORA</th>
            </tr>
            <tr style="background:#b7b7b7;color:#000;">
              <th style="width:62px;text-align:center;border:1px solid #000;background:#b7b7b7;">E-MAIL</th>
              <th style="width:62px;text-align:center;border:1px solid #000;background:#b7b7b7;">RECIM</th>
              <th style="width:138px;text-align:center;border:1px solid #000;background:#b7b7b7;">RECIBO RECIM</th>
            </tr>
          </thead>
          <tbody>${lista.map((b, i) => {
            const isRes = (b.sigilo || 'OST').toUpperCase() === 'RES';
            const st = isRes ? 'color:#c00000;font-weight:bold;' : '';
            return `<tr>
              <td style="text-align:center;border:1px solid #000;">${i + 1}</td>
              <td style="border:1px solid #000;${st}">${escapeHtml(b.sol)}</td>
              <td style="text-align:center;border:1px solid #000;${st}">${escapeHtml(b.sigilo || 'OST')}</td>
              <td style="text-align:center;border:1px solid #000;${st}">PME</td>
              <td style="border:1px solid #000;${st}">${escapeHtml(b.canal)}</td>
              <td style="text-align:center;border:1px solid #000;">${canalUsaEmailOuSite(b.canal) ? (emBranco ? '' : escapeHtml(b.emailTimeZ)) : '-'}</td>
              <td style="text-align:center;border:1px solid #000;">${canalUsaRecim(b.canal) ? (emBranco ? '' : escapeHtml(b.recimTimeZ)) : '-'}</td>
              <td style="text-align:center;border:1px solid #000;">${canalUsaRecim(b.canal) ? (emBranco ? '' : escapeHtml(b.secomDateTime)) : '-'}</td>
            </tr>`;
          }).join('')}</tbody>
        </table>
        <table border="1" cellspacing="0" cellpadding="4" style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif;font-size:8pt;color:#000;margin-top:0;">
          <tr style="background:#595959;color:#ffffff;">
            <th style="width:12%;border:1px solid #000;background:#595959;color:#fff;">ATÉ 17:30Z</th>
            <th style="width:12%;border:1px solid #000;background:#595959;color:#fff;">ATÉ 23:30Z</th>
            <th style="width:12%;border:1px solid #000;background:#595959;color:#fff;">ATÉ 05:30Z</th>
            <th style="width:26%;border:1px solid #000;background:#595959;color:#fff;">SAFETYNET–ENTRE 19:25Z E 19:30Z</th>
            <th style="width:26%;border:1px solid #000;background:#595959;color:#fff;">SAFETYNET–ENTRE 07:25 E 07:30Z</th>
            <th style="width:12%;border:1px solid #000;background:#595959;color:#fff;">AVISOS</th>
          </tr>
          <tr>
            <td style="border:1px solid #000;vertical-align:top;">${emBranco ? '12 –' : escapeHtml(m.met12 || '12 –')}</td>
            <td style="border:1px solid #000;vertical-align:top;">${emBranco ? '18 –' : escapeHtml(m.met18 || '18 –')}</td>
            <td style="border:1px solid #000;vertical-align:top;">${emBranco ? '00 –' : escapeHtml(m.met00 || '00 –')}</td>
            <td style="border:1px solid #000;vertical-align:top;">${emBranco ? '19:30 –<br/>IRIDIUM –' : escapeHtml(m.safety1930 || '19:30 –\nIRIDIUM –').replace(/\n/g, '<br/>')}</td>
            <td style="border:1px solid #000;vertical-align:top;">${emBranco ? '07:30 –<br/>IRIDIUM –' : escapeHtml(m.safety0730 || '07:30 –\nIRIDIUM –').replace(/\n/g, '<br/>')}</td>
            <td style="border:1px solid #000;text-align:center;vertical-align:middle;font-weight:bold;">${emBranco ? '' : escapeHtml(m.avisos || 'NIL.')}</td>
          </tr>
        </table></div>`;
    }
    function baixarDocTransmissoes(emBranco, dateOverrideIso = '') {
      try {
        const dataAlvo = String(dateOverrideIso || state.txDate || '').trim() || state.txDate;
        if (typeof gerarBlobOdtTransmissoesNativoSMM === 'function') {
          const blob = gerarBlobOdtTransmissoesNativoSMM(Boolean(emBranco), dataAlvo);
          const nome = `controle-transmissoes-${dataAlvo}${emBranco ? '-radio' : '-preenchido'}.odt`;
          if (baixarBlobGenerico(nome, blob)) {
            mostrarToast(`📝 Controle de Transmissões (${nome}) baixado em .ODT!`);
          }
          return;
        }
        const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="UTF-8"></head><body>${gerarHtmlDocTransmissoes(emBranco)}</body></html>`;
        baixarArquivo(`controle-transmissoes-${dataAlvo}${emBranco ? '-radio' : '-preenchido'}.doc`, doc, 'application/msword');
      } catch (err) {
        mostrarToast('❌ Erro ao gerar Controle de Transmissões (.ODT): ' + (err?.message || err));
      }
    }
    function imprimirTransmissoes(emBranco) { document.getElementById('printArea').innerHTML = gerarHtmlDocTransmissoes(emBranco); window.print(); }
    function copiarResumoTransmissoes() {
      const lista = state.bpmes.filter(b => b.inControl && bpmeAtivaNoDiaSMM(b, state.txDate)), m = state.txMeta || {};
      copiarTexto([
        `CONTROLE DE TRANSMISSÕES SMM — ${formatDateBR(state.txDate)}`,
        ...lista.map((b, i) => `${i + 1}. ${b.sol} (${b.canal}) | E-mail: ${b.emailTimeZ || '-'} | RECIM: ${b.recimTimeZ || '-'} | SECOM: ${b.secomDateTime || '-'}`),
        `PORT: ${m.met12 || '-'} / ${m.met18 || '-'} / ${m.met00 || '-'} | SafetyNET/Iridium: ${m.safety1930 || '-'} / ${m.safety0730 || '-'} | Avisos: ${m.avisos || 'NIL.'}`
      ].join('\n'), '📋 Copiado para o Zimbra!');
    }

    /* -------------------------------------------------------------------------
       13. PASSAGEM DE SERVIÇO A4 & PDF UNIFICADO + NOVAS ESCALAS MENSAIS
       ------------------------------------------------------------------------- */
    function atualizarEquipePassagem(c, v) { state.passagem[c] = v; if (c === 'dateStart' || c === 'dateEnd') aplicarEscalaNoObjeto(state); salvarEstado(); renderizarPassagem(); }
    function atualizarNotaPassagem(c, v) {
      state.passagem[c] = v;
      if (c === 'obsDia') { state.serviceNotes = v; const n = document.getElementById('serviceNotes'); if (n && document.activeElement !== n) n.value = v; }
      salvarEstado();
      if (c === 'obsDia' || c === 'atrasos' || c === 'ordensPerm') sincronizarCampoFNaFolhaA4SMM();
      else regenerarFolhaPassagemA4(false);
    }
    function puxarEquipeDaEscala() { aplicarEscalaNoObjeto(state); salvarEstado(); renderizarPassagem(); mostrarToast('⚡ Equipes atualizadas!'); }
    function restaurarEscalaDez2026() {
      abrirConfirmacao('↻ Recarregar Escala Dezembro/2026', 'Deseja restaurar a tabela oficial da escala de Dezembro/2026?', () => {
        state.schedule = JSON.parse(JSON.stringify(DEFAULT_SCHEDULE_DEZ_2026));
        aplicarEscalaNoObjeto(state); salvarEstado(); renderizarPassagem();
        mostrarToast('📅 Escala de Dezembro/2026 recarregada!');
      }, 'Recarregar', false);
    }
    function adicionarLinhaEscala() {
      const last = state.schedule[state.schedule.length - 1];
      let nextIso = formatDateISO(new Date());
      if (last?.date) { const d = new Date(last.date + 'T12:00:00'); d.setDate(d.getDate() + 1); nextIso = formatDateISO(d); }
      state.schedule.push({ date: nextIso, noite: '', dia: '', op: '', prev: '' });
      state.schedule.sort((a, b) => a.date.localeCompare(b.date));
      salvarEstado(); popularFiltroMesesEscala(); renderizarTabelaEscala();
    }
    function atualizarLinhaEscala(dk, c, v) { const r = state.schedule.find(x => x.date === dk); if (r) { r[c] = v; salvarEstado(); } }
    function removerLinhaEscala(dk) { state.schedule = state.schedule.filter(x => x.date !== dk); salvarEstado(); popularFiltroMesesEscala(); renderizarTabelaEscala(); }

    function processarNovaEscalaColada() {
      const raw = document.getElementById('scaleQuickPaste').value.trim();
      if (!raw) { mostrarToast('⚠️ Cole os dados da nova escala no campo acima.'); return; }
      const defaultYear = parseInt(document.getElementById('scaleImportYear').value, 10) || new Date().getFullYear();
      const mode = document.getElementById('scaleImportMode').value;
      const parsed = [];
      const rankRe = /((?:[123]º?SG-[A-Z]{2}|CB-[A-Z]{2}|MN-[A-Z]{2}|SO-[A-Z]{2})\s+[A-ZÀ-Ú]+(?:\s+[A-ZÀ-Ú]+)?\*?)/gi;
      const offRe = /((?:CT|1T|2T|CC|CF)\s*\([A-Z]+\)\s+[A-ZÀ-Ú]+(?:\s+[A-ZÀ-Ú]+)?)/gi;

      raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(line => {
        if (line.includes(';') || line.includes('\t')) {
          const p = (line.includes('\t') ? line.split('\t') : line.split(';')).map(x => x.trim());
          const dm = p[0].match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
          if (!dm) return;
          let y = dm[3] ? parseInt(dm[3], 10) : defaultYear; if (y < 100) y += 2000;
          parsed.push({ date: `${y}-${pad2(parseInt(dm[2], 10))}-${pad2(parseInt(dm[1], 10))}`, noite: p[1] || '', dia: p[2] || '', op: p[3] || '', prev: p[4] || '' });
          return;
        }
        const dm = line.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
        if (!dm) return;
        let y = dm[3] ? parseInt(dm[3], 10) : defaultYear; if (y < 100) y += 2000;
        const iso = `${y}-${pad2(parseInt(dm[2], 10))}-${pad2(parseInt(dm[1], 10))}`;
        const offs = line.match(offRe);
        if (offs && offs.length) { parsed.push({ date: iso, prev: offs.slice(0, 2).map(x => x.trim()).join(' / ') }); return; }
        const prs = line.match(rankRe);
        if (prs && prs.length >= 2) parsed.push({ date: iso, noite: prs[0].trim(), dia: prs[1].trim(), op: (prs[2] || '').trim() });
      });

      if (!parsed.length) { mostrarToast('⚠️ Formato não reconhecido — verifique as datas.'); return; }
      if (mode === 'replace') state.schedule = [];
      parsed.forEach(nr => {
        const ex = state.schedule.find(r => r.date === nr.date);
        if (ex) { if (nr.noite) ex.noite = nr.noite; if (nr.dia) ex.dia = nr.dia; if (nr.op) ex.op = nr.op; if (nr.prev) ex.prev = nr.prev; }
        else state.schedule.push({ date: nr.date, noite: nr.noite || '', dia: nr.dia || '', op: nr.op || '', prev: nr.prev || '' });
      });
      state.schedule.sort((a, b) => a.date.localeCompare(b.date));
      aplicarEscalaNoObjeto(state);
      registrarLog(`Nova escala importada (${parsed.length} dias).`);
      salvarEstado(); document.getElementById('scaleQuickPaste').value = '';
      popularFiltroMesesEscala(); renderizarPassagem(); mostrarToast(`✅ ${parsed.length} dia(s) importado(s)!`);
    }

    function popularFiltroMesesEscala() {
      const sel = document.getElementById('scaleMonthFilter'); if (!sel) return;
      const prev = sel.value, meses = [...new Set((state.schedule || []).map(r => (r.date || '').slice(0, 7)).filter(Boolean))].sort();
      const nm = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      sel.innerHTML = `<option value="ALL">Todos (${state.schedule.length}d)</option>` + meses.map(ym => {
        const [y, m] = ym.split('-');
        return `<option value="${ym}">${nm[parseInt(m, 10) - 1]}/${y} (${state.schedule.filter(r => r.date.startsWith(ym)).length}d)</option>`;
      }).join('');
      if (prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
    }

    function renderizarTabelaEscala() {
      const tbody = document.getElementById('scheduleTableBody'), mf = document.getElementById('scaleMonthFilter')?.value || 'ALL', hoje = state.passagem.dateStart;
      tbody.innerHTML = (state.schedule || []).filter(r => mf === 'ALL' || r.date.startsWith(mf)).map((r, i) => `
        <tr style="${r.date === hoje ? 'background:var(--accent-soft);' : ''}">
          <td style="text-align:center;">${r.date === hoje ? '⭐' : i + 1}</td>
          <td><input class="inline-input mono" style="width:112px;" type="date" value="${escapeHtml(r.date)}" onchange="atualizarLinhaEscala('${r.date}','date',this.value)" /></td>
          <td><input class="inline-input" value="${escapeHtml(r.noite)}" oninput="atualizarLinhaEscala('${r.date}','noite',this.value)" /></td>
          <td><input class="inline-input" value="${escapeHtml(r.dia)}" oninput="atualizarLinhaEscala('${r.date}','dia',this.value)" /></td>
          <td><input class="inline-input" value="${escapeHtml(r.op)}" oninput="atualizarLinhaEscala('${r.date}','op',this.value)" /></td>
          <td><input class="inline-input" value="${escapeHtml(r.prev)}" oninput="atualizarLinhaEscala('${r.date}','prev',this.value)" /></td>
          <td><button class="btn btn-xs btn-ghost" onclick="removerLinhaEscala('${r.date}')">🗑️</button></td>
        </tr>`).join('');
    }

    // PDF ÚNICO UNIFICADO DA ESCALA (SINCRONIZADO EM TEMPO REAL COM TODOS OS PCs VIA SUPABASE!)
    function base64ParaBlobUrl(b64, mime = 'application/pdf') {
      const bin = atob(b64);
      const len = bin.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
      return URL.createObjectURL(new Blob([bytes], { type: mime }));
    }

    async function handlePdfUploadUnico(ev) {
      const f = ev.target.files[0]; if (!f) return;
      if (f.size > 3.5 * 1024 * 1024) {
        mostrarToast('⚠️ Arquivo PDF acima de 3,5 MB — anexe uma versão compactada para sincronizar entre todos os PCs.');
        ev.target.value = '';
        return;
      }
      if (sessionPdfEscala?.url) URL.revokeObjectURL(sessionPdfEscala.url);
      let ab = null;
      try { ab = await f.arrayBuffer(); } catch (_) {}
      const rawBytes = ab ? new Uint8Array(ab) : null;
      sessionPdfEscala = {
        name: f.name,
        url: URL.createObjectURL(f),
        rawBytes,
        uploadedBy: obterPerfilChat().name || cloudSyncCfg?.terminal || 'Este PC',
        uploadedAt: new Date().toISOString()
      };
      renderizarPdfEscalaUnico();
      mostrarToast(`📎 PDF "${f.name}" anexado — enviando para todos os PCs e lendo militares...`);

      // Converte para base64 e envia para public.smm_shared_docs no Supabase para todos os PCs verem!
      const uploadPromise = (async () => {
        try {
          if (ab && typeof arrayBufferParaBase64 === 'function') {
            const b64 = arrayBufferParaBase64(ab);
            if (b64) return await enviarPdfEscalaParaNuvem(f.name, f.type || 'application/pdf', b64);
          }
          const b64Reader = await new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = () => {
              const res = String(reader.result || '');
              resolve(res.includes(',') ? res.split(',')[1] : res);
            };
            reader.onerror = () => resolve('');
            reader.readAsDataURL(f);
          });
          if (b64Reader) await enviarPdfEscalaParaNuvem(f.name, f.type || 'application/pdf', b64Reader);
        } catch (_) {}
      })();

      const extractPromise = (typeof extrairEscalaDoPdfAnexadoAtualSMM === 'function')
        ? extrairEscalaDoPdfAnexadoAtualSMM({ rawBytes, fileName: f.name, fromUpload: true }).catch(() => null)
        : Promise.resolve(null);

      await Promise.all([uploadPromise, extractPromise]);
      ev.target.value = '';
    }
    function abrirPdfModalUnico() {
      if (!sessionPdfEscala) return;
      document.getElementById('pdfModalTitle').textContent = `📄 ${sessionPdfEscala.name}`;
      document.getElementById('pdfModalIframe').src = sessionPdfEscala.url;
      document.getElementById('pdfModalOpenLink').href = sessionPdfEscala.url;
      document.getElementById('pdfViewBackdrop').classList.add('open');
    }
    function fecharModalPdf() { document.getElementById('pdfModalIframe').src = ''; fecharModal('pdfViewBackdrop'); }
    function renderizarPdfEscalaUnico() {
      const metaEl = document.getElementById('pdfEscalaMeta');
      if (metaEl) {
        metaEl.textContent = sessionPdfEscala
          ? `${sessionPdfEscala.name}${sessionPdfEscala.uploadedBy ? ` (enviado por ${sessionPdfEscala.uploadedBy})` : ''}`
          : 'Nenhum anexado';
      }
      const actEl = document.getElementById('pdfEscalaActions');
      if (actEl) {
        actEl.innerHTML = sessionPdfEscala
          ? `<button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="if(typeof extrairEscalaDoPdfAnexadoAtualSMM==='function')extrairEscalaDoPdfAnexadoAtualSMM({manual:true})" title="Ler Previsores e Praças deste PDF e preencher Passagem, Escalas, Checklist e SITREP">⚡ Ler Militares do PDF</button><button type="button" class="btn btn-xs btn-info" onclick="abrirPdfModalUnico()">👁️ Abrir PDF</button><button type="button" class="btn btn-xs" onclick="document.getElementById('pdfUploadUnico').click()">Trocar PDF</button>`
          : `<button type="button" class="btn btn-xs btn-primary" onclick="document.getElementById('pdfUploadUnico').click()">📎 Anexar PDF da Escala</button>`;
      }
    }

    function atualizarSistemaPassagem(id, v) { state.passagem.systems[id] = v; salvarEstado(); renderizarSistemasPassagem(); regenerarFolhaPassagemA4(false); }
    function adicionarAtalhoAtraso(txt) {
      const a = (state.passagem.atrasos || '').trim();
      state.passagem.atrasos = a ? `${a}\n• ${txt}` : `• ${txt}`;
      document.getElementById('psAtrasosInput').value = state.passagem.atrasos;
      salvarEstado(); regenerarFolhaPassagemA4(false);
    }

    function abrirAbaAvarias() {
      trocarAbaPrincipal('passagem');
      const btnNotas = document.querySelector('.ps-subtab[data-psub="notas"]');
      trocarSubAbaPassagem('notas', btnNotas);
    }

    function getAvariasVencidas() {
      const hoje = formatDateISO(new Date());
      return (state.passagem?.avariasList || []).filter(a => a.dueDate && a.dueDate <= hoje);
    }

    function adicionarAvaria() {
      const descEl = document.getElementById('avariaDescInput');
      const dtEl = document.getElementById('avariaDueDateInput');
      const desc = (descEl.value || '').trim();
      const dueDate = (dtEl.value || '').trim();
      if (!desc) { mostrarToast('⚠️ Informe o equipamento e a descrição da avaria.'); descEl.focus(); return; }
      if (!dueDate) { mostrarToast('⚠️ A data de previsão/verificação é obrigatória (se não souber, defina uma data futura para conferir).'); dtEl.focus(); return; }
      if (!Array.isArray(state.passagem.avariasList)) state.passagem.avariasList = [];
      state.passagem.avariasList.push({
        id: 'av_' + Date.now(),
        desc,
        dueDate,
        createdAt: formatDateISO(new Date())
      });
      descEl.value = '';
      dtEl.value = formatDateISO(new Date(Date.now() + 3 * 86400000));
      registrarLog(`Avaria registrada (Campo E): ${desc} [verificar até ${formatDateBR(dueDate)}]`);
      salvarEstado();
      renderizarTudo();
      mostrarToast(`🛠️ Avaria registrada com verificação obrigatória em ${formatDateBR(dueDate)}!`);
    }

    function marcarAvariaSanada(id) {
      const av = (state.passagem.avariasList || []).find(a => a.id === id);
      if (!av) return;
      abrirConfirmacao('✅ Confirmar Avaria Sanada', `Confirmar que a avaria "${av.desc}" já foi sanada e removê-la do Campo E da Passagem de Serviço?`, () => {
        state.passagem.avariasList = state.passagem.avariasList.filter(a => a.id !== id);
        registrarLog(`Avaria sanada e removida (Campo E): ${av.desc}`);
        tocarSomConfirmacao();
        salvarEstado();
        renderizarTudo();
        mostrarToast('✅ Avaria marcada como sanada e removida da Passagem!');
      }, 'Confirmar Sanada', false);
    }

    function atualizarDataAvaria(id, novaData) {
      const av = (state.passagem.avariasList || []).find(a => a.id === id);
      if (!av || !novaData) return;
      av.dueDate = novaData;
      registrarLog(`Prazo de verificação de avaria atualizado: ${av.desc} → ${formatDateBR(novaData)}`);
      salvarEstado();
      renderizarTudo();
      mostrarToast(`📅 Nova data de verificação definida: ${formatDateBR(novaData)}`);
    }

    function prorrogarAvaria(id, dias) {
      const nova = formatDateISO(new Date(Date.now() + dias * 86400000));
      atualizarDataAvaria(id, nova);
    }

    function formatarHtmlAvariasCampoE() {
      const lista = state.passagem?.avariasList || [];
      if (!lista.length) return 'Sem alterações.';
      const hoje = formatDateISO(new Date());
      return lista.map(a => {
        const venc = a.dueDate && a.dueDate <= hoje;
        return `- ${escapeHtml(a.desc)} <b style="${venc ? 'background:#fef08a;color:#b91c1c;' : ''}">(Previsão/Verificação: ${formatDateBR(a.dueDate)}${venc ? ' — CONFERIR SE SANADA!' : ''})</b>`;
      }).join('<br/>');
    }

    function renderizarAvariasPassagem() {
      const listEl = document.getElementById('psAvariasList');
      const badge = document.getElementById('psAvariasCountBadge');
      const dtEl = document.getElementById('avariaDueDateInput');
      if (dtEl && !dtEl.value) dtEl.value = formatDateISO(new Date(Date.now() + 3 * 86400000));
      if (!listEl) return;
      const lista = state.passagem?.avariasList || [];
      const hoje = formatDateISO(new Date());
      const vencCount = lista.filter(a => a.dueDate && a.dueDate <= hoje).length;
      if (badge) {
        badge.textContent = vencCount ? `${lista.length} ativa(s) • ${vencCount} p/ conferir` : `${lista.length} ativa(s)`;
        badge.className = vencCount ? 'badge badge-danger' : (lista.length ? 'badge badge-warn' : 'badge badge-muted');
      }
      if (!lista.length) {
        listEl.innerHTML = `<div class="empty-state" style="margin-top:6px;padding:7px;">Nenhuma avaria ativa no Campo E (constará "Sem alterações." na Passagem).</div>`;
        return;
      }
      listEl.innerHTML = lista.map(a => {
        const venc = a.dueDate && a.dueDate <= hoje;
        return `<div class="avaria-item ${venc ? 'is-due' : ''}">
          <div style="min-width:0;flex:1;">
            <div style="font-weight:700;">${escapeHtml(a.desc)}</div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:3px;font-size:0.74rem;">
              ${venc ? `<span class="badge badge-danger">⚠️ VERIFICAR SE JÁ FOI SANADA!</span>` : `<span class="badge badge-info">📅 Verificar em ${formatDateBR(a.dueDate)}</span>`}
              <label style="color:var(--text-muted);">Nova data:
                <input type="date" class="inline-input mono" style="width:128px;padding:2px 5px;font-size:0.73rem;" value="${escapeHtml(a.dueDate)}" onchange="atualizarDataAvaria('${a.id}', this.value)" />
              </label>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0;">
            <button class="btn btn-xs btn-success" onclick="marcarAvariaSanada('${a.id}')" title="Avaria resolvida — remover da Passagem">✅ Sanada</button>
            <button class="btn btn-xs btn-warn" onclick="prorrogarAvaria('${a.id}', 3)" title="Ainda avariado — reagendar verificação para daqui a 3 dias">📅 +3 dias</button>
          </div>
        </div>`;
      }).join('');
    }

    function importarResumoChecklistParaNovidades() {
      const blocos = [];
      if (state.avisosEmitidos?.trim()) blocos.push(`Avisos de Mau Tempo emitidos: ${state.avisosEmitidos.trim()}.`);
      const cnpas = state.events.filter(e => e.type === 'alerta_cnpa');
      if (cnpas.length) blocos.push(`ALERTA CNPA EMITIDO (${cnpas.map(c => c.title).join('; ')}) — COMPARAR NO DIA SEGUINTE COM METAR SBRJ.`);
      const notas = state.events.filter(e => e.type === 'nota_imprensa');
      if (notas.length) blocos.push(`Nota à Imprensa: ${notas.map(n => n.title).join('; ')}.`);
      if (!blocos.length) blocos.push('Serviço transcorreu sem alterações.');
      const cur = (state.passagem.obsDia || '').trim();
      const novo = cur ? `${cur}\n${blocos.join('\n')}` : blocos.join('\n');
      atualizarNotaPassagem('obsDia', novo);
      document.getElementById('psObsDiaInput').value = novo;
    }

    function renderizarSistemasPassagem() {
      document.getElementById('psSystemsGrid').innerHTML = PASSAGEM_SYSTEMS.map(s => {
        const v = state.passagem.systems[s.id] || s.opts[0];
        const bad = v.includes('ATRASO') || v === 'PENDENTE' || v === 'ANORMAL' || v === 'AVARIA' || v === 'NÃO';
        return `<div class="chk-item ${bad ? 'is-delayed' : ''}">
          <span style="font-weight:600;">${escapeHtml(s.id)}</span>
          <select onchange="atualizarSistemaPassagem(${JSON.stringify(s.id).replace(/"/g, '&quot;')},this.value)">
            ${s.opts.map(o => `<option value="${o}" ${v === o ? 'selected' : ''}>${o}</option>`).join('')}
          </select>
        </div>`;
      }).join('');
      document.getElementById('psDelayShortcuts').innerHTML = DELAY_SHORTCUTS.map(d =>
        `<button class="btn btn-xs" onclick="adicionarAtalhoAtraso(${JSON.stringify(d.text).replace(/"/g, '&quot;')})">${escapeHtml(d.label)}</button>`
      ).join('');
    }

    function marcarA4EditadoManualmente() {
      const ed = document.getElementById('psA4Editor');
      state.passagem.a4ManualHtml = sanitizarHtmlPassagemA4SMM(ed ? ed.innerHTML : '');
      const db = document.getElementById('psA4DirtyBanner');
      if (db) db.style.display = 'inline-flex';
      salvarEstado();
    }

    // Folha A4 100% fiel ao modelo oficial 24.pdf do SMM!
    function gerarHtmlFolhaPassagemA4() {
      const p = state.passagem, f = state.flags;
      const refPassIso = p?.dateStart || state.serviceDate || state.txDate;
      const fixas = state.bpmes.filter(b => obterCategoriaRealBpmeSMM(b) === 'FIXA' && bpmeAtivaNoDiaSMM(b, refPassIso));
      const especiais = state.bpmes.filter(b => obterCategoriaRealBpmeSMM(b) === 'ESPECIAL' && bpmeAtivaNoDiaSMM(b, refPassIso));
      const sars = state.bpmes.filter(b => obterCategoriaRealBpmeSMM(b) === 'SAR' && bpmeAtivaNoDiaSMM(b, refPassIso));
      const bpmeAg = state.bpmes.filter(b => bpmeEstaAguardandoInicioSMM(b, refPassIso));
      const cnpas = state.events.filter(e => e.type === 'alerta_cnpa');
      const notas = state.events.filter(e => e.type === 'nota_imprensa');
      const s08t = findCis(CIS_TEMPO, f.h0800.tempo), s08d = findCis(CIS_VENTO_DIR, f.h0800.dir), s08i = findCis(CIS_VENTO_INT, f.h0800.int);
      const s13t = findCis(CIS_TEMPO, f.h1300.tempo), s13d = findCis(CIS_VENTO_DIR, f.h1300.dir), s13i = findCis(CIS_VENTO_INT, f.h1300.int);
      let seq = 0;

      const rowBpme = b => {
        seq++;
        const vs = avaliarValidadeBpme(b.termino);
        const endBg = (vs === 'ending' || vs === 'expired') ? 'background:#fff59d;font-weight:bold;' : '';
        const apVal = b.addPortal || (b.cat === 'FIXA' ? '-' : 'SIM');
        const apStyle = apVal === 'NÃO' ? 'color:#b91c1c;font-weight:bold;background:#fee2e2;' : apVal === 'SIM' ? 'color:#166534;font-weight:bold;' : '';
        return `<tr>
          <td style="text-align:center;width:24px;">${seq}</td>
          <td><b>${escapeHtml(b.sol)}</b></td>
          <td style="text-align:center;">${escapeHtml(b.inicio || '-')}</td>
          <td style="text-align:center;${endBg}">${escapeHtml(b.termino || 'ASD')}${vs === 'ending' ? '<br><span style="color:#b91c1c;font-size:7pt;">(ÚLTIMO ENVIO - SÓ 24h)</span>' : ''}</td>
          <td style="text-align:center;">${escapeHtml(b.obs || '-')}</td>
          <td style="text-align:center;width:86px;${apStyle}">${escapeHtml(apVal)}</td>
        </tr>`;
      };

      const htmlCampoF = gerarHtmlConteudoCampoFPassagemA4();

      const sysVal = id => escapeHtml(p.systems[id] || '—');
      const diurnoPassa = [p.passaAnalistaDia, p.passaOperadorDia].filter(Boolean).join(' E ') || '—';
      const diurnoAssume = [p.assumeAnalistaDia, p.assumeOperadorDia].filter(Boolean).join(' E ') || '—';

      return `
        <table style="margin-bottom:4px;">
          <tr><th colspan="6" style="background:#d9d9d9;font-size:9pt;padding:5px;">PASSAGEM DE SERVIÇO DE ${formatDateExtenso(p.dateStart)} PARA ${formatDateExtenso(p.dateEnd)}.</th></tr>
          <tr><td colspan="6" style="text-align:center;font-weight:bold;background:#f3f4f6;">DIURNO: ${escapeHtml(diurnoPassa)} / NOTURNO: ${escapeHtml(p.passaAnalistaNoite || '—')}</td></tr>
          <tr><th colspan="2">PREVISÕES ESPECIAIS FIXAS:</th><th>INÍCIO</th><th>TÉRMINO</th><th>PRODUTOS</th><th style="width:86px;">ADD AO PORTAL BPME</th></tr>
          ${fixas.length ? fixas.map(rowBpme).join('') : '<tr><td colspan="6" style="text-align:center;">—</td></tr>'}
          <tr><th colspan="2">PREVISÕES ESPECIAIS:</th><th>INÍCIO</th><th>TÉRMINO</th><th>PRODUTOS</th><th style="width:86px;">ADD AO PORTAL BPME</th></tr>
          ${especiais.length ? especiais.map(rowBpme).join('') : '<tr><td colspan="6" style="text-align:center;">NENHUMA</td></tr>'}
          ${sars.length ? `<tr><th colspan="2">SAR</th><th>INÍCIO</th><th>TÉRMINO</th><th>PRODUTOS</th><th style="width:86px;">ADD AO PORTAL BPME</th></tr>${sars.map(rowBpme).join('')}` : ''}
          ${bpmeAg.length ? `<tr><th colspan="2">BPME AGUARDANDO INÍCIO:</th><th>INÍCIO</th><th>TÉRMINO</th><th>PRODUTOS</th><th style="width:86px;">ADD AO PORTAL BPME</th></tr>${bpmeAg.map((a, idx) => {
            const apVal = a.addPortal || 'SIM';
            const apStyle = apVal === 'NÃO' ? 'color:#b91c1c;font-weight:bold;background:#fee2e2;' : apVal === 'SIM' ? 'color:#166534;font-weight:bold;' : '';
            return `<tr><td style="text-align:center;">${idx + 1}</td><td><b>${escapeHtml(a.sol)}</b></td><td style="text-align:center;">${escapeHtml(a.inicio || '-')}</td><td style="text-align:center;">${escapeHtml(a.termino || '-')}</td><td style="text-align:center;">${escapeHtml(a.obs || '-')}</td><td style="text-align:center;width:86px;${apStyle}">${escapeHtml(apVal)}</td></tr>`;
          }).join('')}` : ''}
        </table>
        <table style="margin-bottom:4px;">
          <tr><th rowspan="3" style="width:24px;">D</th><th colspan="6">SINAIS METEOROLÓGICOS (${formatDateMilBarra(f.date)})</th></tr>
          <tr><td style="text-align:center;width:52px;"><b>0800P</b></td><td style="width:52px;text-align:center;">TEMPO</td><td><b>${s08t.code}</b> – ${escapeHtml(s08t.desc)}</td><td style="width:62px;text-align:center;">VENTO DD</td><td><b>${s08d.code}</b> – ${escapeHtml(s08d.desc)}</td><td>VENTO FF: <b>${s08i.code}</b> – ${escapeHtml(s08i.desc)}</td></tr>
          <tr><td style="text-align:center;"><b>1300P</b></td><td style="text-align:center;">TEMPO</td><td><b>${s13t.code}</b> – ${escapeHtml(s13t.desc)}</td><td style="text-align:center;">VENTO DD</td><td><b>${s13d.code}</b> – ${escapeHtml(s13d.desc)}</td><td>VENTO FF: <b>${s13i.code}</b> – ${escapeHtml(s13i.desc)}</td></tr>
          <tr><th>E</th><td colspan="6"><b>EQUIPAMENTOS (AVARIAS NAS MÁQUINAS DO SUPERVISOR, OPERADORES E PREVISORES):</b><br/>${formatarHtmlAvariasCampoE()}</td></tr>
          <tr><th>F</th><td colspan="6" data-passagem-campo="F"><b>OUTRAS OCORRÊNCIAS:</b><br/>${htmlCampoF}</td></tr>
        </table>
        <table style="margin-bottom:4px;">
          <tr><th style="width:24px;">G</th><td style="width:74px;text-align:center;"><b>WWMIWS</b></td><td style="text-align:center;"><b>12:00Z</b></td><td style="text-align:center;">${sysVal('WWMIWS 12:00Z')}</td><td style="text-align:center;"><b>00:00Z</b></td><td style="text-align:center;">${sysVal('WWMIWS 00:00Z')}</td><td style="text-align:center;"><b>AVISOS</b></td><td style="text-align:center;">${sysVal('WWMIWS AVISOS')}</td></tr>
          <tr><th>H</th><td style="text-align:center;"><b>INTERNET</b></td><td colspan="2" style="text-align:center;">${sysVal('INTERNET')}</td><td style="text-align:center;"><b>INTRANET</b></td><td colspan="3" style="text-align:center;">${sysVal('INTRANET')}</td></tr>
          <tr><th>I</th><td colspan="3" style="text-align:center;"><b>CHAVE DO CH-12 / CHAVE DA SALA DO BRIEFING</b></td><td colspan="4" style="text-align:center;"><b>${sysVal('CHAVE CH-12 / BRIEFING')}</b></td></tr>
          <tr><th>J</th><td colspan="3" style="text-align:center;"><b>VERIFICAÇÃO DO IDD</b></td><td colspan="4" style="text-align:center;"><b>${sysVal('VERIFICAÇÃO DO IDD')}</b></td></tr>
          <tr><th>K</th><td colspan="3" style="text-align:center;"><b>PORT</b></td><td colspan="4" style="text-align:center;">STATUS: <b>${sysVal('PORT')}</b></td></tr>
          <tr><th>L</th><td colspan="3" style="text-align:center;"><b>SAFETYNET</b></td><td colspan="4" style="text-align:center;">STATUS: <b>${sysVal('SAFETYNET')}</b></td></tr>
          <tr><th>M</th><td colspan="3" style="text-align:center;"><b>IRIDIUM</b></td><td colspan="4" style="text-align:center;">STATUS: <b>${sysVal('IRIDIUM')}</b></td></tr>
        </table>
        <table>
          <tr><th style="width:14%;"></th><th style="width:54%;">EQUIPE DE SERVIÇO</th><th style="width:32%;">PREVISOR</th></tr>
          <tr><td style="text-align:center;font-weight:bold;">PASSA</td><td>DIURNO: ${escapeHtml(diurnoPassa)} / NOTURNO: ${escapeHtml(p.passaAnalistaNoite || '—')}</td><td style="text-align:center;">${escapeHtml(p.passaPrevisor || '—')}</td></tr>
          <tr><td style="text-align:center;font-weight:bold;">ASSUME</td><td>DIURNO: ${escapeHtml(diurnoAssume)} / NOTURNO: ${escapeHtml(p.assumeAnalistaNoite || '—')}</td><td style="text-align:center;">${escapeHtml(p.assumePrevisor || '—')}</td></tr>
        </table>`;
    }

    function gerarHtmlConteudoCampoFPassagemA4() {
      const p = state.passagem || {};
      const cnpas = (state.events || []).filter(e => e.type === 'alerta_cnpa');
      const notas = (state.events || []).filter(e => e.type === 'nota_imprensa');
      const ocorrenciasLinhas = [];
      if (state.avisosEmitidos?.trim()) ocorrenciasLinhas.push(`- <b>AVISOS DE MAU TEMPO EMITIDOS:</b> ${escapeHtml(state.avisosEmitidos.trim())}`);
      if (notas.length) ocorrenciasLinhas.push(`- <b>NOTA À IMPRENSA:</b> ${notas.map(n => escapeHtml(n.title)).join(' ; ')}`);
      if (cnpas.length) ocorrenciasLinhas.push(`- <b style="color:#b91c1c;">ALERTA CNPA EMITIDO (BAÍA DE GUANABARA):</b> ${cnpas.map(c => escapeHtml(c.title)).join(' ; ')} — <b style="background:#fef08a;">COMPARAR NO DIA SEGUINTE ÀS 07:50 COM METAR SBRJ (SANTOS DUMONT).</b>`);
      if (p.atrasos?.trim()) ocorrenciasLinhas.push(`- <b>ATRASOS / JUSTIFICATIVAS:</b> ${escapeHtml(p.atrasos).replace(/\n/g, '<br/>')}`);
      getAllScheduledTasks().forEach(t => {
        const noteTxt = String(state.taskStates?.[t.id]?.note || '').trim();
        if (!noteTxt) return;
        const hLbl = ehFainaSemHorarioSMM(t) ? 'Checklist' : escapeHtml(t.time);
        ocorrenciasLinhas.push(`- <b>ANOTAÇÃO (${hLbl} — ${escapeHtml(t.title)}):</b> ${escapeHtml(noteTxt).replace(/\n/g, '<br/>')}`);
      });
      const obsDiaTrim = String(p.obsDia || '').trim();
      const svcTrim = String(state.serviceNotes || '').trim();
      if (obsDiaTrim) ocorrenciasLinhas.push(escapeHtml(obsDiaTrim).replace(/\n/g, '<br/>'));
      if (svcTrim && svcTrim !== obsDiaTrim) ocorrenciasLinhas.push(escapeHtml(svcTrim).replace(/\n/g, '<br/>'));
      if (p.ordensPerm?.trim()) ocorrenciasLinhas.push(escapeHtml(p.ordensPerm).replace(/\n/g, '<br/>'));
      return ocorrenciasLinhas.join('<br/>');
    }

    function sincronizarCampoFNaFolhaA4SMM() {
      const innerF = `<b>OUTRAS OCORRÊNCIAS:</b><br/>${gerarHtmlConteudoCampoFPassagemA4()}`;
      if (state.passagem && state.passagem.a4ManualHtml) {
        let html = String(state.passagem.a4ManualHtml);
        if (html.includes('data-passagem-campo="F"')) {
          html = html.replace(/(<td\b[^>]*data-passagem-campo="F"[^>]*>)[\s\S]*?(<\/td>)/i, `$1${innerF}$2`);
        } else {
          html = html.replace(/(<tr\b[^>]*>\s*<th\b[^>]*>\s*F\s*<\/th>\s*<td\b[^>]*>)[\s\S]*?(<\/td>\s*<\/tr>)/i, `$1${innerF}$2`);
        }
        state.passagem.a4ManualHtml = sanitizarHtmlPassagemA4SMM(html);
        const ed = document.getElementById('psA4Editor');
        if (ed && document.activeElement !== ed) ed.innerHTML = state.passagem.a4ManualHtml;
        salvarEstado();
        return;
      }
      regenerarFolhaPassagemA4(false);
    }

    function regenerarFolhaPassagemA4(force) {
      if (force) state.passagem.a4ManualHtml = null;
      const ed = document.getElementById('psA4Editor'), db = document.getElementById('psA4DirtyBanner');
      if (state.passagem.a4ManualHtml && !force) {
        const safeA4 = sanitizarHtmlPassagemA4SMM(state.passagem.a4ManualHtml);
        state.passagem.a4ManualHtml = safeA4;
        if (document.activeElement !== ed) ed.innerHTML = safeA4;
        db.style.display = 'inline-flex';
      } else {
        ed.innerHTML = gerarHtmlFolhaPassagemA4();
        db.style.display = 'none';
      }
      if (force) { salvarEstado(); document.getElementById('psStatusMsg').textContent = 'Sincronizado!'; setTimeout(() => { document.getElementById('psStatusMsg').textContent = ''; }, 2000); }
    }

    function renderizarPassagem() {
      const p = state.passagem;
      [['psDateStart', p.dateStart], ['psDateEnd', p.dateEnd], ['psPassaAnalistaDia', p.passaAnalistaDia],
       ['psPassaOperadorDia', p.passaOperadorDia], ['psPassaAnalistaNoite', p.passaAnalistaNoite], ['psPassaPrevisor', p.passaPrevisor],
       ['psAssumeAnalistaDia', p.assumeAnalistaDia], ['psAssumeOperadorDia', p.assumeOperadorDia], ['psAssumeAnalistaNoite', p.assumeAnalistaNoite],
       ['psAssumePrevisor', p.assumePrevisor], ['psAtrasosInput', p.atrasos], ['psObsDiaInput', p.obsDia],
       ['psOrdensPermInput', p.ordensPerm]].forEach(([id, v]) => {
        const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v || '';
      });
      renderizarPdfEscalaUnico(); popularFiltroMesesEscala(); renderizarTabelaEscala();
      renderizarSistemasPassagem(); renderizarAvariasPassagem(); regenerarFolhaPassagemA4(false);
    }

    function baixarPassagemDoc() {
      const html = document.getElementById('psA4Editor').innerHTML;
      const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="UTF-8"><style>body{font-family:Arial,sans-serif;font-size:9pt;}table{width:100%;border-collapse:collapse;margin-bottom:8px;}th,td{border:1px solid #000;padding:3px 5px;}th{background:#e6e6e6;}</style></head><body>${html}</body></html>`;
      baixarArquivo(`passagem-smm-${state.passagem.dateStart}.doc`, doc, 'application/msword');
      mostrarToast('💾 Folha de Passagem (.DOC) baixada!');
    }
    function imprimirPassagemA4() { document.getElementById('printArea').innerHTML = document.getElementById('psA4Editor').innerHTML; window.print(); }
    function copiarPassagemZimbra() { copiarTexto(document.getElementById('psA4Editor').innerText, '📋 Passagem copiada!'); }

    /* -------------------------------------------------------------------------
       14. PAINEL CENTRALIZADO DE PASSAGEM & HISTÓRICO DIÁRIO + PASTA NO PC
       ------------------------------------------------------------------------- */
    function abrirResumoPassagemCentral(automatico = false) {
      const p = state.passagem, f = state.flags;
      const cnpas = state.events.filter(e => e.type === 'alerta_cnpa');
      const notas = state.events.filter(e => e.type === 'nota_imprensa');
      const pendTasks = getAllScheduledTasks().filter(t => isTaskActiveToday(t) && (state.taskStates[t.id]?.status || 'pending') === 'pending');
      const secomPend = state.bpmes.filter(b => bpmeAtivaNoDiaSMM(b) && canalUsaRecim(b.canal) && b.recimTimeZ && !b.secomDateTime.trim());
      const mmStats = state.mmRounds.map(r => {
        const stepsR = getSmmMeteoroStepsForRoundV46(r);
        return `${r.name}: ${stepsR.filter(s => r.checks[s.id]?.done).length}/${stepsR.length}`;
      }).join(' • ');
      const s08 = `${f.h0800.tempo} · ${f.h0800.dir} · ${f.h0800.int}`;
      const s13 = `${f.h1300.tempo} · ${f.h1300.dir} · ${f.h1300.int}`;

      document.getElementById('handoverSubTitle').textContent =
        `${formatDateBR(p.dateStart)} → ${formatDateBR(p.dateEnd)} • Passa: ${p.passaAnalistaDia || '—'} / ${p.passaAnalistaNoite || '—'}  →  Assume: ${p.assumeAnalistaDia || '—'} / ${p.assumeAnalistaNoite || '—'}`;

      document.getElementById('handoverSummaryBody').innerHTML = `
        <div class="handover-grid">
          <div class="handover-card ${cnpas.length ? 'is-alert' : 'is-info'}" style="grid-column:1/-1;">
            <h4>⚡ AVISOS, NOTA À IMPRENSA &amp; ALERTA CNPA EMITIDOS NO SERVIÇO</h4>
            <div><strong>Avisos de Mau Tempo:</strong> ${escapeHtml(state.avisosEmitidos?.trim() || 'NIL.')}</div>
            <div><strong>Nota à Imprensa:</strong> ${notas.length ? notas.map(n => escapeHtml(n.title)).join(' ; ') : 'NIL.'}</div>
            <div><strong>Alerta CNPA (Baía de Guanabara):</strong> ${cnpas.length
              ? `<strong>${cnpas.map(c => escapeHtml(c.title)).join(' ; ')}</strong><div style="margin-top:4px;font-weight:800;color:var(--danger);">⚠️ ATENÇÃO QUEM ASSUME: COMPARAR ÀS 07:50 COM O METAR DE SANTOS DUMONT (SBRJ)!</div>`
              : 'NIL. (Nenhum emitido neste turno)'}</div>
          </div>

          <div class="handover-card">
            <h4>📝 NOVIDADES ANOTADAS NO TURNO</h4>
            <div style="white-space:pre-line;">${escapeHtml(state.serviceNotes?.trim() || p.obsDia?.trim() || 'Sem alterações anotadas.')}</div>
            ${p.atrasos?.trim() ? `<div style="margin-top:7px;color:var(--warn);"><strong>Atrasos:</strong> ${escapeHtml(p.atrasos)}</div>` : ''}
          </div>

          <div class="handover-card ${getAvariasVencidas().length ? 'is-alert' : ''}">
            <h4>🛠️ CAMPO E — EQUIPAMENTOS / AVARIAS</h4>
            <div>${formatarHtmlAvariasCampoE()}</div>
            ${getAvariasVencidas().length ? `<div style="margin-top:6px;"><button class="btn btn-xs btn-warn" onclick="fecharModal('handoverSummaryBackdrop');abrirAbaAvarias()">🛠️ Conferir / Dar Baixa nas Avarias →</button></div>` : ''}
          </div>

          <div class="handover-card">
            <h4>🌊 METEOROMARINHA, BPMEs &amp; BANDEIRAS</h4>
            <div><strong>Meteoromarinha:</strong> ${escapeHtml(mmStats)}</div>
            <div><strong>BPMEs aguardando recibo SECOM:</strong> ${secomPend.length ? secomPend.map(b => escapeHtml(b.sol)).join(', ') : 'Nenhuma pendência'}</div>
            <div><strong>Sinais de Bandeira (${formatDateMilBarra(f.date)}):</strong> 0800P (${s08}) | 1300P (${s13})</div>
          </div>

          <div class="handover-card ${pendTasks.length ? 'is-warn' : ''}">
            <h4>⏰ FAINAS AINDA PENDENTES (${pendTasks.length})</h4>
            ${pendTasks.length
              ? `<ul style="margin:0;padding-left:18px;">${pendTasks.map(t => `<li><b>${ehFainaSemHorarioSMM(t) ? 'Livre' : escapeHtml(t.time)}</b> — ${escapeHtml(t.title)}</li>`).join('')}</ul>`
              : '<div style="color:var(--success);font-weight:700;">✅ Todas as fainas ativas do checklist foram concluídas!</div>'}
          </div>
        </div>`;

      document.getElementById('handoverSummaryBackdrop').classList.add('open');
      if (automatico) tocarSomAlerta();
    }

    // --- HISTÓRICO DIÁRIO + PASTA NO COMPUTADOR ---
    function invalidarCacheHistoricoSMM() {
      _smmHistoryCache = null;
      _smmHistoryCacheVer++;
    }

    function salvarMapaHistoricoLocalSMM(map) {
      const clean = (map && typeof map === 'object') ? map : {};
      _smmHistoryCache = clean;
      _smmHistoryCacheVer++;
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(clean)); } catch (e) {}
    }

    function carregarMapaHistorico() {
      if (_smmHistoryCache && typeof _smmHistoryCache === 'object') return _smmHistoryCache;
      try {
        _smmHistoryCache = JSON.parse(localStorage.getItem(HISTORY_KEY) || '{}') || {};
        return _smmHistoryCache;
      } catch (e) {
        _smmHistoryCache = {};
        return _smmHistoryCache;
      }
    }

    function montarResumoTextoSnapshot(snap) {
      const p = snap.passagem || {}, m = snap.txMeta || {};
      const cnpas = (snap.events || []).filter(e => e.type === 'alerta_cnpa');
      const notas = (snap.events || []).filter(e => e.type === 'nota_imprensa');
      const ldmTimes = snap.settings?.ldmTimes || DEFAULT_LDM_TIMES;
      const ldmStr = ldmTimes.map((h, i) => `${h} ${snap.ldmStatus?.[i]?.done ? '[OK]' : '[PEND]'}`).join(' | ');
      const mmLines = (snap.mmRounds || []).map(r => {
        const stepsSnap = getSmmMeteoroStepsForRoundV46(r);
        const doneList = stepsSnap.filter(s => r.checks?.[s.id]?.done).map(s => `${s.label} (${r.checks[s.id].at || 'OK'})`);
        return `  ${r.name}: ${doneList.length}/${stepsSnap.length}${r.readyAt ? ` (Pronto ${r.readyAt})` : ''}`;
      });
      return [
        '====================================================================',
        `  SMM — REGISTRO HISTÓRICO DO SERVIÇO — DATA: ${formatDateBR(snap.serviceDate || snap.txDate)}`,
        '====================================================================',
        `Equipe Passa : Diurno: ${p.passaAnalistaDia || '-'} / ${p.passaOperadorDia || '-'} | Noturno: ${p.passaAnalistaNoite || '-'} | Previsor: ${p.passaPrevisor || '-'}`,
        `Equipe Assume: Diurno: ${p.assumeAnalistaDia || '-'} / ${p.assumeOperadorDia || '-'} | Noturno: ${p.assumeAnalistaNoite || '-'} | Previsor: ${p.assumePrevisor || '-'}`,
        `Avisos Emitidos : ${snap.avisosEmitidos?.trim() || 'NIL.'}`,
        `Nota à Imprensa : ${notas.length ? notas.map(n => n.title).join(' ; ') : 'NIL.'}`,
        `Alerta CNPA     : ${cnpas.length ? cnpas.map(c => c.title).join(' ; ') + ' (COMPARAR METAR SBRJ)' : 'NIL.'}`,
        `LDM Automático  : ${ldmStr}`,
        '',
        '--- CHECKLIST 24H ---',
        ...DEFAULT_SCHEDULED_TASKS.map(t => {
          const st = snap.taskStates?.[t.id] || { status: 'pending' };
          const tag = st.status === 'done' ? `[OK ${st.completedAt || ''}]` : st.status === 'na' ? '[N/A]' : '[PENDENTE]';
          return `${t.time} | ${tag.padEnd(11)} | ${t.title}${st.note ? ` (${st.note})` : ''}`;
        }),
        '',
        '--- METEOROMARINHA ---',
        ...mmLines,
        `PORT: ${m.met12 || '-'} | ${m.met18 || '-'} | ${m.met00 || '-'}`,
        `SafetyNET / Iridium: ${m.safety1930 || '-'} | ${m.safety0730 || '-'}`,
        '',
        '--- BPMEs EM VIGOR ---',
        ...(snap.bpmes || []).filter(b => bpmeAtivaNoDiaSMM(b, snap.serviceDate || snap.txDate)).map(b =>
          `- ${b.sol} [${b.sigilo || 'OST'} | ${b.canal}] | E-mail: ${b.emailTimeZ || '-'} | RECIM: ${b.recimTimeZ || '-'} | Recibo: ${b.secomDateTime || '-'}`
        ),
        '',
        '--- EQUIPAMENTOS / AVARIAS (CAMPO E) ---',
        (snap.passagem?.avariasList?.length ? snap.passagem.avariasList.map(a => `- ${a.desc} [Prev./Verif.: ${formatDateBR(a.dueDate)}]`).join('\n') : 'Sem alterações.'),
        '',
        '--- NOVIDADES / OCORRÊNCIAS (CAMPO F) ---',
        snap.serviceNotes?.trim() || p.obsDia?.trim() || 'Sem alterações.',
        '',
        '--- LOG DE AÇÕES ---',
        ...(snap.logs || []).slice(0, 40).map(l => `${l.at} — ${l.text}`)
      ].join('\n');
    }

    function salvarDiaNoHistorico(avisar = false) {
      try {
        const dt = state.serviceDate || state.txDate || formatDateISO(new Date());
        const map = carregarMapaHistorico();
        map[dt] = {
          savedAt: new Date().toISOString(),
          serviceDate: dt,
          serviceNotes: state.serviceNotes,
          avisosEmitidos: state.avisosEmitidos,
          ldmStatus: state.ldmStatus,
          settings: { ldmTimes: state.settings.ldmTimes },
          taskStates: state.taskStates,
          mmRounds: state.mmRounds,
          events: state.events,
          bpmes: state.bpmes,
          txDate: state.txDate,
          txMeta: state.txMeta,
          passagem: { ...state.passagem, a4ManualHtml: null },
          flags: state.flags,
          logs: (state.logs || []).slice(0, 80)
        };
        salvarMapaHistoricoLocalSMM(map);
        if (historyDirHandle) gravarDiaNaPastaVinculada(true);
        if (avisar) {
          mostrarToast(`💾 Dia ${formatDateBR(dt)} salvo no Histórico${historyDirHandle ? ' e na Pasta do PC' : ''}!`);
          if (document.getElementById('historyModalBackdrop').classList.contains('open')) renderizarModalHistorico(dt);
        }
      } catch (e) {}
    }

    async function escolherPastaHistoricoPC() {
      if (!window.showDirectoryPicker) {
        mostrarToast('⚠️ Seu navegador atual não suporta vincular pasta direta aqui (use Edge/Chrome ou salve via "Baixar .JSON" na sua pasta de histórico).');
        return;
      }
      try {
        historyDirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
        document.getElementById('historyFolderStatus').innerHTML = `<strong style="color:var(--success);">Vinculada: 📁 ${escapeHtml(historyDirHandle.name)}</strong> (grava .JSON e .TXT automaticamente)`;
        document.getElementById('btnSaveToFolderNow').style.display = 'inline-flex';
        await gravarDiaNaPastaVinculada(false);
      } catch (e) {
        if (e?.name !== 'AbortError') mostrarToast('⚠️ Não foi possível vincular a pasta neste modo — use "Baixar .JSON" / "Abrir Arquivo".');
      }
    }

    async function gravarDiaNaPastaVinculada(silencioso = false) {
      if (!historyDirHandle) return;
      try {
        const dt = state.serviceDate || state.txDate || formatDateISO(new Date());
        const map = carregarMapaHistorico();
        const snap = map[dt] || state;
        const fhJson = await historyDirHandle.getFileHandle(`checklist-smm-${dt}.json`, { create: true });
        const wrJson = await fhJson.createWritable();
        await wrJson.write(JSON.stringify(snap, null, 2));
        await wrJson.close();

        const fhTxt = await historyDirHandle.getFileHandle(`resumo-smm-${dt}.txt`, { create: true });
        const wrTxt = await fhTxt.createWritable();
        await wrTxt.write(montarResumoTextoSnapshot(snap));
        await wrTxt.close();

        if (!silencioso) mostrarToast(`📁 Arquivos de ${formatDateBR(dt)} gravados na pasta "${historyDirHandle.name}"!`);
      } catch (e) {
        if (!silencioso) mostrarToast('⚠️ Erro ao gravar na pasta vinculada.');
      }
    }

    function abrirModalHistorico() {
      salvarDiaNoHistorico(false);
      const dtAtual = state.serviceDate || state.txDate || formatDateISO(new Date());
      renderizarModalHistorico(selectedHistoryDate || dtAtual);
      document.getElementById('historyModalBackdrop').classList.add('open');
    }

    function renderizarModalHistorico(focusDate) {
      const map = carregarMapaHistorico();
      const dates = Object.keys(map).sort().reverse();
      document.getElementById('historyCountLabel').textContent = dates.length;
      const listEl = document.getElementById('historyDaysList');
      if (!dates.length) {
        listEl.innerHTML = `<div class="empty-state">Nenhum dia salvo ainda.</div>`;
        document.getElementById('historyDayDetail').textContent = 'Salve o dia atual para iniciar o histórico.';
        return;
      }
      const target = map[focusDate] ? focusDate : dates[0];
      selectedHistoryDate = target;
      document.getElementById('historyDatePicker').value = target;

      listEl.innerHTML = dates.map(d => {
        const snap = map[d];
        const done = DEFAULT_SCHEDULED_TASKS.filter(t => snap.taskStates?.[t.id]?.status === 'done').length;
        const temCnpa = (snap.events || []).some(e => e.type === 'alerta_cnpa');
        const avisos = snap.avisosEmitidos?.trim();
        return `<button class="history-day-btn ${d === target ? 'active' : ''}" onclick="selecionarDiaHistorico('${d}')">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>📅 ${formatDateBR(d)}</strong>
            <span class="badge badge-info">${done}/${DEFAULT_SCHEDULED_TASKS.length}</span>
          </div>
          <div style="font-size:0.72rem;color:var(--text-muted);">${avisos ? `Avisos: ${escapeHtml(avisos)}` : 'Sem avisos'}${temCnpa ? ' • 🚨 CNPA' : ''}</div>
        </button>`;
      }).join('');

      const snap = map[target];
      document.getElementById('historySelectedTitle').textContent = `📅 Serviço do dia ${formatDateBR(target)}`;
      document.getElementById('historyDayDetail').textContent = montarResumoTextoSnapshot(snap);
    }

    function selecionarDiaHistorico(dt) {
      const map = carregarMapaHistorico();
      if (!map[dt]) {
        selectedHistoryDate = dt;
        document.getElementById('historySelectedTitle').textContent = `📅 ${formatDateBR(dt)} — Sem registro salvo`;
        document.getElementById('historyDayDetail').textContent = `Não há histórico salvo no navegador para ${formatDateBR(dt)}.\n\nSe o arquivo estiver guardado na pasta do computador, clique em "📂 Abrir Arquivo (.JSON)" acima para visualizá-lo.`;
        return;
      }
      renderizarModalHistorico(dt);
    }

    function importarDiaHistoricoArquivo(ev) {
      const f = ev.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const snap = JSON.parse(r.result);
          const dt = snap.serviceDate || snap.txDate || formatDateISO(new Date());
          const map = carregarMapaHistorico();
          map[dt] = snap;
          salvarMapaHistoricoLocalSMM(map);
          renderizarModalHistorico(dt);
          mostrarToast(`📂 Histórico do dia ${formatDateBR(dt)} carregado!`);
        } catch (e) { mostrarToast('⚠️ Arquivo JSON de histórico inválido.'); }
      };
      r.readAsText(f); ev.target.value = '';
    }

    function baixarDiaHistoricoSelecionado(ext) {
      const map = carregarMapaHistorico();
      const snap = map[selectedHistoryDate];
      if (!snap) { mostrarToast('⚠️ Nenhum dia selecionado.'); return; }
      if (ext === 'json') baixarArquivo(`checklist-smm-${selectedHistoryDate}.json`, JSON.stringify(snap, null, 2), 'application/json');
      else baixarArquivo(`resumo-smm-${selectedHistoryDate}.txt`, montarResumoTextoSnapshot(snap), 'text/plain;charset=utf-8');
    }

    /* -------------------------------------------------------------------------
       15. CONTADORES, CONFIGURAÇÕES, LOG E INICIALIZAÇÃO
       ------------------------------------------------------------------------- */
    function atualizarContadoresTopo() {
      const now = new Date(), curRel = nowShiftMinutes(now);
      let total = 0, done = 0, nextTask = null, nextDiff = Infinity;
      const overdue = [];

      getAllScheduledTasks().forEach(t => {
        if (!isTaskActiveToday(t, now)) return;
        total++;
        const st = state.taskStates[t.id];
        if (st && (st.status === 'done' || st.status === 'na')) done++;
        else if (!ehFainaSemHorarioSMM(t)) { const diff = relativeShiftMinutes(t.time) - curRel; if (diff <= 0) overdue.push(t); else if (diff < nextDiff) { nextDiff = diff; nextTask = t; } }
      });
      state.mmRounds.forEach(r => getSmmMeteoroStepsForRoundV46(r).forEach(s => { total++; if (r.checks[s.id]?.done) done++; }));
      state.events.forEach(e => e.steps.forEach(s => { total++; if (s.done) done++; }));

      document.getElementById('badgeTabChecklist').textContent = `${total ? Math.round((done / total) * 100) : 0}%`;
      const txList = state.bpmes.filter(b => b.inControl && bpmeAtivaNoDiaSMM(b, state.txDate));
      document.getElementById('badgeTabTransmissoes').textContent = `${txList.filter(bpmeEstaConcluida).length}/${txList.length}`;

      const chip = document.getElementById('nextHudChip'), txt = document.getElementById('nextHudText');
      if (overdue.length) { chip.classList.add('is-alert'); txt.textContent = `⚠️ ${overdue.length} pend. (${overdue[0].time})`; }
      else if (nextTask) { chip.classList.remove('is-alert'); txt.textContent = `Próx: ${nextTask.time} ${nextTask.title}`; }
      else { chip.classList.remove('is-alert'); txt.textContent = '✅ Fainas em dia'; }

      const bLimp = document.getElementById('badgeTabLimpeza');
      if (bLimp && typeof garantirLimpeza === 'function' && typeof calcularSetorSemanaLimpeza === 'function') {
        const cfgL = garantirLimpeza();
        const segL = obterSegundaFeiraISO(now);
        const curL = calcularSetorSemanaLimpeza(segL, cfgL);
        const metaL = LIMPEZA_SECTORS_META[curL.sector] || LIMPEZA_SECTORS_META['CH-12'];
        bLimp.textContent = curL.sector;
        bLimp.className = `badge ${metaL.badgeCls}`;
      }
      const bSen = document.getElementById('badgeTabSenhas');
      if (bSen && typeof garantirSenhasOperacionais === 'function') {
        const ativasS = garantirSenhasOperacionais().filter(s => !s.arquivada).length;
        bSen.textContent = String(ativasS);
      }
      if (typeof atualizarBadgesBpmeV56 === 'function') atualizarBadgesBpmeV56();
      const bPop = document.getElementById('dsbBadgeAvisosPopup');
      if (bPop) {
        const ativosPop = (Array.isArray(state?.settings?.customPopupAlerts) ? state.settings.customPopupAlerts : []).filter(a => a && a.enabled !== false).length;
        bPop.textContent = String(ativosPop);
        bPop.style.display = ativosPop > 0 ? 'inline-flex' : 'none';
      }
    }

    function getDataOperacionalTurnoISO(now = new Date()) {
      const startMin = timeToMinutes(state?.settings?.shiftStart || '07:30');
      const curMin = now.getHours() * 60 + now.getMinutes();
      const d = new Date(now);
      if (curMin < startMin) d.setDate(d.getDate() - 1);
      return formatDateISO(d);
    }

    function verificarViradaDeDataAutomatica(silencioso = true) {
      const now = new Date();
      const hojeCal = formatDateISO(now);
      if (state.manualDayStartDate === hojeCal && state.serviceDate === hojeCal) return;
      const opHoje = getDataOperacionalTurnoISO(now);
      if (state.serviceDate === opHoje) return;

      // Salva o turno anterior automaticamente no Histórico antes de atualizar a data
      salvarDiaNoHistorico(false);
      delete state.manualDayStartDate;
      const dHoje = new Date(opHoje + 'T12:00:00');
      const dAmanha = new Date(dHoje.getTime() + 86400000);
      const amanhaISO = formatDateISO(dAmanha);

      state.serviceDate = opHoje;
      state.startedAt = now.toISOString();
      state.txDate = opHoje;
      state.passagem.dateStart = opHoje;
      state.passagem.dateEnd = amanhaISO;
      state.flags.date = amanhaISO;
      state.flags.autoFetchedFor = null;
      aplicarEscalaNoObjeto(state);
      registrarLog(`Data do painel atualizada automaticamente para ${formatDateBR(opHoje)} (escala e bandeiras sincronizadas).`);
      salvarEstado();
      renderizarTudo();
      puxarPrevisaoBandeiras(true);
      if (!silencioso) mostrarToast(`📅 Data atualizada automaticamente para ${formatDateBR(opHoje)}!`);
    }

    function renderizarCabecalhoInfo() {
      const iso = state.serviceDate || formatDateISO(new Date());
      const [y, m, d] = iso.split('-').map(Number);
      const s = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
      const dias = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      document.getElementById('dutyDateLabel').textContent = `${dias[s.getDay()]}, ${pad2(s.getDate())}/${pad2(s.getMonth() + 1)}/${s.getFullYear()}`;
      const nt = document.getElementById('serviceNotes'); if (nt && document.activeElement !== nt) nt.value = state.serviceNotes || '';
    }

    function renderizarTudo() {
      aplicarTemaUI(); renderizarCabecalhoInfo(); renderizarFainasProgramadas();
      renderizarBpmeChecklist(); renderizarMeteoromarinha(); renderizarFainasEventuais();
      if (typeof renderizarChecklistMontavelV45 === 'function') renderizarChecklistMontavelV45();
      if (typeof renderizarFullscreenChecklistV45 === 'function') renderizarFullscreenChecklistV45();
      const bandActive = document.getElementById('viewBandeiras')?.classList.contains('active');
      if (bandActive) renderizarBandeiras();
      else {
        _smmDirtyViews.bandeiras = true;
        if (typeof smmPerfStats === 'object' && smmPerfStats) smmPerfStats.hiddenRendersSkipped++;
      }
      atualizarContadoresTopo(); atualizarBadgeAcervoCnpa();
      if (typeof atualizarBadgesContingenciaSMM === 'function') atualizarBadgesContingenciaSMM();
      if (typeof atualizarUiTravaChecklistSMM === 'function') atualizarUiTravaChecklistSMM();
      if (typeof atualizarBotoesUndoChecklistSMM === 'function') atualizarBotoesUndoChecklistSMM();
      const bizuUl = document.getElementById('bizuRamaisList');
      if (document.getElementById('bizuBackdrop')?.classList.contains('open') || (bizuUl && !bizuUl.children.length)) {
        renderizarRamaisNoBizu();
        _smmDirtyViews.ramaisBizu = false;
      } else {
        _smmDirtyViews.ramaisBizu = true;
        if (typeof smmPerfStats === 'object' && smmPerfStats) smmPerfStats.hiddenRendersSkipped++;
      }
      if (typeof renderizarBannerAlertasValidade === 'function') renderizarBannerAlertasValidade();
      if (typeof renderizarBannerMuralChecklist === 'function') renderizarBannerMuralChecklist();
      if (document.getElementById('muralBackdrop')?.classList.contains('open') && typeof renderizarMuralRecados === 'function') renderizarMuralRecados();
      if (document.getElementById('viewTransmissoes').classList.contains('active')) renderizarTransmissoes();
      if (document.getElementById('viewPassagem').classList.contains('active')) renderizarPassagem();
      if (document.getElementById('viewRamais')?.classList.contains('active')) renderizarAbaRamais();
      if (document.getElementById('viewLimpeza')?.classList.contains('active')) renderizarAbaLimpeza();
      if (document.getElementById('viewSenhas')?.classList.contains('active')) renderizarAbaSenhas();
      const secWsOpenV56 = Boolean(document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open'));
      const secBpmeActiveV56 = secWsOpenV56 && Boolean(document.getElementById('secSubBpme')?.classList.contains('active'));
      if (secBpmeActiveV56 && typeof renderizarCentralBpmeV56 === 'function') {
        renderizarCentralBpmeV56('sec');
      } else if (!secWsOpenV56 && document.getElementById('viewBpme')?.classList.contains('active') && typeof renderizarCentralBpmeV56 === 'function') {
        renderizarCentralBpmeV56('common');
      }
    }

    /* -------------------------------------------------------------------------
       15B. RAMAIS EDITÁVEIS (ABA DEDICADA + BIZU RÁPIDO — SINCRONIZADOS AO VIVO)
       ------------------------------------------------------------------------- */
    let currentRamalCat = 'TODOS';

    function garantirRamais() {
      if (!Array.isArray(state.ramais) || !state.ramais.length) {
        state.ramais = JSON.parse(JSON.stringify(DEFAULT_RAMAIS));
      }
      return state.ramais;
    }

    function filtrarCategoriaRamal(cat, btn) {
      currentRamalCat = cat;
      if (btn?.parentElement) btn.parentElement.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarAbaRamais();
    }

    function renderizarRamaisNoBizu() {
      const ul = document.getElementById('bizuRamaisList');
      if (!ul) return;
      const lista = garantirRamais();
      ul.innerHTML = lista.map(r => `<li><strong>${escapeHtml(r.nome)}:</strong> <span class="mono">${escapeHtml(r.numero)}</span>${r.obs ? ` <span style="color:var(--text-dim);font-size:0.76rem;">(${escapeHtml(r.obs)})</span>` : ''}</li>`).join('');
    }

    function renderizarAbaRamais() {
      const grid = document.getElementById('ramaisGrid');
      const badge = document.getElementById('ramaisCountBadge');
      if (!grid) return;
      const lista = garantirRamais();
      if (badge) badge.textContent = `${lista.length} ramal(is)`;
      const q = (document.getElementById('ramaisSearchInput')?.value || '').trim().toLowerCase();
      const filtrados = lista.filter(r => {
        if (currentRamalCat !== 'TODOS' && r.cat !== currentRamalCat) return false;
        if (q && !`${r.nome} ${r.numero} ${r.cat} ${r.obs || ''}`.toLowerCase().includes(q)) return false;
        return true;
      });
      if (!filtrados.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:24px;">Nenhum ramal encontrado neste filtro.</div>`;
        return;
      }
      grid.innerHTML = filtrados.map(r => `
        <div class="ramal-card">
          <div class="ramal-card-top">
            <span class="ramal-card-name">${escapeHtml(r.nome)}</span>
            <span class="badge badge-muted">${escapeHtml(r.cat || 'Outros')}</span>
          </div>
          <div class="ramal-card-num" onclick="copiarTexto('${escapeHtml(r.numero).replace(/'/g, '')}','📋 Ramal ${escapeHtml(r.nome)} copiado!')" title="Clique para copiar o número">${escapeHtml(r.numero)} <span style="font-size:0.74rem;opacity:0.7;">📋</span></div>
          ${r.obs ? `<div class="ramal-card-obs">${escapeHtml(r.obs)}</div>` : ''}
          <div style="display:flex;gap:5px;justify-content:flex-end;margin-top:4px;">
            <button class="btn btn-xs" onclick="editarRamal('${r.id}')">✏️ Editar</button>
            <button class="btn btn-xs btn-ghost" onclick="excluirRamal('${r.id}')">🗑️</button>
          </div>
        </div>`).join('');
    }

    function salvarNovoRamal() {
      const nome = (document.getElementById('ramalNomeInput')?.value || '').trim();
      const numero = (document.getElementById('ramalNumInput')?.value || '').trim();
      const cat = document.getElementById('ramalCatInput')?.value || 'Outros';
      const obs = (document.getElementById('ramalObsInput')?.value || '').trim();
      const editId = (document.getElementById('ramalEditId')?.value || '').trim();
      if (!nome || !numero) {
        mostrarToast('⚠️ Informe o nome/setor e o número do ramal.');
        return;
      }
      const lista = garantirRamais();
      if (editId) {
        const idx = lista.findIndex(x => x.id === editId);
        if (idx >= 0) lista[idx] = { ...lista[idx], nome, numero, cat, obs };
        registrarLog(`Ramal atualizado: ${nome} (${numero}).`);
        mostrarToast(`✅ Ramal "${nome}" atualizado para toda a equipe!`);
      } else {
        lista.push({ id: 'rm_' + Date.now(), nome, numero, cat, obs });
        registrarLog(`Novo ramal adicionado: ${nome} (${numero}).`);
        mostrarToast(`📞 Ramal "${nome}" adicionado e sincronizado com a equipe!`);
      }
      limparFormRamal();
      tocarSomConfirmacao();
      salvarEstado();
      renderizarAbaRamais();
      renderizarRamaisNoBizu();
    }

    function editarRamal(id) {
      const r = garantirRamais().find(x => x.id === id);
      if (!r) return;
      document.getElementById('ramalEditId').value = r.id;
      document.getElementById('ramalNomeInput').value = r.nome || '';
      document.getElementById('ramalNumInput').value = r.numero || '';
      document.getElementById('ramalCatInput').value = r.cat || 'Outros';
      document.getElementById('ramalObsInput').value = r.obs || '';
      document.getElementById('btnSaveRamal').textContent = '💾 Salvar Alteração';
      document.getElementById('btnCancelRamalEdit').style.display = 'inline-flex';
      document.getElementById('ramalNomeInput').focus();
    }

    function limparFormRamal() {
      document.getElementById('ramalEditId').value = '';
      document.getElementById('ramalNomeInput').value = '';
      document.getElementById('ramalNumInput').value = '';
      document.getElementById('ramalObsInput').value = '';
      document.getElementById('btnSaveRamal').textContent = '➕ Adicionar Ramal';
      document.getElementById('btnCancelRamalEdit').style.display = 'none';
    }

    function excluirRamal(id) {
      const r = garantirRamais().find(x => x.id === id);
      if (!r) return;
      abrirConfirmacao('🗑️ Excluir Ramal', `Deseja remover o ramal "${r.nome} (${r.numero})" da lista da equipe?`, () => {
        state.ramais = garantirRamais().filter(x => x.id !== id);
        salvarEstado();
        renderizarAbaRamais();
        renderizarRamaisNoBizu();
        mostrarToast('🗑️ Ramal removido.');
      }, 'Excluir', true);
    }

    /* -------------------------------------------------------------------------
       15D. SENHAS OPERACIONAIS DO PLANTÃO (ÁREA COMUM — SYNC AO VIVO v55.7)
       Zero senhas no código-fonte: armazenamento exclusivamente autenticado.
       ------------------------------------------------------------------------- */
    const SMM_SENHAS_CATS = ['PCs do Plantão', 'Celular & Equip.', 'Softwares & Portais', 'Outros'];
    const SMM_SENHAS_HIST_MAX = 10;
    let currentSenhaCat = 'TODOS';
    let senhasOcultasNaTela = false;
    let _senhaHistAtivaId = '';

    function garantirSenhasOperacionais() {
      if (!state || typeof state !== 'object') return [];
      if (!Array.isArray(state.senhasOperacionais)) {
        state.senhasOperacionais = JSON.parse(JSON.stringify(DEFAULT_SENHAS_OPERACIONAIS));
      }
      return state.senhasOperacionais;
    }

    function obterAutorAtualSenhaSMM() {
      try {
        if (typeof obterPerfilChat === 'function') {
          const p = obterPerfilChat();
          if (p && p.name) return String(p.name).trim();
        }
      } catch (_) {}
      try {
        if (typeof smmAuthSession !== 'undefined' && smmAuthSession) {
          if (smmAuthSession.name) return String(smmAuthSession.name).trim();
          if (smmAuthSession.email) return String(smmAuthSession.email).trim();
        }
      } catch (_) {}
      return String(cloudSyncCfg?.terminal || 'Equipe SMM').trim();
    }

    function usuarioPodeExcluirDefinitivoSenhaSMM() {
      try {
        if (typeof estaModoAdminAtivoV45 === 'function' && estaModoAdminAtivoV45()) return true;
      } catch (_) {}
      try {
        if (typeof smmAuthSession !== 'undefined' && smmAuthSession?.isSupervisor) return true;
      } catch (_) {}
      try {
        if (typeof sectionUnlocked !== 'undefined' && sectionUnlocked) return true;
      } catch (_) {}
      return false;
    }

    function formatarDataHoraSenhaSMM(iso) {
      if (!iso) return '—';
      const dt = new Date(iso);
      if (Number.isNaN(dt.getTime())) return '—';
      return `${pad2(dt.getDate())}/${pad2(dt.getMonth() + 1)}/${dt.getFullYear()} ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
    }

    function calcularStatusValidadeSenhaSMM(item, agoraMs = Date.now()) {
      const refIso = item?.atualizadoEm || item?.criadoEm || '';
      const refMs = refIso ? new Date(refIso).getTime() : NaN;
      const dias = Number.isFinite(refMs) ? Math.max(0, Math.floor((agoraMs - refMs) / 86400000)) : 0;
      const textoIdade = dias === 0 ? 'Atualizada hoje' : (dias === 1 ? 'Há 1 dia' : `Há ${dias} dias`);
      const prazo = Math.max(0, parseInt(item?.trocaCadaDias || 0, 10) || 0);
      if (!prazo) {
        return { dias, textoIdade, nivel: 'ok', textoValidade: '' };
      }
      const faltam = prazo - dias;
      if (faltam <= 0) {
        return {
          dias,
          textoIdade,
          nivel: 'danger',
          textoValidade: faltam === 0 ? `Vence hoje (${prazo}d)` : `Vencida há ${Math.abs(faltam)}d`
        };
      }
      if (faltam <= 7) {
        return {
          dias,
          textoIdade,
          nivel: 'warn',
          textoValidade: `Trocar em ${faltam}d`
        };
      }
      return {
        dias,
        textoIdade,
        nivel: 'ok',
        textoValidade: `Válida (${faltam}d rest.)`
      };
    }

    function filtrarCategoriaSenha(cat, btn) {
      currentSenhaCat = cat || 'TODOS';
      if (btn?.parentElement) btn.parentElement.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderizarAbaSenhas();
    }

    function alternarOcultacaoSenhasOperacionais() {
      senhasOcultasNaTela = !senhasOcultasNaTela;
      const btn = document.getElementById('btnToggleSenhasVisiveis');
      if (btn) {
        btn.textContent = senhasOcultasNaTela ? '👁️ Mostrar senhas' : '🙈 Ocultar senhas';
      }
      renderizarAbaSenhas();
    }

    function renderizarAbaSenhas() {
      const grid = document.getElementById('senhasGrid');
      const badge = document.getElementById('senhasCountBadge');
      const archBadge = document.getElementById('senhasArchivedBadge');
      const toggleBtn = document.getElementById('btnToggleSenhasVisiveis');
      if (toggleBtn) toggleBtn.textContent = senhasOcultasNaTela ? '👁️ Mostrar senhas' : '🙈 Ocultar senhas';
      const lista = garantirSenhasOperacionais();
      const ativas = lista.filter(s => !s.arquivada);
      const arquivadas = lista.filter(s => Boolean(s.arquivada));
      if (badge) badge.textContent = `${ativas.length} ativa(s)`;
      if (archBadge) {
        archBadge.textContent = `${arquivadas.length} arquivada(s)`;
        archBadge.style.display = arquivadas.length ? 'inline-flex' : 'none';
      }
      const bTab = document.getElementById('badgeTabSenhas');
      if (bTab) bTab.textContent = String(ativas.length);
      if (!grid) return;

      const q = (document.getElementById('senhasSearchInput')?.value || '').trim().toLowerCase();
      const mostrandoArq = currentSenhaCat === 'ARQUIVADOS';
      const baseLista = mostrandoArq ? arquivadas : ativas;
      const filtrados = baseLista.filter(item => {
        if (!mostrandoArq && currentSenhaCat !== 'TODOS' && (item.categoria || 'Outros') !== currentSenhaCat) return false;
        if (q) {
          const hay = `${item.titulo || ''} ${item.categoria || ''} ${item.login || ''} ${item.url || ''} ${item.obs || ''} ${item.atualizadoPor || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }).sort((a, b) => {
        const cA = SMM_SENHAS_CATS.indexOf(a.categoria || 'Outros');
        const cB = SMM_SENHAS_CATS.indexOf(b.categoria || 'Outros');
        if (cA !== cB) return (cA < 0 ? 99 : cA) - (cB < 0 ? 99 : cB);
        return String(a.titulo || '').localeCompare(String(b.titulo || ''), 'pt-BR');
      });

      if (!filtrados.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;padding:28px;">${
          mostrandoArq
            ? 'Nenhuma senha arquivada na lixeira.'
            : (ativas.length
              ? 'Nenhuma senha encontrada neste filtro.'
              : 'Nenhuma senha cadastrada ainda. Use o formulário acima ou clique em <strong>📥 Colar/Importar Lista</strong> para cadastrar as credenciais do plantão direto no Supabase autenticado.')
        }</div>`;
        return;
      }

      const podeExcluirDef = usuarioPodeExcluirDefinitivoSenhaSMM();
      const agoraMs = Date.now();

      grid.innerHTML = filtrados.map(item => {
        const stVal = calcularStatusValidadeSenhaSMM(item, agoraMs);
        const histCount = Array.isArray(item.historico) ? item.historico.length : 0;
        const idJs = escJsAttrSMM(item.id);
        const tituloJs = escJsAttrSMM(item.titulo || 'item');
        const loginJs = escJsAttrSMM(item.login || '');
        const senhaJs = escJsAttrSMM(item.senha || '');
        const senhaVis = senhasOcultasNaTela ? '••••••••' : escapeHtml(item.senha || '—');
        const urlSegura = /^https?:\/\/[^\s"'<>]+$/i.test(String(item.url || '').trim()) ? String(item.url).trim() : '';
        const cardCls = item.arquivada
          ? 'senha-card is-archived'
          : (stVal.nivel === 'danger' ? 'senha-card is-danger' : (stVal.nivel === 'warn' ? 'senha-card is-warn' : 'senha-card'));

        return `
          <div class="${cardCls}">
            <div class="senha-card-top">
              <div>
                <div class="senha-card-title">${escapeHtml(item.titulo || 'Sem título')}</div>
                ${urlSegura
                  ? `<a href="${escapeHtml(urlSegura)}" target="_blank" rel="noopener noreferrer" style="font-size:0.72rem;color:var(--accent);text-decoration:underline;word-break:break-all;">🔗 ${escapeHtml(urlSegura)}</a>`
                  : (item.url ? `<div style="font-size:0.72rem;color:var(--text-muted);">📍 ${escapeHtml(item.url)}</div>` : '')}
              </div>
              <span class="badge badge-muted">${escapeHtml(item.categoria || 'Outros')}</span>
            </div>

            <div class="senha-cred-box">
              ${item.login ? `
                <div class="senha-cred-row">
                  <span class="senha-cred-lbl">Login</span>
                  <span class="senha-cred-val">${escapeHtml(item.login)}</span>
                  <button type="button" class="btn btn-xs btn-ghost" onclick="copiarTexto('${loginJs}','📋 Login de ${tituloJs} copiado!')" title="Copiar login">📋</button>
                </div>` : ''}
              <div class="senha-cred-row">
                <span class="senha-cred-lbl">Senha</span>
                <span class="senha-cred-val is-pwd">${senhaVis}</span>
                <button type="button" class="btn btn-xs btn-ghost" onclick="copiarTexto('${senhaJs}','📋 Senha de ${tituloJs} copiada!')" title="Copiar senha">📋</button>
              </div>
            </div>

            ${item.obs ? `<div class="ramal-card-obs">📝 ${escapeHtml(item.obs)}</div>` : ''}

            <div class="senha-meta-row">
              <span>📅 ${escapeHtml(formatarDataHoraSenhaSMM(item.atualizadoEm || item.criadoEm))}${item.atualizadoPor ? ` • ${escapeHtml(item.atualizadoPor)}` : ''}</span>
              <span class="senha-age-chip is-${stVal.nivel}">${escapeHtml(stVal.textoValidade || stVal.textoIdade)}</span>
            </div>

            <div class="senha-actions-row">
              ${item.arquivada ? `
                <button type="button" class="btn btn-xs btn-success" onclick="restaurarSenhaOperacional('${idJs}')">♻️ Restaurar</button>
                ${podeExcluirDef ? `<button type="button" class="btn btn-xs btn-danger" onclick="excluirDefinitivoSenhaOperacional('${idJs}')">🗑️ Excluir Definitivo</button>` : `<span style="font-size:0.70rem;color:var(--text-dim);">Exclusão definitiva: Supervisor/Admin</span>`}
              ` : `
                <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="abrirModalTrocaSenha('${idJs}')">🔄 Trocar</button>
                <button type="button" class="btn btn-xs" onclick="abrirModalHistoricoSenha('${idJs}')" title="Ver histórico de trocas">🕘 Histórico${histCount ? ` (${histCount})` : ''}</button>
                <button type="button" class="btn btn-xs" onclick="editarSenhaOperacional('${idJs}')">✏️ Editar</button>
                <button type="button" class="btn btn-xs btn-ghost" onclick="arquivarSenhaOperacional('${idJs}')" title="Mover para Arquivados / Lixeira">🗄️</button>
              `}
            </div>
          </div>`;
      }).join('');
    }

    function salvarNovaSenhaOperacional() {
      const titulo = (document.getElementById('senhaTituloInput')?.value || '').trim();
      const categoria = document.getElementById('senhaCatInput')?.value || 'PCs do Plantão';
      const login = (document.getElementById('senhaLoginInput')?.value || '').trim();
      const senha = (document.getElementById('senhaValorInput')?.value || '').trim();
      const trocaCadaDiasRaw = parseInt(document.getElementById('senhaTrocaDiasInput')?.value || '0', 10);
      const trocaCadaDias = Number.isFinite(trocaCadaDiasRaw) && trocaCadaDiasRaw > 0 ? Math.min(730, trocaCadaDiasRaw) : 0;
      const url = (document.getElementById('senhaUrlInput')?.value || '').trim();
      const obs = (document.getElementById('senhaObsInput')?.value || '').trim();
      const editId = (document.getElementById('senhaEditId')?.value || '').trim();

      if (!titulo || !senha) {
        mostrarToast('⚠️ Informe pelo menos o nome do equipamento/software e a senha.');
        return;
      }

      const lista = garantirSenhasOperacionais();
      const nowIso = new Date().toISOString();
      const autor = obterAutorAtualSenhaSMM();

      if (editId) {
        const idx = lista.findIndex(x => x.id === editId);
        if (idx >= 0) {
          const prev = lista[idx];
          const hist = Array.isArray(prev.historico) ? [...prev.historico] : [];
          let atualizadoEm = prev.atualizadoEm || nowIso;
          let atualizadoPor = prev.atualizadoPor || autor;
          if (prev.senha && prev.senha !== senha) {
            hist.unshift({
              senhaAnterior: prev.senha,
              trocadaEm: nowIso,
              trocadaPor: autor,
              motivo: 'Alteração via edição do cadastro'
            });
            if (hist.length > SMM_SENHAS_HIST_MAX) hist.length = SMM_SENHAS_HIST_MAX;
            atualizadoEm = nowIso;
            atualizadoPor = autor;
          }
          lista[idx] = {
            ...prev,
            titulo,
            categoria,
            login,
            senha,
            trocaCadaDias,
            url,
            obs,
            historico: hist,
            atualizadoEm,
            atualizadoPor
          };
          registrarLog(`Cadastro de senha atualizado: ${titulo} (${categoria}).`);
          mostrarToast(`✅ "${titulo}" atualizado e sincronizado com a equipe!`);
        }
      } else {
        lista.push({
          id: 'pwd_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          titulo,
          categoria,
          login,
          senha,
          trocaCadaDias,
          url,
          obs,
          criadoEm: nowIso,
          atualizadoEm: nowIso,
          atualizadoPor: autor,
          arquivada: false,
          historico: []
        });
        registrarLog(`Nova senha operacional cadastrada: ${titulo} (${categoria}).`);
        mostrarToast(`🔑 "${titulo}" salvo e sincronizado com toda a equipe!`);
      }

      limparFormSenhaOperacional();
      tocarSomConfirmacao();
      salvarEstado();
      renderizarAbaSenhas();
    }

    function editarSenhaOperacional(id) {
      const item = garantirSenhasOperacionais().find(x => x.id === id);
      if (!item) return;
      const setVal = (elId, val) => { const el = document.getElementById(elId); if (el) el.value = val; };
      setVal('senhaEditId', item.id);
      setVal('senhaTituloInput', item.titulo || '');
      setVal('senhaCatInput', item.categoria || 'Outros');
      setVal('senhaLoginInput', item.login || '');
      setVal('senhaValorInput', item.senha || '');
      setVal('senhaTrocaDiasInput', item.trocaCadaDias ? String(item.trocaCadaDias) : '');
      setVal('senhaUrlInput', item.url || '');
      setVal('senhaObsInput', item.obs || '');
      const btn = document.getElementById('btnSaveSenha');
      if (btn) btn.textContent = '💾 Salvar Alteração';
      const btnCan = document.getElementById('btnCancelSenhaEdit');
      if (btnCan) btnCan.style.display = 'inline-flex';
      document.getElementById('senhaTituloInput')?.focus();
    }

    function limparFormSenhaOperacional() {
      ['senhaEditId', 'senhaTituloInput', 'senhaLoginInput', 'senhaValorInput', 'senhaTrocaDiasInput', 'senhaUrlInput', 'senhaObsInput']
        .forEach(elId => { const el = document.getElementById(elId); if (el) el.value = ''; });
      const btn = document.getElementById('btnSaveSenha');
      if (btn) btn.textContent = '➕ Adicionar Senha';
      const btnCan = document.getElementById('btnCancelSenhaEdit');
      if (btnCan) btnCan.style.display = 'none';
    }

    function abrirModalTrocaSenha(id) {
      const item = garantirSenhasOperacionais().find(x => x.id === id);
      if (!item) return;
      const idEl = document.getElementById('senhaTrocaItemId');
      const titEl = document.getElementById('senhaTrocaItemTitulo');
      const novaEl = document.getElementById('senhaTrocaNovaInput');
      const obsEl = document.getElementById('senhaTrocaObsInput');
      if (idEl) idEl.value = item.id;
      if (titEl) titEl.textContent = `${item.titulo}${item.login ? ` (${item.login})` : ''}`;
      if (novaEl) novaEl.value = '';
      if (obsEl) obsEl.value = '';
      document.getElementById('senhaTrocaBackdrop')?.classList.add('open');
      setTimeout(() => novaEl?.focus(), 40);
    }

    function confirmarTrocaSenhaOperacional() {
      const id = (document.getElementById('senhaTrocaItemId')?.value || '').trim();
      const nova = (document.getElementById('senhaTrocaNovaInput')?.value || '').trim();
      const motivo = (document.getElementById('senhaTrocaObsInput')?.value || '').trim();
      if (!id || !nova) {
        mostrarToast('⚠️ Informe a nova senha para registrar a troca.');
        return false;
      }
      const item = garantirSenhasOperacionais().find(x => x.id === id);
      if (!item) return false;
      if (nova === item.senha) {
        mostrarToast('⚠️ A nova senha informada é igual à senha atual.');
        return false;
      }
      const nowIso = new Date().toISOString();
      const autor = obterAutorAtualSenhaSMM();
      if (!Array.isArray(item.historico)) item.historico = [];
      item.historico.unshift({
        senhaAnterior: item.senha || '',
        trocadaEm: nowIso,
        trocadaPor: autor,
        motivo: motivo || 'Troca operacional registrada no plantão'
      });
      if (item.historico.length > SMM_SENHAS_HIST_MAX) {
        item.historico.length = SMM_SENHAS_HIST_MAX;
      }
      item.senha = nova;
      item.atualizadoEm = nowIso;
      item.atualizadoPor = autor;
      registrarLog(`Troca de senha registrada: ${item.titulo} por ${autor}.`);
      fecharModal('senhaTrocaBackdrop');
      tocarSomConfirmacao();
      salvarEstado();
      renderizarAbaSenhas();
      mostrarToast(`🔄 Nova senha de "${item.titulo}" registrada com data de hoje!`);
      return true;
    }

    function abrirModalHistoricoSenha(id) {
      const item = garantirSenhasOperacionais().find(x => x.id === id);
      if (!item) return;
      _senhaHistAtivaId = item.id;
      const titEl = document.getElementById('senhaHistTitulo');
      const subEl = document.getElementById('senhaHistSub');
      const listEl = document.getElementById('senhaHistLista');
      if (titEl) titEl.textContent = `🕘 Histórico de Trocas — ${item.titulo}`;
      if (subEl) {
        subEl.textContent = `Última atualização: ${formatarDataHoraSenhaSMM(item.atualizadoEm || item.criadoEm)} por ${item.atualizadoPor || 'Equipe SMM'} • Senhas anteriores ocultas por segurança (clique em 👁️ se precisar recuperar).`;
      }
      const hist = Array.isArray(item.historico) ? item.historico : [];
      if (listEl) {
        if (!hist.length) {
          listEl.innerHTML = `<div class="empty-state" style="padding:18px;">Nenhuma troca anterior registrada ainda para este item.</div>`;
        } else {
          listEl.innerHTML = hist.map((h, idx) => {
            const oldJs = escJsAttrSMM(h.senhaAnterior || '');
            return `
              <div class="senha-hist-item">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:0.80rem;color:var(--text);">📅 ${escapeHtml(formatarDataHoraSenhaSMM(h.trocadaEm))} — ${escapeHtml(h.trocadaPor || 'Equipe SMM')}</strong>
                  <span class="badge badge-muted">#${idx + 1}</span>
                </div>
                ${h.motivo ? `<div style="font-size:0.75rem;color:var(--text-muted);">📝 ${escapeHtml(h.motivo)}</div>` : ''}
                <div style="display:flex;align-items:center;gap:6px;margin-top:2px;">
                  <span style="font-size:0.72rem;color:var(--text-muted);">Anterior:</span>
                  <code id="senhaHistVal_${idx}" data-revealed="0" style="font-weight:800;color:var(--accent);">••••••••</code>
                  <button type="button" class="btn btn-xs btn-ghost" onclick="alternarVisibilidadeHistSenha(${idx})" title="Mostrar ou ocultar senha anterior">👁️</button>
                  <button type="button" class="btn btn-xs btn-ghost" onclick="copiarTexto('${oldJs}','📋 Senha anterior copiada!')" title="Copiar senha anterior">📋</button>
                </div>
              </div>`;
          }).join('');
        }
      }
      document.getElementById('senhaHistoricoBackdrop')?.classList.add('open');
    }

    function alternarVisibilidadeHistSenha(idx) {
      const item = garantirSenhasOperacionais().find(x => x.id === _senhaHistAtivaId);
      const h = item?.historico?.[idx];
      const el = document.getElementById(`senhaHistVal_${idx}`);
      if (!h || !el) return;
      const rev = el.getAttribute('data-revealed') === '1';
      el.setAttribute('data-revealed', rev ? '0' : '1');
      el.textContent = rev ? '••••••••' : (h.senhaAnterior || '—');
    }

    function arquivarSenhaOperacional(id) {
      const item = garantirSenhasOperacionais().find(x => x.id === id);
      if (!item) return;
      abrirConfirmacao(
        '🗄️ Arquivar Senha',
        `Mover "${item.titulo}" para Arquivados / Lixeira? Ela poderá ser restaurada em 1 clique depois.`,
        () => {
          item.arquivada = true;
          item.arquivadaEm = new Date().toISOString();
          item.arquivadaPor = obterAutorAtualSenhaSMM();
          salvarEstado();
          renderizarAbaSenhas();
          mostrarToast(`🗄️ "${item.titulo}" movida para Arquivados.`);
        },
        'Arquivar',
        true
      );
    }

    function restaurarSenhaOperacional(id) {
      const item = garantirSenhasOperacionais().find(x => x.id === id);
      if (!item) return;
      item.arquivada = false;
      delete item.arquivadaEm;
      delete item.arquivadaPor;
      salvarEstado();
      renderizarAbaSenhas();
      mostrarToast(`♻️ "${item.titulo}" restaurada para a lista ativa!`);
    }

    function excluirDefinitivoSenhaOperacional(id) {
      if (!usuarioPodeExcluirDefinitivoSenhaSMM()) {
        mostrarToast('🔒 Exclusão definitiva restrita a Supervisor ou Modo Admin.');
        return false;
      }
      const item = garantirSenhasOperacionais().find(x => x.id === id);
      if (!item) return false;
      abrirConfirmacao(
        '🗑️ Excluir Definitivamente',
        `Remover "${item.titulo}" permanentemente do banco? Esta ação não pode ser desfeita.`,
        () => {
          state.senhasOperacionais = garantirSenhasOperacionais().filter(x => x.id !== id);
          registrarLog(`Senha excluída definitivamente por ${obterAutorAtualSenhaSMM()}: ${item.titulo}.`);
          salvarEstado();
          renderizarAbaSenhas();
          mostrarToast(`🗑️ "${item.titulo}" excluída definitivamente.`);
        },
        'Excluir Definitivamente',
        true
      );
      return true;
    }

    function inferirCategoriaSenhaSMM(titulo) {
      const t = String(titulo || '').toUpperCase();
      if (/\b(PC|COMPUTADOR|NOTEBOOK|ESTAÇÃO|ESTACAO|TERMINAL|WORKSTATION|SERVIDOR)\b/.test(t)) return 'PCs do Plantão';
      if (/\b(CELULAR|TELEFONE|TABLET|RÁDIO|RADIO|SATÉLITE|SATELITE|IRIDIUM|WIFI|WI-FI|ROTEADOR|IMPRESSORA)\b/.test(t)) return 'Celular & Equip.';
      return 'Softwares & Portais';
    }

    function parsearTextoListaSenhasSMM(textoBruto) {
      const raw = String(textoBruto || '').replace(/\r\n?/g, '\n');
      const lines = raw.split('\n');
      const itens = [];
      let cur = null;

      const fecharAtual = () => {
        if (cur && cur.titulo && cur.senha) {
          cur.categoria = cur.categoria || inferirCategoriaSenhaSMM(cur.titulo);
          itens.push(cur);
        }
        cur = null;
      };

      for (const rawLine of lines) {
        const ln = rawLine.trim();
        if (!ln) {
          fecharAtual();
          continue;
        }
        if (/^SENHAS\s+SMM$/i.test(ln) || /^[-=]{3,}$/.test(ln)) continue;

        const mLogin = ln.match(/^(?:login|usu[aá]rio|user|e-?mail)\s*[:=]\s*(.+)$/i);
        const mSenha = ln.match(/^(?:senha|pass(?:word)?|pin|chave)\s*[:=]\s*(.+)$/i);
        const mUrl = ln.match(/^(?:url|site|link|endere[cç]o)\s*[:=]\s*(.+)$/i);
        const mObs = ln.match(/^(?:obs(?:erva[cç][aã]o)?|nota)\s*[:=]\s*(.+)$/i);
        const mCat = ln.match(/^categoria\s*[:=]\s*(.+)$/i);

        if (mLogin) {
          if (!cur) cur = { titulo: 'Item sem título', login: '', senha: '', url: '', obs: '', categoria: '' };
          cur.login = mLogin[1].trim();
        } else if (mSenha) {
          if (!cur) cur = { titulo: 'Item sem título', login: '', senha: '', url: '', obs: '', categoria: '' };
          cur.senha = mSenha[1].trim();
        } else if (mUrl) {
          if (!cur) cur = { titulo: 'Item sem título', login: '', senha: '', url: '', obs: '', categoria: '' };
          cur.url = mUrl[1].trim();
        } else if (mObs) {
          if (!cur) cur = { titulo: 'Item sem título', login: '', senha: '', url: '', obs: '', categoria: '' };
          cur.obs = mObs[1].trim();
        } else if (mCat) {
          if (!cur) cur = { titulo: 'Item sem título', login: '', senha: '', url: '', obs: '', categoria: '' };
          cur.categoria = mCat[1].trim();
        } else {
          if (cur && (cur.senha || cur.login)) fecharAtual();
          if (!cur) {
            cur = { titulo: ln, login: '', senha: '', url: '', obs: '', categoria: inferirCategoriaSenhaSMM(ln) };
          } else {
            cur.titulo = `${cur.titulo} — ${ln}`;
            cur.categoria = inferirCategoriaSenhaSMM(cur.titulo);
          }
        }
      }
      fecharAtual();

      const seenTitles = new Map();
      itens.forEach(it => {
        const key = it.titulo.trim().toUpperCase();
        const cnt = (seenTitles.get(key) || 0) + 1;
        seenTitles.set(key, cnt);
        it.duplicadoNaLista = cnt > 1;
      });
      return itens;
    }

    function abrirModalImportarSenhas() {
      const ta = document.getElementById('senhaImportTextarea');
      const prev = document.getElementById('senhaImportPreview');
      if (ta) ta.value = '';
      if (prev) prev.innerHTML = '<div style="font-size:0.78rem;color:var(--text-muted);">Cole o texto acima para visualizar os cards antes de salvar.</div>';
      document.getElementById('senhaImportBackdrop')?.classList.add('open');
      setTimeout(() => ta?.focus(), 40);
    }

    function atualizarPreviewImportSenhas() {
      const ta = document.getElementById('senhaImportTextarea');
      const prev = document.getElementById('senhaImportPreview');
      const btn = document.getElementById('btnConfirmarImportSenhas');
      const itens = parsearTextoListaSenhasSMM(ta?.value || '');
      if (btn) btn.textContent = itens.length ? `📥 Importar ${itens.length} Item(ns)` : '📥 Importar Itens';
      if (!prev) return;
      if (!itens.length) {
        prev.innerHTML = '<div style="font-size:0.78rem;color:var(--text-muted);">Nenhum bloco válido detectado ainda (cada bloco precisa de Título e linha <code>Senha: ...</code>).</div>';
        return;
      }
      const temDup = itens.some(i => i.duplicadoNaLista);
      prev.innerHTML = `${temDup ? '<div class="badge badge-warn" style="align-self:flex-start;">⚠️ Há título repetido na lista colada — revise antes de importar, se desejar.</div>' : ''}
        ${itens.map((it, i) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 9px;border:1px solid ${it.duplicadoNaLista ? 'var(--warn)' : 'var(--border)'};border-radius:7px;background:var(--bg-subtle);font-size:0.77rem;flex-wrap:wrap;">
            <div>
              <strong>${i + 1}. ${escapeHtml(it.titulo)}</strong>
              <span class="badge badge-muted" style="margin-left:5px;">${escapeHtml(it.categoria)}</span>
              ${it.duplicadoNaLista ? '<span class="badge badge-warn" style="margin-left:4px;">Título repetido</span>' : ''}
            </div>
            <div class="mono" style="color:var(--text-muted);">
              ${it.login ? `Login: <b>${escapeHtml(it.login)}</b> • ` : ''}Senha: <b style="color:var(--accent);">${escapeHtml(it.senha)}</b>
            </div>
          </div>`).join('')}`;
    }

    function confirmarImportarListaSenhas() {
      const ta = document.getElementById('senhaImportTextarea');
      const itens = parsearTextoListaSenhasSMM(ta?.value || '');
      if (!itens.length) {
        mostrarToast('⚠️ Cole pelo menos um bloco válido com Título e Senha.');
        return 0;
      }
      const lista = garantirSenhasOperacionais();
      const nowIso = new Date().toISOString();
      const autor = obterAutorAtualSenhaSMM();
      itens.forEach((it, idx) => {
        lista.push({
          id: `pwd_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          titulo: it.titulo,
          categoria: it.categoria || 'Outros',
          login: it.login || '',
          senha: it.senha,
          trocaCadaDias: 0,
          url: it.url || '',
          obs: it.obs || '',
          criadoEm: nowIso,
          atualizadoEm: nowIso,
          atualizadoPor: autor,
          arquivada: false,
          historico: []
        });
      });
      registrarLog(`Importados ${itens.length} registro(s) no Quadro de Senhas Operacionais por ${autor}.`);
      fecharModal('senhaImportBackdrop');
      tocarSomConfirmacao();
      salvarEstado();
      renderizarAbaSenhas();
      mostrarToast(`📥 ${itens.length} senha(s) importada(s) e sincronizada(s) com a equipe!`);
      return itens.length;
    }

    /* -------------------------------------------------------------------------
       15C. ESCALA SEMANAL DE LIMPEZA DO ANDAR (CH-12 / CH-13 / CH-30)
       ------------------------------------------------------------------------- */
    function garantirLimpeza() {
      if (!state.limpeza || typeof state.limpeza !== 'object') {
        state.limpeza = JSON.parse(JSON.stringify(DEFAULT_LIMPEZA));
      }
      const l = state.limpeza;
      if (!Array.isArray(l.order) || l.order.length !== 3) l.order = [...DEFAULT_LIMPEZA.order];
      if (!l.anchorMonday || !/^\d{4}-\d{2}-\d{2}$/.test(l.anchorMonday)) l.anchorMonday = DEFAULT_LIMPEZA.anchorMonday;
      if (typeof l.anchorIndex !== 'number' || l.anchorIndex < 0 || l.anchorIndex > 2) l.anchorIndex = 0;
      if (!l.period) l.period = 'NEXT12';
      if (!l.year) l.year = new Date().getFullYear();
      if (typeof l.regras !== 'string') l.regras = DEFAULT_LIMPEZA.regras;
      if (!l.overrides || typeof l.overrides !== 'object') l.overrides = {};
      if (!l.checks || typeof l.checks !== 'object') l.checks = {};
      return l;
    }

    function isoParaDataLocal(iso) {
      const [y, m, d] = String(iso || '').split('-').map(Number);
      return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0);
    }

    function obterSegundaFeiraISO(dateObj = new Date()) {
      const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 12, 0, 0);
      const day = d.getDay(); // 0=Dom, 1=Seg, ..., 6=Sáb
      const diffToMon = day === 0 ? -6 : (1 - day);
      d.setDate(d.getDate() + diffToMon);
      return formatDateISO(d);
    }

    function somarDiasISO(iso, days) {
      const d = isoParaDataLocal(iso);
      d.setDate(d.getDate() + days);
      return formatDateISO(d);
    }

    function diferencaSemanasISO(mondayA, mondayB) {
      const a = isoParaDataLocal(mondayA).getTime();
      const b = isoParaDataLocal(mondayB).getTime();
      return Math.round((b - a) / (7 * 86400000));
    }

    function obterNumeroSemanaISO(mondayIso) {
      const d = isoParaDataLocal(mondayIso);
      const thursday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3, 12, 0, 0);
      const yearStart = new Date(thursday.getFullYear(), 0, 1, 12, 0, 0);
      return Math.ceil((((thursday - yearStart) / 86400000) + 1) / 7);
    }

    function formatarDataCurtaLimpeza(iso) {
      const [y, m, d] = String(iso || '').split('-');
      return `${d}/${m}`;
    }

    function calcularSetorSemanaLimpeza(mondayIso, cfg) {
      const diff = diferencaSemanasISO(cfg.anchorMonday, mondayIso);
      const idx = ((cfg.anchorIndex + diff) % 3 + 3) % 3;
      const autoSector = cfg.order[idx] || 'CH-12';
      const ov = cfg.overrides && cfg.overrides[mondayIso];
      if (ov && LIMPEZA_SECTORS_META[ov]) {
        return { sector: ov, autoSector, isOverride: ov !== autoSector };
      }
      return { sector: autoSector, autoSector, isOverride: false };
    }

    function obterTituloPeriodoLimpeza(cfg) {
      const map = {
        NEXT12: 'Próximas 12 Semanas',
        Q1: `1º Trimestre / ${cfg.year} (Dez–Fev)`,
        Q2: `2º Trimestre / ${cfg.year} (Mar–Mai)`,
        Q3: `3º Trimestre / ${cfg.year} (Jun–Ago)`,
        Q4: `4º Trimestre / ${cfg.year} (Set–Nov)`,
        S1: `1º Semestre / ${cfg.year} (Jan–Jun)`,
        S2: `2º Semestre / ${cfg.year} (Jul–Dez)`,
        YEAR: `Ano Completo — ${cfg.year}`
      };
      return map[cfg.period] || map.NEXT12;
    }

    function gerarSemanasPeriodoLimpeza(cfg) {
      const curMonday = obterSegundaFeiraISO(new Date());
      const mondays = [];
      if (cfg.period === 'NEXT12') {
        for (let i = 0; i < 12; i++) mondays.push(somarDiasISO(curMonday, i * 7));
      } else {
        const y = Number(cfg.year) || 2027;
        let dtIni = null, dtFim = null;
        if (cfg.period === 'Q1') {
          dtIni = new Date(y - 1, 11, 1, 12, 0, 0);
          dtFim = new Date(y, 2, 0, 12, 0, 0);
        } else {
          const ranges = {
            Q2: [2, 4], Q3: [5, 7], Q4: [8, 10],
            S1: [0, 5], S2: [6, 11], YEAR: [0, 11]
          };
          const [mIni, mFim] = ranges[cfg.period] || [0, 11];
          dtIni = new Date(y, mIni, 1, 12, 0, 0);
          dtFim = new Date(y, mFim + 1, 0, 12, 0, 0);
        }
        let mCursor = obterSegundaFeiraISO(dtIni);
        const endIso = formatDateISO(dtFim);
        let guard = 0;
        while (mCursor <= endIso && guard < 60) {
          mondays.push(mCursor);
          mCursor = somarDiasISO(mCursor, 7);
          guard++;
        }
      }
      return mondays.map(mon => {
        const sun = somarDiasISO(mon, 6);
        const calc = calcularSetorSemanaLimpeza(mon, cfg);
        const check = (cfg.checks && cfg.checks[mon]) || { done: false, resp: '', obs: '', doneAt: '' };
        const sameYear = mon.slice(0, 4) === sun.slice(0, 4);
        const labelRange = sameYear
          ? `${formatarDataCurtaLimpeza(mon)} a ${formatarDataCurtaLimpeza(sun)}/${sun.slice(0, 4)}`
          : `${formatarDataCurtaLimpeza(mon)}/${mon.slice(2, 4)} a ${formatarDataCurtaLimpeza(sun)}/${sun.slice(2, 4)}`;
        return {
          mondayIso: mon,
          sundayIso: sun,
          labelRange,
          weekNum: obterNumeroSemanaISO(mon),
          sector: calc.sector,
          autoSector: calc.autoSector,
          isOverride: calc.isOverride,
          isCurrent: mon === curMonday,
          check
        };
      });
    }

    function definirSetorSemanaAtualLimpeza(sector) {
      if (!LIMPEZA_SECTORS_META[sector]) return;
      const cfg = garantirLimpeza();
      const curMonday = obterSegundaFeiraISO(new Date());
      const idx = cfg.order.indexOf(sector);
      cfg.anchorMonday = curMonday;
      cfg.anchorIndex = idx >= 0 ? idx : 0;
      if (cfg.overrides && cfg.overrides[curMonday]) delete cfg.overrides[curMonday];
      salvarEstado();
      atualizarContadoresTopo();
      renderizarAbaLimpeza();
      mostrarToast(`🧹 Rodízio atualizado: ${sector} limpa ESTA semana (próximas recalculadas)!`);
    }

    function alterarSetorSemanaPontual(mondayIso, newSector) {
      const cfg = garantirLimpeza();
      if (newSector === '__AUTO__') {
        delete cfg.overrides[mondayIso];
      } else if (LIMPEZA_SECTORS_META[newSector]) {
        const diff = diferencaSemanasISO(cfg.anchorMonday, mondayIso);
        const autoIdx = ((cfg.anchorIndex + diff) % 3 + 3) % 3;
        const autoSector = cfg.order[autoIdx];
        if (newSector === autoSector) delete cfg.overrides[mondayIso];
        else cfg.overrides[mondayIso] = newSector;
      }
      salvarEstado();
      atualizarContadoresTopo();
      renderizarAbaLimpeza();
      mostrarToast(`🔁 Troca pontual salva para a semana de ${formatarDataCurtaLimpeza(mondayIso)}.`);
    }

    function alternarCheckLimpezaSemana(mondayIso) {
      const cfg = garantirLimpeza();
      const prev = cfg.checks[mondayIso] || { done: false, resp: '', obs: '', doneAt: '' };
      const novoDone = !prev.done;
      const autor = (typeof obterAutorPadraoUsuario === 'function' ? obterAutorPadraoUsuario() : '');
      cfg.checks[mondayIso] = {
        ...prev,
        done: novoDone,
        resp: novoDone ? (prev.resp || autor) : prev.resp,
        doneAt: novoDone ? new Date().toISOString() : ''
      };
      salvarEstado();
      renderizarAbaLimpeza();
      mostrarToast(novoDone ? `✅ Limpeza da semana ${formatarDataCurtaLimpeza(mondayIso)} marcada como feita!` : `↩ Limpeza reaberta como pendente.`);
    }

    function atualizarObsLimpezaSemana(mondayIso, val) {
      const cfg = garantirLimpeza();
      const prev = cfg.checks[mondayIso] || { done: false, resp: '', obs: '', doneAt: '' };
      cfg.checks[mondayIso] = { ...prev, obs: String(val || '').trim() };
      salvarEstado();
      const sheet = document.getElementById('limpezaA4Sheet');
      if (sheet) sheet.innerHTML = montarHtmlFolhaGeladeiraA4(cfg, gerarSemanasPeriodoLimpeza(cfg));
    }

    function atualizarConfigLimpeza() {
      const cfg = garantirLimpeza();
      const ordVal = document.getElementById('limpezaOrderSelect')?.value || 'CH-12,CH-13,CH-30';
      const newOrder = ordVal.split(',').filter(s => LIMPEZA_SECTORS_META[s]);
      if (newOrder.length === 3) {
        const curMonday = obterSegundaFeiraISO(new Date());
        const curSector = calcularSetorSemanaLimpeza(curMonday, cfg).sector;
        cfg.order = newOrder;
        cfg.anchorMonday = curMonday;
        cfg.anchorIndex = Math.max(0, newOrder.indexOf(curSector));
      }
      cfg.period = document.getElementById('limpezaPeriodSelect')?.value || 'NEXT12';
      cfg.year = Number(document.getElementById('limpezaYearSelect')?.value || 2027);
      salvarEstado();
      renderizarAbaLimpeza();
    }

    function atualizarRegrasLimpeza(val) {
      const cfg = garantirLimpeza();
      cfg.regras = String(val || '');
      salvarEstado();
      const sheet = document.getElementById('limpezaA4Sheet');
      if (sheet) sheet.innerHTML = montarHtmlFolhaGeladeiraA4(cfg, gerarSemanasPeriodoLimpeza(cfg));
      mostrarToast('📝 Regras da folha da geladeira atualizadas!');
    }

    function montarHtmlFolhaGeladeiraA4(cfg, semanas) {
      const tituloPeriodo = obterTituloPeriodoLimpeza(cfg);
      const crest = (typeof BRASAO_CH122_DATA_URL === 'string' && BRASAO_CH122_DATA_URL)
        ? `<img src="${BRASAO_CH122_DATA_URL}" alt="Brasão CH-12.2" style="width:52px;height:52px;border-radius:50%;object-fit:cover;border:2px solid #0f172a;flex-shrink:0;" />`
        : '';
      const compact = semanas.length > 26;
      const tdPad = compact ? 'padding:3px 6px;font-size:10px;' : 'padding:5px 8px;font-size:11.5px;';
      const rowsHtml = semanas.map(s => {
        const m = LIMPEZA_SECTORS_META[s.sector] || LIMPEZA_SECTORS_META['CH-12'];
        const curMark = s.isCurrent ? ' ★ ATUAL' : '';
        const trocaMark = s.isOverride ? ' <span style="font-size:9px;color:#475569;font-weight:700;">(troca)</span>' : '';
        const vistoTxt = s.check?.done
          ? `✅ Feito${s.check.resp ? ` (${escapeHtml(s.check.resp)})` : ''}`
          : '';
        return `<tr style="${s.isCurrent ? 'outline:2px solid #0f172a;background:#f8fafc;' : ''}">
          <td style="border:1px solid #334155;${tdPad}text-align:center;font-weight:700;color:#334155;">S${pad2(s.weekNum)}</td>
          <td style="border:1px solid #334155;${tdPad}font-weight:${s.isCurrent ? '900' : '600'};white-space:nowrap;">${escapeHtml(s.labelRange)}${curMark ? `<span style="font-size:9px;background:#0f172a;color:#fff;padding:1px 4px;border-radius:3px;margin-left:4px;">ATUAL</span>` : ''}</td>
          <td style="border:1px solid #334155;${tdPad}text-align:center;font-weight:900;background:${m.bg};color:${m.text};letter-spacing:0.03em;">${escapeHtml(m.label)}${trocaMark}</td>
          <td style="border:1px solid #334155;${tdPad}min-width:110px;color:#065f46;font-weight:700;">${vistoTxt}</td>
          <td style="border:1px solid #334155;${tdPad}color:#334155;">${escapeHtml(s.check?.obs || '')}</td>
        </tr>`;
      }).join('');

      const regrasLinhas = String(cfg.regras || '').split('\n').map(l => l.trim()).filter(Boolean)
        .map(l => `<div style="margin:2px 0;">${escapeHtml(l)}</div>`).join('');

      return `
        <div style="color:#0f172a;font-family:Arial,Helvetica,sans-serif;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:3px solid #0f172a;padding-bottom:8px;margin-bottom:10px;">
            <div style="display:flex;align-items:center;gap:10px;">
              ${crest}
              <div>
                <div style="font-size:10px;font-weight:700;letter-spacing:0.06em;color:#334155;text-transform:uppercase;">Marinha do Brasil • Centro de Hidrografia da Marinha</div>
                <div style="font-size:18px;font-weight:900;color:#0f172a;line-height:1.15;">ESCALA DE LIMPEZA DO ANDAR</div>
                <div style="font-size:11px;font-weight:700;color:#0284c7;">Rodízio Semanal: ${escapeHtml(cfg.order.join(' → '))} • ${escapeHtml(tituloPeriodo)}</div>
              </div>
            </div>
            <div style="text-align:right;font-size:10px;color:#475569;">
              <div><strong>Copa / Área Comum</strong></div>
              <div>Atualizado: ${formatDateBR(formatDateISO(new Date()))}</div>
            </div>
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
            ${cfg.order.map(sec => {
              const m = LIMPEZA_SECTORS_META[sec];
              return `<span style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:4px;border:1px solid ${m.color};background:${m.bg};color:${m.text};font-size:10.5px;font-weight:800;">■ ${escapeHtml(m.label)} (${escapeHtml(m.desc)})</span>`;
            }).join('')}
          </div>

          <table style="width:100%;border-collapse:collapse;margin-bottom:10px;">
            <thead>
              <tr>
                <th style="border:1px solid #0f172a;background:#0f172a;color:#fff;${tdPad}text-align:center;width:44px;">SEM.</th>
                <th style="border:1px solid #0f172a;background:#0f172a;color:#fff;${tdPad}text-align:left;">PERÍODO (SEG–DOM)</th>
                <th style="border:1px solid #0f172a;background:#0f172a;color:#fff;${tdPad}text-align:center;width:96px;">SETOR</th>
                <th style="border:1px solid #0f172a;background:#0f172a;color:#fff;${tdPad}text-align:left;width:130px;">VISTO / RESPONSÁVEL</th>
                <th style="border:1px solid #0f172a;background:#0f172a;color:#fff;${tdPad}text-align:left;">OBSERVAÇÕES</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>

          ${regrasLinhas ? `<div style="border:1px solid #94a3b8;background:#f8fafc;border-radius:5px;padding:7px 10px;font-size:10px;line-height:1.35;color:#1e293b;">
            <div style="font-weight:900;margin-bottom:2px;color:#0f172a;">ORIENTAÇÕES — GELADEIRA DA COPA</div>
            ${regrasLinhas}
          </div>` : ''}
        </div>
      `;
    }

    function renderizarAbaLimpeza() {
      const cfg = garantirLimpeza();
      const curMonday = obterSegundaFeiraISO(new Date());
      const semanas = gerarSemanasPeriodoLimpeza(cfg);
      const curInfo = calcularSetorSemanaLimpeza(curMonday, cfg);
      const next1Mon = somarDiasISO(curMonday, 7);
      const next2Mon = somarDiasISO(curMonday, 14);
      const next1 = calcularSetorSemanaLimpeza(next1Mon, cfg);
      const next2 = calcularSetorSemanaLimpeza(next2Mon, cfg);
      const curMeta = LIMPEZA_SECTORS_META[curInfo.sector];

      const hdrBadge = document.getElementById('limpezaAtualHeaderBadge');
      if (hdrBadge) {
        hdrBadge.textContent = `Semana Atual: ${curInfo.sector}`;
        hdrBadge.className = `badge ${curMeta.badgeCls}`;
      }

      const heroEl = document.getElementById('limpezaHeroCards');
      if (heroEl) {
        const curCheck = cfg.checks[curMonday] || {};
        const cards = [
          { kicker: 'Esta Semana', mon: curMonday, info: curInfo, extra: `<button type="button" class="btn btn-xs ${curCheck.done ? 'btn-success' : 'btn-primary'}" onclick="alternarCheckLimpezaSemana('${curMonday}')">${curCheck.done ? '✅ Feita' : 'Marcar feita'}</button>` },
          { kicker: 'Próxima Semana', mon: next1Mon, info: next1, extra: '' },
          { kicker: 'Daqui a 2 Semanas', mon: next2Mon, info: next2, extra: '' }
        ];
        heroEl.innerHTML = cards.map(c => {
          const m = LIMPEZA_SECTORS_META[c.info.sector];
          const sun = somarDiasISO(c.mon, 6);
          return `<div class="limpeza-hero-card ${m.cls}">
            <div class="limpeza-hero-kicker">${escapeHtml(c.kicker)}${c.info.isOverride ? ' • Troca' : ''}</div>
            <div class="limpeza-hero-sector" style="color:${m.color};">
              <span>${escapeHtml(m.label)}</span>
              ${c.extra}
            </div>
            <div class="limpeza-hero-range">${formatarDataCurtaLimpeza(c.mon)} a ${formatarDataCurtaLimpeza(sun)}/${sun.slice(0, 4)} • ${escapeHtml(m.desc)}</div>
          </div>`;
        }).join('');
      }

      const btnsEl = document.getElementById('limpezaCurrentBtns');
      if (btnsEl) {
        btnsEl.innerHTML = ['CH-12', 'CH-13', 'CH-30'].map(sec => {
          const m = LIMPEZA_SECTORS_META[sec];
          const act = curInfo.sector === sec ? m.activeCls : '';
          return `<button type="button" class="limpeza-sector-btn ${act}" onclick="definirSetorSemanaAtualLimpeza('${sec}')">${sec}</button>`;
        }).join('');
      }

      const ordSel = document.getElementById('limpezaOrderSelect');
      if (ordSel) ordSel.value = cfg.order.join(',');
      const perSel = document.getElementById('limpezaPeriodSelect');
      if (perSel) perSel.value = cfg.period;
      const yrSel = document.getElementById('limpezaYearSelect');
      if (yrSel) {
        yrSel.value = String(cfg.year);
        yrSel.disabled = cfg.period === 'NEXT12';
      }
      const regEl = document.getElementById('limpezaRegrasInput');
      if (regEl && document.activeElement !== regEl) regEl.value = cfg.regras || '';

      const tb = document.getElementById('limpezaTableBody');
      if (tb) {
        tb.innerHTML = semanas.map(s => {
          const m = LIMPEZA_SECTORS_META[s.sector];
          const opts = ['CH-12', 'CH-13', 'CH-30'].map(sec => `<option value="${sec}" ${s.sector === sec ? 'selected' : ''}>${sec}</option>`).join('')
            + (s.isOverride ? `<option value="__AUTO__">↺ Auto (${s.autoSector})</option>` : '');
          return `<tr class="${s.isCurrent ? 'is-current-week' : ''}">
            <td class="mono" style="font-weight:700;">S${pad2(s.weekNum)}</td>
            <td style="white-space:nowrap;"><strong>${escapeHtml(s.labelRange)}</strong>${s.isCurrent ? ` <span class="badge badge-success">ATUAL</span>` : ''}</td>
            <td>
              <select class="inline-input" style="font-weight:800;color:${m.color};border-left:3px solid ${m.color};" onchange="alterarSetorSemanaPontual('${s.mondayIso}',this.value)">${opts}</select>
              ${s.isOverride ? `<div style="font-size:0.64rem;color:var(--warn);">Troca (auto: ${escapeHtml(s.autoSector)})</div>` : ''}
            </td>
            <td>
              <button type="button" class="btn btn-xs ${s.check?.done ? 'btn-success' : 'btn-ghost'}" style="width:100%;" onclick="alternarCheckLimpezaSemana('${s.mondayIso}')">${s.check?.done ? '✅ Feita' : '⏳ Pendente'}</button>
            </td>
            <td>
              <input class="inline-input" type="text" value="${escapeHtml(s.check?.obs || '')}" placeholder="Ex.: Trocado c/ CH-13, material reposto..." onchange="atualizarObsLimpezaSemana('${s.mondayIso}',this.value)" />
            </td>
          </tr>`;
        }).join('');
      }

      const metaBdg = document.getElementById('limpezaA4MetaBadge');
      if (metaBdg) metaBdg.textContent = `${semanas.length} semana(s) • ${obterTituloPeriodoLimpeza(cfg)}`;
      const sheet = document.getElementById('limpezaA4Sheet');
      if (sheet) sheet.innerHTML = montarHtmlFolhaGeladeiraA4(cfg, semanas);
    }

    function imprimirTabelaLimpezaA4() {
      const cfg = garantirLimpeza();
      const html = montarHtmlFolhaGeladeiraA4(cfg, gerarSemanasPeriodoLimpeza(cfg));
      document.getElementById('printArea').innerHTML = html;
      window.print();
    }

    function exportarTabelaLimpezaHTML() {
      const cfg = garantirLimpeza();
      const semanas = gerarSemanasPeriodoLimpeza(cfg);
      const body = montarHtmlFolhaGeladeiraA4(cfg, semanas);
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Escala de Limpeza do Andar — CH-12 / CH-13 / CH-30</title><style>@page{size:A4 portrait;margin:10mm;}*{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}body{margin:0;padding:14px;background:#fff;}</style></head><body>${body}</body></html>`;
      baixarArquivo(`ESCALA_LIMPEZA_ANDAR_${cfg.period}_${cfg.year}.html`, html, 'text/html;charset=utf-8');
      mostrarToast('📄 Folha A4 da limpeza baixada (.HTML)!');
    }

    function exportarTabelaLimpezaXLS() {
      const cfg = garantirLimpeza();
      const semanas = gerarSemanasPeriodoLimpeza(cfg);
      const body = montarHtmlFolhaGeladeiraA4(cfg, semanas);
      const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Escala de Limpeza</title></head><body>${body}</body></html>`;
      baixarArquivo(`ESCALA_LIMPEZA_ANDAR_${cfg.period}_${cfg.year}.xls`, html, 'application/vnd.ms-excel;charset=utf-8');
      mostrarToast('📊 Escala de limpeza exportada em .XLS!');
    }

    function abrirModalBizu() { renderizarRamaisNoBizu(); document.getElementById('bizuBackdrop').classList.add('open'); }
    function selecionarTemaDiretoConfig(themeId) {
      const norm = normalizarTemaSmmV52(themeId);
      state.settings.theme = norm;
      try { localStorage.setItem(SMM_THEME_STORAGE_KEY, norm); } catch (_) {}
      const thSel = document.getElementById('cfgThemeSelect');
      if (thSel) thSel.value = norm;
      aplicarTemaUI();
      atualizarBotoesTemaConfig();
      salvarEstado();
      const curT = THEME_ORDER.find(t => t.id === norm);
      mostrarToast(`🎨 Paleta aplicada: ${curT?.label || norm}`);
    }
    function atualizarBotoesTemaConfig() {
      const cur = normalizarTemaSmmV52(state.settings.theme);
      document.querySelectorAll('#cfgThemeCards .cfg-theme-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-theme-pick') === cur);
      });
    }

    function abrirModalConfig() {
      document.getElementById('cfgShiftStart').value = state.settings.shiftStart || '07:30';
      document.getElementById('cfgSoundMode').value = state.settings.soundMode || 'repeat';
      document.getElementById('cfgHandoverTime').value = state.settings.handoverAlertTime || '06:30';
      document.getElementById('cfgHandoverEnabled').checked = state.settings.handoverAlertEnabled !== false;
      document.getElementById('cfgLdmAutoMark').checked = state.settings.ldmAutoMark !== false;
      const guideEl = document.getElementById('cfgGuideModeEnabled');
      if (guideEl) guideEl.checked = obterEstadoModoGuiaSMM();
      atualizarBotoesTemaConfig();
      atualizarBadgeLixeiraSMM();
      if (typeof renderizarPainelPerfConfigSMM === 'function') renderizarPainelPerfConfigSMM();
      if (typeof atualizarPainelConfigPastaBpmeV56 === 'function') atualizarPainelConfigPastaBpmeV56();
      const thSel = document.getElementById('cfgThemeSelect');
      if (thSel) thSel.value = normalizarTemaSmmV52(state.settings.theme);
      const vgSel = document.getElementById('cfgVoiceGender');
      if (vgSel) vgSel.value = state.settings.voiceGender || 'female';
      const vrSel = document.getElementById('cfgVoiceRate');
      if (vrSel) vrSel.value = String(state.settings.voiceRate || 1.28);
      const skEl = document.getElementById('cfgSimcostaKey');
      if (skEl) skEl.value = state.settings.simcostaApiKey || '';
      const sbEl = document.getElementById('cfgSimcostaBuoys');
      if (sbEl) sbEl.value = state.settings.simcostaBuoyIds || '';
      const domEl = document.getElementById('cfgCustomPublicBaseUrl');
      if (domEl) {
        let savedDom = '';
        try { savedDom = localStorage.getItem('smm_custom_public_base_url_v53') || ''; } catch (_) {}
        domEl.value = (typeof sectionData !== 'undefined' && sectionData?.customPublicBaseUrl) || state.settings.customPublicBaseUrl || savedDom || '';
      }
      const mskEl = document.getElementById('cfgMaskPersonalTokenUrl');
      if (mskEl) {
        let savedMsk = false;
        try { savedMsk = localStorage.getItem('smm_mask_personal_token_v53') === '1'; } catch (_) {}
        mskEl.checked = Boolean((typeof sectionData !== 'undefined' && sectionData?.maskPersonalTokenUrl) || state.settings.maskPersonalTokenUrl || savedMsk);
      }
      const lt = state.settings.ldmTimes || DEFAULT_LDM_TIMES;
      for (let i = 0; i < 4; i++) {
        const el = document.getElementById(`cfgLdm${i}`);
        if (el) el.value = lt[i] || DEFAULT_LDM_TIMES[i];
      }
      document.getElementById('cfgTasksBody').innerHTML = DEFAULT_SCHEDULED_TASKS.map(t => {
        const ov = (state.settings.taskOverrides && state.settings.taskOverrides[t.id]) || {};
        return `<tr>
          <td><strong>${escapeHtml(t.title)}</strong>${t.provisional ? `<div style="font-size:0.74rem;color:var(--warn);">${escapeHtml(t.provisionalHint || '')}</div>` : ''}</td>
          <td><input class="cfg-time-input mono" type="text" data-smm-time="hhmm" inputmode="numeric" maxlength="5" placeholder="HH:MM" data-cfg-time="${t.id}" value="${escapeHtml(ov.time || t.time)}" /></td>
          <td><label style="display:flex;align-items:center;gap:5px;"><input type="checkbox" data-cfg-alert="${t.id}" ${(typeof ov.alertEnabled === 'boolean' ? ov.alertEnabled : t.alertEnabled) ? 'checked' : ''} /> Ativo</label></td>
          <td><span class="badge ${t.conditionalCnpa ? 'badge-purple' : t.daysOfWeek ? 'badge-muted' : 'badge-info'}">${t.conditionalCnpa ? 'Se CNPA ontem' : t.daysOfWeek ? formatDaysLabel(t.daysOfWeek) : 'Diária'}</span></td>
        </tr>`;
      }).join('');
      document.getElementById('configBackdrop').classList.add('open');
    }
    function salvarConfiguracoes() {
      state.settings.shiftStart = document.getElementById('cfgShiftStart').value || '07:30';
      state.settings.soundMode = document.getElementById('cfgSoundMode').value || 'repeat';
      state.settings.handoverAlertTime = document.getElementById('cfgHandoverTime').value || '06:30';
      state.settings.handoverAlertEnabled = document.getElementById('cfgHandoverEnabled').checked;
      state.settings.ldmAutoMark = document.getElementById('cfgLdmAutoMark').checked;
      const thSel = document.getElementById('cfgThemeSelect');
      if (thSel) {
        state.settings.theme = normalizarTemaSmmV52(thSel.value);
        try { localStorage.setItem(SMM_THEME_STORAGE_KEY, state.settings.theme); } catch (_) {}
      }
      const vgSel = document.getElementById('cfgVoiceGender');
      if (vgSel) state.settings.voiceGender = vgSel.value || 'female';
      const vrSel = document.getElementById('cfgVoiceRate');
      if (vrSel) state.settings.voiceRate = parseFloat(vrSel.value) || 1.28;
      const skEl = document.getElementById('cfgSimcostaKey');
      if (skEl) state.settings.simcostaApiKey = skEl.value.trim();
      const sbEl = document.getElementById('cfgSimcostaBuoys');
      if (sbEl) state.settings.simcostaBuoyIds = sbEl.value.trim();
      const domEl = document.getElementById('cfgCustomPublicBaseUrl');
      if (domEl) {
        let domVal = String(domEl.value || '').trim();
        if (domVal && !/^https?:\/\//i.test(domVal)) domVal = 'https://' + domVal;
        if (domVal && !domVal.endsWith('/')) domVal += '/';
        state.settings.customPublicBaseUrl = domVal;
        try { localStorage.setItem('smm_custom_public_base_url_v53', domVal); } catch (_) {}
        if (typeof sectionData !== 'undefined' && sectionData) sectionData.customPublicBaseUrl = domVal;
      }
      const mskEl = document.getElementById('cfgMaskPersonalTokenUrl');
      if (mskEl) {
        const msk = Boolean(mskEl.checked);
        state.settings.maskPersonalTokenUrl = msk;
        try { localStorage.setItem('smm_mask_personal_token_v53', msk ? '1' : '0'); } catch (_) {}
        if (typeof sectionData !== 'undefined' && sectionData) sectionData.maskPersonalTokenUrl = msk;
      }
      state.settings.ldmTimes = [0, 1, 2, 3].map(i => document.getElementById(`cfgLdm${i}`).value || DEFAULT_LDM_TIMES[i]);
      if (!state.settings.taskOverrides) state.settings.taskOverrides = {};
      DEFAULT_SCHEDULED_TASKS.forEach(t => {
        const tm = document.querySelector(`[data-cfg-time="${t.id}"]`), al = document.querySelector(`[data-cfg-alert="${t.id}"]`);
        if (tm && al) state.settings.taskOverrides[t.id] = { time: tm.value || t.time, alertEnabled: al.checked };
      });
      verificarLdmAutomatico(new Date(), false);
      if (typeof registrarMudancaRegraAuto === 'function') {
        registrarMudancaRegraAuto('Configurações', 'Horários e preferências operacionais atualizados', `Início turno: ${state.settings.shiftStart} • Passagem: ${state.settings.handoverAlertTime} • LDM: ${(state.settings.ldmTimes || []).join(', ')} • Tema: ${state.settings.theme}`, '', { save: true });
      }
      salvarEstado(); fecharModal('configBackdrop'); renderizarTudo(); mostrarToast('💾 Configurações salvas!');
    }
    function restaurarPadroesConfig() {
      abrirConfirmacao('↻ Restaurar Padrões', 'Deseja restaurar tema (Claro Neutro), voz natural (1.3x), horários do checklist, LDM e Passagem para o padrão?', () => {
        state.settings.theme = 'light';
        try { localStorage.setItem(SMM_THEME_STORAGE_KEY, 'light'); } catch (_) {}
        state.settings.voiceGender = 'female';
        state.settings.voiceRate = 1.28;
        state.settings.voiceName = '';
        state.settings.shiftStart = '07:30';
        state.settings.soundMode = 'repeat';
        state.settings.ldmTimes = [...DEFAULT_LDM_TIMES];
        state.settings.ldmAutoMark = true;
        state.settings.handoverAlertTime = '06:30';
        state.settings.handoverAlertEnabled = true;
        state.settings.taskOverrides = {};
        salvarEstado(); abrirModalConfig(); renderizarTudo();
        mostrarToast('↻ Padrões restaurados.');
      }, 'Restaurar Padrões', true);
    }
    function exportarBackupCompletoJSON() {
      const cnpaArchive = typeof carregarAcervoCnpa === 'function' ? carregarAcervoCnpa() : { lastNumber: 0, items: [], deletedIds: [] };
      const historyDays = typeof carregarHistoricoDias === 'function' ? carregarHistoricoDias() : [];
      const pacote = {
        format: 'SMM_FULL_BACKUP_V2',
        appVersion: 'v28',
        exportedAt: new Date().toISOString(),
        terminal: cloudSyncCfg?.terminal || 'Este PC',
        counts: {
          bpmes: (state.bpmes || []).length,
          muralRecados: (state.muralRecados || []).length,
          scheduleDays: (state.schedule || []).length,
          cnpaItems: (cnpaArchive.items || []).length,
          historyDays: historyDays.length,
          sectionFiles: (sectionData?.files || []).length,
          sectionRuns: (sectionData?.runs || []).length,
          auditoria: (sectionData?.auditoriaIncorretos || []).length,
          aprovacoes: (sectionData?.aprovacoesComando || []).length,
          licoes: (sectionData?.licoesAprendidas || []).length,
          regras: (sectionData?.historicoRegras || []).length
        },
        state,
        cnpaArchive,
        historyDays,
        sectionData
      };
      baixarArquivo(`smm-backup-total-v2-${formatDateISO(new Date())}.json`, JSON.stringify(pacote, null, 2), 'application/json');
      mostrarToast('💾 Backup Total Unificado (.JSON v2) exportado!');
    }
    function importarBackupCompletoJSON(ev) {
      const f = ev.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const p = JSON.parse(r.result);
          if (p?.format === 'SMM_FULL_BACKUP_V2' && p?.state?.settings) {
            const c = p.counts || {};
            abrirConfirmacao(
              '📥 Restaurar Backup Total v2',
              `Restaurar pacote exportado em ${new Date(p.exportedAt || Date.now()).toLocaleString('pt-BR')}?\n\n• BPMEs: ${c.bpmes ?? (p.state.bpmes || []).length} • Escala: ${c.scheduleDays ?? (p.state.schedule || []).length} dias\n• CNPA: ${c.cnpaItems ?? 0} • Histórico diário: ${c.historyDays ?? 0}\n• Rodadas: ${c.sectionRuns ?? 0} • Auditoria: ${c.auditoria ?? 0} • Arquivos: ${c.sectionFiles ?? 0}`,
              async () => {
                state = p.state;
                if (!Array.isArray(state.muralRecados)) state.muralRecados = [];
                if (p.cnpaArchive && typeof salvarAcervoCnpa === 'function') salvarAcervoCnpa(p.cnpaArchive);
                if (Array.isArray(p.historyDays)) { salvarMapaHistoricoLocalSMM(p.historyDays); }
                if (p.sectionData && typeof p.sectionData === 'object') {
                  sectionData = {
                    ...sectionData,
                    ...p.sectionData,
                    pinHash: p.sectionData.pinHash || sectionData.pinHash || DEFAULT_SECTION_PIN_HASH,
                    manualSgq: normalizarManualSgqObj(p.sectionData.manualSgq),
                    aprovacoesComando: Array.isArray(p.sectionData.aprovacoesComando) ? p.sectionData.aprovacoesComando : [],
                    licoesAprendidas: Array.isArray(p.sectionData.licoesAprendidas) ? p.sectionData.licoesAprendidas : [],
                    historicoRegras: Array.isArray(p.sectionData.historicoRegras) ? p.sectionData.historicoRegras : []
                  };
                  await salvarDadosSecaoNuvem();
                }
                salvarEstado();
                fecharModal('configBackdrop');
                renderizarTudo();
                if (sectionUnlocked && typeof renderizarWorkspaceSecao === 'function') renderizarWorkspaceSecao();
                mostrarToast('📥 Backup Total v2 restaurado e sincronizado!');
              },
              'Restaurar Tudo',
              true
            );
          } else if (p?.settings && p?.taskStates) {
            state = p;
            if (!Array.isArray(state.muralRecados)) state.muralRecados = [];
            salvarEstado(); fecharModal('configBackdrop'); renderizarTudo();
            mostrarToast('📥 Backup legado (v1) restaurado!');
          } else {
            throw new Error('Inválido');
          }
        } catch (e) { mostrarToast('⚠️ Erro ao importar backup JSON.'); }
      };
      r.readAsText(f); ev.target.value = '';
    }

    function abrirModalRelatorio() {
      document.getElementById('reportPreview').textContent = montarResumoTextoSnapshot(state);
      document.getElementById('reportBackdrop').classList.add('open');
    }
    function copiarRelatorio() { copiarTexto(document.getElementById('reportPreview').textContent, '📋 Relatório copiado!'); }
    function baixarRelatorioTXT() { baixarArquivo(`log-smm-${formatDateISO(new Date())}.txt`, document.getElementById('reportPreview').textContent, 'text/plain;charset=utf-8'); }

    /* -------------------------------------------------------------------------
       16. ASSUNÇÃO DE TURNO (DIURNO 07:30 / NOTURNO 19:00) + ROLAGEM + VOZ PT-BR
       ------------------------------------------------------------------------- */
    function obterEquipeTurnoHoje() {
      const p = state.passagem || {};
      const diurno = [p.passaAnalistaDia, p.passaOperadorDia].filter(Boolean);
      const noturno = p.passaAnalistaNoite ? [p.passaAnalistaNoite] : [];
      return {
        diurno,
        noturno,
        previsor: p.passaPrevisor || ''
      };
    }

    function abrirModalIniciarTurno() {
      aplicarEscalaNoObjeto(state);
      const eq = obterEquipeTurnoHoje();
      const dEl = document.getElementById('shiftChoiceDiurnoTeam');
      const nEl = document.getElementById('shiftChoiceNoturnoTeam');
      if (dEl) dEl.textContent = eq.diurno.length ? `Equipe Diurna: ${eq.diurno.join(' e ')}` : 'Equipe Diurna (preencher na Escala)';
      if (nEl) nEl.textContent = eq.noturno.length ? `Militar Noturno: ${eq.noturno[0]}` : 'Militar Noturno (preencher na Escala)';
      document.getElementById('startShiftBackdrop').classList.add('open');
    }

    function confirmarInicioTurnoDiurno() {
      fecharModal('startShiftBackdrop');
      const temCnpa = state.events.some(e => e.type === 'alerta_cnpa');
      const msg = 'O serviço atual será salvo no Histórico antes de iniciar o NOVO SERVIÇO DIURNO (07:30).\n\nAs marcações do checklist serão zeradas. BPMEs, Avarias, Escalas, Ordens Permanentes e as Novidades deixadas serão mantidas para leitura no Briefing.' +
        (temCnpa ? '\n\n🚨 O Alerta CNPA emitido será levado automaticamente para comparação com METAR SBRJ às 07:50!' : '');
      abrirConfirmacao('☀️ Iniciar Novo Serviço Diurno (07:30)', msg, () => {
        salvarDiaNoHistorico(false);
        limparTimersLdm();
        alertQueue = []; activeAlertId = null; pararRepeticaoSonora(); pararPiscaTitulo(); fecharModal('alertBackdrop');
        state = criarEstadoInicial(state);
        salvarEstado(); renderizarTudo();
        puxarPrevisaoBandeiras(true);
        mostrarToast('☀️ Novo serviço diurno iniciado!');
        iniciarBriefingTurno('diurno', true);
      }, '☀️ Iniciar Diurno + Briefing', false);
    }

    function iniciarNovoServico() { abrirModalIniciarTurno(); }

    let _smmStartingNewDayBusy = false;
    function iniciarNovoDiaTrabalhoSMM() {
      if (_smmStartingNewDayBusy) {
        mostrarToast('⏳ Novo dia de trabalho já está sendo iniciado...');
        return;
      }
      const prevDate = state.serviceDate || state.txDate || formatDateISO(new Date());
      const hojeIso = formatDateISO(new Date());
      const tasksDone = DEFAULT_SCHEDULED_TASKS.filter(t => ['done', 'na'].includes(state.taskStates?.[t.id]?.status)).length;
      const bpmeAtivas = (state.bpmes || []).filter(b => bpmeAtivaNoDiaSMM(b, prevDate)).length;
      const evCount = (state.events || []).length;
      const temCnpa = (state.events || []).some(e => e.type === 'alerta_cnpa');

      const msg =
        `Salvar tudo o que foi feito em ${formatDateBR(prevDate)} e zerar para iniciar o novo dia (${formatDateBR(hojeIso)})?\n\n` +
        `• Dia anterior a arquivar: ${tasksDone}/${DEFAULT_SCHEDULED_TASKS.length} fainas, ${bpmeAtivas} BPME(s) ativa(s), ${evCount} evento(s).\n` +
        `• Será zerado: Checklist 24h, Meteoromarinha (12Z/00Z), Contingência MM, Controle de Transmissões, horários das BPMEs, Fainas Eventuais, Passagem do dia, LDM e trava do checklist.\n` +
        `• Será mantido: BPMEs cadastradas em vigor, Escalas, Avarias, Ordens Permanentes, Ramais, Senhas, Limpeza, Mural e Novidades/CNPA de ontem como referência.` +
        (temCnpa ? '\n\n🚨 O Alerta CNPA do dia anterior será mantido para comparação às 07:50.' : '');

      abrirConfirmacao('☀️ Iniciar Novo Dia de Trabalho', msg, async () => {
        if (_smmStartingNewDayBusy) return;
        _smmStartingNewDayBusy = true;
        try {
          let prevArchivedRuns = [];
          try {
            const mapAntes = carregarMapaHistorico();
            const snapAntes = mapAntes && mapAntes[prevDate];
            if (snapAntes && typeof snapAntes === 'object') {
              const { archivedRuns: oldRuns, ...snapClean } = snapAntes;
              if (Array.isArray(oldRuns)) prevArchivedRuns.push(...oldRuns);
              const hasActivity = snapClean.savedAt && (
                Object.values(snapClean.taskStates || {}).some(t => t && t.status !== 'pending')
                || (snapClean.events || []).length > 0
                || Boolean(String(snapClean.serviceNotes || '').trim())
                || Boolean(String(snapClean.passagem?.obsDia || '').trim())
              );
              if (hasActivity && prevDate === hojeIso) {
                prevArchivedRuns.unshift(snapClean);
              }
            }
          } catch (_) {}

          salvarDiaNoHistorico(false);
          if (prevArchivedRuns.length) {
            try {
              const mapDepois = carregarMapaHistorico();
              if (mapDepois && mapDepois[prevDate]) {
                mapDepois[prevDate].archivedRuns = prevArchivedRuns.slice(0, 5);
                salvarMapaHistoricoLocalSMM(mapDepois);
              }
            } catch (_) {}
          }
          if (historyDirHandle) {
            await gravarDiaNaPastaVinculada(true).catch(() => {});
          }

          let cloudHistOk = false;
          if (typeof window.salvarHistoricoPermanenteNuvemAgoraSMM === 'function') {
            const resHist = await window.salvarHistoricoPermanenteNuvemAgoraSMM(carregarMapaHistorico()).catch(() => ({ ok: false }));
            cloudHistOk = Boolean(resHist && resHist.ok);
          }

          limparTimersLdm();
          alertQueue = [];
          activeAlertId = null;
          pararRepeticaoSonora();
          pararPiscaTitulo();
          fecharModal('alertBackdrop');

          state = criarEstadoInicial(state, { resetContingencia: true, manualDayStart: true });
          registrarLog(`Novo dia de trabalho (${formatDateBR(state.serviceDate)}) iniciado — dia anterior (${formatDateBR(prevDate)}) salvo no Histórico.`);
          salvarEstadoLocalImediatoSMM();

          if (typeof limparHistoricoUndoChecklistSMM === 'function') {
            try { limparHistoricoUndoChecklistSMM(); } catch (_) {}
          }
          if (typeof sincronizarBaselineUndoSMM === 'function') {
            try { sincronizarBaselineUndoSMM(); } catch (_) {}
          }

          renderizarTudo();
          if (typeof atualizarUiTravaChecklistSMM === 'function') atualizarUiTravaChecklistSMM();
          if (typeof sincronizarUiContingenciaMeteoroRemotaSMM === 'function') sincronizarUiContingenciaMeteoroRemotaSMM();
          if (typeof atualizarHeroPlantaoV51 === 'function') atualizarHeroPlantaoV51();
          puxarPrevisaoBandeiras(true);

          if (typeof enviarEstadoParaNuvem === 'function') {
            await enviarEstadoParaNuvem(false, { skipMerge: true, allowInitialSeed: true }).catch(() => {});
          }

          mostrarToast(
            `☀️ Novo dia de trabalho (${formatDateBR(state.serviceDate)}) iniciado! Dia anterior salvo no Histórico${cloudHistOk ? ' e na nuvem' : ' (local)'}.`,
            { force: true }
          );
        } finally {
          _smmStartingNewDayBusy = false;
        }
      }, '☀️ Salvar e Iniciar Novo Dia', false);
    }
    if (typeof window !== 'undefined') {
      window.iniciarNovoDiaTrabalhoSMM = iniciarNovoDiaTrabalhoSMM;
    }

    function getAvariasParaBriefing() {
      const hoje = new Date();
      const hojeIso = formatDateISO(hoje);
      const em3DiasIso = formatDateISO(new Date(hoje.getTime() + 3 * 86400000));
      const todas = state.passagem?.avariasList || [];
      return {
        vencidas: todas.filter(a => a.dueDate && a.dueDate <= hojeIso),
        vencendo: todas.filter(a => a.dueDate && a.dueDate > hojeIso && a.dueDate <= em3DiasIso),
        outras: todas.filter(a => !a.dueDate || a.dueDate > em3DiasIso)
      };
    }

    function limparGraduacaoParaFala(nome) {
      return String(nome || '').replace(/\*/g, '')
        .replace(/1º?SG-[A-Z]{2}/gi, 'Primeiro Sargento')
        .replace(/2º?SG-[A-Z]{2}/gi, 'Segundo Sargento')
        .replace(/3º?SG-[A-Z]{2}/gi, 'Terceiro Sargento')
        .replace(/SO-[A-Z]{2}/gi, 'Suboficial')
        .replace(/CB-[A-Z]{2}/gi, 'Cabo')
        .replace(/MN-[A-Z]{2}/gi, 'Marinheiro')
        .replace(/CT\s*\([A-Z]+\)/gi, 'Capitão-Tenente')
        .replace(/1T\s*\([A-Z]+\)/gi, 'Primeiro-Tenente')
        .replace(/2T\s*\([A-Z]+\)/gi, 'Segundo-Tenente')
        .trim();
    }

    function iniciarBriefingTurno(turno = 'diurno') {
      fecharModal('startShiftBackdrop');
      pararVozBriefing();
      pararRolagemBriefing();

      const isNight = turno === 'noturno';
      const eq = obterEquipeTurnoHoje();
      const dtBR = formatDateBR(state.serviceDate || formatDateISO(new Date()));
      const saudacao = isNight ? 'Boa noite' : 'Bom dia';
      const militares = isNight ? eq.noturno : eq.diurno;
      const militaresStr = militares.length ? militares.join(' e ') : 'Equipe de Serviço SMM';
      const militaresFala = militares.length ? militares.map(limparGraduacaoParaFala).join(' e ') : 'equipe de serviço do SMM';

      document.getElementById('briefingTitle').textContent = isNight
        ? '🌙 ASSUNÇÃO DE SERVIÇO — TURNO NOTURNO (19:00)'
        : '☀️ ASSUNÇÃO DE SERVIÇO — TURNO DIURNO (07:30)';
      document.getElementById('briefingSubtitle').textContent = `Serviço Meteorológico Marinho (SMM / CHM) • ${dtBR}`;
      document.getElementById('briefingTeamBar').innerHTML = `
        <div><strong>👤 ${saudacao}, ${escapeHtml(militaresStr)}!</strong>${eq.previsor ? ` <span style="color:#a6cbc4;">• Previsor: ${escapeHtml(eq.previsor)}</span>` : ''}</div>
        <span class="badge badge-info">${isNight ? '1 militar de serviço (Noturno)' : `${Math.max(2, eq.diurno.length)} militares de serviço (Diurno)`}</span>`;

      const av = getAvariasParaBriefing();
      const prevCnpas = (state.prevCnpaToCompare || []).filter(c => !c.compared);
      const bpmeVigor = state.bpmes.filter(b => bpmeAtivaNoDiaSMM(b));
      const bpmeAguard = state.bpmes.filter(b => bpmeEstaAguardandoInicioSMM(b));
      const bpmeVenc = bpmeVigor.filter(b => ['expired', 'ending'].includes(avaliarValidadeBpme(b.termino)));
      const bpmeSecomPend = bpmeVigor.filter(b => canalUsaRecim(b.canal) && b.recimTimeZ && !b.secomDateTime.trim());
      const bpmeNaoEnv = bpmeVigor.filter(b => !bpmeEstaConcluida(b));
      const ordensTexto = isNight
        ? (state.passagem?.obsDia || '').trim()
        : (state.prevShiftNotes || state.passagem?.obsDia || '').trim();
      const ordensPermLinhas = (state.passagem?.ordensPerm || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);

      const cards = [];
      const fala = [];
      fala.push(`${saudacao}, ${militaresFala}. Bem-vindos ao serviço ${isNight ? 'noturno' : 'diurno'} do Serviço Meteorológico Marinho, dia ${dtBR}.`);

      // 1. Avarias vencidas ou vencendo
      if (av.vencidas.length || av.vencendo.length || av.outras.length) {
        const clsAv = av.vencidas.length ? 'is-danger' : 'is-warn';
        cards.push(`<div class="briefing-section-card ${clsAv}">
          <h4>🛠️ EQUIPAMENTOS / AVARIAS (CAMPO E) — VERIFICAÇÃO OBRIGATÓRIA</h4>
          ${av.vencidas.map(a => `<div style="margin-bottom:5px;"><b>🚨 VENCIDA — CONFERIR SE JÁ FOI SANADA:</b> ${escapeHtml(a.desc)} (Prazo: ${formatDateBR(a.dueDate)})</div>`).join('')}
          ${av.vencendo.map(a => `<div style="margin-bottom:5px;"><b>⚠️ VENCENDO EM BREVE:</b> ${escapeHtml(a.desc)} (Verificar até ${formatDateBR(a.dueDate)})</div>`).join('')}
          ${av.outras.map(a => `<div style="margin-bottom:4px;">• ${escapeHtml(a.desc)} (Verificação prevista: ${formatDateBR(a.dueDate)})</div>`).join('')}
        </div>`);
        if (av.vencidas.length) fala.push(`Atenção às avarias vencidas que precisam ser conferidas hoje: ${av.vencidas.map(a => a.desc).join('; ')}.`);
        if (av.vencendo.length) fala.push(`Avarias próximas do vencimento: ${av.vencendo.map(a => `${a.desc}, prazo dia ${formatDateBR(a.dueDate)}`).join('; ')}.`);
      } else {
        cards.push(`<div class="briefing-section-card"><h4>🛠️ EQUIPAMENTOS / AVARIAS (CAMPO E)</h4><div>✅ Nenhuma avaria ativa registrada no momento.</div></div>`);
        fala.push('Equipamentos sem avarias registradas.');
      }

      // 2. Alerta CNPA anterior (comparação METAR SBRJ)
      if (prevCnpas.length) {
        cards.push(`<div class="briefing-section-card is-danger">
          <h4>🚨 ALERTA CNPA DO SERVIÇO ANTERIOR — COMPARAÇÃO METAR SBRJ (07:50)</h4>
          <div>Alerta emitido: <b>${prevCnpas.map(c => escapeHtml(c.num)).join(', ')}</b>. Comparar com o METAR do Aeroporto Santos Dumont (SBRJ) e lançar na Planilha CNPA!</div>
        </div>`);
        fala.push(`Atenção: houve Alerta CNPA no turno anterior, número ${prevCnpas.map(c => c.num).join(', ')}. Realizar comparação com o METAR de Santos Dumont.`);
      }

      // 3. Novidades / Ordens deixadas pelo serviço anterior
      if (ordensTexto) {
        cards.push(`<div class="briefing-section-card is-warn">
          <h4>📝 NOVIDADES / ORDENS DO ${isNight ? 'TURNO DIURNO' : 'SERVIÇO ANTERIOR'}</h4>
          <div style="white-space:pre-line;">${escapeHtml(ordensTexto)}</div>
        </div>`);
        fala.push(`Novidades deixadas pelo ${isNight ? 'turno diurno' : 'serviço anterior'}: ${ordensTexto.replace(/\n+/g, '. ')}.`);
      }

      // 4. BPMEs em vigor, vencimentos, pendências e aguardando início
      cards.push(`<div class="briefing-section-card ${bpmeVenc.length ? 'is-warn' : ''}">
        <h4>🚢 BPMEs EM VIGOR (${bpmeVigor.length}) E AGUARDANDO INÍCIO (${bpmeAguard.length})</h4>
        <div style="margin-bottom:6px;"><b>Em vigor hoje:</b> ${bpmeVigor.map(b => `${escapeHtml(b.sol)} (${escapeHtml(b.termino || 'ASD')})`).join(' • ')}</div>
        ${bpmeVenc.length ? `<div style="color:#fbbf24;font-weight:800;margin-bottom:5px;">⚠️ Vencendo hoje ou vencidas: ${bpmeVenc.map(b => `${escapeHtml(b.sol)} — término ${escapeHtml(b.termino)}`).join('; ')}</div>` : ''}
        ${isNight && bpmeNaoEnv.length ? `<div style="color:#f87171;margin-bottom:5px;">📌 Pendentes de envio: ${bpmeNaoEnv.map(b => escapeHtml(b.sol)).join(', ')}</div>` : ''}
        ${bpmeSecomPend.length ? `<div style="color:#fbbf24;margin-bottom:5px;">📡 Aguardando recibo SECOM: ${bpmeSecomPend.map(b => escapeHtml(b.sol)).join(', ')}</div>` : ''}
        <div><b>⏳ BPMEs Aguardando Início (para entrar):</b> ${bpmeAguard.length ? bpmeAguard.map(a => `<b>${escapeHtml(a.sol)}</b> (início: ${escapeHtml(a.inicio || 'a confirmar')}, término: ${escapeHtml(a.termino || 'ASD')})`).join(' ; ') : 'Nenhuma aguardando início no momento.'}</div>
      </div>`);

      fala.push(`Temos ${bpmeVigor.length} BPMEs em vigor hoje: ${bpmeVigor.map(b => b.sol).join(', ')}.`);
      if (bpmeVenc.length) fala.push(`Atenção aos vencimentos: ${bpmeVenc.map(b => `${b.sol}, término em ${b.termino}`).join('; ')}.`);
      if (bpmeSecomPend.length) fala.push(`BPMEs aguardando recibo SECOM: ${bpmeSecomPend.map(b => b.sol).join(', ')}.`);
      if (bpmeAguard.length) fala.push(`BPMEs aguardando início para entrar em vigor: ${bpmeAguard.map(a => `${a.sol}, prevista para ${a.inicio || 'breve'}`).join('; ')}.`);
      else fala.push('Não há BPMEs aguardando início.');

      // 5. Ordens Permanentes (cada ordem em cartão destacado subindo na tela!)
      cards.push(`<div class="briefing-section-card">
        <h4>📌 ORDENS PERMANENTES DO SMM — CIÊNCIA DIÁRIA OBRIGATÓRIA</h4>
        ${ordensPermLinhas.map(l => `<div class="briefing-order-item">${escapeHtml(l)}</div>`).join('')}
      </div>`);
      if (ordensPermLinhas.length) {
        fala.push('Ordens permanentes do serviço.');
        ordensPermLinhas.forEach(l => fala.push(l.replace(/^[\-\•\*]+\s*/, '') + '.'));
      }
      fala.push('Bom serviço a todos!');

      briefingSpeechText = fala.join(' ');
      document.getElementById('briefingScrollInner').innerHTML = cards.join('');
      atualizarBotoesVozBriefingUI();
      document.getElementById('briefingCrawlBackdrop').classList.add('open');

      const stage = document.getElementById('briefingStage');
      if (stage) stage.scrollTop = 0;
      briefingScrollPaused = false;
      briefingHoverPaused = false;
      iniciarRolagemBriefing();
      lerBriefingEmVozAlta();
    }

    function iniciarRolagemBriefing() {
      pararRolagemBriefing();
      const stage = document.getElementById('briefingStage');
      if (!stage) return;
      let lastTs = 0;
      const step = ts => {
        if (!document.getElementById('briefingCrawlBackdrop').classList.contains('open')) return;
        if (!briefingScrollPaused && !briefingHoverPaused && lastTs) {
          const dt = (ts - lastTs) / 1000;
          stage.scrollTop += 26 * dt; // Rolagem suave e confortável para leitura!
        }
        lastTs = ts;
        briefingScrollRaf = requestAnimationFrame(step);
      };
      briefingScrollRaf = requestAnimationFrame(step);
      const b = document.getElementById('btnBriefingScroll');
      if (b) b.textContent = '⏸️ Pausar Rolagem';
    }
    function pararRolagemBriefing() { if (briefingScrollRaf) { cancelAnimationFrame(briefingScrollRaf); briefingScrollRaf = null; } }
    function pausarRolagemTemporaria(p) { briefingHoverPaused = p; }
    function alternarRolagemBriefing() {
      briefingScrollPaused = !briefingScrollPaused;
      const b = document.getElementById('btnBriefingScroll');
      if (b) b.textContent = briefingScrollPaused ? '▶️ Retomar Rolagem' : '⏸️ Pausar Rolagem';
    }
    function reiniciarRolagemBriefing() {
      const stage = document.getElementById('briefingStage');
      if (stage) stage.scrollTop = 0;
      briefingScrollPaused = false;
      const b = document.getElementById('btnBriefingScroll');
      if (b) b.textContent = '⏸️ Pausar Rolagem';
    }

    /* -------------------------------------------------------------------------
       MOTOR DE VOZ NATURAL E FLUIDA (PRIORIZA VOZES NEURAIS/ONLINE + FILA CURTA)
       ------------------------------------------------------------------------- */
    function pontuarVozPtBr(v, genero) {
      const name = String(v.name || '');
      const lang = String(v.lang || '').toLowerCase();
      const isNatural = /natural|online|neural|google|wavenet|chirp/i.test(name);
      const isSapiOld = /^microsoft (maria|daniel)\b/i.test(name) && !isNatural;
      const isFemale = /francisca|thalita|brenda|elza|giovanna|leila|leticia|manuela|yara|luciana|vitoria|vitória|fernanda|heloisa|raquel|maria|google portugu|female|mulher/i.test(name);
      const isMale = /antonio|antônio|donato|fabio|fábio|humberto|julio|júlio|nicolau|valerio|daniel|felipe|male|homem/i.test(name);

      let score = 0;
      if (lang === 'pt-br' || lang === 'pt_br') score += 50;
      else if (lang.startsWith('pt')) score += 20;
      if (isNatural) score += 140; // Prioridade máxima às vozes neurais/naturais!
      if (/francisca|thalita|antonio|antônio/i.test(name) && isNatural) score += 35;
      if (/google portugu/i.test(name)) score += 25;
      if (isSapiOld) score -= 60;

      if (genero === 'male') {
        if (isMale) score += 70;
        else if (isFemale) score -= 45;
      } else {
        if (isFemale && !isMale) score += 70;
        else if (isMale) score -= 45;
      }
      return { score, isNatural, isMale, isFemale };
    }

    function listarVozesPtBrRanqueadas(genero) {
      if (!('speechSynthesis' in window)) return [];
      const voices = window.speechSynthesis.getVoices() || [];
      return voices
        .filter(v => (v.lang || '').toLowerCase().startsWith('pt'))
        .map(v => ({ voice: v, ...pontuarVozPtBr(v, genero) }))
        .sort((a, b) => b.score - a.score);
    }

    function popularSeletorVozBriefing() {
      const sel = document.getElementById('briefingVoiceSelect');
      if (!sel) return;
      const gen = state.settings.voiceGender || 'female';
      const ranked = listarVozesPtBrRanqueadas(gen);
      const savedName = state.settings.voiceName || '';
      const opts = [`<option value="">✨ Voz Natural Auto (${gen === 'male' ? 'Masc.' : 'Fem.'})</option>`];
      ranked.forEach(item => {
        const clean = item.voice.name.replace(/Microsoft\s+/i, '').replace(/\s*-\s*Portuguese \(Brazil\)/i, '').trim();
        const tag = item.isNatural ? '★ ' : '';
        opts.push(`<option value="${escapeHtml(item.voice.name)}" ${savedName === item.voice.name ? 'selected' : ''}>${tag}${escapeHtml(clean)}</option>`);
      });
      sel.innerHTML = opts.join('');
    }

    function selecionarVozPtBr(genero) {
      if (!('speechSynthesis' in window)) return { voice: null, pitch: 1.0, isNatural: false };
      const ranked = listarVozesPtBrRanqueadas(genero);
      const savedName = state.settings.voiceName || '';
      if (savedName) {
        const custom = ranked.find(r => r.voice.name === savedName);
        if (custom) return { voice: custom.voice, pitch: 1.0, isNatural: custom.isNatural };
      }
      const best = ranked[0];
      if (!best) return { voice: null, pitch: 1.0, isNatural: false };
      // Mantém pitch natural (1.0) para nunca robotizar a voz neural!
      return { voice: best.voice, pitch: 1.0, isNatural: best.isNatural };
    }

    function humanizarTextoParaFala(texto) {
      const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
      return String(texto || '')
        .replace(/(\d{2})\/(\d{2})\/(\d{4})/g, (_, d, m) => `${parseInt(d, 10)} de ${meses[parseInt(m, 10) - 1] || m}`)
        .replace(/(\d{2}):(\d{2})/g, (_, h, m) => parseInt(m, 10) === 0 ? `${parseInt(h, 10)} horas` : `${parseInt(h, 10)} e ${parseInt(m, 10)}`)
        .replace(/\bBPMEs\b/gi, 'boletins de previsão especial')
        .replace(/\bBPME\b/gi, 'boletim de previsão especial')
        .replace(/\bSBRJ\b/gi, 'Santos Dumont')
        .replace(/\bSBGL\b/gi, 'Galeão')
        .replace(/\bSMM\b/g, 'Serviço Meteorológico Marinho')
        .replace(/\bCHM\b/g, 'Centro de Hidrografia da Marinha')
        .replace(/\bDHN\b/g, 'D H N')
        .replace(/\bCNPA\b/gi, 'C N P A')
        .replace(/\bSECOM\b/gi, 'Secom')
        .replace(/\bMETAR\b/gi, 'Metar')
        .replace(/\bSiMCosta\b/gi, 'Simcósta')
        .replace(/\bASD\b/g, 'até segunda ordem')
        .replace(/\bPORT\b/g, 'Port')
        .replace(/\bLDM\b/g, 'L D M')
        .replace(/\s*[\•\—\|]+\s*/g, ', ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function quebrarEmFrasesNaturais(texto) {
      const limpo = humanizarTextoParaFala(texto);
      const blocos = limpo.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
      const fila = [];
      blocos.forEach(b => {
        if (b.length <= 170) fila.push(b);
        else {
          b.split(/(?<=[,;:])\s+/).forEach(sub => { if (sub.trim()) fila.push(sub.trim()); });
        }
      });
      return fila.length ? fila : ['Bom serviço a todos!'];
    }

    function atualizarBotoesVozBriefingUI() {
      const gen = state.settings.voiceGender || 'female';
      const rate = Number(state.settings.voiceRate) || 1.28;
      const bf = document.getElementById('btnVoiceFem'), bm = document.getElementById('btnVoiceMasc');
      if (bf) bf.classList.toggle('active', gen === 'female');
      if (bm) bm.classList.toggle('active', gen === 'male');
      document.querySelectorAll('[data-vrate]').forEach(btn => {
        btn.classList.toggle('active', Math.abs(parseFloat(btn.dataset.vrate) - rate) < 0.06);
      });
      popularSeletorVozBriefing();
      const bPlay = document.getElementById('btnBriefingVoice');
      const badge = document.getElementById('briefingVoiceBadge');
      const pick = selecionarVozPtBr(gen);
      const voiceTag = pick.voice ? pick.voice.name.replace(/Microsoft\s+/i, '').replace(/\s*-\s*Portuguese \(Brazil\)/i, '').trim() : (gen === 'male' ? 'Masculina' : 'Feminina');
      if (bPlay) bPlay.textContent = briefingIsSpeaking ? '🔇 Parar Voz' : '🔊 Ler em Voz Alta';
      if (badge) {
        badge.textContent = briefingIsSpeaking
          ? `🗣️ ${voiceTag} (${rate.toFixed(1)}x)`
          : `🔇 Pausada • ${rate.toFixed(1)}x`;
        badge.className = briefingIsSpeaking ? 'badge badge-success' : 'badge badge-muted';
      }
    }

    function definirGeneroVozBriefing(gen) {
      state.settings.voiceGender = gen;
      state.settings.voiceName = '';
      salvarEstado();
      atualizarBotoesVozBriefingUI();
      if (document.getElementById('briefingCrawlBackdrop').classList.contains('open')) lerBriefingEmVozAlta();
    }

    function definirVelocidadeVozBriefing(rate) {
      state.settings.voiceRate = Number(rate) || 1.28;
      salvarEstado();
      atualizarBotoesVozBriefingUI();
      if (document.getElementById('briefingCrawlBackdrop').classList.contains('open') && briefingIsSpeaking) {
        lerBriefingEmVozAlta();
      }
    }

    function definirVozEspecificaBriefing(voiceName) {
      state.settings.voiceName = voiceName || '';
      salvarEstado();
      atualizarBotoesVozBriefingUI();
      if (document.getElementById('briefingCrawlBackdrop').classList.contains('open')) lerBriefingEmVozAlta();
    }

    function pararVozBriefing() {
      briefingSpeechToken++;
      briefingSpeechQueue = [];
      briefingIsSpeaking = false;
      try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
      atualizarBotoesVozBriefingUI();
    }

    function falarProximaFraseBriefing(token, pick, rate) {
      if (token !== briefingSpeechToken) return;
      if (!briefingSpeechQueue.length) {
        briefingIsSpeaking = false;
        atualizarBotoesVozBriefingUI();
        return;
      }
      const frase = briefingSpeechQueue.shift();
      const u = new SpeechSynthesisUtterance(frase);
      u.lang = pick.voice?.lang || 'pt-BR';
      u.rate = Math.min(2.0, Math.max(0.85, Number(rate) || 1.28));
      u.pitch = pick.pitch || 1.0;
      if (pick.voice) u.voice = pick.voice;
      u.onend = () => falarProximaFraseBriefing(token, pick, rate);
      u.onerror = () => falarProximaFraseBriefing(token, pick, rate);
      window.speechSynthesis.speak(u);
    }

    function lerBriefingEmVozAlta() {
      if (!('speechSynthesis' in window)) {
        mostrarToast('⚠️ Este navegador não suporta leitura por voz (use Edge ou Chrome para vozes neurais naturais).');
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const token = ++briefingSpeechToken;
        const pick = selecionarVozPtBr(state.settings.voiceGender || 'female');
        const rate = Number(state.settings.voiceRate) || 1.28;
        briefingSpeechQueue = quebrarEmFrasesNaturais(briefingSpeechText || 'Bom serviço a todos!');
        briefingIsSpeaking = true;
        atualizarBotoesVozBriefingUI();
        falarProximaFraseBriefing(token, pick, rate);
      } catch (e) {
        briefingIsSpeaking = false;
        atualizarBotoesVozBriefingUI();
      }
    }

    function alternarVozBriefing() {
      if (briefingIsSpeaking) pararVozBriefing();
      else lerBriefingEmVozAlta();
    }

    function fecharBriefingTurno() {
      pararVozBriefing();
      pararRolagemBriefing();
      fecharModal('briefingCrawlBackdrop');
    }

    function fecharModal(id) {
      if (id === 'meteoDangerBackdrop' && typeof cancelarAutoFechamentoAlertaMeteoSMM === 'function') {
        cancelarAutoFechamentoAlertaMeteoSMM();
      }
      const el = document.getElementById(id);
      if (el) el.classList.remove('open');
      if (id === 'sectionWorkspaceBackdrop' && document.getElementById('viewBpme')?.classList.contains('active') && typeof renderizarCentralBpmeV56 === 'function') {
        renderizarCentralBpmeV56('common');
      }
    }
    function copiarTexto(txt, msg) {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(() => mostrarToast(msg)).catch(() => fallbackCopy(txt, msg));
      else fallbackCopy(txt, msg);
    }
    function fallbackCopy(txt, msg) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); mostrarToast(msg); }
    function baixarArquivo(name, content, mime) {
      try {
        const blob = new Blob([content], { type: mime });
        const u = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = u;
        a.download = name;
        a.rel = 'noopener';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          try { a.remove(); } catch (e) {}
          try { URL.revokeObjectURL(u); } catch (e) {}
        }, 8000);
        if (typeof arquivarPlanilhaGeradaAutomaticamenteSMM === 'function' && /\.(xlsx|ods|xls)$/i.test(String(name || ''))) {
          setTimeout(() => arquivarPlanilhaGeradaAutomaticamenteSMM(name, blob, mime).catch(() => {}), 80);
        }
      } catch (err) {
        try {
          const dataUrl = `data:${mime};charset=utf-8,${encodeURIComponent(content)}`;
          const a = document.createElement('a');
          a.href = dataUrl;
          a.download = name;
          document.body.appendChild(a);
          a.click();
          setTimeout(() => a.remove(), 1000);
        } catch (e2) {
          mostrarToast('⚠️ O navegador bloqueou o download neste modo (abra o arquivo fora da prévia do Drive).');
        }
      }
    }
    function baixarBlobGenerico(name, blob) {
      try {
        if (!(blob instanceof Blob) || blob.size <= 0) {
          mostrarToast('❌ Erro: o arquivo gerado está vazio ou inválido.');
          return false;
        }
        const u = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = u;
        a.download = String(name || 'documento.odt');
        a.rel = 'noopener';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { try { a.remove(); } catch (e) {} }, 400);
        setTimeout(() => { try { URL.revokeObjectURL(u); } catch (e) {} }, 15000);
        if (typeof arquivarPlanilhaGeradaAutomaticamenteSMM === 'function' && /\.(xlsx|ods|xls)$/i.test(String(name || ''))) {
          setTimeout(() => arquivarPlanilhaGeradaAutomaticamenteSMM(name, blob, blob.type).catch(() => {}), 80);
        }
        return true;
      } catch (err) {
        mostrarToast('❌ Erro ao iniciar o download: ' + (err?.message || err));
        return false;
      }
    }
    function ehToastRotinaSilenciavelV53(msg) {
      const txt = String(msg || '').trim();
      if (!txt) return true;
      if (/(?:⚠️|❌|🚫|🚨)|erro|falha|inválid|obrigat|selecione|preencha|nenhum|sem conexão|bloquead|não foi possível/i.test(txt)) {
        return false;
      }
      if (/copiad|link|e-mail|lixeira|excluíd|restaurad|backup|baixad|exportad|importad|enviad|aprovad|devolvid|modelo|pesquisa|salv[oa]|chave|configuraç/i.test(txt)) {
        return false;
      }
      return /sincronizad[oa]|modo tv|modo padrão|tema:|silenciado|alertas sonoros|atualizados!|marcad[oa]|concluíd[oa] no checklist|adiado por|aviso dispensado/i.test(txt);
    }

    function mostrarToast(msg, opts = {}) {
      if (!opts?.force && ehToastRotinaSilenciavelV53(msg)) return;
      const w = document.getElementById('toastWrap');
      if (!w) return;
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      w.appendChild(el);
      setTimeout(() => el.remove(), 3400);
    }
    function atualizarRelogios() {
      const now = new Date();
      const locEl = document.getElementById('clockLocal');
      const zulEl = document.getElementById('clockZulu');
      const dateValEl = document.getElementById('clockDateVal');
      const dateChipEl = document.getElementById('clockDateChip');
      const utcBadgeEl = document.getElementById('clockUtcDateBadge');
      const diasSem = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      const dtLocData = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()}`;
      const dtUtcData = `${pad2(now.getUTCDate())}/${pad2(now.getUTCMonth() + 1)}/${now.getUTCFullYear()}`;
      const isoLoc = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
      const isoUtc = `${now.getUTCFullYear()}-${pad2(now.getUTCMonth() + 1)}-${pad2(now.getUTCDate())}`;

      if (dateValEl) dateValEl.textContent = `${diasSem[now.getDay()]}, ${dtLocData}`;
      if (utcBadgeEl) {
        if (isoUtc !== isoLoc) {
          utcBadgeEl.textContent = `UTC ${pad2(now.getUTCDate())}/${pad2(now.getUTCMonth() + 1)}`;
          utcBadgeEl.style.display = 'inline-flex';
          utcBadgeEl.title = `Data UTC já virou: ${dtUtcData}`;
        } else {
          utcBadgeEl.textContent = '';
          utcBadgeEl.style.display = 'none';
          utcBadgeEl.title = `Data UTC: ${dtUtcData}`;
        }
      }
      if (dateChipEl) dateChipEl.title = `Local: ${diasSem[now.getDay()]}, ${dtLocData} | UTC: ${dtUtcData}`;
      if (locEl) locEl.textContent = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
      if (zulEl) zulEl.textContent = `${pad2(now.getUTCHours())}:${pad2(now.getUTCMinutes())}`;
      const wrap = document.getElementById('smmClocksWrap') || locEl?.closest?.('.clocks');
      if (wrap) {
        const dtLoc = `${dtLocData} ${formatTimeHMS(now)} P`;
        const dtUtc = `${dtUtcData} ${pad2(now.getUTCHours())}:${pad2(now.getUTCMinutes())}:${pad2(now.getUTCSeconds())} Z`;
        wrap.title = `Local: ${dtLoc} | UTC: ${dtUtc}`;
      }
    }

    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      document.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
          if (typeof executarComparacaoAutomaticaCnpaVencidosV53 === 'function') {
            executarComparacaoAutomaticaCnpaVencidosV53({ trigger: 'boot' }).catch(() => {});
          }
        }, 8000);
        if (!window._smmCnpaAutoCompIntervalV53) {
          window._smmCnpaAutoCompIntervalV53 = setInterval(() => {
            if (typeof executarComparacaoAutomaticaCnpaVencidosV53 === 'function') {
              executarComparacaoAutomaticaCnpaVencidosV53({ trigger: 'interval30m' }).catch(() => {});
            }
          }, 30 * 60 * 1000);
        }
      });
    }
    Object.assign(globalThis, {
      ehToastRotinaSilenciavelV53,
      aplicarRegraTempoIgualBandeirasSMM,
      obterBpmesVencidasUltimos3DiasSMM,
      reativarBpmeVencidaSMM,
      gerarHtmlConteudoCampoFPassagemA4,
      sincronizarCampoFNaFolhaA4SMM,
      sanitizarReciboSecom,
      atualizarCampoBpme,
      parsearDataHoraFenomenoCnpaV53,
      obterJanelaFenomenoCnpaV53,
      fenomenoCnpaJaEncerrouV53,
      executarComparacaoAutomaticaCnpaVencidosV53,
      garantirSenhasOperacionais,
      calcularStatusValidadeSenhaSMM,
      filtrarCategoriaSenha,
      alternarOcultacaoSenhasOperacionais,
      renderizarAbaSenhas,
      salvarNovaSenhaOperacional,
      editarSenhaOperacional,
      limparFormSenhaOperacional,
      abrirModalTrocaSenha,
      confirmarTrocaSenhaOperacional,
      abrirModalHistoricoSenha,
      alternarVisibilidadeHistSenha,
      arquivarSenhaOperacional,
      restaurarSenhaOperacional,
      excluirDefinitivoSenhaOperacional,
      parsearTextoListaSenhasSMM,
      abrirModalImportarSenhas,
      atualizarPreviewImportSenhas,
      confirmarImportarListaSenhas,
      usuarioPodeExcluirDefinitivoSenhaSMM
    });

