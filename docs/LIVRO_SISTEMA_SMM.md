# Livro Completo do Sistema de Gestão Operacional — SMM / CHM (Seção CH-12.2)

> **Marinha do Brasil • Centro de Hidrografia da Marinha (CHM)**
> **Serviço Meteorológico Marinho (SMM) — Seção de Previsão (CH-12.2)**
> **Edição Atualizada:** `v66.0` • Guia Completo de Estudo, Operação Diária, Normas Técnicas e SGQ

---

## Como Usar Este Livro

Este livro reúne **todas as funcionalidades existentes** no Sistema de Gestão Operacional SMM / CH-12.2 — da rotina do Plantão 24h às análises estatísticas de SGQ, Carta Sinótica, Atendimento ao Cliente CH-10, Gestão de Pessoal, Portais Móveis e Configurações Centralizadas.

- **Se você é Previsor ou Operador recém-chegado:** comece pela **Introdução** e pela **Parte I (Plantão 24h)**, usando a **Parte IV (Roteiros de Bolso)** durante o serviço.
- **Se você é Supervisor / Auxiliar da Seção CH-12.2 / Encarregado:** aprofunde-se nas **Partes II, III e IV** para dominar comparações automáticas, auditoria, Fichas Oficiais ID, FEIDs, Planilhas do Sub e atendimento externo.
- **Dica de consulta rápida dentro do sistema:** no próprio aplicativo, pressione **`Ctrl+K`** (Busca Rápida) ou clique em **`Manual`** (rodapé do menu lateral) / **`Ajuda`** (barra superior). Dentro do Manual há o botão **`📖 Livro Completo`** para abrir a versão interativa e imprimível deste material.

---

## Sumário Geral

