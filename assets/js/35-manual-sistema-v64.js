/* ============================================================================
   MÓDULO 35 (v64.0): MANUAL INTERATIVO DO SISTEMA SMM / CH-12.2
   - Índice por capítulos cobrindo 100% das funcionalidades atuais do sistema
   - Busca instantânea por faina, dúvida natural ou palavra-chave (sem acento)
   - Passo a passo numerado, caminho exato no menu e botão "Ir direto para lá agora"
   - Realce visual temporário no botão/painel de destino após navegar
   - Sincroniza novas capacidades com SMM_CAPABILITIES_CATALOG (Ctrl+K + ⭐ Atalhos)
   - 100% CSP-safe (zero eval / zero new Function)
   ============================================================================ */
(function (global) {
  'use strict';

  const MANUAL_STOPWORDS = new Set([
    'como', 'fazer', 'faco', 'onde', 'fica', 'qual', 'quais', 'quem', 'quero',
    'preciso', 'saber', 'ver', 'veja', 'criar', 'crio', 'abrir', 'abro',
    'usar', 'uso', 'sistema', 'funcao', 'para', 'pelo', 'pela', 'com', 'sem',
    'uma', 'uns', 'umas', 'dos', 'das', 'nos', 'nas', 'sobre', 'pode', 'posso',
    'consigo', 'isso', 'esse', 'essa', 'este', 'esta', 'aqui', 'mais', 'muito',
    'entre', 'apos', 'faina', 'fainas', 'fazer', 'devo', 'tenho', 'ter', 'nao'
  ]);

  const SMM_MANUAL_CHAPTERS_V64 = [
    { id: 'ALL', icon: '📚', label: 'Tudo (Completo)' },
    { id: 'POPULAR', icon: '⚡', label: 'Mais usadas' },
    { id: 'PINNED', icon: '⭐', label: 'Meus Atalhos' },
    { id: 'plantao', icon: '⚓', label: 'Plantão 24h' },
    { id: 'sinotica', icon: '🗺️', label: 'Carta Sinótica & .VGF' },
    { id: 'secao', icon: '🏛️', label: 'Seção CH-12.2' },
    { id: 'sgq', icon: '📊', label: 'SGQ & Fichas Oficiais' },
    { id: 'atendimento', icon: '📦', label: 'Atendimento CH-10' },
    { id: 'config', icon: '⚙️', label: 'Config & Nuvem' }
  ];

  function norm(s) {
    if (typeof global.smmNormTxt === 'function') return global.smmNormTxt(s);
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  function esc(s) {
    if (typeof global.escapeHtml === 'function') return global.escapeHtml(s);
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSupervisorNow() {
    if (typeof global.ehSupervisorAutenticadoSMM === 'function') return global.ehSupervisorAutenticadoSMM();
    return Boolean(typeof global.sectionUnlocked !== 'undefined' && global.sectionUnlocked);
  }

  function irComum(aba) {
    if (typeof global.navegarSidebarPlantaoV51 === 'function') {
      global.navegarSidebarPlantaoV51(aba);
      return;
    }
    if (document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open') && typeof global.minimizarAreaSecao === 'function') {
      global.minimizarAreaSecao(true);
    }
    if (typeof global.trocarAbaPrincipal === 'function') global.trocarAbaPrincipal(aba);
  }

  function irSecao(subAba, innerFn, innerArg) {
    const unlocked = typeof global.sectionUnlocked !== 'undefined' && Boolean(global.sectionUnlocked);
    if (!unlocked) {
      global.__smmPendingSecSubTabV51 = subAba || 'arquivos';
      if (typeof global.abrirLoginSecao === 'function') global.abrirLoginSecao();
      return false;
    }
    const ws = document.getElementById('sectionWorkspaceBackdrop');
    if (ws && !ws.classList.contains('open') && typeof global.abrirWorkspaceSecao === 'function') {
      global.abrirWorkspaceSecao();
    }
    if (subAba && typeof global.trocarSubAbaSecao === 'function') global.trocarSubAbaSecao(subAba);
    if (innerFn && innerArg && typeof global[innerFn] === 'function') {
      setTimeout(() => {
        try { global[innerFn](innerArg); } catch (_) {}
      }, 60);
    }
    return true;
  }

  function destacarDestinoVisual(selector) {
    if (!selector || typeof document === 'undefined') return;
    setTimeout(() => {
      try {
        const el = document.querySelector(selector);
        if (!el) return;
        if (typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
        el.classList.remove('smm-manual-target-pulse');
        void el.offsetWidth;
        el.classList.add('smm-manual-target-pulse');
        setTimeout(() => el.classList.remove('smm-manual-target-pulse'), 2800);
      } catch (_) {}
    }, 180);
  }

  const SMM_MANUAL_FAINAS_V64 = [
    // =========================================================================
    // CAPÍTULO 1: PLANTÃO 24H & ROTINA DIÁRIA
    // =========================================================================
    {
      id: 'man_novo_dia',
      capId: 'com_novo_dia',
      chapter: 'plantao',
      scope: 'common',
      popular: true,
      icon: '☀️',
      title: 'Iniciar Novo Dia de Trabalho (salvar dia anterior e zerar)',
      breadcrumb: 'Barra Superior (ou Topo do Checklist) ▸ ☀️ Novo Dia',
      keywords: 'novo dia trabalho zerar limpar resetar salvar historico dia anterior iniciar preenchimento data relogio',
      summary: 'Salva integralmente tudo o que foi preenchido no serviço anterior (Histórico Local + Histórico na Nuvem) e zera apenas as marcações diárias para iniciar um novo serviço limpo, mantendo BPMEs em vigor, Escalas, Avarias, Ordens Permanentes, Ramais, Senhas e Mural.',
      steps: [
        'Antes de zerar, confirme se as observações e horários do dia anterior já foram lançados.',
        'Clique no botão verde ☀️ Novo Dia na barra superior (ao lado da data/relógio) ou no card do topo do Checklist.',
        'Confirme o salvamento no modal de confirmação para gravar o dia anterior no Histórico e reiniciar o preenchimento do novo dia.'
      ],
      tips: 'Você pode conferir os dias salvos depois em Passagem de Serviço → Histórico ou em Área Exclusiva → Histórico.',
      targetSelector: '#btnTopbarNewDayV58',
      run: () => {
        if (typeof global.iniciarNovoDiaTrabalhoSMM === 'function') global.iniciarNovoDiaTrabalhoSMM();
      }
    },
    {
      id: 'man_turno',
      capId: 'com_turno',
      chapter: 'plantao',
      scope: 'common',
      popular: false,
      icon: '⚓',
      title: 'Iniciar Serviço Diurno (07:30) ou Assumir Noturno (19:00)',
      breadcrumb: 'Menu ⋯ (Topo Direito) ▸ ⚓ Iniciar / Assumir Turno',
      keywords: 'turno diurno noturno 0730 1900 assumir servico briefing ordens permanentes voz',
      summary: 'Prepara o turno atual (Diurno 07:30 ou Noturno 19:00), lê a escala da passagem, exibe avarias, BPMEs vigentes e Ordens Permanentes com opção de leitura em voz alta.',
      steps: [
        'Clique no botão ⋯ no canto superior direito (ou no botão ⚓ Turno do card Agora no Plantão).',
        'Escolha "Iniciar Serviço Diurno (07:30)" ou "Assumir Turno Noturno (19:00)".',
        'Acompanhe o briefing automático na tela (você pode ajustar velocidade/voz ou fechar em "Ciente — Assumir Serviço").'
      ],
      targetSelector: '#smmNowHeroDesktop',
      run: () => {
        if (typeof global.abrirModalIniciarTurno === 'function') global.abrirModalIniciarTurno();
      }
    },
    {
      id: 'man_checklist',
      capId: 'com_checklist',
      chapter: 'plantao',
      scope: 'common',
      popular: true,
      icon: '✅',
      title: 'Checklist 24h, Fainas Horárias & Criar Nova Faina',
      breadcrumb: 'Barra Lateral ▸ Plantão 24h ▸ Checklist 24h',
      keywords: 'checklist faina diaria hora atraso alerta novo evento nova faina adicionar tarefa',
      summary: 'Reúne toda a rotina horária do turno diurno e noturno (LDM, Meteoromarinha 00Z/12Z, PORT, CNPA), dispara alertas no horário exato e registra justificativas se houver atraso.',
      steps: [
        'Clique em "Checklist 24h" no menu lateral esquerdo (Plantão 24h).',
        'Marque cada faina como Concluída (✅) ou N/A conforme for executada; o progresso atualiza em tempo real na barra superior.',
        'Se precisar incluir uma tarefa extra pontual no dia, clique em "+ Faina" dentro do card de Checklist.'
      ],
      targetSelector: '#viewChecklist',
      run: () => irComum('checklist')
    },
    {
      id: 'man_transmissoes',
      capId: 'com_transmissoes',
      chapter: 'plantao',
      scope: 'common',
      popular: true,
      icon: '📡',
      title: 'Controle de Transmissões (PORT, SafetyNET, Iridium e Rádio)',
      breadcrumb: 'Barra Lateral ▸ Plantão 24h ▸ Transmissões',
      keywords: 'transmissoes port safetynet inmarsat iridium safetycast dhg secom rioradio horario id kb',
      summary: 'Registra horários Z, referências (# / EGC / KB) e atrasos das transmissões de 07:30Z, 19:30Z e lotes de Avisos, alimentando automaticamente os relatórios e planilhas do Sub.',
      steps: [
        'No menu lateral esquerdo, clique em "Transmissões".',
        'Preencha os horários de inserção (INS Z), transmissão efetiva (TRM Z), referência e tamanho/ID de cada canal.',
        'Para consultar o mês inteiro ou baixar as planilhas .ODS/.XLSX, clique em "📊 Planilhas do Sub (.ODS/.XLSX)" dentro da aba Transmissões.'
      ],
      targetSelector: '#viewTransmissoes',
      run: () => irComum('transmissoes')
    },
    {
      id: 'man_contingencia_mm',
      capId: 'com_contingencia_mm',
      chapter: 'plantao',
      scope: 'common',
      popular: true,
      icon: '🌊',
      title: 'Central de Contingência do Meteoromarinha (MIKE, SISGEODEF, PORT, Site)',
      breadcrumb: 'Barra Lateral ▸ Contingência MM (ou Topo ▸ 🛟 Contingência MM)',
      keywords: 'contingencia mm meteoromarinha mike sisgeodef port iridium safetynet datamete rioradio minuta 12h site boletim',
      summary: 'Gera rapidamente os textos e formatos de contingência do Boletim Meteoromarinha (MIKE, SISGEODEF, PORT, SafetyNET, Iridium, DATAMETE, Rio Rádio e página web) quando houver indisponibilidade ou necessidade operacional.',
      steps: [
        'Clique em "Contingência MM" na barra lateral esquerda (ou no botão amarelo 🛟 Contingência MM na barra superior).',
        'Cole/carregue o texto-base ou preencha os campos da previsão solicitados na central.',
        'Selecione o canal desejado e copie ou baixe o texto já formatado no padrão oficial.'
      ],
      targetSelector: '#btnTopbarMmContingenciaV57',
      run: () => {
        if (typeof global.abrirModalContingenciaMeteoroSMM === 'function') global.abrirModalContingenciaMeteoroSMM();
      }
    },
    {
      id: 'man_criar_aviso',
      capId: 'com_criar_aviso',
      chapter: 'plantao',
      scope: 'common',
      popular: false,
      icon: '🔔',
      title: 'Criar Aviso / Lembrete Pop-up Programado',
      breadcrumb: 'Barra Lateral ▸ Plantão 24h ▸ Criar Aviso',
      keywords: 'criar aviso lembrete popup alerta horario recado som programar aviso port 18',
      summary: 'Permite configurar lembretes e avisos sonoros/visuais com horário exato (como PORT 18 às 17h ou lembretes pontuais do turno) para saltar na tela de toda a equipe.',
      steps: [
        'Clique em "Criar Aviso" na barra lateral esquerda.',
        'Informe horário, título e descrição do aviso programado e salve.',
        'Os alertas ativos exibem um contador laranja ao lado do item "Criar Aviso" no menu.'
      ],
      targetSelector: '#smmPopupAlertsModal .std-modal',
      run: () => {
        if (typeof global.abrirModalAlertasPopupSMM === 'function') global.abrirModalAlertasPopupSMM();
      }
    },
    {
      id: 'man_bpme_dia',
      capId: 'com_bpme_central',
      chapter: 'plantao',
      scope: 'common',
      popular: false,
      icon: '🚢',
      title: 'BPMEs (Especial / SAR / Fixa) & Gestão BPME (.XLSX Portal / .ODT)',
      breadcrumb: 'Barra Lateral ▸ Plantão 24h ▸ Gestão BPME (ou Checklist ▸ ➕ Nova BPME)',
      keywords: 'bpme navio sar fixa programada portal xlsx papeleta odt digitalizador pasta rede suboficial derrota coordenadas',
      summary: 'Cadastra BPMEs em vigor/programadas no plantão e centraliza sincronização com a pasta de rede das papeletas (.ODT/.DOCX), Digitalizador de pedidos (E-mail/WhatsApp/SIGAD) e geração do .XLSX para o Portal do Comandante.',
      steps: [
        'Para uma BPME do serviço atual, clique em "➕ Nova BPME" dentro de Checklist 24h.',
        'Para digitalizar solicitações, puxar papeletas da rede ou exportar a planilha .XLSX do Portal, clique em "Gestão BPME" na barra lateral esquerda.',
        'Dentro de Gestão BPME, use as sub-abas Papeletas/Rede, Digitalizador ou Estatísticas.'
      ],
      targetSelector: '#viewBpme',
      run: () => irComum('bpme')
    },
    {
      id: 'man_passagem',
      capId: 'com_passagem',
      chapter: 'plantao',
      scope: 'common',
      popular: false,
      icon: '📋',
      title: 'Passagem de Serviço A4, Resumo do Turno & Mural de Recados',
      breadcrumb: 'Barra Lateral ▸ Plantão 24h ▸ Passagem Serviço',
      keywords: 'passagem servico a4 imprimir folha escala avarias novidades mural recados resumo ia briefing',
      summary: 'Consolida automaticamente sistemas, BPMEs, avisos, avarias e escala na folha oficial A4 para impressão, além de oferecer resumo textual pronto (menu ⋯ → Resumo da Passagem) e Mural de Recados entre turnos.',
      steps: [
        'Clique em "Passagem Serviço" na barra lateral esquerda.',
        'Confira os campos preenchidos, ajuste a escala e escreva as novidades do turno.',
        'Clique em "Imprimir / Salvar PDF" para emitir a folha A4 ou use "⋯ → 📢 Resumo da Passagem" para copiar o texto consolidado.'
      ],
      targetSelector: '#viewPassagem',
      run: () => irComum('passagem')
    },
    {
      id: 'man_bandeiras_ramais_limpeza',
      capId: 'com_ramais',
      chapter: 'plantao',
      scope: 'common',
      popular: false,
      icon: '📞',
      title: 'Bandeiras CIS, Ramais CHM & Escala Semanal de Limpeza',
      breadcrumb: 'Barra Lateral ▸ Plantão 24h ▸ Bandeiras CIS / Ramais / Limpeza',
      keywords: 'bandeiras cis ramais telefone chm osp limpeza faxina geladeira escala semanal',
      summary: 'Acesso rápido na barra lateral esquerda aos quadros de Sinais de Bandeira CIS (com geração .ODT), lista pesquisável de Ramais do CHM (cópia em 1 clique) e Escala de Limpeza compartilhada (CH-12 / CH-13 / CH-30).',
      steps: [
        'No bloco "Plantão 24h" da barra lateral, clique em "Bandeiras CIS", "Ramais" ou "Limpeza".',
        'Na aba Ramais, digite qualquer setor ou número para filtrar e clique no número para copiar.',
        'Na aba Bandeiras CIS, ajuste a sinalização vigente e exporte .ODT se necessário.'
      ],
      targetSelector: '#viewRamais',
      run: () => irComum('ramais')
    },
    {
      id: 'man_senhas_plantao',
      capId: 'com_senhas',
      chapter: 'plantao',
      scope: 'common',
      popular: false,
      icon: '🔑',
      title: 'Senhas Operacionais do Plantão (PCs, Celular & Softwares)',
      breadcrumb: 'Barra Lateral ▸ Plantão 24h ▸ Senhas',
      keywords: 'senhas senha login computador pc celular whatsapp recim software trocar historico',
      summary: 'Centraliza logins e senhas operacionais dos computadores do plantão, celular funcional e aplicativos com cópia em 1 clique e histórico auditado das trocas.',
      steps: [
        'Clique em "Senhas" no bloco Plantão 24h da barra lateral esquerda.',
        'Filtre por categoria (PCs, Celular, Softwares) e copie usuário/senha com 1 clique.',
        'Sempre que uma senha for alterada no plantão, clique em "🔄 Trocar" para registrar a nova credencial para os próximos serviços.'
      ],
      targetSelector: '#viewSenhas',
      run: () => irComum('senhas')
    },
    {
      id: 'man_apoio_meteo_cnpa',
      capId: 'com_cnpa',
      chapter: 'plantao',
      scope: 'common',
      popular: false,
      icon: '🚨',
      title: 'Apoio Meteo (METAR/TAF/Boias/Satélite) & Emitir Alerta CNPA',
      breadcrumb: 'Menu ⋯ ▸ 🛰️ Apoio Meteo  |  Checklist ▸ 🚨 + Alerta CNPA',
      keywords: 'metar taf sbrj sbgl simcosta boias mare defesa civil satelite goes alerta cnpa baia guanabara arte',
      summary: 'Consulta observações em tempo real (METAR/SPECI, TAF, boias SiMCosta RJ, marés, Defesa Civil e satélite GOES) e emite Alertas CNPA da Baía de Guanabara com arte oficial e checklist de difusão.',
      steps: [
        'Para consultar dados em tempo real, abra o menu ⋯ no canto superior direito → "🛰️ Apoio Meteo".',
        'Para emitir um Alerta CNPA, vá ao Checklist 24h e clique em "🚨 + Alerta CNPA" no painel Avisos & Eventos.',
        'Preencha fenômeno, intensidade e validade, baixe a arte gerada e marque os canais de envio.'
      ],
      targetSelector: '#viewChecklist',
      run: () => {
        irComum('checklist');
        if (typeof global.abrirModalCnpa === 'function') global.abrirModalCnpa();
      }
    },
    {
      id: 'man_chat_anexar_dia',
      capId: 'com_chat',
      chapter: 'plantao',
      scope: 'common',
      popular: false,
      icon: '📎',
      title: 'Anexar Arquivos do Dia & Chat da Equipe em Tempo Real',
      breadcrumb: 'Barra Superior ▸ 📎 Anexar Arquivos do Dia  |  💬 Chat',
      keywords: 'anexar arquivos dia upload aviso meteoromarinha ship boias pnboia chat mensagem equipe online',
      summary: 'Envia os arquivos operacionais do dia diretamente pelo botão azul da barra superior para o acervo da nuvem/Drive e conecta a guarnição em tempo real no Chat do Plantão.',
      steps: [
        'Para enviar Avisos, Meteoromarinha, SHIP ou dados PNBOIA do dia, clique em "📎 Anexar Arquivos do Dia" na barra superior.',
        'Para falar com a equipe de serviço ou supervisores, clique em "💬 Chat" no topo direito.',
        'Para ver quem está conectado agora no sistema, clique na pílula verde 🟢 com seu nome no topo.'
      ],
      targetSelector: '#btnTopbarAttachDayV58',
      run: () => {
        if (typeof global.abrirModalUploadServico === 'function') global.abrirModalUploadServico();
      }
    },

    // =========================================================================
    // CAPÍTULO 2: CARTA SINÓTICA & GEMPAK (.VGF)
    // =========================================================================
    {
      id: 'man_sinotica_crossfade',
      capId: 'com_sinotica_crossfade',
      chapter: 'sinotica',
      scope: 'common',
      popular: false,
      icon: '🎞️',
      title: 'Carta Sinótica: Transição Suave (Crossfade) das Últimas Cartas',
      breadcrumb: 'Barra Lateral ▸ Plantão 24h ▸ Carta Sinótica',
      keywords: 'carta sinotica 00z 12z crossfade slide sobreposicao evolucao sistemas frentes ultimas cartas acervo',
      summary: 'Carrega automaticamente as últimas cartas sinóticas do acervo (e/ou imagens soltas via arrastar/Ctrl+V) e executa a transição lenta por transparência (como no PowerPoint) para acompanhar a evolução de frentes, baixas e altas antes da próxima carta.',
      steps: [
        'Clique em "Carta Sinótica" no menu Plantão 24h da barra lateral esquerda.',
        'Use os botões ◀ / ▶ ou o controle "▶ Reproduzir Crossfade" abaixo do mapa (com ajuste de velocidade Muito Lenta / Lenta / Normal).',
        'Ative "👁️ Sombra -12h: ON" acima da carta para enxergar a última carta sombreada no fundo enquanto posiciona os novos sistemas.'
      ],
      targetSelector: '#sinBtnPlay',
      run: () => irComum('sinotica')
    },
    {
      id: 'man_sinotica_gfs_pgen',
      capId: 'com_sinotica_gfs_pgen',
      chapter: 'sinotica',
      scope: 'common',
      popular: true,
      icon: '🗺️',
      title: 'Prancheta PGEN: Rodadas GFS (06Z→12Z / 18Z→00Z), Tela Cheia & Paleta Móvel',
      breadcrumb: 'Barra Lateral ▸ Carta Sinótica ▸ ⛶ Tela Inteira + Prancheta PGEN',
      keywords: 'carta sinotica pgen gfs nomads open-meteo isobaras paleta nmap2 gempack tela inteira cheia rodada 06z 18z zcit zcas frentes',
      summary: 'Segue a PP 12-218-D: preenche isóbaras completas na área do mapa (usando rodada 06Z→f006 para carta 12Z e 18Z→f006 para carta 00Z via NOAA NOMADS com fallback Open-Meteo), exibindo uma paleta estreita estilo NMAP2 só com ícones e janela em Tela Inteira.',
      steps: [
        'Abra "Carta Sinótica" no menu lateral esquerdo e selecione a Carta alvo (00Z ou 12Z) e a Fonte GFS (Automática NOMADS → Open-Meteo ou fixa).',
        'Clique em "⛶ Tela Inteira" no canto superior direito do palco para trabalhar na carta ocupando a tela toda com a paleta móvel arrastável.',
        'Escolha na paleta o sistema desejado (Frente Fria, Quente, Oclusa, Estacionária, Cavado, ZCIT, ZCAS, A/B) e desenhe diretamente sobre as isóbaras (Esq adiciona vértices, 2xClique/Meio/Enter finaliza).'
      ],
      tips: 'Disponibilidade aproximada das rodadas GFS no NOMADS/Open-Meteo: rodada 06Z sai por volta de 09:30–10:30 UTC (para carta 12Z); rodada 18Z sai por volta de 21:30–22:30 UTC (para carta 00Z). Se ainda não tiver saído, o cabeçalho mostra exatamente qual rodada prévia foi usada.',
      targetSelector: '#sinBtnFullscreen',
      run: () => irComum('sinotica')
    },
    {
      id: 'man_sinotica_exportar_vgf',
      capId: 'com_sinotica_vgf',
      chapter: 'sinotica',
      scope: 'common',
      popular: true,
      icon: '📐',
      title: 'Exportar Minuta .VGF 7.5.1 para Abrir no GEMPAK / NMAP2',
      breadcrumb: 'Carta Sinótica ▸ 📐 Exportar .VGF Completo (ou Somente Sistemas)',
      keywords: 'exportar vgf gempack nmap2 7.5.1 minuta completa somente sistemas baixar vgf',
      summary: 'Empacota as isóbaras, centros A/B, ZCIT, ZCAS, frentes, cavados e marcadores de METAREA V em arquivo binário .VGF oficial compatível com GEMPAK / NMAP2 7.5.1.',
      steps: [
        'Com os sistemas e isóbaras conferidos na Prancheta PGEN da Carta Sinótica, role logo abaixo do player (ou use o botão 📐 .VGF no modo Tela Inteira).',
        'Clique em "📐 Exportar .VGF Completo" para levar tudo (isóbaras + frentes + centros + textos), ou "📐 Exportar .VGF Somente Sistemas" se já tiver um arquivo de isóbaras no GEMPAK.',
        'Abra o arquivo .vgf baixado diretamente no NMAP2 / GEMPAK 7.5.1 para ajustes finais e plotagem.'
      ],
      targetSelector: '#sinExpVgfV60',
      run: () => irComum('sinotica')
    },
    {
      id: 'man_sinotica_abrir_vgf',
      capId: 'com_sinotica_abrir_vgf',
      chapter: 'sinotica',
      scope: 'common',
      popular: false,
      icon: '📂',
      title: 'Abrir e Conferir um Arquivo .VGF Existente na Prancheta (ou Mesclar)',
      breadcrumb: 'Carta Sinótica ▸ 📂 Abrir .VGF na Prancheta / 📐 Mesclar com .VGF',
      keywords: 'abrir vgf carregar vgf conferir vgf mesclar gempak prancheta arquivo',
      summary: 'Carrega qualquer arquivo .VGF gerado anteriormente ou vindo do GEMPAK na Prancheta PGEN para visualizar, conferir frentes/isóbaras/textos, editar e reexportar.',
      steps: [
        'Entre em "Carta Sinótica" no menu lateral.',
        'Clique em "📂 Abrir .VGF na Prancheta" abaixo do palco (ou arraste o arquivo .vgf diretamente sobre a área da carta / use 📂 .VGF em Tela Inteira).',
        'Se quiser apenas injetar seus sistemas desenhados dentro de um .VGF já pronto do GEMPAK, use "📐 Mesclar com .VGF do GEMPAK".'
      ],
      targetSelector: '.smm-sin-export-bar',
      run: () => irComum('sinotica')
    },

    // =========================================================================
    // CAPÍTULO 3: SEÇÃO CH-12.2 & PESSOAL (EXCLUSIVO SUPERVISORES)
    // =========================================================================
    {
      id: 'man_secao_efetivo',
      capId: 'sec_efetivo_122',
      chapter: 'secao',
      scope: 'supervisor',
      popular: false,
      icon: '🏛️',
      title: 'Seção CH-12.2: Efetivo, Card Completo, Saúde (IS) & Férias',
      breadcrumb: 'Seção CH-12.2 (Área Exclusiva) ▸ 🏛️ Seção CH-12.2 ▸ Efetivo',
      keywords: 'secao ch122 efetivo lista militares card dossie ficha saude is ferias cnh cursos oficiais',
      summary: 'Gerencia a lista orgânica de militares da Seção CH-12.2 com dossiê completo ao clicar no nome, alertas de Inspeção de Saúde, controle de férias/licenças, anexos, cursos e acesso por link mobile.',
      steps: [
        'Entre na Área Exclusiva (botão 🔒 Entrar na Seção) e clique em "Seção CH-12.2" na barra lateral.',
        'Clique no nome ou foto de qualquer militar para abrir o Card Completo (anexos, OS, cursos, SITREP e resumo).',
        'Use "✏️ Ficha" para editar dados/férias/IS ou gere um link exclusivo para o próprio militar atualizar pelo celular.'
      ],
      targetSelector: '#secSubSecao122',
      run: () => irSecao('secao122', 'trocarSubPainelSecao122', 'efetivo')
    },
    {
      id: 'man_secao_sitrep',
      capId: 'sec_sitrep_0930',
      chapter: 'secao',
      scope: 'supervisor',
      popular: false,
      icon: '📲',
      title: 'SITREP Diário 09:30 & Disparo Consolidado para WhatsApp',
      breadcrumb: 'Seção CH-12.2 ▸ 🏛️ Seção CH-12.2 ▸ SITREP 09:30',
      keywords: 'sitrep 0930 whatsapp presenca diario recesso a bordo licenca ferias link celular',
      summary: 'Controla a situação diária de cada militar da Seção (A bordo, Serviço, Folga, Férias, Recesso, Licença), recebe confirmações por link no celular e consolida às 09:30 o texto pronto para o WhatsApp.',
      steps: [
        'Em "Seção CH-12.2", clique na sub-aba "SITREP 09:30".',
        'Ajuste diretamente na tabela quem está em serviço/folga/afastado ou envie o link móvel de confirmação.',
        'Use o botão de copiar/WhatsApp para enviar o SITREP consolidado da seção às 09:30.'
      ],
      targetSelector: '#secSubSecao122',
      run: () => irSecao('secao122', 'trocarSubPainelSecao122', 'sitrep')
    },
    {
      id: 'man_secao_capacitacao_os',
      capId: 'sec_adestramento_links',
      chapter: 'secao',
      scope: 'supervisor',
      popular: false,
      icon: '🎓',
      title: 'Capacitação & SMM, Papeletas .ODT e Ordens de Serviço (OS / OCR)',
      breadcrumb: 'Seção CH-12.2 ▸ 🎓 Capacitação & SMM',
      keywords: 'capacitacao adestramento papeleta link exclusivo celular ordem servico os pdf ocr minuta brasao previsor auxiliar supervisor',
      summary: 'Controla o efetivo que concorre ao serviço SMM, gera Papeletas de Capacitação editáveis/.ODT com links exclusivos de celular, emite minutas de OS e importa PDFs de OS assinadas via OCR.',
      steps: [
        'Clique em "Capacitação & SMM" na barra lateral esquerda.',
        'Na sub-aba Papeletas, crie fichas de capacitação ou gere links exclusivos para celular.',
        'Na sub-aba Ordens de Serviço, gere minutas oficiais ou importe PDFs de OS assinadas automaticamente.'
      ],
      targetSelector: '#secSubAdestramento',
      run: () => irSecao('adestramento', 'trocarSubPainelAdestramento', 'papeletas')
    },
    {
      id: 'man_secao_cnpa_agenda',
      capId: 'sec_agenda_122',
      chapter: 'secao',
      scope: 'supervisor',
      popular: false,
      icon: '📅',
      title: 'Controle Permanente Alertas CNPA (3 anos) & Agenda CH-12.2',
      breadcrumb: 'Seção CH-12.2 ▸ 🚨 Alertas CNPA / 📅 Agenda CH-12.2',
      keywords: 'alertas cnpa 3 anos verificacao agenda ch122 compromisso reuniao despacho',
      summary: 'Mantém o banco de Alertas CNPA dos últimos 3 anos com verificação automática contra METAR/boias e oferece uma Agenda exclusiva da Seção CH-12.2 com lembretes.',
      steps: [
        'Na barra lateral esquerda (bloco Seção CH-12.2), clique em "Alertas CNPA" para auditar alertas emitidos ou importar histórico.',
        'Clique em "Agenda CH-12.2" para consultar, criar ou concluir compromissos administrativos da seção.'
      ],
      targetSelector: '#secSubCnpa',
      run: () => irSecao('cnpa')
    },

    // =========================================================================
    // CAPÍTULO 4: SGQ, COMPARAÇÕES & FICHAS OFICIAIS
    // =========================================================================
    {
      id: 'man_sgq_arquivos_pastas',
      capId: 'sec_arquivos',
      chapter: 'sgq',
      scope: 'supervisor',
      popular: true,
      icon: '📂',
      title: 'Acervo de Arquivos, Importar Pastas PC & Botão "Ler e Corrigir"',
      breadcrumb: 'SGQ & Análises ▸ 📂 Arquivos',
      keywords: 'arquivos pastas ano mes importar pc subpastas upload ler corrigir ocr drive nuvem acervo ship aviso meteoromarinha carta',
      summary: 'Organiza automaticamente Avisos, Meteoromarinha, SHIP, PNBOIA e Cartas Sinóticas por Ano/Mês e Trimestre SGQ, sincronizados com a nuvem e Google Drive. Também varre pastas e subpastas inteiras do PC.',
      steps: [
        'Clique em "Arquivos" no bloco SGQ & Análises da barra lateral.',
        'Use a coluna da esquerda para navegar por Ano, Trimestre SGQ ou Categoria (Avisos, Meteoromarinha, SHIP, Cartas, PNBOIA).',
        'Para subir pastas/subpastas inteiras do computador, clique em "+ Importar ▾ → Pastas do PC"; para reextrair números e metadados de arquivos antigos, use "🔎 Ler e Corrigir".'
      ],
      targetSelector: '#secSubArquivos',
      run: () => irSecao('arquivos')
    },
    {
      id: 'man_sgq_comp_avisos',
      capId: 'sec_comp_avisos',
      chapter: 'sgq',
      scope: 'supervisor',
      popular: true,
      icon: '⚠️',
      title: 'Comparação Automática de Avisos de Mau Tempo (IAAMT / CH-11)',
      breadcrumb: 'SGQ & Análises ▸ ⚠️ Comp. Avisos',
      keywords: 'comparar avisos mau tempo iaamt navemarinst poligono metarea ship pnboia remobs ch11 boias vento onda visibilidade',
      summary: 'Executa a auditoria oficial NAVEMARINST 10-11A cruzando Avisos de Mau Tempo (com isolamento geográfico de área >= 5% de sobreposição na união marítima) contra METAR costeiro, boias CH-11 (PNBOIA/REMObs), SHIP e ERA5/Open-Meteo, com auto-coleta automática para Ano, Mês ou Dia selecionado.',
      steps: [
        'Garanta que os Avisos estejam em Arquivos (ou anexados pelo botão do topo). Se tiver SHIP/Detalhes/PNBOIA no período, a coleta é automática.',
        'Clique em "Comp. Avisos" no bloco SGQ & Análises da barra lateral (ou clique em "⚡ Comparar esta pasta" direto dentro da pasta em Arquivos).',
        'Use "＋ Escolher Pastas / Arquivos" para marcar Ano, Mês ou Dia específico — o sistema auto-coleta SHIP (incl. D-1/D+1), Detalhes e PNBOIA — e clique em "▶ Rodar Comparação".'
      ],
      tips: 'Quando um METAR costeiro em terra resultar em INCORRETO, o motor consulta automaticamente boias marinhas PNBOIA/REMObs (CH-11) e plataformas na mesma área antes de encerrar o julgamento (bloqueando validação de vento em ondógrafos TRIAXYS/SPOTTER).',
      targetSelector: '#secSubAvisos',
      run: () => irSecao('avisos')
    },
    {
      id: 'man_sgq_comp_meteoro',
      capId: 'sec_comp_meteoro',
      chapter: 'sgq',
      scope: 'supervisor',
      popular: false,
      icon: '🌊',
      title: 'Comparação Automática de Meteoromarinha (24h e 48h)',
      breadcrumb: 'SGQ & Análises ▸ 🌊 Comp. Meteoromarinha',
      keywords: 'comparar meteoromarinha 24h 48h iamet boletim 12z 00z ship era5 ww tempo bom chuva vento onda',
      summary: 'Valida previsões de 24h e 48h do Meteoromarinha segundo a FEID, priorizando o boletim das 12Z sobre o de 00Z no dia e respeitando a precedência de observações reais (METAR/SHIP) para Tempo Bom (WW) sobre chuva ERA5.',
      steps: [
        'Clique em "Comp. Meteoromarinha" no bloco SGQ & Análises da barra lateral.',
        'Selecione o período / mês de interesse.',
        'Clique em "▶️ Rodar Comparação" e confira os percentuais IAMET 24h e 48h por área e trimestre.'
      ],
      targetSelector: '#secSubMeteoro',
      run: () => irSecao('meteoro')
    },
    {
      id: 'man_sgq_auditoria',
      capId: 'sec_auditoria',
      chapter: 'sgq',
      scope: 'supervisor',
      popular: false,
      icon: '🔎',
      title: 'Auditoria SGQ de Incorretos (+ Sugestão IA & Reprocessamento)',
      breadcrumb: 'SGQ & Análises ▸ 🔎 Auditoria SGQ',
      keywords: 'auditoria sgq incorreto justificativa revisar editar corrigir iaamt previsor reprocessar',
      summary: 'Lista todas as classificações INCORRETO de Avisos e Meteoromarinha para revisão técnica fundamentada, com apoio opcional de IA Gemini para rascunhar justificativa e recálculo imediato nos gráficos.',
      steps: [
        'Acesse "Auditoria SGQ" dentro da Área Exclusiva (visível quando houver rodadas com itens pendentes ou auditados).',
        'Clique em qualquer item da tabela para abrir o inspetor lateral, conferir as evidências reais e reclassificar ou justificar.',
        'Salve a auditoria para atualizar instantaneamente IAAMT / IAMET e os gráficos trimestrais.'
      ],
      targetSelector: '#secSubAuditoria',
      run: () => irSecao('auditoria')
    },
    {
      id: 'man_sgq_graficos_planilhas',
      capId: 'sec_graficos',
      chapter: 'sgq',
      scope: 'supervisor',
      popular: false,
      icon: '📊',
      title: 'Gráficos SGQ & Planilhas Automáticas do Sub (SafetyNET / Iridium)',
      breadcrumb: 'SGQ & Análises ▸ 📊 Gráficos SGQ ▸ 📊 Planilhas do Sub',
      keywords: 'graficos sgq metas trimestre erro previsor planilhas do sub safetynet inmarsat iridium safetycast ods xlsx itrmet',
      summary: 'Exibe os gráficos oficiais SGQ (IAAMT, IAMET, ITRMET), análise de erros e dá acesso ao modal "📊 Planilhas do Sub" com visualização mensal completa, edição inline e download em .ODS/.XLSX.',
      steps: [
        'Clique em "Gráficos SGQ" no bloco SGQ & Análises da barra lateral.',
        'Para abrir as planilhas do Sub, clique no botão "📊 Planilhas do Sub" na barra superior interna.',
        'Escolha entre SafetyNET (INMARSAT) ou SafetyCast (IRIDIUM), selecione ano/mês e exporte .ODS ou .XLSX quando desejar.'
      ],
      targetSelector: '#secSubGraficos button[onclick*="abrirModalPlanilhasSubMoura"]',
      run: () => irSecao('graficos')
    },
    {
      id: 'man_sgq_anexar_vigentes',
      capId: 'sec_anexar_vigentes_sub',
      chapter: 'sgq',
      scope: 'supervisor',
      popular: true,
      icon: '📥',
      title: 'Anexar Planilhas Vigentes do Sub para Atualizar o Sistema',
      breadcrumb: 'SGQ & Análises ▸ 📊 Gráficos SGQ ▸ 📊 Planilhas do Sub ▸ 📎 Anexar vigentes',
      keywords: 'anexar planilha sub vigente vigentes atualizar sistema safetynet safetycast iridium ods xlsx subir importar sub moura',
      summary: 'Permite importar as planilhas vigentes de transmissão que já estão em uso no SMM (SafetyNET 2026 e SafetyCast-Iridium em .ODS ou .XLSX) para atualizar o sistema rapidamente sem alterar nenhum dado à mão.',
      steps: [
        'Acesse SGQ & Análises → "Gráficos SGQ" e clique no botão "📊 Planilhas do Sub".',
        'No cabeçalho do modal "Planilhas Automáticas de Transmissão", clique no botão discreto "📎 Anexar vigentes" (ao lado do ✕).',
        'Selecione 1 ou as 2 planilhas (.ODS/.XLSX) vigentes de transmissão, escolha "Atualizar c/ vigente (sobrescrever datas)" (ou "Só preencher dias vazios") e clique em "📥 Importar".'
      ],
      tips: 'Este importador aceita exclusivamente as 2 planilhas de transmissões (SafetyNET/INMARSAT e SafetyCast/IRIDIUM) com detecção automática de canal e aba, e salva automaticamente na nuvem após concluir.',
      targetSelector: '#btnToggleSubMouraImpV64',
      run: () => {
        if (!irSecao('graficos')) return;
        setTimeout(() => {
          if (typeof global.abrirModalPlanilhasSubMoura === 'function') global.abrirModalPlanilhasSubMoura();
          setTimeout(() => {
            if (typeof global.alternarPainelImportPlanilhasSubV64 === 'function') {
              global.alternarPainelImportPlanilhasSubV64(true);
            }
          }, 90);
        }, 90);
      }
    },
    {
      id: 'man_sgq_fichas_id_itrec_igsc',
      capId: 'sec_fichas_id_oficiais',
      chapter: 'sgq',
      scope: 'supervisor',
      popular: true,
      icon: '📄',
      title: 'Gerar as 8 Fichas Oficiais SGQ - ID (A4 / .ODT), incluindo ITREC e IGSC',
      breadcrumb: 'SGQ & Análises ▸ 📊 Gráficos SGQ ▸ 📄 Fichas Oficiais SGQ (ID)  (ou Painel Comando)',
      keywords: 'fichas oficiais sgq id apresentacao indicadores desempenho itrec igsc iaamt iamet itrmet pdf a4 odt zip pacote',
      summary: 'Gera as 8 fichas oficiais padrão CHM de "Apresentação dos Indicadores de Desempenho - ID" em Prévia A4 / PDF e .ODT editável, com gráficos Calc fiéis (incluindo ITREC com e-mails CH-10 e IGSC empilhado com legenda à direita), e pacote .ZIP completo.',
      steps: [
        'Em "Gráficos SGQ", clique no botão "📄 Fichas Oficiais SGQ (ID)" (ou vá em Painel Comando → Apresentação Trimestral).',
        'Selecione Ciclo/Ano, Trimestre, Data da Ficha e Signatário.',
        'Use "👁️ Prévia Fiel A4", "🖨️ PDF A4", "📝 .ODT" em qualquer ficha individual (ou "📦 Baixar 8 Fichas (.ZIP de .ODT)" no topo).'
      ],
      tips: 'As fichas ITREC e IGSC já saem com Responsável "Relacionamento do Cliente – CH-10", 1 página A4 limpa (sem tabelas extras abaixo do gráfico) e layout oficial validado pelos documentos de atendimento.',
      targetSelector: '#secSubGraficos button[onclick*="abrirApresentacaoSgqNoComando"]',
      run: () => {
        if (!irSecao('graficos')) return;
        if (typeof global.abrirApresentacaoSgqNoComando === 'function') {
          setTimeout(() => global.abrirApresentacaoSgqNoComando(), 90);
        }
      }
    },
    {
      id: 'man_sgq_comando_feids',
      capId: 'sec_comando_feid',
      chapter: 'sgq',
      scope: 'supervisor',
      popular: false,
      icon: '🎖️',
      title: 'Painel Comando, Apresentação Trimestral & Central das 6 FEIDs',
      breadcrumb: 'SGQ & Análises ▸ 🎖️ Painel Comando ▸ 📜 FEID & Parâmetros (6 FEIDs)',
      keywords: 'painel comando feid parametros 6 feids iaamt iamet itrmet itrec igsc 1 pagina editar odt imprimir aprovacoes',
      summary: 'Painel executivo do Encarregado/Comando com Visão Executiva, Aprovações, Produtividade, Lições Aprendidas, Apresentação Trimestral e Editor WYSIWYG das 6 FEIDs oficiais (sendo ITREC e IGSC fiéis em 1 página A4).',
      steps: [
        'Clique em "Painel Comando" no bloco SGQ & Análises da barra lateral.',
        'Use as sub-abas internas no topo (Visão Executiva, Aprovação Encarregado, Produtividade, FEID & Parâmetros, Apresentação Trimestral).',
        'Na aba "📜 FEID & Parâmetros (6 FEIDs)", clique em qualquer FEID para abrir a Prévia A4, baixar .ODT ou editar critérios (se autorizado).'
      ],
      targetSelector: '#secSubComando',
      run: () => irSecao('comando', 'trocarSubPainelComando', 'feid')
    },

    // =========================================================================
    // CAPÍTULO 5: ATENDIMENTO AO CLIENTE (CH-10)
    // =========================================================================
    {
      id: 'man_atend_zip',
      capId: 'sec_atendimento',
      chapter: 'atendimento',
      scope: 'supervisor',
      popular: false,
      icon: '📦',
      title: 'Atendimento ao Cliente: Buscar no Acervo, Registrar & Baixar .ZIP',
      breadcrumb: 'SGQ & Análises ▸ 📦 Atendimento ▸ Busca Rápida & Pacote .ZIP',
      keywords: 'atendimento cliente zip pacote buscar boletim aviso meteoromarinha carta sinotica registrar solicitante email',
      summary: 'Localiza rapidamente Avisos, Meteoromarinha e Cartas Sinóticas de qualquer período/área (com filtro inicial dos últimos 30 dias), registra o atendimento com cálculo automático do ITREC e entrega Avisos e Meteoromarinha sempre em PDF oficial no pacote .ZIP ou no download individual.',
      steps: [
        'Clique em "Atendimento" no bloco SGQ & Análises da barra lateral.',
        'Filtre por Data (De/Até, árvore Ano/Categoria/Mês ou presets), Área ou busca e marque os itens desejados (Avisos e Meteoromarinha .ODT/.DOC são convertidos automaticamente em PDF padrão CHM).',
        'Clique em "📝 Registrar Atendimento" para informar solicitante e categoria CH-10, clique em "📦 Baixar .ZIP" (ou em ⬇️ para baixar 1 item em PDF) e use Copiar E-mail com o link da Pesquisa.'
      ],
      targetSelector: '#secSubAtendimento',
      run: () => irSecao('atendimento', 'trocarSubPainelAtendimento', 'busca')
    },
    {
      id: 'man_atend_itrec_igsc',
      capId: 'sec_atendimento_stats_ch10',
      chapter: 'atendimento',
      scope: 'supervisor',
      popular: false,
      icon: '⭐',
      title: 'Estatísticas CH-10: ITREC, Feriados/LIC, Questionário .ODT & IGSC',
      breadcrumb: 'SGQ & Análises ▸ 📦 Atendimento ▸ 📊 Relatórios & Estatísticas da Central',
      keywords: 'atendimento estatisticas ch10 itrec igsc feriados lic dias uteis questionario satisfacao cliente odt registrar resposta',
      summary: 'Exibe os gráficos e tabelas oficiais do Relacionamento com o Cliente CH-10 (ITREC trimestral em dias úteis descontando Feriados/LIC, e IGSC anual Ótimo+Regular/Ruim), permite baixar o Questionário .ODT oficial, registrar avaliações devolvidas e abrir diretamente as Fichas ITREC e IGSC.',
      steps: [
        'Clique em "Atendimento" na barra lateral e selecione a sub-aba "📊 Relatórios & Estatísticas da Central".',
        'Use "📅 Feriados e LIC" para cadastrar datas não úteis que afetam o cálculo do ITREC.',
        'Use "📝 Questionário (.ODT)" para gerar o formulário em branco ou "⭐ + Questionário IGSC" para lançar respostas recebidas, além dos atalhos diretos para "📄 Ficha ITREC" e "📄 Ficha IGSC".'
      ],
      targetSelector: '#secSubAtendimento',
      run: () => irSecao('atendimento', 'trocarSubPainelAtendimento', 'stats')
    },

    // =========================================================================
    // CAPÍTULO 6: CONFIGURAÇÕES, NUVEM & ATALHOS
    // =========================================================================
    {
      id: 'man_config_geral_drive_ch11',
      capId: 'com_config',
      chapter: 'config',
      scope: 'common',
      popular: false,
      icon: '⚙️',
      title: 'Configurações Gerais, Google Drive 5 TB, API CH-11 & APIs de IA',
      breadcrumb: 'Barra Lateral (Rodapé) ▸ Configurações',
      keywords: 'configuracoes tema claro dark grafite cores som backup google drive bridge api ch11 pnboia gemini chatgpt ia',
      summary: 'Centraliza aparência/cores/som e backup na Área Comum; quando logado como Supervisor na Área Exclusiva, abre a Central de Configurações CH-12.2 com Autoridade de Documentos, Google Drive 5 TB, API CH-11 (via Secret no Worker), Checklist editável e APIs de IA.',
      steps: [
        'Clique em "Configurações" no rodapé da barra lateral esquerda.',
        'Ajuste tema, som, horários e backup (na Área Comum) ou gerencie integrações de Drive 5 TB, pastas de rede e APIs na Área Exclusiva.',
        'Lembrete de segurança: a chave CH11_API_KEY e o token do Drive ficam apenas como Secrets no Cloudflare Worker, nunca em texto claro.'
      ],
      targetSelector: '.smm-dsb-foot [data-dsb-action="config"]',
      run: () => {
        if (typeof global.sectionUnlocked !== 'undefined' && global.sectionUnlocked && typeof global.abrirModalConfigSecaoV47 === 'function') {
          global.abrirModalConfigSecaoV47();
        } else if (typeof global.abrirModalConfig === 'function') {
          global.abrirModalConfig();
        }
      }
    },
    {
      id: 'man_config_atalhos_pwa',
      capId: 'com_modo_guia',
      chapter: 'config',
      scope: 'common',
      popular: false,
      icon: '🔍',
      title: 'Busca Rápida (Ctrl+K), Modo Guia (❓), Meus Atalhos (⭐) & App PWA',
      breadcrumb: 'Barra Superior ▸ 🔍 Buscar (Ctrl+K) / ⭐ Atalhos / ⚙️ Modo Guia',
      keywords: 'busca rapida ctrl k atalhos favoritos estrelinha fixar modo guia explicacao campo instalar app pwa',
      summary: 'Atalhos de produtividade: Ctrl+K localiza qualquer tela, faina, ramal, BPME, arquivo ou militar; ⭐ Fixar Atalho coloca as suas fainas favoritas no botão ⭐ do topo; Modo Guia explica cada botão/filtro ao passar o mouse.',
      steps: [
        'Pressione Ctrl+K (ou clique em 🔍 Buscar no topo) para pesquisar qualquer recurso no sistema em milissegundos.',
        'Aqui no Manual (ou na Busca Rápida), clique em "📌 Fixar Atalho" nas fainas que você usa todo dia para fixá-las no botão ⭐ do topo.',
        'Para instalar no PC ou celular como aplicativo dedicado, abra o menu ⋯ → "📲 Instalar Aplicativo PWA".'
      ],
      targetSelector: '#btnQuickSearchTop',
      run: () => {
        if (typeof global.abrirBuscaRapidaSMM === 'function') global.abrirBuscaRapidaSMM();
      }
    }
  ];

  // ---------------------------------------------------------------------------
  // SINCRONIZA COM SMM_CAPABILITIES_CATALOG (Ctrl+K + ⭐ Meus Atalhos + IA)
  // ---------------------------------------------------------------------------
  function sincronizarCatalogoComManualV64() {
    if (!Array.isArray(global.SMM_CAPABILITIES_CATALOG)) return;
    const existIds = new Set(global.SMM_CAPABILITIES_CATALOG.map(c => c && c.id).filter(Boolean));
    SMM_MANUAL_FAINAS_V64.forEach(f => {
      const cid = f.capId || f.id;
      if (!cid || existIds.has(cid)) return;
      existIds.add(cid);
      const chapMeta = SMM_MANUAL_CHAPTERS_V64.find(ch => ch.id === f.chapter);
      global.SMM_CAPABILITIES_CATALOG.push({
        id: cid,
        scope: f.scope,
        cat: chapMeta ? chapMeta.label : 'Sistema SMM',
        icon: f.icon,
        title: f.title,
        breadcrumb: f.breadcrumb,
        keywords: f.keywords,
        howItWorks: f.summary,
        steps: Array.isArray(f.steps) ? f.steps.slice() : [],
        run: () => {
          if (typeof f.run === 'function') f.run();
          if (f.targetSelector) destacarDestinoVisual(f.targetSelector);
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // ESTADO, PONTUAÇÃO DE BUSCA & RENDERIZAÇÃO DO MANUAL
  // ---------------------------------------------------------------------------
  const manualState = {
    chapter: 'ALL',
    query: '',
    selectedId: ''
  };

  function pontuarFainaManual(faina, queryStr) {
    const qNorm = norm(queryStr);
    if (!qNorm) return 10;
    const rawTokens = qNorm.split(/[^a-z0-9.]+/).filter(w => w.length >= 2);
    const filtered = rawTokens.filter(w => !MANUAL_STOPWORDS.has(w));
    const tokens = filtered.length ? filtered : rawTokens;
    if (!tokens.length) return 10;

    const tNorm = norm(faina.title);
    const kNorm = norm(faina.keywords);
    const bNorm = norm(faina.breadcrumb);
    const sNorm = norm(`${faina.summary} ${(faina.steps || []).join(' ')} ${faina.tips || ''}`);
    const allNorm = `${tNorm} ${kNorm} ${bNorm} ${sNorm}`;

    if (!tokens.every(t => allNorm.includes(t))) return 0;

    let sc = 20;
    if (tNorm.includes(qNorm)) sc += 75;
    if (kNorm.includes(qNorm)) sc += 55;
    tokens.forEach(t => {
      if (tNorm.includes(t)) sc += 25;
      if (kNorm.includes(t)) sc += 18;
      if (bNorm.includes(t)) sc += 10;
    });
    if (faina.popular) sc += 5;
    return sc;
  }

  function obterFainasFiltradasManualV64(queryStr = manualState.query, chapterId = manualState.chapter) {
    const isSup = isSupervisorNow();
    const pinnedSet = new Set(typeof global.lerIdsAtalhosFixadosSMM === 'function' ? global.lerIdsAtalhosFixadosSMM() : []);
    const q = String(queryStr || '').trim();

    return SMM_MANUAL_FAINAS_V64
      .map(f => ({ f, score: pontuarFainaManual(f, q) }))
      .filter(x => x.score > 0)
      .filter(x => {
        if (q) return true; // Quando há busca digitada, busca em todos os capítulos!
        if (chapterId === 'ALL') return true;
        if (chapterId === 'POPULAR') return Boolean(x.f.popular);
        if (chapterId === 'PINNED') return pinnedSet.has(x.f.capId || x.f.id);
        return x.f.chapter === chapterId;
      })
      .sort((a, b) => {
        // Prioriza itens acessíveis ao perfil atual e depois relevância
        const aPerm = (a.f.scope === 'common' || isSup) ? 1 : 0;
        const bPerm = (b.f.scope === 'common' || isSup) ? 1 : 0;
        if (q && aPerm !== bPerm) return bPerm - aPerm;
        if (b.score !== a.score) return b.score - a.score;
        return 0;
      })
      .map(x => x.f);
  }

  function renderizarManualSistemaSMM() {
    const chapsEl = document.getElementById('smmManualChaptersV64');
    const listEl = document.getElementById('smmManualListV64');
    const detEl = document.getElementById('smmManualDetailV64');
    const chipsEl = document.getElementById('smmManualChipsV64');
    const cntEl = document.getElementById('smmManualCountLblV64');
    const profEl = document.getElementById('smmManualProfileBadgeV64');
    if (!chapsEl || !listEl || !detEl) return;

    const isSup = isSupervisorNow();
    if (profEl) {
      profEl.textContent = isSup
        ? `Perfil: Supervisor CH-12.2 • ${SMM_MANUAL_FAINAS_V64.length} fainas`
        : 'Perfil: Operador • Área Comum';
    }

    if (chipsEl) {
      const chips = [
        'anexar planilha do sub',
        'ITREC e IGSC',
        'exportar .vgf',
        'comparar avisos',
        'iniciar novo dia',
        'contingência MM',
        'SITREP 09:30'
      ];
      chipsEl.innerHTML = `<span style="font-size:0.71rem;color:var(--text-muted);font-weight:700;">Buscas rápidas:</span>` +
        chips.map(ch => `<button type="button" class="smm-manual-chip" data-manual-chip="${esc(ch)}">${esc(ch)}</button>`).join('');
      chipsEl.querySelectorAll('[data-manual-chip]').forEach(btn => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-manual-chip') || '';
          const inp = document.getElementById('smmManualSearchInputV64');
          if (inp) inp.value = val;
          filtrarManualSistemaSMM(val);
        });
      });
    }

    const pinnedSet = new Set(typeof global.lerIdsAtalhosFixadosSMM === 'function' ? global.lerIdsAtalhosFixadosSMM() : []);
    const allFiltered = obterFainasFiltradasManualV64(manualState.query, manualState.chapter);
    if (cntEl) cntEl.textContent = `${allFiltered.length} faina(s)`;

    // Capítulos à esquerda
    chapsEl.innerHTML = SMM_MANUAL_CHAPTERS_V64.map(ch => {
      let count = 0;
      if (ch.id === 'ALL') count = SMM_MANUAL_FAINAS_V64.length;
      else if (ch.id === 'POPULAR') count = SMM_MANUAL_FAINAS_V64.filter(f => f.popular).length;
      else if (ch.id === 'PINNED') count = SMM_MANUAL_FAINAS_V64.filter(f => pinnedSet.has(f.capId || f.id)).length;
      else count = SMM_MANUAL_FAINAS_V64.filter(f => f.chapter === ch.id).length;

      const isAct = !manualState.query && manualState.chapter === ch.id;
      return `<button type="button" class="smm-manual-chap-btn ${isAct ? 'active' : ''}" data-manual-chap="${esc(ch.id)}">
        <span>${esc(ch.icon)} ${esc(ch.label)}</span>
        <span class="badge badge-muted" style="font-size:0.66rem;">${count}</span>
      </button>`;
    }).join('');
    chapsEl.querySelectorAll('[data-manual-chap]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cid = btn.getAttribute('data-manual-chap') || 'ALL';
        manualState.chapter = cid;
        manualState.query = '';
        const inp = document.getElementById('smmManualSearchInputV64');
        if (inp) inp.value = '';
        manualState.selectedId = '';
        renderizarManualSistemaSMM();
      });
    });

    if (!allFiltered.length) {
      listEl.innerHTML = `<div class="empty-state" style="padding:20px;">Nenhuma faina encontrada para "<b>${esc(manualState.query)}</b>".</div>`;
      detEl.innerHTML = `
        <div class="empty-state" style="padding:32px;">
          <div style="font-size:1.4rem;margin-bottom:6px;">🔎</div>
          <strong>Nenhum tópico correspondente encontrado.</strong>
          <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">Tente termos mais curtos (ex.: <code>itrec</code>, <code>planilha</code>, <code>vgf</code>, <code>aviso</code>), clique em <b>📖 Livro Completo</b> no cabeçalho ou use <b>🤖 Perguntar à IA</b>.</div>
        </div>`;
      return;
    }

    if (!allFiltered.some(f => f.id === manualState.selectedId)) {
      manualState.selectedId = allFiltered[0].id;
    }

    listEl.innerHTML = allFiltered.map(f => {
      const isAct = f.id === manualState.selectedId;
      const lockedTag = f.scope === 'supervisor' && !isSup
        ? `<span class="badge badge-warn" style="font-size:0.62rem;">🔒 CH-12.2</span>`
        : (f.scope === 'supervisor' ? `<span class="badge badge-info" style="font-size:0.62rem;">CH-12.2</span>` : '');
      return `<button type="button" class="smm-manual-faina-card ${isAct ? 'active' : ''}" data-manual-faina="${esc(f.id)}">
        <div class="smm-manual-faina-title">
          <span>${esc(f.icon)} ${esc(f.title)}</span>
          ${lockedTag}
        </div>
        <div class="smm-manual-faina-path">${esc(f.breadcrumb)}</div>
      </button>`;
    }).join('');
    listEl.querySelectorAll('[data-manual-faina]').forEach(btn => {
      btn.addEventListener('click', () => selecionarFainaManualSMM(btn.getAttribute('data-manual-faina') || ''));
    });

    const cur = allFiltered.find(f => f.id === manualState.selectedId) || allFiltered[0];
    const capId = cur.capId || cur.id;
    const isLockedForOp = cur.scope === 'supervisor' && !isSup;
    const isPinned = pinnedSet.has(capId);
    const canPin = Boolean(typeof global.alternarFixarAtalhoSMM === 'function' && (!isLockedForOp) && Array.isArray(global.SMM_CAPABILITIES_CATALOG) && global.SMM_CAPABILITIES_CATALOG.some(c => c.id === capId));

    detEl.innerHTML = `
      <div class="smm-manual-detail-head">
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:1.35rem;">${esc(cur.icon)}</span>
            <h4 style="margin:0;font-size:1.02rem;color:var(--text);">${esc(cur.title)}</h4>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
            <span class="badge ${cur.scope === 'supervisor' ? 'badge-info' : 'badge-success'}">${cur.scope === 'supervisor' ? '🏛️ Área Exclusiva CH-12.2' : '⚓ Área Comum (Plantão 24h)'}</span>
            ${cur.popular ? '<span class="badge badge-warn">⚡ Faina frequente</span>' : ''}
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${canPin ? `<button type="button" id="btnManualPinV64" class="btn btn-xs ${isPinned ? 'btn-warn' : 'btn-ghost'}" style="font-weight:700;">${isPinned ? '⭐ Fixado em Atalhos' : '📌 Fixar Atalho'}</button>` : ''}
          ${isLockedForOp
            ? `<button type="button" id="btnManualGoV64" class="btn btn-sm btn-warn" style="font-weight:800;">🔒 Entrar na Seção CH-12.2</button>`
            : `<button type="button" id="btnManualGoV64" class="btn btn-sm btn-success" style="font-weight:800;">🚀 Ir direto para lá agora</button>`}
        </div>
      </div>

      <div class="smm-manual-path-box">🧭 Onde encontrar no sistema: ${esc(cur.breadcrumb)}</div>

      <div class="smm-manual-summary">${esc(cur.summary)}</div>

      <div>
        <strong style="display:block;font-size:0.80rem;color:var(--accent);margin-bottom:6px;">Passo a passo para executar esta faina:</strong>
        <ol class="smm-manual-steps-list">
          ${(cur.steps || []).map((st, idx) => `<li class="smm-manual-step-item"><span class="smm-manual-step-num">${idx + 1}</span><span>${esc(st)}</span></li>`).join('')}
        </ol>
      </div>

      ${cur.tips ? `<div class="smm-manual-tips-box"><strong>💡 Regra / Dica importante:</strong> ${esc(cur.tips)}</div>` : ''}
      ${isLockedForOp ? `<div class="smm-manual-tips-box"><strong>🔒 Acesso da Supervisão:</strong> Esta faina pertence à Área Exclusiva da Seção CH-12.2. Se você for Supervisor ou encarregado autorizado, clique em <b>🔒 Entrar na Seção CH-12.2</b> acima para desbloquear e ir direto para a tela.</div>` : ''}
    `;

    const pinBtn = document.getElementById('btnManualPinV64');
    if (pinBtn) {
      pinBtn.addEventListener('click', () => {
        if (typeof global.alternarFixarAtalhoSMM === 'function') {
          global.alternarFixarAtalhoSMM(capId);
          renderizarManualSistemaSMM();
        }
      });
    }
    const goBtn = document.getElementById('btnManualGoV64');
    if (goBtn) {
      goBtn.addEventListener('click', () => executarAtalhoManualSMM(cur.id));
    }
  }

  let _manualFilterDebounceV65 = null;
  function filtrarManualSistemaSMM(query = '') {
    const qStr = String(query || '');
    if (_manualFilterDebounceV65) {
      clearTimeout(_manualFilterDebounceV65);
      _manualFilterDebounceV65 = null;
    }
    manualState.query = qStr;
    manualState.selectedId = '';
    if (!qStr) {
      renderizarManualSistemaSMM();
      return;
    }
    _manualFilterDebounceV65 = setTimeout(() => {
      _manualFilterDebounceV65 = null;
      renderizarManualSistemaSMM();
    }, 120);
  }

  function selecionarFainaManualSMM(fainaId) {
    manualState.selectedId = String(fainaId || '');
    renderizarManualSistemaSMM();
  }

  function executarAtalhoManualSMM(fainaId) {
    const cur = SMM_MANUAL_FAINAS_V64.find(f => f.id === fainaId);
    if (!cur) return false;
    fecharManualSistemaSMM();
    try {
      if (typeof cur.run === 'function') cur.run();
      if (cur.targetSelector) destacarDestinoVisual(cur.targetSelector);
      return true;
    } catch (_) {
      return false;
    }
  }

  function fecharManualSistemaSMM() {
    if (typeof global.fecharModal === 'function') {
      global.fecharModal('smmManualBackdropV64');
    } else {
      document.getElementById('smmManualBackdropV64')?.classList.remove('open');
    }
    if (typeof global.sincronizarEstadoNavV51 === 'function') {
      setTimeout(global.sincronizarEstadoNavV51, 30);
    }
  }

  function abrirManualSistemaSMM(opts = {}) {
    sincronizarCatalogoComManualV64();
    const bd = document.getElementById('smmManualBackdropV64');
    const inp = document.getElementById('smmManualSearchInputV64');
    if (!bd) return false;
    if (typeof opts === 'string') {
      manualState.query = opts;
      manualState.chapter = 'ALL';
      manualState.selectedId = '';
    } else if (opts && typeof opts === 'object') {
      if (opts.chapter) manualState.chapter = String(opts.chapter);
      if (opts.query !== undefined) manualState.query = String(opts.query);
      if (opts.fainaId) manualState.selectedId = String(opts.fainaId);
    }
    if (inp) inp.value = manualState.query;
    renderizarManualSistemaSMM();
    bd.classList.add('open');
    if (typeof global.sincronizarEstadoNavV51 === 'function') {
      setTimeout(global.sincronizarEstadoNavV51, 20);
    }
    if (inp) setTimeout(() => inp.focus(), 60);
    return true;
  }

  sincronizarCatalogoComManualV64();

  global.SMM_MANUAL_CHAPTERS_V64 = SMM_MANUAL_CHAPTERS_V64;
  global.SMM_MANUAL_FAINAS_V64 = SMM_MANUAL_FAINAS_V64;
  global.abrirManualSistemaSMM = abrirManualSistemaSMM;
  global.fecharManualSistemaSMM = fecharManualSistemaSMM;
  global.filtrarManualSistemaSMM = filtrarManualSistemaSMM;
  global.selecionarFainaManualSMM = selecionarFainaManualSMM;
  global.executarAtalhoManualSMM = executarAtalhoManualSMM;
  global.obterFainasFiltradasManualV64 = obterFainasFiltradasManualV64;
})(typeof window !== 'undefined' ? window : globalThis);
