/* =========================================================
   Cortez Sorvetes — topo animado (≈8 s)
   Bolas de sorvete caem e empilham na casquinha, a torre balança,
   as bolas voam, entra o texto e termina na logo + chamadas de pedido.
   ========================================================= */
(() => {
  'use strict';
  window.CZ_INTRO = Promise.resolve();
  const root = document.querySelector('.cz-hero');
  if (!root) return;

  const html = document.documentElement;
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => Array.from(root.querySelectorAll(s));
  const world = $('.ci-world'), tower = $('.ci-tower'), coneEl = $('.ci-cone');
  const t1 = $('.ci-t1'), t2 = $('.ci-t2'), fx = $('.ci-fx'), logo = $('.ci-logo');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  let timers = [], anims = [], scoops = [], running = false;
  const at = (s, fn) => timers.push(setTimeout(fn, s * 1000));
  const anim = (el, kf, opt) => { const a = el.animate(kf, opt); anims.push(a); return a; };

  /* ---------- Desenhos ---------- */
  const FLAVORS = ['#F6A3B8', '#FFF0C7', '#FBC74C', '#C9A6EC', '#A9E3BC', '#8FD6F7', '#F7A6D6'];
  const SPR = ['#FBC74C', '#F9A72B', '#E3262D', '#63CDF4', '#ffffff', '#8BD14A', '#E6197E'];
  function scoopSVG(color, seed) {
    let spr = '';
    for (let i = 0; i < 9; i++) {
      const x = 40 + ((seed * 37 + i * 53) % 120), y = 26 + ((seed * 19 + i * 29) % 70), r = (seed * 31 + i * 47) % 180;
      spr += `<rect x="${x}" y="${y}" width="12" height="4.4" rx="2.2" fill="${SPR[(seed + i) % SPR.length]}" transform="rotate(${r} ${x + 6} ${y + 2})"/>`;
    }
    return `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path fill="${color}" d="M18 104C16 44 58 8 100 8s84 36 82 96c2 12-8 20-18 16-6 14-22 16-28 4-10 8-22 6-28-2-6 22-26 22-28 0-10 8-26 6-30-4-12 8-30 2-30-10Z"/>
      <path fill="#000" opacity=".09" d="M18 104c0 12 18 18 30 10 4 10 20 12 30 4 2 22 22 22 28 0 6 8 18 10 28 2 6 12 22 10 28-4 10 4 20-4 18-16-6 8-18 8-26 2-30 10-90 10-120-4-6-4-12 0-16 6Z"/>
      <ellipse cx="72" cy="44" rx="24" ry="14" fill="#fff" opacity=".45" transform="rotate(-24 72 44)"/>
      ${spr}</svg>`;
  }
  coneEl.innerHTML = `<svg viewBox="0 0 200 270" aria-hidden="true">
      <defs><clipPath id="ciConeClip"><path d="M14 22h172L100 268Z"/></clipPath></defs>
      <path d="M14 22h172L100 268Z" fill="#EDB067"/>
      <g clip-path="url(#ciConeClip)" stroke="#C98638" stroke-width="5" opacity=".75">
        ${Array.from({ length: 9 }, (_, i) => `<path d="M${-60 + i * 36} 0l140 280"/><path d="M${260 - i * 36} 0l-140 280"/>`).join('')}
      </g>
      <rect x="6" y="6" width="188" height="30" rx="15" fill="#F4C27C"/>
      <rect x="6" y="24" width="188" height="12" rx="6" fill="#D99543" opacity=".5"/></svg>`;

  /* ---------- Medidas (relativas à seção) ---------- */
  let W, H, S, STEP, coneTop, baseY;
  function measure() {
    W = root.clientWidth; H = root.clientHeight;
    S = Math.min(H * 0.3, W * 0.5);
    STEP = S * 0.5;
    coneTop = H * 0.84;
    baseY = coneTop + S * 0.05;
    root.style.setProperty('--S', S + 'px');
    root.style.setProperty('--coneW', S * 0.86 + 'px');
    root.style.setProperty('--coneTop', coneTop + 'px');
    scoops.forEach((s, i) => { s.style.top = slotY(i) + 'px'; });
  }
  const slotY = (i) => baseY - S * 0.62 - i * STEP;

  /* ---------- Texto letra a letra ---------- */
  $$('[data-letters]').forEach(el => {
    const txt = el.textContent; el.textContent = '';
    let i = 0;
    txt.split(' ').forEach((word, wi) => {
      if (wi) el.appendChild(document.createTextNode(' '));
      const w = document.createElement('span'); w.className = 'ci-w';
      Array.from(word).forEach(ch => { const s = document.createElement('span'); s.className = 'ci-ch'; s.textContent = ch; s.style.setProperty('--i', i++); w.appendChild(s); });
      el.appendChild(w);
    });
  });
  const show = (el) => el.classList.add('in');

  /* ---------- Bolas ---------- */
  function buildScoops() {
    scoops.forEach(s => s.remove()); scoops = [];
    for (let i = 0; i < 6; i++) {
      const d = document.createElement('div'); d.className = 'ci-scoop';
      d.innerHTML = scoopSVG(FLAVORS[i % FLAVORS.length], i + 2);
      d.style.zIndex = 10 + i; d.style.opacity = '0'; d.style.top = slotY(i) + 'px';
      tower.appendChild(d); scoops.push(d);
    }
  }
  let worldY = 0;
  function follow(n) {
    const target = Math.max(0, H * 0.12 - slotY(n - 1));
    anim(world, [{ transform: `translateY(${worldY}px)` }, { transform: `translateY(${target}px)` }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
    worldY = target;
  }
  function drop(i) {
    const s = scoops[i]; s.style.opacity = '1';
    anim(s, [
      { transform: `translateY(${-H * 1.1 - worldY}px) rotate(${rand(-14, 14)}deg)`, filter: 'blur(3px)' },
      { transform: 'translateY(0) rotate(0)', filter: 'blur(0)' }
    ], { duration: 360, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' }).onfinish = () => {
      if (!running) return;
      anim(s, [{ transform: 'scale(1.12,.82)' }, { transform: 'scale(.96,1.06)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
      follow(i + 1);
    };
  }
  function sprinkles(n, ox, oy, spread) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = 'ci-spr';
      p.style.background = SPR[i % SPR.length]; p.style.left = ox + 'px'; p.style.top = oy + 'px';
      fx.appendChild(p);
      const a = rand(0, Math.PI * 2), d = rand(spread * .3, spread), x = Math.cos(a) * d, y = Math.sin(a) * d * .7;
      anim(p, [
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${x}px,${y}px) rotate(${rand(-360, 360)}deg)`, opacity: 1, offset: .45 },
        { transform: `translate(${x * 1.15}px,${y + H * .55}px) rotate(${rand(-720, 720)}deg)`, opacity: 0 }
      ], { duration: rand(1400, 2400), easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).onfinish = () => p.remove();
    }
  }

  /* ---------- Estados ---------- */
  function clearAll() {
    timers.forEach(clearTimeout); timers = [];
    anims.forEach(a => { try { a.cancel(); } catch (e) { /* ok */ } }); anims = [];
    fx.innerHTML = ''; worldY = 0;
  }
  function toEnd(instant) {
    running = false; clearAll();
    root.classList.remove('playing');
    root.classList.add('to-logo', 'ended');
    if (instant) root.classList.add('instant');
    show(logo);
    html.classList.remove('hero-anim');
    document.dispatchEvent(new Event('cz:hero-end'));
  }
  function play() {
    clearAll(); running = true;
    root.classList.remove('to-logo', 'ended', 'instant');
    [t1, t2, logo].forEach(el => el.classList.remove('in', 'out'));
    $$('.in').forEach(el => el.classList.remove('in'));
    measure(); buildScoops();
    html.classList.add('hero-anim');
    root.classList.add('playing');
    void root.offsetWidth;

    at(0.25, () => show(t1.querySelector('.ci-script')));
    at(0.6, () => show(t1.querySelector('.ci-caps')));
    [1.7, 2.0, 2.28, 2.54, 2.78, 3.0].forEach((t, i) => at(t, () => drop(i)));
    at(2.25, () => t1.classList.add('out'));
    at(3.35, () => anim(tower, [
      { transform: 'rotate(0)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(9deg)' }
    ], { duration: 700, easing: 'ease-in-out', fill: 'forwards' }));
    at(4.05, () => {
      scoops.slice(1).forEach((s, k) => {
        const dir = k % 2 ? 1 : -1;
        anim(s, [
          { transform: 'translate(0,0) rotate(0)', filter: 'blur(0)' },
          { transform: `translate(${dir * rand(W * .45, W * .8)}px,${rand(-H * .9, -H * .2)}px) rotate(${dir * rand(120, 320)}deg) scale(${rand(.8, 1.3)})`, filter: 'blur(6px)' }
        ], { duration: rand(650, 900), easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' });
      });
      anim(tower, [{ transform: 'rotate(9deg)' }, { transform: 'rotate(0)' }], { duration: 500, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'forwards' });
      anim(world, [{ transform: `translateY(${worldY}px)` }, { transform: 'translateY(0)' }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
      worldY = 0;
      sprinkles(W < 640 ? 26 : 44, W / 2, slotY(2), Math.min(W, H) * .55);
    });
    at(4.5, () => show(t2.querySelector('.r1')));
    at(4.8, () => show(t2.querySelector('.r2')));
    at(5.25, () => show(t2.querySelector('.r3')));
    at(5.8, () => show(t2.querySelector('.r5')));
    at(6.9, () => root.classList.add('to-logo'));
    at(7.15, () => show(logo));
    at(8.1, () => { running = false; root.classList.remove('playing'); root.classList.add('ended'); html.classList.remove('hero-anim'); document.dispatchEvent(new Event('cz:hero-end')); });
  }

  $('#ciSkip').addEventListener('click', () => toEnd(false));
  $('#ciReplay').addEventListener('click', play);
  addEventListener('resize', () => { if (running) measure(); });

  measure();
  if (reduced) { toEnd(true); return; }
  const fontReady = document.fonts && document.fonts.load ? Promise.race([
    Promise.all([document.fonts.load('400 40px Pacifico').catch(() => {}), document.fonts.load('400 40px Boogaloo').catch(() => {})]),
    new Promise(r => setTimeout(r, 800))
  ]) : Promise.resolve();
  html.classList.add('hero-anim');
  fontReady.catch(() => {}).then(() => requestAnimationFrame(play));
})();
