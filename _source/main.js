/* =========================================================
   Cortez Sorvetes — interações, vinheta, trilha e rastreamento
   Sem dependências externas.
   ========================================================= */
(() => {
  'use strict';

  const C = window.CORTEZ_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const store = {
    get(k, s = localStorage) { try { return s.getItem(k); } catch (e) { return null; } },
    set(k, v, s = localStorage) { try { s.setItem(k, v); } catch (e) { /* modo privado */ } }
  };

  /* ---------------------------------------------------------
     1. UTMs (primeiro toque da sessão)
  --------------------------------------------------------- */
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'];
  const utm = (() => {
    let saved = null;
    try { saved = JSON.parse(store.get('cz_utm', sessionStorage) || 'null'); } catch (e) { saved = null; }
    const p = new URLSearchParams(location.search);
    const found = {};
    UTM_KEYS.forEach(k => { const v = p.get(k); if (v) found[k] = v.slice(0, 100); });
    if (Object.keys(found).length && !saved) { saved = found; store.set('cz_utm', JSON.stringify(found), sessionStorage); }
    return saved || {};
  })();
  const utmNote = () => {
    const parts = [utm.utm_source, utm.utm_medium, utm.utm_campaign].filter(Boolean);
    return parts.length ? `\n\n(origem: ${parts.join(' / ')})` : '';
  };

  /* ---------------------------------------------------------
     2. Consentimento (LGPD) + carregamento de tags
  --------------------------------------------------------- */
  const CK = 'cz_consent_v1';
  const loaded = { gtm: false, gtag: false, fbq: false };
  const readConsent = () => { try { return JSON.parse(store.get(CK) || 'null'); } catch (e) { return null; } };

  function injectScript(src) {
    const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); return s;
  }
  function loadTags(c) {
    if (C.gtmId && !loaded.gtm) {
      loaded.gtm = true;
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      injectScript('https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(C.gtmId));
    }
    const gtagId = (c.analytics && C.ga4Id) || (c.marketing && C.googleAdsId);
    if (gtagId && !loaded.gtag) {
      loaded.gtag = true;
      injectScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gtagId));
      window.gtag('js', new Date());
    }
    if (loaded.gtag) {
      if (c.analytics && C.ga4Id && !loaded.ga4) { loaded.ga4 = true; window.gtag('config', C.ga4Id, utm.utm_source ? { campaign_source: utm.utm_source } : {}); }
      if (c.marketing && C.googleAdsId && !loaded.ads) { loaded.ads = true; window.gtag('config', C.googleAdsId); }
    }
    if (c.marketing && C.metaPixelId && !loaded.fbq) {
      loaded.fbq = true;
      /* Meta Pixel base code */
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', C.metaPixelId);
      window.fbq('track', 'PageView');
    }
  }
  function applyConsent(c, save) {
    window.gtag('consent', 'update', {
      analytics_storage: c.analytics ? 'granted' : 'denied',
      ad_storage: c.marketing ? 'granted' : 'denied',
      ad_user_data: c.marketing ? 'granted' : 'denied',
      ad_personalization: c.marketing ? 'granted' : 'denied'
    });
    if (save) store.set(CK, JSON.stringify({ analytics: !!c.analytics, marketing: !!c.marketing, ts: new Date().toISOString() }));
    window.dataLayer.push({ event: 'consent_update', consent_analytics: !!c.analytics, consent_marketing: !!c.marketing });
    loadTags(c);
  }

  function track(name, params = {}) {
    const payload = Object.assign({}, params, utm);
    window.dataLayer.push(Object.assign({ event: name }, payload));
    if (loaded.gtag) window.gtag('event', name, params);
    if (loaded.fbq && window.fbq) {
      if (name === 'generate_lead') window.fbq('track', 'Lead', { content_name: params.interest || 'formulario' });
      else if (name === 'click_whatsapp' || name === 'click_phone') window.fbq('track', 'Contact');
      else if (name === 'click_ifood') window.fbq('trackCustom', 'ClickIfood');
    }
    if (name === 'generate_lead' && loaded.ads && C.googleAdsLeadLabel) {
      window.gtag('event', 'conversion', { send_to: C.googleAdsId + '/' + C.googleAdsLeadLabel });
    }
  }

  const cookie = $('#cookie');
  function openCookie(showPrefs) {
    const c = readConsent() || {};
    $('#ck_an').checked = !!c.analytics; $('#ck_mk').checked = !!c.marketing;
    $('#cookieForm').hidden = !showPrefs;
    $('#ckPrefs').setAttribute('aria-expanded', String(!!showPrefs));
    $('#ckPrefs').textContent = showPrefs ? 'Salvar escolhas' : 'Personalizar';
    cookie.hidden = false;
  }
  function closeCookie() { cookie.hidden = true; }
  $('#ckAll').addEventListener('click', () => { applyConsent({ analytics: true, marketing: true }, true); closeCookie(); });
  $('#ckNeeded').addEventListener('click', () => { applyConsent({ analytics: false, marketing: false }, true); closeCookie(); });
  $('#ckPrefs').addEventListener('click', () => {
    if ($('#cookieForm').hidden) { openCookie(true); $('#ck_an').focus(); return; }
    applyConsent({ analytics: $('#ck_an').checked, marketing: $('#ck_mk').checked }, true); closeCookie();
  });
  $$('[data-cookie-open]').forEach(b => b.addEventListener('click', () => { openCookie(true); $('#ck_an').focus(); }));
  const existing = readConsent();
  if (existing) applyConsent(existing, false);

  /* ---------------------------------------------------------
     3. Links de WhatsApp / iFood + eventos de clique
  --------------------------------------------------------- */
  const waUrl = (text) => `https://wa.me/${C.whatsapp || '5584991212626'}?text=${encodeURIComponent(text)}`;
  function setWa(a) {
    const product = a.dataset.product;
    const text = product
      ? `Olá, Cortez Sorvetes! Vim pelo site e quero pedir: ${product}.`
      : (C.defaultMessage || 'Olá, Cortez Sorvetes! Vim pelo site e quero fazer um pedido.');
    a.href = waUrl(text + utmNote());
  }
  $$('[data-wa]').forEach(setWa);
  if (C.ifoodUrl) $$('[data-ifood]').forEach(a => { a.href = C.ifoodUrl; });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-track]');
    if (!a) return;
    track(a.dataset.track, { location: a.dataset.loc || '', product: a.dataset.product || '' });
  });

  /* ---------------------------------------------------------
     5. Texto dividido em letras
  --------------------------------------------------------- */
  $$('[data-split]').forEach(el => {
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    el.setAttribute('aria-label', label);
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
            Array.from(part).forEach(ch => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; s.style.setProperty('--i', i++); w.appendChild(s); });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) { n.setAttribute('aria-hidden', 'true'); walk(n); }
      });
    };
    walk(el);
  });

  /* ---------------------------------------------------------
     6. Revelação por scroll
  --------------------------------------------------------- */
  const hero = $('.hero');
  const revealEls = $$('[data-reveal], [data-split]').filter(el => !hero.contains(el));
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .08 });
    revealEls.forEach(el => io.observe(el));
  } else revealEls.forEach(el => el.classList.add('is-in'));

  function siteReady() {
    if (document.body.classList.contains('site-ready')) return;
    document.body.classList.add('site-ready');
    $$('[data-reveal]', hero).forEach(el => el.classList.add('is-in'));
    if (!readConsent()) {
      let shown = false;
      const showCookie = () => { if (!shown) { shown = true; setTimeout(() => openCookie(false), 900); } };
      if (document.documentElement.classList.contains('hero-anim')) { document.addEventListener('cz:hero-end', showCookie, { once: true }); setTimeout(showCookie, 12000); }
      else showCookie();
    }
  }

  /* ---------------------------------------------------------
     9. Header, menu móvel, link ativo, CTA fixo
  --------------------------------------------------------- */
  const header = $('#header'), menuBtn = $('#menuBtn'), mnav = $('#mobileNav'), sticky = $('#stickyCta');
  let lastY = scrollY;
  function setMenu(open) {
    mnav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    document.body.style.overflow = open ? 'hidden' : '';
    header.classList.remove('is-hidden');
    if (open) setTimeout(() => mnav.focus({ preventScroll: true }), 50); else menuBtn.focus({ preventScroll: true });
  }
  menuBtn.addEventListener('click', () => setMenu(!mnav.classList.contains('is-open')));
  $$('a', mnav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => {
    if (!mnav.classList.contains('is-open')) return;
    if (e.key === 'Escape') setMenu(false);
    if (e.key === 'Tab') {
      const f = [menuBtn, ...$$('a', mnav)], i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  const navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    const so = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.forEach(a => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + e.target.id)));
    }), { rootMargin: '-45% 0px -50% 0px' });
    ['produtos', 'sabores', 'drinks', 'distribuidor', 'onde-estamos'].forEach(id => { const s = document.getElementById(id); s && so.observe(s); });
    new IntersectionObserver(([e]) => sticky.classList.toggle('show', !e.isIntersecting && document.body.classList.contains('site-ready'))).observe(hero);
  }

  /* ---------------------------------------------------------
     10. Parallax (scroll + mouse no hero)
  --------------------------------------------------------- */
  const pxEls = $$('[data-parallax]'), depthEls = $$('[data-depth]');
  let mx = 0, my = 0, ticking = false;
  function onScrollFrame() {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    header.classList.toggle('is-scrolled', y > 40);
    if (!mnav.classList.contains('is-open')) header.classList.toggle('is-hidden', y > 700 && y > lastY + 4);
    if (y < lastY - 4 || y < 700) header.classList.remove('is-hidden');
    lastY = y;
    if (reduced) return;
    pxEls.forEach(el => {
      const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      const f = parseFloat(el.dataset.parallax) || 0;
      el.style.translate = `0 ${((r.top + r.height / 2 - vh / 2) * f).toFixed(1)}px`;
    });
    if (y < vh * 1.2) depthEls.forEach(el => {
      const d = parseFloat(el.dataset.depth) || 0;
      el.style.translate = `${(mx * d * 14).toFixed(1)}px ${(my * d * 14 - y * d * .12).toFixed(1)}px`;
    });
  }
  const requestTick = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScrollFrame); } };
  addEventListener('scroll', requestTick, { passive: true });
  addEventListener('resize', requestTick);
  if (finePointer && !reduced) hero.addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; requestTick(); });
  onScrollFrame();

  /* ---------------------------------------------------------
     11. Cards com inclinação 3D
  --------------------------------------------------------- */
  if (finePointer && !reduced) $$('[data-tilt]').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`); card.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`);
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });

  /* ---------------------------------------------------------
     13. Seletor de sabores
  --------------------------------------------------------- */
  const flavorBtns = $$('.flavor-btn');
  const popBody = $('#popBody'), popRing = $('#popRing'), popName = $('#popName'), popEmoji = $('#popEmoji'), popSvg = $('#popSvg');
  const flavorCta = $('#flavorCta'), flavorCtaText = $('#flavorCtaText'), live = $('#flavorLive');
  function selectFlavor(btn, user) {
    flavorBtns.forEach(b => { const on = b === btn; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    const name = btn.dataset.flavor, color = getComputedStyle(btn).getPropertyValue('--fc').trim();
    popBody.setAttribute('fill', color); popRing.style.setProperty('--pc', color);
    popName.textContent = name;
    popEmoji.style.transform = 'scale(0) rotate(-30deg)';
    setTimeout(() => { popEmoji.src = `assets/img/${btn.dataset.emoji}.webp`; popEmoji.style.transform = 'scale(1) rotate(8deg)'; }, 180);
    flavorCta.dataset.product = `Picolé de gelo sabor ${name}`; setWa(flavorCta);
    flavorCtaText.textContent = `Quero picolé de ${name}`;
    if (user) {
      live.textContent = `Sabor selecionado: ${name}`;
      popSvg.classList.remove('wiggle'); void popSvg.getBoundingClientRect(); popSvg.classList.add('wiggle');
      track('select_flavor', { flavor: name });
    }
  }
  flavorBtns.forEach((b, i) => {
    b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
    b.addEventListener('click', () => selectFlavor(b, true));
    b.addEventListener('keydown', e => {
      const map = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(e.key in map)) return; e.preventDefault();
      const n = flavorBtns[(i + map[e.key] + flavorBtns.length) % flavorBtns.length]; n.focus(); selectFlavor(n, true);
    });
  });
  selectFlavor(flavorBtns[0], false);

  /* ---------------------------------------------------------
     14. Galeria + lightbox
  --------------------------------------------------------- */
  const track_ = $('#gTrack'), items = $$('.g-item', track_), lb = $('#lightbox'), lbImg = $('#lbImg');
  let lbIndex = 0;
  const stepW = () => (items[0] ? items[0].getBoundingClientRect().width + 18 : 300);
  $('#gPrev').addEventListener('click', () => track_.scrollBy({ left: -stepW(), behavior: reduced ? 'auto' : 'smooth' }));
  $('#gNext').addEventListener('click', () => track_.scrollBy({ left: stepW(), behavior: reduced ? 'auto' : 'smooth' }));
  track_.addEventListener('keydown', e => {
    if (e.target !== track_) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); track_.scrollBy({ left: stepW() }); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); track_.scrollBy({ left: -stepW() }); }
  });
  function showLb(i) {
    lbIndex = (i + items.length) % items.length;
    const im = $('img', items[lbIndex]); lbImg.src = items[lbIndex].dataset.full; lbImg.alt = im.alt;
  }
  items.forEach((it, i) => it.addEventListener('click', () => {
    showLb(i);
    if (typeof lb.showModal === 'function') lb.showModal(); else lb.setAttribute('open', '');
    track('view_gallery', { item: $('img', it).alt });
  }));
  $('#lbClose').addEventListener('click', () => lb.close());
  $('#lbPrev').addEventListener('click', () => showLb(lbIndex - 1));
  $('#lbNext').addEventListener('click', () => showLb(lbIndex + 1));
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') showLb(lbIndex - 1); if (e.key === 'ArrowRight') showLb(lbIndex + 1); });
  lb.addEventListener('close', () => items[lbIndex] && items[lbIndex].focus());

  /* ---------------------------------------------------------
     15. Aberto agora? (fuso de Macaíba)
  --------------------------------------------------------- */
  const DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  function openStatus() {
    const h = C.hours || { open: 7, close: 17, days: [1, 2, 3, 4, 5, 6] };
    let wd, hr, mn;
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: C.timezone || 'America/Fortaleza', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      const get = t => (parts.find(p => p.type === t) || {}).value;
      wd = DAYS[get('weekday')]; hr = +get('hour') % 24; mn = +get('minute');
    } catch (e) { const d = new Date(); wd = d.getDay(); hr = d.getHours(); mn = d.getMinutes(); }
    const isDay = h.days.includes(wd), now = hr + mn / 60, open = isDay && now >= h.open && now < h.close;
    let msg;
    if (open) msg = `Aberto agora · até ${h.close}h`;
    else if (isDay && now < h.open) msg = `Fechado agora · abre hoje às ${h.open}h`;
    else { let n = (wd + 1) % 7, k = 1; while (!h.days.includes(n) && k < 7) { n = (n + 1) % 7; k++; } msg = `Fechado agora · abre ${k === 1 ? 'amanhã' : ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][n]} às ${h.open}h`; }
    $$('[data-open-dot]').forEach(d => d.classList.toggle('open', open));
    $$('[data-open-text]').forEach(t => { t.textContent = msg; });
    const badge = $('#statusBadge'); badge.classList.toggle('open', open);
    $('#statusText').textContent = msg;
    badge.title = 'Status pelo horário padrão; feriados não são considerados.';
  }
  openStatus(); setInterval(openStatus, 60000);

  /* ---------------------------------------------------------
     16. Mapa sob demanda
  --------------------------------------------------------- */
  $('#loadMap').addEventListener('click', () => {
    const box = $('#mapBox');
    const f = document.createElement('iframe');
    f.title = 'Mapa da fábrica Cortez Sorvetes em Macaíba – RN';
    f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    f.src = 'https://www.google.com/maps?q=' + encodeURIComponent('Rua Professor Paulo Mesquita, 94, Centro, Macaíba - RN, 59280-000') + '&output=embed';
    box.appendChild(f); $('.map-inner', box).remove();
    track('load_map');
  });

  /* ---------------------------------------------------------
     17. Formulário de lead → WhatsApp
  --------------------------------------------------------- */
  const form = $('#leadForm'), statusEl = $('#formStatus'), tel = $('#f_tel');
  const clean = (v, max) => String(v || '').replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  tel.addEventListener('input', () => {
    let d = tel.value.replace(/\D/g, '').slice(0, 11), out = d;
    if (d.length > 2) out = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) out = d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    tel.value = out;
  });
  const rules = {
    f_nome: v => clean(v, 80).length >= 2,
    f_tel: v => { const d = v.replace(/\D/g, ''); return d.length === 10 || d.length === 11; },
    f_cidade: v => clean(v, 60).length >= 2,
    f_interesse: v => !!v,
    f_lgpd: (v, el) => el.checked
  };
  function validate(el) {
    const ok = rules[el.id] ? rules[el.id](el.value, el) : true;
    const field = el.closest('.field');
    if (ok) { field.removeAttribute('data-invalid'); el.removeAttribute('aria-invalid'); } else { field.setAttribute('data-invalid', ''); el.setAttribute('aria-invalid', 'true'); }
    return ok;
  }
  Object.keys(rules).forEach(id => { const el = document.getElementById(id); el.addEventListener('blur', () => { if (el.value || el.type === 'checkbox') validate(el); }); el.addEventListener('change', () => validate(el)); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    statusEl.className = 'form-status'; statusEl.textContent = '';
    if ($('#f_site').value) return; // honeypot (robôs)
    const els = Object.keys(rules).map(id => document.getElementById(id));
    const bad = els.filter(el => !validate(el));
    if (bad.length) { bad[0].focus(); statusEl.className = 'form-status bad'; statusEl.textContent = 'Confira os campos destacados.'; return; }
    const fd = new FormData(form);
    const msg = [
      'Olá, Cortez Sorvetes! Vim pelo site.',
      `*Nome:* ${clean(fd.get('nome'), 80)}`,
      `*WhatsApp:* ${clean(fd.get('telefone'), 20)}`,
      `*Cidade:* ${clean(fd.get('cidade'), 60)}`,
      `*Interesse:* ${clean(fd.get('interesse'), 60)}`,
      clean(fd.get('mensagem'), 600) ? `*Mensagem:* ${clean(fd.get('mensagem'), 600)}` : ''
    ].filter(Boolean).join('\n') + utmNote();
    const url = waUrl(msg);
    track('generate_lead', { interest: clean(fd.get('interesse'), 60), method: 'whatsapp_form' });
    const w = window.open(url, '_blank');
    if (w) { try { w.opener = null; } catch (err) { /* ok */ } } else location.href = url;
    statusEl.className = 'form-status ok';
    statusEl.innerHTML = 'Pronto! Abrimos o WhatsApp com sua mensagem. Se não abriu, <a href="' + url.replace(/"/g, '&quot;') + '" target="_blank" rel="noopener">toque aqui</a>.';
    form.reset();
  });

  /* ---------------------------------------------------------
     18. Diversos
  --------------------------------------------------------- */
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
  window.CORTEZ = { track };

  (window.CZ_INTRO || Promise.resolve()).then(siteReady);
})();
