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
  var WA_CORP = '50760307492'; // Programa Empresarial (corporativo.html)
  var WA_FIESTAS = 'Hola, busco lentes nuevos o un regalo para estas fiestas. ¿Me pueden ayudar?';
  var WA_REGALO = 'Hola, busco unos lentes de sol para regalar. ¿Qué opciones tienen?';
  var WA_MAMA = 'Hola, busco unos lentes de sol para regalarle a mi mamá. ¿Qué opciones tienen?';
  var WA_GENERAL = 'Hola, ¡felices fiestas! Quisiera hacer una consulta.';

  function seguro(fn) { try { return fn(); } catch (e) { return null; } }
  function wa(texto) { return 'https://wa.me/' + WA_CENTRAL + '?text=' + encodeURIComponent(texto); }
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
  var esCorp = !!(document.body && document.body.classList.contains('corp-standalone'));

  // ---- Textos según el día ----
  // Devuelve { texto, wa, cta } — cta=true muestra una flecha (es una invitación)
  function saludoDelDia() {
    if (esCorp) { // página B2B: trato de usted y el WhatsApp del programa
      var corp = mes === 1 ? 'Empiece el ' + anio + ' cuidando la visión de su equipo'
                           : 'Cierre el año cuidando la visión de su equipo';
      var enlaceCorp = document.querySelector('a[href*="wa.me/' + WA_CORP + '"]');
      return { texto: corp, wa: enlaceCorp ? enlaceCorp.href : 'https://wa.me/' + WA_CORP, cta: true };
    }
    if (mes === 12) {
      if (dia <= 7) return { texto: 'Regálale a mamá unos lentes de sol', wa: wa(WA_MAMA), cta: true };
      if (dia === 8) return { texto: '¡Feliz Día de las Madres!', wa: wa(WA_FIESTAS) };
      if (dia <= 23) return { texto: 'Estrena lentes estas fiestas', wa: wa(WA_FIESTAS), cta: true };
      if (dia === 24) return { texto: '¡Feliz Nochebuena!', wa: wa(WA_FIESTAS) };
      if (dia === 25) return { texto: '¡Feliz Navidad!', wa: wa(WA_FIESTAS) };
      if (dia <= 30) return { texto: 'Recibe el ' + (anio + 1) + ' con lentes nuevos', wa: wa(WA_FIESTAS), cta: true };
      return { texto: '¡Feliz Año Nuevo!', wa: wa(WA_FIESTAS) };
    }
    if (mes === 1) return { texto: dia === 6 ? '¡Feliz Día de Reyes!' : '¡Feliz ' + anio + '!', wa: wa(WA_FIESTAS) };
    return { texto: '¡Felices fiestas!', wa: wa(WA_FIESTAS) };
  }

  function textoFooter() {
    if (esCorp) {
      if (mes === 1) return '¡Feliz y próspero ' + anio + '! Gracias por confiarnos la visión de su equipo.';
      return 'Gracias por confiarnos la visión de su equipo en ' + anio + '. ¡Feliz Navidad y un próspero ' + (anio + 1) + '!';
    }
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

  var alRedimensionar = []; // tareas que se repiten si cambia el ancho

  function montarGuirnalda(padre, clase) {
    var cont = document.createElement('div');
    cont.className = 'xmas-garland ' + clase;
    cont.setAttribute('aria-hidden', 'true');
    padre.appendChild(cont);
    var h = movil ? 30 : 40, ancho = 0;
    function dibujar() {
      var w = Math.round(cont.clientWidth || window.innerWidth);
      if (!w || w === ancho) return;
      ancho = w;
      cont.innerHTML = svgGuirnalda(w, h);
    }
    dibujar();
    alRedimensionar.push(dibujar);
  }

  // ---- Geometría: dónde hay texto (para no taparlo) ----
  var SEL_CAJA = '.btn, .hero__badge, .hero__eyebrow, input, select, textarea, .map-badge';

  // Rectángulos de las letras de verdad (nodo por nodo): los títulos usan <span>
  // en bloque, y medir el bloque daba anchos de 700px que escondían adornos de más.
  function cajasDeTexto(host) {
    var cajas = [];
    var rango = document.createRange();
    var w = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var padre = n.parentElement;
        if (!n.nodeValue.trim() || !padre) return NodeFilter.FILTER_REJECT;
        if (padre.closest('.xmas-ornaments, .xmas-sparkles, .xmas-garland, script, style')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n;
    while ((n = w.nextNode())) {
      rango.selectNodeContents(n);
      Array.prototype.forEach.call(rango.getClientRects(), function (r) { if (r.width > 1 && r.height > 1) cajas.push(r); });
    }
    host.querySelectorAll(SEL_CAJA).forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.width && r.height) cajas.push(r);
    });
    return cajas;
  }

  function choca(r, cajas, margen) {
    return cajas.some(function (c) {
      return r.left - margen < c.right && r.right + margen > c.left && r.top - margen < c.bottom && r.bottom + margen > c.top;
    });
  }

  // ---- Destellos en secciones oscuras, lejos del texto ----
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function destellos(host, total) {
    if (host.querySelector(':scope > .xmas-sparkles')) return;
    host.classList.add('xmas-host');
    var capa = document.createElement('div');
    capa.className = 'xmas-sparkles';
    capa.setAttribute('aria-hidden', 'true');
    var html = '';
    for (var i = 0; i < total; i++) {
      var s = Math.round(rnd(8, 12));
      html += '<span class="xmas-sparkle" style="width:' + s + 'px;height:' + s + 'px;' +
        'animation-duration:' + rnd(4, 7).toFixed(1) + 's;animation-delay:-' + rnd(0, 7).toFixed(1) + 's"></span>';
    }
    capa.innerHTML = html;
    var overlay = host.querySelector(':scope > .hero__overlay');
    if (overlay) host.insertBefore(capa, overlay.nextSibling);
    else host.insertBefore(capa, host.firstChild);

    function ubicar() {
      var hr = host.getBoundingClientRect();
      if (!hr.width || !hr.height) return;
      var cajas = cajasDeTexto(host);
      var esInicio = host.matches('.hero:not(.hero--compact)') && window.innerWidth >= 1024;
      var esHeroCorp = document.body.classList.contains('corp-standalone') && host.matches('.hero');
      function libre(x, y, s) {
        if (x + s > hr.width || y + s > hr.height) return false;
        if (esInicio && x > hr.width * 0.66) return false; // no sobre el rostro de la foto
        if (esHeroCorp && y > hr.height * 0.15) return false;  // solo la franja de arriba, nunca sobre las personas
        var r = { left: hr.left + x, top: hr.top + y, right: hr.left + x + s, bottom: hr.top + y + s };
        return !choca(r, cajas, 16);
      }
      capa.querySelectorAll('.xmas-sparkle').forEach(function (el) {
        var s = parseFloat(el.style.width) || 10;
        // Si su lugar actual sigue libre, no se mueve (evita saltos al recalcular)
        if (el.dataset.x && el.style.display !== 'none' && libre(+el.dataset.x, +el.dataset.y, s)) return;
        var puesto = false;
        for (var intento = 0; intento < 30 && !puesto; intento++) {
          var x = rnd(0.02, 0.97) * hr.width, y = rnd(0.04, 0.92) * hr.height;
          if (!libre(x, y, s)) continue;
          el.dataset.x = x.toFixed(0);
          el.dataset.y = y.toFixed(0);
          el.style.left = el.dataset.x + 'px';
          el.style.top = el.dataset.y + 'px';
          el.style.display = '';
          puesto = true;
        }
        if (!puesto) el.style.display = 'none';
      });
    }
    ubicar();
    alRedimensionar.push(ubicar);
    observarVisibilidad(host);
  }

  // Pausa todas las animaciones de una sección cuando no está a la vista
  function observarVisibilidad(host) {
    if (!('IntersectionObserver' in window) || host.__xmasObs) return;
    host.__xmasObs = new IntersectionObserver(function (entradas) {
      var ultima = entradas[entradas.length - 1];
      host.classList.toggle('xmas-fuera', !ultima.isIntersecting);
    });
    host.__xmasObs.observe(host);
  }

  // ---- Instalación colgante en el hero (se oculta la pieza que tape texto) ----
  function instalacion(host) {
    if (host.querySelector(':scope > .xmas-ornaments')) return;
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

    // ¿La pieza (esfera/estrella o su hilo) toca texto?
    function tocaTexto(pieza, cajas) {
      var svg = pieza.querySelector('svg');
      var cuerpo = (svg || pieza).getBoundingClientRect();
      if (!cuerpo.width) return false;
      if (choca(cuerpo, cajas, 10)) return true;
      if (!svg) return false;
      var b = pieza.getBoundingClientRect(), cx = (cuerpo.left + cuerpo.right) / 2;
      return choca({ left: cx - 2, right: cx + 2, top: b.top, bottom: cuerpo.top }, cajas, 4);
    }

    // Las piezas ocultas no ocupan lugar, así que las demás se corren hacia el
    // borde. Se revisan desde la más cercana al borde (su posición ya no cambia).
    function revisar() {
      var piezas = Array.prototype.slice.call(cont.querySelectorAll('.xmas-ornament, .xmas-strand'));
      piezas.forEach(function (pz) { pz.classList.remove('xmas-oculto'); });
      var estilo = getComputedStyle(cont);
      if (estilo.display === 'none') return;
      // El lado de anclaje lo declara el CSS (--xmas-ancla); se empieza por ese borde
      if (estilo.getPropertyValue('--xmas-ancla').trim() !== 'izquierda') piezas.reverse();
      var cajas = cajasDeTexto(host);
      for (var vuelta = 0; vuelta < 4; vuelta++) { // repetir hasta que no cambie nada
        var cambio = false;
        piezas.forEach(function (pz) {
          if (pz.classList.contains('xmas-oculto') || getComputedStyle(pz).display === 'none') return;
          if (tocaTexto(pz, cajas)) { pz.classList.add('xmas-oculto'); cambio = true; }
        });
        if (!cambio) break;
      }
    }
    revisar();
    alRedimensionar.push(revisar);
  }

  // Saludo del día: en su propia línea y tocable (abre WhatsApp)
  function saludo(host) {
    var contenido = host.querySelector('.hero__content');
    if (!contenido || contenido.querySelector('.xmas-greeting')) return;
    var s = saludoDelDia();
    var el = document.createElement(s.cta ? 'a' : 'p');
    el.className = 'xmas-greeting' + (s.texto.length > 30 ? ' xmas-greeting--largo' : '');
    if (s.cta) {
      el.href = s.wa;
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
      el.setAttribute('aria-label', s.texto + (esCorp ? ': escríbanos' : ': escríbenos') + ' por WhatsApp (se abre en una pestaña nueva)');
    }
    el.innerHTML = destelloSimple(12) + '<span>' + s.texto + (s.cta ? '\u00a0<span aria-hidden="true">→</span>' : '') + '</span>';
    contenido.insertBefore(el, contenido.firstChild);
  }

  // ---- Resto del sitio ----
  function guirnaldasSuperiores() {
    var navbar = document.getElementById('navbar');
    if (navbar) montarGuirnalda(navbar, 'xmas-garland--nav');
    var corp = document.querySelector('.corp-topbar');
    if (corp) {
      montarGuirnalda(corp, 'xmas-garland--corp');
      observarVisibilidad(corp);
    }
  }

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
      if (cta.querySelector(':scope > .xmas-garland')) return;
      montarGuirnalda(cta, 'xmas-garland--cta');
      destellos(cta, movil ? 4 : 6);
    });
  }

  // Solo los enlaces genéricos (sin mensaje o con "…sus servicios"); los que tienen
  // su propio contexto (promo, sucursal, corporativo, CTA de citas) no se tocan.
  function whatsappFestivo() {
    if (document.body.classList.contains('corp-standalone')) return; // página B2B: sin mensaje de compras
    document.querySelectorAll('a[href*="wa.me/' + WA_CENTRAL + '"]').forEach(function (a) {
      if (a.closest('.cta-section, .xmas-greeting, .xmas-gift')) return;
      var texto = seguro(function () { return decodeURIComponent((a.href.split('text=')[1] || '').replace(/\+/g, ' ')); });
      if (texto === null || (texto && texto.indexOf('sobre sus servicios') === -1)) return;
      a.href = wa(WA_GENERAL);
    });
  }

  function ideaRegalo() {
    var card = document.querySelector('.svc-card--featured');
    if (!card || card.querySelector('.xmas-gift')) return;
    var boton = card.querySelector('.btn');
    var a = document.createElement('a');
    a.className = 'xmas-gift';
    a.href = wa(WA_REGALO);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.innerHTML = '<i class="fas fa-gift" aria-hidden="true"></i>' +
      '<span>¿Buscas un regalo? Unos lentes de sol de marca nunca fallan\u00a0<span aria-hidden="true">→</span></span>';
    if (boton) {
      card.insertBefore(a, boton);
      boton.style.marginTop = '0.9rem';
    } else {
      card.appendChild(a);
    }
  }

  function avisoSucursales() {
    // directorio de sucursales.html (lista + mapa); el id viejo queda por si acaso
    var grid = document.querySelector('.sx-layout') || document.getElementById('sucursales-grid');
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
    if (document.querySelector('.xmas-footer')) return null;
    var p = document.createElement('p');
    p.className = 'xmas-footer';
    p.innerHTML = destelloSimple(10) + '<span>' + textoFooter() + '</span>' + destelloSimple(10);
    var bottom = document.querySelector('.footer__bottom .container');
    var copyCorp = document.querySelector('.corp-footer__copy');
    if (bottom) bottom.insertBefore(p, bottom.firstChild);
    else if (copyCorp) copyCorp.parentNode.insertBefore(p, copyCorp);
    else return null;
    return p;
  }

  // Control de pausa (WCAG 2.2.2): uno visible en el pie y otro al inicio,
  // invisible hasta que recibe el foco con el teclado.
  function controlesPausa(despuesDe) {
    if (reducido) return; // con movimiento reducido ya está todo quieto
    var botones = [];
    function crear(clase) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = clase;
      b.textContent = 'Pausar animaciones navideñas';
      b.addEventListener('click', function () {
        quieto = !quieto;
        root.classList.toggle('navidad-quieto', quieto);
        seguro(function () { localStorage.setItem('vp-navidad-quieto', quieto ? '1' : '0'); });
        botones.forEach(function (x) { x.setAttribute('aria-pressed', quieto ? 'true' : 'false'); });
      });
      b.setAttribute('aria-pressed', quieto ? 'true' : 'false');
      botones.push(b);
      return b;
    }
    document.body.insertBefore(crear('xmas-pausa xmas-pausa--salto'), document.body.firstChild);
    var visible = crear('xmas-pausa');
    if (despuesDe) despuesDe.insertAdjacentElement('afterend', visible);
    else (document.querySelector('footer') || document.body).appendChild(visible);
  }

  // ---- Arranque: decorar solo cuando el CSS cargó y el DOM está listo ----
  var listo = false;
  function decorar() {
    if (listo) return;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', decorar);
      return;
    }
    listo = true;
    guirnaldasSuperiores();
    brilloPromo();
    document.querySelectorAll('.hero, main > section.section--dark:first-child').forEach(function (h) {
      saludo(h);
      destellos(h, movil ? 5 : 8);
      instalacion(h);
    });
    seccionFinal();
    whatsappFestivo();
    ideaRegalo();
    avisoSucursales();
    controlesPausa(footer());

    // Recalcular posiciones al cambiar el ancho, al cargar las fuentes y
    // cuando terminan las animaciones de entrada (AOS).
    function recalcular() { alRedimensionar.forEach(function (fn) { fn(); }); }
    var t, anchoPrevio = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === anchoPrevio) return; // la barra del navegador móvil no cuenta
      anchoPrevio = window.innerWidth;
      clearTimeout(t);
      t = setTimeout(recalcular, 200);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(recalcular);
    setTimeout(recalcular, 1600);
    setTimeout(recalcular, 3200);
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
