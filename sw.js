// Service Worker — Sistema de Gestão Operacional SMM (CH-12.2 / CHM)
// Estratégia segura: Network-First para HTML/CSS/JS (sempre busca atualizações quando online)
// e fallback automático do cache se a internet oscilar; NUNCA intercepta APIs externas nem Supabase.
const SMM_SW_CACHE = 'smm-ch122-shell-v53.2';
const SMM_SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/img/sgq-parallax-hero.svg',
  './assets/img/sgq-parallax-radar.svg',
  './assets/css/smm-tokens.css?v=53.2',
  './assets/css/smm-styles.css?v=53.2',
  './assets/css/smm-shell-v51.css?v=53.2',
  './assets/js/00-assets-b64.js?v=53.2',
  './assets/js/01-core-operacao.js?v=53.2',
  './assets/js/02-sync-chat-secao.js?v=53.2',
  './assets/js/03-auditoria-sgq-comando.js?v=53.2',
  './assets/js/04-secao122-sitrep.js?v=53.2',
  './assets/js/05-usuarios-nav.js?v=53.2',
  './assets/js/06-pwa-storage-audit.js?v=53.2',
  './assets/js/07-collab-merge.js?v=53.2',
  './assets/js/08-ai-gemini-preditivo.js?v=53.2',
  './assets/js/09-ux-progresso-busca-ajuda.js?v=53.2',
  './assets/js/10-submoura-seed-2026.js?v=53.2',
  './assets/js/11-submoura-sgq-docs.js?v=53.2',
  './assets/js/12-perf-odt-v43.js?v=53.2',
  './assets/js/13-sync-sharding-incremental-v43_1.js?v=53.2',
  './assets/js/14-comp-preflight-detalhe-v43_2.js?v=53.2',
  './assets/js/15-comp-motor-colab-v44.js?v=53.2',
  './assets/js/16-ux-operacional-admin-v45.js?v=53.2',
  './assets/js/17-agenda-rh-supervisor-v46.js?v=53.2',
  './assets/js/18-ux-clean-v47.js?v=53.2',
  './assets/js/19-secao-explorer-ferias-v48.js?v=53.2',
  './assets/js/20-comp-live-monitor-v50.js?v=53.2',
  './assets/js/21-storage-perf-v50.js?v=53.2',
  './assets/js/22-shell-mobile-v51.js?v=53.2',
  './assets/js/vendor/apexcharts.min.js?v=53.2',
  './assets/js/23-sgq-apex-encarregado-v53.js?v=53.2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SMM_SW_CACHE)
      .then((cache) => cache.addAll(SMM_SHELL_ASSETS).catch(() => {}))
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

  // Para ícones PNG e imagens de prévia OG estáticas: Cache-First com atualização em fundo
  if (url.pathname.includes('/assets/icons/') || url.pathname.includes('/assets/og/')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(SMM_SW_CACHE).then((c) => c.put(req, clone));
          }
          return res;
        }).catch(() => cached);
        return cached || net;
      })
    );
    return;
  }

  // Para HTML, CSS e JS da aplicação: Network-First (sempre atualizado quando online; resiliente offline)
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
        const exact = await caches.match(req);
        if (exact) return exact;
        if (req.mode === 'navigate') {
          const fallback = await caches.match('./index.html');
          if (fallback) return fallback;
        }
        return new Response('Sem conexão no momento. Recarregue quando a rede voltar.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
  );
});
