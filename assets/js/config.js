/* =========================================================
   CONFIGURAÇÃO — Cortez Sorvetes
   Preencha os IDs reais antes de publicar. Campos vazios = recurso desligado
   (nenhum script de terceiros é carregado sem ID e sem consentimento).
   ========================================================= */
window.CORTEZ_CONFIG = {
  siteUrl: 'https://www.cortezsorvetes.com.br',   // PENDENTE: confirmar domínio final

  whatsapp: '5584991212626',                      // (84) 9 9121-2626 — das artes oficiais
  defaultMessage: 'Olá, Cortez Sorvetes! Vim pelo site e quero fazer um pedido.',

  // PENDENTE: link direto da loja no iFood (ex.: https://www.ifood.com.br/delivery/macaiba-rn/...)
  // Enquanto vazio, os botões levam à busca "Cortez Sorvetes" no iFood.
  ifoodUrl: '',

  // Marketing / rastreamento — PENDENTE: IDs reais da conta do cliente
  gtmId: '',              // ex.: 'GTM-XXXXXXX'  (se usar GTM, configure GA4/Ads/Pixel dentro dele e deixe os campos abaixo vazios)
  ga4Id: '',              // ex.: 'G-XXXXXXXXXX'
  googleAdsId: '',        // ex.: 'AW-XXXXXXXXX'
  googleAdsLeadLabel: '', // rótulo da conversão de lead, ex.: 'AbCdEfGhIj'
  metaPixelId: '',        // ex.: '123456789012345'

  // Funcionamento (fuso de Macaíba/RN = UTC-3, sem horário de verão)
  timezone: 'America/Fortaleza',
  hours: { open: 7, close: 17, days: [1, 2, 3, 4, 5, 6] } // 0 = domingo
};
