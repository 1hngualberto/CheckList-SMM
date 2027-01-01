// =============================================================================
// MÓDULO 15 (v44.0): MOTOR DE COMPARAÇÃO CIENTÍFICO COLAB (AVISOS & METEOROMARINHA)
// Portado dos notebooks oficiais CHM/SMM (com melhorias de polígono, CORS e lote):
//   - Polígonos oficiais NORMAM-701/DHN (regra >= 5% por grade) + 148 marcos costeiros
//   - Decodificador FM-13 SHIP completo (iw m/s->kt, VV WMO 4377, ondas sqrt(hw²+sw²),
//     direção 3xxxx, janela estrita UTC ±6h em Avisos e data exata em Meteoromarinha)
//   - METAR/SPECI costeiro (32 estações <=10 km) + 9 Plataformas Offshore Bacia de Campos
//     (<=20 km, reduzidas a 10 m via lei de potência exp=0.11) via IEM ASOS (CORS *)
//   - 13 Boias SiMCosta (API pública oficial CORS *, filtro sentinelas <-90)
//   - Contingência ERA5 Archive + Forecast + Marine + Historical Forecast (batch multi-ponto)
//   - Meteoromarinha 24H/48H com avaliação dos 6 parâmetros SGQ (WW, Vdd, Vff, OndD, OndH, Vis)
//     e atribuição Previsor (dt_prev: D-1 24H / D-2 48H) + Analista (dt_alvo)
// =============================================================================

const SMM_V44_ENGINE_VERSION = '44.2';
if (typeof globalThis !== 'undefined') globalThis.SMM_V44_ENGINE_VERSION = SMM_V44_ENGINE_VERSION;

const SMM_CH11_CFG_KEY_V52 = 'smm_ch11_api_cfg_v52';
const SMM_V44_ALTURA_MASTRO_PADRAO_M = 3.5;
const SMM_V44_QC_FLAGS_PNBOIA_ACEITAS = new Set([0, 1, 2, 51, 53, 54, 55, 56, 57, 58]);

const SMM_V44_BOIAS_CH11_META = {
  minuano:    { nome: 'Boia Minuano (RS)',        modelo: 'BMO',     lat: -32.90, lon: -50.80, area: 'ALFA',    usa_vento: true,  usa_onda: true, altura_mastro_m: 3.5 },
  rio_grande: { nome: 'Boia Rio Grande (RS)',     modelo: 'TRIAXYS', lat: -32.18, lon: -52.08, area: 'ALFA',    usa_vento: false, usa_onda: true, altura_mastro_m: 3.5 },
  bmo_br_01:  { nome: 'BMO-BR-01 (Santos)',       modelo: 'BMO-BR',  lat: -25.43, lon: -45.03, area: 'CHARLIE', usa_vento: true,  usa_onda: true, altura_mastro_m: 3.5 },
  itajai:     { nome: 'Boia Itajaí (SC)',         modelo: 'AXYS-3M', lat: -27.40, lon: -47.26, area: 'BRAVO',   usa_vento: true,  usa_onda: true, altura_mastro_m: 3.5 },
  imbituba:   { nome: 'Ondógrafo Imbituba (SC)',  modelo: 'TRIAXYS', lat: -28.23, lon: -48.65, area: 'CHARLIE', usa_vento: false, usa_onda: true, altura_mastro_m: 3.5 },
  paranagua:  { nome: 'Ondógrafo Paranaguá (PR)', modelo: 'TRIAXYS', lat: -25.55, lon: -48.31, area: 'CHARLIE', usa_vento: false, usa_onda: true, altura_mastro_m: 3.5 },
  alcatrazes: { nome: 'Spotter Alcatrazes (SP)',  modelo: 'SPOTTER', lat: -24.10, lon: -45.70, area: 'CHARLIE', usa_vento: false, usa_onda: true, altura_mastro_m: 0.5 },
  bmo_br_02:  { nome: 'BMO-BR-02 (Campos)',       modelo: 'BMO-BR',  lat: -22.81, lon: -40.10, area: 'DELTA',   usa_vento: true,  usa_onda: true, altura_mastro_m: 3.5 },
  ponta_ubu:  { nome: 'Spotter Ponta do Ubu (ES)',modelo: 'SPOTTER', lat: -20.79, lon: -40.57, area: 'DELTA',   usa_vento: false, usa_onda: true, altura_mastro_m: 0.5 },
  abrolhos:   { nome: 'Spotter Abrolhos (BA)',    modelo: 'SPOTTER', lat: -17.96, lon: -38.70, area: 'ECHO',    usa_vento: false, usa_onda: true, altura_mastro_m: 0.5 },
  maceio:     { nome: 'Boia Maceió (AL)',         modelo: 'SPOTTER', lat: -9.68,  lon: -35.72, area: 'FOXTROT', usa_vento: false, usa_onda: true, altura_mastro_m: 0.5 },
  recife:     { nome: 'Boia Recife (PE)',         modelo: 'BMO',     lat: -8.15,  lon: -34.56, area: 'FOXTROT', usa_vento: true,  usa_onda: true, altura_mastro_m: 3.5 },
  fortaleza:  { nome: 'Boia Fortaleza (CE)',      modelo: 'AXYS-3M', lat: -3.21,  lon: -38.43, area: 'GOLF',    usa_vento: true,  usa_onda: true, altura_mastro_m: 3.5 }
};

const SMM_V44_ORDEM_AREAS = [
  'ALFA', 'BRAVO', 'CHARLIE', 'DELTA', 'ECHO',
  'FOXTROT', 'GOLF', 'HOTEL', 'SUL OCEÂNICA', 'NORTE OCEÂNICA'
];

const SMM_V44_AREAS_OCEANICAS = new Set(['BRAVO', 'SUL OCEÂNICA', 'NORTE OCEÂNICA']);

const SMM_V44_POLIGONOS_METAREA_V = {
  'ALFA': [[-53.37,-33.73],[-48.00,-35.83],[-43.00,-31.00],[-48.82,-28.60],[-49.72,-29.33],[-50.20,-30.18],[-52.10,-32.03]],
  'CHARLIE': [[-48.82,-28.60],[-42.00,-23.01],[-43.17,-22.95],[-44.71,-23.22],[-46.33,-23.96],[-47.92,-25.01],[-48.50,-25.52],[-48.66,-26.90],[-48.55,-27.60]],
  'BRAVO': [[-48.82,-28.60],[-43.00,-31.00],[-38.00,-26.00],[-42.00,-23.01]],
  'DELTA': [[-42.00,-23.01],[-38.00,-26.00],[-33.00,-21.00],[-39.20,-17.77],[-39.75,-18.71],[-40.29,-20.31],[-41.05,-22.04]],
  'ECHO': [[-39.20,-17.77],[-33.00,-21.00],[-33.00,-15.00],[-38.53,-13.02],[-39.03,-14.79],[-39.06,-16.45]],
  'FOXTROT': [[-38.53,-13.02],[-33.00,-15.00],[-29.00,-3.00],[-35.20,-5.75],[-34.87,-8.05],[-35.73,-9.66],[-37.05,-10.95]],
  'GOLF': [[-35.20,-5.75],[-29.00,-3.00],[-38.00,2.00],[-44.30,-2.48],[-41.77,-2.90],[-38.52,-3.72],[-35.48,-5.16]],
  'HOTEL': [[-44.30,-2.48],[-38.00,2.00],[-49.00,7.00],[-51.55,4.43],[-49.92,1.68],[-48.50,-1.45],[-46.10,-1.20]],
  'SUL OCEÂNICA': [[-33.00,-15.00],[-20.00,-15.00],[-20.00,-35.83],[-48.00,-35.83],[-43.00,-31.00],[-38.00,-26.00],[-33.00,-21.00]],
  'NORTE OCEÂNICA': [[-33.00,-15.00],[-20.00,-15.00],[-20.00,7.00],[-49.00,7.00],[-38.00,2.00],[-29.00,-3.00]]
};

const SMM_V44_TABELA_BEAUFORT_KT = {
  0: [0, 0], 1: [1, 3], 2: [4, 6], 3: [7, 10], 4: [11, 16],
  5: [17, 21], 6: [22, 27], 7: [28, 33], 8: [34, 40], 9: [41, 47],
  10: [48, 55], 11: [56, 63], 12: [64, 85]
};

const SMM_V44_VIS_FAIXAS = {
  0: 'Faixa 0 (< 1000 m / Nevoeiro)',
  1: 'Faixa 1 (1000-4000 m / Restrita)',
  2: 'Faixa 2 (4000-10000 m / Moderada)',
  3: 'Faixa 3 (>= 10000 m / Boa)'
};

const SMM_V44_MAPA_DIRECOES_GRAUS = {
  N: 0.0, NNE: 22.5, NE: 45.0, ENE: 67.5,
  E: 90.0, L: 90.0, ESE: 112.5, SE: 135.0, SSE: 157.5,
  S: 180.0, SSW: 202.5, SW: 225.0, SO: 225.0, WSW: 247.5,
  W: 270.0, O: 270.0, WNW: 292.5, NW: 315.0, NO: 315.0, NNW: 337.5
};

const SMM_V44_ESTACOES_METAR_COSTA = {
  SBRG: { lat: -32.0822, lon: -52.1647, nome: 'Rio Grande/RS', area: 'ALFA' },
  SBPK: { lat: -31.7183, lon: -52.3278, nome: 'Pelotas/RS', area: 'ALFA' },
  SBTR: { lat: -29.4150, lon: -49.8100, nome: 'Torres/RS', area: 'ALFA' },
  SBJA: { lat: -28.6753, lon: -49.0603, nome: 'Jaguaruna/SC', area: 'ALFA' },
  SBFL: { lat: -27.6703, lon: -48.5525, nome: 'Florianópolis/SC', area: 'CHARLIE' },
  SBNF: { lat: -26.8797, lon: -48.6514, nome: 'Navegantes/SC', area: 'CHARLIE' },
  SBJV: { lat: -26.2244, lon: -48.7972, nome: 'Joinville/SC', area: 'CHARLIE' },
  SBST: { lat: -23.9253, lon: -46.2875, nome: 'Santos/SP', area: 'CHARLIE' },
  SBSC: { lat: -22.9325, lon: -43.7192, nome: 'Santa Cruz/RJ', area: 'CHARLIE' },
  SBJR: { lat: -22.9875, lon: -43.3700, nome: 'Jacarepaguá/RJ', area: 'CHARLIE' },
  SBGL: { lat: -22.8089, lon: -43.2436, nome: 'Galeão/RJ', area: 'CHARLIE' },
  SBRJ: { lat: -22.9105, lon: -43.1631, nome: 'Santos Dumont/RJ', area: 'CHARLIE' },
  SBES: { lat: -22.8131, lon: -42.0928, nome: 'S. Pedro Aldeia/RJ', area: 'CHARLIE' },
  SBCB: { lat: -22.9217, lon: -42.0742, nome: 'Cabo Frio/RJ', area: 'CHARLIE' },
  SBME: { lat: -22.3431, lon: -41.7661, nome: 'Macaé/RJ', area: 'DELTA' },
  SBFS: { lat: -22.0306, lon: -41.0686, nome: 'Farol de São Tomé/RJ', area: 'DELTA' },
  SBCP: { lat: -21.6983, lon: -41.3017, nome: 'Campos/RJ', area: 'DELTA' },
  SBVT: { lat: -20.2581, lon: -40.2864, nome: 'Vitória/ES', area: 'DELTA' },
  SBPS: { lat: -16.4386, lon: -39.0808, nome: 'Porto Seguro/BA', area: 'ECHO' },
  SBIL: { lat: -14.8160, lon: -39.0332, nome: 'Ilhéus/BA', area: 'ECHO' },
  SBSV: { lat: -12.9086, lon: -38.3225, nome: 'Salvador/BA', area: 'ECHO' },
  SBAR: { lat: -10.9840, lon: -37.0703, nome: 'Aracaju/SE', area: 'FOXTROT' },
  SBMO: { lat: -9.5108, lon: -35.7917, nome: 'Maceió/AL', area: 'FOXTROT' },
  SBRF: { lat: -8.1268, lon: -34.9230, nome: 'Recife/PE', area: 'FOXTROT' },
  SBJP: { lat: -7.1458, lon: -34.9486, nome: 'João Pessoa/PB', area: 'FOXTROT' },
  SBNT: { lat: -5.9114, lon: -35.2477, nome: 'Natal/RN', area: 'FOXTROT' },
  SBFN: { lat: -3.8549, lon: -32.4233, nome: 'F. de Noronha/PE', area: 'GOLF' },
  SBFZ: { lat: -3.7763, lon: -38.5326, nome: 'Fortaleza/CE', area: 'GOLF' },
  SBPB: { lat: -2.8938, lon: -41.7320, nome: 'Parnaíba/PI', area: 'GOLF' },
  SBSL: { lat: -2.5854, lon: -44.2341, nome: 'São Luís/MA', area: 'GOLF' },
  SBBE: { lat: -1.3793, lon: -48.4763, nome: 'Belém/PA', area: 'HOTEL' },
  SBMQ: { lat: 0.0507, lon: -51.0722, nome: 'Macapá/AP', area: 'HOTEL' }
};

const SMM_V44_PLATAFORMAS_OFFSHORE = {
  SBLB: { lat: -22.1094, lon: -39.9169, elev_m: 22.6, nome: 'Plataforma P-25 (Albacora)', area: 'DELTA' },
  SBEI: { lat: -22.1715, lon: -40.1220, elev_m: 45.0, nome: 'Plataforma PRA-1 (Albacora)', area: 'DELTA' },
  SBRC: { lat: -21.9050, lon: -39.7372, elev_m: 32.0, nome: 'Plataforma P-52 (Roncador)', area: 'DELTA' },
  SBMM: { lat: -22.3572, lon: -40.0906, elev_m: 32.3, nome: 'Plataforma P-20 (Marlim)', area: 'DELTA' },
  SBNA: { lat: -22.3733, lon: -40.4131, elev_m: 40.0, nome: 'Plataforma PNA-2 (Namorado)', area: 'DELTA' },
  SBLI: { lat: -22.6339, lon: -40.0933, elev_m: 59.5, nome: 'Plataforma P-51 (Marlim Sul)', area: 'DELTA' },
  SBEC: { lat: -22.6775, lon: -40.6061, elev_m: 37.0, nome: 'Plataforma P-15 (Enchova)', area: 'DELTA' },
  SBEN: { lat: -22.7081, lon: -40.6931, elev_m: 22.4, nome: 'Plataforma PCE-1 (Enchova)', area: 'DELTA' },
  SBMP: { lat: -22.7958, lon: -40.7646, elev_m: 61.0, nome: 'Plataforma PPM-1 (Pampo)', area: 'DELTA' }
};

const SMM_V44_TODAS_ESTACOES_METAR = { ...SMM_V44_ESTACOES_METAR_COSTA, ...SMM_V44_PLATAFORMAS_OFFSHORE };

const SMM_V44_BOIAS_SIMCOSTA = {
  1: { nome: 'RS-1 (Rio Grande)', lat: -32.18, lon: -52.08, area: 'ALFA' },
  2: { nome: 'RS-2 (Rio Grande)', lat: -32.13, lon: -52.10, area: 'ALFA' },
  3: { nome: 'SC-1 (Florianópolis)', lat: -27.27, lon: -48.42, area: 'CHARLIE' },
  5: { nome: 'SP-1 (São Sebastião)', lat: -23.83, lon: -45.42, area: 'CHARLIE' },
  6: { nome: 'RJ-1 (Copacabana)', lat: -22.98, lon: -43.17, area: 'CHARLIE' },
  7: { nome: 'RJ-2 (Rio de Janeiro)', lat: -23.02, lon: -43.15, area: 'CHARLIE' },
  8: { nome: 'ES-1 (Vitória)', lat: -20.32, lon: -40.27, area: 'DELTA' },
  9: { nome: 'BA-1 (Salvador)', lat: -12.99, lon: -38.54, area: 'ECHO' },
  10: { nome: 'RJ-3 (Baía Guanabara)', lat: -22.93, lon: -43.14, area: 'CHARLIE' },
  11: { nome: 'RJ-4 (Ilha Grande)', lat: -23.15, lon: -44.22, area: 'CHARLIE' },
  12: { nome: 'RS-4 (Tramandaí)', lat: -30.01, lon: -50.12, area: 'ALFA' },
  14: { nome: 'PR-1 (Paranaguá)', lat: -25.55, lon: -48.31, area: 'CHARLIE' },
  16: { nome: 'PE-1 (Suape/Recife)', lat: -8.39, lon: -34.95, area: 'FOXTROT' }
};

const SMM_V44_PONTOS_REPRESENTATIVOS_AREAS = {
  'ALFA': [[-32.0, -50.5], [-29.5, -49.0], [-33.0, -51.5]],
  'BRAVO': [[-26.5, -44.5], [-24.5, -42.5], [-28.0, -42.0]],
  'CHARLIE': [[-25.5, -46.5], [-23.5, -43.5], [-24.2, -45.0]],
  'DELTA': [[-21.5, -40.0], [-19.5, -39.0], [-20.5, -39.5]],
  'ECHO': [[-16.0, -38.2], [-14.0, -38.0], [-15.0, -38.1]],
  'FOXTROT': [[-9.5, -35.0], [-6.5, -34.5], [-8.0, -34.6]],
  'GOLF': [[-3.5, -38.5], [-2.5, -41.5], [-3.0, -40.0]],
  'HOTEL': [[0.5, -47.5], [3.0, -49.5], [1.8, -48.5]],
  'SUL OCEÂNICA': [[-30.0, -42.0], [-27.0, -38.0], [-33.0, -45.0], [-25.0, -35.0]],
  'NORTE OCEÂNICA': [[-5.0, -30.0], [0.0, -28.0], [5.0, -25.0]],
  'SUL OCEÂNICA - SUL DE 30S OESTE DE 030W': [[-33.0, -42.0], [-31.5, -35.0], [-34.0, -38.0]],
  'SUL OCEÂNICA - SUL DE 30S LESTE DE 030W': [[-33.0, -25.0], [-31.5, -22.0], [-34.0, -24.0]],
  'SUL OCEÂNICA - ENTRE 30S E 25S': [[-27.5, -38.0], [-27.5, -26.0], [-28.0, -32.0]],
  'SUL OCEÂNICA - NORTE DE 25S': [[-22.5, -35.0], [-22.5, -25.0], [-20.0, -28.0]]
};

const SMM_V44_METEORO_ESTACOES_AREA = {
  'ALFA': ['SBRG', 'SBPK', 'SBTR', 'SBJA'],
  'BRAVO': [],
  'CHARLIE': ['SBFL', 'SBNF', 'SBJV', 'SBST', 'SBSC', 'SBJR', 'SBGL', 'SBRJ', 'SBES', 'SBCB'],
  'DELTA': ['SBME', 'SBFS', 'SBCP', 'SBVT', 'SBLB', 'SBEI', 'SBRC', 'SBMM', 'SBNA', 'SBLI', 'SBEC', 'SBEN', 'SBMP'],
  'ECHO': ['SBPS', 'SBIL', 'SBSV'],
  'FOXTROT': ['SBAR', 'SBMO', 'SBRF', 'SBJP', 'SBNT'],
  'GOLF': ['SBSL', 'SBPB', 'SBFZ', 'SBFN'],
  'HOTEL': ['SBMQ', 'SBBE'],
  'SUL OCEÂNICA': [],
  'NORTE OCEÂNICA': [],
  'SUL OCEÂNICA - SUL DE 30S OESTE DE 030W': [],
  'SUL OCEÂNICA - SUL DE 30S LESTE DE 030W': [],
  'SUL OCEÂNICA - ENTRE 30S E 25S': [],
  'SUL OCEÂNICA - NORTE DE 25S': []
};

const SMM_V44_MARCOS_COSTEIROS = [
  ['CHUI', -33.75, -53.37, 'ALFA'], ['SANTA VITORIA DO PALMAR', -33.52, -53.36, 'ALFA'],
  ['CASSINO', -32.18, -52.16, 'ALFA'], ['RIO GRANDE', -32.03, -52.10, 'ALFA'],
  ['PELOTAS', -31.77, -52.34, 'ALFA'], ['MOSTARDAS', -31.10, -50.90, 'ALFA'],
  ['MOSTARDA', -31.10, -50.90, 'ALFA'], ['SOLIDAO', -30.70, -50.48, 'ALFA'],
  ['CIDREIRA', -30.18, -50.20, 'ALFA'], ['TRAMANDAI', -29.98, -50.13, 'ALFA'],
  ['IMBE', -29.97, -50.12, 'ALFA'], ['CAPAO DA CANOA', -29.75, -50.01, 'ALFA'],
  ['TORRES', -29.33, -49.72, 'ALFA'], ['ARARANGUA', -28.94, -49.49, 'ALFA'],
  ['JAGUARUNA', -28.61, -49.02, 'ALFA'], ['SANTA MARTA', -28.61, -48.83, 'ALFA'],
  ['LAGUNA', -28.48, -48.78, 'CHARLIE'], ['IMBITUBA', -28.24, -48.67, 'CHARLIE'],
  ['GAROPABA', -28.02, -48.61, 'CHARLIE'], ['FLORIANOPOLIS', -27.60, -48.55, 'CHARLIE'],
  ['TIJUCAS', -27.24, -48.63, 'CHARLIE'], ['ITAPEMA', -27.09, -48.61, 'CHARLIE'],
  ['BALNEARIO CAMBORIU', -26.99, -48.63, 'CHARLIE'], ['ITAJAI', -26.90, -48.66, 'CHARLIE'],
  ['NAVEGANTES', -26.88, -48.65, 'CHARLIE'], ['BARRA VELHA', -26.63, -48.68, 'CHARLIE'],
  ['SAO FRANCISCO DO SUL', -26.24, -48.63, 'CHARLIE'], ['JOINVILLE', -26.30, -48.84, 'CHARLIE'],
  ['GUARATUBA', -25.88, -48.57, 'CHARLIE'], ['MATINHOS', -25.82, -48.54, 'CHARLIE'],
  ['PONTAL DO PARANA', -25.67, -48.51, 'CHARLIE'], ['PARANAGUA', -25.52, -48.50, 'CHARLIE'],
  ['CANANEIA', -25.01, -47.92, 'CHARLIE'], ['ILHA COMPRIDA', -24.74, -47.54, 'CHARLIE'],
  ['IGUAPE', -24.70, -47.55, 'CHARLIE'], ['PERUIBE', -24.32, -47.00, 'CHARLIE'],
  ['ITANHAEM', -24.18, -46.79, 'CHARLIE'], ['MONGAGUA', -24.09, -46.62, 'CHARLIE'],
  ['PRAIA GRANDE', -24.01, -46.41, 'CHARLIE'], ['SAO VICENTE', -23.96, -46.39, 'CHARLIE'],
  ['SANTOS', -23.96, -46.33, 'CHARLIE'], ['GUARUJA', -23.99, -46.25, 'CHARLIE'],
  ['BERTIOGA', -23.85, -46.14, 'CHARLIE'], ['SAO SEBASTIAO', -23.80, -45.40, 'CHARLIE'],
  ['ILHABELA', -23.78, -45.35, 'CHARLIE'], ['CARAGUATATUBA', -23.62, -45.41, 'CHARLIE'],
  ['UBATUBA', -23.43, -45.07, 'CHARLIE'], ['PARATY', -23.22, -44.71, 'CHARLIE'],
  ['PARATI', -23.22, -44.71, 'CHARLIE'], ['ILHA GRANDE', -23.14, -44.23, 'CHARLIE'],
  ['ANGRA DOS REIS', -23.00, -44.31, 'CHARLIE'], ['MANGARATIBA', -22.96, -44.04, 'CHARLIE'],
  ['ITAGUAI', -22.92, -43.78, 'CHARLIE'], ['MARAMBAIA', -23.05, -43.95, 'CHARLIE'],
  ['RIO DE JANEIRO', -22.95, -43.17, 'CHARLIE'], ['NITEROI', -22.89, -43.12, 'CHARLIE'],
  ['GUANABARA', -22.95, -43.15, 'CHARLIE'], ['MARICA', -22.92, -42.82, 'CHARLIE'],
  ['SAQUAREMA', -22.93, -42.50, 'CHARLIE'], ['ARARUAMA', -22.87, -42.34, 'CHARLIE'],
  ['ARRAIAL DO CABO', -22.96, -42.02, 'CHARLIE'], ['CABO FRIO', -22.88, -42.01, 'DELTA'],
  ['BUZIOS', -22.75, -41.88, 'DELTA'], ['RIO DAS OSTRAS', -22.52, -41.94, 'DELTA'],
  ['MACAE', -22.37, -41.78, 'DELTA'], ['SAO TOME', -22.04, -41.05, 'DELTA'],
  ['CAMPOS DOS GOYTACAZES', -21.75, -41.32, 'DELTA'], ['SAO JOAO DA BARRA', -21.64, -41.05, 'DELTA'],
  ['SAO FRANCISCO DE ITABAPOANA', -21.47, -41.10, 'DELTA'], ['MARATAIZES', -21.04, -40.82, 'DELTA'],
  ['ITAOCA', -20.91, -40.76, 'DELTA'], ['ITAPEMIRIM', -21.01, -40.80, 'DELTA'], ['ANCHIETA', -20.80, -40.64, 'DELTA'],
  ['GUARAPARI', -20.67, -40.50, 'DELTA'], ['VILA VELHA', -20.33, -40.29, 'DELTA'],
  ['VITORIA', -20.31, -40.29, 'DELTA'], ['TUBARAO', -20.28, -40.24, 'DELTA'],
  ['ARACRUZ', -19.82, -40.27, 'DELTA'], ['REGENCIA', -19.65, -39.82, 'DELTA'],
  ['LINHARES', -19.39, -40.07, 'DELTA'], ['SAO MATEUS', -18.71, -39.75, 'DELTA'],
  ['CONCEICAO DA BARRA', -18.59, -39.73, 'DELTA'], ['NOVA VICOSA', -17.89, -39.37, 'DELTA'],
  ['ABROLHOS', -17.96, -38.70, 'ECHO'], ['CARAVELAS', -17.73, -39.18, 'ECHO'],
  ['ALCOBACA', -17.52, -39.19, 'ECHO'], ['PRADO', -17.34, -39.22, 'ECHO'],
  ['PORTO SEGURO', -16.45, -39.06, 'ECHO'], ['SANTA CRUZ CABRALIA', -16.28, -39.02, 'ECHO'],
  ['BELMONTE', -15.86, -38.88, 'ECHO'], ['CANAVIEIRAS', -15.67, -38.94, 'ECHO'],
  ['ILHEUS', -14.79, -39.03, 'ECHO'], ['ITACARE', -14.28, -38.99, 'ECHO'],
  ['MARAU', -14.10, -38.94, 'ECHO'], ['CAMAMU', -13.94, -39.00, 'ECHO'], ['VALENCA', -13.37, -39.07, 'ECHO'],
  ['MORRO DE SAO PAULO', -13.38, -38.91, 'ECHO'], ['SALVADOR', -13.01, -38.53, 'ECHO'],
  ['ITAPUA', -12.95, -38.35, 'FOXTROT'], ['CAMACARI', -12.70, -38.32, 'FOXTROT'],
  ["GARCIA D'AVILA", -12.57, -38.00, 'FOXTROT'], ['ESTANCIA', -11.27, -37.44, 'FOXTROT'],
  ['ARACAJU', -10.95, -37.05, 'FOXTROT'], ['PENEDO', -10.29, -36.58, 'FOXTROT'],
  ['MARECHAL DEODORO', -9.71, -35.89, 'FOXTROT'], ['MACEIO', -9.66, -35.73, 'FOXTROT'],
  ['MARAGOGI', -9.01, -35.22, 'FOXTROT'], ['TAMANDARE', -8.75, -35.10, 'FOXTROT'],
  ['SUAPE', -8.39, -34.96, 'FOXTROT'], ['CABO DE SANTO AGOSTINHO', -8.28, -35.03, 'FOXTROT'],
  ['RECIFE', -8.05, -34.87, 'FOXTROT'], ['OLINDA', -8.01, -34.85, 'FOXTROT'],
  ['GOIANA', -7.56, -35.00, 'FOXTROT'], ['JOAO PESSOA', -7.12, -34.82, 'FOXTROT'],
  ['CABEDELO', -6.98, -34.83, 'FOXTROT'], ['BAIA FORMOSA', -6.37, -35.00, 'FOXTROT'],
  ['NATAL', -5.79, -35.20, 'FOXTROT'], ['TOUROS', -5.20, -35.46, 'GOLF'],
  ['CALCANHAR', -5.16, -35.48, 'GOLF'], ['SAO BENTO DO NORTE', -5.12, -36.03, 'GOLF'],
  ['MACAU', -5.11, -36.63, 'GOLF'], ['AREIA BRANCA', -4.95, -37.13, 'GOLF'],
  ['MOSSORO', -5.19, -37.34, 'GOLF'], ['ICAPUI', -4.71, -37.35, 'GOLF'],
  ['ARACATI', -4.56, -37.77, 'GOLF'], ['MUCURIPE', -3.72, -38.47, 'GOLF'],
  ['FORTALEZA', -3.72, -38.52, 'GOLF'], ['CAUCAIA', -3.73, -38.65, 'GOLF'],
  ['PECEM', -3.54, -38.80, 'GOLF'], ['PARACURU', -3.40, -39.03, 'GOLF'],
  ['ACARAU', -2.88, -40.12, 'GOLF'], ['JERICOACOARA', -2.79, -40.51, 'GOLF'],
  ['CAMOCIM', -2.90, -40.84, 'GOLF'], ['LUIS CORREIA', -2.88, -41.66, 'GOLF'],
  ['PARNAIBA', -2.90, -41.77, 'GOLF'], ['TUTOIA', -2.76, -42.27, 'GOLF'],
  ['BARREIRINHAS', -2.75, -42.82, 'GOLF'], ['SANTANA', -2.26, -43.62, 'GOLF'],
  ['SAO LUIS', -2.53, -44.30, 'GOLF'], ['SAO MARCOS', -2.50, -44.30, 'GOLF'],
  ['ALCANTARA', -2.40, -44.41, 'HOTEL'], ['SAO JOAO', -1.28, -44.90, 'HOTEL'],
  ['TURIACU', -1.66, -45.37, 'HOTEL'], ['GURUPI', -1.20, -46.10, 'HOTEL'],
  ['BRAGANCA', -1.06, -46.77, 'HOTEL'], ['SALINOPOLIS', -0.61, -47.35, 'HOTEL'],
  ['VIGIA', -0.86, -48.14, 'HOTEL'], ['BELEM', -1.45, -48.50, 'HOTEL'],
  ['SOURE', -0.71, -48.52, 'HOTEL'], ['MARAJO', -0.50, -48.80, 'HOTEL'],
  ['CABO NORTE', 1.68, -49.92, 'HOTEL'], ['MACAPA', 0.03, -51.06, 'HOTEL'],
  ['OIAPOQUE', 4.35, -51.53, 'HOTEL'], ['ORANGE', 4.43, -51.55, 'HOTEL']
];

const SMM_V44_MARCOS_AMBIGUOS = new Set(['SAO JOAO', 'SANTANA', 'PRADO', 'ESTANCIA', 'VIGIA', 'ORANGE', 'BELMONTE', 'TORRES']);

