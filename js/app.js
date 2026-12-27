(() => {
  const C = window.INVITACION || {};
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const ps = new URLSearchParams(location.search);
  const lluvia = window.lluvia || (() => {});

  /* Aparición al deslizar */
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); }
  }), { threshold: .05 });
  $$('.revela').forEach(el => io.observe(el));

  /* Música */
  const bMusica = $('#boton-musica');
  const audio = new Audio();
  audio.loop = true; audio.preload = 'auto';
  if (C.musica) audio.src = C.musica;
  function pintar() {
    bMusica.classList.toggle('sonando', !audio.paused);
  }
  audio.onplay = audio.onpause = pintar;
  const sonar = () => { if (C.musica) audio.play().catch(pintar); };
  bMusica.onclick = () => (audio.paused ? sonar() : audio.pause());
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); });
  window.cancion = audio;

  /* El sobre: al tocarlo se reproduce el video y al terminar aparece la invitación */
  const intro = $('#intro'), sobre = $('#sobre');
  let abierto = false;
  function entrar() {
    if (abierto) return; abierto = true;
    sobre.pause();
    intro.classList.add('fuera');
    document.body.classList.remove('bloqueado');
    if (C.musica) bMusica.hidden = false;
    lluvia(innerWidth / 2, innerHeight * .45, 90);
  }
  $('#abrir').onclick = () => {
    intro.classList.add('abriendo');
    sonar(); // dentro del toque, para que el teléfono permita el sonido
    sobre.onended = sobre.onerror = entrar;
    sobre.play().catch(entrar);
    setTimeout(entrar, 8000);
    setTimeout(() => { intro.onclick = entrar; }, 700); // un segundo toque salta el video
  };
  if (ps.has('abierta')) entrar();

  /* Cuenta regresiva */
  const meta = new Date(C.fecha).getTime();
  function tic() {
    let r = Math.floor(Math.max(0, meta - Date.now()) / 1000);
    const v = { d: Math.floor(r / 86400), h: Math.floor(r % 86400 / 3600), m: Math.floor(r % 3600 / 60), s: r % 60 };
    $$('[data-c]').forEach(el => {
      if (el.textContent === String(v[el.dataset.c])) return;
      el.textContent = v[el.dataset.c];
      el.classList.remove('salta'); void el.offsetWidth; el.classList.add('salta');
    });
  }
  tic(); setInterval(tic, 1000);

  /* Detalles que responden al toque */
  $$('.paleta button').forEach(b => b.onclick = () => { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); });
  $('#sobres').onclick = () => lluvia(0, 0, 45, true);

  /* Galería (Drive) */
  if (C.drive) ['#btnDrive', '#qrDrive'].forEach(s => { $(s).href = C.drive; $(s).hidden = false; });

  /* Enlace personal (?n=Nombre&p=N), lo crea panel.html */
  const invitado = (ps.get('n') || '').trim().slice(0, 100);
  const puestos = Math.min(20, Math.max(0, parseInt(ps.get('p'), 10) || 0));
  if (invitado) $('#rNombre').value = invitado;
  if (puestos) {
    const uno = puestos === 1;
    $('#paseNombre').textContent = invitado;
    $('#paseNombre').hidden = !invitado;
    $('#paseNum').textContent = puestos;
    $('#pasePost').textContent = uno ? 'puesto para ti' : 'puestos para ti';
    $('#pase').hidden = false;
    $('#reservados').textContent = 'Hemos reservado ' + puestos + (uno ? ' puesto' : ' puestos');
    $('#reservados').hidden = false;
    $('#rPax').max = puestos; $('#rPax').value = puestos;
  }

  /* A la hoja de Google si hay scriptUrl; si no, por WhatsApp */
  const SCRIPT = String(C.scriptUrl || '').trim();
  const wa = txt => window.open('https://wa.me/' + (C.whatsapp || '') + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
  async function enviar(datos) {
    const r = await fetch(SCRIPT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'error');
  }
  const ERROR = 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.';

  $$('input[name=va]').forEach(r => r.onchange = () => { $('#cajaPax').hidden = r.value === 'no' && r.checked; });

  $('#rsvp').onsubmit = async e => {
    e.preventDefault();
    const n = $('#rNombre').value.trim(), va = ($('input[name=va]:checked') || {}).value, av = $('#rErr');
    const max = +$('#rPax').max, pax = Number($('#rPax').value), mensaje = $('#rMensaje').value.trim();
    av.textContent = !n ? 'Escribe tu nombre.'
      : !va ? 'Indica si podrás asistir.'
      : va === 'si' && !(Number.isInteger(pax) && pax >= 1 && pax <= max) ? 'La cantidad de puestos debe ser de 1 a ' + max + '.' : '';
    if (av.textContent) return;
    if (va === 'si') lluvia(innerWidth / 2, innerHeight / 2, 100);
    if (!SCRIPT) {
      wa((va === 'si'
        ? 'Confirmo mi asistencia a la boda de ' + C.nombre + '.\nNombre: ' + n + '\nPuestos: ' + pax
        : 'Hola, soy ' + n + '. No podré asistir a la boda de ' + C.nombre + '.') + (mensaje ? '\nMensaje: ' + mensaje : ''));
      return;
    }
    const boton = $('#rsvp button');
    boton.disabled = true; av.textContent = 'Enviando…';
    try {
      await enviar({ action: 'rsvp', nombre: n, asiste: va, personas: va === 'si' ? pax : 0, puestos: puestos || undefined, mensaje, invitado });
      if (mensaje) await enviar({ action: 'mensaje', nombre: n, mensaje });
      av.textContent = va === 'si' ? '¡Gracias, ' + n + '! Tu asistencia quedó confirmada.' : 'Gracias por avisarnos, ' + n + '. ¡Te extrañaremos!';
    } catch (err) { av.textContent = ERROR; }
    boton.disabled = false;
  };

  $('#playlist').onsubmit = async e => {
    e.preventDefault();
    const c = $('#cancion').value.trim(), av = $('#cancionAviso');
    av.textContent = c ? '' : 'Escribe una canción.';
    if (!c) return;
    if (!SCRIPT) return wa('Para la playlist de la boda de ' + C.nombre + ' sugiero: ' + c);
    const boton = $('#playlist button');
    boton.disabled = true; av.textContent = 'Enviando…';
    try {
      await enviar({ action: 'cancion', cancion: c, nombre: (invitado || $('#rNombre').value).trim() });
      av.textContent = '¡Gracias! Tu canción ya está en la lista.'; $('#cancion').value = '';
    } catch (err) { av.textContent = ERROR; }
    boton.disabled = false;
  };
})();
