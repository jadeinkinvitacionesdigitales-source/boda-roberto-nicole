/* Pétalos, raspa y descubre, visor y barra de avance */
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const azar = (a, b) => a + Math.random() * (b - a);

  /* Pétalos que caen; con cada toque brotan más */
  const lienzo = $('#petalos'), ctx = lienzo.getContext('2d');
  const COLORES = ['#f2b8bd', '#e59aa3', '#fbe1dc', '#fff6f1', '#a9bd9c'];
  let W = 0, H = 0, piezas = [];
  function medir() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    lienzo.width = W * d; lienzo.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  const suave = () => ({ x: azar(0, W), y: azar(-H, 0), vx: 0, vy: azar(24, 52), t: azar(5, 9), a: azar(0, 6), g: azar(-1.4, 1.4), c: COLORES[Math.random() * COLORES.length | 0], fijo: true });
  /* sobres = true: en vez de pétalos caen sobres */
  window.lluvia = (x, y, n = 12, sobres = false) => {
    if (quieto) return;
    for (let i = 0; i < n; i++) {
      const ang = azar(0, Math.PI * 2), f = azar(60, n > 30 ? 430 : 180);
      piezas.push({ x: sobres ? azar(0, W) : x, y: sobres ? azar(-H * .6, -20) : y,
        vx: sobres ? 0 : Math.cos(ang) * f, vy: sobres ? azar(160, 300) : Math.sin(ang) * f - 120,
        t: azar(5, 11), a: azar(0, 6), g: azar(-4, 4), c: COLORES[Math.random() * COLORES.length | 0], vida: sobres ? azar(2.6, 4) : azar(1.1, 2.3), sobre: sobres });
    }
    if (piezas.length > 320) piezas.splice(16, piezas.length - 320);
  };
  let antes = 0;
  function dibujar(ahora) {
    const dt = Math.min((ahora - antes) / 1000 || 0, .05); antes = ahora;
    ctx.clearRect(0, 0, W, H);
    piezas = piezas.filter(p => {
      p.x += (p.vx + Math.sin(ahora / 900 + p.a) * 18) * dt;
      p.y += p.vy * dt; p.a += p.g * dt;
      if (p.fijo) { if (p.y > H + 20) Object.assign(p, suave(), { y: -20 }); }
      else {
        if (!p.sobre) { p.vx *= .97; p.vy = p.vy * .97 + 260 * dt; }
        p.vida -= dt;
        if (p.vida <= 0) return false;
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = p.fijo ? .8 : Math.min(1, p.vida);
      if (p.sobre) {
        ctx.rotate(Math.sin(p.a) * .35);
        ctx.fillStyle = '#f3dfb8'; ctx.fillRect(-15, -10, 30, 20);
        ctx.strokeStyle = '#b8914a'; ctx.lineWidth = 1.2; ctx.strokeRect(-15, -10, 30, 20);
        ctx.beginPath(); ctx.moveTo(-15, -10); ctx.lineTo(0, 2); ctx.lineTo(15, -10); ctx.stroke();
      } else {
        ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.beginPath();
        ctx.moveTo(0, -p.t); ctx.quadraticCurveTo(p.t, -p.t * .3, 0, p.t); ctx.quadraticCurveTo(-p.t, -p.t * .3, 0, -p.t);
        ctx.fill();
      }
      ctx.restore();
      return true;
    });
    requestAnimationFrame(dibujar);
  }
  if (!quieto) {
    medir(); addEventListener('resize', medir);
    piezas = Array.from({ length: 16 }, suave);
    requestAnimationFrame(dibujar);
    addEventListener('pointerdown', e => { if (!e.target.closest('input,textarea,canvas,a')) window.lluvia(e.clientX, e.clientY, 8); }, { passive: true });
  }

  /* Raspa y descubre la fecha */
  const caja = $('#raspa');
  if (caja && !quieto) {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    let listo = false, abajo = false, ultimo = null, trazos = 0;
    const revelar = () => {
      if (listo) return; listo = true;
      c.classList.add('fuera'); $('#raspaAyuda').hidden = true; $('#revelar').hidden = true;
      const r = caja.getBoundingClientRect();
      window.lluvia(r.left + r.width / 2, r.top + r.height / 2, 90);
    };
    function cubrir() {
      if (listo) return;
      const w = caja.offsetWidth, h = caja.offsetHeight;
      c.width = w; c.height = h;
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#d9bd7a'); g.addColorStop(.45, '#f6e8c4'); g.addColorStop(1, '#b8914a');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#5d4a1f'; x.textAlign = 'center'; x.font = 'italic 600 24px "Cormorant Garamond", serif';
      x.fillText('✿ Raspa aquí ✿', w / 2, h / 2 + 8);
    }
    function raspar(e) {
      const r = c.getBoundingClientRect(), p = [e.clientX - r.left, e.clientY - r.top];
      x.globalCompositeOperation = 'destination-out';
      x.lineWidth = 46; x.lineCap = 'round';
      x.beginPath(); x.moveTo(...(ultimo || p)); x.lineTo(p[0] + .1, p[1]); x.stroke();
      ultimo = p;
      if (++trazos % 8 === 0) {
        const d = x.getImageData(0, 0, c.width, c.height).data;
        let libre = 0, total = 0;
        for (let i = 3; i < d.length; i += 64) { total++; if (d[i] === 0) libre++; }
        if (libre / total > .45) revelar();
      }
    }
    caja.appendChild(c);
    cubrir();
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (!trazos) cubrir(); });
    new ResizeObserver(() => { if (!trazos && c.width !== caja.offsetWidth) cubrir(); }).observe(caja);
    $('#raspaAyuda').hidden = false; $('#revelar').hidden = false;
    $('#revelar').onclick = revelar;
    c.onpointerdown = e => { abajo = true; ultimo = null; c.setPointerCapture(e.pointerId); raspar(e); };
    c.onpointermove = e => { if (abajo) raspar(e); };
    c.onpointerup = c.onpointercancel = () => { abajo = false; };
  }

  /* Visor de fotos */
  const visor = $('#visor');
  const ver = img => { visor.querySelector('img').src = img.src; visor.querySelector('img').alt = img.alt; visor.showModal(); };
  $$('.foto-grande').forEach(f => {
    f.onclick = () => ver(f.querySelector('.principal'));
    f.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.click(); } };
  });
  visor.onclick = () => visor.close();

  /* Barra de avance */
  const barra = $('.progreso i');
  const mover = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    barra.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', mover, { passive: true });
  mover();
})();
