/* ================================================
   Visual Point Panamá — links.js
   Página de links (ig.html → /ig, prefijo lk-). El HTML ya trae todos los
   links (lo escribe herramientas/generar-sucursales.js); aquí se agrega:
     · estado en vivo de cada sucursal y "X de 9 sucursales abiertas ahora"
       (hora de Panamá, la misma lógica que el directorio y los perfiles)
     · botón Compartir (menú del teléfono o copiar el link)
     · botón flotante de WhatsApp que aparece cuando el link principal ya no se ve
     · los íconos propios del mosaico se animan una vez al aparecer
   Probar otra hora: ?hora=2026-12-24T18:30
================================================ */
(function () {
  'use strict';

  /* ---------- Hora de Panamá (UTC-5, sin horario de verano) ---------- */
  var DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  function ahoraPanama() {
    var d = new Date(Date.now() - 5 * 3600 * 1000);
    var prueba = new URLSearchParams(location.search).get('hora');
    if (prueba && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(prueba)) d = new Date(prueba + ':00Z');
    return { dia: (d.getUTCDay() + 6) % 7, min: d.getUTCHours() * 60 + d.getUTCMinutes(), mes: d.getUTCMonth() + 1, fecha: d.getUTCDate(), iso: d.toISOString().slice(0, 10) };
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
    return (mm ? h + ':' + (mm < 10 ? '0' : '') + mm : h) + ' ' + suf;
  }
  function esFiestaEspecial(n) {
    return (n.mes === 12 && (n.fecha === 24 || n.fecha === 25 || n.fecha === 31)) || (n.mes === 1 && n.fecha === 1);
  }
  function estado(semana, fechas, n) {
    if (!semana) return { clase: 'is-pending', titulo: 'Horario por confirmar', detalle: '' };
    if (esFiestaEspecial(n)) return { clase: 'is-special', titulo: 'Horario especial', detalle: 'por fiestas' };
    var hoy = horasDia(semana, fechas, n, 0);
    if (hoy) {
      var abre = aMin(hoy[0]), cierra = aMin(hoy[1]);
      if (n.min >= abre && n.min < cierra) {
        if (cierra - n.min <= 60) return { clase: 'is-soon', titulo: 'Cierra pronto', detalle: hora12(hoy[1]) };
        return { clase: 'is-open', titulo: 'Abierto', detalle: 'hasta las ' + hora12(hoy[1]) };
      }
      if (n.min < abre) return { clase: 'is-closed', titulo: 'Cerrado', detalle: 'abre hoy ' + hora12(hoy[0]) };
    }
    for (var k = 1; k <= 7; k++) {
      var dd = (n.dia + k) % 7, h = horasDia(semana, fechas, n, k);
      if (h) return { clase: 'is-closed', titulo: 'Cerrado', detalle: 'abre ' + (k === 1 ? 'mañana' : 'el ' + DIAS[dd]) + ' ' + hora12(h[0]) };
    }
    return { clase: 'is-closed', titulo: 'Cerrado', detalle: '' };
  }

  var filas = [].slice.call(document.querySelectorAll('[data-lk-semana]')).map(function (li) {
    var sem = null;
    try { sem = li.getAttribute('data-lk-semana') ? JSON.parse(li.getAttribute('data-lk-semana')) : null; } catch (e) { sem = null; }
    var fe = null;
    try { fe = li.getAttribute('data-lk-fechas') ? JSON.parse(li.getAttribute('data-lk-fechas')) : null; } catch (e) { fe = null; }
    return { el: li.querySelector('[data-lk-estado]'), semana: sem, fechas: fe };
  });
  var live = document.querySelector('[data-lk-live]');

  function pintar() {
    var n = ahoraPanama();
    var abiertas = 0;
    filas.forEach(function (f) {
      var e = estado(f.semana, f.fechas, n);
      if (e.clase === 'is-open' || e.clase === 'is-soon') abiertas++;
      if (!f.el) return;
      f.el.className = 'lk-suc__estado ' + e.clase;
      f.el.innerHTML = '<span class="lk-dot" aria-hidden="true"></span><span><strong>' + e.titulo + '</strong>' + (e.detalle ? ' · ' + e.detalle : '') + '</span>';
      f.el.hidden = false;
    });
    if (!live || !filas.length) return;
    var clase, texto;
    if (esFiestaEspecial(n)) {
      clase = 'is-special';
      texto = '<strong>Horario especial por fiestas</strong> · escríbenos antes de ir';
    } else if (abiertas) {
      clase = 'is-open';
      texto = '<strong>' + abiertas + ' de ' + filas.length + ' sucursales</strong> abiertas ahora';
    } else {
      clase = 'is-closed';
      texto = '<strong>Ahora estamos cerrados</strong> · escríbenos por WhatsApp';
    }
    live.className = 'lk-live ' + clase;
    live.innerHTML = '<span class="lk-dot" aria-hidden="true"></span><span>' + texto + '</span>';
  }
  pintar();
  setInterval(pintar, 60 * 1000);

  /* ---------- Aviso breve ---------- */
  var toast = document.querySelector('.lk-toast');
  var toastT;
  function avisar(txt) {
    if (!toast) return;
    toast.textContent = txt;
    toast.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }

  /* ---------- Compartir ---------- */
  var btnCompartir = document.querySelector('[data-lk-compartir]');
  if (btnCompartir) {
    btnCompartir.addEventListener('click', function () {
      var url = (document.querySelector('link[rel="canonical"]') || {}).href || location.href;
      var datos = { title: document.title, url: url };
      if (navigator.share) {
        navigator.share(datos).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () { avisar('Link copiado'); }, function () { avisar(url); });
      } else {
        avisar(url);
      }
    });
  }

  /* ---------- WhatsApp flotante: solo cuando el link principal ya no se ve ---------- */
  var flot = document.querySelector('.lk-float');
  var principal = document.querySelector('[data-lk-wa-principal]');
  if (flot && principal && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entradas) {
      var e = entradas[entradas.length - 1];
      // oculto mientras el link de WhatsApp se ve o todavía está más abajo (al cargar)
      var oculto = e.isIntersecting || e.boundingClientRect.top > 0;
      flot.classList.toggle('is-visible', !oculto);
    }).observe(principal);
  } else if (flot) {
    flot.classList.add('is-visible');
  }

  /* ---------- Íconos del mosaico: se animan una vez al aparecer (en el celular no hay "pasar el mouse") ---------- */
  var bento = document.querySelector('.lk-bento');
  if (bento && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entradas) {
      if (entradas.some(function (e) { return e.isIntersecting; })) {
        bento.classList.add('is-visto');
        io.disconnect();
      }
    }, { threshold: 0.5 });
    io.observe(bento);
  }
})();