// Caches em memória por (ano, mês) para velocidade máxima no navegador
const smmV44CacheMetarMes = new Map();
const smmV44CacheSimcostaMes = new Map();
const smmV44CacheCh11Mes = new Map();
const smmV44CacheGradePontoMes = new Map();
const smmV44OgimetBreaker = { open: false, failures: 0, reason: '', openedAt: 0 };
let _smmCh11TransientTestKeyV54 = '';

function resetarOgimetCircuitBreakerV44() {
  smmV44OgimetBreaker.open = false;
  smmV44OgimetBreaker.failures = 0;
  smmV44OgimetBreaker.reason = '';
  smmV44OgimetBreaker.openedAt = 0;
}

function resetarCachesMotorV44SMM() {
  smmV44CacheMetarMes.clear();
  smmV44CacheSimcostaMes.clear();
  smmV44CacheCh11Mes.clear();
  smmV44CacheGradePontoMes.clear();
  resetarOgimetCircuitBreakerV44();
}

function ajustarVentoMastro10mCh11V52(ventoKt, alturaMastroM = SMM_V44_ALTURA_MASTRO_PADRAO_M, expoente = 0.11) {
  if (ventoKt == null || !Number.isFinite(Number(ventoKt))) return null;
  const h = Number(alturaMastroM);
  if (!Number.isFinite(h) || h <= 0 || h >= 10.0) return Number(Number(ventoKt).toFixed(1));
  return Number((Number(ventoKt) * Math.pow(10.0 / h, expoente)).toFixed(1));
}

function sanitizarConfigApiCh11PublicaV52(rawCfg = {}) {
  const raw = (rawCfg && typeof rawCfg === 'object') ? rawCfg : {};
  const baseUrl = String(raw.baseUrl || '').trim().replace(/\/+$/, '');
  return {
    enabled: Boolean(raw.enabled && baseUrl),
    baseUrl,
    authHeader: String(raw.authHeader ?? 'Authorization').trim(),
    authPrefix: raw.authPrefix != null ? String(raw.authPrefix) : 'Bearer ',
    paramToken: String(raw.paramToken || '').trim(),
    adjust10m: Boolean(raw.adjust10m),
    useWorkerProxy: true,
    updatedAt: String(raw.updatedAt || '')
  };
}

function obterConfigApiCh11V52() {
  const def = {
    enabled: false,
    baseUrl: '',
    apiKey: '',
    authHeader: 'Authorization',
    authPrefix: 'Bearer ',
    paramToken: '',
    adjust10m: false,
    useWorkerProxy: true,
    updatedAt: ''
  };
  let fromSec = null;
  try {
    if (typeof sectionData !== 'undefined' && sectionData?.ch11ApiCfg && typeof sectionData.ch11ApiCfg === 'object') {
      if ('apiKey' in sectionData.ch11ApiCfg) {
        sectionData.ch11ApiCfg = sanitizarConfigApiCh11PublicaV52(sectionData.ch11ApiCfg);
      }
      fromSec = sectionData.ch11ApiCfg;
    }
  } catch (_) {}
  let fromLs = null;
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SMM_CH11_CFG_KEY_V52) : null;
    if (raw) {
      const parsedLs = JSON.parse(raw);
      fromLs = sanitizarConfigApiCh11PublicaV52(parsedLs);
      if (parsedLs && 'apiKey' in parsedLs) {
        localStorage.setItem(SMM_CH11_CFG_KEY_V52, JSON.stringify(fromLs));
      }
    }
  } catch (_) {}
  const pub = sanitizarConfigApiCh11PublicaV52({ ...def, ...(fromLs || {}), ...(fromSec || {}) });
  return { ...pub, apiKey: '' };
}

async function salvarConfigApiCh11V52(novoCfg = {}) {
  const cur = obterConfigApiCh11V52();
  const baseUrl = String(novoCfg.baseUrl ?? cur.baseUrl ?? '').trim().replace(/\/+$/, '');
  const authHeader = String(novoCfg.authHeader ?? cur.authHeader ?? 'Authorization').trim();
  const authPrefix = novoCfg.authPrefix != null ? String(novoCfg.authPrefix) : cur.authPrefix;
  const paramToken = String(novoCfg.paramToken ?? cur.paramToken ?? '').trim();
  const adjust10m = novoCfg.adjust10m !== undefined ? Boolean(novoCfg.adjust10m) : cur.adjust10m;
  const enabledFlag = novoCfg.enabled !== undefined ? Boolean(novoCfg.enabled) : cur.enabled;
  if (typeof novoCfg.apiKey === 'string') {
    _smmCh11TransientTestKeyV54 = novoCfg.apiKey.trim();
  }
  const next = sanitizarConfigApiCh11PublicaV52({
    enabled: Boolean(enabledFlag && baseUrl),
    baseUrl,
    authHeader,
    authPrefix,
    paramToken,
    adjust10m,
    useWorkerProxy: true,
    updatedAt: new Date().toISOString()
  });
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SMM_CH11_CFG_KEY_V52, JSON.stringify(next));
    }
  } catch (_) {}
  try {
    if (typeof sectionData !== 'undefined' && sectionData && typeof sectionData === 'object') {
      sectionData.ch11ApiCfg = next;
      if (typeof salvarDadosSecaoLocal === 'function') salvarDadosSecaoLocal();
      if (typeof salvarDadosSecaoNuvem === 'function') {
        await salvarDadosSecaoNuvem().catch(() => {});
      }
    }
  } catch (_) {}
  resetarCachesMotorV44SMM();
  return { ...next, apiKey: '' };
}

// -----------------------------------------------------------------------------
// 1. UTILITÁRIOS DE TEXTO, ESCALAS, DIREÇÃO CIRCULAR E GEODÉSIA
// -----------------------------------------------------------------------------
function _v44Norm(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
}

function _v44EscapeRe(s) {
  return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function _v44UltimoDiaMes(ano, mes) {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

function _v44Pad2(n) {
  return String(n).padStart(2, '0');
}

function _v44FmtDateUTC(dt) {
  if (!(dt instanceof Date) || isNaN(dt.getTime())) return '—';
  return `${_v44Pad2(dt.getUTCDate())}/${_v44Pad2(dt.getUTCMonth() + 1)}/${dt.getUTCFullYear()} ${_v44Pad2(dt.getUTCHours())}:${_v44Pad2(dt.getUTCMinutes())}Z`;
}

function _v44FmtIsoDateUTC(dt) {
  return `${dt.getUTCFullYear()}-${_v44Pad2(dt.getUTCMonth() + 1)}-${_v44Pad2(dt.getUTCDate())}`;
}

function nosParaBeaufortV44(velKt) {
  if (velKt == null || isNaN(velKt)) return null;
  const v = Math.round(Number(velKt));
  const limites = [0, 3, 6, 10, 16, 21, 27, 33, 40, 47, 55, 63];
  for (let f = 0; f < limites.length; f++) {
    if (v <= limites[f]) return f;
  }
  return 12;
}

function reduzirVentoPara10mV44(ventoKt, elevM, expoente = 0.11) {
  if (ventoKt == null || isNaN(ventoKt)) return null;
  const kt = Number(ventoKt);
  if (!elevM || elevM <= 10.0) return Number(kt.toFixed(1));
  return Number((kt * Math.pow(10.0 / Number(elevM), expoente)).toFixed(1));
}

function visibilidadeParaFaixaV44(visM) {
  if (visM == null || isNaN(visM)) return 3;
  const v = Number(visM);
  if (v < 1000) return 0;
  if (v < 4000) return 1;
  if (v < 10000) return 2;
  return 3;
}

function decodificarVisWmoVVV44(vvCod) {
  const vv = Number(vvCod);
  if (!Number.isFinite(vv)) return null;
  if (vv >= 0 && vv <= 50) return vv * 100;
  if (vv >= 56 && vv <= 80) return (vv - 50) * 1000;
  if (vv >= 81 && vv <= 89) return 35000;
  const mapaMar = { 90: 50, 91: 50, 92: 200, 93: 500, 94: 1000, 95: 2000, 96: 4000, 97: 10000, 98: 20000, 99: 50000 };
  return mapaMar[vv] ?? null;
}

function mediaVetorialCircularGrausV44(listaGraus) {
  const vals = (listaGraus || []).map(Number).filter(v => Number.isFinite(v));
  if (!vals.length) return null;
  let sinSum = 0, cosSum = 0;
  vals.forEach(v => {
    const rad = v * Math.PI / 180;
    sinSum += Math.sin(rad);
    cosSum += Math.cos(rad);
  });
  return ((Math.atan2(sinSum, cosSum) * 180 / Math.PI) + 360) % 360;
}

function grausParaCardealV44(graus) {
  if (graus == null || !Number.isFinite(Number(graus))) return '—';
  const g = ((Number(graus) % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.floor(((g + 22.5) % 360) / 45);
  return `${dirs[idx]} (${Math.round(g)}°)`;
}

function diferencaAngularGrausV44(a, b) {
  const d = Math.abs(Number(a) - Number(b)) % 360;
  return Math.min(d, 360 - d);
}

function extrairDirecoesPrevistasV44(frase) {
  const fUp = _v44Norm(frase);
  const tokens = [];
  const re = /\b(NNE|ENE|ESE|SSE|SSW|WSW|WNW|NNW|NE|SE|SW|NW|SO|NO|N|S|E|W|L|O)(?:\/(NNE|ENE|ESE|SSE|SSW|WSW|WNW|NNW|NE|SE|SW|NW|SO|NO|N|S|E|W|L|O))?\b/g;
  let m;
  while ((m = re.exec(fUp)) !== null) {
    // Evita capturar "E" conjunção ("Vento E ondas") ou "O"/"A" artigo quando isolados sem barra
    const d1 = m[1], d2 = m[2];
    const isConjunctionE = (d1 === 'E' && !d2 && !/\b(?:DE|DO|PARA|RONDANDO)\s+E\b/.test(fUp.slice(Math.max(0, m.index - 12), m.index + 2)));
    const isArticleO = (d1 === 'O' && !d2 && !/\b(?:DE|DO|PARA|RONDANDO)\s+O\b/.test(fUp.slice(Math.max(0, m.index - 12), m.index + 2)));
    if (!isConjunctionE && !isArticleO && d1 in SMM_V44_MAPA_DIRECOES_GRAUS) tokens.push(d1);
    if (d2 && d2 in SMM_V44_MAPA_DIRECOES_GRAUS) tokens.push(d2);
  }
  const uniq = Array.from(new Set(tokens));
  const angulos = uniq.map(d => SMM_V44_MAPA_DIRECOES_GRAUS[d]);
  return { angulos, refStr: uniq.length ? uniq.join('/') : 'VARIÁVEL' };
}

function calcularDesvioDirecaoV44(angulosPrev, angObs) {
  if (!angulosPrev || !angulosPrev.length || angObs == null || !Number.isFinite(Number(angObs))) return 0;
  return Math.min(...angulosPrev.map(ap => diferencaAngularGrausV44(ap, angObs)));
}

function distanciaHaversineKmV44(lat1, lon1, lat2, lon2) {
  const R = 6371.0;
  const p1 = lat1 * Math.PI / 180, p2 = lat2 * Math.PI / 180;
  const dp = (lat2 - lat1) * Math.PI / 180;
  const dl = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

function _v44PontoEmPoligono(lon, lat, poly) {
  if (!Array.isArray(poly) || poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function _v44DistPontoSegmentoKm(lat, lon, lat1, lon1, lat2, lon2) {
  const latRef = (lat + lat1 + lat2) / 3;
  const kx = Math.max(0.1, Math.cos(latRef * Math.PI / 180)) * 111.32;
  const ky = 111.32;
  const px = lon * kx, py = lat * ky;
  const x1 = lon1 * kx, y1 = lat1 * ky;
  const x2 = lon2 * kx, y2 = lat2 * ky;
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function _v44DistPontoGeometriaKm(lat, lon, geom) {
  if (!geom) return 9999;
  if (geom.type === 'multipolygon' && Array.isArray(geom.polys) && geom.polys.length) {
    let minD = 9999;
    for (let k = 0; k < geom.polys.length; k++) {
      minD = Math.min(minD, _v44DistPontoGeometriaKm(lat, lon, { type: 'polygon', coords: geom.polys[k] }));
      if (minD === 0) return 0;
    }
    return minD;
  }
  if (geom.type === 'polygon' && Array.isArray(geom.coords) && geom.coords.length >= 3) {
    if (_v44PontoEmPoligono(lon, lat, geom.coords)) return 0;
    let minD = 9999;
    for (let i = 0; i < geom.coords.length; i++) {
      const a = geom.coords[i], b = geom.coords[(i + 1) % geom.coords.length];
      minD = Math.min(minD, _v44DistPontoSegmentoKm(lat, lon, a[1], a[0], b[1], b[0]));
    }
    return minD;
  }
  if (geom.type === 'line' && Array.isArray(geom.coords) && geom.coords.length >= 2) {
    let minD = 9999;
    for (let i = 0; i < geom.coords.length - 1; i++) {
      const a = geom.coords[i], b = geom.coords[i + 1];
      minD = Math.min(minD, _v44DistPontoSegmentoKm(lat, lon, a[1], a[0], b[1], b[0]));
    }
    return minD;
  }
  if (geom.type === 'point' && Array.isArray(geom.coords)) {
    return distanciaHaversineKmV44(lat, lon, geom.coords[1], geom.coords[0]);
  }
  return 9999;
}

function _v44SubareaSulOceanica(lat, lon) {
  if (lat <= -30.0) return lon <= -30.0 ? 'SUL OCEÂNICA - SUL DE 30S OESTE DE 030W' : 'SUL OCEÂNICA - SUL DE 30S LESTE DE 030W';
  if (lat <= -25.0) return 'SUL OCEÂNICA - ENTRE 30S E 25S';
  return 'SUL OCEÂNICA - NORTE DE 25S';
}

function enquadrarAreaMetareaV44(lat, lon, opts = false) {
  if (lat == null || lon == null || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return [];
  const incluirSubareasSO = (typeof opts === 'object' && opts !== null) ? Boolean(opts.incluirSubareasSO) : Boolean(opts);
  const permitirOceanicaPorBorda = (typeof opts === 'object' && opts !== null) ? Boolean(opts.permitirOceanicaPorBorda) : false;
  const la = Number(lat), lo = Number(lon);
  const out = [];
  for (let i = 0; i < SMM_V44_ORDEM_AREAS.length; i++) {
    const ar = SMM_V44_ORDEM_AREAS[i];
    const poly = SMM_V44_POLIGONOS_METAREA_V[ar];
    if (_v44PontoEmPoligono(lo, la, poly)) {
      out.push(ar);
      continue;
    }
    if (SMM_V44_AREAS_OCEANICAS.has(ar) && !permitirOceanicaPorBorda) continue;
    // Tolerância ~0.25° (~27.8 km) apenas para áreas costeiras (evita que METAR em terra invada BRAVO)
    if (_v44DistPontoGeometriaKm(la, lo, { type: 'polygon', coords: poly }) <= 27.8) {
      out.push(ar);
    }
  }
  if (incluirSubareasSO && out.includes('SUL OCEÂNICA')) {
    const sub = _v44SubareaSulOceanica(la, lo);
    if (!out.includes(sub)) out.push(sub);
  }
  return out;
}

// -----------------------------------------------------------------------------
// 2. DECODIFICADOR FM-13 SHIP COMPLETO (COM DATA/HORA UTC, IW, VV E ONDAS 222)
// -----------------------------------------------------------------------------
const SMM_V44_MESES_SIG = {
  JAN: 1, FEV: 2, FEB: 2, MAR: 3, ABR: 4, APR: 4, MAI: 5, MAY: 5, JUN: 6,
  JUL: 7, AGO: 8, AUG: 8, SET: 9, SEP: 9, OUT: 10, OCT: 10, NOV: 11, DEZ: 12, DEC: 12
};

function decodificarShipColabV44(shipFiles, anoFallback = 2026, mesFallback = 1) {
  const obs = [];
  const seen = new Set();
  const arr = Array.isArray(shipFiles) ? shipFiles : [];
  const rePos = /\b99(\d{3})\s+([1357])(\d{4})\b/g;

  arr.forEach(sf => {
    const txtRaw = typeof sf === 'string' ? sf : String(sf?.text || '');
    if (!txtRaw.trim()) return;
    const refIso = (typeof sf === 'object' && sf)
      ? String((typeof refDateEfetivoArquivoSMM === 'function' ? refDateEfetivoArquivoSMM(sf) : sf.refDate) || '').slice(0, 10)
      : '';
    const fName = (typeof sf === 'object' && (sf?.fileName || sf?.originalName)) ? String(sf.fileName || sf.originalName) : '';
    const clean = txtRaw.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').toUpperCase();

    let anoArq = anoFallback;
    let mesArq = mesFallback;
    let diaArqPadrao = 1;

    if (/^\d{4}-\d{2}-\d{2}$/.test(refIso)) {
      anoArq = parseInt(refIso.slice(0, 4), 10);
      mesArq = parseInt(refIso.slice(5, 7), 10);
      diaArqPadrao = parseInt(refIso.slice(8, 10), 10);
    } else {
      const mYmd = fName.match(/(20\d{2})[-_]?(\d{2})[-_]?(\d{2})/);
      if (mYmd) {
        anoArq = parseInt(mYmd[1], 10);
        mesArq = parseInt(mYmd[2], 10);
        diaArqPadrao = parseInt(mYmd[3], 10);
      } else {
        const mDia = fName.replace(/\.[^.]+$/, '').match(/(?:^|[^\d])0?(\d{1,2})$/);
        if (mDia && Number(mDia[1]) >= 1 && Number(mDia[1]) <= 31) diaArqPadrao = Number(mDia[1]);
      }
    }

    const mTxtDate = clean.match(/\b(0[1-9]|[12]\d|3[01])\/(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC|\d{2})\b/);
    if (mTxtDate && !/^\d{4}-\d{2}-\d{2}$/.test(refIso)) {
      diaArqPadrao = parseInt(mTxtDate[1], 10);
      const tok = mTxtDate[2];
      mesArq = /^\d{2}$/.test(tok) ? parseInt(tok, 10) : (SMM_V44_MESES_SIG[tok] || mesArq);
    }

    const matches = [];
    rePos.lastIndex = 0;
    let mp;
    while ((mp = rePos.exec(clean)) !== null) {
      matches.push({ idx: mp.index, end: mp.index + mp[0].length, la: mp[1], qc: mp[2], lo: mp[3] });
    }

    for (let i = 0; i < matches.length; i++) {
      const cur = matches[i];
      const nextIdx = (i + 1 < matches.length) ? matches[i + 1].idx : clean.length;
      const qc = parseInt(cur.qc, 10);
      const latAbs = parseInt(cur.la, 10) / 10.0;
      const lonAbs = parseInt(cur.lo, 10) / 10.0;
      const lat = (qc === 3 || qc === 5) ? -latAbs : latAbs;
      const lon = (qc === 5 || qc === 7) ? -lonAbs : lonAbs;
      const areas = enquadrarAreaMetareaV44(lat, lon, true);
      if (!areas.length) continue;

      const antTokens = clean.slice(Math.max(0, cur.idx - 48), cur.idx)
        .replace(/\bBBXX\b/g, ' ').replace(/=/g, ' ').trim().split(/\s+/).filter(Boolean);
      let diaMsg = diaArqPadrao;
      let horaUtc = 12;
      let iwInd = 4; // padrão kt se ausente
      let callsign = 'NAVIO-MB';
      antTokens.forEach(tk => {
        if (/^\d{5}$/.test(tk)) {
          const dC = parseInt(tk.slice(0, 2), 10);
          const hC = parseInt(tk.slice(2, 4), 10);
          const iwC = parseInt(tk[4], 10);
          if (dC >= 1 && dC <= 31 && hC >= 0 && hC <= 23 && [0, 1, 3, 4].includes(iwC)) {
            diaMsg = dC; horaUtc = hC; iwInd = iwC;
          }
        } else if (!/^\d+$/.test(tk) && tk.length >= 3) {
          callsign = tk;
        }
      });

      const corpo = clean.slice(cur.end, nextIdx).split(/\b(?:BT|=)\b/)[0].trim();
      const tokens = corpo.split(/\s+/).filter(Boolean);

      // Visibilidade (iRixhVV)
      let visM = null;
      if (tokens.length >= 1 && tokens[0].length === 5 && /^\d{2}$/.test(tokens[0].slice(3, 5))) {
        visM = decodificarVisWmoVVV44(parseInt(tokens[0].slice(3, 5), 10));
      }

      // Vento (Nddff + eventual grupo 00fff quando ff=99)
      let ddDeg = null, windKt = null;
      if (tokens.length >= 2 && /^[0-9/](\d{2}|\/\/)(\d{2})$/.test(tokens[1])) {
        const ddStr = tokens[1].slice(1, 3);
        let ffVal = parseFloat(tokens[1].slice(3, 5));
        if (ffVal === 99 && tokens[2] && /^00\d{3}$/.test(tokens[2])) {
          ffVal = parseFloat(tokens[2].slice(2, 5));
        }
        if ((ddStr === '//' || Number(ddStr) <= 36 || Number(ddStr) === 99) && ffVal >= 0 && ffVal <= 120) {
          windKt = (iwInd === 0 || iwInd === 1) ? Number((ffVal * 1.94384).toFixed(1)) : ffVal;
          if (ddStr !== '//' && Number(ddStr) >= 1 && Number(ddStr) <= 36) {
            ddDeg = (Number(ddStr) * 10) % 360;
          }
        }
      }

      // Tempo Presente Seção 1 (7wwW1W2 antes do identificador 222..)
      const sec1Body = corpo.split(/\b222[0-9/]{2}\b/)[0] || '';
      const sec1Tokens = sec1Body.split(/\s+/).filter(Boolean).slice(2);
      let wwCod = null;
      const fenomenosShip = [];
      sec1Tokens.forEach(tk => {
        if (wwCod != null) return;
        if (!/^7\d{2}[0-9/]{2}$/.test(tk)) return;
        const ww = parseInt(tk.slice(1, 3), 10);
        if (!Number.isFinite(ww)) return;
        wwCod = ww;
        if (ww >= 91 && ww <= 99) fenomenosShip.push('TS', 'RA');
        else if (ww >= 80 && ww <= 89) fenomenosShip.push('SHRA', 'RA');
        else if (ww >= 60 && ww <= 69) fenomenosShip.push('RA');
        else if (ww >= 50 && ww <= 59) fenomenosShip.push('DZ');
        else if (ww >= 40 && ww <= 49) fenomenosShip.push('FG');
        else if (ww === 10 || ww === 11 || ww === 12) fenomenosShip.push('BR');
        else if (ww >= 13 && ww <= 17) fenomenosShip.push('TS');
        else if (ww >= 20 && ww <= 29) {
          if (ww === 28) fenomenosShip.push('FG');
          else if (ww === 29) fenomenosShip.push('TS');
          else fenomenosShip.push('RA');
        }
      });

      // Seção 2 (222..): ondas (1 instrumental, 2 vaga, 4/5 swell, 3 direção swell)
      let altInst = null, altWind = null, dirOnda = null;
      const altSwells = [];
      const mS2 = corpo.match(/\b222[0-9/]{2}\b(.*)$/);
      if (mS2) {
        mS2[1].trim().split(/\s+/).forEach(tk => {
          if (tk.length !== 5) return;
          if ('1245'.includes(tk[0])) {
            const pw = tk.slice(1, 3), hw = tk.slice(3, 5);
            if (/^\d{2}$/.test(hw) && (pw === '//' || (/^\d{2}$/.test(pw) && Number(pw) >= 1 && Number(pw) <= 25))) {
              const hVal = Number(hw) * 0.5;
              if (hVal >= 0 && hVal <= 15) {
                if (tk[0] === '1' && altInst == null) altInst = hVal;
                else if (tk[0] === '2' && altWind == null) altWind = hVal;
                else if (tk[0] === '4' || tk[0] === '5') altSwells.push(hVal);
              }
            }
          } else if (tk[0] === '3' && dirOnda == null) {
            const dw1 = tk.slice(1, 3);
            if (/^\d{2}$/.test(dw1) && Number(dw1) >= 1 && Number(dw1) <= 36) {
              dirOnda = (Number(dw1) * 10) % 360;
            }
          }
        });
      }
      let waveM = altInst;
      if (waveM == null) {
        const comps = (altWind != null ? [altWind] : []).concat(altSwells);
        if (comps.length) {
          waveM = Number(Math.sqrt(comps.reduce((acc, h) => acc + h * h, 0)).toFixed(2));
        }
      }

      // Data/hora UTC robusta (trata virada de mês se o dia da mensagem for diferente do arquivo)
      let yM = anoArq, mM = mesArq;
      if (diaMsg > diaArqPadrao + 15) {
        mM -= 1; if (mM < 1) { mM = 12; yM -= 1; }
      } else if (diaMsg < diaArqPadrao - 15) {
        mM += 1; if (mM > 12) { mM = 1; yM += 1; }
      }
      const maxD = _v44UltimoDiaMes(yM, mM);
      if (diaMsg > maxD) continue;
      const dtObs = new Date(Date.UTC(yM, mM - 1, diaMsg, horaUtc, 0, 0));
      const isoDate = _v44FmtIsoDateUTC(dtObs);

      const dupKey = `${isoDate}|${horaUtc}|${callsign}|${lat.toFixed(2)}|${lon.toFixed(2)}|${windKt}|${ddDeg}|${waveM}|${dirOnda}`;
      if (seen.has(dupKey)) continue;
      seen.add(dupKey);

      obs.push({
        dtObs,
        ts: dtObs.getTime(),
        isoDate,
        day: diaMsg,
        hour: horaUtc,
        callsign,
        lat, lon,
        areas,
        ddDeg,
        windKt,
        bft: windKt != null ? nosParaBeaufortV44(windKt) : null,
        waveM,
        waveDir: dirOnda,
        visM,
        wwCod,
        fenomenos: fenomenosShip,
        fonte: 'NAVIO',
        sensorEspecifico: `FM-13 SHIP (${callsign})`
      });
    }
  });
  return obs;
}

// -----------------------------------------------------------------------------
// 3. COLETORES MENSAIS REAIS (IEM METAR/PLATAFORMAS + SIMCOSTA + OPEN-METEO LOTE)
// -----------------------------------------------------------------------------
async function _v44FetchComTimeout(url, timeoutMs = 20000, fetchOpts = {}) {
  const rawOpts = (fetchOpts && typeof fetchOpts === 'object') ? fetchOpts : {};
  const extSignal = rawOpts.signal || (rawOpts.ignoreGlobalCancel
    ? null
    : (typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null));
  if (extSignal?.aborted) {
    const abortErr = new Error('SMM_V44_ABORTED');
    abortErr.name = 'AbortError';
    throw abortErr;
  }

  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let abortedReason = null;
  let rejectRace = null;
  const raceErrPromise = new Promise((_, reject) => { rejectRace = reject; });
  // Evita unhandledRejection caso a corrida não seja aguardada
  raceErrPromise.catch(() => {});

  const fireAbort = (err) => {
    if (!abortedReason) abortedReason = err;
    try { ctrl?.abort(err); } catch (_) {}
    if (rejectRace) rejectRace(err);
  };

  let onExtAbort = null;
  if (extSignal && typeof extSignal.addEventListener === 'function') {
    onExtAbort = () => {
      const ae = new Error('SMM_V44_ABORTED');
      ae.name = 'AbortError';
      fireAbort(ae);
    };
    extSignal.addEventListener('abort', onExtAbort, { once: true });
  }

  const timer = setTimeout(() => {
    const te = new Error(`SMM_V44_TIMEOUT (${timeoutMs}ms)`);
    te.name = 'AbortError';
    fireAbort(te);
  }, Math.max(200, Number(timeoutMs || 20000)));
  if (typeof timer.unref === 'function') timer.unref();

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    clearTimeout(timer);
    if (extSignal && onExtAbort && typeof extSignal.removeEventListener === 'function') {
      extSignal.removeEventListener('abort', onExtAbort);
    }
  };

  const opts = { ...rawOpts };
  delete opts.ignoreGlobalCancel;
  if (ctrl) opts.signal = ctrl.signal;

  try {
    const resp = await Promise.race([fetch(url, opts), raceErrPromise]);
    if (!resp) {
      cleanup();
      return resp;
    }
    const wrapBody = (fnName) => async () => {
      if (abortedReason) {
        cleanup();
        throw abortedReason;
      }
      if (typeof resp[fnName] !== 'function') {
        cleanup();
        return null;
      }
      try {
        return await Promise.race([resp[fnName](), raceErrPromise]);
      } finally {
        cleanup();
      }
    };
    return {
      ok: Boolean(resp.ok),
      status: Number(resp.status || 0),
      headers: resp.headers,
      url: resp.url || url,
      text: wrapBody('text'),
      json: wrapBody('json'),
      arrayBuffer: wrapBody('arrayBuffer')
    };
  } catch (err) {
    cleanup();
    throw err;
  }
}

function decodificarLinhaMetarV44(icao, dtObs, metarRaw, fonteLabel = 'METAR/SPECI - REDEMET/IEM') {
  const meta = SMM_V44_TODAS_ESTACOES_METAR[icao];
  if (!meta) return null;
  const ehPlat = icao in SMM_V44_PLATAFORMAS_OFFSHORE;
  const msg = ` ${String(metarRaw || '').toUpperCase().trim()} `;

  let windDir = null, windSustKt = null, windGustKt = null, windBrutoKt = null, posPosVento = 0;
  const mKt = msg.match(/\b(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS)\b/);
  if (mKt) {
    if (/^\d{3}$/.test(mKt[1])) windDir = parseFloat(mKt[1]) % 360;
    let vS = parseFloat(mKt[2]);
    let vG = mKt[3] ? parseFloat(mKt[3]) : null;
    if (mKt[4] === 'MPS') {
      vS = Number((vS * 1.94384).toFixed(1));
      vG = vG != null ? Number((vG * 1.94384).toFixed(1)) : null;
    }
    windBrutoKt = vS;
    if (ehPlat) {
      windSustKt = reduzirVentoPara10mV44(vS, meta.elev_m, 0.11);
      windGustKt = vG != null ? reduzirVentoPara10mV44(vG, meta.elev_m, 0.11) : null;
    } else {
      windSustKt = vS;
      windGustKt = vG;
    }
    posPosVento = mKt.index + mKt[0].length;
  }

  let trechoVis = msg.slice(posPosVento).split(/\b(?:Q\d{4}|A\d{4}|RMK|NOSIG|TEMPO|BECMG)\b/)[0] || '';
  trechoVis = trechoVis.replace(/\b\d{3}V\d{3}\b/g, ' ');

  let visEnc = false, visM = 10000;
  if (trechoVis.includes('CAVOK')) {
    visEnc = true; visM = 10000;
  } else {
    const semRvr = trechoVis.replace(/\bR\d{2}[LRC]?\/[PM]?\d{4}[UDN]?\b/g, ' ');
    const mVis = semRvr.match(/(?<!\d)(\d{4})(?:[NSEW]{1,2})?(?=\s)/);
    if (mVis) {
      const vi = parseInt(mVis[1], 10);
      visM = vi >= 9999 ? 10000 : vi;
      visEnc = true;
    }
    const reRvr = /\bR\d{2}[LRC]?\/[PM]?(\d{4})/g;
    let mRvr;
    while ((mRvr = reRvr.exec(trechoVis)) !== null) {
      visEnc = true;
      const rv = parseInt(mRvr[1], 10);
      if (rv < visM) visM = rv;
    }
  }

  const temNevoeiro = /\b(?:(?:VC)?(?:MI|BC|PR|FZ)?FG|VV\d{3})\b/.test(trechoVis);
  const temBr = /\bBR\b/.test(trechoVis);
  if (temNevoeiro && !visEnc) visM = 800;
  else if (temBr && !visEnc) visM = 3000;

  const fenomenos = [];
  const reFen = /\b(\+|-)?(VC)?(TSRA|SHRA|TS|RA|DZ|FG|BR|HZ)\b/g;
  let mF;
  while ((mF = reFen.exec(trechoVis)) !== null) fenomenos.push(mF[0]);

  let areas = enquadrarAreaMetareaV44(meta.lat, meta.lon, { incluirSubareasSO: false, permitirOceanicaPorBorda: ehPlat });
  if (!ehPlat) areas = areas.filter(a => !SMM_V44_AREAS_OCEANICAS.has(a));
  if (!areas.includes(meta.area)) areas.push(meta.area);

  return {
    dtObs,
    ts: dtObs.getTime(),
    isoDate: _v44FmtIsoDateUTC(dtObs),
    icao,
    ehPlataforma: ehPlat,
    elevM: meta.elev_m || 10.0,
    lat: meta.lat,
    lon: meta.lon,
    nomeEstacao: meta.nome,
    areas,
    windDir,
    windKt: windSustKt,
    windGustKt,
    windBrutoKt,
    bftSust: windSustKt != null ? nosParaBeaufortV44(windSustKt) : null,
    bftGust: windGustKt != null ? nosParaBeaufortV44(windGustKt) : null,
    visM,
    temNevoeiro,
    fenomenos,
    fonte: ehPlat ? 'METAR/SPECI (PLATAFORMA @10m)' : 'METAR/SPECI - IEM/REDEMET',
    sensorEspecifico: `${ehPlat ? 'METAR Plataforma Offshore' : 'METAR Costeiro'} (${icao} - ${meta.nome}${ehPlat ? ` | Helideque ${meta.elev_m}m->10m` : ''})`
  };
}

function parsearLinhasOgimetCsvV44(txt, icaoPadrao = '') {
  const out = [];
  const raw = String(txt || '');
  if (!raw || /^#?Sorry/im.test(raw)) return out;
  const lines = raw.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    if (!l || l.startsWith('#')) continue;
    const parts = l.split(',');
    if (parts.length < 7) continue;
    const icao = (parts[0] || icaoPadrao || '').trim().toUpperCase();
    const yr = parseInt(parts[1], 10);
    const mo = parseInt(parts[2], 10);
    const dy = parseInt(parts[3], 10);
    const hr = parseInt(parts[4], 10);
    const mn = parseInt(parts[5], 10);
    const metarMsg = parts.slice(6).join(',').trim();
    if (!icao || !yr || !mo || !dy || !Number.isFinite(hr) || !metarMsg) continue;
    const dtObs = new Date(Date.UTC(yr, mo - 1, dy, hr, Number.isFinite(mn) ? mn : 0));
    const reg = decodificarLinhaMetarV44(icao, dtObs, metarMsg, 'METAR/SPECI - OGIMET');
    if (reg) out.push(reg);
  }
  return out;
}

async function consultarOgimetFallbackEstacaoV44(icao, ano, mes, signal = null) {
  if (smmV44OgimetBreaker.open) {
    if ((Date.now() - (smmV44OgimetBreaker.openedAt || 0)) < 600000) {
      return { ok: false, circuitOpen: true, list: [] };
    }
    resetarOgimetCircuitBreakerV44();
  }
  const ultDia = _v44UltimoDiaMes(ano, mes);
  const begin = `${ano}${_v44Pad2(mes)}010000`;
  const end = `${ano}${_v44Pad2(mes)}${_v44Pad2(ultDia)}2359`;
  const proxyBase = (typeof SMM_R2_GATEWAY_URL_V50 === 'string' && SMM_R2_GATEWAY_URL_V50)
    ? SMM_R2_GATEWAY_URL_V50
    : 'https://smm-r2-gateway.antunes-synop.workers.dev';
  const url = `${proxyBase}/proxy/ogimet?lugar=${encodeURIComponent(icao)}&begin=${begin}&end=${end}`;
  const ogiHeaders = {};
  if (typeof smmAuthSession !== 'undefined' && smmAuthSession?.access_token) {
    ogiHeaders['Authorization'] = `Bearer ${smmAuthSession.access_token}`;
  }
  try {
    const r = await _v44FetchComTimeout(url, 8500, {
      ...(Object.keys(ogiHeaders).length ? { headers: ogiHeaders } : {}),
      ...(signal ? { signal } : {})
    });
    if (!r) {
      smmV44OgimetBreaker.failures++;
      if (smmV44OgimetBreaker.failures >= 2) {
        smmV44OgimetBreaker.open = true;
        smmV44OgimetBreaker.reason = 'empty_response';
        smmV44OgimetBreaker.openedAt = Date.now();
      }
      return { ok: false, list: [] };
    }
    const blockedHeader = r.headers?.get?.('X-Ogimet-Blocked') === '1';
    const txt = await r.text().catch(() => '');
    if (r.status === 429 || r.status === 503 || blockedHeader || /#?\s*Sorry\b|quota|too many/i.test(txt)) {
      smmV44OgimetBreaker.open = true;
      smmV44OgimetBreaker.failures++;
      smmV44OgimetBreaker.reason = 'rate_limit_sorry';
      smmV44OgimetBreaker.openedAt = Date.now();
      return { ok: false, circuitOpen: true, status: r.status, list: [] };
    }
    if (!r.ok) {
      smmV44OgimetBreaker.failures++;
      if (smmV44OgimetBreaker.failures >= 2) {
        smmV44OgimetBreaker.open = true;
        smmV44OgimetBreaker.reason = `http_${r.status}`;
        smmV44OgimetBreaker.openedAt = Date.now();
      }
      return { ok: false, status: r.status, list: [] };
    }
    smmV44OgimetBreaker.failures = 0;
    return { ok: true, list: parsearLinhasOgimetCsvV44(txt, icao) };
  } catch (e) {
    if (signal?.aborted) throw e;
    smmV44OgimetBreaker.failures++;
    if (smmV44OgimetBreaker.failures >= 2) {
      smmV44OgimetBreaker.open = true;
      smmV44OgimetBreaker.reason = 'timeout_or_network';
      smmV44OgimetBreaker.openedAt = Date.now();
    }
    return { ok: false, list: [] };
  }
}

async function carregarMetarMesIemV44(ano, mes, onProgress = null, opts = {}) {
  const key = `${ano}-${_v44Pad2(mes)}`;
  if (smmV44CacheMetarMes.has(key)) return smmV44CacheMetarMes.get(key);
  const signal = opts?.signal || (typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null);
  const ultDia = _v44UltimoDiaMes(ano, mes);
  const stationsArr = Object.keys(SMM_V44_TODAS_ESTACOES_METAR).sort();
  const stations = stationsArr.join(',');
  const url = `https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=${encodeURIComponent(stations)}&data=metar&year1=${ano}&month1=${mes}&day1=1&hour1=0&minute1=0&year2=${ano}&month2=${mes}&day2=${ultDia}&hour2=23&minute2=59&tz=Etc%2FUTC&format=onlycomma&nometa=yes`;

  const list = [];
  const byDayIcao = new Map();
  const seen = new Set();
  const addReg = (reg) => {
    if (!reg) return;
    const sk = `${reg.icao}|${reg.isoDate}|${reg.ts}`;
    if (seen.has(sk)) return;
    seen.add(sk);
    list.push(reg);
    const dk = `${reg.isoDate}|${reg.icao}`;
    if (!byDayIcao.has(dk)) byDayIcao.set(dk, []);
    byDayIcao.get(dk).push(reg);
  };
  if (onProgress) onProgress(`✈️ Consultando METAR/SPECI costeiro + plataformas (${_v44Pad2(mes)}/${ano})...`);

  let iemOk = false;
  let ogimetOk = false;
  try {
    const r = await _v44FetchComTimeout(url, 25000, signal ? { signal } : {});
    if (r && r.ok) {
      const txt = await r.text();
      iemOk = true;
      const lines = txt.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const l = lines[i];
        if (!l || l[0] === '#' || l.startsWith('station,valid')) continue;
        const idx1 = l.indexOf(',');
        const idx2 = idx1 >= 0 ? l.indexOf(',', idx1 + 1) : -1;
        if (idx1 < 0 || idx2 < 0) continue;
        const icao = l.slice(0, idx1).trim().toUpperCase();
        const dtStr = l.slice(idx1 + 1, idx2).trim().slice(0, 16);
        const raw = l.slice(idx2 + 1).trim();
        const mDt = dtStr.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
        if (!mDt) continue;
        const dtObs = new Date(Date.UTC(+mDt[1], +mDt[2] - 1, +mDt[3], +mDt[4], +mDt[5]));
        const reg = decodificarLinhaMetarV44(icao, dtObs, raw);
        addReg(reg);
      }
    }
  } catch (e) {}

  if (!iemOk && !signal?.aborted && !smmV44OgimetBreaker.open && stationsArr.length) {
    if (onProgress) onProgress(`✈️ IEM indisponível — tentando fallback OGIMET (${_v44Pad2(mes)}/${ano})...`);
    const firstOg = await consultarOgimetFallbackEstacaoV44(stationsArr[0], ano, mes, signal).catch(() => ({ ok: false, list: [] }));
    if (firstOg?.ok) {
      ogimetOk = true;
      (firstOg.list || []).forEach(addReg);
    }
    let cursor = 1;
    if (!signal?.aborted && !smmV44OgimetBreaker.open && cursor < stationsArr.length) {
      const workers = Array.from({ length: 3 }, async () => {
        while (!signal?.aborted && !smmV44OgimetBreaker.open) {
          const idx = cursor++;
          if (idx >= stationsArr.length) break;
          const resOg = await consultarOgimetFallbackEstacaoV44(stationsArr[idx], ano, mes, signal).catch(() => ({ ok: false, list: [] }));
          if (resOg?.ok) {
            ogimetOk = true;
            (resOg.list || []).forEach(addReg);
          }
        }
      });
      await Promise.all(workers);
    }
  }

  const out = { list, byDayIcao, iemOk, ogimetOk };
  if ((iemOk || ogimetOk) && !signal?.aborted) {
    smmV44CacheMetarMes.set(key, out);
  }
  return out;
}

async function carregarSimcostaMesV44(ano, mes, onProgress = null, opts = {}) {
  const key = `${ano}-${_v44Pad2(mes)}`;
  if (smmV44CacheSimcostaMes.has(key)) return smmV44CacheSimcostaMes.get(key);
  const signal = opts?.signal || (typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null);
  const ultDia = _v44UltimoDiaMes(ano, mes);
  const tsIni = Math.floor(Date.UTC(ano, mes - 1, 1, 0, 0, 0) / 1000);
  const tsFim = Math.floor(Date.UTC(ano, mes - 1, ultDia, 23, 59, 59) / 1000);

  if (onProgress) onProgress(`🛟 Consultando 13 boias SiMCosta (${_v44Pad2(mes)}/${ano})...`);
  const entries = Object.entries(SMM_V44_BOIAS_SIMCOSTA);
  const list = [];
  const byDayArea = new Map();
  let okResponses = 0;

  const results = await Promise.allSettled(entries.map(async ([boiaId, meta]) => {
    if (signal?.aborted) return [];
    const paramsQ = 'Hsig,Avg_W_Sp,Gust_Sp,Avg_W_Dir,Mean_Dir';
    const simKey = (typeof state !== 'undefined' && state?.settings?.simcostaApiKey) ? String(state.settings.simcostaApiKey).trim() : '';
    const proxyUrl = `https://smm-r2-gateway.antunes-synop.workers.dev/proxy/simcosta?boiaID=${boiaId}&time1=${tsIni}&time2=${tsFim}&params=${paramsQ}`;
    const directUrl = `https://simcosta.furg.br/api/intrans_data?boiaID=${boiaId}&type=json&time1=${tsIni}&time2=${tsFim}&params=${paramsQ}`;
    let txt = '';
    let gotOk = false;
    try {
      const proxyHeaders = {};
      if (simKey) proxyHeaders['X-Simcosta-Key'] = simKey;
      if (typeof smmAuthSession !== 'undefined' && smmAuthSession?.access_token) {
        proxyHeaders['Authorization'] = `Bearer ${smmAuthSession.access_token}`;
      }
      const rProxy = await _v44FetchComTimeout(proxyUrl, 8500, {
        ...(Object.keys(proxyHeaders).length ? { headers: proxyHeaders } : {}),
        ...(signal ? { signal } : {})
      });
      if (rProxy && rProxy.ok) {
        const bodyProxy = await rProxy.text();
        if (bodyProxy.trim().startsWith('[')) {
          txt = bodyProxy;
          gotOk = true;
        }
      }
    } catch (errProxy) {
      if (signal?.aborted) throw errProxy;
    }

    if (!gotOk && !signal?.aborted) {
      try {
        const rDirect = await _v44FetchComTimeout(directUrl, 8500, {
          ...(simKey ? { headers: { 'x-api-key': simKey } } : {}),
          ...(signal ? { signal } : {})
        });
        if (rDirect && rDirect.ok) {
          const bodyDirect = await rDirect.text();
          if (bodyDirect.trim().startsWith('[')) {
            txt = bodyDirect;
            gotOk = true;
          }
        }
      } catch (errDirect) {
        if (signal?.aborted) throw errDirect;
      }
    }

    if (!gotOk || !txt) return [];
    okResponses++;
    const dados = JSON.parse(txt);
    const out = [];
    for (let i = 0; i < dados.length; i++) {
      const it = dados[i];
      const dtRaw = it?.TIMESTAMP || it?.timestamp;
      if (!dtRaw) continue;
      const mDt = String(dtRaw).replace('Z', '').replace('T', ' ').match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
      if (!mDt) continue;
      const dtObs = new Date(Date.UTC(+mDt[1], +mDt[2] - 1, +mDt[3], +mDt[4], +mDt[5]));
      const numVal = k => {
        const v = Number(it?.[k]);
        return (it?.[k] === null || it?.[k] === '' || !Number.isFinite(v) || v < -90) ? null : v;
      };
      const hs = numVal('Hsig') ?? numVal('hsig');
      const avgMs = numVal('Avg_W_Sp');
      const gustMs = numVal('Gust_Sp');
      const wsMs = avgMs;
      const wd = numVal('Avg_W_Dir');
      const od = numVal('Mean_Dir');
      const waveM = (hs != null && hs >= 0.05 && hs <= 18.0) ? Number(hs.toFixed(2)) : null;
      const windKt = (wsMs != null && wsMs >= 0 && wsMs <= 60) ? Number((wsMs * 1.94384).toFixed(1)) : null;
      const windGustKt = (gustMs != null && gustMs >= 0 && gustMs <= 75) ? Number((gustMs * 1.94384).toFixed(1)) : null;
      if (waveM == null && windKt == null && windGustKt == null) continue;
      out.push({
        dtObs,
        ts: dtObs.getTime(),
        isoDate: _v44FmtIsoDateUTC(dtObs),
        lat: meta.lat,
        lon: meta.lon,
        areas: [meta.area],
        windKt,
        windGustKt,
        bft: windKt != null ? nosParaBeaufortV44(windKt) : null,
        bftGust: windGustKt != null ? nosParaBeaufortV44(windGustKt) : null,
        windDir: (wd != null && wd >= 0 && wd <= 360) ? wd : null,
        waveM,
        waveDir: (od != null && od >= 0 && od <= 360) ? od : null,
        fonte: 'BOIAS SIMCOSTA',
        sensorEspecifico: `SiMCosta ${meta.nome}`
      });
    }
    return out;
  }));

  results.forEach(res => {
    if (res.status !== 'fulfilled' || !Array.isArray(res.value)) return;
    res.value.forEach(rec => {
      list.push(rec);
      const dk = `${rec.isoDate}|${rec.areas[0]}`;
      if (!byDayArea.has(dk)) byDayArea.set(dk, []);
      byDayArea.get(dk).push(rec);
    });
  });

  const out = { list, byDayArea, okResponses };
  if (okResponses > 0 && !signal?.aborted) {
    smmV44CacheSimcostaMes.set(key, out);
  }
  return out;
}

// -----------------------------------------------------------------------------
// 3B. COLETOR PLUG-AND-PLAY: API CH-11 (PNBOIA / REMObs) + CSV/JSON LOCAIS
// -----------------------------------------------------------------------------
function _v52ParsearDataHoraCh11(raw) {
  if (raw == null || raw === '') return null;
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? null : new Date(raw.getTime());
  }
  const s = String(raw).trim();
  if (!s) return null;

  const _validarUtc = (ms, yCheck = null, moCheck = null, dCheck = null) => {
    if (!Number.isFinite(ms)) return null;
    const dt = new Date(ms);
    if (Number.isNaN(dt.getTime())) return null;
    const y = dt.getUTCFullYear();
    if (y < 1970 || y > 2100) return null;
    if (yCheck != null && (y !== yCheck || (dt.getUTCMonth() + 1) !== moCheck || dt.getUTCDate() !== dCheck)) {
      return null;
    }
    return dt;
  };

  const _aplicarTzSuffix = (msBase, tzStr) => {
    const tz = String(tzStr || '').trim();
    if (!tz || /^(?:Z|UTC|GMT)$/i.test(tz)) return msBase;
    const mTz = tz.match(/^([+-])(\d{2}):?(\d{2})?$/);
    if (!mTz) return msBase;
    const sign = mTz[1] === '-' ? -1 : 1;
    const tzH = parseInt(mTz[2], 10);
    const tzM = mTz[3] ? parseInt(mTz[3], 10) : 0;
    if (tzH > 14 || tzM > 59) return NaN;
    return msBase - sign * (tzH * 60 + tzM) * 60000;
  };

  // 1) Unix epoch (segundos ou milissegundos)
  if (/^\d{9,16}(?:\.\d+)?$/.test(s)) {
    const num = Number(s);
    if (Number.isFinite(num)) {
      const msEpoch = num >= 1e11 ? Math.round(num) : (num >= 1e8 ? Math.round(num * 1000) : NaN);
      const dtEp = _validarUtc(msEpoch);
      if (dtEp) return dtEp;
    }
  }

  // 2) ISO 8601 / YYYY-MM-DD[T ]HH:mm[:ss[.sss]][Z|UTC|GMT|±HH:MM|±HHMM|±HH]
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2})(?:\.(\d{1,6}))?)?)?(?:\s*(Z|UTC|GMT|[+-]\d{2}:?\d{2}|[+-]\d{2}))?$/i);
  if (m) {
    const y = parseInt(m[1], 10), mo = parseInt(m[2], 10), d = parseInt(m[3], 10);
    const hh = parseInt(m[4] || '0', 10), mi = parseInt(m[5] || '0', 10), ss = parseInt(m[6] || '0', 10);
    const frac = m[7] ? Math.round(parseFloat('0.' + m[7]) * 1000) : 0;
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && hh <= 23 && mi <= 59 && ss <= 59) {
      const msBase = Date.UTC(y, mo - 1, d, hh, mi, ss, frac);
      const dtCheck = _validarUtc(msBase, y, mo, d);
      if (dtCheck) {
        const msFinal = _aplicarTzSuffix(msBase, m[8]);
        const dtFinal = _validarUtc(msFinal);
        if (dtFinal) return dtFinal;
      }
    }
  }

  // 3) Formato BR DD/MM/YYYY[ HH:mm[:ss]][ Z|UTC|GMT|±HH:MM|±HHMM|±HH]
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?(?:\s*(Z|UTC|GMT|[+-]\d{2}:?\d{2}|[+-]\d{2}))?$/i);
  if (m) {
    const d = parseInt(m[1], 10), mo = parseInt(m[2], 10), y = parseInt(m[3], 10);
    const hh = parseInt(m[4] || '0', 10), mi = parseInt(m[5] || '0', 10), ss = parseInt(m[6] || '0', 10);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && hh <= 23 && mi <= 59 && ss <= 59) {
      const msBase = Date.UTC(y, mo - 1, d, hh, mi, ss, 0);
      const dtCheck = _validarUtc(msBase, y, mo, d);
      if (dtCheck) {
        const msFinal = _aplicarTzSuffix(msBase, m[7]);
        const dtFinal = _validarUtc(msFinal);
        if (dtFinal) return dtFinal;
      }
    }
  }

  // 4) Fallback RFC 2822 / formatos com fuso explícito aceitos pelo Date.parse
  const parsed = Date.parse(s);
  if (Number.isFinite(parsed)) {
    const dtFb = _validarUtc(parsed);
    if (dtFb) return dtFb;
  }
  return null;
}

