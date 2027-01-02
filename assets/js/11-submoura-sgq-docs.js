// =============================================================================
// MÓDULO 11: PLANILHAS AUTOMÁTICAS SUB MOURA (SAFETYNET / IRIDIUM),
// FICHAS OFICIAIS SGQ ("APRESENTAÇÃO DOS INDICADORES DE DESEMPENHO - ID")
// E DOCUMENTO OFICIAL DE PAPELETA DE CAPACITAÇÃO + OS (v42.0)
// =============================================================================

const SMM_SUBMOURA_MESES_ABR = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const SMM_SUBMOURA_DEFAULT_CFG = {
  signatoryName: 'JULIO CESAR DE CASTRO ROCHA',
  signatoryRank: 'Capitão de Corveta',
  signatoryTitle: 'Encarregado da Divisão de Previsões Meteoceanográficas',
  superintendencia: 'CH-10',
  divisao: 'CH-12',
  responsavel: 'CH-12.2'
};

const SMM_SGQ_INDICADORES_OFICIAIS = [
  {
    key: 'IAAMT',
    nome: 'Indicador de Acertos dos Avisos de Mau Tempo',
    sigla: 'IAAMT',
    fileSlug: 'IAAMT',
    metaPct: 85,
    metaLabel: '≥ 85%',
    tipo: 'ACERTO',
    chartTitle: '',
    legendPos: 'bottom',
    seriesLabels: ['CORRETO + ACEITÁVEL', 'INCORRETO'],
    trimLabelStyle: '4TRIM'
  },
  {
    key: 'IAMET24',
    nome: 'Indicador do Grau de Acerto METEOROMARINHA – 24 Horas',
    sigla: 'IAMET',
    fileSlug: 'IAMET24',
    metaPct: 95,
    metaLabel: '≥ 95%',
    tipo: 'ACERTO',
    chartTitle: '',
    legendPos: 'right',
    seriesLabels: ['Correto + Aceitável', 'Incorreto'],
    trimLabelStyle: '4TRI'
  },
  {
    key: 'IAMET48',
    nome: 'Indicador do Grau de Acerto do Meteoromarinha – 48 Horas',
    sigla: 'IAMET48H',
    fileSlug: 'IAMET48',
    metaPct: 95,
    metaLabel: '≥ 95%',
    tipo: 'ACERTO',
    chartTitle: '',
    legendPos: 'right',
    seriesLabels: ['Correto + Aceitável', 'Incorreto'],
    trimLabelStyle: '4TRI'
  },
  {
    key: 'ITRMET_INMARSAT',
    nome: 'Indicador de Transmissão do METEOROMARINHA via INMARSAT',
    sigla: 'ITRMET- INMARSAT',
    fileSlug: 'ITRMET-INMARSAT',
    metaPct: 95,
    metaLabel: '≥ 95%',
    tipo: 'TRANSMISSAO',
    chartTitle: 'ITRMET-INMARSAT',
    legendPos: 'right',
    seriesLabels: ['NORMAL (N)', 'ATRASADO (A)', 'NÃO ENVIADO (X)'],
    trimLabelStyle: '4TRIM'
  },
  {
    key: 'ITRMET_IRIDIUM',
    nome: 'Indicador de Transmissão do METEOROMARINHA via IRIDIUM',
    sigla: 'ITRMET- IRIDIUM',
    fileSlug: 'ITRMET-IRIDIUM',
    metaPct: 95,
    metaLabel: '≥ 95%',
    tipo: 'TRANSMISSAO',
    chartTitle: 'ITRMET-IRIDIUM',
    legendPos: 'right',
    seriesLabels: ['NORMAL (N)', 'ATRASADO (A)', 'NÃO ENVIADO (X)'],
    trimLabelStyle: '4TRIM'
  },
  {
    key: 'ITRMET_RECIM',
    nome: 'Indicador de Transmissão do METEOROMARINHA via RECIM',
    sigla: 'ITRMET- RECIM',
    fileSlug: 'ITRMET-RECIM',
    metaPct: 95,
    metaLabel: '≥ 95%',
    tipo: 'TRANSMISSAO',
    chartTitle: 'ITRMET-RECIM',
    legendPos: 'right',
    seriesLabels: ['NORMAL (N)', 'ATRASADO (A)', 'NÃO ENVIADO (X)'],
    trimLabelStyle: '4TRIM'
  },
  {
    key: 'ITREC',
    nome: 'Indicador do Tempo de Resposta de e-mails de Clientes',
    sigla: 'ITREC',
    fileSlug: 'ITREC',
    responsavelFicha: 'Relacionamento do Cliente – CH-10',
    metaPct: 98,
    metaLabel: '≥ 98%',
    tipo: 'ITREC',
    chartTitle: 'ITREC',
    legendPos: 'none',
    seriesLabels: ['ITREC (≤ 2 dias úteis)'],
    trimLabelStyle: 'ORD_TRIM'
  },
  {
    key: 'IGSC',
    nome: 'Indicador do Grau de Satisfação do Cliente do CH-10',
    sigla: 'IGSC',
    fileSlug: 'IGSC',
    responsavelFicha: 'Relacionamento do Cliente – CH-10',
    metaPct: 90,
    metaLabel: '≥ 90%',
    tipo: 'IGSC',
    periodicidadeFicha: 'ANUAL',
    chartTitle: '',
    legendPos: 'right',
    seriesLabels: ['Ótimo + Regular', 'Ruim'],
    trimLabelStyle: 'ANUAL'
  }
];

let subMouraModalCanal = 'INMARSAT';
let subMouraModalAno = new Date().getFullYear();
let subMouraModalMes = new Date().getMonth() + 1;
let subMouraEditingDayIso = '';
let sgqIdModalCiclo = null;
let sgqIdModalTri = null;
let smmSyncLivroTimerId = null;
let _subMouraBookCache = { sig: '', data: null };

const SMM_SUBMOURA_ZOOM_KEY = 'smm_submoura_font_scale_v54';
const SMM_FEID_DEFAULTS_V54 = {
  feidRef: 'FEID 12-01/2024',
  IAAMT: 85,
  IAMET24: 95,
  IAMET48: 95,
  ITRMET: 95,
  ITREC: 98,
  IGSC: 90
};

const SMM_FEID_TEMPLATES_V55 = {
  IAAMT: {
    key: 'IAAMT',
    orgao: 'MARINHA DO BRASIL',
    om: 'CENTRO DE HIDROGRAFIA DA MARINHA',
    divisao: 'DIVISÃO DE PREVISÕES METEOCEANOGRÁFICAS',
    numeroControle: '12-01/2024',
    titulo: 'Indicador de Acertos dos Avisos de Mau Tempo (IAAMT).',
    proposito: 'Monitorar o índice de acerto dos avisos de mau tempo emitidos pelo Serviço Meteorológico Marinho (SMM), a fim de identificar os pontos fracos e, se necessário, empreender novos métodos e técnicas para o aperfeiçoamento das previsões.',
    abreviatura: 'IAAMT',
    unidade: '%',
    periodicidade: 'Trimestral',
    dataEmissao: '01/06/2024',
    quantificacaoTexto: '',
    fonteDados: 'Dados de METAR/SPECI de aeródromos costeiros, dados de SYNOP de estações meteorológicas terrestres costeiras, dados SHIP de boias meteoceanográficas e navios, estimativas de sensores satelitais (escaterômetros, radiômetros e altímetros) e imagens de satélite do canal visível.\n\nNa comparação consideram-se as variáveis meteorológicas de: intensidade do vento, altura das ondas e ocorrência de nevoeiro. Essas variáveis referem-se aos tipos de avisos de mau tempo emitidos pelo SMM.',
    processo: 'Avaliação dos avisos de mau tempo emitidos.',
    criterioDesdobramento: 'Não se aplica.',
    metodologiaIntro: 'Com base nos critérios preconizados no anexo H da NAVEMARINST 10-11A, são feitas as comparações entre as condições de tempo e mar adversas previstas nos avisos de mau tempo e as observadas. A classificação pode ser: correto, aceitável ou incorreto. A tabela a seguir contém as faixas de classificação:',
    metodologiaNotas: 'Há situações em que não há dados disponíveis para comparação dos avisos de mau tempo, por serem em regiões marítimas. Nesses casos não serão considerados para efeito do cálculo do indicador, atribuindo-se a comparação como “Não observado”.',
    caminhoServidor: 'A planilha de comparação dos avisos de mau tempo fica no servidor de arquivos do CHM, em:\n/CHM-10/CHM-12/CHM-122/SGQ_CH-122/Últimos resultados/Subsídios Indicadores',
    publicoAlvo: 'Previsores do Serviço Meteorológico Marinho (CH-12 e CH-13)',
    responsavel: 'CH-12.2 (Seção de Previsão)',
    observacoes: 'Referência Bibliográfica: Anexo H da NAVEMARINST 10-11A.',
    proponenteNome: 'Fellipe ROMÃO Sousa Correia',
    proponentePosto: 'Primeiro-Tenente (T)',
    proponenteCargo: 'Encarregado da Seção de Previsão',
    proponenteData: '',
    chefeNome: 'MARCUS VINÍCIUS Mendes',
    chefePosto: 'Capitão de Corveta',
    chefeCargo: 'Encarregado da Div. de Previsões Meteoceanográficas',
    chefeData: '',
    chefeAssinadoDigitalmente: true,
    observacoesChefe: '',
    revisionNumber: 1,
    publishedAt: '2024-06-01T00:00:00Z',
    publishedBy: 'Padrão Oficial CHM',
    params: {
      metaPct: 85,
      incluirAceitavelNoIndice: true,
      incluirNaoObservadoNoDenominador: false,
      pesoCorreto: 1.0,
      pesoAceitavel: 0.7,
      ventoBftCorretoMaxDesv: 0,
      ventoBftAceitavelMaxDesv: 1,
      ondaCorretoMaxM: 0.5,
      ondaAceitavelMaxM: 1.0,
      visCorretoMaxDesv: 0,
      visAceitavelMaxDesv: 1,
      toleranciaVigenciaHoras: 6,
      sobreposicaoMinPct: 5.0
    }
  },
  IAMET24: {
    key: 'IAMET24',
    orgao: 'MARINHA DO BRASIL',
    om: 'CENTRO DE HIDROGRAFIA DA MARINHA',
    divisao: 'DIVISÃO DE PREVISÕES METEOCEANOGRÁFICAS',
    numeroControle: '12-01/2009',
    titulo: 'Indicador do Grau de Acertos do METEOROMARINHA',
    proposito: 'Monitorar o índice de acerto do METEOROMARINHA para 24 horas realizadas pelo Serviço Meteorológico Marinho, a fim de identificar os pontos fracos e, se necessário, empreender novos métodos e técnicas para o aperfeiçoamento das previsões.',
    abreviatura: 'IAMET',
    unidade: '%',
    periodicidade: 'Trimestral',
    dataEmissao: '02/06/2009',
    quantificacaoTexto: '',
    fonteDados: 'Para a coleta dos dados observados a equipe de serviço utiliza diariamente diversas fontes, por exemplo: a carta sinótica de 00 e 12 HMG, estações meteorológicas de superfície (automáticas e convencionais), estações meteorológicas sobre o oceano (navios e boias), imagens e estimativas de satélite, etc.\nNa comparação consideram-se as variáveis meteorológicas de: vento (direção e intensidade), ondas (direção e altura), tempo presente e visibilidade.\nOs dados observados são comparados com a previsão de 24 horas a frente do METEOROMARINHA elaborado no dia D-1.',
    processo: 'Avaliação da previsão do METEOROMARINHA.',
    criterioDesdobramento: 'Não se aplica.',
    metodologiaIntro: 'Com base no anexo H da NAVEMARINST 10-11A, são feitas as comparações entre o previsto e o observado, cuja classificação aplicada deverá ser: correto, aceitável ou incorreto. Há situações em que não há dados disponíveis para comparação com a previsão. Esses casos não serão considerados para efeito do cálculo do indicador.',
    metodologiaNotas: '',
    caminhoServidor: '',
    publicoAlvo: 'CH-12 e CH-13',
    responsavel: 'CH-122',
    observacoes: 'Referência Bibliográfica: Anexo H da NAVEMARINST 10-11A.\nNo dia 12 de setembro de 2019, a meta desse indicador foi elevada de ≥ 90% para ≥ 95%, visto que esta foi superada durante alguns trimestres consecutivos.\nNo dia 2 de setembro de 2021 foram feitas correções no texto deixando claro que, para o cálculo do indicador, não são computadas as previsões que não puderam ser observadas.',
    proponenteNome: 'Diego PEDROSO',
    proponentePosto: 'Capitão-Tenente (T)',
    proponenteCargo: 'Encarregado da Seção de Previsão',
    proponenteData: '3 de setembro de 2021',
    chefeNome: 'MARCUS VINICIUS Mendes',
    chefePosto: 'Capitão de Corveta',
    chefeCargo: 'Encarregado da Divisão de Previsões Meteoceanográficas',
    chefeData: '3 de setembro de 2021',
    chefeAssinadoDigitalmente: false,
    observacoesChefe: '',
    revisionNumber: 1,
    publishedAt: '2021-09-03T00:00:00Z',
    publishedBy: 'Padrão Oficial CHM',
    params: {
      metaPct: 95,
      incluirAceitavelNoIndice: true,
      incluirNaoObservadoNoDenominador: false,
      pesoCorreto: 1.0,
      pesoAceitavel: 0.7,
      dirCorretoMaxDeg: 45,
      dirAceitavelMaxDeg: 90,
      ventoModo: 'kt',
      ventoKtCorretoMax: 5,
      ventoKtAceitavelMax: 10,
      ventoBftCorretoMaxDesv: 0,
      ventoBftAceitavelMaxDesv: 1,
      ondaCorretoMaxM: 0.5,
      ondaAceitavelMaxM: 1.0,
      visBoaMinM: 9999,
      visModeradaMinM: 4000,
      variaveisAtivas: { Vdd: true, Vff: true, OndD: true, OndH: true, Vis: true, WW: true }
    }
  },
  IAMET48: {
    key: 'IAMET48',
    orgao: 'MARINHA DO BRASIL',
    om: 'CENTRO DE HIDROGRAFIA DA MARINHA',
    divisao: 'DIVISÃO DE PREVISÕES METEOCEANOGRÁFICAS',
    numeroControle: '12-10/2010',
    titulo: 'Indicador do Grau de Acertos do METEOROMARINHA 48h',
    proposito: 'Monitorar o índice de acerto do METEOROMARINHA para 48 horas realizadas pelo Serviço Meteorológico Marinho, a fim de identificar os pontos fracos e, se necessário, empreender novos métodos e técnicas para o aperfeiçoamento das previsões.',
    abreviatura: 'IAMET48H',
    unidade: '%',
    periodicidade: 'Trimestral',
    dataEmissao: '14/10/2010',
    quantificacaoTexto: '',
    fonteDados: 'Para a coleta dos dados observados a equipe de serviço utiliza diariamente diversas fontes, por exemplo: a carta sinótica de 00 e 12 HMG, estações meteorológicas de superfície (automáticas e convencionais), estações meteorológicas sobre o oceano (navios e boias), imagens e estimativas de satélite, etc.\nNa comparação consideram-se as variáveis meteorológicas de: vento (direção e intensidade), ondas (direção e altura), tempo presente e visibilidade.\nOs dados observados são comparados com a previsão de 48 horas a frente do METEOROMARINHA elaborado no dia D-2.',
    processo: 'Avaliação do METEOROMARINHA.',
    criterioDesdobramento: 'Não se aplica.',
    metodologiaIntro: 'Com base no anexo H da NAVEMARINST 10-11A, são feitas as comparações entre o previsto e o observado, cuja classificação aplicada deverá ser: correto, aceitável ou incorreto. Há situações em que não há dados disponíveis para comparação com a previsão. Esses casos não serão considerados para efeito do cálculo do indicador.',
    metodologiaNotas: '',
    caminhoServidor: '',
    publicoAlvo: 'CH-12 e CH-13',
    responsavel: 'CH-122',
    observacoes: 'Referência Bibliográfica: Anexo H da NAVEMARINST 10-11A.\nNo dia 12 de setembro de 2019, a meta desse indicador foi elevada de ≥ 90% para ≥ 95%, visto que esta foi superada durante alguns trimestres consecutivos.\nNo dia 2 de setembro de 2021 foram feitas correções no texto deixando claro que, para o cálculo do indicador, não são computadas as previsões que não puderam ser observadas.',
    proponenteNome: 'Diego PEDROSO',
    proponentePosto: 'Capitão-Tenente (T)',
    proponenteCargo: 'Encarregado da Seção de Previsão',
    proponenteData: '3 de setembro de 2021.',
    chefeNome: 'MARCUS VINICIUS Mendes',
    chefePosto: 'Capitão de Corveta',
    chefeCargo: 'Encarregado da Divisão de Previsões Meteoceanográficas',
    chefeData: '3 de setembro de 2021.',
    chefeAssinadoDigitalmente: false,
    observacoesChefe: '',
    revisionNumber: 1,
    publishedAt: '2021-09-03T00:00:00Z',
    publishedBy: 'Padrão Oficial CHM',
    params: {
      metaPct: 95,
      incluirAceitavelNoIndice: true,
      incluirNaoObservadoNoDenominador: false,
      pesoCorreto: 1.0,
      pesoAceitavel: 0.7,
      dirCorretoMaxDeg: 45,
      dirAceitavelMaxDeg: 90,
      ventoModo: 'kt',
      ventoKtCorretoMax: 5,
      ventoKtAceitavelMax: 10,
      ventoBftCorretoMaxDesv: 0,
      ventoBftAceitavelMaxDesv: 1,
      ondaCorretoMaxM: 0.5,
      ondaAceitavelMaxM: 1.0,
      visBoaMinM: 9999,
      visModeradaMinM: 4000,
      variaveisAtivas: { Vdd: true, Vff: true, OndD: true, OndH: true, Vis: false, WW: false }
    }
  },
  ITRMET: {
    key: 'ITRMET',
    orgao: 'MARINHA DO BRASIL',
    om: 'CENTRO DE HIDROGRAFIA DA MARINHA',
    divisao: 'DIVISÃO DE PREVISÕES METEOCEANOGRÁFICAS',
    numeroControle: '12-02/2024',
    titulo: 'Indicador de Transmissão do METEOROMARINHA (ITRMET — INMARSAT / IRIDIUM / RECIM)',
    proposito: 'Monitorar a pontualidade e regularidade de transmissão dos boletins METEOROMARINHA nos canais INMARSAT (SafetyNET), IRIDIUM (SafetyCAST) e RECIM (12Z, 18Z e 00Z), garantindo a disseminação tempestiva à navegação.',
    abreviatura: 'ITRMET',
    unidade: '%',
    periodicidade: 'Trimestral',
    dataEmissao: '01/06/2024',
    quantificacaoTexto: '',
    fonteDados: 'Registros diários da aba Transmissões e Controle Consolidado (planilhas SafetyNET e SafetyCAST-Iridium): horário de inserção no sistema (SMM), horário efetivo de transmissão e recibos DHG da Estação Rádio.',
    processo: 'Transmissão dos boletins Meteoromarinha e Avisos de Mau Tempo.',
    criterioDesdobramento: 'Monitorado individualmente nos canais INMARSAT, IRIDIUM e RECIM.',
    metodologiaIntro: 'Cada boletim diário previsto (07:30Z/19:30Z para INMARSAT e IRIDIUM; 12Z/18Z/00Z para RECIM) é classificado em Normal (N), Atrasado (A) ou Não Enviado (X) conforme a janela horária e tolerância definidas nesta FEID:',
    metodologiaNotas: 'Boletins inseridos na noite anterior (>= 18:00Z) para a rodada de 07:30Z são contabilizados como adiantamento normal.',
    caminhoServidor: '/CHM-10/CHM-12/CHM-122/SGQ_CH-122/Últimos resultados/Subsídios Indicadores',
    publicoAlvo: 'Operadores, Auxiliares, Supervisores e Previsores do SMM (CH-12.2)',
    responsavel: 'CH-12.2 (Seção de Previsão)',
    observacoes: 'Referência Normativa: Normas Operacionais SMM / NORMAM-701.',
    proponenteNome: 'Encarregado da Seção de Previsão',
    proponentePosto: 'Primeiro-Tenente / Capitão-Tenente',
    proponenteCargo: 'Encarregado da Seção de Previsão',
    proponenteData: '',
    chefeNome: 'Encarregado da Divisão de Previsões Meteoceanográficas',
    chefePosto: 'Capitão de Corveta',
    chefeCargo: 'Encarregado da Div. de Previsões Meteoceanográficas',
    chefeData: '',
    chefeAssinadoDigitalmente: true,
    observacoesChefe: '',
    revisionNumber: 1,
    publishedAt: '2024-06-01T00:00:00Z',
    publishedBy: 'Padrão Oficial CHM',
    params: {
      metaPct: 95,
      toleranciaInsercaoMin: 0,
      toleranciaTransmissaoMin: 0,
      incluirAtrasadoNoIndice: false
    }
  },
  ITREC: {
    key: 'ITREC',
    orgao: 'MARINHA DO BRASIL',
    om: 'CENTRO DE HIDROGRAFIA DA MARINHA',
    divisao: 'DIVISÃO DE PREVISÕES METEOCEANOGRÁFICAS',
    cabecalhoRef: '(FEID nº 10-02/2016, do CH-10..........................................................................)',
    singlePage: true,
    ocultarTabelaCriterios: true,
    numeroControle: '10-02/2016',
    titulo: 'Indicador do Tempo de Resposta dos e-mails de clientes',
    proposito: 'Avaliar o tempo de resposta aos e-mails enviados por clientes que entram em contato através da conta chm.meteorologia-oceanografia@marinha.mil.br.',
    abreviatura: 'ITREC',
    unidade: '%',
    periodicidade: 'Trimestral',
    dataEmissao: '09/11/2016',
    quantificacaoTexto: '',
    fonteDados: 'Planilha de Controle de e-mails recebidos disponível no servidor da rede do CHM: //departamentos/CHM-10/CHM-12/chm-12/SGQ/POLÍTICA DE RELACIONAMENTO COM O CLIENTE/AAAA, onde AAAA representa o ano vigente.',
    processo: 'Respostas aos e-mails recebidos.',
    criterioDesdobramento: 'Não se aplica.',
    metodologiaIntro: 'A avaliação baseia-se na razão entre o número de e-mails recebidos com o tempo de resposta ≤ 2 dias úteis sobre o número total de e-mails no trimestre.',
    metodologiaNotas: '',
    caminhoServidor: '',
    publicoAlvo: 'CH-10',
    responsavel: 'Gerente do Relacionamento com o Cliente do CH-10',
    observacoes: '',
    proponenteNome: 'Fellipe ROMÃO Sousa Correia',
    proponentePosto: 'Primeiro-Tenente (T)',
    proponenteCargo: 'Gerente do Relacionamento com o Cliente do CH-10',
    proponenteData: '',
    chefeNome: 'César Henrique de Oliveira BORBA',
    chefePosto: 'Capitão de Fragata (T)',
    chefeCargo: 'Superintendente de Meteorologia e Oceanografia',
    chefeData: '',
    chefeAssinadoDigitalmente: true,
    observacoesChefe: '',
    revisionNumber: 1,
    publishedAt: '2016-11-09T00:00:00Z',
    publishedBy: 'Padrão Oficial CH-10 / CHM',
    params: {
      metaPct: 98,
      slaDiasUteis: 2
    }
  },
  IGSC: {
    key: 'IGSC',
    orgao: 'MARINHA DO BRASIL',
    om: 'CENTRO DE HIDROGRAFIA DA MARINHA',
    divisao: 'DIVISÃO DE PREVISÕES METEOCEANOGRÁFICAS',
    cabecalhoRef: '(FEID nº 10-01/2021, do CH-10..........................................................................)',
    singlePage: true,
    ocultarTabelaCriterios: true,
    numeroControle: '10-01/2016',
    titulo: 'Indicador do Grau de Satisfação do Cliente do CH-10',
    proposito: 'Avaliar a satisfação do cliente com relação ao atendimento recebido através do contato com a conta chm.meteorologia-oceanografia@marinha.mil.br.',
    abreviatura: 'IGSC',
    unidade: '%',
    periodicidade: 'Anual (dezembro)',
    dataEmissao: '09/11/2016',
    quantificacaoTexto: '',
    fonteDados: 'Questionário disponibilizado ao final do atendimento ao cliente via e-mail',
    processo: 'Avaliação da satisfação do cliente',
    criterioDesdobramento: 'O questionário é composto por 5 (cinco) questões que versam sobre o tempo de resposta, clareza e objetividade, adequação do produto, satisfação geral e um espaço reservado a sugestões, críticas ou comentários.',
    metodologiaIntro: 'A avaliação baseia-se na razão entre o somatório de respostas “Ótimo” e “Bom” em relação ao número total de respostas recebidas. Após o preenchimento, as respostas são recebidas na conta do relacionamento com o cliente do CH-10 e contabilizadas.',
    metodologiaNotas: '',
    caminhoServidor: '',
    publicoAlvo: 'CH-10',
    responsavel: 'Gerente do Relacionamento com o Cliente do CH-10',
    observacoes: 'O questionário elaborado consta no Anexo E da Política de Relacionamento com o Cliente.',
    proponenteNome: 'Fellipe ROMÃO Sousa Correia',
    proponentePosto: 'Primeiro-Tenente (T)',
    proponenteCargo: 'Ajudante da Seção de Previsão\nGerente do Relacionamento com o Cliente do CH-10',
    proponenteData: '14/12/2021',
    chefeNome: 'César Henrique de Oliveira BORBA',
    chefePosto: 'Capitão de Corveta (T)',
    chefeCargo: 'Superintendente de Meteorologia e Oceanografia',
    chefeData: '14/12/2021',
    chefeAssinadoDigitalmente: false,
    observacoesChefe: '',
    revisionNumber: 1,
    publishedAt: '2021-12-14T00:00:00Z',
    publishedBy: 'Padrão Oficial CH-10 / CHM',
    params: {
      metaPct: 90,
      incluirRegularNoIndice: true
    }
  }
};
const SMM_FEID_KEYS_ORDER_V55 = ['IAAMT', 'IAMET24', 'IAMET48', 'ITRMET', 'ITREC', 'IGSC'];

