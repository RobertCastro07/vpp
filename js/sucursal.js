/* ================================================
   Visual Point Panamá — sucursal.js
   Página de perfil de una sucursal (la que abre el QR):
   abierto/cerrado en hora de Panamá, horario de hoy,
   compartir, copiar el número, barra fija y animaciones.
   Los datos vienen del <script id="sp-datos"> que escribe
   herramientas/generar-sucursales.js.
================================================ */
(function () {
  'use strict';

  var datosEl = document.getElementById('sp-datos');
  if (!datosEl) return;
  var D;
  try { D = JSON.parse(datosEl.textContent); } catch (e) { return; }

  var DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

  // ---- Hora de Panamá (UTC-5 todo el año, sin horario de verano) ----
  function ahoraPanama() {
    var d = new Date(Date.now() - 5 * 3600 * 1000);
    var params = new URLSearchParams(location.search);
    var prueba = params.get('hora'); // ?hora=2026-12-24T18:30 para probar
    if (prueba && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(prueba)) d = new Date(prueba + ':00Z');
    return {
      dia: (d.getUTCDay() + 6) % 7, // 0 = lunes … 6 = domingo
      min: d.getUTCHours() * 60 + d.getUTCMinutes(),
      mes: d.getUTCMonth() + 1,
      fecha: d.getUTCDate(),
      iso: d.toISOString().slice(0, 10)
    };
  }
  // Horario especial de un día puntual (campo `fechas` de js/sucursales.js): manda sobre el semanal
  function isoMas(n, k) { return k ? new Date(Date.parse(n.iso + 'T12:00:00Z') + k * 864e5).toISOString().slice(0, 10) : n.iso; }
  function horasDia(semana, fechas, n, k) {
    var iso = isoMas(n, k);
    if (fechas && Object.prototype.hasOwnProperty.call(fechas, iso)) return fechas[iso];
    return semana[(n.dia + k) % 7];
  }


  function aMin(hhmm) { var p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  function hora12(hhmm) {
    var m = aMin(hhmm), h = Math.floor(m / 60), mm = m % 60;
    var suf = h < 12 ? 'a.m.' : 'p.m.';
    h = h % 12 || 12;
    return (mm ? h + ':' + (mm < 10 ? '0' : '') + mm : h) + ' ' + suf; // 9 a.m. · 9:30 a.m.
  }

  function esFiestaEspecial(n) { // días en que los malls cambian el horario
    return (n.mes === 12 && (n.fecha === 24 || n.fecha === 25 || n.fecha === 31)) || (n.mes === 1 && n.fecha === 1);
  }
  function enFechasFestivas(n) { // del 15 de diciembre al 1 de enero
    return (n.mes === 12 && n.fecha >= 15) || (n.mes === 1 && n.fecha === 1);
  }

  // Devuelve { clase, titulo, detalle }
  function estado() {
    var n = ahoraPanama();
    if (D.pendiente) return { clase: 'is-pending', titulo: 'Horario por confirmar', detalle: 'pregúntanos', n: n };
    if (esFiestaEspecial(n)) return { clase: 'is-special', titulo: 'Horario especial por fiestas', detalle: 'confírmalo por WhatsApp', n: n };

    var hoy = horasDia(D.semana, D.fechas, n, 0);
    var esp = '';
    if (D.fechas && Object.prototype.hasOwnProperty.call(D.fechas, n.iso)) {
      var motivo = D.motivos && D.motivos[n.iso];
      esp = 'Horario especial' + (motivo ? ' · ' + motivo : '');
    }
    if (hoy) {
      var abre = aMin(hoy[0]), cierra = aMin(hoy[1]);
      if (n.min >= abre && n.min < cierra) {
        if (cierra - n.min <= 60) return { clase: 'is-soon', titulo: 'Cierra pronto', detalle: 'a las ' + hora12(hoy[1]), extra: esp, n: n };
        return { clase: 'is-open', titulo: 'Abierto ahora', detalle: 'cierra a las ' + hora12(hoy[1]), extra: esp, n: n };
      }
      if (n.min < abre) return { clase: 'is-closed', titulo: 'Cerrado ahora', detalle: 'abre hoy a las ' + hora12(hoy[0]), extra: esp, n: n };
    }
    for (var k = 1; k <= 7; k++) {
      var d = (n.dia + k) % 7, h = horasDia(D.semana, D.fechas, n, k);
      if (h) {
        var cuando = k === 1 ? 'mañana' : 'el ' + DIAS[d];
        return { clase: 'is-closed', titulo: 'Cerrado ahora', detalle: 'abre ' + cuando + ' a las ' + hora12(h[0]), n: n };
      }
    }
    return { clase: 'is-closed', titulo: 'Cerrado ahora', detalle: '', n: n };
  }

  function pintarEstado() {
    var e = estado();
    document.querySelectorAll('[data-sp-fecha]').forEach(function (p) {
      p.hidden = p.getAttribute('data-sp-fecha') < e.n.iso; // el aviso se va solo cuando pasa el día
    });
    var html = '<span class="sp-dot" aria-hidden="true"></span><span class="sp-status__txt"><strong>' + e.titulo + '</strong>' +
      (e.detalle ? ' · ' + e.detalle : '') +
      (e.extra ? '<small class="sp-status__extra">' + e.extra + '</small>' : '') + '</span>';
    document.querySelectorAll('[data-sp-estado]').forEach(function (el) {
      el.className = el.getAttribute('data-sp-estado') + ' ' + e.clase;
      el.innerHTML = html;
      el.hidden = false;
    });

    // Resalta la fila de hoy en el horario
    document.querySelectorAll('.sp-hours li').forEach(function (li) {
      var dias = (li.getAttribute('data-dias') || '').split(',').map(Number);
      var esHoy = dias.indexOf(e.n.dia) !== -1;
      li.classList.toggle('is-today', esHoy);
      var tag = li.querySelector('.sp-today-tag');
      if (esHoy && !tag) {
        li.querySelector('.sp-hours__day').insertAdjacentHTML('beforeend', '<span class="sp-today-tag">Hoy</span>');
      } else if (!esHoy && tag) {
        tag.remove();
      }
    });

    var fest = document.getElementById('sp-festivas');
    if (fest) fest.hidden = !enFechasFestivas(e.n);
  }

  pintarEstado();
  setInterval(pintarEstado, 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) pintarEstado(); });

  // ---- Aviso flotante ----
  var toast = document.querySelector('.sp-toast');
  var toastT = 0;
  function avisar(texto) {
    if (!toast) return;
    toast.textContent = texto;
    toast.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }

  function copiar(texto, ok) {
    function viejo() {
      var t = document.createElement('textarea');
      t.value = texto; t.setAttribute('readonly', '');
      t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); ok(); } catch (e) { /* nada */ }
      t.remove();
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texto).then(ok, viejo);
    else viejo();
  }

  // ---- Compartir la página ----
  document.querySelectorAll('[data-sp-compartir]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var datos = { title: D.titulo, text: D.titulo + ' — horario, cómo llegar y WhatsApp', url: D.url };
      if (navigator.share) {
        navigator.share(datos).catch(function () { /* cancelado */ });
      } else {
        copiar(D.url, function () { avisar('Enlace copiado'); });
      }
    });
  });

  // ---- Copiar el número de WhatsApp ----
  document.querySelectorAll('[data-sp-copiar]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      copiar(btn.getAttribute('data-sp-copiar'), function () {
        btn.classList.add('is-done');
        avisar('Número copiado');
        setTimeout(function () { btn.classList.remove('is-done'); }, 2000);
      });
    });
  });

  // ---- Barra fija: aparece cuando los botones de arriba salen de la pantalla ----
  var bar = document.querySelector('.sp-bar');
  var acciones = document.querySelector('.sp-actions');
  if (bar && acciones && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entradas) {
      var fuera = !entradas[0].isIntersecting && entradas[0].boundingClientRect.top < 0;
      bar.classList.toggle('is-on', fuera);
      bar.setAttribute('aria-hidden', fuera ? 'false' : 'true');
      bar.querySelectorAll('a').forEach(function (a) { a.tabIndex = fuera ? 0 : -1; });
    }).observe(acciones);
  }

  // ---- Escritorio: el perfil fijo de la izquierda puede ser más alto que la
  //      pantalla; se pega por abajo para que la promo siempre se pueda ver ----
  var head = document.querySelector('.sp-head');
  var mqEscritorio = window.matchMedia && window.matchMedia('(min-width: 960px)');
  function ajustarPerfil() {
    if (!head || !mqEscritorio) return;
    if (!mqEscritorio.matches) { head.style.removeProperty('--sp-head-top'); return; }
    var top = Math.min(32, window.innerHeight - head.offsetHeight - 32);
    head.style.setProperty('--sp-head-top', top + 'px');
  }
  ajustarPerfil();
  window.addEventListener('resize', ajustarPerfil);
  window.addEventListener('load', ajustarPerfil);

  // ---- Mapa de Google solo si lo piden ----
  // El iframe de Google Maps pesa varias veces más que toda la página: en vez de cargarlo en cada visita,
  // la página muestra una vista previa y lo carga aquí mismo al tocarla.
  // (Sin JS, la vista previa es un enlace a Google Maps.)
  var verMapa = document.querySelector('[data-sp-mapa]');
  if (verMapa) {
    verMapa.setAttribute('role', 'button');
    var cargarMapa = function (e) {
      if (e) e.preventDefault();
      var caja = verMapa.parentNode;
      var ifr = document.createElement('iframe');
      ifr.src = verMapa.getAttribute('data-sp-mapa');
      ifr.title = verMapa.getAttribute('data-sp-mapa-titulo');
      ifr.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
      ifr.setAttribute('allowfullscreen', '');
      caja.classList.add('is-cargando');
      ifr.addEventListener('load', function () { caja.classList.remove('is-cargando'); });
      caja.replaceChild(ifr, verMapa);
      ifr.focus();
    };
    verMapa.addEventListener('click', cargarMapa);
    verMapa.addEventListener('keydown', function (e) { if (e.key === ' ') cargarMapa(e); });
  }

  // ---- Secciones que aparecen al hacer scroll ----
  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var secciones = document.querySelectorAll('.sp-main > .sp-sec, .sp-doc');
  if (!reducido && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    secciones.forEach(function (s) {
      if (s.getBoundingClientRect().top < window.innerHeight) { s.classList.add('is-in'); return; } // ya visible: sin animación de entrada
      s.classList.add('sp-reveal');
      io.observe(s);
    });
  }

  // ---- Reseñas REALES de Google (api/resenas.js) ----
  // Solo se muestra lo que devuelve Google. Si la sucursal no tiene placeId,
  // falta la clave o no hay reseñas, la página se queda con la invitación a
  // dejar reseña y no aparece ninguna calificación.
  function escapar(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function svgEstrella() { return '<svg class="sp-ico" aria-hidden="true"><use href="#i-star"/></svg>'; }
  function estrellas(valor, clase) {
    var cinco = svgEstrella() + svgEstrella() + svgEstrella() + svgEstrella() + svgEstrella();
    var pct = Math.max(0, Math.min(100, (valor / 5) * 100));
    return '<span class="sp-stars-v ' + (clase || '') + '" aria-hidden="true">' +
      '<span class="sp-stars-v__base">' + cinco + '</span>' +
      '<span class="sp-stars-v__fill" style="width:' + pct.toFixed(1) + '%">' + cinco + '</span></span>';
  }
  function numero(v, dec) {
    try { return v.toLocaleString('es-PA', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
    catch (e) { return dec ? v.toFixed(dec) : String(v); }
  }
  function cuantas(n) { return numero(n, 0) + (n === 1 ? ' reseña' : ' reseñas'); }

  function pintarResenas(g) {
    var chip = document.querySelector('[data-sp-rating]');
    var sec = document.getElementById('opiniones');
    var hay = g && typeof g.calificacion === 'number' && g.total > 0;
    if (!hay) {
      if (chip) chip.remove();
      if (sec) sec.remove();
      return;
    }
    var nota = numero(g.calificacion, 1);

    if (chip) {
      chip.innerHTML = estrellas(g.calificacion) + '<strong>' + nota + '</strong><span>(' + numero(g.total, 0) + ') en Google</span>';
      chip.setAttribute('aria-label', 'Calificación ' + nota + ' de 5 en Google, ' + cuantas(g.total) + '. Ver reseñas');
      chip.classList.remove('is-loading');
    }
    if (!sec) return;

    var tarjetas = (g.resenas || []).map(function (r) {
      var inicial = escapar((r.autor || '?').trim().charAt(0).toUpperCase());
      var avatar = r.foto
        ? '<img src="' + escapar(r.foto) + '" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'sp-gr__ini\',textContent:\'' + inicial + '\'}))">'
        : '<span class="sp-gr__ini">' + inicial + '</span>';
      var nombre = r.autorUrl
        ? '<a href="' + escapar(r.autorUrl) + '" target="_blank" rel="noopener">' + escapar(r.autor) + '</a>'
        : escapar(r.autor);
      return '<li class="sp-gr__card">' +
        '<div class="sp-gr__who">' + avatar + '<span><strong>' + nombre + '</strong><small>' + escapar(r.cuando) + '</small></span></div>' +
        '<div class="sp-gr__rate" role="img" aria-label="' + r.estrellas + ' de 5 estrellas">' + estrellas(r.estrellas, 'is-sm') + '</div>' +
        '<p class="sp-gr__text">' + escapar(r.texto) + '</p>' +
        (r.url ? '<a class="sp-gr__more" href="' + escapar(r.url) + '" target="_blank" rel="noopener">Ver en Google</a>' : '') +
        '</li>';
    }).join('');

    sec.querySelector('[data-sp-opiniones]').innerHTML =
      '<div class="sp-gr__sum">' +
        '<span class="sp-gr__num">' + nota + '</span>' +
        '<span class="sp-gr__meta">' + estrellas(g.calificacion, 'is-lg') +
          '<span class="sp-gr__count">' + cuantas(g.total) + ' en Google</span></span>' +
      '</div>' +
      (tarjetas ? '<ul class="sp-gr__track" tabindex="0" aria-label="Reseñas recientes (desliza para ver más)">' + tarjetas + '</ul>' : '');
    if (g.url) sec.querySelector('[data-sp-ver-todas]').href = g.url;
    sec.hidden = false;

    // Tocar una reseña larga la abre completa
    sec.querySelectorAll('.sp-gr__text').forEach(function (p) {
      if (p.scrollHeight <= p.clientHeight + 2) return;
      p.classList.add('is-cut');
      p.tabIndex = 0;
      p.setAttribute('role', 'button');
      p.setAttribute('aria-expanded', 'false');
      function abrir() { p.classList.toggle('is-open'); p.setAttribute('aria-expanded', p.classList.contains('is-open') ? 'true' : 'false'); }
      p.addEventListener('click', abrir);
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } });
    });
  }

  if (D.resenas && window.fetch) {
    fetch(D.resenas, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(pintarResenas)
      .catch(function () { pintarResenas(null); });
  }

  // ---- Galería: contador 1/5 ----
  document.querySelectorAll('.sp-gal').forEach(function (gal) {
    var track = gal.querySelector('.sp-gal__track');
    var figs = track.querySelectorAll('figure');
    var cont = gal.querySelector('.sp-gal__count');
    if (!cont || !figs.length) return;
    var raf = 0;
    track.addEventListener('scroll', function () {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        var paso = figs.length > 1 ? figs[1].offsetLeft - figs[0].offsetLeft : track.clientWidth;
        var i = Math.min(figs.length - 1, Math.round(track.scrollLeft / Math.max(1, paso)));
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) i = figs.length - 1;
        cont.textContent = (i + 1) + ' / ' + figs.length;
      });
    }, { passive: true });
  });
})();