function _v54ResolverMetaBoiaCh11(candidatosIdNome = [], metaFallback = null) {
  const cleanList = (Array.isArray(candidatosIdNome) ? candidatosIdNome : [candidatosIdNome])
    .map(v => String(v ?? '').trim())
    .filter(Boolean);
  const slugify = s => _v44Norm(s).replace(/[^A-Z0-9]+/g, '');
  let foundMeta = null;

  for (const cand of cleanList) {
    const candLow = cand.toLowerCase().trim();
    const candSlug = slugify(cand);
    const candNorm = _v44Norm(cand);
    for (const [id, m] of Object.entries(SMM_V44_BOIAS_CH11_META)) {
      const idSlug = slugify(id);
      const nomeSemUf = String(m.nome || '').split('(')[0].trim();
      const nomeBaseNorm = _v44Norm(nomeSemUf);
      const nomeSemPrefixo = nomeBaseNorm.replace(/^(?:BOIA|OND[ÓO]GRAFO|SPOTTER|BMO(?:-BR)?)\s+/, '').trim();
      if (
        candLow === id.toLowerCase()
        || (candSlug && candSlug === idSlug)
        || (candSlug && candSlug === slugify(m.nome))
        || (candSlug && candSlug === slugify(nomeSemUf))
        || (candSlug && nomeSemPrefixo && candSlug === slugify(nomeSemPrefixo))
        || (candNorm.length >= 4 && nomeBaseNorm && (candNorm === nomeBaseNorm || nomeBaseNorm.includes(candNorm) || candNorm.includes(nomeBaseNorm)))
      ) {
        foundMeta = { ...m, id };
        break;
      }
    }
    if (foundMeta) break;
  }

  if (foundMeta && metaFallback) {
    const fbPermite = metaFallback.usa_vento !== false && metaFallback.usaVento !== false;
    return {
      ...metaFallback,
      ...foundMeta,
      usa_vento: (foundMeta.usa_vento !== false) && fbPermite
    };
  }
  return foundMeta || metaFallback || null;
}

