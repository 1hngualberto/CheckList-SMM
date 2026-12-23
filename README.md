# Checklist Diário 24h — SMM / CHM

Painel operacional em arquivo único (`index.html`) para o serviço diário 24h do Serviço Meteorológico Marinho (SMM / CHM), com suporte a **sincronização em tempo real entre múltiplos computadores** via Supabase Realtime.

## Recursos principais
- **Checklist 24h & Meteoromarinha Diário (12Z / 00Z)** integrados com alertas sonoros e sincronização automática de horários Zulu.
- **BPMEs em Vigor & Controle de Transmissões** (PORT 12/18/00, SafetyNET, Iridium, Rio Rádio, Avisos) com exportação `.DOC`.
- **Sinais de Bandeira (CIS)** com previsão automática em segundo plano para o dia seguinte e geração da folha A4 oficial.
- **Passagem de Serviço A4, Escala e Controle de Avarias (Campo E)** com prazos obrigatórios e **Briefing de Assunção de Turno com Voz Natural**.
- **Gerador, Planilha Visual & Acervo de Alertas CNPA** com comparação automática (METAR SBRJ + Boias SiMCosta + Satélite/Marés) e exportação em `.HTML`, `.XLS` estilizado e `.CSV`.
- **Sincronização ao Vivo (`☁️`)**: quando conectado a um projeto Supabase, todas as marcações feitas em um computador aparecem automaticamente nos demais terminais da seção, com bloqueio opcional por PIN.

## Publicação no GitHub Pages
1. Crie um repositório no GitHub (ex.: `checklist-smm`).
2. Envie o conteúdo desta pasta (`deploy-github`) para a branch `main`.
3. No repositório no GitHub, acesse **Settings → Pages → Build and deployment → Source: Deploy from a branch (`main` / `/root`)**.
4. Compartilhe o link `https://<seu-usuario>.github.io/<repositorio>/` com a equipe.