function _cloneObjFeidV55(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function _normalizarParamsFeidV55(feidKey, rawParams = {}, fallbackParams = {}) {
  const base = { ...(fallbackParams || {}) };
  const src = (rawParams && typeof rawParams === 'object') ? rawParams : {};
  const numClamped = (v, fb, min, max, dec = 2) => {
    const n = Number(String(v ?? '').replace(',', '.'));
    if (v === '' || v === null || v === undefined || !Number.isFinite(n)) return fb;
    const cl = Math.max(min, Math.min(max, n));
    const f = Math.pow(10, dec);
    return Math.round(cl * f) / f;
  };
  const out = { ...base, metaPct: numClamped(src.metaPct, base.metaPct ?? 95, 1, 100, 1) };
  if (feidKey === 'IAAMT' || feidKey === 'IAMET24' || feidKey === 'IAMET48') {
    out.incluirAceitavelNoIndice = src.incluirAceitavelNoIndice !== undefined ? Boolean(src.incluirAceitavelNoIndice) : (base.incluirAceitavelNoIndice !== false);
    out.incluirNaoObservadoNoDenominador = src.incluirNaoObservadoNoDenominador !== undefined ? Boolean(src.incluirNaoObservadoNoDenominador) : Boolean(base.incluirNaoObservadoNoDenominador);
    out.pesoCorreto = numClamped(src.pesoCorreto, base.pesoCorreto ?? 1.0, 0, 5, 2);
    out.pesoAceitavel = numClamped(src.pesoAceitavel, base.pesoAceitavel ?? 0.7, 0, 5, 2);
    out.ondaCorretoMaxM = numClamped(src.ondaCorretoMaxM, base.ondaCorretoMaxM ?? 0.5, 0, 10, 2);
    out.ondaAceitavelMaxM = Math.max(out.ondaCorretoMaxM, numClamped(src.ondaAceitavelMaxM, base.ondaAceitavelMaxM ?? 1.0, 0, 15, 2));
    out.ventoBftCorretoMaxDesv = numClamped(src.ventoBftCorretoMaxDesv, base.ventoBftCorretoMaxDesv ?? 0, 0, 6, 0);
    out.ventoBftAceitavelMaxDesv = Math.max(out.ventoBftCorretoMaxDesv, numClamped(src.ventoBftAceitavelMaxDesv, base.ventoBftAceitavelMaxDesv ?? 1, 0, 8, 0));
  }
  if (feidKey === 'IAAMT') {
    out.visCorretoMaxDesv = numClamped(src.visCorretoMaxDesv, base.visCorretoMaxDesv ?? 0, 0, 6, 0);
    out.visAceitavelMaxDesv = Math.max(out.visCorretoMaxDesv, numClamped(src.visAceitavelMaxDesv, base.visAceitavelMaxDesv ?? 1, 0, 8, 0));
    out.toleranciaVigenciaHoras = numClamped(src.toleranciaVigenciaHoras, base.toleranciaVigenciaHoras ?? 6, 0, 48, 1);
    out.sobreposicaoMinPct = numClamped(src.sobreposicaoMinPct, base.sobreposicaoMinPct ?? 5.0, 0.5, 50, 1);
  }
  if (feidKey === 'IAMET24' || feidKey === 'IAMET48') {
    out.dirCorretoMaxDeg = numClamped(src.dirCorretoMaxDeg, base.dirCorretoMaxDeg ?? 45, 0, 180, 0);
    out.dirAceitavelMaxDeg = Math.max(out.dirCorretoMaxDeg, numClamped(src.dirAceitavelMaxDeg, base.dirAceitavelMaxDeg ?? 90, 0, 180, 0));
    out.ventoModo = src.ventoModo === 'bft' ? 'bft' : 'kt';
    out.ventoKtCorretoMax = numClamped(src.ventoKtCorretoMax, base.ventoKtCorretoMax ?? 5, 0, 60, 0);
    out.ventoKtAceitavelMax = Math.max(out.ventoKtCorretoMax, numClamped(src.ventoKtAceitavelMax, base.ventoKtAceitavelMax ?? 10, 0, 80, 0));
    out.visBoaMinM = numClamped(src.visBoaMinM, base.visBoaMinM ?? 9999, 500, 50000, 0);
    out.visModeradaMinM = Math.min(out.visBoaMinM, numClamped(src.visModeradaMinM, base.visModeradaMinM ?? 4000, 100, 20000, 0));
    const vDef = base.variaveisAtivas || { Vdd: true, Vff: true, OndD: true, OndH: true, Vis: true, WW: true };
    const vSrc = (src.variaveisAtivas && typeof src.variaveisAtivas === 'object') ? src.variaveisAtivas : {};
    out.variaveisAtivas = {
      Vdd: vSrc.Vdd !== undefined ? Boolean(vSrc.Vdd) : Boolean(vDef.Vdd),
      Vff: vSrc.Vff !== undefined ? Boolean(vSrc.Vff) : Boolean(vDef.Vff),
      OndD: vSrc.OndD !== undefined ? Boolean(vSrc.OndD) : Boolean(vDef.OndD),
      OndH: vSrc.OndH !== undefined ? Boolean(vSrc.OndH) : Boolean(vDef.OndH),
      Vis: vSrc.Vis !== undefined ? Boolean(vSrc.Vis) : Boolean(vDef.Vis),
      WW: vSrc.WW !== undefined ? Boolean(vSrc.WW) : Boolean(vDef.WW)
    };
  }
  if (feidKey === 'ITRMET') {
    out.toleranciaInsercaoMin = numClamped(src.toleranciaInsercaoMin, base.toleranciaInsercaoMin ?? 0, 0, 180, 0);
    out.toleranciaTransmissaoMin = numClamped(src.toleranciaTransmissaoMin, base.toleranciaTransmissaoMin ?? 0, 0, 180, 0);
    out.incluirAtrasadoNoIndice = src.incluirAtrasadoNoIndice !== undefined ? Boolean(src.incluirAtrasadoNoIndice) : Boolean(base.incluirAtrasadoNoIndice);
  }
  if (feidKey === 'ITREC') {
    out.slaDiasUteis = numClamped(src.slaDiasUteis, base.slaDiasUteis ?? 2, 1, 30, 0);
  }
  if (feidKey === 'IGSC') {
    out.incluirRegularNoIndice = src.incluirRegularNoIndice !== undefined ? Boolean(src.incluirRegularNoIndice) : (base.incluirRegularNoIndice !== false);
  }
  return out;
}

function calcularAssinaturaParamsFeidV55(feidObj) {
  const p = feidObj?.params || {};
  const keys = Object.keys(p).sort();
  const norm = keys.map(k => {
    const v = p[k];
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return `${k}:{${Object.keys(v).sort().map(sk => `${sk}:${v[sk]}`).join(',')}}`;
    }
    return `${k}:${v}`;
  }).join('|');
  let h = 2166136261;
  const full = `${feidObj?.key || ''}|${feidObj?.numeroControle || ''}|${norm}`;
  for (let i = 0; i < full.length; i++) {
    h ^= full.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `feid_${(h >>> 0).toString(16).padStart(8, '0')}`;
}

function normalizarFeidItemV55(feidKey, raw = {}) {
  const tpl = SMM_FEID_TEMPLATES_V55[feidKey] || SMM_FEID_TEMPLATES_V55.IAAMT;
  const src = (raw && typeof raw === 'object') ? raw : {};
  const merged = { ..._cloneObjFeidV55(tpl), ...src, key: tpl.key };
  if (tpl.singlePage !== undefined && src.singlePage === undefined) merged.singlePage = Boolean(tpl.singlePage);
  if (tpl.ocultarTabelaCriterios !== undefined && src.ocultarTabelaCriterios === undefined) merged.ocultarTabelaCriterios = Boolean(tpl.ocultarTabelaCriterios);
  if (tpl.cabecalhoRef && (src.cabecalhoRef === undefined || src.cabecalhoRef === null)) merged.cabecalhoRef = tpl.cabecalhoRef;
  merged.params = _normalizarParamsFeidV55(tpl.key, src.params || {}, tpl.params);
  merged.revisionNumber = Math.max(1, parseInt(merged.revisionNumber || 1, 10) || 1);
  merged.paramsSignature = calcularAssinaturaParamsFeidV55(merged);
  return merged;
}

function garantirCatalogoFeidV55(secObj = null) {
  const sec = secObj || (typeof sectionData !== 'undefined' ? sectionData : null);
  if (!sec || typeof sec !== 'object') {
    const activeFallback = {};
    SMM_FEID_KEYS_ORDER_V55.forEach(k => { activeFallback[k] = normalizarFeidItemV55(k); });
    return { active: activeFallback, drafts: {}, history: [] };
  }
  const hasExistingCatalog = Boolean(sec.feidCatalogV55 && typeof sec.feidCatalogV55 === 'object' && sec.feidCatalogV55.active);
  if (!sec.feidCatalogV55 || typeof sec.feidCatalogV55 !== 'object') {
    sec.feidCatalogV55 = { active: {}, drafts: {}, history: [] };
  }
  if (!sec.feidCatalogV55.active || typeof sec.feidCatalogV55.active !== 'object') sec.feidCatalogV55.active = {};
  if (!sec.feidCatalogV55.drafts || typeof sec.feidCatalogV55.drafts !== 'object') sec.feidCatalogV55.drafts = {};
  if (!Array.isArray(sec.feidCatalogV55.history)) sec.feidCatalogV55.history = [];

  // Migração v58: substitui IATEND legado pelas 2 FEIDs oficiais CH-10 (ITREC e IGSC) sem perder revisões das demais
  const legacyIatend = sec.feidCatalogV55.active.IATEND || null;
  if (legacyIatend && !sec.feidCatalogV55.active.ITREC) {
    sec.feidCatalogV55.active.ITREC = normalizarFeidItemV55('ITREC', {
      params: {
        metaPct: 98,
        slaDiasUteis: legacyIatend?.params?.slaDiasUteis ?? 2
      }
    });
  }
  if (legacyIatend) {
    delete sec.feidCatalogV55.active.IATEND;
  }

  const orderedActive = {};
  SMM_FEID_KEYS_ORDER_V55.forEach(k => {
    const prev = sec.feidCatalogV55.active[k];
    orderedActive[k] = normalizarFeidItemV55(k, prev || {});
  });
  sec.feidCatalogV55.active = orderedActive;

  // Migração v64.0 idempotente: atualiza FEIDs ITREC e IGSC padrão ainda em Rev.1 para layout oficial de 1 página
  if (!sec.feidCatalogV55.migratedCh10OfficialV64) {
    ['ITREC', 'IGSC'].forEach(fk => {
      const curItem = sec.feidCatalogV55.active[fk];
      const pubBy = String(curItem?.publishedBy || '').trim();
      const rev = Number(curItem?.revisionNumber || 1);
      if (rev <= 1 && (!pubBy || pubBy === 'Padrão Oficial CH-10 / CHM')) {
        const preservedParams = curItem?.params ? { ...curItem.params } : {};
        sec.feidCatalogV55.active[fk] = normalizarFeidItemV55(fk, { params: preservedParams });
      }
    });
    sec.feidCatalogV55.migratedCh10OfficialV64 = true;
  }

  // Migração inicial suave caso houvesse configuração prévia em sgqFeidConfig ou atendSlaDiasUteis antes da v55
  if (!hasExistingCatalog) {
    const oldMeta = (sec.sgqFeidConfig && typeof sec.sgqFeidConfig === 'object') ? sec.sgqFeidConfig : null;
    if (oldMeta) {
      if (oldMeta.feidRef) sec.feidCatalogV55.active.IAAMT.numeroControle = String(oldMeta.feidRef).replace(/^FEID\s+/i, '').trim() || '12-01/2024';
      if (oldMeta.IAAMT != null) sec.feidCatalogV55.active.IAAMT.params.metaPct = _normPctMetaV54(oldMeta.IAAMT, 85);
      if (oldMeta.IAMET24 != null) sec.feidCatalogV55.active.IAMET24.params.metaPct = _normPctMetaV54(oldMeta.IAMET24, 95);
      if (oldMeta.IAMET48 != null) sec.feidCatalogV55.active.IAMET48.params.metaPct = _normPctMetaV54(oldMeta.IAMET48, 95);
      if (oldMeta.ITRMET != null) sec.feidCatalogV55.active.ITRMET.params.metaPct = _normPctMetaV54(oldMeta.ITRMET, 95);
      if (oldMeta.ITREC != null) sec.feidCatalogV55.active.ITREC.params.metaPct = _normPctMetaV54(oldMeta.ITREC, 98);
      if (oldMeta.IGSC != null) sec.feidCatalogV55.active.IGSC.params.metaPct = _normPctMetaV54(oldMeta.IGSC, 90);
    }
    if (sec.atendSlaDiasUteis != null && Number.isFinite(Number(sec.atendSlaDiasUteis))) {
      sec.feidCatalogV55.active.ITREC.params.slaDiasUteis = Math.max(1, Math.min(30, Math.round(Number(sec.atendSlaDiasUteis))));
    }
    SMM_FEID_KEYS_ORDER_V55.forEach(k => {
      sec.feidCatalogV55.active[k] = normalizarFeidItemV55(k, sec.feidCatalogV55.active[k]);
    });
  }
  return sec.feidCatalogV55;
}

function obterCatalogoFeidV55(secObj = null) {
  return garantirCatalogoFeidV55(secObj);
}

function resolverChaveFeidV55(indOrFeidKey) {
  const k = String(indOrFeidKey || '').trim().toUpperCase();
  if (k.startsWith('ITRMET')) return 'ITRMET';
  if (k === 'AVISOS') return 'IAAMT';
  if (k === 'METEORO_24H' || k === 'IAMET') return 'IAMET24';
  if (k === 'METEORO_48H' || k === 'IAMET48H') return 'IAMET48';
  if (k === 'IATEND' || k === 'ATENDIMENTO') return 'ITREC';
  return SMM_FEID_TEMPLATES_V55[k] ? k : 'IAAMT';
}

function obterFeidAtivaV55(indOrFeidKey, secObj = null) {
  const cat = garantirCatalogoFeidV55(secObj);
  const fk = resolverChaveFeidV55(indOrFeidKey);
  return normalizarFeidItemV55(fk, cat.active[fk]);
}

function obterCriteriosFeidAtivosSMM(indOrFeidKey, secObj = null) {
  const f = obterFeidAtivaV55(indOrFeidKey, secObj);
  return _cloneObjFeidV55(f.params || {});
}

function calcularIndiceFeidV55(indOrFeidKey, c, a, i, n = 0, secObj = null) {
  const p = obterCriteriosFeidAtivosSMM(indOrFeidKey, secObj);
  const cv = Number(c || 0);
  const av = Number(a || 0);
  const iv = Number(i || 0);
  const nv = Number(n || 0);
  const incluiA = p.incluirAceitavelNoIndice !== false;
  const incluiN = Boolean(p.incluirNaoObservadoNoDenominador);
  const wC = Number.isFinite(Number(p.pesoCorreto)) ? Number(p.pesoCorreto) : 1.0;
  const wA = Number.isFinite(Number(p.pesoAceitavel)) ? Number(p.pesoAceitavel) : 0.7;
  const denom = cv + av + iv + (incluiN ? nv : 0);
  const numIndice = cv + (incluiA ? av : 0);
  const pct = (nm, dn) => (dn > 0 ? Number(((nm / dn) * 100).toFixed(1)) : null);
  return {
    indicePct: pct(numIndice, denom),
    taePct: pct(cv, denom),
    incPct: pct(iv, denom),
    scorePct: pct(cv * wC + av * wA, denom),
    num: numIndice,
    denom,
    incluiAceitavel: incluiA,
    incluiNaoObs: incluiN,
    pesoCorreto: wC,
    pesoAceitavel: wA
  };
}

function montarFormulaQuantificacaoFeidV55(feidObj) {
  const f = normalizarFeidItemV55(feidObj?.key || 'IAAMT', feidObj || {});
  const p = f.params;
  if (String(f.quantificacaoTexto || '').trim()) {
    return {
      isCustom: true,
      textoCompleto: String(f.quantificacaoTexto).trim(),
      lhs: f.abreviatura,
      numerador: '',
      denominador: '',
      mult: ''
    };
  }
  if (f.key === 'IAAMT') {
    const denTxt = p.incluirNaoObservadoNoDenominador
      ? 'Total de avisos de mau tempo (incl. Não Observados)'
      : 'Total de avisos de mau tempo comparados';
    return {
      isCustom: false,
      lhs: f.abreviatura || 'IAAMT',
      numerador: p.incluirAceitavelNoIndice ? 'Avisos de mau tempo corretos e aceitáveis' : 'Avisos de mau tempo corretos',
      denominador: denTxt,
      mult: 'x 100%'
    };
  }
  if (f.key === 'IAMET24' || f.key === 'IAMET48') {
    const denTxt = p.incluirNaoObservadoNoDenominador
      ? 'Total das previsões avaliadas (incl. Não Observadas)'
      : 'Total das previsões observadas';
    return {
      isCustom: false,
      lhs: f.abreviatura || f.key,
      numerador: p.incluirAceitavelNoIndice ? 'Previsões corretas e aceitáveis' : 'Previsões corretas',
      denominador: denTxt,
      mult: 'x100'
    };
  }
  if (f.key === 'ITRMET') {
    return {
      isCustom: false,
      lhs: f.abreviatura || 'ITRMET',
      numerador: p.incluirAtrasadoNoIndice ? 'Transmissões normais e atrasadas (N + A)' : 'Transmissões dentro da janela normal (N)',
      denominador: 'Total de transmissões previstas no trimestre (N + A + X)',
      mult: 'x 100%'
    };
  }
  if (f.key === 'ITREC') {
    return {
      isCustom: false,
      lhs: f.abreviatura || 'ITREC',
      numerador: `Número de e-mails com tempo de respostas ≤ ${p.slaDiasUteis} dias úteis`,
      denominador: 'Total de e-mails respondidos',
      mult: '* 100'
    };
  }
  return {
    isCustom: false,
    lhs: f.abreviatura || 'IGSC',
    numerador: p.incluirRegularNoIndice ? 'Total de respostas “Ótimo” e “Bom”' : 'Total de respostas “Ótimo”',
    denominador: 'Total de respostas recebidas',
    mult: '* 100'
  };
}

function montarTabelaCriteriosFeidV55(feidObj) {
  const f = normalizarFeidItemV55(feidObj?.key || 'IAAMT', feidObj || {});
  const p = f.params;
  const fmtNum = n => String(Number(n)).replace('.', ',');
  if (f.key === 'IAAMT') {
    const bftC = p.ventoBftCorretoMaxDesv === 0 ? 'Mesma faixa' : `Até ${p.ventoBftCorretoMaxDesv} faixa(s) acima ou abaixo`;
    const bftA = p.ventoBftAceitavelMaxDesv <= p.ventoBftCorretoMaxDesv
      ? 'Não aplicável (desabilitado)'
      : `${p.ventoBftCorretoMaxDesv + 1}${p.ventoBftAceitavelMaxDesv > p.ventoBftCorretoMaxDesv + 1 ? ' a ' + p.ventoBftAceitavelMaxDesv : ''} faixa(s) acima ou abaixo`;
    const bftI = `${Math.max(p.ventoBftCorretoMaxDesv, p.ventoBftAceitavelMaxDesv) + 1} ou mais faixas acima ou abaixo`;
    const visC = p.visCorretoMaxDesv === 0 ? 'Mesma faixa' : `Até ${p.visCorretoMaxDesv} faixa(s) acima ou abaixo`;
    const visA = p.visAceitavelMaxDesv <= p.visCorretoMaxDesv
      ? 'Não aplicável (desabilitado)'
      : `${p.visCorretoMaxDesv + 1}${p.visAceitavelMaxDesv > p.visCorretoMaxDesv + 1 ? ' a ' + p.visAceitavelMaxDesv : ''} faixa(s) acima ou abaixo`;
    const visI = `${Math.max(p.visCorretoMaxDesv, p.visAceitavelMaxDesv) + 1} ou mais faixas acima ou abaixo`;
    return {
      headers: ['Correto', 'Aceitável', 'Incorreto'],
      rows: [
        { variavel: 'Força do vento\n(Escala Beaufort)', correto: bftC, aceitavel: bftA, incorreto: bftI },
        { variavel: 'Altura de onda\n(metros)', correto: `± ${fmtNum(p.ondaCorretoMaxM)} metro`, aceitavel: p.ondaAceitavelMaxM <= p.ondaCorretoMaxM ? 'Não aplicável' : `± ${fmtNum(p.ondaCorretoMaxM)} a ${fmtNum(p.ondaAceitavelMaxM)} metro`, incorreto: `> ± ${fmtNum(p.ondaAceitavelMaxM)} metro` },
        { variavel: 'Visibilidade', correto: visC, aceitavel: visA, incorreto: visI },
        { variavel: 'Janela / Abrangência\n(Motor SMM)', correto: `Vigência ± ${fmtNum(p.toleranciaVigenciaHoras)}h`, aceitavel: `Sobreposição METAREA V ≥ ${fmtNum(p.sobreposicaoMinPct)}%`, incorreto: `Score: C×${fmtNum(p.pesoCorreto)} + A×${fmtNum(p.pesoAceitavel)}` }
      ]
    };
  }
  if (f.key === 'IAMET24' || f.key === 'IAMET48') {
    const va = p.variaveisAtivas || {};
    const rows = [];
    if (va.Vdd !== false || va.OndD !== false) {
      const lblD = [va.Vdd !== false ? 'Direção do Vento (Vdd)' : '', va.OndD !== false ? 'Direção da Onda (OndD)' : ''].filter(Boolean).join(' e ');
      rows.push({ variavel: lblD, correto: `≤ ${p.dirCorretoMaxDeg}°`, aceitavel: `${p.dirCorretoMaxDeg + 1}° a ${p.dirAceitavelMaxDeg}°`, incorreto: `> ${p.dirAceitavelMaxDeg}°` });
    }
    if (va.Vff !== false) {
      if (p.ventoModo === 'bft') {
        rows.push({
          variavel: 'Intensidade do Vento (Vff • Beaufort)',
          correto: p.ventoBftCorretoMaxDesv === 0 ? 'Mesma faixa Bft' : `± ${p.ventoBftCorretoMaxDesv} faixa(s) Bft`,
          aceitavel: `Até ± ${p.ventoBftAceitavelMaxDesv} faixa(s) Bft`,
          incorreto: `> ± ${p.ventoBftAceitavelMaxDesv} faixa(s) Bft`
        });
      } else {
        rows.push({ variavel: 'Intensidade do Vento (Vff • nós)', correto: `≤ ${p.ventoKtCorretoMax} kt`, aceitavel: `${p.ventoKtCorretoMax + 1} a ${p.ventoKtAceitavelMax} kt`, incorreto: `> ${p.ventoKtAceitavelMax} kt` });
      }
    }
    if (va.OndH !== false) {
      rows.push({
        variavel: 'Altura de Onda (OndH • Hs)',
        correto: `≤ ± ${fmtNum(p.ondaCorretoMaxM)} m`,
        aceitavel: `± ${fmtNum(p.ondaCorretoMaxM)} a ${fmtNum(p.ondaAceitavelMaxM)} m`,
        incorreto: `> ± ${fmtNum(p.ondaAceitavelMaxM)} m`
      });
    }
    if (va.Vis) {
      rows.push({
        variavel: 'Visibilidade (Vis)',
        correto: `Boa ≥ ${p.visBoaMinM} m / Classe exata`,
        aceitavel: `Moderada ≥ ${p.visModeradaMinM} m (desvio 1 faixa)`,
        incorreto: `Divergência ≥ 2 faixas (< ${p.visModeradaMinM} m)`
      });
    }
    if (va.WW) {
      rows.push({
        variavel: 'Tempo Presente (WW)',
        correto: 'Fenômeno confirmado ou Tempo Bom',
        aceitavel: 'Previsto isolado sem registro na área',
        incorreto: 'Fenômeno significativo omitido / divergente'
      });
    }
    return { headers: ['Correto', 'Aceitável', 'Incorreto'], rows };
  }
  if (f.key === 'ITRMET') {
    return {
      headers: ['Normal (N)', 'Atrasado (A)', 'Não Enviado (X)'],
      rows: [
        { variavel: 'INMARSAT / IRIDIUM\n(07:30Z e 19:30Z)', correto: `Inserção ≤ 07:25/19:25 + ${p.toleranciaInsercaoMin} min • Trm ≤ 07:30/19:30 + ${p.toleranciaTransmissaoMin} min`, aceitavel: p.incluirAtrasadoNoIndice ? 'Fora da janela (conta no índice)' : 'Fora da janela (penaliza índice)', incorreto: 'Sem registro no dia' },
        { variavel: 'RECIM (12Z, 18Z, 00Z)', correto: `Dentro do prazo + tolerância (${p.toleranciaTransmissaoMin} min)`, aceitavel: 'Enviado fora da janela ou pela Rádio em atraso', incorreto: 'Não enviado / sem DHG' }
      ]
    };
  }
  if (f.key === 'ITREC') {
    return {
      headers: ['Dentro do Prazo (ITREC)', 'Fora do Prazo', 'Meta / Referência'],
      rows: [
        { variavel: 'Tempo de resposta (e-mails)\nContato Inicial − Entrada', correto: `≤ ${p.slaDiasUteis} dia(s) útil(eis)\n(excl. Feriados e LIC)`, aceitavel: `> ${p.slaDiasUteis} dia(s) útil(eis)`, incorreto: `Meta ≥ ${fmtNum(p.metaPct)}%` }
      ]
    };
  }
  return {
    headers: ['Contabilizado no IGSC', 'Negativo (Ruim)', 'Meta / Estrutura'],
    rows: [
      { variavel: 'Conceitos do Questionário\n(Anexo E — CH-10)', correto: p.incluirRegularNoIndice ? '"Ótimo" e "Regular"' : '"Ótimo"', aceitavel: '"Ruim"', incorreto: `Meta ≥ ${fmtNum(p.metaPct)}% • Anual (dez.)` },
      { variavel: 'Quesitos Avaliados\n(Questões 1 a 4 + 5 opcional)', correto: '1) Tempo resp. • 2) Clareza\n3) Adequação • 4) Satisfação', aceitavel: '5) Sugestões/críticas\n(texto livre opcional)', incorreto: 'Questionário em .ODT ou Link Público' }
    ]
  };
}

function resumirDiferencasFeidV55(antesObj = {}, depoisObj = {}) {
  const diffs = [];
  const rotulosCampos = {
    numeroControle: 'Nº de Controle',
    titulo: 'Título do Indicador',
    proposito: 'Propósito',
    abreviatura: 'Abreviatura',
    periodicidade: 'Periodicidade',
    dataEmissao: 'Data de Emissão',
    quantificacaoTexto: 'Fórmula Manual',
    fonteDados: 'Fonte dos Dados',
    processo: 'Processo',
    criterioDesdobramento: 'Desdobramento',
    metodologiaIntro: 'Metodologia',
    metodologiaNotas: 'Notas Metodológicas',
    caminhoServidor: 'Servidor / Arquivos',
    publicoAlvo: 'Público-alvo',
    responsavel: 'Responsável',
    observacoes: 'Observações',
    proponenteNome: 'Proponente (Nome)',
    proponentePosto: 'Proponente (Posto)',
    proponenteCargo: 'Proponente (Cargo)',
    proponenteData: 'Proponente (Data)',
    chefeNome: 'Chefe Imediato (Nome)',
    chefePosto: 'Chefe Imediato (Posto)',
    chefeCargo: 'Chefe Imediato (Cargo)',
    chefeData: 'Chefe Imediato (Data)',
    chefeAssinadoDigitalmente: 'Assinatura Digital Chefe',
    observacoesChefe: 'Observações do Chefe'
  };
  Object.entries(rotulosCampos).forEach(([k, lbl]) => {
    const v1 = typeof antesObj[k] === 'boolean' ? (antesObj[k] ? 'Sim' : 'Não') : String(antesObj[k] ?? '').trim();
    const v2 = typeof depoisObj[k] === 'boolean' ? (depoisObj[k] ? 'Sim' : 'Não') : String(depoisObj[k] ?? '').trim();
    if (v1 !== v2) diffs.push({ campo: lbl, antes: v1.slice(0, 90) || '—', depois: v2.slice(0, 90) || '—' });
  });
  const rotulosParams = {
    metaPct: 'Meta (%)',
    incluirAceitavelNoIndice: 'Incluir Aceitável (C+A) no índice',
    incluirNaoObservadoNoDenominador: 'Incluir Não Observado no denominador',
    pesoCorreto: 'Peso Correto (Score)',
    pesoAceitavel: 'Peso Aceitável (Score)',
    ventoBftCorretoMaxDesv: 'Vento Beaufort Correto (máx. faixas)',
    ventoBftAceitavelMaxDesv: 'Vento Beaufort Aceitável (máx. faixas)',
    ondaCorretoMaxM: 'Onda Correto (± m)',
    ondaAceitavelMaxM: 'Onda Aceitável (± m)',
    visCorretoMaxDesv: 'Visibilidade Correto (máx. faixas)',
    visAceitavelMaxDesv: 'Visibilidade Aceitável (máx. faixas)',
    toleranciaVigenciaHoras: 'Tolerância Vigência Avisos (± h)',
    sobreposicaoMinPct: 'Sobreposição Mín. METAREA V (%)',
    dirCorretoMaxDeg: 'Direção Correto (°)',
    dirAceitavelMaxDeg: 'Direção Aceitável (°)',
    ventoModo: 'Modo Vento Meteoro',
    ventoKtCorretoMax: 'Vento Meteoro Correto (kt)',
    ventoKtAceitavelMax: 'Vento Meteoro Aceitável (kt)',
    visBoaMinM: 'Visibilidade Boa Mín. (m)',
    visModeradaMinM: 'Visibilidade Moderada Mín. (m)',
    toleranciaInsercaoMin: 'Tolerância Inserção ITRMET (min)',
    toleranciaTransmissaoMin: 'Tolerância Transmissão ITRMET (min)',
    incluirAtrasadoNoIndice: 'Incluir Atrasado no ITRMET',
    slaDiasUteis: 'Prazo ITREC (dias úteis)',
    incluirRegularNoIndice: 'Incluir "Regular" no IGSC'
  };
  const p1 = antesObj?.params || {};
  const p2 = depoisObj?.params || {};
  Object.entries(rotulosParams).forEach(([k, lbl]) => {
    if (!(k in p1) && !(k in p2)) return;
    if (String(p1[k]) !== String(p2[k])) diffs.push({ campo: lbl, antes: String(p1[k] ?? '—'), depois: String(p2[k] ?? '—') });
  });
  if (p1.variaveisAtivas || p2.variaveisAtivas) {
    const va1 = p1.variaveisAtivas || {};
    const va2 = p2.variaveisAtivas || {};
    ['Vdd', 'Vff', 'OndD', 'OndH', 'Vis', 'WW'].forEach(vk => {
      if (Boolean(va1[vk]) !== Boolean(va2[vk])) {
        diffs.push({ campo: `Variável ${vk}`, antes: va1[vk] ? 'Ativa' : 'Omitida', depois: va2[vk] ? 'Ativa' : 'Omitida' });
      }
    });
  }
  return diffs;
}

function sincronizarCamposLegadosComFeidV55(secObj = null) {
  const sec = secObj || (typeof sectionData !== 'undefined' ? sectionData : null);
  if (!sec || typeof sec !== 'object') return null;
  const cat = garantirCatalogoFeidV55(sec);
  const a = cat.active;
  const refPrefix = a.IAAMT?.numeroControle ? `FEID ${a.IAAMT.numeroControle}` : 'FEID 12-01/2024';
  sec.sgqFeidConfig = {
    feidRef: refPrefix,
    IAAMT: a.IAAMT.params.metaPct,
    IAMET24: a.IAMET24.params.metaPct,
    IAMET48: a.IAMET48.params.metaPct,
    ITRMET: a.ITRMET.params.metaPct,
    ITREC: a.ITREC.params.metaPct,
    IGSC: a.IGSC.params.metaPct
  };
  sec.atendSlaDiasUteis = a.ITREC.params.slaDiasUteis;
  return sec.sgqFeidConfig;
}

async function salvarRascunhoFeidV55(feidKey, draftObj, secObj = null) {
  const sec = secObj || (typeof sectionData !== 'undefined' ? sectionData : null);
  const cat = garantirCatalogoFeidV55(sec);
  const fk = resolverChaveFeidV55(feidKey);
  const norm = normalizarFeidItemV55(fk, draftObj || {});
  norm.draftUpdatedAt = new Date().toISOString();
  cat.drafts[fk] = norm;
  if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem().catch(() => {});
  return norm;
}

async function descartarRascunhoFeidV55(feidKey, secObj = null) {
  const sec = secObj || (typeof sectionData !== 'undefined' ? sectionData : null);
  const cat = garantirCatalogoFeidV55(sec);
  const fk = resolverChaveFeidV55(feidKey);
  delete cat.drafts[fk];
  if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem().catch(() => {});
  return true;
}

function _repropagarInterfacePosFeidV55() {
  if (typeof renderizarGraficosSgq === 'function') renderizarGraficosSgq();
  if (typeof renderizarPainelComando === 'function') renderizarPainelComando();
  if (typeof renderizarCentralApresentacaoSgqSubMoura === 'function') renderizarCentralApresentacaoSgqSubMoura();
  if (typeof renderizarEstatisticasAtendimento === 'function') renderizarEstatisticasAtendimento();
  if (typeof renderizarSeletorArquivosCompV48 === 'function') {
    renderizarSeletorArquivosCompV48('AVISOS');
    renderizarSeletorArquivosCompV48('METEOROMARINHA');
  }
  if (typeof propagarAlteracaoSistemaSMM === 'function') propagarAlteracaoSistemaSMM('sgq');
}

async function publicarRevisaoFeidV55(feidKey, novoObj, motivo, publicadorNome = '', secObj = null) {
  const sec = secObj || (typeof sectionData !== 'undefined' ? sectionData : null);
  const cat = garantirCatalogoFeidV55(sec);
  const fk = resolverChaveFeidV55(feidKey);
  const motTrim = String(motivo || '').trim();
  if (!motTrim) throw new Error('Informe o motivo da reformulação antes de publicar a FEID.');

  const anterior = _cloneObjFeidV55(cat.active[fk]);
  const proximo = normalizarFeidItemV55(fk, novoObj || {});
  const revNext = (Number(anterior.revisionNumber) || 1) + 1;
  const nowIso = new Date().toISOString();
  const dataBr = new Date(nowIso).toLocaleDateString('pt-BR');
  const pubNome = String(publicadorNome || (typeof smmAuthSession !== 'undefined' ? (smmAuthSession?.fullName || smmAuthSession?.email) : '') || 'Encarregado(a) CH-12.2').trim();

  const diffs = resumirDiferencasFeidV55(anterior, proximo);
  const obsCur = String(proximo.observacoes || '').trim();
  const noteLine = `[Rev. ${revNext} • ${dataBr} • ${pubNome}] ${motTrim}`;
  if (!obsCur.includes(noteLine)) {
    proximo.observacoes = obsCur ? `${obsCur}\n${noteLine}` : noteLine;
  }
  proximo.revisionNumber = revNext;
  proximo.publishedAt = nowIso;
  proximo.publishedBy = pubNome;
  proximo.paramsSignature = calcularAssinaturaParamsFeidV55(proximo);

  cat.active[fk] = proximo;
  delete cat.drafts[fk];
  cat.history.unshift({
    id: `feidhist_${fk}_r${revNext}_${Date.now()}`,
    feidKey: fk,
    revisionNumber: revNext,
    numeroControle: proximo.numeroControle,
    publishedAt: nowIso,
    publishedBy: pubNome,
    motivo: motTrim,
    diffsCount: diffs.length,
    diffs: diffs.slice(0, 24),
    prevSnapshot: anterior,
    snapshot: _cloneObjFeidV55(proximo)
  });
  if (cat.history.length > 60) cat.history = cat.history.slice(0, 60);

  sincronizarCamposLegadosComFeidV55(sec);
  if (typeof registrarAuditLogSMM === 'function') {
    registrarAuditLogSMM('FEID', 'PUBLICAR_REVISAO', `${fk} (${proximo.numeroControle} Rev.${revNext})`, motTrim, {
      feidKey: fk,
      revisionNumber: revNext,
      diffsCount: diffs.length
    });
  }

  let archivedInfo = null;
  try {
    if (typeof gerarBlobZip === 'function') {
      const blobOdt = gerarBlobOdtFeidNativoV55(fk, proximo);
      const ctrlSlug = String(proximo.numeroControle || fk).replace(/[^a-zA-Z0-9_-]+/g, '-');
      const nomeOdt = `FEID_${fk}_${ctrlSlug}_Rev${revNext}_${nowIso.slice(0, 10)}.odt`;
      if (typeof arquivarPlanilhaGeradaAutomaticamenteSMM === 'function') {
        archivedInfo = await arquivarPlanilhaGeradaAutomaticamenteSMM(
          nomeOdt,
          blobOdt,
          'application/vnd.oasis.opendocument.text',
          {
            allowOdt: true,
            targetFolder: `planilhas/${nowIso.slice(0, 4)}/FEID/`,
            detectedMeta: `FEID Oficial ${fk} (${proximo.numeroControle}) • Rev.${revNext}`
          }
        );
      }
    }
  } catch (_) {}

  if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem().catch(() => {});
  _repropagarInterfacePosFeidV55();
  return { active: proximo, diffs, archivedInfo, revisionNumber: revNext };
}

async function reverterFeidParaHistoricoV55(historyId, motivo = '', publicadorNome = '', secObj = null) {
  const sec = secObj || (typeof sectionData !== 'undefined' ? sectionData : null);
  const cat = garantirCatalogoFeidV55(sec);
  const entry = cat.history.find(h => h && h.id === historyId);
  if (!entry) throw new Error('Revisão histórica não encontrada.');
  const targetSnap = entry.prevSnapshot || entry.snapshot;
  const fk = resolverChaveFeidV55(entry.feidKey);
  const motUse = String(motivo || '').trim() || `Reversão para revisão ${entry.prevSnapshot ? 'anterior à ' : ''}Rev.${entry.revisionNumber} (${entry.numeroControle})`;
  return await publicarRevisaoFeidV55(fk, _cloneObjFeidV55(targetSnap), motUse, publicadorNome, sec);
}

async function restaurarFeidPadraoOriginalV55(feidKey, motivo = '', publicadorNome = '', secObj = null) {
  const fk = resolverChaveFeidV55(feidKey);
  const tpl = _cloneObjFeidV55(SMM_FEID_TEMPLATES_V55[fk]);
  const motUse = String(motivo || '').trim() || `Restauração ao padrão oficial original da Marinha/CHM (${tpl.numeroControle})`;
  return await publicarRevisaoFeidV55(fk, tpl, motUse, publicadorNome, secObj);
}

function obterZoomSubMouraV54() {
  try {
    const n = Number(localStorage.getItem(SMM_SUBMOURA_ZOOM_KEY));
    if (Number.isFinite(n) && n >= 85 && n <= 160) return Math.round(n);
  } catch (_) {}
  return 100;
}

function aplicarZoomPreviaFichaIdV54() {
  const pct = obterZoomSubMouraV54();
  const lbl = document.getElementById('sgqIdZoomPctLblV54');
  if (lbl) lbl.textContent = `${pct}%`;
  const page = document.querySelector('#sgqIdPreviewBody .sgq-id-print-page');
  if (page) page.style.zoom = (pct / 100).toFixed(2);
}

function definirZoomSubMouraV54(pct) {
  const clamped = Math.max(85, Math.min(160, Math.round(Number(pct) || 100)));
  try { localStorage.setItem(SMM_SUBMOURA_ZOOM_KEY, String(clamped)); } catch (_) {}
  if (document.getElementById('subMouraSheetsBackdrop')?.classList.contains('open')) {
    renderizarModalPlanilhasSubMoura();
  }
  if (document.getElementById('sgqIdPreviewBackdrop')?.classList.contains('open')) {
    aplicarZoomPreviaFichaIdV54();
  }
  return clamped;
}

function ajustarZoomSubMouraV54(delta) {
  return definirZoomSubMouraV54(obterZoomSubMouraV54() + Number(delta || 0));
}

function _normPctMetaV54(v, fallback) {
  const raw = String(v ?? '').replace(',', '.').replace(/[^\d.]/g, '');
  const n = Number(raw);
  return (raw !== '' && Number.isFinite(n) && n >= 1 && n <= 100) ? Math.round(n * 10) / 10 : fallback;
}

function obterRefsFeidSMM(secObj = null) {
  const sec = secObj || ((typeof sectionData !== 'undefined' && sectionData && typeof sectionData === 'object') ? sectionData : null);
  const raw = (sec?.sgqFeidConfig && typeof sec.sgqFeidConfig === 'object') ? sec.sgqFeidConfig : {};
  const hasCat = Boolean(sec?.feidCatalogV55?.active);
  const cat = hasCat ? garantirCatalogoFeidV55(sec) : null;
  const feidRefAv = hasCat && cat.active.IAAMT?.numeroControle
    ? `FEID ${cat.active.IAAMT.numeroControle}`
    : (String(raw.feidRef || SMM_FEID_DEFAULTS_V54.feidRef).trim() || SMM_FEID_DEFAULTS_V54.feidRef);
  const igscHeadMatch = hasCat ? String(cat.active.IGSC?.cabecalhoRef || '').match(/FEID\s*n[º°]?\s*([0-9]+\-[0-9]+\/[0-9]+)/i) : null;
  const igscRefDisp = igscHeadMatch
    ? `FEID ${igscHeadMatch[1]}`
    : (hasCat ? `FEID ${cat.active.IGSC.numeroControle}` : 'FEID 10-01/2021');
  return hasCat ? {
    IAAMT: `FEID ${cat.active.IAAMT.numeroControle}`,
    IAMET24: `FEID ${cat.active.IAMET24.numeroControle}`,
    IAMET48: `FEID ${cat.active.IAMET48.numeroControle}`,
    ITRMET: `FEID ${cat.active.ITRMET.numeroControle}`,
    ITREC: `FEID ${cat.active.ITREC.numeroControle}`,
    IGSC: igscRefDisp
  } : {
    IAAMT: feidRefAv,
    IAMET24: 'FEID 12-01/2009',
    IAMET48: 'FEID 12-10/2010',
    ITRMET: 'FEID 12-02/2024',
    ITREC: 'FEID 10-02/2016',
    IGSC: 'FEID 10-01/2021'
  };
}

function obterMetasFeidSMM() {
  const sec = (typeof sectionData !== 'undefined' && sectionData && typeof sectionData === 'object') ? sectionData : null;
  const raw = (sec?.sgqFeidConfig && typeof sec.sgqFeidConfig === 'object') ? sec.sgqFeidConfig : {};
  const hasCat = Boolean(sec?.feidCatalogV55?.active);
  const cat = hasCat ? garantirCatalogoFeidV55(sec) : null;
  const getMeta = (k, fb) => hasCat ? _normPctMetaV54(cat.active[k]?.params?.metaPct, fb) : _normPctMetaV54(raw[k], fb);
  const feidRefAv = hasCat && cat.active.IAAMT?.numeroControle ? `FEID ${cat.active.IAAMT.numeroControle}` : String(raw.feidRef || SMM_FEID_DEFAULTS_V54.feidRef).trim();
  return {
    feidRef: feidRefAv || SMM_FEID_DEFAULTS_V54.feidRef,
    IAAMT: getMeta('IAAMT', SMM_FEID_DEFAULTS_V54.IAAMT),
    IAMET24: getMeta('IAMET24', SMM_FEID_DEFAULTS_V54.IAMET24),
    IAMET48: getMeta('IAMET48', SMM_FEID_DEFAULTS_V54.IAMET48),
    ITRMET: getMeta('ITRMET', SMM_FEID_DEFAULTS_V54.ITRMET),
    ITREC: getMeta('ITREC', SMM_FEID_DEFAULTS_V54.ITREC),
    IGSC: getMeta('IGSC', SMM_FEID_DEFAULTS_V54.IGSC)
  };
}

function obterIndicadorOficialComMetaSMM(indKey) {
  const base = SMM_SGQ_INDICADORES_OFICIAIS.find(x => x.key === indKey) || SMM_SGQ_INDICADORES_OFICIAIS[0];
  const cfg = obterMetasFeidSMM();
  const refs = obterRefsFeidSMM();
  const fk = resolverChaveFeidV55(base.key);
  let metaPct = base.metaPct;
  if (base.key === 'IAAMT') metaPct = cfg.IAAMT;
  else if (base.key === 'IAMET24') metaPct = cfg.IAMET24;
  else if (base.key === 'IAMET48') metaPct = cfg.IAMET48;
  else if (base.key.startsWith('ITRMET_')) metaPct = cfg.ITRMET;
  else if (base.key === 'ITREC') metaPct = cfg.ITREC;
  else if (base.key === 'IGSC') metaPct = cfg.IGSC;
  const metaTxt = Number.isInteger(metaPct) ? String(metaPct) : String(metaPct).replace('.', ',');
  return {
    ...base,
    metaPct,
    metaLabel: `≥ ${metaTxt}%`,
    feidRef: refs[fk] || cfg.feidRef
  };
}

async function salvarMetasFeidSMM(patch = {}) {
  if (typeof sectionData === 'undefined' || !sectionData) return obterMetasFeidSMM();
  const cat = garantirCatalogoFeidV55(sectionData);
  const cur = obterMetasFeidSMM();
  const next = {
    feidRef: String(patch.feidRef !== undefined ? patch.feidRef : cur.feidRef).trim() || SMM_FEID_DEFAULTS_V54.feidRef,
    IAAMT: _normPctMetaV54(patch.IAAMT !== undefined ? patch.IAAMT : cur.IAAMT, cur.IAAMT),
    IAMET24: _normPctMetaV54(patch.IAMET24 !== undefined ? patch.IAMET24 : cur.IAMET24, cur.IAMET24),
    IAMET48: _normPctMetaV54(patch.IAMET48 !== undefined ? patch.IAMET48 : cur.IAMET48, cur.IAMET48),
    ITRMET: _normPctMetaV54(patch.ITRMET !== undefined ? patch.ITRMET : cur.ITRMET, cur.ITRMET),
    ITREC: _normPctMetaV54(patch.ITREC !== undefined ? patch.ITREC : cur.ITREC, cur.ITREC),
    IGSC: _normPctMetaV54(patch.IGSC !== undefined ? patch.IGSC : cur.IGSC, cur.IGSC)
  };
  if (patch.feidRef !== undefined) {
    cat.active.IAAMT.numeroControle = next.feidRef.replace(/^FEID\s+/i, '').trim() || '12-01/2024';
  }
  cat.active.IAAMT.params.metaPct = next.IAAMT;
  cat.active.IAMET24.params.metaPct = next.IAMET24;
  cat.active.IAMET48.params.metaPct = next.IAMET48;
  cat.active.ITRMET.params.metaPct = next.ITRMET;
  cat.active.ITREC.params.metaPct = next.ITREC;
  cat.active.IGSC.params.metaPct = next.IGSC;
  SMM_FEID_KEYS_ORDER_V55.forEach(k => { cat.active[k] = normalizarFeidItemV55(k, cat.active[k]); });
  sectionData.sgqFeidConfig = next;
  if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem().catch(() => {});
  _repropagarInterfacePosFeidV55();
  return obterMetasFeidSMM();
}

// -----------------------------------------------------------------------------
// 1. INTEGRAÇÃO DIÁRIA DA ABA TRANSMISSÕES (LOTES DE AVISOS & HISTÓRICO)
// -----------------------------------------------------------------------------
function normalizarLoteAvisoTxObj(lote = {}) {
  return {
    id: lote.id || ('avtx_' + Date.now() + '_' + Math.floor(Math.random() * 999)),
    nr: String(lote.nr || '').trim(),
    snHora: String(lote.snHora || '').trim(),
    snTrm: String(lote.snTrm || '').trim(),
    snId: String(lote.snId || '').trim(),
    snEgc: String(lote.snEgc || '').trim(),
    irHora: String(lote.irHora || '').trim(),
    irTrm: String(lote.irTrm || '').trim(),
    irId: String(lote.irId || '').trim(),
    irKb: String(lote.irKb || '').trim()
  };
}

function sincronizarTextoAvisosComLotesTx() {
  if (!state?.txMeta) return;
  const list = Array.isArray(state.txMeta.avisosTxList) ? state.txMeta.avisosTxList : [];
  const nums = list.map(l => String(l.nr || '').trim()).filter(v => v && !/^NIL\.?$/i.test(v));
  if (nums.length) {
    const joined = nums.join(', ');
    state.txMeta.avisos = joined;
    state.avisosEmitidos = joined;
    if (typeof document !== 'undefined') {
      const elChk = document.getElementById('avisosEmitidosInput');
      if (elChk && document.activeElement !== elChk) elChk.value = joined;
      const elTx = document.getElementById('txMetaAvisos');
      if (elTx && document.activeElement !== elTx) elTx.value = joined;
      if (document.getElementById('viewPassagem')?.classList.contains('active') && typeof regenerarFolhaPassagemA4 === 'function') {
        regenerarFolhaPassagemA4(false);
      }
    }
  }
}

function notificarAtualizacaoLotesAvisosSMM(opts = {}) {
  if (typeof salvarEstado === 'function') salvarEstado();
  registrarDiaAtualNoLivroSubMoura();
  if (typeof document === 'undefined') return;
  if (document.getElementById('viewPassagem')?.classList.contains('active') && typeof regenerarFolhaPassagemA4 === 'function') {
    regenerarFolhaPassagemA4(false);
  }
  if (typeof renderizarTransmissoes === 'function' && document.getElementById('viewTransmissoes')?.classList.contains('active')) {
    const kpi = document.getElementById('txKpiPill');
    if (kpi) atualizarIndicadoresAtrasoTx?.();
  }
  if (!opts.keepFocus) {
    if (document.getElementById('subMouraSheetsBackdrop')?.classList.contains('open')) {
      renderizarModalPlanilhasSubMoura();
    }
    renderizarLotesAvisosTransmissoes({ force: Boolean(opts.forceRender) });
  }
}

function adicionarLoteAvisoTxSubMoura() {
  if (!state?.txMeta) state.txMeta = {};
  if (!Array.isArray(state.txMeta.avisosTxList)) state.txMeta.avisosTxList = [];
  const z = typeof formatTimeZulu === 'function' ? formatTimeZulu(new Date()).replace('Z', '') : '';
  const domVal = typeof document !== 'undefined' ? (document.getElementById('avisosEmitidosInput')?.value || '') : '';
  const txtAvisos = String(state.avisosEmitidos || domVal || state.txMeta.avisos || '').trim();
  const nrSug = (!txtAvisos || /^NIL\.?$/i.test(txtAvisos)) ? '' : (state.txMeta.avisosTxList.length === 0 ? txtAvisos : '');
  state.txMeta.avisosTxList.push(normalizarLoteAvisoTxObj({
    nr: nrSug,
    snHora: z,
    snTrm: z,
    irHora: z,
    irTrm: z
  }));
  sincronizarTextoAvisosComLotesTx();
  notificarAtualizacaoLotesAvisosSMM({ forceRender: true });
}

function marcarAvisosNilDiaTxSubMoura() {
  if (!state?.txMeta) state.txMeta = {};
  state.txMeta.avisosTxList = [];
  state.txMeta.avisos = 'NIL.';
  state.avisosEmitidos = '';
  if (typeof document !== 'undefined') {
    const elChk = document.getElementById('avisosEmitidosInput');
    if (elChk) elChk.value = '';
    const elTx = document.getElementById('txMetaAvisos');
    if (elTx) elTx.value = 'NIL.';
  }
  notificarAtualizacaoLotesAvisosSMM({ forceRender: true });
  if (typeof mostrarToast === 'function') mostrarToast('⚠️ Avisos do dia marcados como NIL. (Planilhas, Transmissões e Passagem atualizados)');
}

function atualizarLoteAvisoTxSubMoura(idx, field, val) {
  const list = state?.txMeta?.avisosTxList;
  if (!Array.isArray(list) || !list[idx]) return;
  list[idx][field] = String(val || '');
  if (field === 'nr') sincronizarTextoAvisosComLotesTx();
  notificarAtualizacaoLotesAvisosSMM({ keepFocus: true });
}

function removerLoteAvisoTxSubMoura(idx) {
  const list = state?.txMeta?.avisosTxList;
  if (!Array.isArray(list)) return;
  list.splice(idx, 1);
  if (!list.length) {
    state.txMeta.avisos = 'NIL.';
    state.avisosEmitidos = '';
    if (typeof document !== 'undefined') {
      const elChk = document.getElementById('avisosEmitidosInput');
      if (elChk) elChk.value = '';
      const elTx = document.getElementById('txMetaAvisos');
      if (elTx) elTx.value = 'NIL.';
    }
  } else {
    sincronizarTextoAvisosComLotesTx();
  }
  notificarAtualizacaoLotesAvisosSMM({ forceRender: true });
}

function renderizarLotesAvisosTransmissoes(opts = {}) {
  if (typeof document === 'undefined') return;
  const list = Array.isArray(state?.txMeta?.avisosTxList) ? state.txMeta.avisosTxList : [];
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  const activeEl = document.activeElement;
  const isEditingField = Boolean(activeEl && ['INPUT', 'TEXTAREA', 'SELECT'].includes(String(activeEl.tagName || '').toUpperCase()));
  ['chkAvisosSubMouraList', 'txAvisosSubMouraList'].forEach(hostId => {
    const wrap = document.getElementById(hostId);
    if (!wrap) return;
    if (!opts.force && isEditingField && wrap.contains(activeEl)) return;
    if (!list.length) {
      wrap.innerHTML = '';
      wrap.style.display = 'none';
      return;
    }
    wrap.style.display = 'flex';
    wrap.innerHTML = list.map((l, idx) => `
      <div class="tx-av-lote-card">
        <div class="tx-av-lote-row">
          <strong style="font-size:0.68rem;color:#bef264;">Lote #${idx + 1}</strong>
          <input class="sf-in" style="width:128px;" type="text" value="${esc(l.nr)}" placeholder="Nº Avisos (865)" oninput="atualizarLoteAvisoTxSubMoura(${idx},'nr',this.value)" onchange="notificarAtualizacaoLotesAvisosSMM()" />
          <span style="font-size:0.62rem;color:var(--text-muted);" title="Atualiza automaticamente Planilhas do Sub, Transmissões e Passagem">↻ Sincronizado</span>
          <button type="button" class="btn btn-xs btn-ghost" style="margin-left:auto;padding:1px 6px;" onclick="removerLoteAvisoTxSubMoura(${idx})" title="Remover lote">✕</button>
        </div>
        <div class="tx-av-lote-row">
          <span style="font-size:0.64rem;font-weight:800;color:var(--accent);min-width:24px;">SN</span>
          <input class="sf-in" style="width:58px;text-align:center;" type="text" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(l.snHora)}" placeholder="INS Z" oninput="atualizarLoteAvisoTxSubMoura(${idx},'snHora',this.value)" onchange="notificarAtualizacaoLotesAvisosSMM()" />
          <input class="sf-in" style="width:58px;text-align:center;" type="text" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(l.snTrm)}" placeholder="TRM Z" oninput="atualizarLoteAvisoTxSubMoura(${idx},'snTrm',this.value)" onchange="notificarAtualizacaoLotesAvisosSMM()" />
          <input class="sf-in" style="flex:1 1 80px;" type="text" value="${esc(l.snId)}" placeholder="Ref SN" oninput="atualizarLoteAvisoTxSubMoura(${idx},'snId',this.value)" onchange="notificarAtualizacaoLotesAvisosSMM()" />
          <input class="sf-in" style="width:62px;text-align:center;" type="text" value="${esc(l.snEgc)}" placeholder="EGC" oninput="atualizarLoteAvisoTxSubMoura(${idx},'snEgc',this.value)" onchange="notificarAtualizacaoLotesAvisosSMM()" />
        </div>
        <div class="tx-av-lote-row">
          <span style="font-size:0.64rem;font-weight:800;color:#c084fc;min-width:24px;">IR</span>
          <input class="sf-in" style="width:58px;text-align:center;" type="text" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(l.irHora)}" placeholder="INS Z" oninput="atualizarLoteAvisoTxSubMoura(${idx},'irHora',this.value)" onchange="notificarAtualizacaoLotesAvisosSMM()" />
          <input class="sf-in" style="width:58px;text-align:center;" type="text" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(l.irTrm)}" placeholder="TRM Z" oninput="atualizarLoteAvisoTxSubMoura(${idx},'irTrm',this.value)" onchange="notificarAtualizacaoLotesAvisosSMM()" />
          <input class="sf-in" style="flex:1 1 80px;" type="text" value="${esc(l.irId)}" placeholder="Ref Iridium" oninput="atualizarLoteAvisoTxSubMoura(${idx},'irId',this.value)" onchange="notificarAtualizacaoLotesAvisosSMM()" />
          <input class="sf-in" style="width:62px;text-align:right;" type="text" value="${esc(l.irKb)}" placeholder="KB" oninput="atualizarLoteAvisoTxSubMoura(${idx},'irKb',this.value)" onchange="notificarAtualizacaoLotesAvisosSMM()" />
        </div>
      </div>`).join('');
  });
}

function registrarDiaAtualNoLivroSubMoura() {
  if (typeof state === 'undefined' || !state) return;
  const dt = String(state.txDate || state.serviceDate || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
  if (smmSyncLivroTimerId) clearTimeout(smmSyncLivroTimerId);
  smmSyncLivroTimerId = setTimeout(() => {
    smmSyncLivroTimerId = null;
    try {
      const map = typeof carregarMapaHistorico === 'function' ? carregarMapaHistorico() : {};
      const prev = map[dt] && typeof map[dt] === 'object' ? map[dt] : {};
      map[dt] = {
        ...prev,
        savedAt: new Date().toISOString(),
        serviceDate: prev.serviceDate || dt,
        txDate: dt,
        avisosEmitidos: state.avisosEmitidos || '',
        txMeta: JSON.parse(JSON.stringify(state.txMeta || {}))
      };
      if (typeof salvarMapaHistoricoLocalSMM === 'function') {
        salvarMapaHistoricoLocalSMM(map);
      } else if (typeof HISTORY_KEY !== 'undefined' && typeof localStorage !== 'undefined') {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(map));
      }
      _subMouraBookCache.sig = '';
      if (typeof agendarPushCloudSync === 'function') agendarPushCloudSync();
    } catch (e) {}
  }, 420);
}

// -----------------------------------------------------------------------------
// 2. CONSOLIDAÇÃO DO LIVRO DIÁRIO + REGRA OFICIAL DE ITRMET
// -----------------------------------------------------------------------------
function converterTxMetaParaRegistroDiaSMM(txMeta, avisosStr = '') {
  const m = (txMeta && typeof txMeta === 'object') ? txMeta : {};
  let s07 = m.safety0730Data;
  let s19 = m.safety1930Data;
  if ((!s07 || (!s07.snHora && !s07.irHora && !s07.snId && !s07.irId)) && m.safety0730 && typeof parseLegadoSafetyTexto === 'function') {
    s07 = { snTrm: '', snEgc: '', irTrm: '', ...parseLegadoSafetyTexto(m.safety0730) };
  }
  if ((!s19 || (!s19.snHora && !s19.irHora && !s19.snId && !s19.irId)) && m.safety1930 && typeof parseLegadoSafetyTexto === 'function') {
    s19 = { snTrm: '', snEgc: '', irTrm: '', ...parseLegadoSafetyTexto(m.safety1930) };
  }
  s07 = s07 || {};
  s19 = s19 || {};

  const out = {};
  const arrSn07 = [s07.snHora || '', s07.snTrm || (s07.snHora || s07.snId ? '07:30' : ''), s07.snId || '', s07.snEgc || ''];
  const arrSn19 = [s19.snHora || '', s19.snTrm || (s19.snHora || s19.snId ? '19:30' : ''), s19.snId || '', s19.snEgc || ''];
  const arrIr07 = [s07.irHora || '', s07.irTrm || (s07.irHora || s07.irId ? '07:30' : ''), s07.irId || '', s07.irKb || ''];
  const arrIr19 = [s19.irHora || '', s19.irTrm || (s19.irHora || s19.irId ? '19:30' : ''), s19.irId || '', s19.irKb || ''];
  if (arrSn07.some(Boolean)) out.sn07 = arrSn07;
  if (arrSn19.some(Boolean)) out.sn19 = arrSn19;
  if (arrIr07.some(Boolean)) out.ir07 = arrIr07;
  if (arrIr19.some(Boolean)) out.ir19 = arrIr19;
  if (m.met12 || m.met18 || m.met00) {
    out.recim = {
      m12: String(m.met12 || '').trim(),
      m18: String(m.met18 || '').trim(),
      m00: String(m.met00 || '').trim()
    };
  }
  const avList = Array.isArray(m.avisosTxList) ? m.avisosTxList : [];
  if (avList.length) {
    out.av = avList.map(l => ({
      nr: String(l.nr || '').trim(),
      sn: [l.snHora || '', l.snTrm || '', l.snId || '', l.snEgc || ''],
      ir: [l.irHora || '', l.irTrm || '', l.irId || '', l.irKb || '']
    }));
  } else {
    const rawAv = String(m.avisos || avisosStr || '').trim();
    if (rawAv && !/^NIL\.?$/i.test(rawAv)) {
      out.av = [{ nr: rawAv }];
    } else if (/^NIL\.?$/i.test(rawAv)) {
      out.nil = 1;
    }
  }
  const dr = (m.delayReasons && typeof m.delayReasons === 'object') ? m.delayReasons : {};
  const reasons = {};
  if (dr.sn0730?.motivo) reasons.sn07 = String(dr.sn0730.motivo).trim();
  if (dr.sn1930?.motivo) reasons.sn19 = String(dr.sn1930.motivo).trim();
  if (dr.ir0730?.motivo) reasons.ir07 = String(dr.ir0730.motivo).trim();
  if (dr.ir1930?.motivo) reasons.ir19 = String(dr.ir1930.motivo).trim();
  const joinRecimReason = (kSmm, kRad) => {
    const parts = [];
    if (dr[kSmm]?.motivo) parts.push(`[SMM] ${String(dr[kSmm].motivo).trim()}`);
    if (dr[kRad]?.motivo) parts.push(`[Rádio] ${String(dr[kRad].motivo).trim()}`);
    return parts.join(' | ');
  };
  const r12 = joinRecimReason('met12', 'met12_radio');
  const r18 = joinRecimReason('met18', 'met18_radio');
  const r00 = joinRecimReason('met00', 'met00_radio');
  if (r12) reasons.recim12 = r12;
  if (r18) reasons.recim18 = r18;
  if (r00) reasons.recim00 = r00;
  if (Object.keys(reasons).length) out.reasons = reasons;
  return out;
}

function mesclarRegistroDiaSMM(base, patch) {
  const b = (base && typeof base === 'object') ? base : {};
  const p = (patch && typeof patch === 'object') ? patch : {};
  const res = { ...b };
  ['sn07', 'sn19', 'ir07', 'ir19'].forEach(k => {
    if (Array.isArray(p[k]) && p[k].some(Boolean)) {
      const prev = Array.isArray(b[k]) ? b[k] : ['', '', '', ''];
      res[k] = [0, 1, 2, 3].map(idx => (p[k][idx] ? p[k][idx] : (prev[idx] || '')));
    }
  });
  if (p.recim && (p.recim.m12 || p.recim.m18 || p.recim.m00)) {
    res.recim = {
      m12: p.recim.m12 || b.recim?.m12 || '',
      m18: p.recim.m18 || b.recim?.m18 || '',
      m00: p.recim.m00 || b.recim?.m00 || ''
    };
  }
  if (Array.isArray(p.av) && p.av.length) {
    res.av = p.av;
    delete res.nil;
  } else if (p.nil && !res.av) {
    res.nil = 1;
  }
  if (p.reasons && typeof p.reasons === 'object') {
    res.reasons = { ...(b.reasons || {}), ...p.reasons };
  }
  return res;
}

function obterLivroTransmissoesConsolidadoSMM(filtroAno = null) {
  const histVer = typeof _smmHistoryCacheVer === 'number'
    ? _smmHistoryCacheVer
    : ((typeof localStorage !== 'undefined' && typeof HISTORY_KEY !== 'undefined') ? (localStorage.getItem(HISTORY_KEY) || '').length : 0);
  const seedCount = (typeof SMM_SUBMOURA_TX_SEED === 'object' && SMM_SUBMOURA_TX_SEED) ? Object.keys(SMM_SUBMOURA_TX_SEED).length : 0;
  const secBook = (typeof sectionData === 'object' && sectionData?.txHistoryBook && typeof sectionData.txHistoryBook === 'object') ? sectionData.txHistoryBook : {};
  const secBookSig = `${Object.keys(secBook).length}|${sectionData?.txHistoryBookUpdatedAt || ''}`;
  const sig = `${seedCount}|${histVer}|${secBookSig}|${state?.txDate || ''}|${state?.avisosEmitidos || ''}|${JSON.stringify(state?.txMeta || {})}`;

  let fullBook = (_subMouraBookCache && _subMouraBookCache.sig === sig && _subMouraBookCache.data) ? _subMouraBookCache.data : null;
  if (!fullBook) {
    fullBook = {};

    // 1) Base histórica oficial 2025/2026 (pasta de svç sub moura)
    if (typeof SMM_SUBMOURA_TX_SEED === 'object' && SMM_SUBMOURA_TX_SEED) {
      Object.keys(SMM_SUBMOURA_TX_SEED).forEach(dt => {
        fullBook[dt] = { ...SMM_SUBMOURA_TX_SEED[dt] };
      });
    }

    // 1B) Planilhas importadas / sincronizadas na nuvem da Seção (sectionData.txHistoryBook)
    Object.keys(secBook).forEach(dt => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
      const imp = secBook[dt];
      if (!imp || typeof imp !== 'object') return;
      const ovCh = imp._overwriteChannels || {};
      const cur = fullBook[dt] ? { ...fullBook[dt] } : {};
      if (ovCh.INMARSAT) {
        if (Array.isArray(imp.sn07)) cur.sn07 = [...imp.sn07]; else delete cur.sn07;
        if (Array.isArray(imp.sn19)) cur.sn19 = [...imp.sn19]; else delete cur.sn19;
      }
      if (ovCh.IRIDIUM) {
        if (Array.isArray(imp.ir07)) cur.ir07 = [...imp.ir07]; else delete cur.ir07;
        if (Array.isArray(imp.ir19)) cur.ir19 = [...imp.ir19]; else delete cur.ir19;
      }
      fullBook[dt] = mesclarRegistroDiaSMM(cur, imp);
      if (ovCh.INMARSAT || ovCh.IRIDIUM) {
        if (Array.isArray(imp.av) && imp.av.length) fullBook[dt].av = imp.av;
        else if (imp.nil) { delete fullBook[dt].av; fullBook[dt].nil = 1; }
      }
    });

    // 2) Histórico diário consolidado (localStorage + Supabase permanent room)
    const histMap = typeof carregarMapaHistorico === 'function' ? carregarMapaHistorico() : {};
    Object.keys(histMap).forEach(dt => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
      const snap = histMap[dt];
      if (!snap || typeof snap !== 'object') return;
      const conv = converterTxMetaParaRegistroDiaSMM(snap.txMeta, snap.avisosEmitidos);
      if (Object.keys(conv).length) {
        fullBook[dt] = mesclarRegistroDiaSMM(fullBook[dt], conv);
      }
    });

    // 3) Dia ativo atual em state.txMeta
    if (typeof state !== 'undefined' && state?.txMeta) {
      const dtCur = String(state.txDate || state.serviceDate || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(dtCur)) {
        const convCur = converterTxMetaParaRegistroDiaSMM(state.txMeta, state.avisosEmitidos);
        if (Object.keys(convCur).length) {
          fullBook[dtCur] = mesclarRegistroDiaSMM(fullBook[dtCur], convCur);
        }
      }
    }

    // 4) Correções manuais explícitas feitas no modal da Planilha do Sub
    const overrides = (histMap.__subMouraOverrides && typeof histMap.__subMouraOverrides === 'object')
      ? histMap.__subMouraOverrides : {};
    Object.keys(overrides).forEach(dt => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
      const ov = overrides[dt];
      if (!ov || typeof ov !== 'object') return;
      fullBook[dt] = JSON.parse(JSON.stringify(ov));
    });

    _subMouraBookCache = { sig, data: fullBook };
  }

  if (!filtroAno) return fullBook;
  const targetPrefix = `${filtroAno}-`;
  const sub = {};
  Object.keys(fullBook).forEach(dt => {
    if (dt.startsWith(targetPrefix)) sub[dt] = fullBook[dt];
  });
  return sub;
}