function normalizarRegistroCh11V52(reg, metaFallback = null, cfg = {}) {
  if (!reg || typeof reg !== 'object') return null;
  const cols = {};
  Object.keys(reg).forEach(k => {
    if (k != null) cols[String(k).toLowerCase().trim()] = k;
  });
  const colEntries = Object.entries(cols);

  const _ehColFlag = kLow => /(?:^|[_\-\s.])(?:flag|qc|qf|qual|status)(?:$|[_\-\s.\d])/.test(kLow);
  const _ehColId = kLow => /(?:^|[_\-\s.])(?:id|uid|code|cod)(?:$|[_\-\s.\d])/.test(kLow)
    || /^(?:platform|buoy|station|boia)_?id$/i.test(kLow);

  const _findCol = (cands, opts = {}) => {
    const allowFlag = Boolean(opts.allowFlag);
    const allowId = Boolean(opts.allowId);
    let emptyMatch = null;

    // Passo 1: correspondência exata
    for (const c of cands) {
      const cLow = String(c).toLowerCase().trim();
      if (!cLow || !Object.prototype.hasOwnProperty.call(cols, cLow)) continue;
      if (!allowFlag && _ehColFlag(cLow)) continue;
      if (!allowId && _ehColId(cLow)) continue;
      const kOrig = cols[cLow];
      const val = reg[kOrig];
      const hit = { keyOrig: kOrig, keyLow: cLow, value: val };
      if (val !== undefined && val !== null && String(val).trim() !== '') return hit;
      if (!emptyMatch) emptyMatch = hit;
    }

    // Passo 2: correspondência ancorada por fronteira de token
    for (const c of cands) {
      const cLow = String(c).toLowerCase().trim();
      if (!cLow) continue;
      const esc = _v44EscapeRe(cLow);
      const reShort = new RegExp(`^${esc}(?:_(?:deg|graus|m|kt|kts|nos|knots?|kn|ms|m_s))$`);
      const reBoundary = new RegExp(`(?:^|[_\\-\\s.])${esc}(?:$|[_\\-\\s.])`);
      for (const [kLow, kOrig] of colEntries) {
        if (allowFlag) {
          if (!_ehColFlag(kLow)) continue;
        } else {
          if (_ehColFlag(kLow)) continue;
          if (!allowId && _ehColId(kLow)) continue;
        }
        const matched = cLow.length <= 3 ? (kLow === cLow || reShort.test(kLow)) : reBoundary.test(kLow);
        if (!matched) continue;
        const val = reg[kOrig];
        const hit = { keyOrig: kOrig, keyLow: kLow, value: val };
        if (val !== undefined && val !== null && String(val).trim() !== '') return hit;
        if (!emptyMatch) emptyMatch = hit;
      }
    }
    return emptyMatch;
  };

  const _get = (...cands) => _findCol(cands, { allowFlag: false, allowId: false })?.value;
  const _getId = (...cands) => _findCol(cands, { allowFlag: false, allowId: true })?.value;

  const _num = val => {
    if (val == null || val === '') return null;
    const s = String(val).trim().replace(',', '.');
    if (!s || /^(nan|none|null|-9999(?:\.0)?|-999)$/i.test(s)) return null;
    const n = Number(s);
    return (!Number.isFinite(n) || n <= -99) ? null : n;
  };

  const _avaliarValorQc = rawVal => {
    if (rawVal === undefined || rawVal === null) return true;
    const s = String(rawVal).trim();
    if (!s || /^(nan|none|null)$/i.test(s)) return true;
    if (/^(?:good|ok|pass|passed|valid|aprovad[oa])$/i.test(s)) return true;
    if (/^(?:bad|fail|failed|error|invalid|suspect|reprovad[oa]|missing|nd)$/i.test(s)) return false;
    const tokens = s.split(/[\s,;\/|]+/).filter(Boolean);
    if (!tokens.length) return true;
    for (const tk of tokens) {
      const n = Number(tk.replace(',', '.'));
      if (!Number.isFinite(n) || n < 0) return false;
      if (!SMM_V44_QC_FLAGS_PNBOIA_ACEITAS.has(Math.trunc(n))) return false;
    }
    return true;
  };

  const _qcValidoCol = (candsEsp = [], candsGen = []) => {
    const hitEsp = candsEsp.length ? _findCol(candsEsp, { allowFlag: true, allowId: false }) : null;
    if (hitEsp && hitEsp.value !== undefined && hitEsp.value !== null && String(hitEsp.value).trim() !== '') {
      return _avaliarValorQc(hitEsp.value);
    }
    const hitGen = candsGen.length ? _findCol(candsGen, { allowFlag: true, allowId: false }) : null;
    if (hitGen && hitGen.value !== undefined && hitGen.value !== null && String(hitGen.value).trim() !== '') {
      return _avaliarValorQc(hitGen.value);
    }
    return true;
  };

  const dtObs = _v52ParsearDataHoraCh11(_get('date_time', 'datetime', 'timestamp', 'data_hora', 'time_utc', 'time', 'data'));
  if (!dtObs || Number.isNaN(dtObs.getTime())) return null;

  const buoyIdRaw = _getId('buoy_id', 'station_id', 'boia_id', 'id_boia', 'platform_id', 'buoy', 'boia', 'station');
  const stationIdRaw = _getId('station_id', 'platform_id');
  const buoyNameRaw = _get('buoy_name', 'station_name', 'estacao', 'nome');
  const metaEfetivo = _v54ResolverMetaBoiaCh11([buoyIdRaw, stationIdRaw, buoyNameRaw], metaFallback);

  let lat = _num(_get('latitude', 'lat'));
  let lon = _num(_get('longitude', 'lon', 'lng', 'long'));
  if ((lat == null || lon == null) && metaEfetivo) {
    if (lat == null && metaEfetivo.lat != null) lat = Number(metaEfetivo.lat);
    if (lon == null && metaEfetivo.lon != null) lon = Number(metaEfetivo.lon);
  }
  if (lat == null || lon == null || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  let areas = [];
  for (let i = 0; i < SMM_V44_ORDEM_AREAS.length; i++) {
    const ar = SMM_V44_ORDEM_AREAS[i];
    if (_v44PontoEmPoligono(lon, lat, SMM_V44_POLIGONOS_METAREA_V[ar])) areas.push(ar);
  }
  if (areas.includes('SUL OCEÂNICA')) {
    const sub = _v44SubareaSulOceanica(lat, lon);
    if (!areas.includes(sub)) areas.push(sub);
  }
  if (!areas.length) areas = enquadrarAreaMetareaV44(lat, lon, true);
  if (!areas.length && metaEfetivo?.area) areas = [metaEfetivo.area];
  if (!areas.length) return null;

  const nomeBoia = String(buoyNameRaw || metaEfetivo?.nome || buoyIdRaw || 'CH11').trim();
  const modeloBoia = String(_get('model', 'modelo', 'equipment', 'sensor_type', 'buoy_type', 'tipo') || metaEfetivo?.modelo || '').toUpperCase();
  const ehSpotter = /SPOTTER/i.test(modeloBoia) || /SPOTTER/i.test(nomeBoia);
  const ehTriaxys = /TRIAXYS|ONDOGRAFO|OND[ÓO]GRAFO|WAVERIDER|WAVE\s*BUOY/i.test(modeloBoia)
    || /TRIAXYS|ONDOGRAFO|OND[ÓO]GRAFO/i.test(nomeBoia);
  const ehOndografo = ehSpotter || ehTriaxys;
  const regUsaVento = _get('usa_vento', 'usavento', 'has_wind', 'wind_enabled');
  const metaPermiteVento = metaEfetivo ? (metaEfetivo.usa_vento !== false && metaEfetivo.usaVento !== false) : true;
  const regPermiteVento = !(regUsaVento === false || regUsaVento === 0 || /^(?:false|0|nao|não|no)$/i.test(String(regUsaVento ?? '').trim()));
  const usaVento = (!ehOndografo) && metaPermiteVento && regPermiteVento;
  const alturaMastro = Number(metaEfetivo?.altura_mastro_m || SMM_V44_ALTURA_MASTRO_PADRAO_M);

  const windUnitDecl = String(_get('wind_unit', 'wspd_unit', 'unit_wind', 'unidade_vento') || '').toLowerCase();
  const _ehColunaNos = (keyOrig) => {
    const kStr = String(keyOrig || '');
    if (/(?:^|[_\-\s.])(?:ms|m_s|mps)(?:$|[_\-\s.\d])/i.test(kStr)) return false;
    if (/(?:^|[_\-\s.])(?:kt|kts|nos|knots?|kn)(?:$|[_\-\s.\d])/i.test(kStr)) return true;
    return /(?:kt|nos|knot)/i.test(windUnitDecl);
  };

  const _lerVentoSensor = (candsVal, candsFlagEsp, candsFlagGen, maxLimKt) => {
    if (!_qcValidoCol(candsFlagEsp, candsFlagGen)) return null;
    const hit = _findCol(candsVal, { allowFlag: false, allowId: false });
    if (!hit) return null;
    const raw = _num(hit.value);
    if (raw == null) return null;
    let valKt = _ehColunaNos(hit.keyOrig) ? Number(raw.toFixed(1)) : Number((raw * 1.94384).toFixed(1));
    if (cfg?.adjust10m) valKt = ajustarVentoMastro10mCh11V52(valKt, alturaMastro);
    if (valKt == null || valKt < 0 || valKt > maxLimKt) return null;
    return valKt;
  };

  const _lerCampoComFallback = (cands1, flagsEsp1, cands2, flagsEsp2, flagsGen, parserFn) => {
    if (_qcValidoCol(flagsEsp1, flagsGen)) {
      const h1 = _findCol(cands1, { allowFlag: false, allowId: false });
      const v1 = h1 ? parserFn(h1.value, h1.keyOrig) : null;
      if (v1 != null) return v1;
    }
    if (cands2 && cands2.length && _qcValidoCol(flagsEsp2, flagsGen)) {
      const h2 = _findCol(cands2, { allowFlag: false, allowId: false });
      const v2 = h2 ? parserFn(h2.value, h2.keyOrig) : null;
      if (v2 != null) return v2;
    }
    return null;
  };

  let windKt = null, windGustKt = null, windDir = null;
  if (usaVento) {
    const wspd1Cands = ['wspd1', 'wspd1_kt', 'wspd1_kts', 'wspd1_nos', 'wspd1_knots', 'wspd1_ms', 'wspd', 'wspd_kt', 'wspd_kts', 'wspd_nos', 'wspd_knots', 'wspd_ms', 'wind_kt', 'wind_kts', 'wind_nos', 'wind_speed1', 'wind_speed1_kt', 'wind_speed', 'wind_speed_kt', 'wind_speed_nos', 'avg_w_sp', 'avg_w_sp_kt', 'vel_vento1', 'vel_vento', 'vel_vento_kt', 'vel_vento_nos', 'vento_vel', 'vento_vel_kt'];
    const wspd2Cands = ['wspd2', 'wspd2_kt', 'wspd2_kts', 'wspd2_nos', 'wspd2_knots', 'wspd2_ms', 'wind_speed2', 'wind_speed2_kt', 'wind_speed2_nos', 'vel_vento2', 'vel_vento2_kt', 'vel_vento2_nos'];
    const wspdFlagsGen = ['flag_wspd', 'flag_wind', 'qc_wspd', 'qc_wind', 'qc_vento', 'flag_vento', 'wspd_flag', 'wind_flag'];
    const wspdFlags1 = ['flag_wspd1', 'qc_wspd1', 'wspd1_flag', 'wspd1_qc', 'flag_wind1', 'qc_wind1'];
    const wspdFlags2 = ['flag_wspd2', 'qc_wspd2', 'wspd2_flag', 'wspd2_qc', 'flag_wind2', 'qc_wind2'];

    windKt = _lerVentoSensor(wspd1Cands, wspdFlags1, wspdFlagsGen, 90);
    if (windKt == null) {
      windKt = _lerVentoSensor(wspd2Cands, wspdFlags2, wspdFlagsGen, 90);
    }

    const gust1Cands = ['gust1', 'gust1_kt', 'gust1_kts', 'gust1_nos', 'gust1_knots', 'gust1_ms', 'gust', 'gust_kt', 'gust_kts', 'gust_nos', 'gust_knots', 'gust_ms', 'wind_gust1', 'wind_gust1_kt', 'wind_gust', 'wind_gust_kt', 'wind_gust_nos', 'gust_sp', 'gust_sp_kt', 'rajada1', 'rajada', 'rajada_kt', 'rajada_nos'];
    const gust2Cands = ['gust2', 'gust2_kt', 'gust2_kts', 'gust2_nos', 'gust2_knots', 'gust2_ms', 'wind_gust2', 'wind_gust2_kt', 'wind_gust2_nos', 'rajada2', 'rajada2_kt', 'rajada2_nos'];
    const gustFlags1 = ['flag_gust1', 'qc_gust1', 'gust1_flag', 'gust1_qc', 'flag_rajada1', 'flag_wspd1', 'qc_wspd1'];
    const gustFlags2 = ['flag_gust2', 'qc_gust2', 'gust2_flag', 'gust2_qc', 'flag_rajada2', 'flag_wspd2', 'qc_wspd2'];
    const gustFlagsGen = ['flag_gust', 'qc_gust', 'gust_flag', 'flag_rajada', 'flag_wspd', 'qc_wspd', 'flag_wind', 'qc_wind'];

    windGustKt = _lerVentoSensor(gust1Cands, gustFlags1, gustFlagsGen, 110);
    if (windGustKt == null) {
      windGustKt = _lerVentoSensor(gust2Cands, gustFlags2, gustFlagsGen, 110);
    }

    const _parseDir = raw => {
      const d = _num(raw);
      return (d != null && d >= 0 && d <= 360) ? Number((d % 360).toFixed(1)) : null;
    };
    windDir = _lerCampoComFallback(
      ['wdir1', 'wdir', 'wind_dir1', 'wind_dir', 'avg_w_dir', 'dir_vento1', 'dir_vento'],
      ['flag_wdir1', 'qc_wdir1', 'wdir1_flag', 'wdir1_qc', 'flag_wind_dir1'],
      ['wdir2', 'wind_dir2', 'dir_vento2'],
      ['flag_wdir2', 'qc_wdir2', 'wdir2_flag', 'wdir2_qc', 'flag_wind_dir2'],
      ['flag_wdir', 'qc_wdir', 'wdir_flag', 'flag_dir_vento', 'qc_dir_vento'],
      _parseDir
    );
  }

  const _parseWaveH = raw => {
    const h = _num(raw);
    return (h != null && h >= 0.05 && h <= 19.9) ? Number(h.toFixed(2)) : null;
  };
  const waveM = _lerCampoComFallback(
    ['swvht1', 'swvht', 'wvht1', 'wvht', 'hsig', 'swh', 'hs', 'altura_onda1', 'altura_onda'],
    ['flag_swvht1', 'qc_swvht1', 'swvht1_flag', 'swvht1_qc', 'flag_wvht1', 'qc_wvht1', 'flag_hs1', 'qc_hs1'],
    ['swvht2', 'wvht2', 'hs2', 'altura_onda2'],
    ['flag_swvht2', 'qc_swvht2', 'swvht2_flag', 'swvht2_qc', 'flag_wvht2', 'qc_wvht2', 'flag_hs2', 'qc_hs2'],
    ['flag_swvht', 'flag_wvht', 'flag_hs', 'qc_swvht', 'qc_wvht', 'qc_hs', 'flag_onda', 'swvht_flag', 'wvht_flag', 'hs_flag'],
    _parseWaveH
  );

  // Prioridade para Direção de Pico (Dp / wvdir1 / peak_dir) com fallback para sensor 2
  const _parseWaveDir = raw => {
    const d = _num(raw);
    return (d != null && d >= 0 && d <= 360) ? Number((d % 360).toFixed(1)) : null;
  };
  const waveDir = _lerCampoComFallback(
    ['wvdir1', 'dp1', 'dp', 'peak_dir1', 'peak_dir', 'wvdir', 'dir_onda1', 'dir_onda', 'mwd1', 'mwd'],
    ['flag_wvdir1', 'qc_wvdir1', 'wvdir1_flag', 'wvdir1_qc', 'flag_dp1', 'qc_dp1'],
    ['wvdir2', 'dp2', 'peak_dir2', 'dir_onda2', 'mwd2'],
    ['flag_wvdir2', 'qc_wvdir2', 'wvdir2_flag', 'wvdir2_qc', 'flag_dp2', 'qc_dp2'],
    ['flag_wvdir', 'flag_dp', 'qc_wvdir', 'qc_dp', 'flag_dir_onda', 'wvdir_flag'],
    _parseWaveDir
  );

  if (windKt == null && windGustKt == null && windDir == null && waveM == null && waveDir == null) return null;

  return {
    dtObs,
    ts: dtObs.getTime(),
    isoDate: _v44FmtIsoDateUTC(dtObs),
    lat,
    lon,
    areas,
    buoyName: nomeBoia,
    model: modeloBoia || 'PNBOIA',
    isSpotter: ehSpotter,
    isOndografo: ehOndografo,
    usaVento,
    windKt,
    windGustKt,
    bft: windKt != null ? nosParaBeaufortV44(windKt) : null,
    bftGust: windGustKt != null ? nosParaBeaufortV44(windGustKt) : null,
    windDir,
    waveM,
    waveDir,
    fonte: 'BOIAS PNBOIA (CH-11)',
    sensorEspecifico: `PNBOIA CH-11 ${nomeBoia}`
  };
}

function _v55SplitCsvLine(line, sep) {
  const s = String(line || '');
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '"') {
      if (inQuotes && s[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === sep && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out.map(v => v.replace(/^["']|["']$/g, '').trim());
}

function _v55DetectarSepCsv(headerLine) {
  const counts = { ';': 0, ',': 0, '\t': 0 };
  let inQ = false;
  for (let i = 0; i < headerLine.length; i++) {
    const ch = headerLine[i];
    if (ch === '"') { inQ = !inQ; continue; }
    if (!inQ && counts[ch] !== undefined) counts[ch]++;
  }
  if (counts[';'] > counts[','] && counts[';'] >= counts['\t']) return ';';
  if (counts['\t'] > counts[','] && counts['\t'] > counts[';']) return '\t';
  return ',';
}

function parsearArquivoLocalCh11V52(rawText, fileName = '', cfg = {}) {
  const txt = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!txt) return [];
  const metaMatch = Object.entries(SMM_V44_BOIAS_CH11_META).find(([id, m]) => {
    const fnLow = _v44Norm(fileName);
    return fnLow.includes(id.replace(/_/g, ' ')) || fnLow.includes(id) || fnLow.includes(_v44Norm(m.nome.split('(')[0]));
  });
  const metaFallback = metaMatch ? metaMatch[1] : null;
  let records = [];
  if (txt.startsWith('[') || txt.startsWith('{')) {
    try {
      const parsed = JSON.parse(txt);
      if (Array.isArray(parsed)) records = parsed;
      else if (parsed && typeof parsed === 'object') {
        for (const k of ['data', 'results', 'items', 'records', 'observacoes']) {
          if (Array.isArray(parsed[k])) { records = parsed[k]; break; }
        }
      }
    } catch (_) {}
  } else {
    const lines = txt.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#') && !l.startsWith('//'));
    if (lines.length >= 2) {
      const sep = _v55DetectarSepCsv(lines[0]);
      const hdr = _v55SplitCsvLine(lines[0], sep);
      for (let i = 1; i < lines.length; i++) {
        const cols = _v55SplitCsvLine(lines[i], sep);
        const obj = {};
        hdr.forEach((h, idx) => { if (h) obj[h] = cols[idx] ?? ''; });
        records.push(obj);
      }
    }
  }
  const out = [];
  records.forEach(r => {
    const n = normalizarRegistroCh11V52(r, metaFallback, cfg);
    if (n) out.push(n);
  });
  return out;
}

async function _chamarProxyCh11WorkerV54(payload, timeoutMs = 15000, signal = null) {
  const proxyBase = (typeof SMM_R2_GATEWAY_URL_V50 === 'string' && SMM_R2_GATEWAY_URL_V50)
    ? SMM_R2_GATEWAY_URL_V50
    : 'https://smm-r2-gateway.antunes-synop.workers.dev';
  const token = (typeof smmAuthSession !== 'undefined' && smmAuthSession?.access_token) ? smmAuthSession.access_token : '';
  const headers = {
    'Accept': 'application/json',
    'Content-Type': 'application/json'
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return await _v44FetchComTimeout(`${proxyBase}/proxy/ch11`, timeoutMs, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload || {}),
    ...(signal ? { signal } : {})
  });
}

async function carregarCh11PnboiaMesV52(ano, mes, onProgress, opts = {}) {
  const key = `${ano}-${_v44Pad2(mes)}`;
  if (smmV44CacheCh11Mes.has(key)) return smmV44CacheCh11Mes.get(key);
  const signal = opts?.signal || (typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null);
  const cfg = obterConfigApiCh11V52();
  const list = [];
  const byDayArea = new Map();
  const pushRec = rec => {
    if (!rec) return;
    list.push(rec);
    (rec.areas || []).forEach(ar => {
      const dk = `${rec.isoDate}|${ar}`;
      if (!byDayArea.has(dk)) byDayArea.set(dk, []);
      byDayArea.get(dk).push(rec);
    });
  };

  // 1) Lê eventuais CSVs/JSONs PNBOIA locais anexados no acervo para o mês
  try {
    const files = (typeof sectionData !== 'undefined' && Array.isArray(sectionData?.files)) ? sectionData.files : [];
    const localFiles = files.filter(f => f && !f.isTemplate && (
      f.category === 'pnboia' || /\b(?:pnboia|remobs|ch[-_]?11)\b/i.test(String(f.fileName || ''))
    ));
    for (const lf of localFiles) {
      if (signal?.aborted) break;
      let raw = String(lf.text || '');
      if (!raw && typeof garantirTextoCompletoArquivoSecaoSMM === 'function') {
        raw = await garantirTextoCompletoArquivoSecaoSMM(lf, { signal, timeoutMs: 15000 }).catch(() => '');
      }
      if (raw) {
        parsearArquivoLocalCh11V52(raw, lf.fileName, cfg).forEach(rec => {
          if (rec.isoDate.startsWith(key)) pushRec(rec);
        });
      }
    }
  } catch (_) {}

  // 2) Consulta Plug-and-Play à API CH-11 via proxy autenticado /proxy/ch11 (chave no Secret CH11_API_KEY)
  let remoteAttempted = false;
  let remoteOk = false;
  if (cfg.enabled && cfg.baseUrl && !signal?.aborted) {
    remoteAttempted = true;
    if (onProgress) onProgress(`🛟 Consultando API CH-11 PNBOIA/REMObs (${_v44Pad2(mes)}/${ano})...`);
    const ultDia = _v44UltimoDiaMes(ano, mes);
    const dtIni = `${ano}-${_v44Pad2(mes)}-01T00:00:00Z`;
    const dtFim = `${ano}-${_v44Pad2(mes)}-${_v44Pad2(ultDia)}T23:59:59Z`;
    const basePayload = {
      baseUrl: cfg.baseUrl,
      start_date: dtIni,
      end_date: dtFim,
      authHeader: cfg.authHeader,
      authPrefix: cfg.authPrefix,
      paramToken: cfg.paramToken
    };
    let bruto = [];
    try {
      const r = await _chamarProxyCh11WorkerV54(basePayload, 15000, signal);
      if (r && r.ok) {
        remoteOk = true;
        const pl = await r.json();
        if (Array.isArray(pl)) bruto = pl.map(it => ({ it, meta: null }));
        else if (pl && typeof pl === 'object') {
          for (const kl of ['data', 'results', 'items', 'records', 'observacoes']) {
            if (Array.isArray(pl[kl])) { bruto = pl[kl].map(it => ({ it, meta: null })); break; }
          }
        }
      }
      if (!bruto.length && !signal?.aborted) {
        const resBuoys = await Promise.allSettled(Object.entries(SMM_V44_BOIAS_CH11_META).map(async ([bid, meta]) => {
          if (signal?.aborted) return [];
          const rb = await _chamarProxyCh11WorkerV54({ ...basePayload, buoy_id: bid }, 10000, signal);
          if (!rb || !rb.ok) return [];
          remoteOk = true;
          const plb = await rb.json();
          const arr = Array.isArray(plb) ? plb : (plb?.data || plb?.results || plb?.items || []);
          return arr.map(it => ({ it, meta }));
        }));
        resBuoys.forEach(res => { if (res.status === 'fulfilled' && Array.isArray(res.value)) bruto.push(...res.value); });
      }
      bruto.forEach(({ it, meta }) => pushRec(normalizarRegistroCh11V52(it, meta, cfg)));
    } catch (_) {}
  }

  const out = { list, byDayArea, enabled: cfg.enabled, remoteOk };
  if ((!remoteAttempted || remoteOk) && !signal?.aborted) {
    smmV44CacheCh11Mes.set(key, out);
  }
  return out;
}

async function testarConexaoApiCh11V52(cfgOverride) {
  const cfg = sanitizarConfigApiCh11PublicaV52({ ...obterConfigApiCh11V52(), ...(cfgOverride || {}) });
  if (!cfg.baseUrl) {
    return { ok: false, error: 'Informe a URL Base da API CH-11.' };
  }
  try {
    const hoje = new Date();
    const dtFim = hoje.toISOString().slice(0, 19) + 'Z';
    const dtIni = new Date(hoje.getTime() - 48 * 3600000).toISOString().slice(0, 19) + 'Z';
    const r = await _chamarProxyCh11WorkerV54({
      baseUrl: cfg.baseUrl,
      start_date: dtIni,
      end_date: dtFim,
      authHeader: cfg.authHeader,
      authPrefix: cfg.authPrefix,
      paramToken: cfg.paramToken
    }, 12000, null);
    if (!r) return { ok: false, error: 'Sem resposta/timeout ao consultar /proxy/ch11.' };
    if (!r.ok) {
      const errPl = await r.json().catch(() => null);
      return { ok: false, status: r.status, error: String(errPl?.error || `HTTP ${r.status} no proxy CH-11.`) };
    }
    const pl = await r.json().catch(() => null);
    const itens = Array.isArray(pl) ? pl : (pl?.data || pl?.results || pl?.items || pl?.records || pl?.observacoes || []);
    return { ok: true, status: r.status, count: Array.isArray(itens) ? itens.length : 0 };
  } catch (e) {
    return { ok: false, error: e?.message || String(e) };
  }
}

function _v44EhPontoMarinhoV44(lat, lon) {
  const la = Number(lat), lo = Number(lon);
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return false;
  return enquadrarAreaMetareaV44(la, lo, false).length > 0;
}

async function carregarGradeOpenMeteoMesLoteV44(pontos, ano, mes, opts = {}) {
  // pontos: array de [lat, lon]
  const signal = opts?.signal || (typeof obterCompAbortSignalSMM === 'function' ? obterCompAbortSignalSMM() : null);
  const ultDia = _v44UltimoDiaMes(ano, mes);
  const dtIniMes = `${ano}-${_v44Pad2(mes)}-01`;
  const hoje = new Date();
  const hojeIso = _v44FmtIsoDateUTC(hoje);
  const dtFimMes = `${ano}-${_v44Pad2(mes)}-${_v44Pad2(ultDia)}`;
  if (dtIniMes > hojeIso) return new Map();
  const dtFimEf = dtFimMes > hojeIso ? hojeIso : dtFimMes;
  const ehMesCorrente = (ano === hoje.getUTCFullYear() && mes === (hoje.getUTCMonth() + 1));

  // Deduplica pontos arredondados a 0.1°
  const uniqMap = new Map();
  (pontos || []).forEach(p => {
    const la = Number(Number(p[0]).toFixed(1));
    const lo = Number(Number(p[1]).toFixed(1));
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return;
    const pk = `${la}_${lo}_${ano}_${_v44Pad2(mes)}`;
    if (!uniqMap.has(pk)) uniqMap.set(pk, { pk, la, lo });
  });

  const faltantes = [];
  uniqMap.forEach(obj => {
    if (!smmV44CacheGradePontoMes.has(obj.pk)) faltantes.push(obj);
  });

  const buildAtmUrls = (subChunk) => {
    const lats = subChunk.map(x => x.la).join(',');
    const lons = subChunk.map(x => x.lo).join(',');
    return ehMesCorrente
      ? [
          `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&start_date=${dtIniMes}&end_date=${dtFimEf}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover_low,relative_humidity_2m,temperature_2m,dew_point_2m,precipitation&wind_speed_unit=kn&timezone=UTC`,
          `https://archive-api.open-meteo.com/v1/archive?latitude=${lats}&longitude=${lons}&start_date=${dtIniMes}&end_date=${dtFimEf}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover_low,relative_humidity_2m,temperature_2m,dew_point_2m,precipitation&wind_speed_unit=kn&timezone=UTC`
        ]
      : [
          `https://archive-api.open-meteo.com/v1/archive?latitude=${lats}&longitude=${lons}&start_date=${dtIniMes}&end_date=${dtFimEf}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover_low,relative_humidity_2m,temperature_2m,dew_point_2m,precipitation&wind_speed_unit=kn&timezone=UTC`,
          `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&start_date=${dtIniMes}&end_date=${dtFimEf}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover_low,relative_humidity_2m,temperature_2m,dew_point_2m,precipitation&wind_speed_unit=kn&timezone=UTC`
        ];
  };

  // Batch de até 8 pontos por chamada HTTP (Open-Meteo aceita listas de lat/lon!)
  const chunkSize = 8;
  for (let i = 0; i < faltantes.length; i += chunkSize) {
    if (signal?.aborted) break;
    const chunk = faltantes.slice(i, i + chunkSize);
    const lats = chunk.map(x => x.la).join(',');
    const lons = chunk.map(x => x.lo).join(',');
    const chunkSeries = chunk.map(() => new Map());
    const urlsAtm = buildAtmUrls(chunk);

    // Somente pontos dentro da grade marítima METAREA V vão para marine-api (evita pontos terrestres retornando tudo null)
    const marineIndices = [];
    if (!opts.skipMarine) {
      chunk.forEach((pt, idx) => {
        if (_v44EhPontoMarinhoV44(pt.la, pt.lo)) marineIndices.push(idx);
      });
    }
    const urlMarine = marineIndices.length
      ? `https://marine-api.open-meteo.com/v1/marine?latitude=${marineIndices.map(idx => chunk[idx].la).join(',')}&longitude=${marineIndices.map(idx => chunk[idx].lo).join(',')}&start_date=${dtIniMes}&end_date=${dtFimEf}&hourly=wave_height,wave_direction&timezone=UTC`
      : null;
    const urlVis = opts.incluirVisibilidade
      ? `https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&start_date=${dtIniMes}&end_date=${dtFimEf}&hourly=visibility,cloud_cover_low&timezone=UTC`
      : null;

    const reqs = [
      _v44FetchComTimeout(urlsAtm[0], 18000, signal ? { signal } : {}).then(r => (r && r.ok) ? r.json() : null).catch(() => null),
      urlMarine ? _v44FetchComTimeout(urlMarine, 18000, signal ? { signal } : {}).then(r => (r && r.ok) ? r.json() : null).catch(() => null) : Promise.resolve(null),
      urlVis ? _v44FetchComTimeout(urlVis, 15000, signal ? { signal } : {}).then(r => (r && r.ok) ? r.json() : null).catch(() => null) : Promise.resolve(null)
    ];

    const [jAtm1, jMar, jVis] = await Promise.all(reqs);
    if (signal?.aborted) break;
    const atmArr1 = jAtm1 ? (Array.isArray(jAtm1) ? jAtm1 : [jAtm1]) : [];
    const marArr = jMar ? (Array.isArray(jMar) ? jMar : [jMar]) : [];
    const visArr = jVis ? (Array.isArray(jVis) ? jVis : [jVis]) : [];

    const ingestAtm = (arrJson, label, indexMap = null) => {
      arrJson.forEach((item, pos) => {
        const targetIdx = indexMap ? indexMap[pos] : pos;
        const map = chunkSeries[targetIdx];
        if (!map || !item?.hourly?.time) return;
        const h = item.hourly;
        const times = h.time;
        for (let k = 0; k < times.length; k++) {
          const tsKey = times[k];
          let row = map.get(tsKey);
          if (!row) { row = { tsKey }; map.set(tsKey, row); }
          if (h.wind_speed_10m?.[k] != null && row.windKt == null) {
            row.windKt = Number(h.wind_speed_10m[k].toFixed(1));
            row.windGustKt = h.wind_gusts_10m?.[k] != null ? Number(h.wind_gusts_10m[k].toFixed(1)) : row.windKt;
            row.sensorVento = label;
          }
          if (h.wind_direction_10m?.[k] != null && row.windDir == null) row.windDir = Number(h.wind_direction_10m[k]);
          if (h.cloud_cover_low?.[k] != null && row.cloudLowPct == null) row.cloudLowPct = Number(h.cloud_cover_low[k]);
          if (h.relative_humidity_2m?.[k] != null && row.rhPct == null) row.rhPct = Number(h.relative_humidity_2m[k]);
          if (h.temperature_2m?.[k] != null && h.dew_point_2m?.[k] != null && row.tTdDiff == null) {
            row.tTdDiff = Number(Math.max(0, h.temperature_2m[k] - h.dew_point_2m[k]).toFixed(2));
          }
          if (h.precipitation?.[k] != null && row.precipMmH == null) row.precipMmH = Number(h.precipitation[k]);
        }
      });
    };

    const lbl1 = urlsAtm[0].includes('archive') ? 'Reanálise ERA5 / Open-Meteo (Contingência)' : 'Grade Previsão Open-Meteo (Contingência)';
    const lbl2 = urlsAtm[1].includes('archive') ? 'Reanálise ERA5 / Open-Meteo (Contingência)' : 'Grade Previsão Open-Meteo (Contingência)';
    ingestAtm(atmArr1, lbl1);

    // Fallback SOMENTE para os pontos do chunk que realmente ficaram sem windKt (evita reconsultar todo o chunk por 1 nulo)
    const fbIndices = [];
    chunkSeries.forEach((m, idx) => {
      if (!m.size || Array.from(m.values()).some(v => v.windKt == null)) fbIndices.push(idx);
    });
    if (fbIndices.length && !signal?.aborted) {
      const fbUrls = buildAtmUrls(fbIndices.map(idx => chunk[idx]));
      const jAtm2 = await _v44FetchComTimeout(fbUrls[1], 18000, signal ? { signal } : {})
        .then(r => (r && r.ok) ? r.json() : null)
        .catch(() => null);
      if (jAtm2 && !signal?.aborted) ingestAtm(Array.isArray(jAtm2) ? jAtm2 : [jAtm2], lbl2, fbIndices);
    }

    marArr.forEach((item, pos) => {
      const targetIdx = marineIndices[pos];
      const map = chunkSeries[targetIdx];
      if (!map || !item?.hourly?.time) return;
      const h = item.hourly;
      for (let k = 0; k < h.time.length; k++) {
        const tsKey = h.time[k];
        let row = map.get(tsKey);
        if (!row) { row = { tsKey }; map.set(tsKey, row); }
        if (h.wave_height?.[k] != null && row.waveM == null) {
          row.waveM = Number(h.wave_height[k].toFixed(2));
          row.sensorOnda = 'Grade Marinha Open-Meteo (Contingência)';
        }
        if (h.wave_direction?.[k] != null && row.waveDir == null) row.waveDir = Number(h.wave_direction[k]);
      }
    });

    visArr.forEach((item, idx) => {
      const map = chunkSeries[idx]; if (!map || !item?.hourly?.time) return;
      const h = item.hourly;
      for (let k = 0; k < h.time.length; k++) {
        const tsKey = h.time[k];
        let row = map.get(tsKey);
        if (!row) { row = { tsKey }; map.set(tsKey, row); }
        if (h.visibility?.[k] != null) row.visGradeM = Number(h.visibility[k]);
        if (h.cloud_cover_low?.[k] != null && row.cloudLowPct == null) row.cloudLowPct = Number(h.cloud_cover_low[k]);
      }
    });

    chunk.forEach((obj, idx) => {
      const serieMap = chunkSeries[idx];
      if (!signal?.aborted && serieMap && serieMap.size > 0) {
        const hasUsefulData = Array.from(serieMap.values()).some(v => v.windKt != null || v.waveM != null || v.visGradeM != null);
        if (hasUsefulData) smmV44CacheGradePontoMes.set(obj.pk, serieMap);
      }
    });
  }

  return smmV44CacheGradePontoMes;
}

function _v44ObterSeriePonto(lat, lon, ano, mes) {
  const la = Number(Number(lat).toFixed(1));
  const lo = Number(Number(lon).toFixed(1));
  return smmV44CacheGradePontoMes.get(`${la}_${lo}_${ano}_${_v44Pad2(mes)}`) || null;
}

function _v44MesesNaJanela(dtIni, dtFim) {
  const out = [];
  let y = dtIni.getUTCFullYear(), m = dtIni.getUTCMonth() + 1;
  const yf = dtFim.getUTCFullYear(), mf = dtFim.getUTCMonth() + 1;
  while (y < yf || (y === yf && m <= mf)) {
    out.push([y, m]);
    m++; if (m > 12) { m = 1; y++; }
  }
  return out;
}

// -----------------------------------------------------------------------------
// 4. MOTOR COMPLETO DE AVISOS DE MAU TEMPO (REGRAS COLAB + >= 5% + ±6H)
// -----------------------------------------------------------------------------
function _v44FamiliaTipoAviso(tipo) {
  const t = _v44Norm(tipo);
  if (t === 'CANCELAMENTO') return 'CANCELAMENTO';
  if (t.includes('RESSACA')) return 'RESSACA';
  if (t.includes('VISIBILIDADE') || t.includes('NEVOEIRO')) return 'VISIBILIDADE';
  if (t.includes('SUBTROPICAL') || t.includes('CICLONE')) return 'SUBTROPICAL';
  if (t.includes('MAR')) return 'MAR';
  if (t.includes('VENTO')) return 'VENTO';
  return t;
}

function _v44PadronizarTipoAviso(ptTxt, origName = '') {
  const det = s => {
    if (/CANCELAMENTO|CANCELA\s+O\s+AVISO/.test(s)) return 'CANCELAMENTO';
    if (/DEPRESSAO\s+SUBTROPICAL|CICLONE\s+SUBTROPICAL|TEMPESTADE\s+SUBTROPICAL/.test(s)) return 'CICLONE SUBTROPICAL';
    if (/VENTO\s+MUITO\s+DURO/.test(s)) return 'VENTO MUITO DURO';
    if (/VENTO\s+MUITO\s+FORTE\s*[\/_]\s*DURO/.test(s)) return 'VENTO MUITO FORTE/DURO';
    if (/VENTO\s+FORTE\s*[\/_]\s*DURO/.test(s)) return 'VENTO FORTE/DURO';
    if (/VENTO\s+FORTE\s*[\/_]\s*MUITO\s+FORTE/.test(s)) return 'VENTO FORTE/MUITO FORTE';
    if (/VENTO\s+MUITO\s+FORTE/.test(s)) return 'VENTO MUITO FORTE';
    if (/VENTO\s+DURO/.test(s)) return 'VENTO DURO';
    if (/TEMPESTADE|\bGALE\b/.test(s)) return 'TEMPESTADE';
    if (/MAR\s+MUITO\s+GROSSO\s*[\/_]\s*ALTO/.test(s)) return 'MAR MUITO GROSSO/ALTO';
    if (/MAR\s+GROSSO\s*[\/_]\s*MUITO\s+GROSSO/.test(s)) return 'MAR GROSSO/MUITO GROSSO';
    if (/MAR\s+MUITO\s+GROSSO/.test(s)) return 'MAR MUITO GROSSO';
    if (/MAR\s+ALTO/.test(s)) return 'MAR ALTO';
    if (/RESSACA/.test(s)) return 'RESSACA';
    if (/MAR\s+GROSSO/.test(s)) return 'MAR GROSSO';
    if (/NEVOEIRO|BAIXA\s+VISIBILIDADE/.test(s)) return 'BAIXA VISIBILIDADE / NEVOEIRO';
    if (/VENTO\s+FORTE/.test(s)) return 'VENTO FORTE';
    return '';
  };
  return det(_v44Norm(ptTxt)) || det(_v44Norm(origName)) || 'VENTO FORTE';
}

function _v44ParseCoordNum(s) {
  return parseFloat(String(s || '0').replace(',', '.'));
}

function _v44ExtrairCoordenadasPoligono(txtNorm) {
  const coords = [];
  const re = /\b(\d{1,2}(?:[.,]\d+)?)\s*(?:(?:°|º)\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:'|’|′|MIN)?(?:\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:"|”|″|SEG)?)?)?)?\s*([NS])(?:\s*\/\s*|\s*,\s*|\s*-\s*|\s*)(\d{2,3}(?:[.,]\d+)?)\s*(?:(?:°|º)\s*(?:(\d{1,2}(?:[.,]\d+)?)\s*(?:'|’|′|MIN)?(?:\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:"|”|″|SEG)?)?)?)?\s*([EWO])(?![A-Z0-9])/g;
  let mc;
  while ((mc = re.exec(txtNorm)) !== null) {
    let lat = _v44ParseCoordNum(mc[1])
      + (mc[2] ? _v44ParseCoordNum(mc[2]) / 60 : 0)
      + (mc[3] ? _v44ParseCoordNum(mc[3]) / 3600 : 0);
    if (mc[4] === 'S') lat = -lat;
    let lon = _v44ParseCoordNum(mc[5])
      + (mc[6] ? _v44ParseCoordNum(mc[6]) / 60 : 0)
      + (mc[7] ? _v44ParseCoordNum(mc[7]) / 3600 : 0);
    if (mc[8] === 'W' || mc[8] === 'O') lon = -lon;
    if (Number.isFinite(lat) && Number.isFinite(lon) && lat >= -40 && lat <= 12 && lon >= -60 && lon <= -15) {
      coords.push([Number(lon.toFixed(5)), Number(lat.toFixed(5))]);
    }
  }
  return coords;
}

function _v44IsolarCorpoAvisoParaMarcos(ptTxt) {
  let s = _v44Norm(ptTxt);
  s = s.split(/VALID[OA]\s+AT[ÉE]|VALID\s+UNTIL|PREVISOR(?:\(A\))?\s+DE\s+SERVICO|WWW\.MARINHA\.MIL\.BR|ESTE\s+AVISO\s+SUBSTITUI|THIS\s+WARNING\s+REPLACES/)[0] || s;
  const mHdr = s.match(/\b(?:AVISO(?:\s+DE\s+[A-Z\s\/]{2,38})?(?:\s*NR|\s*N[º°O.])?\s*\d{1,4}\/\d{2,4}|CANCELAMENTO)\b/);
  if (mHdr && mHdr.index > 0 && /MARINHA DO BRASIL|HIDROGRAFIA|SERVICO METEOROLOGICO|CHM/.test(s.slice(0, mHdr.index))) {
    s = s.slice(mHdr.index);
  }
  s = s
    .replace(/(?:EMITIDO\s+(?:AS|EM)|ISSUED\s+AT)[^\n]{0,65}(?:\n|$)/g, ' ')
    .replace(/(?:DIRETORIA|CENTRO|SERVICO)\s+(?:DE\s+)?(?:HIDROGRAFIA|METEOROLOGICO)[^\n]{0,90}?(?:RIO DE JANEIRO|NITEROI)(?:\s*[-\/,]\s*RJ)?/g, ' ')
    .replace(/\bPONTA DA ARMACAO\b/g, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

function _v44AreaAssinadaPoligono(poly) {
  if (!Array.isArray(poly) || poly.length < 3) return 0;
  let sum = 0;
  for (let i = 0, n = poly.length; i < n; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % n];
    sum += (x1 * y2 - x2 * y1);
  }
  return sum * 0.5;
}

function _v44OrientSeg(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function _v44SegmentosCruzamProprios(p1, p2, q1, q2) {
  const eps = 1e-10;
  const d1 = _v44OrientSeg(p1, p2, q1);
  const d2 = _v44OrientSeg(p1, p2, q2);
  const d3 = _v44OrientSeg(q1, q2, p1);
  const d4 = _v44OrientSeg(q1, q2, p2);
  return ((d1 > eps && d2 < -eps) || (d1 < -eps && d2 > eps))
    && ((d3 > eps && d4 < -eps) || (d3 < -eps && d4 > eps));
}

function _v44PoligonoAutoIntersecta(poly) {
  const n = poly.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    const a1 = poly[i], a2 = poly[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const b1 = poly[j], b2 = poly[(j + 1) % n];
      if (_v44SegmentosCruzamProprios(a1, a2, b1, b2)) return true;
    }
  }
  return false;
}

function _v44ConvexHull(pts) {
  const uniq = [];
  const seen = new Set();
  (pts || []).forEach(([x, y]) => {
    const k = `${Number(x).toFixed(6)}|${Number(y).toFixed(6)}`;
    if (!seen.has(k)) { seen.add(k); uniq.push([Number(x), Number(y)]); }
  });
  if (uniq.length <= 2) return uniq;
  uniq.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
  const lower = [];
  for (const p of uniq) {
    while (lower.length >= 2 && _v44OrientSeg(lower[lower.length - 2], lower[lower.length - 1], p) <= 1e-12) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper = [];
  for (let i = uniq.length - 1; i >= 0; i--) {
    const p = uniq[i];
    while (upper.length >= 2 && _v44OrientSeg(upper[upper.length - 2], upper[upper.length - 1], p) <= 1e-12) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

function _v44GarantirPoligonoSimplesCCW(coords) {
  const clean = [];
  for (const pt of (coords || [])) {
    if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) continue;
    const prev = clean[clean.length - 1];
    if (prev && Math.abs(prev[0] - pt[0]) < 1e-9 && Math.abs(prev[1] - pt[1]) < 1e-9) continue;
    clean.push([Number(pt[0]), Number(pt[1])]);
  }
  if (clean.length > 2) {
    const first = clean[0], last = clean[clean.length - 1];
    if (Math.abs(first[0] - last[0]) < 1e-9 && Math.abs(first[1] - last[1]) < 1e-9) clean.pop();
  }
  if (clean.length < 3) return clean;
  if (_v44PoligonoAutoIntersecta(clean) || Math.abs(_v44AreaAssinadaPoligono(clean)) < 1e-10) {
    return _v44ConvexHull(clean);
  }
  return _v44AreaAssinadaPoligono(clean) < 0 ? clean.slice().reverse() : clean;
}

function _v44PontoNoTriangulo(p, a, b, c) {
  const eps = 1e-11;
  const c1 = _v44OrientSeg(a, b, p);
  const c2 = _v44OrientSeg(b, c, p);
  const c3 = _v44OrientSeg(c, a, p);
  return c1 >= -eps && c2 >= -eps && c3 >= -eps;
}

function _v44TriangularPoligono(rawPoly) {
  const pts = _v44GarantirPoligonoSimplesCCW(rawPoly);
  if (pts.length < 3) return [];
  if (pts.length === 3) return [pts];
  const idx = pts.map((_, i) => i);
  const tris = [];
  let guard = pts.length * pts.length + 10;
  while (idx.length > 3 && guard-- > 0) {
    let clipped = false;
    const m = idx.length;
    for (let i = 0; i < m; i++) {
      const ia = idx[(i - 1 + m) % m];
      const ib = idx[i];
      const ic = idx[(i + 1) % m];
      const a = pts[ia], b = pts[ib], c = pts[ic];
      if (_v44OrientSeg(a, b, c) <= 1e-11) continue;
      let containsOther = false;
      for (let j = 0; j < m; j++) {
        const ij = idx[j];
        if (ij === ia || ij === ib || ij === ic) continue;
        if (_v44PontoNoTriangulo(pts[ij], a, b, c)) {
          containsOther = true;
          break;
        }
      }
      if (!containsOther) {
        tris.push([a, b, c]);
        idx.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) break;
  }
  if (idx.length === 3) {
    const t = [pts[idx[0]], pts[idx[1]], pts[idx[2]]];
    if (Math.abs(_v44AreaAssinadaPoligono(t)) > 1e-12) tris.push(t);
  }
  return tris;
}

function _v44CliparPoligonoConvexo(subjPoly, clipPoly) {
  let output = subjPoly.slice();
  const clipCCW = _v44AreaAssinadaPoligono(clipPoly) < 0 ? clipPoly.slice().reverse() : clipPoly;
  for (let i = 0; i < clipCCW.length; i++) {
    const A = clipCCW[i];
    const B = clipCCW[(i + 1) % clipCCW.length];
    const input = output;
    output = [];
    if (!input.length) break;
    const inside = (p) => _v44OrientSeg(A, B, p) >= -1e-11;
    const intersect = (s, e) => {
      const dx1 = e[0] - s[0], dy1 = e[1] - s[1];
      const dx2 = B[0] - A[0], dy2 = B[1] - A[1];
      const denom = dx1 * dy2 - dy1 * dx2;
      if (Math.abs(denom) < 1e-14) return e;
      const t = ((A[0] - s[0]) * dy2 - (A[1] - s[1]) * dx2) / denom;
      return [s[0] + t * dx1, s[1] + t * dy1];
    };
    let S = input[input.length - 1];
    for (const E of input) {
      if (inside(E)) {
        if (!inside(S)) output.push(intersect(S, E));
        output.push(E);
      } else if (inside(S)) {
        output.push(intersect(S, E));
      }
      S = E;
    }
  }
  return output;
}

function _v44ProjetarPlanar(coords, latRef) {
  const fx = Math.max(0.1, Math.cos(Number(latRef || 0) * Math.PI / 180));
  return (coords || []).map(([lo, la]) => [lo * fx, la]);
}

function _v44DesprojetarPlanar(coords, latRef) {
  const fx = Math.max(0.1, Math.cos(Number(latRef || 0) * Math.PI / 180));
  return (coords || []).map(([x, y]) => [Number((x / fx).toFixed(5)), Number(Number(y).toFixed(5))]);
}

function _v44IntersecaoPoligonos(polyA, polyB) {
  const trisA = _v44TriangularPoligono(polyA);
  const trisB = _v44TriangularPoligono(polyB);
  const pieces = [];
  let areaSum = 0;
  for (let i = 0; i < trisA.length; i++) {
    for (let j = 0; j < trisB.length; j++) {
      const clipped = _v44CliparPoligonoConvexo(trisA[i], trisB[j]);
      if (clipped.length >= 3) {
        const area = Math.abs(_v44AreaAssinadaPoligono(clipped));
        if (area > 1e-10) {
          pieces.push(clipped);
          areaSum += area;
        }
      }
    }
  }
  return { pieces, area: areaSum };
}

function _v44CalcularSobreposicaoMetarea5Pct(coords, pctMin = 5.0) {
  const polyGeo = _v44GarantirPoligonoSimplesCCW(coords);
  if (polyGeo.length < 3) return { areas: [], pctPorArea: {}, clippedByArea: {}, polyAvisoSimples: polyGeo };
  const latRef = polyGeo.reduce((acc, p) => acc + p[1], 0) / polyGeo.length;
  const avProj = _v44ProjetarPlanar(polyGeo, latRef);
  const areaAvProj = Math.abs(_v44AreaAssinadaPoligono(avProj));

  const areaPorArea = {};
  const clippedByArea = {};
  let areaUniaoMar = 0;
  SMM_V44_ORDEM_AREAS.forEach(ar => {
    const polyOfProj = _v44ProjetarPlanar(SMM_V44_POLIGONOS_METAREA_V[ar], latRef);
    const inter = _v44IntersecaoPoligonos(avProj, polyOfProj);
    if (inter.area > 1e-10) {
      areaPorArea[ar] = inter.area;
      areaUniaoMar += inter.area;
      const geoPieces = inter.pieces.map(pc => _v44DesprojetarPlanar(pc, latRef));
      clippedByArea[ar] = geoPieces.length === 1
        ? { type: 'polygon', coords: geoPieces[0] }
        : { type: 'multipolygon', polys: geoPieces };
    }
  });

  const denom = areaUniaoMar > 0.0005 ? areaUniaoMar : areaAvProj;
  const pctRaw = {};
  const areas = [];
  const pctPorArea = {};
  if (denom > 0) {
    SMM_V44_ORDEM_AREAS.forEach(ar => {
      if (!(ar in areaPorArea)) return;
      const pct = (areaPorArea[ar] / denom) * 100.0;
      pctRaw[ar] = pct;
      if (pct >= pctMin) {
        areas.push(ar);
        pctPorArea[ar] = Number(pct.toFixed(1));
      }
    });
  }
  if (!areas.length && Object.keys(pctRaw).length) {
    const best = Object.entries(pctRaw).sort((a, b) => b[1] - a[1])[0];
    areas.push(best[0]);
    pctPorArea[best[0]] = Number(best[1].toFixed(1));
  }
  return { areas, pctPorArea, clippedByArea, polyAvisoSimples: polyGeo };
}

function _v44CriarBboxDeGeom(geom, fallbackPoly = null) {
  let pts = [];
  if (geom?.type === 'point' && Array.isArray(geom.coords)) pts = [geom.coords];
  else if ((geom?.type === 'line' || geom?.type === 'polygon') && Array.isArray(geom.coords)) pts = geom.coords;
  else if (geom?.type === 'multipolygon' && Array.isArray(geom.polys)) pts = geom.polys.flat();
  if (!pts.length && Array.isArray(fallbackPoly)) pts = fallbackPoly;
  if (!pts.length) pts = [[-45, -24]];
  const lons = pts.map(c => c[0]), lats = pts.map(c => c[1]);
  const latMin = Math.min(...lats), latMax = Math.max(...lats);
  const lonMin = Math.min(...lons), lonMax = Math.max(...lons);
  return {
    latMin: latMin - 1.0, latMax: latMax + 1.0,
    lonMin: lonMin - 1.0, lonMax: lonMax + 1.0,
    latCentro: (latMin + latMax) / 2,
    lonCentro: (lonMin + lonMax) / 2,
    pontos: pts.slice(0, 16).map(c => [c[1], c[0]])
  };
}

function _v55ObterCriteriosFeid(feidKey) {
  if (typeof obterCriteriosFeidAtivosSMM === 'function') {
    try { return obterCriteriosFeidAtivosSMM(feidKey) || {}; } catch (_) {}
  }
  if (typeof globalThis !== 'undefined' && typeof globalThis.obterCriteriosFeidAtivosSMM === 'function') {
    try { return globalThis.obterCriteriosFeidAtivosSMM(feidKey) || {}; } catch (_) {}
  }
  return {};
}

function _v44IdentificarAreas5Pct(ptTxt, origName, tipoAviso, pctMin = null) {
  const cAvPct = _v55ObterCriteriosFeid('IAAMT');
  const minPctEfetivo = (pctMin != null && Number.isFinite(Number(pctMin)))
    ? Number(pctMin)
    : (Number.isFinite(Number(cAvPct.sobreposicaoMinPct)) ? Number(cAvPct.sobreposicaoMinPct) : 5.0);
  const textoUtil = _v44IsolarCorpoAvisoParaMarcos(ptTxt);
  const nomeUp = _v44Norm(origName);
  const ehRessaca = tipoAviso.includes('RESSACA');
  const ehOceanicoExp = /AREA\s+OCEANICA|OCEANIC\s+AREA/.test(textoUtil) || nomeUp.includes('OCEANICA');
  const ehCosteiroExp = ehRessaca || /AREA\s+COSTEIRA|FAIXA\s+LITORANEA|LITORAL|COASTAL\s+AREA/.test(textoUtil) || nomeUp.includes('COSTEIRA');

  const coords = _v44ExtrairCoordenadasPoligono(textoUtil);
  let areas = [];
  const pctPorArea = {};
  let clippedByArea = {};
  let origemArea = 'TEXTO';
  let geomAviso = null;
  let geomCosta = null;
  let marcosTrecho = [];

  // CASO 1: Polígono de coordenadas (>= 3 pontos) com projeção planar cos(lat), clipping poligonal e UNIAO_MAR_METAREA_V (regra >= 5%)
  if (coords.length >= 3) {
    const resClip = _v44CalcularSobreposicaoMetarea5Pct(coords, minPctEfetivo);
    areas = resClip.areas;
    Object.assign(pctPorArea, resClip.pctPorArea);
    clippedByArea = resClip.clippedByArea || {};
    geomAviso = { type: 'polygon', coords: resClip.polyAvisoSimples.length >= 3 ? resClip.polyAvisoSimples : coords };
    origemArea = 'COORDENADAS (POLÍGONO >= 5%)';
  }

  // CASO 2: Marcos costeiros (com isolamento de corpo contra cabeçalho/rodapé e RIO GRANDE DO SUL/NORTE)
  if (!areas.length) {
    const idxs = [];
    for (let i = 0; i < SMM_V44_MARCOS_COSTEIROS.length; i++) {
      const nome = SMM_V44_MARCOS_COSTEIROS[i][0];
      const reNome = nome === 'RIO GRANDE'
        ? /\bRIO GRANDE\b(?!\s+DO\s+(?:SUL|NORTE))/
        : (SMM_V44_MARCOS_AMBIGUOS.has(nome)
          ? new RegExp(`(?:ENTRE|ATE|DE|E|CABO\\s+DE?|LITORAL|COSTA)\\s+(?:A\\s+|O\\s+)?\\b${_v44EscapeRe(nome)}\\b|\\b${_v44EscapeRe(nome)}\\b\\s*(?:/|\\()[A-Z]{2}\\)?`)
          : new RegExp(`\\b${_v44EscapeRe(nome)}\\b`));
      if (reNome.test(textoUtil)) idxs.push(i);
    }

    if (coords.length === 2) {
      geomCosta = { type: 'line', coords };
      geomAviso = geomCosta;
      origemArea = 'SEGMENTO COSTEIRO';
      const set = new Set();
      const segPtsPorArea = {};
      for (let t = 0; t <= 20; t++) {
        const lo = coords[0][0] + (coords[1][0] - coords[0][0]) * t / 20;
        const la = coords[0][1] + (coords[1][1] - coords[0][1]) * t / 20;
        enquadrarAreaMetareaV44(la, lo, { incluirSubareasSO: false, permitirOceanicaPorBorda: !ehCosteiroExp }).forEach(a => {
          if (ehRessaca && SMM_V44_AREAS_OCEANICAS.has(a)) return;
          set.add(a);
          if (!segPtsPorArea[a]) segPtsPorArea[a] = [];
          segPtsPorArea[a].push([Number(lo.toFixed(5)), Number(la.toFixed(5))]);
        });
      }
      areas = SMM_V44_ORDEM_AREAS.filter(a => set.has(a));
      areas.forEach(a => {
        const ptsA = segPtsPorArea[a] || [];
        if (ptsA.length >= 2) clippedByArea[a] = { type: 'line', coords: ptsA };
        else if (ptsA.length === 1) clippedByArea[a] = { type: 'point', coords: ptsA[0] };
      });
    } else if (idxs.length) {
      const loI = Math.min(...idxs), hiI = Math.max(...idxs);
      marcosTrecho = SMM_V44_MARCOS_COSTEIROS.slice(loI, hiI + 1);
      const ptsCosta = marcosTrecho.map(m => [m[2], m[1]]);
      geomCosta = ptsCosta.length >= 2 ? { type: 'line', coords: ptsCosta } : { type: 'point', coords: ptsCosta[0] };
      geomAviso = geomCosta;
      const set = new Set(marcosTrecho.map(m => m[3]));
      areas = SMM_V44_ORDEM_AREAS.filter(a => set.has(a) && !(ehRessaca && SMM_V44_AREAS_OCEANICAS.has(a)));
      origemArea = `CIDADES (${marcosTrecho[0][0]}${loI === hiI ? '' : ` A ${marcosTrecho[marcosTrecho.length - 1][0]}`})`;
    }
  }

  // CASO 3: Menção explícita à área no texto ou nome
  if (!areas.length) {
    const exp = SMM_V44_ORDEM_AREAS.filter(a => new RegExp(`\\bAREA\\s+${_v44Norm(a)}\\b`).test(textoUtil));
    if (exp.length) areas = exp;
    else {
      const soltas = SMM_V44_ORDEM_AREAS.filter(a => new RegExp(`\\b${_v44Norm(a)}\\b`).test(textoUtil + ' ' + nomeUp));
      if (soltas.length) areas = soltas;
      else if (/AREA\s+OCEANICA|OCEANICA/.test(textoUtil + ' ' + nomeUp)) {
        areas = /NORTE/.test(textoUtil + ' ' + nomeUp) ? ['NORTE OCEÂNICA'] : ['SUL OCEÂNICA'];
      }
    }
  }
  if (!areas.length) areas = ['CHARLIE'];

  const ehCosteiro = ehCosteiroExp || (!ehOceanicoExp && areas.some(a => !SMM_V44_AREAS_OCEANICAS.has(a)));
  areas.forEach(a => { if (!(a in pctPorArea)) pctPorArea[a] = 100.0; });

  if (!geomAviso) geomAviso = { type: 'polygon', coords: SMM_V44_POLIGONOS_METAREA_V[areas[0]] || SMM_V44_POLIGONOS_METAREA_V.CHARLIE };
  const bbox = _v44CriarBboxDeGeom(geomAviso);

  return { areas, pctPorArea, clippedByArea, origemArea, bbox, geomAviso, geomCosta, ehCosteiro, marcosTrecho };
}

function extrairParametrosPrevistosColabV44(ptTxt, tipoAviso) {
  const flat = _v44Norm(ptTxt).replace(/\s+/g, ' ').trim();
  const info = {
    bftMin: null, bftMax: null, temRajada: false,
    ondaMin: null, ondaMax: null,
    visMax: null, visFaixaPrev: null,
    direcaoPrev: '', resumoPrevisto: '—'
  };

  const mDirV = flat.match(/(?:VENTO|WIND)\s+([NSEW]{1,2}(?:\/[NSEW]{1,2})?)\b/);
  const mDirO = flat.match(/(?:ONDAS|WAVES)\s+(?:DE\s+)?([NSEW]{1,2}(?:\/[NSEW]{1,2})?)\b/);
  if (mDirV) info.direcaoPrev = mDirV[1];
  else if (mDirO) info.direcaoPrev = mDirO[1];

  const mBft = flat.match(/(?:FORCA|FORCE)\s+(\d{1,2})(?:\s*[\/A\-]\s*(\d{1,2}))?(?:\s+(?:COM\s+RAJADAS|WITH\s+GUSTS)\s+(?:FORCA\s+)?(\d{1,2}))?/);
  if (mBft) {
    const vals = [mBft[1], mBft[2], mBft[3]].filter(Boolean).map(n => parseInt(n, 10));
    info.bftMin = Math.min(...vals);
    info.bftMax = Math.max(...vals);
    info.temRajada = Boolean(mBft[3]) || /RAJADA|GUST/.test(flat);
    const ktMin = (SMM_V44_TABELA_BEAUFORT_KT[info.bftMin] || [28, 33])[0];
    const ktMax = (SMM_V44_TABELA_BEAUFORT_KT[info.bftMax] || [34, 40])[1];
    info.resumoPrevisto = `Bft ${info.bftMin}/${info.bftMax} (${ktMin}-${ktMax} kt)${info.direcaoPrev ? ` [${info.direcaoPrev}]` : ''}`;
  } else if (/VENTO|TEMPESTADE|DEPRESSAO|CICLONE/.test(tipoAviso)) {
    const mKt = flat.match(/(?:VENTO|WIND)[^.]{0,50}?(\d{2})\s*(?:\/|A|ATE|-)\s*(\d{2})\s*(?:NOS|KT|KNOTS)\b/);
    if (mKt) {
      const b1 = nosParaBeaufortV44(Number(mKt[1])), b2 = nosParaBeaufortV44(Number(mKt[2]));
      info.bftMin = Math.min(b1, b2); info.bftMax = Math.max(b1, b2);
      info.temRajada = /RAJADA|GUST/.test(flat);
    } else if (tipoAviso.includes('MUITO DURO')) { info.bftMin = 8; info.bftMax = 10; }
    else if (tipoAviso.includes('MUITO FORTE/DURO')) { info.bftMin = 8; info.bftMax = 9; }
    else if (tipoAviso.includes('FORTE/DURO')) { info.bftMin = 7; info.bftMax = 9; }
    else if (tipoAviso.includes('FORTE/MUITO FORTE')) { info.bftMin = 7; info.bftMax = 8; }
    else if (tipoAviso.includes('MUITO FORTE')) { info.bftMin = 8; info.bftMax = 8; }
    else if (tipoAviso.includes('DURO')) { info.bftMin = 9; info.bftMax = 9; }
    else { info.bftMin = 7; info.bftMax = 8; }
    const ktMin = (SMM_V44_TABELA_BEAUFORT_KT[info.bftMin] || [28, 33])[0];
    const ktMax = (SMM_V44_TABELA_BEAUFORT_KT[info.bftMax] || [34, 40])[1];
    info.resumoPrevisto = `Bft ${info.bftMin}/${info.bftMax} (${ktMin}-${ktMax} kt)${info.direcaoPrev ? ` [${info.direcaoPrev}]` : ''}`;
  }

  let mOnda = flat.match(/(?:ONDAS|WAVES)[^.]{0,60}?(\d+[.,]\d+|\d+)\s*(?:\/|A|ATE|-|E|TO)\s*(\d+[.,]\d+|\d+)\s*(?:M|METROS|METERS)\b/);
  if (!mOnda) mOnda = flat.match(/(\d+[.,]\d+)\s*(?:\/|A|ATE|-|E)\s*(\d+[.,]\d+)\s*(?:M|METROS|METERS)\b/);
  let mOndaUn = null;
  if (!mOnda && (/MAR|RESSACA/.test(tipoAviso))) {
    mOndaUn = flat.match(/(?:ONDAS|WAVES|ALTURA)[^.]{0,50}?(?:DE|ATE|ACIMA\s+DE|EM\s+TORNO\s+DE|COM)?\s*(\d+[.,]\d+|\d+)\s*(?:M|METROS|METERS)\b/);
  }
  if (mOnda) {
    const o1 = parseFloat(mOnda[1].replace(',', '.')), o2 = parseFloat(mOnda[2].replace(',', '.'));
    info.ondaMin = Math.min(o1, o2); info.ondaMax = Math.max(o1, o2);
    info.resumoPrevisto = `Hs ${info.ondaMin.toFixed(1)} a ${info.ondaMax.toFixed(1)} m${info.direcaoPrev ? ` [${info.direcaoPrev}]` : ''}`;
  } else if (mOndaUn) {
    const ov = parseFloat(mOndaUn[1].replace(',', '.'));
    if (ov >= 0.5 && ov <= 20) {
      info.ondaMin = ov; info.ondaMax = ov;
      info.resumoPrevisto = `Hs ${ov.toFixed(1)} m${info.direcaoPrev ? ` [${info.direcaoPrev}]` : ''}`;
    }
  } else if (/MAR|RESSACA/.test(tipoAviso)) {
    if (tipoAviso.includes('ALTO')) { info.ondaMin = 4.0; info.ondaMax = 7.0; }
    else if (tipoAviso.includes('GROSSO/MUITO GROSSO')) { info.ondaMin = 3.0; info.ondaMax = 6.0; }
    else if (tipoAviso.includes('MUITO GROSSO')) { info.ondaMin = 4.0; info.ondaMax = 6.0; }
    else if (tipoAviso.includes('GROSSO')) { info.ondaMin = 3.0; info.ondaMax = 4.0; }
    else if (tipoAviso.includes('RESSACA')) { info.ondaMin = 2.5; info.ondaMax = 3.5; }
    if (info.ondaMin != null) info.resumoPrevisto = `Hs ${info.ondaMin.toFixed(1)} a ${info.ondaMax.toFixed(1)} m`;
  }

  if (tipoAviso.includes('VISIBILIDADE')) {
    // Remove "XX MN DA COSTA" antes de procurar alcance de visibilidade!
    const visLimpo = flat.replace(/\d+(?:[.,]\d+)?\s*(?:MN|NM|MILHAS?\s*NAUTICAS?|KM)\s+(?:DA\s+COSTA|DO\s+LITORAL|FROM\s+(?:THE\s+)?COAST)/g, ' ');
    const mMn = visLimpo.match(/(\d+[.,]\d+|\d+)\s*(?:MN|MILHAS?|NM)\b/);
    const mMt = visLimpo.match(/(\d{3,4})\s*(?:M|METROS)\b/);
    if (mMn) info.visMax = Math.max(500, Math.round(parseFloat(mMn[1].replace(',', '.')) * 1852));
    else if (mMt) info.visMax = Math.max(500, parseFloat(mMt[1]));
    else if (/\bNEVOEIROS?\b|\bFOG\b/.test(visLimpo)) info.visMax = 1000;
    else info.visMax = 4000;
    info.visFaixaPrev = visibilidadeParaFaixaV44(Math.max(0, info.visMax - 1));
    info.resumoPrevisto = `${SMM_V44_VIS_FAIXAS[info.visFaixaPrev]} (<= ${Math.round(info.visMax)} m)`;
  }

  return info;
}

const SMM_V44_MESES_EXTENSO = {
  JANEIRO: 0, FEVEREIRO: 1, MARCO: 2, ABRIL: 3, MAIO: 4, JUNHO: 5,
  JULHO: 6, AGOSTO: 7, SETEMBRO: 8, OUTUBRO: 9, NOVEMBRO: 10, DEZEMBRO: 11
};

function _v44ParseCurtoDataNaval(ddS, hhS, mmS, base) {
  const dRaw = parseInt(ddS, 10), h = parseInt(hhS, 10), mi = parseInt(mmS, 10);
  const b = (base instanceof Date && !isNaN(base.getTime())) ? base : new Date();
  let y = b.getUTCFullYear(), m = b.getUTCMonth();
  const baseDay = b.getUTCDate();
  if (dRaw < baseDay - 15) {
    m++;
    if (m > 11) { m = 0; y++; }
  } else if (dRaw > baseDay + 15) {
    m--;
    if (m < 0) { m = 11; y--; }
  }
  const maxD = _v44UltimoDiaMes(y, m + 1);
  const d = Math.min(dRaw, maxD);
  return new Date(Date.UTC(y, m, d, h, mi));
}

function _v44ParseTokenDataAviso(frag, baseRef, anoFallback) {
  const s = _v44Norm(frag).replace(/\s+/g, ' ').trim();
  if (!s) return null;
  // Formato de emissão antigo/atual: "1300Z - SEG - 03/JAN/2022", "1700 - TER- 17/MAI/2022", "0000 Z - TER - 17/MAI/2022", "1240Z - SEX - 24/MAR/2023AREA"
  const mEmFmt = s.match(/\b(\d{2})(\d{2})\s*(?:Z|UTC|HMG)?\s*[-–—,\s]+(?:[A-Z]{3}\s*[-–—,\s]+)?(\d{1,2})\s*[\/\-]?\s*(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)\s*[\/\-]?\s*(\d{2,4})(?!\d)/);
  if (mEmFmt && (mEmFmt[4] in SMM_V44_MESES_SIG)) {
    const mo0 = SMM_V44_MESES_SIG[mEmFmt[4]] - 1;
    let y = parseInt(mEmFmt[5], 10);
    if (y < 100) y += 2000;
    const d = Math.min(parseInt(mEmFmt[3], 10), _v44UltimoDiaMes(y, mo0 + 1));
    return {
      date: new Date(Date.UTC(y, mo0, d, parseInt(mEmFmt[1], 10), parseInt(mEmFmt[2], 10))),
      hasExplicitMonth: true,
      hasExplicitYear: true
    };
  }
  const mDmyTxt = s.match(/\b(\d{1,2})\s*[\/\-]?\s*(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)\s*[\/\-]?\s*(\d{2,4})(?!\d)/);
  if (mDmyTxt && (mDmyTxt[2] in SMM_V44_MESES_SIG)) {
    const mo0 = SMM_V44_MESES_SIG[mDmyTxt[2]] - 1;
    let y = parseInt(mDmyTxt[3], 10);
    if (y < 100) y += 2000;
    const d = Math.min(parseInt(mDmyTxt[1], 10), _v44UltimoDiaMes(y, mo0 + 1));
    const mHr = s.match(/\b(\d{2})(\d{2})\s*(?:Z|UTC|HMG)\b/);
    return {
      date: new Date(Date.UTC(y, mo0, d, mHr ? parseInt(mHr[1], 10) : 0, mHr ? parseInt(mHr[2], 10) : 0)),
      hasExplicitMonth: true,
      hasExplicitYear: true
    };
  }
  const mFull = s.match(/\b(\d{2})(\d{2})(\d{2})\s*(?:Z|UTC)\s*[\/\-\s]?\s*(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)(?:\s*[\/\-\s]?\s*(\d{2,4}))?\b/);
  if (mFull && (mFull[4] in SMM_V44_MESES_SIG)) {
    const mo0 = SMM_V44_MESES_SIG[mFull[4]] - 1;
    let y = mFull[5] ? parseInt(mFull[5], 10) : anoFallback;
    if (y < 100) y += 2000;
    const d = Math.min(parseInt(mFull[1], 10), _v44UltimoDiaMes(y, mo0 + 1));
    return {
      date: new Date(Date.UTC(y, mo0, d, parseInt(mFull[2], 10), parseInt(mFull[3], 10))),
      hasExplicitMonth: true,
      hasExplicitYear: Boolean(mFull[5])
    };
  }
  const mCurto = s.match(/\b(\d{2})(\d{2})(\d{2})\s*(?:Z|UTC)\b/);
  if (mCurto) {
    return {
      date: _v44ParseCurtoDataNaval(mCurto[1], mCurto[2], mCurto[3], baseRef),
      hasExplicitMonth: false,
      hasExplicitYear: false
    };
  }
  const mCurto5 = s.match(/\b([0-3]\d)([0-2]\d)([0-5])\s*(?:Z|UTC)\b/);
  if (mCurto5) {
    return {
      date: _v44ParseCurtoDataNaval(mCurto5[1], mCurto5[2], mCurto5[3] + '0', baseRef),
      hasExplicitMonth: false,
      hasExplicitYear: false
    };
  }
  const mBr = s.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?:\s*(?:AS|A)?\s*(\d{1,2})(?:H|:)(\d{2})?\s*(?:Z|UTC)?)?\b/);
  if (mBr) {
    const mo0 = parseInt(mBr[2], 10) - 1;
    let y = mBr[3] ? parseInt(mBr[3], 10) : anoFallback;
    if (y < 100) y += 2000;
    if (mo0 >= 0 && mo0 <= 11) {
      const h = mBr[4] != null ? parseInt(mBr[4], 10) : 0;
      const mi = mBr[5] != null ? parseInt(mBr[5], 10) : 0;
      const d = Math.min(parseInt(mBr[1], 10), _v44UltimoDiaMes(y, mo0 + 1));
      return {
        date: new Date(Date.UTC(y, mo0, d, h, mi)),
        hasExplicitMonth: true,
        hasExplicitYear: Boolean(mBr[3])
      };
    }
  }
  const mExt = s.match(/\b(\d{1,2})\s+DE\s+(JANEIRO|FEVEREIRO|MARCO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO)(?:\s+DE\s+(\d{4}))?(?:\s*(?:AS|A)?\s*(\d{1,2})\s*(?:H|:)\s*(\d{2})?\s*(?:Z|UTC)?)?\b/);
  if (mExt && (mExt[2] in SMM_V44_MESES_EXTENSO)) {
    const mo0 = SMM_V44_MESES_EXTENSO[mExt[2]];
    const y = mExt[3] ? parseInt(mExt[3], 10) : anoFallback;
    const h = mExt[4] != null ? parseInt(mExt[4], 10) : 0;
    const mi = mExt[5] != null ? parseInt(mExt[5], 10) : 0;
    const d = Math.min(parseInt(mExt[1], 10), _v44UltimoDiaMes(y, mo0 + 1));
    return {
      date: new Date(Date.UTC(y, mo0, d, h, mi)),
      hasExplicitMonth: true,
      hasExplicitYear: Boolean(mExt[3])
    };
  }
  // 6 dígitos DDHHMM sem Z/UTC (ex: TXT antigos de 2022)
  const m6NoZ = s.match(/\b([0-3]\d)([0-2]\d)([0-5]\d)\b/);
  if (m6NoZ) {
    const dd = parseInt(m6NoZ[1], 10), hh = parseInt(m6NoZ[2], 10), mi = parseInt(m6NoZ[3], 10);
    if (dd >= 1 && dd <= 31 && hh <= 23 && mi <= 59) {
      return {
        date: _v44ParseCurtoDataNaval(m6NoZ[1], m6NoZ[2], m6NoZ[3], baseRef),
        hasExplicitMonth: false,
        hasExplicitYear: false
      };
    }
  }
  return null;
}

function _v44ExtrairMarinhaInforma(fullNorm, anoFallback) {
  const flat = _v44Norm(fullNorm).replace(/\s+/g, ' ');
  if (!/MARINHAINFORMA|MARINHA\s+INFORMA/.test(flat) && !/\bENTRE\s+(?:A\s+(?:MADRUGADA|MANHA|TARDE|NOITE)\s+DO\s+DIA|OS\s+DIAS)\b/.test(flat)) {
    return null;
  }
  const periodoHora = (tok, hh, mm) => {
    if (hh != null) return [parseInt(hh, 10), parseInt(mm || '0', 10)];
    const t = _v44Norm(tok);
    if (t.includes('MADRUGADA')) return [3, 0];
    if (t.includes('MANHA')) return [9, 0];
    if (t.includes('TARDE')) return [15, 0];
    if (t.includes('NOITE')) return [21, 0];
    return [12, 0];
  };
  const mInt = flat.match(/(?:ENTRE|DE)\s+(?:(?:A|O)\s+)?(MADRUGADA|MANHA|TARDE|NOITE)?\s*(?:D[OA]S?\s+DIAS?|OS\s+DIAS?)?\s*(\d{1,2})(?:\s*(?:AS|A)\s*(\d{1,2})\s*(?:H|:)\s*(\d{2})?)?(?:\s+DE\s+(JANEIRO|FEVEREIRO|MARCO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO)(?:\s+DE\s+(\d{4}))?)?\s+(?:E|A|ATE)\s+(?:(?:A|O)\s+)?(MADRUGADA|MANHA|TARDE|NOITE)?\s*(?:D[OA]S?\s+DIA)?\s*(\d{1,2})(?:\s*(?:AS|A)\s*(\d{1,2})\s*(?:H|:)\s*(\d{2})?)?\s+DE\s+(JANEIRO|FEVEREIRO|MARCO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO)(?:\s+DE\s+(\d{4}))?/);
  if (!mInt) return null;
  const d1 = parseInt(mInt[2], 10);
  const mo2 = SMM_V44_MESES_EXTENSO[mInt[11]];
  const mo1 = mInt[5] ? SMM_V44_MESES_EXTENSO[mInt[5]] : mo2;
  if (mo1 == null || mo2 == null) return null;
  let y1 = mInt[6] ? parseInt(mInt[6], 10) : (mInt[12] ? parseInt(mInt[12], 10) : anoFallback);
  let y2 = mInt[12] ? parseInt(mInt[12], 10) : y1;
  if (!mInt[6] && mInt[12] && mo1 === 11 && mo2 === 0) y1 = y2 - 1;
  if (!mInt[12] && mo1 === 11 && mo2 === 0) y2 = y1 + 1;
  const [h1, mi1] = periodoHora(mInt[1], mInt[3], mInt[4]);
  const [h2, mi2] = periodoHora(mInt[7], mInt[9], mInt[10]);
  const dtIni = new Date(Date.UTC(y1, mo1, Math.min(d1, _v44UltimoDiaMes(y1, mo1 + 1)), h1, mi1));
  const dtFim = new Date(Date.UTC(y2, mo2, Math.min(parseInt(mInt[8], 10), _v44UltimoDiaMes(y2, mo2 + 1)), h2, mi2));
  return {
    dtIni,
    dtFim,
    iniInfo: { date: dtIni, hasExplicitMonth: true, hasExplicitYear: Boolean(mInt[6] || mInt[12]) },
    fimInfo: { date: dtFim, hasExplicitMonth: true, hasExplicitYear: Boolean(mInt[12]) || (mo1 === 11 && mo2 === 0) }
  };
}

function _v44ExtrairVigenciaAviso(ptTxt, refIso, fullNorm = '') {
  const refS = String(refIso || '').slice(0, 10) || _v44FmtIsoDateUTC(new Date());
  const anoRef = parseInt(refS.slice(0, 4), 10) || 2026;
  const mesRef0 = (parseInt(refS.slice(5, 7), 10) || 1) - 1;
  const diaRef = parseInt(refS.slice(8, 10), 10) || 1;
  const basePadrao = new Date(Date.UTC(anoRef, mesRef0, diaRef, 12, 0));

  const flat = _v44Norm(ptTxt).replace(/\s+/g, ' ');
  const fullFlat = _v44Norm(fullNorm || ptTxt).replace(/\s+/g, ' ');

  // 1) Emissão explícita (usada como âncora mensal e fallback de início quando aviso entra em vigor na emissão)
  let dtEmissao = null;
  const mEm = flat.match(/(?:EMITIDO\s+(?:AS|EM)|ISSUED\s+AT)\s+([^.\n]{4,58}?)(?=[.\n]|\s*(?:AREA|COASTAL|OCEANIC|A\s+PARTIR|INICIO|VALID[OA]|RESSACA|BAIXA|POSSIVEL|TEMPESTADE|CICLONE|DEPRESSAO|AVISO|METAREA)|$)/)
    || fullFlat.match(/(?:EMITIDO\s+(?:AS|EM)|ISSUED\s+AT)\s+([^.\n]{4,58}?)(?=[.\n]|\s*(?:AREA|COASTAL|OCEANIC|A\s+PARTIR|INICIO|VALID[OA]|RESSACA|BAIXA|POSSIVEL|TEMPESTADE|CICLONE|DEPRESSAO|AVISO|METAREA)|$)/);
  if (mEm) {
    const emTok = _v44ParseTokenDataAviso(mEm[1], basePadrao, anoRef);
    if (emTok?.date) dtEmissao = emTok.date;
  }
  if (!dtEmissao) {
    const mRodUtc = fullFlat.match(/\b(\d{2})(\d{2})(\d{2})\s*UTC\s*(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)\s*(\d{4})?\b/);
    if (mRodUtc && (mRodUtc[4] in SMM_V44_MESES_SIG)) {
      const mo0 = SMM_V44_MESES_SIG[mRodUtc[4]] - 1;
      const yEm = mRodUtc[5] ? parseInt(mRodUtc[5], 10) : anoRef;
      dtEmissao = new Date(Date.UTC(yEm, mo0, parseInt(mRodUtc[1], 10), parseInt(mRodUtc[2], 10), parseInt(mRodUtc[3], 10)));
    }
  }
  const baseEm = dtEmissao || basePadrao;
  const anoBase = baseEm.getUTCFullYear();

  // 2) Início real explícito (A PARTIR [DE/DAS], INICIO EM, VALIDO DE)
  let iniInfo = null;
  const mIni = flat.match(/(?:A\s+PARTIR(?:\s+D[EA]S?)?|INICIO\s+EM|STARTING\s+AT)\s+([^.,;\n]{5,44}?)(?=[.,;\n]|\s+(?:VALID[OA]|ATE\b|VALID\s+UNTIL|EMITIDO|VENTO|ONDAS|WIND|WAVES|VISIBILIDADE|COM\s+PRESSAO)|$)/)
    || flat.match(/VALID[OA]\s+DE\s+([^.,;\n]{5,36}?)(?=\s+(?:A|ATE)\s+)/);
  if (mIni) {
    iniInfo = _v44ParseTokenDataAviso(mIni[1], baseEm, anoBase);
  }

  // 3) Término real explícito (VALIDO ATE[colado ou espaco], VALID UNTIL, A ... após VALIDO DE)
  let fimInfo = null;
  const baseFim = iniInfo?.date || baseEm;
  const mFim = flat.match(/(?:VALID[OA]\s+AT[ÉE]\s*|VALID\s+UNTIL\s+)([^.,;\n]{5,44}?)(?=[.,;\n]|\s+(?:EMITIDO|METAREA|PREVISOR|ESTE\s+AVISO|THIS\s+WARNING)|$)/)
    || flat.match(/VALID[OA]\s+DE\s+[^.\n]{5,36}?\s+(?:A|ATE)\s+([^.,;\n]{5,44}?)(?=[.,;\n]|\s+(?:EMITIDO|METAREA|PREVISOR)|$)/);
  if (mFim) {
    fimInfo = _v44ParseTokenDataAviso(mFim[1], baseFim, baseFim.getUTCFullYear());
  }

  // 4) Formato #MarinhaInforma (datas por extenso)
  if (!iniInfo || !fimInfo) {
    const mi = _v44ExtrairMarinhaInforma(fullFlat, anoBase);
    if (mi) {
      if (!iniInfo) iniInfo = mi.iniInfo;
      if (!fimInfo) fimInfo = mi.fimInfo;
    }
  }

  // 5) Fallback posicional fora do trecho de Emissão
  if (!iniInfo || !fimInfo) {
    const semEmissao = flat.replace(/(?:EMITIDO\s+(?:AS|EM)|ISSUED\s+AT)\s+[^.\n]{4,56}/g, ' ');
    const reFull = /\b(\d{2})(\d{2})(\d{2})\s*(?:Z|UTC)\s*[\/\-\s]?\s*(JAN|FEV|FEB|MAR|ABR|APR|MAI|MAY|JUN|JUL|AGO|AUG|SET|SEP|OUT|OCT|NOV|DEZ|DEC)(?:\s*[\/\-\s]?\s*(\d{2,4}))?\b/g;
    const extra = [];
    let mf;
    while ((mf = reFull.exec(semEmissao)) !== null) {
      const mo0 = SMM_V44_MESES_SIG[mf[4]] - 1;
      let y = mf[5] ? parseInt(mf[5], 10) : anoBase;
      if (y < 100) y += 2000;
      extra.push({
        date: new Date(Date.UTC(y, mo0, parseInt(mf[1], 10), parseInt(mf[2], 10), parseInt(mf[3], 10))),
        hasExplicitMonth: true,
        hasExplicitYear: Boolean(mf[5])
      });
    }
    if (!iniInfo && extra[0]) iniInfo = extra[0];
    if (!fimInfo && extra[1]) fimInfo = extra[1];
    else if (!fimInfo && extra[0] && iniInfo && extra[0].date > iniInfo.date) fimInfo = extra[0];
  }

  let dtIni = iniInfo?.date || dtEmissao || new Date(Date.UTC(anoRef, mesRef0, diaRef, 0, 0));
  let dtFim = fimInfo?.date || null;

  // Virada de ano DEZ -> JAN sem reduzir validade para 24h fixas
  if (dtFim && dtFim <= dtIni) {
    const mIni0 = dtIni.getUTCMonth();
    const mFim0 = dtFim.getUTCMonth();
    if (!fimInfo?.hasExplicitYear && mIni0 === 11 && mFim0 <= 1) {
      const nextY = dtIni.getUTCFullYear() + 1;
      const dClamp = Math.min(dtFim.getUTCDate(), _v44UltimoDiaMes(nextY, mFim0 + 1));
      dtFim = new Date(Date.UTC(nextY, mFim0, dClamp, dtFim.getUTCHours(), dtFim.getUTCMinutes()));
    } else if (iniInfo && !iniInfo.hasExplicitYear && mIni0 === 0 && dtFim.getUTCMonth() === 0 && dtIni > dtFim) {
      const prevY = dtIni.getUTCFullYear() - 1;
      const dClamp = Math.min(dtIni.getUTCDate(), _v44UltimoDiaMes(prevY, mIni0 + 1));
      dtIni = new Date(Date.UTC(prevY, mIni0, dClamp, dtIni.getUTCHours(), dtIni.getUTCMinutes()));
    }
  }
  if (!dtFim || dtFim <= dtIni) {
    dtFim = new Date(dtIni.getTime() + 24 * 3600000);
  }
  return { dtEmissao, dtIni, dtFim };
}

function parsearAvisoColabV44(fileObj, detalheMap = null) {
  const raw = String(fileObj?.text || '');
  const fullNorm = _v44Norm(raw);
  const ptTxt = (typeof extrairBlocoPortuguesAvisoSMM === 'function')
    ? extrairBlocoPortuguesAvisoSMM(fullNorm)
    : (() => {
      const idxEng = fullNorm.search(/\b(?:METAREA\s+V\s+WARNING|WARNING\s+NR|NEAR\s+GALE|GALE\s+WARNING|SEVERE\s+WEATHER|SEA\s+WARNING|ROUGH(?:\s*\/\s*VERY\s+ROUGH)?\s+SEA|HIGH\s+SEAS|STORM\s+WARNING|FOG\s+WARNING|SWELL\s+WARNING|CANCELLATION\s+OF\s+WARNING)\b/);
      const idxPt = fullNorm.search(/\b(?:METAREA\s+V\s+AVISO|AVISO\s+(?:NR|N[º°O.]|NUMERO)\s*[:.\-]?\s*\d|AVISO\s+DE\s+(?:VENTO|MAR|RESSACA|TEMPESTADE|NEVOEIRO|BAIXA\s+VISIBILIDADE|CICLONE|DEPRESSAO)|AVISO\s+ESPECIAL\b|CANCELAMENTO\s+(?:DE\s+)?AVISO|EMITIDO\s+(?:AS|EM)\b)/);
      if (idxEng >= 0 && idxPt >= 0) {
        if (idxPt < idxEng) return fullNorm.slice(0, idxEng);
        const before = fullNorm.slice(Math.max(0, idxPt - 40), idxPt);
        const mMet = before.match(/METAREA\s+V\s*$/);
        const out = fullNorm.slice(mMet ? (idxPt - mMet[0].length) : idxPt);
        if (out.trim().length >= 90) return out;
      }
      return fullNorm;
    })();
  const origName = fileObj?.originalName || fileObj?.fileName || '';

  const meta = (typeof extrairMetadadosAvisoCompletos === 'function')
    ? extrairMetadadosAvisoCompletos(raw, origName, fileObj?.refDate || '')
    : { numAviso: fileObj?.numAviso || '', tipoLabel: fileObj?.tipoAviso || 'VENTO FORTE', isTemplate: false };

  if (fileObj?.isTemplate || meta.isTemplate) return null;
  if (typeof ehTextoCorrompidoOuSemExtracao === 'function' && ehTextoCorrompidoOuSemExtracao(raw) && !meta.numAviso && !fileObj?.numAviso) {
    return null;
  }

  const tipo = _v44PadronizarTipoAviso(ptTxt, origName);
  if (tipo === 'CANCELAMENTO') return null;

  const numAviso = meta.numAviso || fileObj?.numAviso || String(fileObj?.fileName || 'S/N').replace(/\.[^.]+$/, '');
  const refIso = String(fileObj?.refDate || '').slice(0, 10) || _v44FmtIsoDateUTC(new Date());

  const { dtEmissao, dtIni, dtFim } = _v44ExtrairVigenciaAviso(ptTxt, refIso, fullNorm);

  const areaInfo = _v44IdentificarAreas5Pct(ptTxt, origName, tipo, 5.0);
  const parametros = extrairParametrosPrevistosColabV44(ptTxt, tipo);

  const dtIniDia = _v44FmtIsoDateUTC(dtIni);
  const detPrevRaw = detalheMap?.[refIso]?.previsor1 || detalheMap?.[dtIniDia]?.previsor1 || '';
  const txtPrev = (typeof extrairPrevisorDeTextoAvisoSMM === 'function') ? extrairPrevisorDeTextoAvisoSMM(raw) : '';
  let previsor = '—', previsorOrigem = 'ausente';
  if (txtPrev && txtPrev !== '—') {
    previsor = txtPrev; previsorOrigem = 'texto';
  } else if (detPrevRaw) {
    previsor = (typeof padronizarNomePrevisorSMM === 'function') ? padronizarNomePrevisorSMM(detPrevRaw) : detPrevRaw;
    if (previsor && previsor !== '—') previsorOrigem = 'detalhe';
  }

  return {
    fileId: fileObj?.id || numAviso,
    arquivoOrigem: fileObj?.fileName || origName,
    numAviso,
    tipo,
    familia: _v44FamiliaTipoAviso(tipo),
    areas: areaInfo.areas,
    pctPorArea: areaInfo.pctPorArea,
    clippedByArea: areaInfo.clippedByArea,
    origemArea: areaInfo.origemArea,
    bbox: areaInfo.bbox,
    geomAviso: areaInfo.geomAviso,
    geomCosta: areaInfo.geomCosta,
    ehCosteiro: areaInfo.ehCosteiro,
    marcosTrecho: areaInfo.marcosTrecho,
    dtEmissao,
    dtEmissaoISO: dtEmissao ? dtEmissao.toISOString() : '',
    dtIni,
    dtFim,
    dtIniISO: dtIni.toISOString(),
    dtFimISO: dtFim.toISOString(),
    parametros,
    previsor,
    previsorOrigem
  };
}

function consolidarAvisosPorAreaV44(avisosParsed) {
  const agrup = new Map();
  (avisosParsed || []).filter(Boolean).forEach(av => {
    const k = `${av.numAviso}||${av.familia}`;
    if (!agrup.has(k)) {
      agrup.set(k, {
        ...av,
        areas: [...av.areas],
        pctPorArea: { ...av.pctPorArea },
        clippedByArea: { ...(av.clippedByArea || {}) },
        marcosTrecho: [...(av.marcosTrecho || [])]
      });
    } else {
      const cur = agrup.get(k);
      const u = new Set([...cur.areas, ...av.areas]);
      cur.areas = SMM_V44_ORDEM_AREAS.filter(a => u.has(a));
      Object.entries(av.pctPorArea || {}).forEach(([ar, pct]) => {
        cur.pctPorArea[ar] = Math.max(cur.pctPorArea[ar] || 0, pct);
      });
      Object.entries(av.clippedByArea || {}).forEach(([ar, gm]) => {
        if (!cur.clippedByArea[ar]) cur.clippedByArea[ar] = gm;
      });
      cur.ehCosteiro = cur.ehCosteiro || av.ehCosteiro;
      if ((!cur.previsor || cur.previsor === '—') && av.previsor && av.previsor !== '—') {
        cur.previsor = av.previsor; cur.previsorOrigem = av.previsorOrigem;
      }
      if (av.dtFim > cur.dtFim) { cur.dtFim = av.dtFim; cur.dtFimISO = av.dtFimISO; }
      cur.arquivoOrigem += ` + ${av.arquivoOrigem}`;
    }
  });

  const expandidos = [];
  agrup.forEach(av => {
    av.areas.forEach(area => {
      const ehCostInd = av.ehCosteiro && !SMM_V44_AREAS_OCEANICAS.has(area);
      const ptsArea = (av.marcosTrecho || []).filter(m => m[3] === area).map(m => [m[2], m[1]]);
      const subGeomCosta = ptsArea.length >= 2
        ? { type: 'line', coords: ptsArea }
        : (ptsArea.length === 1 ? { type: 'point', coords: ptsArea[0] } : (av.clippedByArea?.[area] || { type: 'polygon', coords: SMM_V44_POLIGONOS_METAREA_V[area] }));
      const polyOf = SMM_V44_POLIGONOS_METAREA_V[area];
      let subGeom = null;
      if (av.tipo.includes('RESSACA') && subGeomCosta) {
        subGeom = subGeomCosta;
      } else if (av.clippedByArea?.[area]) {
        subGeom = av.clippedByArea[area];
      } else if (av.geomAviso?.type === 'polygon' && polyOf) {
        const interArea = _v44IntersecaoPoligonos(av.geomAviso.coords, polyOf);
        if (interArea.pieces.length === 1) subGeom = { type: 'polygon', coords: interArea.pieces[0] };
        else if (interArea.pieces.length > 1) subGeom = { type: 'multipolygon', polys: interArea.pieces };
        else subGeom = { type: 'polygon', coords: polyOf };
      } else if (ptsArea.length) {
        subGeom = subGeomCosta;
      } else {
        subGeom = polyOf ? { type: 'polygon', coords: polyOf } : av.geomAviso;
      }
      const subBbox = _v44CriarBboxDeGeom(subGeom, polyOf);

      expandidos.push({
        id: `${av.fileId}_${av.numAviso}_${area}`.replace(/[^a-zA-Z0-9_\-]/g, '_'),
        numAviso: av.numAviso,
        tipo: av.tipo,
        area,
        ehCosteiro: ehCostInd,
        pctNaArea: av.pctPorArea?.[area] ?? 100.0,
        origemArea: av.origemArea,
        dtEmissao: av.dtEmissao || null,
        dtEmissaoISO: av.dtEmissaoISO || '',
        dtIni: av.dtIni,
        dtFim: av.dtFim,
        dtIniISO: av.dtIniISO,
        dtFimISO: av.dtFimISO,
        janela: `${_v44FmtDateUTC(av.dtIni)} até ${_v44FmtDateUTC(av.dtFim)}`,
        bftMin: av.parametros.bftMin,
        bftMax: av.parametros.bftMax,
        temRajada: av.parametros.temRajada,
        ondaMin: av.parametros.ondaMin,
        ondaMax: av.parametros.ondaMax,
        visMax: av.parametros.visMax,
        visFaixaPrev: av.parametros.visFaixaPrev,
        previsto: av.parametros.resumoPrevisto,
        bbox: subBbox,
        geom: subGeom,
        geomCosta: subGeomCosta || subGeom,
        previsor: av.previsor,
        previsorOrigem: av.previsorOrigem,
        arquivoOrigem: av.arquivoOrigem,
        obsTexto: '',
        desvio: '',
        fonte: '',
        sensorEspecifico: '',
        tipoOrigem: '',
        dataHoraObs: '',
        veredito: 'NÃO OBSERVADO',
        nota: ''
      });
    });
  });
  return expandidos;
}

function avaliarVentoBeaufortV44(bftObs, bftMin, bftMax, cfg = null) {
  const c = cfg || _v55ObterCriteriosFeid('IAAMT');
  const cMax = Number.isFinite(Number(c?.ventoBftCorretoMaxDesv)) ? Number(c.ventoBftCorretoMaxDesv) : 0;
  const aMax = Math.max(cMax, Number.isFinite(Number(c?.ventoBftAceitavelMaxDesv)) ? Number(c.ventoBftAceitavelMaxDesv) : 1);
  if (bftObs >= bftMin && bftObs <= bftMax) return { ver: 'CORRETO', desv: 0 };
  const desv = Math.min(Math.abs(bftObs - bftMin), Math.abs(bftObs - bftMax));
  return { ver: desv <= cMax ? 'CORRETO' : (desv <= aMax ? 'ACEITÁVEL' : 'INCORRETO'), desv };
}

function avaliarAlturaOndaV44(hsObs, oMin, oMax, cfg = null) {
  const c = cfg || _v55ObterCriteriosFeid('IAAMT');
  const cMax = Number.isFinite(Number(c?.ondaCorretoMaxM)) ? Number(c.ondaCorretoMaxM) : 0.50;
  const aMax = Math.max(cMax, Number.isFinite(Number(c?.ondaAceitavelMaxM)) ? Number(c.ondaAceitavelMaxM) : 1.00);
  const diff = (hsObs >= oMin && hsObs <= oMax) ? 0 : Math.min(Math.abs(hsObs - oMin), Math.abs(hsObs - oMax));
  const d = Number(diff.toFixed(2));
  return { ver: d <= cMax ? 'CORRETO' : (d <= aMax ? 'ACEITÁVEL' : 'INCORRETO'), diff: d };
}

function avaliarVisibilidadeFaixaV44(visM, temNevoeiro, faixaPrev = 1, cfg = null) {
  const c = cfg || _v55ObterCriteriosFeid('IAAMT');
  const cMax = Number.isFinite(Number(c?.visCorretoMaxDesv)) ? Number(c.visCorretoMaxDesv) : 0;
  const aMax = Math.max(cMax, Number.isFinite(Number(c?.visAceitavelMaxDesv)) ? Number(c.visAceitavelMaxDesv) : 1);
  const fObs = temNevoeiro ? 0 : visibilidadeParaFaixaV44(visM);
  const desv = Math.max(0, fObs - faixaPrev);
  return { ver: desv <= cMax ? 'CORRETO' : (desv <= aMax ? 'ACEITÁVEL' : 'INCORRETO'), desv };
}

function avaliarVisibilidadePixelsV44(cloudLow, tTdDiff, rhPct, visGradeM, faixaPrev = 1, cfg = null) {
  const cld = cloudLow != null ? cloudLow : 0;
  const dd = tTdDiff != null ? tTdDiff : 9.9;
  const rh = rhPct != null ? rhPct : 50;
  const pDesc = [];
  if (cloudLow != null) pDesc.push(`Nuvens Baixas: ${Math.round(cld)}%`);
  if (tTdDiff != null) pDesc.push(`T-Td: ${dd.toFixed(1)}°C`);
  else if (rhPct != null) pDesc.push(`UR: ${Math.round(rh)}%`);
  if (visGradeM != null) pDesc.push(`Vis: ${Math.round(visGradeM)}m`);
  const resumo = pDesc.join(' | ') || 'Grade Nuvens';

  if (visGradeM != null) {
    const rV = avaliarVisibilidadeFaixaV44(visGradeM, false, faixaPrev, cfg);
    if (rV.ver === 'CORRETO') return { ver: 'CORRETO', desv: 0, resumo };
    if (cld >= 75 && (dd <= 2.0 || rh >= 92)) return { ver: 'CORRETO', desv: 0, resumo };
    if (rV.ver === 'ACEITÁVEL' || (cld >= 55 && (dd <= 3.5 || rh >= 85))) return { ver: 'ACEITÁVEL', desv: 1, resumo };
    return { ver: 'INCORRETO', desv: Math.max(2, rV.desv), resumo };
  }
  if ((cld >= 75 && (dd <= 2.0 || rh >= 92)) || (cld >= 85 && dd <= 3.0)) return { ver: 'CORRETO', desv: 0, resumo };
  if ((cld >= 50 && (dd <= 3.8 || rh >= 82)) || cld >= 65) return { ver: 'ACEITÁVEL', desv: 1, resumo };
  return { ver: 'INCORRETO', desv: 2, resumo };
}

function auditarAvisoColabV44(item, ctx = {}) {
  const cAv = _v55ObterCriteriosFeid('IAAMT');
  const tolHoras = Number.isFinite(Number(cAv?.toleranciaVigenciaHoras)) ? Math.max(0, Number(cAv.toleranciaVigenciaHoras)) : 6;
  const tolMs = tolHoras * 3600000;
  const dtIni = item.dtIni instanceof Date ? item.dtIni : new Date(item.dtIniISO);
  const dtFim = item.dtFim instanceof Date ? item.dtFim : new Date(item.dtFimISO || (dtIni.getTime() + 24 * 3600000));
  const jIniMs = dtIni.getTime() - tolMs;
  const jFimMs = dtFim.getTime() + tolMs;

  const metarList = ctx.metarList || [];
  const shipList = ctx.shipList || [];
  const simcostaList = ctx.simcostaList || [];
  const ch11List = ctx.ch11List || [];
  const usarContingencia = ctx.usarContingencia !== false;

  const tipo = item.tipo || '';
  const ehVento = /VENTO|TEMPESTADE|DEPRESSAO|CICLONE/.test(_v44Norm(tipo));
  const ehOnda = /MAR|RESSACA/.test(_v44Norm(tipo));
  const ehVis = /VISIBILIDADE|NEVOEIRO/.test(_v44Norm(tipo));
  const prio = { 'CORRETO': 3, 'ACEITÁVEL': 2, 'INCORRETO': 1 };

  const _finalizar = (ver, fonte, valObs, desvio, dtObsStr, sensorEsp, tipoOrigem) => ({
    ...item,
    veredito: ver,
    fonte,
    desvio,
    dataHoraObs: dtObsStr,
    sensorEspecifico: sensorEsp,
    tipoOrigem,
    obsTexto: ver === 'NÃO OBSERVADO' ? 'NÃO OBSERVADO' : `${fonte}: ${valObs}${desvio && desvio !== '—' ? ` (desvio: ${desvio})` : ''}`
  });

  // Helper: estações METAR dentro do raio E estritamente pertencentes à área auditada
  const metarCostaRaio = new Map();
  const metarPlatRaio = new Map();
  Object.entries(SMM_V44_ESTACOES_METAR_COSTA).forEach(([icao, m]) => {
    if (m.area !== item.area) return;
    const d = _v44DistPontoGeometriaKm(m.lat, m.lon, item.geomCosta || item.geom);
    if (d <= 10.0) metarCostaRaio.set(icao, d);
  });
  Object.entries(SMM_V44_PLATAFORMAS_OFFSHORE).forEach(([icao, m]) => {
    if (m.area !== item.area) return;
    const d = _v44DistPontoGeometriaKm(m.lat, m.lon, item.geom);
    if (d <= 20.0) metarPlatRaio.set(icao, d);
  });

  // Helper: pontos de contingência Open-Meteo dentro do recorte da área + pontos representativos da área
  const polyArea = SMM_V44_POLIGONOS_METAREA_V[item.area];
  const pontoPertenceArea = (la, lo) => {
    if (!polyArea) return true;
    if (_v44PontoEmPoligono(lo, la, polyArea)) return true;
    return enquadrarAreaMetareaV44(la, lo, false).includes(item.area);
  };
  const getPontosConsulta = () => {
    const reps = SMM_V44_PONTOS_REPRESENTATIVOS_AREAS[item.area] || [];
    const pts = ehOnda ? reps.slice(0, 3) : [];
    const cand = [];
    if (item.bbox?.latCentro != null && pontoPertenceArea(item.bbox.latCentro, item.bbox.lonCentro)) {
      cand.push([item.bbox.latCentro, item.bbox.lonCentro]);
    }
    (item.bbox?.pontos || []).slice(0, 8).forEach(p => {
      if (pontoPertenceArea(p[0], p[1])) cand.push(p);
    });
    cand.forEach(p => {
      if (!ehOnda || _v44EhPontoMarinhoV44(p[0], p[1])) pts.push(p);
    });
    if (!ehOnda) reps.slice(0, 3).forEach(p => pts.push(p));
    return pts.slice(0, 6);
  };

  // Helper: janela de contingência Open-Meteo
  const buscarGrade = (modo) => {
    if (!usarContingencia) return null;
    const pts = getPontosConsulta();
    const meses = _v44MesesNaJanela(new Date(jIniMs), new Date(jFimMs));
    const cands = [];
    pts.forEach(([la, lo]) => {
      meses.forEach(([yy, mm]) => {
        const serie = _v44ObterSeriePonto(la, lo, yy, mm);
        if (!serie) return;
        serie.forEach((v, tsKey) => {
          const ts = Date.parse(`${tsKey}:00Z`);
          if (!Number.isFinite(ts) || ts < jIniMs || ts > jFimMs) return;
          if (modo === 'vis' && (v.cloudLowPct != null || v.visGradeM != null)) {
            const ev = avaliarVisibilidadePixelsV44(v.cloudLowPct, v.tTdDiff, v.rhPct, v.visGradeM, item.visFaixaPrev ?? 1, cAv);
            cands.push({ p: prio[ev.ver], negD: -ev.desv, ver: ev.ver, obs: `${ev.resumo} (${Math.abs(la).toFixed(1)}S/${Math.abs(lo).toFixed(1)}W)`, desv: `${ev.desv} faixa(s)`, dt: _v44FmtDateUTC(new Date(ts)), sens: 'Open-Meteo Nuvens/Vis (Contingência)' });
          } else if (modo === 'vento' && v.windKt != null && item.bftMin != null) {
            const opcoes = [[v.windKt, 'sust']];
            if (item.temRajada && v.windGustKt != null) opcoes.push([v.windGustKt, 'rajada']);
            opcoes.forEach(([vk, rot]) => {
              const bf = nosParaBeaufortV44(vk);
              const ev = avaliarVentoBeaufortV44(bf, item.bftMin, item.bftMax, cAv);
              cands.push({ p: prio[ev.ver], negD: -ev.desv, ver: ev.ver, obs: `Bft ${bf} (${Math.round(vk)} kt${item.temRajada ? ` [${rot}]` : ''} em ${Math.abs(la).toFixed(1)}S/${Math.abs(lo).toFixed(1)}W)`, desv: `${ev.desv} força(s)`, dt: _v44FmtDateUTC(new Date(ts)), sens: v.sensorVento || 'ERA5/Open-Meteo (Contingência)' });
            });
          } else if (modo === 'onda' && v.waveM != null && item.ondaMin != null) {
            const ev = avaliarAlturaOndaV44(v.waveM, item.ondaMin, item.ondaMax, cAv);
            cands.push({ p: prio[ev.ver], negD: -ev.diff, ver: ev.ver, obs: `${v.waveM.toFixed(2)} m (em ${Math.abs(la).toFixed(1)}S/${Math.abs(lo).toFixed(1)}W)`, desv: `${ev.diff.toFixed(2)} m`, dt: _v44FmtDateUTC(new Date(ts)), sens: v.sensorOnda || 'Grade Marinha Open-Meteo (Contingência)' });
          }
        });
      });
    });
    if (!cands.length) return null;
    cands.sort((a, b) => (b.p - a.p) || (b.negD - a.negD));
    return cands[0];
  };

  // --- FLUXO VISIBILIDADE / NEVOEIRO ---
  if (ehVis) {
    const fPrev = item.visFaixaPrev ?? 1;
    const cMet = [];
    metarList.forEach(m => {
      if (m.ts < jIniMs || m.ts > jFimMs) return;
      const d = metarCostaRaio.get(m.icao) ?? metarPlatRaio.get(m.icao);
      if (d == null) return;
      const ev = avaliarVisibilidadeFaixaV44(m.visM, m.temNevoeiro, fPrev, cAv);
      cMet.push({ p: prio[ev.ver], negD: -ev.desv, negDist: -d, ver: ev.ver, fonte: m.fonte, obs: `${Math.round(m.visM)} m${m.temNevoeiro ? ' [FG]' : ''} (${m.icao} - ${d.toFixed(1)} km)`, desv: `${ev.desv} faixa(s)`, dt: _v44FmtDateUTC(m.dtObs), sens: m.sensorEspecifico });
    });
    if (cMet.length) {
      cMet.sort((a, b) => (b.p - a.p) || (b.negD - a.negD) || (b.negDist - a.negDist));
      const w = cMet[0];
      return _finalizar(w.ver, w.fonte, w.obs, w.desv, w.dt, w.sens, 'OBSERVAÇÃO REAL');
    }
    const cShip = [];
    shipList.forEach(s => {
      if (s.ts < jIniMs || s.ts > jFimMs || !s.areas.includes(item.area)) return;
      const temFgShip = Boolean(s.fenomenos?.includes('FG'));
      if (s.visM == null && !temFgShip) return;
      const visRef = s.visM != null ? s.visM : 500;
      const ev = avaliarVisibilidadeFaixaV44(visRef, visRef < 1000 || temFgShip, fPrev, cAv);
      cShip.push({ p: prio[ev.ver], negD: -ev.desv, ver: ev.ver, obs: `${Math.round(visRef)} m${temFgShip ? ' [ww FG]' : ''} (${s.sensorEspecifico})`, desv: `${ev.desv} faixa(s)`, dt: _v44FmtDateUTC(s.dtObs), sens: s.sensorEspecifico });
    });
    if (cShip.length) {
      cShip.sort((a, b) => (b.p - a.p) || (b.negD - a.negD));
      const w = cShip[0];
      return _finalizar(w.ver, 'NAVIO', w.obs, w.desv, w.dt, w.sens, 'OBSERVAÇÃO REAL');
    }
    const gVis = buscarGrade('vis');
    if (gVis) return _finalizar(gVis.ver, 'REANÁLISE / CONTINGÊNCIA', gVis.obs, gVis.desv, gVis.dt, gVis.sens, 'CONTINGÊNCIA (MODELO/REANÁLISE)');
    return _finalizar('NÃO OBSERVADO', 'NÃO OBSERVADO', 'NÃO OBSERVADO', '—', '—', '—', 'NÃO OBSERVADO');
  }

  // --- CAMADA 1A: METAR COSTEIRO (<=10 km) ---
  let metarCosteiroFallback = null;
  if (item.ehCosteiro && ehVento && item.bftMin != null && metarCostaRaio.size) {
    const c = [];
    metarList.forEach(m => {
      if (m.ehPlataforma || !metarCostaRaio.has(m.icao) || m.ts < jIniMs || m.ts > jFimMs || m.windKt == null) return;
      const d = metarCostaRaio.get(m.icao);
      const ops = [[m.windKt, m.bftSust, 'sust']];
      if (item.temRajada && m.windGustKt != null) ops.push([m.windGustKt, m.bftGust, 'rajada']);
      ops.forEach(([vk, bf, rot]) => {
        const ev = avaliarVentoBeaufortV44(bf, item.bftMin, item.bftMax, cAv);
        c.push({ p: prio[ev.ver], negD: -ev.desv, negDist: -d, ver: ev.ver, fonte: m.fonte, obs: `Bft ${bf} (${Math.round(vk)} kt${item.temRajada ? ` [${rot}]` : ''} - ${m.icao} | ${d.toFixed(1)} km)`, desv: `${ev.desv} força(s)`, dt: _v44FmtDateUTC(m.dtObs), sens: m.sensorEspecifico });
      });
    });
    if (c.length) {
      c.sort((a, b) => (b.p - a.p) || (b.negD - a.negD) || (b.negDist - a.negDist));
      const w = c[0];
      if (w.ver === 'CORRETO' || w.ver === 'ACEITÁVEL') {
        return _finalizar(w.ver, w.fonte, w.obs, w.desv, w.dt, w.sens, 'OBSERVAÇÃO REAL');
      }
      metarCosteiroFallback = w;
    }
  }

  // --- CAMADA 1B: METAR PLATAFORMAS OFFSHORE (<=20 km, reduzido @10m) ---
  if (ehVento && item.bftMin != null && metarPlatRaio.size) {
    const c = [];
    metarList.forEach(m => {
      if (!m.ehPlataforma || !metarPlatRaio.has(m.icao) || m.ts < jIniMs || m.ts > jFimMs || m.windKt == null) return;
      const d = metarPlatRaio.get(m.icao);
      const ops = [[m.windKt, m.bftSust, 'sust']];
      if (item.temRajada && m.windGustKt != null) ops.push([m.windGustKt, m.bftGust, 'rajada']);
      ops.forEach(([vk, bf, rot]) => {
        const ev = avaliarVentoBeaufortV44(bf, item.bftMin, item.bftMax, cAv);
        const bruto = m.windBrutoKt ? ` | bruto ${Math.round(m.windBrutoKt)}kt@${m.elevM}m` : '';
        c.push({ p: prio[ev.ver], negD: -ev.desv, negDist: -d, ver: ev.ver, fonte: m.fonte, obs: `Bft ${bf} (${Math.round(vk)} kt @10m${bruto} - ${m.icao})`, desv: `${ev.desv} força(s)`, dt: _v44FmtDateUTC(m.dtObs), sens: m.sensorEspecifico });
      });
    });
    if (c.length) {
      c.sort((a, b) => (b.p - a.p) || (b.negD - a.negD) || (b.negDist - a.negDist));
      const w = c[0];
      if (!metarCosteiroFallback || w.ver !== 'INCORRETO') {
        return _finalizar(w.ver, w.fonte, w.obs, w.desv, w.dt, w.sens, 'OBSERVAÇÃO REAL');
      }
      if (w.negD > metarCosteiroFallback.negD) {
        metarCosteiroFallback = w;
      }
    }
  }

  // --- CAMADA 2: OBSERVAÇÕES REAIS NA ÁREA + BBOX ±0.8° + JANELA ±6H (PNBOIA CH-11 + SHIP + SIMCOSTA) ---
  const cReais = [];
  const bb = item.bbox || { latMin: -38, latMax: 10, lonMin: -56, lonMax: -18 };
  [
    { lista: ch11List, srcPrio: 3 },
    { lista: shipList, srcPrio: 2 },
    { lista: simcostaList, srcPrio: 1 }
  ].forEach(({ lista, srcPrio }) => {
    lista.forEach(obs => {
      if (obs.ts < jIniMs || obs.ts > jFimMs) return;
      if (!obs.areas.includes(item.area)) return;
      if (obs.lat < bb.latMin - 0.8 || obs.lat > bb.latMax + 0.8 || obs.lon < bb.lonMin - 0.8 || obs.lon > bb.lonMax + 0.8) return;
      if (ehVento && (obs.bft != null || (item.temRajada && obs.windGustKt != null)) && item.bftMin != null) {
        const ops = [];
        if (obs.bft != null && obs.windKt != null) ops.push([obs.windKt, obs.bft, 'sust']);
        if (item.temRajada && obs.windGustKt != null) {
          ops.push([obs.windGustKt, obs.bftGust ?? nosParaBeaufortV44(obs.windGustKt), 'rajada']);
        }
        ops.forEach(([vk, bf, rot]) => {
          const ev = avaliarVentoBeaufortV44(bf, item.bftMin, item.bftMax, cAv);
          cReais.push({ p: prio[ev.ver], negD: -ev.desv, srcPrio, isCh11: srcPrio === 3, ver: ev.ver, fonte: obs.fonte, obs: `Bft ${bf} (${Math.round(vk)} kt${item.temRajada ? ` [${rot}]` : ''})`, desv: `${ev.desv} força(s)`, dt: _v44FmtDateUTC(obs.dtObs), sens: obs.sensorEspecifico });
        });
      } else if (ehOnda && obs.waveM != null && item.ondaMin != null) {
        const ev = avaliarAlturaOndaV44(obs.waveM, item.ondaMin, item.ondaMax, cAv);
        cReais.push({ p: prio[ev.ver], negD: -ev.diff, srcPrio, isCh11: srcPrio === 3, ver: ev.ver, fonte: obs.fonte, obs: `${obs.waveM.toFixed(2)} m`, desv: `${ev.diff.toFixed(2)} m`, dt: _v44FmtDateUTC(obs.dtObs), sens: obs.sensorEspecifico });
      }
    });
  });
  if (metarCosteiroFallback) {
    const cCh11 = cReais.filter(x => x.isCh11);
    if (cCh11.length) {
      cCh11.sort((a, b) => (b.p - a.p) || (b.negD - a.negD));
      const wCh11 = cCh11[0];
      if (wCh11.p > metarCosteiroFallback.p || (wCh11.p === metarCosteiroFallback.p && wCh11.negD >= metarCosteiroFallback.negD)) {
        return _finalizar(wCh11.ver, wCh11.fonte, wCh11.obs, wCh11.desv, wCh11.dt, wCh11.sens, 'OBSERVAÇÃO REAL');
      }
    }
    return _finalizar(metarCosteiroFallback.ver, metarCosteiroFallback.fonte, metarCosteiroFallback.obs, metarCosteiroFallback.desv, metarCosteiroFallback.dt, metarCosteiroFallback.sens, 'OBSERVAÇÃO REAL');
  }
  if (cReais.length) {
    cReais.sort((a, b) => (b.p - a.p) || (b.negD - a.negD) || ((b.srcPrio || 0) - (a.srcPrio || 0)));
    const w = cReais[0];
    return _finalizar(w.ver, w.fonte, w.obs, w.desv, w.dt, w.sens, 'OBSERVAÇÃO REAL');
  }

  // --- CAMADA 3: CONTINGÊNCIA ERA5 / OPEN-METEO MULTI-PONTO ---
  const g = ehVento ? buscarGrade('vento') : (ehOnda ? buscarGrade('onda') : null);
  if (g) return _finalizar(g.ver, 'REANÁLISE / CONTINGÊNCIA', g.obs, g.desv, g.dt, g.sens, 'CONTINGÊNCIA (MODELO/REANÁLISE)');

  return _finalizar('NÃO OBSERVADO', 'NÃO OBSERVADO', 'NÃO OBSERVADO', '—', '—', '—', 'NÃO OBSERVADO');
}

// -----------------------------------------------------------------------------
// 5. MOTOR COMPLETO DE METEOROMARINHA (24H/48H — 6 PARÂMETROS SGQ)
// -----------------------------------------------------------------------------
function _v44ObterBloco24h(texto, dtAlvo, opts = {}) {
  if (!texto) return null;
  const dd = _v44Pad2(dtAlvo.getUTCDate());
  const reIni = new RegExp(`PREVIS[ÃA]O\\s+DO\\s+TEMPO[\\s\\r\\n]+V[ÁA]LID[AO]\\s+(?:DE|DAS?)\\s+${dd}(?:0000|000|1200)`, 'i');
  let mIni = texto.match(reIni);
  if (!mIni && !opts?.strictDate) {
    const mP3 = texto.match(/PARTE\s+TR[ÊE]S(?:\s*[-–—:]\s*|\s+)PREVIS[ÃA]O\s+DO\s+TEMPO/i);
    if (mP3) {
      const trechoP3 = texto.slice(mP3.index, mP3.index + 160);
      const mValOutro = trechoP3.match(/V[ÁA]LID[AO]\s+(?:DE|DAS?)\s+(\d{2})(?:0000|000|1200)/i);
      if (!mValOutro || mValOutro[1] === dd) {
        mIni = mP3;
      }
    }
  }
  if (!mIni) return null;
  const rest = texto.slice(mIni.index);
  const next = new Date(dtAlvo.getTime() + 86400000);
  const dNext = `${_v44Pad2(next.getUTCDate())}`;
  const mFimExato = rest.slice(40).match(new RegExp(`PREVIS[ÃA]O\\s+DO\\s+TEMPO[\\s\\r\\n]+V[ÁA]LID[AO]\\s+(?:DE|DAS?)\\s+${dNext}(?:0000|000|1200)`, 'i'));
  if (mFimExato) return rest.slice(0, 40 + mFimExato.index).trim();
  const mFimAny = rest.slice(60).match(/PREVIS[ÃA]O\s+DO\s+TEMPO[\s\r\n]+V[ÁA]LID[AO]\s+(?:DE|DAS?)\s+\d{4,6}/i);
  if (mFimAny) return rest.slice(0, 60 + mFimAny.index).trim();
  return rest.trim();
}

function _v44ObterBloco48h(texto, dtAlvo) {
  if (!texto) return null;
  const dd = _v44Pad2(dtAlvo.getUTCDate());
  const re = new RegExp(`PREVIS[ÃA]O\\s+DO\\s+TEMPO[\\s\\r\\n]+V[ÁA]LID[AO]\\s+(?:DE|DAS?)\\s+${dd}(?:0000|000|1200)`, 'gi');
  let last = null, m;
  while ((m = re.exec(texto)) !== null) last = m;
  if (last) return texto.slice(last.index).trim();
  const reAny = /PREVIS[ÃA]O\s+DO\s+TEMPO[\s\r\n]+V[ÁA]LID[AO]\s+(?:DE|DAS?)\s+\d{4,6}/gi;
  const all = [];
  let ma;
  while ((ma = reAny.exec(texto)) !== null) all.push(ma);
  if (all.length >= 2) return texto.slice(all[all.length - 1].index).trim();
  return null;
}

function _v44LimparDatasDeFraseMeteoro(frase) {
  return _v44Norm(frase)
    .replace(/\b(?:A\s+PARTIR\s+D[EA]S?|AT[ÉE](?:\s+AS)?|APOS|DESDE|ENTRE|EM|NO\s+DIA|DIA)\s+(?:\d{2,4}\s*(?:Z|UTC|H)\s+DE\s+)?\d{1,2}\/\d{1,2}(?:\/\d{2,4})?(?:\s+(?:AS\s+)?\d{2,4}\s*(?:Z|UTC|H))?\b/g, ' ')
    .replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, ' ')
    .replace(/\b\d{1,2}\/\d{1,2}\s*(?:AS|-)?\s*\d{2,4}\s*(?:Z|UTC|H)\b/g, ' ')
    .replace(/\b0\d\/(?:0[1-9]|1[0-2])\b/g, ' ');
}

function _v44HoraBoletimMeteoro(b) {
  const nm = _v44Norm(b?.fileName || b?.originalName || '');
  const mName = nm.match(/\bM(?:20)?\d{6}(00|12)\b/) || nm.match(/\b(00|12)Z\b/);
  if (mName) return parseInt(mName[1], 10);
  const txtHead = _v44Norm(String(b?.text || '').slice(0, 700));
  const mTxt = txtHead.match(/METEOROMARINHA[\s\S]{0,80}?\b(00|12)00\s*(?:Z|UTC|HMG)?\b/)
    || txtHead.match(/\bEMITID[OA]\s+AS\s+(?:\d{2})?(00|12)00\s*(?:Z|UTC|HMG)\b/)
    || txtHead.match(/\b(00|12)00\s*(?:Z|UTC|HMG)\b/);
  if (mTxt) return parseInt(mTxt[1], 10);
  return -1;
}

function _v44NormalizarLinhasBoletim(texto) {
  const lines = String(texto || '').split(/\r\n|\r|\n/);
  const blocos = [];
  let buf = [];
  lines.forEach(raw => {
    const l = raw.trim();
    if (!l) return;
    const up = l.toUpperCase();
    const isHdr = /^\d{1,2}\/\d{1,2}\/\d{2,4}/.test(l)
      || up === '24 HORAS' || up === '48 HORAS'
      || up.includes('PARTE TRÊS') || up.includes('PARTE TRES')
      || up.includes('PREVISÃO DO TEMPO') || up.includes('PREVISAO DO TEMPO')
      || l.startsWith('=')
      || ((up.startsWith('ÁREA') || up.startsWith('AREA')) && !up.startsWith('ÁREA.') && !up.startsWith('AREA.'))
      || up.startsWith('SUL DE 30') || up.startsWith('ENTRE 30') || up.startsWith('NORTE DE 25')
      || up.includes('OCEÂNICA)') || up.includes('OCEANICA)');
    if (isHdr) {
      if (buf.length) { blocos.push(buf.join(' ')); buf = []; }
      blocos.push(l);
    } else {
      buf.push(l);
    }
  });
  if (buf.length) blocos.push(buf.join(' '));
  return blocos;
}

function _v44IdentificarSubareaLinha(linha, ant) {
  const up = _v44Norm(linha);
  if (up.includes('SUL DE 30') && up.includes('OESTE')) return 'SUL OCEÂNICA - SUL DE 30S OESTE DE 030W';
  if (up.includes('SUL DE 30') && up.includes('LESTE')) return 'SUL OCEÂNICA - SUL DE 30S LESTE DE 030W';
  if (up.includes('ENTRE 30')) return 'SUL OCEÂNICA - ENTRE 30S E 25S';
  if (up.includes('NORTE DE 25')) return 'SUL OCEÂNICA - NORTE DE 25S';
  for (let i = 0; i < SMM_V44_ORDEM_AREAS.length; i++) {
    const a = SMM_V44_ORDEM_AREAS[i];
    if (up.includes(_v44Norm(a))) return a;
  }
  return ant;
}

function _v44EhFraseVento(fUp) {
  if (fUp.includes('VENTO')) return true;
  if (/\b(?:[NSWE]{1,2}\/[NSWE]{1,2})\s+\d+\/\d+\b/.test(fUp) && !fUp.includes('ONDAS')) return true;
  return false;
}

function _v44ColetarObsDiaArea(area, isoDate, ctx) {
  const ch11Day = (ctx.ch11ByDayArea?.get(`${isoDate}|${area}`)) || [];
  const shipDay = (ctx.shipByDayArea?.get(`${isoDate}|${area}`)) || [];
  const simDay = (ctx.simcostaByDayArea?.get(`${isoDate}|${area}`)) || [];
  const ests = SMM_V44_METEORO_ESTACOES_AREA[area] || [];
  const metDay = [];
  ests.forEach(icao => {
    const arr = ctx.metarByDayIcao?.get(`${isoDate}|${icao}`);
    if (arr) metDay.push(...arr);
  });

  // Contingência Open-Meteo do dia (pontos representativos da área)
  const om = { windDirs: [], windKts: [], waveDirs: [], waveM: [], precipMax: 0, visMin: null, cloudMax: 0, tTdMin: null };
  const pts = SMM_V44_PONTOS_REPRESENTATIVOS_AREAS[area] || [];
  const yy = parseInt(isoDate.slice(0, 4), 10);
  const mm = parseInt(isoDate.slice(5, 7), 10);
  pts.forEach(([la, lo]) => {
    const serie = _v44ObterSeriePonto(la, lo, yy, mm);
    if (!serie) return;
    serie.forEach((v, tsKey) => {
      if (!tsKey.startsWith(isoDate)) return;
      if (v.windDir != null) om.windDirs.push(v.windDir);
      if (v.windKt != null) om.windKts.push(v.windKt);
      if (v.waveDir != null) om.waveDirs.push(v.waveDir);
      if (v.waveM != null) om.waveM.push(v.waveM);
      if (v.precipMmH != null && v.precipMmH > om.precipMax) om.precipMax = v.precipMmH;
      if (v.visGradeM != null && (om.visMin == null || v.visGradeM < om.visMin)) om.visMin = v.visGradeM;
      if (v.cloudLowPct != null && v.cloudLowPct > om.cloudMax) om.cloudMax = v.cloudLowPct;
      if (v.tTdDiff != null && (om.tTdMin == null || v.tTdDiff < om.tTdMin)) om.tTdMin = v.tTdDiff;
    });
  });

  return { ch11Day, shipDay, simDay, metDay, om };
}

function _v44AuditarBlocoMeteoro(blocoTxt, prazo, isoDate, ctx) {
  const linhas = _v44NormalizarLinhasBoletim(blocoTxt);
  const cMm = _v55ObterCriteriosFeid(prazo === '48H' ? 'IAMET48' : 'IAMET24');
  const varsAtivas = cMm?.variaveisAtivas || { Vdd: true, Vff: true, OndD: true, OndH: true, Vis: prazo !== '48H', WW: prazo !== '48H' };
  const dirCorretoMax = Number.isFinite(Number(cMm?.dirCorretoMaxDeg)) ? Number(cMm.dirCorretoMaxDeg) : 45;
  const dirAceitavelMax = Math.max(dirCorretoMax, Number.isFinite(Number(cMm?.dirAceitavelMaxDeg)) ? Number(cMm.dirAceitavelMaxDeg) : 90);
  const ventoModo = cMm?.ventoModo === 'bft' ? 'bft' : 'kt';
  const ktCorretoMax = Number.isFinite(Number(cMm?.ventoKtCorretoMax)) ? Number(cMm.ventoKtCorretoMax) : 5;
  const ktAceitavelMax = Math.max(ktCorretoMax, Number.isFinite(Number(cMm?.ventoKtAceitavelMax)) ? Number(cMm.ventoKtAceitavelMax) : 10);
  const ondaCorretoMax = Number.isFinite(Number(cMm?.ondaCorretoMaxM)) ? Number(cMm.ondaCorretoMaxM) : 0.5;
  const ondaAceitavelMax = Math.max(ondaCorretoMax, Number.isFinite(Number(cMm?.ondaAceitavelMaxM)) ? Number(cMm.ondaAceitavelMaxM) : 1.0);
  const visBoaMin = Number.isFinite(Number(cMm?.visBoaMinM)) ? Number(cMm.visBoaMinM) : 9999;
  const visModMin = Math.min(visBoaMin, Number.isFinite(Number(cMm?.visModeradaMinM)) ? Number(cMm.visModeradaMinM) : 4000);
  const registros = [];
  let areaAtual = 'ALFA';
  const areasProc = new Set();
  const areasComTempo = new Set();

  const _auditarVento = (f, ar) => {
    const obs = _v44ColetarObsDiaArea(ar, isoDate, ctx);
    const { angulos: angPrev, refStr: refDir } = extrairDirecoesPrevistasV44(f);
    const fSemDatas = _v44LimparDatasDeFraseMeteoro(f);
    const paresBf = [];
    const reBf = /\b(\d{1,2})\/(\d{1,2})\b/g;
    let mb;
    while ((mb = reBf.exec(fSemDatas)) !== null) {
      const a = parseInt(mb[1], 10), b = parseInt(mb[2], 10);
      if (a >= 0 && b <= 12 && a <= b) paresBf.push([a, b]);
    }
    const bfMin = paresBf.length ? Math.min(...paresBf.map(x => x[0])) : 3;
    const bfMax = paresBf.length ? Math.max(...paresBf.map(x => x[1])) : 5;
    const ktMin = (SMM_V44_TABELA_BEAUFORT_KT[bfMin] || [7, 10])[0];
    const ktMax = (SMM_V44_TABELA_BEAUFORT_KT[bfMax] || [17, 21])[1];

    // 1) Vdd — Direção do Vento
    if (varsAtivas.Vdd === false) {
      registros.push({ prazo, area: ar, sigla: 'Vdd', parametro: 'Direção do Vento', previsto: f.slice(0, 120), prevRef: `Dir ${refDir}`, observado: `Desativada na FEID ${prazo}`, desvio: '—', fonte: `FEID ${prazo}`, classificacao: 'NÃO OBSERVADO' });
    } else {
      const dirsObs = []; const fDir = []; const dDir = [];
      const addDir = (arr, lbl, detLbl) => {
        const m = mediaVetorialCircularGrausV44(arr);
        if (m != null) { dirsObs.push(m); fDir.push(lbl); dDir.push(`${detLbl}: ${grausParaCardealV44(m)}`); }
      };
      addDir(obs.ch11Day.map(x => x.windDir).filter(x => x != null), 'BOIAS PNBOIA (CH-11)', 'PNBOIA CH-11');
      addDir(obs.simDay.map(x => x.windDir).filter(x => x != null), 'BOIAS SIMCOSTA', 'SiMCosta');
      addDir(obs.shipDay.map(x => x.ddDeg).filter(x => x != null), 'OMM SHIP (MB)', 'SHIP');
      addDir(obs.metDay.map(x => x.windDir).filter(x => x != null), 'METAR', 'METAR');
      if (!dirsObs.length && obs.om.windDirs.length) {
        addDir(obs.om.windDirs, 'Open-Meteo 10m (Contingência)', 'Open-Meteo 10m');
      }
      if (dirsObs.length) {
        const dMed = mediaVetorialCircularGrausV44(dirsObs);
        const desv = calcularDesvioDirecaoV44(angPrev, dMed);
        const cls = desv <= dirCorretoMax ? 'CORRETO' : (desv <= dirAceitavelMax ? 'ACEITÁVEL' : 'INCORRETO');
        registros.push({ prazo, area: ar, sigla: 'Vdd', parametro: 'Direção do Vento', previsto: f.slice(0, 120), prevRef: `Dir ${refDir}`, observado: `${grausParaCardealV44(dMed)} [${dDir.join(' | ')}]`, desvio: `${Math.round(desv)}°`, fonte: Array.from(new Set(fDir)).join(' + '), classificacao: cls });
      } else {
        registros.push({ prazo, area: ar, sigla: 'Vdd', parametro: 'Direção do Vento', previsto: f.slice(0, 120), prevRef: `Dir ${refDir}`, observado: 'Sem observação PNBOIA/SHIP/SiMCosta/METAR/OM', desvio: '—', fonte: '—', classificacao: 'NÃO OBSERVADO' });
      }
    }

    // 2) Vff — Força do Vento (padroniza sustentado vs rajada de forma simétrica entre fontes)
    if (varsAtivas.Vff === false) {
      registros.push({ prazo, area: ar, sigla: 'Vff', parametro: 'Vento', previsto: f.slice(0, 120), prevRef: `${ktMin}-${ktMax} kt (Bf ${bfMin}/${bfMax})`, observado: `Desativada na FEID ${prazo}`, desvio: '—', fonte: `FEID ${prazo}`, classificacao: 'NÃO OBSERVADO' });
      return;
    }
    const temRajadaFrase = /\bRAJAD|\bGUST/.test(_v44Norm(f));
    const extrairVelsFonte = (arr) => temRajadaFrase
      ? (arr || []).flatMap(x => [x?.windKt, x?.windGustKt]).filter(x => x != null)
      : (arr || []).map(x => x?.windKt).filter(x => x != null);
    const vels = []; const fVel = []; const dVel = [];
    const ch11V = extrairVelsFonte(obs.ch11Day);
    if (ch11V.length) { vels.push(...ch11V); fVel.push('BOIAS PNBOIA (CH-11)'); dVel.push(`PNBOIA: ${Math.round(Math.max(...ch11V))}kt`); }
    const metV = extrairVelsFonte(obs.metDay);
    if (metV.length) { vels.push(...metV); fVel.push('METAR'); dVel.push(`METAR: ${Math.round(Math.max(...metV))}kt`); }
    const simV = extrairVelsFonte(obs.simDay);
    if (simV.length) { vels.push(...simV); fVel.push('BOIAS SIMCOSTA'); dVel.push(`SiMCosta: ${Math.round(Math.max(...simV))}kt`); }
    const shpV = obs.shipDay.map(x => x.windKt).filter(x => x != null);
    if (shpV.length) { vels.push(...shpV); fVel.push('OMM SHIP (MB)'); dVel.push(`SHIP: ${Math.round(Math.max(...shpV))}kt`); }
    if (!vels.length && obs.om.windKts.length) {
      vels.push(...obs.om.windKts); fVel.push('Open-Meteo 10m (Contingência)'); dVel.push(`Open-Meteo 10m: ${Math.round(Math.max(...obs.om.windKts))}kt`);
    }
    if (vels.length) {
      const vMax = Math.max(...vels);
      let cls = 'INCORRETO';
      let desvStr = '';
      if (ventoModo === 'bft') {
        const bftObs = nosParaBeaufortV44(vMax);
        const evBft = avaliarVentoBeaufortV44(bftObs, bfMin, bfMax, cMm);
        cls = evBft.ver;
        desvStr = `${evBft.desv} força(s) Bft`;
      } else {
        const dif = (vMax >= ktMin && vMax <= ktMax) ? 0 : (vMax < ktMin ? ktMin - vMax : vMax - ktMax);
        cls = dif <= ktCorretoMax ? 'CORRETO' : (dif <= ktAceitavelMax ? 'ACEITÁVEL' : 'INCORRETO');
        desvStr = `${Math.round(dif)} kt`;
      }
      registros.push({ prazo, area: ar, sigla: 'Vff', parametro: 'Vento', previsto: f.slice(0, 120), prevRef: `${ktMin}-${ktMax} kt (Bf ${bfMin}/${bfMax}${temRajadaFrase ? ' +raj' : ''})`, observado: `Máx ${Math.round(vMax)} kt [${dVel.join(' | ')}]`, desvio: desvStr, fonte: Array.from(new Set(fVel)).join(' + '), classificacao: cls });
    } else {
      registros.push({ prazo, area: ar, sigla: 'Vff', parametro: 'Vento', previsto: f.slice(0, 120), prevRef: `${ktMin}-${ktMax} kt (Bf ${bfMin}/${bfMax})`, observado: 'Sem observação SHIP/SiMCosta/METAR/OM', desvio: '—', fonte: '—', classificacao: 'NÃO OBSERVADO' });
    }
  };

  const _auditarOnda = (f, ar) => {
    const obs = _v44ColetarObsDiaArea(ar, isoDate, ctx);
    const { angulos: angPrev, refStr: refDir } = extrairDirecoesPrevistasV44(f);

    // 3) OndD — Direção da Onda
    if (varsAtivas.OndD === false) {
      registros.push({ prazo, area: ar, sigla: 'OndD', parametro: 'Direção da Onda', previsto: f.slice(0, 120), prevRef: `Dir ${refDir}`, observado: `Desativada na FEID ${prazo}`, desvio: '—', fonte: `FEID ${prazo}`, classificacao: 'NÃO OBSERVADO' });
    } else {
      const dirs = []; const fD = []; const dD = [];
      const addD = (arr, lbl, det) => {
        const m = mediaVetorialCircularGrausV44(arr);
        if (m != null) { dirs.push(m); fD.push(lbl); dD.push(`${det}: ${grausParaCardealV44(m)}`); }
      };
      addD(obs.ch11Day.map(x => x.waveDir).filter(x => x != null), 'BOIAS PNBOIA (CH-11)', 'PNBOIA CH-11');
      addD(obs.simDay.map(x => x.waveDir).filter(x => x != null), 'BOIAS SIMCOSTA', 'SiMCosta');
      addD(obs.shipDay.map(x => x.waveDir).filter(x => x != null), 'SHIP FM 13-XI', 'SHIP');
      if (!dirs.length && obs.om.waveDirs.length) addD(obs.om.waveDirs, 'Open-Meteo Marine (Contingência)', 'OM Marine');
      if (dirs.length) {
        const dm = mediaVetorialCircularGrausV44(dirs);
        const desv = calcularDesvioDirecaoV44(angPrev, dm);
        const cls = desv <= dirCorretoMax ? 'CORRETO' : (desv <= dirAceitavelMax ? 'ACEITÁVEL' : 'INCORRETO');
        registros.push({ prazo, area: ar, sigla: 'OndD', parametro: 'Direção da Onda', previsto: f.slice(0, 120), prevRef: `Dir ${refDir}`, observado: `${grausParaCardealV44(dm)} [${dD.join(' | ')}]`, desvio: `${Math.round(desv)}°`, fonte: Array.from(new Set(fD)).join(' + '), classificacao: cls });
      } else {
        registros.push({ prazo, area: ar, sigla: 'OndD', parametro: 'Direção da Onda', previsto: f.slice(0, 120), prevRef: `Dir ${refDir}`, observado: 'Sem observação PNBOIA/SHIP/SiMCosta/OM Marine', desvio: '—', fonte: '—', classificacao: 'NÃO OBSERVADO' });
      }
    }

    // 4) OndH — Altura de Onda (Hs)
    const fSemDatasOnda = _v44LimparDatasDeFraseMeteoro(f);
    const hsM = [];
    const reHs = /(\d+[.,]\d+|\d+)\/(\d+[.,]\d+|\d+)/g;
    let mh;
    while ((mh = reHs.exec(fSemDatasOnda)) !== null) {
      const h1 = parseFloat(mh[1].replace(',', '.'));
      const h2 = parseFloat(mh[2].replace(',', '.'));
      if (Number.isFinite(h1) && Number.isFinite(h2) && h1 <= h2 && h2 <= 18) {
        hsM.push([h1, h2]);
      }
    }
    const vMin = hsM.length ? Math.min(...hsM.map(x => x[0])) : 1.0;
    const vMax = hsM.length ? Math.max(...hsM.map(x => x[1])) : 2.5;
    if (varsAtivas.OndH === false) {
      registros.push({ prazo, area: ar, sigla: 'OndH', parametro: 'Altura de Onda (Hs)', previsto: f.slice(0, 120), prevRef: `Hs ${vMin.toFixed(1)}-${vMax.toFixed(1)} m`, observado: `Desativada na FEID ${prazo}`, desvio: '—', fonte: `FEID ${prazo}`, classificacao: 'NÃO OBSERVADO' });
      return;
    }
    const ondas = []; const fO = []; const dO = [];
    const ch11O = obs.ch11Day.map(x => x.waveM).filter(x => x != null);
    if (ch11O.length) { ondas.push(...ch11O); fO.push('BOIAS PNBOIA (CH-11)'); dO.push(`PNBOIA: ${Math.max(...ch11O).toFixed(1)}m`); }
    const simO = obs.simDay.map(x => x.waveM).filter(x => x != null);
    if (simO.length) { ondas.push(...simO); fO.push('BOIAS SIMCOSTA'); dO.push(`SiMCosta: ${Math.max(...simO).toFixed(1)}m`); }
    const shpO = obs.shipDay.map(x => x.waveM).filter(x => x != null);
    if (shpO.length) { ondas.push(...shpO); fO.push('SHIP FM 13-XI (222)'); dO.push(`SHIP: ${Math.max(...shpO).toFixed(1)}m`); }
    if (!ondas.length && obs.om.waveM.length) {
      ondas.push(...obs.om.waveM); fO.push('Open-Meteo Marine (Contingência)'); dO.push(`OM Marine: ${Math.max(...obs.om.waveM).toFixed(1)}m`);
    }
    if (ondas.length) {
      const oMax = Math.max(...ondas);
      const dif = (oMax >= vMin && oMax <= vMax) ? 0 : (oMax < vMin ? vMin - oMax : oMax - vMax);
      const cls = dif <= ondaCorretoMax ? 'CORRETO' : (dif <= ondaAceitavelMax ? 'ACEITÁVEL' : 'INCORRETO');
      registros.push({ prazo, area: ar, sigla: 'OndH', parametro: 'Altura de Onda (Hs)', previsto: f.slice(0, 120), prevRef: `Hs ${vMin.toFixed(1)}-${vMax.toFixed(1)} m`, observado: `Máx ${oMax.toFixed(1)} m [${dO.join(' | ')}]`, desvio: `${dif.toFixed(1)} m`, fonte: Array.from(new Set(fO)).join(' + '), classificacao: cls });
    } else {
      registros.push({ prazo, area: ar, sigla: 'OndH', parametro: 'Altura de Onda (Hs)', previsto: f.slice(0, 120), prevRef: `Hs ${vMin.toFixed(1)}-${vMax.toFixed(1)} m`, observado: 'Sem observação PNBOIA/SHIP/SiMCosta/OM Marine', desvio: '—', fonte: '—', classificacao: 'NÃO OBSERVADO' });
    }
  };

  const _auditarVis = (f, ar) => {
    if (varsAtivas.Vis === false) {
      registros.push({ prazo, area: ar, sigla: 'Vis', parametro: 'Visibilidade', previsto: f.slice(0, 120), prevRef: `N/A (${prazo})`, observado: `Padrão FEID ${prazo} não avalia Visibilidade`, desvio: '—', fonte: `FEID ${prazo}`, classificacao: 'NÃO OBSERVADO' });
      return;
    }
    const obs = _v44ColetarObsDiaArea(ar, isoDate, ctx);
    const fUp = _v44Norm(f);
    const prevTipo = fUp.includes('BOA') ? 'BOA' : (fUp.includes('MODERADA') ? 'MODERADA' : 'RESTRITA');
    const obsVis = obs.metDay.map(x => x.visM).concat(obs.shipDay.map(x => x.visM)).filter(x => x != null);
    const det = [];
    let visMin = obsVis.length ? Math.min(...obsVis) : 10000;
    const temDados = obsVis.length > 0 || obs.om.precipMax >= 2.5 || obs.om.visMin != null;
    if (!temDados) {
      registros.push({ prazo, area: ar, sigla: 'Vis', parametro: 'Visibilidade', previsto: f.slice(0, 120), prevRef: prevTipo, observado: 'Sem observação METAR/SHIP/OM', desvio: '—', fonte: '—', classificacao: 'NÃO OBSERVADO' });
      return;
    }
    if (obsVis.length) det.push(`${obs.metDay.length ? 'METAR' : 'SHIP'} mín ${Math.round(Math.min(...obsVis))}m`);
    if (obs.om.visMin != null && !obsVis.length) { visMin = obs.om.visMin; det.push(`OM vis mín ${Math.round(obs.om.visMin)}m`); }
    if (obs.om.precipMax >= 2.5) { visMin = Math.min(visMin, 5000); det.push(`ERA5/OM precip ${obs.om.precipMax.toFixed(1)}mm/h`); }
    if (obs.om.cloudMax >= 85 && obs.om.tTdMin != null && obs.om.tTdMin <= 1.5) { visMin = Math.min(visMin, 3000); det.push('Risco nevoeiro (ERA5)'); }
    const obsTipo = visMin >= visBoaMin ? 'BOA' : (visMin >= visModMin ? 'MODERADA' : 'RESTRITA');
    const cond = /DURANTE\s+(?:AS\s+)?PANCADAS|NEVOA\s+UMIDA|NEVOEIRO/.test(fUp);
    let cls = 'INCORRETO', desv = `${prevTipo} vs ${obsTipo}`;
    if (prevTipo === obsTipo || cond) { cls = 'CORRETO'; if (cond && prevTipo !== obsTipo) desv = `${prevTipo} (Condicional)`; }
    else if ((prevTipo === 'BOA' && obsTipo === 'MODERADA') || (prevTipo === 'MODERADA' && obsTipo === 'BOA')) cls = 'ACEITÁVEL';
    const fonte = obsVis.length ? (obs.metDay.length ? 'METAR' : 'SHIP') : 'Open-Meteo (Contingência)';
    registros.push({ prazo, area: ar, sigla: 'Vis', parametro: 'Visibilidade', previsto: f.slice(0, 120), prevRef: prevTipo, observado: `${obsTipo} (${det.join(' | ')})`, desvio: desv, fonte, classificacao: cls });
  };

  const _auditarWW = (f, ar, omitido = false) => {
    if (varsAtivas.WW === false) {
      registros.push({ prazo, area: ar, sigla: 'WW', parametro: 'Tempo Presente', previsto: `Não aplicável (${prazo})`, prevRef: `N/A (${prazo})`, observado: `Padrão FEID ${prazo} não avalia Tempo Presente`, desvio: '—', fonte: `FEID ${prazo}`, classificacao: 'NÃO OBSERVADO' });
      return;
    }
    const obs = _v44ColetarObsDiaArea(ar, isoDate, ctx);
    const fenMet = [];
    obs.metDay.forEach(m => (m.fenomenos || []).forEach(fn => fenMet.push(fn)));
    const fenShip = [];
    obs.shipDay.forEach(s => (s.fenomenos || []).forEach(fn => fenShip.push(fn)));
    const visRestr = obs.metDay.some(m => m.visM != null && m.visM < 5000) || obs.shipDay.some(s => s.visM != null && s.visM < 5000);
    const temObsReaisWW = obs.metDay.length > 0 || obs.shipDay.length > 0;
    const chuvaOm = (!temObsReaisWW) && (obs.om.precipMax >= 1.0);
    const temDados = temObsReaisWW || obs.om.windKts.length > 0 || obs.om.precipMax > 0;
    if (!temDados) {
      registros.push({ prazo, area: ar, sigla: 'WW', parametro: 'Tempo Presente', previsto: omitido ? 'Omitido (Tempo Bom)' : f.slice(0, 120), prevRef: '—', observado: 'Sem observação METAR/SHIP/OM', desvio: '—', fonte: '—', classificacao: 'NÃO OBSERVADO' });
      return;
    }
    const fenSigMet = Array.from(new Set(fenMet.filter(fn => /RA|TS|SH|FG|DZ/.test(fn))));
    const fenSigShip = Array.from(new Set(fenShip.filter(fn => /RA|TS|SH|FG|DZ/.test(fn))));
    const fenSig = Array.from(new Set([...fenSigMet, ...fenSigShip]));
    const fonteWW = obs.metDay.length && obs.shipDay.length
      ? 'METAR + SHIP FM 13-XI (7ww)'
      : (obs.metDay.length ? 'METAR' : (obs.shipDay.length ? 'SHIP FM 13-XI (7ww)' : 'ERA5/Open-Meteo (Contingência)'));
    if (omitido) {
      const restr = Boolean(fenSig.length || visRestr || chuvaOm);
      const det = [];
      if (fenSigMet.length) det.push(`METAR: ${fenSigMet.join(', ')}`);
      if (fenSigShip.length) det.push(`SHIP (7ww): ${fenSigShip.join(', ')}`);
      if (visRestr) det.push('Vis < 5000m');
      if (chuvaOm) det.push(`ERA5/OM: ${obs.om.precipMax.toFixed(1)} mm/h`);
      registros.push({
        prazo, area: ar, sigla: 'WW', parametro: 'Tempo Presente',
        previsto: 'Omitido (Pressupõe Tempo Bom)', prevRef: 'Tempo Bom',
        observado: restr ? det.join(' | ') : 'Conforme (Tempo Bom)',
        desvio: restr ? 'Omissão de fenômeno significativo' : '0',
        fonte: fonteWW,
        classificacao: restr ? 'INCORRETO' : 'CORRETO'
      });
      return;
    }
    const fUp = _v44Norm(f);
    const temPrev = /PANCADAS|TROVOADAS|CHUVA|NEVOEIRO|NEVOA|CHUVISCO/.test(fUp);
    const houveObs = Boolean(fenSig.length || chuvaOm || obs.metDay.some(m => (m.fenomenos || []).some(fn => /BR|FG/.test(fn))) || fenShip.some(fn => /BR|FG/.test(fn)));
    const det = [];
    if (fenSigMet.length) det.push(`METAR: ${fenSigMet.join(', ')}`);
    if (fenSigShip.length) det.push(`SHIP (7ww): ${fenSigShip.join(', ')}`);
    if (chuvaOm) det.push(`ERA5/OM: ${obs.om.precipMax.toFixed(1)} mm/h`);
    let cls = 'CORRETO', desv = 'Confirmado';
    if (temPrev && !houveObs) { cls = 'ACEITÁVEL'; desv = 'Fenômeno isolado não captado'; }
    else if (!temPrev && houveObs) { cls = 'INCORRETO'; desv = 'Divergência observacional'; }
    registros.push({
      prazo, area: ar, sigla: 'WW', parametro: 'Tempo Presente',
      previsto: f.slice(0, 120), prevRef: temPrev ? 'Chuva/Fenômeno' : 'Tempo Bom',
      observado: det.length ? det.join(' | ') : 'Tempo Bom',
      desvio: desv,
      fonte: fonteWW,
      classificacao: cls
    });
  };

  linhas.forEach(l => {
    const up = _v44Norm(l);
    if (l.startsWith('=') || /^\d{1,2}\/\d{1,2}\/\d{2,4}/.test(l) || up === '24 HORAS' || up === '48 HORAS' || up.includes('PARTE TRES') || up.includes('PREVISAO DO TEMPO')) return;
    if ((up.startsWith('AREA') || up.startsWith('SUL DE 30') || up.startsWith('ENTRE 30') || up.startsWith('NORTE DE 25')) && !up.startsWith('AREA.')) {
      areaAtual = _v44IdentificarSubareaLinha(l, areaAtual);
      if (up !== 'AREA SUL OCEANICA') areasProc.add(areaAtual);
      return;
    }
    if (/PANCADAS|TROVOADAS|CHUVA|NEVOA|NEVOEIRO|LIMPO|POUCO NUBLADO|TEMPO BOM|CHUVISCO/.test(up)) areasComTempo.add(areaAtual);
    const frases = l.split(/\.(?:\s+|$)/).map(x => x.trim()).filter(Boolean);
    frases.forEach(f => {
      const fu = _v44Norm(f);
      if (fu.includes('ONDAS')) _auditarOnda(f, areaAtual);
      else if (_v44EhFraseVento(fu)) _auditarVento(f, areaAtual);
      else if (fu.includes('VISIBILIDADE')) _auditarVis(f, areaAtual);
      else if (/PANCADAS|TROVOADAS|CHUVA|NEVOA|NEVOEIRO|LIMPO|POUCO NUBLADO|CHUVISCO/.test(fu)) _auditarWW(f, areaAtual, false);
    });
  });

  // Áreas processadas sem frase explícita de WW
  areasProc.forEach(ar => {
    if (!areasComTempo.has(ar)) _auditarWW('', ar, true);
  });

  return registros;
}

function _v44CombinarConceitos(arr) {
  if (!arr || !arr.length) return 'N';
  if (arr.includes('I')) return 'I';
  if (arr.includes('A')) return 'A';
  if (arr.includes('C')) return 'C';
  return 'N';
}

function _v44ConsolidarRegistrosDiaPrazo(isoDate, prazo, registros, previsor, analista, fileId) {
  const ordem = ['ALFA', 'BRAVO', 'CHARLIE', 'DELTA', 'ECHO', 'FOXTROT', 'GOLF', 'HOTEL', 'SUL OCEÂNICA', 'NORTE OCEÂNICA'];
  const mapa = new Map();
  (registros || []).forEach(it => {
    const ar = _v44Norm(it.area);
    const chave = ar.includes('SUL OCEANICA') ? 'SUL OCEÂNICA' : (ar.includes('NORTE OCEANICA') ? 'NORTE OCEÂNICA' : it.area);
    if (!mapa.has(chave)) mapa.set(chave, []);
    mapa.get(chave).push(it);
  });

  const rows = [];
  ordem.forEach(ar => {
    const itens = mapa.get(ar);
    if (!itens || !itens.length) return;
    const listas = { WW: [], Vdd: [], Vff: [], OndD: [], OndH: [], Vis: [] };
    const melhorDet = {};
    const rank = { 'I': 3, 'A': 2, 'C': 1, 'N': 0 };
    itens.forEach(r => {
      const c = r.classificacao === 'INCORRETO' ? 'I' : (r.classificacao === 'ACEITÁVEL' ? 'A' : (r.classificacao === 'CORRETO' ? 'C' : 'N'));
      if (r.sigla in listas) {
        listas[r.sigla].push(c);
        if (!melhorDet[r.sigla] || rank[c] > rank[melhorDet[r.sigla]._c]) {
          melhorDet[r.sigla] = {
            sigla: r.sigla,
            parametro: r.parametro,
            previsto: r.previsto,
            prevRef: r.prevRef,
            observado: r.observado,
            desvio: r.desvio,
            fonte: r.fonte,
            classificacao: r.classificacao,
            _c: c
          };
        }
      }
    });
    const orderP = ['WW', 'Vdd', 'Vff', 'OndD', 'OndH', 'Vis'];
    const conc = {};
    const paramDetalhes = [];
    orderP.forEach(sg => {
      conc[sg] = _v44CombinarConceitos(listas[sg]);
      if (melhorDet[sg]) {
        const clean = { ...melhorDet[sg] };
        delete clean._c;
        paramDetalhes.push(clean);
      } else {
        const nomes = { WW: 'Tempo Presente', Vdd: 'Direção do Vento', Vff: 'Vento', OndD: 'Direção da Onda', OndH: 'Altura de Onda (Hs)', Vis: 'Visibilidade' };
        paramDetalhes.push({ sigla: sg, parametro: nomes[sg], previsto: '—', prevRef: '—', observado: 'Sem dado', desvio: '—', fonte: '—', classificacao: 'NÃO OBSERVADO' });
      }
    });
    const vals = orderP.map(sg => conc[sg]);
    const c = vals.filter(x => x === 'C').length;
    const a = vals.filter(x => x === 'A').length;
    const i = vals.filter(x => x === 'I').length;
    const n = vals.filter(x => x === 'N').length;
    const aval = c + a + i;
    const pctC = aval ? c / aval : 0;
    const pctA = aval ? a / aval : 0;
    const pctI = aval ? i / aval : 0;
    let veredito = 'NÃO OBSERVADO';
    if (aval > 0) {
      if ((pctC + pctA) >= 0.75 && pctC >= 0.5) veredito = 'CORRETO';
      else if ((pctC + pctA) >= 0.5) veredito = 'ACEITÁVEL';
      else veredito = 'INCORRETO';
    }
    rows.push({
      id: `${fileId}_${isoDate}_${prazo}_${ar}`.replace(/[^a-zA-Z0-9_\-]/g, '_'),
      data: isoDate,
      prazo,
      area: ar,
      previsao: orderP.map(sg => `${sg}:${conc[sg]}`).join(' | '),
      obsTexto: aval ? `C:${Math.round(pctC * 100)}% • A:${Math.round(pctA * 100)}% • I:${Math.round(pctI * 100)}%` : 'NÃO OBSERVADO',
      sgqC: c, sgqA: a, sgqI: i, sgqN: n,
      veredito,
      previsor: previsor || '—',
      previsorOrigem: (previsor && previsor !== '—') ? 'detalhe' : 'ausente',
      analista: analista || '—',
      paramDetalhes
    });
  });
  return rows;
}

async function auditarMesMeteoromarinhaColabV44(boletinsHidratados, periodo, ctx = {}) {
  // Mapeia boletins por data de emissão (priorizando 12Z sobre 00Z; desempate por tamanho de texto)
  const porData = new Map();
  (boletinsHidratados || []).forEach(b => {
    const dt = (typeof refDateEfetivoArquivoSMM === 'function' ? refDateEfetivoArquivoSMM(b) : String(b?.refDate || '').slice(0, 10));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return;
    if (!porData.has(dt)) {
      porData.set(dt, b);
      return;
    }
    const cur = porData.get(dt);
    const hNovo = _v44HoraBoletimMeteoro(b);
    const hCur = _v44HoraBoletimMeteoro(cur);
    if (hNovo > hCur || (hNovo === hCur && String(b.text || '').length > String(cur.text || '').length)) {
      porData.set(dt, b);
    }
  });

  // Indexa SHIP por (isoDate|area)
  const shipByDayArea = new Map();
  (ctx.shipList || []).forEach(s => {
    (s.areas || []).forEach(ar => {
      const k = `${s.isoDate}|${ar}`;
      if (!shipByDayArea.has(k)) shipByDayArea.set(k, []);
      shipByDayArea.get(k).push(s);
    });
  });
  const ctxFull = { ...ctx, shipByDayArea };

  const [yy, mm] = String(periodo).split('-').map(n => parseInt(n, 10));
  const ultDia = _v44UltimoDiaMes(yy, mm);
  const detDays = ctx.detalheMap || {};
  const allRows = [];
  const usedFilesSet = new Set();
  const sensores = { pnboiaCh11: 0, ship: 0, metar: 0, plataforma: 0, simcosta: 0, contingencia: 0, naoObs: 0 };
  const onDayProgress = typeof ctx.onDayProgress === 'function' ? ctx.onDayProgress : null;
  let cancelled = false;

  for (let d = 1; d <= ultDia; d++) {
    const cancelNow = (typeof estaComparacaoCanceladaSMM === 'function' && estaComparacaoCanceladaSMM(ctx.signal))
      || (typeof smmCompCancelRequested !== 'undefined' && smmCompCancelRequested)
      || Boolean(globalThis.smmCompCancelRequested)
      || Boolean(ctx.signal?.aborted);
    if (cancelNow) {
      cancelled = true;
      break;
    }
    const dtAlvo = new Date(Date.UTC(yy, mm - 1, d, 0, 0, 0));
    const isoAlvo = _v44FmtIsoDateUTC(dtAlvo);
    const isoD1 = _v44FmtIsoDateUTC(new Date(dtAlvo.getTime() - 86400000));
    const isoD2 = _v44FmtIsoDateUTC(new Date(dtAlvo.getTime() - 2 * 86400000));

    const bD1 = porData.get(isoD1);
    const bD2 = porData.get(isoD2);
    const bAlvo = porData.get(isoAlvo);

    const stdPrev = s => (typeof padronizarNomePrevisorSMM === 'function' ? padronizarNomePrevisorSMM(s) : s) || '—';
    const stdAn = s => (typeof padronizarNomeAnalistaSMM === 'function' ? padronizarNomeAnalistaSMM(s) : s) || '—';
    const anAlvo = stdAn(detDays[isoAlvo]?.analistaDia || detDays[isoAlvo]?.analistaNoite || detDays[isoD1]?.analistaDia || '—');
    const dayRows = [];

    // 24H (emitido D-1; fallback em bAlvo apenas se trouxer bloco explícito para dtAlvo)
    let txt24 = bD1 ? _v44ObterBloco24h(bD1.text, dtAlvo) : null;
    let src24 = bD1;
    if (!txt24 && bAlvo) { txt24 = _v44ObterBloco24h(bAlvo.text, dtAlvo, { strictDate: true }); src24 = bAlvo; }
    if (txt24) {
      usedFilesSet.add(src24.fileName);
      const prev24 = stdPrev(detDays[isoD1]?.previsor1 || detDays[isoAlvo]?.previsor1 || '—');
      const regs24 = _v44AuditarBlocoMeteoro(txt24, '24H', isoAlvo, ctxFull);
      regs24.forEach(r => _v44ContarSensor(r, sensores));
      const rows24 = _v44ConsolidarRegistrosDiaPrazo(isoAlvo, '24H', regs24, prev24, anAlvo, src24.id || 'mm');
      dayRows.push(...rows24);
      allRows.push(...rows24);
    }

    // 48H (emitido D-2)
    const txt48 = bD2 ? _v44ObterBloco48h(bD2.text, dtAlvo) : null;
    if (txt48) {
      usedFilesSet.add(bD2.fileName);
      const prev48 = stdPrev(detDays[isoD2]?.previsor1 || detDays[isoD1]?.previsor1 || '—');
      const regs48 = _v44AuditarBlocoMeteoro(txt48, '48H', isoAlvo, ctxFull);
      regs48.forEach(r => _v44ContarSensor(r, sensores));
      const rows48 = _v44ConsolidarRegistrosDiaPrazo(isoAlvo, '48H', regs48, prev48, anAlvo, bD2.id || 'mm');
      dayRows.push(...rows48);
      allRows.push(...rows48);
    }

    if (onDayProgress) {
      try {
        onDayProgress({ day: d, totalDays: ultDia, isoAlvo, newRows: dayRows, allRows, sensores });
      } catch (_) {}
    }
    if (typeof smmYieldMainThread === 'function') await smmYieldMainThread();
    else await new Promise(r => setTimeout(r, 0));
  }

  return { rows: allRows, usedFiles: Array.from(usedFilesSet), sensoresResumo: sensores, cancelled };
}

function _v44ContarSensor(reg, sensores) {
  if (!reg || reg.classificacao === 'NÃO OBSERVADO') { sensores.naoObs++; return; }
  const f = _v44Norm(reg.fonte);
  if (f.includes('PNBOIA') || f.includes('CH-11')) sensores.pnboiaCh11 = (sensores.pnboiaCh11 || 0) + 1;
  else if (f.includes('SHIP')) sensores.ship++;
  else if (f.includes('PLATAFORMA')) sensores.plataforma++;
  else if (f.includes('SIMCOSTA')) sensores.simcosta++;
  else if (f.includes('METAR')) sensores.metar++;
  else if (f.includes('OPEN-METEO') || f.includes('ERA5') || f.includes('CONTINGENCIA')) sensores.contingencia++;
}
