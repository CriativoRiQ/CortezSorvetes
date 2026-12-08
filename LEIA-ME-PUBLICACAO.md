# Cortez Sorvetes — Landing page

Site estático (HTML/CSS/JS puro, sem build). Basta enviar o conteúdo desta pasta para a raiz do domínio.

## Estrutura
- `index.html` — landing page (vinheta, trilha, seções, formulário, LGPD)
- `politica-de-privacidade.html`, `404.html`
- `assets/css/style.css`, `assets/js/main.js`, `assets/js/config.js` (IDs e links)
- `assets/img/` — logo vetorial, lettering, recortes e artes (WebP)
- `robots.txt`, `sitemap.xml`, `site.webmanifest`, favicons
- `.htaccess` (Apache: HTTPS, www, cache, compressão, cabeçalhos de segurança, 404) e `_headers` (Netlify/Cloudflare Pages)

## Pendências que dependem do cliente / acessos externos
1. **Domínio**: o site usa `https://www.cortezsorvetes.com.br` como provisório em canonical, Open Graph, JSON-LD, robots e sitemap. Trocar pelo domínio real (buscar/substituir) e, se for sem `www`, ajustar o `.htaccess`.
2. **Hospedagem + HTTPS**: ativar SSL (Let's Encrypt) no painel da hospedagem; o `.htaccess` já força HTTPS.
3. **iFood**: preencher `ifoodUrl` em `assets/js/config.js` com o link direto da loja. Hoje os botões abrem a busca "Cortez Sorvetes" no iFood.
4. **Rastreamento**: preencher `gtmId` **ou** `ga4Id`/`googleAdsId`/`googleAdsLeadLabel`/`metaPixelId` em `config.js`. Nada é carregado sem ID e sem consentimento (Consent Mode v2 já configurado).
   Eventos enviados ao `dataLayer`: `click_whatsapp`, `click_ifood`, `click_phone`, `click_directions`, `generate_lead`, `select_flavor`, `view_gallery`, `load_map`, `sound_toggle`, `intro_end`, `consent_update` (com UTMs da sessão).
5. **Segundo telefone**: a arte mostra "(84) 9 934.0347", que tem 8 dígitos após o DDD (celular exige 9). Ficou fora do site até o cliente confirmar o número correto.
6. **Instagram / redes**: o @ da Cortez não foi informado; incluir no rodapé quando confirmado.
7. **Depoimentos**: não havia avaliações reais no material; a seção de prova social usa apenas fatos das artes (24 anos, sabores, endereços). Incluir depoimentos reais (ex.: Google) quando disponíveis.
8. **Search Console / Business Profile**: enviar o sitemap e vincular o Perfil da Empresa no Google após publicar.
9. **Validação final em produção**: rodar PageSpeed Insights e teste de rich results no domínio definitivo.

## Arquivos de código
- O site usa as versões minificadas `assets/css/style.min.css` e `assets/js/app.min.js` (topo animado + interações num só arquivo).
- Os originais editáveis ficam em `_source/` (bloqueados para o público pelo `.htaccess` e pelo `robots.txt`). Depois de editar, gere de novo os minificados (ex.: `esbuild style.css --minify`) e aumente o `?v=` no `index.html` para os navegadores baixarem a versão nova.
- `assets/js/config.js` continua separado para preencher os IDs (GA4, GTM, Pixel, Ads) e o link do iFood.
