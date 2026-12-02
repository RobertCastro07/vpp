/* ================================================
   Visual Point Panamá — navidad.js
   Tema navideño (negro y dorado) que se activa y se
   desactiva SOLO según la fecha, sin volver a publicar.

   Temporada: del 1 de diciembre al 6 de enero (Día de
   Reyes), hora de Panamá. Se repite cada año.

   Vista previa fuera de temporada:  ?navidad=1
   Apagarlo en esta pestaña:         ?navidad=0
   Apagarlo para siempre: poner ACTIVO = false.
================================================ */
(function () {
  'use strict';

  var ACTIVO = true;                       // interruptor general
  var INICIO = { mes: 12, dia: 1 };        // 1 de diciembre
  var FIN = { mes: 1, dia: 6 };            // 6 de enero (Reyes), inclusive

  // Fecha actual en Panamá (UTC-5, sin horario de verano)
  var ahora = new Date(Date.now() - 5 * 3600 * 1000);
  var mes = ahora.getUTCMonth() + 1;
  var dia = ahora.getUTCDate();
  var anio = ahora.getUTCFullYear();

  function enTemporada() {
    if (mes === INICIO.mes) return dia >= INICIO.dia;
    if (mes === FIN.mes) return dia <= FIN.dia;
    return false;
  }

  // Overrides para revisar el tema (solo afectan esta pestaña)
  var forzado = null;
  try {
    var q = new URLSearchParams(window.location.search).get('navidad');
    if (q === '1' || q === '0') sessionStorage.setItem('vp-navidad', q);
    forzado = sessionStorage.getItem('vp-navidad');
  } catch (e) { /* sin storage: solo cuenta la fecha */ }

  var activo = forzado === '1' ? true : forzado === '0' ? false : (ACTIVO && enTemporada());
  if (!activo) return;

  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var movil = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;

  // ---- Hoja de estilos (misma carpeta base que este script) ----
  var script = document.currentScript;
  var base = script && script.src ? script.src.replace(/js\/navidad\.js(\?.*)?$/, '') : '';
  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = base + 'css/navidad.css';
  document.head.appendChild(css);
  document.documentElement.classList.add('navidad');

  var SVGNS = 'http://www.w3.org/2000/svg';

  // ---- 1. Guirnalda de luces bajo el menú ----
  function crearGuirnalda() {
    var navbar = document.getElementById('navbar');
    if (!navbar) return;
    var cont = document.createElement('div');
    cont.className = 'xmas-garland';
    cont.setAttribute('aria-hidden', 'true');
    navbar.appendChild(cont);

    function dibujar() {
      var w = cont.clientWidth || window.innerWidth;
      var h = 26;
      var tramos = Math.max(4, Math.round(w / 150));
      var paso = w / tramos;
      var caida = 11;
      var d = 'M0 2';
      var luces = '';
      var n = 0;
      for (var i = 0; i < tramos; i++) {
        var x0 = i * paso, x1 = x0 + paso, cx = x0 + paso / 2, cy = 2 + caida * 2;
        d += ' Q' + cx.toFixed(1) + ' ' + cy + ' ' + x1.toFixed(1) + ' 2';
        [0.2, 0.5, 0.8].forEach(function (t) {
          var x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
          var y = (1 - t) * (1 - t) * 2 + 2 * (1 - t) * t * cy + t * t * 2;
          var tono = ['a', 'b', 'c'][n % 3];
          luces += '<g class="xmas-bulb xmas-bulb--' + tono + '" style="animation-delay:' + ((n * 0.37) % 2.4).toFixed(2) + 's">' +
            '<rect x="' + (x - 1.6).toFixed(1) + '" y="' + (y - 0.5).toFixed(1) + '" width="3.2" height="3" rx="0.6" class="xmas-bulb__cap"/>' +
            '<ellipse cx="' + x.toFixed(1) + '" cy="' + (y + 6).toFixed(1) + '" rx="3.2" ry="4.6"/></g>';
          n++;
        });
      }
      cont.innerHTML = '<svg xmlns="' + SVGNS + '" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
        '<path d="' + d + '" class="xmas-garland__wire"/>' + luces + '</svg>';
    }

    dibujar();
    var t;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(dibujar, 200);
    });
  }

  // ---- 2. Copos dorados cayendo ----
  function crearNieve() {
    if (reducido) return;
    var capa = document.createElement('div');
    capa.className = 'xmas-snow';
    capa.setAttribute('aria-hidden', 'true');
    var total = movil ? 14 : 30;
    var html = '';
    for (var i = 0; i < total; i++) {
      var size = (2 + Math.random() * 4).toFixed(1);
      var dur = (10 + Math.random() * 12).toFixed(1);
      var delay = (-Math.random() * 22).toFixed(1);
      var drift = Math.round(-40 + Math.random() * 80);
      var left = (Math.random() * 100).toFixed(1);
      var op = (0.35 + Math.random() * 0.45).toFixed(2);
      var cls = Math.random() < 0.6 ? 'xmas-flake' : 'xmas-flake xmas-flake--white';
      html += '<span class="' + cls + '" style="left:' + left + '%;width:' + size + 'px;height:' + size + 'px;' +
        'opacity:' + op + ';animation-duration:' + dur + 's;animation-delay:' + delay + 's;--drift:' + drift + 'px"></span>';
    }
    capa.innerHTML = html;
    document.body.appendChild(capa);
  }

  // ---- 3. Esferas doradas colgando en el hero ----
  function esfera(id, r) {
    return '<svg xmlns="' + SVGNS + '" viewBox="0 0 60 66" width="' + r + '" height="' + Math.round(r * 1.1) + '">' +
      '<defs><radialGradient id="' + id + '" cx="35%" cy="35%" r="70%">' +
      '<stop offset="0" stop-color="#FFF1A8"/><stop offset=".35" stop-color="#FFD700"/>' +
      '<stop offset=".75" stop-color="#C9A800"/><stop offset="1" stop-color="#6b5600"/></radialGradient></defs>' +
      '<rect x="24" y="0" width="12" height="8" rx="2" fill="#C9A800"/>' +
      '<circle cx="30" cy="36" r="27" fill="url(#' + id + ')"/>' +
      '<path d="M8 32 Q30 42 52 32" stroke="#111" stroke-opacity=".35" stroke-width="2.5" fill="none"/>' +
      '<path d="M7 40 Q30 50 53 40" stroke="#111" stroke-opacity=".35" stroke-width="2.5" fill="none"/>' +
      '<ellipse cx="21" cy="25" rx="5" ry="8" fill="#fff" fill-opacity=".45" transform="rotate(30 21 25)"/></svg>';
  }
  function estrella(r) {
    return '<svg xmlns="' + SVGNS + '" viewBox="0 0 60 60" width="' + r + '" height="' + r + '">' +
      '<path d="M30 2l7.6 17.6L56 21l-14 12.6L46.4 52 30 42.4 13.6 52 18 33.6 4 21l18.4-1.4z" fill="#F5C800" stroke="#FFD700" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M30 12l4.2 9.8 10.3.8-7.8 7 2.4 10.2L30 34.6l-9.1 5.2 2.4-10.2-7.8-7 10.3-.8z" fill="#FFF1A8" fill-opacity=".55"/></svg>';
  }

  function decorarHero() {
    var heroes = document.querySelectorAll('.hero');
    heroes.forEach(function (hero, k) {
      var adornos = document.createElement('div');
      adornos.className = 'xmas-ornaments';
      adornos.setAttribute('aria-hidden', 'true');
      adornos.innerHTML =
        '<span class="xmas-ornament xmas-ornament--1">' + esfera('xg' + k + 'a', 44) + '</span>' +
        '<span class="xmas-ornament xmas-ornament--2">' + estrella(34) + '</span>' +
        '<span class="xmas-ornament xmas-ornament--3">' + esfera('xg' + k + 'b', 32) + '</span>';
      var overlay = hero.querySelector('.hero__overlay');
      if (overlay && overlay.nextSibling) hero.insertBefore(adornos, overlay.nextSibling);
      else hero.appendChild(adornos);

      // Saludo encima del contenido del hero
      var contenido = hero.querySelector('.hero__content');
      if (contenido && !contenido.querySelector('.xmas-greeting')) {
        var saludo = document.createElement('p');
        saludo.className = 'xmas-greeting';
        saludo.innerHTML = '<span class="xmas-greeting__star" aria-hidden="true">' + estrella(14) + '</span> ¡Felices fiestas!';
        contenido.insertBefore(saludo, contenido.firstChild);
      }
    });
  }

  // ---- 4. Mensaje en el pie de página ----
  function decorarFooter() {
    var bottom = document.querySelector('.footer__bottom .container');
    if (!bottom) return;
    var proximo = mes === 12 ? anio + 1 : anio;
    var texto = mes === 12
      ? 'Visual Point Panamá les desea felices fiestas y un próspero ' + proximo + '.'
      : 'Visual Point Panamá les desea un feliz y próspero ' + proximo + '.';
    var p = document.createElement('p');
    p.className = 'xmas-footer';
    p.innerHTML = '<span aria-hidden="true">✦</span> ' + texto + ' <span aria-hidden="true">✦</span>';
    bottom.insertBefore(p, bottom.firstChild);
  }

  function iniciar() {
    crearGuirnalda();
    decorarHero();
    decorarFooter();
    crearNieve();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