function extrairMinutosHoraZSMM(rawTxt) {
  const s = String(rawTxt || '').trim();
  if (!s) return null;
  // Evita capturar parte de DDHHMMZ dentro de parênteses; prioriza padrão HH:MM
  const m = s.match(/(\d{1,2})\s*[:hH]\s*(\d{2})/);
  if (!m) return null;
  const hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (!Number.isFinite(hh) || !Number.isFinite(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

function classificarTransmissaoBoletimSMM(tipo, slot, reg) {
  const itrCfg = typeof obterCriteriosFeidAtivosSMM === 'function' ? obterCriteriosFeidAtivosSMM('ITRMET') : {};
  const tolIns = Math.max(0, Number(itrCfg.toleranciaInsercaoMin) || 0);
  const tolTrm = Math.max(0, Number(itrCfg.toleranciaTransmissaoMin) || 0);
  if (tipo === 'inmarsat' || tipo === 'iridium') {
    const arr = Array.isArray(reg) ? reg : [];
    const ins = String(arr[0] || '').trim();
    const trm = String(arr[1] || '').trim();
    const ref = String(arr[2] || '').trim();
    if (!ins && !ref) return 'X'; // Não enviado

    let mIns = extrairMinutosHoraZSMM(ins);
    const mTrm = extrairMinutosHoraZSMM(trm);

    if (slot === '0730') {
      // Inserção na noite anterior (>= 18:00Z) para o boletim de 07:30Z é adiantamento = NORMAL
      if (mIns !== null && mIns >= 18 * 60) mIns -= 1440;
      const insAtrasou = mIns !== null && mIns > (7 * 60 + 25 + tolIns);
      const trmAtrasou = mTrm !== null && mTrm > (7 * 60 + 30 + tolTrm);
      return (insAtrasou || trmAtrasou) ? 'A' : 'N';
    }
    const insAtrasou = mIns !== null && mIns > (19 * 60 + 25 + tolIns);
    const trmAtrasou = mTrm !== null && mTrm > (19 * 60 + 30 + tolTrm);
    return (insAtrasou || trmAtrasou) ? 'A' : 'N';
  }

  if (tipo === 'recim') {
    const raw = String(reg || '').trim();
    if (!raw) return 'X';
    // Remove prefixo inicial "12 –", "18 –", "00 –" antes de ler os horários SMM e Rádio (DHG)
    const cleaned = raw.replace(/^(?:12|18|00)\s*[-–]\s*/i, '');
    const minsList = [];
    const rxHm = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g;
    let mmMatch;
    while ((mmMatch = rxHm.exec(cleaned)) !== null) {
      minsList.push(parseInt(mmMatch[1], 10) * 60 + parseInt(mmMatch[2], 10));
    }
    const rxDhg = /(?:^|[^0-9])(?:[OIPR])?\d{2}([01]\d|2[0-3])([0-5]\d)Z\b/gi;
    let dhgMatch;
    while ((dhgMatch = rxDhg.exec(cleaned)) !== null) {
      minsList.push(parseInt(dhgMatch[1], 10) * 60 + parseInt(dhgMatch[2], 10));
    }
    if (!minsList.length) {
      const mFallback = extrairMinutosHoraZSMM(raw);
      if (mFallback === null) return 'X';
      minsList.push(mFallback);
    }
    if (slot === '12') return minsList.some(m => m > (17 * 60 + 30 + tolTrm)) ? 'A' : 'N';
    if (slot === '18') return minsList.some(m => m > (23 * 60 + 30 + tolTrm)) ? 'A' : 'N';
    // PORT 00 (limite 05:30Z; envio entre 18:00Z e 23:59Z da noite anterior = no prazo)
    return minsList.some(mRaw => {
      const m = mRaw >= 18 * 60 ? mRaw - 1440 : mRaw;
      return m > (5 * 60 + 30 + tolTrm);
    }) ? 'A' : 'N';
  }

  return 'X';
}

function listarDatasTrimestreSgqSMM(cicloAno, triNum, cutoffIso = null) {
  const y = Number(cicloAno);
  const t = Number(triNum);
  const meses = t === 1
    ? [[y - 1, 12], [y, 1], [y, 2]]
    : t === 2
      ? [[y, 3], [y, 4], [y, 5]]
      : t === 3
        ? [[y, 6], [y, 7], [y, 8]]
        : [[y, 9], [y, 10], [y, 11]];
  const dates = [];
  meses.forEach(([yy, mm]) => {
    const lastDay = new Date(yy, mm, 0).getDate();
    for (let d = 1; d <= lastDay; d++) {
      const iso = `${String(yy).padStart(4, '0')}-${String(mm).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (!cutoffIso || iso <= cutoffIso) dates.push(iso);
    }
  });
  return dates;
}

function calcularItrmetTrimestreSMM(canal, cicloAno, triNum, cutoffIso = null) {
  const hojeIso = cutoffIso || (typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10));
  const dates = listarDatasTrimestreSgqSMM(cicloAno, triNum, hojeIso);
  if (!dates.length) {
    return { normalPct: null, atrasadoPct: null, naoEnviadoPct: null, counts: { n: 0, a: 0, x: 0, total: 0 }, source: 'SEM_DADOS' };
  }
  const livro = obterLivroTransmissoesConsolidadoSMM(null);
  let n = 0, a = 0, x = 0;
  let hasAnyNonEmpty = false;

  dates.forEach(iso => {
    const rec = livro[iso] || {};
    if (canal === 'INMARSAT') {
      const c07 = classificarTransmissaoBoletimSMM('inmarsat', '0730', rec.sn07);
      const c19 = classificarTransmissaoBoletimSMM('inmarsat', '1930', rec.sn19);
      if (c07 !== 'X' || c19 !== 'X') hasAnyNonEmpty = true;
      [c07, c19].forEach(c => { if (c === 'N') n++; else if (c === 'A') a++; else x++; });
    } else if (canal === 'IRIDIUM') {
      const c07 = classificarTransmissaoBoletimSMM('iridium', '0730', rec.ir07);
      const c19 = classificarTransmissaoBoletimSMM('iridium', '1930', rec.ir19);
      if (c07 !== 'X' || c19 !== 'X') hasAnyNonEmpty = true;
      [c07, c19].forEach(c => { if (c === 'N') n++; else if (c === 'A') a++; else x++; });
    } else if (canal === 'RECIM') {
      const r = rec.recim || {};
      const c12 = classificarTransmissaoBoletimSMM('recim', '12', r.m12);
      const c18 = classificarTransmissaoBoletimSMM('recim', '18', r.m18);
      const c00 = classificarTransmissaoBoletimSMM('recim', '00', r.m00);
      if (c12 !== 'X' || c18 !== 'X' || c00 !== 'X') hasAnyNonEmpty = true;
      [c12, c18, c00].forEach(c => { if (c === 'N') n++; else if (c === 'A') a++; else x++; });
    }
  });

  if (!hasAnyNonEmpty) {
    return { normalPct: null, atrasadoPct: null, naoEnviadoPct: null, counts: { n: 0, a: 0, x: 0, total: 0 }, source: 'SEM_DADOS' };
  }
  const total = n + a + x;
  const r1 = v => Number(((v * 100) / total).toFixed(1));
  const itrCfg = typeof obterCriteriosFeidAtivosSMM === 'function' ? obterCriteriosFeidAtivosSMM('ITRMET') : {};
  const incluirA = Boolean(itrCfg.incluirAtrasadoNoIndice);
  return {
    normalPct: r1(incluirA ? (n + a) : n),
    atrasadoPct: r1(a),
    naoEnviadoPct: r1(x),
    counts: { n, a, x, total },
    incluirAtrasadoNoIndice: incluirA,
    source: 'AUTOMATICO_LIVRO'
  };
}

// -----------------------------------------------------------------------------
// 3. EXPORTADORES NATIVOS .ODS E .XLSX DAS 2 PLANILHAS DO SUB MOURA
// -----------------------------------------------------------------------------
function escapeXmlOdfSMM(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function montarLinhasAbaMesSubMouraSMM(canal, ano, mes, livro) {
  const isIr = canal === 'IRIDIUM';
  const hdr = isIr
    ? ['DIA', 'HORA INS SISTEMA (FUSO ZULU)', 'HORA TRM IRIDIUM  (FUSO ZULU)', 'NR AVISOS TR', 'REFERENCE NUMBER (#)', 'TAMANHO (Kb)']
    : ['DIA', 'HORA INS SISTEMA (FUSO ZULU)', 'HORA TRM INMARSAT  (FUSO ZULU)', 'NR AVISOS TR', 'REFERENCE NUMBER', 'EGC ID'];
  const rows = [{ cells: hdr, isHeader: true }];
  const lastDay = new Date(ano, mes, 0).getDate();
  const yy2 = String(ano).slice(-2);
  const mm2 = String(mes).padStart(2, '0');
  const todayIso = typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10);

  for (let d = 1; d <= lastDay; d++) {
    const dd2 = String(d).padStart(2, '0');
    const iso = `${ano}-${mm2}-${dd2}`;
    const rec = livro[iso] || {};
    const slot07 = (isIr ? rec.ir07 : rec.sn07) || ['', '', '', ''];
    const slot19 = (isIr ? rec.ir19 : rec.sn19) || ['', '', '', ''];

    // Linha 1: 7:25
    const trm07Default = (slot07[0] || slot07[2] || iso <= todayIso) ? (slot07[1] || '07:30') : '';
    rows.push({
      iso,
      slotKind: '0730',
      cells: [`${d}/${mes}/${yy2} 7:25`, slot07[0] || '', trm07Default, '', slot07[2] || '', slot07[3] || ''],
      status: iso <= todayIso ? classificarTransmissaoBoletimSMM(isIr ? 'iridium' : 'inmarsat', '0730', slot07) : '',
      reason: String(rec?.reasons?.[isIr ? 'ir07' : 'sn07'] || '').trim()
    });

    // Linha 2: AVISOS (fundo verde-limão #9ACD32)
    const avList = Array.isArray(rec.av) ? rec.av : [];
    const avCells = [`${dd2}/${mm2}/${ano}  AVISOS`];
    if (avList.length > 0) {
      avList.forEach(av => {
        const sub = (isIr ? av.ir : av.sn) || ['', '', '', ''];
        const nrVal = av.nr || (iso <= todayIso && !sub.some(Boolean) ? 'NIL' : '');
        avCells.push(sub[0] || '', sub[1] || '', nrVal, sub[2] || '', sub[3] || '');
      });
    } else {
      avCells.push('', '', iso <= todayIso ? 'NIL' : '', '', '');
    }
    rows.push({ iso, slotKind: 'av', isAvisoRow: true, cells: avCells });

    // Linha 3: 19:25
    const trm19Default = (slot19[0] || slot19[2] || iso <= todayIso) ? (slot19[1] || '19:30') : '';
    rows.push({
      iso,
      slotKind: '1930',
      cells: [`${d}/${mes}/${yy2} 19:25`, slot19[0] || '', trm19Default, '', slot19[2] || '', slot19[3] || ''],
      status: iso <= todayIso ? classificarTransmissaoBoletimSMM(isIr ? 'iridium' : 'inmarsat', '1930', slot19) : '',
      reason: String(rec?.reasons?.[isIr ? 'ir19' : 'sn19'] || '').trim()
    });
  }
  return rows;
}

function montarDadosPlanilhaSubMouraAnoSMM(canal, ano = new Date().getFullYear(), opts = {}) {
  const y = Number(ano) || new Date().getFullYear();
  const livro = obterLivroTransmissoesConsolidadoSMM(null);
  const sheets = [];
  if (canal === 'IRIDIUM' && opts.include2025Tail && y === 2026) {
    [9, 10, 11, 12].forEach(m => {
      sheets.push({
        name: `${SMM_SUBMOURA_MESES_ABR[m - 1]}25`,
        rows: montarLinhasAbaMesSubMouraSMM(canal, 2025, m, livro)
      });
    });
  }
  for (let m = 1; m <= 12; m++) {
    const abName = canal === 'IRIDIUM'
      ? `${SMM_SUBMOURA_MESES_ABR[m - 1]}${String(y).slice(-2)}`
      : `${SMM_SUBMOURA_MESES_ABR[m - 1]}${y}`;
    sheets.push({
      name: abName,
      rows: montarLinhasAbaMesSubMouraSMM(canal, y, m, livro)
    });
  }
  return sheets;
}

function gerarBlobOdsNativoSMM(sheets, opts = {}) {
  if (typeof gerarBlobZip !== 'function') throw new Error('gerarBlobZip indisponível');
  const enc = new TextEncoder();
  const now = new Date();
  const canalLbl = opts.canal === 'IRIDIUM' ? 'SAFETYCAST / IRIDIUM' : 'SAFETYNET / INMARSAT';
  const anoLbl = opts.ano || new Date().getFullYear();
  const safeSheets = (Array.isArray(sheets) && sheets.length ? sheets : []).map((sh, i) => ({
    name: String(sh.name || `Aba_${i + 1}`).slice(0, 31),
    rows: Array.isArray(sh.rows) ? sh.rows : []
  }));

  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0">
  <office:styles/>
  <office:automatic-styles/>
  <office:master-styles><style:master-page style:name="Default" style:page-layout-name="pm1"/></office:master-styles>
</office:document-styles>`;

  const tablesXml = safeSheets.map(sh => {
    const colXml = [
      '<table:table-column table:style-name="coDate"/>',
      '<table:table-column table:style-name="coTime"/>',
      '<table:table-column table:style-name="coTime"/>',
      '<table:table-column table:style-name="coRef"/>',
      '<table:table-column table:style-name="coWide"/>',
      '<table:table-column table:style-name="coRef"/>',
      '<table:table-column table:style-name="coStat"/>'
    ].join('');
    let zebraIdx = 0;
    let cntN = 0, cntA = 0, cntX = 0;
    const titleCells = [`MARINHA DO BRASIL — CHM / SEÇÃO CH-12.2 • ${canalLbl} (${sh.name} / ${anoLbl})`, '', '', '', '', '', ''];
    const titleRowXml = `<table:table-row table:style-name="roTitle">${titleCells.map(v => v ? `<table:table-cell table:style-name="ceTitle" office:value-type="string"><text:p>${escapeXmlOdfSMM(v)}</text:p></table:table-cell>` : '<table:table-cell table:style-name="ceTitle"/>').join('')}</table:table-row>`;

    const rowsXml = sh.rows.map(rowObj => {
      const cells = Array.isArray(rowObj) ? rowObj.slice(0, 6) : (rowObj.cells ? rowObj.cells.slice(0, 6) : []);
      while (cells.length < 6) cells.push('');
      const isHdr = Boolean(rowObj.isHeader);
      const isAv = Boolean(rowObj.isAvisoRow);
      const stCode = isHdr ? 'ITRMET' : (rowObj.status || '');
      if (stCode === 'N') cntN++;
      else if (stCode === 'A') cntA++;
      else if (stCode === 'X') cntX++;
      cells.push(stCode);

      let rowStyle = isHdr ? 'ceHead' : (isAv ? 'ceAviso' : (zebraIdx++ % 2 === 1 ? 'ceZebra' : 'ceNorm'));
      const cellsXml = cells.map((val, cIdx) => {
        const vStr = String(val ?? '');
        let stName = rowStyle;
        if (cIdx === 6 && !isHdr) {
          if (vStr === 'N') stName = 'ceStatOk';
          else if (vStr === 'A') stName = 'ceStatWarn';
          else if (vStr === 'X') stName = 'ceStatErr';
        }
        if (!vStr) return `<table:table-cell table:style-name="${stName}"/>`;
        return `<table:table-cell table:style-name="${stName}" office:value-type="string"><text:p>${escapeXmlOdfSMM(vStr)}</text:p></table:table-cell>`;
      }).join('');
      return `<table:table-row table:style-name="${isHdr ? 'roHead' : 'roNorm'}">${cellsXml}</table:table-row>`;
    }).join('');

    const sumCells = [`RESUMO ${sh.name}`, `Normal (N): ${cntN}`, `Atrasado (A): ${cntA}`, `Não Transmitido (X): ${cntX}`, '', '', `Total: ${cntN + cntA + cntX}`];
    const sumRowXml = `<table:table-row table:style-name="roNorm">${sumCells.map(v => v ? `<table:table-cell table:style-name="ceFoot" office:value-type="string"><text:p>${escapeXmlOdfSMM(v)}</text:p></table:table-cell>` : '<table:table-cell table:style-name="ceFoot"/>').join('')}</table:table-row>`;

    return `<table:table table:name="${escapeXmlOdfSMM(sh.name)}" table:style-name="ta1">${colXml}${titleRowXml}${rowsXml}${sumRowXml}</table:table>`;
  }).join('');

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:automatic-styles>
    <style:style style:name="coDate" style:family="table-column"><style:table-column-properties style:column-width="4.4cm"/></style:style>
    <style:style style:name="coTime" style:family="table-column"><style:table-column-properties style:column-width="3.5cm"/></style:style>
    <style:style style:name="coRef" style:family="table-column"><style:table-column-properties style:column-width="3.4cm"/></style:style>
    <style:style style:name="coWide" style:family="table-column"><style:table-column-properties style:column-width="5.2cm"/></style:style>
    <style:style style:name="coStat" style:family="table-column"><style:table-column-properties style:column-width="2.4cm"/></style:style>
    <style:style style:name="roTitle" style:family="table-row"><style:table-row-properties style:row-height="0.72cm"/></style:style>
    <style:style style:name="roHead" style:family="table-row"><style:table-row-properties style:row-height="0.62cm"/></style:style>
    <style:style style:name="roNorm" style:family="table-row"><style:table-row-properties style:row-height="0.54cm"/></style:style>
    <style:style style:name="ta1" style:family="table"><style:table-properties table:display="true"/></style:style>
    <style:style style:name="ceTitle" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#0F294A" fo:border="0.06pt solid #0F294A" style:vertical-align="middle"/>
      <style:text-properties fo:color="#FFFFFF" fo:font-weight="bold" fo:font-size="10.5pt"/>
    </style:style>
    <style:style style:name="ceHead" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#1B365D" fo:border="0.06pt solid #0F294A" style:vertical-align="middle"/>
      <style:text-properties fo:color="#FFFFFF" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceNorm" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#FFFFFF" fo:border="0.06pt solid #CBD5E1" style:vertical-align="middle"/>
      <style:text-properties fo:color="#0F172A" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceZebra" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#F8FAFC" fo:border="0.06pt solid #CBD5E1" style:vertical-align="middle"/>
      <style:text-properties fo:color="#0F172A" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceAviso" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#D9F99D" fo:border="0.06pt solid #65A30D" style:vertical-align="middle"/>
      <style:text-properties fo:color="#1A2E05" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceStatOk" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#DCFCE7" fo:border="0.06pt solid #CBD5E1" style:vertical-align="middle"/>
      <style:text-properties fo:color="#166534" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceStatWarn" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#FEF3C7" fo:border="0.06pt solid #CBD5E1" style:vertical-align="middle"/>
      <style:text-properties fo:color="#92400E" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceStatErr" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#FEE2E2" fo:border="0.06pt solid #CBD5E1" style:vertical-align="middle"/>
      <style:text-properties fo:color="#991B1B" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
    <style:style style:name="ceFoot" style:family="table-cell">
      <style:table-cell-properties fo:background-color="#E2E8F0" fo:border="0.06pt solid #94A3B8" style:vertical-align="middle"/>
      <style:text-properties fo:color="#0F172A" fo:font-weight="bold" fo:font-size="9pt"/>
    </style:style>
  </office:automatic-styles>
  <office:body><office:spreadsheet>${tablesXml}</office:spreadsheet></office:body>
</office:document-content>`;

  const manifestEntries = [
    `<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.spreadsheet"/>`,
    `<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>`
  ];
  const metaXml = typeof gerarMetaXmlOdfSMM === 'function'
    ? gerarMetaXmlOdfSMM('Planilha Controle de Transmissao SMM')
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:meta/></office:document-meta>`;

  const entries = [
    { path: 'mimetype', bytes: enc.encode('application/vnd.oasis.opendocument.spreadsheet'), date: now },
    { path: 'content.xml', bytes: enc.encode(contentXml), date: now },
    { path: 'styles.xml', bytes: enc.encode(stylesXml), date: now },
    { path: 'meta.xml', bytes: enc.encode(metaXml), date: now },
    { path: 'META-INF/manifest.xml', bytes: enc.encode(`<?xml version="1.0" encoding="UTF-8"?>\n<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">\n  ${manifestEntries.join('\n  ')}\n</manifest:manifest>`), date: now }
  ];
  const zipBlob = gerarBlobZip(entries);
  return new Blob([zipBlob], { type: 'application/vnd.oasis.opendocument.spreadsheet' });
}

async function baixarPlanilhaSubMouraOds(canal, ano = new Date().getFullYear()) {
  try {
    if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
      await garantirSubMouraSeedCarregadoSMM();
    }
    const y = Number(ano) || new Date().getFullYear();
    const sheets = montarDadosPlanilhaSubMouraAnoSMM(canal, y, { include2025Tail: canal === 'IRIDIUM' && y === 2026 });
    const blob = gerarBlobOdsNativoSMM(sheets, { canal, ano: y });
    const nome = canal === 'IRIDIUM'
      ? `CONTROLE DE TRANSMISSAO SAFETYCAST-IRIDIUM_${y}.ods`
      : `CONTROLE DE TRANSMISSAO SAFETYNET ${y}.ods`;
    let ok = false;
    if (typeof baixarBlobGenerico === 'function') ok = baixarBlobGenerico(nome, blob);
    else {
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); } catch (e) {} try { URL.revokeObjectURL(u); } catch (e) {} }, 4000);
      ok = true;
    }
    if (ok && typeof mostrarToast === 'function') mostrarToast(`📗 Planilha ${nome} gerada com sucesso!`);
  } catch (err) {
    if (typeof mostrarToast === 'function') mostrarToast('❌ Erro ao gerar .ODS: ' + (err?.message || err));
  }
}

