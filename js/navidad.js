/* ================================================
   Visual Point Panamá — navidad.js
   Edición navideña (negro y dorado) que se activa y se
   desactiva SOLA según la fecha, sin volver a publicar.

   Temporada: del 1 de diciembre al 6 de enero (Día de
   Reyes), hora de Panamá. Se repite cada año.

   Vista previa fuera de temporada:  ?navidad=1
   Apagarlo en esta pestaña:         ?navidad=0
   Volver al modo automático:        ?navidad=auto
   Ver los mensajes de otro día:     ?navidad-fecha=2026-12-24
   Apagarlo para siempre: poner ACTIVO = false.
================================================ */
(function () {
  'use strict';

  if (window.__vpNavidad) return; // por si el script se incluye dos veces
  window.__vpNavidad = true;

  var ACTIVO = true;                 // interruptor general
  var INICIO = { mes: 12, dia: 1 };  // 1 de diciembre
  var FIN = { mes: 1, dia: 6 };      // 6 de enero (Reyes), inclusive

  var WA_CENTRAL = '50760964657';
  var WA_FIESTAS = 'Hola, busco lentes nuevos o un regalo para estas fiestas. ¿Me pueden ayudar?';
  var WA_REGALO = 'Hola, busco unos lentes de sol para regalar. ¿Qué opciones tienen?';

  function seguro(fn) { try { return fn(); } catch (e) { return null; } }
  var params = seguro(function () { return new URLSearchParams(window.location.search); });

  // ---- Fecha en Panamá (UTC-5, sin horario de verano) ----
  var ahora = new Date(Date.now() - 5 * 3600 * 1000);
  var anio = ahora.getUTCFullYear();
  var mes = ahora.getUTCMonth() + 1;
  var dia = ahora.getUTCDate();
  var fechaPrueba = params && params.get('navidad-fecha');
  if (fechaPrueba && /^\d{4}-\d{2}-\d{2}$/.test(fechaPrueba)) {
    anio = +fechaPrueba.slice(0, 4); mes = +fechaPrueba.slice(5, 7); dia = +fechaPrueba.slice(8, 10);
  }

  function enTemporada() {
    if (mes === INICIO.mes) return dia >= INICIO.dia;
    if (mes === FIN.mes) return dia <= FIN.dia;
    return false;
  }

  // ---- Overrides de prueba (solo esta pestaña) ----
  var q = params && params.get('navidad');
  if (q === 'auto') seguro(function () { sessionStorage.removeItem('vp-navidad'); });
  else if (q === '1' || q === '0') seguro(function () { sessionStorage.setItem('vp-navidad', q); });
  var forzado = seguro(function () { return sessionStorage.getItem('vp-navidad'); });

  var activo = forzado === '1' ? true : forzado === '0' ? false : (ACTIVO && enTemporada());
  if (!activo) return;

  var root = document.documentElement;
  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var movil = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
  var quieto = seguro(function () { return localStorage.getItem('vp-navidad-quieto'); }) === '1';

  // ---- Textos según el día ----
  function saludoDelDia() {
    if (mes === 12) {
      if (dia <= 7) return 'Estrena lentes estas fiestas';
      if (dia === 8) return '¡Feliz Día de las Madres!';
      if (dia <= 23) return 'Estrena lentes para el 24 y el 31';
      if (dia === 24) return '¡Feliz Nochebuena!';
      if (dia === 25) return '¡Feliz Navidad!';
      if (dia <= 30) return 'Recibe el ' + (anio + 1) + ' con lentes nuevos';
      return '¡Feliz Año Nuevo!';
    }
    if (mes === 1) return dia === 6 ? '¡Feliz Día de Reyes!' : '¡Feliz ' + anio + '!';
    return '¡Felices fiestas!';
  }

  function textoFooter() {
    if (mes === 1) return '¡Feliz y próspero ' + anio + '! Gracias por seguir confiando en nosotros.';
    return 'Gracias por confiarnos tu visión en ' + anio + '. ¡Feliz Navidad y un próspero ' + (anio + 1) + '!';
  }

  // ---- Piezas SVG ----
  var SVGNS = 'http://www.w3.org/2000/svg';
  var uid = 0;
  var DESTELLO = 'M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z';

  function destelloSimple(size) {
    return '<svg xmlns="' + SVGNS + '" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      '<path d="' + DESTELLO + '" fill="currentColor"/></svg>';
  }

  function destelloJoya(size) {
    var id = 'xmas-st' + (uid++);
    return '<svg xmlns="' + SVGNS + '" viewBox="0 0 24 24" width="' + size + '" height="' + size + '">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#FFF6CF"/><stop offset=".45" stop-color="#F5C800"/><stop offset="1" stop-color="#8f7400"/>' +
      '</linearGradient></defs><path d="' + DESTELLO + '" fill="url(#' + id + ')"/>' +
      '<path d="M12 5C12.5 9.5 14.5 11.5 19 12C14.5 12.5 12.5 14.5 12 19" fill="none" stroke="#FFF6CF" stroke-opacity=".55" stroke-width=".8"/></svg>';
  }

  function esfera(size) {
    var id = 'xmas-gl' + (uid++);
    return '<svg xmlns="' + SVGNS + '" viewBox="0 0 60 70" width="' + size + '" height="' + Math.round(size * 70 / 60) + '">' +
      '<defs><radialGradient id="' + id + '" cx="36%" cy="40%" r="70%" fx="30%" fy="32%">' +
      '<stop offset="0" stop-color="#FFF6CF"/><stop offset=".3" stop-color="#F5C800"/>' +
      '<stop offset=".62" stop-color="#C9A800"/><stop offset=".9" stop-color="#5A4500"/><stop offset="1" stop-color="#2B2100"/>' +
      '</radialGradient></defs>' +
      '<circle cx="30" cy="4" r="2.6" fill="none" stroke="#C9A800" stroke-width="1.3"/>' +
      '<rect x="23" y="6" width="14" height="8" rx="2" fill="#9c8200"/>' +
      '<rect x="23" y="6" width="14" height="2.6" rx="1.2" fill="#FFE680" fill-opacity=".75"/>' +
      '<circle cx="30" cy="42" r="27" fill="url(#' + id + ')"/>' +
      '<ellipse cx="21" cy="31" rx="7" ry="11" fill="#fff" fill-opacity=".16" transform="rotate(32 21 31)"/>' +
      '<ellipse cx="19.5" cy="29" rx="3" ry="2" fill="#fff" fill-opacity=".9" transform="rotate(32 19.5 29)"/>' +
      '<path d="M15 60Q30 69 45 60" fill="none" stroke="#FFE680" stroke-opacity=".28" stroke-width="1.4"/></svg>';
  }

  // Guirnalda: núcleos fijos (nunca se ven "fundidos") + halos en 3 grupos que titilan
  function svgGuirnalda(w, h) {
    var tramos = Math.max(3, Math.round(w / 170));
    var paso = w / tramos;
    var base = movil ? 8 : 12;
    var rx = movil ? 3 : 3.6, ry = movil ? 4.4 : 5.2, rh = movil ? 7 : 9;
    var gid = 'xmas-halo' + (uid++);
    var d = 'M0 3', nucleos = '', halos = ['', '', ''], n = 0;
    function f(v) { return v.toFixed(1); }
    for (var i = 0; i < tramos; i++) {
      var x0 = i * paso, x1 = x0 + paso, cx = x0 + paso / 2;
      var cy = 3 + 2 * (base + (i % 3) * 3); // caídas irregulares
      d += ' Q' + f(cx) + ' ' + f(cy) + ' ' + f(x1) + ' 3';
      for (var k = 0; k < 3; k++) {
        var t = [0.22, 0.5, 0.78][k];
        var x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
        var y = (1 - t) * (1 - t) * 3 + 2 * (1 - t) * t * cy + t * t * 3;
        var tono = n % 3 === 1 ? 'oro' : 'calido'; // 2/3 blanco cálido, 1/3 dorado
        halos[(n * 7 + i) % 3] += '<circle cx="' + f(x) + '" cy="' + f(y + ry + 1) + '" r="' + rh + '"/>';
        nucleos += '<rect class="xmas-cap" x="' + f(x - 1.6) + '" y="' + f(y - 0.4) + '" width="3.2" height="3" rx=".6"/>' +
          '<ellipse class="xmas-core xmas-core--' + tono + '" cx="' + f(x) + '" cy="' + f(y + ry + 1) + '" rx="' + rx + '" ry="' + ry + '"/>';
        n++;
      }
    }
    var grupos = halos.map(function (c, g) {
      return '<g class="xmas-halos xmas-halos--' + g + '" fill="url(#' + gid + ')">' + c + '</g>';
    }).join('');
    return '<svg xmlns="' + SVGNS + '" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<defs><radialGradient id="' + gid + '"><stop offset="0" stop-color="#FFD700" stop-opacity=".75"/>' +
      '<stop offset="1" stop-color="#FFD700" stop-opacity="0"/></radialGradient></defs>' +
      '<path class="xmas-wire" fill="none" d="' + d + '"/>' + grupos + nucleos + '</svg>';
  }

  function montarGuirnalda(padre, clase) {
    var cont = document.createElement('div');
    cont.className = 'xmas-garland ' + clase;
    cont.setAttribute('aria-hidden', 'true');
    padre.appendChild(cont);
    var h = movil ? 30 : 40, ancho = 0;
    function dibujar() {
      var w = Math.round(cont.clientWidth || window.innerWidth);
      if (!w || w === ancho) return; // solo si cambia el ancho (no por la barra del navegador)
      ancho = w;
      cont.innerHTML = svgGuirnalda(w, h);
    }
    dibujar();
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(dibujar, 200); });
  }

  // ---- 1. Guirnalda bajo el menú (solo arriba de la página) ----
  function guirnaldaMenu() {
    var navbar = document.getElementById('navbar');
    if (navbar) montarGuirnalda(navbar, 'xmas-garland--nav');
  }

  // ---- 2. Destellos y luces desenfocadas en secciones oscuras ----
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function destellos(host, total) {
    if (host.querySelector('.xmas-sparkles')) return;
    host.classList.add('xmas-host');
    var capa = document.createElement('div');
    capa.className = 'xmas-sparkles';
    capa.setAttribute('aria-hidden', 'true');
    var html = '';
    for (var i = 0; i < total; i++) {
      var pos = 'left:' + rnd(2, 97).toFixed(1) + '%;top:' + rnd(6, 92).toFixed(1) + '%;';
      if (i % 3 === 2) {
        var s = Math.round(rnd(16, 40));
        html += '<span class="xmas-bokeh" style="' + pos + 'width:' + s + 'px;height:' + s + 'px;' +
          'animation-duration:' + rnd(12, 20).toFixed(1) + 's;animation-delay:-' + rnd(0, 20).toFixed(1) + 's;' +
          '--dx:' + Math.round(rnd(-15, 15)) + 'px;--dy:' + Math.round(rnd(-18, 6)) + 'px"></span>';
      } else {
        var s2 = Math.round(rnd(5, 10));
        html += '<span class="xmas-sparkle" style="' + pos + 'width:' + s2 + 'px;height:' + s2 + 'px;' +
          'animation-duration:' + rnd(2.8, 5.6).toFixed(1) + 's;animation-delay:-' + rnd(0, 6).toFixed(1) + 's"></span>';
      }
    }
    capa.innerHTML = html;
    var overlay = host.querySelector(':scope > .hero__overlay');
    if (overlay) host.insertBefore(capa, overlay.nextSibling);
    else host.insertBefore(capa, host.firstChild);

    // Pausar cuando la sección no está a la vista
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        capa.classList.toggle('xmas-fuera', !e[0].isIntersecting);
      }).observe(host);
    }
  }

  // ---- 3. Instalación colgante en el hero ----
  function instalacion(host) {
    if (host.querySelector('.xmas-ornaments')) return;
    var cont = document.createElement('div');
    cont.className = 'xmas-ornaments';
    cont.setAttribute('aria-hidden', 'true');
    cont.innerHTML =
      '<span class="xmas-strand xmas-strand--a"></span>' +
      '<span class="xmas-ornament xmas-ornament--1">' + esfera(72) + '</span>' +
      '<span class="xmas-strand xmas-strand--b"></span>' +
      '<span class="xmas-ornament xmas-ornament--2">' + destelloJoya(48) + '</span>' +
      '<span class="xmas-ornament xmas-ornament--3">' + esfera(40) + '</span>' +
      '<span class="xmas-strand xmas-strand--c"></span>';
    var capa = host.querySelector(':scope > .xmas-sparkles');
    host.insertBefore(cont, capa ? capa.nextSibling : host.firstChild);
  }

  // Saludo del día en su propia línea, encima del contenido del hero
  function saludo(host) {
    var contenido = host.querySelector('.hero__content');
    if (!contenido || contenido.querySelector('.xmas-greeting')) return;
    var p = document.createElement('p');
    p.className = 'xmas-greeting';
    p.innerHTML = destelloSimple(11) + '<span>' + saludoDelDia() + '</span>' + destelloSimple(11);
    contenido.insertBefore(p, contenido.firstChild);
  }

  // ---- 4. Detalles en el resto del sitio ----
  function brilloPromo() {
    var bar = document.getElementById('promo-bar') || document.querySelector('.promo-bar');
    if (!bar || bar.querySelector('.xmas-foil')) return;
    var foil = document.createElement('span');
    foil.className = 'xmas-foil';
    foil.setAttribute('aria-hidden', 'true');
    bar.insertBefore(foil, bar.firstChild);
  }

  function seccionFinal() {
    document.querySelectorAll('.cta-section').forEach(function (cta) {
      montarGuirnalda(cta, 'xmas-garland--cta');
      destellos(cta, movil ? 6 : 10);
    });
  }

  function whatsappFestivo() {
    var sel = '.whatsapp-float, .cta-section a[href*="wa.me/' + WA_CENTRAL + '"], .footer a[href*="wa.me/' + WA_CENTRAL + '"]';
    document.querySelectorAll(sel).forEach(function (a) {
      a.href = 'https://wa.me/' + WA_CENTRAL + '?text=' + encodeURIComponent(WA_FIESTAS);
    });
  }

  function ideaRegalo() {
    var card = document.querySelector('.svc-card--featured');
    if (!card || card.querySelector('.xmas-gift')) return;
    var a = document.createElement('a');
    a.className = 'xmas-gift';
    a.href = 'https://wa.me/' + WA_CENTRAL + '?text=' + encodeURIComponent(WA_REGALO);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.innerHTML = '<i class="fas fa-gift" aria-hidden="true"></i>' +
      '<span><strong>Ideal para regalar:</strong> lentes de sol. Busco un regalo</span><span aria-hidden="true">→</span>';
    card.appendChild(a);
  }

  function avisoSucursales() {
    var grid = document.getElementById('sucursales-grid');
    var temporada = (mes === 12 && dia >= 15) || (mes === 1 && dia <= 1);
    if (!grid || !temporada || document.querySelector('.xmas-note')) return;
    var extra = '';
    if (mes === 12 && dia <= 23) extra = ' ¿Quieres estrenar lentes el 24? Ven con tiempo.';
    else if (mes === 12 && dia <= 30) extra = ' ¿Quieres estrenar lentes el 31? Ven con tiempo.';
    var nota = document.createElement('div');
    nota.className = 'xmas-note';
    nota.setAttribute('role', 'note');
    nota.innerHTML = destelloSimple(16) + '<p><strong>Fechas festivas:</strong> confirma el horario de tu sucursal por WhatsApp antes de visitarnos.' + extra + '</p>';
    grid.parentNode.insertBefore(nota, grid);
  }

  function footer() {
    var bottom = document.querySelector('.footer__bottom .container');
    if (!bottom || bottom.querySelector('.xmas-footer')) return;
    var p = document.createElement('p');
    p.className = 'xmas-footer';
    p.innerHTML = destelloSimple(10) + '<span>' + textoFooter() + '</span>' + destelloSimple(10);
    bottom.insertBefore(p, bottom.firstChild);

    if (reducido) return; // ya está todo quieto
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'xmas-pausa';
    function pintar() {
      b.setAttribute('aria-pressed', quieto ? 'true' : 'false');
      b.textContent = quieto ? 'Reanudar animaciones navideñas' : 'Pausar animaciones navideñas';
    }
    b.addEventListener('click', function () {
      quieto = !quieto;
      root.classList.toggle('navidad-quieto', quieto);
      seguro(function () { localStorage.setItem('vp-navidad-quieto', quieto ? '1' : '0'); });
      pintar();
    });
    pintar();
    p.insertAdjacentElement('afterend', b);
  }

  // ---- Arranque: decorar solo cuando el CSS ya cargó ----
  var listo = false;
  function decorar() {
    if (listo) return;
    listo = true;
    guirnaldaMenu();
    var heroes = document.querySelectorAll('.hero, main > section.section--dark:first-child');
    heroes.forEach(function (h) {
      destellos(h, movil ? 9 : 16);
      instalacion(h);
      saludo(h);
    });
    brilloPromo();
    seccionFinal();
    whatsappFestivo();
    ideaRegalo();
    avisoSucursales();
    footer();
  }

  var script = document.currentScript || document.querySelector('script[src*="navidad.js"]');
  var href = seguro(function () { return new URL('../css/navidad.css', script.src).href; }) || 'css/navidad.css';
  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = href;
  css.onload = decorar;
  css.onerror = function () { listo = true; root.classList.remove('navidad', 'navidad-quieto'); };
  root.classList.add('navidad');
  if (quieto) root.classList.add('navidad-quieto');
  document.head.appendChild(css);
  setTimeout(function () { if (!listo && css.sheet) decorar(); }, 4000);
})();
