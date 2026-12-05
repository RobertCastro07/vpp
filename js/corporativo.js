/* ================================================
   Visual Point Panamá — corporativo.js
   Interacción de la página del Programa Empresarial
   (corporativo.html). Sin dependencias.

   · Entrada del hero al quitarse el preloader
   · Revelado al hacer scroll, contadores, resaltador
   · Barra de progreso, índice lateral, línea de tiempo
   · Lupa "enfocar" sobre la pared de aros
   · Asesor de rostro (6 formas, se transforman)
   · Pausa guiada 20·20·20, chat de pacientes
   · Formulario → WhatsApp del programa (+507 6030-7492)
   Respeta prefers-reduced-motion en todo.
================================================ */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA_PROGRAMA = '50760307492';
  root.classList.add('cx-js');

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function enVista(el, cb, opts) {
    if (!('IntersectionObserver' in window)) { cb(true, el); return null; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { cb(e.isIntersecting, e.target, io); });
    }, opts || { threshold: 0 });
    io.observe(el);
    return io;
  }

  // ---------------------------------------------
  // Hero: entra cuando se va el preloader
  // ---------------------------------------------
  function listo() { root.classList.add('cx-ready'); }
  (function () {
    var loader = document.getElementById('page-loader');
    if (reduced || !loader || loader.classList.contains('loader-hidden')) { listo(); return; }
    var mo = new MutationObserver(function () {
      if (loader.classList.contains('loader-hidden')) { mo.disconnect(); listo(); }
    });
    mo.observe(loader, { attributes: true, attributeFilter: ['class'] });
    setTimeout(listo, 2200); // por si acaso (la pantalla dura 1,6 s como máximo)
  })();

  // ---------------------------------------------
  // Revelado al hacer scroll + contadores
  // ---------------------------------------------
  function revelar() {
    var items = $$('[data-cx]');
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  // Los dígitos pueden tener anchos distintos ("388" es más ancho que
  // "411"), y "US$411 mil millones" pasaba de una a dos líneas a mitad de
  // la animación, moviendo toda la página. Para que la línea no salte:
  //  · el número nunca es más angosto que su valor final (min-width en em,
  //    así escala con el tamaño de letra), y
  //  · si el valor final cabe en una línea, la línea no se parte (nowrap):
  //    un valor intermedio algo más ancho solo invade el espacio entre columnas.
  function reservar(el) {
    var linea = el.parentNode;
    var actual = el.textContent;
    el.textContent = el.getAttribute('data-cx-count');
    el.style.minWidth = '';
    linea.style.whiteSpace = 'nowrap';
    var alto1 = linea.offsetHeight;
    linea.style.whiteSpace = '';
    var cabe = linea.offsetHeight <= alto1 + 1;
    var fs = parseFloat(getComputedStyle(el).fontSize) || 16;
    el.style.minWidth = (el.getBoundingClientRect().width / fs).toFixed(3) + 'em';
    linea.style.whiteSpace = cabe ? 'nowrap' : '';
    el.textContent = actual;
  }

  function contadores() {
    var nums = $$('[data-cx-count]');
    if (reduced || !('IntersectionObserver' in window)) return; // ya muestran el valor final
    nums.forEach(function (el) {
      var prev = el.previousElementSibling;
      // El lector de pantalla oye siempre el valor final, nunca "0" ni los intermedios
      var sr = document.createElement('span');
      sr.className = 'cx-sr';
      sr.textContent = el.getAttribute('data-cx-count');
      el.setAttribute('aria-hidden', 'true');
      el.parentNode.insertBefore(sr, el.nextSibling);
      el.style.display = 'inline-block';
      el.style.textAlign = prev && prev.classList.contains('cx-plus') ? 'left' : 'right';
      reservar(el);
      el.textContent = '0';
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { nums.forEach(reservar); });
    }
    var tRes = 0;
    window.addEventListener('resize', function () {
      clearTimeout(tRes);
      tRes = setTimeout(function () { nums.forEach(reservar); }, 150);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var el = e.target, fin = parseInt(el.getAttribute('data-cx-count'), 10), t0 = performance.now(), dur = 1500;
        (function paso(now) {
          var p = Math.min(1, (now - t0) / dur);
          el.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(paso);
        })(t0);
      });
    }, { threshold: 0.6 });
    nums.forEach(function (el) { io.observe(el); });
  }

  // ---------------------------------------------
  // Anclas internas: sin barra fija, el destino queda arriba del todo
  // (se adelanta al scroll genérico de main.js, que resta una navbar)
  // ---------------------------------------------
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute('href');
    if (!id || id.length < 2) return;
    var destino = document.getElementById(id.slice(1));
    if (!destino) return;
    e.preventDefault();
    e.stopPropagation();
    var top = destino.getBoundingClientRect().top + window.pageYOffset;
    if (reduced) {
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, top);
      root.style.scrollBehavior = '';
    } else {
      window.scrollTo({ top: top, behavior: 'smooth' });
    }
    if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1');
    destino.focus({ preventScroll: true });
  }, true);

  // ---------------------------------------------
  // Scroll: progreso, índice, dial, línea de tiempo, optotipos
  // ---------------------------------------------
  var barra = $('.cx-progress');
  var indice = $('.cx-index');
  var enlacesIndice = indice ? $$('a', indice) : [];
  var secciones = $$('main > section');
  var dialHero = $('.cx-dial');
  var dialCierre = $('.cx-cierre__dial');
  var pasos = $('[data-cx-steps]');
  var puntos = pasos ? $$('.cx-step', pasos) : [];
  var reto = $('.cx-reto');
  var letras = reto ? $$('.cx-e', reto) : [];
  var mqHorizontal = window.matchMedia('(min-width: 900px)');
  var pendiente = false;

  function temaDe(sec) {
    if (sec.classList.contains('cx-sec--ivory')) return 'ivory';
    if (sec.classList.contains('cx-sec--gold')) return 'gold';
    return 'ink';
  }

  function actualizar() {
    pendiente = false;
    var y = window.pageYOffset;
    var vh = window.innerHeight;
    var total = document.documentElement.scrollHeight - vh;

    if (barra) barra.style.setProperty('--cx-p', total > 0 ? clamp(y / total, 0, 1).toFixed(4) : 0);

    // Índice lateral: sección bajo el centro de la pantalla
    if (indice && getComputedStyle(indice).display !== 'none') {
      var medio = vh / 2, tema = 'ink', activo = null;
      secciones.forEach(function (s) {
        var r = s.getBoundingClientRect();
        if (r.top <= medio && r.bottom > medio) tema = temaDe(s);
      });
      enlacesIndice.forEach(function (a) {
        var s = document.getElementById(a.getAttribute('href').slice(1));
        if (s && s.getBoundingClientRect().top <= medio) activo = a;
      });
      indice.setAttribute('data-theme', tema);
      enlacesIndice.forEach(function (a) {
        var on = a === activo;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }

    if (!reduced) {
      if (dialHero) dialHero.style.setProperty('--cx-rot', (y * 0.05).toFixed(2) + 'deg');
      if (dialCierre) {
        var rc = dialCierre.getBoundingClientRect();
        if (rc.bottom > 0 && rc.top < vh) dialCierre.style.setProperty('--cx-rot2', (y * 0.03).toFixed(2) + 'deg');
      }
      if (letras.length) {
        var rr = reto.getBoundingClientRect();
        if (rr.bottom > 0 && rr.top < vh) {
          var base = Math.floor(y / 150);
          letras.forEach(function (l, i) { l.style.setProperty('--r', ((base + i * 3 + (i % 2)) * 90) + 'deg'); });
        }
      }
    }

    // Línea de tiempo del programa
    if (pasos) {
      var r = pasos.getBoundingClientRect();
      var horiz = mqHorizontal.matches;
      var p = reduced ? 1 : (horiz ? (vh * 0.85 - r.top) / (vh * 0.4) : (vh * 0.62 - r.top) / r.height);
      p = clamp(p, 0, 1);
      pasos.style.setProperty('--p', p.toFixed(3));
      puntos.forEach(function (li) {
        var d = li.querySelector('.cx-step__dot').getBoundingClientRect();
        var f = horiz ? (d.left - r.left) / r.width : (d.top - r.top) / r.height;
        li.classList.toggle('is-on', p >= f - 0.002);
      });
    }
  }
  function alScroll() { if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); } }

  // ---------------------------------------------
  // Clientes: marquesina continua sin huecos + pausa
  // ---------------------------------------------
  function marquesinas() {
    var sec = $('.cx-clientes');
    if (!sec) return;
    var filas = $$('.cx-marquee', sec);
    var boton = $('[data-cx-marquee-toggle]', sec);
    var etiqueta = $('[data-cx-marquee-label]', sec);
    if (reduced) return;

    function armar(m) {
      var track = $('.cx-marquee__track', m);
      var listas = $$('.cx-marquee__list', track);
      var primera = listas[0];
      for (var i = 1; i < listas.length; i++) track.removeChild(listas[i]);
      var w = primera.getBoundingClientRect().width;
      if (!w) return;
      var copias = Math.ceil(m.clientWidth / w) + 1;
      for (var k = 0; k < copias; k++) {
        var c = primera.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        track.appendChild(c);
      }
      track.style.setProperty('--cx-shift', (-w).toFixed(1) + 'px');
      track.style.setProperty('--cx-dur', (w / 50).toFixed(1) + 's');
    }
    function armarTodo() { filas.forEach(armar); }
    armarTodo();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(armarTodo);
    var t = 0, ancho = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === ancho) return; // ignora la barra del navegador en móvil
      ancho = window.innerWidth;
      clearTimeout(t);
      t = setTimeout(armarTodo, 200);
    });

    enVista(sec, function (dentro) { sec.classList.toggle('is-off', !dentro); });

    if (boton) {
      boton.addEventListener('click', function () {
        var pausado = sec.classList.toggle('is-paused');
        boton.setAttribute('data-paused', pausado ? 'true' : 'false');
        if (etiqueta) etiqueta.textContent = pausado ? 'Reanudar' : 'Pausar';
      });
    }
  }

  // ---------------------------------------------
  // Lupa "enfocar" sobre la pared de aros
  // ---------------------------------------------
  function lupa() {
    var lens = $('[data-cx-lens]');
    if (!lens) return;
    var cur = { x: 0.62, y: 0.5 }, obj = { x: 0.62, y: 0.5 };
    var ultimoToque = -1e9, visible = false, raf = 0, t0 = performance.now();
    var mqDesk = window.matchMedia('(min-width: 1024px)');

    function radio() {
      var r = lens.getBoundingClientRect();
      var rad = mqDesk.matches ? clamp(r.height * 0.19, 120, 175) : clamp(Math.min(r.width, r.height) * 0.3, 64, 130);
      lens.style.setProperty('--r', rad.toFixed(0) + 'px');
    }
    function mover(e) {
      var r = lens.getBoundingClientRect();
      obj.x = clamp((e.clientX - r.left) / r.width, 0, 1);
      obj.y = clamp((e.clientY - r.top) / r.height, 0, 1);
      ultimoToque = performance.now();
      lens.classList.add('is-touched');
      seguir();
    }
    function cuadro(now) {
      raf = 0;
      if (!visible) return;
      if (!reduced && now - ultimoToque > 2600) {
        var t = (now - t0) / 1000;
        if (mqDesk.matches) {
          obj.x = 0.72 + 0.15 * Math.sin(t * 0.42);
          obj.y = 0.5 + 0.24 * Math.sin(t * 0.67 + 1.2);
        } else {
          obj.x = 0.5 + 0.27 * Math.sin(t * 0.42);
          obj.y = 0.5 + 0.2 * Math.sin(t * 0.67 + 1.2);
        }
      }
      var k = reduced ? 1 : 0.12;
      cur.x += (obj.x - cur.x) * k;
      cur.y += (obj.y - cur.y) * k;
      var r = lens.getBoundingClientRect();
      lens.style.setProperty('--x', (cur.x * r.width).toFixed(1) + 'px');
      lens.style.setProperty('--y', (cur.y * r.height).toFixed(1) + 'px');
      var quieto = Math.abs(obj.x - cur.x) < 0.0005 && Math.abs(obj.y - cur.y) < 0.0005;
      if (!reduced || !quieto) raf = requestAnimationFrame(cuadro);
    }
    function seguir() { if (!raf && visible) raf = requestAnimationFrame(cuadro); }

    lens.addEventListener('pointermove', mover);
    lens.addEventListener('pointerdown', mover);
    // En escritorio el texto está encima: escuchamos toda la sección
    var sec = lens.closest('section');
    if (sec) sec.addEventListener('pointermove', function (e) {
      if (mqDesk.matches && e.pointerType === 'mouse' && !lens.contains(e.target)) mover(e);
    });
    radio();
    window.addEventListener('resize', function () { radio(); seguir(); });
    enVista(lens, function (dentro) { visible = dentro; if (dentro) seguir(); });
  }

  // ---------------------------------------------
  // Asesor de rostro: 6 formas que se transforman
  // ---------------------------------------------
  // Modelo de rostro: dos superelipses unidas en el punto más ancho.
  //   T coronilla · C mentón · yW altura del punto más ancho · W medio ancho máximo
  //   pU / pL: forma de la parte alta / baja (2 = elipse, >2 más cuadrada, <2 más en punta)
  var GUIAS = [115, 200, 285]; // frente, pómulos, mandíbula (líneas del SVG)
  var ROSTROS = {
    cuadrado:   { T: 44, C: 346, yW: 196, W: 126, pU: 3.6,  pL: 4.6,  nombre: 'cuadrado',   aro: 'redondo' },
    redondo:    { T: 50, C: 342, yW: 196, W: 134, pU: 2.0,  pL: 2.0,  nombre: 'redondo',    aro: 'rect' },
    ovalado:    { T: 36, C: 360, yW: 185, W: 112, pU: 2.1,  pL: 2.0,  nombre: 'ovalado',    aro: 'clasico' },
    corazon:    { T: 38, C: 360, yW: 150, W: 128, pU: 2.6,  pL: 1.45, nombre: 'corazón',    aro: 'aire' },
    triangular: { T: 46, C: 350, yW: 262, W: 130, pU: 1.8,  pL: 3.2,  nombre: 'triangular', aro: 'gato' },
    diamante:   { T: 36, C: 360, yW: 196, W: 130, pU: 1.45, pL: 1.45, nombre: 'diamante',   aro: 'oval' }
  };
  var CLAVES = ['T', 'C', 'yW', 'W', 'pU', 'pL'];

  function superelipse(W, s, p) { return W * Math.pow(1 - Math.pow(clamp(s, 0, 1), p), 1 / p); }
  function ancho(f, y) {
    return y <= f.yW ? superelipse(f.W, (f.yW - y) / (f.yW - f.T), f.pU)
                     : superelipse(f.W, (y - f.yW) / (f.C - f.yW), f.pL);
  }
  function trazo(f) {
    var N = 28, der = [], i, s;
    // coronilla → punto más ancho → mentón (más puntos donde la curva es más cerrada)
    for (i = N; i >= 0; i--) {
      s = Math.sin(i / N * Math.PI / 2);
      der.push([200 + superelipse(f.W, s, f.pU), f.yW - s * (f.yW - f.T)]);
    }
    for (i = 1; i <= N; i++) {
      s = Math.sin(i / N * Math.PI / 2);
      der.push([200 + superelipse(f.W, s, f.pL), f.yW + s * (f.C - f.yW)]);
    }
    var izq = der.slice(1, -1).reverse().map(function (q) { return [400 - q[0], q[1]]; });
    return 'M' + der.concat(izq).map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') + 'Z';
  }
  function mezcla(a, b, e) {
    var r = {};
    CLAVES.forEach(function (k) { r[k] = a[k] + (b[k] - a[k]) * e; });
    return r;
  }

  // Aros dibujados para el lente izquierdo; el derecho es su espejo
  var AROS = {
    redondo: '<circle class="cx-gl" cx="144" cy="176" r="33"/>',
    rect:    '<rect class="cx-gl" x="100" y="152" width="88" height="48" rx="6"/>',
    clasico: '<path class="cx-gl" d="M102 153H184Q191 153 190 160L185 190Q183 201 172 201H118Q107 201 105 190L98 160Q97 153 102 153Z"/>',
    aire:    '<path class="cx-gl cx-gl--thin" d="M110 156H178Q186 156 188 164L192 184Q194 204 172 204H116Q94 204 96 184L100 164Q102 156 110 156Z"/><circle class="cx-gl cx-gl--line" cx="104" cy="163" r="2.5"/>',
    gato:    '<path class="cx-gl cx-gl--thin" d="M100 152Q142 149 188 160Q191 190 163 200Q122 208 107 184Q101 171 100 152Z"/><path class="cx-gl cx-gl--brow" d="M100 152Q142 149 188 160"/>',
    oval:    '<ellipse class="cx-gl" cx="144" cy="176" rx="45" ry="29"/>'
  };
  var PUENTES = {
    redondo: 'M177 172Q200 160 223 172',
    rect:    'M188 170Q200 163 212 170',
    clasico: 'M190 166Q200 159 210 166',
    aire:    'M188 166H212',
    gato:    'M188 162Q200 156 212 162',
    oval:    'M189 170Q200 162 211 170'
  };

  function asesor() {
    var sec = $('.cx-rostro');
    if (!sec) return;
    var svg = $('.cx-face__svg', sec);
    var contorno = $('.cx-face__outline', sec);
    var capaSpans = $('.cx-face__spans', sec);
    var capaAros = $('.cx-face__glasses', sec);
    var nombre = $('[data-cx-face-name]', sec);
    var consejo = $('[data-cx-advice]', sec);
    var lineas = $$('.cx-face__line', sec);
    var textos = $$('.cx-face__guides text', sec);
    var botones = $$('.cx-shape', sec);
    var NS = 'http://www.w3.org/2000/svg';
    if (!svg || !botones.length) return;

    // Aros (todos montados, se cruzan con opacidad)
    var html = '';
    Object.keys(AROS).forEach(function (k) {
      html += '<g data-aro="' + k + '">' + AROS[k] +
              '<g transform="translate(400 0) scale(-1 1)">' + AROS[k] + '</g>' +
              '<path class="cx-gl cx-gl--line" d="' + PUENTES[k] + '"/></g>';
    });
    capaAros.innerHTML = html;

    // Medidas de ancho en frente, pómulos y mandíbula
    var spans = GUIAS.map(function (y) {
      var g = document.createElementNS(NS, 'g');
      g.innerHTML = '<line/><circle r="3"/><circle r="3"/>';
      capaSpans.appendChild(g);
      return { y: y, l: g.firstChild, a: g.childNodes[1], b: g.childNodes[2] };
    });

    // Íconos mini en cada botón
    botones.forEach(function (b) {
      var ico = $('.cx-shape__ico', b);
      var f = ROSTROS[b.getAttribute('data-face')];
      if (!ico || !f) return;
      ico.setAttribute('viewBox', '50 20 300 356');
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', trazo(f));
      ico.appendChild(p);
    });

    var actual = mezcla(ROSTROS.ovalado, ROSTROS.ovalado, 0);
    var animando = 0;

    function pintar(f) {
      contorno.setAttribute('d', trazo(f));
      var anchos = spans.map(function (s) { return ancho(f, s.y); });
      var max = Math.max.apply(null, anchos);
      spans.forEach(function (s, i) {
        var y = s.y, w = anchos[i] - 6;
        s.l.setAttribute('x1', 200 - w); s.l.setAttribute('x2', 200 + w);
        s.l.setAttribute('y1', y); s.l.setAttribute('y2', y);
        s.a.setAttribute('cx', 200 - w); s.a.setAttribute('cy', y);
        s.b.setAttribute('cx', 200 + w); s.b.setAttribute('cy', y);
        var hot = anchos[i] >= max - 4;
        s.l.classList.toggle('is-hot', hot);
        if (lineas[i]) lineas[i].classList.toggle('is-hot', hot);
        if (textos[i]) textos[i].classList.toggle('is-hot', hot);
      });
    }

    function elegir(boton, porUsuario) {
      var clave = boton.getAttribute('data-face');
      var destino = ROSTROS[clave];
      if (!destino) return;
      botones.forEach(function (b) { b.setAttribute('aria-pressed', b === boton ? 'true' : 'false'); });
      if (nombre) nombre.textContent = destino.nombre;
      var d = $('.cx-shape__d', boton);
      if (consejo && d) consejo.textContent = d.textContent;
      $$('g[data-aro]', capaAros).forEach(function (g) {
        g.classList.toggle('is-on', g.getAttribute('data-aro') === destino.aro);
      });
      if (porUsuario) detenerAuto();

      var desde = actual, t0 = performance.now(), dur = reduced ? 0 : 750;
      cancelAnimationFrame(animando);
      (function paso(now) {
        var p = dur ? Math.min(1, (now - t0) / dur) : 1;
        var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        actual = mezcla(desde, destino, e);
        pintar(actual);
        if (p < 1) animando = requestAnimationFrame(paso);
      })(t0);
    }

    botones.forEach(function (b) {
      b.addEventListener('click', function () { elegir(b, true); });
    });

    // Avance automático mientras está en pantalla, hasta que el usuario toque
    var CICLO = 3600, timer = 0, auto = !reduced, dentro = false;
    sec.style.setProperty('--cx-cycle', CICLO + 'ms');
    function siguiente() {
      var i = botones.findIndex(function (b) { return b.getAttribute('aria-pressed') === 'true'; });
      elegir(botones[(i + 1) % botones.length], false);
    }
    function iniciarAuto() {
      if (!auto || !dentro || timer) return;
      sec.classList.add('is-auto');
      timer = setInterval(siguiente, CICLO);
    }
    function pausarAuto() { clearInterval(timer); timer = 0; sec.classList.remove('is-auto'); }
    // Botón Pausar / Reanudar del recorrido automático (WCAG 2.2.2)
    var toggle = $('[data-cx-face-toggle]', sec);
    var toggleTxt = $('[data-cx-face-label]', sec);
    function marcarToggle() {
      if (!toggle) return;
      toggle.setAttribute('data-paused', auto ? 'false' : 'true');
      if (toggleTxt) toggleTxt.textContent = auto ? 'Pausar' : 'Reanudar';
    }
    function detenerAuto() { auto = false; pausarAuto(); marcarToggle(); }
    if (toggle) {
      if (reduced) toggle.hidden = true;
      toggle.addEventListener('click', function () {
        if (auto) { detenerAuto(); return; }
        auto = true;
        marcarToggle();
        siguiente();
        iniciarAuto();
      });
    }
    sec.addEventListener('focusin', function (e) { if (e.target.closest('.cx-shapes')) detenerAuto(); });

    var inicial = $('.cx-shape[aria-pressed="true"]', sec) || botones[0];
    elegir(inicial, false);
    enVista($('.cx-face', sec) || sec, function (v) {
      dentro = v;
      if (v) iniciarAuto(); else pausarAuto();
    }, { threshold: 0.35 });
  }

  // ---------------------------------------------
  // Chat: los mensajes de pacientes van llegando
  // ---------------------------------------------
  function chat() {
    var lista = $('[data-cx-chat]');
    if (!lista) return;
    var burbujas = $$('.cx-bubble', lista);
    if (reduced || !('IntersectionObserver' in window)) {
      burbujas.forEach(function (b) { b.classList.add('is-shown'); });
      return;
    }
    var empezado = false;
    enVista(lista, function (v, el, io) {
      if (!v || empezado) return;
      empezado = true;
      if (io) io.disconnect();
      (function mostrar(i) {
        if (i >= burbujas.length) return;
        var escribiendo = document.createElement('li');
        escribiendo.className = 'cx-typing';
        escribiendo.setAttribute('aria-hidden', 'true');
        escribiendo.innerHTML = '<span></span><span></span><span></span>';
        lista.appendChild(escribiendo);
        setTimeout(function () {
          lista.removeChild(escribiendo);
          burbujas[i].classList.add('is-shown', 'is-new');
          setTimeout(function () { mostrar(i + 1); }, 550);
        }, i === 0 ? 450 : 900);
      })(0);
    }, { threshold: 0.45 });
  }

  // ---------------------------------------------
  // Pausa guiada de 20 segundos (regla 20·20·20)
  // ---------------------------------------------
  function pausa() {
    var caja = $('.cx-try');
    if (!caja) return;
    var btnIr = $('[data-cx-try-start]', caja);
    var btnParar = $('[data-cx-try-stop]', caja);
    var cta = $('[data-cx-try-cta]', caja);
    var num = $('[data-cx-try-count]', caja);
    var msg = $('[data-cx-try-msg]', caja);
    var aro = $('.cx-try__bar', caja);
    var timer = 0, fin = 0, ultimo = 20;
    var MSG_INICIO = msg ? msg.textContent : '';

    function anillo(frac, suave) {
      aro.style.transition = suave && !reduced ? 'stroke-dashoffset 1s linear' : 'none';
      aro.style.strokeDashoffset = (100 * (1 - frac)).toFixed(2);
    }
    function tic() {
      var quedan = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
      if (quedan === ultimo) return;
      ultimo = quedan;
      num.textContent = quedan;
      anillo(quedan / 20, true);
      if (quedan === 10) msg.textContent = '…durante al menos 20 segundos. ¡Ya casi!';
      if (quedan === 0) terminar();
    }
    function empezar() {
      clearInterval(timer);
      ultimo = 20;
      num.textContent = '20';
      anillo(1, false);
      msg.textContent = 'Mire un punto a unos 6 metros de distancia…';
      caja.classList.add('is-running');
      btnIr.hidden = true;
      cta.hidden = true;
      btnParar.hidden = false;
      btnParar.focus();
      fin = Date.now() + 20000;
      timer = setInterval(tic, 200);
    }
    function terminar() {
      clearInterval(timer);
      caja.classList.remove('is-running');
      msg.textContent = '¡Listo! Repita la pausa cada 20 minutos frente a la pantalla.';
      var teniaFoco = document.activeElement === btnParar;
      btnParar.hidden = true;
      btnIr.hidden = false;
      btnIr.textContent = 'Repetir la pausa';
      cta.hidden = false;
      if (teniaFoco) cta.focus();
    }
    function parar() {
      clearInterval(timer);
      caja.classList.remove('is-running');
      num.textContent = '20';
      anillo(1, false);
      msg.textContent = MSG_INICIO;
      btnParar.hidden = true;
      btnIr.hidden = false;
      btnIr.focus();
    }
    btnIr.addEventListener('click', empezar);
    btnParar.addEventListener('click', parar);
  }

  // ---------------------------------------------
  // Formulario → WhatsApp del programa
  // ---------------------------------------------
  function formulario() {
    var form = $('[data-cx-form]');
    if (!form) return;
    var error = $('.cx-form__error', form);
    var requeridos = $$('[required]', form);

    function nombreCampo(campo) {
      var l = form.querySelector('label[for="' + campo.id + '"]');
      return l ? l.childNodes[0].textContent.trim() : campo.name;
    }
    function valido(campo) {
      var v = campo.value.trim();
      if (!v) return false;
      if (campo.type === 'number') return /^\d+$/.test(v) && parseInt(v, 10) >= 1;
      return true;
    }
    requeridos.forEach(function (c) {
      c.addEventListener('input', function () {
        if (c.getAttribute('aria-invalid') === 'true' && valido(c)) c.setAttribute('aria-invalid', 'false');
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var faltan = requeridos.filter(function (c) {
        var ok = valido(c);
        c.setAttribute('aria-invalid', ok ? 'false' : 'true');
        return !ok;
      });
      if (faltan.length) {
        error.textContent = 'Por favor complete: ' + faltan.map(nombreCampo).join(', ') + '.';
        error.hidden = false;
        faltan[0].focus();
        return;
      }
      error.hidden = true;
      var f = form.elements;
      var lineas = [
        'Hola, Dra. Adriana. Quiero agendar una jornada de salud visual para mi empresa.',
        '',
        '• Empresa: ' + f.empresa.value.trim(),
        '• Contacto: ' + f.nombre.value.trim(),
        '• Colaboradores: ' + f.colaboradores.value.trim(),
        '• Ubicación: ' + f.ubicacion.value.trim()
      ];
      var comentario = f.comentario.value.trim();
      if (comentario) lineas.push('• Comentario: ' + comentario);
      var url = 'https://wa.me/' + WA_PROGRAMA + '?text=' + encodeURIComponent(lineas.join('\n'));
      var w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (err) { /* nada */ } }
      else window.location.href = url;
    });
  }

  // ---------------------------------------------
  // Arranque
  // ---------------------------------------------
  function iniciar() {
    revelar();
    contadores();
    marquesinas();
    lupa();
    asesor();
    chat();
    pausa();
    formulario();
    actualizar();
    window.addEventListener('scroll', alScroll, { passive: true });
    window.addEventListener('resize', alScroll);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