function colIndexToLetterV46(idx) {
  let n = idx + 1, s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function gerarBlobXlsxSubMouraEstilizadoV46(canal, ano, rawSheets) {
  if (typeof gerarBlobZip !== 'function') throw new Error('gerarBlobZip indisponível');
  const enc = new TextEncoder();
  const now = new Date();
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const canalLbl = canal === 'IRIDIUM' ? 'SAFETYCAST / IRIDIUM' : 'SAFETYNET / INMARSAT';
  const sheets = (Array.isArray(rawSheets) ? rawSheets : []).map((sh, i) => ({
    name: String(sh.name || `Aba_${i + 1}`).replace(/[\[\]\*\?\/\\:]/g, '_').slice(0, 31),
    rows: Array.isArray(sh.rows) ? sh.rows : []
  }));

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="7">
    <font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF1A2E05"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF166534"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF92400E"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF991B1B"/><name val="Calibri"/></font>
  </fonts>
  <fills count="10">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0F294A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1B365D"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD9F99D"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="9">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="6" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="7" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="8" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="9" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

  const sheetXmls = sheets.map(sh => {
    let xmlRows = '';
    const allMatrix = [];
    allMatrix.push({ style: 1, cells: [`MARINHA DO BRASIL — CHM / SEÇÃO CH-12.2 • ${canalLbl} (${sh.name} / ${ano})`, '', '', '', '', '', ''] });
    let z = 0, cntN = 0, cntA = 0, cntX = 0;
    sh.rows.forEach(r => {
      const cells = Array.isArray(r) ? r.slice(0, 6) : (r.cells ? r.cells.slice(0, 6) : []);
      while (cells.length < 6) cells.push('');
      const stCode = r.isHeader ? 'ITRMET' : (r.status || '');
      if (stCode === 'N') cntN++;
      else if (stCode === 'A') cntA++;
      else if (stCode === 'X') cntX++;
      cells.push(stCode);
      const stId = r.isHeader ? 2 : (r.isAvisoRow ? 4 : (z++ % 2 === 1 ? 3 : 0));
      allMatrix.push({ style: stId, isHeader: Boolean(r.isHeader), cells });
    });
    allMatrix.push({ style: 8, cells: [`RESUMO ${sh.name}`, `Normal (N): ${cntN}`, `Atrasado (A): ${cntA}`, `Não Transmitido (X): ${cntX}`, '', '', `Total: ${cntN + cntA + cntX}`] });

    allMatrix.forEach((rowObj, rIdx) => {
      const rNum = rIdx + 1;
      const ht = rIdx === 0 ? 24 : (rowObj.isHeader ? 21 : 17);
      let cXml = '';
      rowObj.cells.forEach((val, cIdx) => {
        const ref = `${colIndexToLetterV46(cIdx)}${rNum}`;
        const vStr = String(val ?? '');
        let sId = rowObj.style;
        if (cIdx === 6 && rIdx > 0 && !rowObj.isHeader && rIdx < allMatrix.length - 1) {
          if (vStr === 'N') sId = 5;
          else if (vStr === 'A') sId = 6;
          else if (vStr === 'X') sId = 7;
        }
        cXml += `<c r="${ref}" s="${sId}" t="inlineStr"><is><t>${esc(vStr)}</t></is></c>`;
      });
      xmlRows += `<row r="${rNum}" ht="${ht}" customHeight="1">${cXml}</row>`;
    });

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <cols>
    <col min="1" max="1" width="24" customWidth="1"/>
    <col min="2" max="3" width="18" customWidth="1"/>
    <col min="4" max="4" width="17" customWidth="1"/>
    <col min="5" max="5" width="28" customWidth="1"/>
    <col min="6" max="6" width="17" customWidth="1"/>
    <col min="7" max="7" width="13" customWidth="1"/>
  </cols>
  <sheetData>${xmlRows}</sheetData>
</worksheet>`;
  });

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>
</workbook>`;

  const entries = [
    { path: '[Content_Types].xml', bytes: enc.encode(contentTypes), date: now },
    { path: '_rels/.rels', bytes: enc.encode(rootRels), date: now },
    { path: 'xl/workbook.xml', bytes: enc.encode(workbookXml), date: now },
    { path: 'xl/_rels/workbook.xml.rels', bytes: enc.encode(wbRels), date: now },
    { path: 'xl/styles.xml', bytes: enc.encode(stylesXml), date: now },
    ...sheetXmls.map((xml, i) => ({ path: `xl/worksheets/sheet${i + 1}.xml`, bytes: enc.encode(xml), date: now }))
  ];
  const zipBlob = gerarBlobZip(entries);
  return new Blob([zipBlob], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

async function baixarPlanilhaSubMouraXlsx(canal, ano = new Date().getFullYear()) {
  try {
    if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
      await garantirSubMouraSeedCarregadoSMM();
    }
    const y = Number(ano) || new Date().getFullYear();
    const rawSheets = montarDadosPlanilhaSubMouraAnoSMM(canal, y, { include2025Tail: canal === 'IRIDIUM' && y === 2026 });
    const nome = canal === 'IRIDIUM'
      ? `CONTROLE DE TRANSMISSAO SAFETYCAST-IRIDIUM_${y}.xlsx`
      : `CONTROLE DE TRANSMISSAO SAFETYNET ${y}.xlsx`;
    const blob = gerarBlobXlsxSubMouraEstilizadoV46(canal, y, rawSheets);
    if (typeof baixarBlobGenerico === 'function') baixarBlobGenerico(nome, blob);
    else {
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); } catch (e) {} try { URL.revokeObjectURL(u); } catch (e) {} }, 4000);
    }
    if (typeof mostrarToast === 'function') mostrarToast(`📊 Planilha ${nome} exportada em .XLSX com formatação profissional!`);
  } catch (err) {
    if (typeof mostrarToast === 'function') mostrarToast('❌ Erro ao gerar .XLSX: ' + (err?.message || err));
  }
}

// -----------------------------------------------------------------------------
// 4. MODAL VISUALIZADOR / EDITOR DAS PLANILHAS DO SUB MOURA
// -----------------------------------------------------------------------------
function abrirModalPlanilhasSubMoura(canalPref = null, anoPref = null, mesPref = null) {
  if (canalPref) subMouraModalCanal = canalPref;
  const nowDt = typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10);
  const curDt = /^\d{4}-\d{2}/.test(nowDt) ? nowDt : String((typeof state !== 'undefined' && (state?.txDate || state?.serviceDate)) || '').slice(0, 10);
  if (anoPref) subMouraModalAno = Number(anoPref);
  else if (/^\d{4}-/.test(curDt)) subMouraModalAno = Number(curDt.slice(0, 4));
  if (mesPref) subMouraModalMes = Number(mesPref);
  else if (/^\d{4}-\d{2}/.test(curDt)) subMouraModalMes = Number(curDt.slice(5, 7));
  subMouraEditingDayIso = '';
  renderizarModalPlanilhasSubMoura(true);
  document.getElementById('subMouraSheetsBackdrop')?.classList.add('open');
  setTimeout(() => {
    document.getElementById('smSubMouraTodayRow')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, 90);
}

function salvarCelulaInlineSubMouraV45(iso, slotKind, colIdx, val) {
  const livro = obterLivroTransmissoesConsolidadoSMM(null);
  const rec = JSON.parse(JSON.stringify(livro[iso] || {}));
  const isIr = subMouraModalCanal === 'IRIDIUM';
  const v = String(val || '').trim();
  const cIdx = Number(colIdx);

  if (slotKind === '0730' || slotKind === '1930') {
    const key = isIr ? (slotKind === '0730' ? 'ir07' : 'ir19') : (slotKind === '0730' ? 'sn07' : 'sn19');
    const arr = Array.isArray(rec[key]) ? [...rec[key]] : ['', '', '', ''];
    while (arr.length < 4) arr.push('');
    const mapColToArr = { 1: 0, 2: 1, 4: 2, 5: 3 };
    if (mapColToArr[cIdx] !== undefined) {
      arr[mapColToArr[cIdx]] = v;
      rec[key] = arr;
    }
  } else if (slotKind === 'av') {
    if (!Array.isArray(rec.av) || !rec.av.length) rec.av = [{ nr: '', sn: ['', '', '', ''], ir: ['', '', '', ''] }];
    const av0 = rec.av[0];
    if (cIdx === 3) av0.nr = v;
    else {
      const chKey = isIr ? 'ir' : 'sn';
      const arr = Array.isArray(av0[chKey]) ? [...av0[chKey]] : ['', '', '', ''];
      while (arr.length < 4) arr.push('');
      const mapColToArr = { 1: 0, 2: 1, 4: 2, 5: 3 };
      if (mapColToArr[cIdx] !== undefined) arr[mapColToArr[cIdx]] = v;
      av0[chKey] = arr;
    }
  }
  rec.updatedAt = new Date().toISOString();

  const histMap = typeof carregarMapaHistorico === 'function' ? carregarMapaHistorico() : {};
  if (!histMap.__subMouraOverrides || typeof histMap.__subMouraOverrides !== 'object') {
    histMap.__subMouraOverrides = {};
  }
  histMap.__subMouraOverrides[iso] = rec;
  if (typeof salvarMapaHistoricoLocalSMM === 'function') salvarMapaHistoricoLocalSMM(histMap);
  else if (typeof HISTORY_KEY !== 'undefined') localStorage.setItem(HISTORY_KEY, JSON.stringify(histMap));
  _subMouraBookCache.sig = '';
  if (typeof agendarPushCloudSync === 'function') agendarPushCloudSync();
  renderizarModalPlanilhasSubMoura(false);
  if (typeof mostrarToast === 'function') mostrarToast(`💾 Célula de ${iso.split('-').reverse().join('/')} salva!`);
}

function editarDiaPlanilhaSubMoura(iso) {
  subMouraEditingDayIso = subMouraEditingDayIso === iso ? '' : iso;
  renderizarModalPlanilhasSubMoura();
}

function salvarEdicaoDiaPlanilhaSubMoura(iso) {
  const livro = obterLivroTransmissoesConsolidadoSMM(null);
  const rec = JSON.parse(JSON.stringify(livro[iso] || {}));
  const isIr = subMouraModalCanal === 'IRIDIUM';
  const k07 = isIr ? 'ir07' : 'sn07';
  const k19 = isIr ? 'ir19' : 'sn19';
  rec[k07] = [
    document.getElementById('smEdit07Ins')?.value.trim() || '',
    document.getElementById('smEdit07Trm')?.value.trim() || '',
    document.getElementById('smEdit07Ref')?.value.trim() || '',
    document.getElementById('smEdit07Ex')?.value.trim() || ''
  ];
  rec[k19] = [
    document.getElementById('smEdit19Ins')?.value.trim() || '',
    document.getElementById('smEdit19Trm')?.value.trim() || '',
    document.getElementById('smEdit19Ref')?.value.trim() || '',
    document.getElementById('smEdit19Ex')?.value.trim() || ''
  ];
  const r07 = document.getElementById('smEdit07Reason')?.value.trim() || '';
  const r19 = document.getElementById('smEdit19Reason')?.value.trim() || '';
  if (!rec.reasons || typeof rec.reasons !== 'object') rec.reasons = {};
  if (r07) rec.reasons[k07] = r07; else delete rec.reasons[k07];
  if (r19) rec.reasons[k19] = r19; else delete rec.reasons[k19];
  rec.updatedAt = new Date().toISOString();

  const histMap = typeof carregarMapaHistorico === 'function' ? carregarMapaHistorico() : {};
  if (!histMap.__subMouraOverrides || typeof histMap.__subMouraOverrides !== 'object') {
    histMap.__subMouraOverrides = {};
  }
  histMap.__subMouraOverrides[iso] = rec;
  if (typeof salvarMapaHistoricoLocalSMM === 'function') salvarMapaHistoricoLocalSMM(histMap);
  else if (typeof HISTORY_KEY !== 'undefined') localStorage.setItem(HISTORY_KEY, JSON.stringify(histMap));
  _subMouraBookCache.sig = '';
  if (typeof agendarPushCloudSync === 'function') agendarPushCloudSync();
  subMouraEditingDayIso = '';
  renderizarModalPlanilhasSubMoura();
  if (typeof secCmdInnerTab !== 'undefined' && secCmdInnerTab === 'apresentacao' && document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
    renderizarApresentacaoTrimestralComando();
  }
  if (typeof mostrarToast === 'function') mostrarToast(`💾 Registro de ${iso.split('-').reverse().join('/')} atualizado!`);
}

function renderizarModalPlanilhasSubMoura(scrollToToday = false) {
  const body = document.getElementById('subMouraSheetsBody');
  if (!body) return;
  const prevScrollTop = !scrollToToday ? (document.getElementById('smSubMouraTableScroll')?.scrollTop || 0) : 0;
  const todayIsoV45 = typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10);
  if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
    body.innerHTML = `<div class="empty-state" style="padding:26px;">⏳ Carregando histórico consolidado 2025–2026...</div>`;
    garantirSubMouraSeedCarregadoSMM().then(() => {
      if (document.getElementById('subMouraSheetsBackdrop')?.classList.contains('open')) {
        renderizarModalPlanilhasSubMoura();
      }
    });
    return;
  }
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  const livro = obterLivroTransmissoesConsolidadoSMM(null);
  const rows = montarLinhasAbaMesSubMouraSMM(subMouraModalCanal, subMouraModalAno, subMouraModalMes, livro);
  const years = Array.from(new Set([2025, 2026, 2027, new Date().getFullYear(), subMouraModalAno])).sort();

  let n = 0, a = 0, x = 0;
  rows.forEach(r => {
    if (!r.status) return;
    if (r.status === 'N') n++;
    else if (r.status === 'A') a++;
    else x++;
  });
  const tot = n + a + x;
  const pctN = tot ? ((n * 100) / tot).toFixed(1).replace('.', ',') : '—';

  const hdrCells = rows[0]?.cells || [];
  let editHtml = '';
  if (subMouraEditingDayIso) {
    const rec = livro[subMouraEditingDayIso] || {};
    const isIr = subMouraModalCanal === 'IRIDIUM';
    const d07 = (isIr ? rec.ir07 : rec.sn07) || ['', '', '', ''];
    const d19 = (isIr ? rec.ir19 : rec.sn19) || ['', '', '', ''];
    const r07 = rec?.reasons?.[isIr ? 'ir07' : 'sn07'] || '';
    const r19 = rec?.reasons?.[isIr ? 'ir19' : 'sn19'] || '';
    editHtml = `
      <div style="background:rgba(14,165,233,0.1);border:1px solid rgba(56,189,248,0.45);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:7px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:0.82rem;color:var(--accent);">✏️ Editar ${esc(subMouraEditingDayIso.split('-').reverse().join('/'))} (${esc(subMouraModalCanal)})</strong>
          <button type="button" class="btn btn-xs" onclick="subMouraEditingDayIso='';renderizarModalPlanilhasSubMoura()">Cancelar</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;">
          <div class="field"><label>07:25 INS Z</label><input id="smEdit07Ins" class="inline-input mono" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(d07[0] || '')}" placeholder="02:30" /></div>
          <div class="field"><label>07:30 TRM Z</label><input id="smEdit07Trm" class="inline-input mono" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(d07[1] || '')}" placeholder="07:30" /></div>
          <div class="field"><label>07:30 Ref #</label><input id="smEdit07Ref" class="inline-input mono" value="${esc(d07[2] || '')}" /></div>
          <div class="field"><label>${isIr ? '07:30 KB' : '07:30 EGC'}</label><input id="smEdit07Ex" class="inline-input mono" value="${esc(d07[3] || '')}" /></div>
          <div class="field"><label>Motivo 07:30 (A/X)</label><input id="smEdit07Reason" class="inline-input" value="${esc(r07)}" placeholder="Motivo do atraso ou não envio..." /></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;">
          <div class="field"><label>19:25 INS Z</label><input id="smEdit19Ins" class="inline-input mono" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(d19[0] || '')}" placeholder="16:20" /></div>
          <div class="field"><label>19:30 TRM Z</label><input id="smEdit19Trm" class="inline-input mono" data-smm-time="hhmm" inputmode="numeric" maxlength="5" value="${esc(d19[1] || '')}" placeholder="19:30" /></div>
          <div class="field"><label>19:30 Ref #</label><input id="smEdit19Ref" class="inline-input mono" value="${esc(d19[2] || '')}" /></div>
          <div class="field"><label>${isIr ? '19:30 KB' : '19:30 EGC'}</label><input id="smEdit19Ex" class="inline-input mono" value="${esc(d19[3] || '')}" /></div>
          <div class="field"><label>Motivo 19:30 (A/X)</label><input id="smEdit19Reason" class="inline-input" value="${esc(r19)}" placeholder="Motivo do atraso ou não envio..." /></div>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn btn-xs btn-success" onclick="salvarEdicaoDiaPlanilhaSubMoura('${subMouraEditingDayIso}')">💾 Salvar Alteração</button>
        </div>
      </div>`;
  }

  const axReasonsA = rows.filter(r => r.status === 'A').map(r => `${r.iso.split('-').reverse().join('/')} (${r.slotKind}): ${r.reason || 'Sem motivo lançado (use ✏️ p/ registrar)'}`);
  const axReasonsX = rows.filter(r => r.status === 'X').map(r => `${r.iso.split('-').reverse().join('/')} (${r.slotKind}): ${r.reason || 'Não enviado / aguardando justificativa'}`);
  let todayRowMarked = false;
  const trs = rows.slice(1).map(r => {
    const clsTr = r.isAvisoRow ? 'is-aviso-row' : (r.status === 'A' ? 'is-late-cell' : '');
    const isTodayMatch = r.iso === todayIsoV45 && !todayRowMarked;
    if (isTodayMatch) todayRowMarked = true;
    const trIdAttr = isTodayMatch ? 'id="smSubMouraTodayRow"' : '';
    const todayCls = r.iso === todayIsoV45 ? 'smm-today-row' : '';
    const motivoSlot = r.reason
      ? r.reason
      : (r.status === 'A' ? 'Atrasado — clique em ✏️ no dia para registrar/ver motivo' : (r.status === 'X' ? 'Não enviado — clique em ✏️ no dia para registrar motivo' : ''));
    const stTag = r.isAvisoRow
      ? '<span style="color:#365314;background:#d9f99d;padding:1px 5px;border-radius:4px;font-size:0.65rem;">AVISOS</span>'
      : (r.status === 'N' ? '<span class="badge badge-success smm-sub-legend-tip" style="font-size:0.62rem;" title="NORMAL (N) — transmitido no prazo oficial">N</span>'
        : (r.status === 'A' ? `<span class="badge badge-danger smm-sub-legend-tip" style="font-size:0.62rem;cursor:help;" data-reason="${esc(motivoSlot)}" title="${esc(motivoSlot)}">A</span>`
          : (r.status === 'X' ? `<span class="badge badge-warn smm-sub-legend-tip" style="font-size:0.62rem;cursor:help;" data-reason="${esc(motivoSlot)}" title="${esc(motivoSlot)}">X</span>` : '—')));
    const tds = [0, 1, 2, 3, 4, 5].map(idx => {
      const val = r.cells[idx] ?? '';
      const clsTd = (r.status === 'A' && idx === 1) ? 'status-a' : (r.status === 'X' && idx === 1 ? 'status-x' : '');
      const editable = idx > 0 && (r.isAvisoRow || idx !== 3);
      if (editable) {
        const isTimeCol = (idx === 1 || idx === 2) ? '1' : '0';
        return `<td class="${clsTd} sm-cell-editable-v65" data-sm-iso="${r.iso}" data-sm-slot="${r.slotKind}" data-sm-col="${idx}" data-sm-time-col="${isTimeCol}" data-sm-val="${esc(val)}" tabindex="0" title="Clique ou pressione Enter para editar">${esc(val)}</td>`;
      }
      return `<td class="${clsTd}">${esc(val)}${isTodayMatch && idx === 0 ? ' <span class="badge badge-info" style="font-size:0.58rem;">HOJE</span>' : ''}</td>`;
    }).join('');
    const editBtn = r.slotKind === '0730'
      ? `<button type="button" class="btn btn-xs" style="padding:1px 5px;" onclick="editarDiaPlanilhaSubMoura('${r.iso}')" title="Abrir editor completo do dia">✏️</button>`
      : '';
    return `<tr ${trIdAttr} class="${clsTr} ${todayCls}">${tds}<td style="text-align:center;">${stTag}</td><td style="text-align:center;">${editBtn}</td></tr>`;
  }).join('');

  const zoomPctV54 = obterZoomSubMouraV54();
  body.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:8px 10px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="pill-btn ${subMouraModalCanal === 'INMARSAT' ? 'active' : ''}" onclick="subMouraModalCanal='INMARSAT';renderizarModalPlanilhasSubMoura()">🛰️ SafetyNET (INMARSAT)</button>
        <button type="button" class="pill-btn ${subMouraModalCanal === 'IRIDIUM' ? 'active' : ''}" onclick="subMouraModalCanal='IRIDIUM';renderizarModalPlanilhasSubMoura()">📡 SafetyCast (IRIDIUM)</button>
        <select class="inline-input" style="width:92px;" onchange="subMouraModalAno=Number(this.value);renderizarModalPlanilhasSubMoura()">
          ${years.map(y => `<option value="${y}" ${y === subMouraModalAno ? 'selected' : ''}>${y}</option>`).join('')}
        </select>
        <select class="inline-input" style="width:120px;" onchange="subMouraModalMes=Number(this.value);renderizarModalPlanilhasSubMoura()">
          ${SMM_SUBMOURA_MESES_ABR.map((mName, idx) => `<option value="${idx + 1}" ${(idx + 1) === subMouraModalMes ? 'selected' : ''}>${mName} / ${subMouraModalAno}</option>`).join('')}
        </select>
        <div style="display:inline-flex;align-items:center;gap:3px;border:1px solid var(--border-strong);border-radius:7px;padding:2px 4px;background:var(--bg-card);" title="Ajustar tamanho da fonte da planilha">
          <button type="button" class="btn btn-xs" style="padding:2px 7px;font-weight:800;" onclick="ajustarZoomSubMouraV54(-15)" title="Diminuir letras">A−</button>
          <button type="button" class="btn btn-xs btn-ghost mono" style="padding:2px 6px;font-size:0.70rem;" onclick="definirZoomSubMouraV54(100)" title="Tamanho padrão (100%)">${zoomPctV54}%</button>
          <button type="button" class="btn btn-xs" style="padding:2px 7px;font-weight:800;" onclick="ajustarZoomSubMouraV54(15)" title="Aumentar letras">A+</button>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="btn btn-xs btn-warn" style="font-weight:800;" onclick="adicionarLoteAvisoTxSubMoura()" title="Registrar lote de Avisos transmitido no SafetyNET e Iridium para o dia atual">+ Lote SN/IR (Avisos)</button>
        <button type="button" class="btn btn-xs" onclick="marcarAvisosNilDiaTxSubMoura()" title="Marcar sem avisos (NIL) no dia atual">NIL.</button>
        <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="baixarPlanilhaSubMouraOds('${subMouraModalCanal}', ${subMouraModalAno})">📗 Baixar .ODS (${subMouraModalAno})</button>
        <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="baixarPlanilhaSubMouraXlsx('${subMouraModalCanal}', ${subMouraModalAno})">📊 Baixar .XLSX (${subMouraModalAno})</button>
      </div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:0.74rem;">
      <span class="badge badge-info">📅 ${SMM_SUBMOURA_MESES_ABR[subMouraModalMes - 1]} ${subMouraModalAno}</span>
      <span class="badge badge-success smm-sub-legend-tip" data-reason="Transmissão realizada dentro da janela oficial de horário." title="Transmissão realizada dentro da janela oficial de horário.">NORMAL (N): ${n} (${pctN}%)</span>
      <span class="badge badge-danger smm-sub-legend-tip" data-reason="${esc(axReasonsA.length ? axReasonsA.slice(0, 6).join(' | ') : 'Nenhum atraso registrado neste mês.')}" title="${esc(axReasonsA.length ? axReasonsA.slice(0, 8).join('\n') : 'Nenhum atraso registrado neste mês.')}">ATRASADO (A): ${a}</span>
      <span class="badge badge-warn smm-sub-legend-tip" data-reason="${esc(axReasonsX.length ? axReasonsX.slice(0, 6).join(' | ') : 'Nenhum não-envio pendente neste mês.')}" title="${esc(axReasonsX.length ? axReasonsX.slice(0, 8).join('\n') : 'Nenhum não-envio pendente neste mês.')}">NÃO ENVIADO (X): ${x}</span>
      <span style="color:var(--text-muted);">Alimentada automaticamente pelo dia a dia na aba Transmissões (linhas em verde = Avisos de Mau Tempo).</span>
    </div>
    <div id="txAvisosSubMouraList" class="tx-av-lotes-list" style="margin:0;"></div>
    ${editHtml}
    <div id="smSubMouraTableScroll" style="overflow:auto;max-height:70vh;border:1px solid var(--border);border-radius:8px;--smm-sub-zoom:${(zoomPctV54 / 100).toFixed(2)};">
      <table class="submoura-ods-table">
        <thead><tr>${hdrCells.map(c => `<th>${esc(c)}</th>`).join('')}<th>ITRMET</th><th>Ação</th></tr></thead>
        <tbody>${trs}</tbody>
      </table>
    </div>`;
  renderizarLotesAvisosTransmissoes();
  _vincularEdicaoDelegadaSubMouraV65(document.getElementById('smSubMouraTableScroll'));
  if (scrollToToday) {
    setTimeout(() => document.getElementById('smSubMouraTodayRow')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
  } else if (prevScrollTop > 0) {
    const scEl = document.getElementById('smSubMouraTableScroll');
    if (scEl) scEl.scrollTop = prevScrollTop;
  }
}

function _ativarEditorCelulaSubMouraV65(td) {
  if (!td || td.dataset.editing === '1') return;
  const iso = td.getAttribute('data-sm-iso') || '';
  const slot = td.getAttribute('data-sm-slot') || '';
  const col = Number(td.getAttribute('data-sm-col'));
  if (!iso || !slot || !Number.isFinite(col)) return;
  const oldVal = td.getAttribute('data-sm-val') ?? td.textContent ?? '';
  const isTimeCol = td.getAttribute('data-sm-time-col') === '1';

  td.dataset.editing = '1';
  td.style.padding = '2px 3px';
  const inp = document.createElement('input');
  inp.className = 'sm-inline-cell';
  inp.type = 'text';
  inp.value = oldVal;
  if (isTimeCol) {
    inp.setAttribute('data-smm-time', 'hhmm');
    inp.setAttribute('inputmode', 'numeric');
    inp.maxLength = 5;
  }
  td.textContent = '';
  td.appendChild(inp);

  let finished = false;
  const finish = (commit) => {
    if (finished) return;
    finished = true;
    const nextVal = String(inp.value || '').trim();
    delete td.dataset.editing;
    td.style.padding = '';
    if (commit && nextVal !== String(oldVal || '').trim()) {
      salvarCelulaInlineSubMouraV45(iso, slot, col, nextVal);
    } else {
      td.setAttribute('data-sm-val', oldVal);
      td.textContent = oldVal;
    }
  };
  inp.addEventListener('blur', () => finish(true));
  inp.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      finish(true);
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      finish(false);
    }
  });
  inp.focus();
  try { inp.select(); } catch (_) {}
}

function _vincularEdicaoDelegadaSubMouraV65(wrap) {
  if (!wrap || wrap.dataset.v65CellEditBound === '1') return;
  wrap.dataset.v65CellEditBound = '1';
  wrap.addEventListener('click', (ev) => {
    if (ev.target?.tagName === 'INPUT') return;
    const td = ev.target?.closest?.('td.sm-cell-editable-v65');
    if (td) _ativarEditorCelulaSubMouraV65(td);
  });
  wrap.addEventListener('keydown', (ev) => {
    if (ev.target?.tagName === 'INPUT') return;
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    const td = ev.target?.closest?.('td.sm-cell-editable-v65');
    if (td) {
      ev.preventDefault();
      _ativarEditorCelulaSubMouraV65(td);
    }
  });
}

// -----------------------------------------------------------------------------
// 5. MOTOR DAS 6 FICHAS OFICIAIS "APRESENTAÇÃO DOS INDICADORES DE DESEMPENHO - ID"
// -----------------------------------------------------------------------------
function obterCfgFichasIdSGQ() {
  const custom = (typeof sectionData !== 'undefined' && sectionData?.sgqIdConfig && typeof sectionData.sgqIdConfig === 'object')
    ? sectionData.sgqIdConfig : {};
  const todayBR = typeof formatDateISO === 'function' ? formatDateISO(new Date()) : new Date().toISOString().slice(0, 10);
  return {
    ...SMM_SUBMOURA_DEFAULT_CFG,
    reportDateIso: todayBR,
    ...custom
  };
}

function formatarDataFichaIdExtensoAbrSMM(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${SMM_SUBMOURA_MESES_ABR[parseInt(m, 10) - 1] || 'MES'}/${y}`;
}

function formatarPctBrSMM(val, casas = 1) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  return `${Number(val).toFixed(casas).replace('.', ',')}%`;
}

function listarJanela4TrimestresSMM(cicloAno, triFinalNum) {
  const out = [];
  let y = Number(cicloAno);
  let t = Number(triFinalNum);
  for (let k = 0; k < 4; k++) {
    out.unshift({ ciclo: y, tri: t });
    t -= 1;
    if (t < 1) { t = 4; y -= 1; }
  }
  return out;
}

function rotularTrimestreFichaIdSMM(style, ciclo, triNum) {
  if (style === 'ANUAL') return String(ciclo);
  if (style === 'ORD_TRIM') return `${triNum}°TRIM ${ciclo}`;
  if (style === '4TRI') return `${triNum}TRI${ciclo}`;
  return `${triNum}TRIM${ciclo}`;
}

function calcularAcertoIaamtNoSistemaSMM(ciclo, triNum) {
  const triLabel = `${triNum}º TRI`;
  const k = `${ciclo}|${triLabel}`;
  const man = (typeof sectionData !== 'undefined' && sectionData?.manualSgq?.avisos?.[k]) ? sectionData.manualSgq.avisos[k] : null;
  if (man && man.iaamtManual != null) {
    const c = Number(man.iaamtManual);
    return { val: Number(c.toFixed(1)), err: Number((100 - c).toFixed(1)), source: 'Gráficos SGQ (Manual)' };
  }
  let base = man;
  if (!base && typeof obterContagensBaseAvisosTri === 'function') {
    base = obterContagensBaseAvisosTri(ciclo, triLabel);
  }
  if (base && (base.c != null || base.a != null || base.i != null)) {
    const c = Number(base.c || 0), a = Number(base.a || 0), i = Number(base.i || 0), n = Number(base.n || 0);
    const res = calcularIndiceFeidV55('IAAMT', c, a, i, n);
    if (res.denom > 0 && res.indicePct != null) {
      return { val: res.indicePct, err: res.incPct != null ? res.incPct : Number((100 - res.indicePct).toFixed(1)), source: man ? 'Gráficos SGQ (Editado)' : 'Gráficos SGQ (Automático)' };
    }
  }
  return null;
}

function calcularAcertoIametNoSistemaSMM(prazo, ciclo, triNum) {
  const triLabel = `${triNum}º TRI`;
  const k = `${ciclo}|${triLabel}`;
  const man = (typeof sectionData !== 'undefined' && sectionData?.manualSgq?.meteoro?.[k]) ? sectionData.manualSgq.meteoro[k] : null;
  const keySgq = prazo === 48 ? 'sgq48' : 'sgq24';
  const keyErr = prazo === 48 ? 'pi48' : 'pi24';
  if (man && man[keySgq] != null) {
    const v = Number(Number(man[keySgq]).toFixed(1));
    const err = man[keyErr] != null ? Number(Number(man[keyErr]).toFixed(1)) : Number((100 - v).toFixed(1));
    return { val: v, err, source: 'Gráficos SGQ (Editado)' };
  }
  if (typeof obterBaseMeteoroTri === 'function') {
    const base = obterBaseMeteoroTri(ciclo, triLabel);
    if (base && base[keySgq] != null) {
      const v = Number(Number(base[keySgq]).toFixed(1));
      return { val: v, err: Number((100 - v).toFixed(1)), source: 'Gráficos SGQ (Automático)' };
    }
  }
  return null;
}

