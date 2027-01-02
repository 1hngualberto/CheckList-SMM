// Service Worker — Sistema de Gestão Operacional SMM (CH-12.2 / CHM)
// v55.6 P1-D: pré-cache leve (sem seed 225 KB nem ApexCharts 527 KB), instalação tolerante a falhas
// parciais (Promise.allSettled), timeout de 4s na navegação offline/instável e fallback ignoreSearch.
const SMM_SW_CACHE = 'smm-ch122-shell-v66.0';
const SMM_SHELL_ASSETS = [
  './',
  './index.html',
  './docs/LIVRO_SISTEMA_SMM.html',
  './manifest.webmanifest',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/img/sgq-parallax-hero.svg',
  './assets/img/sgq-parallax-radar.svg',
  './assets/css/smm-tokens.css?v=66.0',
  './assets/css/smm-styles.css?v=66.0',
  './assets/css/smm-shell-v51.css?v=66.0',
  './assets/css/smm-carta-sinotica.css?v=66.0',
  './assets/js/00-assets-b64.js?v=66.0',
  './assets/js/01-core-operacao.js?v=66.0',
  './assets/js/02-sync-chat-secao.js?v=66.0',
  './assets/js/03-auditoria-sgq-comando.js?v=66.0',
  './assets/js/04-secao122-sitrep.js?v=66.0',
  './assets/js/05-usuarios-nav.js?v=66.0',
  './assets/js/06-pwa-storage-audit.js?v=66.0',
  './assets/js/07-collab-merge.js?v=66.0',
  './assets/js/08-ai-gemini-preditivo.js?v=66.0',
  './assets/js/09-ux-progresso-busca-ajuda.js?v=66.0',
  './assets/js/11-submoura-sgq-docs.js?v=66.0',
  './assets/js/12-perf-odt-v43.js?v=66.0',
  './assets/js/13-sync-sharding-incremental-v43_1.js?v=66.0',
  './assets/js/14-comp-preflight-detalhe-v43_2.js?v=66.0',
  './assets/js/15-comp-motor-colab-v44.js?v=66.0',
  './assets/js/16-ux-operacional-admin-v45.js?v=66.0',
  './assets/js/17-agenda-rh-supervisor-v46.js?v=66.0',
  './assets/js/18-ux-clean-v47.js?v=66.0',
  './assets/js/19-secao-explorer-ferias-v48.js?v=66.0',
  './assets/js/20-comp-live-monitor-v50.js?v=66.0',
  './assets/js/21-storage-perf-v50.js?v=66.0',
  './assets/js/22-shell-mobile-v51.js?v=66.0',
  './assets/js/23-sgq-apex-encarregado-v53.js?v=66.0',
  './assets/js/24-bpme-central-v56.js?v=66.0',
  './assets/js/25-meteoro-contingencia-v57.js?v=66.0',
  './assets/js/27-central-senhas-mestre-v57.js?v=66.0',
  './assets/js/28-atendimento-ch10-v58.js?v=66.0',
  './assets/js/29-checklist-ux-v58_1.js?v=66.0',
  './assets/js/33-carta-sinotica-vgf-v59.js?v=66.0',
  './assets/js/34-carta-sinotica-pgen-v60.js?v=66.0',
  './assets/js/30-carta-sinotica-v59.js?v=66.0',
  './assets/js/35-manual-sistema-v64.js?v=66.0'
];

function fetchComTimeoutSw(req, timeoutMs = 4000) {
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  let timer = null;
  if (ac) timer = setTimeout(() => { try { ac.abort(); } catch (_) {} }, timeoutMs);
  const opts = { cache: 'no-cache' };
  if (ac) opts.signal = ac.signal;
  return fetch(req, opts).finally(() => { if (timer) clearTimeout(timer); });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SMM_SW_CACHE)
      .then((cache) => Promise.allSettled(SMM_SHELL_ASSETS.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SMM_SW_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Nunca intercepta origens externas (Supabase, Open-Meteo, ViaCEP, CDNs, ESPN, METAR, etc.)
  if (url.origin !== self.location.origin) return;

  // Cache-First com atualização em fundo para ícones, imagens OG e bundles lazy pesados (seed/ApexCharts)
  const isLazyHeavy = url.pathname.endsWith('/10-submoura-seed-2026.js')
    || url.pathname.endsWith('/apexcharts.min.js')
    || url.pathname.endsWith('/26-meteoro-site-map-template.js')
    || url.pathname.endsWith('/31-carta-sinotica-mapa-base.js')
    || url.pathname.endsWith('/32-carta-sinotica-clima-10anos.js');
  if (url.pathname.includes('/assets/icons/') || url.pathname.includes('/assets/og/') || isLazyHeavy) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(SMM_SW_CACHE).then((c) => c.put(req, clone));
          }
          return res;
        }).catch(() => cached || caches.match(req, { ignoreSearch: true }));
        return cached || net;
      })
    );
    return;
  }

  // Navegação HTML: Network-First com timeout de 4s para não travar no celular em rede instável
  if (req.mode === 'navigate') {
    event.respondWith(
      fetchComTimeoutSw(req, 4000)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(SMM_SW_CACHE).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(async () => {
          const exact = await caches.match(req) || await caches.match(req, { ignoreSearch: true });
          if (exact) return exact;
          const fallback = await caches.match('./index.html') || await caches.match('./index.html', { ignoreSearch: true });
          if (fallback) return fallback;
          return new Response('Sem conexão no momento. Recarregue quando a rede voltar.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        })
    );
    return;
  }

  // Para CSS e JS da aplicação: Network-First com fallback por ignoreSearch
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(SMM_SW_CACHE).then((c) => c.put(req, clone));
        }
        return res;
      })
      .catch(async () => {
        const exact = await caches.match(req) || await caches.match(req, { ignoreSearch: true });
        if (exact) return exact;
        return new Response('Sem conexão no momento. Recarregue quando a rede voltar.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
  );
});
