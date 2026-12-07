/* ================================================
   Visual Point Panamá — directorio.js
   Directorio de sucursales.html (prefijo sx-). Las tarjetas ya
   vienen en el HTML (las escribe herramientas/generar-sucursales.js)
   y cada una lleva al perfil de la sucursal (el enlace del nombre cubre
   toda la tarjeta; el botón de WhatsApp abre el chat directo). Aquí se agrega:
     · estado en vivo (abierto / cierra pronto / cerrado), hora de Panamá
     · filtros por zona y "Abiertas ahora", con el conteo de resultados
     · "Más cercana a mí" (ordena por distancia en línea recta)
     · mapa (Leaflet auto-hospedado) con un pin numerado por tarjeta
     · en celular, botón flotante para pasar de la lista al mapa
   Probar otra hora: ?hora=2026-12-24T18:30 (igual que en los perfiles).
================================================ */
(function () {
  'use strict';

  var raiz = document.getElementById('lista-sucursales');
  var lista = raiz && raiz.querySelector('[data-sx-lista]');
  if (!lista) return;

  var $ = function (sel) { return raiz.querySelector(sel); };
  var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var layout = $('.sx-layout');
  var tools = $('[data-sx-tools]');
  var aviso = $('[data-sx-aviso]');
  var vacio = $('[data-sx-vacio]');
  var cuenta = $('[data-sx-cuenta]');
  var chips = [].slice.call(raiz.querySelectorAll('[data-sx-region]'));
  var btnAbiertas = $('[data-sx-abiertas]');
  var btnCerca = $('[data-sx-cerca]');
  var txtCerca = $('[data-sx-cerca-txt]');
  var mapcol = $('[data-sx-mapcol]');
  var mapEl = document.getElementById('sx-mapa');
  var salto = $('[data-sx-salto]');
  var flot = $('[data-sx-flot]');
  var flotTxt = $('[data-sx-flot-txt]');
  var TXT_CERCA = txtCerca ? txtCerca.textContent : '';

  var datos = [].slice.call(lista.querySelectorAll('.sx-item')).map(function (li) {
    var sem = li.getAttribute('data-semana');
    var semana = null;
    try { semana = sem ? JSON.parse(sem) : null; } catch (e) { semana = null; }
    var fechas = null;
    try { fechas = li.getAttribute('data-fechas') ? JSON.parse(li.getAttribute('data-fechas')) : null; } catch (e) { fechas = null; }
    return {
      li: li,
      slug: li.getAttribute('data-slug'),
      region: li.getAttribute('data-region'),
      num: li.getAttribute('data-num'),
      lat: parseFloat(li.getAttribute('data-lat')),
      lng: parseFloat(li.getAttribute('data-lng')),
      nombre: li.getAttribute('data-nombre'),
      donde: li.getAttribute('data-donde'),
      href: li.querySelector('.sx-card__link').getAttribute('href'),
      semana: semana,
      fechas: fechas,
      estado: null,
      dist: null
    };
  });
  var porSlug = {};
  datos.forEach(function (d) { porSlug[d.slug] = d; });

  var filtro = { region: '', abiertas: false };
  var yo = null; // { lat, lng } cuando la persona compartió su ubicación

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
  function estado(d, n) {
    if (!d.semana) return { clase: 'is-pending', titulo: 'Horario por confirmar', detalle: '' };
    if (esFiestaEspecial(n)) return { clase: 'is-special', titulo: 'Horario especial', detalle: 'por fiestas' };
    var hoy = horasDia(d.semana, d.fechas, n, 0);
    if (hoy) {
      var abre = aMin(hoy[0]), cierra = aMin(hoy[1]);
      if (n.min >= abre && n.min < cierra) {
        if (cierra - n.min <= 60) return { clase: 'is-soon', titulo: 'Cierra pronto', detalle: 'a las ' + hora12(hoy[1]) };
        return { clase: 'is-open', titulo: 'Abierto ahora', detalle: 'cierra a las ' + hora12(hoy[1]) };
      }
      if (n.min < abre) return { clase: 'is-closed', titulo: 'Cerrado', detalle: 'abre hoy a las ' + hora12(hoy[0]) };
    }
    for (var k = 1; k <= 7; k++) {
      var dd = (n.dia + k) % 7, h = horasDia(d.semana, d.fechas, n, k);
      if (h) return { clase: 'is-closed', titulo: 'Cerrado', detalle: 'abre ' + (k === 1 ? 'mañana' : 'el ' + DIAS[dd]) + ' a las ' + hora12(h[0]) };
    }
    return { clase: 'is-closed', titulo: 'Cerrado', detalle: '' };
  }
  function htmlEstado(e) {
    return '<span class="sx-dot" aria-hidden="true"></span><span><strong>' + e.titulo + '</strong>' + (e.detalle ? ' · ' + e.detalle : '') + '</span>';
  }
  function abierta(d) { return d.estado && (d.estado.clase === 'is-open' || d.estado.clase === 'is-soon'); }

  function pintarEstados() {
    var n = ahoraPanama();
    datos.forEach(function (d) {
      d.estado = estado(d, n);
      var el = d.li.querySelector('[data-sx-estado]');
      el.className = 'sx-card__estado ' + d.estado.clase;
      el.innerHTML = htmlEstado(d.estado);
    });
    // "Abiertas ahora" no sirve en días de horario especial ni si no hay horarios
    var sirve = !esFiestaEspecial(n) && datos.some(function (d) { return d.semana; });
    btnAbiertas.hidden = !sirve;
    if (!sirve && filtro.abiertas) { filtro.abiertas = false; btnAbiertas.setAttribute('aria-pressed', 'false'); }
    aplicar(false);
  }

  /* ---------- Filtros ---------- */
  function visibles() { return datos.filter(function (d) { return !d.li.hidden; }); }
  function aplicar(encuadrarMapa) {
    var hay = 0;
    datos.forEach(function (d) {
      var ver = (!filtro.region || d.region === filtro.region) && (!filtro.abiertas || abierta(d));
      d.li.hidden = !ver;
      if (ver) hay++;
    });
    vacio.hidden = hay > 0;
    contar(hay);
    if (mapa) { pintarMarcadores(); if (encuadrarMapa !== false) encuadrar(); }
  }
  // "Mostrando las 9 sucursales" / "7 sucursales en Ciudad de Panamá" / "5 abiertas ahora…"
  function contar(hay) {
    if (hay === undefined) hay = visibles().length;
    var txt = '';
    if (hay) {
      var chip = chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; })[0];
      var zona = filtro.region && chip ? chip.getAttribute('data-sx-zona') : '';
      if (!zona && !filtro.abiertas) {
        txt = hay === datos.length ? 'Mostrando las <strong>' + hay + '</strong> sucursales' : '<strong>' + hay + '</strong> sucursales';
      } else {
        txt = '<strong>' + hay + '</strong> ' + (hay === 1 ? 'sucursal' : 'sucursales') +
          (filtro.abiertas ? (hay === 1 ? ' abierta ahora' : ' abiertas ahora') : '') +
          (zona ? ' en ' + esc(zona) : '');
      }
      if (yo) txt += ', de la más cercana a la más lejana';
    }
    cuenta.hidden = !hay;
    if (cuenta.innerHTML !== txt) cuenta.innerHTML = txt; // sin cambios no se vuelve a anunciar
  }

  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      filtro.region = b.getAttribute('data-sx-region');
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === b)); });
      aplicar();
    });
  });
  btnAbiertas.addEventListener('click', function () {
    filtro.abiertas = !filtro.abiertas;
    btnAbiertas.setAttribute('aria-pressed', String(filtro.abiertas));
    aplicar();
  });

  /* ---------- Más cercana a mí ---------- */
  function km(a, b) {
    var R = 6371, r = Math.PI / 180;
    var dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function textoKm(d) {
    if (d < 1) return '≈ ' + Math.max(100, Math.round(d * 10) * 100) + ' m';
    return '≈ ' + d.toLocaleString('es-PA', { maximumFractionDigits: d < 10 ? 1 : 0 }) + ' km';
  }
  function decir(html) { aviso.innerHTML = html; }

  function quitarCerca() {
    yo = null;
    datos.forEach(function (d) {
      d.dist = null;
      lista.appendChild(d.li); // vuelve al orden original (datos está en ese orden)
      var dist = d.li.querySelector('[data-sx-dist]');
      dist.hidden = true; dist.textContent = '';
      quitarSello(d);
    });
    btnCerca.setAttribute('aria-pressed', 'false');
    txtCerca.textContent = TXT_CERCA;
    decir('');
    contar();
    if (mapa && capaYo) { mapa.removeLayer(capaYo); capaYo = null; }
    if (mapa) encuadrar();
  }

  // Sello "La más cercana": va en la fila de etiquetas (se crea si la tarjeta no tiene)
  function ponerSello(d) {
    if (d.li.querySelector('.sx-card__cerca')) return;
    var fila = d.li.querySelector('.sx-card__badges');
    if (!fila) {
      fila = document.createElement('span');
      fila.className = 'sx-card__badges';
      fila.setAttribute('data-sx-temporal', '');
      d.li.querySelector('.sx-card__ttl').insertBefore(fila, d.li.querySelector('.sx-card__zona'));
    }
    fila.insertAdjacentHTML('afterbegin', '<span class="sx-card__cerca">La más cercana</span>');
  }
  function quitarSello(d) {
    var badge = d.li.querySelector('.sx-card__cerca');
    if (badge) badge.remove();
    var fila = d.li.querySelector('.sx-card__badges[data-sx-temporal]');
    if (fila && !fila.children.length) fila.remove();
  }

  function ubicar(pos) {
    btnCerca.removeAttribute('aria-busy');
    yo = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    datos.forEach(function (d) { d.dist = km(yo, d); });
    var orden = datos.slice().sort(function (a, b) { return a.dist - b.dist; });
    orden.forEach(function (d, i) {
      lista.appendChild(d.li);
      var dist = d.li.querySelector('[data-sx-dist]');
      dist.textContent = textoKm(d.dist) + ' de ti';
      dist.hidden = false;
      if (i === 0) ponerSello(d); else quitarSello(d);
    });
    // se muestran todas, ordenadas
    filtro.region = '';
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-sx-region') === '')); });
    aplicar(false);
    btnCerca.setAttribute('aria-pressed', 'true');
    txtCerca.textContent = 'Cerca de ti';
    var primera = orden[0];
    decir('La más cercana es <strong>' + esc(primera.nombre) + '</strong> (' + textoKm(primera.dist) + ' en línea recta). ' +
      '<button type="button" data-sx-quitar>Ver en el orden normal</button>');
    if (mapa) { pintarYo(); encuadrar(); }
  }

  function noUbicar(err) {
    btnCerca.removeAttribute('aria-busy');
    txtCerca.textContent = TXT_CERCA;
    decir(err && err.code === 1
      ? 'No tenemos permiso para ver tu ubicación. Puedes activarlo en tu navegador o elegir tu zona arriba.'
      : 'No pudimos obtener tu ubicación. Intenta de nuevo o elige tu zona arriba.');
  }

  function buscarCerca() {
    if (!('geolocation' in navigator)) {
      decir('Tu navegador no permite ubicarte. Elige tu zona arriba.');
      return;
    }
    btnCerca.setAttribute('aria-busy', 'true');
    txtCerca.textContent = 'Buscando…';
    navigator.geolocation.getCurrentPosition(ubicar, noUbicar, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  }

  btnCerca.addEventListener('click', function () {
    if (btnCerca.getAttribute('aria-busy') === 'true') return;
    if (yo) quitarCerca(); else buscarCerca();
  });
  aviso.addEventListener('click', function (e) {
    if (e.target.closest('[data-sx-quitar]')) quitarCerca();
  });
  // Botón del hero: baja al directorio (lo hace el enlace) y busca la más cercana
  document.querySelectorAll('[data-sx-cerca-hero]').forEach(function (a) {
    a.addEventListener('click', function () { if (!yo) buscarCerca(); });
  });

  /* ---------- Mapa (Leaflet auto-hospedado, se carga solo si se va a ver) ---------- */
  var mapa = null, marcadores = {}, capaYo = null, cargando = false;
  var zonaSalto = 'ciudad'; // a dónde lleva el botón del mapa: 'ciudad' o 'chiriqui'

  function cargarMapa() {
    if (mapa || cargando) return;
    cargando = true;
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'vendor/leaflet/leaflet.css';
    document.head.appendChild(css);
    var js = document.createElement('script');
    js.src = 'vendor/leaflet/leaflet.js';
    js.onload = crearMapa;
    js.onerror = function () {
      var msg = mapEl.querySelector('.sx-map__msg');
      if (msg) msg.textContent = 'El mapa no está disponible ahora.';
    };
    document.head.appendChild(js);
  }

  function popup(d) {
    return '<div class="sx-pop"><strong>' + esc(d.nombre) + '</strong><small>' + esc(d.donde) + '</small>' +
      '<span class="sx-card__estado ' + d.estado.clase + '">' + htmlEstado(d.estado) + '</span>' +
      '<a href="' + esc(d.href) + '">Ver sucursal →</a></div>';
  }

  function crearMapa() {
    if (!window.L) return;
    var msg = mapEl.querySelector('.sx-map__msg');
    if (msg) msg.remove();
    mapa = L.map(mapEl, { scrollWheelZoom: false, zoomControl: true, zoomSnap: 0.5 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(mapa);

    datos.forEach(function (d) {
      var m = L.marker([d.lat, d.lng], {
        icon: L.divIcon({ className: '', html: '<div class="sx-pin"><span>' + d.num + '</span></div>', iconSize: [34, 34], iconAnchor: [17, 41], popupAnchor: [0, -38] }),
        title: d.nombre,
        alt: d.nombre,
        riseOnHover: true
      });
      m.bindPopup(function () { return popup(d); }, { maxWidth: 260 });
      m.on('popupopen', function () { marcar(d, true); });
      m.on('popupclose', function () { marcar(d, false); });
      marcadores[d.slug] = m;
    });
    pintarMarcadores();
    if (yo) pintarYo();
    encuadrar();
  }

  function pintarMarcadores() {
    datos.forEach(function (d) {
      var m = marcadores[d.slug];
      if (!m) return;
      if (d.li.hidden) { if (mapa.hasLayer(m)) mapa.removeLayer(m); }
      else if (!mapa.hasLayer(m)) m.addTo(mapa);
    });
  }

  function pintarYo() {
    if (capaYo) mapa.removeLayer(capaYo);
    capaYo = L.marker([yo.lat, yo.lng], {
      icon: L.divIcon({ className: '', html: '<div class="sx-yo"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }),
      title: 'Tu ubicación', alt: 'Tu ubicación', interactive: false, zIndexOffset: -100
    }).addTo(mapa);
  }

  // Encuadre: la ciudad (David queda a 300 km: se llega con el botón del mapa)
  function encuadrar() {
    if (!mapa) return;
    mapa.invalidateSize();
    var vis = visibles();
    salto.hidden = true;
    if (!vis.length) return;
    if (yo) {
      var cerca = vis.slice().sort(function (a, b) { return a.dist - b.dist; })[0];
      mapa.fitBounds(L.latLngBounds([[yo.lat, yo.lng], [cerca.lat, cerca.lng]]), { padding: [60, 60], maxZoom: 15 });
      return;
    }
    var lejos = vis.filter(function (d) { return d.region === 'chiriqui'; });
    var ciudad = vis.filter(function (d) { return d.region !== 'chiriqui'; });
    var grupo = ciudad.length && zonaSalto === 'ciudad' ? ciudad : (lejos.length ? lejos : ciudad);
    if (grupo.length === 1) mapa.setView([grupo[0].lat, grupo[0].lng], 15);
    else mapa.fitBounds(L.latLngBounds(grupo.map(function (d) { return [d.lat, d.lng]; })), { padding: [40, 40], maxZoom: 15 });
    if (ciudad.length && lejos.length) {
      salto.hidden = false;
      salto.textContent = grupo === ciudad ? 'Ver David, Chiriquí →' : '← Ver Ciudad de Panamá';
    }
  }
  salto.addEventListener('click', function () {
    zonaSalto = zonaSalto === 'ciudad' ? 'chiriqui' : 'ciudad';
    encuadrar();
  });

  // Tarjeta ↔ pin
  function marcar(d, si) {
    d.li.classList.toggle('is-activo', si);
    var m = marcadores[d.slug];
    var el = m && m.getElement && m.getElement();
    if (el) {
      var pin = el.querySelector('.sx-pin');
      if (pin) pin.classList.toggle('is-activo', si);
      m.setZIndexOffset(si ? 1000 : 0);
    }
  }
  datos.forEach(function (d) {
    var card = d.li.querySelector('.sx-card');
    card.addEventListener('mouseenter', function () { marcar(d, true); });
    card.addEventListener('mouseleave', function () { marcar(d, false); });
    card.addEventListener('focusin', function () { marcar(d, true); });
    card.addEventListener('focusout', function (e) { if (!card.contains(e.relatedTarget)) marcar(d, false); });
  });

  /* ---------- Lista / Mapa en celular y tablet ---------- */
  var escritorio = window.matchMedia('(min-width: 1024px)');
  function topeNavbar() {
    var nav = document.getElementById('navbar');
    return nav ? nav.getBoundingClientRect().bottom : 0;
  }
  function ponerVista(v) {
    layout.setAttribute('data-vista', v);
    flotTxt.textContent = v === 'mapa' ? 'Ver lista' : 'Ver mapa';
    flot.classList.toggle('is-mapa', v === 'mapa');
    if (v === 'mapa') { cargarMapa(); if (mapa) encuadrar(); }
    window.scrollTo({ top: window.scrollY + layout.getBoundingClientRect().top - topeNavbar() - 12, behavior: 'smooth' });
  }
  flot.addEventListener('click', function () {
    ponerVista(layout.getAttribute('data-vista') === 'mapa' ? 'lista' : 'mapa');
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      flot.classList.toggle('is-visible', e[0].isIntersecting);
    }, { rootMargin: '-35% 0px -35% 0px' }).observe(layout);

    // En escritorio el mapa está al lado: se carga cuando se acerca a la pantalla
    new IntersectionObserver(function (e, obs) {
      if (e[0].isIntersecting && escritorio.matches) { obs.disconnect(); cargarMapa(); }
    }, { rootMargin: '300px' }).observe(mapcol);
  } else {
    flot.classList.add('is-visible');
    if (escritorio.matches) cargarMapa();
  }
  var tReajuste = 0;
  window.addEventListener('resize', function () {
    clearTimeout(tReajuste);
    tReajuste = setTimeout(function () {
      if (escritorio.matches && !mapa) cargarMapa();
      if (mapa) mapa.invalidateSize();
    }, 200);
  });

  /* ---------- Arranque ---------- */
  tools.hidden = false;
  btnCerca.hidden = false;
  mapcol.hidden = false;
  // a <body>: dentro de <main> (con transform por su animación de entrada) no quedaría fijo en pantalla
  document.body.appendChild(flot);
  flot.hidden = false;
  layout.classList.add('con-mapa');
  pintarEstados();
  setInterval(pintarEstados, 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) pintarEstados(); });
})();