function trimestreEstaEmAndamentoSgqSMM(cicloAno, triNum, nowDate = new Date()) {
  const y = Number(cicloAno);
  const t = Number(triNum);
  const pad = v => String(v).padStart(2, '0');
  const d = nowDate instanceof Date ? nowDate : new Date(nowDate);
  const hojeIso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  let iniIso = '';
  let fimIso = '';
  if (t === 1) {
    iniIso = `${y - 1}-12-01`;
    const lastFeb = new Date(y, 2, 0).getDate();
    fimIso = `${y}-02-${pad(lastFeb)}`;
  } else if (t === 2) {
    iniIso = `${y}-03-01`;
    fimIso = `${y}-05-31`;
  } else if (t === 3) {
    iniIso = `${y}-06-01`;
    fimIso = `${y}-08-31`;
  } else {
    iniIso = `${y}-09-01`;
    fimIso = `${y}-11-30`;
  }
  return hojeIso >= iniIso && hojeIso <= fimIso;
}

function ehTrimestreAssinadoCongeladoSMM(ciclo, triNum) {
  const y = Number(ciclo);
  const t = Number(triNum);
  return (y < 2026) || (y === 2026 && t <= 3);
}

function alternarFonteOficialSistemaFichaIdSMM(indKey, ciclo, triNum) {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!sectionData.sgqIdForceSystem || typeof sectionData.sgqIdForceSystem !== 'object') sectionData.sgqIdForceSystem = {};
  if (!sectionData.sgqIdForceSystem[indKey]) sectionData.sgqIdForceSystem[indKey] = {};
  const seedKey = `${ciclo}|${triNum}`;
  const nextVal = !Boolean(sectionData.sgqIdForceSystem[indKey][seedKey]);
  if (nextVal) sectionData.sgqIdForceSystem[indKey][seedKey] = true;
  else delete sectionData.sgqIdForceSystem[indKey][seedKey];
  if (typeof salvarDadosSecaoNuvem === 'function') salvarDadosSecaoNuvem();
  renderizarCentralApresentacaoSgqSubMoura();
  if (typeof mostrarToast === 'function') {
    mostrarToast(nextVal
      ? `↻ ${indKey} (${triNum}TRIM${ciclo}) recalculado com os dados vivos do sistema.`
      : `🔒 ${indKey} (${triNum}TRIM${ciclo}) voltou ao valor oficial assinado.`);
  }
}

function calcularAtendimentoTrimestreSMM(ciclo, triNum) {
  if (typeof calcularItrecTrimestreCH10V58 === 'function') {
    const it = calcularItrecTrimestreCH10V58(ciclo, triNum);
    const ig = typeof calcularIgscAnualCH10V58 === 'function' ? calcularIgscAnualCH10V58(ciclo) : null;
    if (!it.hasData) return null;
    return {
      total: it.total,
      noPrazo: it.noPrazo,
      noPrazoPct: it.itrecPct,
      mesmoDia: it.mesmoDia,
      ate2Dias: it.ate2Dias,
      maior2Dias: it.maior2Dias,
      qtdNotas: ig?.totalResp || 0,
      satisfeitos: ig?.okCnt || 0,
      satPct: ig?.okPct ?? null,
      mediaNota: null,
      slaDias: it.slaDias,
      source: it.source
    };
  }
  return null;
}

function obterPontoTrimestreIndicadorSMM(indKey, ciclo, triNum) {
  const seedKey = indKey === 'IGSC' ? String(ciclo) : `${ciclo}|${triNum}`;
  const ov = (typeof sectionData !== 'undefined' && (sectionData?.sgqIdOverrides?.[indKey]?.[seedKey] || (indKey === 'IGSC' && sectionData?.sgqIdOverrides?.[indKey]?.[`${ciclo}|${triNum}`])))
    ? (sectionData.sgqIdOverrides[indKey][seedKey] || sectionData.sgqIdOverrides[indKey][`${ciclo}|${triNum}`]) : null;
  const off = (typeof SMM_SGQ_ID_OFFICIAL_SEED === 'object' && SMM_SGQ_ID_OFFICIAL_SEED?.[indKey]?.[seedKey])
    ? SMM_SGQ_ID_OFFICIAL_SEED[indKey][seedKey] : null;
  const isParcial = trimestreEstaEmAndamentoSgqSMM(ciclo, triNum);
  const isAssinado = ehTrimestreAssinadoCongeladoSMM(ciclo, triNum);
  const forceSys = Boolean(typeof sectionData !== 'undefined' && sectionData?.sgqIdForceSystem?.[indKey]?.[seedKey]);

  if (indKey === 'IAAMT' || indKey === 'IAMET24' || indKey === 'IAMET48') {
    if (ov && ov.c != null) {
      return { s1: Number(ov.c), s2: Number((100 - Number(ov.c)).toFixed(1)), s3: 0, main: Number(ov.c), source: 'Ajuste na Ficha ID', isParcial };
    }
    const sys = indKey === 'IAAMT'
      ? calcularAcertoIaamtNoSistemaSMM(ciclo, triNum)
      : calcularAcertoIametNoSistemaSMM(indKey === 'IAMET48' ? 48 : 24, ciclo, triNum);
    if (isAssinado && !forceSys && off) {
      return {
        s1: Number(off.c), s2: Number(off.i), s3: 0, main: Number(off.c),
        source: 'Oficial Assinado (Congelado)',
        isFrozenOfficial: true,
        hasSystemAlt: Boolean(sys),
        systemAltVal: sys ? sys.val : null,
        isParcial: false
      };
    }
    if (sys) {
      return {
        s1: sys.val, s2: sys.err, s3: 0, main: sys.val,
        source: isParcial ? `${sys.source} • Parcial` : sys.source,
        isParcial,
        canRevertOfficial: Boolean(isAssinado && off && forceSys)
      };
    }
    if (off) {
      return { s1: Number(off.c), s2: Number(off.i), s3: 0, main: Number(off.c), source: 'Oficial 2026 (Acervo)', isFrozenOfficial: isAssinado, isParcial: false };
    }
    return { s1: null, s2: null, s3: 0, main: null, source: 'Sem dados no trimestre', isParcial: false };
  }

  if (indKey === 'ITREC' || indKey === 'IATEND') {
    if (ov && ov.p != null) {
      return { s1: Number(ov.p), s2: null, s3: 0, main: Number(ov.p), source: 'Ajuste na Ficha ID', isParcial };
    }
    const st = typeof calcularItrecTrimestreCH10V58 === 'function' ? calcularItrecTrimestreCH10V58(ciclo, triNum) : null;
    if (st && st.hasData && st.itrecPct != null) {
      return {
        s1: st.itrecPct,
        s2: null,
        s3: 0,
        main: st.itrecPct,
        itrecStats: st,
        source: isParcial && st.isLive ? `${st.source} • Parcial` : st.source,
        isParcial: isParcial && st.isLive
      };
    }
    if (off && off.p != null) {
      return {
        s1: Number(off.p), s2: null, s3: 0, main: Number(off.p),
        itrecStats: { total: off.total || 0, mesmoDia: off.mesmoDia || 0, ate2Dias: off.ate2Dias || 0, maior2Dias: off.maior2Dias || 0, slaDias: 2 },
        source: 'Oficial 2026 (Planilha RC CH-10)',
        isParcial: false
      };
    }
    return { s1: null, s2: null, s3: 0, main: null, source: 'Sem atendimentos no trimestre', isParcial: false };
  }

  if (indKey === 'IGSC') {
    if (ov && (ov.ok != null || ov.c != null || ov.p != null)) {
      const okV = Number(ov.ok ?? ov.c ?? ov.p);
      return { s1: okV, s2: Number((100 - okV).toFixed(1)), s3: 0, main: okV, source: 'Ajuste na Ficha ID', isParcial: false };
    }
    const ig = typeof calcularIgscAnualCH10V58 === 'function' ? calcularIgscAnualCH10V58(ciclo) : null;
    if (ig && ig.hasData && ig.okPct != null) {
      return {
        s1: ig.okPct,
        s2: ig.ruimPct,
        s3: 0,
        main: ig.okPct,
        igscStats: ig,
        source: ig.source,
        isParcial: false
      };
    }
    if (off && off.ok != null) {
      const okV = Number(off.ok);
      const rmV = Number(off.ruim != null ? off.ruim : (100 - okV));
      return {
        s1: okV, s2: rmV, s3: 0, main: okV,
        igscStats: { otimo: off.otimo || 0, regular: off.regular || 0, ruim: off.ruimCnt || 0, totalResp: off.totalResp || 0 },
        source: 'Oficial Histórico (CH-10)',
        isParcial: false
      };
    }
    return { s1: null, s2: null, s3: 0, main: null, source: 'Sem pesquisas no ano', isParcial: false };
  }

  // ITRMET (INMARSAT, IRIDIUM, RECIM)
  if (ov && ov.n != null) {
    const n = Number(ov.n), a = Number(ov.a || 0), x = Number(ov.x ?? Math.max(0, 100 - n - a));
    return { s1: n, s2: Number(a.toFixed(1)), s3: Number(x.toFixed(1)), main: n, source: 'Ajuste na Ficha ID', isParcial };
  }
  const canal = indKey.replace('ITRMET_', '');
  const auto = calcularItrmetTrimestreSMM(canal, ciclo, triNum);
  const hasAuto = Boolean(auto && auto.normalPct !== null);
  if (isAssinado && !forceSys && off) {
    return {
      s1: Number(off.n), s2: Number(off.a), s3: Number(off.x), main: Number(off.n),
      source: 'Oficial Assinado (Congelado)',
      isFrozenOfficial: true,
      hasSystemAlt: hasAuto,
      systemAltVal: hasAuto ? auto.normalPct : null,
      isParcial: false
    };
  }
  if (hasAuto) {
    return {
      s1: auto.normalPct, s2: auto.atrasadoPct, s3: auto.naoEnviadoPct, main: auto.normalPct,
      counts: auto.counts,
      source: isParcial ? 'Automático (Transmissões) • Parcial' : 'Automático (Transmissões + Planilha)',
      isParcial,
      canRevertOfficial: Boolean(isAssinado && off && forceSys)
    };
  }
  if (off) {
    return { s1: Number(off.n), s2: Number(off.a), s3: Number(off.x), main: Number(off.n), source: 'Oficial 2026 (Acervo)', isFrozenOfficial: isAssinado, isParcial: false };
  }
  const fb = (typeof SMM_SGQ_ID_OFFICIAL_SEED === 'object' && SMM_SGQ_ID_OFFICIAL_SEED?.[indKey]?.[`${ciclo}|${triNum}_FALLBACK`])
    ? SMM_SGQ_ID_OFFICIAL_SEED[indKey][`${ciclo}|${triNum}_FALLBACK`] : null;
  if (fb) {
    return { s1: Number(fb.n), s2: Number(fb.a), s3: Number(fb.x), main: Number(fb.n), source: 'Histórico 4TRIM2026 (Pasta Sub Moura)', isParcial: false };
  }
  return { s1: null, s2: null, s3: null, main: null, source: 'Sem registros diários', isParcial: false };
}

function resolverTrimestreEfetivoIndicadorSMM(indKey, cicloAno, triFinalNum) {
  let y = Number(cicloAno);
  let t = Number(triFinalNum);
  if (indKey === 'IGSC') {
    for (let steps = 0; steps < 6; steps++) {
      const pt = obterPontoTrimestreIndicadorSMM('IGSC', y, 4);
      if (pt && pt.main !== null && pt.main !== undefined && Number.isFinite(Number(pt.main))) {
        return { effectiveCiclo: y, effectiveTri: 4, recuou: steps > 0 };
      }
      y -= 1;
    }
    return { effectiveCiclo: Number(cicloAno), effectiveTri: 4, recuou: false };
  }
  for (let steps = 0; steps < 8; steps++) {
    const pt = obterPontoTrimestreIndicadorSMM(indKey, y, t);
    if (pt && pt.main !== null && pt.main !== undefined && Number.isFinite(Number(pt.main))) {
      return { effectiveCiclo: y, effectiveTri: t, recuou: steps > 0 };
    }
    t -= 1;
    if (t < 1) { t = 4; y -= 1; }
  }
  return { effectiveCiclo: Number(cicloAno), effectiveTri: Number(triFinalNum), recuou: false };
}

function obterSerie4TrimestresIndicadorSMM(indKey, cicloAno, triFinalNum) {
  const indCfg = obterIndicadorOficialComMetaSMM(indKey);
  const reqCiclo = Number(cicloAno);
  const reqTri = Number(triFinalNum);
  const { effectiveCiclo, effectiveTri, recuou } = resolverTrimestreEfetivoIndicadorSMM(indKey, reqCiclo, reqTri);
  if (indCfg.tipo === 'IGSC') {
    const anos = [effectiveCiclo - 3, effectiveCiclo - 2, effectiveCiclo - 1, effectiveCiclo];
    const points = anos.map(y => {
      const pt = obterPontoTrimestreIndicadorSMM('IGSC', y, 4);
      return { ciclo: y, tri: 4, label: String(y), ...pt };
    });
    const currentPt = points[points.length - 1] || { main: null, source: 'Sem dados' };
    return { indCfg, points, currentPt, requestedCiclo: reqCiclo, requestedTri: reqTri, effectiveCiclo, effectiveTri: 4, recuou };
  }
  const janelas = listarJanela4TrimestresSMM(effectiveCiclo, effectiveTri);
  const points = janelas.map(j => {
    const pt = obterPontoTrimestreIndicadorSMM(indKey, j.ciclo, j.tri);
    return {
      ciclo: j.ciclo,
      tri: j.tri,
      label: rotularTrimestreFichaIdSMM(indCfg.trimLabelStyle, j.ciclo, j.tri),
      ...pt
    };
  });
  const currentPt = points[points.length - 1] || { main: null, source: 'Sem dados' };
  return {
    indCfg,
    points,
    currentPt,
    requestedCiclo: reqCiclo,
    requestedTri: reqTri,
    effectiveCiclo,
    effectiveTri,
    recuou
  };
}

function obterTextosAnaliseFichaIdSMM(indKey, cicloAno, triNum) {
  const k = `${cicloAno}|${triNum}|${indKey}`;
  const raw = (typeof sectionData !== 'undefined' && sectionData?.sgqIdTexts?.[k]) ? sectionData.sgqIdTexts[k] : {};
  return {
    analise: raw.analise || 'x-x-x',
    causas: raw.causas || 'x-x-x',
    acoes: raw.acoes || 'x-x-x',
    andamento: raw.andamento || 'x-x-x'
  };
}

function renderizarGraficoIdCanvasDataUrlSMM(indCfg, points) {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 690;
  const ctx = canvas?.getContext ? canvas.getContext('2d') : null;
  if (!ctx) return '';

  // Fundo branco puro idêntico ao Calc
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const isItrec = indCfg.tipo === 'ITREC';
  const isIgsc = indCfg.tipo === 'IGSC';

  // Moldura externa sutil para ITREC e IGSC idêntica aos .odt oficiais
  if (isItrec || isIgsc) {
    ctx.strokeStyle = '#D1D5DB';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  }

  // Ramo fiel oficial: ITREC (ITREC-4TRI 2026)
  if (isItrec) {
    const lastPt = points[points.length - 1];
    const tituloItrec = lastPt ? `ITREC-${lastPt.tri}TRI ${lastPt.ciclo}` : 'ITREC';
    const padL = 108;
    const padR = 46;
    const padT = 92;
    const padB = 64;
    const plotW = canvas.width - padL - padR;
    const plotH = canvas.height - padT - padB;

    ctx.fillStyle = '#111111';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tituloItrec, canvas.width / 2, 42);

    const minValItrec = (points.some(pt => pt.s1 != null && Number(pt.s1) < 80) || indCfg.metaPct < 80) ? 0 : 80;
    const spanPct = 100 - minValItrec;
    const stepPct = minValItrec === 80 ? 5 : 10;
    const yPctPx = pVal => padT + plotH - ((Math.max(minValItrec, Math.min(100, Number(pVal))) - minValItrec) / (spanPct || 1)) * plotH;

    ctx.lineWidth = 1.4;
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let p = minValItrec; p <= 100; p += stepPct) {
      const y = yPctPx(p);
      ctx.strokeStyle = '#B3B3B3';
      ctx.beginPath();
      ctx.moveTo(padL - 6, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
      ctx.fillStyle = '#222222';
      ctx.fillText(`${p}%`, padL - 14, y);
    }

    // Caixa do plot fechada à esquerda e direita
    ctx.strokeStyle = '#B3B3B3';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(padL, padT, plotW, plotH);

    const nCats = points.length || 4;
    const catW = plotW / nCats;
    const barW = Math.min(116, catW * 0.44);

    // Ticks verticais curtos separando categorias no eixo X
    for (let i = 0; i <= nCats; i++) {
      const tx = padL + i * catW;
      ctx.strokeStyle = '#B3B3B3';
      ctx.beginPath();
      ctx.moveTo(tx, padT + plotH);
      ctx.lineTo(tx, padT + plotH + 8);
      ctx.stroke();
    }

    points.forEach((pt, idx) => {
      const cx = padL + idx * catW + catW / 2;
      const bx = cx - barW / 2;
      if (pt.s1 !== null && pt.s1 !== undefined && Number.isFinite(Number(pt.s1))) {
        const valNum = Number(pt.s1);
        const pct = Math.max(minValItrec, Math.min(100, valNum));
        const by = yPctPx(pct);
        const bh = Math.max(0, padT + plotH - by);
        ctx.fillStyle = '#004586';
        if (bh > 0) ctx.fillRect(bx, by, barW, bh);

        const lbl = Math.abs(valNum - Math.round(valNum)) < 0.05
          ? `${Math.round(valNum)}%`
          : `${valNum.toFixed(1).replace('.', ',')}%`;
        ctx.font = '20px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = '#333333';
        ctx.fillText(lbl, cx, Math.max(padT - 8, by - 7));
      }
      ctx.fillStyle = '#111111';
      ctx.font = 'bold 19px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(pt.label, cx, padT + plotH + 14);
    });

    // Linha vermelha da meta (ex.: 98%) sem legenda inferior
    const yMeta = yPctPx(indCfg.metaPct);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(padL, yMeta);
    ctx.lineTo(padL + plotW, yMeta);
    ctx.stroke();

    return canvas.toDataURL('image/png');
  }

  // Ramo fiel oficial: IGSC (sem título, empilhado Ótimo+Regular / Ruim, legenda à direita)
  if (isIgsc) {
    const padL = 94;
    const padR = 260;
    const padT = 44;
    const padB = 66;
    const plotW = canvas.width - padL - padR;
    const plotH = canvas.height - padT - padB;
    const yPctPx = pVal => padT + plotH - (Math.max(0, Math.min(100, Number(pVal))) / 100) * plotH;

    ctx.lineWidth = 1.4;
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let p = 0; p <= 100; p += 10) {
      const y = yPctPx(p);
      ctx.strokeStyle = '#B3B3B3';
      ctx.beginPath();
      ctx.moveTo(padL - 6, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
      ctx.fillStyle = '#444444';
      ctx.fillText(p === 0 ? '%' : `${p}%`, padL - 14, y);
    }

    // Moldura completa da área de plotagem
    ctx.strokeStyle = '#B3B3B3';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(padL, padT, plotW, plotH);

    const igscParamsCanvas = obterCriteriosFeidAtivosSMM('IGSC');
    const okLabel = igscParamsCanvas?.incluirRegularNoIndice === false ? 'Ótimo' : 'Ótimo + Regular';
    const nCats = points.length || 4;
    const catW = plotW / nCats;
    const barW = Math.min(106, catW * 0.46);

    for (let i = 0; i <= nCats; i++) {
      const tx = padL + i * catW;
      ctx.strokeStyle = '#B3B3B3';
      ctx.beginPath();
      ctx.moveTo(tx, padT + plotH);
      ctx.lineTo(tx, padT + plotH + 8);
      ctx.stroke();
    }

    points.forEach((pt, idx) => {
      const cx = padL + idx * catW + catW / 2;
      const xStart = cx - barW / 2;
      if (pt.s1 !== null && pt.s1 !== undefined && Number.isFinite(Number(pt.s1))) {
        const okRaw = Math.max(0, Math.min(100, Number(pt.s1)));
        const okDisp = Math.round(okRaw);
        const rmDisp = Math.max(0, 100 - okDisp);
        const yOk = yPctPx(okRaw);
        const hOk = Math.max(0, padT + plotH - yOk);
        const yTop = yPctPx(100);
        const hRm = Math.max(0, yOk - yTop);

        if (hOk > 0) {
          ctx.fillStyle = '#004586';
          ctx.fillRect(xStart, yOk, barW, hOk);
          ctx.font = 'bold 21px Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(`${okDisp}%`, cx, yOk + hOk / 2);
        }
        if (hRm > 0.5) {
          ctx.fillStyle = '#FF420E';
          ctx.fillRect(xStart, yTop, barW, hRm);
        }

        // Rótulo da parcela Ruim (exibe também 0% no topo da barra conforme oficial)
        ctx.font = 'bold 19px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lblRm = `${rmDisp}%`;
        if (rmDisp > 0 && hRm >= 22) {
          ctx.fillStyle = '#111111';
          ctx.fillText(lblRm, cx, yTop + hRm / 2);
        } else {
          const lyRm = yTop + Math.min(12, Math.max(0, hRm / 2));
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.88)';
          ctx.lineWidth = 4;
          ctx.lineJoin = 'round';
          ctx.strokeText(lblRm, cx, lyRm);
          ctx.fillStyle = '#111111';
          ctx.fillText(lblRm, cx, lyRm);
          ctx.restore();
        }
      }

      ctx.fillStyle = '#111111';
      ctx.font = 'bold 23px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(pt.label, cx, padT + plotH + 14);
    });

    // Linha vermelha da meta (90%) espessa sobre o gráfico
    const yMeta = yPctPx(indCfg.metaPct);
    ctx.strokeStyle = '#FF3B00';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(padL - 4, yMeta);
    ctx.lineTo(padL + plotW + 4, yMeta);
    ctx.stroke();

    // Legenda à DIREITA na ordem oficial: Ruim acima, Ótimo + Regular abaixo
    const lx = padL + plotW + 26;
    const lyBase = padT + plotH * 0.45;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '20px Arial, sans-serif';
    const igscLegend = [
      { color: '#FF420E', label: 'Ruim' },
      { color: '#004586', label: okLabel }
    ];
    igscLegend.forEach((item, i) => {
      const yy = lyBase + i * 38;
      ctx.fillStyle = item.color;
      ctx.fillRect(lx, yy - 8, 16, 16);
      ctx.fillStyle = '#111111';
      ctx.fillText(item.label, lx + 24, yy);
    });

    return canvas.toDataURL('image/png');
  }

  const hasTitle = Boolean(indCfg.chartTitle);
  const legendRight = indCfg.legendPos === 'right';
  const padL = 104;
  const padR = legendRight ? 265 : 44;
  const padT = hasTitle ? 86 : 68;
  const padB = legendRight ? 66 : 112;
  const plotW = canvas.width - padL - padR;
  const plotH = canvas.height - padT - padB;

  if (hasTitle) {
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 29px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(indCfg.chartTitle, canvas.width / 2, 42);
  }

  const spanPct = 100;
  const stepPct = 10;
  const yPctPx = pVal => padT + plotH - (Math.max(0, Math.min(100, Number(pVal))) / spanPct) * plotH;

  ctx.lineWidth = 1.4;
  ctx.font = '20px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let p = 0; p <= 100; p += stepPct) {
    const y = yPctPx(p);
    ctx.strokeStyle = p === 0 ? '#666666' : '#B3B3B3';
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    ctx.fillStyle = '#222222';
    ctx.fillText(`${p},0%`, padL - 12, y);
  }

  // Eixo Y esquerdo
  ctx.strokeStyle = '#666666';
  ctx.beginPath();
  ctx.moveTo(padL, padT);
  ctx.lineTo(padL, padT + plotH);
  ctx.stroke();

  const legendLabels = indCfg.seriesLabels;
  const colors = ['#004586', '#FF420E', '#FFD320'];
  const nSeries = indCfg.tipo === 'TRANSMISSAO' ? 3 : 2;
  const nCats = points.length || 4;
  const catW = plotW / nCats;
  const barW = nSeries === 3 ? Math.min(54, catW * 0.24) : Math.min(72, catW * 0.34);
  const gap = nSeries === 3 ? 8 : 6;
  const groupW = nSeries * barW + (nSeries - 1) * gap;

  points.forEach((pt, idx) => {
    const cx = padL + idx * catW + catW / 2;
    const xStart = cx - groupW / 2;
    const vals = nSeries === 3 ? [pt.s1, pt.s2, pt.s3] : [pt.s1, pt.s2];
    vals.forEach((v, sIdx) => {
      if (v === null || v === undefined || !Number.isFinite(Number(v))) return;
      const pct = Math.max(0, Math.min(100, Number(v)));
      const bx = xStart + sIdx * (barW + gap);
      const by = yPctPx(pct);
      const bh = Math.max(0, padT + plotH - by);
      ctx.fillStyle = colors[sIdx];
      if (bh > 0) ctx.fillRect(bx, by, barW, bh);

      ctx.font = nSeries === 3 ? 'bold 17px Arial, sans-serif' : 'bold 20px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const lbl = `${Number(v).toFixed(1).replace('.', ',')}%`;
      const ly = Math.max(padT - 8, bh > 1 ? (by - 6) : (padT + plotH - 5));
      ctx.save();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeText(lbl, bx + barW / 2, ly);
      ctx.fillStyle = '#111111';
      ctx.fillText(lbl, bx + barW / 2, ly);
      ctx.restore();
    });

    // Rótulo do eixo X
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(pt.label, cx, padT + plotH + 14);
  });

  // Linha vermelha oficial da meta
  const yMeta = yPctPx(indCfg.metaPct);
  ctx.strokeStyle = '#CC0000';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(padL, yMeta);
  ctx.lineTo(padL + plotW, yMeta);
  ctx.stroke();

  // Legenda fiel ao modelo
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '19px Arial, sans-serif';
  if (legendRight) {
    const lx = padL + plotW + 22;
    const lyBase = padT + plotH * 0.42;
    legendLabels.forEach((lbl, i) => {
      const yy = lyBase + i * 36;
      ctx.fillStyle = colors[i];
      ctx.fillRect(lx, yy - 8, 16, 16);
      ctx.fillStyle = '#111111';
      ctx.fillText(lbl, lx + 24, yy);
    });
  } else {
    const startX = padL + plotW * (legendLabels.length === 1 ? 0.36 : 0.25);
    const ly = canvas.height - 32;
    let curX = startX;
    legendLabels.forEach((lbl, i) => {
      ctx.fillStyle = colors[i];
      ctx.fillRect(curX, ly - 8, 16, 16);
      ctx.fillStyle = '#111111';
      ctx.fillText(lbl, curX + 24, ly);
      curX += ctx.measureText(lbl).width + 58;
    });
  }

  return canvas.toDataURL('image/png');
}

function formatarIndiceObtidoFichaIdSMM(indKey, val) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  if (indKey === 'ITREC') return `${Number(val).toFixed(2)}%`;
  if (indKey === 'IGSC') return `${Math.round(Number(val))}%`;
  return formatarPctBrSMM(val, indKey === 'IAAMT' ? 2 : 1);
}

function montarHtmlFichaIdOficialA4SMM(indKey, cicloAno, triNum, chartDataUrl = '') {
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  const cfg = obterCfgFichasIdSGQ();
  const { indCfg, points, currentPt, effectiveCiclo, effectiveTri } = obterSerie4TrimestresIndicadorSMM(indKey, cicloAno, triNum);
  const texts = obterTextosAnaliseFichaIdSMM(indKey, effectiveCiclo, effectiveTri);
  const chartUrl = chartDataUrl || renderizarGraficoIdCanvasDataUrlSMM(indCfg, points);
  const brasao = (typeof BRASAO_CHM_SGQ_DATA_URL === 'string' && BRASAO_CHM_SGQ_DATA_URL)
    ? BRASAO_CHM_SGQ_DATA_URL : ((typeof BRASAO_CH122_DATA_URL === 'string') ? BRASAO_CH122_DATA_URL : '');
  const selo = (typeof SELO_Q_SGQ_DATA_URL === 'string' && SELO_Q_SGQ_DATA_URL) ? SELO_Q_SGQ_DATA_URL : '';
  const dataTxt = formatarDataFichaIdExtensoAbrSMM(cfg.reportDateIso);
  const responsavelTxt = indCfg.responsavelFicha || cfg.responsavel;
  const idxObtidoTxt = formatarIndiceObtidoFichaIdSMM(indKey, currentPt?.main);

  return `
    <div class="sgq-id-print-page">
      <div style="display:grid;grid-template-columns:72px 1fr 78px;align-items:center;margin-bottom:14px;">
        <div style="text-align:left;">
          ${brasao ? `<img src="${brasao}" alt="Brasão CHM" style="height:64px;width:auto;" />` : ''}
        </div>
        <div style="text-align:center;font-family:'Liberation Sans',Arial,sans-serif;color:#000;line-height:1.32;">
          <div style="font-size:10.5pt;font-weight:700;">MARINHA DO BRASIL</div>
          <div style="font-size:10.5pt;font-weight:700;">CENTRO DE HIDROGRAFIA DA MARINHA</div>
          <div style="font-size:10.5pt;font-weight:400;margin-top:8px;">SISTEMA DE GESTÃO DA QUALIDADE</div>
        </div>
        <div style="text-align:right;">
          ${selo ? `<img src="${selo}" alt="Selo SGQ" style="height:66px;width:auto;" />` : ''}
        </div>
      </div>

      <table style="width:100%;border-collapse:collapse;font-family:'Liberation Sans',Arial,sans-serif;font-size:10pt;color:#000;margin-bottom:12px;">
        <tr><td style="border:1px solid #000;padding:4px 7px;">ASSUNTO: Apresentação dos Indicadores de Desempenho - ID</td></tr>
        <tr><td style="border:1px solid #000;padding:4px 7px;">NOME DO INDICADOR: ${esc(indCfg.nome)}</td></tr>
        <tr><td style="border:1px solid #000;padding:4px 7px;">SIGLA DO INDICADOR: ${esc(indCfg.sigla)}</td></tr>
        <tr><td style="border:1px solid #000;padding:4px 7px;">DATA: ${esc(dataTxt)}</td></tr>
        <tr><td style="border:1px solid #000;padding:4px 7px;">RESPONSÁVEL: ${esc(responsavelTxt)}</td></tr>
      </table>

      <table style="width:100%;border-collapse:collapse;font-family:'Liberation Sans',Arial,sans-serif;font-size:10pt;color:#000;margin-bottom:26px;">
        <tr>
          <td style="border:1px solid #000;padding:4px 7px;width:24%;">SUPERINTENDÊNCIA</td>
          <td style="border:1px solid #000;padding:4px 7px;width:15%;">DIVISÃO</td>
          <td style="border:1px solid #000;padding:4px 7px;width:32%;">META(S) DO INDICADOR</td>
          <td style="border:1px solid #000;padding:4px 7px;width:29%;">ÍNDICE OBTIDO</td>
        </tr>
        <tr>
          <td style="border:1px solid #000;padding:4px 7px;">${esc(cfg.superintendencia)}</td>
          <td style="border:1px solid #000;padding:4px 7px;">${esc(cfg.divisao)}</td>
          <td style="border:1px solid #000;padding:4px 7px;">${esc(indCfg.metaLabel)}</td>
          <td style="border:1px solid #000;padding:4px 7px;font-weight:700;">${esc(idxObtidoTxt)}</td>
        </tr>
        <tr>
          <td colspan="4" style="border:1px solid #000;padding:6px 8px;">
            <div style="margin-bottom:4px;">Gráfico:</div>
            <div style="text-align:center;">
              ${chartUrl ? `<img src="${chartUrl}" alt="Gráfico ${esc(indCfg.sigla)}" style="width:100%;max-width:16.2cm;height:auto;display:inline-block;" />` : ''}
            </div>
          </td>
        </tr>
        <tr><td colspan="4" style="border:1px solid #000;padding:4px 7px;">Análise Crítica: ${esc(texts.analise)}</td></tr>
        <tr><td colspan="4" style="border:1px solid #000;padding:4px 7px;">Causas: ${esc(texts.causas)}</td></tr>
        <tr><td colspan="4" style="border:1px solid #000;padding:4px 7px;">Ações Decorrentes (AP ou AC): ${esc(texts.acoes)}</td></tr>
        <tr><td colspan="4" style="border:1px solid #000;padding:4px 7px;">Andamento das Ações Anteriormente Propostas: ${esc(texts.andamento)}</td></tr>
      </table>

      <div style="text-align:center;font-family:'Liberation Sans',Arial,sans-serif;font-size:10.5pt;color:#000;line-height:1.38;margin-top:26px;">
        <div>${esc(cfg.signatoryName)}</div>
        <div>${esc(cfg.signatoryRank)}</div>
        <div>${esc(cfg.signatoryTitle)}</div>
      </div>
    </div>`;
}

function base64ParaUint8SMM(dataUrlOrB64) {
  const b64 = String(dataUrlOrB64 || '').includes(',') ? String(dataUrlOrB64).split(',')[1] : String(dataUrlOrB64 || '');
  if (!b64) return new Uint8Array(0);
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
  return new Uint8Array(0);
}