- **Introdução — Visão Geral, Perfis de Acesso & Interface**
  - Arquitetura em Duas Áreas (Área Comum × Área Exclusiva CH-12.2)
  - Barra Superior, Menu Lateral, Relógios P/Z, Busca Rápida, Chat, Temas e PWA
  - Atalhos Produtivos Universais (Máscara Automática `:`, Drag & Drop, Modo Guia e Modo TV 42")
- **Parte I — Plantão 24h (Área Comum)**
  - Capítulo 1 — Checklist 24h, Trava, Undo (`Ctrl+Z`), Novo Dia, Mural & Alertas Pop-up
  - Capítulo 2 — Controle de Transmissões (SafetyNET, SafetyCast-Iridium, Rádio & ITRMET)
  - Capítulo 3 — Central de Contingência do Meteoromarinha
  - Capítulo 4 — Carta Sinótica (`PP 12-218-D`), Crossfade, GFS (NOMADS/Open-Meteo), Prancheta PGEN & `.VGF`
  - Capítulo 5 — Criar Aviso, Apoio Meteo em Tempo Real & Alertas CNPA (Baía de Guanabara)
  - Capítulo 6 — Passagem de Serviço A4, Resumo da Passagem & Leitura de Escala PDF
  - Capítulo 7 — Bandeiras CIS, Ramais CHM, Escala de Limpeza & Senhas Operacionais
  - Capítulo 8 — Gestão BPME (Papeletas de Rede, Digitalizador, Planilha Portal `.XLSX` & Prazos)
  - Capítulo 9 — Chat da Equipe em Tempo Real & Presença Online
- **Parte II — Gestão da Seção CH-12.2 (Área Exclusiva)**
  - Capítulo 10 — Painel da Seção CH-12.2, Efetivo, Card Completo, Férias `.ODT`/SIGAD & SITREP 09:30
  - Capítulo 11 — Capacitação & SMM (OI 40-03D), Antiguidade por Arrastar & Ordens de Serviço (OS/OCR)
  - Capítulo 12 — Controle Permanente de Alertas CNPA (Acervo 3 Anos & Conferência)
  - Capítulo 13 — Agenda CH-12.2, Tarefas, Delegação (*Olho Atento*) & Aprovações
- **Parte III — SGQ, Comparações, Análises & Atendimento ao Cliente**
  - Capítulo 14 — Arquivos & Planilhas (Explorer Ano/Mês/Trimestre, Importação, Visualizador & Deduplicação)
  - Capítulo 15 — Comparações Automáticas (Avisos & Meteoromarinha): Auto-Coleta Ano/Mês/Dia, NAVEMARINST 10-11A & CH-11
  - Capítulo 16 — Auditoria SGQ de Incorretos, Sugestão IA & Reprocessamento
  - Capítulo 17 — Gráficos SGQ (3D em Tela / 2D Word), Planilhas do Sub (`Anexar vigentes`), 8 Fichas ID & 6 FEIDs
  - Capítulo 18 — Painel Comando, Projeção Preditiva, Alertas Verificáveis & Apresentação Trimestral
  - Capítulo 19 — Atendimento ao Cliente CH-10 (Entrega em `.PDF` Oficial, Pacote `.ZIP`, ITREC & IGSC)
  - Capítulo 20 — Histórico de Rodadas, Lixeira & Recuperação da Nuvem
- **Parte IV — Configurações Centralizadas, Portais Auxiliares & Roteiros de Bolso**
  - Capítulo 21 — Configurações Centralizadas (Aparência, Ponte Google Drive 5 TB, API CH-11, IA & Backup)
  - Capítulo 22 — Portais Auxiliares (`sitrep/`, `cadastro/`, `ficha/`, `capacitacao/`, `pesquisa/`, `checklist/`) & Infraestrutura
  - Capítulo 23 — Roteiros Práticos de Bolso & Solução de Problemas Comuns

---

# Introdução — Visão Geral, Perfis de Acesso & Interface

## Arquitetura em Duas Áreas
O sistema foi projetado para operar simultaneamente como console diário do plantão operacional e plataforma administrativa/SGQ da Seção CH-12.2:

1. **Área Comum (`Plantão 24h`):** acessível por qualquer militar autenticado de serviço (Previsor, Auxiliar/Analista, Operador). Fica aberta diretamente na tela principal ao entrar no sistema e contém as ferramentas de execução do serviço de 24 horas.
2. **Área Exclusiva (`Seção CH-12.2` & `SGQ & Análises`):** restrita a contas autorizadas de Supervisão/Chefia. Engloba gestão de pessoal, SITREP diário, acervo histórico na nuvem, motores de comparação meteorológica, gráficos SGQ, fichas oficiais, painel do comando e atendimento a clientes externos.

## Barra Superior, Menu Lateral & Controles Globais
- **Barra Lateral Esquerda:** dividida em três blocos claros — **Plantão 24h**, **Seção CH-12.2** e **SGQ & Análises** — mais os botões fixos de rodapé (**Manual**, **Configurações**, **Bloquear Seção** e **Sair da Conta**). O item selecionado permanece destacado em azul para indicar exatamente em qual módulo você está.
- **Relógios e Data (`#smmClocksWrap`):** exibem lado a lado a **data corrente**, a **hora Local (`P` — Papa)** e a **hora UTC (`Z` — Zulu)**.
- **☀️ Novo Dia (`#btnTopbarNewDayV58`):** salva o serviço anterior no Histórico e zera somente as marcações diárias para iniciar um novo dia de trabalho.
- **📎 Anexar Arquivos do Dia (`#btnTopbarAttachDayV58`):** atalho direto para enviar Avisos, Boletins Meteoromarinha, mensagens SHIP ou arquivos de boias PNBOIA produzidos no plantão. Também aceita arrastar e soltar arquivos diretamente sobre o botão.
- **🛟 Contingência MM:** abre de qualquer tela a Central de Contingência do Meteoromarinha.
- **🔍 Buscar (`Ctrl+K`):** abre a Busca Rápida Universal para localizar telas, fainas, ramais, BPMEs, avisos, arquivos do acervo ou militares do efetivo.
- **⭐ Meus Atalhos:** aparece no topo sempre que você fixa fainas favoritas pelo Manual ou Busca Rápida.
- **Ajuda / Manual (`#btnAiHelpTop`):** abre o Manual Interativo do Sistema com passo a passo e acesso a este Livro Completo.
- **🟢 Presença Online:** indica com ponto verde nominal quais usuários estão conectados ao sistema no momento.
- **💬 Chat & 📌 Mural:** comunicação em tempo real e quadro de recados persistentes entre turnos.
- **Temas (`Claro` / `Grafite`) & Modo TV 42":** alternam a paleta visual conforme a iluminação da sala e ampliam cards essenciais para exibição em painel mural.
- **App PWA Offline:** instalável no computador ou celular via menu `⋯ → Instalar Aplicativo PWA`, mantendo interface em cache via Service Worker (`sw.js`).

## Facilidades Universais de Preenchimento
1. **Inserção Automática de `:` nos Horários (e Data/Hora no BPME):** nenhum campo de horário depende de seletor nativo travado do navegador. Basta digitar os 4 dígitos (`1230` → **`12:30`**; nos campos UTC de BPME digite 12 dígitos `150420261230` → **`15/04/2026 12:30`**; em horários múltiplos separe por vírgula). Ao sair do campo após digitar apenas a hora (`12:`), o sistema completa automaticamente para `12:00`. Pressionar `Backspace` após os dois pontos remove `:` naturalmente.
2. **Drag & Drop Universal em Anexos:** qualquer botão ou campo de anexar arquivo do sistema (incluindo *Anexar Arquivos do Dia*, *Anexar vigentes*, upload de arquivos, importação de backup e Carta Sinótica) aceita **arrastar o arquivo do computador e soltar** diretamente sobre o controle, respeitando automaticamente os formatos permitidos (`accept`).
3. **Modo Guia (`❓`):** quando ativado nas configurações ou menu superior, exibe explicações contextuais sobre campos e botões ao passar o mouse.

---

# Parte I — Plantão 24h (Área Comum)

## Capítulo 1 — Checklist 24h, Trava, Undo (`Ctrl+Z`), Novo Dia, Mural & Alertas Pop-up
**Para que serve:** garantir que nenhuma rotina horária do turno Diurno (`07:30`) ou Noturno (`19:00`) seja esquecida, controlar justificativas de atraso e proteger o histórico do dia anterior.

**Onde encontrar:** `Barra Lateral ▸ Plantão 24h ▸ Checklist 24h` (tela inicial padrão).

**Passo a passo operacional:**
1. **Card *Agora no Plantão* (`#smmNowHeroDesktop`) e Turno:** no topo, acompanhe a faina em curso, percentual concluído e avisos/BPMEs ativos. Use **⚓ Turno** (menu `⋯`) para abrir o briefing de passagem de serviço ao assumir o diurno (`07:30`) ou noturno (`19:00`), com opção de leitura em voz alta das avarias, BPMEs e Ordens Permanentes.
2. **Marcação de Fainas:** marque cada tarefa horária como **Concluída (✅)** ou **N/A**. Se o horário limite já tiver sido ultrapassado, o sistema registra o atraso e permite lançar a justificativa correspondente.
3. **Incluir Faina Extra:** clique em **`+ Faina`** para inserir tarefa avulsa do dia com horário com máscara automática `:`.
4. **Trava do Checklist & Histórico de Desfazer (`Ctrl+Z`):** você pode travar edições acidentais do checklist ou desfazer até 10 ações recentes com **`Ctrl+Z`**.
5. **Mural de Recados (`📌 Mural`) & Ordens Permanentes:** fixe instruções válidas para vários turnos consecutivos no Mural para que toda a guarnição visualize logo ao abrir o plantão.
6. **Iniciar Novo Dia (`☀️ Novo Dia`):** ao fim do ciclo diário, clique em **`☀️ Novo Dia`** na barra superior. O sistema salva integralmente o serviço que se encerra (no Histórico Local e na Nuvem) e zera apenas as marcações diárias, **preservando** BPMEs em vigor, Escalas, Avarias, Ordens Permanentes, Ramais, Senhas e Mural.

---

## Capítulo 2 — Controle de Transmissões (SafetyNET, SafetyCast-Iridium, Rádio & ITRMET)
**Para que serve:** registrar os horários exatos de inserção (`INS Z`), transmissão efetiva (`TRM Z`), referência (`Ref SN`) e identificadores (`EGC`, tamanho `KB`) das rotinas de `07:30Z`, `19:30Z` e lotes extras de Avisos de Mau Tempo, alimentando automaticamente o indicador **ITRMET** e as **Planilhas do Sub**.

**Onde encontrar:** `Barra Lateral ▸ Plantão 24h ▸ Transmissões`.

**Passo a passo operacional:**
1. Selecione a aba ou bloco correspondente ao canal (**Inmarsat / SafetyNET**, **SafetyCast / Iridium**, **Rádio / Rio Rádio**, **PORT / SECOM**).
2. Digite os horários em `INS Z` e `TRM Z` apenas com números (`0725` vira `07:25`).
3. Para Avisos extras emitidos fora das rotinas fixas de `07:25Z` e `19:25Z`, utilize o botão de adicionar lote (`+ Lote`) informando número do aviso, horários Z, Reference Number e EGC ID.
4. O indicador **Normal (`N`) / Atrasado (`A`) / Não Transmitido (`X`)** é calculado automaticamente segundo a tolerância oficial.
5. Pelo botão **`📊 Planilhas do Sub`** dentro de Transmissões (ou em Gráficos SGQ), visualize a grade mensal completa e exporte em `.ODS` / `.XLSX`.

---

## Capítulo 3 — Central de Contingência do Meteoromarinha
**Para que serve:** gerar instantaneamente, sem retrabalho manual, os textos formatados para cada canal de difusão quando um sistema padrão estiver indisponível ou em contingência.

**Onde encontrar:** `Barra Lateral ▸ Contingência MM` ou botão amarelo **`🛟 Contingência MM`** na barra superior.

**Canais e saídas suportados:**
- **MIKE**, **SISGEODEF**, **PORT**, **SafetyCast / Iridium**, **SafetyNET**, **DATAMETE**, **Rio Rádio**, **Minuta +12h** e **Página Web (Site)**.

**Passo a passo operacional:**
1. Carregue ou arraste o arquivo do boletim (`M...odt` / `.pdf` / `.txt`) ou cole o texto na área principal (este módulo é carregado sob demanda na primeira abertura para manter o boot rápido).
2. Escolha a rodada (`00Z` ou `12Z`) e revise os blocos extraídos automaticamente.
3. Clique na aba do canal desejado para visualizar o texto recortado e padronizado para aquele meio e copie ou baixe com um clique.

---

## Capítulo 4 — Carta Sinótica (`PP 12-218-D`), Crossfade, GFS, Prancheta PGEN & `.VGF`
**Para que serve:** apoiar a confecção das duas cartas sinóticas diárias de pressão à superfície (**`00Z` e `12Z`**), preservando a continuidade dos sistemas meteorológicos, aplicando a regra oficial de rodadas do Procedimento Padrão `12-218-D` e gerando arquivo **`.VGF`** compatível com **GEMPAK / NMAP2 7.5.1**.

**Onde encontrar:** `Barra Lateral ▸ Plantão 24h ▸ Carta Sinótica`.

**Recursos principais e regras aplicadas:**
1. **Regra de Rodadas (`PP 12-218-D`):**
   - Carta das **`12Z`** → utiliza automaticamente a rodada GFS das **`06Z` (`f006`)** do mesmo dia;
   - Carta das **`00Z`** → utiliza automaticamente a rodada GFS das **`18Z` (`f006`)** do dia anterior;
   - Fonte primária via Worker proxy **`NOAA NOMADS`** (`Auto: NOMADS → Open-Meteo` ou seleção manual), com fallback automático para **`Open-Meteo`**. O cabeçalho (`#sinCycleRunBadge` e barra em Tela Inteira `#sinFsRunBadge`) sempre mostra exatamente qual fonte e rodada estão exibidas.
   - Horários aproximados de publicação no NOMADS: rodada **`06Z`** costuma ficar disponível entre **09:30 e 10:30 UTC**; rodada **`18Z`** entre **21:30 e 22:30 UTC**. Antes disso, o sistema sinaliza se utilizou previsão prévia.
2. **Transição Suave (Crossfade) das Últimas Cartas:**
   - Carrega automaticamente as últimas cartas do acervo R2 (padrão `5 cartas`, configurável entre 3 e 10) ou cartas locais arrastadas/coladas (`Ctrl+V`) e executa a sobreposição transparente lenta (como no PowerPoint) através dos controles **`◀ -12h`**, **`▶ Reproduzir Crossfade`** e seletor de velocidade (**Muito Lenta**, **Lenta**, **Normal**).
3. **Sombra `-12h` no Fundo:** ative **`👁️ Sombra -12h: ON`** para visualizar a carta sinótica imediatamente anterior em marca d’água sob a nova minuta em branco, garantindo continuidade sem deslocamentos irreais de frentes, centros e cavados.
4. **Isóbaras Completas, Fundo Branco e Marcações:** traçado completo a cada `4 hPa` sobre fundo branco padrão CHM, sem brasão para fidelidade ao GEMPAK, rótulos nas bordas com recorte limpo da linha sob o número, e exibição das delimitações da **METAREA V** e suas Subáreas (`ALFA` a `HOTEL`, `N` e `S`).
5. **Prancheta PGEN estilo GEMPAK (`nmap2`) & Tela Inteira:**
   - Clique em **`⛶ Tela Inteira`** para expandir a carta na tela toda com paleta estreita flutuante e arrastável apenas com ícones (**Frente Fria**, **Quente**, **Oclusa**, **Estacionária**, **Cavado**, **ZCIT**, **ZCAS**, centros **A / B**, textos, linhas e ferramenta **`Modify`** com alças quadradas brancas somente na edição).
   - Clique esquerdo adiciona vértices (sem poluição de bolinhas amarelas); duplo clique, clique do meio ou `Enter` finaliza; `Esc` cancela o desenho atual.
6. **Importação e Exportação `.VGF` (`GEMPAK / NMAP2 7.5.1`):**
   - **`📂 Abrir .VGF na Prancheta`** (também disponível em Tela Inteira e via arrastar/soltar): lê qualquer `.vgf` para conferência ou edição visual.
   - **`📐 Exportar .VGF Completo`**: exporta isóbaras + todos os sistemas desenhados e textos prontos para abrir no NMAP2.
   - **`📐 Exportar .VGF Somente Sistemas`**: exporta apenas frentes, cavados, ZCIT, ZCAS e centros caso as isóbaras já venham carregadas por script no GEMPAK.
   - **`📐 Mesclar com .VGF do GEMPAK`**: injeta os sistemas desenhados dentro de um `.vgf` base existente sem perder camadas originais.

---

## Capítulo 5 — Criar Aviso, Apoio Meteo & Alertas CNPA (Baía de Guanabara)
**Para que serve:** criar lembretes programados com alarme na tela, consultar observações meteorológicas e oceanográficas em tempo real e emitir Alertas CNPA da Baía de Guanabara.

**Onde encontrar:**
- Lembretes Programados: `Barra Lateral ▸ Plantão 24h ▸ Criar Aviso` (ou Configurações → *Alertas Pop-up & Prazos PORT*).
- Apoio Meteo: menu superior `⋯` → **`🛰️ Apoio Meteo`**.
- Emitir Alerta CNPA: `Checklist 24h ▸ 🚨 + Alerta CNPA`.

**Funcionalidades:**
- **Lembretes Programados (inclusive PORT 18 às 17h e horários personalizados):** configuram título, horário com máscara `:` e alerta visual/sonoro em todos os terminais ativos.
- **Apoio Meteo:** agrega **METAR/SPECI e TAF** (SBRJ, SBGL, etc.), **boias SiMCosta RJ** (com velocidade de vento e altura de onda), **tábuas de maré**, alertas da **Defesa Civil** e links de imagem de satélite **GOES**.
- **Alertas CNPA:** preenche tipo de fenômeno, severidade/cor, horário de emissão/validade, gera automaticamente a **arte oficial 960×720 px** para envio e alimenta o acervo permanente de 3 anos para conferência posterior.

---

## Capítulo 6 — Passagem de Serviço A4, Resumo da Passagem & Leitura de Escala PDF
**Para que serve:** gerar a folha formal de Passagem de Serviço A4 consolidando o serviço de 24h e ler automaticamente escalas mensais em PDF para atualizar plantões, passagens e comparações.

**Onde encontrar:** `Barra Lateral ▸ Plantão 24h ▸ Passagem Serviço` (e menu `⋯ ▸ 📢 Resumo`).

**Passo a passo operacional:**
1. Confira nos blocos da Passagem as condições dos sistemas, BPMEs vigentes, avisos emitidos, avarias e militares escalados (Previsor, Analista Dia, Analista Noite, Operador).
2. Para importar uma escala mensal em PDF (`Detalhe de Serviço`), anexe o PDF no painel de Escala — o motor extrai tanto a página em texto (Praças/Analistas) quanto páginas digitalizadas/imagem (Previsores via OCR/IA quando configurado) e sincroniza com Passagem, SITREP e Comparações SGQ.
3. Clique em **Imprimir / Salvar PDF** para gerar o documento A4 limpo, ou em **📢 Resumo da Passagem** para copiar o texto pronto (com opção de síntese auxiliada por IA).

---

## Capítulo 7 — Bandeiras CIS, Ramais CHM, Limpeza & Senhas Operacionais
**Para que serve:** manter sempre acessíveis e sincronizados entre os terminais os quadros operacionais diários do plantão.

**Onde encontrar:** `Barra Lateral ▸ Plantão 24h ▸ Bandeiras CIS`, `Ramais`, `Limpeza` e `Senhas`.

- **🚩 Bandeiras CIS:** define os sinais vigentes do dia, calcula a formatação regulamentar e permite baixar documento **`.ODT`**.
- **📞 Ramais:** tabela editável e pesquisável de ramais do CHM/SMM/OSP com cópia para a área de transferência em 1 clique.
- **🧹 Limpeza:** escala semanal compartilhada de limpeza do andar (`CH-12`, `CH-13`, `CH-30` — tabela da geladeira).
- **🔑 Senhas:** Central Mestre de Senhas Operacionais do Plantão (computadores, celular funcional e softwares), com histórico auditável sempre que alguém atualiza uma credencial em **🔄 Trocar**.

---

## Capítulo 8 — Gestão BPME (Papeletas de Rede, Digitalizador & Planilha `.XLSX`)
**Para que serve:** centralizar o ciclo completo dos **Boletins de Previsão Meteorológica Especial (BPME)** — Especial, SAR e Fixa — desde a chegada do pedido até o controle de vencimento (`≤ 48h`) e exportação oficial para o Portal do Comandante.

**Onde encontrar:**
- Criação rápida no turno: `Checklist 24h ▸ ➕ Nova BPME`.
- Central completa: `Barra Lateral ▸ Plantão 24h ▸ Gestão BPME`.

**Recursos incluídos:**
- **Papeletas da Pasta de Rede (.ODT/.DOCX):** monitora e puxa papeletas salvas pelo Suboficial em pasta compartilhada configurável (em *Configurações Centralizadas*) com intervalo ajustável (`Off`, `2m`, `5m`, `10m`, `15m`, `30m`, `60m`).
- **Digitalizador Híbrido:** lê pedidos recebidos por E-mail, WhatsApp ou SIGAD (ou arquivo arrastado para a dropzone dedicada), extrai solicitante, derrota/coordenadas, período de início/fim em UTC e cria o registro pronto.
- **Máscara `DD/MM/AAAA HH:MM` nos campos UTC:** basta digitar os 12 dígitos contínuos (`150420261230` → `15/04/2026 12:30`).
- **Alertas Automáticos:** o sistema destaca na contagem lateral e no Painel Comando BPMEs *Aguardando Início* e BPMEs vencendo ou vencidas em `≤ 48h`.
- **Exportação `.XLSX` do Portal:** gera a planilha consolidada pronta para envio, além de gráficos e estatísticas na sub-aba interna.

---

## Capítulo 9 — Chat da Equipe em Tempo Real & Presença Online
**Para que serve:** manter comunicação instantânea entre os postos do plantão e supervisores sem depender de aplicativos externos.

**Onde encontrar:** barra superior direito (**`💬 Chat`** e **`🟢 Online`**).

**Funcionalidades:**
- Envio de mensagens em tempo real (com som configurável para avisos urgentes), resposta citada (`reply`), edição/exclusão das próprias mensagens, reações, fixação de recado no topo, envio de anexos/áudio e visualização nominal de quem está online em cada terminal.

---

# Parte II — Gestão da Seção CH-12.2 (Área Exclusiva)

> O acesso à **Área Exclusiva** é feito clicando em qualquer item dos blocos **Seção CH-12.2** ou **SGQ & Análises** na barra lateral (ou no botão de entrada da Seção) com conta autorizada de Supervisão/Chefia.

## Capítulo 10 — Painel da Seção CH-12.2, Efetivo, Card Completo, Férias `.ODT` & SITREP 09:30
**Para que serve:** administrar o efetivo orgânico da Seção CH-12.2, manter os dados individuais atualizados e gerar o **SITREP Diário das 09:30**.

**Onde encontrar:** `Barra Lateral ▸ Seção CH-12.2 ▸ Seção CH-12.2`.

**Sub-abas e ferramentas:**
1. **Efetivo da Seção:**
   - Lista ordenada por antiguidade (permite **arrastar e soltar linhas** para ajustar a ordem de antiguidade com sincronização automática em todas as telas e OS).
   - Clicar em um militar abre o **Card Completo (Dossiê)** com foto, posto/graduação, NIP, contatos, cursos, histórico de férias, validade de **Inspeção de Saúde (IS)** e **CNH**, anexos e situação no SITREP.
   - **Caixa Alta Automática nas Fichas:** todas as fichas cadastrais padronizam automaticamente textos em MAIÚSCULAS, mantendo campos de e-mail em minúsculas.
   - **Requerimento de Férias (`.ODT` / SIGAD):** a partir do cadastro de férias do militar, gera prévia oficial, documento editável **`.ODT`** com autoridade configurável (*"Por ordem:"*) e texto formatado pronto para colar no **SIGAD**.
2. **SITREP 09:30 (`sitrep/`):**
   - Tabela diária com situação de cada militar (*A bordo*, *Serviço*, *Folga*, *Férias*, *Recesso*, *Licença*, etc.), cálculo automático de dias úteis / TFM (Seg/Qua/Sex) e leitura do último **METAR/SPECI** (`SBRJ`).
   - Botão **Copiar Texto WhatsApp** e botão **🖼️ Cartão SITREP com Brasão (PNG)** para copiar/baixar a imagem pronta com a marca d’água institucional.
   - Aceita confirmações enviadas diretamente pelos militares através do portal mobile `sitrep/`.
3. **Aprovação de Fichas Móveis & Matriz de Cursos:**
   - Recebe cadastros e atualizações enviados pelo celular (`ficha/` e `cadastro/`) em fila para aprovação do Supervisor e exibe matriz completa de cursos e qualificações da Seção.

---

## Capítulo 11 — Capacitação & SMM (OI 40-03D), Links Exclusivos & Ordens de Serviço (OS/OCR)
**Para que serve:** acompanhar a qualificação técnica para o serviço SMM e formalizar funções operacionais em Ordem de Serviço.

**Onde encontrar:** `Barra Lateral ▸ Seção CH-12.2 ▸ Capacitação & SMM`.

**Funcionalidades:**
- **Papeletas de Capacitação (OI 40-03D):** acompanha os requisitos de Previsores, Analistas e Operadores em adestramento; gera **Papeletas em `.ODT`** e **links exclusivos com foto** para preenchimento no celular (`capacitacao/`).
- **Ordens de Serviço (OS):** gera minutas de designação/dispensa de função e realiza leitura automática via **OCR** ao arrastar PDFs de OS já assinadas sobre o banner de importação, vinculando diretamente ao dossiê de cada militar.

---

## Capítulo 12 — Controle Permanente de Alertas CNPA (Acervo 3 Anos)
**Para que serve:** manter histórico contínuo dos Alertas CNPA emitidos para a Baía de Guanabara e verificar se cada fenômeno previsto realmente ocorreu.

**Onde encontrar:** `Barra Lateral ▸ Seção CH-12.2 ▸ Alertas CNPA`.

**Funcionalidades:**
- Galeria de artes emitidas (`960×720 px`), histórico completo dos últimos **3 anos**, status de verificação (`PENDENTE`, `SIM`, `PARCIAL`, `NÃO`) confrontado contra METAR (`SBRJ`/`SBGL`) e boias SiMCosta, com integração direta de pendências no Painel Comando.

---

## Capítulo 13 — Agenda CH-12.2, Tarefas, Delegação & Aprovações
**Para que serve:** organizar demandas administrativas da Seção, prazos de reuniões/despachos, substituição eventual do Supervisor e aprovações pendentes.

**Onde encontrar:** `Barra Lateral ▸ Seção CH-12.2 ▸ Agenda CH-12.2` (e **Configurações Centralizadas → Delegação / Aprovações**).

- **Agenda CH-12.2:** cadastro de compromissos, despachos e prazos com alertas no painel.
- **Delegação (*Olho Atento*):** permite ao Supervisor titular delegar temporariamente acompanhamento/supervisão a um substituto autorizado.
- **Aprovações (`🔔 Aprovações` no topo):** centraliza solicitações de alterações de escala, fichas recebidas e cadastros aguardando validação.

---

# Parte III — SGQ, Comparações, Análises & Atendimento ao Cliente

## Capítulo 14 — Arquivos & Planilhas (Explorer, Importação, Visualizador & Deduplicação)
**Para que serve:** ser o repositório central organizado de toda a documentação operacional e histórica do SMM, armazenada com binários originais no **Cloudflare R2** (ou **Google Drive 5 TB**) e índice rápido no **Supabase (`smm_files_index`)** com cache local em **IndexedDB**.

**Onde encontrar:** `Barra Lateral ▸ SGQ & Análises ▸ Arquivos`.

**Recursos essenciais:**
1. **Navegação estilo Explorer (2 Colunas):** filtre por **Ano**, alterne a árvore lateral entre **Mês** e **Trimestre SGQ**, e navegue por categoria (**Avisos**, **Meteoromarinha**, **Navios/SHIP**, **Detalhes de Serviço**, **Cartas Sinóticas**, **Boias PNBOIA (CH-11)**, **Alertas CNPA**, **Planilhas Geradas** e **Rodadas Consolidadas**).
2. **Importação em Lote & Drag & Drop:** importe arquivos avulsos ou **pastas inteiras com subpastas do computador (`+ Importar ▾ → Pastas do PC`)** ou simplesmente arraste os arquivos sobre a área de importação. O sistema identifica automaticamente categoria, data de referência, áreas e número do aviso.
3. **Visualizador (Lightbox `👁️ Ver`) & Download em PDF (`📄 Baixar PDF (Cliente)`):** abre imagens com zoom, exibe PDFs inline e extrai integralmente o texto de `.ODT`/`.DOC`/`.DOCX`/`.TXT` (com badge mostrando quantidade de observações `FM-13 SHIP` decodificadas quando for arquivo SHIP e botão direto **`📄 Baixar PDF (Cliente)`** em Avisos e Meteoromarinha).
4. **Selo de Status por Mês (`🟢` / `🟡`):** bolinha verde indica pasta já comparada no Motor v44 sem alterações posteriores; amarela indica arquivos novos/alterados aguardando comparação.
5. **Atalho Direto de Comparação (`⚡ Comparar esta pasta` e `⚡ Comparar Selecionados`):**
   - Ao abrir uma pasta de **Avisos** ou **Meteoromarinha** (por Ano, Mês ou Trimestre), aparece no topo da trilha de navegação o botão **`⚡ Comparar esta pasta`**;
   - Ao marcar checkboxes de múltiplos arquivos (mesmo em dias ou meses distintos), clique em **`⚡ Comparar Selecionados`**. Em ambos os casos o sistema coleta automaticamente `SHIP`, `Detalhes`, `PNBOIA` e boletins `D-1/D-2` e inicia a comparação.
6. **Higiene, Deduplicação & *Ler e Corrigir*:** permite ocultar ou excluir arquivos modelo/teste, deduplicar cópias repetidas com 1 clique e rodar **`🔎 Ler e Corrigir`** para reextrair números, datas e previsor de lotes antigos.

---

## Capítulo 15 — Comparações Automáticas (Avisos & Meteoromarinha): Auto-Coleta, NAVEMARINST 10-11A & CH-11
**Para que serve:** auditar automaticamente todos os **Avisos de Mau Tempo (`IAAMT`)** e boletins **Meteoromarinha `24H` e `48H` (`IAMET 24H/48H`)** segundo as normas da Diretoria de Hidrografia e Navegação (DHN / CHM).

**Onde encontrar:** `Barra Lateral ▸ SGQ & Análises ▸ Comp. Avisos` ou `Comp. Meteoromarinha`.

### 1. Seleção por Ano, Mês ou Dia com Auto-Coleta Completa
1. Clique em **`＋ Escolher Pastas / Arquivos`** (no cabeçalho da tela de comparação) ou selecione diretamente na aba **Arquivos**.
2. Marque **Anos inteiros**, **Meses específicos** ou expanda qualquer mês (`▸ Dias / Arq.`) para marcar **Dias isolados** ou arquivos individuais.
3. **Auto-Coleta Inteligente:** você só precisa escolher os Avisos ou Boletins (por Ano, Mês ou Dia). O sistema coleta automaticamente:
   - **Mensagens `SHIP` / Navios** do período incluindo a janela de virada (**`D-1` e `D+1`**);
   - **Detalhes de Serviço** correspondentes aos meses envolvidos (para vincular Previsor e Analista);
   - **Arquivos locais `PNBOIA / CH-11`** (e consulta online à API CH-11 quando habilitada);
   - **Boletins de contexto `D-1` e `D-2`** no Meteoromarinha para formar exatamente os pares de verificação `24H` e `48H`.
4. **Períodos Antigos sem `SHIP` ou `Detalhe`:** se faltar `SHIP` ou `Detalhe` em algum mês/dia selecionado, o sistema **não bloqueia** a execução — exibe um aviso claro no pré-voo, executa normalmente usando `METAR`, boias `CH-11`, `Plataformas @10m`, `SiMCosta` e contingência `ERA5/Open-Meteo`, e registra a ressalva no Recibo da Rodada.
5. **Merge Seguro por Dia:** quando você compara apenas um ou poucos dias de um mês já processado, o resultado atualiza somente aqueles dias e **preserva** o restante do mês e todas as revisões manuais anteriores.
6. **Modo Rápido, OUTPUT LOGS & Padronização de Previsores:**
   - **⚡ Modo Rápido:** pula instantaneamente pastas mensais já comparadas cuja assinatura (`hash`) não mudou (desmarque ou ative **Forçar** para reprocessar do zero);
   - **🖥️ OUTPUT LOGS:** janela flutuante arrastável acompanhando cada passo e API consultada em tempo real;
   - **🧹 Padronizar Previsores:** unifica automaticamente variantes (`CT NERIS`, `CT ROMÃO`, `1T DUMAS`, etc.) e remove falsos recortes de texto (ex.: `CTERES`).

### 2. Regras Técnicas Aplicadas pelo Motor (`GEMINI.md` / NAVEMARINST 10-11A / CH-11)
- **Norma NAVEMARINST 10-11A:** critérios oficiais de tolerância e julgamento (`CORRETO`, `ACEITÁVEL`, `INCORRETO`, `NÃO OBSERVADO`).
- **Isolamento Geográfico e Sobreposição `>= 5%`:** cálculo espacial em projeção planar `cos(lat)` e *clipping* poligonal sobre a união marítima oficial (`UNIAO_MAR_METAREA_V`), recortando a geometria do aviso ao polígono oficial de cada área (`ALFA` a `N/S`) para impedir contaminação cruzada de METARs, plataformas, boias, navios e pontos ERA5.
- **Isolamento do Corpo Útil do Aviso:** cabeçalhos e rodapés (ex.: `"RIO DE JANEIRO"`) são removidos antes da detecção de marcos costeiros para não esticar indevidamente a área do aviso.
- **Prioridade no Meteoromarinha:** seleção automática do boletim das **`12Z` sobre o das `00Z`** no dia.
- **Precedência `ERA5` vs. Observações Reais (`WW`):** no Meteoromarinha, chuva em reanálise ERA5 (`>= 1 mm/h`) **nunca anula Tempo Bom (`WW`)** quando existem observações reais de **METAR** ou **SHIP** na área/período.
- **Precedência METAR Costeiro vs. Boias Marinhas CH-11 (Avisos):** se um METAR costeiro em terra indicar `INCORRETO`, o motor consulta obrigatoriamente boias marinhas **PNBOIA / REMObs (CH-11)** e plataformas offshore dentro da mesma área antes de concluir `INCORRETO`.
- **Qualidade e Restrições de Ingestão CH-11:**
  - Mapeamento estrito de colunas por limite de token (nunca `.includes()` frouxo; colunas `flag_*`, `qc_*`, `*_id`, `status`, `qual` nunca são lidas como dado físico);
  - Fallback automático de sensores redundantes `1 → 2` (`wspd1 → wspd2`, `gust1 → gust2`, `wdir1 → wdir2`, `swvht1 → swvht2`, `wvdir1 → wvdir2`);
  - QC Flags: rejeita códigos de erro (`3`, `4`, `9`, `52`, `59`, negativos, `'FAIL'`, `'BAD'`) e **preserva** flags meteorológicas válidas de frente fria (**`53–58`**) além de `0`, `1`, `2` e `51`;
  - **Bloqueio de vento em ondógrafos:** vento de qualquer ondógrafo **TRIAXYS** ou **SPOTTER** (identificado via metadados `usa_vento: false` / tipo do sensor, mesmo quando o nome da boia não cita *"SPOTTER"*, como *Boia Maceió*) é rigorosamente bloqueado na auditoria de vento.

---

## Capítulo 16 — Auditoria SGQ de Incorretos, Sugestão IA & Reprocessamento
**Para que serve:** revisar manualmente cada ocorrência classificada como **`INCORRETO`** antes de consolidar os índices oficiais, garantindo justiça técnica quando há evidência complementar não capturada automaticamente.

**Onde encontrar:** `SGQ & Análises ▸ Auditoria SGQ` (ou sub-aba **🔎 Auditoria** dentro de *Comp. Avisos* / *Comp. Meteoromarinha*).

**Passo a passo operacional:**
1. Filtre por módulo (`Avisos` / `Meteoromarinha`), status (`Pendentes` / `Revisados`) ou mês.
2. Clique em **🔎 Auditar** em qualquer linha para abrir o inspetor completo: previsto, observado, sensores consultados, área e horário.
3. Reclassifique o veredito (ex.: para `CORRETO`, `ACEITÁVEL` ou `NÃO OBSERVADO`), selecione o motivo padronizado/justificativa (opcionalmente gerando rascunho técnico com o Copiloto IA) e salve.
4. Todas as revisões salvas ficam **protegidas** (`revisoesPreservadas`) mesmo se você reprocessar a comparação do mês no futuro, e os indicadores em *Gráficos SGQ* e *Painel Comando* são recalculados imediatamente.

---

## Capítulo 17 — Gráficos SGQ, Planilhas do Sub, Fichas Oficiais ID & Central das 6 FEIDs
**Para que serve:** consolidar os indicadores oficiais do Sistema de Gestão da Qualidade, atualizar as planilhas de transmissão do Suboficial e gerar as documentações formais trimestrais e anuais para o Comandante.

**Onde encontrar:** `Barra Lateral ▸ SGQ & Análises ▸ Gráficos SGQ` (atalhos para Planilhas do Sub e Fichas ID) e `Painel Comando ▸ FEID & Parâmetros`.

**Componentes desta tela:**
1. **Indicadores Consolidados (`IAAMT`, `IAMET 24H/48H`, `ITRMET`, `ITREC`, `IGSC`):**
   - Modos no topo: **⚠️ Avisos de Mau Tempo (IAAMT)**, **🌊 Meteoromarinha (SGQ 24H/48H)** e **📦 Atendimento (ITREC & IGSC)**, além de filtros por **Ciclo SGQ** (Dez/ano anterior a Nov/ano atual), trimestre e mês.
   - **Visualização 3D Interativa em Tela × Plano 2D CHM para Word:** os gráficos exibem estilização **3D interativa** na tela (com tooltip ao passar o mouse), enquanto os botões **`📋 Copiar`** e **`🖼️ PNG`** de cada card e todas as **Fichas Oficiais A4 / `.ODT`** geram o gráfico plano 2D oficial do CHM. Tabelas e cálculos permanecem idênticos aos relatórios formais.
2. **Planilhas Automáticas do Sub (`📊 Planilhas do Sub`):**
   - Gera mês a mês as abas de controle de transmissão **SafetyNET (INMARSAT)** e **SafetyCast (IRIDIUM)** com cálculo de `N` / `A` / `X` e **`ITRMET`**, edição rápida ao clicar em qualquer célula editável (colunas de horário já abrem com máscara automática `:`) e exportação para **`.ODS` / `.XLSX`**.
   - **Botão discreto `📎 Anexar vigentes`:** localizado no cabeçalho do modal para importar as planilhas `.ODS`/`.XLSX` vigentes do Sub e atualizar o sistema (com opção de sobrescrever datas ou preencher apenas dias vazios), rejeitando planilhas que não sejam de transmissão.
3. **8 Fichas Oficiais "Apresentação dos Indicadores de Desempenho - ID" (`📄 Fichas Oficiais SGQ (ID)`):**
   - Emite em **Prévia A4**, **PDF**, **`.ODT` editável** e pacote **`.ZIP` completo** todas as 8 fichas: `IAAMT`, `IAMET 24H`, `IAMET 48H`, `ITRMET (Inmarsat / Iridium / Consolidado)`, **`ITREC`** (`Indicador do Tempo de Resposta de e-mails de Clientes`, responsável `Relacionamento do Cliente – CH-10`) e **`IGSC`** (empilhado `Ótimo + Regular` / `Ruim`).
   - Alterações manuais de override salvam em `sgqIdOverrides` e sincronizam em tempo real com os gráficos em tela de `ITREC` e `IGSC`.
4. **Central das 6 FEIDs & Studio Folha Dupla:**
   - Permite consultar, imprimir em **1 página A4 (`1 de 1`)**, exportar em `.ODT` e editar versões/metas das **6 FEIDs** (`FEID 12-01/2024` a `FEID 10-01/2021`).

---

## Capítulo 18 — Painel Comando, Projeção Preditiva & Apresentação Trimestral
**Para que serve:** oferecer ao Encarregado e ao Comando uma visão executiva consolidada com projeção matemática de metas, pontos ofensores e geração de apresentação trimestral.

**Onde encontrar:** `Barra Lateral ▸ SGQ & Análises ▸ Painel Comando`.

**Sub-abas internas:**
- **Visão Executiva:** KPIs dos indicadores contra metas FEID, projeção estatística (*quantos erros ainda suporta* ou *quantos acertos consecutivos faltam para atingir a meta*), 2 gráficos executivos 3D (**Panorama Executivo** e **Distribuição Geral de Vereditos**), alertas operacionais priorizados (que podem ser marcados como **✓ Verificado** ou restaurados) e **Resumo Executivo IA**.
- **Aprovação Encarregado:** assinatura/aprovação formal dos fechamentos mensais/trimestrais pelo Encarregado.
- **Produtividade:** desempenho comparativo por Previsor, Analista e áreas críticas da METAREA V.
- **Lições Aprendidas:** registro de falhas recorrentes e ações preventivas adotadas pela equipe.
- **FEID & Parâmetros:** acesso direto às 6 FEIDs oficiais e configuração de metas.
- **Apresentação Trimestral (Studio Slides):** player visual em tela cheia de slides trimestrais prontos para briefing ao Comandante.

---

## Capítulo 19 — Atendimento ao Cliente CH-10 (Entrega em `.PDF` Oficial, `.ZIP`, `ITREC` & `IGSC`)
**Para que serve:** localizar e entregar com agilidade **Avisos de Mau Tempo**, **Boletins Meteoromarinha** e **Cartas Sinóticas** solicitados por navios, empresas, universidades, órgãos públicos ou usuários externos, além de calcular oficialmente o **ITREC** e o **IGSC**.

**Onde encontrar:** `Barra Lateral ▸ SGQ & Análises ▸ Atendimento`.

### 1. Sub-aba `Busca Rápida & Pacote .ZIP` (Entrega 100% em `.PDF`)
1. **Filtro Inicial Inteligente:** ao abrir a aba, o sistema seleciona automaticamente uma janela de **30 dias** (recuando para os 30 dias mais recentes com arquivos caso o mês atual ainda esteja sem registros, evitando tela vazia na virada de mês). Você também pode clicar em **Hoje**, **7d**, **30d**, **Mês**, **2026**, **Tudo** ou navegar pela árvore **Ano → Categoria → Mês** à esquerda.
2. **Formato Oficial para Clientes (`.PDF`):**
   - **Sem `.TXT` internos:** resumos internos de auditoria/SGQ (`Veredito`, `Previsor`, etc.) **nunca** aparecem na lista nem vão para o cliente;
   - **Avisos e Meteoromarinha sempre em `.PDF`:** arquivos que já estão em `.PDF` no R2 são mantidos idênticos ao original; documentos em `.ODT`, `.DOC`, `.DOCX` ou `.TXT` são convertidos automaticamente na hora pelo motor PDF nativo CHM em **`.PDF` oficial A4 padronizado** (com brasão/cabeçalho institucional azul-marinho e paginação `Página X de Y`), tanto no pacote **`.ZIP`** quanto ao clicar no botão individual **`⬇️`** ou em **`📄 Baixar PDF (Cliente)`** dentro da prévia **`👁️ Ver`**;
   - **Cartas Sinóticas:** entregues na imagem original (`.PNG`/`.JPG`/`.GIF`) dentro da pasta `CARTAS_SINOTICAS/` do `.ZIP`.
3. **Registrar Atendimento & E-mail Padrão com Pesquisa (`📝 Registrar Atendimento`):**
   - Preencha solicitante, e-mail, categoria CH-10 (*Informações SMM*, *Dados Meteorológicos*, etc.), assunto, responsável e data do contato inicial;
   - Clique em **`📦 Baixar .ZIP`** para gerar `ATENDIMENTO_SMM_AAAA-MM-DD_SOLICITANTE.zip` contendo o `INDICE_ATENDIMENTO.txt` e as pastas organizadas;
   - Use **Copiar E-mail** para copiar o texto institucional formatado já contendo o link da **Pesquisa de Satisfação (`pesquisa/`)** associado ao protocolo.

### 2. Sub-aba `📊 Relatórios & Estatísticas da Central` (`ITREC` & `IGSC`)
- **Registros de Atendimento:** tabela editável para lançar atendimentos avulsos, ajustar datas ou acompanhar o cálculo automático de **dias úteis** (`ITREC ≤ 2 d.u.`, descontando fins de semana e feriados cadastrados em **📅 Feriados e LIC**).
- **Questionário de Satisfação (`.ODT` e Lançamento `⭐ + Questionário IGSC`):** gere o questionário oficial em branco para anexar a atendimentos ou lance respostas recebidas nos 4 quesitos (*Ótimo*, *Regular*, *Ruim*), alimentando o cálculo anual do **IGSC** e os gráficos 3D em tela.
- **Atalhos Diretos:** gere na hora **`📄 Ficha ITREC (A4/.ODT)`** e **`📄 Ficha IGSC (A4/.ODT)`**.

---

## Capítulo 20 — Histórico de Rodadas, Lixeira & Recuperação da Nuvem
**Para que serve:** consultar o registro cronológico de serviços passados, auditorias executadas e recuperar dados ou arquivos da nuvem caso troque de computador ou limpe o navegador.

**Onde encontrar:**
- Histórico de Serviços Passados: `Passagem Serviço ▸ 📜 Histórico` ou `Barra Lateral ▸ SGQ & Análises ▸ Histórico`.
- Lixeira & Backup/Recuperação: `Barra Lateral ▸ Configurações` (e em `Comp. Avisos` / `Comp. Meteoromarinha` → **🚑 Verificar / Recuperar da Nuvem**).

- **Lixeira Recuperável (`SMM_TRASH`):** avisos do turno ou arquivos da Seção excluídos vão para a Lixeira antes de eliminação permanente, permitindo restauração com 1 clique.
- **Reindexação (`Reindexar da Nuvem`):** reconstrói o índice local completo a partir da tabela `smm_files_index` no Supabase + IndexedDB em poucos segundos.

---

# Parte IV — Configurações Centralizadas, Portais Auxiliares & Roteiros de Bolso

## Capítulo 21 — Configurações Centralizadas (Área Comum × Área Exclusiva CH-12.2)
**Onde encontrar:** `Barra Lateral (Rodapé) ▸ Configurações`.

- **Na Área Comum (sem login de Supervisor):**
  - Escolha de tema/cores de tela, alerta sonoro ligado/silenciado, horários de referência de turno e LDM, visualização rápida de backup JSON local e acionamento do Modo Guia.
- **Na Área Exclusiva (quando autenticado como Supervisor CH-12.2):**
  1. **Aparência & Gerais / Modo TV 42":** personalização visual, histórico e API SiMCosta.
  2. **Alertas Pop-up & Prazos PORT:** edição dos horários de disparo de PORTs e alertas personalizados.
  3. **Checklist & Meteoromarinha (100% Editável):** adicione, edite, reordene ou remova tarefas diárias do checklist e rotinas de Meteoromarinha `00Z`/`12Z`.
  4. **Autoridade Documentos (*Por ordem:*):** configure nome, posto e cargo do signatário usados em Requerimentos de Férias, Fichas ID e documentos oficiais.
  5. **Delegação (*Olho Atento*) & Usuários:** gerencie permissões de Supervisores, Operadores e substituições temporárias.
  6. **Pasta de Rede — Papeletas BPME:** defina o caminho de rede do Suboficial e o intervalo automático de sincronização.
  7. **Ponte Google Drive (5 TB):** conecta seu Google Apps Script (`SMM_Drive_Bridge.gs`) para auto-arquivar planilhas e arquivos grandes mantendo o token `SMM_BRIDGE_TOKEN` protegido exclusivamente como **Secret no Cloudflare Worker**.
  8. **API CH-11 (PNBOIA / REMObs):** configura URL base, headers e ajuste opcional de altura de mastro (`3.5m → 10m`) com a chave **`CH11_API_KEY`** armazenada **exclusivamente** no Cloudflare Worker (`/proxy/ch11`), nunca exposta no navegador ou Supabase.
  9. **APIs de IA (Gemini / ChatGPT):** gerencia chaves via Worker seguro com rodízio automático entre provedores em caso de cota excedida, para apoio em OCR de escalas/OS, auditoria e resumos executivos.

---

## Capítulo 22 — Portais Web Auxiliares & Infraestrutura Técnica
O sistema disponibiliza 6 links leves independentes (subpastas hospedadas junto ao aplicativo) para uso rápido no celular ou em terminais dedicados, todos sincronizados com o mesmo banco na nuvem:

| Subpasta / Link | Finalidade |
| :--- | :--- |
| **`sitrep/`** (`?sitrep=1`) | Marcação diária de presença/situação do militar até `09:30` diretamente do celular para o SITREP CH-12.2. |
| **`cadastro/`** (`?cadastro=1`) | Portal unificado de acesso para **Ficha Individual** ou **Papeleta de Capacitação** pelo celular. |
| **`ficha/`** | Preenchimento e atualização de Ficha Individual (Controle de Busca, IS, Férias, Cursos e Anexos) pelo celular, enviada para aprovação da Seção. |
| **`capacitacao/`** | Preenchimento e acompanhamento pelo celular da Papeleta de Capacitação SMM (`OI 40-03D`). |
| **`pesquisa/`** (`?pesquisa=1`) | Formulário público de **Pesquisa de Satisfação CH-10** enviado aos clientes externos após atendimento; alimenta diretamente o **IGSC**. |
| **`checklist/`** (`?modo=checklist`) | Modo focado em tela cheia do Checklist Operacional Diário para postos de plantão. |

**Infraestrutura e Segurança:**
- **Cloudflare R2 + Worker (`smm-r2-gateway`):** armazena milhares de arquivos originais (`.pdf`, `.odt`, `.doc`, `.docx`, `.png`, `.jpg`, `.gif`), serve proxy autenticado para NOAA NOMADS, API CH-11 (`CH11_API_KEY`), Google Drive (`SMM_BRIDGE_TOKEN`) e APIs de IA.
- **Supabase (Auth + PostgreSQL + Realtime):** controla login/sessões, sincroniza salas operacionais (`smm_sync_rooms`) e indexa metadados rápidos (`smm_files_index`).
- **IndexedDB & Sync Delta:** após a primeira carga, mantém o índice completo em cache local (`IndexedDB`) e consulta na nuvem apenas registros mais novos (`uploaded_at`), garantindo abertura e troca de abas em milissegundos.
- **CSP Restrita:** o sistema bloqueia avaliação dinâmica (`eval`/`new Function`), garantindo segurança contra injeção de scripts.

---

## Capítulo 23 — Roteiros Práticos de Bolso & Solução de Problemas Comuns

### Roteiro 1 — Plantão 24h (Diurno 07:30 e Noturno 19:00)
1. Ao assumir o turno, clique em **⋯ → ⚓ Turno** para ler o briefing (avarias, BPMEs vigentes e Ordens Permanentes).
2. Acompanhe o **Checklist 24h**, marcando cada faina no horário; verifique os alertas sonoros e o painel de BPMEs em vigor.
3. Em **Transmissões**, lance `INS Z`, `TRM Z`, referências e lotes extras de Avisos usando apenas números (a máscara coloca `:` sozinha).
4. Para confeccionar a Carta Sinótica (`12Z` ou `00Z`), abra **Carta Sinótica**, rode o **Crossfade** das últimas cartas, ative a **Sombra `-12h`**, abra a **Prancheta PGEN em Tela Inteira**, trace os sistemas e exporte **`.VGF`** para o GEMPAK.
5. Suba os arquivos produzidos no turno via **📎 Anexar Arquivos do Dia** (pode arrastar e soltar direto no botão!).
6. Preencha a **Passagem de Serviço** e confira a folha A4 (ou envie o **📢 Resumo** no chat/WhatsApp).
7. Na virada do ciclo diário, clique em **☀️ Novo Dia** para arquivar o serviço encerrado e começar um novo preenchimento zerado.

### Roteiro 2 — Fechamento Mensal (Supervisão / SGQ)
1. Confira em **Arquivos** se todos os **Avisos**, **Meteoromarinha**, **SHIP**, **Detalhes de Serviço** e **Cartas Sinóticas** do mês foram anexados (arraste a pasta do PC se faltar algum lote).
2. Abra **Comp. Avisos** → **`＋ Escolher Pastas / Arquivos`** (ou entre na pasta do mês em *Arquivos* e clique em **`⚡ Comparar esta pasta`**) e execute a comparação. Faça o mesmo em **Comp. Meteoromarinha**.
3. Acesse **Auditoria SGQ** para revisar todas as linhas `INCORRETO` com evidências técnicas e salve as justificativas.
4. Em **Gráficos SGQ → 📊 Planilhas do Sub**, confira as transmissões do mês (ou use **`📎 Anexar vigentes`** caso precise importar uma planilha consolidada do Sub) e baixe as versões `.ODS`/`.XLSX`.

### Roteiro 3 — Fechamento Trimestral & Atendimento ao Cliente
1. No **Painel Comando**, avalie projeções de meta, produtividade por Previsor/Área e registre **Aprovação do Encarregado** + **Lições Aprendidas**.
2. Em **Gráficos SGQ → 📄 Fichas Oficiais SGQ (ID)** (ou *Painel Comando*), confira `IAAMT`, `IAMET 24H`, `IAMET 48H`, `ITRMET`, `ITREC` e `IGSC` e clique em **📦 Baixar 8 Fichas (.ZIP de .ODT)** / **PDF A4**.
3. Quando chegar solicitação de cliente externo: acesse **Atendimento**, filtre o período/área, selecione os arquivos (que já aparecem em **`.PDF` oficial**, convertidos automaticamente se forem `.odt`/`.doc`), clique em **📝 Registrar Atendimento** e gere **📦 Baixar .ZIP** + copie o e-mail com o link da Pesquisa CH-10 (`pesquisa/`).

### Solução Rápida de Problemas Comuns
- **Acervo apareceu zerado em um computador novo:** abra `SGQ & Análises → Arquivos` (ou pré-voo de comparações) e clique em **🚑 Verificar / Recuperar da Nuvem** para reindexar do Supabase/IndexedDB.
- **Carta Sinótica sem internet NOMADS temporária:** selecione **`Open-Meteo (Fallback)`** no seletor `Fonte GFS` ou aguarde a publicação da janela oficial (`~09:30Z` para rodada `06Z`; `~21:30Z` para rodada `18Z`).
- **Previsor aparece duplicado ou com nome truncado:** vá em *Comp. Avisos* / *Meteoro* → menu `⋮` → **`🧹 Padronizar Previsores`** e execute a higienização em um clique.
- **Atualizar o sistema com dados antigos sem perder o novo layout:** use **📎 Anexar vigentes** dentro de *Planilhas do Sub* para as 2 planilhas de transmissão, e **+ Importar → Pastas do PC** em *Arquivos* para o acervo histórico.
