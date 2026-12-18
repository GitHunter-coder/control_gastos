/* Efectos visuales: fondo dinámico, partículas, hover interactivo y transiciones entre pasos.
   Todo es opcional: respeta "reducir movimiento" del sistema y tiene su propio interruptor. */
(() => {
  'use strict';
  const KEY = 'saludFinanciera.mov';
  const $ = id => document.getElementById(id);
  const rm = matchMedia('(prefers-reduced-motion:reduce)');
  const fino = matchMedia('(pointer:fine)');
  let pref = null; try { pref = localStorage.getItem(KEY); } catch (e) { }
  const movOn = () => pref ? pref === 'on' : !rm.matches;

  // Color de fondo según el bloque del cuestionario (índice = BLOQUES de app.js)
  const HUES = [226, 262, 330, 168, 28, 200, 290, 146];
  let hue = 226, hueMeta = 226;

  let fondo, cv, cx, top, tx, halo, W = 0, H = 0, dpr = 1;
  let ps = [], bs = [], raf = 0, activo = false;
  const mouse = { x: -999, y: -999, px: 0, py: 0, hx: 0, hy: 0 };

  /* ---------- Fondo ---------- */
  function crear() {
    if (fondo) return;
    fondo = document.createElement('div'); fondo.id = 'fondo'; fondo.setAttribute('aria-hidden', 'true');
    fondo.innerHTML = '<i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i><canvas id="fxBg"></canvas>';
    document.body.prepend(fondo);
    cv = fondo.querySelector('canvas'); cx = cv.getContext('2d');
    top = document.createElement('canvas'); top.id = 'fxTop'; top.setAttribute('aria-hidden', 'true'); document.body.appendChild(top); tx = top.getContext('2d');
    halo = document.createElement('div'); halo.id = 'halo'; halo.setAttribute('aria-hidden', 'true'); document.body.appendChild(halo);
    fondo.style.setProperty('--h', hue);
    medir();
  }
  function medir() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
    [cv, top].forEach(c => { c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px'; });
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); tx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(40, Math.max(14, W * H / 32000)));
    while (ps.length < n) ps.push(nuevaP(true));
    ps.length = n;
  }
  function nuevaP(random) {
    return { x: Math.random() * W, y: random ? Math.random() * H : H + 20, r: 2 + Math.random() * 5, vy: -(.12 + Math.random() * .35), vx: (Math.random() - .5) * .25, ph: Math.random() * 6.28, mon: Math.random() < .22, a: .18 + Math.random() * .3 };
  }
  const oscuro = () => { const t = document.documentElement.dataset.tema; return t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches); };

  function dibujarFondo(t) {
    cx.clearRect(0, 0, W, H);
    const l = oscuro() ? 68 : 56, h = hue;
    for (const p of ps) {
      p.ph += .01; p.x += p.vx + Math.sin(p.ph) * .25; p.y += p.vy;
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < 14000) { const d = Math.sqrt(d2) || 1, f = (1 - d / 118) * 2.2; p.x += dx / d * f; p.y += dy / d * f; }
      if (p.y < -20) Object.assign(p, nuevaP(false));
      if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
      cx.fillStyle = `hsla(${h + (p.r * 6)},75%,${l}%,${p.a})`;
      if (p.mon) { cx.font = `700 ${p.r * 3.4}px system-ui,sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('$', p.x, p.y); }
      else { cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill(); }
    }
  }
  function dibujarRafagas() {
    if (!bs.length) { if (top._sucio) { tx.clearRect(0, 0, W, H); top._sucio = false; } return; }
    top._sucio = true; tx.clearRect(0, 0, W, H);
    for (let i = bs.length - 1; i >= 0; i--) {
      const b = bs[i]; b.vy += .12; b.x += b.vx; b.y += b.vy; b.vx *= .985; b.life -= .016; b.rot += b.vr;
      if (b.life <= 0) { bs.splice(i, 1); continue; }
      tx.save(); tx.globalAlpha = Math.min(1, b.life * 1.6); tx.translate(b.x, b.y); tx.rotate(b.rot);
      tx.fillStyle = `hsl(${b.h},85%,${oscuro() ? 66 : 55}%)`;
      if (b.star) { tx.font = `${b.r * 3}px system-ui`; tx.textAlign = 'center'; tx.textBaseline = 'middle'; tx.fillText(b.star, 0, 0); }
      else tx.fillRect(-b.r, -b.r / 2, b.r * 2, b.r);
      tx.restore();
    }
  }
  function burst(x, y, n = 18) {
    if (!movOn() || !top) return;
    const est = ['✨', '💚', '🪙', '⭐'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = 2 + Math.random() * 5;
      bs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, r: 3 + Math.random() * 3, life: .8 + Math.random() * .7, rot: Math.random() * 6, vr: (Math.random() - .5) * .4, h: hue + Math.random() * 70 - 20, star: Math.random() < .3 ? est[i % est.length] : null });
    }
    if (bs.length > 220) bs.splice(0, bs.length - 220);
  }

  function tick(t) {
    raf = 0; if (!activo) return;
    if (Math.abs(hueMeta - hue) > .3) { hue += (hueMeta - hue) * .04; fondo.style.setProperty('--h', hue.toFixed(1)); }
    mouse.px += (mouse.x / W * 2 - 1 - mouse.px) * .06; mouse.py += (mouse.y / H * 2 - 1 - mouse.py) * .06;
    fondo.style.setProperty('--px', mouse.px.toFixed(3)); fondo.style.setProperty('--py', mouse.py.toFixed(3));
    if (fino.matches) {
      mouse.hx += (mouse.x - mouse.hx) * .12; mouse.hy += (mouse.y - mouse.hy) * .12;
      halo.style.transform = `translate3d(${mouse.hx - 190}px,${mouse.hy - 190}px,0)`;
    }
    dibujarFondo(t); dibujarRafagas();
    raf = requestAnimationFrame(tick);
  }
  function iniciar() { crear(); activo = true; if (!raf) raf = requestAnimationFrame(tick); }
  function parar() { activo = false; if (raf) cancelAnimationFrame(raf); raf = 0; if (cx) { cx.clearRect(0, 0, W, H); tx.clearRect(0, 0, W, H); } bs = []; }

  /* ---------- Hover: brillo, inclinación, imán ---------- */
  let previo = null, pend = null;
  const SEL_TILT = '.card,.kpi';
  function limpiarTilt(el) { if (!el) return; el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); el.style.setProperty('--ty', '0px'); }
  function alMover(e) {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (!movOn() || e.pointerType === 'touch') return;
    pend = e; if (pend._r) return; pend._r = 1;
    requestAnimationFrame(() => {
      const ev = pend; pend = null; if (!ev || !movOn()) return;
      const el = ev.target.closest && ev.target.closest('.card,.kpi,.qcard,.hero');
      if (el) {
        const r = el.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
        el.style.setProperty('--mx', x + 'px'); el.style.setProperty('--my', y + 'px');
        if (el.matches(SEL_TILT) && !ev.buttons) {
          el.style.setProperty('--ry', ((x / r.width - .5) * 5).toFixed(2) + 'deg');
          el.style.setProperty('--rx', ((.5 - y / r.height) * 4).toFixed(2) + 'deg');
          el.style.setProperty('--ty', '-3px');
        } else if (el.matches(SEL_TILT)) limpiarTilt(el);
      }
      if (previo && previo !== el) limpiarTilt(previo);
      previo = el;
      // imán suave en botones principales
      const b = ev.target.closest && ev.target.closest('.btn.main,.btn.ok,.pill,#tema,#mov');
      if (b) {
        const r = b.getBoundingClientRect();
        b.style.translate = `${((ev.clientX - r.left) / r.width - .5) * 8}px ${((ev.clientY - r.top) / r.height - .5) * 6}px`;
        b._imn = 1;
      }
    });
  }
  document.addEventListener('pointermove', alMover, { passive: true });
  document.addEventListener('pointerout', e => {
    const b = e.target.closest && e.target.closest('.btn,.pill,#tema,#mov'); if (b && b._imn) { b.style.translate = ''; b._imn = 0; }
    if (!e.relatedTarget) { mouse.x = mouse.y = -999; limpiarTilt(previo); previo = null; }
  });
  document.addEventListener('click', e => {
    const c = e.target.closest && e.target.closest('.chip');
    if (c && movOn()) { const r = c.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 9); }
  });

  /* ---------- Transiciones entre pasos ---------- */
  let animando = false;
  function transicion(dir, fn) {
    const card = $('qcard');
    if (!movOn() || !card || card.offsetParent === null || animando || !card.animate) { fn(); return; }
    animando = true;
    const sal = card.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-38 * dir}px) scale(.97)` }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
    const fin = () => { try { sal.cancel(); } catch (e) { } fn(); entrada(dir); animando = false; };
    sal.onfinish = fin; sal.oncancel = () => { animando = false; };
    setTimeout(() => { if (animando && sal.playState !== 'finished') { fin(); } }, 600);
  }
  function entrada(dir) {
    const card = $('qcard'); if (!card || !card.animate) return;
    card.animate([{ opacity: 0, transform: `translateX(${46 * dir}px) scale(.97)` }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.9,.25,1.12)' });
    const its = [...card.querySelectorAll('.qtag,.qic,h2,.qh,.fld,.chip,.paybox,.drop,.por,.tcard')].slice(0, 24);
    its.forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 60 + Math.min(i * 40, 420), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    const on = document.querySelector('#bloques .pill.on');
    if (on) on.animate([{ transform: 'scale(.82)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
    const bar = $('barFill'); if (bar) bar.animate([{ filter: 'brightness(1.8)' }, { filter: 'none' }], { duration: 500 });
  }
  function confirmar(btn) {
    if (!movOn() || !btn) return;
    const r = btn.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 16);
    if (btn.animate) btn.animate([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 320, easing: 'ease-out' });
  }

  /* ---------- Aparición al hacer scroll (resultados) ---------- */
  let io = null;
  function revelar() {
    if (!movOn() || !('IntersectionObserver' in window)) return;
    if (io) io.disconnect();
    io = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return; const el = en.target; io.unobserve(el);
      el.animate([{ opacity: 0, transform: 'translateY(28px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }), { threshold: .06 });
    document.querySelectorAll('#rview .card,#rview .kpi,#rview .hero').forEach(el => io.observe(el));
  }

  /* ---------- Color según contexto ---------- */
  const bloque = b => { hueMeta = HUES[b] ?? 226; };
  const nivel = s => { hueMeta = s == null ? 226 : s >= 70 ? 150 : s >= 45 ? 38 : 4; };

  /* ---------- Interruptor ---------- */
  function pintarBoton() {
    const b = $('mov'); if (!b) return;
    const on = movOn(); b.innerHTML = on ? '✨<span class="t"> Animado</span>' : '⏸<span class="t"> Quieto</span>';
    b.setAttribute('aria-pressed', on); b.title = on ? 'Animaciones activadas' : 'Animaciones reducidas';
  }
  function aplicar() {
    document.documentElement.dataset.mov = movOn() ? 'on' : 'off';
    pintarBoton();
    if (movOn()) iniciar(); else parar();
  }
  document.addEventListener('DOMContentLoaded', () => {
    const b = $('mov');
    if (b) b.addEventListener('click', () => { pref = movOn() ? 'off' : 'on'; try { localStorage.setItem(KEY, pref); } catch (e) { } aplicar(); });
    aplicar();
  });
  rm.addEventListener && rm.addEventListener('change', () => { if (!pref) aplicar(); });
  addEventListener('resize', () => { if (activo) medir(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { activo = false; } else if (movOn()) iniciar(); });

  window.FX = { movOn, transicion, entrada, confirmar, burst, bloque, nivel, revelar };
})();