function gerarBlobOdtFichaIdNativoSMM(indKey, cicloAno, triNum, chartDataUrlOverride = '') {
  if (typeof gerarBlobZip !== 'function') throw new Error('gerarBlobZip indisponível');
  const enc = new TextEncoder();
  const now = new Date();
  const cfg = obterCfgFichasIdSGQ();
  const { indCfg, points, currentPt, effectiveCiclo, effectiveTri } = obterSerie4TrimestresIndicadorSMM(indKey, cicloAno, triNum);
  const texts = obterTextosAnaliseFichaIdSMM(indKey, effectiveCiclo, effectiveTri);
  const chartUrl = chartDataUrlOverride || renderizarGraficoIdCanvasDataUrlSMM(indCfg, points);
  const dataTxt = formatarDataFichaIdExtensoAbrSMM(cfg.reportDateIso);
  const responsavelTxt = indCfg.responsavelFicha || cfg.responsavel;
  const idxObtidoTxt = formatarIndiceObtidoFichaIdSMM(indKey, currentPt?.main);

  const brasaoBytes = base64ParaUint8SMM(typeof BRASAO_CHM_SGQ_DATA_URL === 'string' ? BRASAO_CHM_SGQ_DATA_URL : '');
  const seloBytes = base64ParaUint8SMM(typeof SELO_Q_SGQ_DATA_URL === 'string' ? SELO_Q_SGQ_DATA_URL : '');
  const chartBytes = base64ParaUint8SMM(chartUrl);

  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Liberation Sans" svg:font-family="&apos;Liberation Sans&apos;" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:styles>
    <style:style style:name="Standard" style:family="paragraph" style:class="text">
      <style:text-properties style:font-name="Liberation Sans" fo:font-size="10pt" fo:color="#000000"/>
    </style:style>
  </office:styles>
  <office:automatic-styles>
    <style:page-layout style:name="Mpm1">
      <style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="1.4cm" fo:margin-bottom="1.4cm" fo:margin-left="1.7cm" fo:margin-right="1.7cm"/>
      <style:header-style><style:header-footer-properties fo:min-height="2.5cm" fo:margin-bottom="0.3cm"/></style:header-style>
    </style:page-layout>
    <style:style style:name="HdrTbl" style:family="table"><style:table-properties style:width="17.6cm" table:align="center"/></style:style>
    <style:style style:name="HdrC1" style:family="table-column"><style:table-column-properties style:column-width="2.4cm"/></style:style>
    <style:style style:name="HdrC2" style:family="table-column"><style:table-column-properties style:column-width="12.8cm"/></style:style>
    <style:style style:name="HdrC3" style:family="table-column"><style:table-column-properties style:column-width="2.4cm"/></style:style>
    <style:style style:name="HdrCell" style:family="table-cell"><style:table-cell-properties fo:border="none" style:vertical-align="middle"/></style:style>
    <style:style style:name="HdrP" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="10.5pt" fo:font-weight="bold"/></style:style>
    <style:style style:name="HdrSub" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-top="0.22cm"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="10.5pt" fo:font-weight="normal"/></style:style>
    <style:style style:name="HdrRight" style:family="paragraph"><style:paragraph-properties fo:text-align="right"/></style:style>
    <style:style style:name="MfrImg" style:family="graphic"><style:graphic-properties style:horizontal-pos="center" style:vertical-pos="middle"/></style:style>
  </office:automatic-styles>
  <office:master-styles>
    <style:master-page style:name="Standard" style:page-layout-name="Mpm1">
      <style:header>
        <table:table table:name="HdrTbl" table:style-name="HdrTbl">
          <table:table-column table:style-name="HdrC1"/><table:table-column table:style-name="HdrC2"/><table:table-column table:style-name="HdrC3"/>
          <table:table-row>
            <table:table-cell table:style-name="HdrCell"><text:p>${brasaoBytes.length ? '<draw:frame draw:style-name="MfrImg" draw:name="BrasaoCHM" text:anchor-type="as-char" svg:width="1.25cm" svg:height="1.85cm"><draw:image xlink:href="Pictures/brasao_chm.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/></draw:frame>' : ''}</text:p></table:table-cell>
            <table:table-cell table:style-name="HdrCell"><text:p text:style-name="HdrP">MARINHA DO BRASIL</text:p><text:p text:style-name="HdrP">CENTRO DE HIDROGRAFIA DA MARINHA</text:p><text:p text:style-name="HdrSub">SISTEMA DE GESTÃO DA QUALIDADE</text:p></table:table-cell>
            <table:table-cell table:style-name="HdrCell"><text:p text:style-name="HdrRight">${seloBytes.length ? '<draw:frame draw:style-name="MfrImg" draw:name="SeloSGQ" text:anchor-type="as-char" svg:width="1.80cm" svg:height="1.80cm"><draw:image xlink:href="Pictures/selo_sgq.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/></draw:frame>' : ''}</text:p></table:table-cell>
          </table:table-row>
        </table:table>
      </style:header>
    </style:master-page>
  </office:master-styles>
</office:document-styles>`;

  const t1Rows = [
    `ASSUNTO: Apresentação dos Indicadores de Desempenho - ID`,
    `NOME DO INDICADOR: ${indCfg.nome}`,
    `SIGLA DO INDICADOR: ${indCfg.sigla}`,
    `DATA: ${dataTxt}`,
    `RESPONSÁVEL: ${responsavelTxt}`
  ].map(line => `<table:table-row><table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">${escapeXmlOdfSMM(line)}</text:p></table:table-cell></table:table-row>`).join('');

  const t2FootRows = [
    `Análise Crítica: ${texts.analise}`,
    `Causas: ${texts.causas}`,
    `Ações Decorrentes (AP ou AC): ${texts.acoes}`,
    `Andamento das Ações Anteriormente Propostas: ${texts.andamento}`
  ].map(line => `<table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PBox">${escapeXmlOdfSMM(line)}</text:p></table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>`).join('');

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Liberation Sans" svg:font-family="&apos;Liberation Sans&apos;" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:automatic-styles>
    <style:style style:name="TblFull" style:family="table"><style:table-properties style:width="17.6cm" table:align="center" table:border-model="collapsing"/></style:style>
    <style:style style:name="C176" style:family="table-column"><style:table-column-properties style:column-width="17.6cm"/></style:style>
    <style:style style:name="C4Col1" style:family="table-column"><style:table-column-properties style:column-width="4.2cm"/></style:style>
    <style:style style:name="C4Col2" style:family="table-column"><style:table-column-properties style:column-width="2.6cm"/></style:style>
    <style:style style:name="C4Col3" style:family="table-column"><style:table-column-properties style:column-width="5.6cm"/></style:style>
    <style:style style:name="C4Col4" style:family="table-column"><style:table-column-properties style:column-width="5.2cm"/></style:style>
    <style:style style:name="CeBox" style:family="table-cell"><style:table-cell-properties fo:border="0.06pt solid #000000" fo:padding-top="0.08cm" fo:padding-bottom="0.08cm" fo:padding-left="0.18cm" fo:padding-right="0.18cm" style:vertical-align="middle"/></style:style>
    <style:style style:name="PBox" style:family="paragraph"><style:text-properties style:font-name="Liberation Sans" fo:font-size="10pt" fo:color="#000000"/></style:style>
    <style:style style:name="PBoxBold" style:family="paragraph"><style:text-properties style:font-name="Liberation Sans" fo:font-size="10pt" fo:font-weight="bold" fo:color="#000000"/></style:style>
    <style:style style:name="PGraf" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-top="0.08cm" fo:margin-bottom="0.08cm"/></style:style>
    <style:style style:name="PSpacer" style:family="paragraph"><style:paragraph-properties fo:margin-top="0.15cm" fo:margin-bottom="0.15cm"/></style:style>
    <style:style style:name="PSign" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="10.5pt" fo:color="#000000"/></style:style>
    <style:style style:name="FrChart" style:family="graphic"><style:graphic-properties style:horizontal-pos="center"/></style:style>
  </office:automatic-styles>
  <office:body>
    <office:text>
      <table:table table:name="Tabela1" table:style-name="TblFull">
        <table:table-column table:style-name="C176"/>
        ${t1Rows}
      </table:table>
      <text:p text:style-name="PSpacer"/>
      <table:table table:name="Tabela2" table:style-name="TblFull">
        <table:table-column table:style-name="C4Col1"/>
        <table:table-column table:style-name="C4Col2"/>
        <table:table-column table:style-name="C4Col3"/>
        <table:table-column table:style-name="C4Col4"/>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">SUPERINTENDÊNCIA</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">DIVISÃO</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">META(S) DO INDICADOR</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">ÍNDICE OBTIDO</text:p></table:table-cell>
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">${escapeXmlOdfSMM(cfg.superintendencia)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">${escapeXmlOdfSMM(cfg.divisao)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBox">${escapeXmlOdfSMM(indCfg.metaLabel)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PBoxBold">${escapeXmlOdfSMM(idxObtidoTxt)}</text:p></table:table-cell>
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox" table:number-columns-spanned="4">
            <text:p text:style-name="PBox">Gráfico:</text:p>
            <text:p text:style-name="PGraf">${chartBytes.length ? '<draw:frame draw:style-name="FrChart" draw:name="GraficoID" text:anchor-type="as-char" svg:width="15.8cm" svg:height="9.08cm"><draw:image xlink:href="Pictures/grafico_id.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/></draw:frame>' : ''}</text:p>
          </table:table-cell>
          <table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/>
        </table:table-row>
        ${t2FootRows}
      </table:table>
      <text:p text:style-name="PSpacer"/>
      <text:p text:style-name="PSpacer"/>
      <text:p text:style-name="PSign">${escapeXmlOdfSMM(cfg.signatoryName)}</text:p>
      <text:p text:style-name="PSign">${escapeXmlOdfSMM(cfg.signatoryRank)}</text:p>
      <text:p text:style-name="PSign">${escapeXmlOdfSMM(cfg.signatoryTitle)}</text:p>
    </office:text>
  </office:body>
</office:document-content>`;

  const manifestEntries = [
    `<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>`,
    `<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="settings.xml" manifest:media-type="text/xml"/>`
  ];
  const docSlugOdt = indCfg.tipo === 'IGSC'
    ? `${indCfg.fileSlug}_${effectiveCiclo}`
    : `${indCfg.fileSlug}_${effectiveTri}TRIM${effectiveCiclo}`;
  const metaXml = typeof gerarMetaXmlOdfSMM === 'function'
    ? gerarMetaXmlOdfSMM(docSlugOdt)
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:meta/></office:document-meta>`;
  const settingsXml = typeof gerarSettingsXmlOdfSMM === 'function'
    ? gerarSettingsXmlOdfSMM()
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-settings xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:settings/></office:document-settings>`;
  const entries = [
    { path: 'mimetype', bytes: enc.encode('application/vnd.oasis.opendocument.text'), date: now },
    { path: 'content.xml', bytes: enc.encode(contentXml), date: now },
    { path: 'styles.xml', bytes: enc.encode(stylesXml), date: now },
    { path: 'meta.xml', bytes: enc.encode(metaXml), date: now },
    { path: 'settings.xml', bytes: enc.encode(settingsXml), date: now }
  ];
  if (brasaoBytes.length) {
    entries.push({ path: 'Pictures/brasao_chm.png', bytes: brasaoBytes, date: now });
    manifestEntries.push(`<manifest:file-entry manifest:full-path="Pictures/brasao_chm.png" manifest:media-type="image/png"/>`);
  }
  if (seloBytes.length) {
    entries.push({ path: 'Pictures/selo_sgq.png', bytes: seloBytes, date: now });
    manifestEntries.push(`<manifest:file-entry manifest:full-path="Pictures/selo_sgq.png" manifest:media-type="image/png"/>`);
  }
  if (chartBytes.length) {
    entries.push({ path: 'Pictures/grafico_id.png', bytes: chartBytes, date: now });
    manifestEntries.push(`<manifest:file-entry manifest:full-path="Pictures/grafico_id.png" manifest:media-type="image/png"/>`);
  }
  const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  ${manifestEntries.join('\n  ')}
</manifest:manifest>`;
  entries.push({ path: 'META-INF/manifest.xml', bytes: enc.encode(manifestXml), date: now });

  const zipBlob = gerarBlobZip(entries);
  return new Blob([zipBlob], { type: 'application/vnd.oasis.opendocument.text' });
}

async function baixarFichaIdOdtSMM(indKey, cicloAno, triNum) {
  try {
    if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
      await garantirSubMouraSeedCarregadoSMM();
    }
    const serie = obterSerie4TrimestresIndicadorSMM(indKey, cicloAno, triNum);
    const indCfg = serie.indCfg;
    const blob = gerarBlobOdtFichaIdNativoSMM(indKey, cicloAno, triNum);
    const nome = indCfg.tipo === 'IGSC'
      ? `${indCfg.fileSlug}_${serie.effectiveCiclo}.odt`
      : `${indCfg.fileSlug}_${serie.effectiveTri}TRIM${serie.effectiveCiclo}.odt`;
    let ok = false;
    if (typeof baixarBlobGenerico === 'function') ok = baixarBlobGenerico(nome, blob);
    else {
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); } catch (e) {} try { URL.revokeObjectURL(u); } catch (e) {} }, 4000);
      ok = true;
    }
    if (ok && typeof mostrarToast === 'function') mostrarToast(`📝 Ficha ${nome} gerada em .ODT!`);
  } catch (err) {
    if (typeof mostrarToast === 'function') mostrarToast('❌ Erro ao gerar ficha .ODT: ' + (err?.message || err));
  }
}

async function baixarPacote6FichasIdZipOdtSMM(cicloAno, triNum) {
  if (typeof gerarBlobZip !== 'function') return;
  try {
    if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
      await garantirSubMouraSeedCarregadoSMM();
    }
    const now = new Date();
    const entries = [];
    for (let i = 0; i < SMM_SGQ_INDICADORES_OFICIAIS.length; i++) {
      const ind = SMM_SGQ_INDICADORES_OFICIAIS[i];
      const serie = obterSerie4TrimestresIndicadorSMM(ind.key, cicloAno, triNum);
      const odtBlob = gerarBlobOdtFichaIdNativoSMM(ind.key, cicloAno, triNum);
      const bytes = new Uint8Array(await odtBlob.arrayBuffer());
      const fName = ind.tipo === 'IGSC'
        ? `${ind.fileSlug}_${serie.effectiveCiclo}.odt`
        : `${ind.fileSlug}_${serie.effectiveTri}TRIM${serie.effectiveCiclo}.odt`;
      entries.push({ path: fName, bytes, date: now });
    }
    const zip = gerarBlobZip(entries);
    const zipName = `SGQ_FICHAS_ID_${triNum}TRIM${cicloAno}.zip`;
    let ok = false;
    if (typeof baixarBlobGenerico === 'function') ok = baixarBlobGenerico(zipName, zip);
    else {
      const u = URL.createObjectURL(zip);
      const a = document.createElement('a'); a.href = u; a.download = zipName; document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); } catch (e) {} try { URL.revokeObjectURL(u); } catch (e) {} }, 4000);
      ok = true;
    }
    if (ok && typeof mostrarToast === 'function') mostrarToast(`📦 Pacote ${zipName} com as ${entries.length} .ODT baixado!`);
  } catch (err) {
    if (typeof mostrarToast === 'function') mostrarToast('❌ Erro ao gerar pacote .ZIP/.ODT: ' + (err?.message || err));
  }
}

async function imprimirFichaIdOficialA4SMM(indKey, cicloAno, triNum) {
  if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
    await garantirSubMouraSeedCarregadoSMM();
  }
  const pa = document.getElementById('printArea');
  if (!pa) return;
  pa.classList.remove('is-multipage-print');
  pa.innerHTML = montarHtmlFichaIdOficialA4SMM(indKey, cicloAno, triNum);
  setTimeout(() => { window.print(); }, 60);
}

// -----------------------------------------------------------------------------
// 5B. GERADOR FIEL DE FEID OFICIAL (2 PÁGINAS A4 + PDF + .ODT EDITÁVEL SIGAD)
// -----------------------------------------------------------------------------
function _nl2brEscFeidV55(str) {
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  return esc(str || '').replace(/\r?\n/g, '<br/>');
}

function montarHtmlFeidOficialA4V55(feidKey, opts = {}) {
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  const fk = resolverChaveFeidV55(feidKey);
  const f = opts?.feidOverride
    ? normalizarFeidItemV55(fk, opts.feidOverride)
    : obterFeidAtivaV55(fk);
  const p = f.params || {};
  const metaTxt = Number.isInteger(Number(p.metaPct)) ? String(p.metaPct) : String(p.metaPct).replace('.', ',');
  const form = montarFormulaQuantificacaoFeidV55(f);
  const crit = montarTabelaCriteriosFeidV55(f);
  const isSinglePage = Boolean(f.singlePage || fk === 'ITREC' || fk === 'IGSC');

  const formulaHtml = form.isCustom
    ? `<div class="feid-formula-box">${_nl2brEscFeidV55(form.textoCompleto)}</div>`
    : `<div class="feid-formula-box">
        <span class="feid-formula-lhs">${esc(form.lhs)} =</span>
        <span class="feid-frac">
          <span class="feid-frac-num">${esc(form.numerador)}</span>
          <span class="feid-frac-den">${esc(form.denominador)}</span>
        </span>
        <span class="feid-formula-mult">${esc(form.mult)}</span>
      </div>`;

  const critTblHtml = (!f.ocultarTabelaCriterios && !isSinglePage && crit.rows.length) ? `
    <table class="feid-crit-table">
      <thead>
        <tr>
          <th style="width:28%;"></th>
          ${crit.headers.map(h => `<th>${esc(h)}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${crit.rows.map(r => `<tr>
          <td class="feid-crit-var">${_nl2brEscFeidV55(r.variavel)}</td>
          <td>${_nl2brEscFeidV55(r.correto)}</td>
          <td>${_nl2brEscFeidV55(r.aceitavel)}</td>
          <td>${_nl2brEscFeidV55(r.incorreto)}</td>
        </tr>`).join('')}
      </tbody>
    </table>` : '';

  const signSealHtml = f.chefeAssinadoDigitalmente
    ? `<div class="feid-digital-seal">ASSINADO DIGITALMENTE</div>`
    : '';

  if (isSinglePage) {
    const refTop = f.cabecalhoRef || `(FEID nº ${f.numeroControle}, do CH-10..........................................................................)`;
    return `
      <div class="sgq-id-print-page feid-print-page feid-single-page">
        <div class="feid-top-ref">${esc(refTop)}</div>
        <div class="feid-top-dash"></div>
        <div class="feid-doc-header">
          <div class="feid-doc-org">${esc(f.orgao)}</div>
          <div class="feid-doc-om">${esc(f.om)}</div>
          <div class="feid-doc-div">${esc(f.divisao)}</div>
        </div>

        <div class="feid-ctrl-row">
          <div class="feid-ctrl-box">
            <div class="feid-ctrl-lbl">Nº de controle</div>
            <div class="feid-ctrl-val">${esc(f.numeroControle)}</div>
          </div>
        </div>

        <table class="feid-main-table">
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Título (nome do indicador):</div>
              <div class="feid-val">${_nl2brEscFeidV55(f.titulo)}</div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Propósito (para que o indicador se destina):</div>
              <div class="feid-val">${_nl2brEscFeidV55(f.proposito)}</div>
            </td>
          </tr>
          <tr class="feid-4col-row">
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Abreviatura:</div>
              <div class="feid-val">${esc(f.abreviatura)}</div>
            </td>
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Unidade de medida:</div>
              <div class="feid-val">${esc(f.unidade)}</div>
            </td>
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Periodicidade:</div>
              <div class="feid-val">${esc(f.periodicidade)}</div>
            </td>
            <td style="width:25%;text-align:center;">
              <div class="feid-lbl">Data:</div>
              <div class="feid-val">${esc(f.dataEmissao)}</div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Quantificação do indicador (cálculo expresso por uma relação matemática):</div>
              ${formulaHtml}
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Fonte dos dados (onde foram obtidos os dados):</div>
              <div class="feid-val">${_nl2brEscFeidV55(f.fonteDados)}</div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Processo (onde se aplica):</div>
              <div class="feid-val">${_nl2brEscFeidV55(f.processo)}</div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Meta (valor desejável a ser atingido):</div>
              <div class="feid-val">${esc(f.abreviatura)} ≥ ${esc(metaTxt)} %</div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Critério para desdobramento da meta (tabela com subníveis para a meta, se aplicável):</div>
              <div class="feid-val">${_nl2brEscFeidV55(f.criterioDesdobramento)}</div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Metodologia de análise (metodologia adotada para a análise dos dados ou resultados):</div>
              <div class="feid-val">${_nl2brEscFeidV55(f.metodologiaIntro)}</div>
              ${f.metodologiaNotas ? `<div class="feid-val" style="margin-top:4px;">${_nl2brEscFeidV55(f.metodologiaNotas)}</div>` : ''}
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Público-alvo (pessoas ou setores que utilizam os resultados):</div>
              <div class="feid-val">${_nl2brEscFeidV55(f.publicoAlvo)}</div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Responsável pelo indicador:</div>
              <div class="feid-val">${_nl2brEscFeidV55(f.responsavel)}</div>
            </td>
          </tr>
          <tr>
            <td colspan="4">
              <div class="feid-lbl">Observações:</div>
              <div class="feid-val">${_nl2brEscFeidV55(f.observacoes)}</div>
            </td>
          </tr>
          <tr>
            <td colspan="2" style="width:52%;vertical-align:top;">
              <div class="feid-lbl">Assinatura do proponente:</div>
              <div class="feid-sign-box">
                <div>${esc(f.proponenteNome)}</div>
                <div>${esc(f.proponentePosto)}</div>
                <div>${_nl2brEscFeidV55(f.proponenteCargo)}</div>
              </div>
            </td>
            <td colspan="2" style="width:48%;vertical-align:top;">
              <div class="feid-lbl">Data: <span style="font-weight:400;">${esc(f.proponenteData)}</span></div>
            </td>
          </tr>
          <tr>
            <td colspan="2" style="width:52%;vertical-align:top;">
              <div class="feid-lbl">Assinatura do Chefe Imediato:</div>
              <div class="feid-sign-box">
                <div><strong>${esc(f.chefeNome)}</strong></div>
                <div>${esc(f.chefePosto)}</div>
                <div>${_nl2brEscFeidV55(f.chefeCargo)}</div>
                ${signSealHtml}
              </div>
            </td>
            <td colspan="2" style="width:48%;vertical-align:top;">
              <div class="feid-lbl">Data: <span style="font-weight:400;">${esc(f.chefeData)}</span></div>
            </td>
          </tr>
          <tr>
            <td colspan="4" style="vertical-align:top;">
              <div class="feid-lbl">Observações do Chefe Imediato:</div>
              ${f.observacoesChefe ? `<div class="feid-val">${_nl2brEscFeidV55(f.observacoesChefe)}</div>` : ''}
            </td>
          </tr>
        </table>

        <div class="feid-page-foot">1 de 1</div>
      </div>`;
  }

  return `
    <div class="sgq-id-print-page feid-print-page">
      <div class="feid-doc-header">
        <div class="feid-doc-org">${esc(f.orgao)}</div>
        <div class="feid-doc-om">${esc(f.om)}</div>
        <div class="feid-doc-div">${esc(f.divisao)}</div>
      </div>

      <div class="feid-ctrl-row">
        <div class="feid-ctrl-box">
          <div class="feid-ctrl-lbl">Nº de controle</div>
          <div class="feid-ctrl-val">${esc(f.numeroControle)}</div>
        </div>
      </div>

      <table class="feid-main-table">
        <tr>
          <td colspan="4">
            <div class="feid-lbl">Título: (nome do indicador)</div>
            <div class="feid-val">${_nl2brEscFeidV55(f.titulo)}</div>
          </td>
        </tr>
        <tr>
          <td colspan="4">
            <div class="feid-lbl">Propósito: (para que o indicador se destina)</div>
            <div class="feid-val">${_nl2brEscFeidV55(f.proposito)}</div>
          </td>
        </tr>
        <tr class="feid-4col-row">
          <td style="width:25%;text-align:center;">
            <div class="feid-lbl">Abreviatura:</div>
            <div class="feid-val">${esc(f.abreviatura)}</div>
          </td>
          <td style="width:25%;text-align:center;">
            <div class="feid-lbl">Unidade de medida:</div>
            <div class="feid-val">${esc(f.unidade)}</div>
          </td>
          <td style="width:25%;text-align:center;">
            <div class="feid-lbl">Periodicidade:</div>
            <div class="feid-val">${esc(f.periodicidade)}</div>
          </td>
          <td style="width:25%;text-align:center;">
            <div class="feid-lbl">Data:</div>
            <div class="feid-val">${esc(f.dataEmissao)}</div>
          </td>
        </tr>
        <tr>
          <td colspan="4">
            <div class="feid-lbl">Quantificação do indicador: (cálculo expresso por uma relação matemática)</div>
            ${formulaHtml}
          </td>
        </tr>
        <tr>
          <td colspan="4">
            <div class="feid-lbl">Fonte dos dados: (onde foram obtidos os dados):</div>
            <div class="feid-val">${_nl2brEscFeidV55(f.fonteDados)}</div>
          </td>
        </tr>
        <tr>
          <td colspan="4">
            <div class="feid-lbl">Processo (onde se aplica):</div>
            <div class="feid-val">${_nl2brEscFeidV55(f.processo)}</div>
          </td>
        </tr>
        <tr>
          <td colspan="4">
            <div class="feid-lbl">Meta (valor desejável a ser atingido):</div>
            <div class="feid-val">${esc(f.abreviatura)} ≥ ${esc(metaTxt)} %</div>
          </td>
        </tr>
        <tr>
          <td colspan="4">
            <div class="feid-lbl">Critério para desdobramento da meta: (tabela com subníveis para a meta, se aplicável):</div>
            <div class="feid-val">${_nl2brEscFeidV55(f.criterioDesdobramento)}</div>
          </td>
        </tr>
        <tr>
          <td colspan="4">
            <div class="feid-lbl">Metodologia de análise (metodologia adotada para a análise dos dados ou resultados):</div>
            <div class="feid-val">${_nl2brEscFeidV55(f.metodologiaIntro)}</div>
            ${critTblHtml}
            ${f.metodologiaNotas ? `<div class="feid-val" style="margin-top:8px;">${_nl2brEscFeidV55(f.metodologiaNotas)}</div>` : ''}
            ${f.caminhoServidor ? `<div class="feid-val" style="margin-top:8px;">${_nl2brEscFeidV55(f.caminhoServidor)}</div>` : ''}
          </td>
        </tr>
      </table>

      <div class="feid-page-foot">1 de 2</div>
    </div>

    <div class="sgq-id-print-page feid-print-page feid-print-page-break">
      <div class="feid-anexo-top">Anexo a FEID ${esc(f.numeroControle)}</div>

      <table class="feid-main-table">
        <tr>
          <td colspan="2">
            <div class="feid-lbl">Público-alvo: (pessoas ou setores que utilizam os resultados)</div>
            <div class="feid-val">${_nl2brEscFeidV55(f.publicoAlvo)}</div>
          </td>
        </tr>
        <tr>
          <td colspan="2">
            <div class="feid-lbl">Responsável pelo indicador:</div>
            <div class="feid-val">${_nl2brEscFeidV55(f.responsavel)}</div>
          </td>
        </tr>
        <tr>
          <td colspan="2">
            <div class="feid-lbl">Observações:</div>
            <div class="feid-val">${_nl2brEscFeidV55(f.observacoes)}</div>
          </td>
        </tr>
        <tr>
          <td style="width:52%;height:118px;vertical-align:top;">
            <div class="feid-lbl">Assinatura do proponente:</div>
            <div class="feid-sign-box">
              <div>${esc(f.proponenteNome)}</div>
              <div>${esc(f.proponentePosto)}</div>
              <div>${_nl2brEscFeidV55(f.proponenteCargo)}</div>
            </div>
          </td>
          <td style="width:48%;vertical-align:top;">
            <div class="feid-lbl">Data: <span style="font-weight:400;">${esc(f.proponenteData)}</span></div>
          </td>
        </tr>
        <tr>
          <td style="width:52%;height:126px;vertical-align:top;">
            <div class="feid-lbl">Assinatura do Chefe Imediato:</div>
            <div class="feid-sign-box">
              <div><strong>${esc(f.chefeNome)}</strong></div>
              <div>${esc(f.chefePosto)}</div>
              <div>${_nl2brEscFeidV55(f.chefeCargo)}</div>
              ${signSealHtml}
            </div>
          </td>
          <td style="width:48%;vertical-align:top;">
            <div class="feid-lbl">Data: <span style="font-weight:400;">${esc(f.chefeData)}</span></div>
          </td>
        </tr>
        <tr>
          <td colspan="2" style="height:44px;vertical-align:top;">
            <div class="feid-lbl">Observações do Chefe Imediato:</div>
            ${f.observacoesChefe ? `<div class="feid-val">${_nl2brEscFeidV55(f.observacoesChefe)}</div>` : ''}
          </td>
        </tr>
      </table>

      <div class="feid-page-foot" style="margin-top:24px;">2 de 2</div>
    </div>`;
}

function gerarBlobOdtFeidNativoV55(feidKey, feidOverride = null) {
  if (typeof gerarBlobZip !== 'function') throw new Error('gerarBlobZip indisponível');
  const enc = new TextEncoder();
  const now = new Date();
  const fk = resolverChaveFeidV55(feidKey);
  const f = feidOverride ? normalizarFeidItemV55(fk, feidOverride) : obterFeidAtivaV55(fk);
  const p = f.params || {};
  const metaTxt = Number.isInteger(Number(p.metaPct)) ? String(p.metaPct) : String(p.metaPct).replace('.', ',');
  const form = montarFormulaQuantificacaoFeidV55(f);
  const crit = montarTabelaCriteriosFeidV55(f);
  const isSinglePage = Boolean(f.singlePage || fk === 'ITREC' || fk === 'IGSC');
  const escX = s => escapeXmlOdfSMM(s);
  const linesToParas = (txt, stName = 'PVal') => String(txt || '').split(/\r?\n/).map(ln => `<text:p text:style-name="${stName}">${escX(ln)}</text:p>`).join('');

  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Liberation Sans" svg:font-family="&apos;Liberation Sans&apos;" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:styles>
    <style:style style:name="Standard" style:family="paragraph" style:class="text">
      <style:text-properties style:font-name="Liberation Sans" fo:font-size="${isSinglePage ? '9pt' : '10pt'}" fo:color="#000000"/>
    </style:style>
  </office:styles>
  <office:automatic-styles>
    <style:page-layout style:name="MpmFeid">
      <style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="${isSinglePage ? '1.1cm' : '1.5cm'}" fo:margin-bottom="${isSinglePage ? '1.1cm' : '1.5cm'}" fo:margin-left="${isSinglePage ? '1.5cm' : '1.8cm'}" fo:margin-right="${isSinglePage ? '1.5cm' : '1.8cm'}"/>
    </style:page-layout>
  </office:automatic-styles>
  <office:master-styles>
    <style:master-page style:name="Standard" style:page-layout-name="MpmFeid"/>
  </office:master-styles>
</office:document-styles>`;

  const formulaOdt = form.isCustom
    ? linesToParas(form.textoCompleto, 'PForm')
    : `<text:p text:style-name="PForm">${escX(form.lhs)} = (${escX(form.numerador)}) / (${escX(form.denominador)}) ${escX(form.mult)}</text:p>`;

  const critOdt = (!f.ocultarTabelaCriterios && !isSinglePage && crit.rows.length) ? `
    <table:table table:name="TblCrit" table:style-name="TblSub">
      <table:table-column table:style-name="CSub1"/><table:table-column table:style-name="CSub2"/><table:table-column table:style-name="CSub2"/><table:table-column table:style-name="CSub2"/>
      <table:table-row>
        <table:table-cell table:style-name="CeClean"><text:p text:style-name="PValBold"/></table:table-cell>
        ${crit.headers.map(h => `<table:table-cell table:style-name="CeClean"><text:p text:style-name="PValCenterBold">${escX(h)}</text:p></table:table-cell>`).join('')}
      </table:table-row>
      ${crit.rows.map(r => `<table:table-row>
        <table:table-cell table:style-name="CeClean">${linesToParas(r.variavel, 'PValCenterBold')}</table:table-cell>
        <table:table-cell table:style-name="CeClean">${linesToParas(r.correto, 'PValCenter')}</table:table-cell>
        <table:table-cell table:style-name="CeClean">${linesToParas(r.aceitavel, 'PValCenter')}</table:table-cell>
        <table:table-cell table:style-name="CeClean">${linesToParas(r.incorreto, 'PValCenter')}</table:table-cell>
      </table:table-row>`).join('')}
    </table:table>` : '';

  const singleRefLine = f.cabecalhoRef || `(FEID nº ${f.numeroControle}, do CH-10..........................................................................)`;
  const singleBodyOdt = `
      <text:p text:style-name="PRefTop">${escX(singleRefLine)}</text:p>
      <text:p text:style-name="PDash">------------------------------------------------------------------------------------------------------------------------------------------------------------</text:p>
      <text:p text:style-name="PHdr">${escX(f.orgao)}</text:p>
      <text:p text:style-name="PHdr">${escX(f.om)}</text:p>
      <text:p text:style-name="PHdr">${escX(f.divisao)}</text:p>
      <table:table table:name="TblCtrl" table:style-name="TblCtrl">
        <table:table-column table:style-name="CCtrl"/>
        <table:table-row><table:table-cell table:style-name="CeBox"><text:p text:style-name="PValCenterBold">Nº de controle</text:p><text:p text:style-name="PValCenter">${escX(f.numeroControle)}</text:p></table:table-cell></table:table-row>
      </table:table>
      <table:table table:name="TblFeidSingle" table:style-name="TblMain">
        <table:table-column table:style-name="C4"/><table:table-column table:style-name="C4"/><table:table-column table:style-name="C4"/><table:table-column table:style-name="C4"/>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Título (nome do indicador):</text:p>${linesToParas(f.titulo)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Propósito (para que o indicador se destina):</text:p>${linesToParas(f.proposito)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PValCenterBold">Abreviatura:</text:p><text:p text:style-name="PValCenter">${escX(f.abreviatura)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PValCenterBold">Unidade de medida:</text:p><text:p text:style-name="PValCenter">${escX(f.unidade)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PValCenterBold">Periodicidade:</text:p><text:p text:style-name="PValCenter">${escX(f.periodicidade)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PValCenterBold">Data:</text:p><text:p text:style-name="PValCenter">${escX(f.dataEmissao)}</text:p></table:table-cell>
        </table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Quantificação do indicador (cálculo expresso por uma relação matemática):</text:p>${formulaOdt}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Fonte dos dados (onde foram obtidos os dados):</text:p>${linesToParas(f.fonteDados)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Processo (onde se aplica):</text:p>${linesToParas(f.processo)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Meta (valor desejável a ser atingido):</text:p><text:p text:style-name="PVal">${escX(f.abreviatura)} ≥ ${escX(metaTxt)} %</text:p></table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Critério para desdobramento da meta (tabela com subníveis para a meta, se aplicável):</text:p>${linesToParas(f.criterioDesdobramento)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Metodologia de análise (metodologia adotada para a análise dos dados ou resultados):</text:p>${linesToParas(f.metodologiaIntro)}${f.metodologiaNotas ? linesToParas(f.metodologiaNotas) : ''}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Público-alvo (pessoas ou setores que utilizam os resultados):</text:p>${linesToParas(f.publicoAlvo)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Responsável pelo indicador:</text:p>${linesToParas(f.responsavel)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Observações:</text:p>${f.observacoes ? linesToParas(f.observacoes) : '<text:p text:style-name="PVal"/>'}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox" table:number-columns-spanned="2"><text:p text:style-name="PLbl">Assinatura do proponente:</text:p><text:p text:style-name="PValCenter">${escX(f.proponenteNome)}</text:p><text:p text:style-name="PValCenter">${escX(f.proponentePosto)}</text:p>${linesToParas(f.proponenteCargo, 'PValCenter')}</table:table-cell><table:covered-table-cell/>
          <table:table-cell table:style-name="CeBox" table:number-columns-spanned="2"><text:p text:style-name="PLbl">Data: ${escX(f.proponenteData)}</text:p></table:table-cell><table:covered-table-cell/>
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox" table:number-columns-spanned="2"><text:p text:style-name="PLbl">Assinatura do Chefe Imediato:</text:p><text:p text:style-name="PValCenterBold">${escX(f.chefeNome)}</text:p><text:p text:style-name="PValCenter">${escX(f.chefePosto)}</text:p>${linesToParas(f.chefeCargo, 'PValCenter')}${f.chefeAssinadoDigitalmente ? '<text:p text:style-name="PValCenterBold">[ASSINADO DIGITALMENTE]</text:p>' : ''}</table:table-cell><table:covered-table-cell/>
          <table:table-cell table:style-name="CeBox" table:number-columns-spanned="2"><text:p text:style-name="PLbl">Data: ${escX(f.chefeData)}</text:p></table:table-cell><table:covered-table-cell/>
        </table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Observações do Chefe Imediato:</text:p>${f.observacoesChefe ? linesToParas(f.observacoesChefe) : '<text:p text:style-name="PVal"/>'}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
      </table:table>
      <text:p text:style-name="PFoot">1 de 1</text:p>`;

  const multiBodyOdt = `
      <text:p text:style-name="PHdr">${escX(f.orgao)}</text:p>
      <text:p text:style-name="PHdr">${escX(f.om)}</text:p>
      <text:p text:style-name="PHdr">${escX(f.divisao)}</text:p>
      <table:table table:name="TblCtrl" table:style-name="TblCtrl">
        <table:table-column table:style-name="CCtrl"/>
        <table:table-row><table:table-cell table:style-name="CeBox"><text:p text:style-name="PValCenterBold">Nº de controle</text:p><text:p text:style-name="PValCenter">${escX(f.numeroControle)}</text:p></table:table-cell></table:table-row>
      </table:table>
      <table:table table:name="TblFeidP1" table:style-name="TblMain">
        <table:table-column table:style-name="C4"/><table:table-column table:style-name="C4"/><table:table-column table:style-name="C4"/><table:table-column table:style-name="C4"/>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Título: (nome do indicador)</text:p>${linesToParas(f.titulo)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Propósito: (para que o indicador se destina)</text:p>${linesToParas(f.proposito)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PValCenterBold">Abreviatura:</text:p><text:p text:style-name="PValCenter">${escX(f.abreviatura)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PValCenterBold">Unidade de medida:</text:p><text:p text:style-name="PValCenter">${escX(f.unidade)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PValCenterBold">Periodicidade:</text:p><text:p text:style-name="PValCenter">${escX(f.periodicidade)}</text:p></table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PValCenterBold">Data:</text:p><text:p text:style-name="PValCenter">${escX(f.dataEmissao)}</text:p></table:table-cell>
        </table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Quantificação do indicador: (cálculo expresso por uma relação matemática)</text:p>${formulaOdt}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Fonte dos dados: (onde foram obtidos os dados):</text:p>${linesToParas(f.fonteDados)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Processo (onde se aplica):</text:p>${linesToParas(f.processo)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Meta (valor desejável a ser atingido):</text:p><text:p text:style-name="PVal">${escX(f.abreviatura)} ≥ ${escX(metaTxt)} %</text:p></table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Critério para desdobramento da meta: (tabela com subníveis para a meta, se aplicável):</text:p>${linesToParas(f.criterioDesdobramento)}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="4"><text:p text:style-name="PLbl">Metodologia de análise (metodologia adotada para a análise dos dados ou resultados):</text:p>${linesToParas(f.metodologiaIntro)}${critOdt}${f.metodologiaNotas ? linesToParas(f.metodologiaNotas) : ''}${f.caminhoServidor ? linesToParas(f.caminhoServidor) : ''}</table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>
      </table:table>
      <text:p text:style-name="PFoot">1 de 2</text:p>

      <text:p text:style-name="PBreak">Anexo a FEID ${escX(f.numeroControle)}</text:p>
      <table:table table:name="TblFeidP2" table:style-name="TblMain">
        <table:table-column table:style-name="C2A"/><table:table-column table:style-name="C2B"/>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="2"><text:p text:style-name="PLbl">Público-alvo: (pessoas ou setores que utilizam os resultados)</text:p>${linesToParas(f.publicoAlvo)}</table:table-cell><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="2"><text:p text:style-name="PLbl">Responsável pelo indicador:</text:p>${linesToParas(f.responsavel)}</table:table-cell><table:covered-table-cell/></table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="2"><text:p text:style-name="PLbl">Observações:</text:p>${linesToParas(f.observacoes)}</table:table-cell><table:covered-table-cell/></table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PLbl">Assinatura do proponente:</text:p><text:p text:style-name="PValCenter">${escX(f.proponenteNome)}</text:p><text:p text:style-name="PValCenter">${escX(f.proponentePosto)}</text:p>${linesToParas(f.proponenteCargo, 'PValCenter')}</table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PLbl">Data: ${escX(f.proponenteData)}</text:p></table:table-cell>
        </table:table-row>
        <table:table-row>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PLbl">Assinatura do Chefe Imediato:</text:p><text:p text:style-name="PValCenterBold">${escX(f.chefeNome)}</text:p><text:p text:style-name="PValCenter">${escX(f.chefePosto)}</text:p>${linesToParas(f.chefeCargo, 'PValCenter')}${f.chefeAssinadoDigitalmente ? '<text:p text:style-name="PValCenterBold">[ASSINADO DIGITALMENTE]</text:p>' : ''}</table:table-cell>
          <table:table-cell table:style-name="CeBox"><text:p text:style-name="PLbl">Data: ${escX(f.chefeData)}</text:p></table:table-cell>
        </table:table-row>
        <table:table-row><table:table-cell table:style-name="CeBox" table:number-columns-spanned="2"><text:p text:style-name="PLbl">Observações do Chefe Imediato:</text:p>${f.observacoesChefe ? linesToParas(f.observacoesChefe) : '<text:p text:style-name="PVal"/>'}</table:table-cell><table:covered-table-cell/></table:table-row>
      </table:table>
      <text:p text:style-name="PFoot">2 de 2</text:p>`;

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:font-face-decls>
    <style:font-face style:name="Liberation Sans" svg:font-family="&apos;Liberation Sans&apos;" style:font-family-generic="swiss" style:font-pitch="variable"/>
  </office:font-face-decls>
  <office:automatic-styles>
    <style:style style:name="TblMain" style:family="table"><style:table-properties style:width="17.8cm" table:align="center" table:border-model="collapsing"/></style:style>
    <style:style style:name="TblCtrl" style:family="table"><style:table-properties style:width="4.2cm" table:align="right" table:border-model="collapsing"/></style:style>
    <style:style style:name="TblSub" style:family="table"><style:table-properties style:width="16.4cm" table:align="center" table:border-model="collapsing"/></style:style>
    <style:style style:name="C4" style:family="table-column"><style:table-column-properties style:column-width="4.45cm"/></style:style>
    <style:style style:name="C2A" style:family="table-column"><style:table-column-properties style:column-width="9.1cm"/></style:style>
    <style:style style:name="C2B" style:family="table-column"><style:table-column-properties style:column-width="8.7cm"/></style:style>
    <style:style style:name="CCtrl" style:family="table-column"><style:table-column-properties style:column-width="4.2cm"/></style:style>
    <style:style style:name="CSub1" style:family="table-column"><style:table-column-properties style:column-width="4.4cm"/></style:style>
    <style:style style:name="CSub2" style:family="table-column"><style:table-column-properties style:column-width="4.0cm"/></style:style>
    <style:style style:name="CeBox" style:family="table-cell"><style:table-cell-properties fo:border="0.5pt solid #000000" fo:padding="${isSinglePage ? '0.09cm' : '0.14cm'}" style:vertical-align="top"/></style:style>
    <style:style style:name="CeClean" style:family="table-cell"><style:table-cell-properties fo:border="none" fo:padding="0.08cm" style:vertical-align="middle"/></style:style>
    <style:style style:name="PRefTop" style:family="paragraph"><style:paragraph-properties fo:margin-bottom="0.06cm"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="9pt"/></style:style>
    <style:style style:name="PDash" style:family="paragraph"><style:paragraph-properties fo:margin-bottom="0.12cm"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="7.5pt"/></style:style>
    <style:style style:name="PHdr" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="${isSinglePage ? '10pt' : '11pt'}" fo:font-weight="bold"/></style:style>
    <style:style style:name="PLbl" style:family="paragraph"><style:text-properties style:font-name="Liberation Sans" fo:font-size="${isSinglePage ? '8.5pt' : '9.5pt'}" fo:font-weight="bold"/></style:style>
    <style:style style:name="PVal" style:family="paragraph"><style:text-properties style:font-name="Liberation Sans" fo:font-size="${isSinglePage ? '8.5pt' : '9.5pt'}"/></style:style>
    <style:style style:name="PValBold" style:family="paragraph"><style:text-properties style:font-name="Liberation Sans" fo:font-size="${isSinglePage ? '8.5pt' : '9.5pt'}" fo:font-weight="bold"/></style:style>
    <style:style style:name="PValCenter" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="${isSinglePage ? '8.5pt' : '9.5pt'}"/></style:style>
    <style:style style:name="PValCenterBold" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="${isSinglePage ? '8.5pt' : '9.5pt'}" fo:font-weight="bold"/></style:style>
    <style:style style:name="PForm" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-top="${isSinglePage ? '0.08cm' : '0.15cm'}" fo:margin-bottom="${isSinglePage ? '0.08cm' : '0.15cm'}"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="${isSinglePage ? '8.5pt' : '9.5pt'}"/></style:style>
    <style:style style:name="PRight" style:family="paragraph"><style:paragraph-properties fo:text-align="right" fo:margin-bottom="0.15cm"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="9.5pt"/></style:style>
    <style:style style:name="PFoot" style:family="paragraph"><style:paragraph-properties fo:text-align="center" fo:margin-top="${isSinglePage ? '0.14cm' : '0.25cm'}"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="9pt"/></style:style>
    <style:style style:name="PBreak" style:family="paragraph"><style:paragraph-properties fo:break-before="page" fo:text-align="right" fo:margin-bottom="0.2cm"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="9.5pt"/></style:style>
  </office:automatic-styles>
  <office:body>
    <office:text>
      ${isSinglePage ? singleBodyOdt : multiBodyOdt}
    </office:text>
  </office:body>
</office:document-content>`;

  const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="settings.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`;

  const metaXml = typeof gerarMetaXmlOdfSMM === 'function'
    ? gerarMetaXmlOdfSMM(`FEID_${fk}_${f.numeroControle}`)
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:meta/></office:document-meta>`;
  const settingsXml = typeof gerarSettingsXmlOdfSMM === 'function'
    ? gerarSettingsXmlOdfSMM()
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-settings xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:settings/></office:document-settings>`;

  const zipBlob = gerarBlobZip([
    { path: 'mimetype', bytes: enc.encode('application/vnd.oasis.opendocument.text'), date: now },
    { path: 'content.xml', bytes: enc.encode(contentXml), date: now },
    { path: 'styles.xml', bytes: enc.encode(stylesXml), date: now },
    { path: 'meta.xml', bytes: enc.encode(metaXml), date: now },
    { path: 'settings.xml', bytes: enc.encode(settingsXml), date: now },
    { path: 'META-INF/manifest.xml', bytes: enc.encode(manifestXml), date: now }
  ]);
  return new Blob([zipBlob], { type: 'application/vnd.oasis.opendocument.text' });
}

function baixarFeidOdtV55(feidKey, feidOverride = null) {
  try {
    const fk = resolverChaveFeidV55(feidKey);
    const f = feidOverride ? normalizarFeidItemV55(fk, feidOverride) : obterFeidAtivaV55(fk);
    const ctrlSlug = String(f.numeroControle || fk).replace(/[^a-zA-Z0-9_-]+/g, '-');
    const nome = `FEID_${fk}_${ctrlSlug}_Rev${f.revisionNumber}.odt`;
    const blob = gerarBlobOdtFeidNativoV55(fk, f);
    if (typeof baixarBlobGenerico === 'function') baixarBlobGenerico(nome, blob);
    else {
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); } catch (_) {} try { URL.revokeObjectURL(u); } catch (_) {} }, 4000);
    }
    return true;
  } catch (err) {
    if (typeof mostrarToast === 'function') mostrarToast('❌ Erro ao gerar FEID .ODT: ' + (err?.message || err), 'error');
    return false;
  }
}

function imprimirFeidOficialA4V55(feidKey, feidOverride = null) {
  const pa = document.getElementById('printArea');
  if (!pa) return;
  pa.classList.add('is-multipage-print');
  pa.innerHTML = montarHtmlFeidOficialA4V55(feidKey, { feidOverride });
  setTimeout(() => { window.print(); }, 60);
}

function abrirPreviaFeidOficialA4V55(feidKey, feidOverride = null, extraTag = '') {
  const fk = resolverChaveFeidV55(feidKey);
  const f = feidOverride ? normalizarFeidItemV55(fk, feidOverride) : obterFeidAtivaV55(fk);
  window.__smmFeidPreviewOverrideV55 = feidOverride ? _cloneObjFeidV55(f) : null;
  const zoomPctId = obterZoomSubMouraV54();
  const isSinglePage = Boolean(f.singlePage || fk === 'ITREC' || fk === 'IGSC');
  const tit = `📜 FEID ${fk} (${f.numeroControle}) • Rev.${f.revisionNumber}${extraTag ? ' — ' + extraTag : ''} — Prévia A4 (${isSinglePage ? '1 página' : '2 páginas'})`;
  const tEl = document.getElementById('sgqIdPreviewTitle');
  const bEl = document.getElementById('sgqIdPreviewBody');
  const fEl = document.getElementById('sgqIdPreviewFoot');
  if (tEl) tEl.textContent = tit;
  if (bEl) bEl.innerHTML = montarHtmlFeidOficialA4V55(fk, { feidOverride });
  if (fEl) {
    fEl.innerHTML = `
      <div style="display:inline-flex;align-items:center;gap:4px;margin-right:auto;" title="Ajustar zoom visual da prévia">
        <button type="button" class="btn btn-xs" style="padding:2px 8px;font-weight:800;" onclick="ajustarZoomSubMouraV54(-15)">A−</button>
        <button id="sgqIdZoomPctLblV54" type="button" class="btn btn-xs btn-ghost mono" style="padding:2px 7px;" onclick="definirZoomSubMouraV54(100)">${zoomPctId}%</button>
        <button type="button" class="btn btn-xs" style="padding:2px 8px;font-weight:800;" onclick="ajustarZoomSubMouraV54(15)">A+</button>
      </div>
      <button type="button" class="btn" onclick="fecharModal('sgqIdPreviewBackdrop')">Fechar</button>
      <button type="button" class="btn btn-info" onclick="baixarFeidOdtV55('${fk}', window.__smmFeidPreviewOverrideV55 || null)">📝 Baixar .ODT (Editável / SIGAD)</button>
      <button type="button" class="btn btn-primary" style="font-weight:800;" onclick="imprimirFeidOficialA4V55('${fk}', window.__smmFeidPreviewOverrideV55 || null)">🖨️ Imprimir / Salvar PDF A4</button>`;
  }
  document.getElementById('sgqIdPreviewBackdrop')?.classList.add('open');
  aplicarZoomPreviaFichaIdV54();
}

async function imprimirPacote6FichasIdA4SMM(cicloAno, triNum) {
  if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
    await garantirSubMouraSeedCarregadoSMM();
  }
  const pa = document.getElementById('printArea');
  if (!pa) return;
  pa.classList.add('is-multipage-print');
  pa.innerHTML = SMM_SGQ_INDICADORES_OFICIAIS.map(ind => montarHtmlFichaIdOficialA4SMM(ind.key, cicloAno, triNum)).join('');
  setTimeout(() => { window.print(); }, 80);
}

async function abrirPreviaFichaIdOficialSMM(indKey, cicloAno, triNum) {
  if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
    await garantirSubMouraSeedCarregadoSMM();
  }
  const def = (!Number.isFinite(Number(cicloAno)) || Number(triNum) < 1 || Number(triNum) > 4)
    ? detectarCicloTriSgqPadraoSMM()
    : null;
  const anoUse = def ? def.ciclo : Number(cicloAno);
  const triUse = def ? def.tri : Number(triNum);
  const { indCfg, effectiveCiclo, effectiveTri, recuou } = obterSerie4TrimestresIndicadorSMM(indKey, anoUse, triUse);
  const recBadge = recuou
    ? (indCfg.tipo === 'IGSC' ? ` (Recuo auto → ${effectiveCiclo})` : ` (Recuo auto → ${effectiveTri}TRIM${effectiveCiclo})`)
    : '';
  const slugTit = indCfg.tipo === 'IGSC' ? `${indCfg.fileSlug}_${effectiveCiclo}` : `${indCfg.fileSlug}_${effectiveTri}TRIM${effectiveCiclo}`;
  const zoomPctId = obterZoomSubMouraV54();
  document.getElementById('sgqIdPreviewTitle').textContent = `📄 ${slugTit} — Prévia Fiel A4${recBadge}`;
  document.getElementById('sgqIdPreviewBody').innerHTML = montarHtmlFichaIdOficialA4SMM(indKey, anoUse, triUse);
  document.getElementById('sgqIdPreviewFoot').innerHTML = `
    <div style="display:inline-flex;align-items:center;gap:4px;margin-right:auto;" title="Ajustar zoom visual da prévia">
      <button type="button" class="btn btn-xs" style="padding:2px 8px;font-weight:800;" onclick="ajustarZoomSubMouraV54(-15)">A−</button>
      <button id="sgqIdZoomPctLblV54" type="button" class="btn btn-xs btn-ghost mono" style="padding:2px 7px;" onclick="definirZoomSubMouraV54(100)">${zoomPctId}%</button>
      <button type="button" class="btn btn-xs" style="padding:2px 8px;font-weight:800;" onclick="ajustarZoomSubMouraV54(15)">A+</button>
    </div>
    <button type="button" class="btn" onclick="fecharModal('sgqIdPreviewBackdrop')">Fechar</button>
    <button type="button" class="btn btn-info" onclick="baixarFichaIdOdtSMM('${indKey}', ${anoUse}, ${triUse})">📝 Baixar .ODT (Editável)</button>
    <button type="button" class="btn btn-primary" style="font-weight:800;" onclick="imprimirFichaIdOficialA4SMM('${indKey}', ${anoUse}, ${triUse})">🖨️ Imprimir / Salvar PDF A4</button>`;
  document.getElementById('sgqIdPreviewBackdrop')?.classList.add('open');
  aplicarZoomPreviaFichaIdV54();
}

// -----------------------------------------------------------------------------
// 6. PAINEL DE APRESENTAÇÃO TRIMESTRAL NO PAINEL COMANDO
// -----------------------------------------------------------------------------
function abrirApresentacaoSgqNoComando() {
  const bd = document.getElementById('sgqFichasIdModalV55');
  if (bd) {
    bd.classList.add('open');
    if (typeof decorarModaisExpansiveisV53 === 'function') decorarModaisExpansiveisV53(bd);
    renderizarCentralApresentacaoSgqSubMoura('sgqFichasIdModalBodyV55');
    return;
  }
  if (!document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
    if (typeof abrirWorkspaceSecao === 'function') abrirWorkspaceSecao();
  }
  if (typeof trocarSubAbaSecao === 'function') trocarSubAbaSecao('comando');
  if (typeof trocarSubPainelComando === 'function') trocarSubPainelComando('apresentacao');
}

function salvarCfgFichaIdSMM(field, val) {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!sectionData.sgqIdConfig || typeof sectionData.sgqIdConfig !== 'object') sectionData.sgqIdConfig = {};
  sectionData.sgqIdConfig[field] = field === 'signatoryName' ? String(val || '').trim().toUpperCase() : String(val || '').trim();
  if (typeof salvarDadosSecaoNuvem === 'function') salvarDadosSecaoNuvem();
}

function salvarTextoAnaliseFichaIdSMM(indKey, cicloAno, triNum, field, val) {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!sectionData.sgqIdTexts || typeof sectionData.sgqIdTexts !== 'object') sectionData.sgqIdTexts = {};
  const k = `${cicloAno}|${triNum}|${indKey}`;
  if (!sectionData.sgqIdTexts[k]) sectionData.sgqIdTexts[k] = {};
  sectionData.sgqIdTexts[k][field] = String(val || '').trim() || 'x-x-x';
  if (typeof salvarDadosSecaoNuvem === 'function') salvarDadosSecaoNuvem();
}

function salvarOverrideFichaIdSMM(indKey, cicloAno, triNum, rawVal) {
  if (typeof sectionData === 'undefined' || !sectionData) return;
  if (!sectionData.sgqIdOverrides || typeof sectionData.sgqIdOverrides !== 'object') sectionData.sgqIdOverrides = {};
  if (!sectionData.sgqIdOverrides[indKey]) sectionData.sgqIdOverrides[indKey] = {};
  const seedKey = indKey === 'IGSC' ? String(cicloAno) : `${cicloAno}|${triNum}`;
  const clean = String(rawVal || '').trim().replace('%', '').replace(',', '.');
  if (!clean) {
    delete sectionData.sgqIdOverrides[indKey][seedKey];
  } else {
    const num = Math.max(0, Math.min(100, Number(clean)));
    if (!Number.isFinite(num)) return;
    if (indKey.startsWith('ITRMET_')) {
      sectionData.sgqIdOverrides[indKey][seedKey] = { n: Number(num.toFixed(1)), a: Number((100 - num).toFixed(1)), x: 0.0 };
    } else if (indKey === 'ITREC' || indKey === 'IATEND') {
      sectionData.sgqIdOverrides[indKey][seedKey] = { p: Number(num.toFixed(1)) };
    } else if (indKey === 'IGSC') {
      sectionData.sgqIdOverrides[indKey][seedKey] = { ok: Number(num.toFixed(1)) };
    } else {
      sectionData.sgqIdOverrides[indKey][seedKey] = { c: Number(num.toFixed(1)) };
    }
  }
  if (typeof salvarDadosSecaoNuvem === 'function') salvarDadosSecaoNuvem();
  renderizarCentralApresentacaoSgqSubMoura();
  if (indKey === 'ITREC' || indKey === 'IATEND' || indKey === 'IGSC') {
    if (typeof renderizarGraficosSgq === 'function' && document.getElementById('secSubGraficos')?.classList.contains('active')) {
      renderizarGraficosSgq();
    }
    if (typeof renderizarEstatisticasAtendimento === 'function' && document.getElementById('secSubAtendimento')?.classList.contains('active')) {
      renderizarEstatisticasAtendimento();
    }
    if (typeof renderizarPainelComando === 'function' && document.getElementById('secSubComando')?.classList.contains('active')) {
      renderizarPainelComando();
    }
  }
}

function detectarCicloTriSgqPadraoSMM() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  let curCiclo = y;
  let curTri = 4;
  if (m === 12) { curCiclo = y + 1; curTri = 1; }
  else if (m <= 2) { curCiclo = y; curTri = 1; }
  else if (m <= 5) { curCiclo = y; curTri = 2; }
  else if (m <= 8) { curCiclo = y; curTri = 3; }
  else { curCiclo = y; curTri = 4; }

  let cy = curCiclo;
  let ct = curTri;
  for (let steps = 0; steps < 8; steps++) {
    const ptAv = obterPontoTrimestreIndicadorSMM('IAAMT', cy, ct);
    const ptTx = obterPontoTrimestreIndicadorSMM('ITRMET_INMARSAT', cy, ct);
    if ((ptAv && ptAv.main != null) || (ptTx && ptTx.main != null)) {
      return { ciclo: cy, tri: ct };
    }
    ct -= 1;
    if (ct < 1) { ct = 4; cy -= 1; }
  }
  return m === 12 ? { ciclo: y, tri: 4 } : { ciclo: curCiclo, tri: curTri };
}

function renderizarCentralApresentacaoSgqSubMoura(targetId = 'sgqFichasIdModalBodyV55') {
  const box = document.getElementById(targetId)
    || document.getElementById('sgqFichasIdModalBodyV55')
    || document.getElementById('secCmdPanelApresentacao');
  if (!box) return;
  if (typeof sincronizarRespostasPesquisaAtendimentoV53 === 'function') {
    const nowSync = Date.now();
    if (!window._sgqPesqAutoSyncTs || (nowSync - window._sgqPesqAutoSyncTs) > 20000) {
      window._sgqPesqAutoSyncTs = nowSync;
      sincronizarRespostasPesquisaAtendimentoV53(true).catch(() => {});
    }
  }
  if (typeof SMM_SUBMOURA_TX_SEED === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
    box.innerHTML = `<div class="gov-card"><div class="empty-state" style="padding:26px;">⏳ Carregando histórico 2025–2026 e indicadores SGQ...</div></div>`;
    garantirSubMouraSeedCarregadoSMM().then(() => {
      if (document.getElementById('sgqFichasIdModalV55')?.classList.contains('open') || document.getElementById('sectionWorkspaceBackdrop')?.classList.contains('open')) {
        renderizarCentralApresentacaoSgqSubMoura(targetId);
      }
    });
    return;
  }
  const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s || ''));
  if (!sgqIdModalCiclo || !sgqIdModalTri) {
    const def = detectarCicloTriSgqPadraoSMM();
    sgqIdModalCiclo = def.ciclo;
    sgqIdModalTri = def.tri;
  }
  const cfg = obterCfgFichasIdSGQ();
  const years = Array.from(new Set([2025, 2026, 2027, new Date().getFullYear(), new Date().getFullYear() + 1, sgqIdModalCiclo])).sort();

  const cardsHtml = SMM_SGQ_INDICADORES_OFICIAIS.map(indRaw => {
    const ind = obterIndicadorOficialComMetaSMM(indRaw.key);
    const { points, currentPt, effectiveCiclo, effectiveTri, recuou } = obterSerie4TrimestresIndicadorSMM(ind.key, sgqIdModalCiclo, sgqIdModalTri);
    const val = currentPt?.main;
    const okMeta = val == null ? true : val >= ind.metaPct;
    const texts = obterTextosAnaliseFichaIdSMM(ind.key, effectiveCiclo, effectiveTri);
    const seedKeyReq = ind.tipo === 'IGSC' ? String(sgqIdModalCiclo) : `${sgqIdModalCiclo}|${sgqIdModalTri}`;
    const hasOvReq = Boolean(sectionData?.sgqIdOverrides?.[ind.key]?.[seedKeyReq]);
    const seriesBadges = points.map(p => `<span class="badge ${p.main != null && p.main < ind.metaPct ? 'badge-danger' : 'badge-muted'}" style="font-size:0.64rem;">${esc(p.label)}: <b>${formatarPctBrSMM(p.main, 1)}</b></span>`).join(' ');
    const recuoBanner = recuou
      ? `<div style="font-size:0.68rem;padding:4px 7px;border-radius:6px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.35);color:#bae6fd;">↩️ <b>${ind.tipo === 'IGSC' ? sgqIdModalCiclo : `${sgqIdModalTri}TRIM${sgqIdModalCiclo}`}</b> sem fechamento ainda → exibindo último ciclo completo (<b>${ind.tipo === 'IGSC' ? effectiveCiclo : `${effectiveTri}TRIM${effectiveCiclo}`}</b>). Ao lançar o dado ou "Ajuste %", avança sozinho.</div>`
      : '';
    const parcialBadge = currentPt?.isParcial
      ? ` <span class="badge badge-warn" style="font-size:0.60rem;">🟡 PARCIAL (atualiza todo dia)</span>`
      : '';
    const toggleFonteBtn = currentPt?.isFrozenOfficial && currentPt?.hasSystemAlt
      ? `<button type="button" class="btn btn-xs" style="padding:1px 6px;font-size:0.65rem;" onclick="alternarFonteOficialSistemaFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri})" title="Trocar este trimestre assinado pelo valor calculado pelas comparações do sistema">↻ Recalcular pelo sistema (${formatarPctBrSMM(currentPt.systemAltVal, 1)})</button>`
      : (currentPt?.canRevertOfficial
        ? `<button type="button" class="btn btn-xs btn-info" style="padding:1px 6px;font-size:0.65rem;" onclick="alternarFonteOficialSistemaFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri})" title="Restaurar o valor oficial dos PDFs assinados">🔒 Voltar ao Oficial</button>`
        : '');

    return `
      <div class="sgq-id-card ${!okMeta ? 'below-meta' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
          <div>
            <strong style="font-size:0.86rem;color:var(--accent);">${esc(ind.fileSlug)}${recuou ? ` <span class="badge badge-info" style="font-size:0.62rem;">${effectiveTri}T/${effectiveCiclo}</span>` : ''}${parcialBadge}</strong>
            <div style="font-size:0.71rem;color:var(--text-muted);">${esc(ind.nome)}</div>
          </div>
          <span class="badge ${val == null ? 'badge-muted' : (okMeta ? 'badge-success' : 'badge-danger')}" style="font-size:0.76rem;">
            ${formatarIndiceObtidoFichaIdSMM(ind.key, val)} <small style="opacity:0.85;">(${esc(ind.metaLabel)})</small>
          </span>
        </div>
        ${recuoBanner}
        <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">${seriesBadges}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;font-size:0.69rem;color:var(--text-muted);">
          <span style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">Origem: <b>${esc(currentPt?.source || '—')}</b> ${toggleFonteBtn}</span>
          <div style="display:inline-flex;align-items:center;gap:4px;">
            <span>Ajuste ${sgqIdModalTri}T%:</span>
            <input class="inline-input mono" style="width:76px;text-align:center;" type="text" value="${hasOvReq && !recuou && val != null ? String(val).replace('.', ',') : ''}" placeholder="${recuou ? `Lançar ${sgqIdModalTri}T` : 'Auto'}" onchange="salvarOverrideFichaIdSMM('${ind.key}', ${sgqIdModalCiclo}, ${sgqIdModalTri}, this.value)" title="Informe um percentual para o ${sgqIdModalTri}º TRI/${sgqIdModalCiclo} ou deixe em branco para cálculo automático" />
          </div>
        </div>
        ${!okMeta ? `<div style="font-size:0.71rem;padding:4px 7px;border-radius:6px;background:rgba(239,68,68,0.14);color:#fca5a5;">⚠️ Abaixo da meta (${esc(ind.metaLabel)}) — preencha Análise Crítica, Causas e AP/AC abaixo antes de assinar.</div>` : ''}
        <details style="font-size:0.72rem;" ${!okMeta ? 'open' : ''}>
          <summary style="cursor:pointer;font-weight:700;color:var(--text-muted);">✏️ Análise Crítica / Causas / AP ou AC — ${effectiveTri}TRIM${effectiveCiclo} (${texts.analise === 'x-x-x' ? 'padrão x-x-x' : 'preenchida'})</summary>
          <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px;">
            <div class="field"><label>Análise Crítica</label><input class="inline-input" type="text" value="${esc(texts.analise)}" onchange="salvarTextoAnaliseFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri}, 'analise', this.value)" /></div>
            <div class="field"><label>Causas</label><input class="inline-input" type="text" value="${esc(texts.causas)}" onchange="salvarTextoAnaliseFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri}, 'causas', this.value)" /></div>
            <div class="field"><label>Ações Decorrentes (AP ou AC)</label><input class="inline-input" type="text" value="${esc(texts.acoes)}" onchange="salvarTextoAnaliseFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri}, 'acoes', this.value)" /></div>
            <div class="field"><label>Andamento das Ações Anteriormente Propostas</label><input class="inline-input" type="text" value="${esc(texts.andamento)}" onchange="salvarTextoAnaliseFichaIdSMM('${ind.key}', ${effectiveCiclo}, ${effectiveTri}, 'andamento', this.value)" /></div>
          </div>
        </details>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:auto;padding-top:4px;border-top:1px solid var(--border);">
          <button type="button" class="btn btn-xs btn-info" onclick="abrirPreviaFichaIdOficialSMM('${ind.key}', ${sgqIdModalCiclo}, ${sgqIdModalTri})">👁️ Prévia Fiel A4</button>
          <button type="button" class="btn btn-xs btn-primary" onclick="imprimirFichaIdOficialA4SMM('${ind.key}', ${sgqIdModalCiclo}, ${sgqIdModalTri})">🖨️ PDF A4</button>
          <button type="button" class="btn btn-xs btn-success" onclick="baixarFichaIdOdtSMM('${ind.key}', ${sgqIdModalCiclo}, ${sgqIdModalTri})">📝 .ODT</button>
        </div>
      </div>`;
  }).join('');

  box.innerHTML = `
    <div class="gov-card" style="display:flex;flex-direction:column;gap:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div>
          <h4 style="margin:0;color:var(--accent);font-size:0.96rem;">📽️ Apresentação dos Indicadores de Desempenho - ID &amp; Planilhas do Sub</h4>
          <div style="font-size:0.75rem;color:var(--text-muted);margin-top:2px;">
            Geração fiel das <b>8 Fichas Oficiais SGQ (.PDF A4 / .ODT)</b> (incluindo <b>ITREC</b> e <b>IGSC — Atendimento CH-10</b>) integradas aos Gráficos SGQ e às <b>Planilhas SafetyNET e SafetyCast-Iridium (.ODS / .XLSX)</b>.
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-xs btn-primary" style="font-weight:800;" onclick="imprimirPacote6FichasIdA4SMM(${sgqIdModalCiclo}, ${sgqIdModalTri})">🖨️ Pacote 8 Fichas (PDF A4)</button>
          <button type="button" class="btn btn-xs btn-success" style="font-weight:800;" onclick="baixarPacote6FichasIdZipOdtSMM(${sgqIdModalCiclo}, ${sgqIdModalTri})">📦 Baixar 8 Fichas (.ZIP de .ODT)</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;background:var(--bg-subtle);border:1px solid var(--border);border-radius:8px;padding:9px;">
        <div class="field">
          <label>Ciclo / Ano</label>
          <select class="inline-input" onchange="sgqIdModalCiclo=Number(this.value);renderizarCentralApresentacaoSgqSubMoura()">
            ${years.map(y => `<option value="${y}" ${y === sgqIdModalCiclo ? 'selected' : ''}>${y}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Trimestre</label>
          <select class="inline-input" onchange="sgqIdModalTri=Number(this.value);renderizarCentralApresentacaoSgqSubMoura()">
            ${[1, 2, 3, 4].map(t => `<option value="${t}" ${t === sgqIdModalTri ? 'selected' : ''}>${t}º TRIM (${t}TRIM${sgqIdModalCiclo})</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Data da Ficha</label>
          <input class="inline-input" type="date" value="${esc(cfg.reportDateIso)}" onchange="salvarCfgFichaIdSMM('reportDateIso', this.value)" />
        </div>
        <div class="field">
          <label>Signatário (Nome)</label>
          <input class="inline-input" type="text" value="${esc(cfg.signatoryName)}" onchange="salvarCfgFichaIdSMM('signatoryName', this.value)" />
        </div>
        <div class="field">
          <label>Posto</label>
          <input class="inline-input" type="text" value="${esc(cfg.signatoryRank)}" onchange="salvarCfgFichaIdSMM('signatoryRank', this.value)" />
        </div>
        <div class="field">
          <label>Cargo / Função</label>
          <input class="inline-input" type="text" value="${esc(cfg.signatoryTitle)}" onchange="salvarCfgFichaIdSMM('signatoryTitle', this.value)" />
        </div>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:6px 9px;border-radius:8px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.32);">
        <span style="font-size:0.75rem;font-weight:800;color:#6ee7b7;">🛰️ Planilhas Automáticas do Serviço (SafetyNET &amp; Iridium):</span>
        <button type="button" class="btn btn-xs btn-info" onclick="abrirModalPlanilhasSubMoura('INMARSAT', ${sgqIdModalCiclo})">👁️ Abrir / Conferir Planilhas</button>
        <button type="button" class="btn btn-xs btn-success" onclick="baixarPlanilhaSubMouraOds('INMARSAT', ${sgqIdModalCiclo})">📗 SafetyNET ${sgqIdModalCiclo} (.ODS)</button>
        <button type="button" class="btn btn-xs btn-success" onclick="baixarPlanilhaSubMouraOds('IRIDIUM', ${sgqIdModalCiclo})">📗 SafetyCast-Iridium ${sgqIdModalCiclo} (.ODS)</button>
        <button type="button" class="btn btn-xs" onclick="trocarSubAbaSecao('graficos')">📊 Ir p/ Gráficos SGQ</button>
      </div>
    </div>

    <div class="sgq-id-grid">${cardsHtml}</div>`;
}

// -----------------------------------------------------------------------------
// 7. DOCUMENTO OFICIAL DA PAPELETA DE CAPACITAÇÃO (.ODT & VÍNCULO COM OS)
// -----------------------------------------------------------------------------
function encontrarOsVinculadaAPapeletaSMM(sh) {
  if (!sh || typeof adestData === 'undefined' || !Array.isArray(adestData?.orders)) return null;
  return adestData.orders.find(o => o && o.sheetId === sh.id)
    || adestData.orders.find(o => o && sh.personId && o.personId === sh.personId)
    || null;
}

function encontrarPapeletaVinculadaAOsSMM(order) {
  if (!order || typeof adestData === 'undefined' || !Array.isArray(adestData?.sheets)) return null;
  if (order.sheetId) {
    const exact = adestData.sheets.find(s => s && s.id === order.sheetId);
    if (exact) return exact;
  }
  if (order.personId) {
    return adestData.sheets.find(s => s && s.personId === order.personId) || null;
  }
  return null;
}

function gerarBlobOdtPapeletaSMM(sh) {
  if (!sh || typeof gerarBlobZip !== 'function') throw new Error('gerarBlobZip indisponível');
  const enc = new TextEncoder();
  const now = new Date();
  const osCfg = (typeof adestData !== 'undefined' && adestData?.osConfig) ? adestData.osConfig : {
    directorName: 'ALEXANDRE FONSECA DE AZEREDO',
    directorRank: 'Capitão de Mar e Guerra',
    directorTitle: 'Diretor',
    sectionHeadName: 'Fellipe ROMÃO Sousa Correia',
    sectionHeadRank: 'Capitão-Tenente (T)',
    sectionHeadTitle: 'Encarregado da Seção de Previsão'
  };
  const osVinc = encontrarOsVinculadaAOsSMM_Compat(sh);
  const items = Array.isArray(sh.items) ? sh.items : [];
  const isLeitura = it => /leitura|adestramento/i.test(String(it?.group || ''));
  const tarefas = items.filter(it => !isLeitura(it));
  const leituras = items.filter(it => isLeitura(it));
  const isBlank = String(sh.nomeGuerra || '').includes('____');
  const roleTitle = sh.roleName === 'Supervisor' ? 'Supervisor / Analista e Auxiliar do SMM' : `${sh.roleName || ''} do SMM`;
  const inicioTxt = sh.createdAt ? (typeof formatDateBR === 'function' ? formatDateBR(sh.createdAt.slice(0, 10)) : sh.createdAt.slice(0, 10)) : '___/___/_____';
  const milNome = isBlank ? 'MIL avaliado' : `${sh.rank || ''} ${sh.nomeGuerra || ''}`.trim();

  const brasaoBytes = base64ParaUint8SMM(typeof BRASAO_CHM_SGQ_DATA_URL === 'string' ? BRASAO_CHM_SGQ_DATA_URL : '');

  let lastGrp = '';
  const tarefasRowsXml = tarefas.map(it => {
    let grpRow = '';
    const g = String(it.group || '').trim();
    if (g && g !== lastGrp) {
      lastGrp = g;
      grpRow = `<table:table-row><table:table-cell table:style-name="CeGrp" table:number-columns-spanned="4"><text:p text:style-name="PBold">${escapeXmlOdfSMM(g.toUpperCase())}</text:p></table:table-cell><table:covered-table-cell/><table:covered-table-cell/><table:covered-table-cell/></table:table-row>`;
    }
    const sit = it.done ? 'APTO' : (isBlank ? '' : 'PENDENTE');
    const dtStr = it.date ? (typeof formatDateBR === 'function' ? formatDateBR(it.date) : it.date) : '';
    return `${grpRow}<table:table-row>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="P">${escapeXmlOdfSMM(it.text || '')}</text:p></table:table-cell>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="PCtr">${escapeXmlOdfSMM(sit)}</text:p></table:table-cell>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="PCtr">${escapeXmlOdfSMM(dtStr)}</text:p></table:table-cell>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="P">${escapeXmlOdfSMM(it.instructor || '')}</text:p></table:table-cell>
    </table:table-row>`;
  }).join('');

  const leitRowsXml = leituras.map(it => {
    const sit = it.done ? 'APTO' : (isBlank ? '' : 'PENDENTE');
    const dtStr = it.date ? (typeof formatDateBR === 'function' ? formatDateBR(it.date) : it.date) : '';
    return `<table:table-row>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="P">${escapeXmlOdfSMM(it.text || '')}</text:p></table:table-cell>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="PCtr">${escapeXmlOdfSMM(sit)}</text:p></table:table-cell>
      <table:table-cell table:style-name="Ce"><text:p text:style-name="PCtr">${escapeXmlOdfSMM(dtStr)}</text:p></table:table-cell>
    </table:table-row>`;
  }).join('');

  const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0">
  <office:styles><style:style style:name="Standard" style:family="paragraph"><style:text-properties style:font-name="Times New Roman" fo:font-size="9.5pt" fo:color="#000000"/></style:style></office:styles>
  <office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="1.3cm" fo:margin-bottom="1.3cm" fo:margin-left="1.5cm" fo:margin-right="1.5cm"/></style:page-layout></office:automatic-styles>
  <office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles>
</office:document-styles>`;

  const osRefLine = osVinc
    ? `<text:p text:style-name="PBold">Documento vinculado: Ordem de Serviço nº ${escapeXmlOdfSMM(osVinc.osNumber || '___')}/${escapeXmlOdfSMM(osVinc.osYear || new Date().getFullYear())}${osVinc.nup ? ` (NUP ${escapeXmlOdfSMM(osVinc.nup)})` : ''}</text:p>`
    : '';

  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2">
  <office:automatic-styles>
    <style:style style:name="Tbl" style:family="table"><style:table-properties style:width="18cm" table:align="center" table:border-model="collapsing"/></style:style>
    <style:style style:name="C1" style:family="table-column"><style:table-column-properties style:column-width="10.2cm"/></style:style>
    <style:style style:name="C2" style:family="table-column"><style:table-column-properties style:column-width="2.1cm"/></style:style>
    <style:style style:name="C3" style:family="table-column"><style:table-column-properties style:column-width="2.3cm"/></style:style>
    <style:style style:name="C4" style:family="table-column"><style:table-column-properties style:column-width="3.4cm"/></style:style>
    <style:style style:name="C2L" style:family="table-column"><style:table-column-properties style:column-width="13.6cm"/></style:style>
    <style:style style:name="CSig" style:family="table-column"><style:table-column-properties style:column-width="9cm"/></style:style>
    <style:style style:name="Ce" style:family="table-cell"><style:table-cell-properties fo:border="0.06pt solid #000000" fo:padding="0.07cm"/></style:style>
    <style:style style:name="CeH" style:family="table-cell"><style:table-cell-properties fo:background-color="#E2E8F0" fo:border="0.06pt solid #000000" fo:padding="0.08cm"/></style:style>
    <style:style style:name="CeGrp" style:family="table-cell"><style:table-cell-properties fo:background-color="#F1F5F9" fo:border="0.06pt solid #000000" fo:padding="0.07cm"/></style:style>
    <style:style style:name="CeNone" style:family="table-cell"><style:table-cell-properties fo:border="none" fo:padding="0.1cm"/></style:style>
    <style:style style:name="P" style:family="paragraph"><style:text-properties style:font-name="Times New Roman" fo:font-size="9pt"/></style:style>
    <style:style style:name="PBold" style:family="paragraph"><style:text-properties style:font-name="Times New Roman" fo:font-size="9pt" fo:font-weight="bold"/></style:style>
    <style:style style:name="PCtr" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Times New Roman" fo:font-size="9pt"/></style:style>
    <style:style style:name="PTit" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/><style:text-properties style:font-name="Times New Roman" fo:font-size="10.5pt" fo:font-weight="bold"/></style:style>
  </office:automatic-styles>
  <office:body>
    <office:text>
      <text:p text:style-name="PTit">${brasaoBytes.length ? '<draw:frame draw:name="Brasao" text:anchor-type="as-char" svg:width="1.1cm" svg:height="1.65cm"><draw:image xlink:href="Pictures/brasao_chm.png" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad" draw:mime-type="image/png"/></draw:frame>' : ''}</text:p>
      <text:p text:style-name="PTit">MARINHA DO BRASIL</text:p>
      <text:p text:style-name="PTit">CENTRO DE HIDROGRAFIA DA MARINHA</text:p>
      <text:p text:style-name="PTit">DIVISÃO DE PREVISÕES METEOCEANOGRÁFICAS</text:p>
      <text:p text:style-name="PTit">CAPACITAÇÃO PARA O SERVIÇO METEOROLÓGICO MARINHO (SMM)</text:p>
      <text:p text:style-name="P">Função: ${escapeXmlOdfSMM(roleTitle)}   |   Início da avaliação: ${escapeXmlOdfSMM(inicioTxt)}</text:p>
      <text:p text:style-name="P">Avaliado: ${escapeXmlOdfSMM(milNome)}</text:p>
      ${osRefLine}
      <text:p text:style-name="P">Solicita-se aos responsáveis pela avaliação, indicar como APTO ou NÃO APTO ao lado dos itens a seguir, de acordo com as tarefas atribuídas à função pretendida, conforme a Ordem Interna 40-03D do CHM.</text:p>
      <table:table table:name="Tarefas" table:style-name="Tbl">
        <table:table-column table:style-name="C1"/><table:table-column table:style-name="C2"/><table:table-column table:style-name="C3"/><table:table-column table:style-name="C4"/>
        <table:table-row>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PBold">Tarefa</text:p></table:table-cell>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PCtr">Situação</text:p></table:table-cell>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PCtr">Data</text:p></table:table-cell>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PBold">Rubrica / Avaliador</text:p></table:table-cell>
        </table:table-row>
        ${tarefasRowsXml}
      </table:table>
      ${leituras.length ? `
      <table:table table:name="Leituras" table:style-name="Tbl">
        <table:table-column table:style-name="C2L"/><table:table-column table:style-name="C2"/><table:table-column table:style-name="C3"/>
        <table:table-row>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PBold">Adestramentos e leituras necessárias</text:p></table:table-cell>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PCtr">Situação</text:p></table:table-cell>
          <table:table-cell table:style-name="CeH"><text:p text:style-name="PCtr">Data</text:p></table:table-cell>
        </table:table-row>
        ${leitRowsXml}
      </table:table>` : ''}
      ${sh.supervisorNote ? `<text:p text:style-name="P">Parecer do Supervisor: ${escapeXmlOdfSMM(sh.supervisorNote)}</text:p>` : ''}
      <text:p text:style-name="P"/>
      <table:table table:name="Assinaturas" table:style-name="Tbl">
        <table:table-column table:style-name="CSig"/><table:table-column table:style-name="CSig"/>
        <table:table-row>
          <table:table-cell table:style-name="CeNone"><text:p text:style-name="PCtr">___________________________________</text:p><text:p text:style-name="PCtr">${escapeXmlOdfSMM(milNome)}</text:p><text:p text:style-name="PCtr">Militar Avaliado</text:p></table:table-cell>
          <table:table-cell table:style-name="CeNone"><text:p text:style-name="PCtr">___________________________________</text:p><text:p text:style-name="PCtr">${escapeXmlOdfSMM(osCfg.sectionHeadName)}</text:p><text:p text:style-name="PCtr">${escapeXmlOdfSMM(osCfg.sectionHeadRank)} — ${escapeXmlOdfSMM(osCfg.sectionHeadTitle)}</text:p></table:table-cell>
        </table:table-row>
      </table:table>
      <text:p text:style-name="PCtr">APROVO A CAPACITAÇÃO PARA CONSTAR NA ORDEM DE SERVIÇO DO SMM.</text:p>
      <text:p text:style-name="PCtr">___________________________________</text:p>
      <text:p text:style-name="PCtr">${escapeXmlOdfSMM(osCfg.directorName)}</text:p>
      <text:p text:style-name="PCtr">${escapeXmlOdfSMM(osCfg.directorRank)} — ${escapeXmlOdfSMM(osCfg.directorTitle)} do CHM</text:p>
    </office:text>
  </office:body>
</office:document-content>`;

  const manifestEntries = [
    `<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>`,
    `<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>`,
    `<manifest:file-entry manifest:full-path="settings.xml" manifest:media-type="text/xml"/>`
  ];
  const metaXml = typeof gerarMetaXmlOdfSMM === 'function'
    ? gerarMetaXmlOdfSMM(`Papeleta de Capacitacao - ${milNome}`)
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:meta/></office:document-meta>`;
  const settingsXml = typeof gerarSettingsXmlOdfSMM === 'function'
    ? gerarSettingsXmlOdfSMM()
    : `<?xml version="1.0" encoding="UTF-8"?><office:document-settings xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" office:version="1.2"><office:settings/></office:document-settings>`;
  const entries = [
    { path: 'mimetype', bytes: enc.encode('application/vnd.oasis.opendocument.text'), date: now },
    { path: 'content.xml', bytes: enc.encode(contentXml), date: now },
    { path: 'styles.xml', bytes: enc.encode(stylesXml), date: now },
    { path: 'meta.xml', bytes: enc.encode(metaXml), date: now },
    { path: 'settings.xml', bytes: enc.encode(settingsXml), date: now }
  ];
  if (brasaoBytes.length) {
    entries.push({ path: 'Pictures/brasao_chm.png', bytes: brasaoBytes, date: now });
    manifestEntries.push(`<manifest:file-entry manifest:full-path="Pictures/brasao_chm.png" manifest:media-type="image/png"/>`);
  }
  const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  ${manifestEntries.join('\n  ')}
</manifest:manifest>`;
  entries.push({ path: 'META-INF/manifest.xml', bytes: enc.encode(manifestXml), date: now });
  const zipBlob = gerarBlobZip(entries);
  return new Blob([zipBlob], { type: 'application/vnd.oasis.opendocument.text' });
}

function encontrarOsVinculadaAOsSMM_Compat(sh) {
  return encontrarOsVinculadaAPapeletaSMM(sh);
}

async function baixarPapeletaOficialOdt(sheetId) {
  try {
    if (typeof BRASAO_CHM_SGQ_DATA_URL === 'undefined' && typeof garantirSubMouraSeedCarregadoSMM === 'function') {
      await garantirSubMouraSeedCarregadoSMM();
    }
    const sh = (typeof adestData !== 'undefined' && Array.isArray(adestData?.sheets)) ? adestData.sheets.find(s => s.id === sheetId) : null;
    if (!sh) return;
    const blob = gerarBlobOdtPapeletaSMM(sh);
    const ng = String(sh.nomeGuerra || 'MILITAR').replace(/\s+/g, '_');
    const nome = `Papeleta_Capacitacao_${ng}.odt`;
    let ok = false;
    if (typeof baixarBlobGenerico === 'function') ok = baixarBlobGenerico(nome, blob);
    else {
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = u; a.download = nome; document.body.appendChild(a); a.click();
      setTimeout(() => { try { a.remove(); } catch (e) {} try { URL.revokeObjectURL(u); } catch (e) {} }, 4000);
      ok = true;
    }
    if (ok && typeof mostrarToast === 'function') mostrarToast(`📝 Documento ${nome} baixado em .ODT!`);
  } catch (err) {
    if (typeof mostrarToast === 'function') mostrarToast('❌ Erro ao gerar Papeleta .ODT: ' + (err?.message || err));
  }
}

function imprimirDossieOsEPapeletaA4(orderOrObj, sheetId = '') {
  const osObj = (typeof orderOrObj === 'string' && typeof adestData !== 'undefined')
    ? (adestData.orders || []).find(o => o.id === orderOrObj) : orderOrObj;
  let sh = sheetId && typeof adestData !== 'undefined'
    ? (adestData.sheets || []).find(s => s.id === sheetId) : null;
  if (!sh && osObj) sh = encontrarPapeletaVinculadaAOsSMM(osObj);
  if (!osObj && !sh) return;

  const pa = document.getElementById('printArea');
  if (!pa) return;
  pa.classList.add('is-multipage-print');
  const parts = [];
  if (osObj && typeof montarHtmlOsOficialA4 === 'function') {
    parts.push(`<div class="smm-a4-page-break">${montarHtmlOsOficialA4(osObj)}</div>`);
  }
  if (sh && typeof montarHtmlPapeletaA4 === 'function') {
    parts.push(`<div>${montarHtmlPapeletaA4(sh, { osVinculada: osObj || null })}</div>`);
  }
  pa.innerHTML = parts.join('');
  setTimeout(() => { window.print(); }, 80);
}

function imprimirOsMaisPapeletaModalActual() {
  const osObj = typeof lerDadosModalOs === 'function' ? lerDadosModalOs() : null;
  if (!osObj) return;
  const sh = encontrarPapeletaVinculadaAOsSMM(osObj);
  if (!sh) {
    if (typeof mostrarToast === 'function') mostrarToast('ℹ️ Nenhuma Papeleta vinculada a este militar/OS ainda — imprimindo somente a OS.');
    if (typeof imprimirOsAdestA4 === 'function') imprimirOsAdestA4();
    return;
  }
  imprimirDossieOsEPapeletaA4(osObj, sh.id);
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('afterprint', () => {
    document.getElementById('printArea')?.classList.remove('is-multipage-print');
  });
}

// -----------------------------------------------------------------------------
// 8. IMPORTADOR OCULTO DA PLANILHA ATUAL DO SUB MOURA (.ODS / .XLSX) (v54.4)
// -----------------------------------------------------------------------------
function _decodificarXmlEntidadesSMM(str) {
  return String(str ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

async function lerEntradasZipPlanilhaSubMouraV54(arrayBuffer) {
  const u8 = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Arquivo inválido (estrutura ZIP .ODS/.XLSX não encontrada).');
  const cdEntries = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder('utf-8');
  const entries = new Map();

  for (let i = 0; i < cdEntries; i++) {
    if (dv.getUint32(off, true) !== 0x02014b50) break;
    const compMethod = dv.getUint16(off + 10, true);
    const compSize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const commentLen = dv.getUint16(off + 32, true);
    const localOff = dv.getUint32(off + 42, true);
    const name = dec.decode(u8.subarray(off + 46, off + 46 + nameLen));
    off += 46 + nameLen + extraLen + commentLen;
    if (!/(\.xml|\.rels)$/i.test(name)) continue;

    const lNameLen = dv.getUint16(localOff + 26, true);
    const lExtraLen = dv.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    const raw = u8.subarray(dataStart, dataStart + compSize);
    if (compMethod === 0) {
      entries.set(name, dec.decode(raw));
    } else if (compMethod === 8) {
      if (typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(raw);
        writer.close();
        const buf = await new Response(ds.readable).arrayBuffer();
        entries.set(name, dec.decode(buf));
      } else if (typeof require === 'function') {
        const zlib = require('zlib');
        entries.set(name, zlib.inflateRawSync(raw).toString('utf8'));
      } else {
        throw new Error('Navegador sem suporte a DecompressionStream para descompactar planilha.');
      }
    }
  }
  return entries;
}

function extrairMatrizesOdsXmlV54(contentXml) {
  const xml = String(contentXml || '');
  const tables = [];
  const rxTbl = /<table:table\b[^>]*table:name="([^"]+)"[^>]*>([\s\S]*?)<\/table:table>/gi;
  let tm;
  while ((tm = rxTbl.exec(xml)) !== null) {
    const sheetName = _decodificarXmlEntidadesSMM(tm[1]);
    const body = tm[2];
    const matrix = [];
    const rxRow = /<table:table-row\b([^>]*)>([\s\S]*?)<\/table:table-row>/gi;
    let rm;
    while ((rm = rxRow.exec(body)) !== null) {
      const rowAttrs = rm[1] || '';
      const rowRep = Math.min(200, Math.max(1, Number((rowAttrs.match(/table:number-rows-repeated="(\d+)"/i) || [])[1] || 1)));
      const rowXml = rm[2] || '';
      const cells = [];
      const rxCell = /<table:(?:covered-)?table-cell\b([^>]*?)(?:\/>|>([\s\S]*?)<\/table:(?:covered-)?table-cell>)/gi;
      let cm;
      while ((cm = rxCell.exec(rowXml)) !== null) {
        const cAttrs = cm[1] || '';
        const cInner = cm[2] || '';
        const colRep = Math.min(40, Math.max(1, Number((cAttrs.match(/table:number-columns-repeated="(\d+)"/i) || [])[1] || 1)));
        const txt = _decodificarXmlEntidadesSMM(cInner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
        for (let k = 0; k < colRep && cells.length < 48; k++) cells.push(txt);
      }
      while (cells.length && !cells[cells.length - 1]) cells.pop();
      if (cells.length) {
        for (let r = 0; r < rowRep && matrix.length < 400; r++) matrix.push(cells);
      }
    }
    if (matrix.length) tables.push({ name: sheetName, rows: matrix });
  }
  return tables;
}

function _excelColRefParaIdxV54(ref) {
  const letters = String(ref || '').replace(/[^A-Z]/gi, '').toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) col = col * 26 + (letters.charCodeAt(i) - 64);
  return Math.max(0, col - 1);
}

function _converterValorCelulaXlsxV54(rawVal, typeAttr, isFirstCol = false) {
  const s = String(rawVal ?? '').trim();
  if (!s) return '';
  if (typeAttr === 's' || typeAttr === 'str' || typeAttr === 'inlineStr' || typeAttr === 'b') return s;
  if (/^\d+(?:\.\d+)?$/.test(s)) {
    const num = Number(s);
    if (isFirstCol && num > 40000 && num < 70000) {
      const wholeDays = Math.floor(num);
      const frac = num - wholeDays;
      const ms = Date.UTC(1899, 11, 30) + wholeDays * 86400000;
      const dt = new Date(ms);
      const d = dt.getUTCDate();
      const m = dt.getUTCMonth() + 1;
      const y = dt.getUTCFullYear();
      const totMin = Math.round(frac * 1440);
      const hh = Math.floor(totMin / 60) % 24;
      const mm = totMin % 60;
      if (totMin > 0) return `${d}/${m}/${String(y).slice(-2)} ${hh}:${String(mm).padStart(2, '0')}`;
      return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
    }
    if (!isFirstCol && num > 0 && num < 1) {
      const totMin = Math.round(num * 1440);
      const hh = String(Math.floor(totMin / 60) % 24).padStart(2, '0');
      const mm = String(totMin % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    }
  }
  return s;
}

function extrairMatrizesXlsxEntriesV54(entries) {
  const wbXml = entries.get('xl/workbook.xml') || '';
  const relsXml = entries.get('xl/_rels/workbook.xml.rels') || '';
  const sstXml = entries.get('xl/sharedStrings.xml') || '';
  const sharedStrings = [];
  if (sstXml) {
    const rxSi = /<si\b[^>]*>([\s\S]*?)<\/si>/gi;
    let m;
    while ((m = rxSi.exec(sstXml)) !== null) {
      const txt = _decodificarXmlEntidadesSMM(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      sharedStrings.push(txt);
    }
  }
  const relMap = new Map();
  const rxRel = /<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/gi;
  let rm;
  while ((rm = rxRel.exec(relsXml)) !== null) {
    let tgt = rm[2].replace(/^\/+/, '');
    if (!tgt.startsWith('xl/')) tgt = `xl/${tgt}`;
    relMap.set(rm[1], tgt);
  }
  const sheetSpecs = [];
  const rxSh = /<sheet\b[^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/gi;
  let sm;
  while ((sm = rxSh.exec(wbXml)) !== null) {
    const pathTarget = relMap.get(sm[2]);
    if (pathTarget && entries.has(pathTarget)) sheetSpecs.push({ name: _decodificarXmlEntidadesSMM(sm[1]), path: pathTarget });
  }
  if (!sheetSpecs.length) {
    for (const k of entries.keys()) {
      if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(k)) sheetSpecs.push({ name: k.split('/').pop(), path: k });
    }
  }

  return sheetSpecs.map(sp => {
    const wsXml = entries.get(sp.path) || '';
    const matrix = [];
    const rxRow = /<row\b[^>]*>([\s\S]*?)<\/row>/gi;
    let rowM;
    while ((rowM = rxRow.exec(wsXml)) !== null) {
      const cells = [];
      const rxC = /<c\b([^>]*)>([\s\S]*?)<\/c>/gi;
      let cm;
      while ((cm = rxC.exec(rowM[1])) !== null) {
        const attrs = cm[1] || '';
        const body = cm[2] || '';
        const rAttr = (attrs.match(/\br="([A-Z]+\d+)"/i) || [])[1] || '';
        const tAttr = (attrs.match(/\bt="([^"]+)"/i) || [])[1] || '';
        const colIdx = rAttr ? _excelColRefParaIdxV54(rAttr) : cells.length;
        let val = '';
        if (tAttr === 'inlineStr') {
          val = _decodificarXmlEntidadesSMM(body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
        } else {
          const vMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/i);
          const rawV = vMatch ? _decodificarXmlEntidadesSMM(vMatch[1]) : '';
          if (tAttr === 's' && /^\d+$/.test(rawV)) val = sharedStrings[Number(rawV)] || '';
          else val = _converterValorCelulaXlsxV54(rawV, tAttr, colIdx === 0);
        }
        while (cells.length <= colIdx) cells.push('');
        cells[colIdx] = val;
      }
      while (cells.length && !cells[cells.length - 1]) cells.pop();
      if (cells.length) matrix.push(cells);
    }
    return { name: sp.name, rows: matrix };
  }).filter(s => s.rows.length > 0);
}

function _parseDataDiaColSubMouraV54(col0) {
  const s = String(col0 || '').trim();
  if (!s) return null;
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
  if (m) {
    let y = Number(m[3]);
    if (y < 100) y += 2000;
    const mo = Number(m[2]), d = Number(m[1]);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }
  m = s.match(/^(20\d{2})-(\d{2})-(\d{2})\b/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return null;
}

function parsearMatrizesPlanilhaSubMouraV54(sheetsList, canalHint = 'AUTO', fileName = '') {
  const sheets = Array.isArray(sheetsList) ? sheetsList : [];
  let canal = (canalHint === 'INMARSAT' || canalHint === 'IRIDIUM') ? canalHint : '';
  const fnUp = String(fileName || '').toUpperCase();
  const hdrJoined = sheets.slice(0, 2).flatMap(s => (s.rows || []).slice(0, 3).flat()).join(' ').toUpperCase();
  if (!canal) {
    if (/IRIDIUM|SAFETYCAST|TAMANHO\s*\(KB\)/.test(hdrJoined) || /IRIDIUM|SAFETYCAST/.test(fnUp)) canal = 'IRIDIUM';
    else if (/INMARSAT|EGC\s*ID/.test(hdrJoined) || /SAFETYNET|INMARSAT/.test(fnUp)) canal = 'INMARSAT';
    else canal = 'INMARSAT';
  }
  const slotPrefix = canal === 'IRIDIUM' ? 'ir' : 'sn';
  const records = {};
  let diasLidos = 0;

  sheets.forEach(sh => {
    (sh.rows || []).forEach(cells => {
      if (!Array.isArray(cells) || !cells.length) return;
      const col0 = String(cells[0] || '').trim();
      const iso = _parseDataDiaColSubMouraV54(col0);
      if (!iso) return;
      if (!records[iso]) { records[iso] = {}; diasLidos++; }

      const up0 = col0.toUpperCase();
      if (up0.includes('AVISO')) {
        const avList = [];
        for (let i = 1; i < cells.length; i += 5) {
          const ins = String(cells[i] || '').trim();
          const trm = String(cells[i + 1] || '').trim();
          const nr = String(cells[i + 2] || '').trim();
          const ref = String(cells[i + 3] || '').trim();
          const extra = String(cells[i + 4] || '').trim();
          if (!ins && !trm && !nr && !ref && !extra) continue;
          if (/^NIL\.?$/i.test(nr) && (!ins || /^NIL\.?$/i.test(ins)) && !ref) continue;
          const obj = { nr: nr || '' };
          obj[slotPrefix] = [
            /^NIL\.?$/i.test(ins) ? '' : ins,
            /^NIL\.?$/i.test(trm) ? '' : trm,
            ref,
            extra
          ];
          avList.push(obj);
        }
        if (avList.length) {
          records[iso].av = avList;
          delete records[iso].nil;
        } else if (cells.some(c => /^NIL\.?$/i.test(String(c || '').trim()))) {
          if (!records[iso].av) records[iso].nil = 1;
        }
        return;
      }

      const is07 = /(?:^|\s)0?7:25\b/.test(up0);
      const is19 = /(?:^|\s)19:25\b/.test(up0);
      if (!is07 && !is19) return;
      const c1 = String(cells[1] || '').trim();
      const c2 = String(cells[2] || '').trim();
      const c3 = String(cells[3] || '').trim();
      const c4 = String(cells[4] || '').trim();
      const c5 = String(cells[5] || '').trim();
      // Suporta layout original (col 3 = Ref, col 4 = EGC/KB) e layout exportado pelo sistema (col 3 vazio, col 4 = Ref, col 5 = EGC/KB)
      const refVal = c3 ? c3 : c4;
      const extraVal = c3 ? c4 : c5;
      if (c1 || c2 || refVal || extraVal) {
        records[iso][`${slotPrefix}${is07 ? '07' : '19'}`] = [c1, c2, refVal, extraVal];
      }
    });
  });

  return {
    canal,
    sheetsCount: sheets.length,
    diasComLinha: diasLidos,
    records
  };
}

function mesclarDadosImportadosSubMouraV54(parsed, mode = 'fill_empty', targetSecObj = null) {
  const secObj = targetSecObj || (typeof sectionData === 'object' ? sectionData : null);
  if (!secObj) throw new Error('Objeto sectionData indisponível.');
  if (!secObj.txHistoryBook || typeof secObj.txHistoryBook !== 'object') secObj.txHistoryBook = {};
  const book = secObj.txHistoryBook;
  const canal = parsed?.canal === 'IRIDIUM' ? 'IRIDIUM' : 'INMARSAT';
  const slotPrefix = canal === 'IRIDIUM' ? 'ir' : 'sn';
  const keysSlots = [`${slotPrefix}07`, `${slotPrefix}19`];
  const baseBook = typeof obterLivroTransmissoesConsolidadoSMM === 'function' ? obterLivroTransmissoesConsolidadoSMM(null) : {};
  const overwrite = mode === 'overwrite';

  let insertedDays = 0;
  let updatedDays = 0;
  let skippedExisting = 0;

  Object.keys(parsed?.records || {}).forEach(iso => {
    const src = parsed.records[iso];
    if (!src || typeof src !== 'object') return;
    const hasPayload = keysSlots.some(k => Array.isArray(src[k]) && src[k].some(Boolean)) || (Array.isArray(src.av) && src.av.length) || Boolean(src.nil);
    if (!hasPayload) return;

    const existing = baseBook[iso] || {};
    const curBookEntry = book[iso] && typeof book[iso] === 'object' ? { ...book[iso] } : {};
    let touched = false;

    keysSlots.forEach(k => {
      if (!Array.isArray(src[k]) || !src[k].some(Boolean)) return;
      const curSlot = Array.isArray(curBookEntry[k]) ? curBookEntry[k] : (Array.isArray(existing[k]) ? existing[k] : ['', '', '', '']);
      if (overwrite) {
        curBookEntry[k] = [...src[k]];
        touched = true;
      } else {
        const merged = [0, 1, 2, 3].map(idx => (curSlot[idx] ? curSlot[idx] : (src[k][idx] || '')));
        if (JSON.stringify(merged) !== JSON.stringify(curSlot)) {
          curBookEntry[k] = merged;
          touched = true;
        } else if (curSlot.some(Boolean)) {
          skippedExisting++;
        }
      }
    });

    if (Array.isArray(src.av) && src.av.length) {
      if (overwrite || !Array.isArray(existing.av) || !existing.av.length) {
        const prevAv = Array.isArray(existing.av) ? existing.av : [];
        curBookEntry.av = src.av.map((item, idx) => {
          const old = prevAv[idx] || {};
          return {
            nr: item.nr || old.nr || '',
            sn: canal === 'INMARSAT' ? (item.sn || ['', '', '', '']) : (old.sn || ['', '', '', '']),
            ir: canal === 'IRIDIUM' ? (item.ir || ['', '', '', '']) : (old.ir || ['', '', '', ''])
          };
        });
        delete curBookEntry.nil;
        touched = true;
      }
    } else if (src.nil && (overwrite || (!existing.av && !existing.nil))) {
      if (overwrite) delete curBookEntry.av;
      curBookEntry.nil = 1;
      touched = true;
    }

    if (overwrite) {
      curBookEntry._overwriteChannels = { ...(curBookEntry._overwriteChannels || {}), [canal]: true };
    }
    if (touched) {
      if (!book[iso] && !existing.sn07 && !existing.ir07) insertedDays++;
      else updatedDays++;
      book[iso] = curBookEntry;
    }
  });

  secObj.txHistoryBookUpdatedAt = new Date().toISOString();
  _subMouraBookCache.sig = '';
  return { canal, mode, insertedDays, updatedDays, skippedExisting };
}

async function extrairEMesclarArquivoPlanilhaSubMouraV54(fileOrBuf, fileName = 'planilha.ods', canalHint = 'AUTO', mode = 'fill_empty', targetSecObj = null) {
  const buf = (fileOrBuf && typeof fileOrBuf.arrayBuffer === 'function')
    ? await fileOrBuf.arrayBuffer()
    : fileOrBuf;
  const entries = await lerEntradasZipPlanilhaSubMouraV54(buf);
  const isOds = /\.ods$/i.test(fileName) || entries.has('content.xml');
  const sheets = isOds
    ? extrairMatrizesOdsXmlV54(entries.get('content.xml') || '')
    : extrairMatrizesXlsxEntriesV54(entries);
  if (!sheets.length) throw new Error('Nenhuma aba com dados legíveis encontrada no arquivo.');
  const parsed = parsearMatrizesPlanilhaSubMouraV54(sheets, canalHint, fileName);
  const stats = mesclarDadosImportadosSubMouraV54(parsed, mode, targetSecObj);
  return { ...stats, sheetsCount: parsed.sheetsCount, diasComLinha: parsed.diasComLinha };
}

async function importarPlanilhaSubMouraUiV54() {
  const fileEl = document.getElementById('cfgSubMouraImpFileV54');
  const canalHint = document.getElementById('cfgSubMouraImpCanalV54')?.value || 'AUTO';
  const mode = document.getElementById('cfgSubMouraImpModoV54')?.value || 'fill_empty';
  const diagEl = document.getElementById('cfgSubMouraImpDiagV54');
  const file = fileEl?.files?.[0];
  if (!file) {
    if (typeof mostrarToast === 'function') mostrarToast('⚠️ Selecione o arquivo .ODS ou .XLSX da planilha do Sub Moura.', 'warn');
    return null;
  }
  if (diagEl) {
    diagEl.style.display = 'block';
    diagEl.style.color = 'var(--text-muted)';
    diagEl.textContent = `⏳ Lendo ${file.name}...`;
  }
  try {
    const res = await extrairEMesclarArquivoPlanilhaSubMouraV54(file, file.name, canalHint, mode);
    if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem().catch(() => {});
    if (document.getElementById('subMouraSheetsBackdrop')?.classList.contains('open')) {
      renderizarModalPlanilhasSubMoura();
    }
    if (typeof renderizarCentralApresentacaoSgqSubMoura === 'function') {
      renderizarCentralApresentacaoSgqSubMoura();
    }
    if (diagEl) {
      diagEl.style.display = 'block';
      diagEl.style.color = 'var(--success, #10b981)';
      diagEl.textContent = `✅ Canal ${res.canal}: ${res.sheetsCount} aba(s) lida(s), ${res.insertedDays} dia(s) novo(s) e ${res.updatedDays} dia(s) atualizado(s) (modo: ${mode === 'overwrite' ? 'Sobrescrever' : 'Só vazios'}).`;
    }
    if (fileEl) fileEl.value = '';
    return res;
  } catch (e) {
    if (diagEl) {
      diagEl.style.display = 'block';
      diagEl.style.color = 'var(--danger, #f87171)';
      diagEl.textContent = `❌ Falha ao importar planilha: ${e?.message || e}`;
    }
    if (typeof mostrarToast === 'function') mostrarToast(`❌ Falha ao importar planilha: ${e?.message || e}`, 'error');
    return null;
  }
}

function alternarPainelImportPlanilhasSubV64(forceState) {
  const panel = document.getElementById('subMouraQuickImportPanelV64');
  if (!panel) return false;
  const willOpen = forceState !== undefined ? Boolean(forceState) : (panel.style.display === 'none' || !panel.style.display);
  panel.style.display = willOpen ? 'block' : 'none';
  if (willOpen) {
    const diag = document.getElementById('subMouraQuickImpDiagV64');
    if (diag && /❌|⚠️/.test(diag.textContent || '')) {
      diag.style.display = 'none';
      diag.textContent = '';
    }
  }
  return willOpen;
}

function validarPlanilhaTransmissaoSubV64(parsed, fileName = '') {
  if (!parsed || !parsed.diasComLinha) {
    throw new Error(`"${fileName || 'Arquivo'}" não possui linhas diárias reconhecíveis de SafetyNET ou SafetyCast-Iridium.`);
  }
  const recs = parsed.records || {};
  const temSlotsTransm = Object.values(recs).some(r =>
    r && (Array.isArray(r.sn07) || Array.isArray(r.sn19) || Array.isArray(r.ir07) || Array.isArray(r.ir19) || (Array.isArray(r.av) && r.av.length))
  );
  if (!temSlotsTransm) {
    throw new Error(`"${fileName || 'Arquivo'}" não contém horários válidos das planilhas SafetyNET (INMARSAT) ou SafetyCast (IRIDIUM).`);
  }
  return true;
}

async function importarPlanilhasVigentesModalSubV64() {
  const fileEl = document.getElementById('subMouraQuickImpFilesV64');
  const mode = document.getElementById('subMouraQuickImpModeV64')?.value || 'overwrite';
  const diagEl = document.getElementById('subMouraQuickImpDiagV64');
  const files = fileEl?.files ? Array.from(fileEl.files) : [];
  if (!files.length) {
    if (typeof mostrarToast === 'function') mostrarToast('⚠️ Selecione 1 ou os 2 arquivos vigentes (.ODS/.XLSX): SafetyNET e/ou SafetyCast-Iridium.', 'warn');
    return null;
  }
  if (diagEl) {
    diagEl.style.display = 'block';
    diagEl.style.color = 'var(--text-muted)';
    diagEl.textContent = `⏳ Lendo ${files.length} planilha(s) vigente(s)...`;
  }

  const resultados = [];
  const erros = [];
  for (const file of files) {
    try {
      const buf = typeof file.arrayBuffer === 'function' ? await file.arrayBuffer() : file;
      const entries = await lerEntradasZipPlanilhaSubMouraV54(buf);
      const isOds = /\.ods$/i.test(file.name) || entries.has('content.xml');
      const sheets = isOds
        ? extrairMatrizesOdsXmlV54(entries.get('content.xml') || '')
        : extrairMatrizesXlsxEntriesV54(entries);
      if (!sheets.length) throw new Error(`Nenhuma aba legível em "${file.name}".`);
      const parsed = parsearMatrizesPlanilhaSubMouraV54(sheets, 'AUTO', file.name);
      validarPlanilhaTransmissaoSubV64(parsed, file.name);
      const stats = mesclarDadosImportadosSubMouraV54(parsed, mode);
      resultados.push({
        fileName: file.name,
        ...stats,
        sheetsCount: parsed.sheetsCount,
        diasComLinha: parsed.diasComLinha
      });
    } catch (e) {
      erros.push(`${file.name}: ${e?.message || e}`);
    }
  }

  if (resultados.length) {
    if (typeof salvarDadosSecaoNuvem === 'function') await salvarDadosSecaoNuvem().catch(() => {});
    if (resultados.length === 1 && (resultados[0].canal === 'INMARSAT' || resultados[0].canal === 'IRIDIUM')) {
      subMouraModalCanal = resultados[0].canal;
    }
    if (document.getElementById('subMouraSheetsBackdrop')?.classList.contains('open')) {
      renderizarModalPlanilhasSubMoura(false);
    }
    if (typeof renderizarGraficosSgq === 'function') {
      try { renderizarGraficosSgq(); } catch (_) {}
    }
    if (typeof renderizarCentralApresentacaoSgqSubMoura === 'function') {
      try { renderizarCentralApresentacaoSgqSubMoura(); } catch (_) {}
    }
    if (typeof renderizarTransmissoes === 'function') {
      try { renderizarTransmissoes(); } catch (_) {}
    }
  }

  if (diagEl) {
    diagEl.style.display = 'block';
    const okParts = resultados.map(r => `✅ ${r.fileName} (${r.canal}: ${r.sheetsCount} aba(s), ${r.insertedDays} dia(s) novo(s), ${r.updatedDays} atualizado(s))`);
    const errParts = erros.map(e => `❌ ${e}`);
    diagEl.style.color = erros.length && !resultados.length ? 'var(--danger, #f87171)' : (erros.length ? 'var(--warn, #fbbf24)' : 'var(--success, #10b981)');
    diagEl.textContent = [...okParts, ...errParts].join(' • ');
  }
  if (fileEl && resultados.length) fileEl.value = '';
  if (resultados.length && typeof mostrarToast === 'function') {
    mostrarToast(`✅ ${resultados.length} planilha(s) vigente(s) do Sub importada(s) e sistema atualizado!`, 'success');
  } else if (erros.length && typeof mostrarToast === 'function') {
    mostrarToast(`❌ Falha ao anexar planilha vigente: ${erros[0]}`, 'error');
  }
  return { resultados, erros };
}

if (typeof window !== 'undefined') {
  window.alternarPainelImportPlanilhasSubV64 = alternarPainelImportPlanilhasSubV64;
  window.validarPlanilhaTransmissaoSubV64 = validarPlanilhaTransmissaoSubV64;
  window.importarPlanilhasVigentesModalSubV64 = importarPlanilhasVigentesModalSubV64;
  window.formatarIndiceObtidoFichaIdSMM = formatarIndiceObtidoFichaIdSMM;
}

if (typeof renderizarLotesAvisosTransmissoes === 'function') renderizarLotesAvisosTransmissoes();
if (typeof verificarLembreteApresentacaoComando === 'function') verificarLembreteApresentacaoComando();

